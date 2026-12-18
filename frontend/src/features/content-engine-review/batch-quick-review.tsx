"use client";

import { type Dispatch, type SetStateAction, useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hueColour } from "@/features/live-game-session/closest-colour";
import { getMediaUrl } from "@/lib/api/media-url";
import * as api from "./api";
import { audioClipToWav } from "./audio-clip-to-wav";
import {
  ACCEPTED_IMAGE_TYPES,
  FAILURE_REASON_LABELS,
  UNSUPPORTED_REASON_LABELS,
} from "./candidate-media-panel";
import {
  OWNER_REJECT_REASONS,
  type OwnerRejectReason,
  type RejectMarks,
  rejectionBody,
} from "./reject-reasons";
import type { CandidateMediaSlot, ReviewCandidate } from "./types";
import { VoiceClipReview } from "./voice-clip-review";
import { voiceReviewQueue } from "./voice-clip-review-queue";
import { RemoteAudioPlayer } from "@/features/content-engine-review/remote-audio-player";
import {
  YOUTUBE_PROVIDER,
  YoutubeAudioSuggestion,
} from "@/features/content-engine-review/youtube-audio-suggestion";

/**
 * The whole batch on one screen (owner, 2026-11-28): picture, question and
 * answer for every pending candidate, and one button that approves and
 * publishes all of them. A card is taken out of the batch by marking it
 * rejected; a card with no picture offers its suggestions to pick from.
 *
 * Nothing here is a new server path. Each card runs the same recorded steps
 * the one-click approval runs — media review, approval, draft, publish — one
 * candidate after another, so a failure stops at that card and names it.
 */

type Outcome = "approved" | "rejected" | "failed";

/** A tap on one of these belongs to the control, never to the card around it. */
const CARD_CONTROLS = "button, a, audio, input, label, select, textarea";

const ODD_PIECE_FAILURE_LABELS: Record<string, string> = {
  ODD_PIECE_NO_MATCHING_PHOTO: "ما لقينا صورة مطابقة للسيارة المطلوبة",
  MASK_AREA_TOO_SMALL: "القطعة المطلوبة غير واضحة في الصورة",
  IMAGE_EDIT_HTTP_ERROR: "فشل تعديل الصورة عند المزوّد",
  IMAGE_EDIT_FAILED: "فشل تعديل الصورة عند المزوّد",
  ODD_PIECE_PHOTO_CHECK_UNAVAILABLE: "فحص الصورة غير مفعّل",
  IMAGE_TOO_LARGE: "الصورة المعدّلة أكبر من الحد المسموح",
  BATCH_CAP_EXCEEDED: "تعدّت الدفعة حد الصرف",
  MONTHLY_BUDGET_EXCEEDED: "تعدّى المحرك ميزانية الشهر",
  ODD_PIECE_IMAGE_DIMENSIONS_MISMATCH: "أبعاد الصورة المعدّلة ما تطابق الأصلية",
  SEGMENTATION_HTTP_ERROR: "فشل تحديد القطعة عند المزوّد",
  SEGMENTATION_FAILED: "فشل تحديد القطعة عند المزوّد",
  SEGMENTATION_TIMEOUT: "انتهت مهلة تحديد القطعة عند المزوّد",
  IMAGE_EDIT_TIMEOUT: "انتهت مهلة تعديل الصورة عند المزوّد",
  MEDIA_DISCOVERY_NO_CANDIDATES: "ما لقينا صورة مطابقة للسيارة المطلوبة",
};

/** Why the fetch tool gave a chosen clip back: said above the results to choose from. */
const FETCH_TOOL_FAILURES = new Set([
  "LOCAL_FETCH_FAILED",
  "START_BEYOND_RECORDING",
  "SONG_CLIP_SILENT",
]);

const oddPieceFailureLabel = (code?: string | null): string =>
  ODD_PIECE_FAILURE_LABELS[code?.trim() ?? ""] ?? "تجهيز الصورة فشل";

const isOddPieceCandidate = (candidate: ReviewCandidate): boolean =>
  candidate.job?.mechanicKey === "odd-piece" ||
  (candidate.mediaPlan ?? []).some(
    (slot) => slot.slotKey === "original-image" || slot.slotKey === "modified-image",
  );

const failedOddPieceSlot = (candidate: ReviewCandidate): CandidateMediaSlot | undefined => {
  if (!isOddPieceCandidate(candidate)) return undefined;
  return (candidate.mediaPlan ?? []).find(
    (slot) => slot.purpose === "gameplay" && slot.required && slot.status === "failed",
  );
};

const gameplaySlot = (candidate: ReviewCandidate): CandidateMediaSlot | undefined =>
  (candidate.mediaPlan ?? []).find((slot) => slot.purpose === "gameplay" && slot.required);

const pictureOf = (candidate: ReviewCandidate): string | null => {
  const slot = gameplaySlot(candidate);
  const url = slot?.status === "resolved" ? slot.asset?.url?.trim() : "";
  return url || candidate.draft?.media?.assets?.[0]?.url || null;
};

/** A sound slot (D-129 / D-130): its clip plays where a picture would show. */
const isAudioSlot = (
  slot: CandidateMediaSlot | undefined,
  candidate?: ReviewCandidate,
): boolean =>
  Boolean(
    (slot &&
      (slot.slotKey === "item-audio" ||
        slot.slotKey === "song-audio" ||
        (slot.suggestions ?? []).some((suggestion) => suggestion.mediaType === "audio") ||
        /^audio\//.test(slot.asset?.mimetype ?? "") ||
        /\.(wav|mp3|ogg)(\?|$)/i.test(slot.asset?.url ?? ""))) ||
      candidate?.draft?.media?.type === "audio",
  );

type ClosestSliderMeta = {
  mode?: string;
  clipKind?: string;
  characterOrSource?: string;
  referenceTranscript?: string;
};

const closestSliderOf = (candidate: ReviewCandidate): ClosestSliderMeta | undefined =>
  (candidate.draft?.mechanicPayload as { closestSlider?: ClosestSliderMeta } | undefined)
    ?.closestSlider;

/** من أول نغمة's pre-auction clue as the game shows it: «الفنان: محمد عبده». */
function firstNoteClueOf(candidate: ReviewCandidate): string | null {
  const payload = candidate.draft?.mechanicPayload as
    | { variant?: string; contextualClue?: { ar?: string }; clueLabel?: { ar?: string } }
    | undefined;
  const clue = payload?.variant === "first-note" ? payload.contextualClue?.ar?.trim() : "";
  if (!clue) return null;
  return `${payload?.clueLabel?.ar ?? "التلميح"}: ${clue}`;
}

/**
 * أفضل 5: the card as the reviewer judges it — what is ranked and by what
 * source, the five ranked entries in order and the five traps.
 */
type Top5View = {
  rankingBasis: string;
  sourceLabel: string;
  sourceUrl: string | null;
  asOfDate?: string;
  ranked: Array<{ id: string; label: string; rank: number }>;
  traps: Array<{ id: string; label: string }>;
};

function top5CardOf(candidate: ReviewCandidate): Top5View | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        rankingBasis?: string;
        sourceLabel?: string;
        sourceUrl?: string;
        asOfDate?: string;
        entries?: Array<{ id?: string; label?: string; rank?: number | null }>;
      }
    | undefined;
  if (payload?.variant !== "keep-or-give" || !Array.isArray(payload.entries)) return null;
  const entries = payload.entries.map((entry, index) => ({
    id: entry.id ?? `entry-${index}`,
    label: entry.label?.trim() || "—",
    rank: typeof entry.rank === "number" ? entry.rank : null,
  }));
  return {
    rankingBasis: payload.rankingBasis?.trim() || "—",
    sourceLabel: payload.sourceLabel?.trim() || "—",
    sourceUrl: payload.sourceUrl && /^https:\/\//.test(payload.sourceUrl) ? payload.sourceUrl : null,
    asOfDate: payload.asOfDate?.trim() || undefined,
    ranked: entries
      .filter((entry): entry is { id: string; label: string; rank: number } => entry.rank !== null)
      .sort((a, b) => a.rank - b.rank),
    traps: entries.filter((entry) => entry.rank === null).map(({ id, label }) => ({ id, label })),
  };
}

/**
 * لا تحرقها: the dish as the reviewer judges it — name, picture, and either
 * the eight cards or, for a typed dish, every true core ingredient as pantry
 * keys (all of them correct) plus the keys named in the dish title.
 */
type DishView = {
  dishName: string;
  dishNote?: string;
  revealPicture: string | null;
  cards: Array<{ localId: string; label: string; correct: boolean }>;
  /** Present only for a typed dish (`inputMode: "typed"`). */
  typed?: { ingredientKeys: string[]; nameKeys: string[] };
};

const stringList = (raw: unknown): string[] =>
  Array.isArray(raw)
    ? raw.filter((key): key is string => typeof key === "string" && key.trim() !== "").map((key) => key.trim())
    : [];

function laTahriqhaDishOf(candidate: ReviewCandidate): DishView | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        dishName?: { ar?: string };
        dishNote?: { ar?: string };
        inputMode?: string;
        ingredientKeys?: unknown;
        nameKeys?: unknown;
        ingredients?: Array<{ localId?: string; label?: { ar?: string }; correct?: boolean }>;
      }
    | undefined;
  if (payload?.variant !== "la-tahriqha") return null;
  const typed = payload.inputMode === "typed";
  return {
    dishName: payload.dishName?.ar?.trim() || "—",
    dishNote: payload.dishNote?.ar?.trim() || undefined,
    // Shown at the reveal only, so it lives in revealMedia, never in media.
    revealPicture: candidate.draft?.revealMedia?.assets?.[0]?.url || null,
    cards: typed
      ? []
      : (payload.ingredients ?? []).map((card, index) => ({
          localId: card.localId ?? `card-${index}`,
          label: card.label?.ar?.trim() || "—",
          correct: card.correct === true,
        })),
    ...(typed
      ? {
          typed: {
            ingredientKeys: stringList(payload.ingredientKeys),
            nameKeys: stringList(payload.nameKeys),
          },
        }
      : {}),
  };
}

/**
 * خمّن المخفي: the animal's record as the reviewer judges it — one value per
 * column, each beside the source it was read from. The labels are the table's
 * (backend `qassa-athar-columns.ts`); an id this list does not know is shown
 * as it came, so a new column or value is never hidden.
 */
const QASSA_ATHAR_COLUMN_LABELS: Record<string, string> = {
  class: "الفئة",
  diet: "الأكل",
  habitat: "البيئة",
  weightKg: "الوزن",
  legs: "الأرجل",
};
const QASSA_ATHAR_VALUE_LABELS: Record<string, string> = {
  mammal: "ثدييات",
  bird: "طيور",
  reptile: "زواحف",
  amphibian: "برمائيات",
  fish: "أسماك",
  insect: "حشرات",
  arachnid: "عناكب وعقارب",
  invertebrate: "بدون عظم",
  carnivore: "ياكل لحم",
  herbivore: "ياكل نبات",
  omnivore: "ياكل لحم ونبات",
  savanna: "سهول أفريقيا",
  desert: "صحراء",
  forest: "غابة",
  mountains: "جبال",
  polar: "مناطق ثلجية",
  sea: "بحر",
  freshwater: "أنهار وبحيرات",
};

type AnimalView = {
  animalId: string;
  rows: Array<{ key: string; label: string; value: string; source: string | null }>;
};

function qassaAtharAnimalOf(candidate: ReviewCandidate): AnimalView | null {
  const payload = candidate.draft?.mechanicPayload as
    | {
        variant?: string;
        animalId?: string;
        values?: Record<string, string | number>;
        sources?: Record<string, string>;
      }
    | undefined;
  if (payload?.variant !== "qassa-athar-animal") return null;
  const values = payload.values ?? {};
  const keys = [
    ...Object.keys(QASSA_ATHAR_COLUMN_LABELS),
    ...Object.keys(values).filter((key) => !(key in QASSA_ATHAR_COLUMN_LABELS)),
  ];
  return {
    animalId: payload.animalId ?? "—",
    rows: keys.map((key) => {
      const raw = values[key];
      const value =
        raw === undefined
          ? "—"
          : key === "weightKg"
            ? `${raw} كجم`
            : typeof raw === "string"
              ? (QASSA_ATHAR_VALUE_LABELS[raw] ?? raw)
              : String(raw);
      const source = payload.sources?.[key];
      return {
        key,
        label: QASSA_ATHAR_COLUMN_LABELS[key] ?? key,
        value,
        source: typeof source === "string" && /^https:\/\//.test(source) ? source : null,
      };
    }),
  };
}

export function answerOf(candidate: ReviewCandidate): string {
  const payload = candidate.draft?.answerPayload;
  if (!payload) return "—";
  const dish = laTahriqhaDishOf(candidate);
  if (dish?.typed) return `${dish.typed.ingredientKeys.length} مكوّن صحيح`;
  if (dish) {
    const correct = dish.cards.filter((card) => card.correct).length;
    return `${correct} صحيحة · ${dish.cards.length - correct} فخ`;
  }
  const top5 = top5CardOf(candidate);
  if (top5) return `${top5.ranked.length} مرتبة · ${top5.traps.length} فخ`;
  if (payload.acceptedAnswers?.length) return payload.acceptedAnswers.join(" · ");
  if (payload.options?.length) {
    const right = payload.options.find((option) => option.id === payload.correctOptionId);
    return right?.label?.ar ?? "—";
  }
  const slider = closestSliderOf(candidate);
  if (slider?.mode === "colour-hue" && typeof payload.correctValue === "number") {
    // The swatch beside it is the answer; the degrees are for the reviewer.
    return `تذكّر اللون · ${payload.correctValue}°`;
  }
  if (slider?.mode === "voice-mimic") {
    const kind = slider.clipKind === "sound-effect" ? "صوت/صرخة" : "كلام/جملة";
    const meta = [slider.characterOrSource, slider.referenceTranscript].filter(Boolean).join(" — ");
    return meta ? `تقليد الصوت (${kind}): ${meta}` : `تقليد الصوت (${kind})`;
  }
  if (typeof payload.correctValue === "number") return String(payload.correctValue);
  return "—";
}

/** A question generated for this Scope before and never approved. The screen
 *  reports it as a warning rather than a blocker, so the card has to say it
 *  outright or the repeat goes through unnoticed — which is how the same
 *  Jürgen Klopp question reached two batches running. */
const isRepeat = (candidate: ReviewCandidate): boolean =>
  (candidate.findings ?? []).some(
    (finding) => finding.code === "REPEAT_OF_UNAPPROVED_CANDIDATE",
  );

const canGoInOneClick = (candidate: ReviewCandidate): boolean => {
  const quick = candidate.reviewEligibility?.quickReview;
  return Boolean(quick?.eligible || quick?.eligibleWithMediaSteps);
};

const isComposerClearedSlot = (
  candidate: ReviewCandidate,
  slotKey: string,
): boolean => {
  const slot = (candidate.mediaPlan ?? []).find((entry) => entry.slotKey === slotKey);
  return Boolean(
    slot &&
      slot.status === "resolved" &&
      slot.asset?.url?.trim() &&
      slot.provenance?.provider === "akwaan-composer" &&
      slot.rights?.status === "CLEARED",
  );
};

const BULK_APPROVE_CHUNK_SIZE = 50;

export const messageOf = (error: unknown): string => {
  const data = (error as { response?: { data?: { message?: string; reasons?: string[] } } })?.response?.data;
  return data?.reasons?.join("، ") || data?.message || (error as Error)?.message || "تعذر التنفيذ";
};

/** The server's limit on an uploaded file (candidateMediaAssetInterceptor). */
const MAX_PICTURE_BYTES = 5 * 1024 * 1024;

const PICTURE_ERROR_LABELS: Record<string, string> = {
  MEDIA_REVISION_CONFLICT: "الصورة تغيّرت من مكان ثاني. حدّث الصفحة وجرّب مرة ثانية.",
  MEDIA_SLOT_UPLOAD_UNSUPPORTED: "هذه الخانة ما تقبل رفع صورة.",
  MEDIA_ACQUISITION_NOT_ALLOWED: "هذه الخانة ما تقبل هالطريقة.",
  MEDIA_SUGGESTION_UNKNOWN: "المقترح هذا ما عاد موجود. حدّث الصفحة.",
  MEDIA_ASSET_REQUIRED: "اختر ملف صورة أول.",
};

/** A failed picture change, said in Arabic on the card it happened on. */
const pictureErrorOf = (error: unknown): string => {
  const data = (error as { response?: { status?: number; data?: { code?: string } } })?.response;
  const code = data?.data?.code ?? "";
  if (PICTURE_ERROR_LABELS[code]) return PICTURE_ERROR_LABELS[code];
  if (data?.status === 413) return "الصورة أكبر من 5 ميجا.";
  return `ما انحفظت الصورة: ${messageOf(error)}`;
};

/** What this slot's media contract says about filling it from a file. */
const pictureUploadRuleOf = (
  candidate: ReviewCandidate,
  slotKey: string,
): { supported: boolean; reason: string | null } => {
  const slots = candidate.reviewEligibility?.mediaReadiness?.slots;
  // An older readiness that lists no descriptors: the detail panel offers the
  // upload there too, and the server checks the slot either way.
  if (!slots) return { supported: true, reason: null };
  const descriptor = slots.find((entry) => entry.slotKey === slotKey);
  return descriptor
    ? { supported: descriptor.uploadSupported, reason: descriptor.uploadUnsupportedReason }
    : { supported: false, reason: null };
};

/** The same checks the server makes, before the bytes leave the device. */
const pictureFileProblem = (file: File): string | null => {
  if (!ACCEPTED_IMAGE_TYPES.split(",").includes(file.type)) {
    return "الصورة لازم تكون JPG أو PNG أو WEBP.";
  }
  if (file.size > MAX_PICTURE_BYTES) return "الصورة أكبر من 5 ميجا.";
  return null;
};

export function BatchQuickReview({
  candidates,
  onChanged,
  onOpenDetail,
  isChecking,
  marksState,
}: {
  candidates: ReviewCandidate[];
  onChanged: () => Promise<unknown> | void;
  onOpenDetail: (candidateId: string) => void;
  /** Still in the automated checks: shown, but not decidable yet. */
  isChecking?: (candidate: ReviewCandidate) => boolean;
  /**
   * The rejection marks, held by a parent that outlives this screen. Approval
   * is the default, so a mark lost on the way to «تفاصيل» and back would
   * publish a question the owner rejected.
   */
  marksState?: [RejectMarks, Dispatch<SetStateAction<RejectMarks>>];
}) {
  const pending = useMemo(
    () => candidates.filter((candidate) => candidate.reviewStatus === "pending" && !candidate.publishedContentItemId),
    [candidates],
  );
  const ownMarks = useState<RejectMarks>(() => new Map());
  const [rejected, setRejected] = marksState ?? ownMarks;
  const [reasonsOpen, setReasonsOpen] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<Record<string, { outcome: Outcome; note?: string }>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);
  /** The card whose picture is being changed: «بدّل الصورة» opens it. */
  const [changingPicture, setChangingPicture] = useState<string | null>(null);
  const [pictureErrors, setPictureErrors] = useState<Record<string, string>>({});
  /** «راجع الأصوات»: voice questions one at a time, decided by key. */
  const [voiceMode, setVoiceMode] = useState(false);
  const setPictureError = (candidateId: string, message: string | null) =>
    setPictureErrors((current) => {
      const next = { ...current };
      if (message) next[candidateId] = message;
      else delete next[candidateId];
      return next;
    });

  // A chosen YouTube clip arrives from the fetch service a little later:
  // the batch looks again by itself until every such clip lands or fails.
  const awaitingFetch = pending.some((candidate) =>
    candidate.mediaPlan?.some((entry) => entry.pendingFetch && !entry.asset?.url),
  );
  const refresh = useRef(onChanged);
  useEffect(() => {
    refresh.current = onChanged;
  }, [onChanged]);
  useEffect(() => {
    if (!awaitingFetch) return;
    const timer = setInterval(() => void refresh.current(), 8_000);
    return () => clearInterval(timer);
  }, [awaitingFetch]);

  const checking = new Set(
    isChecking
      ? pending
          .filter(
            (candidate) =>
              !failedOddPieceSlot(candidate) && !canGoInOneClick(candidate) && isChecking(candidate),
          )
          .map((candidate) => candidate.candidateId)
      : [],
  );
  const ready = pending.filter(
    (candidate) =>
      !rejected.has(candidate.candidateId) &&
      !failedOddPieceSlot(candidate) &&
      canGoInOneClick(candidate),
  );
  const marked = pending.filter((candidate) => rejected.has(candidate.candidateId));
  const broken = pending.filter(
    (candidate) =>
      !rejected.has(candidate.candidateId) && Boolean(failedOddPieceSlot(candidate)),
  );
  const waiting = pending.filter(
    (candidate) =>
      !rejected.has(candidate.candidateId) &&
      !failedOddPieceSlot(candidate) &&
      !checking.has(candidate.candidateId) &&
      !canGoInOneClick(candidate),
  );

  const unmark = (ids: string[]) =>
    setRejected((current) => {
      const next = new Map(current);
      for (const id of ids) next.delete(id);
      return next;
    });

  /** One tap opens the reasons; a tap on a marked card takes the mark off. */
  const tapCard = (candidateId: string) => {
    if (rejected.has(candidateId)) {
      unmark([candidateId]);
      setReasonsOpen(null);
      return;
    }
    setReasonsOpen((current) => (current === candidateId ? null : candidateId));
  };

  const markRejected = (candidateId: string, reason: OwnerRejectReason) => {
    setRejected((current) => new Map(current).set(candidateId, reason));
    setReasonsOpen(null);
  };

  const runAll = async () => {
    const done: Record<string, { outcome: Outcome; note?: string }> = {};

    if (ready.length > 0) {
      const bulkItems: api.BulkApproveAndPublishItem[] = [];
      for (const candidate of ready) {
        const nonComposerMediaSteps = (
          candidate.reviewEligibility?.quickReview?.mediaSteps ?? []
        ).filter(
          (step) =>
            step.review && !isComposerClearedSlot(candidate, step.slotKey),
        );
        let mediaRevision = candidate.mediaReviewRevision ?? 0;
        if (nonComposerMediaSteps.length > 0) {
          setRunning(candidate.candidateId);
          let mediaFailed = false;
          for (const step of nonComposerMediaSteps) {
            try {
              const reviewed = await api.reviewCandidateMedia(
                candidate.candidateId,
                step.slotKey,
                {
                  expectedMediaReviewRevision: mediaRevision,
                  status: "approved",
                },
              );
              mediaRevision = reviewed.mediaReviewRevision ?? mediaRevision + 1;
            } catch (error) {
              done[candidate.candidateId] = {
                outcome: "failed",
                note: messageOf(error),
              };
              setOutcomes((current) => ({ ...current, ...done }));
              mediaFailed = true;
              break;
            }
          }
          if (mediaFailed) continue;
        }
        bulkItems.push({
          candidateId: candidate.candidateId,
          expectedRevision: candidate.reviewRevision,
          mediaReviewRevision: mediaRevision,
          approveComposerMedia: true,
        });
      }

      for (let i = 0; i < bulkItems.length; i += BULK_APPROVE_CHUNK_SIZE) {
        const chunk = bulkItems.slice(i, i + BULK_APPROVE_CHUNK_SIZE);
        setRunning(chunk[0].candidateId);
        try {
          const response = await api.bulkApproveAndPublishCandidates(chunk);
          for (const result of response.results) {
            if (result.status === "approved") {
              done[result.candidateId] = { outcome: "approved" };
            } else {
              done[result.candidateId] = {
                outcome: "failed",
                note:
                  result.errorMessage || result.errorCode || "تعذر التنفيذ",
              };
            }
          }
        } catch (error) {
          const note = messageOf(error);
          for (const item of chunk) {
            done[item.candidateId] = { outcome: "failed", note };
          }
        }
        setOutcomes((current) => ({ ...current, ...done }));
      }
    }

    for (const candidate of marked) {
      const reason = rejected.get(candidate.candidateId);
      if (!reason) continue;
      setRunning(candidate.candidateId);
      try {
        await api.rejectCandidate(
          candidate.candidateId,
          rejectionBody(candidate.reviewRevision, reason.reasonCode, reason.detail),
        );
        done[candidate.candidateId] = { outcome: "rejected" };
      } catch (error) {
        done[candidate.candidateId] = { outcome: "failed", note: messageOf(error) };
      }
      setOutcomes((current) => ({ ...current, ...done }));
    }

    setRunning(null);
    // A rejection that failed keeps its mark: without it the card falls back to
    // the default, and the next press would publish it.
    unmark(
      marked
        .map((candidate) => candidate.candidateId)
        .filter((id) => done[id]?.outcome === "rejected"),
    );
    await onChanged();
  };

  /**
   * Attaches a suggested audio clip: MyInstants MP3s are fetched server-side
   * (zero browser CORS issue); Fandom wiki Ogg clips are decoded to WAV in the
   * browser because Fandom's CDN refuses Render's datacenter IPs (D-130).
   */
  const chooseAudio = async (
    candidate: ReviewCandidate,
    downloadUrl: string,
    title: string,
    provider?: string,
    startSeconds?: number,
  ) => {
    const slot = gameplaySlot(candidate);
    if (!slot) return;
    setChoosing(candidate.candidateId);
    try {
      // YouTube: the choice is recorded and the fetch tool brings the clip.
      if (provider === "myinstants" || provider === YOUTUBE_PROVIDER) {
        await api.chooseCandidateMediaSuggestion(candidate.candidateId, slot.slotKey, {
          expectedMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
          downloadUrl,
          ...(startSeconds !== undefined ? { startSeconds } : {}),
        });
      } else {
        const wav = await audioClipToWav(downloadUrl, title);
        await api.attachCandidateMedia(
          candidate.candidateId,
          slot.slotKey,
          candidate.mediaReviewRevision ?? 0,
          wav,
          downloadUrl,
        );
      }
      await onChanged();
    } catch (error) {
      setOutcomes((current) => ({
        ...current,
        [candidate.candidateId]: { outcome: "failed", note: messageOf(error) },
      }));
    } finally {
      setChoosing(null);
    }
  };

  const uploadAudioFile = async (candidate: ReviewCandidate, file: File) => {
    const slot = gameplaySlot(candidate);
    if (!slot) return;
    setChoosing(candidate.candidateId);
    try {
      await api.attachCandidateMedia(
        candidate.candidateId,
        slot.slotKey,
        candidate.mediaReviewRevision ?? 0,
        file,
      );
      await onChanged();
    } catch (error) {
      setOutcomes((current) => ({
        ...current,
        [candidate.candidateId]: { outcome: "failed", note: messageOf(error) },
      }));
    } finally {
      setChoosing(null);
    }
  };

  /**
   * A picture card's picture, set or replaced: a suggestion already on the
   * slot, or a file from the reviewer's device. Both go through the routes the
   * detail panel uses, so the server's checks — type, size, slot contract,
   * rights — apply unchanged. The card is not marked: it stays in the batch.
   */
  const changePicture = async (
    candidate: ReviewCandidate,
    change: { kind: "suggestion"; downloadUrl: string } | { kind: "upload"; file: File },
  ) => {
    const slot = gameplaySlot(candidate);
    if (!slot) return;
    if (change.kind === "upload") {
      const problem = pictureFileProblem(change.file);
      if (problem) {
        setPictureError(candidate.candidateId, problem);
        return;
      }
    }
    setPictureError(candidate.candidateId, null);
    setChoosing(candidate.candidateId);
    try {
      if (change.kind === "suggestion") {
        await api.chooseCandidateMediaSuggestion(candidate.candidateId, slot.slotKey, {
          expectedMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
          downloadUrl: change.downloadUrl,
        });
      } else {
        await api.attachCandidateMedia(
          candidate.candidateId,
          slot.slotKey,
          candidate.mediaReviewRevision ?? 0,
          change.file,
        );
      }
      setChangingPicture((current) => (current === candidate.candidateId ? null : current));
      await onChanged();
    } catch (error) {
      setPictureError(candidate.candidateId, pictureErrorOf(error));
    } finally {
      setChoosing(null);
    }
  };

  // A card marked for rejection here stays out of the voice review.
  const voiceCandidates = pending.filter((candidate) => !rejected.has(candidate.candidateId));
  const voiceCount = voiceReviewQueue(voiceCandidates).length;

  if (voiceMode) {
    return (
      <VoiceClipReview
        candidates={voiceCandidates}
        onChanged={onChanged}
        onClose={() => setVoiceMode(false)}
      />
    );
  }

  if (!pending.length && !Object.keys(outcomes).length) return null;
  const busy = Boolean(running);

  /** Suggestions to pick from and «ارفع من جهازك», on an empty card or behind «بدّل الصورة». */
  const picturePicker = (
    candidate: ReviewCandidate,
    slot: CandidateMediaSlot,
    suggestions: NonNullable<CandidateMediaSlot["suggestions"]>,
    hasPicture: boolean,
  ) => {
    const id = candidate.candidateId;
    const saving = choosing === id;
    const rule = pictureUploadRuleOf(candidate, slot.slotKey);
    const error = pictureErrors[id];
    return (
      <div className="space-y-2" data-testid="batch-card-picture-picker">
        <p className="text-caption text-muted-foreground">
          {hasPicture
            ? suggestions.length
              ? "اختر صورة بدالها أو ارفع من جهازك:"
              : "ارفع صورة من جهازك بدالها:"
            : suggestions.length
              ? "ما فيه صورة. اختر وحدة أو ارفع من جهازك:"
              : "ما فيه صورة ولا مقترحات نظيفة. ارفع صورة من جهازك:"}
        </p>
        {suggestions.length > 0 && (
          <div className="grid grid-cols-3 gap-1">
            {suggestions.slice(0, 6).map((suggestion) => (
              <button
                key={suggestion.downloadUrl}
                type="button"
                disabled={busy || saving}
                title={suggestion.title}
                onClick={() =>
                  void changePicture(candidate, {
                    kind: "suggestion",
                    downloadUrl: suggestion.downloadUrl,
                  })
                }
                className="overflow-hidden rounded border hover:ring-2 hover:ring-primary disabled:opacity-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={suggestion.previewUrl ?? suggestion.downloadUrl}
                  alt={suggestion.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-16 w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
        {rule.supported ? (
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-caption font-medium hover:bg-muted">
            <input
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              aria-label="ارفع صورة من جهازك"
              className="sr-only"
              disabled={busy || saving}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void changePicture(candidate, { kind: "upload", file });
              }}
            />
            {saving ? "جارٍ الحفظ…" : "ارفع من جهازك"}
          </label>
        ) : (
          <p className="text-caption text-muted-foreground" data-testid="batch-card-upload-unsupported">
            {UNSUPPORTED_REASON_LABELS[rule.reason ?? ""] ?? "رفع صورة لهذه الخانة غير مدعوم بعد."}
          </p>
        )}
        {saving && !rule.supported && <p className="text-caption">جارٍ الحفظ…</p>}
        {error && (
          <p className="text-caption text-destructive" role="alert" data-testid="batch-card-picture-error">
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <section data-testid="batch-quick-review" className="space-y-4 rounded-xl border bg-card p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lead font-bold">مراجعة الدفعة</h2>
          <p className="text-small text-muted-foreground">
            {ready.length} جاهز للاعتماد
            {marked.length ? ` · ${marked.length} للرفض` : ""}
            {waiting.length ? ` · ${waiting.length} يحتاج صورة أو صوت أو مراجعة تفصيلية` : ""}
            {checking.size ? ` · ${checking.size} يفحص…` : ""}
            {broken.length ? ` · ${broken.length} فشل تجهيز صورته` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {voiceCount > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setVoiceMode(true)}
            >
              {`راجع الأصوات (${voiceCount})`}
            </Button>
          )}
          <Button
            data-testid="button-approve-batch"
            disabled={busy || ready.length + marked.length === 0}
            onClick={() => void runAll()}
          >
            <Check className="me-2 size-4" />
            {busy
              ? "جارٍ التنفيذ…"
              : marked.length
                ? `انشر ${ready.length} وارفض ${marked.length}`
                : `انشر الكل (${ready.length})`}
          </Button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {pending.map((candidate) => {
          const picture = pictureOf(candidate);
          const slot = gameplaySlot(candidate);
          const slider = closestSliderOf(candidate);
          const colourHue =
            slider?.mode === "colour-hue" &&
            typeof candidate.draft?.answerPayload?.correctValue === "number"
              ? candidate.draft.answerPayload.correctValue
              : null;
          const mark = rejected.get(candidate.candidateId);
          const isRejected = Boolean(mark);
          const stillChecking = checking.has(candidate.candidateId);
          const failedSlot = failedOddPieceSlot(candidate);
          const eligible = !failedSlot && canGoInOneClick(candidate);
          const result = outcomes[candidate.candidateId];
          const reasons = candidate.reviewEligibility?.quickReview?.reasons ?? [];
          const audio = isAudioSlot(slot, candidate);
          const suggestions = (slot?.suggestions ?? []).filter(
            (suggestion) =>
              suggestion.visualCheck?.status !== "leaks" &&
              (suggestion.mediaType === "audio") === audio,
          );
          return (
            <article
              key={candidate.candidateId}
              data-testid={`batch-card-${candidate.candidateId}`}
              data-media-failed={failedSlot ? "true" : undefined}
              data-checking={stillChecking ? "true" : undefined}
              onClick={(event) => {
                if (busy || stillChecking) return;
                if ((event.target as HTMLElement).closest(CARD_CONTROLS)) return;
                tapCard(candidate.candidateId);
              }}
              className={`flex flex-col gap-2 rounded-lg border p-3 ${
                isRejected
                  ? "border-destructive/60 bg-destructive/5 opacity-70"
                  : failedSlot
                    ? "border-destructive/60 bg-destructive/5"
                    : eligible
                      ? ""
                      : "border-dashed"
              }`}
            >
              {failedSlot ? (
                <div
                  data-testid="batch-card-media-failed"
                  className="space-y-1 rounded-md border border-destructive/40 bg-destructive/10 p-3"
                >
                  <p className="text-caption font-semibold text-destructive">فشل تجهيز الصورة</p>
                  <p className="text-small text-destructive">
                    {oddPieceFailureLabel(failedSlot.failureReason)}
                  </p>
                </div>
              ) : picture && audio ? (
                <audio
                  controls
                  preload="none"
                  src={getMediaUrl(picture)}
                  className="w-full"
                  data-testid="batch-card-audio"
                />
              ) : !picture && slot && audio ? (
                <div className="space-y-2" data-testid="batch-card-audio-suggestions">
                  {suggestions.length > 0 ? (
                    <>
                      {FETCH_TOOL_FAILURES.has(slot.failureReason ?? "") && (
                        <p className="text-small text-destructive" data-testid="batch-card-fetch-failed">
                          {FAILURE_REASON_LABELS[slot.failureReason ?? ""]}
                        </p>
                      )}
                      <p className="text-caption text-muted-foreground">ما فيه صوت. اسمع واختر واحد:</p>
                      <ul className="space-y-2">
                        {suggestions.slice(0, 6).map((suggestion) =>
                          suggestion.provider === YOUTUBE_PROVIDER ? (
                            <YoutubeAudioSuggestion
                              key={suggestion.downloadUrl}
                              suggestion={suggestion}
                              disabled={busy || choosing === candidate.candidateId}
                              waiting={slot.pendingFetch?.downloadUrl === suggestion.downloadUrl}
                              waitingStart={slot.pendingFetch?.startSeconds}
                  onChoose={(startSeconds) =>
                                void chooseAudio(
                                  candidate,
                                  suggestion.downloadUrl,
                                  suggestion.title,
                                  suggestion.provider,
                                  startSeconds,
                                )
                              }
                            />
                          ) : (
                          <li key={suggestion.downloadUrl} className="space-y-1 rounded border p-2">
                            <p className="truncate text-caption" title={suggestion.title}>
                              {suggestion.title}
                            </p>
                            <RemoteAudioPlayer
                              src={suggestion.previewUrl ?? suggestion.downloadUrl}
                              title={suggestion.title}
                              className="w-full"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy || choosing === candidate.candidateId}
                              onClick={() =>
                                void chooseAudio(
                                  candidate,
                                  suggestion.downloadUrl,
                                  suggestion.title,
                                  suggestion.provider,
                                )
                              }
                            >
                              {choosing === candidate.candidateId ? "جارٍ الرفع…" : "استخدم هذا الصوت"}
                            </Button>
                          </li>
                          ),
                        )}
                      </ul>
                    </>
                  ) : (
                    <p className="text-caption text-destructive">ما فيه صوت مرفق؛ ارفع ملف MP3 أو WAV مباشرة.</p>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-caption font-medium hover:bg-muted">
                    <input
                      type="file"
                      accept="audio/mpeg,.mp3,audio/wav,.wav"
                      className="sr-only"
                      disabled={busy || choosing === candidate.candidateId}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void uploadAudioFile(candidate, file);
                      }}
                    />
                    {choosing === candidate.candidateId ? "جارٍ الرفع…" : "رفع ملف صوتي (MP3/WAV)"}
                  </label>
                </div>
              ) : picture ? (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(picture)}
                    alt=""
                    className="h-44 w-full rounded-md bg-muted object-contain"
                  />
                  {/* «القطعة الغريبة» pairs its original with the edited picture: swapping one alone breaks the pair. */}
                  {slot && !isOddPieceCandidate(candidate) && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-expanded={changingPicture === candidate.candidateId}
                        disabled={busy || choosing === candidate.candidateId}
                        onClick={() =>
                          setChangingPicture((current) =>
                            current === candidate.candidateId ? null : candidate.candidateId,
                          )
                        }
                      >
                        {changingPicture === candidate.candidateId ? "خلّها" : "بدّل الصورة"}
                      </Button>
                      {changingPicture === candidate.candidateId &&
                        picturePicker(candidate, slot, suggestions, true)}
                    </>
                  )}
                </div>
              ) : slot ? (
                // Only a candidate whose media contract actually registers a
                // required gameplay picture is asked for one. Without this a
                // text family — «مسار اللاعب», a top-scorer recall — was told
                // in red to go upload a picture it does not want and cannot
                // use, which reads as a blocker on a card that is ready.
                picturePicker(candidate, slot, suggestions, false)
              ) : null}
              {isRepeat(candidate) && (
                <p className="rounded bg-brand-gold-tint px-2 py-1 text-caption font-semibold text-brand-bronze">
                  مكرر: هذا السؤال جا في دفعة سابقة وما اعتمدته
                </p>
              )}
              <p className="font-semibold leading-heading">{candidate.draft?.prompt?.ar ?? "—"}</p>
              {(() => {
                const dish = laTahriqhaDishOf(candidate);
                if (!dish) return null;
                // لا تحرقها: the dish at a glance — its picture (reveal only),
                // its name, and the eight cards with the five that belong.
                return (
                  <div className="space-y-2" data-testid="batch-card-dish">
                    {dish.revealPicture ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getMediaUrl(dish.revealPicture)}
                        alt={dish.dishName}
                        className="h-36 w-full rounded-md bg-muted object-contain"
                        data-testid="batch-card-dish-picture"
                      />
                    ) : (
                      <p className="text-caption text-muted-foreground">بدون صورة للطبق (اختيارية، تظهر في الكشف)</p>
                    )}
                    <p className="text-body font-bold" data-testid="batch-card-dish-name">
                      {dish.dishName}
                      {dish.dishNote && (
                        <span className="ms-2 text-small font-normal text-muted-foreground">{dish.dishNote}</span>
                      )}
                    </p>
                    {dish.typed ? (
                      // A typed dish: every key counts as correct; the room
                      // types them, so there are no traps to show.
                      <div className="space-y-1" data-testid="batch-card-dish-typed">
                        <ul className="grid grid-cols-2 gap-1">
                          {dish.typed.ingredientKeys.map((key) => (
                            <li
                              key={key}
                              data-testid="batch-card-dish-key"
                              className="flex items-center gap-1 rounded border border-brand-navy bg-muted px-2 py-1 text-small font-semibold"
                            >
                              <Check className="size-3.5 shrink-0" aria-label="صحيح" />
                              <span>{key}</span>
                            </li>
                          ))}
                        </ul>
                        {dish.typed.nameKeys.length > 0 && (
                          <p className="text-caption text-muted-foreground" data-testid="batch-card-dish-name-keys">
                            مذكور في الاسم: {dish.typed.nameKeys.join("، ")}
                          </p>
                        )}
                      </div>
                    ) : (
                    <ul className="grid grid-cols-2 gap-1" data-testid="batch-card-dish-cards">
                      {dish.cards.map((card) => (
                        <li
                          key={card.localId}
                          data-testid={`batch-card-dish-card-${card.correct ? "correct" : "trap"}`}
                          className={`flex items-center gap-1 rounded border px-2 py-1 text-small ${
                            card.correct ? "border-brand-navy bg-muted font-semibold" : "border-dashed text-muted-foreground"
                          }`}
                        >
                          {card.correct ? (
                            <Check className="size-3.5 shrink-0" aria-label="صحيحة" />
                          ) : (
                            <X className="size-3.5 shrink-0" aria-label="فخ" />
                          )}
                          <span>{card.label}</span>
                        </li>
                      ))}
                    </ul>
                    )}
                  </div>
                );
              })()}
              {(() => {
                const top5 = top5CardOf(candidate);
                if (!top5) return null;
                // أفضل 5: the whole card — the ranking and its source, the
                // five in their order, and the five traps — so one look is
                // enough to approve it.
                return (
                  <div className="space-y-2" data-testid="batch-card-top5">
                    <p className="text-small text-muted-foreground" data-testid="batch-card-top5-basis">
                      الترتيب حسب {top5.rankingBasis} ·{" "}
                      {top5.sourceUrl ? (
                        <a
                          href={top5.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="underline"
                          data-testid="batch-card-top5-source"
                        >
                          {top5.sourceLabel}
                        </a>
                      ) : (
                        <span data-testid="batch-card-top5-source">{top5.sourceLabel}</span>
                      )}
                      {top5.asOfDate && <span> ({top5.asOfDate})</span>}
                    </p>
                    <ol className="space-y-1" data-testid="batch-card-top5-ranked">
                      {top5.ranked.map((entry) => (
                        <li
                          key={entry.id}
                          data-testid={`batch-card-top5-rank-${entry.rank}`}
                          className="flex items-center gap-2 rounded border border-brand-navy bg-muted px-2 py-1 text-small font-semibold"
                        >
                          <span className="akwaan-numeral w-4 shrink-0 text-center">{entry.rank}</span>
                          <span>{entry.label}</span>
                        </li>
                      ))}
                    </ol>
                    <ul className="grid grid-cols-2 gap-1" data-testid="batch-card-top5-traps">
                      {top5.traps.map((entry) => (
                        <li
                          key={entry.id}
                          data-testid="batch-card-top5-trap"
                          className="flex items-center gap-1 rounded border border-dashed px-2 py-1 text-small text-muted-foreground"
                        >
                          <X className="size-3.5 shrink-0" aria-label="فخ" />
                          <span>{entry.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
              {(() => {
                const animal = qassaAtharAnimalOf(candidate);
                if (!animal) return null;
                // خمّن المخفي: the record a guess is compared against, value
                // by value, each with where it was read.
                return (
                  <dl className="grid grid-cols-[auto_1fr_auto] gap-x-2 gap-y-1 text-small" data-testid="batch-card-animal">
                    {animal.rows.map((row) => (
                      <div key={row.key} className="contents" data-testid={`batch-card-animal-${row.key}`}>
                        <dt className="text-muted-foreground">{row.label}</dt>
                        <dd className="font-semibold">{row.value}</dd>
                        <dd>
                          {row.source ? (
                            <a
                              href={row.source}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="text-caption underline"
                              data-testid={`batch-card-animal-source-${row.key}`}
                            >
                              المصدر
                            </a>
                          ) : (
                            <span className="text-caption text-destructive">بدون مصدر</span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                );
              })()}
              {firstNoteClueOf(candidate) && (
                // من أول نغمة: the one clue both teams see before bidding.
                <p className="text-small text-muted-foreground" data-testid="batch-card-first-note-clue">
                  {firstNoteClueOf(candidate)}
                </p>
              )}
              <p className="flex items-center gap-2 rounded bg-muted px-2 py-1 text-small" data-testid="batch-card-answer">
                {colourHue !== null && (
                  // Drawn exactly as the game draws the answer (hueColour), so
                  // the reviewer compares the picture with the colour played.
                  <span
                    aria-hidden
                    data-testid="batch-card-colour"
                    className="inline-block h-6 w-12 shrink-0 rounded border border-black/20"
                    style={{ backgroundColor: hueColour(colourHue) }}
                  />
                )}
                <span>{answerOf(candidate)}</span>
              </p>
              {stillChecking && (
                <p className="text-caption text-muted-foreground" data-testid="batch-card-checking">
                  يفحص…
                </p>
              )}
              {!eligible && !stillChecking && !isRejected && !failedSlot && (picture || !slot) && reasons.length > 0 && (
                <p className="text-caption text-brand-bronze">{reasons[0]}</p>
              )}
              {result && (
                <p className={`text-caption ${result.outcome === "failed" ? "text-destructive" : "text-brand-navy"}`}>
                  {result.outcome === "approved" ? "تم الاعتماد والنشر" : result.outcome === "rejected" ? "تم الرفض" : `فشل: ${result.note}`}
                </p>
              )}
              {(isRejected || reasonsOpen === candidate.candidateId) && (
                <div role="group" aria-label="سبب الرفض" className="flex flex-wrap gap-1">
                  {OWNER_REJECT_REASONS.map((reason) => (
                    <Button
                      key={reason.key}
                      type="button"
                      size="sm"
                      variant={mark?.key === reason.key ? "destructive" : "outline"}
                      aria-pressed={mark?.key === reason.key}
                      disabled={busy}
                      onClick={() => markRejected(candidate.candidateId, reason)}
                    >
                      {reason.label}
                    </Button>
                  ))}
                </div>
              )}
              <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-expanded={isRejected ? undefined : reasonsOpen === candidate.candidateId}
                  disabled={busy || stillChecking}
                  onClick={() => tapCard(candidate.candidateId)}
                >
                  <X className="me-1 size-4" /> {isRejected ? "تراجع" : "رفض"}
                </Button>
                <button
                  type="button"
                  className="text-caption text-muted-foreground underline"
                  disabled={busy}
                  onClick={() => onOpenDetail(candidate.candidateId)}
                >
                  تفاصيل
                </button>
              </div>
              {running === candidate.candidateId && <p className="text-caption text-muted-foreground">جارٍ…</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}

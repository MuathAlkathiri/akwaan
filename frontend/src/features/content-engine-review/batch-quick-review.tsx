"use client";

import { type Dispatch, type SetStateAction, useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMediaUrl } from "@/lib/api/media-url";
import * as api from "./api";
import { RevealSound } from "./candidate-media-viewer";
import { audioClipToWav } from "./audio-clip-to-wav";
import {
  ACCEPTED_IMAGE_TYPES,
  FAILURE_REASON_LABELS,
  UNSUPPORTED_REASON_LABELS,
} from "./candidate-media-panel";
import {
  CandidateQuestionView,
  gameplaySlot,
  isAudioSlot,
  pictureOf,
} from "./candidate-question-view";
import {
  mediaStepsOf,
  messageOf,
  NOT_REJECTED,
  prepareBulkItem,
  refusalOfError,
  refusalOfResult,
} from "./publish-candidate";
import {
  rejectReasonsOf,
  type OwnerRejectReason,
  type RejectMarks,
  rejectionBody,
} from "./reject-reasons";
import { CheckNotes, SearchWarning } from "./search-warning";
import type { CandidateMediaSlot, CandidateMediaSuggestion, ReviewCandidate } from "./types";
import { VoiceClipReview } from "./voice-clip-review";
import { voiceReviewQueue } from "./voice-clip-review-queue";
import { RemoteAudioPlayer } from "@/features/content-engine-review/remote-audio-player";
import {
  clipKey,
  clipOf,
  clipOnItsWay,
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

export { answerOf } from "./candidate-question-view";

type Outcome = "approved" | "rejected" | "failed";

/** Accepted on its own, with its warning in view, never with the whole batch. */
const acceptedAlone = (candidate: ReviewCandidate): boolean =>
  Boolean(candidate.searchContradiction || candidate.checkNotes?.some((note) => note.alone));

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

const canGoInOneClick = (candidate: ReviewCandidate): boolean => {
  const quick = candidate.reviewEligibility?.quickReview;
  return Boolean(quick?.eligible || quick?.eligibleWithMediaSteps);
};

const BULK_APPROVE_CHUNK_SIZE = 50;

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
    candidate.mediaPlan?.some((entry) => entry.pendingFetch),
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
  const acceptable = pending.filter(
    (candidate) =>
      !rejected.has(candidate.candidateId) &&
      !failedOddPieceSlot(candidate) &&
      canGoInOneClick(candidate),
  );
  // One tap for the whole batch must not accept what the search disagrees
  // with: the owner accepts that one alone, with its warning in view.
  // Nor one with a second right option, an unproven «never» or an old number.
  const ready = acceptable.filter((candidate) => !acceptedAlone(candidate));
  const contradicted = acceptable.filter((candidate) => candidate.searchContradiction).length;
  const unsettled = acceptable.length - ready.length - contradicted;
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
        if (mediaStepsOf(candidate).length > 0) setRunning(candidate.candidateId);
        try {
          bulkItems.push(await prepareBulkItem(candidate));
        } catch (error) {
          done[candidate.candidateId] = { outcome: "failed", note: refusalOfError(error) };
          setOutcomes((current) => ({ ...current, ...done }));
        }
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
              done[result.candidateId] = { outcome: "failed", note: refusalOfResult(result) };
            }
          }
        } catch (error) {
          const note = refusalOfError(error);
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
          rejectionBody(candidate.reviewRevision, reason.reasonCode, reason.detail, null, reason.blockSongs),
        );
        done[candidate.candidateId] = { outcome: "rejected" };
      } catch (error) {
        done[candidate.candidateId] = {
          outcome: "failed",
          note: refusalOfError(error, NOT_REJECTED),
        };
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
    durationSeconds?: number,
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
          ...(durationSeconds !== undefined ? { durationSeconds } : {}),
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

  /** One YouTube result of an audio card, to choose or to cut differently. */
  const youtubeRow = (
    candidate: ReviewCandidate,
    slot: CandidateMediaSlot,
    suggestion: CandidateMediaSuggestion,
  ) => {
    const clip = clipOf(slot, suggestion.downloadUrl);
    return (
      <YoutubeAudioSuggestion
        key={clipKey(suggestion.downloadUrl, clip)}
        suggestion={suggestion}
        disabled={running !== null || choosing === candidate.candidateId}
        clip={clip}
        waiting={slot.pendingFetch?.downloadUrl === suggestion.downloadUrl}
        waitingStart={slot.pendingFetch?.startSeconds}
        onChoose={(startSeconds, durationSeconds) =>
          void chooseAudio(
            candidate,
            suggestion.downloadUrl,
            suggestion.title,
            suggestion.provider,
            startSeconds,
            durationSeconds,
          )
        }
      />
    );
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
            {contradicted ? ` · ${contradicted} البحث يخالف جوابه` : ""}
            {unsettled ? ` · ${unsettled} يبي نظرك` : ""}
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
                    : eligible && !acceptedAlone(candidate)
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
                <div className="space-y-2">
                  <audio
                    controls
                    preload="none"
                    src={getMediaUrl(picture)}
                    className="w-full"
                    data-testid="batch-card-audio"
                  />
                  <RevealSound draft={candidate.draft} />
                  {clipOnItsWay(slot) && (
                    <p className="text-caption text-muted-foreground" data-testid="batch-card-clip-waiting">
                      {clipOnItsWay(slot)} اللي تسمعه الحين هو القديم.
                    </p>
                  )}
                  {slot && suggestions.some(({ provider }) => provider === YOUTUBE_PROVIDER) && (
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
                        {changingPicture === candidate.candidateId ? "خلّه" : "عدّل المقطع"}
                      </Button>
                      {changingPicture === candidate.candidateId && (
                        <ul className="space-y-2">
                          {suggestions
                            .filter(({ provider }) => provider === YOUTUBE_PROVIDER)
                            // The recording it was cut from comes first.
                            .sort(
                              (a, b) =>
                                Number(Boolean(clipOf(slot, b.downloadUrl))) -
                                Number(Boolean(clipOf(slot, a.downloadUrl))),
                            )
                            .slice(0, 6)
                            .map((suggestion) => youtubeRow(candidate, slot, suggestion))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              ) : !picture && slot && audio ? (
                <div className="space-y-2" data-testid="batch-card-audio-suggestions">
                  {suggestions.length > 0 ? (
                    <>
                      {FETCH_TOOL_FAILURES.has(slot.failureReason ?? "") && (
                        <p className="text-small text-destructive" data-testid="batch-card-fetch-failed">
                          {FAILURE_REASON_LABELS[slot.failureReason ?? ""]}
                        </p>
                      )}
                      {clipOnItsWay(slot) ? (
                        <p className="text-small" data-testid="batch-card-clip-waiting">
                          {clipOnItsWay(slot)}
                        </p>
                      ) : (
                        <p className="text-caption text-muted-foreground">ما فيه صوت. اسمع واختر واحد:</p>
                      )}
                      <ul className="space-y-2">
                        {suggestions.slice(0, 6).map((suggestion) =>
                          suggestion.provider === YOUTUBE_PROVIDER ? (
                            youtubeRow(candidate, slot, suggestion)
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
              <CandidateQuestionView candidate={candidate} />
              <CheckNotes notes={candidate.checkNotes} />
              {candidate.searchContradiction && (
                <SearchWarning sources={candidate.searchContradiction.sources} />
              )}
              {acceptedAlone(candidate) && eligible && !isRejected && (
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center text-small font-bold underline"
                  disabled={busy}
                  onClick={() => onOpenDetail(candidate.candidateId)}
                >
                  افتحه واقبله
                </button>
              )}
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
                  {rejectReasonsOf(candidate).map((reason) => (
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

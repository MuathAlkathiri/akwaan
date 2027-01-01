"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getMediaUrl } from "@/lib/api/media-url";
import * as api from "./api";
import { answerOf } from "./batch-quick-review";
import { messageOf, NOT_REJECTED, refusalOfError, refusalOfResult, warningShown } from "./publish-candidate";
import { rejectionBody } from "./reject-reasons";
import { CheckNotes, SearchWarning } from "./search-warning";
import type { CandidatePreparedClip, ReviewCandidate } from "./types";
import { type VoiceReviewItem, voiceReviewQueue } from "./voice-clip-review-queue";
import { YOUTUBE_PROVIDER, YoutubeAudioSuggestion } from "./youtube-audio-suggestion";

/**
 * Voice questions one at a time (owner, 2026-12-18): the prepared clip plays,
 * and one key decides. Enter takes the clip and approves the question; the
 * other keys move between clips and questions, replay, or reject.
 *
 * The order is fixed when a question first appears, so a decided question
 * keeps its place: ← can go back to it after a refresh has dropped it from the
 * pending list.
 */

type Outcome = "approved" | "rejected" | "chosen" | "failed";

const OUTCOME_LABELS: Record<Outcome, string> = {
  approved: "انعتمد ✓",
  rejected: "انرفض",
  chosen: "اخترت نتيجة · بانتظار الجلب",
  failed: "انربط المقطع وما انعتمد السؤال — كمّله من صندوق المراجعة",
};

/** Where a key belongs to the field being typed in, never to the review. */
const TYPING_TARGETS =
  "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof Element && Boolean(target.closest(TYPING_TARGETS));

const REJECT_DETAIL = "ما فيه مقطع صوت صالح";

const badgeOf = (clip: CandidatePreparedClip): string =>
  clip.voiceOk === true
    ? "✓ صوت شخصية"
    : clip.voiceOk === false
      ? `⚠ ${clip.checkNote ?? "يمكن مو صوت شخصية"}`
      : "ما تأكدنا";

export function VoiceClipReview({
  candidates,
  onChanged,
  onClose,
}: {
  candidates: ReviewCandidate[];
  onChanged: () => Promise<unknown> | void;
  onClose: () => void;
}) {
  const live = useMemo(() => voiceReviewQueue(candidates), [candidates]);
  const [order, setOrder] = useState<string[]>(() =>
    live.map((item) => item.candidate.candidateId),
  );
  const [decided, setDecided] = useState<
    Record<string, { outcome: Outcome; item: VoiceReviewItem; note?: string }>
  >({});
  const [index, setIndex] = useState(0);
  const [clipAt, setClipAt] = useState<Record<string, number>>({});
  const [listOpen, setListOpen] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  /**
   * Set the moment a decision starts, before React renders again: a second
   * key press in the same tick must not decide the next question unheard.
   */
  const busyRef = useRef(false);
  const begin = (): boolean => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    return true;
  };
  const finish = () => {
    busyRef.current = false;
    setBusy(false);
  };
  const audioRef = useRef<HTMLAudioElement>(null);

  // Session order: questions already seen keep their place (decided ones too);
  // new ones join at the end in queue order.
  const items = useMemo(() => {
    const liveById = new Map(live.map((item) => [item.candidate.candidateId, item]));
    const kept = order.filter((id) => liveById.has(id) || decided[id]);
    const added = live
      .map((item) => item.candidate.candidateId)
      .filter((id) => !order.includes(id));
    return [...kept, ...added].flatMap((id) => {
      const item = liveById.get(id) ?? decided[id]?.item;
      return item ? [item] : [];
    });
  }, [live, order, decided]);
  const itemIds = items.map((item) => item.candidate.candidateId).join("\n");
  useEffect(() => {
    setOrder((current) => (current.join("\n") === itemIds ? current : itemIds ? itemIds.split("\n") : []));
  }, [itemIds]);

  const refresh = useRef(onChanged);
  useEffect(() => {
    refresh.current = onChanged;
  }, [onChanged]);
  const reload = () => void Promise.resolve(refresh.current()).catch(() => undefined);

  // The fetch tool is still cutting clips: look again until it is done.
  const anyPreparing = live.some((item) => item.state === "preparing");
  useEffect(() => {
    if (!anyPreparing) return;
    const timer = setInterval(reload, 8_000);
    return () => clearInterval(timer);
  }, [anyPreparing]);

  const at = Math.min(index, items.length);
  const current: VoiceReviewItem | undefined = items[at];
  const id = current?.candidate.candidateId ?? "";
  const done = current ? decided[id] : undefined;
  const clips = current?.slot.preparedClips ?? [];
  const clipIndex = clips.length ? (clipAt[id] ?? 0) % clips.length : 0;
  const clip = clips[clipIndex];
  const results = (current?.slot.suggestions ?? [])
    .filter((suggestion) => suggestion.provider === YOUTUBE_PROVIDER)
    .slice(0, 6);
  const showList = current?.state === "manual" || Boolean(listOpen[id]);

  const setError = (candidateId: string, message: string | null) =>
    setErrors((existing) => {
      const next = { ...existing };
      if (message) next[candidateId] = message;
      else delete next[candidateId];
      return next;
    });

  const decide = (item: VoiceReviewItem, outcome: Outcome, note?: string) =>
    setDecided((existing) => ({
      ...existing,
      [item.candidate.candidateId]: { outcome, item, ...(note ? { note } : {}) },
    }));

  const approve = async (item: VoiceReviewItem, chosen: CandidatePreparedClip) => {
    const { candidate, slot } = item;
    if (!begin()) return;
    setError(candidate.candidateId, null);
    try {
      let mediaReviewRevision: number;
      try {
        const attached = await api.choosePreparedClip(candidate.candidateId, slot.slotKey, {
          expectedMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
          audioUrl: chosen.audioUrl,
        });
        mediaReviewRevision = attached.mediaReviewRevision ?? (candidate.mediaReviewRevision ?? 0) + 2;
      } catch (error) {
        setError(candidate.candidateId, refusalOfError(error, "ما انربط المقطع."));
        return;
      }
      // The clip is attached from here on: whatever the approval says, the
      // question has left this screen's automatic path.
      try {
        const response = await api.bulkApproveAndPublishCandidates([
          {
            candidateId: candidate.candidateId,
            expectedRevision: candidate.reviewRevision,
            mediaReviewRevision,
            approveComposerMedia: true,
            ...warningShown(candidate),
          },
        ]);
        const result =
          response.results.find((entry) => entry.candidateId === candidate.candidateId) ??
          response.results[0];
        if (result?.status === "approved") {
          decide(item, "approved");
          setIndex(at + 1);
        } else {
          const note = refusalOfResult(result);
          decide(item, "failed", note);
          setError(candidate.candidateId, note);
        }
      } catch (error) {
        const note = refusalOfError(error);
        decide(item, "failed", note);
        setError(candidate.candidateId, note);
      }
      reload();
    } finally {
      finish();
    }
  };

  const reject = async (item: VoiceReviewItem) => {
    const { candidate } = item;
    if (!begin()) return;
    setError(candidate.candidateId, null);
    try {
      await api.rejectCandidate(
        candidate.candidateId,
        rejectionBody(candidate.reviewRevision, "LOW_QUALITY", REJECT_DETAIL),
      );
      decide(item, "rejected");
      setIndex(at + 1);
      reload();
    } catch (error) {
      setError(candidate.candidateId, refusalOfError(error, NOT_REJECTED));
    } finally {
      finish();
    }
  };

  /** Today's YouTube choice, as the batch card makes it; the fetch tool brings it. */
  const chooseResult = async (
    item: VoiceReviewItem,
    downloadUrl: string,
    startSeconds?: number,
    durationSeconds?: number,
  ) => {
    const { candidate, slot } = item;
    if (!begin()) return;
    setError(candidate.candidateId, null);
    try {
      await api.chooseCandidateMediaSuggestion(candidate.candidateId, slot.slotKey, {
        expectedMediaReviewRevision: candidate.mediaReviewRevision ?? 0,
        downloadUrl,
        ...(startSeconds !== undefined ? { startSeconds } : {}),
        ...(durationSeconds !== undefined ? { durationSeconds } : {}),
      });
      decide(item, "chosen");
      setIndex(at + 1);
      reload();
    } catch (error) {
      setError(candidate.candidateId, messageOf(error));
    } finally {
      finish();
    }
  };

  const replay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    try {
      // The browser may refuse to play before a user gesture; a key press is one.
      void Promise.resolve(audio.play()).catch(() => undefined);
    } catch {
      // Older engines throw instead of rejecting.
    }
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target)) return;
    // A held key repeats: it must never decide question after question.
    if (event.repeat) {
      if (event.key === " " || event.key === "Enter") event.preventDefault();
      return;
    }
    const key = event.key;
    // Enter on a focused link opens it; it must not publish the question.
    if (key === "Enter" && event.target instanceof Element && event.target.closest("a")) return;
    if (key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (!current) return;
    if (key === "Enter") {
      event.preventDefault();
      if (busyRef.current) return;
      // Decided, or no clip to approve yet (still preparing, or left to the
      // owner's own pick): Enter only moves on, so no question can block.
      if (done || !clip) setIndex(at + 1);
      else void approve(current, clip);
    } else if (key === "ArrowRight") {
      event.preventDefault();
      if (clips.length > 1) setClipAt((existing) => ({ ...existing, [id]: (clipIndex + 1) % clips.length }));
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      // A decision in flight moves on from the question it started on.
      if (!busyRef.current) setIndex(Math.max(0, at - 1));
    } else if (key === " " || key === "Spacebar") {
      event.preventDefault();
      replay();
    } else if (key === "x" || key === "X" || event.code === "KeyX") {
      event.preventDefault();
      if (!busyRef.current && !done) void reject(current);
    }
  };
  const keyHandler = useRef(onKey);
  useEffect(() => {
    keyHandler.current = onKey;
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyHandler.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <section data-testid="voice-clip-review" className="space-y-4 rounded-xl border bg-card p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            رجوع
          </Button>
          {current && (
            <span className="text-small text-muted-foreground" dir="ltr">
              {`${at + 1}/${items.length}`}
            </span>
          )}
        </div>
        <p className="text-caption text-muted-foreground">
          Enter اعتمد/التالي · → المقطع التالي · مسافة أعد · X ارفض · ← السابق
        </p>
      </header>

      {!current ? (
        <p className="text-small text-muted-foreground">خلصت الأصوات</p>
      ) : (
        <article className="space-y-3" data-testid="voice-review-question">
          <p className="text-lead font-semibold leading-heading">
            {current.candidate.draft?.prompt?.ar ?? "—"}
          </p>
          <p className="rounded bg-muted px-2 py-1 text-small">{answerOf(current.candidate)}</p>
          {current.candidate.searchContradiction && (
            <SearchWarning sources={current.candidate.searchContradiction.sources} />
          )}
          <CheckNotes notes={current.candidate.checkNotes} />

          {current.state === "preparing" && !clip ? (
            <p className="text-small text-muted-foreground">يتجهّز…</p>
          ) : null}
          {current.state === "manual" && !clip ? (
            <p className="text-small text-muted-foreground">ما لقينا مقطع جاهز — اختر من النتائج</p>
          ) : null}

          {clip ? (
            <div className="space-y-1.5">
              <audio
                key={clip.audioUrl}
                ref={audioRef}
                autoPlay={!done}
                controls
                src={getMediaUrl(clip.audioUrl)}
                className="w-full"
                data-testid="voice-review-audio"
              />
              <div className="flex flex-wrap items-center gap-2 text-caption">
                <span
                  className={`rounded border px-1.5 py-0.5 ${
                    clip.voiceOk === false
                      ? "border-destructive/60 text-destructive"
                      : "text-muted-foreground"
                  }`}
                >
                  {badgeOf(clip)}
                </span>
                <span className="text-muted-foreground">{`مقطع ${clipIndex + 1}/${clips.length}`}</span>
              </div>
              {clip.transcript ? (
                <p className="text-small text-muted-foreground">{clip.transcript}</p>
              ) : null}
            </div>
          ) : null}

          {done ? (
            <p className="text-small font-medium" data-testid="voice-review-outcome">
              {OUTCOME_LABELS[done.outcome]}
            </p>
          ) : null}
          {errors[id] ? (
            <p className="text-caption text-destructive" role="alert">
              {errors[id]}
            </p>
          ) : null}

          {!done && current.state !== "manual" && results.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-expanded={showList}
              onClick={() => setListOpen((existing) => ({ ...existing, [id]: !existing[id] }))}
            >
              خيارات ثانية
            </Button>
          ) : null}
          {!done && showList ? (
            <ul className="space-y-2">
              {results.map((suggestion) => (
                <YoutubeAudioSuggestion
                  key={suggestion.downloadUrl}
                  suggestion={suggestion}
                  disabled={busy}
                  waiting={current.slot.pendingFetch?.downloadUrl === suggestion.downloadUrl}
                  waitingStart={current.slot.pendingFetch?.startSeconds}
                  onChoose={(startSeconds, durationSeconds) =>
                    void chooseResult(current, suggestion.downloadUrl, startSeconds, durationSeconds)
                  }
                />
              ))}
            </ul>
          ) : null}
        </article>
      )}
    </section>
  );
}

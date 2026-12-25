"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CandidateMediaSlot, CandidateMediaSuggestion, ClipWindow } from "./types";

export const YOUTUBE_PROVIDER = "youtube";

const videoIdOf = (url: string): string | null =>
  /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})$/.exec(
    url,
  )?.[1] ?? null;

/**
 * The start a reviewer typed: seconds ("95") or minutes and seconds ("1:35"),
 * in Latin or Arabic digits. Anything else is `undefined`, and the card says
 * so: a start that was silently dropped left the server to guess (staging,
 * 2026-12-11). Tenths are read only after a colon ("0:41.5"): a dot alone
 * stands between minutes and seconds.
 */
export const parseStartSeconds = (raw: string): number | undefined => {
  const text = raw
    .trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٫،]/g, ".");
  const plain = /^(\d{1,4})$/.exec(text);
  if (plain) return Number(plain[1]);
  const clocked = /^(\d{1,2})[:.]([0-5]?\d)$/.exec(text) ?? /^(\d{1,2}):([0-5]?\d\.\d)$/.exec(text);
  if (clocked) return Number(clocked[1]) * 60 + Number(clocked[2]);
  return undefined;
};

export const START_TIME_PRESETS = [0, 15, 30, 45, 60] as const;

export const clock = (seconds: number): string => {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const tenth = (seconds: number): number => Math.round(seconds * 10) / 10;

/** `clock`, with the tenths a clip's edges need: 41.5 is «0:41.5». */
export const clipClock = (seconds: number): string => {
  const tenths = Math.round(seconds * 10);
  const rest = tenths % 10;
  return clock((tenths - rest) / 10) + (rest ? `.${rest}` : "");
};

/** What the server takes for one clip. */
const MIN_CLIP_SECONDS = 1;
const MAX_CLIP_SECONDS = 30;

/** Marks a clip the engine heard and chose by itself. */
const ENGINE_LISTEN = "engine:listen";

/** The part of this result the slot plays, or waits for; the newest choice first. */
export const clipOf = (
  slot: Pick<CandidateMediaSlot, "pendingFetch" | "provenance"> | null | undefined,
  downloadUrl: string,
): ClipWindow | undefined => {
  const pending = slot?.pendingFetch;
  if (pending) {
    const { startSeconds, durationSeconds } = pending;
    return pending.downloadUrl === downloadUrl && startSeconds !== undefined && durationSeconds !== undefined
      ? { startSeconds, durationSeconds }
      : undefined;
  }
  return slot?.provenance?.sourceUrl === downloadUrl ? slot.provenance.clip : undefined;
};

/** Changes with the clip, so the fields open again on the new one. */
export const clipKey = (downloadUrl: string, clip?: ClipWindow): string =>
  clip ? `${downloadUrl}#${clip.startSeconds}+${clip.durationSeconds}` : downloadUrl;

/** One line for a slot whose clip is on its way; null when none is. */
export const clipOnItsWay = (slot: Pick<CandidateMediaSlot, "pendingFetch"> | null | undefined): string | null =>
  !slot?.pendingFetch
    ? null
    : slot.pendingFetch.chosenBy === ENGINE_LISTEN
      ? "المحرك سمع النتائج واختار مقطع، وهو في الطريق من جهازك."
      : "المقطع اللي اخترته في الطريق من جهازك.";

export const initialStartInput = (
  defaultStartSeconds?: number,
  waitingStart?: number,
): string => {
  if (
    waitingStart === undefined &&
    typeof defaultStartSeconds === "number" &&
    Number.isFinite(defaultStartSeconds) &&
    defaultStartSeconds >= 0
  ) {
    return clock(defaultStartSeconds);
  }
  return "";
};

export const buildYoutubeEmbedUrl = (
  videoId: string,
  startSeconds?: number,
): string => {
  const params = new URLSearchParams({ autoplay: "1" });
  if (
    typeof startSeconds === "number" &&
    Number.isFinite(startSeconds) &&
    startSeconds >= 0
  ) {
    params.set("start", String(Math.floor(startSeconds)));
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
};

/**
 * One YouTube result offered to an audio slot. The reviewer listens in
 * YouTube's own player (loaded only on click) and chooses; the sound itself
 * is brought later by the fetch tool, so choosing marks the slot as waiting.
 */
export function YoutubeAudioSuggestion({
  suggestion,
  disabled,
  waiting,
  waitingStart,
  defaultStartSeconds,
  clip,
  onChoose,
}: {
  suggestion: CandidateMediaSuggestion;
  disabled: boolean;
  /** This result is the one already chosen and waiting to be fetched. */
  waiting: boolean;
  /** The start recorded with that choice, if the reviewer gave one. */
  waitingStart?: number;
  /** Optional default start time in seconds (used when `waitingStart` is unset). */
  defaultStartSeconds?: number;
  /** The part of this result the question plays or waits for (`clipOf`). */
  clip?: ClipWindow;
  onChoose: (startSeconds?: number, durationSeconds?: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(() =>
    clip ? clipClock(clip.startSeconds) : initialStartInput(defaultStartSeconds, waitingStart),
  );
  const [end, setEnd] = useState(() =>
    clip ? clipClock(clip.startSeconds + clip.durationSeconds) : "",
  );
  const [embedStart, setEmbedStart] = useState<number | undefined>(() =>
    clip ? clip.startSeconds : waitingStart === undefined ? defaultStartSeconds : undefined,
  );
  const [embedNonce, setEmbedNonce] = useState(0);
  const id = videoIdOf(suggestion.downloadUrl);
  const startSeconds = parseStartSeconds(start);
  const unread = start.trim() !== "" && startSeconds === undefined;
  const endSeconds = parseStartSeconds(end);
  const duration =
    startSeconds === undefined || endSeconds === undefined ? undefined : tenth(endSeconds - startSeconds);
  const endProblem =
    end.trim() === ""
      ? null
      : endSeconds === undefined
        ? "اكتب النهاية 95 أو 1:35"
        : unread
          ? null
          : duration === undefined
            ? "اكتب البداية مع النهاية"
            : duration < MIN_CLIP_SECONDS
              ? "النهاية لازم تكون بعد البداية"
              : duration > MAX_CLIP_SECONDS
                ? `المقطع ما يزيد عن ${MAX_CLIP_SECONDS} ثانية`
                : null;

  const handleOpenPlayer = () => {
    setEmbedStart(startSeconds);
    setOpen(true);
  };

  const handlePresetClick = (presetSeconds: number) => {
    setStart(clock(presetSeconds));
    if (open) {
      setEmbedStart(presetSeconds);
      setEmbedNonce((nonce) => nonce + 1);
    }
  };

  return (
    <li
      className="space-y-1.5 rounded-md border bg-background p-2"
      data-testid="media-youtube-suggestion"
    >
      <p className="text-small" title={suggestion.title}>
        {suggestion.title}
        {suggestion.durationSeconds ? (
          <span className="ms-1.5 text-caption text-muted-foreground" dir="ltr">
            {clock(suggestion.durationSeconds)}
          </span>
        ) : null}
      </p>
      {open && id ? (
        <iframe
          key={`${id}-${embedStart ?? "auto"}-${embedNonce}`}
          title={suggestion.title}
          src={buildYoutubeEmbedUrl(id, embedStart)}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video w-full max-w-sm rounded"
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {id && !open ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleOpenPlayer}
          >
            اسمع
          </Button>
        ) : null}
        <label className="flex items-center gap-1 text-caption text-muted-foreground">
          يبدأ من الثانية
          <input
            inputMode="numeric"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            placeholder="تلقائي"
            aria-invalid={unread}
            className={`w-16 rounded border bg-background px-1.5 py-0.5 text-center text-caption ${unread ? "border-destructive" : ""}`}
            dir="ltr"
          />
          {startSeconds !== undefined ? (
            <span dir="ltr">= {clipClock(startSeconds)}</span>
          ) : unread ? (
            <span className="text-destructive">اكتبها 95 أو 1:35</span>
          ) : null}
        </label>
        <label className="flex items-center gap-1 text-caption text-muted-foreground">
          ينتهي عند
          <input
            inputMode="numeric"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            placeholder="تلقائي"
            aria-invalid={Boolean(endProblem)}
            className={`w-16 rounded border bg-background px-1.5 py-0.5 text-center text-caption ${endProblem ? "border-destructive" : ""}`}
            dir="ltr"
          />
          {duration !== undefined && !endProblem ? <span>{`${duration} ثانية`}</span> : null}
        </label>
        {endProblem ? (
          <span role="alert" className="text-caption text-destructive">
            {endProblem}
          </span>
        ) : null}
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="بدايات سريعة"
          data-testid="media-youtube-start-presets"
        >
          {START_TIME_PRESETS.map((presetSeconds) => {
            const active = startSeconds === presetSeconds;
            return (
              <button
                key={presetSeconds}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => handlePresetClick(presetSeconds)}
                dir="ltr"
                className={`rounded border px-1.5 py-0.5 text-caption transition-colors disabled:opacity-50 ${
                  active
                    ? "border-primary bg-primary/10 font-medium text-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {clock(presetSeconds)}
              </button>
            );
          })}
        </div>
        <Button
          type="button"
          size="sm"
          variant={waiting ? "secondary" : "outline"}
          disabled={disabled || unread || Boolean(endProblem)}
          onClick={() => onChoose(startSeconds, duration)}
        >
          {waiting
            ? `مختار · بانتظار الجلب${waitingStart !== undefined ? ` · من ${clipClock(waitingStart)}` : " · بدون بداية"}${clip ? ` إلى ${clipClock(clip.startSeconds + clip.durationSeconds)}` : ""}`
            : clip
              ? "اقطعه من جديد"
              : "اختر هذا"}
        </Button>
        <a
          href={suggestion.pageUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="text-caption underline"
        >
          يوتيوب
        </a>
      </div>
    </li>
  );
}

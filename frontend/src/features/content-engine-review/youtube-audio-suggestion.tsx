"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CandidateMediaSuggestion } from "./types";

export const YOUTUBE_PROVIDER = "youtube";

const videoIdOf = (url: string): string | null =>
  /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})$/.exec(
    url,
  )?.[1] ?? null;

/**
 * The start a reviewer typed: seconds ("95") or minutes and seconds ("1:35"),
 * in Latin or Arabic digits. Anything else is `undefined`, and the card says
 * so: a start that was silently dropped left the server to guess (staging,
 * 2026-12-11).
 */
export const parseStartSeconds = (raw: string): number | undefined => {
  const text = raw
    .trim()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٫،.]/g, ":");
  const plain = /^(\d{1,4})$/.exec(text);
  if (plain) return Number(plain[1]);
  const clocked = /^(\d{1,2}):([0-5]?\d)$/.exec(text);
  if (clocked) return Number(clocked[1]) * 60 + Number(clocked[2]);
  return undefined;
};

const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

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
  onChoose,
}: {
  suggestion: CandidateMediaSuggestion;
  disabled: boolean;
  /** This result is the one already chosen and waiting to be fetched. */
  waiting: boolean;
  /** The start recorded with that choice, if the reviewer gave one. */
  waitingStart?: number;
  onChoose: (startSeconds?: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("");
  const id = videoIdOf(suggestion.downloadUrl);
  const startSeconds = parseStartSeconds(start);
  const unread = start.trim() !== "" && startSeconds === undefined;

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
          title={suggestion.title}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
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
            onClick={() => setOpen(true)}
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
            <span dir="ltr">= {clock(startSeconds)}</span>
          ) : unread ? (
            <span className="text-destructive">اكتبها 95 أو 1:35</span>
          ) : null}
        </label>
        <Button
          type="button"
          size="sm"
          variant={waiting ? "secondary" : "outline"}
          disabled={disabled || unread}
          onClick={() => onChoose(startSeconds)}
        >
          {waiting
            ? `مختار · بانتظار الجلب${waitingStart !== undefined ? ` · من ${clock(waitingStart)}` : " · بدون بداية"}`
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

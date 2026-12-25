"use client";

import { BookOpen } from "lucide-react";
import { Spark } from "@/components/akwaan/sticker";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import { KeyWordTitle } from "@/features/live-game-session/match/components/key-word-title";

/**
 * The pre-challenge screen when the explainer is not playing.
 *
 * The room has met this challenge before, or there is no example to play, and
 * the screen still belongs to the challenge that is about to start: the same
 * charcoal card the scene lives in, with the challenge named, its one line, and
 * the way back to the rules. Without it the page is a band, a stray button and a
 * lot of nothing.
 */
export function ExplainerClosed({
  challengeName,
  line,
  onReplay,
  note,
}: {
  challengeName: string;
  /** The challenge's own line, when the content has one. */
  line?: string;
  /** Absent when there is no explainer to replay. */
  onReplay?: () => void;
  /** A quiet line for the host: why there is nothing to watch. */
  note?: string;
}) {
  return (
    <LookStage
      data-testid="explainer-closed"
      className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-5 rounded-[26px] px-8 py-9 text-center"
    >
      <span
        aria-hidden
        className="grid size-24 place-items-center rounded-full bg-[var(--look-gold)] text-[color:var(--look-ink)]"
      >
        <Spark className="size-12" />
      </span>
      <KeyWordTitle as="h2" text={challengeName} />
      <p className="max-w-[46rem] text-lead font-semibold text-[color:var(--look-on)]">
        {line ?? "جاهزين؟ اضغطوا «ابدأ التحدي» من الشاشة الرئيسية."}
      </p>
      {note && (
        <p
          role="status"
          className="text-small font-bold text-[color:var(--look-on-soft)]"
          data-testid="explainer-closed-note"
        >
          {note}
        </p>
      )}
      {onReplay && (
        <LookButton
          tone="quiet"
          data-testid="explainer-replay"
          onClick={onReplay}
          className="gap-2.5"
        >
          <BookOpen className="size-5" aria-hidden />
          ذكّرني بالقواعد
        </LookButton>
      )}
    </LookStage>
  );
}

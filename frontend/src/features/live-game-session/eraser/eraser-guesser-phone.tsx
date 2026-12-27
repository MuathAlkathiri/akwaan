"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { ERASER_GUESS_LENGTH } from "../match/eraser.presentation";
import { PHONE_FIELD } from "../components/phone-look";
import { EraserBoard } from "./eraser-board";
import {
  EraserPhonePage,
  GuardBar,
  type PhoneTimer,
} from "./eraser-phone-parts";
import styles from "./eraser.module.css";
import type { EraserDrawing } from "./use-eraser-drawing";

/** The word's letters: a place for each, filled as they are shown. */
export function WordLetters({
  letters,
  large = false,
}: {
  letters: readonly (string | null)[];
  large?: boolean;
}) {
  if (!letters.length) return null;
  // A word never breaks across two lines, so each one is its own group.
  const words = letters.reduce<(string | null)[][]>(
    (all, letter) => {
      if (letter === " ") all.push([]);
      else all[all.length - 1].push(letter);
      return all;
    },
    [[]],
  );
  return (
    <span
      role="img"
      aria-label={`الكلمة ${letters.filter((letter) => letter !== " ").length} حروف`}
      data-testid="eraser-letters"
      className={cn(
        "flex flex-wrap items-center justify-center",
        large ? "gap-x-8 gap-y-2" : "gap-x-5 gap-y-1.5",
      )}
    >
      {words.map((word, at) => (
        <span
          key={at}
          aria-hidden
          className={cn("flex", large ? "gap-2.5" : "gap-1.5")}
        >
          {word.map((letter, index) => (
            <span
              key={index}
              className={cn(
                "box-border flex items-center justify-center border-b-4 border-[color:var(--look-gold-deep)] bg-white font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]",
                large
                  ? "h-[62px] w-[54px] rounded-[14px] text-[36px]"
                  : "h-9 w-[30px] rounded-[9px] text-[20px]",
              )}
            >
              {letter}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * A guesser's phone: the field first, where a keyboard cannot cover it, then
 * the last wrong guess, the letters, and the drawing as it is made.
 */
export function EraserGuesserPhone({
  drawing,
  rivalSlot,
  letters,
  lastWrong,
  timer,
  elapsedMs,
  worth,
  holdsGuard,
  connected,
  onGuess,
}: {
  drawing: EraserDrawing;
  rivalSlot: TeamSlot;
  letters: readonly (string | null)[];
  /** This phone's own last guess that was not it. */
  lastWrong?: { text: string; key: string };
  timer?: PhoneTimer;
  elapsedMs: number;
  /** What the word pays this moment. */
  worth: string;
  /** A player alone in their team holds «صدّ!» as well. */
  holdsGuard: boolean;
  connected: boolean;
  onGuess: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const wrongKey = lastWrong?.key;
  useEffect(() => {
    const element = form.current;
    if (!wrongKey || !element) return;
    element.classList.remove(styles.wrong);
    void element.offsetWidth;
    element.classList.add(styles.wrong);
  }, [wrongKey]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const said = text.trim();
    if (!said || !connected) return;
    onGuess(said);
    setText("");
    // Another guess usually follows, so the keyboard stays.
    field.current?.focus();
  };
  return (
    <EraserPhonePage
      testId="eraser-phone-guesser"
      {...(timer ? { timer } : {})}
      title="وش الرسمة؟"
      line={worth}
    >
      <form ref={form} onSubmit={submit} className="flex flex-none gap-2">
        <input
          ref={field}
          data-testid="eraser-guess"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={ERASER_GUESS_LENGTH}
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="send"
          placeholder="اكتبوا تخمينكم"
          aria-label="تخمينكم"
          className={cn(
            PHONE_FIELD,
            "h-[54px] min-w-0 flex-1 px-4 text-[19px]",
          )}
        />
        <button
          type="submit"
          data-testid="eraser-guess-send"
          disabled={!connected || !text.trim()}
          className="flex h-[54px] flex-none items-center justify-center rounded-[18px] bg-[var(--look-gold)] px-5 text-[21px] font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)] disabled:opacity-60"
        >
          خمّنوا
        </button>
      </form>
      <p
        role="status"
        className="m-0 -mt-1 h-6 flex-none text-center text-[16px] font-bold leading-6 text-[color:var(--look-on-soft)]"
      >
        {lastWrong && (
          <>
            «<BidiText>{lastWrong.text}</BidiText>» مو هي
          </>
        )}
      </p>
      <WordLetters letters={letters} />
      <div className={styles.fit}>
        <EraserBoard
          drawing={drawing}
          rivalSlot={rivalSlot}
          label="الرسمة"
          rubber={drawing.rubber}
        />
      </div>
      {holdsGuard && (
        <GuardBar
          rival={drawing.rival}
          elapsedMs={elapsedMs}
          tint={`hsl(var(--team-${rivalSlot}-base))`}
          onGuard={() => drawing.client?.guard()}
        />
      )}
    </EraserPhonePage>
  );
}

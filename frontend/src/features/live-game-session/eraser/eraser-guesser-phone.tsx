"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { ERASER_GUESS_LENGTH } from "../match/eraser.presentation";
import {
  QuestionField,
  QuestionFrame,
  QuestionSheet,
} from "../match/components/stage/question-frame";
import { EraserBoard } from "./eraser-board";
import {
  EraserPageStage,
  GuardTray,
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
      data-large={large}
      className={cn(
        styles.letters,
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
 * A guesser's phone: the drawing as it is made, the letters over it, and the
 * field under it. The frame stands on the keyboard, so typing hides neither.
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
    <QuestionFrame testId="eraser-phone-guesser" className={styles.page}>
      <EraserPageStage
        {...(timer ? { timer } : {})}
        title="وش الرسمة؟"
        line={worth}
        aside={
          <p role="status" className={styles.miss}>
            {lastWrong && (
              <>
                «<BidiText>{lastWrong.text}</BidiText>» مو هي
              </>
            )}
          </p>
        }
        letters={<WordLetters letters={letters} />}
      >
        <EraserBoard
          drawing={drawing}
          rivalSlot={rivalSlot}
          label="الرسمة"
          rubber={drawing.rubber}
        />
      </EraserPageStage>
      <QuestionSheet
        className={styles.sheet}
        {...(holdsGuard
          ? {
              tray: (
                <GuardTray
                  rival={drawing.rival}
                  elapsedMs={elapsedMs}
                  tint={`hsl(var(--team-${rivalSlot}-base))`}
                  onGuard={() => drawing.client?.guard()}
                />
              ),
            }
          : {})}
      >
        <form ref={form} onSubmit={submit} className={styles.guess}>
          <QuestionField>
            <label>
              <span className="sr-only">تخمينكم</span>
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
              />
            </label>
            <button
              type="submit"
              data-testid="eraser-guess-send"
              disabled={!connected || !text.trim()}
              // The field keeps the keyboard: without it the page would grow
              // back and carry this button away from under the finger.
              onMouseDown={(event) => event.preventDefault()}
            >
              خمّنوا
            </button>
          </QuestionField>
        </form>
      </QuestionSheet>
    </QuestionFrame>
  );
}

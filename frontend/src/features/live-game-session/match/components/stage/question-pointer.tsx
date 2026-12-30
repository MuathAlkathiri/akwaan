"use client";

import type { CSSProperties, ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import styles from "./question-pointer.module.css";

/** Keys that adjust a range input; any of them counts as choosing. */
const SLIDER_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);

export interface QuestionPointerSlider {
  min: number;
  max: number;
  step: number | undefined;
  value: string;
  valueText: string;
  onChange: (value: string) => void;
  onNudge: (direction: 1 | -1) => void;
}

/**
 * Choosing on a line, in the sheet's cream: what is chosen, big, between − and
 * +, and the slider under it between its two ends. Until something is chosen
 * the track stays empty.
 */
export function QuestionPointer({
  slider,
  chosen,
  readOnly = false,
  ariaLabel,
  testIds,
  ends,
  track,
  knob,
  children,
}: {
  slider: QuestionPointerSlider;
  chosen: boolean;
  readOnly?: boolean;
  ariaLabel: string;
  testIds: { down: string; range: string; up: string };
  ends?: { left: string; right: string };
  /** The colour wheel's own track, and the chosen colour. */
  track?: string;
  knob?: string;
  /** Between − and +. */
  children: ReactNode;
}) {
  const span = slider.max - slider.min;
  const at =
    span > 0
      ? Math.max(0, Math.min(1, (Number(slider.value) - slider.min) / span))
      : 0;
  // Two long ends stand under the track; short ones at its sides.
  const wide = ends ? ends.left.length + ends.right.length > 16 : false;
  return (
    <>
      <div className={styles.box}>
        <button
          type="button"
          aria-label="نقّص"
          data-testid={testIds.down}
          disabled={readOnly}
          onClick={() => slider.onNudge(-1)}
        >
          −
        </button>
        <div dir="rtl" className={styles.value}>
          {children}
        </div>
        <button
          type="button"
          aria-label="زوّد"
          data-testid={testIds.up}
          disabled={readOnly}
          onClick={() => slider.onNudge(1)}
        >
          +
        </button>
      </div>
      <div className={styles.slider} data-ends={!ends ? "none" : wide ? "under" : "beside"}>
        {ends && <bdi>{ends.left}</bdi>}
        <input
          type="range"
          dir="ltr"
          aria-label={ariaLabel}
          aria-valuetext={slider.valueText}
          min={slider.min}
          max={slider.max}
          step={slider.step ?? "any"}
          value={slider.value}
          disabled={readOnly}
          data-testid={testIds.range}
          onChange={(event) => slider.onChange(event.target.value)}
          onKeyDown={(event) => {
            // A key pressed at an end of the range changes nothing and
            // fires no change; it is still the player's choice.
            if (!readOnly && SLIDER_KEYS.has(event.key))
              slider.onChange(event.currentTarget.value);
          }}
          style={
            {
              // The knob is 42px, so its middle runs short of both ends.
              "--at": chosen
                ? `calc(21px + (100% - 42px) * ${at.toFixed(4)})`
                : "0px",
              ...(track ? { "--track": track } : {}),
              ...(knob ? { "--knob": knob } : {}),
            } as CSSProperties
          }
        />
        {ends && <bdi>{ends.right}</bdi>}
      </div>
    </>
  );
}

export interface LineGuess {
  id: string;
  slot: TeamSlot;
  name: string;
  /** 0–1 along the line. */
  at: number;
  /** As written; absent where a place has no number of its own. */
  value?: string;
}

/** Two labels closer than this share of the line would touch. */
const LABEL_GAP = 0.3;
const inside = (at: number, edge: number) =>
  Math.max(edge, Math.min(1 - edge, at));

/** Where each label stands: under its dot, pushed apart when two would touch. */
export function labelPlaces(ats: readonly number[]): number[] {
  if (ats.length !== 2) return ats.map((at) => inside(at, 0.13));
  const [a, b] = ats as [number, number];
  if (Math.abs(a - b) >= LABEL_GAP) return [inside(a, 0.13), inside(b, 0.13)];
  const middle = inside((a + b) / 2, 0.13 + LABEL_GAP / 2);
  const left = middle - LABEL_GAP / 2;
  const right = middle + LABEL_GAP / 2;
  return a <= b ? [left, right] : [right, left];
}

/** The right answer and both guesses on one line. */
export function QuestionNumberLine({
  answer,
  answerAt,
  guesses,
}: {
  answer: string;
  answerAt: number;
  guesses: readonly LineGuess[];
}) {
  const places = labelPlaces(guesses.map((guess) => guess.at));
  const percent = (at: number) => `${(at * 100).toFixed(2)}%`;
  // One dot would hide the other: they stand shoulder to shoulder instead.
  const same =
    guesses.length === 2 && Math.abs(guesses[0]!.at - guesses[1]!.at) < 0.04;
  return (
    <div data-testid="closest-phone-line" className={styles.line}>
      <span className={styles.stem} style={{ left: percent(answerAt) }} />
      <b
        dir="rtl"
        data-testid="closest-phone-line-answer"
        className={styles.answer}
        style={{
          left: percent(
            inside(answerAt, String(answer).length > 10 ? 0.3 : 0.18),
          ),
        }}
      >
        {answer}
      </b>
      {guesses.map((guess, index) => (
        <div key={guess.id} data-testid={`closest-phone-guess-${guess.slot}`}>
          <i
            data-testid="closest-phone-place"
            className={
              guess.slot === "1" ? "bg-team-1-base" : "bg-team-2-base"
            }
            style={{
              left: percent(guess.at),
              ...(same ? { marginLeft: index === 0 ? 11 : -11 } : {}),
            }}
          />
          <span
            className={styles.guess}
            style={{ left: percent(places[index]!) }}
          >
            {guess.value !== undefined && <b dir="rtl">{guess.value}</b>}
            <bdi>{guess.name}</bdi>
          </span>
        </div>
      ))}
    </div>
  );
}

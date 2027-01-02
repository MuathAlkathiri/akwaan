"use client";

import type { CSSProperties, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { HUE_TRACK, hueColour } from "../closest-colour";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
  useOwnSlot,
} from "../match/components/stage/question-frame";
import { QuestionPointer } from "../match/components/stage/question-pointer";
import styles from "../match/components/stage/stage.module.css";
import own from "./closest-look.module.css";
import { useButtonLines } from "./button-lines";
import { CLOSEST_COPY, type ClosestForm } from "./closest-view-model";

const STEP =
  "box-border flex size-[clamp(48px,6.9dvh,54px)] flex-none items-center justify-center rounded-full bg-[var(--look-lavender-soft)] text-[30px] font-extrabold leading-none text-[color:var(--look-ink)] transition-transform [font-family:var(--look-number-font)] active:scale-95 disabled:opacity-50 motion-reduce:transition-none";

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

/**
 * The phone that places its team's pointer: the timer, the question, what
 * the pointer says (a number and its unit, a colour, nothing for a place but
 * a line on where it goes), then «المؤشر» between − and +, the range's ends,
 * and the gold button that locks it in.
 */
export function ClosestPhonePointer({
  form,
  timer,
  prompt,
  chosen,
  display,
  picture,
  unit,
  hint,
  slider,
  ends,
  lockDisabled,
  sending,
  onLock,
  readOnly = false,
  readOnlyLine,
  lockLabel: ownLockLabel,
  urgentFrom,
}: {
  form: Exclude<ClosestForm, "voice">;
  timer?: { seconds: number; fraction: number };
  prompt: string;
  /** The team has moved the pointer: until then it says nothing. */
  chosen: boolean;
  /** The number as written, or the hue for a colour. */
  display: string;
  /** The asked picture taking the colour; the circle stands in without it.
   * On a number, the question's own picture, when there is no TV. */
  picture?: ReactNode;
  unit?: string;
  /** «حرّك المؤشر ولوّنها», «حطوا المؤشر في مكانه بين … و…». */
  hint?: string;
  slider: {
    min: number;
    max: number;
    step: number | undefined;
    value: string;
    valueText: string;
    onChange: (value: string) => void;
    onNudge: (direction: 1 | -1) => void;
  };
  ends?: { left: string; right: string };
  lockDisabled: boolean;
  sending: boolean;
  onLock: () => void;
  /** A teammate watching the holder: the same pointer, still. */
  readOnly?: boolean;
  readOnlyLine?: string;
  /** The gold button's words, when a team is not the one pressing it. */
  lockLabel?: string;
  /** The seconds from which the ring turns red, on a shorter clock. */
  urgentFrom?: number;
}) {
  const lines = useButtonLines();
  const value = Number(slider.value);
  const lockLabel =
    ownLockLabel ??
    (form === "hue"
      ? CLOSEST_COPY.lockColour
      : form === "line"
        ? CLOSEST_COPY.lockPlace
        : CLOSEST_COPY.lockNumber);
  return (
    <QuestionFrame
      testId="closest-phone-pointer"
      data-form={form}
      data-watch-only={readOnly ? "true" : "false"}
    >
      <QuestionStage {...(picture ? { picture } : {})}>
        <QuestionPrompt>{prompt}</QuestionPrompt>
        {form === "hue" && !picture && (
          <span
            data-testid="closest-colour-swatch"
            className={own.swatch}
            data-chosen={chosen ? "true" : "false"}
            style={chosen ? { background: hueColour(value) } : undefined}
          >
            {chosen ? null : "؟"}
          </span>
        )}
      </QuestionStage>
      <QuestionSheet
        {...(timer
          ? {
              timer: (
                <SeamRing
                  seconds={timer.seconds}
                  fraction={timer.fraction}
                  {...(urgentFrom !== undefined ? { urgentFrom } : {})}
                />
              ),
            }
          : {})}
        {...(readOnly
          ? {}
          : {
              tray: (
                <QuestionTray>
                  <QuestionButton
                    disabled={lockDisabled}
                    aria-busy={sending}
                    onClick={onLock}
                    data-testid="closest-submit"
                    note={lines.closestLock}
                  >
                    {lockLabel}
                  </QuestionButton>
                </QuestionTray>
              ),
            })}
      >
        <QuestionPointer
          slider={slider}
          chosen={chosen}
          readOnly={readOnly}
          ariaLabel={CLOSEST_COPY.pointer}
          testIds={{
            down: "closest-step-down",
            range: "closest-estimate-slider",
            up: "closest-step-up",
          }}
          {...(ends ? { ends } : {})}
          {...(form === "hue"
            ? {
                track: HUE_TRACK,
                ...(chosen ? { knob: hueColour(value) } : {}),
              }
            : {})}
        >
          {form === "number" ? (
            <p className={own.number} aria-live="polite">
              <strong
                data-testid="closest-value"
                data-long={display.length > 6 ? "true" : "false"}
                className="akwaan-numeral"
              >
                {chosen ? display : "؟"}
              </strong>
              {chosen && unit && <span>{unit}</span>}
            </p>
          ) : null}
          {hint && (
            <p data-testid="closest-hint" className="m-0">
              <BidiText>{hint}</BidiText>
            </p>
          )}
        </QuestionPointer>
        {readOnly && (
          <QuestionLine>
            <bdi>{readOnlyLine}</bdi>
          </QuestionLine>
        )}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The pointer itself, as «مين أقرب» draws it: a step button each side of the
 * round track, and the range's two ends under it. Shared with «من أول نغمة»,
 * whose bid is the same pointer over seconds.
 */
export function PointerSlider({
  slider,
  readOnly = false,
  ariaLabel,
  testIds,
  style,
  ends,
  gap = 12,
  endsClassName = "mt-1 text-[17px]",
}: {
  slider: {
    min: number;
    max: number;
    step: number | undefined;
    value: string;
    valueText: string;
    onChange: (value: string) => void;
    onNudge: (direction: 1 | -1) => void;
  };
  readOnly?: boolean;
  ariaLabel: string;
  testIds: { down: string; range: string; up: string };
  /** `--pointer-track` / `--pointer-knob` for the track's fill and knob. */
  style?: CSSProperties;
  ends?: { left: string; right: string };
  /** Between the buttons and the track, in px. */
  gap?: number;
  /** The ends' spacing and size. */
  endsClassName?: string;
}) {
  return (
    <>
      <div dir="ltr" className="flex w-full items-center" style={{ gap }}>
        <button
          type="button"
          aria-label="نقّص"
          data-testid={testIds.down}
          disabled={readOnly}
          onClick={() => slider.onNudge(-1)}
          className={STEP}
        >
          −
        </button>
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
          onChange={(event) => slider.onChange(event.target.value)}
          onKeyDown={(event) => {
            // A key pressed at an end of the range changes nothing and
            // fires no change; it is still the player's choice.
            if (!readOnly && SLIDER_KEYS.has(event.key))
              slider.onChange(event.currentTarget.value);
          }}
          data-testid={testIds.range}
          className={cn(styles.pointer, "min-w-0 flex-1")}
          style={style}
        />
        <button
          type="button"
          aria-label="زوّد"
          data-testid={testIds.up}
          disabled={readOnly}
          onClick={() => slider.onNudge(1)}
          className={STEP}
        >
          +
        </button>
      </div>
      {ends && (
        <div
          dir="ltr"
          className={cn(
            "flex justify-between px-[clamp(48px,6.9dvh,54px)] font-play font-bold text-[color:var(--look-on-soft)]",
            endsClassName,
          )}
        >
          <bdi className="max-w-[45%] text-start">{ends.left}</bdi>
          <bdi className="max-w-[45%] text-end">{ends.right}</bdi>
        </div>
      )}
    </>
  );
}

/**
 * This side has locked. While the other is still choosing the sheet is theirs;
 * once both are in, or with nobody to wait for, it is a plain wait.
 */
export function ClosestPhoneLocked({
  pick,
  pickLabel,
  title = CLOSEST_COPY.eyesUp,
  prompt,
  picture,
  timer,
  waitingFor,
}: {
  /** What this side sent, when the phone knows it. */
  pick?: ReactNode;
  /** «رقمك». */
  pickLabel?: string;
  title?: string;
  /** With no TV, the question this phone just answered, and its picture. */
  prompt?: string;
  picture?: ReactNode;
  timer?: { seconds: number; fraction: number };
  /** The other side, still choosing. */
  waitingFor?: { slot: TeamSlot; title: string; character?: ReactNode };
}) {
  const ownSlot = useOwnSlot();
  const ring = timer && (
    <SeamRing seconds={timer.seconds} fraction={timer.fraction} />
  );
  return (
    <QuestionFrame testId="closest-phone-locked">
      <QuestionStage {...(picture ? { picture } : {})}>
        {prompt ? (
          <QuestionPrompt>{prompt}</QuestionPrompt>
        ) : (
          <>
            <QuestionCharacter slot={ownSlot} size="lg" pose="stand" />
            {/* With nobody to wait for, the sheet says it. */}
            {waitingFor && title !== waitingFor.title && (
              <QuestionTitle main>{title}</QuestionTitle>
            )}
          </>
        )}
      </QuestionStage>
      <QuestionSheet
        {...(waitingFor
          ? { tone: "theirs" as const, slot: waitingFor.slot }
          : {})}
        {...(ring ? { timer: ring } : {})}
      >
        <QuestionWaiting
          main={!prompt && (!waitingFor || title === waitingFor.title)}
          slot={waitingFor?.slot ?? ownSlot}
          title={waitingFor?.title ?? title}
          {...(waitingFor?.character ? { character: waitingFor.character } : {})}
        >
          {pick !== undefined && (
            <div className={own.pick}>
              {pickLabel && <span>{pickLabel}</span>}
              <strong data-testid="closest-phone-locked-pick">{pick}</strong>
            </div>
          )}
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** «احفظ اللون!»: the picture in its colour, until the server takes it away. */
export function ClosestPhoneColour({
  title,
  picture,
}: {
  title: string;
  picture: ReactNode;
}) {
  return (
    <QuestionFrame testId="closest-phone-watch-colour">
      <QuestionStage picture={picture}>
        <QuestionTitle main>{title}</QuestionTitle>
      </QuestionStage>
    </QuestionFrame>
  );
}

/** One side's locked colour, as a disc. */
export function ClosestSwatch({ hue, label }: { hue: number; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      data-testid="closest-phone-swatch"
      className="box-border block size-10 rounded-full border-4 border-[color:var(--look-lavender-soft)]"
      style={{ background: hueColour(hue) }}
    />
  );
}

/** Where this side put its pointer: the line, and nothing else on it. */
export function ClosestPlace({ at }: { at: number }) {
  return (
    <span dir="ltr" className={own.place}>
      <i style={{ left: `${(at * 100).toFixed(2)}%` }} />
    </span>
  );
}

"use client";

import type { CSSProperties, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { HUE_TRACK, hueColour } from "../closest-colour";
import sideways from "../match/components/phone-sideways.module.css";
import { TickIcon } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { TeamDot } from "../match/components/stage/play-field";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "../match/components/stage/stage.module.css";
import { PHONE_GOLD_BUTTON } from "./bomb-phone-screen";
import own from "./closest-look.module.css";
import { CLOSEST_COPY, type ClosestForm } from "./closest-view-model";
import { PHONE_SOFT, PHONE_TITLE } from "./phone-look";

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
  const value = Number(slider.value);
  const lockLabel =
    ownLockLabel ??
    (form === "hue"
      ? CLOSEST_COPY.lockColour
      : form === "line"
        ? CLOSEST_COPY.lockPlace
        : CLOSEST_COPY.lockNumber);
  return (
    <PhoneFrameBody>
      <main
        data-testid="closest-phone-pointer"
        data-form={form}
        data-watch-only={readOnly ? "true" : "false"}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col items-center overflow-hidden px-[18px] pb-[clamp(12px,2.8dvh,22px)] text-center",
          sideways.page,
        )}
      >
        <div
          className={cn(
            "flex min-h-0 w-full flex-1 flex-col items-center",
            own.read,
          )}
        >
          <div className={cn("flex flex-none flex-col items-center", own.head)}>
            {timer && (
              <RingTimer
                seconds={timer.seconds}
                fraction={timer.fraction}
                size="phone"
                className="mt-1 flex-none scale-[0.92]"
                {...(urgentFrom !== undefined ? { urgentFrom } : {})}
              />
            )}
            <h1 className="m-0 mt-[clamp(6px,1.6dvh,12px)] flex-none font-question text-[24px] font-bold leading-[36px] [overflow-wrap:anywhere] [text-wrap:balance]">
              <BidiText>{prompt}</BidiText>
            </h1>
          </div>
          <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-2">
            {form === "number" && picture}
            {form === "number" && (
              <p
                className="m-0 flex items-baseline justify-center gap-2"
                aria-live="polite"
              >
                <strong
                  data-testid="closest-value"
                  className={cn(
                    "akwaan-numeral font-extrabold leading-none [font-family:var(--look-number-font)]",
                    picture
                      ? "text-[clamp(44px,8dvh,72px)]"
                      : "text-[clamp(64px,14dvh,116px)]",
                  )}
                >
                  {chosen ? display : "؟"}
                </strong>
                {chosen && unit && (
                  <span className="font-play text-[22px] font-medium text-[color:var(--look-on-soft)]">
                    {unit}
                  </span>
                )}
              </p>
            )}
            {form === "hue" && picture && (
              <div className="flex min-h-0 w-full flex-1 items-center justify-center pt-2">
                {picture}
              </div>
            )}
            {form === "hue" && !picture && (
              <span
                data-testid="closest-colour-swatch"
                className={cn(
                  "box-border flex size-[clamp(88px,17dvh,140px)] items-center justify-center rounded-full border-4 border-white font-play text-[48px] font-bold",
                  !chosen &&
                    "border-dashed border-[color:var(--look-lavender)] bg-white",
                )}
                style={chosen ? { background: hueColour(value) } : undefined}
              >
                {chosen ? null : "؟"}
              </span>
            )}
            {hint && (
              <p
                data-testid="closest-hint"
                className="m-0 flex-none font-play text-[19px] font-medium leading-[30px] text-[color:var(--look-on-soft)] [text-wrap:balance]"
              >
                <BidiText>{hint}</BidiText>
              </p>
            )}
          </div>
        </div>
        <div className={cn("w-full flex-none", sideways.press)}>
          <PointerSlider
            slider={slider}
            readOnly={readOnly}
            ariaLabel={CLOSEST_COPY.pointer}
            testIds={{
              down: "closest-step-down",
              range: "closest-estimate-slider",
              up: "closest-step-up",
            }}
            style={
              {
                ...(form === "hue" ? { "--pointer-track": HUE_TRACK } : {}),
                ...(form === "hue" && chosen
                  ? { "--pointer-knob": hueColour(value) }
                  : {}),
                ...(form !== "hue" && chosen
                  ? { "--pointer-knob": "var(--look-purple)" }
                  : {}),
                ...(!chosen ? { "--pointer-knob": "white" } : {}),
              } as CSSProperties
            }
            {...(ends ? { ends } : {})}
          />
          {readOnly ? (
            <p className="m-0 mt-[clamp(10px,2.3dvh,18px)] flex min-h-[clamp(48px,9.2dvh,72px)] items-center justify-center font-play text-[19px] font-medium text-[color:var(--look-on-soft)]">
              <bdi>{readOnlyLine}</bdi>
            </p>
          ) : (
            <button
              type="button"
              disabled={lockDisabled}
              aria-busy={sending}
              onClick={onLock}
              data-testid="closest-submit"
              className={cn(PHONE_GOLD_BUTTON, "mt-[clamp(10px,2.3dvh,18px)]")}
            >
              {lockLabel}
            </button>
          )}
        </div>
      </main>
    </PhoneFrameBody>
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
 * The team's pointer is in: what they locked, eyes on the screen, and what
 * the other team is still doing.
 */
export function ClosestPhoneLocked({
  pick,
  title = "عيونكم على الشاشة",
  otherTeam,
}: {
  pick: ReactNode;
  title?: string;
  otherTeam?: { name: string; slot: TeamSlot; verb: string };
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="closest-phone-locked"
        className="box-border flex flex-1 flex-col items-center justify-between px-[18px] pb-[clamp(16px,3.6dvh,30px)] pt-5 text-center"
      >
        <div className="box-border flex w-full items-center justify-center gap-3 rounded-[20px] bg-white px-[18px] py-3.5">
          <span className="flex size-[38px] flex-none items-center justify-center rounded-full bg-[var(--look-right)] text-white">
            <TickIcon size={24} />
          </span>
          <strong
            data-testid="closest-phone-locked-pick"
            className="min-w-0 break-words text-[24px] font-bold leading-9"
          >
            {pick}
          </strong>
        </div>
        <h1
          className={cn(
            PHONE_TITLE,
            "text-[clamp(28px,5dvh,36px)] leading-[1.4]",
          )}
        >
          <bdi>{title}</bdi>
        </h1>
        {otherTeam ? (
          <span
            className={cn(
              "flex items-center gap-[9px] font-play text-[18px] font-medium leading-7",
              PHONE_SOFT,
            )}
          >
            <TeamDot slot={otherTeam.slot} size={14} />
            <span>
              <bdi>{otherTeam.name}</bdi> {otherTeam.verb}
            </span>
          </span>
        ) : (
          <span />
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** The question's picture on a phone that has no TV beside it. */
export function ClosestPhonePicture({
  url,
  alt,
  className,
}: {
  url: string;
  alt: string;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      data-testid="closest-question-image"
      className={cn(
        "box-border block min-h-0 w-full flex-shrink rounded-[20px] bg-[var(--look-lavender-soft)] object-contain",
        className,
      )}
    />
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
    <PhoneFrameBody>
      <main
        data-testid="closest-phone-watch-colour"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(10px,2.6dvh,22px)] overflow-hidden px-[18px] pb-[clamp(12px,2.8dvh,22px)] text-center"
      >
        <h1
          className={cn(
            PHONE_TITLE,
            "flex-none text-[clamp(28px,5dvh,36px)] leading-[1.4]",
          )}
        >
          {title}
        </h1>
        {picture}
      </main>
    </PhoneFrameBody>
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

/** Where a value stands on the question's own line. */
export function ClosestPlace({
  value,
  min,
  max,
}: {
  value: number;
  min: number;
  max: number;
}) {
  return (
    <span
      dir="ltr"
      data-testid="closest-phone-place"
      className="relative block h-[18px] w-40 rounded-full bg-[var(--look-lavender-soft)]"
    >
      <i
        className="absolute -top-2 block size-[30px] -translate-x-1/2 rounded-full border-4 border-white bg-[var(--look-purple)]"
        style={{
          left: `${Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))}%`,
        }}
      />
    </span>
  );
}

/** The right answer over what each player sent. */
export function ClosestPhoneAnswers({
  picture,
  rows,
}: {
  picture?: ReactNode;
  rows: ReadonlyArray<{ label: string; value: ReactNode; right?: boolean }>;
}) {
  return (
    <div className="flex min-h-0 w-full flex-col items-center gap-2 pt-1">
      {picture}
      <dl className="m-0 flex w-full flex-none flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className={cn(
              "box-border flex min-h-[clamp(46px,7.6dvh,60px)] items-center justify-between gap-3 rounded-[20px] px-5 py-1.5",
              row.right ? "bg-[var(--look-gold)]" : "bg-white",
            )}
          >
            <dt className="min-w-0 break-words text-start font-play text-[18px] font-medium">
              <bdi>{row.label}</bdi>
            </dt>
            <dd className="m-0 flex-none text-[22px] font-extrabold">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

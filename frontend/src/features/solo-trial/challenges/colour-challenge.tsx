"use client";

import { useState } from "react";
import { hueColour } from "@/features/live-game-session/closest-colour";
import { ClosestPhonePointer } from "@/features/live-game-session/components/closest-phone-screen";
import { cn } from "@/lib/utils";
import { TrialDrawing } from "../drawings";
import type { ColourItem, TrialChallengeOf } from "../pack";
import { colourResult, scoreColourItem } from "../rules";
import { useTrialClock } from "../use-trial-clock";
import {
  TrialButton,
  TrialHeader,
  useOnce,
  useScreen,
  type ChallengeProps,
} from "./shared";

const SHOW_MS = 3_000;
const CHOOSE_MS = 15_000;
/** The drawing with its colour taken away. */
const GREY = "#B9BDC9";
const NUDGE = 2;

/**
 * «تذكّر اللون» for one person. The TV's half (the drawing) and the phone's
 * (the pointer) share one screen: three seconds of colour, then grey and the
 * pointer, then both colours beside the right one.
 */
export function ColourChallenge({
  challenge,
  opponentName,
  onFinish,
}: ChallengeProps<TrialChallengeOf<"colour">>) {
  const { items } = challenge;
  const [index, setIndex] = useState(0);
  /** What the player locked for each drawing; `null` is never having chosen. */
  const [hues, setHues] = useState<(number | null)[]>([]);
  const finish = useOnce(onFinish);
  const item = items[index]!;
  const locked = hues.length > index;
  useScreen(`${index}-${locked}`);
  const wins = hues.map((hue, at) => scoreColourItem(items[at]!, hue).winner);

  return (
    <>
      <TrialHeader
        opponentName={opponentName}
        score={{
          player: wins.filter((side) => side === "player").length,
          opponent: wins.filter((side) => side === "opponent").length,
        }}
        tag={`اللون ${index + 1} من ${items.length}`}
      />
      {locked ? (
        <ColourReveal
          item={item}
          hue={hues[index] ?? null}
          opponentName={opponentName}
          onNext={() =>
            index + 1 < items.length
              ? setIndex(index + 1)
              : finish(colourResult(items, hues))
          }
        />
      ) : (
        <ColourRound
          key={item.id}
          item={item}
          onLock={(hue) =>
            setHues((now) => (now.length === index ? [...now, hue] : now))
          }
        />
      )}
    </>
  );
}

const DRAWING = "mx-auto w-full";

function ColourRound({
  item,
  onLock,
}: {
  item: ColourItem;
  onLock: (hue: number | null) => void;
}) {
  const [hidden, setHidden] = useState(false);
  const [hue, setHue] = useState<number | null>(null);
  const look = useTrialClock({
    durationMs: SHOW_MS,
    running: !hidden,
    onExpire: () => setHidden(true),
  });
  const choose = useTrialClock({
    durationMs: CHOOSE_MS,
    running: hidden,
    onExpire: () => onLock(hue),
  });

  if (!hidden) {
    return (
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[3dvh] px-[18px] pb-[6dvh] text-center font-play text-brand-navy">
        <h1 className="m-0 text-[34px] font-bold leading-[50px]">
          احفظ اللون!
        </h1>
        <TrialDrawing
          drawing={item.drawing}
          fill={hueColour(item.hue)}
          className={cn(DRAWING, "max-w-[340px]")}
        />
        <span
          aria-hidden
          className="box-border h-4 w-full max-w-[240px] overflow-hidden rounded-full border-[2.5px] border-brand-navy bg-white"
        >
          <span
            className="block h-full bg-[hsl(var(--brand-gold))]"
            style={{ width: `${look.fraction * 100}%` }}
          />
        </span>
      </main>
    );
  }

  const move = (value: number) => setHue(((value % 360) + 360) % 360);
  const value = hue ?? 180;
  return (
    <>
      <TrialDrawing
        drawing={item.drawing}
        fill={GREY}
        className={cn(DRAWING, "h-[clamp(84px,17dvh,150px)] flex-none")}
      />
      <ClosestPhonePointer
        form="hue"
        timer={choose}
        urgentFrom={5}
        prompt={item.prompt}
        chosen={hue !== null}
        display={String(value)}
        {...(hue === null ? { hint: "حرّك المؤشر ولوّنها" } : {})}
        slider={{
          min: 0,
          max: 359,
          step: 1,
          value: String(value),
          valueText: hue === null ? "ما اخترت لون" : `${value} درجة`,
          onChange: (next) => move(Number(next)),
          onNudge: (direction) => move(value + direction * NUDGE),
        }}
        lockDisabled={hue === null}
        lockLabel="ثبّتها"
        sending={false}
        onLock={() => onLock(hue)}
      />
    </>
  );
}

function Swatch({ label, hue }: { label: string; hue: number | null }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1.5">
      <span
        role="img"
        aria-label={label}
        className={cn(
          "box-border flex size-[clamp(64px,12dvh,92px)] items-center justify-center rounded-full border-[3px] border-brand-navy text-[34px] font-bold shadow-[3px_4px_0_hsl(var(--brand-navy))]",
          hue === null && "border-dashed bg-white shadow-none",
        )}
        style={hue === null ? undefined : { background: hueColour(hue) }}
      >
        {hue === null ? "؟" : null}
      </span>
      <span className="text-[18px] font-bold leading-7">
        <bdi>{label}</bdi>
      </span>
    </div>
  );
}

function ColourReveal({
  item,
  hue,
  opponentName,
  onNext,
}: {
  item: ColourItem;
  hue: number | null;
  opponentName: string;
  onNext: () => void;
}) {
  const { winner, points } = scoreColourItem(item, hue);
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[clamp(14px,3dvh,26px)] text-center font-play text-brand-navy">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[2.4dvh]">
        <h1 className="m-0 text-[32px] font-bold leading-[46px]">
          {winner === "player"
            ? "أنت الأقرب!"
            : winner === "opponent"
              ? `${opponentName} أقرب`
              : "نفس القرب!"}
        </h1>
        <div>
          <TrialDrawing
            drawing={item.drawing}
            fill={hueColour(item.hue)}
            className={cn(DRAWING, "h-[clamp(96px,21dvh,180px)]")}
          />
          <p className="m-0 mt-1 text-[18px] leading-7 text-brand-slate">
            اللون الصح
          </p>
        </div>
        <div className="flex w-full max-w-[300px]">
          <Swatch label="لونك" hue={hue} />
          <Swatch label={`لون ${opponentName}`} hue={item.opponentHue} />
        </div>
        <p className="m-0 text-[19px] leading-[30px] text-brand-slate">
          {hue === null ? "ما اخترت لون" : `جبت ${points} من 10`}
        </p>
      </div>
      <TrialButton onClick={onNext}>التالي</TrialButton>
    </main>
  );
}

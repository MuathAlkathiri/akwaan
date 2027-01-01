"use client";

import { useState } from "react";
import { hueColour } from "@/features/live-game-session/closest-colour";
import { ClosestPhonePointer } from "@/features/live-game-session/components/closest-phone-screen";
import { QuestionMedia } from "@/features/live-game-session/match/components/stage/question-frame";
import { KeyWordTitle } from "@/features/live-game-session/match/components/key-word-title";
import { cn } from "@/lib/utils";
import { TrialDrawing } from "../drawings";
import type { ColourItem, TrialChallengeOf } from "../pack";
import { COLOUR_LOOK_SECONDS, colourResult, scoreColourItem } from "../rules";
import { roundTaunt } from "../taunts";
import { TrialMedia } from "../trial-media";
import { useTrialClock } from "../use-trial-clock";
import {
  OpponentSays,
  TrialButton,
  TrialHeader,
  useOnce,
  useScreen,
  type ChallengeProps,
} from "./shared";

const CHOOSE_MS = 15_000;
/** The drawing with its colour taken away. */
const GREY = "#B9BDC9";
const NUDGE = 2;
const DRAWN_SIZE = "h-[clamp(84px,17dvh,150px)]";

/**
 * «تذكّر اللون» for one person. The TV's half (the picture) and the phone's
 * (the pointer) share one screen: three seconds of colour, then grey and the
 * pointer, then both colours beside the right one. A picture that will not load
 * gives its round to a drawing, with that drawing's own question and colour.
 */
export function ColourChallenge({
  challenge,
  opponentName,
  onFinish,
}: ChallengeProps<TrialChallengeOf<"colour">>) {
  /** The rounds whose picture failed: each plays its drawing instead. */
  const [drawn, setDrawn] = useState<readonly number[]>([]);
  const items = challenge.items.map((entry, at) =>
    drawn.includes(at) ? (entry.alternate ?? entry) : entry,
  );
  /** The address this round's picture did load from. */
  const [address, setAddress] = useState<string>();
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
          address={address}
          hue={hues[index] ?? null}
          opponentName={opponentName}
          taunt={roundTaunt(
            index,
            items.length,
            wins[index] ?? null,
            hues[index] === null,
          )}
          onNext={() => {
            if (index + 1 === items.length) {
              finish(colourResult(items, hues));
              return;
            }
            setAddress(undefined);
            setIndex(index + 1);
          }}
        />
      ) : (
        <ColourRound
          key={item.id}
          item={item}
          address={address}
          onShown={setAddress}
          onGiveUp={() => setDrawn([...drawn, index])}
          onLock={(hue) =>
            setHues((now) => (now.length === index ? [...now, hue] : now))
          }
        />
      )}
    </>
  );
}

/** What carries the colour: the picture already loaded, or our own drawing. */
function ColourSubject({
  item,
  address,
  grey = false,
  chosen = null,
  className,
}: {
  item: ColourItem;
  address?: string;
  grey?: boolean;
  /** The colour being chosen: a drawing takes it, a picture cannot. */
  chosen?: number | null;
  className: string;
}) {
  if (item.drawing) {
    return (
      <TrialDrawing
        drawing={item.drawing}
        fill={!grey ? hueColour(item.hue) : chosen === null ? GREY : hueColour(chosen)}
        className={cn("mx-auto w-full flex-none", className)}
      />
    );
  }
  return (
    // The same address it loaded from, so it is here at once.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={address ?? item.picture?.url}
      alt={item.picture?.alt ?? ""}
      decoding="sync"
      draggable={false}
      data-testid="trial-picture"
      className={cn(
        "mx-auto box-border w-auto max-w-full flex-none rounded-[20px] object-contain",
        // No fade: a colour on its way out would be a longer look.
        grey && "grayscale",
        className,
      )}
    />
  );
}

export function ColourRound({
  item,
  address,
  onShown,
  onGiveUp,
  onLock,
}: {
  item: ColourItem;
  address?: string;
  onShown: (address: string) => void;
  onGiveUp: () => void;
  onLock: (hue: number | null) => void;
}) {
  const [hidden, setHidden] = useState(false);
  const [hue, setHue] = useState<number | null>(null);
  const look = useTrialClock({
    durationMs: COLOUR_LOOK_SECONDS * 1_000,
    running: !hidden && (item.drawing !== undefined || address !== undefined),
    onExpire: () => setHidden(true),
  });
  const choose = useTrialClock({
    durationMs: CHOOSE_MS,
    running: hidden,
    onExpire: () => onLock(hue),
  });

  if (!hidden) {
    return (
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[3dvh] px-[18px] pb-[6dvh] text-center font-play">
        <KeyWordTitle text="احفظ اللون!" className="text-[40px]" />
        {item.picture ? (
          <TrialMedia
            media={{ type: "image", ...item.picture }}
            onReady={onShown}
            onGiveUp={onGiveUp}
            className="max-h-[min(50dvh,400px)]"
          />
        ) : (
          <ColourSubject item={item} className="max-w-[340px]" />
        )}
        <span
          aria-hidden
          className="box-border h-4 w-full max-w-[240px] overflow-hidden rounded-full bg-[var(--look-lavender)]"
        >
          <span
            className="block h-full rounded-full bg-[var(--look-gold-deep)]"
            style={{ width: `${look.fraction * 100}%` }}
          />
        </span>
      </main>
    );
  }

  const move = (value: number) => setHue(((value % 360) + 360) % 360);
  const value = hue ?? 180;
  return (
    <ClosestPhonePointer
      form="hue"
      picture={
        <QuestionMedia>
          <ColourSubject
            item={item}
            address={address}
            grey
            chosen={hue}
            className={item.drawing ? DRAWN_SIZE : "h-[clamp(112px,24dvh,230px)]"}
          />
        </QuestionMedia>
      }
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
  );
}

function Swatch({ label, hue }: { label: string; hue: number | null }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1.5">
      <span
        role="img"
        aria-label={label}
        className={cn(
          "box-border flex size-[clamp(64px,12dvh,92px)] items-center justify-center rounded-full text-[34px] font-bold",
          hue === null && "border-[3px] border-dashed border-[color:var(--look-lavender)]",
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

export function ColourReveal({
  item,
  address,
  hue,
  opponentName,
  taunt,
  onNext,
}: {
  item: ColourItem;
  address?: string;
  hue: number | null;
  opponentName: string;
  /** What the opponent says about the round, if anything. */
  taunt: string | null;
  onNext: () => void;
}) {
  const { winner, points } = scoreColourItem(item, hue);
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[clamp(14px,3dvh,26px)] text-center font-play">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[2.4dvh]">
        <KeyWordTitle
          text={
            winner === "player"
              ? "أنت الأقرب!"
              : winner === "opponent"
                ? `${opponentName} أقرب`
                : "نفس القرب!"
          }
          className="text-[36px]"
        />
        <ColourSubject
          item={item}
          address={address}
          className="h-[clamp(96px,24dvh,220px)]"
        />
        <div className="flex w-full max-w-[330px]">
          <Swatch label="لونك" hue={hue} />
          <Swatch label="الصح" hue={item.hue} />
          <Swatch label={`لون ${opponentName}`} hue={item.opponentHue} />
        </div>
        <p className="m-0 text-[19px] leading-[30px] text-[color:var(--look-on-soft)]">
          {hue === null ? "ما اخترت لون" : `جبت ${points} من 10`}
        </p>
        {taunt && <OpponentSays opponentName={opponentName} line={taunt} />}
      </div>
      <TrialButton onClick={onNext}>التالي</TrialButton>
    </main>
  );
}

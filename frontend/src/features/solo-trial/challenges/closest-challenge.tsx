"use client";

import { useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { ClosestPhonePointer } from "@/features/live-game-session/components/closest-phone-screen";
import { KeyWordTitle } from "@/features/live-game-session/match/components/key-word-title";
import { cn } from "@/lib/utils";
import { closestResult, scoreClosestRound } from "../closest-rules";
import type { ClosestRound, NumberItem, TrialChallengeOf } from "../pack";
import { roundTaunt } from "../taunts";
import { useTrialClock } from "../use-trial-clock";
import { ColourReveal, ColourRound } from "./colour-challenge";
import {
  OpponentSays,
  TrialButton,
  TrialHeader,
  useOnce,
  useScreen,
  type ChallengeProps,
} from "./shared";

const CHOOSE_MS = 20_000;

/**
 * «مين أقرب» for one person, with both of its forms in one challenge: a colour
 * remembered, exactly as «تذكّر اللون» plays it, and a number guessed on the
 * Match's own pointer.
 */
export function ClosestChallenge({
  challenge,
  opponentName,
  onFinish,
}: ChallengeProps<TrialChallengeOf<"closest">>) {
  /** The rounds whose picture failed: each plays its drawing instead. */
  const [drawn, setDrawn] = useState<readonly number[]>([]);
  const rounds = challenge.rounds.map((round, at): ClosestRound =>
    round.form === "colour" && round.item.alternate && drawn.includes(at)
      ? { form: "colour", item: round.item.alternate }
      : round,
  );
  /** The address this round's picture did load from. */
  const [address, setAddress] = useState<string>();
  const [index, setIndex] = useState(0);
  /** A hue or a number each; `null` is never having chosen. */
  const [values, setValues] = useState<(number | null)[]>([]);
  const finish = useOnce(onFinish);
  const round = rounds[index]!;
  const locked = values.length > index;
  const value = values[index] ?? null;
  useScreen(`${index}-${locked}`);
  const winners = values.map(
    (entry, at) => scoreClosestRound(rounds[at]!, entry).winner,
  );

  const taunt = roundTaunt(
    index,
    rounds.length,
    winners[index] ?? null,
    value === null,
  );

  const lock = (entry: number | null) =>
    setValues((now) => (now.length === index ? [...now, entry] : now));
  const next = () => {
    if (index + 1 === rounds.length) {
      finish(closestResult(rounds, values));
      return;
    }
    setAddress(undefined);
    setIndex(index + 1);
  };

  return (
    <>
      <TrialHeader
        opponentName={opponentName}
        score={{
          player: winners.filter((side) => side === "player").length,
          opponent: winners.filter((side) => side === "opponent").length,
        }}
        tag={`السؤال ${index + 1} من ${rounds.length}`}
      />
      {round.form === "colour" ? (
        locked ? (
          <ColourReveal
            item={round.item}
            address={address}
            hue={value}
            opponentName={opponentName}
            taunt={taunt}
            onNext={next}
          />
        ) : (
          <ColourRound
            key={round.item.id}
            item={round.item}
            address={address}
            onShown={setAddress}
            onGiveUp={() => setDrawn([...drawn, index])}
            onLock={lock}
          />
        )
      ) : locked ? (
        <NumberReveal
          round={round}
          value={value}
          opponentName={opponentName}
          taunt={taunt}
          onNext={next}
        />
      ) : (
        <NumberRound key={round.item.id} item={round.item} onLock={lock} />
      )}
    </>
  );
}

function NumberRound({
  item,
  onLock,
}: {
  item: NumberItem;
  onLock: (value: number | null) => void;
}) {
  const { min, max, unit } = item;
  const [value, setValue] = useState<number | null>(null);
  const clock = useTrialClock({
    durationMs: CHOOSE_MS,
    running: true,
    onExpire: () => onLock(value),
  });
  const at = value ?? Math.round((min + max) / 2);
  const move = (next: number) =>
    setValue(Math.min(max, Math.max(min, Math.round(next))));
  return (
    <ClosestPhonePointer
      form="number"
      timer={clock}
      urgentFrom={5}
      prompt={item.prompt}
      chosen={value !== null}
      display={String(at)}
      unit={unit}
      {...(value === null ? { hint: "حرّك المؤشر للرقم اللي تتوقعه" } : {})}
      slider={{
        min,
        max,
        step: 1,
        value: String(at),
        valueText: value === null ? "ما اخترت رقم" : `${value} ${unit}`,
        onChange: (next) => move(Number(next)),
        onNudge: (direction) => move(at + direction),
      }}
      ends={{ left: String(min), right: String(max) }}
      lockDisabled={value === null}
      lockLabel="ثبّت الرقم"
      sending={false}
      onLock={() => onLock(value)}
    />
  );
}

/** Both numbers against the right one, on the line they were chosen from. */
function NumberReveal({
  round,
  value,
  opponentName,
  taunt,
  onNext,
}: {
  round: Extract<ClosestRound, { form: "number" }>;
  value: number | null;
  opponentName: string;
  taunt: string | null;
  onNext: () => void;
}) {
  const { item } = round;
  const { winner, points } = scoreClosestRound(round, value);
  const place = (number: number) => ({
    left: `${((number - item.min) / (item.max - item.min)) * 100}%`,
  });
  const off = (number: number) => {
    const gap = Math.abs(number - item.answer);
    return gap === 0 ? "بالضبط!" : `الفرق ${gap}`;
  };
  const dot =
    "absolute top-1/2 box-border size-[22px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white";
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[clamp(14px,3dvh,26px)] text-center font-play">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[2.8dvh]">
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
        <p className="m-0 max-w-[340px] font-question text-[19px] font-bold leading-[30px] [text-wrap:balance]">
          <BidiText>{item.prompt}</BidiText>
        </p>
        <div
          aria-hidden
          dir="ltr"
          className="w-full px-4 py-[clamp(10px,2.4dvh,22px)]"
        >
          <div className="relative h-3.5 rounded-full bg-[var(--look-lavender)]">
            <span
              className="absolute top-1/2 h-10 w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--look-ink)]"
              style={place(item.answer)}
            />
            <span
              className={cn(dot, "bg-team-2-base")}
              style={place(item.opponentAnswer)}
            />
            {value !== null && (
              <span
                className={cn(dot, "bg-team-1-base")}
                style={place(value)}
              />
            )}
          </div>
        </div>
        <div className="flex w-full max-w-[350px] items-stretch gap-2.5">
          <NumberTile
            id="player"
            label="رقمك"
            value={value === null ? "؟" : String(value)}
            line={value === null ? "" : off(value)}
            near={winner === "player"}
          />
          <NumberTile
            id="answer"
            label="الصح"
            value={String(item.answer)}
            line={item.unit}
            answer
          />
          <NumberTile
            id="opponent"
            label={`رقم ${opponentName}`}
            value={String(item.opponentAnswer)}
            line={off(item.opponentAnswer)}
            near={winner === "opponent"}
          />
        </div>
        <p className="m-0 text-[19px] leading-[30px] text-[color:var(--look-on-soft)]">
          {value === null ? "ما اخترت رقم" : `جبت ${points} من 10`}
        </p>
        {taunt && <OpponentSays opponentName={opponentName} line={taunt} />}
      </div>
      <TrialButton onClick={onNext}>التالي</TrialButton>
    </main>
  );
}

function NumberTile({
  id,
  label,
  value,
  line,
  near = false,
  answer = false,
}: {
  id: string;
  label: string;
  value: string;
  line: string;
  /** The nearer of the two. */
  near?: boolean;
  answer?: boolean;
}) {
  return (
    <p
      data-testid={`trial-number-${id}`}
      className={cn(
        "m-0 box-border flex min-w-0 flex-1 flex-col items-center rounded-[20px] px-1 py-[min(1.4dvh,11px)]",
        answer
          ? "bg-[var(--look-gold)]"
          : near
            ? "bg-[var(--look-right)] text-white"
            : "bg-[var(--look-lavender-soft)]",
      )}
    >
      <span className="text-[16px] font-bold leading-6">
        {label}
      </span>
      <strong className="text-[38px] font-extrabold leading-[46px] [font-family:var(--look-number-font)]">
        {value}
      </strong>
      <span className="min-h-6 text-[16px] font-medium leading-6">{line}</span>
    </p>
  );
}

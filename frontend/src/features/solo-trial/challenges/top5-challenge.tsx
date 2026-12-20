"use client";

import { useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { WorldRays } from "@/components/akwaan/world-rays";
import { Top5PhoneDecide } from "@/features/live-game-session/components/top5-phone-screen";
import { Top5BigCard } from "@/features/live-game-session/components/top5-tv-screen";
import { top5CardLine } from "@/features/live-game-session/components/top5-view-model";
import topFiveStyles from "@/features/live-game-session/components/top5.module.css";
import { Stamp } from "@/features/live-game-session/components/marhala-phone-screen";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { cn } from "@/lib/utils";
import type { Top5Card, TrialChallengeOf } from "../pack";
import type { Side } from "../rules";
import {
  dealTop5,
  heldBy,
  PLACES,
  topFive,
  top5Result,
  type DealtCard,
  type Top5Action,
} from "../top5-rules";
import { slippedTaunt } from "../taunts";
import { useTrialClock } from "../use-trial-clock";
import {
  OpponentSays,
  TrialButton,
  TrialHeader,
  useOnce,
  useScreen,
  type ChallengeProps,
} from "./shared";

const DECIDE_MS = 15_000;

const slotOf = (side: Side) => (side === "player" ? "1" : "2");

/**
 * What follows a decision, and for how long: the player's card lands, the
 * opponent thinks over the next one, and it lands too. A card that goes by
 * itself, because one side is full, only lands.
 */
const BEATS = { mine: 1_400, thinking: 1_700, theirs: 2_100, auto: 1_500 };
type Beat = keyof typeof BEATS;

/** The Match's two buttons, said to one person. */
const copyFor = (opponentName: string) => ({
  keep: "احتفظ فيها",
  keepLine: "تحسها من أفضل 5؟ خلها عندك",
  give: "دسّها عليه",
  giveLine: `تحسها فخ؟ ارمها على ${opponentName}`,
});

/**
 * «أفضل 5» for one person: the Match's phone to decide on, and its room's
 * screen (who holds what) between the decisions. Who was right is said once, at
 * the end, when the five are shown.
 */
export function Top5Challenge({
  challenge,
  opponentName,
  onFinish,
}: ChallengeProps<TrialChallengeOf<"top5">>) {
  const { cards, title } = challenge;
  const [choices, setChoices] = useState<(Top5Action | null)[]>([]);
  /** The card on screen, and what is happening to it. */
  const [{ at, beat }, setMoment] = useState<{
    at: number;
    /** `null` while the player decides. */
    beat: Beat | null;
  }>({ at: 0, beat: null });
  const finish = useOnce(onFinish);
  const dealt = dealTop5(cards, choices);
  const over = at === cards.length;
  useScreen(`${at}-${beat}`);

  const decide = (choice: Top5Action | null) => {
    if (beat !== null) return;
    setChoices([...choices, choice]);
    setMoment({ at, beat: "mine" });
  };
  const goOn = () => {
    if (beat === "thinking") {
      setMoment({ at, beat: "theirs" });
      return;
    }
    const next = dealt[at + 1];
    setMoment({
      at: at + 1,
      beat: !next ? null : next.auto ? "auto" : "thinking",
    });
  };

  if (over) {
    return (
      <Top5Reveal
        challenge={challenge}
        choices={choices}
        opponentName={opponentName}
        onNext={() => {
          const { winner, points, max } = top5Result(cards, choices);
          finish({ winner, points, max });
        }}
      />
    );
  }

  return (
    <>
      <TrialHeader
        opponentName={opponentName}
        // The count is the answer, so it waits for the reveal.
        score={{ player: "؟", opponent: "؟" }}
      />
      {beat === null ? (
        <>
          <Places dealt={dealt} opponentName={opponentName} />
          <DecideScreen
            key={cards[at]!.id}
            title={title}
            card={cards[at]!}
            cardNumber={at + 1}
            cardCount={cards.length}
            opponentName={opponentName}
            onDecide={decide}
          />
        </>
      ) : (
        <TableScreen
          key={`${at}-${beat}`}
          at={at}
          beat={beat}
          dealt={dealt}
          cardCount={cards.length}
          opponentName={opponentName}
          onDone={goOn}
        />
      )}
    </>
  );
}

/** The five places of each side, filled as far as they are, over a decision. */
function Places({
  dealt,
  opponentName,
}: {
  dealt: readonly DealtCard[];
  opponentName: string;
}) {
  return (
    <div className="flex flex-none justify-between gap-3 px-[18px] pb-1 font-play text-[16px] font-bold leading-7 text-brand-navy">
      {(["player", "opponent"] as const).map((side) => {
        const taken = heldBy(dealt, side);
        return (
          <p
            key={side}
            data-testid={`trial-places-${side}`}
            className="m-0 flex items-center gap-2"
          >
            <span>
              {side === "player" ? "أماكنك" : `أماكن ${opponentName}`}
            </span>
            <span className="sr-only">
              : {taken} من {PLACES}
            </span>
            <span aria-hidden className="flex gap-1">
              {Array.from({ length: PLACES }, (_, place) => (
                <span
                  key={place}
                  className={cn(
                    "box-border h-[18px] w-3 rounded-[4px] border-2 border-brand-navy",
                    place < taken
                      ? side === "player"
                        ? "bg-team-1-base"
                        : "bg-team-2-base"
                      : "bg-white",
                  )}
                />
              ))}
            </span>
          </p>
        );
      })}
    </div>
  );
}

function DecideScreen({
  title,
  card,
  cardNumber,
  cardCount,
  opponentName,
  onDecide,
}: {
  title: string;
  card: Top5Card;
  cardNumber: number;
  cardCount: number;
  opponentName: string;
  onDecide: (choice: Top5Action | null) => void;
}) {
  const clock = useTrialClock({
    durationMs: DECIDE_MS,
    running: true,
    onExpire: () => onDecide(null),
  });
  return (
    <Top5PhoneDecide
      title={title}
      label={card.name}
      cardNumber={cardNumber}
      cardCount={cardCount}
      clock={clock}
      canDecide
      deciding={undefined}
      disabled={false}
      onDecide={onDecide}
      copy={copyFor(opponentName)}
    />
  );
}

/** The card just decided, or being decided, over what each side now holds. */
function TableScreen({
  at,
  beat,
  dealt,
  cardCount,
  opponentName,
  onDone,
}: {
  at: number;
  beat: Beat;
  dealt: readonly DealtCard[];
  cardCount: number;
  opponentName: string;
  onDone: () => void;
}) {
  useTrialClock({ durationMs: BEATS[beat], running: true, onExpire: onDone });
  // `dealt` runs on to the player's next card; the beat says how much is out.
  const card = dealt[at]!;
  const held = dealt.slice(0, beat === "thinking" ? at : at + 1);
  const line = (() => {
    switch (beat) {
      case "thinking":
        return null;
      case "auto":
        return card.owner === "opponent"
          ? `امتلأت أماكنك، راحت ل${opponentName}`
          : `امتلأت أماكن ${opponentName}، صارت لك`;
      case "mine":
        if (card.late) return "خلص الوقت، بقت عندك";
        return card.action === "keep" ? "احتفظت فيها" : "دسّيتها عليه!";
      case "theirs":
        return card.action === "keep"
          ? `${opponentName} احتفظ فيها`
          : "دسّها عليك!";
    }
  })();
  return (
    <main className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(12px,2.6dvh,22px)] text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="26%" className="-z-10" />
      <p className="m-0 flex-none text-[18px] font-medium leading-[27px] text-brand-slate">
        {top5CardLine(at + 1, cardCount)}
      </p>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[2.2dvh] px-2.5">
        <Top5BigCard
          label={card.name}
          size="phone"
          testId="top5-current-card"
          className={
            beat === "thinking" || beat === "auto"
              ? topFiveStyles.cardIn
              : undefined
          }
        />
        <div
          role="status"
          className="mt-3 flex h-[56px] flex-none items-center justify-center gap-3"
        >
          {line === null ? (
            <>
              <TeamMascot slot="2" className="h-[52px] w-auto" />
              <strong className="text-[25px] font-bold leading-9">
                <bdi>{opponentName}</bdi> يفكر...
              </strong>
            </>
          ) : (
            // The colours of the two buttons: what was done, never whether it
            // was right.
            <strong
              className={cn(
                "whitespace-nowrap rounded-2xl border-[3px] border-brand-navy font-bold leading-[46px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                beat === "auto"
                  ? "bg-white px-4 text-[19px]"
                  : "px-5 text-[25px]",
                beat !== "auto" &&
                  (card.action === "keep"
                    ? "bg-[hsl(var(--brand-gold))]"
                    : "bg-[#EAE4FA]"),
                topFiveStyles.chipIn,
              )}
            >
              {line}
            </strong>
          )}
        </div>
      </div>
      <div className="flex h-[clamp(240px,37dvh,310px)] flex-none items-stretch gap-2.5">
        <Held side="player" title="عندك" cards={held} />
        <Held side="opponent" title={`عند ${opponentName}`} cards={held} />
      </div>
    </main>
  );
}

function Held({
  side,
  title,
  cards,
}: {
  side: Side;
  title: string;
  cards: readonly DealtCard[];
}) {
  const own = cards.filter((card) => card.owner === side);
  return (
    <section
      data-testid={`trial-held-${side}`}
      className="box-border flex min-w-0 flex-1 basis-0 flex-col rounded-[20px] border-[2.5px] border-brand-navy bg-white p-2"
    >
      <h2 className="m-0 flex flex-none items-center justify-center gap-1.5 font-play text-[17px] font-bold leading-7">
        <TeamMascot slot={slotOf(side)} className="h-6 w-auto" />
        <bdi>{title}</bdi>
      </h2>
      <ul className="m-0 mt-1 flex min-h-0 flex-1 list-none flex-col gap-[3px] p-0">
        {Array.from({ length: PLACES }, (_, place) => {
          const card = own[place];
          const slipped = card?.action === "give" && !card.auto;
          return (
            <li
              key={place}
              aria-hidden={!card}
              className={cn(
                "box-border flex max-h-[40px] min-h-0 min-w-0 flex-1 items-center justify-center rounded-[10px] border-2 px-1.5 text-[16px] font-bold",
                !card
                  ? "border-dashed border-brand-dash bg-white"
                  : slipped
                    ? "border-brand-navy bg-[#EAE4FA]"
                    : "border-brand-navy bg-white",
              )}
            >
              {card && <bdi className="min-w-0 truncate">{card.name}</bdi>}
              {slipped && <span className="sr-only">، مدسوسة</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** How long each of the five waits before it is turned. */
const TURN_MS = 1_100;

/** The five from the last up, each with its figure and whose it is. */
function Top5Reveal({
  challenge,
  choices,
  opponentName,
  onNext,
}: {
  challenge: TrialChallengeOf<"top5">;
  choices: readonly (Top5Action | null)[];
  opponentName: string;
  onNext: () => void;
}) {
  const { cards, unit, title } = challenge;
  const [turned, setTurned] = useState(0);
  const five = topFive(cards);
  const dealt = dealTop5(cards, choices);
  const ownerOf = (card: Top5Card) =>
    dealt.find((entry) => entry.id === card.id)!.owner;
  const shown = five.slice(five.length - turned);
  const count = (side: Side) =>
    shown.filter((card) => ownerOf(card) === side).length;
  const done = turned === five.length;
  const result = top5Result(cards, choices);
  const taunt = done ? slippedTaunt(result.winner, result.slipped) : null;
  useScreen(`reveal-${done}`);

  return (
    <>
      <TrialHeader
        opponentName={opponentName}
        score={{ player: count("player"), opponent: count("opponent") }}
      />
      {!done && (
        <Turn key={turned} onTurn={() => setTurned(turned + 1)} />
      )}
      <main
        data-testid="trial-top5-reveal"
        className="flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[clamp(14px,3dvh,26px)] text-center font-play text-brand-navy"
      >
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[1.8dvh]">
          <div
            className={cn(
              "flex h-[68px] flex-none items-center",
              taunt && "[@media(max-height:700px)]:mb-2",
            )}
          >
            {done ? (
              <Stamp
                tone={result.winner === "player" ? "green" : "coral"}
                size={36}
              >
                {result.winner === "player"
                  ? "التحدي لك!"
                  : `التحدي ل${opponentName}`}
              </Stamp>
            ) : (
              <h1 className="m-0 text-[27px] font-bold leading-10">
                أفضل 5 طلعت عند مين؟
              </h1>
            )}
          </div>
          <p
            className={cn(
              "m-0 text-[16px] font-medium leading-6 text-brand-slate [text-wrap:balance]",
              // A short phone has room for it or for what the opponent says.
              taunt && "[@media(max-height:700px)]:hidden",
            )}
          >
            <BidiText>{title}</BidiText>
          </p>
          <ol className="m-0 flex w-full list-none flex-col gap-[min(1dvh,8px)] p-0">
            {five.map((card, at) => (
              <FiveRow
                key={card.id}
                turned={at >= five.length - turned}
                owner={ownerOf(card)}
                opponentName={opponentName}
                name={card.name}
                figure={`${card.value} ${unit}`}
              />
            ))}
          </ol>
          <div className="flex min-h-[78px] flex-none flex-col justify-start gap-1">
            {done && (
              <>
                <p className="m-0 text-[19px] font-bold leading-[30px]">
                  قراراتك الصح {result.right} من {result.turns}، جبت{" "}
                  {result.points} من {result.max}
                </p>
                <p className="m-0 text-[15px] leading-6 text-brand-slate [text-wrap:balance]">
                  <Traps cards={cards} five={five} />
                </p>
                {taunt && (
                  <OpponentSays opponentName={opponentName} line={taunt} />
                )}
              </>
            )}
          </div>
        </div>
        <div className="flex w-full flex-none flex-col justify-end">
          {done ? (
            <TrialButton onClick={onNext}>التالي</TrialButton>
          ) : (
            // Holds the button's place, so nothing moves when it comes.
            <div aria-hidden className="invisible">
              <TrialButton onClick={() => undefined} disabled>
                {" "}
              </TrialButton>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function Turn({ onTurn }: { onTurn: () => void }) {
  useTrialClock({ durationMs: TURN_MS, running: true, onExpire: onTurn });
  return null;
}

function Traps({
  cards,
  five,
}: {
  cards: readonly Top5Card[];
  five: readonly Top5Card[];
}): ReactNode {
  const traps = cards
    .filter((card) => !five.includes(card))
    .sort((a, b) => b.value - a.value);
  return (
    <>
      برا الخمسة:{" "}
      {traps.map(({ id, name, value }, at) => (
        <span key={id} className="whitespace-nowrap">
          {name} {value}
          {at < traps.length - 1 ? "، " : ""}
        </span>
      ))}
    </>
  );
}

function FiveRow({
  turned,
  owner,
  opponentName,
  name,
  figure,
}: {
  turned: boolean;
  owner: Side;
  opponentName: string;
  name: string;
  figure: string;
}) {
  const row =
    "box-border flex h-[clamp(38px,6.2dvh,50px)] items-center gap-2.5 rounded-[15px] px-3";
  if (!turned) {
    return (
      <li
        className={cn(
          row,
          "justify-center border-2 border-dashed border-brand-dash bg-white text-[20px] font-bold text-brand-slate",
        )}
      >
        ؟
      </li>
    );
  }
  return (
    <li
      className={cn(
        row,
        "border-[2.5px] border-brand-navy",
        topFiveStyles.chipIn,
        owner === "player" ? "bg-brand-mint" : "bg-white",
      )}
    >
      <span aria-hidden className="flex-none">
        <TeamMascot
          slot={slotOf(owner)}
          className="block h-[clamp(28px,4.8dvh,38px)] w-auto"
        />
      </span>
      <strong className="min-w-0 flex-1 truncate text-right text-[19px] font-bold leading-7">
        <bdi>{name}</bdi>
      </strong>
      <span className="flex-none text-[18px] font-bold leading-7">
        {figure}
      </span>
      <span className="sr-only">
        {owner === "player" ? "عندك" : `عند ${opponentName}`}
      </span>
    </li>
  );
}

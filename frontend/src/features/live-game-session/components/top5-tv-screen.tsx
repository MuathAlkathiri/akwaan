"use client";

import type { CSSProperties, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { DrawnPhone } from "../match/components/stage/drawn-phone";
import {
  FieldTurnStatus,
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "./top5.module.css";
import {
  TOP5_COPY,
  top5CardLine,
} from "./top5-view-model";

/** One side of «أفضل 5» on the room's screen. */
export interface Top5TvTeam {
  id: string;
  name: string;
  slot: TeamSlot;
  /** The cards this team holds, in the order they came to it. */
  cards: ReadonlyArray<{ id: string; label: string; slipped: boolean }>;
  /** Who decides for this team when it is its card. */
  decider?: { name: string; avatarKey: string | undefined };
}

/** A card slipped to the other team a moment ago. */
export interface Top5TvSlip {
  fromTeamId: string;
  entryId: string;
  label: string;
  cardNumber: number;
}

/**
 * «أفضل 5» on the room's screen while the cards are dealt: the topic in the
 * top row with the card count and its clock, each team's cards along the top
 * of its side, the card in the middle, and the two phones — the deciding
 * team's lit with its two buttons, the other's dark with its cards. Right
 * after a give, «دسّوها عليهم!»: the card flies to the other team.
 *
 * Display only. Nothing here decides or sends anything.
 */
export function Top5TvScreen({
  scope,
  title,
  card,
  cardNumber,
  cardCount,
  clock,
  teams,
  activeTeamId,
  slip,
  rayColor,
}: {
  scope?: string;
  title: string;
  card: { label: string; picture?: ReactNode } | null;
  cardNumber: number;
  cardCount: number;
  clock?: { seconds: number; fraction: number };
  teams: readonly [Top5TvTeam, Top5TvTeam];
  activeTeamId: string;
  slip?: Top5TvSlip;
  rayColor: string;
}) {
  const shownNumber = slip ? slip.cardNumber : cardNumber;
  const fieldTeams = teams.map((team, index) => {
    const tilt = index === 0 ? 4 : -4;
    // The slipped card is in the air: it lands in the list when it lands.
    const cards = slip
      ? team.cards.filter((owned) => owned.id !== slip.entryId)
      : team.cards;
    const top = <OwnedCards teamName={team.name} cards={cards} />;
    if (slip) {
      const from = team.id === slip.fromTeamId;
      return {
        id: team.id,
        name: team.name,
        slot: team.slot,
        status: from ? TOP5_COPY.slipped : TOP5_COPY.received,
        phone: (
          <DrawnPhone
            slot={team.slot}
            state={from ? "holding" : "dealt"}
            tilt={tilt}
          />
        ),
        ...(from ? {} : { phoneClassName: "-mb-[78px]" }),
        top,
      } satisfies FieldTeam;
    }
    const active = team.id === activeTeamId;
    return {
      id: team.id,
      name: team.name,
      slot: team.slot,
      status: active ? (
        team.decider ? (
          <FieldTurnStatus
            kind="decision"
            name={team.decider.name}
            avatarKey={team.decider.avatarKey}
            slot={team.slot}
          />
        ) : (
          "يقررون"
        )
      ) : (
        TOP5_COPY.waiting
      ),
      phone: (
        <DrawnPhone
          slot={team.slot}
          state={active ? "deciding" : "holding"}
          tilt={tilt}
        />
      ),
      ...(active ? { phoneClassName: "-mb-[78px]" } : {}),
      top,
    } satisfies FieldTeam;
  }) as [FieldTeam, FieldTeam];

  const fromIndex = slip
    ? Math.max(
        0,
        teams.findIndex((team) => team.id === slip.fromTeamId),
      )
    : 0;

  return (
    <section
      dir="rtl"
      data-testid="top5-panel"
      data-moment={slip ? "slip" : "deciding"}
      className="flex min-h-[635px] flex-1 flex-col overflow-hidden bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      <span data-testid="top5-card-counter" className="sr-only">
        {top5CardLine(shownNumber, cardCount)}
      </span>
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={TOP5_COPY.name}
        title={title}
        question
        titleSize={title.length > 48 ? "sm" : "md"}
        sideWidth={256}
        end={
          slip ? (
            <span className="flex flex-col items-end gap-2.5">
              <span className="whitespace-nowrap text-[20px] font-bold leading-7">
                {top5CardLine(shownNumber, cardCount)}
              </span>
              <span aria-hidden className="flex gap-1">
                {Array.from({ length: cardCount }, (_unused, index) => (
                  <i
                    key={index}
                    className={cn(
                      "box-border block h-[9px] w-[15px] rounded-[4px] border-2 border-[hsl(var(--brand-navy))]",
                      index < shownNumber
                        ? "bg-[hsl(var(--brand-gold))]"
                        : "bg-white",
                    )}
                  />
                ))}
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-3.5">
              <span className="whitespace-nowrap text-[20px] font-bold leading-7">
                {top5CardLine(shownNumber, cardCount)}
              </span>
              {clock && (
                <RingTimer
                  seconds={clock.seconds}
                  fraction={clock.fraction}
                  size="tv-xs"
                />
              )}
            </span>
          )
        }
      />
      <PlayField
        teams={fieldTeams}
        rayColor={rayColor}
        center={
          slip ? (
            <SlipCenter
              label={slip.label}
              rightToLeft={teams[fromIndex]!.slot === "1"}
            />
          ) : (
            card && (
              <div className="flex size-full flex-col items-center justify-center gap-11 px-5">
                {card.picture}
                <Top5BigCard
                  key={card.label}
                  label={card.label}
                  size="tv"
                  testId="top5-current-card"
                  className={styles.cardIn}
                />
                <span className="text-center text-[25px] font-bold leading-[38px]">
                  {TOP5_COPY.ask}
                </span>
              </div>
            )
          )
        }
      />
    </section>
  );
}

/** A team's cards across the top of its side, two abreast. */
function OwnedCards({
  teamName,
  cards,
}: {
  teamName: string;
  cards: Top5TvTeam["cards"];
}) {
  return (
    <ul
      aria-label={`بطاقات ${teamName}`}
      data-testid="top5-team-cards"
      className="absolute inset-x-0 top-[18px] z-[1] m-0 grid list-none grid-cols-2 gap-2 p-0"
    >
      {cards.map((owned) => (
        <li
          key={owned.id}
          data-slipped={owned.slipped ? "true" : "false"}
          className={cn(
            "relative box-border flex h-10 min-w-0 items-center justify-center rounded-[11px] border-2 border-[hsl(var(--brand-navy))] bg-white px-2.5 text-center text-[17px] font-bold leading-9",
            styles.chipIn,
          )}
        >
          <bdi className="min-w-0 truncate">{owned.label}</bdi>
          {owned.slipped && (
            <SlippedTag className="absolute -top-2.5 left-2 text-[12px] leading-4" />
          )}
        </li>
      ))}
    </ul>
  );
}

/** «مدسوسة»: this card was slipped to the team holding it. */
export function SlippedTag({ className }: { className?: string }) {
  return (
    <span
      data-testid="top5-slipped-tag"
      className={cn(
        "flex-none rounded-lg border-2 border-[hsl(var(--brand-navy))] bg-white px-1.5 text-[13px] font-bold leading-[18px]",
        className,
      )}
    >
      {TOP5_COPY.slippedTag}
    </span>
  );
}

/**
 * The card itself: white, navy edge, two purple shadows, a little tilted.
 * `tv` in the middle of the room's screen, `reveal` with its figure under the
 * name, `slip` on its way across, `phone` on a player's phone.
 */
export function Top5BigCard({
  label,
  size,
  value,
  testId,
  className,
  style,
}: {
  label: string;
  size: "tv" | "reveal" | "slip" | "phone";
  value?: string;
  testId?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn(
        "box-border w-full max-w-[540px] rotate-[-2deg] rounded-[30px] border-4 border-[hsl(var(--brand-navy))] bg-white px-[26px] text-center shadow-[8px_10px_0_#7C62D5,16px_20px_0_#4B3A93]",
        size === "phone" ? "py-[clamp(10px,3dvh,34px)]" : "pb-9 pt-[34px]",
        className,
      )}
      style={style}
    >
      <strong
        data-testid={testId}
        className={cn(
          "block font-bold [overflow-wrap:anywhere] [text-wrap:balance]",
          // The card is the question while it is asked, and a result once shown.
          size === "reveal" ? "font-play" : "font-question",
          size === "tv"
            ? "text-[50px] leading-[70px]"
            : size === "reveal"
              ? "text-[44px] leading-[62px]"
              : size === "slip"
                ? "text-[40px] leading-[56px]"
                : "text-[36px] leading-[50px]",
        )}
      >
        <BidiText>{label}</BidiText>
      </strong>
      {value && (
        <span
          data-testid="top5-card-value"
          className="mt-1 block text-[30px] font-bold leading-[44px]"
        >
          <BidiText>{value}</BidiText>
        </span>
      )}
    </div>
  );
}

/**
 * «دسّوها عليهم!»: the card on its way to the other team over a dotted arc,
 * and the gold stamp under it.
 */
function SlipCenter({
  label,
  rightToLeft,
}: {
  label: string;
  rightToLeft: boolean;
}) {
  // The first team stands on the right (RTL), the second on the left.
  const toward = rightToLeft ? -1 : 1;
  return (
    <div
      data-testid="top5-slip"
      className="flex size-full flex-col items-center justify-center gap-11 px-5"
    >
      <div className="relative flex w-full justify-center">
        <svg
          viewBox="0 0 560 200"
          aria-hidden
          className="pointer-events-none absolute left-0 top-[-60px] h-[200px] w-full overflow-visible"
          style={rightToLeft ? undefined : { transform: "scaleX(-1)" }}
        >
          <path
            d="M520 130C430 10 150 0 10 110"
            fill="none"
            stroke="hsl(var(--brand-navy))"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="2 18"
          />
        </svg>
        <div className="relative mt-[26px] w-[340px]">
          <Top5BigCard
            label={label}
            size="slip"
            testId="top5-slip-card"
            className={styles.slipCard}
            style={
              {
                "--slip-from": `${toward * -60}px`,
                "--slip-to": `${toward * 95}px`,
                "--slip-turn": `${toward * 9}deg`,
              } as CSSProperties
            }
          />
        </div>
      </div>
      <strong
        className={cn(
          "inline-block -rotate-[5deg] whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-[26px] pb-2 pt-0.5 font-play text-[32px] font-bold leading-[50px] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
          styles.stamp,
        )}
      >
        {TOP5_COPY.slipStamp}
      </strong>
    </div>
  );
}

"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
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
import { useStageGlow } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { UnderlinedTitle } from "../match/components/underlined-title";
import styles from "./top5.module.css";
import {
  TOP5_COPY,
  top5CardLine,
  top5FullLine,
  top5PlacingLine,
  top5RestLine,
} from "./top5-view-model";

const other = (slot: TeamSlot): TeamSlot => (slot === "1" ? "2" : "1");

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

/** One team is full: the rest go to `teamId`, with nobody deciding. */
export interface Top5TvPlacing {
  teamId: string;
  /** «امتلأت أماكن …» is still up; the next name has not come yet. */
  notice: boolean;
}

/**
 * «أفضل 5» on the room's screen while the cards are dealt: the topic in the
 * top row with the card count and its clock, each team's cards along the top
 * of its side, the card in the middle in the hands of the team whose moment it
 * is, and the two phones — the deciding team's lit with its two buttons, the
 * other's dark with its cards. Right after a give, «دسّوها عليهم!»: the card
 * flies to the other team, whose character shakes. Once a team has its five,
 * «امتلأت أماكن …!», then each name left goes to the other.
 *
 * What the room was already looking at does not arrive again: a screen opened
 * in the middle draws the step as it stands (`arrives` for one that was here).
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
  places,
  placing,
  slip,
  rayColor,
  arrives = false,
}: {
  scope?: string;
  title: string;
  card: { label: string; picture?: ReactNode } | null;
  cardNumber: number;
  cardCount: number;
  clock?: { seconds: number; fraction: number };
  teams: readonly [Top5TvTeam, Top5TvTeam];
  activeTeamId: string;
  /** How many places each team has; without it, the cards alone are drawn. */
  places?: number;
  placing?: Top5TvPlacing;
  slip?: Top5TvSlip;
  rayColor: string;
  /** The room watched the count into this card, so the card comes in. */
  arrives?: boolean;
}) {
  const shownNumber = slip ? slip.cardNumber : cardNumber;
  const moment = placing
    ? placing.notice
      ? "full"
      : "placing"
    : slip
      ? "slip"
      : "deciding";
  const step = `${moment}:${shownNumber}`;
  const openedOn = useRef(arrives ? undefined : step);
  if (openedOn.current !== step) openedOn.current = undefined;
  const live = openedOn.current === undefined;
  const heldAtOpen = useRef(
    new Set(teams.flatMap((team) => team.cards.map((card) => card.id))),
  );
  // Whose hands the card is in: the decider's, the slipper's, or, with one
  // team full, the team the rest go to.
  const holderId = placing
    ? placing.teamId
    : slip
      ? slip.fromTeamId
      : activeTeamId;
  const holder = teams.find((team) => team.id === holderId) ?? teams[0];
  const fieldTeams = teams.map((team, index) => {
    const tilt = index === 0 ? 4 : -4;
    // The slipped card is in the air: it lands in the list when it lands.
    const cards = slip
      ? team.cards.filter((owned) => owned.id !== slip.entryId)
      : team.cards;
    const list = {
      teamName: team.name,
      slot: team.slot,
      cards,
      heldAtOpen: heldAtOpen.current,
    };
    const top = places ? (
      <TeamPlaces {...list} places={places} />
    ) : (
      <OwnedCards {...list} />
    );
    // The character holding the card has left its place beside the name.
    const mascot =
      team.id === holder.id
        ? { mascot: <span aria-hidden className="block h-[46px]" /> }
        : {};
    if (placing) {
      const takes = team.id === placing.teamId;
      return {
        id: team.id,
        name: team.name,
        slot: team.slot,
        status: takes ? TOP5_COPY.takesRest : TOP5_COPY.fullStatus,
        phone: (
          <DrawnPhone
            slot={team.slot}
            state={takes ? "dealt" : "holding"}
            tilt={tilt}
          />
        ),
        top,
        ...mascot,
      } satisfies FieldTeam;
    }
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
        ...(from
          ? mascot
          : {
              phoneClassName: "-mb-[78px]",
              mascot: (
                <span
                  className={cn("-mb-2 block size-[116px]", live && styles.hit)}
                >
                  <TeamMascot
                    slot={team.slot}
                    pose="sad"
                    className="size-full"
                  />
                </span>
              ),
            }),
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
      // Five places take the height the raised phone would stand in.
      ...(active && !places ? { phoneClassName: "-mb-[78px]" } : {}),
      top,
      ...mascot,
    } satisfies FieldTeam;
  }) as [FieldTeam, FieldTeam];

  const fromIndex = slip
    ? Math.max(
        0,
        teams.findIndex((team) => team.id === slip.fromTeamId),
      )
    : 0;

  const taking = placing
    ? teams.find((team) => team.id === placing.teamId)
    : undefined;
  const full = placing
    ? teams.find((team) => team.id !== placing.teamId)
    : undefined;

  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid="top5-panel"
      data-moment={moment}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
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
        subtitle={
          taking && placing && !placing.notice ? (
            <span data-testid="top5-placing-line">
              <BidiText>{top5PlacingLine(taking.name)}</BidiText>
            </span>
          ) : placing || slip ? (
            // The row keeps its height, so the field does not jump.
            <span aria-hidden>&nbsp;</span>
          ) : (
            TOP5_COPY.ask
          )
        }
        end={
          slip ? (
            <span className="flex flex-col items-end gap-2.5">
              <span className="whitespace-nowrap text-[20px] font-bold leading-7 text-[color:var(--look-on)]">
                {top5CardLine(shownNumber, cardCount)}
              </span>
              <span aria-hidden className="flex gap-1">
                {Array.from({ length: cardCount }, (_unused, index) => (
                  <i
                    key={index}
                    className={cn(
                      "block h-2 w-[17px] rounded-full",
                      index < shownNumber
                        ? "bg-[var(--look-gold)]"
                        : "bg-[color-mix(in_srgb,var(--look-on)_18%,transparent)]",
                    )}
                  />
                ))}
              </span>
            </span>
          ) : (
            // As tall without the ring, so the field does not jump when the
            // rest start placing themselves and the clock goes.
            <span className="flex min-h-[76px] items-center gap-3.5">
              <span className="whitespace-nowrap text-[20px] font-bold leading-7 text-[color:var(--look-on)]">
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
          <div className="flex size-full min-h-0 flex-col items-center justify-end px-3">
            {placing?.notice && full && taking ? (
              <div
                data-testid="top5-full"
                className="mb-6 flex flex-col items-center gap-5 text-center"
              >
                <strong
                  className={cn(
                    look.call,
                    "block max-w-full text-[56px] leading-[80px] [overflow-wrap:anywhere] [text-wrap:balance]",
                    live && styles.fullStamp,
                  )}
                >
                  <UnderlinedTitle text={top5FullLine(full.name)} />
                </strong>
                <span className="text-[25px] font-bold leading-[38px] text-[color:var(--look-on)] [text-wrap:balance]">
                  <BidiText>{top5RestLine(taking.name)}</BidiText>
                </span>
              </div>
            ) : slip ? (
              <SlipCenter
                label={slip.label}
                rightToLeft={teams[fromIndex]!.slot === "1"}
                live={live}
              />
            ) : (
              card && (
                <>
                  {card.picture && (
                    <div className="mb-4 flex-none">{card.picture}</div>
                  )}
                  <Top5BigCard
                    key={card.label}
                    label={card.label}
                    size="tv"
                    testId="top5-current-card"
                    fresh={live}
                    className={cn("z-[1] -mb-5", live && styles.cardIn)}
                  />
                </>
              )
            )}
            <Top5Holder slot={holder.slot} />
          </div>
        }
      />
    </LookStage>
  );
}

/** The character whose card it is, holding it up from the field's foot. */
export function Top5Holder({
  slot,
  pose = "cheer",
}: {
  slot: TeamSlot;
  pose?: "cheer" | "sad";
}) {
  return (
    <span
      data-testid="top5-holder"
      data-slot={slot}
      className="-mb-3 block h-[212px] min-h-[96px] w-[212px] shrink"
    >
      <TeamMascot slot={slot} pose={pose} className="size-full" />
    </span>
  );
}

interface TeamList {
  teamName: string;
  slot: TeamSlot;
  cards: Top5TvTeam["cards"];
  /** What the teams held when this screen opened: it does not come in. */
  heldAtOpen: ReadonlySet<string>;
}

/**
 * A team's places down the top of its side: all of them from the first card,
 * each taking the name that lands in it.
 */
function TeamPlaces({
  teamName,
  slot,
  cards,
  heldAtOpen,
  places,
}: TeamList & { places: number }) {
  return (
    <ul
      aria-label={`بطاقات ${teamName}`}
      data-testid="top5-team-cards"
      className="absolute inset-x-0 top-3.5 z-[1] m-0 grid list-none gap-1.5 p-0"
    >
      {Array.from({ length: places }, (_unused, index) => {
        const owned = cards[index];
        const fresh = owned !== undefined && !heldAtOpen.has(owned.id);
        return (
          <li
            key={owned?.id ?? `place-${index}`}
            data-testid="top5-place"
            data-filled={owned ? "true" : "false"}
            {...(fresh ? { "data-fresh": "true" } : {})}
            className={cn(
              TOP5_ROW,
              owned ? TOP5_ROW_FILLED : TOP5_ROW_EMPTY,
              fresh && styles.chipIn,
            )}
          >
            {owned && (
              <>
                <bdi className="min-w-0 flex-1 truncate">{owned.label}</bdi>
                {owned.slipped && <SlippedTag from={other(slot)} />}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A team's cards across the top of its side, two abreast. */
function OwnedCards({ teamName, slot, cards, heldAtOpen }: TeamList) {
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
          {...(heldAtOpen.has(owned.id) ? {} : { "data-fresh": "true" })}
          className={cn(
            TOP5_ROW,
            TOP5_ROW_FILLED,
            "text-[19px]",
            !heldAtOpen.has(owned.id) && styles.chipIn,
          )}
        >
          <bdi className="min-w-0 flex-1 truncate">{owned.label}</bdi>
          {owned.slipped && <SlippedTag from={other(slot)} size={22} />}
        </li>
      ))}
    </ul>
  );
}

/** A card's row on the room's screen, while dealt and while turned. */
export const TOP5_ROW =
  "box-border flex h-11 min-w-0 items-center gap-2.5 rounded-[13px] px-3.5 text-[23px] font-normal leading-[40px] [font-family:var(--look-title-font)]";
export const TOP5_ROW_FILLED =
  "bg-[var(--look-cream)] text-[color:var(--look-ink)]";
const TOP5_ROW_EMPTY = "bg-white/[0.09]";

/**
 * «مدسوسة»: the fingerprint, in its colour, of the team that slipped this card
 * to the one holding it.
 */
export function SlippedTag({
  from,
  size = 27,
  className,
}: {
  from: TeamSlot;
  size?: number;
  className?: string;
}) {
  return (
    <span
      data-testid="top5-slipped-tag"
      data-from={from}
      className={cn("flex flex-none", className)}
    >
      <span className="sr-only">{TOP5_COPY.slippedTag}</span>
      <svg
        viewBox="0 0 40 40"
        width={size}
        height={size}
        aria-hidden
        className={from === "1" ? "text-team-1-base" : "text-team-2-base"}
      >
        <circle cx="20" cy="20" r="20" fill="currentColor" />
        <path
          d="M11 25v-6a9 9 0 0 1 18 0v5M15.5 28v-9a4.5 4.5 0 0 1 9 0v10M20 19v12M12.5 12a11 11 0 0 1 15 0"
          fill="none"
          stroke="white"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/**
 * The card itself: a plain cream one, white on a phone's cream page.
 * `tv` in the middle of the room's screen, `reveal` with its figure under the
 * name, `slip` on its way across, `phone` on a player's phone.
 */
export function Top5BigCard({
  label,
  size,
  value,
  testId,
  fresh = false,
  className,
  style,
}: {
  label: string;
  size: "tv" | "reveal" | "slip" | "phone";
  value?: string;
  testId?: string;
  /** It comes in while the room watches. */
  fresh?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      {...(fresh ? { "data-fresh": "true" } : {})}
      className={cn(
        "relative box-border w-full max-w-[540px] flex-none rounded-[26px] px-[26px] text-center text-[color:var(--look-ink)]",
        size === "phone"
          ? "border-2 border-[color:var(--look-line)] bg-white py-[clamp(10px,3dvh,34px)]"
          : "bg-[var(--look-cream)] pb-7 pt-8",
        className,
      )}
      style={style}
    >
      <strong
        data-testid={testId}
        className={cn(
          "block font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere] [text-wrap:balance]",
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
          className="block font-play text-[26px] font-bold leading-[38px]"
        >
          <BidiText>{value}</BidiText>
        </span>
      )}
    </div>
  );
}

/**
 * «دسّوها عليهم!»: the card on its way to the other team over a dotted arc,
 * and the gold stamp under it, over the hands that threw it.
 */
function SlipCenter({
  label,
  rightToLeft,
  live,
}: {
  label: string;
  rightToLeft: boolean;
  live: boolean;
}) {
  // The first team stands on the right (RTL), the second on the left.
  const toward = rightToLeft ? -1 : 1;
  return (
    <div
      data-testid="top5-slip"
      className="mb-4 flex w-full flex-col items-center gap-6"
    >
      <div className="relative flex w-full justify-center">
        <svg
          viewBox="0 0 560 200"
          aria-hidden
          className="pointer-events-none absolute left-0 top-[-48px] h-[200px] w-full overflow-visible"
          style={rightToLeft ? undefined : { transform: "scaleX(-1)" }}
        >
          <path
            d="M520 130C430 10 150 0 10 110"
            fill="none"
            stroke="var(--look-lavender)"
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
            className={live ? styles.slipCard : styles.slipLanded}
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
          "inline-block -rotate-[5deg] whitespace-nowrap rounded-[18px] bg-[var(--look-gold)] px-7 pb-1 pt-2 text-[36px] font-normal leading-[50px] text-[color:var(--look-ink)] [font-family:var(--look-title-font)]",
          live && styles.stamp,
        )}
      >
        {TOP5_COPY.slipStamp}
      </strong>
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { MobileActionArea } from "../match/components/mobile-action-area";
import { PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";
import { SlippedTag, Top5BigCard } from "./top5-tv-screen";
import styles from "./top5-phone.module.css";
import {
  TOP5_COPY,
  top5CardLine,
  top5DeciderLine,
  top5DecidingLine,
  top5PlacesLeft,
  type Top5AloneCopy,
} from "./top5-view-model";

/** The two decisions: the same size and weight, neither dressed as danger. */
const DECISION =
  "min-h-[clamp(48px,13.3dvh,104px)] flex-col gap-0 rounded-[22px] px-[18px] py-[clamp(4px,1.2dvh,10px)] text-center";
const DECISION_LINE =
  "text-[17px] font-bold leading-[25px] [font-family:var(--font-play)]";
const DECISION_WORD =
  "block text-[31px] font-normal leading-[42px] [font-family:var(--look-title-font)]";

const PLACES_CHIP =
  "whitespace-nowrap rounded-full bg-[var(--look-lavender-soft)] px-3.5 py-0.5";

const other = (slot: TeamSlot): TeamSlot => (slot === "1" ? "2" : "1");

/**
 * The deciding team's phone: the topic, the card's clock and count, the card,
 * and — on the one phone the server lets decide — «احتفظ فيها» and «دسّها
 * عليهم». A teammate sees the same card without the buttons, and who decides.
 */
export function Top5PhoneDecide({
  title,
  label,
  cardNumber,
  cardCount,
  clock,
  canDecide,
  deciding,
  disabled,
  onDecide,
  decider,
  placesLeft,
  copy = TOP5_COPY,
  alone,
}: {
  title: string;
  label: string;
  cardNumber: number;
  cardCount: number;
  clock?: { seconds: number; fraction: number };
  canDecide: boolean;
  deciding: "keep" | "give" | undefined;
  disabled: boolean;
  onDecide: (action: "keep" | "give") => void;
  /** For a teammate: who decides. */
  decider?: { name: string; avatarKey: string | undefined; slot: TeamSlot };
  /** How many places each team still has; absent without the rule. */
  placesLeft?: { own: number; other: number };
  /** The two decisions' words, when one person plays and not a team. */
  copy?: Record<"keep" | "keepLine" | "give" | "giveLine", string>;
  /** Everything else it says, when there is no TV and a side is one player. */
  alone?: Top5AloneCopy;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="top5-panel"
        data-watch-only={canDecide ? "false" : "true"}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(12px,3.3dvh,26px)] pt-1",
          styles.page,
        )}
      >
        <span data-testid="top5-card-counter" className="sr-only">
          {top5CardLine(cardNumber, cardCount)}
        </span>
        <div className="flex min-h-0 flex-1 flex-col">
          <strong className="block flex-none rounded-[18px] bg-[var(--look-lavender-soft)] px-4 py-[clamp(6px,1.5dvh,12px)] text-center font-question text-[19px] font-bold leading-[30px] [text-wrap:balance]">
            <BidiText>{title}</BidiText>
          </strong>
          <div className="mt-[clamp(4px,1dvh,14px)] flex flex-none items-center justify-center gap-3.5 [@media(max-height:700px)]:-my-[7px]">
            {clock && (
              <RingTimer
                seconds={clock.seconds}
                fraction={clock.fraction}
                size="phone-sm"
                className="[@media(max-height:700px)]:scale-[0.8]"
              />
            )}
            <span className="text-[18px] font-bold leading-[27px]">
              {top5CardLine(cardNumber, cardCount)}
            </span>
          </div>
          {placesLeft && (
            <p className="m-0 mt-[clamp(2px,0.8dvh,10px)] flex flex-none items-center justify-center gap-2 text-[17px] font-bold leading-[26px]">
              <span data-testid="top5-places-own" className={PLACES_CHIP}>
                {alone
                  ? alone.ownLeft(placesLeft.own)
                  : `باقي لكم ${top5PlacesLeft(placesLeft.own)}`}
              </span>
              <span data-testid="top5-places-other" className={PLACES_CHIP}>
                {alone
                  ? alone.otherLeft(placesLeft.other)
                  : `باقي لهم ${top5PlacesLeft(placesLeft.other)}`}
              </span>
            </p>
          )}
          <div className="flex min-h-0 flex-1 items-center justify-center px-2.5 pb-[clamp(4px,1dvh,14px)]">
            <Top5BigCard
              key={label}
              label={label}
              size="phone"
              testId="top5-current-card"
            />
          </div>
        </div>
        {canDecide ? (
          <MobileActionArea className={cn("pt-2", styles.press)}>
            <div data-testid="top5-decider-controls" className="contents" />
            {deciding && (
              <p
                role="status"
                className="m-0 text-center text-[16px] font-bold text-[color:var(--look-purple)]"
              >
                {(alone ?? TOP5_COPY).sending}
              </p>
            )}
            <div className="flex flex-col gap-[clamp(8px,1.6dvh,18px)]">
              <button
                type="button"
                disabled={disabled || Boolean(deciding)}
                onClick={() => onDecide("keep")}
                data-testid="top5-keep"
                className={cn(PHONE_GOLD, DECISION, styles.button)}
              >
                <strong className={DECISION_WORD}>{copy.keep}</strong>
                <span className={DECISION_LINE}>{copy.keepLine}</span>
              </button>
              <button
                type="button"
                disabled={disabled || Boolean(deciding)}
                onClick={() => onDecide("give")}
                data-testid="top5-give"
                className={cn(
                  PHONE_GOLD,
                  DECISION,
                  styles.button,
                  "bg-[var(--look-purple)] text-white",
                )}
              >
                <strong className={DECISION_WORD}>{copy.give}</strong>
                <span className={DECISION_LINE}>{copy.giveLine}</span>
              </button>
            </div>
          </MobileActionArea>
        ) : (
          decider && (
            <p
              data-testid="top5-decider-name"
              className={cn(
                "m-0 flex min-h-[clamp(48px,13.3dvh,104px)] flex-none items-center justify-center gap-2 text-center text-[19px] font-bold leading-[30px]",
                styles.press,
              )}
            >
              <PlayerAvatar
                avatarKey={decider.avatarKey}
                slot={decider.slot}
                size={36}
              />
              <bdi>{top5DeciderLine(decider.name)}</bdi>
            </p>
          )
        )}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The other team's phone while a card is decided: the deciding team's
 * character, «… يقررون», the warning that it may come their way, and the
 * cards they already hold — with the ones slipped to them marked.
 */
export function Top5PhoneWait({
  decidingTeam,
  cards,
  places,
  alone,
  deciding,
}: {
  decidingTeam: { name: string; slot: TeamSlot };
  cards: HeldCards;
  places?: number;
  alone?: Top5AloneCopy;
  /** The card in front of the other player, when there is no TV to show it. */
  deciding?: { title: string; label: string };
}) {
  return (
    <WaitPage
      testId="top5-waiting"
      slot={decidingTeam.slot}
      title={
        <bdi>
          {(alone ? top5DeciderLine : top5DecidingLine)(decidingTeam.name)}
        </bdi>
      }
      line={(alone ?? TOP5_COPY).mayGive}
      {...(deciding ? { deciding } : {})}
      {...(alone ? { cardsTitle: alone.yourCards } : {})}
      cards={cards}
      slippedFrom={decidingTeam.slot}
      places={places}
    />
  );
}

/**
 * Both teams' phones once one team is full: whose places are full, where the
 * rest go, and this team's own five filling up. Nothing to press.
 */
export function Top5PhonePlacing({
  ownFull,
  takingSlot,
  cards,
  places,
  alone,
}: {
  /** This phone's team is the full one. */
  ownFull: boolean;
  /** The team the rest go to. */
  takingSlot: TeamSlot;
  cards: HeldCards;
  places?: number;
  alone?: Top5AloneCopy;
}) {
  return (
    <WaitPage
      testId="top5-placing"
      announced
      slot={takingSlot}
      title={
        <bdi>
          {ownFull
            ? (alone ?? TOP5_COPY).ownFull
            : (alone ?? TOP5_COPY).otherFull}
        </bdi>
      }
      line={
        alone
          ? ownFull
            ? alone.restToOther
            : alone.restToYou
          : ownFull
            ? TOP5_COPY.restToThem
            : TOP5_COPY.restToUs
      }
      {...(alone ? { cardsTitle: alone.yourCards } : {})}
      cards={cards}
      slippedFrom={ownFull ? takingSlot : other(takingSlot)}
      places={places}
    />
  );
}

type HeldCards = ReadonlyArray<{ id: string; label: string; slipped: boolean }>;

/** A phone with nothing to press: whose moment it is, and this team's cards. */
function WaitPage({
  testId,
  announced = false,
  slot,
  title,
  line,
  deciding,
  ...held
}: {
  testId: string;
  /** Read out when it comes. */
  announced?: boolean;
  slot: TeamSlot;
  title: ReactNode;
  line: string;
  deciding?: { title: string; label: string };
} & OwnCardsProps) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid={testId}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3.6dvh,28px)] pt-1",
          (held.places || held.cards.length > 0) && styles.page,
        )}
      >
        <div
          {...(announced ? { role: "status" } : {})}
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center"
        >
          {deciding ? (
            <>
              <strong className="block w-full flex-none rounded-[18px] bg-white px-4 py-[clamp(3px,1dvh,10px)] text-center font-question text-[18px] font-bold leading-[27px] [text-wrap:balance]">
                <BidiText>{deciding.title}</BidiText>
              </strong>
              <Top5BigCard
                key={deciding.label}
                label={deciding.label}
                size="phone"
                testId="top5-current-card"
              />
            </>
          ) : (
            <span className="block h-[clamp(72px,17dvh,132px)] w-[132px]">
              <TeamMascot slot={slot} className="size-full" />
            </span>
          )}
          <strong className={cn(PHONE_TITLE, "text-[31px] leading-[42px]")}>
            {title}
          </strong>
          <span
            className={cn("text-[19px] font-medium leading-[30px]", PHONE_SOFT)}
          >
            {line}
          </span>
        </div>
        <OwnCards {...held} />
      </main>
    </PhoneFrameBody>
  );
}

interface OwnCardsProps {
  cards: HeldCards;
  /** The team whose fingerprint a slipped card wears. */
  slippedFrom: TeamSlot;
  places?: number | undefined;
  /** «بطاقاتكم», or «بطاقاتك» to one player. */
  cardsTitle?: string;
}

/** This team's cards, and its empty places while the challenge has them. */
function OwnCards({
  cards,
  slippedFrom,
  places,
  cardsTitle = TOP5_COPY.yourCards,
}: OwnCardsProps) {
  if (!places && cards.length === 0) return null;
  const twoAbreast = !places && cards.length > 4;
  const rows = Math.max(places ?? 0, cards.length);
  return (
    <div className={styles.press}>
      <h2
        className={cn(
          PHONE_TITLE,
          "mb-[clamp(4px,1dvh,8px)] text-[22px] leading-[30px]",
        )}
      >
        {cardsTitle}
      </h2>
      <ul
        data-testid="top5-own-cards"
        className={cn(
          "m-0 grid list-none p-0",
          styles.rows,
          twoAbreast
            ? "grid-cols-2 gap-2"
            : "grid-cols-1 gap-[clamp(6px,1.3dvh,10px)]",
        )}
      >
        {Array.from({ length: rows }, (_unused, index) => {
          const owned = cards[index];
          return (
            <li
              key={owned?.id ?? `place-${index}`}
              {...(places ? { "data-testid": "top5-place" } : {})}
              data-slipped={owned?.slipped ? "true" : "false"}
              className={cn(
                "box-border flex min-w-0 items-center justify-between gap-2 rounded-[15px] font-normal [font-family:var(--look-title-font)]",
                owned
                  ? "bg-white"
                  : "bg-[color-mix(in_srgb,var(--look-lavender)_70%,transparent)]",
                twoAbreast
                  ? "h-[clamp(36px,5.6dvh,44px)] px-2.5 text-[17px]"
                  : "h-[clamp(38px,6.2dvh,50px)] px-4 text-[22px]",
                styles.row,
              )}
            >
              {owned && <bdi className="min-w-0 truncate">{owned.label}</bdi>}
              {owned?.slipped && (
                <SlippedTag from={slippedFrom} size={twoAbreast ? 20 : 27} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Every card dealt: the reveal is on the room's screen. */
export function Top5PhoneDone({
  slot,
  line = TOP5_COPY.done,
}: {
  slot?: TeamSlot;
  line?: string;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        {slot && (
          <span className="block h-[clamp(72px,22dvh,170px)] w-[170px]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
        )}
        <p
          data-testid="top5-awaiting-result"
          className={cn(PHONE_TITLE, "text-[28px] leading-[40px]")}
        >
          {line}
        </p>
      </main>
    </PhoneFrameBody>
  );
}

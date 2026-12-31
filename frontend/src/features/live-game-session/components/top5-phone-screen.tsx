"use client";

import type { TeamSlot } from "@/lib/team-identity";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import {
  QuestionCard,
  QuestionHand,
  QuestionPlaces,
} from "../match/components/stage/question-cards";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionPair,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import { QuestionPlain } from "../match/components/stage/question-moments";
import { useButtonLines } from "./button-lines";
import {
  TOP5_COPY,
  top5CardLine,
  top5DeciderLine,
  top5DecidingLine,
  top5PlacesLeft,
  type Top5AloneCopy,
} from "./top5-view-model";

const otherSlot = (slot: TeamSlot): TeamSlot => (slot === "1" ? "2" : "1");
type Clock = { seconds: number; fraction: number };
const ring = (clock: Clock | undefined) =>
  clock
    ? {
        timer: <SeamRing seconds={clock.seconds} fraction={clock.fraction} />,
      }
    : {};

/**
 * The deciding side's phone: what is asked and the card on the stage, both
 * sides' places in the cream, and — on the one phone the server lets decide —
 * «احتفظ فيها» and «دسّها عليهم» in the tray. A teammate sees the same card
 * without the buttons, and who decides.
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
  sides,
  copy = TOP5_COPY,
  alone,
}: {
  title: string;
  label: string;
  cardNumber: number;
  cardCount: number;
  clock?: Clock;
  canDecide: boolean;
  deciding: "keep" | "give" | undefined;
  disabled: boolean;
  onDecide: (action: "keep" | "give") => void;
  /** For a teammate: who decides. */
  decider?: { name: string; avatarKey: string | undefined; slot: TeamSlot };
  /** How many places each side still has; absent without the rule. */
  placesLeft?: { total: number; own: number; other: number };
  sides?: Record<"own" | "other", { name: string; slot: TeamSlot }>;
  /** The two decisions' words, when one person plays and not a team. */
  copy?: Record<"keep" | "give", string>;
  /** Everything else it says, when there is no TV and a side is one player. */
  alone?: Top5AloneCopy;
}) {
  const lines = useButtonLines();
  const places = placesLeft && sides && (
    <QuestionPlaces
      places={placesLeft.total}
      rows={[
        {
          ...sides.own,
          taken: placesLeft.total - placesLeft.own,
          said: alone
            ? alone.ownLeft(placesLeft.own)
            : `باقي لكم ${top5PlacesLeft(placesLeft.own)}`,
          testId: "top5-places-own",
        },
        {
          ...sides.other,
          taken: placesLeft.total - placesLeft.other,
          said: alone
            ? alone.otherLeft(placesLeft.other)
            : `باقي لهم ${top5PlacesLeft(placesLeft.other)}`,
          testId: "top5-places-other",
        },
      ]}
    />
  );
  const who = !canDecide && decider && (
    <QuestionWaiting
      slot={decider.slot}
      titleTestId="top5-decider-name"
      title={top5DeciderLine(decider.name)}
      character={
        <span className="self-center">
          <PlayerAvatar
            avatarKey={decider.avatarKey}
            slot={decider.slot}
            size={64}
          />
        </span>
      }
    />
  );
  return (
    <QuestionFrame
      testId="top5-panel"
      data-watch-only={canDecide ? "false" : "true"}
    >
      <QuestionStage>
        <QuestionPrompt size={title.length > 60 ? "long" : "medium"}>
          {title}
        </QuestionPrompt>
        <QuestionLine testId="top5-card-counter">
          {top5CardLine(cardNumber, cardCount)}
        </QuestionLine>
        <QuestionCard key={label} label={label} testId="top5-current-card" />
      </QuestionStage>
      <QuestionSheet
        {...ring(clock)}
        {...(canDecide
          ? {
              tray: (
                <QuestionTray
                  {...(deciding
                    ? {
                        hint: (
                          <span role="status">
                            {(alone ?? TOP5_COPY).sending}
                          </span>
                        ),
                      }
                    : {})}
                >
                  <QuestionPair data-testid="top5-decider-controls">
                    <QuestionButton
                      size="tall"
                      disabled={disabled || Boolean(deciding)}
                      onClick={() => onDecide("keep")}
                      data-testid="top5-keep"
                      note={lines.top5Keep}
                    >
                      {copy.keep}
                    </QuestionButton>
                    <QuestionButton
                      size="tall"
                      tone="purple"
                      disabled={disabled || Boolean(deciding)}
                      onClick={() => onDecide("give")}
                      data-testid="top5-give"
                      note={lines.top5Give}
                    >
                      {copy.give}
                    </QuestionButton>
                  </QuestionPair>
                </QuestionTray>
              ),
            }
          : {})}
      >
        {places || who ? (
          <>
            {places}
            {who}
          </>
        ) : undefined}
      </QuestionSheet>
    </QuestionFrame>
  );
}

type HeldCards = ReadonlyArray<{ id: string; label: string; slipped: boolean }>;

function Hand({
  cards,
  places,
  title = TOP5_COPY.yourCards,
}: {
  cards: HeldCards;
  places?: number | undefined;
  /** «بطاقاتكم», or «بطاقاتك» to one player. */
  title?: string | undefined;
}) {
  return (
    <QuestionHand
      title={title}
      cards={cards.map(({ slipped, ...card }) => ({
        ...card,
        marked: slipped,
      }))}
      places={places}
      mark={TOP5_COPY.slippedTag}
      markTestId="top5-slipped-tag"
      testId="top5-own-cards"
      placeTestId="top5-place"
    />
  );
}

/**
 * The other side's phone while a card is decided: this side's own cards on the
 * stage — with the ones slipped to it marked — over the deciding side's colour
 * and character, and the warning that the card may come this way.
 */
export function Top5PhoneWait({
  decidingTeam,
  cards,
  places,
  alone,
  deciding,
  clock,
}: {
  decidingTeam: { name: string; slot: TeamSlot };
  cards: HeldCards;
  places?: number;
  alone?: Top5AloneCopy;
  /** The card in front of the other player, when there is no TV to show it. */
  deciding?: { title: string; label: string };
  clock?: Clock;
}) {
  return (
    <QuestionFrame testId="top5-waiting">
      <QuestionStage>
        {deciding && (
          <>
            <QuestionPrompt
              size={deciding.title.length > 60 ? "long" : "medium"}
            >
              {deciding.title}
            </QuestionPrompt>
            <QuestionCard
              key={deciding.label}
              label={deciding.label}
              testId="top5-current-card"
            />
          </>
        )}
        {!deciding && !places && cards.length === 0 && (
          <QuestionCharacter
            slot={otherSlot(decidingTeam.slot)}
            size="lg"
            pose="stand"
          />
        )}
        <Hand cards={cards} places={places} title={alone?.yourCards} />
      </QuestionStage>
      <QuestionSheet tone="theirs" slot={decidingTeam.slot} {...ring(clock)}>
        <QuestionWaiting
          main={!deciding}
          slot={decidingTeam.slot}
          title={(alone ? top5DeciderLine : top5DecidingLine)(
            decidingTeam.name,
          )}
        >
          <QuestionLine>{(alone ?? TOP5_COPY).mayGive}</QuestionLine>
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * Both sides' phones once one is full: whose places are full, where the rest
 * go, and this side's own five filling up. Nothing to press.
 */
export function Top5PhonePlacing({
  ownFull,
  takingSlot,
  cards,
  places,
  alone,
}: {
  /** This phone's side is the full one. */
  ownFull: boolean;
  /** The side the rest go to. */
  takingSlot: TeamSlot;
  cards: HeldCards;
  places?: number;
  alone?: Top5AloneCopy;
}) {
  return (
    <QuestionFrame testId="top5-placing">
      <QuestionStage>
        <div role="status">
          <QuestionTitle main>
            {ownFull
              ? (alone ?? TOP5_COPY).ownFull
              : (alone ?? TOP5_COPY).otherFull}
          </QuestionTitle>
        </div>
        <Hand cards={cards} places={places} title={alone?.yourCards} />
      </QuestionStage>
      <QuestionSheet
        {...(ownFull ? { tone: "theirs" as const, slot: takingSlot } : {})}
      >
        <QuestionWaiting
          slot={takingSlot}
          title={
            alone
              ? ownFull
                ? alone.restToOther
                : alone.restToYou
              : ownFull
                ? TOP5_COPY.restToThem
                : TOP5_COPY.restToUs
          }
        />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** Every card dealt: the reveal is on the room's screen. */
export function Top5PhoneDone({ line = TOP5_COPY.done }: { line?: string }) {
  return <QuestionPlain testId="top5-awaiting-result">{line}</QuestionPlain>;
}

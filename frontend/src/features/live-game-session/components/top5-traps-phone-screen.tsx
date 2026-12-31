"use client";

import { useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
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
  SeamRing,
} from "../match/components/stage/question-frame";
import { Top5TrapMark } from "./top5-trap-mark";
import { Top5TrapDuo, type Top5TrapsTeam } from "./top5-traps-tv-screen";
import styles from "./top5-traps.module.css";
import {
  TOP5_TRAPS_COPY as COPY,
  TOP5_TRAPS_EACH,
  top5CaughtAlone,
  top5CaughtLine,
  top5EndLine,
  top5NotOneLine,
  top5PlaceLine,
  top5PlantButton,
  top5PlantingLine,
  top5PointsLine,
  top5TrapsOfLine,
  type Top5Name,
  type Top5TrapsPlay,
} from "./top5-traps-view-model";

type Clock = { seconds: number; fraction: number };
const promptOf = (title: string) => (title.length > 34 ? "long" : "medium");

/** What one phone needs besides the play: whose it is, and who is who. */
export interface Top5PhoneSides {
  own: Top5TrapsTeam;
  rival: Top5TrapsTeam;
  /** Played on phones alone: a side is one player, and there is no TV. */
  alone: boolean;
  /** The points are on no other screen this player sees. */
  showScores: boolean;
}

/** What stands under a name, and how it looks. */
function look5(
  name: Top5Name,
  { chosen, mine }: { chosen: boolean; mine: boolean },
): { state: string; note?: string } {
  if (name.kind === "real") return { state: "real", note: top5PlaceLine(name) };
  if (name.kind === "trap") return { state: "trap", note: COPY.wasTrapped };
  if (name.kind === "wrong") return { state: "wrong", note: COPY.notOne };
  if (chosen) return { state: "chosen", note: COPY.trapHere };
  return mine ? { state: "chosen", note: COPY.ownTrap } : { state: "closed" };
}

/** The ten names, two abreast: pressed on one phone, read on the others. */
function Names({
  play,
  sides,
  chosen = [],
  mine = [],
  sent,
  onPress,
  disabled = false,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
  /** Names carrying a trap that is being planted. */
  chosen?: readonly string[];
  /** Own traps, while this player looks at them. */
  mine?: readonly string[];
  /** The name just pressed, until the server answers. */
  sent?: string | undefined;
  onPress?: ((id: string) => void) | undefined;
  disabled?: boolean;
}) {
  const slotOf = (teamId: string | undefined): TeamSlot =>
    teamId === sides.own.id ? sides.own.slot : sides.rival.slot;
  return (
    <div
      className={styles.names}
      data-testid="top5-names"
      data-tight={play.title.length > 40 ? "true" : "false"}
    >
      {play.names.map((name) => {
        const isChosen = chosen.includes(name.id);
        const { state, note } = look5(name, {
          chosen: isChosen,
          mine: mine.includes(name.id),
        });
        const shared = {
          "data-testid": "top5-name",
          "data-state": state,
          "data-long": name.label.length > 19 ? "true" : "false",
          "data-sent": sent === name.id ? "true" : "false",
          ...(state === "real" ? { "data-slot": slotOf(name.teamId) } : {}),
          className: styles.name,
        };
        const inside = (
          <>
            <BidiText>{name.label}</BidiText>
            {note && (
              <small>
                <BidiText>{note}</BidiText>
              </small>
            )}
          </>
        );
        return onPress && !name.kind ? (
          <button
            key={name.id}
            type="button"
            {...shared}
            {...(play.phase === "planting" ? { "aria-pressed": isChosen } : {})}
            disabled={disabled}
            onClick={() => onPress(name.id)}
          >
            {inside}
          </button>
        ) : (
          <div key={name.id} {...shared}>
            {inside}
          </div>
        );
      })}
    </div>
  );
}

function Scores({
  play,
  sides,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
}) {
  return (
    <p className={styles.counts} data-testid="top5-phone-scores">
      {[sides.own, sides.rival].map((team) => (
        <span key={team.id}>
          <i
            aria-hidden
            className={cn(
              "size-3 flex-none rounded-full border-2 border-white",
              team.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
            )}
          />
          <bdi>{team.name}</bdi>
          <b>{play.scores[team.id] ?? 0}</b>
        </span>
      ))}
    </p>
  );
}

const ring = (clock: Clock | undefined, urgentFrom?: number) =>
  clock
    ? {
        timer: (
          <SeamRing
            seconds={clock.seconds}
            fraction={clock.fraction}
            {...(urgentFrom !== undefined ? { urgentFrom } : {})}
          />
        ),
      }
    : {};

/**
 * Planting: on the phone that holds it, ten names to press and one button that
 * counts down to the third trap. A teammate watches the same traps go down.
 */
export function Top5PhonePlant({
  play,
  sides,
  chosen,
  holds,
  who,
  sending,
  disabled,
  clock,
  onToggle,
  onPlant,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
  chosen: readonly string[];
  holds: boolean;
  /** «الاختيار عند سارة», for her teammates. */
  who?: string | undefined;
  sending: boolean;
  disabled: boolean;
  clock?: Clock | undefined;
  onToggle: (id: string) => void;
  onPlant: () => void;
}) {
  const ready = chosen.length === TOP5_TRAPS_EACH;
  return (
    <QuestionFrame testId="top5-plant" data-holds={holds ? "true" : "false"}>
      <QuestionStage className={styles.ask}>
        <QuestionPrompt size={promptOf(play.title)}>
          {play.title}
        </QuestionPrompt>
        <QuestionTitle>{COPY.plant}</QuestionTitle>
        <QuestionLine>{COPY.plantHint}</QuestionLine>
      </QuestionStage>
      <QuestionSheet
        {...ring(clock)}
        tray={
          <QuestionTray>
            {holds ? (
              <QuestionButton
                data-testid="top5-plant-button"
                disabled={!ready || sending || disabled}
                onClick={onPlant}
              >
                {top5PlantButton(chosen.length)}
              </QuestionButton>
            ) : (
              <QuestionLine testId="top5-who">{who}</QuestionLine>
            )}
          </QuestionTray>
        }
      >
        <Names
          play={play}
          sides={sides}
          chosen={chosen}
          {...(holds ? { onPress: onToggle } : {})}
          disabled={sending || disabled}
        />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** This side's traps are down; the other is still at it. */
export function Top5PhonePlanted({
  play,
  sides,
  clock,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
  clock?: Clock | undefined;
}) {
  return (
    <QuestionFrame testId="top5-planted">
      <QuestionStage>
        <QuestionTitle main>{COPY.planted}</QuestionTitle>
        <QuestionLine>
          <BidiText>
            {sides.alone ? COPY.planting : top5PlantingLine(sides.rival.name)}
          </BidiText>
        </QuestionLine>
      </QuestionStage>
      <QuestionSheet {...ring(clock)}>
        <OwnTraps play={play} sides={sides} />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** The names with this side's traps hidden until it asks for them. */
function OwnTraps({
  play,
  sides,
  sent,
  onPress,
  disabled = false,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
  sent?: string | undefined;
  onPress?: ((id: string) => void) | undefined;
  disabled?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Names
        play={play}
        sides={sides}
        mine={shown ? play.ownTraps : []}
        sent={sent}
        onPress={onPress}
        disabled={disabled}
      />
      {play.ownTraps.length > 0 && (
        <button
          type="button"
          data-testid="top5-show-traps"
          aria-pressed={shown}
          className={styles.look}
          onClick={() => setShown((now) => !now)}
        >
          {shown ? COPY.hideTraps : COPY.showTraps}
        </button>
      )}
    </>
  );
}

/**
 * A turn: one press opens a name on the phone that holds it. Its teammates and
 * the other side read the same ten names, and whose turn it is.
 */
export function Top5PhoneTurn({
  play,
  sides,
  ownTurn,
  holds,
  who,
  sent,
  disabled,
  clock,
  onPick,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
  ownTurn: boolean;
  holds: boolean;
  who?: string | undefined;
  sent: string | undefined;
  disabled: boolean;
  clock?: Clock | undefined;
  onPick: (id: string) => void;
}) {
  return (
    <QuestionFrame
      testId="top5-turn"
      data-own={ownTurn ? "true" : "false"}
      data-holds={holds ? "true" : "false"}
    >
      <QuestionStage className={styles.ask}>
        <QuestionPrompt size={promptOf(play.title)}>
          {play.title}
        </QuestionPrompt>
        <QuestionTitle>{ownTurn ? COPY.turnAsk : COPY.theirTurn}</QuestionTitle>
        {(holds || who) && (
          <QuestionLine testId="top5-who">
            {holds ? COPY.turnHint : who}
          </QuestionLine>
        )}
        {sides.showScores && <Scores play={play} sides={sides} />}
      </QuestionStage>
      <QuestionSheet
        {...ring(clock, 5)}
        {...(ownTurn
          ? {}
          : { tone: "theirs" as const, slot: sides.rival.slot })}
      >
        <OwnTraps
          play={play}
          sides={sides}
          sent={sent}
          {...(holds ? { onPress: onPick } : {})}
          disabled={disabled || sent !== undefined}
        />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** «نشوف…», then what the name was, as this side takes it. */
export function Top5PhoneMoment({
  play,
  sides,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
}) {
  const { opening } = play;
  const name = play.names.find(
    (one) => one.id === (opening?.entryId ?? play.pendingEntryId),
  );
  if (!opening) {
    return (
      <Moment
        testId="top5-suspense"
        character={
          <QuestionCharacter
            slot={
              play.turnTeamId === sides.own.id
                ? sides.own.slot
                : sides.rival.slot
            }
            size="lg"
            pose="phone"
          />
        }
        title={COPY.suspense}
        lines={[name?.label]}
      />
    );
  }
  const ours = opening.teamId === sides.own.id;
  if (opening.kind === "trap") {
    const loser = ours ? sides.own : sides.rival;
    const catcher = ours ? sides.rival : sides.own;
    return (
      <Moment
        testId="top5-trapped"
        result={ours ? "caught" : "catch"}
        character={
          <Top5TrapDuo
            loser={loser.slot}
            catcher={catcher.slot}
            className={styles.phoneDuo}
          />
        }
        title={COPY.trap}
        big
        lines={[
          sides.alone
            ? top5CaughtAlone(!ours, sides.rival.name)
            : top5CaughtLine(catcher.name, loser.name),
          top5PointsLine(opening.points, catcher.name),
        ]}
      />
    );
  }
  const real = opening.kind === "real";
  return (
    <Moment
      testId={real ? "top5-real" : "top5-wrong"}
      character={
        <QuestionCharacter
          slot={ours ? sides.own.slot : sides.rival.slot}
          size="lg"
          pose={real ? "cheer" : "sad"}
        />
      }
      title={real ? COPY.real : COPY.wrong}
      big={!real}
      lines={
        real
          ? [name?.label, name && top5PlaceLine(name)]
          : [name && top5NotOneLine(name.label), COPY.noTrap]
      }
    />
  );
}

function Moment({
  testId,
  result,
  character,
  title,
  big = false,
  lines,
}: {
  testId: string;
  result?: string;
  character: ReactNode;
  title: string;
  big?: boolean;
  lines: ReadonlyArray<string | undefined>;
}) {
  return (
    <QuestionFrame
      testId={testId}
      {...(result ? { "data-result": result } : {})}
    >
      <QuestionStage>
        {character}
        <div role="status">
          {big ? (
            <h1 className={cn(look.call, styles.phoneWord, "m-0")}>{title}</h1>
          ) : (
            <QuestionTitle main>{title}</QuestionTitle>
          )}
        </div>
        {lines.map(
          (line) =>
            line && (
              <QuestionTitle key={line}>
                <BidiText>{line}</BidiText>
              </QuestionTitle>
            ),
        )}
      </QuestionStage>
    </QuestionFrame>
  );
}

/** A topic is over: how it stands, and what each side had planted. */
export function Top5PhoneEnd({
  play,
  sides,
}: {
  play: Top5TrapsPlay;
  sides: Top5PhoneSides;
}) {
  const { end } = play;
  const own = play.scores[sides.own.id] ?? 0;
  const rival = play.scores[sides.rival.id] ?? 0;
  const ahead = play.lastTopic
    ? play.winnerTeamId === sides.own.id
    : own > rival;
  return (
    <QuestionFrame testId="top5-topic-end">
      <QuestionStage>
        <QuestionCharacter
          slot={sides.own.slot}
          size="lg"
          pose={ahead ? "cheer" : "stand"}
        />
        <QuestionTitle main>
          <BidiText>{top5EndLine(play, [sides.own, sides.rival])}</BidiText>
        </QuestionTitle>
        <Scores play={play} sides={sides} />
      </QuestionStage>
      <QuestionSheet>
        <ul className={styles.trapList}>
          {[sides.own, sides.rival].map((team) => {
            const planted = play.names
              .filter((name) => end?.traps[team.id]?.includes(name.id))
              .map((name) => name.label);
            return (
              <li key={team.id} data-testid={`top5-traps-of-${team.slot}`}>
                <Top5TrapMark slot={team.slot} />
                <span>
                  <b>
                    <BidiText>{top5TrapsOfLine(team.name)}</BidiText>
                  </b>
                  {/* A team that planted none has nothing to list. */}
                  <BidiText>{planted.join("، ") || "—"}</BidiText>
                </span>
              </li>
            );
          })}
        </ul>
      </QuestionSheet>
    </QuestionFrame>
  );
}

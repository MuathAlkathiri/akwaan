import type {
  LiveSessionMatchSnapshot,
  MatchPicker,
  PreflightBlocker,
  UnifiedBoardPosition,
  UnifiedConfiguredOccurrence,
} from "./types";
import { matchErrorMessage } from "./errors/match-errors";

/**
 * Picking and starting the next challenge from a phone.
 *
 * The server names the picker (`unified.picker`) and gives the picker's own
 * snapshot the two actions; this file only reads them. Nothing here decides
 * who may pick or whether a challenge may start.
 */

export const PICK_ACTION = "match:pick-challenge";
export const START_ACTION = "match:start-challenge";

/** A challenge put aside with «العودة إلى اللوحة», waiting to be picked up. */
export const PAUSED_POSITION_COPY = {
  resume: "كمّلوا",
  blocked: "كمّلوا التحدي اللي وقفتوه أول.",
  sticker: "كمّلوا التحدي اللي وقفتوه",
} as const;

export const NEXT_PICK_COPY = {
  title: "اختاروا التحدي الجاي",
  keepPhones: "خلوا جوالاتكم بيدكم",
  start: "ابدأ التحدي",
} as const;

/** The same moment when each side is one player on their own phone. */
export const NEXT_PICK_ALONE = {
  title: "دورك، اختر التحدي",
  keepPhones: "خلّ جوالك بيدك",
} as const;

/** `undefined`: the server says nothing (older server, or not a pick stage). */
export function readPicker(
  match: Pick<LiveSessionMatchSnapshot, "unified"> | undefined,
): MatchPicker | null | undefined {
  const raw = match?.unified?.picker;
  if (raw === null) return null;
  if (
    !raw ||
    typeof raw.participantId !== "string" ||
    typeof raw.teamId !== "string"
  ) {
    return undefined;
  }
  return { ...raw, isCaptain: raw.isCaptain === true };
}

export function canPickHere(
  match: Pick<LiveSessionMatchSnapshot, "availableActions"> | undefined,
): boolean {
  return Boolean(match?.availableActions.includes(PICK_ACTION));
}

export function canStartHere(
  match: Pick<LiveSessionMatchSnapshot, "availableActions"> | undefined,
): boolean {
  return Boolean(match?.availableActions.includes(START_ACTION));
}

/**
 * A position the picker may choose. Played, in play, locked, short of content
 * and spent are all drawn dotted and cannot be pressed.
 */
export function isPickable(position: UnifiedBoardPosition): boolean {
  // A paused challenge is picked to be resumed.
  if (position.pausedAt) return true;
  return (
    position.status === "available" &&
    position.launchability === "launchable" &&
    !position.unavailableReason &&
    !position.contentSpent
  );
}

export interface PickGroup {
  occurrenceIndex: number;
  worldName: string;
  positions: UnifiedBoardPosition[];
}

/** The board as three World cards, in the Match's own order. */
export function pickGroups(
  occurrences: UnifiedConfiguredOccurrence[],
  positions: UnifiedBoardPosition[],
): PickGroup[] {
  return [...occurrences]
    .sort((a, b) => a.occurrenceIndex - b.occurrenceIndex)
    .map((occurrence) => ({
      occurrenceIndex: occurrence.occurrenceIndex,
      worldName:
        occurrence.worldName ??
        positions.find(
          (position) => position.occurrenceIndex === occurrence.occurrenceIndex,
        )?.worldName ??
        "",
      positions: positions
        .filter(
          (position) => position.occurrenceIndex === occurrence.occurrenceIndex,
        )
        .sort((a, b) => a.slotKey.localeCompare(b.slotKey)),
    }));
}

/**
 * Why the picker's «ابدأ التحدي» is off, from the server's own reasons. A team
 * with nobody connected is named; anything else reads the shared refusal copy.
 */
export function startBlockedLine(
  reasons: PreflightBlocker[] | undefined,
  /** One player a side: the side is that player. */
  alone = false,
): string | undefined {
  const first = reasons?.[0];
  if (!first) return undefined;
  if (first.code === "TEAM_NEEDS_MORE_PLAYERS" && first.teamName) {
    return alone
      ? `ننتظر ${first.teamName}`
      : `ننتظر لاعب من ${first.teamName}`;
  }
  return matchErrorMessage(first.code);
}

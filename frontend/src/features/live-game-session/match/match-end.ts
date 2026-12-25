import type {
  LiveSessionMatchSnapshot,
  MatchTitle,
  MatchTitleHolder,
  MatchTitles,
} from "./types";
import { winnerOf } from "./components/world-orbit";

/**
 * The end of a Match (batch 7), as plain data: who won, how each World went,
 * which title this phone holds, and when each beat of the reveal happens.
 * Everything is read from what the server published; nothing is scored here.
 */

export type EndOutcome = "win" | "lose" | "tie";

/** One challenge of a World, by who took it. */
export interface WorldChip {
  positionKey: string;
  challengeName: string;
  /** The team that took it; `"tie"` when it was drawn; `null` when unplayed. */
  winner: string | "tie" | null;
}

/** How one World went: challenges each team took in it, and each challenge. */
export interface WorldTally {
  occurrenceIndex: number;
  worldId: string;
  worldName: string;
  /** Challenges won in this World, by team id. */
  wins: Record<string, number>;
  /** The team that took more of its challenges, when one did. */
  winnerTeamId?: string;
  chips: WorldChip[];
}

/** The Worlds in play order, each counted from the board's own positions. */
export function worldTallies(
  match: LiveSessionMatchSnapshot,
  teamIds: readonly string[],
): WorldTally[] {
  const unified = match.unified;
  return unified.occurrences.map((occurrence) => {
    const positions = unified.board.positions.filter(
      (position) => position.occurrenceIndex === occurrence.occurrenceIndex,
    );
    const wins: Record<string, number> = {};
    for (const id of teamIds) wins[id] = 0;
    const chips = positions.map((position): WorldChip => {
      if (position.status !== "completed") {
        return {
          positionKey: position.positionKey,
          challengeName: position.challengeName,
          winner: null,
        };
      }
      const winner = winnerOf(position);
      if (winner) wins[winner] = (wins[winner] ?? 0) + 1;
      return {
        positionKey: position.positionKey,
        challengeName: position.challengeName,
        winner: winner ?? "tie",
      };
    });
    const best = Math.max(0, ...Object.values(wins));
    const leaders = Object.entries(wins).filter(([, won]) => won === best);
    return {
      occurrenceIndex: occurrence.occurrenceIndex,
      worldId: occurrence.worldId,
      worldName: occurrence.worldName ?? "عالم",
      wins,
      ...(best > 0 && leaders.length === 1
        ? { winnerTeamId: leaders[0]![0] }
        : {}),
      chips,
    };
  });
}

/** How many challenges a team took over the whole Match. */
export function challengesWon(
  match: LiveSessionMatchSnapshot,
  teamId: string,
): number {
  return match.unified.board.positions.filter(
    (position) =>
      position.status === "completed" && winnerOf(position) === teamId,
  ).length;
}

/** The Match's outcome from one team's side. */
export function outcomeFor(
  match: LiveSessionMatchSnapshot,
  teamId: string,
): EndOutcome {
  const result = match.result;
  if (!result || result.tie || !result.winnerTeamId) return "tie";
  return result.winnerTeamId === teamId ? "win" : "lose";
}

const ARABIC_LETTER = /^[\u0600-\u06FF]/;

/**
 * «المباراة لمعذه!»: the preposition joined to the name the way Arabic writes
 * it — «للفريق» for a name starting with «ال», «لـ» before a Latin name.
 */
export function matchWinnerHeadline(teamName: string): string {
  const name = teamName.trim();
  if (name.startsWith("ال")) return `المباراة لل${name.slice(2)}!`;
  if (ARABIC_LETTER.test(name)) return `المباراة ل${name}!`;
  return `المباراة لـ${name}!`;
}

/** What a title holder looks like to the screen that shows it. */
export function holderMatches(
  holder: MatchTitleHolder,
  participantId: string | undefined,
  teamId: string | undefined,
): boolean {
  if (holder.kind === "team") return Boolean(teamId) && holder.teamId === teamId;
  return Boolean(participantId) && holder.participantId === participantId;
}

/** The title this phone holds: the MVP first, then its own (or its team's). */
export type OwnTitle =
  | { kind: "mvp"; holder: MatchTitleHolder; statAr: string }
  | { kind: "title"; title: MatchTitle };

export function ownTitleOf(
  titles: MatchTitles | null | undefined,
  participantId: string | undefined,
  teamId: string | undefined,
): OwnTitle | undefined {
  if (!titles) return undefined;
  if (titles.mvp && holderMatches(titles.mvp.holder, participantId, teamId)) {
    return {
      kind: "mvp",
      holder: titles.mvp.holder,
      statAr: titles.mvp.statAr,
    };
  }
  const title = titles.awarded.find((entry) =>
    holderMatches(entry.holder, participantId, teamId),
  );
  return title ? { kind: "title", title } : undefined;
}

/**
 * The title this phone may show `sinceTitles` ms after the titles began: its
 * own, no earlier than the big screen says it.
 */
export function titleNowOf(
  titles: MatchTitles | null | undefined,
  participantId: string | undefined,
  teamId: string | undefined,
  sinceTitles: number,
): OwnTitle | undefined {
  if (!titles) return undefined;
  const beats = titlesTimeline(titles.awarded.length);
  return ownTitleOf(
    {
      awarded: titles.awarded.filter(
        (_, index) => sinceTitles >= beats.titleAt(index),
      ),
      mvp: titles.mvp && sinceTitles >= beats.mvpAt ? titles.mvp : null,
    },
    participantId,
    teamId,
  );
}

/** Whether a Match has any title to show. */
export function hasTitles(titles: MatchTitles | null | undefined): boolean {
  return Boolean(titles && (titles.awarded.length > 0 || titles.mvp));
}

/*
 * The reveal's beats, in ms after the Match entered `match_complete`. Every
 * screen reads them from the stage's own clock, so a refresh lands on the same
 * beat instead of replaying the reveal, and the phones and the screen agree.
 */
const WORLD_FIRST = 700;
const WORLD_STEP = 900;
/** The drum roll, then the crown with the fanfare. */
const ROLL_GAP = 250;
const CROWN_AFTER_ROLL = 1300;
const SETTLE = 800;
/** Nobody moved on: the titles come by themselves after this long. */
export const END_AUTO_ADVANCE_MS = 20_000;

export interface ResultTimeline {
  worldAt: (index: number) => number;
  rollAt: number;
  crownAt: number;
  doneAt: number;
  /** When the titles take the screen if nobody moves on. */
  titlesAt: number;
}

export function resultTimeline(worldCount: number): ResultTimeline {
  const rollAt = WORLD_FIRST + worldCount * WORLD_STEP + ROLL_GAP;
  const crownAt = rollAt + CROWN_AFTER_ROLL;
  const doneAt = crownAt + SETTLE;
  return {
    worldAt: (index) => WORLD_FIRST + index * WORLD_STEP,
    rollAt,
    crownAt,
    doneAt,
    titlesAt: doneAt + END_AUTO_ADVANCE_MS,
  };
}

const TITLE_FIRST = 600;
const TITLE_STEP = 800;

export interface TitlesTimeline {
  titleAt: (index: number) => number;
  /** The MVP comes last: a drum roll, then the card with the fanfare. */
  mvpRollAt: number;
  mvpAt: number;
}

/** In ms after the titles took the screen. */
export function titlesTimeline(awardedCount: number): TitlesTimeline {
  const mvpRollAt = TITLE_FIRST + awardedCount * TITLE_STEP + 200;
  return {
    titleAt: (index) => TITLE_FIRST + index * TITLE_STEP,
    mvpRollAt,
    mvpAt: mvpRollAt + CROWN_AFTER_ROLL,
  };
}

/**
 * Where an unfinished Match stopped, from what was stored about it. States
 * facts only: never why, and nothing for a part that was not recorded.
 */
import { STUCK_MATCH_MINUTES } from './overview';

/** With no phone connected, a Match this long without a move is over. */
export const QUIET_MATCH_MINUTES = 10;
/** A refusal further than this from the last move says nothing about it. */
export const REFUSAL_NEAR_STOP_MINUTES = 30;
/** Inside a challenge play goes on between moves, so "near" is its last phone. */
export const REFUSAL_NEAR_LAST_PHONE_MINUTES = 2;

const MINUTE = 60_000;

/** A challenge by its slug, with the name it had if the slug is not known. */
export interface StopChallenge {
  slug: string | null;
  name: string | null;
}

export interface MatchPauseRecord {
  /** The launcher key of the challenge that was paused. */
  challenge: string;
  /** Time spent playing it when it was paused. */
  afterMs: number | null;
  at: Date;
}

export interface MatchRefusalRecord {
  code: string;
  at: Date;
}

export interface MatchStopFacts {
  status: string;
  stage: string;
  stageEnteredAt: Date | null;
  startedAt: Date | null;
  /** Absent on a Match stored before 2026-12-17. */
  stageHistory: Array<{ stage: string; enteredAt: Date }> | null;
  challengesPlayed: number;
  lastPlayed: StopChallenge | null;
  /** The challenge being prepared, in play or paused; at most one is set. */
  preparing: StopChallenge | null;
  playing: (StopChallenge & { key: string | null }) | null;
  paused:
    (StopChallenge & { startedAt: Date | null; pausedAt: Date | null }) | null;
  phones: {
    /** Players in a team, null when the session could not be read. */
    joined: number | null;
    connected: number;
    lastSeenAt: Date | null;
  };
  pauses: MatchPauseRecord[];
  lastRefusal: MatchRefusalRecord | null;
}

export type MatchStopPlace =
  /** On the board, and nothing was ever chosen from it. */
  | 'room'
  /** On the board with nothing finished; whether something was tried is unknown or true. */
  | 'nothing_finished'
  | 'preparing'
  | 'paused'
  | 'challenge'
  | 'between';

export interface MatchStop {
  place: MatchStopPlace;
  /** The challenge it stopped at, or the last finished one when `between`. */
  challenge: StopChallenge | null;
  challengesPlayed: number;
  phonesJoined: number | null;
  /** Seconds of play when it was paused. */
  pausedAfterSeconds: number | null;
  /** How many times the challenge in play had been paused before. */
  earlierPauses: number;
  /** From the start of the Match to its last move. */
  minutesPlayed: number | null;
  /** The last refusal a player hit, only when it was near the stop. */
  refusal: { code: string; at: string } | null;
}

/** Time spent in the challenge stage from `startedAt` to `until`. */
export function challengePlayedMs(
  history: ReadonlyArray<{ stage: string; enteredAt: Date }> | null | undefined,
  startedAt: Date,
  until: Date,
): number | null {
  if (!history?.length) return null;
  let total = 0;
  let found = false;
  history.forEach((entry, index) => {
    const from = entry.enteredAt.getTime();
    if (entry.stage !== 'challenge' || from < startedAt.getTime()) return;
    const to = Math.min(
      history[index + 1]?.enteredAt.getTime() ?? until.getTime(),
      until.getTime(),
    );
    if (to < from) return;
    found = true;
    total += to - from;
  });
  return found ? total : null;
}

/** Still being played: somebody is connected, or it moved a moment ago. */
export function matchIsLive(facts: MatchStopFacts, now: Date): boolean {
  if (facts.status !== 'active' || !facts.stageEnteredAt) return false;
  const idle = (now.getTime() - facts.stageEnteredAt.getTime()) / MINUTE;
  if (idle >= STUCK_MATCH_MINUTES) return false;
  return facts.phones.connected > 0 || idle < QUIET_MATCH_MINUTES;
}

export function matchStop(facts: MatchStopFacts, now: Date): MatchStop | null {
  if (facts.status !== 'active' && facts.status !== 'cancelled') return null;
  if (matchIsLive(facts, now)) return null;
  const { place, challenge } = placeOf(facts);
  return {
    place,
    challenge: challenge && { slug: challenge.slug, name: challenge.name },
    challengesPlayed: facts.challengesPlayed,
    phonesJoined: facts.phones.joined,
    pausedAfterSeconds: place === 'paused' ? pausedAfter(facts) : null,
    earlierPauses:
      place === 'challenge' && facts.playing?.key
        ? facts.pauses.filter((p) => p.challenge === facts.playing?.key).length
        : 0,
    minutesPlayed:
      facts.startedAt && facts.stageEnteredAt
        ? Math.max(
            0,
            Math.round(
              (facts.stageEnteredAt.getTime() - facts.startedAt.getTime()) /
                MINUTE,
            ),
          )
        : null,
    refusal: refusalNear(facts, place),
  };
}

function placeOf(facts: MatchStopFacts): {
  place: MatchStopPlace;
  challenge: StopChallenge | null;
} {
  if (facts.paused) return { place: 'paused', challenge: facts.paused };
  if (facts.playing) return { place: 'challenge', challenge: facts.playing };
  if (facts.stage === 'preflight')
    return { place: 'preparing', challenge: facts.preparing };
  // A cancelled Match keeps its stage but not the challenge that was open.
  if (facts.stage === 'challenge')
    return { place: 'challenge', challenge: null };
  if (facts.challengesPlayed > 0)
    return { place: 'between', challenge: facts.lastPlayed };
  const neverChose =
    facts.stageHistory !== null &&
    facts.stageHistory.every((entry) => entry.stage === 'board');
  return { place: neverChose ? 'room' : 'nothing_finished', challenge: null };
}

function pausedAfter(facts: MatchStopFacts): number | null {
  const { startedAt, pausedAt } = facts.paused ?? {};
  const played =
    startedAt && pausedAt
      ? challengePlayedMs(facts.stageHistory, startedAt, pausedAt)
      : null;
  const ms = played ?? facts.pauses.at(-1)?.afterMs ?? null;
  return ms === null ? null : Math.round(ms / 1000);
}

/**
 * Nothing moves a board or a paused challenge but a person, so a refusal after
 * its last move is the last thing that happened there. A challenge keeps
 * moving inside its stage, so there it must sit next to the last phone seen.
 */
function refusalNear(
  facts: MatchStopFacts,
  place: MatchStopPlace,
): MatchStop['refusal'] {
  const { lastRefusal, stageEnteredAt } = facts;
  if (!lastRefusal || !stageEnteredAt) return null;
  const at = lastRefusal.at.getTime();
  if (at < stageEnteredAt.getTime()) return null;
  const near =
    place === 'challenge'
      ? facts.phones.lastSeenAt !== null &&
        Math.abs(facts.phones.lastSeenAt.getTime() - at) <=
          REFUSAL_NEAR_LAST_PHONE_MINUTES * MINUTE
      : at - stageEnteredAt.getTime() <= REFUSAL_NEAR_STOP_MINUTES * MINUTE;
  return near
    ? { code: lastRefusal.code, at: lastRefusal.at.toISOString() }
    : null;
}

import type {
  MatchStopFacts,
  StopChallenge,
} from '../../admin-overview/domain/match-stop';
import { MatchStatus } from '../domain/match.constants';
import type { MatchStopTraceDocument } from './match-stop-trace.schema';

/**
 * The stored rows behind a Match's stop, as they come from the database. All
 * of it is optional: Matches older than a field simply do not have it.
 */
export interface StoredMatchStop {
  status: string;
  stage: string;
  stageEnteredAt?: unknown;
  startedAt?: unknown;
  stageHistory?: Array<{ stage?: string; enteredAt?: unknown }> | null;
  currentChallenge?: StoredChallenge | null;
  pausedChallenge?: (StoredChallenge & { pausedAt?: unknown }) | null;
  pendingChallenge?: StoredChallenge | null;
  configuredBoardPositions?: Array<
    StoredChallenge & { displayName?: string }
  > | null;
  occurrences?: Array<{
    index?: number;
    slots?: Record<
      string,
      | {
          status?: string;
          challengeKey?: string;
          startedAt?: unknown;
          pausedAt?: unknown;
        }
      | undefined
    >;
  }> | null;
  challengeResults?: Array<{
    challengeTypeSlug?: string;
    challengeKey?: string;
    challengeName?: string;
  }> | null;
}

interface StoredChallenge {
  occurrenceIndex?: number;
  slotKey?: string;
  challengeTypeSlug?: string;
  challengeKey?: string;
  startedAt?: unknown;
}

export interface StoredParticipant {
  id?: string;
  role?: string;
  removedAt?: unknown;
}

export interface StoredPresence {
  participantId?: string;
  connections?: unknown[];
  lastSeenAt?: unknown;
}

/** Null for a finished Match: it did not stop anywhere. */
export function matchStopFacts(
  row: StoredMatchStop,
  participants: StoredParticipant[] | null,
  presence: StoredPresence[],
  trace: Pick<MatchStopTraceDocument, 'pauses' | 'lastRefusal'> | undefined,
): MatchStopFacts | null {
  if (row.status === (MatchStatus.COMPLETED as string)) return null;
  const results = list(row.challengeResults);
  const last = results.at(-1);
  const paused = row.pausedChallenge;
  // Cancelling clears the open challenge, but its slot stays in progress.
  const playing =
    row.currentChallenge ??
    (!paused && row.stage === 'challenge' ? openSlot(row) : null);
  const history = Array.isArray(row.stageHistory)
    ? row.stageHistory.flatMap(({ stage, enteredAt }) => {
        const at = date(enteredAt);
        return stage && at ? [{ stage, enteredAt: at }] : [];
      })
    : [];
  return {
    status: row.status,
    stage: row.stage,
    stageEnteredAt: date(row.stageEnteredAt),
    startedAt: date(row.startedAt),
    stageHistory: history.length ? history : null,
    challengesPlayed: results.length,
    lastPlayed: last
      ? {
          slug: last.challengeTypeSlug ?? null,
          name: last.challengeName ?? null,
        }
      : null,
    preparing: row.pendingChallenge ? named(row, row.pendingChallenge) : null,
    playing: playing
      ? { ...named(row, playing), key: playing.challengeKey ?? null }
      : null,
    paused: paused
      ? {
          ...named(row, paused),
          startedAt: date(paused.startedAt),
          pausedAt: date(paused.pausedAt),
        }
      : null,
    phones: phonesOf(participants, presence),
    pauses: list(trace?.pauses).flatMap((pause) => {
      const at = date(pause.at);
      return at ? [{ ...pause, afterMs: pause.afterMs ?? null, at }] : [];
    }),
    lastRefusal: refusalOf(trace),
  };
}

/** The players' phones: the TV and a removed player are not among them. */
function phonesOf(
  participants: StoredParticipant[] | null,
  presence: StoredPresence[],
): MatchStopFacts['phones'] {
  if (!participants) return { joined: null, connected: 0, lastSeenAt: null };
  const players = new Set(
    participants
      .filter((p) => p.role === 'team-player' && !p.removedAt)
      .map((p) => p.id),
  );
  const rows = presence.filter((row) => players.has(row.participantId));
  const seen = rows.flatMap((row) => date(row.lastSeenAt)?.getTime() ?? []);
  return {
    joined: players.size,
    connected: rows.filter((row) => list(row.connections).length > 0).length,
    lastSeenAt: seen.length ? new Date(Math.max(...seen)) : null,
  };
}

function refusalOf(
  trace: Pick<MatchStopTraceDocument, 'lastRefusal'> | undefined,
): MatchStopFacts['lastRefusal'] {
  const at = date(trace?.lastRefusal?.at);
  return trace?.lastRefusal?.code && at
    ? { code: trace.lastRefusal.code, at }
    : null;
}

/** The board says which mechanic sits at a position, and what it was called. */
function named(row: StoredMatchStop, at: StoredChallenge): StopChallenge {
  const position = list(row.configuredBoardPositions).find(
    (entry) =>
      entry.occurrenceIndex === at.occurrenceIndex &&
      entry.slotKey === at.slotKey,
  );
  return {
    slug: at.challengeTypeSlug ?? position?.challengeTypeSlug ?? null,
    name: position?.displayName ?? null,
  };
}

function openSlot(row: StoredMatchStop): StoredChallenge | null {
  for (const occurrence of list(row.occurrences)) {
    for (const [slotKey, slot] of Object.entries(occurrence?.slots ?? {})) {
      if (slot?.status === 'in_progress' && !slot.pausedAt)
        return {
          occurrenceIndex: occurrence.index,
          slotKey,
          challengeKey: slot.challengeKey,
          startedAt: slot.startedAt,
        };
    }
  }
  return null;
}

function list<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function date(value: unknown): Date | null {
  if (!value) return null;
  const parsed = new Date(value as string);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

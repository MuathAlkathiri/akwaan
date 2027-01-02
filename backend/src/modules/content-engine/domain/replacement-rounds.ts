import type { CandidateMediaSlot } from './candidate-media-plan';
import {
  PICTURE_FILE_REPEATED_IN_BATCH,
  PICTURE_REQUIRED_NOT_FOUND,
  PICTURE_SUBJECT_REPEATED_IN_BATCH,
} from './real-photo-batch';
import { AUDIO_REQUIRED_NOT_FOUND, isServiceFailure } from './required-media';
import { LAQATHA_UNCHECKED } from './laqatha-films';
import { TRAVEL_CALL_UNCHECKED } from './travel-call-places';

/**
 * Replacement rounds (ENGINE-OWNER-FLOW, Phase B): the owner asked for a
 * number of questions, so what the engine drops it writes again, at most
 * twice, and then says honestly how many it made.
 */
export const MAX_REPLACEMENT_ROUNDS = 2;

/** One round, recorded on the job before its paid call. */
export interface ReplacementRound {
  round: number;
  /** Ordinal of the round's first candidate. */
  firstOrdinal: number;
  count: number;
  /** The pinned plan's slots this round writes again; empty without slots. */
  slotIndexes: number[];
  startedAt: string;
}

export type ShortfallReason =
  | 'missing_picture'
  | 'missing_audio'
  | 'duplicate'
  | 'failed_check'
  | 'service_down'
  | 'generation'
  | 'used_up';

/** Why no further round was tried, when it was not the two-round limit. */
export type ReplacementStop =
  'budget' | 'generation' | 'service_down' | 'used_up';

export interface JobShortfall {
  target: number;
  produced: number;
  /** What most of the dropped questions were dropped for. */
  reason: ShortfallReason;
  stoppedBy: ReplacementStop | null;
}

export interface ReplacementRow {
  ordinal?: number;
  status?: string;
  findings?: unknown;
  mediaPlan?: unknown;
  authoring?: unknown;
}

const DROPPED_STATUSES: ReadonlySet<string> = new Set([
  'screened_reject',
  'generation_failed',
]);

/** Dropped by the engine itself, so never a card for the owner. */
export const isDropped = (row: ReplacementRow): boolean =>
  DROPPED_STATUSES.has(String(row.status));

const REPEATED =
  /^(DUPLICATE_(HISTORICAL|APPROVED|IN_BATCH|PROMPT_IN_BATCH)|POTENTIAL_OVERLAP|QASSA_ATHAR_DUPLICATE)/;

export function dropReasonOf(row: ReplacementRow): ShortfallReason {
  if (row.status === 'generation_failed') return 'generation';
  const codes = (Array.isArray(row.findings) ? row.findings : [])
    .filter(
      (finding: { severity?: unknown } | null) =>
        finding?.severity === 'blocking',
    )
    .map((finding: { code?: unknown }) => String(finding.code));
  if (
    codes.includes(TRAVEL_CALL_UNCHECKED) ||
    codes.includes(LAQATHA_UNCHECKED)
  )
    return 'service_down';
  const missing = codes.find(
    (code) =>
      code === PICTURE_REQUIRED_NOT_FOUND || code === AUDIO_REQUIRED_NOT_FOUND,
  );
  if (missing) {
    const down = (Array.isArray(row.mediaPlan) ? row.mediaPlan : []).some(
      (slot: CandidateMediaSlot) =>
        slot.required &&
        !slot.asset?.url &&
        isServiceFailure(slot.failureReason ?? ''),
    );
    if (down) return 'service_down';
    return missing === AUDIO_REQUIRED_NOT_FOUND
      ? 'missing_audio'
      : 'missing_picture';
  }
  return codes.some(
    (code) =>
      code === PICTURE_SUBJECT_REPEATED_IN_BATCH ||
      code === PICTURE_FILE_REPEATED_IN_BATCH ||
      REPEATED.test(code),
  )
    ? 'duplicate'
    : 'failed_check';
}

/** The honest end of a job, or null when it holds all it was asked for. */
export function shortfallOf(
  rows: readonly ReplacementRow[],
  target: number,
  stoppedBy: ReplacementStop | null,
): JobShortfall | null {
  const produced = rows.filter((row) => !isDropped(row)).length;
  if (produced >= target) return null;
  const counts = new Map<ShortfallReason, number>();
  for (const row of rows.filter(isDropped)) {
    const reason = dropReasonOf(row);
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  const [most] = [...counts].sort((a, b) => b[1] - a[1]);
  const unmade = stoppedBy === 'used_up' ? 'used_up' : 'generation';
  return { target, produced, reason: most?.[0] ?? unmade, stoppedBy };
}

/** The next round for a job that is short, or null when it is not. */
export function nextReplacementRound(
  rows: readonly ReplacementRow[],
  target: number,
  planSlots: readonly { slotIndex: number }[] | undefined,
  round: number,
): ReplacementRound | null {
  const standing = rows.filter((row) => !isDropped(row));
  const count = target - standing.length;
  if (count <= 0) return null;
  const covered = new Set(
    standing.map(
      (row) =>
        (row.authoring as { assignedSlot?: { slotIndex?: unknown } } | null)
          ?.assignedSlot?.slotIndex,
    ),
  );
  const slotIndexes = (planSlots ?? [])
    .map((slot) => slot.slotIndex)
    .filter((slotIndex) => !covered.has(slotIndex))
    .slice(0, count);
  return {
    round,
    firstOrdinal: rows.reduce(
      (next, row) => Math.max(next, (row.ordinal ?? 0) + 1),
      0,
    ),
    count: slotIndexes.length || count,
    slotIndexes,
    startedAt: new Date().toISOString(),
  };
}

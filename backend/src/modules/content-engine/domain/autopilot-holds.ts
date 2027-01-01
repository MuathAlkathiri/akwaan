import type {
  CellKey,
  EndedBatch,
  FamilyDecision,
  Hold,
} from './autopilot.types';
import { explainEngineReason, isSetupProblem } from './engine-job-explanation';

/**
 * When the automatic generation leaves a cell or a family alone: what its last
 * batches gave, and what the owner thought of the questions.
 */

/** What an automatic batch that ended says about its cell. */
export interface BatchVerdict {
  /** `outside`: it fell short, and a service, the budget or the server did it. */
  kind: 'good' | 'cell' | 'outside' | 'ignore';
  produced: number;
  /** A shortfall's reason, or the code the run ended with. */
  reasonCode: string | null;
}

const NORMAL_ENDING = 'PHASE_1C_EVALUATION_COMPLETE';
/** How `BudgetExceededError` starts: it carries no code to go by. */
const BUDGET_REFUSED = /^Content engine (?:batch|monthly) budget/;
const LEADING_CODE = /^[A-Z][A-Z0-9_]{3,}/;

/** Endings no cell is to blame for, beside those only a setting can fix. */
const OUTSIDE_CODES: ReadonlySet<string> = new Set([
  'SEARCH_CREDITS_EXHAUSTED',
  'HISTORICAL_INVENTORY_INCOMPLETE',
  'JOB_CONTEXT_DRIFT',
  'JOB_RULESET_DRIFT',
  'JOB_PROVENANCE_DRIFT',
  'RUN_INTERRUPTED_ATTEMPTS_EXHAUSTED',
  'GENERATION_OUTCOME_REQUIRES_RECONCILIATION',
  'PROVIDER_OUTCOME_AMBIGUOUS',
  'PROVIDER_TIMEOUT',
  'PROVIDER_ERROR',
  'FIRST_NOTE_CATALOG_UNAVAILABLE',
  // The store or YouTube refused, or songs are still being found: tomorrow
  // may differ, and nothing was spent.
  'SONG_SOUND_SONGS_EXHAUSTED',
  'SONG_SOUND_STORE_INCOMPLETE',
]);

/** Fewer than a third of what was asked for is a batch that failed. */
export function batchVerdict(batch: EndedBatch): BatchVerdict {
  const { status, asked, shortfall } = batch;
  if (status === 'cancelled')
    return { kind: 'ignore', produced: 0, reasonCode: null };
  const reason = batch.reason ?? '';
  if (status === 'completed' || reason.startsWith(NORMAL_ENDING)) {
    const produced = shortfall?.produced ?? asked;
    const reasonCode = shortfall?.reason ?? null;
    if (produced * 3 >= asked) return { kind: 'good', produced, reasonCode };
    const outside =
      shortfall?.reason === 'service_down' ||
      shortfall?.stoppedBy === 'service_down' ||
      shortfall?.stoppedBy === 'budget';
    return { kind: outside ? 'outside' : 'cell', produced, reasonCode };
  }
  // The code it leads with comes first: the explanation falls back to loose
  // patterns, and reads any text holding «512» as a provider error.
  const reasonCode =
    LEADING_CODE.exec(reason)?.[0] ?? explainEngineReason(reason)?.code ?? null;
  const outside =
    BUDGET_REFUSED.test(reason) ||
    (reasonCode !== null &&
      reasonCode !== 'AUTHORING_RULE_CONFLICT' &&
      (OUTSIDE_CODES.has(reasonCode) || isSetupProblem(reasonCode)));
  return { kind: outside ? 'outside' : 'cell', produced: 0, reasonCode };
}

/** How long a cell rests after a bad batch, or waits for new families. */
export const HOLD_MS = 24 * 60 * 60 * 1000;
/** This many bad batches in a row, and only the owner brings it back. */
const FAILURES_TO_STOP = 2;

/** What a price check answers when a cell has nothing left to ask from. */
export const NEEDS_FAMILIES_CODES: ReadonlySet<string> = new Set([
  'NO_FAMILIES',
  'ALL_FAMILIES_USED_UP',
  'ALL_FAMILIES_FULL',
  'ALL_FAMILIES_PAUSED',
]);

/** Which cell a record is about, or which family of it. */
export const holdId = ({
  worldKey,
  scopeKey,
  mechanicKey,
  familyKey,
}: CellKey & { familyKey?: string | null }): string =>
  [worldKey, scopeKey, mechanicKey, familyKey].filter(Boolean).join('/');

const nothingYet = ({ worldKey, scopeKey, mechanicKey }: CellKey): Hold => ({
  worldKey,
  scopeKey,
  mechanicKey,
  familyKey: null,
  familyName: null,
  state: 'clear',
  until: null,
  reasonCode: null,
  failures: 0,
  judgedThrough: null,
  clearedAt: null,
  detail: null,
});

const aDayAfter = (now: Date): Date => new Date(now.getTime() + HOLD_MS);

/** What a cell's record becomes after a batch. Null: nothing to save. */
export function judge(
  hold: Hold | null,
  batch: EndedBatch,
  now: Date,
): Hold | null {
  const before = (time: Date | null | undefined) =>
    Boolean(time && batch.createdAt <= time);
  if (before(hold?.judgedThrough) || before(hold?.clearedAt)) return null;
  const { kind, produced, reasonCode } = batchVerdict(batch);
  if (kind === 'ignore') return null;
  const judgedThrough = batch.createdAt;
  if (kind === 'good') {
    // A good batch can be the one that used the cell's last families up.
    if (!hold || hold.state === 'needs_families') return null;
    return {
      ...hold,
      state: 'clear',
      until: null,
      reasonCode: null,
      failures: 0,
      judgedThrough,
      detail: null,
    };
  }
  const failures = (hold?.failures ?? 0) + (kind === 'cell' ? 1 : 0);
  const stopped = failures >= FAILURES_TO_STOP;
  return {
    ...(hold ?? nothingYet(batch)),
    state: stopped ? 'stopped' : 'paused',
    until: stopped ? null : aDayAfter(now),
    reasonCode,
    failures,
    judgedThrough,
    detail: { produced, asked: batch.asked },
  };
}

/** A cell with nothing left to ask from: looked at again in a day. */
export function needsFamilies(
  hold: Hold | null,
  cell: CellKey,
  code: string,
  now: Date,
): Hold {
  return {
    ...(hold ?? nothingYet(cell)),
    state: 'needs_families',
    until: aDayAfter(now),
    reasonCode: code,
    detail: null,
  };
}

/** It can be asked again; what its batches gave before still counts. */
export const hasFamiliesAgain = (hold: Hold): Hold => ({
  ...hold,
  state: 'clear',
  until: null,
  reasonCode: null,
});

/** «رجّعها»: back in the rounds, and counted from here on. */
export function cleared(hold: Hold, now: Date): Hold {
  return {
    ...hold,
    state: 'clear',
    until: null,
    reasonCode: null,
    failures: 0,
    clearedAt: now,
    detail: null,
  };
}

export function isHeld(hold: Hold | undefined, now: Date): boolean {
  if (!hold || hold.state === 'clear') return false;
  return hold.state === 'stopped' || Boolean(hold.until && hold.until > now);
}

/** A family is judged on its newest decisions, once it has enough of them. */
export const FAMILY_WINDOW = 20;
export const FAMILY_MIN_DECISIONS = 10;

/** «مكرر» is left out: it says a bank ran dry, not that it is dull. */
export function familyAcceptance(
  decisions: readonly FamilyDecision[],
  after: Date | null,
): { approved: number; decided: number } {
  const newest = decisions
    .filter(
      ({ duplicate, decidedAt }) =>
        !duplicate && (after === null || decidedAt > after),
    )
    .sort((a, b) => b.decidedAt.getTime() - a.decidedAt.getTime())
    .slice(0, FAMILY_WINDOW);
  return {
    approved: newest.filter(({ approved }) => approved).length,
    decided: newest.length,
  };
}

export const isWeak = ({
  approved,
  decided,
}: {
  approved: number;
  decided: number;
}): boolean => decided >= FAMILY_MIN_DECISIONS && approved * 2 < decided;

/** A weak family stops in this cell alone, until the owner brings it back. */
export function stopFamily(
  hold: Hold | null,
  cell: CellKey,
  family: { familyKey: string; name: string },
  acceptance: { approved: number; decided: number },
): Hold {
  return {
    ...(hold ?? nothingYet(cell)),
    familyKey: family.familyKey,
    familyName: family.name,
    state: 'stopped',
    detail: acceptance,
  };
}

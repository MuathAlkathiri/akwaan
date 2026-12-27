import type { JobShortfall } from './replacement-rounds';

/** One challenge in one Scope. */
export interface CellKey {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
}

/** What the owner sets on the panel of the hourly automatic generation. */
export interface AutopilotSettings {
  enabled: boolean;
  /** Model money and paid searches of automatic batches, a Riyadh day. */
  dailyMoneySar: number;
  dailySearches: number;
  /** Rounds stop while this many questions wait for a decision. */
  maxWaiting: number;
  /** Ready questions each cell is brought up to. */
  stockTarget: number;
  mechanicKeys: string[];
  excludedWorldKeys: string[];
}

export type AutopilotSettingsPatch = Partial<AutopilotSettings>;

/** Why a round started nothing, or no more than it did. */
export type RoundStop =
  | 'waiting_full'
  | 'day_money'
  | 'day_searches'
  | 'busy'
  | 'engine_refused'
  | 'inbox_unreadable'
  | 'nothing_to_ask';

export interface RoundBatch extends CellKey {
  jobId: string;
  asked: number;
}

export interface RoundResult {
  stop: RoundStop | null;
  /** The engine's own text, when it refused. */
  reason: string | null;
  batches: RoundBatch[];
}

export interface RoundRecord extends RoundResult {
  /** The UTC hour it belongs to: `2026-12-24T09`. */
  hour: string;
  startedAt: Date;
  /** Null while it runs, and for good if its server died. */
  finishedAt: Date | null;
}

/** An automatic batch that is over, whatever became of it. */
export interface EndedBatch extends CellKey {
  jobId: string;
  status: string;
  reason: string | null;
  asked: number;
  shortfall: JobShortfall | null;
  createdAt: Date;
}

/** What a person decided about one question of a family. */
export interface FamilyDecision {
  familyKey: string;
  approved: boolean;
  /** Turned down as «مكرر»: it says nothing about the family. */
  duplicate: boolean;
  /** Marked «عجبني». Absent when it was not. */
  favourite?: true;
  decidedAt: Date;
}

export const HOLD_STATES = [
  'clear',
  'paused',
  'stopped',
  'needs_families',
] as const;

/** What rounds remember about a cell, or about one family in it. */
export interface Hold extends CellKey {
  /** Null: the whole cell. */
  familyKey: string | null;
  familyName: string | null;
  state: (typeof HOLD_STATES)[number];
  /** When it is looked at again; `paused` and `needs_families` only. */
  until: Date | null;
  reasonCode: string | null;
  /** Batches in a row that failed by the cell's own fault. */
  failures: number;
  /** `createdAt` of the newest batch already judged. */
  judgedThrough: Date | null;
  /** When the owner pressed «رجّعها»: counting starts after it. */
  clearedAt: Date | null;
  detail:
    | { produced: number; asked: number }
    | { approved: number; decided: number }
    | null;
}

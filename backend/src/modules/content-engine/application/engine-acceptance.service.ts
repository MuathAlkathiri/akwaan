import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { REVIEWABLE_PIPELINE_STATUSES } from '../domain/content-engine.constants';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineCostEntryDocument } from '../schemas/engine-cost-entry.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import {
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';
import { AuthoringContextService } from './authoring-context.service';

/** Fewer decisions than this and a rate says more about luck than the engine. */
export const MIN_DECISIONS = 10;
export const DEFAULT_ACCEPTANCE_DAYS = 90;
export const MAX_ACCEPTANCE_DAYS = 365;

/** A batch still running has not had its say yet. */
const UNFINISHED_JOB_STATUSES = ['queued', 'leased'];

export interface AcceptanceStats {
  jobs: number;
  generated: number;
  generationFailed: number;
  screenedOut: number;
  reachedReview: number;
  approved: number;
  rejected: number;
  pending: number;
  spentMicros: number;
  /** approved / (approved + rejected); null below `MIN_DECISIONS` decisions. */
  acceptanceRate: number | null;
  /** Settled jobs only: approved per 20 generated, 1 decimal. */
  approvedPer20: number | null;
  /** Settled jobs only: spend per approved question, rounded. */
  microsPerApproved: number | null;
}

/** One question family's record with the owner, so a weak one is seen. */
export interface FamilyAcceptance {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  familyKey: string;
  familyName: string | null;
  approved: number;
  rejected: number;
  /** Rejected as «معلومة غلط»: the family's facts need fixing at the source. */
  wrongFacts: number;
  /** approved / (approved + rejected); null below `MIN_DECISIONS` decisions. */
  acceptanceRate: number | null;
}

export interface EngineAcceptance {
  days: number;
  since: string;
  minDecisions: number;
  overall: AcceptanceStats;
  worlds: Array<{ worldKey: string } & AcceptanceStats>;
  cells: Array<
    {
      worldKey: string;
      scopeKey: string;
      mechanicKey: string;
    } & AcceptanceStats
  >;
  /** Families with at least one decision, most wrong facts first. */
  families: FamilyAcceptance[];
}

/** One job's counts, before they are added up. */
export interface JobTally {
  generated: number;
  generationFailed: number;
  screenedOut: number;
  approved: number;
  rejected: number;
  pending: number;
  spentMicros: number;
}

const ZERO: JobTally = {
  generated: 0,
  generationFailed: 0,
  screenedOut: 0,
  approved: 0,
  rejected: 0,
  pending: 0,
  spentMicros: 0,
};

const add = (a: JobTally, b: JobTally): JobTally => ({
  generated: a.generated + b.generated,
  generationFailed: a.generationFailed + b.generationFailed,
  screenedOut: a.screenedOut + b.screenedOut,
  approved: a.approved + b.approved,
  rejected: a.rejected + b.rejected,
  pending: a.pending + b.pending,
  spentMicros: a.spentMicros + b.spentMicros,
});

/**
 * Adds up jobs into one set of figures. The rate counts every decision; the
 * per-20 and cost figures count only settled jobs (no candidate still
 * pending), so questions nobody has decided on yet do not make a batch look
 * worse or dearer than it is.
 */
export function acceptanceStats(tallies: JobTally[]): AcceptanceStats {
  const all = tallies.reduce(add, ZERO);
  const settled = tallies.filter((t) => t.pending === 0).reduce(add, ZERO);
  const decisions = all.approved + all.rejected;
  const settledDecisions = settled.approved + settled.rejected;
  const settledEnough = settledDecisions >= MIN_DECISIONS;
  return {
    jobs: tallies.length,
    generated: all.generated,
    generationFailed: all.generationFailed,
    screenedOut: all.screenedOut,
    reachedReview: all.generated - all.generationFailed - all.screenedOut,
    approved: all.approved,
    rejected: all.rejected,
    pending: all.pending,
    spentMicros: all.spentMicros,
    acceptanceRate:
      decisions >= MIN_DECISIONS ? all.approved / decisions : null,
    approvedPer20:
      settledEnough && settled.generated > 0
        ? Math.round((settled.approved / settled.generated) * 20 * 10) / 10
        : null,
    microsPerApproved:
      settledEnough && settled.approved > 0
        ? Math.round(settled.spentMicros / settled.approved)
        : null,
  };
}

/**
 * The canonical key for a stored or requested key, through the alias table.
 * A key claimed by two groups resolves to nothing rather than to a guess.
 */
export function canonicalKey(
  table: Record<string, readonly string[]>,
  key: string,
): string | null {
  if (table[key]) return key;
  const owners = Object.entries(table).filter(([, aliases]) =>
    aliases.includes(key),
  );
  if (owners.length > 1) return null;
  return owners[0]?.[0] ?? key;
}

type JobRow = {
  _id: unknown;
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
};

interface FamilyDecisions {
  _id: { jobId: string; familyKey: string };
  familyName?: string | null;
  approved: number;
  rejected: number;
  wrongFacts: number;
}

/** Adds each job's family decisions up, per Scope × mechanic × family. */
export function familyAcceptance(
  jobs: readonly JobRow[],
  decisions: readonly FamilyDecisions[],
): FamilyAcceptance[] {
  const jobOf = new Map(jobs.map((job) => [String(job._id), job]));
  const families = new Map<string, FamilyAcceptance>();
  for (const row of decisions) {
    const job = jobOf.get(row._id.jobId);
    if (!job) continue;
    const { familyKey } = row._id;
    const worldKey =
      canonicalKey(CANONICAL_WORLD_ALIASES, job.worldKey) ?? job.worldKey;
    const scopeKey =
      canonicalKey(CANONICAL_SCOPE_ALIASES, job.scopeKey) ?? job.scopeKey;
    const key = [worldKey, scopeKey, job.mechanicKey, familyKey].join('\u0000');
    const so = families.get(key);
    families.set(key, {
      worldKey,
      scopeKey,
      mechanicKey: job.mechanicKey,
      familyKey,
      familyName: row.familyName ?? so?.familyName ?? null,
      approved: (so?.approved ?? 0) + row.approved,
      rejected: (so?.rejected ?? 0) + row.rejected,
      wrongFacts: (so?.wrongFacts ?? 0) + row.wrongFacts,
      acceptanceRate: null,
    });
  }
  return [...families.values()]
    .map((family) => {
      const decided = family.approved + family.rejected;
      return {
        ...family,
        acceptanceRate:
          decided >= MIN_DECISIONS ? family.approved / decided : null,
      };
    })
    .sort(
      (a, b) =>
        b.wrongFacts - a.wrongFacts || a.familyKey.localeCompare(b.familyKey),
    );
}

/**
 * How often the engine's questions are approved, per World and per Scope ×
 * mechanic, over finished batches of the last `days` days. Read-only: three
 * reads (jobs, their candidates, their ledger) and no writes.
 */
@Injectable()
export class EngineAcceptanceService {
  constructor(
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    @InjectModel(EngineCostEntryDocument.name)
    private readonly ledger: Model<EngineCostEntryDocument>,
    private readonly contexts: AuthoringContextService,
  ) {}

  async acceptance(
    input: { worldKey?: string; days?: number; now?: Date } = {},
  ): Promise<EngineAcceptance> {
    const now = input.now ?? new Date();
    const days = input.days ?? DEFAULT_ACCEPTANCE_DAYS;
    const since = new Date(now.getTime() - days * 86_400_000);
    const requested = input.worldKey?.trim() || null;
    const worldKey = requested ? this.resolveWorld(requested) : null;

    const jobs = await this.jobs
      .find({
        createdAt: { $gte: since },
        status: { $nin: UNFINISHED_JOB_STATUSES },
        ...(worldKey
          ? {
              worldKey: {
                $in: [...(CANONICAL_WORLD_ALIASES[worldKey] ?? []), worldKey],
              },
            }
          : {}),
      })
      .select({ worldKey: 1, scopeKey: 1, mechanicKey: 1 })
      .lean<JobRow[]>()
      .exec();

    const ids = jobs.map((job) => String(job._id));
    const [counts, spend, decisions] = ids.length
      ? await Promise.all([
          this.candidateCounts(ids),
          this.spend(ids),
          this.familyDecisions(ids),
        ])
      : [new Map(), new Map(), []];

    const worlds = new Map<string, JobTally[]>();
    const cells = new Map<string, JobTally[]>();
    const all: JobTally[] = [];
    for (const job of jobs) {
      const id = String(job._id);
      const tally: JobTally = {
        ...ZERO,
        ...(counts.get(id) ?? {}),
        spentMicros: spend.get(id) ?? 0,
      };
      const w =
        canonicalKey(CANONICAL_WORLD_ALIASES, job.worldKey) ?? job.worldKey;
      const s =
        canonicalKey(CANONICAL_SCOPE_ALIASES, job.scopeKey) ?? job.scopeKey;
      all.push(tally);
      worlds.set(w, [...(worlds.get(w) ?? []), tally]);
      const cell = `${w}\u0000${s}\u0000${job.mechanicKey}`;
      cells.set(cell, [...(cells.get(cell) ?? []), tally]);
    }

    return {
      days,
      since: since.toISOString(),
      minDecisions: MIN_DECISIONS,
      overall: acceptanceStats(all),
      worlds: [...worlds.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, tallies]) => ({
          worldKey: key,
          ...acceptanceStats(tallies),
        })),
      cells: [...cells.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, tallies]) => {
          const [w, s, m] = key.split('\u0000');
          return {
            worldKey: w,
            scopeKey: s,
            mechanicKey: m,
            ...acceptanceStats(tallies),
          };
        }),
      families: familyAcceptance(jobs, decisions),
    };
  }

  /** A requested World, through the aliases, that the catalog knows. */
  private resolveWorld(requested: string): string {
    const key = canonicalKey(CANONICAL_WORLD_ALIASES, requested);
    const known = this.contexts
      .catalog()
      .worlds.some((world) => world.worldKey === key);
    if (!key || !known) {
      throw new BadRequestException({
        code: 'UNKNOWN_WORLD',
        message: `no authoring World "${requested}"`,
      });
    }
    return key;
  }

  private async candidateCounts(
    jobIds: string[],
  ): Promise<Map<string, Omit<JobTally, 'spentMicros'>>> {
    const is = (field: string, value: string) => ({
      $cond: [{ $eq: [`$${field}`, value] }, 1, 0],
    });
    const rows = await this.candidates
      .aggregate<{ _id: string } & Omit<JobTally, 'spentMicros'>>([
        { $match: { jobId: { $in: jobIds } } },
        {
          $group: {
            _id: '$jobId',
            generated: { $sum: 1 },
            generationFailed: { $sum: is('status', 'generation_failed') },
            screenedOut: { $sum: is('status', 'screened_reject') },
            approved: { $sum: is('reviewStatus', 'approved') },
            rejected: { $sum: is('reviewStatus', 'rejected') },
            pending: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$reviewStatus', 'pending'] },
                      { $in: ['$status', [...REVIEWABLE_PIPELINE_STATUSES]] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ])
      .exec();
    return new Map(rows.map(({ _id, ...row }) => [_id, row]));
  }

  /** The owner's decisions per job and question family. */
  private async familyDecisions(jobIds: string[]): Promise<FamilyDecisions[]> {
    const rejectedAs = (reasonCode: string) => ({
      $and: [
        { $eq: ['$reviewStatus', 'rejected'] },
        { $eq: ['$reviewDecision.reasonCode', reasonCode] },
      ],
    });
    return this.candidates
      .aggregate<FamilyDecisions>([
        {
          $match: {
            jobId: { $in: jobIds },
            reviewStatus: { $in: ['approved', 'rejected'] },
            'authoring.assignedSlot.familyKey': { $type: 'string' },
          },
        },
        {
          $group: {
            _id: {
              jobId: '$jobId',
              familyKey: '$authoring.assignedSlot.familyKey',
            },
            familyName: { $last: '$authoring.assignedSlot.familyNameAr' },
            approved: {
              $sum: { $cond: [{ $eq: ['$reviewStatus', 'approved'] }, 1, 0] },
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$reviewStatus', 'rejected'] }, 1, 0] },
            },
            wrongFacts: {
              $sum: { $cond: [rejectedAs('FACTUAL_ERROR'), 1, 0] },
            },
          },
        },
      ])
      .exec();
  }

  /** Actual spend per job, summed the way `jobs/:jobId/spending` sums it. */
  private async spend(jobIds: string[]): Promise<Map<string, number>> {
    const rows = await this.ledger
      .aggregate<{ _id: string; spentMicros: number }>([
        { $match: { jobId: { $in: jobIds } } },
        {
          $group: {
            _id: '$jobId',
            spentMicros: {
              $sum: { $ifNull: ['$actualMicros', '$reservedMicros'] },
            },
          },
        },
      ])
      .exec();
    return new Map(rows.map((row) => [row._id, row.spentMicros]));
  }
}

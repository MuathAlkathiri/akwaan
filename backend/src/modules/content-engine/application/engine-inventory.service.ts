import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model, Types } from 'mongoose';
import { MAX_JOB_ATTEMPTS } from '../domain/content-engine.constants';
import {
  EngineJobExplanation,
  explainEngineReason,
} from '../domain/engine-job-explanation';
import { ScopeHistoricalCoverageReport } from '../domain/historical-coverage.types';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineJobAdminService } from './engine-job-admin.service';
import { HistoricalCoverageService } from './historical-coverage.service';

/**
 * A queued or leased batch that has shown no sign of life for this long is
 * stalled. Three lease lengths: a working batch renews its lease and writes
 * candidates far more often than that, so a batch this quiet has no worker.
 */
export const STALL_THRESHOLD_MS = 15 * 60_000;

/** Scopes counted at once: enough to overlap round trips, not to starve the API. */
export const COUNT_CONCURRENCY = 4;

/**
 * How long a Scope's approved counts are reused. Approvals change them, but a
 * row lagging by under a minute is fine; batch progress is never cached.
 */
export const COUNT_CACHE_MS = 45_000;

type ScopeCount = { counts: Map<string, number> } | { reason: string };

/** The reason a batch that finished normally hands its candidates over with. */
const NORMAL_HANDOFF_REASON = 'PHASE_1C_EVALUATION_COMPLETE';

/** Candidate pipeline states a human can decide on (same as the review queue). */
const DECIDABLE_STATUSES = ['awaiting_review', 'fact_blocked', 'screened_pass'];

export type InventoryJobPhase =
  'running' | 'stalled' | 'done' | 'failed' | 'cancelled';

export interface InventoryLatestJob {
  jobId: string;
  status: EngineJobDocument['status'];
  /** What the row should say, derived from status, reason and progress. */
  phase: InventoryJobPhase;
  /** Candidates this batch has written so far, whatever became of them. */
  generated: number;
  targetCount: number;
  stalled: boolean;
  /** A stalled batch the existing `POST jobs/:jobId/run` can pick up again. */
  resumable: boolean;
  lastError: EngineJobExplanation | null;
  createdAt: string | null;
  lastProgressAt: string | null;
}

export interface InventoryRow {
  worldKey: string;
  scopeKey: string;
  scopeName: string | null;
  mechanicKey: string;
  mechanicName: string | null;
  /** Human-approved questions this mechanic can serve. Null when unreadable. */
  approved: number | null;
  /** Set (and `approved` null) when this Scope's inventory could not be counted. */
  unreadableReason: string | null;
  /** Candidates of this target waiting for a human decision. */
  awaitingReview: number;
  latestJob: InventoryLatestJob | null;
}

export interface EngineInventory {
  worldKey: string | null;
  /**
   * The runtime World's `_id` (alias-resolved) for the World read; null when
   * every World was read or the World has no runtime record.
   */
  worldId: string | null;
  generatedAt: string;
  stallThresholdMinutes: number;
  /** Whether a new batch can be submitted at all, with the fix when not. */
  engine: {
    submissionReady: boolean;
    problem: EngineJobExplanation | null;
  };
  limits: { minTargetCount: number; maxTargetCount: number };
  rows: InventoryRow[];
  unreadable: { worldKey: string; scopeKey: string; reason: string }[];
}

type LatestJobRow = EngineJobDocument & {
  _id: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
};

/** Approved questions a cell should hold; the owner's target (2026-12-04). */
export const DEFAULT_CELL_TARGET = 60;
export const MAX_CELL_TARGET = 500;

export interface WorldInventorySummary {
  worldKey: string;
  /** The runtime World's `_id` after alias resolution; null when unresolved. */
  worldId: string | null;
  worldName: string | null;
  /** Scope × mechanic combinations the batch form can generate. */
  cells: number;
  /** Readable cells with no approved question. */
  emptyCells: number;
  /** Readable cells with at least one approved question but fewer than `target`. */
  belowTarget: number;
  /** Readable cells at or above `target`. */
  fullCells: number;
  /** Cells in Scopes that could not be counted; not in the three above. */
  unreadableCells: number;
  /** Approved questions still missing to bring every readable cell to `target`. */
  shortfall: number;
  approvedTotal: number;
  awaitingReview: number;
  /** Latest batch of a cell still working. */
  runningJobs: number;
  /** Latest batch of a cell queued or leased but quiet past the stall threshold. */
  stalledJobs: number;
  unreadableScopes: number;
}

export interface EngineInventorySummary {
  generatedAt: string;
  target: number;
  worlds: WorldInventorySummary[];
}

/** Folds the all-World inventory into one row per World, poorest first. */
export function summarize(
  inventory: Pick<EngineInventory, 'generatedAt' | 'rows' | 'unreadable'>,
  worlds: Array<{
    worldKey: string;
    name?: string | null;
    runtimeWorldId?: string | null;
  }>,
  target: number,
): EngineInventorySummary {
  const byWorld = new Map<string, WorldInventorySummary>(
    worlds.map((world) => [
      world.worldKey,
      {
        worldKey: world.worldKey,
        worldId: world.runtimeWorldId ?? null,
        worldName: world.name ?? null,
        cells: 0,
        emptyCells: 0,
        belowTarget: 0,
        fullCells: 0,
        unreadableCells: 0,
        shortfall: 0,
        approvedTotal: 0,
        awaitingReview: 0,
        runningJobs: 0,
        stalledJobs: 0,
        unreadableScopes: 0,
      },
    ]),
  );
  for (const row of inventory.rows) {
    const world = byWorld.get(row.worldKey);
    if (!world) continue;
    world.cells += 1;
    world.awaitingReview += row.awaitingReview;
    if (row.latestJob?.phase === 'running') world.runningJobs += 1;
    if (row.latestJob?.phase === 'stalled') world.stalledJobs += 1;
    if (row.approved === null) {
      world.unreadableCells += 1;
      continue;
    }
    world.approvedTotal += row.approved;
    world.shortfall += Math.max(0, target - row.approved);
    if (row.approved === 0) world.emptyCells += 1;
    else if (row.approved < target) world.belowTarget += 1;
    else world.fullCells += 1;
  }
  for (const scope of inventory.unreadable) {
    const world = byWorld.get(scope.worldKey);
    if (world) world.unreadableScopes += 1;
  }
  // Poorest first: most missing questions, then most empty cells. A World
  // nothing could be counted for is not "rich": it goes last.
  const rows = [...byWorld.values()].sort((a, b) => {
    const aBlind = a.cells > 0 && a.unreadableCells === a.cells;
    const bBlind = b.cells > 0 && b.unreadableCells === b.cells;
    if (aBlind !== bBlind) return aBlind ? 1 : -1;
    return (
      b.shortfall - a.shortfall ||
      b.emptyCells - a.emptyCells ||
      a.worldKey.localeCompare(b.worldKey)
    );
  });
  return { generatedAt: inventory.generatedAt, target, worlds: rows };
}

const iso = (value: Date | string | null | undefined): string | null =>
  value ? new Date(value).toISOString() : null;

/**
 * Human-approved questions per mechanic in one Scope's coverage report.
 *
 * The report counts by family and, inside each family, by mechanic. A question
 * belongs to exactly one family (or to `unclassified`), so adding a mechanic's
 * count across the families counts each question once for that mechanic. A
 * question compatible with two mechanics is counted under both, because each
 * of them can serve it.
 */
export function humanApprovedByMechanic(
  report: Pick<ScopeHistoricalCoverageReport, 'families' | 'unclassified'>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const family of [
    ...Object.values(report.families ?? {}),
    report.unclassified,
  ]) {
    for (const [mechanicKey, metrics] of Object.entries(
      family?.byMechanic ?? {},
    )) {
      counts.set(
        mechanicKey,
        (counts.get(mechanicKey) ?? 0) + (metrics.humanApprovedCount ?? 0),
      );
    }
  }
  return counts;
}

/** Stalled: queued or leased, and quiet for longer than the threshold. */
export function isStalled(
  job: { status: string },
  lastProgressAt: Date | null,
  now: Date,
  thresholdMs = STALL_THRESHOLD_MS,
): boolean {
  if (job.status !== 'queued' && job.status !== 'leased') return false;
  if (!lastProgressAt) return true;
  return now.getTime() - lastProgressAt.getTime() > thresholdMs;
}

/**
 * The engine's inventory: one row per World, Scope and mechanic the batch form
 * can generate, with how many approved questions it has, how many wait for a
 * decision, and what the last batch is doing.
 *
 * Read-only. There is no target count: the owner decided there is no default
 * goal (2026-12-04), so rows are only sorted thinnest first.
 */
@Injectable()
export class EngineInventoryService {
  constructor(
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    private readonly admin: EngineJobAdminService,
    private readonly coverage: HistoricalCoverageService,
  ) {}

  /** Per-Scope approved counts, by `world\u0000scope`; see `countApproved`. */
  private readonly countCache = new Map<
    string,
    { at: number; count: Promise<ScopeCount> }
  >();

  async inventory(
    input: { worldKey?: string; now?: Date } = {},
  ): Promise<EngineInventory> {
    const now = input.now ?? new Date();
    const options = await this.admin.options();
    return this.compute(options, input.worldKey?.trim() || null, now);
  }

  /**
   * One row per World: how many of its inventory cells (Scope × mechanic the
   * batch form can generate) are empty, below `target`, or at it, and what
   * waits or runs there. Every World in one call, poorest first.
   *
   * Same reads as `inventory()` for all Worlds — the per-Scope count cache,
   * bounded concurrency and alias-resolved options are shared — so opening the
   * summary warms the per-World inventory and the other way round.
   */
  async summary(
    input: { target?: number; now?: Date } = {},
  ): Promise<EngineInventorySummary> {
    const now = input.now ?? new Date();
    const target = input.target ?? DEFAULT_CELL_TARGET;
    const options = await this.admin.options();
    const inventory = await this.compute(options, null, now);
    return summarize(inventory, options.worlds, target);
  }

  private async compute(
    options: Awaited<ReturnType<EngineJobAdminService['options']>>,
    worldKey: string | null,
    now: Date,
  ): Promise<EngineInventory> {
    if (worldKey && !options.worlds.some((w) => w.worldKey === worldKey)) {
      throw new BadRequestException({
        code: 'UNKNOWN_WORLD',
        message: `no authoring World "${worldKey}"`,
      });
    }
    const mechanicNames = new Map(
      options.mechanics.map((m) => [m.mechanicKey, m.name]),
    );

    // The combinations the batch form can actually generate.
    const targets: Array<{
      worldKey: string;
      scopeKey: string;
      scopeName: string | null;
      mechanicKey: string;
    }> = [];
    for (const world of options.worlds) {
      if (worldKey && world.worldKey !== worldKey) continue;
      for (const scope of world.scopes) {
        for (const mechanic of scope.mechanics) {
          if (!mechanic.eligible) continue;
          targets.push({
            worldKey: world.worldKey,
            scopeKey: scope.scopeKey,
            scopeName: scope.name,
            mechanicKey: mechanic.mechanicKey,
          });
        }
      }
    }

    const [approvedByScope, latestJobs, awaiting] = await Promise.all([
      this.countApproved(targets, now),
      this.latestJobs(worldKey, now),
      this.awaitingReview(worldKey),
    ]);

    const key = (w: string, s: string, m: string) => `${w}\u0000${s}\u0000${m}`;
    const scopeKeyOf = (w: string, s: string) => `${w}\u0000${s}`;
    const rows: InventoryRow[] = targets.map((target) => {
      const counted = approvedByScope.get(
        scopeKeyOf(target.worldKey, target.scopeKey),
      )!;
      const k = key(target.worldKey, target.scopeKey, target.mechanicKey);
      return {
        ...target,
        mechanicName: mechanicNames.get(target.mechanicKey) ?? null,
        approved:
          'reason' in counted
            ? null
            : (counted.counts.get(target.mechanicKey) ?? 0),
        unreadableReason: 'reason' in counted ? counted.reason : null,
        awaitingReview: awaiting.get(k) ?? 0,
        latestJob: latestJobs.get(k) ?? null,
      };
    });

    // Thinnest first. Unreadable rows are not "zero" and do not pretend to be
    // the thinnest: they go last. Ties are spread by a stable hash, so the
    // order says nothing it does not know and stays put between reads.
    const tie = (row: InventoryRow) =>
      createHash('sha256')
        .update(key(row.worldKey, row.scopeKey, row.mechanicKey))
        .digest('hex');
    rows.sort((a, b) => {
      if (a.approved === null || b.approved === null) {
        if (a.approved !== b.approved) return a.approved === null ? 1 : -1;
      } else if (a.approved !== b.approved) {
        return a.approved - b.approved;
      }
      return tie(a).localeCompare(tie(b));
    });

    const unreadable: EngineInventory['unreadable'] = [];
    for (const [scope, counted] of approvedByScope) {
      if (!('reason' in counted)) continue;
      const [w, s] = scope.split('\u0000');
      unreadable.push({ worldKey: w, scopeKey: s, reason: counted.reason });
    }

    return {
      worldKey,
      worldId: worldKey
        ? (options.worlds.find((w) => w.worldKey === worldKey)
            ?.runtimeWorldId ?? null)
        : null,
      generatedAt: now.toISOString(),
      stallThresholdMinutes: STALL_THRESHOLD_MS / 60_000,
      engine: {
        submissionReady: options.engine.submissionReady,
        problem: explainEngineReason(
          options.engine.blockedReason ?? options.engine.blockedCode,
        ),
      },
      limits: {
        minTargetCount: options.limits.minTargetCount,
        maxTargetCount: options.limits.maxTargetCount,
      },
      rows,
      unreadable,
    };
  }

  /**
   * Per Scope: the human-approved count by mechanic, or why it could not be
   * counted. Each Scope is read once, however many mechanics it has, at most
   * `COUNT_CONCURRENCY` at a time, and served from a short cache so a poll
   * while a fill runs does not recount every Scope. A count already being
   * taken is shared, not started twice.
   */
  private async countApproved(
    targets: Array<{ worldKey: string; scopeKey: string }>,
    now: Date,
  ): Promise<Map<string, ScopeCount>> {
    const scopes = [
      ...new Map(
        targets.map((t) => [
          `${t.worldKey}\u0000${t.scopeKey}`,
          { worldKey: t.worldKey, scopeKey: t.scopeKey },
        ]),
      ).entries(),
    ];
    const result = new Map<string, ScopeCount>();
    let next = 0;
    const worker = async () => {
      while (next < scopes.length) {
        const [key, scope] = scopes[next++];
        result.set(key, await this.countScope(key, scope, now));
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(COUNT_CONCURRENCY, scopes.length) },
        worker,
      ),
    );
    // Keep the caller's order: the map is read by key, the unreadable list
    // in iteration order.
    return new Map(scopes.map(([key]) => [key, result.get(key)!]));
  }

  private countScope(
    key: string,
    scope: { worldKey: string; scopeKey: string },
    now: Date,
  ): Promise<ScopeCount> {
    const cached = this.countCache.get(key);
    if (cached && now.getTime() - cached.at < COUNT_CACHE_MS)
      return cached.count;
    const count = this.coverage
      .getCoverage(scope)
      .then((report): ScopeCount => ({
        counts: humanApprovedByMechanic(report),
      }))
      .catch((error: unknown): ScopeCount => ({
        reason: error instanceof Error ? error.message : String(error),
      }));
    this.countCache.set(key, { at: now.getTime(), count });
    return count;
  }

  /** The newest batch of every target, with its progress. */
  private async latestJobs(
    worldKey: string | null,
    now: Date,
  ): Promise<Map<string, InventoryLatestJob>> {
    const grouped = await this.jobs
      .aggregate<{ job: LatestJobRow }>([
        ...(worldKey ? [{ $match: { worldKey } }] : []),
        { $sort: { _id: -1 } },
        // Only what a row reads: `$$ROOT` would carry each job's generation
        // spec and stage checkpoints through the group.
        {
          $project: {
            worldKey: 1,
            scopeKey: 1,
            mechanicKey: 1,
            status: 1,
            targetCount: 1,
            attempts: 1,
            cancellationRequested: 1,
            awaitingReviewReason: 1,
            lastError: 1,
            leaseExpiresAt: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
        {
          $group: {
            _id: {
              worldKey: '$worldKey',
              scopeKey: '$scopeKey',
              mechanicKey: '$mechanicKey',
            },
            job: { $first: '$$ROOT' },
          },
        },
      ])
      .exec();
    const jobIds = grouped.map((row) => String(row.job._id));
    const progress = jobIds.length
      ? await this.candidates
          .aggregate<{
            _id: string;
            generated: number;
            lastWriteAt: Date | null;
          }>([
            { $match: { jobId: { $in: jobIds } } },
            {
              $group: {
                _id: '$jobId',
                generated: { $sum: 1 },
                lastWriteAt: { $max: '$updatedAt' },
              },
            },
          ])
          .exec()
      : [];
    const progressByJob = new Map(progress.map((row) => [row._id, row]));

    const latest = new Map<string, InventoryLatestJob>();
    for (const { job } of grouped) {
      const jobId = String(job._id);
      const written = progressByJob.get(jobId);
      const lastProgressAt = [job.updatedAt, written?.lastWriteAt]
        .filter((value): value is Date => Boolean(value))
        .map((value) => new Date(value))
        .reduce<Date | null>(
          (max, value) => (!max || value > max ? value : max),
          null,
        );
      const stalled = isStalled(job, lastProgressAt, now);
      const leaseLapsed =
        job.status === 'queued' ||
        (job.status === 'leased' &&
          Boolean(job.leaseExpiresAt) &&
          new Date(job.leaseExpiresAt!) < now);
      const resumable =
        stalled &&
        leaseLapsed &&
        !job.cancellationRequested &&
        (job.attempts ?? 0) < MAX_JOB_ATTEMPTS;

      const handoffReason = job.awaitingReviewReason ?? null;
      const abnormalHandoff =
        job.status === 'awaiting_review' &&
        Boolean(handoffReason) &&
        handoffReason !== NORMAL_HANDOFF_REASON;
      const phase: InventoryJobPhase =
        job.status === 'failed' || abnormalHandoff
          ? 'failed'
          : job.status === 'cancelled'
            ? 'cancelled'
            : job.status === 'completed' || job.status === 'awaiting_review'
              ? 'done'
              : stalled
                ? 'stalled'
                : 'running';
      // A queued batch released for retry keeps the reason it was released
      // with; that is the honest answer to "why is it stuck".
      const reason = abnormalHandoff ? handoffReason : (job.lastError ?? null);

      latest.set(
        `${job.worldKey}\u0000${job.scopeKey}\u0000${job.mechanicKey}`,
        {
          jobId,
          status: job.status,
          phase,
          generated: written?.generated ?? 0,
          targetCount: job.targetCount,
          stalled,
          resumable,
          lastError: explainEngineReason(reason),
          createdAt: iso(job.createdAt),
          lastProgressAt: iso(lastProgressAt),
        },
      );
    }
    return latest;
  }

  /** Candidates waiting for a human decision, by target. */
  private async awaitingReview(
    worldKey: string | null,
  ): Promise<Map<string, number>> {
    const rows = await this.candidates
      .aggregate<{ _id: string; count: number }>([
        {
          $match: {
            reviewStatus: 'pending',
            publishedContentItemId: null,
            status: { $in: DECIDABLE_STATUSES },
          },
        },
        { $group: { _id: '$jobId', count: { $sum: 1 } } },
      ])
      .exec();
    if (!rows.length) return new Map();
    const ids = rows
      .map((row) => row._id)
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    const jobs = await this.jobs
      .find({ _id: { $in: ids }, ...(worldKey ? { worldKey } : {}) })
      .select({ worldKey: 1, scopeKey: 1, mechanicKey: 1 })
      .lean()
      .exec();
    const targetOf = new Map(
      jobs.map((job) => [
        String(job._id),
        `${job.worldKey}\u0000${job.scopeKey}\u0000${job.mechanicKey}`,
      ]),
    );
    const counts = new Map<string, number>();
    for (const row of rows) {
      const target = targetOf.get(row._id);
      if (!target) continue;
      counts.set(target, (counts.get(target) ?? 0) + row.count);
    }
    return counts;
  }
}

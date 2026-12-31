import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model, Types } from 'mongoose';
import { MAX_JOB_ATTEMPTS } from '../domain/content-engine.constants';
import {
  EngineJobExplanation,
  explainEngineReason,
} from '../domain/engine-job-explanation';
import { ContentItemStatus } from '../../world-content/domain/world-content.constants';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { toMatchSelectable } from '../../match/application/match-content-selection.service';
import { CanonicalFamily } from '../domain/canonical-family.types';
import { familyDrawState } from '../domain/creative-slot-allocator';
import {
  DEFAULT_TARGET_MATCHES,
  cellNeed,
  itemsPerChallenge,
  matchesLeft,
} from '../domain/production-need';
import { askable } from '../domain/production-top';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineJobAdminService } from './engine-job-admin.service';
import { AuthoringContextService } from './authoring-context.service';
import { LaunchRequirementsReader } from './launch-requirements.reader';

/**
 * A queued or leased batch that has shown no sign of life for this long is
 * stalled. Three lease lengths: a working batch renews its lease and writes
 * candidates far more often than that, so a batch this quiet has no worker.
 */
export const STALL_THRESHOLD_MS = 15 * 60_000;

/** The reason a batch that finished normally hands its candidates over with. */
const NORMAL_HANDOFF_REASON = 'PHASE_1C_EVALUATION_COMPLETE';

/** Candidate pipeline states a human can decide on (same as the review queue). */
export const DECIDABLE_STATUSES = [
  'awaiting_review',
  'fact_blocked',
  'screened_pass',
];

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
  /**
   * Questions a Match can draw for this challenge now: READY, compatible, and
   * accepted by its launcher. Null when the Scope has no runtime record.
   */
  ready: number | null;
  /** Set (and `ready` null) when this Scope could not be counted. */
  unreadableReason: string | null;
  /** Questions that serve the target Matches; null when no launcher plays it. */
  need: number | null;
  /** `need` minus `ready`, never below zero; zero when either is unknown. */
  shortfall: number;
  /** Of the shortfall, what is worth asking for now (`production-top.ts`). */
  askable: number;
  /** Matches `ready` still serves, at most the target; null when unknown. */
  matchesLeft: number | null;
  /** No family is open for this challenge here: the engine will not generate. */
  paused: boolean;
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
  /** Matches per account per World that `need` is computed for. */
  targetMatches: number;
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

interface InventoryTarget {
  worldKey: string;
  scopeKey: string;
  scopeName: string | null;
  mechanicKey: string;
  runtimeScopeId: string | null;
  challengeTypeId: string | null;
}

type LatestJobRow = EngineJobDocument & {
  _id: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
};

export interface WorldInventorySummary {
  worldKey: string;
  /** The runtime World's `_id` after alias resolution; null when unresolved. */
  worldId: string | null;
  worldName: string | null;
  /** Scope × challenge combinations on this World's board. */
  cells: number;
  /** Readable cells with no ready question. */
  emptyCells: number;
  /** Readable cells with at least one ready question but fewer than they need. */
  belowTarget: number;
  /** Readable cells that hold what they need. */
  fullCells: number;
  /** Cells in Scopes that could not be counted; not in the three above. */
  unreadableCells: number;
  /** Questions still missing across the readable cells. */
  shortfall: number;
  /** Matches the weakest readable cell still serves; null when none is known. */
  matchesLeft: number | null;
  readyTotal: number;
  awaitingReview: number;
  /** Latest batch of a cell still working. */
  runningJobs: number;
  /** Latest batch of a cell queued or leased but quiet past the stall threshold. */
  stalledJobs: number;
  unreadableScopes: number;
}

export interface EngineInventorySummary {
  generatedAt: string;
  targetMatches: number;
  worlds: WorldInventorySummary[];
}

/** Folds the all-World inventory into one row per World, poorest first. */
export function summarize(
  inventory: Pick<
    EngineInventory,
    'generatedAt' | 'targetMatches' | 'rows' | 'unreadable'
  >,
  worlds: Array<{
    worldKey: string;
    name?: string | null;
    runtimeWorldId?: string | null;
  }>,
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
        matchesLeft: null,
        readyTotal: 0,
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
    if (row.ready === null) {
      world.unreadableCells += 1;
      continue;
    }
    world.readyTotal += row.ready;
    world.shortfall += row.shortfall;
    if (row.matchesLeft !== null)
      world.matchesLeft = Math.min(
        world.matchesLeft ?? row.matchesLeft,
        row.matchesLeft,
      );
    if (row.ready === 0) world.emptyCells += 1;
    else if (row.shortfall > 0) world.belowTarget += 1;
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
  return {
    generatedAt: inventory.generatedAt,
    targetMatches: inventory.targetMatches,
    worlds: rows,
  };
}

const iso = (value: Date | string | null | undefined): string | null =>
  value ? new Date(value).toISOString() : null;

/**
 * Stalled: queued or leased, and quiet for longer than the threshold. A job in
 * its admin's queue is waiting for its turn, however long that takes.
 */
export function isStalled(
  job: { status: string; queuedAt?: Date | null },
  lastProgressAt: Date | null,
  now: Date,
  thresholdMs = STALL_THRESHOLD_MS,
): boolean {
  if (job.status !== 'queued' && job.status !== 'leased') return false;
  if (job.status === 'queued' && job.queuedAt) return false;
  if (!lastProgressAt) return true;
  return now.getTime() - lastProgressAt.getTime() > thresholdMs;
}

/** Most urgent first: fewest Matches left, then the largest shortfall. */
export function compareUrgency(
  a: Pick<InventoryRow, 'matchesLeft' | 'shortfall'>,
  b: Pick<InventoryRow, 'matchesLeft' | 'shortfall'>,
): number {
  // An unknown cell is not "empty": it goes last.
  const left = (row: typeof a) => row.matchesLeft ?? Number.MAX_SAFE_INTEGER;
  return left(a) - left(b) || b.shortfall - a.shortfall;
}

/**
 * The engine's inventory: one row per World, Scope and challenge on that
 * World's board that the batch form can generate, with how many ready
 * questions it has, how many it needs to serve the target Matches, how many
 * wait for a decision, and what the last batch is doing.
 *
 * Read-only, most urgent first: the production list and the per-World table
 * are two views of the same rows.
 */
@Injectable()
export class EngineInventoryService {
  constructor(
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    @InjectModel(ContentItem.name)
    private readonly contentItems: Model<ContentItem>,
    private readonly scopes: ScopeRepository,
    private readonly admin: EngineJobAdminService,
    private readonly contexts: AuthoringContextService,
    private readonly requirements: LaunchRequirementsReader,
  ) {}

  async inventory(
    input: { worldKey?: string; targetMatches?: number; now?: Date } = {},
  ): Promise<EngineInventory> {
    const now = input.now ?? new Date();
    const options = await this.admin.options();
    return this.compute(
      options,
      input.worldKey?.trim() || null,
      input.targetMatches ?? DEFAULT_TARGET_MATCHES,
      now,
    );
  }

  /** One row per World, poorest first, from the same rows as `inventory()`. */
  async summary(
    input: { targetMatches?: number; now?: Date } = {},
  ): Promise<EngineInventorySummary> {
    const options = await this.admin.options();
    const inventory = await this.compute(
      options,
      null,
      input.targetMatches ?? DEFAULT_TARGET_MATCHES,
      input.now ?? new Date(),
    );
    return summarize(inventory, options.worlds);
  }

  private async compute(
    options: Awaited<ReturnType<EngineJobAdminService['options']>>,
    worldKey: string | null,
    targetMatches: number,
    now: Date,
  ): Promise<EngineInventory> {
    if (worldKey && !options.worlds.some((w) => w.worldKey === worldKey)) {
      throw new BadRequestException({
        code: 'UNKNOWN_WORLD',
        message: `no authoring World "${worldKey}"`,
      });
    }
    const mechanics = new Map(options.mechanics.map((m) => [m.mechanicKey, m]));

    // What the batch form can generate and the World's board plays.
    const targets: InventoryTarget[] = [];
    for (const world of options.worlds) {
      if (worldKey && world.worldKey !== worldKey) continue;
      for (const scope of world.scopes) {
        for (const mechanic of scope.mechanics) {
          if (!mechanic.eligible || !mechanic.onBoard) continue;
          targets.push({
            worldKey: world.worldKey,
            scopeKey: scope.scopeKey,
            scopeName: scope.name,
            mechanicKey: mechanic.mechanicKey,
            runtimeScopeId: scope.runtimeScopeId,
            challengeTypeId:
              mechanics.get(mechanic.mechanicKey)?.runtimeChallengeTypeId ??
              null,
          });
        }
      }
    }

    const [readyOf, latestJobs, awaiting] = await Promise.all([
      this.countReady(targets),
      this.latestJobs(worldKey, now),
      this.awaitingReview(worldKey),
    ]);

    const key = (w: string, s: string, m: string) => `${w}\u0000${s}\u0000${m}`;
    // Each Scope's families are read here, with a turn for the live rooms in
    // between: read in one stretch, 95 Scopes held them.
    const pausedFor = this.pausedLookup();
    for (const { worldKey, scopeKey, mechanicKey } of targets) {
      await new Promise((turn) => setImmediate(turn));
      pausedFor(worldKey, scopeKey, mechanicKey);
    }
    const rows: InventoryRow[] = targets.map((target) => {
      const { runtimeScopeId, challengeTypeId, ...cell } = target;
      const k = key(cell.worldKey, cell.scopeKey, cell.mechanicKey);
      const requirements = this.requirements.find(cell.mechanicKey);
      const perChallenge = requirements && itemsPerChallenge(requirements);
      const ready =
        runtimeScopeId && challengeTypeId
          ? readyOf(runtimeScopeId, challengeTypeId, cell.mechanicKey)
          : null;
      const need = perChallenge ? cellNeed(targetMatches, perChallenge) : null;
      const shortfall =
        need === null || ready === null ? 0 : Math.max(0, need - ready);
      const state = {
        paused: pausedFor(cell.worldKey, cell.scopeKey, cell.mechanicKey),
        awaitingReview: awaiting.get(k) ?? 0,
        latestJob: latestJobs.get(k) ?? null,
      };
      return {
        ...cell,
        mechanicName: mechanics.get(cell.mechanicKey)?.name ?? null,
        ready,
        unreadableReason: ready === null ? 'RUNTIME_SCOPE_MISSING' : null,
        need,
        shortfall,
        askable: askable(state, shortfall),
        matchesLeft:
          perChallenge && ready !== null
            ? matchesLeft(ready, perChallenge, targetMatches)
            : null,
        ...state,
      };
    });

    // Ties are spread by a stable hash, so the order says nothing it does not
    // know and stays put between reads.
    const tie = (row: InventoryRow) =>
      createHash('sha256')
        .update(key(row.worldKey, row.scopeKey, row.mechanicKey))
        .digest('hex');
    rows.sort((a, b) => compareUrgency(a, b) || tie(a).localeCompare(tie(b)));

    const unreadable = [
      ...new Map(
        rows
          .filter((row) => row.unreadableReason)
          .map((row) => [
            `${row.worldKey}/${row.scopeKey}`,
            {
              worldKey: row.worldKey,
              scopeKey: row.scopeKey,
              reason: row.unreadableReason!,
            },
          ]),
      ).values(),
    ];

    return {
      worldKey,
      worldId: worldKey
        ? (options.worlds.find((w) => w.worldKey === worldKey)
            ?.runtimeWorldId ?? null)
        : null,
      generatedAt: now.toISOString(),
      targetMatches,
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
   * Counts what a Match could draw, with the selector's own rules: READY, in
   * the Scope, compatible with the challenge, and playable by its launcher.
   * One read for every Scope asked about.
   */
  private async countReady(
    targets: InventoryTarget[],
  ): Promise<
    (scopeId: string, challengeTypeId: string, mechanicKey: string) => number
  > {
    const scopeIds = [
      ...new Set(targets.flatMap((t) => t.runtimeScopeId ?? [])),
    ];
    if (!scopeIds.length) return () => 0;
    const [items, scopes] = await Promise.all([
      this.contentItems
        .find({
          scopeId: { $in: scopeIds.map((id) => new Types.ObjectId(id)) },
          status: ContentItemStatus.READY,
        })
        .select({
          worldId: 1,
          scopeId: 1,
          compatibleChallengeTypeIds: 1,
          prompt: 1,
          answerPayload: 1,
          media: 1,
          mechanicPayload: 1,
        })
        .lean()
        .exec(),
      this.scopes.findByIds(scopeIds),
    ]);
    const slugs = new Map(scopes.map((s) => [String(s._id), s.slug]));
    const byScope = new Map<string, typeof items>();
    for (const item of items) {
      const id = String(item.scopeId);
      const list = byScope.get(id) ?? [];
      list.push(item);
      byScope.set(id, list);
    }
    return (scopeId, challengeTypeId, mechanicKey) => {
      const isPlayable = this.requirements.find(mechanicKey)?.isPlayableItem;
      return (byScope.get(scopeId) ?? []).filter(
        (item) =>
          item.compatibleChallengeTypeIds.some(
            (id) => String(id) === challengeTypeId,
          ) &&
          (!isPlayable ||
            isPlayable(toMatchSelectable(item, slugs.get(scopeId)))),
      ).length;
    };
  }

  /**
   * Whether every family of a Scope is paused or closed for a challenge, by
   * the planner's own rule. A Scope with no family catalog is planned without
   * one, and a catalog that cannot be read is the preflight's to explain.
   */
  private pausedLookup() {
    const catalogs = new Map<string, CanonicalFamily[]>();
    return (worldKey: string, scopeKey: string, mechanicKey: string) => {
      const id = `${worldKey}/${scopeKey}`;
      let families = catalogs.get(id);
      if (!families) {
        try {
          families = this.contexts.resolveCanonicalFamiliesForScope({
            worldKey,
            scopeKey,
          }).families;
        } catch {
          families = [];
        }
        catalogs.set(id, families);
      }
      return (
        families.length > 0 &&
        families.every((f) => familyDrawState(f, mechanicKey) !== 'open')
      );
    };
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
            queuedAt: 1,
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

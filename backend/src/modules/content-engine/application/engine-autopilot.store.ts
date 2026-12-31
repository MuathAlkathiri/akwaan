import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { riyadhDayStart } from '../../admin-overview/domain/overview';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
} from '../../world-content/domain/world-content.constants';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { holdId } from '../domain/autopilot-holds';
import {
  AUTOPILOT_ACTOR_ID,
  DEFAULT_AUTOPILOT_SETTINGS,
} from '../domain/autopilot-settings';
import type {
  AutopilotSettings,
  AutopilotSettingsPatch,
  CellKey,
  EndedBatch,
  FamilyDecision,
  Hold,
  RoundRecord,
  RoundResult,
} from '../domain/autopilot.types';
import { DECIDABLE_STATUSES } from './engine-inventory.service';
import { TERMINAL_JOB_STATUSES } from '../domain/content-engine.constants';
import { EngineAutopilotHoldDocument } from '../schemas/engine-autopilot-hold.schema';
import { EngineAutopilotRoundDocument } from '../schemas/engine-autopilot-round.schema';
import { EngineAutopilotSettingsDocument } from '../schemas/engine-autopilot-settings.schema';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineCostEntryDocument } from '../schemas/engine-cost-entry.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import {
  getCandidateScopeAliases,
  getCandidateWorldAliases,
} from './authoring-target-resolver';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Mongo's answer to a second document with the same `_id`. */
const DUPLICATE_KEY = 11000;

type Timestamped<T> = T & { createdAt: Date };

/**
 * What the hourly automatic generation remembers, and what it reads of its own
 * batches. The only class that touches its three collections: the owner's
 * settings, one record an hour, and the cells and families it rests or stops.
 */
@Injectable()
export class EngineAutopilotStore {
  constructor(
    @InjectModel(EngineAutopilotSettingsDocument.name)
    private readonly saved: Model<EngineAutopilotSettingsDocument>,
    @InjectModel(EngineAutopilotRoundDocument.name)
    private readonly rounds: Model<EngineAutopilotRoundDocument>,
    @InjectModel(EngineAutopilotHoldDocument.name)
    private readonly held: Model<EngineAutopilotHoldDocument>,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    @InjectModel(EngineCostEntryDocument.name)
    private readonly ledger: Model<EngineCostEntryDocument>,
    @InjectModel(ContentItem.name)
    private readonly contentItems: Model<ContentItem>,
  ) {}

  /** What the owner changed, over the starting values. */
  async settings(): Promise<AutopilotSettings> {
    const changed = await this.saved
      .findById(AUTOPILOT_ACTOR_ID, { _id: 0 })
      .lean<AutopilotSettingsPatch>()
      .exec();
    return { ...DEFAULT_AUTOPILOT_SETTINGS, ...changed };
  }

  async saveSettings(patch: AutopilotSettingsPatch): Promise<void> {
    await this.saved
      .updateOne(
        { _id: AUTOPILOT_ACTOR_ID },
        { $set: { ...patch } },
        { upsert: true },
      )
      .exec();
  }

  /** Takes the hour for one round; false when another already has it. */
  async claimHour(hour: string, now: Date): Promise<boolean> {
    try {
      await this.rounds.create({ _id: hour, startedAt: now });
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === DUPLICATE_KEY) return false;
      throw error;
    }
  }

  /** Whether a round of another hour, started since then, has not finished. */
  async otherRoundOpen(hour: string, since: Date): Promise<boolean> {
    return Boolean(
      await this.rounds.exists({
        _id: { $ne: hour },
        finishedAt: null,
        startedAt: { $gte: since },
      }),
    );
  }

  async finishRound(
    hour: string,
    result: RoundResult,
    now: Date,
  ): Promise<void> {
    await this.rounds
      .updateOne({ _id: hour }, { $set: { ...result, finishedAt: now } })
      .exec();
  }

  async lastRound(): Promise<RoundRecord | null> {
    const round = await this.rounds.findOne().sort({ _id: -1 }).lean().exec();
    if (!round) return null;
    const { _id: hour, ...rest } = round;
    return { hour, ...rest };
  }

  /** Its batches that run or wait for their turn. */
  async openBatches(): Promise<Array<{ jobId: string; running: boolean }>> {
    const open = await this.jobs
      .find(
        {
          createdBy: AUTOPILOT_ACTOR_ID,
          $or: [
            { status: 'leased' },
            { status: 'queued', cancellationRequested: false },
          ],
        },
        { status: 1 },
      )
      .lean()
      .exec();
    return open.map((job) => ({
      jobId: String(job._id),
      running: job.status === 'leased',
    }));
  }

  /**
   * What its batches cost since midnight in Riyadh: the ledger by when the
   * money was spent, so a batch that ran across midnight is split between its
   * two days; the searches, which only the job counts, by when it was started.
   */
  async today(now: Date): Promise<{ spentMicros: number; searches: number }> {
    const dayStart = riyadhDayStart(now);
    const jobs = await this.jobs
      .find(
        {
          createdBy: AUTOPILOT_ACTOR_ID,
          createdAt: { $gte: new Date(dayStart.getTime() - DAY_MS) },
        },
        { searchUsage: 1, createdAt: 1 },
      )
      .lean<Timestamped<EngineJobDocument & { _id: unknown }>[]>()
      .exec();
    const [ledger] = await this.ledger
      .aggregate<{ spentMicros: number }>([
        {
          $match: {
            jobId: { $in: jobs.map((job) => String(job._id)) },
            createdAt: { $gte: dayStart },
          },
        },
        {
          $group: {
            _id: null,
            spentMicros: {
              $sum: { $ifNull: ['$actualMicros', '$reservedMicros'] },
            },
          },
        },
      ])
      .exec();
    return {
      spentMicros: ledger?.spentMicros ?? 0,
      searches: jobs
        .filter((job) => job.createdAt >= dayStart)
        .reduce(
          (sum, { searchUsage: used }) =>
            sum + (used ? used.factSearches + used.pictureSearches : 0),
          0,
        ),
    };
  }

  /** Its batches since then that are over, oldest first. */
  async endedBatches(since: Date): Promise<EndedBatch[]> {
    const ended = await this.jobs
      .find(
        {
          createdBy: AUTOPILOT_ACTOR_ID,
          createdAt: { $gte: since },
          status: { $in: TERMINAL_JOB_STATUSES },
        },
        {
          worldKey: 1,
          scopeKey: 1,
          mechanicKey: 1,
          status: 1,
          awaitingReviewReason: 1,
          lastError: 1,
          targetCount: 1,
          shortfall: 1,
          createdAt: 1,
        },
      )
      .sort({ createdAt: 1, _id: 1 })
      .lean<Timestamped<EngineJobDocument & { _id: unknown }>[]>()
      .exec();
    return ended.map((job) => ({
      worldKey: job.worldKey,
      scopeKey: job.scopeKey,
      mechanicKey: job.mechanicKey,
      jobId: String(job._id),
      status: job.status,
      reason: job.awaitingReviewReason ?? job.lastError ?? null,
      asked: job.targetCount,
      shortfall: job.shortfall ?? null,
      createdAt: job.createdAt,
    }));
  }

  async holds(): Promise<Hold[]> {
    return this.held.find({}, { _id: 0 }).lean<Hold[]>().exec();
  }

  async saveHold(hold: Hold): Promise<void> {
    await this.held
      .replaceOne({ _id: holdId(hold) }, hold, { upsert: true })
      .exec();
  }

  /**
   * Every decision on a question of this cell, whoever asked for its batch.
   * Older batches carry the World's and the Scope's former keys, and older
   * decisions their time as text.
   */
  async decisions(cell: CellKey): Promise<FamilyDecision[]> {
    const jobs = await this.jobs
      .find(
        {
          worldKey: { $in: getCandidateWorldAliases(cell.worldKey) },
          scopeKey: { $in: getCandidateScopeAliases(cell.scopeKey) },
          mechanicKey: cell.mechanicKey,
        },
        { _id: 1 },
      )
      .lean()
      .exec();
    const decided = await this.candidates
      .find(
        {
          jobId: { $in: jobs.map((job) => String(job._id)) },
          reviewStatus: { $in: ['approved', 'rejected'] },
          'authoring.assignedSlot.familyKey': { $type: 'string' },
        },
        {
          reviewStatus: 1,
          'reviewDecision.reasonCode': 1,
          'reviewDecision.decidedAt': 1,
          'reviewDecision.favourite': 1,
          'authoring.assignedSlot.familyKey': 1,
        },
      )
      .lean<
        Array<{
          reviewStatus: string;
          reviewDecision: {
            reasonCode?: string;
            decidedAt?: Date | string;
            favourite?: boolean;
          };
          authoring: { assignedSlot: { familyKey: string } };
        }>
      >()
      .exec();
    return decided.map(({ reviewStatus, reviewDecision, authoring }) => ({
      familyKey: authoring.assignedSlot.familyKey,
      approved: reviewStatus === 'approved',
      duplicate: reviewDecision?.reasonCode === 'DUPLICATE',
      ...(reviewStatus === 'approved' && reviewDecision?.favourite === true
        ? { favourite: true as const }
        : {}),
      decidedAt: new Date(reviewDecision?.decidedAt ?? 0),
    }));
  }

  /**
   * «مين أقرب» questions of a World by family: those players can meet and
   * those that wait for the owner, whoever asked for their batch.
   */
  async closestHeld(
    worldKey: string,
    runtimeWorldId: string | null,
  ): Promise<Map<string, number>> {
    const jobs = await this.jobs
      .find(
        {
          worldKey: { $in: getCandidateWorldAliases(worldKey) },
          mechanicKey: 'closest',
        },
        { _id: 1 },
      )
      .lean()
      .exec();
    type Row = { _id: string; count: number };
    const [waiting, published] = await Promise.all([
      this.candidates
        .aggregate<Row>([
          {
            $match: {
              jobId: { $in: jobs.map((job) => String(job._id)) },
              reviewStatus: 'pending',
              publishedContentItemId: null,
              status: { $in: DECIDABLE_STATUSES },
              'authoring.assignedSlot.familyKey': { $type: 'string' },
            },
          },
          {
            $group: {
              _id: '$authoring.assignedSlot.familyKey',
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
      runtimeWorldId
        ? this.contentItems
            .aggregate<Row>([
              {
                $match: {
                  worldId: new Types.ObjectId(runtimeWorldId),
                  status: ContentItemStatus.READY,
                  'answerPayload.mode': ChallengeAnswerMode.CLOSEST,
                  'metadata.familyKey': { $type: 'string' },
                },
              },
              { $group: { _id: '$metadata.familyKey', count: { $sum: 1 } } },
            ])
            .exec()
        : [],
    ]);
    const held = new Map<string, number>();
    for (const { _id, count } of [...waiting, ...published])
      held.set(_id, (held.get(_id) ?? 0) + count);
    return held;
  }
}

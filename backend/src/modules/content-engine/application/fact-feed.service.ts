import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import { isAskable, type EngineFact } from '../domain/engine-facts';
import { type EarlyStop, earlyStopOf } from '../domain/early-stop';
import { withFactBanks } from '../domain/fact-bank';
import {
  ENGINE_FACT_STORE_ENABLED,
  isOn,
} from '../domain/fact-store.constants';
import { familyBankEntityId } from '../domain/family-bank';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { getCandidateWorldAliases } from './authoring-target-resolver';
import { EngineFactDocument } from '../schemas/engine-fact.schema';

/** How long the facts held here may differ from the database. */
const FRESH_MS = 60_000;
const NONE: readonly EngineFact[] = [];

interface ReviewedRow {
  reviewStatus: string;
  reviewDecision?: {
    decidedAt?: Date | string;
    reasonCode?: string;
    explanation?: string;
    note?: string;
  } | null;
  draft?: {
    prompt?: { ar?: string };
    metadata?: { entityId?: string };
  } | null;
}

/**
 * The confirmed facts, held in memory: a Scope's catalog is read
 * synchronously in many places (as `SongLibraryFeed` holds the songs). When
 * the database does not answer, the last facts read stay; before any, a
 * store-fed family is closed.
 */
@Injectable()
export class FactFeed implements OnModuleInit {
  private readonly logger = new Logger(FactFeed.name);
  private facts = new Map<string, EngineFact[]>();
  /** Families the owner turned down early, by Scope and then family. */
  private stops = new Map<string, Map<string, EarlyStop>>();
  private readAt = 0;
  private reading: Promise<void> | null = null;

  constructor(
    @InjectModel(EngineFactDocument.name)
    private readonly model: Model<EngineFactDocument>,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.enabled()) await this.refresh();
  }

  enabled(): boolean {
    return isOn(this.config.get<string>(ENGINE_FACT_STORE_ENABLED));
  }

  /** The catalog with its store-fed families' banks; untouched while off. */
  apply(catalog: CanonicalFamilyCatalog): CanonicalFamilyCatalog {
    if (!this.enabled()) return catalog;
    return withFactBanks(
      catalog,
      this.factsOf(catalog.worldKey, catalog.scopeKey),
      this.stops.get(`${catalog.worldKey}/${catalog.scopeKey}`),
    );
  }

  factsOf(worldKey: string, scopeKey: string): readonly EngineFact[] {
    if (!this.reading && Date.now() - this.readAt > FRESH_MS)
      void this.refresh();
    return this.facts.get(`${worldKey}/${scopeKey}`) ?? NONE;
  }

  /**
   * Why a family stopped, from the reviews of the questions its stored facts
   * made; null while it has not. One a model wrote is not counted.
   */
  async earlyStop(address: {
    worldKey: string;
    scopeKey: string;
    familyKey: string;
  }): Promise<EarlyStop | null> {
    const jobs = await this.jobs
      .find(
        {
          worldKey: { $in: getCandidateWorldAliases(address.worldKey) },
          scopeKey: address.scopeKey,
        },
        { _id: 1 },
      )
      .lean<Array<{ _id: unknown }>>()
      .exec();
    if (!jobs.length) return null;
    const rows = await this.candidates
      .find(
        {
          jobId: { $in: jobs.map(({ _id }) => String(_id)) },
          'authoring.assignedSlot.familyKey': address.familyKey,
          reviewStatus: { $in: ['approved', 'rejected'] },
        },
        {
          reviewStatus: 1,
          reviewDecision: 1,
          'draft.prompt': 1,
          'draft.metadata.entityId': 1,
        },
      )
      .lean<ReviewedRow[]>()
      .exec();
    const ofStore = familyBankEntityId(address.familyKey, '');
    return earlyStopOf(
      rows.flatMap(({ reviewStatus, reviewDecision, draft }) =>
        reviewDecision?.decidedAt &&
        draft?.metadata?.entityId?.startsWith(ofStore)
          ? [
              {
                ...reviewDecision,
                rejected: reviewStatus === 'rejected',
                decidedAt: new Date(reviewDecision.decidedAt),
                question: draft.prompt?.ar ?? '',
              },
            ]
          : [],
      ),
    );
  }

  /** Reads after every read already under way, so it sees the last write. */
  refresh(): Promise<void> {
    const run = (this.reading ?? Promise.resolve()).then(() => this.read());
    const settled = run.finally(() => {
      if (this.reading === settled) this.reading = null;
    });
    this.reading = settled;
    return settled;
  }

  private async read(): Promise<void> {
    this.readAt = Date.now();
    try {
      const now = new Date();
      const facts = await this.model
        .find({ status: 'confirmed' })
        .sort({ key: 1 })
        .lean<EngineFact[]>()
        .exec();
      const byScope = new Map<string, EngineFact[]>();
      for (const fact of facts) {
        if (!isAskable(fact, now)) continue;
        const scope = `${fact.worldKey}/${fact.scopeKey}`;
        byScope.set(scope, [...(byScope.get(scope) ?? []), fact]);
      }
      const stops = new Map<string, Map<string, EarlyStop>>();
      for (const [scope, held] of byScope) {
        const families = new Map(held.map((fact) => [fact.familyKey, fact]));
        for (const [familyKey, address] of families) {
          const stop = await this.earlyStop(address);
          if (stop)
            stops.set(
              scope,
              (stops.get(scope) ?? new Map()).set(familyKey, stop),
            );
        }
      }
      // Both or neither: facts are never open without the owner's reviews.
      this.facts = byScope;
      this.stops = stops;
    } catch (error) {
      this.logger.warn(
        `facts not read: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

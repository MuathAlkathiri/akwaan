import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import { isAskable, type EngineFact } from '../domain/engine-facts';
import { withFactBanks } from '../domain/fact-bank';
import {
  ENGINE_FACT_STORE_ENABLED,
  isOn,
} from '../domain/fact-store.constants';
import { EngineFactDocument } from '../schemas/engine-fact.schema';

/** How long the facts held here may differ from the database. */
const FRESH_MS = 60_000;
const NONE: readonly EngineFact[] = [];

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
  private readAt = 0;
  private reading: Promise<void> | null = null;

  constructor(
    @InjectModel(EngineFactDocument.name)
    private readonly model: Model<EngineFactDocument>,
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
    );
  }

  factsOf(worldKey: string, scopeKey: string): readonly EngineFact[] {
    if (!this.reading && Date.now() - this.readAt > FRESH_MS)
      void this.refresh();
    return this.facts.get(`${worldKey}/${scopeKey}`) ?? NONE;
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
      this.facts = byScope;
    } catch (error) {
      this.logger.warn(
        `facts not read: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

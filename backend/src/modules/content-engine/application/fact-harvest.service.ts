import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { computedFacts } from '../domain/computed-facts';
import {
  BudgetExceededError,
  ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY,
  microsToSar,
  sarToMicros,
} from '../domain/content-engine.constants';
import type { CanonicalFamily } from '../domain/canonical-family.types';
import { discoverySearches, fillQuery } from '../domain/discovery-searches';
import { isOtherChallenge } from '../domain/duplicate-rule';
import {
  type EngineFact,
  FACT_REASONS,
  FACT_RULES,
  factKeyOf,
  factName,
  type FactStatus,
  type FactTrail,
  isAskable,
  isSameSubject,
  mayLookAgain,
} from '../domain/engine-facts';
import { EnginePricingService } from '../domain/engine-pricing.service';
import {
  type FactVerdict,
  type FoundPage,
  holdsWords,
  isBanned,
  judgeFact,
  namesAnswer,
  type ReadPage,
  readableFirst,
  type SubjectReading,
} from '../domain/fact-evidence';
import type { FactQuery, FactRecipe } from '../domain/fact-recipe';
import {
  DEFAULT_HARVEST_JOB_CAP_SAR,
  ENGINE_FACT_STORE_ENABLED,
  ENGINE_HARVEST_JOB_CAP_SAR,
  FACT_TOPUP_BELOW,
  HARVEST_STAGE,
  isOn,
} from '../domain/fact-store.constants';
import { familyBankEntityId } from '../domain/family-bank';
import { MediaDiscoveryError } from '../domain/media-discovery';
import {
  isSaudiSection,
  saudiFirst,
  SOCIAL_SITES,
} from '../domain/saudi-evidence';
import { onSite, realAddress, siteOf } from '../domain/site-of';
import {
  type Candidate,
  isWorthReading,
  merged,
  namesOfCandidate,
  pickSubjects,
  placeOf,
} from '../domain/subject-pool';
import { isArabicName, searchName } from '../domain/thing-names';
import { usedEntityIds } from '../domain/used-entities';
import { SafePageReader } from '../infrastructure/safe-page.reader';
import { serperGateFor } from '../infrastructure/serper-http';
import {
  serperSearch,
  SerperSearchCache,
} from '../infrastructure/serper-search-cache';
import {
  EngineFactRunDocument,
  type FactRunEnd,
} from '../schemas/engine-fact-run.schema';
import { EngineFactDocument } from '../schemas/engine-fact.schema';
import { AuthoringContextService } from './authoring-context.service';
import {
  DeterministicScreenService,
  type HistoricalContentRecord,
} from './deterministic-screen.service';
import { EngineBudgetService } from './engine-budget.service';
import {
  FactExtractorService,
  type FoundSubject,
  type HarvestSpend,
} from './fact-extractor.service';
import { FactFeed } from './fact-feed.service';

const DAY_MS = 24 * 60 * 60_000;
/** A search for subjects is made again after this long: new things appear. */
const SEARCH_AGAIN_MS = 90 * DAY_MS;
/** A job silent for this long died with its server. */
const DEAD_MS = 10 * 60_000;
const RESULTS = 10;
const MAX_LISTED = 500;
const LIST_PAGES = 3;
const PROOF_PAGES = 3;
const KNOWN_PAGES = 3;
/** Pages tried to read that many: some refuse, and none is asked twice. */
const TRIES = 2;
/** Searches made before their subjects are compared and the best are read. */
const ROUND = 6;
/** Things nothing could be read about, kept on a job to see why. */
const MAX_UNREAD = 50;
/** Of one text a refused fact keeps. */
const TRAIL_CHARS = 300;
const SEARCH_PROVIDER = 'serper';
const SEARCH_MODEL = 'search';

export interface FamilyAddress {
  worldKey: string;
  scopeKey: string;
  familyKey: string;
}

export interface StartHarvest extends FamilyAddress {
  /** Confirmed facts wanted. */
  target: number;
  /** One year only, for a recipe that walks years. */
  year?: number;
  startedBy: string;
}

class SearchUnavailableError extends Error {}
class StopAskedError extends Error {}

const addressOf = ({ worldKey, scopeKey, familyKey }: FamilyAddress) => ({
  worldKey,
  scopeKey,
  familyKey,
});

/**
 * Finds a family's facts by its recipe and keeps them (`engine_facts`).
 *
 * Apart from writing questions: a job collects, and a batch asks what is
 * collected, with no search and no model. Every search and every reading is
 * paid from the engine's own ledger, stage `harvest`, under the month's cap
 * and one of the job's own.
 */
@Injectable()
export class FactHarvestService {
  private readonly logger = new Logger(FactHarvestService.name);

  constructor(
    @InjectModel(EngineFactDocument.name)
    private readonly facts: Model<EngineFactDocument>,
    @InjectModel(EngineFactRunDocument.name)
    private readonly runs: Model<EngineFactRunDocument>,
    private readonly contexts: AuthoringContextService,
    private readonly screen: DeterministicScreenService,
    private readonly extractor: FactExtractorService,
    private readonly pages: SafePageReader,
    private readonly searches: SerperSearchCache,
    private readonly budget: EngineBudgetService,
    private readonly pricing: EnginePricingService,
    private readonly feed: FactFeed,
    private readonly config: ConfigService,
  ) {}

  enabled(): boolean {
    return isOn(this.config.get<string>(ENGINE_FACT_STORE_ENABLED));
  }

  /** Starts one job and answers at once; `finished` is for a caller that waits. */
  async start(
    input: StartHarvest,
  ): Promise<{ runId: string; finished: Promise<void> }> {
    if (!this.enabled())
      throw new BadRequestException({
        code: 'FACT_STORE_OFF',
        message: `${ENGINE_FACT_STORE_ENABLED} is off`,
      });
    const family = this.familyOf(input);
    const recipe = family.factRecipe!;
    if (input.year !== undefined && recipe.oldestYear === undefined)
      throw new BadRequestException({
        code: 'RECIPE_HAS_NO_YEARS',
        message: 'this recipe does not search by year',
      });
    if (await this.feed.earlyStop(input))
      throw new BadRequestException({
        code: 'FAMILY_STOPPED_EARLY',
        message: 'the owner rejected this family’s first questions',
      });
    if (recipe.kind !== 'computed') this.assertCanPay();

    const runId = `harvest-${randomUUID()}`;
    await this.claim(runId, input);
    const finished = this.run(runId, family, input).catch((error: unknown) => {
      // The database is what failed: the job stays open, and is taken over.
      this.logger.error(`collection job ${runId} not closed: ${String(error)}`);
    });
    return { runId, finished };
  }

  /** Stops a fact for good: no batch asks it and no job opens it again. */
  async stop(input: FamilyAddress & { key: string }): Promise<void> {
    const { matchedCount } = await this.facts
      .updateOne(
        { ...addressOf(input), key: input.key },
        { $set: { status: 'stopped', reason: 'ADMIN' } },
      )
      .exec();
    if (!matchedCount) throw new NotFoundException('fact not found');
    await this.feed.refresh();
  }

  /** Ends a job before its next search or subject; what it kept stays. */
  async stopRun(runId: string): Promise<void> {
    const { matchedCount } = await this.runs
      .updateOne({ runId, status: 'running' }, { $set: { stopAsked: true } })
      .exec();
    if (!matchedCount)
      throw new NotFoundException('no collection job with this id is running');
  }

  /** A family's facts, the last looked at first, and how many are left to ask. */
  async list(address: FamilyAddress, status?: FactStatus) {
    const family = this.familyOf(address);
    const facts = await this.facts
      .find({ ...addressOf(address), ...(status ? { status } : {}) })
      .sort({ checkedAt: -1 })
      .limit(MAX_LISTED)
      .lean<EngineFact[]>()
      .exec();
    return {
      left: await this.left(family),
      /** Set when the owner turned its first questions down. */
      stopped: await this.feed.earlyStop(address),
      facts: facts.map((fact) => ({
        ...fact,
        why: fact.reason && FACT_REASONS[fact.reason],
      })),
    };
  }

  /** The family's collection jobs, the newest first, with what each spent. */
  async listRuns(address: FamilyAddress) {
    const runs = await this.runs
      .find(addressOf(address))
      .sort({ createdAt: -1 })
      .limit(20)
      .lean<EngineFactRunDocument[]>()
      .exec();
    return Promise.all(
      runs.map(async (run) => ({
        ...run,
        spentSar: microsToSar(
          (await this.budget.spentForJob(run.runId)).spentMicros,
        ),
      })),
    );
  }

  /** Confirmed facts a family has not asked yet; null when nobody can tell. */
  async left(family: CanonicalFamily): Promise<number | null> {
    const mechanicKey = mechanicOf(family);
    const history = await this.historyOf(family, mechanicKey);
    if (!history || !mechanicKey) return null;
    const used = new Set(usedEntityIds(mechanicKey, history));
    const now = new Date();
    return (await this.factsOf(family)).filter(
      (fact) =>
        isAskable(fact, now) &&
        !used.has(familyBankEntityId(family.familyKey, fact.key)),
    ).length;
  }

  /** A family that is running low and whose sources are not finished. */
  async needsMore(family: CanonicalFamily): Promise<boolean> {
    const last = await this.runs
      .findOne(addressOf(family))
      .sort({ createdAt: -1 })
      .lean<EngineFactRunDocument & { createdAt: Date }>()
      .exec();
    const age = last ? Date.now() - new Date(last.createdAt).getTime() : null;
    // A recipe that searches by month has new searches when a month begins.
    const finished = family.factRecipe?.search?.discoverMonthly
      ? 31 * DAY_MS
      : SEARCH_AGAIN_MS;
    if (last && age! < (last.end === 'sources-finished' ? finished : DAY_MS))
      return false;
    const left = await this.left(family);
    return (
      left !== null &&
      left < FACT_TOPUP_BELOW &&
      !(await this.feed.earlyStop(family))
    );
  }

  private familyOf({ worldKey, scopeKey, familyKey }: FamilyAddress) {
    const family = this.contexts
      .resolveCanonicalFamiliesForScope({ worldKey, scopeKey })
      .families.find((one) => one.familyKey === familyKey);
    if (!family?.factRecipe)
      throw new BadRequestException({
        code: 'FAMILY_HAS_NO_RECIPE',
        message: `${worldKey}/${scopeKey}/${familyKey} has no search recipe`,
      });
    return family;
  }

  private assertCanPay(): void {
    const missing = this.extractor.missing();
    const refuse = (message: string) => {
      throw new BadRequestException({
        code: 'HARVEST_NOT_CONFIGURED',
        message,
      });
    };
    if (missing === 'provider') refuse('no model is configured to read pages');
    if (missing === 'price') refuse('the model that reads pages has no price');
    if (!this.searchKey()) refuse('no search key is configured');
    if (!this.pricing.has(SEARCH_PROVIDER, SEARCH_MODEL))
      refuse(
        `ENGINE_MODEL_PRICING has no "${SEARCH_PROVIDER}/${SEARCH_MODEL}" price`,
      );
  }

  private searchKey(): string | undefined {
    return this.config
      .get<string>(ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY)
      ?.trim();
  }

  private jobCapMicros(): number {
    const sar = Number(
      this.config.get<string>(ENGINE_HARVEST_JOB_CAP_SAR)?.trim() ||
        DEFAULT_HARVEST_JOB_CAP_SAR,
    );
    return sarToMicros(
      Number.isFinite(sar) && sar >= 0 ? sar : DEFAULT_HARVEST_JOB_CAP_SAR,
    );
  }

  /** One job a family at a time: the unique `runningKey` decides. */
  private async claim(runId: string, input: StartHarvest): Promise<void> {
    const runningKey = Object.values(addressOf(input)).join('/');
    const now = new Date();
    await this.runs
      .updateMany(
        { runningKey, aliveAt: { $lt: new Date(now.getTime() - DEAD_MS) } },
        {
          $set: { status: 'failed', end: 'interrupted', endedAt: now },
          $unset: { runningKey: '' },
        },
      )
      .exec();
    try {
      await this.runs.create({
        ...addressOf(input),
        runId,
        runningKey,
        startedBy: input.startedBy,
        target: input.target,
        year: input.year ?? null,
        rules: FACT_RULES,
        aliveAt: now,
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      throw new ConflictException({
        code: 'HARVEST_RUNNING',
        message: 'this family is already being collected for',
      });
    }
  }

  private async run(
    runId: string,
    family: CanonicalFamily,
    input: StartHarvest,
  ): Promise<void> {
    let end: FactRunEnd;
    let message: string | null = null;
    try {
      end =
        family.factRecipe!.kind === 'computed'
          ? await this.compute(runId, family)
          : await new HarvestRun(this.partsOf(runId, family, input)).collect();
    } catch (error) {
      end =
        error instanceof StopAskedError
          ? 'stopped'
          : error instanceof BudgetExceededError
            ? 'budget'
            : error instanceof SearchUnavailableError
              ? 'search-unavailable'
              : 'error';
      message =
        end === 'stopped'
          ? null
          : error instanceof Error
            ? error.message
            : String(error);
      this.logger.warn(
        `collection job ${runId} ended (${end}): ${message ?? 'by an admin'}`,
      );
    }
    await this.runs
      .updateOne(
        { runId },
        {
          $set: {
            status: end === 'error' ? 'failed' : 'done',
            end,
            error: message,
            endedAt: new Date(),
          },
          $unset: { runningKey: '' },
        },
      )
      .exec();
    await this.feed.refresh();
  }

  /** No search and no model: the numbers are the code's. */
  private async compute(
    runId: string,
    family: CanonicalFamily,
  ): Promise<FactRunEnd> {
    const known = new Set((await this.factsOf(family)).map(({ key }) => key));
    const fresh = computedFacts(family.factRecipe!, {
      ...addressOf(family),
      now: new Date(),
    }).filter(({ key }) => !known.has(key));
    if (fresh.length) await this.facts.insertMany(fresh);
    await this.count(runId, { confirmed: fresh.length });
    return 'sources-finished';
  }

  private async factsOf(address: FamilyAddress): Promise<EngineFact[]> {
    return this.facts.find(addressOf(address)).lean<EngineFact[]>().exec();
  }

  private async count(
    runId: string,
    counts: Record<string, number>,
    searched?: string,
  ): Promise<void> {
    await this.runs
      .updateOne(
        { runId },
        {
          $set: { counts, aliveAt: new Date() },
          ...(searched ? { $push: { searched } } : {}),
        },
      )
      .exec();
  }

  /** The Scope's questions of the family's challenge; null when not all are read. */
  private async historyOf(
    { worldKey, scopeKey }: FamilyAddress,
    mechanicKey: string | null,
  ): Promise<readonly HistoricalContentRecord[] | null> {
    if (!mechanicKey) return null;
    const scope = { worldKey, scopeKey };
    const session = this.screen.createSession(scope);
    const { status } = await this.screen.loadHistoricalScope(scope, session);
    return status === 'COMPLETE'
      ? session.historicalRecords.filter(
          ({ mechanicKeys }) => !isOtherChallenge(mechanicKey, mechanicKeys),
        )
      : null;
  }

  private partsOf(
    runId: string,
    family: CanonicalFamily,
    input: StartHarvest,
  ): HarvestParts {
    const spend = { runId, jobCapMicros: this.jobCapMicros() };
    return {
      family,
      recipe: family.factRecipe!,
      input,
      spend,
      extractor: this.extractor,
      search: (query, callKey) => this.search(query, spend, callKey),
      read: (url) => this.pages.tryRead(url),
      facts: () => this.factsOf(family),
      history: async () => {
        const history = await this.historyOf(family, mechanicOf(family));
        // Without it a published question could be collected again.
        if (!history)
          throw new Error('the Scope’s questions were not all read');
        return history;
      },
      searchedBefore: async () => {
        const runs = await this.runs
          .find({
            ...addressOf(family),
            // Older rules lost what their searches named.
            rules: FACT_RULES,
            createdAt: { $gt: new Date(Date.now() - SEARCH_AGAIN_MS) },
          })
          .lean<EngineFactRunDocument[]>()
          .exec();
        return new Set(runs.flatMap(({ searched }) => searched ?? []));
      },
      save: (fact) => this.save(fact),
      count: (counts, searched) => this.count(runId, counts, searched),
      unread: async (names, trail) => {
        await this.runs
          .updateOne(
            { runId },
            {
              $push: {
                unread: { $each: [{ names, trail }], $slice: -MAX_UNREAD },
              },
            },
          )
          .exec();
      },
      stopAsked: async () =>
        Boolean(await this.runs.exists({ runId, stopAsked: true })),
    };
  }

  private async save(fact: EngineFact): Promise<void> {
    const filter = { ...addressOf(fact), key: fact.key };
    const { matchedCount } = await this.facts
      // A fact stopped by hand while it was being read stays stopped.
      .updateOne({ ...filter, reason: { $ne: 'ADMIN' } }, { $set: fact })
      .exec();
    if (matchedCount || (await this.facts.exists(filter))) return;
    await this.facts.create(fact);
  }

  /** One search, from the store or paid for. */
  private async search(
    query: FactQuery,
    { runId, jobCapMicros }: HarvestSpend,
    callKey: string,
  ): Promise<FoundPage[]> {
    const search = {
      endpoint: 'search' as const,
      query: query.q,
      count: RESULTS,
      country: query.country,
      language: query.language,
    };
    const kept = await this.searches.find(search);
    if (kept) return foundOf(kept.results);
    const reservationId = `${runId}:${HARVEST_STAGE}:${callKey}`;
    await this.budget.reserve({
      reservationId,
      jobId: runId,
      stage: HARVEST_STAGE,
      provider: SEARCH_PROVIDER,
      model: SEARCH_MODEL,
      expected: { images: 1 },
      jobCapMicros,
    });
    try {
      const apiKey = this.searchKey()!;
      const { results } = await serperSearch(search, {
        apiKey,
        gate: serperGateFor(apiKey),
        cache: this.searches,
      });
      await this.budget.settle({ reservationId, imageCount: 1 });
      return foundOf(results);
    } catch (error) {
      // Nobody knows whether it was billed, so it is counted.
      await this.budget.settle({ reservationId, timedOut: true });
      throw error instanceof MediaDiscoveryError
        ? new SearchUnavailableError(error.message)
        : error;
    }
  }
}

/** A family has one challenge, and that is whose questions it repeats. */
const mechanicOf = ({ mechanicFit }: CanonicalFamily): string | null =>
  Object.entries(mechanicFit ?? {}).find(
    ([, fit]) => fit !== 'DO_NOT_FORCE',
  )?.[0] ?? null;

/** One result of each search in turn: every language gets a page read. */
const inTurns = <T>(lists: readonly T[][]): T[] =>
  Array.from({ length: Math.max(0, ...lists.map((one) => one.length)) })
    .flatMap((_, at) => lists.map((one) => one[at]))
    .filter((one) => one !== undefined);

const foundOf = (results: Record<string, unknown>): FoundPage[] =>
  (Array.isArray(results.organic) ? results.organic : []).flatMap(
    (row: Record<string, unknown> | null) =>
      typeof row?.link === 'string' && siteOf(row.link)
        ? [
            {
              url: realAddress(row.link),
              title: typeof row.title === 'string' ? row.title : '',
              snippet: typeof row.snippet === 'string' ? row.snippet : '',
            },
          ]
        : [],
  );

interface HarvestParts {
  family: CanonicalFamily;
  recipe: FactRecipe;
  input: StartHarvest;
  spend: HarvestSpend;
  extractor: Pick<FactExtractorService, 'subjects' | 'read'>;
  search(query: FactQuery, callKey: string): Promise<FoundPage[]>;
  read(url: string): ReturnType<SafePageReader['tryRead']>;
  facts(): Promise<EngineFact[]>;
  history(): Promise<readonly HistoricalContentRecord[]>;
  searchedBefore(): Promise<Set<string>>;
  save(fact: EngineFact): Promise<void>;
  count(counts: Record<string, number>, searched?: string): Promise<void>;
  unread(names: string[], trail: FactTrail): Promise<void>;
  stopAsked(): Promise<boolean>;
}

/** One job at work: search, read whole pages, prove, keep. */
class HarvestRun {
  private facts: EngineFact[] = [];
  private history: readonly HistoricalContentRecord[] = [];
  private readonly counts: Record<string, number> = {};
  private calls = 0;
  /** Things nothing could be read about in this job: not tried twice. */
  private readonly unreadNames: string[][] = [];

  constructor(private readonly parts: HarvestParts) {}

  async collect(): Promise<FactRunEnd> {
    const { parts } = this;
    this.facts = await parts.facts();
    this.history = await parts.history();

    // What is due for another look comes before anything new, unless its
    // question was already made.
    const now = new Date();
    const used = new Set(
      usedEntityIds(mechanicOf(parts.family) ?? '', this.history),
    );
    for (const fact of this.facts.filter(
      ({ key, recheckAt, reason }) =>
        recheckAt &&
        recheckAt <= now &&
        reason !== 'ADMIN' &&
        !used.has(familyBankEntityId(parts.family.familyKey, key)),
    )) {
      if (this.enough()) return 'target';
      await this.lookAt(subjectOf(fact), fact);
    }

    const before = await parts.searchedBefore();
    const searches = discoverySearches(parts.recipe, {
      year: parts.input.year,
      now,
    }).filter((query) => !before.has(JSON.stringify(query)));
    /** Searches whose subjects are still waiting. */
    const open = new Set<string>();
    let waiting: Candidate[] = [];
    const lookAtAll = async (subjects: readonly Candidate[]) => {
      for (const subject of subjects) {
        if (this.enough()) return false;
        await this.lookAt(subject);
      }
      return !this.enough();
    };
    // A search is made again by the next job until all it named was looked at.
    const close = async () => {
      for (const name of open)
        if (!waiting.some((one) => one.searches.includes(name))) {
          open.delete(name);
          await parts.count(this.counts, name);
        }
    };
    for (let at = 0; at < searches.length; at += ROUND) {
      const named: Candidate[] = [];
      for (const query of searches.slice(at, at + ROUND)) {
        await this.goOn();
        const subjects = await this.subjectsOf(query);
        // Not read is not finished.
        if (!subjects) continue;
        open.add(JSON.stringify(query));
        named.push(...subjects);
      }
      const { now: first, later } = pickSubjects(
        merged([...named, ...waiting]).filter((one) => !this.isSettled(one)),
      );
      waiting = later;
      const goOn = await lookAtAll(first);
      if (goOn) await close();
      else return 'target';
    }
    const last = merged(waiting);
    waiting = [];
    if (!(await lookAtAll(last))) return 'target';
    await close();
    return 'sources-finished';
  }

  /** Before anything that costs: an admin may have stopped the job. */
  private async goOn(): Promise<void> {
    if (await this.parts.stopAsked()) throw new StopAskedError();
  }

  /** Looked at before by any of its names, and no rule has changed since. */
  private isSettled(subject: FoundSubject): boolean {
    const names = namesOfCandidate(subject);
    const known = this.facts.find((fact) => isSameSubject(fact, names));
    return (
      (known !== undefined && !mayLookAgain(known)) ||
      this.unreadNames.some((own) =>
        isSameSubject({ names: own, aliases: [] }, names),
      )
    );
  }

  private enough(): boolean {
    return (this.counts.confirmed ?? 0) >= this.parts.input.target;
  }

  private callKey(what: string): string {
    this.calls += 1;
    return `${what}:${this.calls}`;
  }

  private async subjectsOf(query: FactQuery): Promise<Candidate[] | null> {
    const { recipe, extractor, spend } = this.parts;
    const found = readableFirst(
      await this.parts.search(query, this.callKey('discover')),
      recipe.sources,
    );
    if (!found.length) return [];
    const { pages } = await this.readSome(found, LIST_PAGES);
    const shown: ReadPage[] = [
      {
        url: 'search-results',
        title: '',
        text: found
          .map(({ title, snippet }) => `${title}. ${snippet}`)
          .join('\n'),
      },
      ...pages,
    ];
    const subjects = await extractor.subjects(
      recipe,
      shown,
      spend,
      this.callKey('subjects'),
    );
    if (!subjects) return null;
    // A name must stand on a page: the reader does not add its own.
    const written = (name: string) =>
      name !== '' &&
      shown.some((page) => holdsWords(`${page.title}\n${page.text}`, name));
    return subjects
      .map(({ arabic, english, kind = '' }) => {
        const names = {
          arabic: written(arabic) ? arabic : '',
          english: written(english) ? english : '',
        };
        return {
          ...names,
          kind,
          searches: [JSON.stringify(query)],
          ...placeOf(namesOfCandidate(names), found, pages),
        };
      })
      .filter(
        (one) =>
          namesOfCandidate(one).length > 0 && isWorthReading(one, recipe),
      );
  }

  /** One thing, from its name to a kept fact, confirmed or not. */
  private async lookAt(subject: FoundSubject, due?: EngineFact): Promise<void> {
    const { recipe, extractor, spend } = this.parts;
    const names = namesOfCandidate(subject);
    if (!due && this.isSettled(subject)) return;
    // One refused by older rules is looked at again, in its place.
    const old = due ?? this.facts.find((fact) => isSameSubject(fact, names));
    // Refused by its name alone, before a riyal is spent on it.
    if (isBanned(names)) return this.tally('BANNED_TOPIC');
    await this.goOn();

    const values = {
      name: searchName(names[0]),
      english: searchName(subject.english || names[0]),
      year: old?.year ? String(old.year) : '',
    };
    const social: FoundPage[] = [];
    const all = async (queries: readonly FactQuery[], what: string) => {
      const lists: FoundPage[][] = [];
      for (const query of queries)
        lists.push(
          await this.parts.search(fillQuery(query, values), this.callKey(what)),
        );
      const found = inTurns(lists);
      social.push(...found.filter(({ url }) => onSite(url, SOCIAL_SITES)));
      return readableFirst(found, recipe.sources);
    };
    const proof = await all(recipe.search!.confirm, 'confirm');
    const known = await all(recipe.search!.known, 'known');
    const forProof = await this.readSome(proof, PROOF_PAGES);
    const forKnown = await this.readSome(
      saudiFirst(known),
      KNOWN_PAGES,
      forProof.pages.map(({ url }) => url),
    );
    const pages = [...forProof.pages, ...forKnown.pages];
    const trail: FactTrail = {
      pages: [...forProof.tried, ...forKnown.tried],
      reading: null,
      social: social.length,
    };
    const reading = pages.length
      ? await extractor.read(
          recipe,
          subject,
          pages,
          spend,
          this.callKey('read'),
        )
      : null;
    if (!reading) {
      this.unreadNames.push(names);
      await this.parts.unread(names, trail);
      return this.tally('unread');
    }
    const now = new Date();
    const verdict = judgeFact({
      recipe,
      subject: names,
      reading,
      pages,
      found: known,
      results: [...proof, ...known],
      social,
      now,
    });
    const fact = this.factOf(verdict, names, now, old);
    if (!old || old.status !== 'confirmed') {
      const all = [...fact.names, ...fact.aliases];
      // Its pages may give the name another fact has.
      if (
        this.facts.some(
          (one) => one.key !== old?.key && isSameSubject(one, all),
        )
      ) {
        if (old)
          await this.keep({
            ...old,
            checkedAt: now,
            recheckAt: null,
            rules: FACT_RULES,
          });
        return this.tally('repeat');
      }
      if (fact.status === 'confirmed' && this.isAsked(fact, all)) {
        fact.status = 'stopped';
        fact.reason = 'ALREADY_ASKED';
        fact.recheckAt = null;
      }
    }
    if (fact.status !== 'confirmed')
      fact.trail = { ...trail, reading: shortened(reading) };
    await this.keep(fact);
    return this.tally(fact.reason ?? fact.status);
  }

  private async keep(fact: EngineFact): Promise<void> {
    await this.parts.save(fact);
    this.facts = [...this.facts.filter(({ key }) => key !== fact.key), fact];
  }

  private tally(what: string): Promise<void> {
    this.counts[what] = (this.counts[what] ?? 0) + 1;
    return this.parts.count(this.counts);
  }

  private factOf(
    verdict: FactVerdict,
    names: readonly string[],
    now: Date,
    old?: EngineFact,
  ): EngineFact {
    const { recipe, family } = this.parts;
    const name = verdict.name ?? names[0];
    const days = recipe.accept!.recheckDays;
    return {
      ...addressOf(family),
      key: old?.key ?? factKeyOf(family.familyKey, name),
      kind: recipe.kind,
      variant: verdict.variant ?? '',
      names: [name],
      aliases: [
        ...new Set([
          ...names,
          ...verdict.aliases,
          ...(old?.names ?? []),
          ...(old?.aliases ?? []),
        ]),
      ].filter((one) => factName(one) !== factName(name)),
      form: verdict.form,
      value: verdict.value,
      valueKey: verdict.valueKey,
      year: verdict.year,
      month: verdict.month,
      madeYear: verdict.madeYear,
      // Posts show that it reached us, not that everybody knows it.
      difficulty:
        verdict.saudi.filter(({ kind }) => kind !== 'saudi-social').length > 1
          ? 'easy'
          : 'medium',
      sources: verdict.sources,
      saudi: verdict.saudi,
      status: verdict.status,
      reason: verdict.reason,
      checkedAt: now,
      recheckAt:
        days && verdict.reason !== 'BANNED_TOPIC'
          ? new Date(now.getTime() + days * DAY_MS)
          : null,
      trail: null,
      rules: FACT_RULES,
    };
  }

  /** A question of this challenge that names it and has its answer. */
  private isAsked(
    { value, valueKey }: EngineFact,
    names: readonly string[],
  ): boolean {
    if (value === null || valueKey === null) return false;
    return this.history.some(({ draft }) => {
      const { prompt, answerPayload } = draft as {
        prompt?: { ar?: string };
        answerPayload?: {
          correctOptionId?: string;
          options?: Array<{ id?: string; label?: { ar?: string } }>;
        };
      };
      const answer = answerPayload?.options?.find(
        ({ id }) => id === answerPayload.correctOptionId,
      )?.label?.ar;
      return (
        Boolean(prompt?.ar && answer) &&
        names.some((name) => holdsWords(prompt!.ar!, name)) &&
        namesAnswer(answer!, { value: String(value), valueKey })
      );
    });
  }

  /** Up to `wanted` pages, one a site; a site that refuses is not asked again. */
  private async readSome(
    found: readonly FoundPage[],
    wanted: number,
    taken: readonly string[] = [],
  ): Promise<{ pages: ReadPage[]; tried: FactTrail['pages'] }> {
    // A world site and its part for Saudi Arabia say two different things.
    const placeOnSite = (url: string) =>
      `${siteOf(url)}${isSaudiSection(url) ? '/sa' : ''}`;
    const sites = new Set(taken.map(placeOnSite));
    const once = found.filter(({ url }) => {
      const site = placeOnSite(url);
      return !sites.has(site) && Boolean(sites.add(site));
    });
    const pages: ReadPage[] = [];
    const tried: FactTrail['pages'] = [];
    for (const { url } of once.slice(0, wanted + TRIES)) {
      if (pages.length === wanted) break;
      const answer = await this.parts.read(url);
      let result: string = 'read';
      if ('refused' in answer) result = answer.refused;
      // A redirect may lead to a site that is never read.
      else if (readableFirst([answer.page], this.parts.recipe.sources).length)
        pages.push(answer.page);
      else result = 'REFUSED_SITE';
      tried.push({ url: url.slice(0, TRAIL_CHARS), result });
    }
    return { pages, tried };
  }
}

/** What the reader answered, short enough to keep on the fact. */
function shortened({
  pages,
  ...rest
}: SubjectReading): Record<string, unknown> {
  const cut = (row: object) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        typeof value === 'string' ? value.slice(0, TRAIL_CHARS) : value,
      ]),
    );
  return { ...cut(rest), pages: pages.slice(0, 20).map(cut) };
}

const subjectOf = ({ names, aliases }: EngineFact): FoundSubject => {
  const all = [...names, ...aliases];
  return {
    arabic: all.find(isArabicName) ?? '',
    english: all.find((name) => !isArabicName(name)) ?? '',
  };
};

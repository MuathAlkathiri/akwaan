import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import type { TravelCallPayload } from '../../world-content/domain/world-content.types';
import type { CandidateMediaIntent } from '../domain/candidate-media-intent';
import {
  ENGINE_AI_PROVIDER,
  ENGINE_FACT_ASSESSMENT_MODEL,
  GENERATION_REQUEST_TIMEOUT_MS,
} from '../domain/content-engine.constants';
import type { TokenUsage } from '../domain/engine-pricing.service';
import type {
  ClaimVerificationResult,
  FactEvidenceState,
  FactVerificationResult,
} from '../domain/fact-verification.types';
import { TRAVEL_CALL_IMAGE_SLOT } from '../domain/media-requirements';
import {
  TRAVEL_CALL_PROMPT_AR,
  assembleTravelCallPlace,
  isReady,
  placeDrawOrder,
  placeEntityId,
  readPlaceRecords,
  TRAVEL_CALL_UNCHECKED,
  travelCallPlaceProblems,
  travelCallPlacesPath,
  type TravelCallPhoto,
  type TravelCallPlaceRecord,
  type TravelCallProblem,
} from '../domain/travel-call-places';
import {
  TRAVEL_CALL_CANDIDATE_SCHEMA,
  TRAVEL_CALL_SOURCE_CHECK_SCHEMA,
  refusedAdditions,
  travelCallRewritePrompt,
  travelCallSourceCheckPrompt,
  type TravelCallPlan,
} from '../domain/travel-call-writing';
import { WikipediaArticleReader } from '../infrastructure/wikipedia-article.reader';
import { EngineBudgetService } from './engine-budget.service';

const SOURCE_CHECK_OUTPUT_TOKENS = 3_000;
const CALL_TIMEOUT_MS = 120_000;

/** Why a Scope cannot give a batch of places, named for the job's failure. */
export class TravelCallPlaceUnavailableError extends Error {
  constructor(
    public readonly code:
      'TRAVEL_CALL_PLACES_EXHAUSTED' | 'TRAVEL_CALL_ARTICLE_UNAVAILABLE',
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'TravelCallPlaceUnavailableError';
  }
}

/** Kept on the candidate: where it came from and what was proved. */
export interface TravelCallPlaceStamp {
  scopeKey: string;
  placeKey: string;
  article: string;
  checkedAt: string;
  clues: Array<{ text: string; quote: string }>;
  /** Empty when every check passed. */
  problems: TravelCallProblem[];
}

export interface BuiltTravelCallPlace {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: {
    concept: string;
    mediaIntent: CandidateMediaIntent;
    travelCallPlace: TravelCallPlaceStamp;
  };
}

interface WriterSettings {
  model: string;
  provider: string;
  maxOutputTokens: (count: number) => number;
  omitTemperature?: boolean;
  temperature?: number;
  reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high' | null;
}

interface Written {
  plan: TravelCallPlan;
  raw: unknown;
  payload: TravelCallPayload;
  quotes: string[];
  problems: TravelCallProblem[];
}

/**
 * «رسالة من المسافر»: draws places from the Scope's checked list. A ready one
 * is used as the list wrote it. For any other the writer is given its Wikipedia
 * article, and nothing passes that the article does not say; one that fails is
 * written again once. After that the reason stays on it and the screen refuses
 * it.
 */
@Injectable()
export class TravelCallPlaceService {
  private readonly logger = new Logger(TravelCallPlaceService.name);
  private readonly cache = new Map<string, TravelCallPlaceRecord[]>();

  constructor(
    private readonly config: ConfigService,
    private readonly articles: WikipediaArticleReader,
    private readonly budget: EngineBudgetService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider | null,
  ) {}

  records(scopeKey: string): TravelCallPlaceRecord[] {
    const cached = this.cache.get(scopeKey);
    if (cached) return cached;
    const file = join(this.authoringRoot(), travelCallPlacesPath(scopeKey));
    let rows: TravelCallPlaceRecord[] = [];
    if (existsSync(file)) {
      try {
        rows = readPlaceRecords(JSON.parse(readFileSync(file, 'utf8')));
      } catch (error) {
        this.logger.warn(`${file} cannot be read: ${String(error)}`);
      }
    }
    this.cache.set(scopeKey, rows);
    return rows;
  }

  /** A different unused place per slot, or a named refusal before any spend. */
  async planBatch(input: {
    seed: string;
    scopeKey: string;
    count: number;
    usedEntityIds?: readonly string[];
    /** Refused in an earlier batch: drawn once the fresh ones are used. */
    triedEntityIds?: readonly string[];
  }): Promise<TravelCallPlan[]> {
    const open = placeDrawOrder(
      this.records(input.scopeKey),
      input.seed,
      input.usedEntityIds,
      input.triedEntityIds,
    );
    if (open.length < input.count) {
      throw new TravelCallPlaceUnavailableError(
        'TRAVEL_CALL_PLACES_EXHAUSTED',
        `${input.count} place(s) asked and ${open.length} unused left in ${travelCallPlacesPath(input.scopeKey)}`,
      );
    }
    const plans: TravelCallPlan[] = [];
    for (const record of open) {
      if (plans.length === input.count) break;
      if (isReady(record)) {
        plans.push({ record, article: null });
        continue;
      }
      const article = await this.articles.read(record.article);
      if (article) plans.push({ record, article });
    }
    if (plans.length < input.count) {
      throw new TravelCallPlaceUnavailableError(
        'TRAVEL_CALL_ARTICLE_UNAVAILABLE',
        `only ${plans.length} of ${input.count} place(s) have an article that could be read`,
      );
    }
    return plans;
  }

  /** The model's replies, checked, repaired once and made into candidates. */
  async write(input: {
    jobId: string;
    /** The generation reservation these calls belong to. */
    reservationKey: string;
    writer: WriterSettings;
    scopeKey: string;
    plans: readonly TravelCallPlan[];
    raws: readonly unknown[];
  }): Promise<BuiltTravelCallPlace[]> {
    const assemble = (plan: TravelCallPlan, raw: unknown): Written => {
      const written = assembleTravelCallPlace(plan.record, input.scopeKey, raw);
      return {
        plan,
        raw,
        ...written,
        problems: travelCallPlaceProblems({ ...plan, ...written }),
      };
    };
    const places = input.plans.map((plan, index) =>
      assemble(plan, input.raws[index]),
    );
    const written = places.filter(({ plan }) => plan.article);
    await this.checkSources(input, written, 'first');

    const failed = written.filter(
      ({ problems }) =>
        problems.length &&
        !problems.some(({ code }) => code === TRAVEL_CALL_UNCHECKED),
    );
    if (failed.length) {
      const again = await this.rewrite(input, failed);
      const rewritten = failed.flatMap((entry, index) =>
        again[index] === undefined ? [] : [{ entry, raw: again[index] }],
      );
      for (const { entry, raw } of rewritten)
        Object.assign(entry, assemble(entry.plan, raw));
      await this.checkSources(
        input,
        rewritten.map(({ entry }) => entry),
        'second',
      );
    }
    return places.map((entry) => this.candidate(entry, input.scopeKey));
  }

  /** The fact check of a place: its record and its article, already read. */
  verify(row: {
    draft?: unknown;
    authoring?: unknown;
  }): FactVerificationResult | null {
    const stamp = (
      row.authoring as { travelCallPlace?: TravelCallPlaceStamp } | null
    )?.travelCallPlace;
    if (!stamp?.placeKey) return null;
    const payload = (
      row.draft as { mechanicPayload?: Partial<TravelCallPayload> } | null
    )?.mechanicPayload;
    const record = this.records(stamp.scopeKey).find(
      (entry) => entry.key === stamp.placeKey,
    );
    const claim = (
      statement: string,
      state: FactEvidenceState,
      url: string,
      excerpt: string,
      reason: string,
    ): ClaimVerificationResult => ({
      claim: statement,
      state,
      attempts: 0,
      reason,
      evidence: [
        {
          sourceId: url,
          sourceName: new URL(url).hostname,
          url,
          excerpt,
          retrievedAt: stamp.checkedAt,
          relation:
            state === 'SUPPORTED'
              ? 'supports'
              : state === 'CONTRADICTED'
                ? 'contradicts'
                : 'mentions',
        },
      ],
    });
    // A country is right anywhere inside its borders, which its code names.
    const where = (
      place?: Partial<
        Pick<TravelCallPayload, 'answer' | 'countryIso3' | 'lat' | 'lng'>
      >,
    ) =>
      place?.answer === 'country'
        ? [place.countryIso3]
        : [place?.lat, place?.lng];
    const placed =
      record !== undefined &&
      payload?.answer === (record.answer ?? 'landmark') &&
      payload.countryIso3 === record.countryIso3 &&
      payload.lat === record.lat &&
      payload.lng === record.lng &&
      payload.placeName?.ar === record.nameAr &&
      payload.country?.ar === record.countryAr;
    const claims = [
      claim(
        `${payload?.placeName?.ar ?? stamp.placeKey}: ${[payload?.country?.ar ?? '', ...where(payload)].join('، ')}`,
        placed ? 'SUPPORTED' : 'CONTRADICTED',
        record?.positionSource ?? stamp.article,
        record ? `${record.nameEn}: ${where(record).join(', ')}` : 'no record',
        placed ? 'MATCHES_PLACES_LIST' : 'DIFFERS_FROM_PLACES_LIST',
      ),
      ...(payload?.clues ?? []).map((clue, index) => {
        const proof = stamp.clues[index];
        const proved = !stamp.problems.length && proof?.text === clue.ar;
        // A ready clue was read by whoever wrote the list, on its own page.
        const page = record?.clues?.[index]?.source;
        return claim(
          clue.ar,
          proved ? 'SUPPORTED' : 'UNSUPPORTED',
          page ?? stamp.article,
          proof?.quote || '—',
          !proved
            ? 'NOT_PROVED_BY_ARTICLE'
            : page
              ? 'QUOTED_IN_PLACES_LIST'
              : 'QUOTED_FROM_ARTICLE',
        );
      }),
    ];
    const state = (['CONTRADICTED', 'UNSUPPORTED'] as const).find((bad) =>
      claims.some((entry) => entry.state === bad),
    );
    return {
      state: state ?? 'SUPPORTED',
      claims,
      automaticAdvance: !state,
    };
  }

  private candidate(entry: Written, scopeKey: string): BuiltTravelCallPlace {
    const { record } = entry.plan;
    const photo: TravelCallPhoto = record.photo ?? record;
    const clues = entry.payload.clues.map((clue, index) => ({
      text: clue.ar,
      quote: entry.quotes[index] ?? '',
    }));
    return {
      draft: {
        prompt: { ar: TRAVEL_CALL_PROMPT_AR[record.answer ?? 'landmark'] },
        answerPayload: { mode: 'travel_call' },
        mechanicPayload: entry.payload,
        isReusableAcrossSessions: false,
        metadata: {
          entityId: placeEntityId(record.key),
          subject: record.nameAr,
        },
      },
      factualClaims: clues.map((clue) => clue.text).filter(Boolean),
      authoring: {
        concept: `${record.nameAr} (${record.nameEn})`,
        mediaIntent: {
          slotKey: TRAVEL_CALL_IMAGE_SLOT,
          subject: photo.nameEn,
          subjectAr: photo.nameAr,
          kind: 'place',
          ...(photo.mustShow ? { mustShow: photo.mustShow } : {}),
          // Its words are read for as answers are (`travelCallAnswers`): the
          // thing itself may be in the photo, only its written name may not.
          mustNotShow: photo.mustNotShow ? [photo.mustNotShow] : [],
          // Read out to players before the reveal, so it says nothing.
          altText: 'صورة المكان',
          placePhoto: true,
          placeArticle: photo.article,
        },
        travelCallPlace: {
          scopeKey,
          placeKey: record.key,
          article: record.article,
          checkedAt: new Date().toISOString(),
          clues,
          problems: entry.problems,
        },
      },
    };
  }

  /** Asks whether each quote says what its clue says; adds what it does not. */
  private async checkSources(
    input: { jobId: string; reservationKey: string },
    written: readonly Written[],
    round: 'first' | 'second',
  ): Promise<void> {
    const ready = written.filter((entry) => !entry.problems.length);
    if (!ready.length) return;
    const clues = ready.flatMap((entry) =>
      entry.payload.clues.map((clue, index) => ({
        entry,
        index,
        place: entry.plan.record.nameEn,
        text: clue.ar,
        quote: entry.quotes[index],
      })),
    );
    const model =
      this.config.get<string>(ENGINE_FACT_ASSESSMENT_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    const reply = model
      ? await this.ask({
          reservationId: `${input.reservationKey}:source-check:${round}`,
          jobId: input.jobId,
          stage: 'fact_assessment',
          provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
          model,
          prompt: travelCallSourceCheckPrompt(clues),
          schema: TRAVEL_CALL_SOURCE_CHECK_SCHEMA,
          maxOutputTokens: SOURCE_CHECK_OUTPUT_TOKENS,
          omitTemperature: true,
        })
      : null;
    const verdicts = (Array.isArray(reply?.clues) ? reply.clues : []) as Array<{
      index?: unknown;
      added?: unknown;
    }>;
    clues.forEach(({ entry, index }, position) => {
      const verdict = verdicts.find((row) => row?.index === position + 1);
      const refused = refusedAdditions(verdict?.added);
      if (refused?.length === 0) return;
      if (refused)
        entry.problems.push({
          code: 'TRAVEL_CALL_CLUE_NOT_IN_SOURCE',
          // The writer gets one more try, so it is told what to take out.
          detail: `clue ${index + 1}: take out ${refused
            .map(({ detail, kind }) => `«${detail}» (${kind})`)
            .join(', ')}: its quote does not say it`,
        });
      else if (
        !entry.problems.some(({ code }) => code === TRAVEL_CALL_UNCHECKED)
      )
        entry.problems.push({
          code: TRAVEL_CALL_UNCHECKED,
          detail: 'nobody could check the clues against the article',
        });
    });
  }

  private async rewrite(
    input: { jobId: string; reservationKey: string; writer: WriterSettings },
    failed: readonly Written[],
  ): Promise<unknown[]> {
    const { writer } = input;
    const reply = await this.ask({
      reservationId: `${input.reservationKey}:rewrite`,
      jobId: input.jobId,
      stage: 'generation',
      provider: writer.provider,
      model: writer.model,
      prompt: travelCallRewritePrompt(failed),
      schema: TRAVEL_CALL_CANDIDATE_SCHEMA,
      maxOutputTokens: writer.maxOutputTokens(failed.length),
      omitTemperature: writer.omitTemperature,
      temperature: writer.temperature,
      reasoningEffort: writer.reasoningEffort,
      timeoutMs: GENERATION_REQUEST_TIMEOUT_MS,
    });
    // By position, so a reply of another length answers nothing safely.
    return Array.isArray(reply?.candidates) &&
      reply.candidates.length === failed.length
      ? (reply.candidates as unknown[])
      : [];
  }

  /** One budgeted call, or null: a failure here never costs the batch. */
  private async ask(call: {
    reservationId: string;
    jobId: string;
    stage: string;
    provider: string;
    model: string;
    prompt: string;
    schema: unknown;
    maxOutputTokens: number;
    omitTemperature?: boolean;
    temperature?: number;
    reasoningEffort?: WriterSettings['reasoningEffort'];
    timeoutMs?: number;
  }): Promise<Record<string, unknown> | null> {
    if (!this.provider) return null;
    const { reservationId } = call;
    try {
      await this.budget.reserve({
        reservationId,
        jobId: call.jobId,
        stage: call.stage,
        provider: call.provider,
        model: call.model,
        expected: {
          promptTokens: Math.ceil(call.prompt.length / 2),
          maxOutputTokens: call.maxOutputTokens,
        },
      });
    } catch (error) {
      this.logger.warn(`${reservationId} not reserved: ${String(error)}`);
      return null;
    }
    let response: Awaited<ReturnType<AiProvider['generateText']>>;
    try {
      response = await this.provider.generateText({
        model: call.model,
        prompt: call.prompt,
        responseSchema: call.schema as Record<string, unknown>,
        omitTemperature: call.omitTemperature,
        ...(call.temperature !== undefined
          ? { temperature: call.temperature }
          : {}),
        reasoningEffort: call.reasoningEffort ?? null,
        maxOutputTokens: call.maxOutputTokens,
        timeoutMs: call.timeoutMs ?? CALL_TIMEOUT_MS,
      });
    } catch (error) {
      const failure = error as {
        definitelyNotBilled?: unknown;
        billableUsage?: TokenUsage;
      };
      this.logger.warn(`${reservationId} failed: ${String(error)}`);
      await this.budget
        .settle({
          reservationId,
          ...(failure?.definitelyNotBilled === true
            ? { providerRejected: true }
            : failure?.billableUsage
              ? { usage: failure.billableUsage }
              : { timedOut: true }),
        })
        .catch(() => undefined);
      return null;
    }
    await this.budget.settle({
      reservationId,
      usage: response.usage,
      ...(response.diagnostics
        ? { diagnostics: { ...response.diagnostics } }
        : {}),
    });
    try {
      const parsed = JSON.parse(response.text) as unknown;
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }

  private authoringRoot(): string {
    const configured = this.config.get<string>('ENGINE_AUTHORING_ROOT')?.trim();
    if (configured) return resolve(configured);
    let root = process.cwd();
    for (let i = 0; i < 6; i += 1) {
      if (existsSync(join(root, 'ai/.opencode/authoring-manifest.json'))) break;
      root = dirname(root);
    }
    return root;
  }
}

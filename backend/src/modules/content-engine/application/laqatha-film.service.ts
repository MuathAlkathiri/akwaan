import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  ENGINE_AI_PROVIDER,
  ENGINE_FACT_ASSESSMENT_MODEL,
  GENERATION_REQUEST_TIMEOUT_MS,
} from '../domain/content-engine.constants';
import type {
  ClaimVerificationResult,
  FactVerificationResult,
} from '../domain/fact-verification.types';
import {
  LAQATHA_CLUE_COUNT,
  LAQATHA_PROMPT_AR,
  LAQATHA_UNCHECKED,
  filmDrawOrder,
  filmEntityId,
  laqathaAcceptedAnswers,
  laqathaClueProblems,
  laqathaFilmsPath,
  laqathaPayload,
  readClues,
  readFilmRecords,
  spreadSeries,
  type LaqathaFilmRecord,
  type LaqathaProblem,
  type WrittenClue,
} from '../domain/laqatha-films';
import {
  LAQATHA_BLIND_CHECK_SCHEMA,
  LAQATHA_CANDIDATE_SCHEMA,
  LAQATHA_SOURCE_CHECK_SCHEMA,
  blindFindings,
  laqathaBlindCheckPrompt,
  laqathaRewritePrompt,
  laqathaSourceCheckPrompt,
  unsupportedParts,
} from '../domain/laqatha-writing';
import { askWithinBudget, type WriterSettings } from './budgeted-ask';
import { EngineBudgetService } from './engine-budget.service';

/**
 * What each of the two checks may write for a batch of `films`. The limit
 * bounds the model's thinking and its answer together: 3000 ran out on the ten
 * clues of two films with nothing written (job 6b395592c5a639725372ced6).
 * Reserved, quoted and sent from this one number, settled at actual usage.
 */
export const laqathaCheckOutputTokens = (films: number): number =>
  Math.min(4_000 + 4_000 * films, 32_000);
/** As long as the call that writes a batch: a check of many films is slow. */
const CHECK_TIMEOUT_MS = 280_000;

/** A Scope's list cannot give a batch of films, named for the job's failure. */
export class LaqathaFilmsExhaustedError extends Error {
  readonly code = 'LAQATHA_FILMS_EXHAUSTED';
  constructor(detail: string) {
    super(`LAQATHA_FILMS_EXHAUSTED: ${detail}`);
    this.name = 'LaqathaFilmsExhaustedError';
  }
}

/** Kept on the candidate: where it came from and what was proved. */
export interface LaqathaFilmStamp {
  scopeKey: string;
  filmKey: string;
  title: string;
  checkedAt: string;
  clues: Array<{ text: string; source: string; quote: string }>;
  /** What refuses the question. Empty when every check passed. */
  problems: LaqathaProblem[];
  /** What the blind player found weak: the reviewer reads it. */
  notes: LaqathaProblem[];
}

export interface BuiltLaqathaFilm {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: { concept: string; laqathaFilm: LaqathaFilmStamp };
}

interface Written {
  film: LaqathaFilmRecord;
  raw: unknown;
  clues: WrittenClue[];
  problems: LaqathaProblem[];
  notes: LaqathaProblem[];
}

interface CallContext {
  jobId: string;
  /** The generation reservation these calls belong to. */
  reservationKey: string;
  writer: WriterSettings;
}

/**
 * «القطها»: draws films from the Scope's checked list. The batch's model says
 * five of a film's scenes; then two cheap calls read them, one against the
 * scenes' own sources and one as a player who is not told the film. What they
 * find is written again once. After that a fault refuses the question, and a
 * weakness is shown to the reviewer.
 */
@Injectable()
export class LaqathaFilmService {
  private readonly logger = new Logger(LaqathaFilmService.name);
  private readonly cache = new Map<string, LaqathaFilmRecord[]>();

  constructor(
    private readonly config: ConfigService,
    private readonly budget: EngineBudgetService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider | null,
  ) {}

  records(scopeKey: string): LaqathaFilmRecord[] {
    const cached = this.cache.get(scopeKey);
    if (cached) return cached;
    const file = join(this.authoringRoot(), laqathaFilmsPath(scopeKey));
    let films: LaqathaFilmRecord[] = [];
    if (existsSync(file)) {
      try {
        films = readFilmRecords(JSON.parse(readFileSync(file, 'utf8')));
      } catch (error) {
        this.logger.warn(`${file} cannot be read: ${String(error)}`);
      }
    }
    this.cache.set(scopeKey, films);
    return films;
  }

  /** A different unused film per slot, or a named refusal before any spend. */
  planBatch(input: {
    seed: string;
    scopeKey: string;
    count: number;
    usedEntityIds?: readonly string[];
    /** Refused in an earlier batch: drawn once the fresh ones are used. */
    triedEntityIds?: readonly string[];
    /** Already in this batch, when one of its films is being replaced. */
    batchEntityIds?: readonly string[];
  }): LaqathaFilmRecord[] {
    const films = this.records(input.scopeKey);
    const open = filmDrawOrder(
      films,
      input.seed,
      input.usedEntityIds,
      input.triedEntityIds,
    );
    if (open.length < input.count) {
      throw new LaqathaFilmsExhaustedError(
        `${input.count} film(s) asked and ${open.length} unused left in ${laqathaFilmsPath(input.scopeKey)}`,
      );
    }
    return spreadSeries(
      open,
      input.count,
      films.filter(({ key }) =>
        input.batchEntityIds?.includes(filmEntityId(key)),
      ),
    );
  }

  /** The model's replies, checked, repaired once and made into candidates. */
  async write(
    input: CallContext & {
      scopeKey: string;
      films: readonly LaqathaFilmRecord[];
      raws: readonly unknown[];
    },
  ): Promise<BuiltLaqathaFilm[]> {
    const read = (film: LaqathaFilmRecord, raw: unknown): Written => {
      const clues = readClues(film, raw);
      return {
        film,
        raw,
        clues,
        problems: laqathaClueProblems(film, clues),
        notes: [],
      };
    };
    const written = input.films.map((film, index) =>
      read(film, input.raws[index]),
    );
    await this.check(input, written, 'first');

    const weak = written.filter(
      ({ problems, notes }) =>
        problems.length + notes.length > 0 &&
        !problems.some(({ code }) => code === LAQATHA_UNCHECKED),
    );
    if (weak.length) {
      const again = await this.rewrite(input, weak);
      const second = weak.flatMap((before, index) =>
        again[index] === undefined
          ? []
          : [{ before, after: read(before.film, again[index]) }],
      );
      await this.check(
        input,
        second.map(({ after }) => after),
        'second',
      );
      for (const { before, after } of second) {
        // A question that only had a weakness is never lost to its rewrite.
        const better = before.problems.length
          ? true
          : !after.problems.length && after.notes.length <= before.notes.length;
        if (better) Object.assign(before, after);
      }
    }
    return written.map((entry) => this.candidate(entry, input.scopeKey));
  }

  /**
   * The most a batch's own checks may cost: both rounds of the two checks and
   * the one rewrite between them. Quoted in place of the quality judge, which
   * never reads these questions.
   */
  checksEstimateMicros(input: {
    provider: string;
    writerModel: string;
    checkModel: string;
    films: readonly LaqathaFilmRecord[];
    writerOutputTokens: number;
  }): number {
    const films = input.films;
    if (!films.length) return 0;
    // Longer than any clue that passes, so the quote is never under the call.
    const clue = 'ك'.repeat(60);
    const scenes = films.flatMap((film) =>
      film.scenes.slice(0, LAQATHA_CLUE_COUNT).map((scene) => ({
        film: film.titleEn,
        text: clue,
        fact: scene.fact,
        quote: scene.quote,
      })),
    );
    const check = (prompt: string) =>
      this.budget.estimate({
        provider: input.provider,
        model: input.checkModel,
        callsExpected: 2,
        expected: {
          promptTokens: Math.ceil(prompt.length / 2),
          maxOutputTokens: laqathaCheckOutputTokens(films.length),
        },
      });
    const problems = Array.from({ length: LAQATHA_CLUE_COUNT }, () => ({
      code: '',
      detail: clue,
    }));
    const raw = { clues: problems };
    return (
      check(laqathaSourceCheckPrompt(scenes)) +
      check(
        laqathaBlindCheckPrompt(films.map(() => problems.map(() => clue))),
      ) +
      this.budget.estimate({
        provider: input.provider,
        model: input.writerModel,
        callsExpected: 1,
        expected: {
          promptTokens: Math.ceil(
            laqathaRewritePrompt(films.map((film) => ({ film, raw, problems })))
              .length / 2,
          ),
          maxOutputTokens: input.writerOutputTokens,
        },
      })
    );
  }

  /** The fact check of a film: its record and the checks already made. */
  verify(row: {
    draft?: unknown;
    authoring?: unknown;
  }): FactVerificationResult | null {
    const stamp = (row.authoring as { laqathaFilm?: LaqathaFilmStamp } | null)
      ?.laqathaFilm;
    if (!stamp?.filmKey) return null;
    const draft = row.draft as {
      answerPayload?: { acceptedAnswers?: unknown };
      mechanicPayload?: { clues?: Array<{ text?: { ar?: string } }> };
    } | null;
    const film = this.records(stamp.scopeKey).find(
      (entry) => entry.key === stamp.filmKey,
    );
    const claim = (
      statement: string,
      state: 'SUPPORTED' | 'UNSUPPORTED' | 'CONTRADICTED',
      url: string,
      excerpt: string,
      reason: string,
    ): ClaimVerificationResult => ({
      claim: statement,
      state,
      attempts: 0,
      reason,
      evidence: url
        ? [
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
          ]
        : [],
    });
    const answers = draft?.answerPayload?.acceptedAnswers;
    const named =
      film !== undefined &&
      Array.isArray(answers) &&
      answers[0] === film.titleEn;
    const clues = draft?.mechanicPayload?.clues ?? [];
    const claims = [
      claim(
        stamp.title,
        named ? 'SUPPORTED' : 'CONTRADICTED',
        film?.article ?? '',
        film?.titleEn ?? 'no record',
        named ? 'MATCHES_FILMS_LIST' : 'DIFFERS_FROM_FILMS_LIST',
      ),
      ...clues.map((clue, index) => {
        const proof = stamp.clues[index];
        const said = clue?.text?.ar ?? '';
        const proved = !stamp.problems.length && proof?.text === said;
        return claim(
          said,
          proved ? 'SUPPORTED' : 'UNSUPPORTED',
          proof?.source ?? '',
          proof?.quote || '—',
          proved ? 'QUOTED_IN_FILMS_LIST' : 'NOT_PROVED_BY_SOURCE',
        );
      }),
    ];
    const state = (['CONTRADICTED', 'UNSUPPORTED'] as const).find((bad) =>
      claims.some((entry) => entry.state === bad),
    );
    return { state: state ?? 'SUPPORTED', claims, automaticAdvance: !state };
  }

  private candidate(entry: Written, scopeKey: string): BuiltLaqathaFilm {
    const { film } = entry;
    return {
      draft: {
        prompt: { ar: LAQATHA_PROMPT_AR },
        answerPayload: {
          mode: 'match',
          acceptedAnswers: laqathaAcceptedAnswers(film),
        },
        mechanicPayload: laqathaPayload(entry.clues),
        isReusableAcrossSessions: false,
        metadata: { entityId: filmEntityId(film.key), subject: film.titleEn },
      },
      factualClaims: entry.clues.map((clue) => clue.text).filter(Boolean),
      authoring: {
        concept: `${film.titleEn} (${film.titleAr})`,
        laqathaFilm: {
          scopeKey,
          filmKey: film.key,
          title: film.titleEn,
          checkedAt: new Date().toISOString(),
          clues: entry.clues.map(({ text, scene }) => ({
            text,
            source: scene?.source ?? '',
            quote: scene?.quote ?? '',
          })),
          problems: entry.problems,
          notes: entry.notes,
        },
      },
    };
  }

  /** Both checks of every film the code has nothing against. */
  private async check(
    input: CallContext,
    written: readonly Written[],
    round: 'first' | 'second',
  ): Promise<void> {
    const ready = written.filter((entry) => !entry.problems.length);
    if (!ready.length) return;
    const clues = ready.flatMap((entry) =>
      entry.clues.map(({ text, scene }, index) => ({
        entry,
        index,
        film: entry.film.titleEn,
        text,
        fact: scene!.fact,
        quote: scene!.quote,
      })),
    );
    const [sources, blind] = await Promise.all([
      this.askChecker(
        input,
        `source-check:${round}`,
        laqathaSourceCheckPrompt(clues),
        LAQATHA_SOURCE_CHECK_SCHEMA,
        ready.length,
      ),
      this.askChecker(
        input,
        `blind-check:${round}`,
        laqathaBlindCheckPrompt(
          ready.map((entry) => entry.clues.map(({ text }) => text)),
        ),
        LAQATHA_BLIND_CHECK_SCHEMA,
        ready.length,
      ),
    ]);
    const unanswered = new Set<Written>();
    const rowsOf = (value: unknown) =>
      (Array.isArray(value) ? value : []) as Array<Record<string, unknown>>;
    clues.forEach(({ entry, index }, position) => {
      const verdict = rowsOf(sources?.clues).find(
        (row) => row?.index === position + 1,
      );
      const added = unsupportedParts(verdict?.added);
      if (!added) unanswered.add(entry);
      else if (added.length)
        entry.problems.push({
          code: 'LAQATHA_CLUE_NOT_IN_SOURCE',
          detail: `clue ${index + 1}: take out ${added.join(', ')}: its scene does not say it`,
        });
    });
    ready.forEach((entry, position) => {
      const found = blindFindings(
        entry.film,
        rowsOf(blind?.questions).find((row) => row?.index === position + 1),
      );
      if (!found) unanswered.add(entry);
      entry.problems.push(...(found?.blocking ?? []));
      entry.notes.push(...(found?.notes ?? []));
    });
    for (const entry of unanswered)
      entry.problems.push({
        code: LAQATHA_UNCHECKED,
        detail: 'the clues could not be checked',
      });
  }

  private askChecker(
    input: CallContext,
    name: string,
    prompt: string,
    schema: unknown,
    films: number,
  ): Promise<Record<string, unknown> | null> {
    const model =
      this.config.get<string>(ENGINE_FACT_ASSESSMENT_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim();
    if (!model) return Promise.resolve(null);
    return this.ask({
      reservationId: `${input.reservationKey}:${name}`,
      jobId: input.jobId,
      stage: 'fact_assessment',
      provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
      model,
      prompt,
      schema,
      maxOutputTokens: laqathaCheckOutputTokens(films),
      timeoutMs: CHECK_TIMEOUT_MS,
      omitTemperature: true,
    });
  }

  private async rewrite(
    input: CallContext,
    weak: readonly Written[],
  ): Promise<unknown[]> {
    const { writer } = input;
    const reply = await this.ask({
      reservationId: `${input.reservationKey}:rewrite`,
      jobId: input.jobId,
      stage: 'generation',
      provider: writer.provider,
      model: writer.model,
      prompt: laqathaRewritePrompt(
        weak.map(({ film, raw, problems, notes }) => ({
          film,
          raw,
          problems: [...problems, ...notes],
        })),
      ),
      schema: LAQATHA_CANDIDATE_SCHEMA,
      maxOutputTokens: writer.maxOutputTokens(weak.length),
      omitTemperature: writer.omitTemperature,
      temperature: writer.temperature,
      reasoningEffort: writer.reasoningEffort,
      timeoutMs: GENERATION_REQUEST_TIMEOUT_MS,
    });
    // By position, so a reply of another length answers nothing safely.
    return Array.isArray(reply?.candidates) &&
      reply.candidates.length === weak.length
      ? (reply.candidates as unknown[])
      : [];
  }

  private ask(call: Parameters<typeof askWithinBudget>[1]) {
    return askWithinBudget(
      { provider: this.provider, budget: this.budget, logger: this.logger },
      call,
    );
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

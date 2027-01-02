import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  ENGINE_AI_PROVIDER,
  ENGINE_FACT_ASSESSMENT_MODEL,
} from '../domain/content-engine.constants';
import type {
  FactQuestion,
  RetrievedFactEvidence,
} from '../domain/fact-verification.types';
import {
  isTypicalWeightClaim,
  statesNearWeight,
} from '../domain/typical-weight';
import type { TokenUsage } from '../domain/engine-pricing.service';
import { EngineBudgetService } from './engine-budget.service';

/**
 * A claim and up to five excerpts of a few hundred characters each. Measured
 * on the 22 assessments of staging job 6b12f977a5c86bd1e5052ac3's claims:
 * 2490-3224 prompt tokens. The question, the dates and the three questions
 * about them added 2026-12-29 are up to 700 more.
 */
export const ASSESSMENT_PROMPT_TOKENS = 4_300;
/**
 * `max_tokens` bounds a reasoning model's thinking and its answer together.
 * At 1500, claude-haiku-5.5 on those 22 assessments used 207-1258 output
 * tokens, and one ran into the ceiling. About twice the largest that
 * finished. Reserved and sent from this one number, settled at actual usage.
 */
export const ASSESSMENT_MAX_OUTPUT_TOKENS = 3_000;

/** Read by every assessment, so it comes first and is cached. */
const ASSESSMENT_RULES = [
  'You check one factual claim for a quiz question against sources a web search returned. Use ONLY the text of the sources below, never what you know yourself.',
  'In "claimTitle", copy the exact words of the CLAIM that name the specific game, edition or title it puts the subject in (for example "Call of Duty: Modern Warfare 2"), character for character; an empty string when the claim names no title.',
  'A claim that names a title is supported only by a source that names THAT title. Titles of the same series are different games: "Modern Warfare 2" is not "Modern Warfare" (2019), "Call of Duty 4: Modern Warfare", "Modern Warfare 3" or Warzone; "Black Ops" is not "Black Ops II". A source that ties the subject only to "Modern Warfare" in general, or to another title of the series, does NOT support.',
  'For every source, give its number in "index" and one "relation":',
  '- "supports": the quoted words themselves state the claim. When the claim names a game, an edition, a year or what kind of thing the subject is (perk, killstreak, equipment, weapon, map, character…), the quote — or the source\'s title — must state that too. A source about the same name in another game of the series, a description of what it does without the game the claim puts it in, or an opinion, does NOT support.',
  '- "contradicts": the quoted words cannot be true together with the claim: they call the subject a different kind of thing ("a piece of equipment" for a claimed perk; "a Scorestreak" for a claimed perk); they give a different value, date or holder; or they give the COMPLETE list of games the subject appears in ("featured in A and B", "exclusive to A") and the claimed game is not on it. Saying the subject is in one game ("is a killstreak in Black Ops") does NOT contradict that it is also in another; a page about one game ("in Black Ops Cold War") says nothing about the others.',
  '- "mentions": anything else — the source is about something else, is a question or opinion, or neither states nor rules out the claim. When unsure, "mentions".',
  'A claim that something NEVER happened, or was never made or sold, is supported only by a source that says so outright; a source that lists other things "mentions".',
  'Set "claimChanges" to true when the claim gives a value that whoever runs the thing can change and that is meant as it is now: an app limit, a price, a population, a current record or holder. False for a dated or past event, a value "at launch" or "in 2009", a size, a law of nature.',
  'Set "claimIsSide" to true only when a QUESTION is given and its wording and its right answer would both stay correct if the claim were false: the year a program closed, when the question only asks for the program\'s name. When the question states the claim\'s year, number or event, or the answer rests on it, or no question is given, or you are unsure: false.',
  'For every source set "official" to true only when the page belongs to whoever sets or keeps the fact: the company\'s own site or help centre, the standards body, the space agency, the auction house for its own sale. A wiki, news site, blog, forum, shop or question site is false.',
  'In "quote", copy the exact words from that source that decide it, character for character (under 200 characters). For "mentions" give an empty string.',
].join('\n');
/** Its tokens, rounded up, for the reservation. */
export const ASSESSMENT_RULES_TOKENS = 1_400;

/** Said after the claim, for the one claim whose value is approximate. */
const TYPICAL_WEIGHT_RULE =
  'The CLAIM gives ONE rounded, typical adult weight of an animal whose weight varies. A source whose adult range includes it, or whose average is within about a quarter of it, "supports" it. "contradicts" only when the adult weight the source gives is clearly far from it. The weight of a newborn, a record, or a subspecies is "mentions".';

const ASSESSMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['claimTitle', 'claimChanges', 'claimIsSide', 'sources'],
  properties: {
    claimTitle: { type: 'string' },
    claimChanges: { type: 'boolean' },
    claimIsSide: { type: 'boolean' },
    sources: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['index', 'relation', 'official', 'quote'],
        properties: {
          index: { type: 'integer' },
          relation: {
            type: 'string',
            enum: ['supports', 'contradicts', 'mentions'],
          },
          official: { type: 'boolean' },
          quote: { type: 'string' },
        },
      },
    },
  },
} as const;

export interface FactAssessmentInput {
  jobId: string;
  /** Unique per assessment within the job; names the ledger entry. */
  reservationKey: string;
  claim: string;
  evidence: RetrievedFactEvidence[];
  /** Without it no claim can be called a side detail. */
  question?: FactQuestion;
  /** Ledger ids of reads an earlier run of this job already sent. */
  startedReads?: ReadonlySet<string>;
}

/**
 * Reads retrieved sources against one claim and says, for each, whether it
 * supports the claim, contradicts it, or only mentions it.
 *
 * This is the assessor the retriever's `assess()` seam was left for: a model
 * reading the *retrieved* text, never inventing a source. Staging job
 * 6b12f977a5c86bd1e5052ac3 sent to review "Stealth Chopper is a killstreak in
 * Modern Warfare 2" (it is Black Ops II), "The Ballistic Knife is … in Modern
 * Warfare 2" (Black Ops) and "Tactical Insertion is a perk" (equipment); every
 * source a search returns for them says so, and nothing read it.
 *
 * Fails closed in one direction only. A relation stands only with a quote that
 * is really in that source's excerpt; anything the model did not ground, and
 * any call that fails, stays `mentions`, which can never advance a claim.
 *
 * A claim that puts its subject in one game is supported only by a source
 * that names that game. Staging job 6b130eeea5c86bd1e505db0b passed
 * "Dragunov is a sniper rifle in Call of Duty: Modern Warfare 2" on pages
 * about Modern Warfare (2019), Call of Duty 4 and Modern Warfare 3 — the
 * Dragunov is in neither Modern Warfare 2. The model names the title the
 * claim gives; a `supports` stands only where the quote or the page's own
 * title names that title, and a sibling of the series does not.
 */
@Injectable()
export class FactEvidenceAssessorService {
  constructor(
    private readonly budget: EngineBudgetService,
    private readonly config: ConfigService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider | null,
  ) {}

  private model(): string | undefined {
    return (
      this.config.get<string>(ENGINE_FACT_ASSESSMENT_MODEL)?.trim() ||
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim() ||
      undefined
    );
  }

  isAvailable(): boolean {
    return Boolean(this.provider) && Boolean(this.model());
  }

  async assess(input: FactAssessmentInput): Promise<RetrievedFactEvidence[]> {
    const model = this.model();
    if (!this.provider || !model || !input.evidence.length) {
      return input.evidence;
    }
    const reservationId = `${input.jobId}:fact-assessment:${input.reservationKey}`;
    // Sent by a run that stopped before its answer was stored: it may have
    // been paid for, so it is not sent again. The sources stay unread, and
    // the claim's next search has a read of its own.
    if (input.startedReads?.has(reservationId)) return input.evidence;
    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'fact_assessment',
        provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
        model,
        expected: {
          promptTokens: ASSESSMENT_PROMPT_TOKENS,
          cacheablePromptTokens: ASSESSMENT_RULES_TOKENS,
          maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
        },
      });
    } catch {
      // Out of budget, or no price for the model: nobody reads.
      return input.evidence;
    }

    let response: Awaited<ReturnType<AiProvider['generateText']>>;
    try {
      response = await this.provider.generateText({
        model,
        prompt: this.prompt(input),
        cacheablePrefixLengths: [ASSESSMENT_RULES.length],
        responseSchema: ASSESSMENT_SCHEMA as unknown as Record<string, unknown>,
        omitTemperature: true,
        reasoningEffort: null,
        maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
        timeoutMs: 30_000,
      });
      await this.budget.settle({
        reservationId,
        usage: response.usage,
        ...(response.diagnostics
          ? { diagnostics: { ...response.diagnostics } }
          : {}),
      });
    } catch (error) {
      const failure = error as {
        definitelyNotBilled?: unknown;
        billableUsage?: TokenUsage;
      };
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
      return input.evidence;
    }
    // Cut off at the ceiling: a fragment is no reading, even where it parses.
    if (response.diagnostics?.finishReason === 'length') return input.evidence;
    return this.apply(
      input.evidence,
      response.text,
      input.claim,
      typicalWeightOf(input),
    );
  }

  /** The model's verdicts, kept only where its quote is in the excerpt. */
  apply(
    evidence: RetrievedFactEvidence[],
    raw: string,
    claim?: string,
    typicalWeightKg?: number,
  ): RetrievedFactEvidence[] {
    let verdicts: Array<{
      index?: unknown;
      relation?: unknown;
      quote?: unknown;
      official?: unknown;
    }>;
    let said: Pick<RetrievedFactEvidence, 'claimChanges' | 'claimIsSide'>;
    let title: string | null | undefined;
    try {
      const parsed = JSON.parse(raw) as {
        sources?: unknown;
        claimTitle?: unknown;
        claimChanges?: unknown;
        claimIsSide?: unknown;
      };
      said = {
        ...(parsed?.claimChanges === true ? { claimChanges: true } : {}),
        ...(parsed?.claimIsSide === true ? { claimIsSide: true } : {}),
      };
      verdicts = Array.isArray(parsed?.sources)
        ? (parsed.sources as typeof verdicts)
        : [];
      title = claimTitleOf(parsed?.claimTitle, claim);
    } catch {
      return evidence;
    }
    return evidence.map((found, index) => {
      const verdict = verdicts.find((entry) => entry?.index === index + 1);
      const row = {
        ...found,
        ...said,
        ...(verdict?.official === true ? { official: true } : {}),
      };
      const relation = verdict?.relation;
      if (relation !== 'supports' && relation !== 'contradicts') {
        return { ...row, relation: 'mentions' };
      }
      const quote = typeof verdict?.quote === 'string' ? verdict.quote : '';
      if (!grounded(quote, row)) return { ...row, relation: 'mentions' };
      // Called a contradiction on words that agree with the weight.
      if (
        relation === 'contradicts' &&
        typicalWeightKg !== undefined &&
        statesNearWeight(quote, typicalWeightKg)
      )
        return { ...row, relation: 'mentions' };
      // A title the model named but that is not in the claim is no reading
      // of the claim: nothing it called support stands.
      if (
        relation === 'supports' &&
        (title === undefined ||
          (title && !namesTitle(`${row.sourceName} ${quote}`, title)))
      ) {
        return { ...row, relation: 'mentions' };
      }
      return { ...row, relation };
    });
  }

  private prompt(input: FactAssessmentInput): string {
    const sources = input.evidence
      .map(
        (row, index) =>
          `[${index + 1}] ${row.sourceName} (${row.url})${row.publishedAt ? ` — ${row.publishedAt}` : ''}\n${row.excerpt}`,
      )
      .join('\n\n');
    return [
      ASSESSMENT_RULES,
      `CLAIM: ${input.claim}`,
      ...(typicalWeightOf(input) === undefined ? [] : [TYPICAL_WEIGHT_RULE]),
      ...(input.question
        ? [
            `QUESTION: ${input.question.prompt}`,
            `RIGHT ANSWER: ${input.question.answers.join(' / ')}`,
          ]
        : []),
      'SOURCES:',
      sources,
    ].join('\n');
  }
}

const typicalWeightOf = (
  input: Pick<FactAssessmentInput, 'claim' | 'question'>,
): number | undefined =>
  isTypicalWeightClaim(input.claim)
    ? input.question?.typicalWeightKg
    : undefined;

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** A quote of at least a few words that appears in the source's own text. */
function grounded(quote: string, row: RetrievedFactEvidence): boolean {
  const wanted = normalize(quote);
  if (wanted.split(' ').filter(Boolean).length < 3) return false;
  return normalize(`${row.sourceName} ${row.excerpt}`).includes(wanted);
}

/**
 * The title the model says the claim names: `null` for none, `undefined` for
 * a title that is not in the claim (no reading of this claim at all).
 */
function claimTitleOf(
  value: unknown,
  claim: string | undefined,
): string | null | undefined {
  const title = typeof value === 'string' ? value.trim() : '';
  if (!normalize(title)) return null;
  if (claim !== undefined && !normalize(claim).includes(normalize(title))) {
    return undefined;
  }
  return title;
}

const ROMAN: Record<string, string> = {
  ii: '2',
  iii: '3',
  iv: '4',
  v: '5',
  vi: '6',
  vii: '7',
  viii: '8',
  ix: '9',
  x: '10',
};

/** Words of a title or a text, with sequel numerals written one way. */
function titleTokens(value: string): string[] {
  return normalize(value.replace(/\(\s*\d{4}\s*\)/g, ' '))
    .split(' ')
    .filter((token) => token && token !== 's')
    .map((token) => {
      if (ROMAN[token]) return ROMAN[token];
      // "MWII", "BOIII": an acronym with a Roman sequel numeral.
      const glued = /^([a-z]{2,5})(iii|ii|iv)$/.exec(token);
      return glued ? `${glued[1]}${ROMAN[glued[2]]}` : token;
    });
}

/** A sequel number: what tells "Modern Warfare" from "Modern Warfare 2". */
const isSequel = (token: string | undefined) =>
  token !== undefined && /^\d{1,2}$/.test(token);

const isWord = (token: string) => /^[a-z]+$/.test(token);

/** "modern warfare 2" -> "mw2"; null for a form that makes no acronym. */
function acronymOf(form: string[]): string | null {
  const last = form[form.length - 1];
  const words = isSequel(last) ? form.slice(0, -1) : form;
  if (words.length < 2 || !words.every(isWord)) return null;
  return words.map((word) => word[0]).join('') + (isSequel(last) ? last : '');
}

/**
 * The ways a source may name a title: in full; by its subtitle ("Modern
 * Warfare 2" for "Call of Duty: Modern Warfare 2"), unless the series part
 * carries the number that tells it apart ("Call of Duty 4: Modern Warfare");
 * and by acronym ("MW2").
 */
function titleForms(title: string): string[][] {
  const full = titleTokens(title);
  const forms: string[][] = [full];
  const separator = Math.max(title.lastIndexOf(':'), title.lastIndexOf(' - '));
  if (separator > 0) {
    const prefix = titleTokens(title.slice(0, separator));
    const subtitle = titleTokens(title.slice(separator + 1));
    if (prefix.some(isSequel)) forms.push(prefix);
    else if (subtitle.length) forms.push(subtitle);
  }
  for (const form of [...forms]) {
    const acronym = acronymOf(form);
    if (!acronym) continue;
    forms.push([acronym]);
    // "GTA V": the initials and the number as two words.
    const last = form[form.length - 1];
    if (isSequel(last)) forms.push([acronym.slice(0, -last.length), last]);
  }
  return forms;
}

/**
 * Whether the text names this title, and not a sibling of its series: the
 * words must stand on their own, with no sequel number before or after them —
 * "Modern Warfare" in "Modern Warfare 3" or "Call of Duty 4: Modern Warfare"
 * is another game.
 */
export function namesTitle(text: string, title: string): boolean {
  const tokens = titleTokens(text);
  const bounded = (start: number, end: number) =>
    !isSequel(tokens[start - 1]) && !isSequel(tokens[end]);
  for (const form of titleForms(title)) {
    for (let i = 0; i + form.length <= tokens.length; i += 1) {
      if (
        form.every((token, k) => tokens[i + k] === token) &&
        bounded(i, i + form.length)
      ) {
        return true;
      }
    }
  }
  // A title given as an acronym ("MW2") is named by its words, too.
  const acronym = /^[a-z]{2,5}\d{0,2}$/.test(titleTokens(title).join(''))
    ? titleTokens(title).join('')
    : null;
  if (acronym && titleTokens(title).length === 1) {
    for (let i = 0; i < tokens.length; i += 1) {
      for (let k = 2; k <= 5 && i + k <= tokens.length; k += 1) {
        const words = tokens.slice(i, i + k);
        if (!words.every(isWord)) break;
        const next = tokens[i + k];
        const end = isSequel(next) ? i + k + 1 : i + k;
        if (acronymOf(tokens.slice(i, end)) === acronym && bounded(i, end)) {
          return true;
        }
      }
    }
  }
  return false;
}

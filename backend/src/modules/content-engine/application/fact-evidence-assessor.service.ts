import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  ENGINE_AI_PROVIDER,
  ENGINE_FACT_ASSESSMENT_MODEL,
} from '../domain/content-engine.constants';
import { RetrievedFactEvidence } from '../domain/fact-verification.types';
import { EngineBudgetService } from './engine-budget.service';

/**
 * A claim and up to five excerpts of a few hundred characters each. Measured
 * on the 22 assessments of staging job 6b12f977a5c86bd1e5052ac3's claims:
 * 2490-3224 prompt tokens.
 */
export const ASSESSMENT_PROMPT_TOKENS = 3_500;
/**
 * `max_tokens` bounds a reasoning model's thinking and its answer together.
 * At 1500, claude-haiku-5.5 on those 22 assessments used 207-1258 output
 * tokens, and one ran into the ceiling. About twice the largest that
 * finished. Reserved and sent from this one number, settled at actual usage.
 */
export const ASSESSMENT_MAX_OUTPUT_TOKENS = 3_000;

const ASSESSMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['sources'],
  properties: {
    sources: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['index', 'relation', 'quote'],
        properties: {
          index: { type: 'integer' },
          relation: {
            type: 'string',
            enum: ['supports', 'contradicts', 'mentions'],
          },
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
    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: 'fact_assessment',
        provider: this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake',
        model,
        expected: {
          promptTokens: ASSESSMENT_PROMPT_TOKENS,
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
        billableUsage?: { promptTokens: number; completionTokens: number };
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
    return this.apply(input.evidence, response.text);
  }

  /** The model's verdicts, kept only where its quote is in the excerpt. */
  apply(
    evidence: RetrievedFactEvidence[],
    raw: string,
  ): RetrievedFactEvidence[] {
    let verdicts: Array<{
      index?: unknown;
      relation?: unknown;
      quote?: unknown;
    }>;
    try {
      const parsed = JSON.parse(raw) as { sources?: unknown };
      verdicts = Array.isArray(parsed?.sources)
        ? (parsed.sources as typeof verdicts)
        : [];
    } catch {
      return evidence;
    }
    return evidence.map((row, index) => {
      const verdict = verdicts.find((entry) => entry?.index === index + 1);
      const relation = verdict?.relation;
      if (relation !== 'supports' && relation !== 'contradicts') {
        return { ...row, relation: 'mentions' };
      }
      const quote = typeof verdict?.quote === 'string' ? verdict.quote : '';
      return grounded(quote, row)
        ? { ...row, relation }
        : { ...row, relation: 'mentions' };
    });
  }

  private prompt(input: FactAssessmentInput): string {
    const sources = input.evidence
      .map(
        (row, index) =>
          `[${index + 1}] ${row.sourceName} (${row.url})\n${row.excerpt}`,
      )
      .join('\n\n');
    return [
      'You check one factual claim for a quiz question against sources a web search returned. Use ONLY the text of the sources below, never what you know yourself.',
      `CLAIM: ${input.claim}`,
      'For every source, give its number in "index" and one "relation":',
      '- "supports": the quoted words themselves state the claim. When the claim names a game, an edition, a year or what kind of thing the subject is (perk, killstreak, equipment, weapon, map, character…), the quote — or the source\'s title — must state that too. A source about the same name in another game of the series, a description of what it does without the game the claim puts it in, or an opinion, does NOT support.',
      '- "contradicts": the quoted words cannot be true together with the claim: they call the subject a different kind of thing ("a piece of equipment" for a claimed perk; "a Scorestreak" for a claimed perk); they give a different value, date or holder; or they give the COMPLETE list of games the subject appears in ("featured in A and B", "exclusive to A") and the claimed game is not on it. Saying the subject is in one game ("is a killstreak in Black Ops") does NOT contradict that it is also in another; a page about one game ("in Black Ops Cold War") says nothing about the others.',
      '- "mentions": anything else — the source is about something else, is a question or opinion, or neither states nor rules out the claim. When unsure, "mentions".',
      'In "quote", copy the exact words from that source that decide it, character for character (under 200 characters). For "mentions" give an empty string.',
      'SOURCES:',
      sources,
    ].join('\n');
  }
}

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

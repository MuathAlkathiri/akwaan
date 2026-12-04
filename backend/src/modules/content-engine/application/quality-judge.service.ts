import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import {
  AmbiguousProviderOutcomeError,
  ENGINE_AI_PROVIDER,
  outputTokensExhaustion,
  ProviderCompletionEvidence,
  ProviderOutputTokensExhaustedError,
  providerEvidenceOf,
} from '../domain/content-engine.constants';
import {
  GenerationSpecification,
  resolveOmitTemperature,
} from '../domain/generation-specification';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { EngineBudgetService } from './engine-budget.service';

/**
 * `max_tokens` bounds a reasoning model's thinking and its answer together.
 * At 900, claude-haiku-5.5 via OpenRouter (staging job
 * 6b12f977a5c86bd1e5052ac3) ran out on 15 of 20 calls: 13 answers cut off
 * mid-JSON, 2 with all 900 spent thinking and nothing written. Replayed on
 * the same 20 drafts with room to finish, it used 855-1989 output tokens
 * (0-1013 of them reasoning; the eight reasoned scores alone are up to ~1100).
 * Twice the largest. Reserved, preflighted and sent from this one number, so
 * the cap stays a real cap and is settled at actual usage.
 */
export const QUALITY_JUDGE_MAX_OUTPUT_TOKENS = 4_000;
export const QUALITY_JUDGE_DRAFT_TOKEN_ALLOWANCE = 200;

export function composeQualityJudgePrompt(
  mechanicText: string,
  serializedDraft: string,
): string {
  return [
    '# CANONICAL MECHANIC SKILL',
    mechanicText ?? '',
    '# ADVISORY QUALITY REVIEW',
    'Evaluate only the candidate below against the canonical mechanic Skill.',
    'Score every dimension 1-5, explain every score, and return actionable rejection feedback.',
    'Do not claim factual verification. Do not override deterministic validation.',
    serializedDraft,
  ].join('\n\n');
}

/**
 * Preflight's per-candidate allowance for the serialized draft (C-9 judge
 * parity). Runtime reserves for the actual draft, whose every field comes from
 * the model's generation output, which is capped at `outputTokensPerCandidate`
 * per candidate. That cap bounds the draft content; the fixed allowance
 * covers the draft's own JSON structure (keys, `{ar}` wrappers, metadata
 * note). A flat 200 alone under-reserved any draft over ~600 characters.
 */
export function qualityJudgeDraftAllowanceTokens(
  outputTokensPerCandidate: number,
): number {
  return outputTokensPerCandidate + QUALITY_JUDGE_DRAFT_TOKEN_ALLOWANCE;
}

export function estimateQualityJudgePromptTokens(
  mechanicText: string,
  serializedDraft?: string,
  draftAllowanceTokens: number = QUALITY_JUDGE_DRAFT_TOKEN_ALLOWANCE,
): number {
  if (serializedDraft !== undefined) {
    return Math.ceil(
      composeQualityJudgePrompt(mechanicText, serializedDraft).length / 3,
    );
  }
  const basePrompt = composeQualityJudgePrompt(mechanicText, '');
  return Math.ceil(basePrompt.length / 3) + draftAllowanceTokens;
}

export const QUALITY_DIMENSIONS = [
  'mechanicNativeGameplay',
  'nonTriviality',
  'unambiguity',
  'recognizabilityAndFairness',
  'teamInteraction',
  'difficultyFit',
  'answerLeakageSafety',
  'overallPlayability',
] as const;
export type QualityDimension = (typeof QUALITY_DIMENSIONS)[number];

export interface QualityEvaluation {
  scores: Record<QualityDimension, number>;
  reasons: Record<QualityDimension, string>;
  difficulty: 'easy' | 'medium' | 'hard';
  recommendation: 'PASS' | 'REVIEW' | 'REJECT';
  rejectionFeedback: string[];
}

export const QUALITY_JUDGE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: [
    'scores',
    'reasons',
    'difficulty',
    'recommendation',
    'rejectionFeedback',
  ],
  properties: {
    scores: {
      type: 'object',
      additionalProperties: false,
      required: QUALITY_DIMENSIONS,
      properties: Object.fromEntries(
        QUALITY_DIMENSIONS.map((key) => [
          key,
          { type: 'integer', minimum: 1, maximum: 5 },
        ]),
      ),
    },
    reasons: {
      type: 'object',
      additionalProperties: false,
      required: QUALITY_DIMENSIONS,
      properties: Object.fromEntries(
        QUALITY_DIMENSIONS.map((key) => [key, { type: 'string' }]),
      ),
    },
    difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
    recommendation: {
      type: 'string',
      enum: ['PASS', 'REVIEW', 'REJECT'],
    },
    rejectionFeedback: { type: 'array', items: { type: 'string' } },
  },
};

/**
 * Whether the judge must leave `temperature` out. `ENGINE_QUALITY_OMIT_TEMPERATURE`
 * decides when it is set, for a judge model unlike the generator; otherwise the
 * job's pinned specification, then `ENGINE_OMIT_TEMPERATURE`, as generation does.
 */
export const resolveQualityOmitTemperature = (
  config: ConfigService | undefined,
  spec?: Pick<GenerationSpecification, 'omitTemperature'>,
): boolean => {
  const own = config
    ?.get<string>('ENGINE_QUALITY_OMIT_TEMPERATURE')
    ?.trim()
    .toLowerCase();
  if (own && ['true', '1', 'yes', 'on'].includes(own)) return true;
  if (own && ['false', '0', 'no', 'off'].includes(own)) return false;
  return spec?.omitTemperature ?? resolveOmitTemperature(config);
};

/** One advisory structured call; it can never clear a deterministic blocker. */
@Injectable()
export class QualityJudgeService {
  constructor(
    private readonly budget: EngineBudgetService,
    private readonly config: ConfigService,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider,
  ) {}

  async judge(input: {
    jobId: string;
    candidateId: string;
    attempt: number;
    draft: Record<string, unknown>;
    context: ResolvedAuthoringContext;
    generationSpec?: GenerationSpecification;
  }): Promise<QualityEvaluation> {
    if (!this.provider) throw new Error('No engine AiProvider is bound');
    const serializedDraft = JSON.stringify(input.draft);
    const prompt = this.prompt(input.context, input.draft);
    const reservationId = `${input.jobId}:quality:${input.candidateId}:${input.attempt}`;
    const providerName =
      input.generationSpec?.provider ??
      this.config.get<string>('ENGINE_PROVIDER_NAME') ??
      'fake';
    const model =
      input.generationSpec?.qualityModel ??
      this.config.get<string>('ENGINE_QUALITY_MODEL') ??
      input.generationSpec?.generationModel ??
      this.config.get<string>('ENGINE_GENERATION_MODEL') ??
      'fake-model';
    const omitTemperature = resolveQualityOmitTemperature(
      this.config,
      input.generationSpec,
    );
    await this.budget.reserve({
      reservationId,
      jobId: input.jobId,
      stage: 'quality',
      provider: providerName,
      model,
      expected: {
        promptTokens: estimateQualityJudgePromptTokens(
          input.context.mechanic,
          serializedDraft,
        ),
        maxOutputTokens: QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
      },
    });

    let response: Awaited<ReturnType<AiProvider['generateText']>>;
    try {
      response = await this.provider.generateText({
        model,
        prompt,
        responseSchema: QUALITY_JUDGE_SCHEMA,
        // A judge wants temperature 0 — where the model takes one. The Claude
        // 5.x models list no `temperature` on any OpenRouter endpoint, and
        // under `require_parameters` sending it leaves no endpoint at all:
        // "404 No endpoints found that can handle the requested parameters"
        // (staging job 6b129ddda5c86bd1e5f64f14). So the judge follows the
        // same switch generation does, pinned on the job's specification.
        ...(omitTemperature ? {} : { temperature: 0 }),
        omitTemperature,
        reasoningEffort: null,
        maxOutputTokens: QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
      });
      await this.budget.settle({
        reservationId,
        usage: response.usage,
        ...(response.diagnostics
          ? { diagnostics: { ...response.diagnostics } }
          : {}),
      });
    } catch (error) {
      // Same rule as generation: a completed call that exhausted its output
      // ceiling has a known cost and a deterministic outcome.
      const exhausted = outputTokensExhaustion(error);
      if (exhausted) {
        await this.budget.settle({
          reservationId,
          usage: exhausted.usage,
          diagnostics: { ...exhausted.evidence },
        });
        throw new ProviderOutputTokensExhaustedError(
          'quality',
          exhausted.evidence,
        );
      }
      const providerRejected =
        (error as { definitelyNotBilled?: unknown })?.definitelyNotBilled ===
        true;
      const evidence = providerEvidenceOf(error);
      await this.budget.settle({
        reservationId,
        ...(providerRejected ? { providerRejected: true } : { timedOut: true }),
        ...(evidence ? { diagnostics: { ...evidence } } : {}),
      });
      throw new AmbiguousProviderOutcomeError(
        'quality',
        error instanceof Error ? error.message : String(error),
      );
    }
    // Cut off at the ceiling: whatever text came back is a fragment, paid for
    // at its reported usage above. It is no verdict — the candidate goes to
    // the human unjudged, as for an empty exhaustion, and never on a guess.
    const truncation = truncatedAtCeiling(response);
    if (truncation) {
      throw new ProviderOutputTokensExhaustedError('quality', truncation);
    }
    return this.parse(response.text);
  }

  private prompt(
    context: ResolvedAuthoringContext,
    draft: Record<string, unknown>,
  ): string {
    return composeQualityJudgePrompt(context.mechanic, JSON.stringify(draft));
  }

  private parse(raw: string): QualityEvaluation {
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      throw new QualityJudgeParseError('QUALITY_JUDGE_JSON_INVALID');
    }
    const candidate = value as Partial<QualityEvaluation>;
    if (
      !candidate.scores ||
      !candidate.reasons ||
      !['easy', 'medium', 'hard'].includes(candidate.difficulty ?? '') ||
      !['PASS', 'REVIEW', 'REJECT'].includes(candidate.recommendation ?? '') ||
      !Array.isArray(candidate.rejectionFeedback)
    ) {
      throw new QualityJudgeParseError('QUALITY_JUDGE_SHAPE_INVALID');
    }
    for (const dimension of QUALITY_DIMENSIONS) {
      const score = candidate.scores[dimension];
      const reason = candidate.reasons[dimension];
      if (
        !Number.isInteger(score) ||
        score < 1 ||
        score > 5 ||
        typeof reason !== 'string' ||
        !reason.trim()
      ) {
        throw new QualityJudgeParseError(
          `QUALITY_JUDGE_RUBRIC_INVALID:${dimension}`,
        );
      }
    }
    if (
      candidate.rejectionFeedback.some(
        (entry) => typeof entry !== 'string' || !entry.trim(),
      )
    ) {
      throw new QualityJudgeParseError('QUALITY_JUDGE_FEEDBACK_INVALID');
    }
    return candidate as QualityEvaluation;
  }
}

/**
 * The evidence of an answer stopped by `max_tokens` (`finish_reason=length`),
 * or `null` for one that finished. Metadata only, never the text.
 */
export function truncatedAtCeiling(response: {
  diagnostics?: Record<string, unknown>;
  usage?: { promptTokens?: number; completionTokens?: number };
}): ProviderCompletionEvidence | null {
  const diagnostics = response.diagnostics ?? {};
  if (diagnostics.finishReason !== 'length') return null;
  const numberOf = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  const text = (value: unknown) =>
    typeof value === 'string' ? value : undefined;
  const evidence: ProviderCompletionEvidence = {
    finishReason: 'length',
    nativeFinishReason: text(diagnostics.nativeFinishReason),
    promptTokens: numberOf(response.usage?.promptTokens),
    completionTokens: numberOf(response.usage?.completionTokens),
    reasoningTokens: numberOf(diagnostics.reasoningTokens),
    providerReportedCostUsd: numberOf(diagnostics.providerReportedCostUsd),
  };
  return Object.fromEntries(
    Object.entries(evidence).filter(([, value]) => value !== undefined),
  ) as ProviderCompletionEvidence;
}

export class QualityJudgeParseError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

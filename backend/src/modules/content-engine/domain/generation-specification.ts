import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import type { ResolvedAuthoringContext } from '../application/authoring-context.service';
import { EnginePricingService } from './engine-pricing.service';
import { isBankDirectBatch } from './family-bank';

const specificationLogger = new Logger('GenerationSpecification');

/**
 * Thinking tokens come out of the same output budget as the answer, and a
 * reasoning model spends roughly the same amount whether it writes three
 * questions or ten. Without a fixed reserve a small batch has no room left
 * for its JSON (finish_reason=length) after the model has thought.
 */
export const GENERATION_REASONING_RESERVE_TOKENS = 4_000;

export function generationMaxOutputTokens(
  targetCount: number,
  outputTokensPerCandidate: number,
  reasoningEffort: string | null | undefined,
): number {
  return (
    targetCount * outputTokensPerCandidate +
    (reasoningEffort ? GENERATION_REASONING_RESERVE_TOKENS : 0)
  );
}

export const GENERATION_SPEC_VERSION = 'generation-spec-v1' as const;

// 40 since 2026-11-28 (owner): one request should fill a review grid.
export const DEFAULT_BATCH_SIZE = 40;
export const MAX_SUPPORTED_BATCH_SIZE = 50;
export const MAX_BATCH_GUIDANCE_LENGTH = 1000;
export const OUTPUT_TOKENS_PER_CANDIDATE = 800;
export const DEFAULT_GENERATION_TEMPERATURE = 0.8;

/**
 * Which item answer mode a mechanic's content is authored in.
 *
 * This is the one map. Job creation, the Admin capability surface, the
 * specification builder, the orchestrator's provenance guard and the generator
 * all read it from here: a mechanic only the generator knew about would be a
 * generator nothing could call.
 *
 * Mirrors `ANSWER_MODE_COMPATIBLE_ITEM_MODES` for the mechanics the engine can
 * author today. A mechanic absent from this map cannot be generated — the
 * engine refuses rather than guessing a shape the policy would reject.
 */
export const MECHANIC_ANSWER_MODES = {
  'read-your-opponent': 'multiple_choice',
  closest: 'closest',
  // الكومبو: one typed answer graded by text match, on a four-stage ladder.
  combo: 'match',
  // المرحلة uses a chosen risk band, stored in marhalaDifficulty rather than
  // Combo's four-stage progression. Answered by choosing one of exactly four
  // options (D-123), so it shares اقرأ خصمك's answer mode and none of its
  // bet: the mechanic key selects its own prompt, schema and screen.
  marhala: 'multiple_choice',
  // القنبلة: one typed answer graded by text match, about one picture. Same
  // answer mode as الكومبو and a different authoring contract — the mechanic
  // key, not the answer mode, is what selects its prompt, schema and screen.
  bomb: 'match',
  // إكس أو المتحرك: a puzzle answered by tapping one of a few options. A
  // correct answer earns a move on the board, so it needs a binary verdict
  // and nothing else. Same answer mode as اقرأ خصمك, a different contract:
  // there is no bet here, so none of the Steal/Trust authoring applies.
  'moving-xo': 'multiple_choice',
  // توب ٥: ten entries handed out one at a time, five of them ranked. Every
  // family of it is composed from a ranked table the engine holds, so the
  // model writes nothing — but the mechanic still has to be generatable for a
  // job to exist at all.
  'top-5': 'top_5',
  // القطعة الدخيلة V2: single modified car photograph + hotspot polygon.
  'odd-piece': 'odd_piece',
  // من أول نغمة: one song, typed and graded by text match, heard through an
  // auction over how few seconds of it a team needs. The model names the song
  // and its pre-auction clue; the engine fetches the clip.
  'first-note': 'match',
  // لا تحرقها: one dish, eight cards, five of them in it. Like توب ٥ every
  // family of it is composed — here from an approved dish record — so the
  // model writes nothing (`domain/la-tahriqha-dishes.ts`).
  'la-tahriqha': 'la_tahriqha',
  // خمّن المخفي: one animal per item (D-138). The model proposes the animal's
  // record — name, names a player may type, one value per column and a source
  // for each; the prompt is the name and the answer is matched by text, so it
  // shares الكومبو's answer mode and none of its contract
  // (`domain/qassa-athar-authoring.ts`).
  'qassa-athar': 'match',
  // رسالة من المسافر: a place drawn from the Scope's checked list. The model
  // writes its clues and forbidden words only (`domain/travel-call-places.ts`).
  'travel-call': 'travel_call',
  // القطها: a film drawn from the Scope's checked list, typed and matched by
  // text. The model writes its five clues only (`domain/laqatha-films.ts`).
  laqatha: 'match',
} as const;

export type GeneratorMechanicKey = keyof typeof MECHANIC_ANSWER_MODES;
export type GeneratorAnswerMode =
  (typeof MECHANIC_ANSWER_MODES)[GeneratorMechanicKey];

export const generatorAnswerModeFor = (
  mechanicKey: string,
): GeneratorAnswerMode | undefined =>
  (MECHANIC_ANSWER_MODES as Record<string, GeneratorAnswerMode | undefined>)[
    mechanicKey
  ];

/**
 * Prompt/schema revision, per answer mode. Bump when either changes — every
 * request hash and pinned plan is computed from it.
 */
export const PROMPT_VERSIONS: Record<GeneratorAnswerMode, string> = {
  multiple_choice: 'mc-v4',
  closest: 'closest-v6',
  match: 'combo-v4',
  top_5: 'top5-v1',
  odd_piece: 'odd-piece-v8',
  la_tahriqha: 'la-tahriqha-v1',
  travel_call: 'travel-call-v2',
};

/**
 * Mechanics that share an answer mode with another mechanic but are authored
 * from their own prompt and schema. Two mechanics on one revision string would
 * make a change to either look like a change to both in every request hash.
 */
const MECHANIC_PROMPT_VERSIONS: Partial<Record<GeneratorMechanicKey, string>> =
  {
    bomb: 'bomb-v7',
    'first-note': 'first-note-v3',
    marhala: 'marhala-v6',
    'moving-xo': 'moving-xo-v3',
    'qassa-athar': 'qassa-athar-v1',
    laqatha: 'laqatha-v1',
  };

/** The prompt/schema revision a mechanic is generated with, if it can be. */
export const promptVersionFor = (mechanicKey: string): string | undefined => {
  const answerMode = generatorAnswerModeFor(mechanicKey);
  if (!answerMode) return undefined;
  return (
    MECHANIC_PROMPT_VERSIONS[mechanicKey as GeneratorMechanicKey] ??
    PROMPT_VERSIONS[answerMode]
  );
};

export const RYO_REQUESTED_DIFFICULTIES = [
  'mixed',
  'easy',
  'medium',
  'relatively_difficult',
] as const;

export type RyoRequestedDifficulty =
  (typeof RYO_REQUESTED_DIFFICULTIES)[number];

export const MARHALA_REQUESTED_DIFFICULTIES = [
  'mixed',
  'easy',
  'medium',
  'hard',
] as const;
export type MarhalaRequestedDifficulty =
  (typeof MARHALA_REQUESTED_DIFFICULTIES)[number];

export const DEFAULT_RYO_DIFFICULTY_TARGETS = {
  easy: 25,
  medium: 50,
  relativelyDifficult: 25,
} as const;

export const RYO_DIFFICULTY_CONFIG_KEYS = {
  easy: 'ENGINE_RYO_DIFFICULTY_EASY_PERCENT',
  medium: 'ENGINE_RYO_DIFFICULTY_MEDIUM_PERCENT',
  relativelyDifficult: 'ENGINE_RYO_DIFFICULTY_RELATIVELY_DIFFICULT_PERCENT',
} as const;

export interface RyoDifficultyTargets {
  easy: number;
  medium: number;
  relativelyDifficult: number;
}

export type ReasoningEffort = 'minimal' | 'low' | 'medium' | 'high';

const REASONING_EFFORTS: readonly ReasoningEffort[] = [
  'minimal',
  'low',
  'medium',
  'high',
];

/**
 * Versioned, immutable generation specification.
 *
 * Captures the complete resolved generation contract at preflight/submission
 * time so job identity, cost estimation, and execution cannot silently drift.
 */
export interface GenerationSpecification {
  readonly specVersion: typeof GENERATION_SPEC_VERSION;
  readonly worldKey: string;
  readonly scopeKey: string;
  readonly mechanicKey: string;
  readonly answerMode: GeneratorAnswerMode;
  readonly targetCount: number;
  readonly difficulty:
    RyoRequestedDifficulty | MarhalaRequestedDifficulty | null;
  readonly ryoDifficultyTargets: Readonly<RyoDifficultyTargets> | null;
  readonly batchGuidance: string | null;
  readonly contextHash: string;
  readonly ruleSetDigest: string;
  readonly promptVersion: string;
  readonly provider: string;
  readonly generationModel: string;
  /**
   * The cheaper model that writes a batch whose every question a family's bank
   * already fixes (`generationModelFor`). Absent when the switch is off, the
   * model has no price, or the specification is older than the field.
   */
  readonly bankGenerationModel?: string;
  readonly qualityModel: string | null;
  readonly temperature: number | null;
  readonly omitTemperature: boolean;
  readonly reasoningEffort: ReasoningEffort | null;
  readonly outputTokensPerCandidate: number;
  readonly maxOutputTokens: number;
  /**
   * Identity of one intentional "New Batch" action. Two batches with an
   * otherwise identical specification are independent work only when their
   * intents differ; a retry of the same intent is the same job. Absent on
   * specifications created before batch intents (and on API callers that do
   * not send one) — those keep their historical request identity.
   */
  readonly batchIntentId?: string;
  /**
   * The families this batch may draw from, when the owner chose them.
   *
   * Absent means the allocator picks as it always has. Present, it draws only
   * from these — which is what makes a batch of twenty composed questions
   * possible: left to itself the allocator mixes in authored families, and a
   * mixed batch is neither free nor all of one kind.
   *
   * Part of the specification, not a side argument, because the plan seed is
   * a hash of the specification. A choice outside it would let Preflight
   * price one plan and Submit run another.
   */
  readonly familyKeys?: readonly string[];
  /**
   * Present on a batch the server started by itself, once an hour
   * (`engine-autopilot.service.ts`). Such a batch asks only for what its
   * families never made, and ends rather than repeat a question or plan again.
   */
  readonly automatic?: AutomaticBatch;
}

export interface AutomaticBatch {
  /** Families it may not draw from: turned down too often, or never by itself. */
  readonly leaveOutFamilyKeys: readonly string[];
  /** Families with questions the owner loves: drawn more often. Or absent. */
  readonly favouredFamilyKeys?: readonly string[];
}

/** At most this many families may be named for one batch. */
export const MAX_SELECTED_FAMILY_KEYS = 40;

/**
 * The families named for a batch, normalized: trimmed, de-duplicated, sorted.
 *
 * Sorted because the specification is hashed: naming the same two families in
 * the other order is the same batch and must seed the same plan.
 */
export const normalizeFamilyKeys = (
  raw: unknown,
): readonly string[] | undefined => {
  if (raw === undefined || raw === null) return undefined;
  if (!Array.isArray(raw)) {
    throw new GenerationSpecValidationError(
      'FAMILY_KEYS_INVALID',
      'familyKeys must be an array of family keys',
    );
  }
  const keys = [
    ...new Set(
      raw
        .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
        .filter(Boolean),
    ),
  ].sort();
  if (!keys.length) return undefined;
  if (keys.length > MAX_SELECTED_FAMILY_KEYS) {
    throw new GenerationSpecValidationError(
      'FAMILY_KEYS_INVALID',
      `at most ${MAX_SELECTED_FAMILY_KEYS} families may be named for one batch`,
    );
  }
  return Object.freeze(keys);
};

/** Client-minted batch intent: a UUID or any comparable opaque token. */
export const BATCH_INTENT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{7,63}$/;

export const isValidBatchIntentId = (value: unknown): value is string =>
  typeof value === 'string' && BATCH_INTENT_ID_PATTERN.test(value);

export class GenerationSpecValidationError extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'GenerationSpecValidationError';
  }
}

export const resolveMaxBatchSize = (config?: ConfigService): number => {
  const raw = config?.get<string>('ENGINE_BATCH_SIZE');
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return DEFAULT_BATCH_SIZE;
  }
  const configured = Number(raw);
  if (!Number.isFinite(configured) || configured < 1) {
    return DEFAULT_BATCH_SIZE;
  }
  return Math.min(Math.floor(configured), MAX_SUPPORTED_BATCH_SIZE);
};

export const validateTargetCount = (
  targetCount: unknown,
  maxBatchSize: number,
): number => {
  if (
    typeof targetCount !== 'number' ||
    !Number.isInteger(targetCount) ||
    targetCount < 1
  ) {
    throw new GenerationSpecValidationError(
      'CANDIDATE_COUNT_INVALID',
      `targetCount must be an integer >= 1 (received ${String(targetCount)})`,
    );
  }
  if (targetCount > maxBatchSize) {
    throw new GenerationSpecValidationError(
      'CANDIDATE_COUNT_EXCEEDS_CAPACITY',
      `requested targetCount ${targetCount} exceeds supported batch capacity of ${maxBatchSize}`,
    );
  }
  return targetCount;
};

export const normalizeBatchGuidance = (guidance?: unknown): string | null => {
  if (guidance === undefined || guidance === null) return null;
  if (typeof guidance !== 'string') {
    throw new GenerationSpecValidationError(
      'BATCH_GUIDANCE_INVALID',
      'batchGuidance must be a string when provided',
    );
  }
  const trimmed = guidance.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_BATCH_GUIDANCE_LENGTH) {
    throw new GenerationSpecValidationError(
      'BATCH_GUIDANCE_TOO_LONG',
      `batchGuidance must be at most ${MAX_BATCH_GUIDANCE_LENGTH} characters (received ${trimmed.length})`,
    );
  }
  return trimmed;
};

export const resolveRequestedDifficulty = (
  mechanicKey: string,
  difficulty?: unknown,
): RyoRequestedDifficulty | MarhalaRequestedDifficulty | null => {
  if (mechanicKey === 'marhala') {
    if (
      difficulty === undefined ||
      difficulty === null ||
      (typeof difficulty === 'string' && difficulty.trim() === '')
    ) {
      return 'mixed';
    }
    if (typeof difficulty === 'string') {
      const normalized = difficulty.trim();
      if (
        MARHALA_REQUESTED_DIFFICULTIES.includes(
          normalized as MarhalaRequestedDifficulty,
        )
      ) {
        return normalized as MarhalaRequestedDifficulty;
      }
    }
    throw new GenerationSpecValidationError(
      'INVALID_DIFFICULTY_SELECTION',
      `difficulty must be one of ${MARHALA_REQUESTED_DIFFICULTIES.join(', ')}`,
    );
  }
  if (mechanicKey === 'read-your-opponent') {
    if (
      difficulty === undefined ||
      difficulty === null ||
      (typeof difficulty === 'string' && difficulty.trim() === '')
    ) {
      return 'mixed';
    }
    if (typeof difficulty !== 'string') {
      throw new GenerationSpecValidationError(
        'INVALID_DIFFICULTY_SELECTION',
        `difficulty must be one of ${RYO_REQUESTED_DIFFICULTIES.join(', ')}`,
      );
    }
    const normalized = difficulty.trim();
    if (
      RYO_REQUESTED_DIFFICULTIES.includes(normalized as RyoRequestedDifficulty)
    ) {
      return normalized as RyoRequestedDifficulty;
    }
    throw new GenerationSpecValidationError(
      'INVALID_DIFFICULTY_SELECTION',
      `difficulty "${normalized}" is not supported for read-your-opponent; allowed values are ${RYO_REQUESTED_DIFFICULTIES.join(', ')}`,
    );
  }

  if (
    difficulty !== undefined &&
    difficulty !== null &&
    String(difficulty).trim() !== ''
  ) {
    throw new GenerationSpecValidationError(
      'DIFFICULTY_SELECTION_NOT_SUPPORTED',
      `difficulty selection is not supported for mechanic "${mechanicKey}" (CLOSEST_DIFFICULTY_DEFERRED)`,
    );
  }
  return null;
};

export const resolveRyoMixedDifficultyTargets = (
  config?: ConfigService,
): RyoDifficultyTargets => {
  const configured = {
    easy: config?.get<string>(RYO_DIFFICULTY_CONFIG_KEYS.easy)?.trim(),
    medium: config?.get<string>(RYO_DIFFICULTY_CONFIG_KEYS.medium)?.trim(),
    relativelyDifficult: config
      ?.get<string>(RYO_DIFFICULTY_CONFIG_KEYS.relativelyDifficult)
      ?.trim(),
  };
  const targets: RyoDifficultyTargets = {
    easy:
      configured.easy === undefined || configured.easy === ''
        ? DEFAULT_RYO_DIFFICULTY_TARGETS.easy
        : Number(configured.easy),
    medium:
      configured.medium === undefined || configured.medium === ''
        ? DEFAULT_RYO_DIFFICULTY_TARGETS.medium
        : Number(configured.medium),
    relativelyDifficult:
      configured.relativelyDifficult === undefined ||
      configured.relativelyDifficult === ''
        ? DEFAULT_RYO_DIFFICULTY_TARGETS.relativelyDifficult
        : Number(configured.relativelyDifficult),
  };
  const values = Object.values(targets);
  const sum = values.reduce((acc, value) => acc + value, 0);
  if (
    values.some((value) => !Number.isFinite(value) || value < 0) ||
    Math.abs(sum - 100) > 1e-9
  ) {
    throw new GenerationSpecValidationError(
      'RYO_DIFFICULTY_TARGETS_INVALID',
      `${RYO_DIFFICULTY_CONFIG_KEYS.easy}, ${RYO_DIFFICULTY_CONFIG_KEYS.medium} and ${RYO_DIFFICULTY_CONFIG_KEYS.relativelyDifficult} must be non-negative numbers totalling 100`,
    );
  }
  return Object.freeze(targets);
};

export const resolveEffectiveRyoDifficultyTargets = (
  difficulty: RyoRequestedDifficulty | null,
  config?: ConfigService,
): Readonly<RyoDifficultyTargets> | null => {
  if (difficulty === null) return null;
  if (difficulty === 'mixed') {
    return resolveRyoMixedDifficultyTargets(config);
  }
  if (difficulty === 'easy') {
    return Object.freeze({ easy: 100, medium: 0, relativelyDifficult: 0 });
  }
  if (difficulty === 'medium') {
    return Object.freeze({ easy: 0, medium: 100, relativelyDifficult: 0 });
  }
  return Object.freeze({ easy: 0, medium: 0, relativelyDifficult: 100 });
};

export const resolveOmitTemperature = (config?: ConfigService): boolean =>
  ['true', '1', 'yes', 'on'].includes(
    config?.get<string>('ENGINE_OMIT_TEMPERATURE')?.trim().toLowerCase() ?? '',
  );

export const resolveGenerationTemperature = (
  config?: ConfigService,
): number | null => {
  if (resolveOmitTemperature(config)) return null;
  const raw = config?.get<string>('ENGINE_GENERATION_TEMPERATURE');
  const parsed = raw !== undefined && raw !== '' ? Number(raw) : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 0
    ? parsed
    : DEFAULT_GENERATION_TEMPERATURE;
};

export const resolveReasoningEffort = (
  config?: ConfigService,
): ReasoningEffort | null => {
  const raw = config
    ?.get<string>('ENGINE_REASONING_EFFORT')
    ?.trim()
    .toLowerCase();
  return REASONING_EFFORTS.includes(raw as ReasoningEffort)
    ? (raw as ReasoningEffort)
    : null;
};

export const resolveOutputTokensPerCandidate = (
  config?: ConfigService,
): number => {
  const raw = Number(config?.get<string>('ENGINE_OUTPUT_TOKENS_PER_CANDIDATE'));
  return Number.isFinite(raw) && raw > 0
    ? Math.floor(raw)
    : OUTPUT_TOKENS_PER_CANDIDATE;
};

/** Sorted for the hash, as `familyKeys` is: the order says nothing. */
const automaticBatch = (automatic: AutomaticBatch): AutomaticBatch =>
  Object.freeze({
    leaveOutFamilyKeys: Object.freeze([...automatic.leaveOutFamilyKeys].sort()),
    ...(automatic.favouredFamilyKeys?.length
      ? {
          favouredFamilyKeys: Object.freeze(
            [...automatic.favouredFamilyKeys].sort(),
          ),
        }
      : {}),
  });

export const freezeGenerationSpecification = (
  spec: GenerationSpecification,
): GenerationSpecification => {
  const frozenTargets = spec.ryoDifficultyTargets
    ? Object.freeze({
        easy: spec.ryoDifficultyTargets.easy,
        medium: spec.ryoDifficultyTargets.medium,
        relativelyDifficult: spec.ryoDifficultyTargets.relativelyDifficult,
      })
    : null;
  return Object.freeze({
    specVersion: GENERATION_SPEC_VERSION,
    worldKey: spec.worldKey,
    scopeKey: spec.scopeKey,
    mechanicKey: spec.mechanicKey,
    answerMode: spec.answerMode,
    targetCount: spec.targetCount,
    difficulty: spec.difficulty,
    ryoDifficultyTargets: frozenTargets,
    batchGuidance: spec.batchGuidance,
    contextHash: spec.contextHash,
    ruleSetDigest: spec.ruleSetDigest,
    promptVersion: spec.promptVersion,
    provider: spec.provider,
    generationModel: spec.generationModel,
    ...(spec.bankGenerationModel
      ? { bankGenerationModel: spec.bankGenerationModel }
      : {}),
    qualityModel: spec.qualityModel,
    temperature: spec.temperature,
    omitTemperature: spec.omitTemperature,
    reasoningEffort: spec.reasoningEffort,
    outputTokensPerCandidate: spec.outputTokensPerCandidate,
    maxOutputTokens: spec.maxOutputTokens,
    ...(spec.batchIntentId ? { batchIntentId: spec.batchIntentId } : {}),
    ...(spec.familyKeys?.length
      ? { familyKeys: Object.freeze([...spec.familyKeys].sort()) }
      : {}),
    ...(spec.automatic ? { automatic: automaticBatch(spec.automatic) } : {}),
  });
};

/**
 * Absent/null means "no intent" (legacy identity). Anything else must be a
 * well-formed token; a malformed intent is refused rather than dropped, since
 * dropping it would silently merge the batch into another one.
 */
export const normalizeBatchIntentId = (raw: unknown): string | null => {
  if (raw === undefined || raw === null) return null;
  if (!isValidBatchIntentId(raw)) {
    throw new GenerationSpecValidationError(
      'BATCH_INTENT_INVALID',
      'batchIntentId must be 8-64 characters of letters, digits, "-" or "_"',
    );
  }
  return raw;
};

/** `off` (or the generation model itself) writes every batch with one model. */
export const ENGINE_BANK_GENERATION_MODEL = 'ENGINE_BANK_GENERATION_MODEL';

const DEFAULT_BANK_MODELS: Readonly<Record<string, string>> = {
  anthropic: 'claude-haiku-5-5',
  openrouter: 'anthropic/claude-haiku-5.5',
};

export const resolveBankGenerationModel = (
  config: ConfigService | undefined,
  provider: string,
  generationModel: string,
): string | undefined => {
  if (!config) return undefined;
  const model =
    config.get<string>(ENGINE_BANK_GENERATION_MODEL)?.trim() ||
    DEFAULT_BANK_MODELS[provider.toLowerCase()];
  if (!model || model.toLowerCase() === 'off' || model === generationModel) {
    return undefined;
  }
  // A saving nobody can price must not stop the batch it was meant to cheapen.
  if (!new EnginePricingService(config).has(provider, model)) {
    specificationLogger.warn(
      `${provider}/${model} has no price in ENGINE_MODEL_PRICING; bank batches stay on ${generationModel}`,
    );
    return undefined;
  }
  return model;
};

/** The model that writes this batch: Preflight and the generator both ask. */
export const generationModelFor = (
  spec: Pick<
    GenerationSpecification,
    'generationModel' | 'bankGenerationModel'
  >,
  families: Parameters<typeof isBankDirectBatch>[0],
  slots: Parameters<typeof isBankDirectBatch>[1],
  count: number,
): string =>
  spec.bankGenerationModel && isBankDirectBatch(families, slots, count)
    ? spec.bankGenerationModel
    : spec.generationModel;

export const buildGenerationSpecification = (input: {
  config?: ConfigService;
  context: Pick<
    ResolvedAuthoringContext,
    'worldKey' | 'scopeKey' | 'mechanicKey' | 'contextHash' | 'effectiveRules'
  >;
  targetCount: unknown;
  difficulty?: unknown;
  batchGuidance?: unknown;
  batchIntentId?: unknown;
  providerOverride?: string;
  generationModelOverride?: string;
  qualityModelOverride?: string | null;
  familyKeys?: unknown;
  automatic?: AutomaticBatch | null;
}): GenerationSpecification => {
  const maxBatchSize = resolveMaxBatchSize(input.config);
  const targetCount = validateTargetCount(input.targetCount, maxBatchSize);
  const familyKeys = normalizeFamilyKeys(input.familyKeys);
  const answerMode = generatorAnswerModeFor(input.context.mechanicKey);
  if (!answerMode) {
    throw new GenerationSpecValidationError(
      'GENERATOR_MECHANIC_UNSUPPORTED',
      `mechanic "${input.context.mechanicKey}" has no authored generator answer mode`,
    );
  }

  const difficulty = resolveRequestedDifficulty(
    input.context.mechanicKey,
    input.difficulty,
  );
  const batchGuidance = normalizeBatchGuidance(input.batchGuidance);
  const batchIntentId = normalizeBatchIntentId(input.batchIntentId);
  const ryoDifficultyTargets =
    input.context.mechanicKey === 'read-your-opponent'
      ? resolveEffectiveRyoDifficultyTargets(
          difficulty as RyoRequestedDifficulty,
          input.config,
        )
      : null;
  const omitTemperature = resolveOmitTemperature(input.config);
  const temperature = resolveGenerationTemperature(input.config);
  const reasoningEffort = resolveReasoningEffort(input.config);
  const outputTokensPerCandidate = resolveOutputTokensPerCandidate(
    input.config,
  );
  const provider =
    input.providerOverride ??
    (input.config?.get<string>('ENGINE_PROVIDER_NAME')?.trim() || 'fake');
  const generationModel =
    input.generationModelOverride ??
    (input.config?.get<string>('ENGINE_GENERATION_MODEL')?.trim() ||
      'fake-model');
  const bankGenerationModel = resolveBankGenerationModel(
    input.config,
    provider,
    generationModel,
  );
  const configuredQualityModel = input.config
    ?.get<string>('ENGINE_QUALITY_MODEL')
    ?.trim();
  const qualityModel =
    input.qualityModelOverride !== undefined
      ? input.qualityModelOverride
      : configuredQualityModel || generationModel;

  return freezeGenerationSpecification({
    specVersion: GENERATION_SPEC_VERSION,
    worldKey: input.context.worldKey,
    scopeKey: input.context.scopeKey,
    mechanicKey: input.context.mechanicKey,
    answerMode,
    targetCount,
    difficulty,
    ryoDifficultyTargets,
    batchGuidance,
    contextHash: input.context.contextHash,
    ruleSetDigest: input.context.effectiveRules.digest,
    promptVersion: promptVersionFor(input.context.mechanicKey) as string,
    provider,
    generationModel,
    ...(bankGenerationModel ? { bankGenerationModel } : {}),
    qualityModel,
    temperature,
    omitTemperature,
    reasoningEffort,
    outputTokensPerCandidate,
    maxOutputTokens: generationMaxOutputTokens(
      targetCount,
      outputTokensPerCandidate,
      reasoningEffort,
    ),
    ...(batchIntentId ? { batchIntentId } : {}),
    ...(familyKeys ? { familyKeys } : {}),
    ...(input.automatic ? { automatic: input.automatic } : {}),
  });
};

export const isGenerationSpecificationComplete = (
  value: unknown,
): value is GenerationSpecification => {
  if (!value || typeof value !== 'object') return false;
  const spec = value as Partial<GenerationSpecification>;
  if (spec.specVersion !== GENERATION_SPEC_VERSION) return false;
  if (typeof spec.worldKey !== 'string' || !spec.worldKey.trim()) return false;
  if (typeof spec.scopeKey !== 'string' || !spec.scopeKey.trim()) return false;
  if (typeof spec.mechanicKey !== 'string' || !spec.mechanicKey.trim()) {
    return false;
  }
  const expectedMode = generatorAnswerModeFor(spec.mechanicKey);
  if (!expectedMode || spec.answerMode !== expectedMode) return false;
  if (
    typeof spec.targetCount !== 'number' ||
    !Number.isInteger(spec.targetCount) ||
    spec.targetCount < 1 ||
    spec.targetCount > MAX_SUPPORTED_BATCH_SIZE
  ) {
    return false;
  }
  if (spec.mechanicKey === 'read-your-opponent') {
    if (
      typeof spec.difficulty !== 'string' ||
      !RYO_REQUESTED_DIFFICULTIES.includes(
        spec.difficulty as RyoRequestedDifficulty,
      )
    ) {
      return false;
    }
    const targets = spec.ryoDifficultyTargets;
    if (
      !targets ||
      typeof targets.easy !== 'number' ||
      typeof targets.medium !== 'number' ||
      typeof targets.relativelyDifficult !== 'number' ||
      Math.abs(
        targets.easy + targets.medium + targets.relativelyDifficult - 100,
      ) > 1e-6
    ) {
      return false;
    }
  } else if (spec.mechanicKey === 'marhala') {
    if (
      typeof spec.difficulty !== 'string' ||
      !MARHALA_REQUESTED_DIFFICULTIES.includes(
        spec.difficulty as MarhalaRequestedDifficulty,
      ) ||
      spec.ryoDifficultyTargets !== null
    ) {
      return false;
    }
  } else {
    if (spec.difficulty !== null || spec.ryoDifficultyTargets !== null) {
      return false;
    }
  }
  if (
    spec.batchGuidance !== null &&
    (typeof spec.batchGuidance !== 'string' ||
      spec.batchGuidance.length > MAX_BATCH_GUIDANCE_LENGTH)
  ) {
    return false;
  }
  if (typeof spec.contextHash !== 'string' || !spec.contextHash.trim()) {
    return false;
  }
  if (typeof spec.ruleSetDigest !== 'string' || !spec.ruleSetDigest.trim()) {
    return false;
  }
  if (typeof spec.promptVersion !== 'string' || !spec.promptVersion.trim()) {
    return false;
  }
  if (typeof spec.provider !== 'string' || !spec.provider.trim()) return false;
  if (
    typeof spec.generationModel !== 'string' ||
    !spec.generationModel.trim()
  ) {
    return false;
  }
  if (
    spec.bankGenerationModel !== undefined &&
    (typeof spec.bankGenerationModel !== 'string' ||
      !spec.bankGenerationModel.trim())
  ) {
    return false;
  }
  if (
    spec.qualityModel !== null &&
    (typeof spec.qualityModel !== 'string' || !spec.qualityModel.trim())
  ) {
    return false;
  }
  if (typeof spec.omitTemperature !== 'boolean') return false;
  if (spec.omitTemperature) {
    if (spec.temperature !== null) return false;
  } else if (
    typeof spec.temperature !== 'number' ||
    !Number.isFinite(spec.temperature) ||
    spec.temperature < 0
  ) {
    return false;
  }
  if (
    spec.reasoningEffort !== null &&
    !REASONING_EFFORTS.includes(spec.reasoningEffort as ReasoningEffort)
  ) {
    return false;
  }
  if (
    typeof spec.outputTokensPerCandidate !== 'number' ||
    !Number.isInteger(spec.outputTokensPerCandidate) ||
    spec.outputTokensPerCandidate < 1
  ) {
    return false;
  }
  if (
    typeof spec.maxOutputTokens !== 'number' ||
    (spec.maxOutputTokens !==
      generationMaxOutputTokens(
        spec.targetCount,
        spec.outputTokensPerCandidate,
        spec.reasoningEffort,
      ) &&
      // Specs frozen before the thinking reserve existed.
      spec.maxOutputTokens !== spec.targetCount * spec.outputTokensPerCandidate)
  ) {
    return false;
  }
  if (
    spec.batchIntentId !== undefined &&
    spec.batchIntentId !== null &&
    !isValidBatchIntentId(spec.batchIntentId)
  ) {
    return false;
  }
  return true;
};

const canonicalSpecPayload = (spec: GenerationSpecification) => ({
  specVersion: spec.specVersion,
  worldKey: spec.worldKey,
  scopeKey: spec.scopeKey,
  mechanicKey: spec.mechanicKey,
  answerMode: spec.answerMode,
  targetCount: spec.targetCount,
  difficulty: spec.difficulty,
  ryoDifficultyTargets: spec.ryoDifficultyTargets
    ? {
        easy: spec.ryoDifficultyTargets.easy,
        medium: spec.ryoDifficultyTargets.medium,
        relativelyDifficult: spec.ryoDifficultyTargets.relativelyDifficult,
      }
    : null,
  batchGuidance: spec.batchGuidance,
  contextHash: spec.contextHash,
  ruleSetDigest: spec.ruleSetDigest,
  promptVersion: spec.promptVersion,
  provider: spec.provider,
  generationModel: spec.generationModel,
  // Conditional, so a specification without one keeps its hash.
  ...(spec.bankGenerationModel
    ? { bankGenerationModel: spec.bankGenerationModel }
    : {}),
  qualityModel: spec.qualityModel,
  temperature: spec.temperature,
  omitTemperature: spec.omitTemperature,
  reasoningEffort: spec.reasoningEffort,
  outputTokensPerCandidate: spec.outputTokensPerCandidate,
  maxOutputTokens: spec.maxOutputTokens,
  // Conditional so every specification without an intent — every job created
  // before batch intents — keeps its exact requestHash, seed and planDigest.
  ...(spec.batchIntentId ? { batchIntentId: spec.batchIntentId } : {}),
  // Likewise conditional: a batch that named no families hashes exactly as it
  // did before families could be named. Sorted HERE rather than trusting the
  // builder, because this is the hash: a specification rehydrated from storage
  // or built by hand must seed the same plan as the request that made it, and
  // the same two families named in the other order are the same batch.
  ...(spec.familyKeys?.length
    ? { familyKeys: [...spec.familyKeys].sort() }
    : {}),
  // Likewise: a batch a person asked for hashes as it always did.
  ...(spec.automatic ? { automatic: automaticBatch(spec.automatic) } : {}),
});

export const computeGenerationRequestHash = (
  spec: GenerationSpecification,
): string =>
  createHash('sha256')
    .update(JSON.stringify(canonicalSpecPayload(spec)), 'utf8')
    .digest('hex');

/**
 * The creative-slot seed for one batch (C-9 seed parity).
 *
 * Derived from the same canonical payload as the job's `requestHash`, so it is
 * exactly as unique as job identity: two independent jobs never share a seed,
 * while Preflight, Submit and Runtime — which all hold the same specification —
 * derive the same one without any of them having to know the `jobId` first.
 * A repeated submission dedupes into the same job and therefore the same seed.
 */
export const computeGenerationPlanSeed = (
  spec: GenerationSpecification,
): string => `plan-seed:v1:${computeGenerationRequestHash(spec)}`;

export const computePreflightPlanDigest = (input: {
  spec: GenerationSpecification;
  estimatedMicros: number | null;
  pricingConfigured: boolean;
  engineEnabled: boolean;
  liveProviderEnabled: boolean;
  providerReady: boolean;
  /**
   * Digest of the GenerationPlan the estimate was priced from. Binds the
   * approved creative slots to the preflight digest, so a plan that moved
   * between Preflight and Submit is drift even when its price did not.
   * Omitted (not null) keeps the historical digest for plan-less paths.
   */
  generationPlanDigest?: string;
}): string =>
  createHash('sha256')
    .update(
      JSON.stringify({
        planVersion: GENERATION_SPEC_VERSION,
        spec: canonicalSpecPayload(input.spec),
        estimatedMicros: input.estimatedMicros,
        pricingConfigured: input.pricingConfigured,
        engineEnabled: input.engineEnabled,
        liveProviderEnabled: input.liveProviderEnabled,
        providerReady: input.providerReady,
        ...(input.generationPlanDigest
          ? { generationPlanDigest: input.generationPlanDigest }
          : {}),
      }),
      'utf8',
    )
    .digest('hex');

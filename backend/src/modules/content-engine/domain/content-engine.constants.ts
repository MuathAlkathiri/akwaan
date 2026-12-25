/**
 * Akwaan Content Engine — Phase 1a foundation (roadmap §30).
 *
 * This module owns jobs, leases and money. It does not generate content, call a
 * provider, or create a ContentItem; those arrive in later phases. What exists
 * here is the part that has to be right *before* anything is allowed to spend.
 */

/**
 * The engine's own AI provider slot.
 *
 * Deliberately *not* `AI_PROVIDER_TOKEN`. That token is published by the
 * `@Global()` `AiTextProviderModule`, and binding it inside this module would
 * silently shadow the application-wide provider for everything resolved here —
 * a trap that would surface in Phase 1c as "the engine mysteriously has no
 * provider". The engine declares its own dependency and leaves the global
 * resolution untouched.
 *
 * Bound to `undefined` by default: Phase 1b authorizes no live provider call,
 * and an unbound slot makes that structural rather than a promise.
 */
export const ENGINE_AI_PROVIDER = Symbol('ENGINE_AI_PROVIDER');

/**
 * The provider that *draws*. Separate from ENGINE_AI_PROVIDER because the two
 * are no longer the same supplier: text and vision go to Claude, which does
 * not generate images, while scene drawing stays with a model that does
 * (owner, 2026-11-29). A service that needs a picture must inject this slot,
 * not the text one, or it breaks the day the text provider changes.
 */
export const ENGINE_IMAGE_PROVIDER = Symbol('ENGINE_IMAGE_PROVIDER');
/**
 * Live-provider flag, separate from `CONTENT_ENGINE_ENABLED` on purpose.
 *
 * Turning the engine on must not, by itself, authorize spending money. The
 * pipeline runs end to end against a fake provider with the engine enabled and
 * this off; only this flag — plus a key, a model and a configured price — makes
 * a paid call possible.
 */
export const ENGINE_LIVE_PROVIDER_ENABLED = 'ENGINE_LIVE_PROVIDER_ENABLED';

/**
 * Evidence retrieval, flagged separately from the engine and from live
 * generation.
 *
 * Retrieval is its own external dependency with its own failure modes and its
 * own (small) cost, so it gets its own switch. Off means every claim resolves
 * UNRESOLVED and reaches a human — the behaviour the first smoke test ran under.
 */
export const ENGINE_EVIDENCE_RETRIEVAL_ENABLED =
  'ENGINE_EVIDENCE_RETRIEVAL_ENABLED';

/**
 * Which search the fact stage retrieves from, once retrieval is on: `wigolo`
 * (the default, as before), `serper` (Google search via Serper.dev, with
 * `ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY`), or `brave` (paused unless
 * `ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED=true`).
 */
export const ENGINE_EVIDENCE_RETRIEVAL_PROVIDER =
  'ENGINE_EVIDENCE_RETRIEVAL_PROVIDER';

/**
 * The model that reads retrieved sources against a claim. Falls back to the
 * quality model; with neither, sources stay `mentions` and no claim advances.
 */
export const ENGINE_FACT_ASSESSMENT_MODEL = 'ENGINE_FACT_ASSESSMENT_MODEL';

/** Feature flag. Absent or falsy means the engine is off. */
export const CONTENT_ENGINE_ENABLED = 'CONTENT_ENGINE_ENABLED';

/**
 * The server's switch for the hourly automatic generation. Off by default, and
 * not enough by itself: the owner's own switch in the engine page must be on
 * too. With either off, no batch starts without a person.
 */
export const ENGINE_AUTOPILOT_ENABLED = 'ENGINE_AUTOPILOT_ENABLED';

/**
 * Candidate media enrichment (roadmap §30.22 Track B). Off by default, and
 * nothing in Phase 1 reads it to spend: it exists so a later stage has one
 * switch that is already known to default closed.
 */
export const ENGINE_MEDIA_ENRICHMENT_ENABLED =
  'ENGINE_MEDIA_ENRICHMENT_ENABLED';

/** AI image generation, separate from enrichment because it is paid. Off by default. */
export const ENGINE_IMAGE_GENERATION_ENABLED =
  'ENGINE_IMAGE_GENERATION_ENABLED';

/** AI image editing (e.g. Odd Piece V2 part swaps), separate from enrichment because it is paid. Off by default. */
export const ENGINE_IMAGE_EDITING_ENABLED = 'ENGINE_IMAGE_EDITING_ENABLED';

/** AI image segmentation (e.g. Odd Piece V2 hotspot polygons), separate from enrichment because it is paid/external. Off by default. */
export const ENGINE_IMAGE_SEGMENTATION_ENABLED =
  'ENGINE_IMAGE_SEGMENTATION_ENABLED';

/**
 * Optional Wigolo image discovery. Off by default. Discovery is never proof of
 * rights, and Wigolo is not free to run (a local browser engine and subprocess).
 */
export const ENGINE_MEDIA_DISCOVERY_WIGOLO_ENABLED =
  'ENGINE_MEDIA_DISCOVERY_WIGOLO_ENABLED';

/**
 * Wikimedia Commons image discovery. Off by default. Free and keyless, but it
 * is still an outbound call made on a reviewer's behalf, so it is switched on
 * deliberately like every other enrichment strategy. Discovery finds images;
 * it is never proof of rights.
 */
export const ENGINE_MEDIA_DISCOVERY_COMMONS_ENABLED =
  'ENGINE_MEDIA_DISCOVERY_COMMONS_ENABLED';

/**
 * Wikidata image discovery: the picture a subject's own catalogue entry names.
 * Off by default, for the same reason as Commons discovery above.
 */
export const ENGINE_MEDIA_DISCOVERY_WIKIDATA_ENABLED =
  'ENGINE_MEDIA_DISCOVERY_WIKIDATA_ENABLED';

/**
 * Serper.dev API key (Google Images + Web Search). Setting it adds general web
 * image search as a fallback tier (and powers `ENGINE_EVIDENCE_RETRIEVAL_PROVIDER=serper`).
 * Unset means off.
 */
export const ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY =
  'ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY';

/**
 * Explicit opt-in switch for Brave Search (paused by default in favour of
 * Serper; kept without deletion so Brave can be re-enabled if needed).
 */
export const ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED =
  'ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED';

/**
 * Brave Search API key. Only active when `ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED=true`.
 */
export const ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY =
  'ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY';

/**
 * Looking at each found image before it is used: does it show, in readable
 * text, the answer the question asks for? Off by default — every look is a
 * paid model call. `ENGINE_MEDIA_VISION_MODEL` overrides the quality model.
 */
export const ENGINE_MEDIA_VISION_CHECK_ENABLED =
  'ENGINE_MEDIA_VISION_CHECK_ENABLED';
export const ENGINE_MEDIA_VISION_MODEL = 'ENGINE_MEDIA_VISION_MODEL';

/**
 * Listening to a slot's YouTube results by link, to choose the recording and
 * its start and end. The key is the switch: absent, the reviewer chooses by
 * hand. Kept apart from `GEMINI_API_KEY`, which also moves the game's voice
 * judge to another provider. Needs `gemini/<model>` in `ENGINE_MODEL_PRICING`.
 */
export const ENGINE_YOUTUBE_LISTEN_API_KEY = 'ENGINE_YOUTUBE_LISTEN_API_KEY';
export const ENGINE_YOUTUBE_LISTEN_MODEL = 'ENGINE_YOUTUBE_LISTEN_MODEL';

/** Identifies this deployment to image providers that require it. Optional. */
export const ENGINE_MEDIA_DISCOVERY_USER_AGENT =
  'ENGINE_MEDIA_DISCOVERY_USER_AGENT';

/**
 * Money is integer **micros of SAR** everywhere — 1 SAR = 1_000_000 micros.
 *
 * Floats are not allowed near a spending cap. `0.1 + 0.2 !== 0.3` is a rounding
 * curiosity in a report and a budget breach in a ledger, and Mongo's `$inc`
 * on a double compounds it across every concurrent reservation.
 */
export const MICROS_PER_SAR = 1_000_000;

export const sarToMicros = (sar: number): number =>
  Math.ceil(sar * MICROS_PER_SAR);
export const microsToSar = (micros: number): number => micros / MICROS_PER_SAR;

/** Default monthly cap (roadmap §30.2). Overridable by configuration. */
export const DEFAULT_MONTHLY_CAP_SAR = 100;

/** A single batch may never consume the whole month by default. */
export const DEFAULT_BATCH_CAP_SAR = 25;

/**
 * Job states.
 *
 * `cancelled` and `failed` are terminal; `completed` is terminal. Everything
 * else is resumable, which is what makes crash recovery a re-lease rather than
 * a restart.
 */
export const ENGINE_JOB_STATUSES = [
  'queued',
  'leased',
  'awaiting_review',
  'completed',
  'failed',
  'cancelled',
] as const;
export type EngineJobStatus = (typeof ENGINE_JOB_STATUSES)[number];

export const TERMINAL_JOB_STATUSES: readonly EngineJobStatus[] = [
  'awaiting_review',
  'completed',
  'failed',
  'cancelled',
];

export const isTerminal = (status: EngineJobStatus): boolean =>
  TERMINAL_JOB_STATUSES.includes(status);

/** How long a worker may hold a job before another may steal the lease. */
export const DEFAULT_LEASE_MS = 5 * 60_000;

/**
 * How long a call that writes questions may take: a batch of 30 can need about
 * three minutes. Every other call keeps its own, shorter limit.
 *
 * Below 300 s on purpose. These calls do not stream, so the headers arrive only
 * with the whole answer, and Node's fetch stops waiting for headers after 300 s.
 * The run renews its lease while the call is in flight.
 */
export const GENERATION_REQUEST_TIMEOUT_MS = 280_000;

/**
 * Hard retry ceiling. Every attempt reserves budget again, so an unbounded
 * retry loop is an unbounded bill — the cap and this number are one safety
 * mechanism, not two.
 */
export const MAX_JOB_ATTEMPTS = 3;

/** How long a job released for a retry lets the admin's other jobs go first. */
export const JOB_RETRY_DELAY_MS = 60_000;

/** Durable checkpoints for the Phase 1 pipeline. */
export const ENGINE_PIPELINE_STAGES = [
  'pending',
  'context_resolved',
  'generated',
  'screened',
  'verified',
  'compatibility_checked',
  'judged',
  // Media planning (§30.22 decision 2, step 6): after the free checks and the
  // quality judgement, before the human. Additive — jobs checkpointed before
  // it existed simply never carry it.
  'media_enriched',
  'awaiting_review',
  'provider_outcome_ambiguous',
] as const;
export type EnginePipelineStage = (typeof ENGINE_PIPELINE_STAGES)[number];

/** Ledger entry lifecycle. */
export const COST_ENTRY_STATUSES = [
  'reserved',
  'reconciled',
  'released',
  'orphaned',
] as const;
export type CostEntryStatus = (typeof COST_ENTRY_STATUSES)[number];

/**
 * Why a call's usage is what the ledger says it is.
 *
 * `unknown-timeout` is the honest one: the provider may or may not have billed
 * us, and nothing observable settles it. See `EngineBudgetService` for how that
 * is accounted.
 */
export const USAGE_SOURCES = [
  'reported',
  'estimated',
  'unknown-timeout',
  /**
   * The provider refused the request before running it — an HTTP error with
   * an error body, not a dropped connection. Nothing was inferred and nothing
   * is billed, so the reservation is released rather than charged. Only an
   * explicit provider rejection may use this; anything ambiguous stays
   * `unknown-timeout`, which charges in full.
   */
  'provider-rejected',
] as const;
export type UsageSource = (typeof USAGE_SOURCES)[number];

export class BudgetExceededError extends Error {
  constructor(
    readonly scope: 'batch' | 'monthly',
    readonly requestedMicros: number,
    readonly availableMicros: number,
  ) {
    super(
      `Content engine ${scope} budget would be exceeded: requested ${requestedMicros} micros, ${availableMicros} available`,
    );
  }
}

export class PricingUnavailableError extends Error {
  constructor(
    readonly provider: string,
    readonly model: string,
  ) {
    // Fail closed. A missing price is not "free" — it is "unknown", and
    // spending against an unknown rate is exactly how a cap stops meaning
    // anything.
    super(
      `No configured pricing for ${provider}/${model}; refusing to reserve budget`,
    );
  }
}

export class EngineDisabledError extends Error {
  constructor() {
    super(`${CONTENT_ENGINE_ENABLED} is not enabled`);
  }
}

export class LeaseLostError extends Error {
  constructor(
    readonly jobId: string,
    readonly epoch: number,
  ) {
    super(`Lease epoch ${epoch} is no longer current for job ${jobId}`);
  }
}

/**
 * What the provider reported about a completion, kept as evidence. Metadata
 * only: never prompt text, model reasoning, generated content or credentials.
 */
export interface ProviderCompletionEvidence {
  finishReason?: string;
  nativeFinishReason?: string;
  promptTokens?: number;
  completionTokens?: number;
  cacheCreationTokens?: number;
  cacheReadTokens?: number;
  /** Already included in `completionTokens`; recorded, never billed twice. */
  reasoningTokens?: number;
  /** Provider's own charge in USD credits. Observation only. */
  providerReportedCostUsd?: number;
  generationId?: string;
}

/** من أول نغمة: no pinned song and no store song of the Scope is left. */
export const FIRST_NOTE_SONGS_EXHAUSTED = 'FIRST_NOTE_SONGS_EXHAUSTED';

export const PROVIDER_OUTPUT_TOKENS_EXHAUSTED =
  'PROVIDER_OUTPUT_TOKENS_EXHAUSTED';

/**
 * The provider ran the request to its output ceiling and returned no visible
 * content — e.g. a reasoning model that spent every allowed token thinking.
 *
 * Not ambiguous: the request completed (HTTP 200), the provider reported its
 * usage and a `length` finish, so the cost is known and settled exactly. Not
 * transient either: the identical request would exhaust the identical ceiling,
 * so it is failed deterministically and never retried automatically.
 */
export class ProviderOutputTokensExhaustedError extends Error {
  readonly code = PROVIDER_OUTPUT_TOKENS_EXHAUSTED;

  constructor(
    readonly stage: string,
    readonly evidence: ProviderCompletionEvidence,
  ) {
    super(
      `${PROVIDER_OUTPUT_TOKENS_EXHAUSTED} during ${stage}: ` +
        `finish_reason=${evidence.finishReason ?? 'unknown'}, ` +
        `native_finish_reason=${evidence.nativeFinishReason ?? 'unknown'}, ` +
        `prompt_tokens=${evidence.promptTokens ?? 'unknown'}, ` +
        `completion_tokens=${evidence.completionTokens ?? 'unknown'}, ` +
        `reasoning_tokens=${evidence.reasoningTokens ?? 'unknown'}`,
    );
  }
}

/**
 * Reads the adapter's structural flag for a token-exhausted empty completion,
 * without importing infrastructure classes. Returns the exact billable usage
 * and the evidence, or `null` when the error is anything else.
 */
export function outputTokensExhaustion(error: unknown): {
  usage: {
    promptTokens: number;
    completionTokens: number;
    cacheCreationTokens?: number;
    cacheReadTokens?: number;
  };
  evidence: ProviderCompletionEvidence;
} | null {
  const candidate = error as {
    outputTokensExhausted?: unknown;
    billableUsage?: {
      promptTokens?: unknown;
      completionTokens?: unknown;
      cacheCreationTokens?: number;
      cacheReadTokens?: number;
    };
    evidence?: ProviderCompletionEvidence;
  } | null;
  if (candidate?.outputTokensExhausted !== true) return null;
  const promptTokens = candidate.billableUsage?.promptTokens;
  const completionTokens = candidate.billableUsage?.completionTokens;
  if (
    typeof promptTokens !== 'number' ||
    typeof completionTokens !== 'number' ||
    !Number.isFinite(promptTokens) ||
    !Number.isFinite(completionTokens) ||
    promptTokens < 0 ||
    completionTokens <= 0
  ) {
    return null;
  }
  return {
    usage: { ...candidate.billableUsage, promptTokens, completionTokens },
    evidence: candidate.evidence ?? {},
  };
}

/** Evidence attached to any failure, for diagnostics only. */
export function providerEvidenceOf(
  error: unknown,
): ProviderCompletionEvidence | undefined {
  const evidence = (error as { evidence?: ProviderCompletionEvidence } | null)
    ?.evidence;
  return evidence && typeof evidence === 'object' ? evidence : undefined;
}

/** A provider call may have been billed, so retrying it automatically is unsafe. */
export class AmbiguousProviderOutcomeError extends Error {
  constructor(
    readonly stage: string,
    readonly causeMessage: string,
  ) {
    super(`Ambiguous provider outcome during ${stage}: ${causeMessage}`);
  }
}

/**
 * The candidate statuses the review queue lists and a person can decide on.
 * The media stage plans every one of them, so none reaches a reviewer without
 * a media record.
 */
export const REVIEWABLE_PIPELINE_STATUSES = [
  'awaiting_review',
  'fact_blocked',
  'screened_pass',
] as const;

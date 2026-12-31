import apiClient from "@/lib/api/client";
import type {
  InboxEntry,
  InboxSection,
  MediaLibraryEntry,
  MediaLibrarySuggestions,
  PlayerFacesCatalog,
  QualityRubric,
  ReviewCandidate,
  SpendingSummary,
  VehiclePhotoImportSummary,
} from "./types";
import type {
  ChallengeType,
  ContentItem,
  Scope,
} from "@/features/world-management/types";

const unwrap = async <T>(request: Promise<{ data: { data: T } }>) =>
  (await request).data.data;

export const listCandidates = (params: Record<string, string | undefined>) =>
  unwrap<ReviewCandidate[]>(
    apiClient.get("/admin/content-engine/candidates", { params }),
  );

/** Every question waiting for the owner, ordered; no row limit. */
export const getInbox = (query: { worldKey?: string; mechanicKey?: string }) =>
  unwrap<{ entries: InboxEntry[]; counts: Record<InboxSection, number> }>(
    apiClient.get("/admin/content-engine/candidates/inbox", { params: query }),
  );

/** The cards for up to 20 inbox ids, in that order; a decided one is left out. */
export const getInboxCards = (ids: string[]) =>
  unwrap<ReviewCandidate[]>(
    apiClient.get("/admin/content-engine/candidates/inbox/cards", {
      params: { ids: ids.join(",") },
    }),
  );

export const getCandidate = (candidateId: string) =>
  unwrap<ReviewCandidate>(
    apiClient.get(`/admin/content-engine/candidates/${candidateId}`),
  );

/** Existing admin-only endpoints; these never use player-facing content APIs. */
export const getOverlapContentItem = (id: string) =>
  unwrap<ContentItem>(
    apiClient.get(`/admin/content-items/${encodeURIComponent(id)}`),
  );
export const getOverlapScope = (id: string) =>
  unwrap<Scope>(apiClient.get(`/admin/scopes/${encodeURIComponent(id)}`));
export const getOverlapMechanic = (id: string) =>
  unwrap<ChallengeType>(
    apiClient.get(`/admin/challenge-types/${encodeURIComponent(id)}`),
  );

export const getSpending = (jobId: string) =>
  unwrap<SpendingSummary>(
    apiClient.get(`/admin/content-engine/jobs/${jobId}/spending`),
  );

export const editCandidate = (
  candidateId: string,
  data: {
    expectedRevision: number;
    draft: Record<string, unknown>;
    factualClaims: string[];
    explanation: string;
  },
) =>
  unwrap<ReviewCandidate>(
    apiClient.patch(`/admin/content-engine/candidates/${candidateId}`, data),
  );

export const assessCandidate = (
  candidateId: string,
  data: {
    expectedRevision: number;
    factualState: string;
    factualExplanation: string;
    evidence: Array<{ url: string; title?: string }>;
    quality: QualityRubric;
  },
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(
      `/admin/content-engine/candidates/${candidateId}/assessment`,
      data,
    ),
  );

export const approveCandidate = (
  candidateId: string,
  data: Record<string, unknown>,
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(
      `/admin/content-engine/candidates/${candidateId}/approve`,
      data,
    ),
  );

export const rejectCandidate = (
  candidateId: string,
  data: { note?: string } & Record<string, unknown>,
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(
      `/admin/content-engine/candidates/${candidateId}/reject`,
      data,
    ),
  );

export const rescreenCandidate = (
  candidateId: string,
  expectedRevision: number,
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(`/admin/content-engine/candidates/${candidateId}/rescreen`, {
      expectedRevision,
    }),
  );

export const createCanonicalDraft = (
  candidateId: string,
  expectedRevision: number,
  shown?: { searchContradictionShown?: boolean },
) =>
  unwrap<{ contentItemId: string; status: "draft"; alreadyCreated: boolean }>(
    apiClient.post(
      `/admin/content-engine/candidates/${candidateId}/create-draft`,
      { expectedRevision, ...shown },
    ),
  );

export const publishCandidateReady = (
  candidateId: string,
  expectedRevision: number,
  shown?: { searchContradictionShown?: boolean },
) =>
  unwrap<ContentItem>(
    apiClient.post(`/admin/content-engine/candidates/${candidateId}/publish-ready`, { expectedRevision, ...shown }),
  );

export interface BulkApproveAndPublishItem {
  candidateId: string;
  expectedRevision: number;
  mediaReviewRevision?: number;
  approveComposerMedia?: boolean;
  /** Only from a screen that drew the search's disagreement beside this tap. */
  searchContradictionShown?: boolean;
  /** «عجبني»: only from its own tap on this question. */
  favourite?: boolean;
}

export interface BulkApproveAndPublishItemResult {
  candidateId: string;
  status: "approved" | "failed";
  contentItemId?: string;
  errorCode?: string;
  errorMessage?: string;
  /** Set when the question moved on since this card loaded. */
  currentRevision?: number;
}

export interface BulkApproveAndPublishResponse {
  results: BulkApproveAndPublishItemResult[];
  approvedCount: number;
  failedCount: number;
}

export const bulkApproveAndPublishCandidates = (
  candidates: BulkApproveAndPublishItem[],
) =>
  unwrap<BulkApproveAndPublishResponse>(
    apiClient.post("/admin/content-engine/candidates/bulk-approve-and-publish", {
      candidates,
    }),
  );

/** A batch request: the authorable combination plus how many candidates. */
export type RyoRequestedDifficulty =
  "mixed" | "easy" | "medium" | "relatively_difficult";

export interface EngineJobRequest {
  mechanicKey: string;
  worldKey: string;
  scopeKey: string;
  targetCount: number;
  difficulty?: RyoRequestedDifficulty | string;
  batchGuidance?: string;
  /**
   * One intentional New Batch action. Sent unchanged to Preflight and Submit,
   * and reused for a retry, so the server treats it as the same batch; a new
   * value makes an otherwise identical request an independent batch.
   */
  batchIntentId?: string;
  /**
   * The families this batch may draw from. Sent unchanged to Preflight and
   * Submit: it is part of the specification the plan is seeded from, so a
   * value that differs between the two makes the plan drift.
   */
  familyKeys?: string[];
}

/** One family a batch could draw from, as the engine offers it for choosing. */
export interface EngineScopeFamily {
  familyKey: string;
  name: string;
  fit: string;
  modality: string | null;
  /** The engine draws this one itself: no model call, no judge, no cost. */
  free: boolean;
}

export interface EngineScopeFamilies {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  families: EngineScopeFamily[];
}

export interface EngineSubmitJobRequest extends EngineJobRequest {
  planDigest: string;
}

/**
 * The generator answer mode exactly as the server sends it
 * (`MECHANIC_ANSWER_MODES`). Display-only here; it is never compared.
 */
export type EngineGeneratorAnswerMode =
  | "multiple_choice"
  | "closest"
  | "match";

export interface EngineGenerationSpecification {
  specVersion: number;
  batchIntentId?: string;
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  answerMode: EngineGeneratorAnswerMode;
  targetCount: number;
  difficulty: RyoRequestedDifficulty | null;
  ryoDifficultyTargets: {
    easy: number;
    medium: number;
    relativelyDifficult?: number;
    relatively_difficult?: number;
  } | null;
  batchGuidance: string | null;
  promptVersion: string;
  provider: string;
  generationModel: string;
  qualityModel: string | null;
  temperature: number | null;
  outputTokensPerCandidate: number;
  maxOutputTokens: number;
  contextHash: string;
  ruleSetDigest: string;
}

export interface EngineScopeMechanicOption {
  mechanicKey: string;
  category: "standard" | "signature";
  boundWorldKey: string | null;
  manifestStatus: string;
  generatorSupported: boolean;
  answerMode: EngineGeneratorAnswerMode | null;
  authorable: boolean;
  runtimeCompatible: boolean;
  runtimeTargetResolved: boolean;
  eligible: boolean;
  onBoard: boolean;
  offBoardAuthoringAllowed: boolean;
  boardSlotKeys: string[];
  supportsDifficultySelection: boolean;
  supportedDifficulties: RyoRequestedDifficulty[];
  defaultDifficulty: RyoRequestedDifficulty | null;
  difficultyDeferredReason: string | null;
  blockedCode: string | null;
  blockedReason: string | null;
}

export interface EngineScopeOption {
  scopeKey: string;
  worldKey: string;
  name: string | null;
  runtimeScopeId: string | null;
  runtimeStatus: string | null;
  runtimeTargetResolved: boolean;
  exemplarsPresent: boolean;
  excludedMechanicKeys: string[];
  eligible: boolean;
  blockedCode: string | null;
  blockedReason: string | null;
  mechanics: EngineScopeMechanicOption[];
}

export interface EngineWorldOption {
  worldKey: string;
  name: string | null;
  runtimeWorldId: string | null;
  runtimeStatus: string | null;
  runtimeTargetResolved: boolean;
  eligible: boolean;
  blockedCode: string | null;
  blockedReason: string | null;
  scopes: EngineScopeOption[];
}

export interface EngineMechanicCatalogOption {
  mechanicKey: string;
  aliases: string[];
  name: string | null;
  category: "standard" | "signature";
  boundWorldKey: string | null;
  manifestStatus: string;
  generatorSupported: boolean;
  answerMode: EngineGeneratorAnswerMode | null;
  runtimeChallengeTypeId: string | null;
  runtimeStatus: string | null;
  runtimeTargetResolved: boolean;
  eligible: boolean;
  supportsDifficultySelection: boolean;
  supportedDifficulties: RyoRequestedDifficulty[];
  defaultDifficulty: RyoRequestedDifficulty | null;
  difficultyDeferredReason: string | null;
  experimentalDifficultyDistribution: {
    easy: number;
    medium: number;
    relativelyDifficult?: number;
    relatively_difficult?: number;
  } | null;
  blockedCode: string | null;
  blockedReason: string | null;
}

export interface EngineAuthoringOptions {
  specVersion: number;
  limits: {
    minTargetCount: number;
    maxTargetCount: number;
    maxBatchGuidanceLength: number;
  };
  engine: {
    engineEnabled: boolean;
    provider: string | null;
    generationModel: string | null;
    qualityModel: string | null;
    providerConfigured: boolean;
    generationModelConfigured: boolean;
    qualityModelConfigured: boolean;
    liveProviderEnabled: boolean;
    providerReady: boolean;
    pricingConfigured: boolean;
    estimatedMicros?: number;
    estimatedSar?: number;
    submissionReady: boolean;
    blockedCode: string | null;
    blockedReason: string | null;
  };
  worlds: EngineWorldOption[];
  scopes: EngineScopeOption[];
  mechanics: EngineMechanicCatalogOption[];
}

export interface EnginePreflight {
  resolvable: boolean;
  submissionReady?: boolean;
  planDigest?: string;
  /** With BATCH_EXCEEDS_FAMILY_ROOM or BATCH_REPEATS_ONE_IDEA: the most questions that fit now. */
  maxTargetCount?: number;
  generationPlan?: {
    digest?: string;
    catalogDigest?: string;
    coverageDigest?: string;
    slots?: Array<{
      slotIndex: number;
      familyKey: string;
      familyNameAr: string;
      mode: "exploitation" | "exploration";
      difficulty?: string;
      cognitiveTask?: string;
      creativeAngle?: string;
      mechanicFit?: string;
      selectionReason?: string;
    }>;
    diversityMetrics?: {
      exploitationCount: number;
      explorationCount: number;
      distinctFamiliesCount: number;
      diagnostics: string[];
    };
    [key: string]: unknown;
  };
  generationSpec?: EngineGenerationSpecification;
  contextHash?: string;
  ruleSetDigest?: string;
  estimatedMicros?: number;
  estimatedSar?: number;
  totalEstimatedMicros?: number;
  totalEstimatedSar?: number;
  generationEstimatedMicros?: number;
  conditionalJudgeEstimatedMicros?: number;
  maxJudgeEstimatedMicros?: number;
  judgeEligible?: boolean;
  pricingConfigured: boolean;
  liveProviderEnabled: boolean;
  engineEnabled: boolean;
  providerConfigured?: boolean;
  providerReady?: boolean;
  onBoard?: boolean;
  offBoardAuthoringAllowed?: boolean;
  boardSlotKeys?: string[];
  withinBatchCap?: boolean;
  withinMonthlyBudget?: boolean;
  generatorSupported?: boolean;
  budget: {
    periodKey: string;
    capMicros: number;
    spentMicros: number;
    reservedMicros: number;
    availableMicros: number;
  };
  diagnostic?: {
    code: string;
    message: string;
  };
  blockedCode?: string;
  blockedReason?: string;
  /** Balances too low for what the batch may need; it can still be submitted. */
  creditNotices?: EngineCreditNotice[];
  ruleConflicts?: Array<{
    field: string;
    message: string;
    sources?: string[];
  }>;
}

export type EngineLifecycleStatus =
  | "queued"
  | "leased"
  | "awaiting_review"
  | "completed"
  | "failed"
  | "cancelled";

/** A paid service the batch found spent, or too low for what it may need. */
export interface EngineCreditNotice {
  service: "serper" | "brave" | "openrouter";
  state: "spent" | "low";
}

export interface EngineJobShortfall {
  target: number;
  produced: number;
  /** What most of the dropped questions were dropped for. */
  reason: "missing_picture" | "missing_audio" | "duplicate" | "failed_check" | "service_down" | "generation" | "used_up";
  /** Why it stopped trying, when it was not the two-round limit. */
  stoppedBy: "budget" | "generation" | "service_down" | "used_up" | null;
}

export interface EngineJobStatus {
  jobId: string;
  worldKey?: string;
  scopeKey?: string;
  mechanicKey?: string;
  targetCount?: number;
  status: EngineLifecycleStatus | string;
  /** Its place among this admin's waiting batches, 1 being next; null when it is not waiting its turn. */
  queuePosition?: number | null;
  pipelineStage: string;
  attempts: number;
  cancellationRequested: boolean;
  awaitingReviewReason: string | null;
  /** How far short of its target the batch ended, and why; null when it did not. */
  shortfall?: EngineJobShortfall | null;
  creditNotices?: EngineCreditNotice[];
  /** Other things to know of the batch, already in Arabic. */
  notes?: string[];
  /** Answered searches: paid by purpose, and reused; null for an older batch. */
  searchUsage?: { factSearches: number; pictureSearches: number; cacheHits: number } | null;
  lastError: string | null;
  specVersion?: number | null;
  generationSpec?: EngineGenerationSpecification | null;
  planDigest?: string | null;
  pinnedPlan?: {
    digest?: string;
    catalogDigest?: string;
    coverageDigest?: string;
    slots?: Array<{
      slotIndex: number;
      familyKey: string;
      familyNameAr: string;
      mode: "exploitation" | "exploration";
      difficulty?: string;
      cognitiveTask?: string;
      creativeAngle?: string;
      mechanicFit?: string;
      selectionReason?: string;
    }>;
    diversityMetrics?: {
      exploitationCount: number;
      explorationCount: number;
      distinctFamiliesCount: number;
      diagnostics: string[];
    };
    [key: string]: unknown;
  } | null;
  provenanceComplete?: boolean;
  createdBy?: string | null;
  createdByEmail?: string | null;
  lastExecutedBy?: string | null;
  lastExecutedByEmail?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  candidates: Record<string, number>;
  spentMicros: number;
  spentSar: number;
  outstandingReservedMicros: number;
  providerCalls: number;
}

export interface EngineJobListResponse {
  items: EngineJobStatus[];
  nextCursor: string | null;
}

export interface EngineJobListQuery {
  cursor?: string;
  limit?: number;
  status?: string;
  worldKey?: string;
  scopeKey?: string;
  mechanicKey?: string;
  /** Exact New Batch intent: the job recorded for it, if any. */
  batchIntentId?: string;
}

/**
 * Normalizes operator batch guidance consistently with backend
 * `normalizeBatchGuidance` (CRLF -> LF, trim, empty -> undefined).
 */
export const normalizeBatchGuidanceInput = (
  raw: string | null | undefined,
): string | undefined => {
  if (typeof raw !== "string") return undefined;
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  return normalized.length > 0 ? normalized : undefined;
};

/**
 * Mints a batch intent id (accepted by the backend as 8-64 characters of
 * letters, digits, "-" or "_"). `randomUUID` needs a secure context; the
 * fallback keeps the same entropy without it.
 */
export const createBatchIntentId = (): string => {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === "function") return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

/** Read-only server-derived authoring options. */
export const getAuthoringOptions = () =>
  unwrap<EngineAuthoringOptions>(
    apiClient.get("/admin/content-engine/options"),
  );

/** Read-only: what it would cost and whether it is even authorable. */
/** One (Scope, family) pair and how little of it the library holds. */
export interface EngineCoverageGap {
  scopeKey: string;
  familyKey: string;
  familyName: string;
  mechanicKey: string;
  fit: string;
  /** Questions with real evidence of human approval — what a player is served. */
  approved: number;
  free: boolean;
}

export interface EngineCoverageGaps {
  worldKey: string;
  scopesRead: number;
  gaps: EngineCoverageGap[];
  /** Scopes whose inventory could not be counted; never reported as empty. */
  unreadable: { scopeKey: string; reason: string }[];
}

export const listCoverageGaps = (query: { worldKey: string; limit?: number }) =>
  unwrap<EngineCoverageGaps>(
    apiClient.get("/admin/content-engine/coverage-gaps", { params: query }),
  );

/** The engine's own explanation of a problem: Arabic, with a fix for setup problems. */
export interface EngineExplanation {
  code: string;
  message: string;
  fix: string | null;
  /** The engine's English text, for «تفاصيل تقنية» only. */
  raw: string;
}

export type EngineInventoryPhase = "running" | "stalled" | "done" | "failed" | "cancelled";

export interface EngineInventoryRow {
  worldKey: string;
  scopeKey: string;
  scopeName: string | null;
  mechanicKey: string;
  mechanicName: string | null;
  /** Questions a Match can draw for this challenge now; null only when unreadable. Never shown as 0. */
  ready: number | null;
  unreadableReason: string | null;
  /** Questions that serve the target Matches; null when nothing plays this challenge. */
  need: number | null;
  shortfall: number;
  /**
   * Of the shortfall, what is worth asking for now: less what waits for a
   * decision, zero while paused or being made. Absent from a server older
   * than the page.
   */
  askable?: number;
  /** Matches `ready` still serves, at most the target; null when unknown. */
  matchesLeft: number | null;
  /** No family is open here: the engine will not generate. */
  paused: boolean;
  awaitingReview: number;
  latestJob: null | {
    jobId: string;
    status: EngineJobStatus["status"];
    phase: EngineInventoryPhase;
    generated: number;
    targetCount: number;
    stalled: boolean;
    resumable: boolean;
    lastError: EngineExplanation | null;
    createdAt: string | null;
    lastProgressAt: string | null;
  };
}

export interface EngineInventory {
  worldKey: string | null;
  /** The runtime World's id after alias resolution; null when it has none. */
  worldId?: string | null;
  generatedAt: string;
  targetMatches: number;
  stallThresholdMinutes: number;
  engine: { submissionReady: boolean; problem: EngineExplanation | null };
  limits: { minTargetCount: number; maxTargetCount: number };
  /** Most urgent first; unreadable rows last. */
  rows: EngineInventoryRow[];
  unreadable: { worldKey: string; scopeKey: string; reason: string }[];
}

/**
 * Read-only: what each challenge on each World's board holds, what it needs to
 * serve `matches` Matches, and its latest batch. Every World without `worldKey`.
 */
export const getInventory = (query: { worldKey?: string; matches?: number } = {}) =>
  unwrap<EngineInventory>(
    apiClient.get("/admin/content-engine/inventory", {
      params: query,
    }),
  );

/** What the owner sets for the hourly automatic generation. */
export interface AutopilotSettings {
  enabled: boolean;
  dailyMoneySar: number;
  dailySearches: number;
  maxWaiting: number;
  stockTarget: number;
  mechanicKeys: string[];
  /** Worlds left out: a new one is in from its first day. */
  excludedWorldKeys: string[];
}

/** Why its last round started nothing. */
export type AutopilotStop =
  | "waiting_full"
  | "day_money"
  | "day_searches"
  | "busy"
  | "engine_refused"
  | "inbox_unreadable"
  | "nothing_to_ask";

export interface AutopilotRound {
  startedAt: string;
  /** Null while it runs, and for good if its server died. */
  finishedAt: string | null;
  stop: AutopilotStop | null;
  batches: Array<{ worldKey: string; asked: number }>;
  /** The engine's own refusal. */
  problem: EngineExplanation | null;
}

/** One challenge in one Scope, or one family of it. */
export interface AutopilotTarget {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  familyKey?: string;
}

/** What only the owner, or new families, can bring back to the rounds. */
export interface AutopilotHold extends Omit<AutopilotTarget, "familyKey"> {
  /** Null: the whole cell. */
  familyKey: string | null;
  familyName: string | null;
  state: "stopped" | "needs_families";
  reasonCode: string | null;
  detail: { produced: number; asked: number } | { approved: number; decided: number } | null;
  problem: EngineExplanation | null;
}

export interface AutopilotView {
  /** The server's own switch. With it off nothing automatic runs. */
  serverKey: boolean;
  settings: AutopilotSettings;
  limits: Record<"dailyMoneySar" | "dailySearches" | "maxWaiting" | "stockTarget", readonly [min: number, max: number]>;
  /** What automatic batches used since midnight in Riyadh. */
  today: { spentMicros: number; searches: number };
  /** Questions that wait for a decision; null when they could not be counted. */
  waiting: number | null;
  lastRound: AutopilotRound | null;
  holds: AutopilotHold[];
  mechanicChoices: string[];
}

const AUTOPILOT_PATH = "/admin/content-engine/autopilot";

export const getAutopilot = () => unwrap<AutopilotView>(apiClient.get(AUTOPILOT_PATH));

/** Only what changed; the answer is the whole view. */
export const updateAutopilot = (patch: Partial<AutopilotSettings>) =>
  unwrap<AutopilotView>(apiClient.patch(AUTOPILOT_PATH, patch));

/** «رجّعها»: back in the rounds, counted from now. */
export const resumeAutopilot = (target: AutopilotTarget) =>
  unwrap<AutopilotView>(apiClient.post(`${AUTOPILOT_PATH}/resume`, target));

const MEDIA_FETCH_SERVICE_PATH = "/admin/content-engine/media-fetch-service";

/** The owner's machine that brings the YouTube clips, as the server sees it. */
export interface MediaFetchServiceStatus {
  state: "not-linked" | "never-seen" | "ok" | "silent" | "refused";
  linked: boolean;
  linkedAt: string | null;
  lastSeenAt: string | null;
  /** Questions whose clip waits for it. */
  waiting: number;
}

export const getMediaFetchService = () =>
  unwrap<MediaFetchServiceStatus>(apiClient.get(MEDIA_FETCH_SERVICE_PATH));

export const linkMediaFetchService = (code: string) =>
  unwrap<MediaFetchServiceStatus>(apiClient.post(`${MEDIA_FETCH_SERVICE_PATH}/link`, { code }));

export const revokeMediaFetchService = () =>
  unwrap<MediaFetchServiceStatus>(apiClient.post(`${MEDIA_FETCH_SERVICE_PATH}/revoke`, {}));

/** This month's engine money, in micros (millionths of a riyal). */
export interface EngineBudget {
  periodKey: string;
  capMicros: number;
  spentMicros: number;
  reservedMicros: number;
}

export const getEngineBudget = () => unwrap<EngineBudget>(apiClient.get("/admin/content-engine/budget"));

/** One World's inventory in figures; cells split into empty / short / full / unreadable. */
export interface EngineWorldSummary {
  worldKey: string;
  worldId: string | null;
  worldName: string | null;
  cells: number;
  emptyCells: number;
  belowTarget: number;
  fullCells: number;
  unreadableCells: number;
  /** Questions still missing across the readable cells. */
  shortfall: number;
  /** Matches the weakest readable cell still serves; null when none is known. */
  matchesLeft: number | null;
  readyTotal: number;
  awaitingReview: number;
  runningJobs: number;
  stalledJobs: number;
  unreadableScopes: number;
}

export interface EngineInventorySummary {
  generatedAt: string;
  targetMatches: number;
  /** Poorest first. */
  worlds: EngineWorldSummary[];
}

export const getInventorySummary = (matches: number) =>
  unwrap<EngineInventorySummary>(
    apiClient.get("/admin/content-engine/inventory/summary", { params: { matches } }),
  );

export const listScopeFamilies = (query: {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
}) =>
  unwrap<EngineScopeFamilies>(
    apiClient.get("/admin/content-engine/families", { params: query }),
  );

export const preflightJob = (data: EngineJobRequest) =>
  unwrap<EnginePreflight>(
    apiClient.post("/admin/content-engine/jobs/preflight", data),
  );

/** Idempotent server-side: the same combination resolves to one job. */
export const submitJob = (data: EngineSubmitJobRequest) =>
  unwrap<{
    jobId: string;
    created: boolean;
    contextHash: string;
    planDigest?: string;
    specVersion?: number;
    generationSpec?: EngineGenerationSpecification | null;
    createdBy?: string;
    createdByEmail?: string;
  }>(apiClient.post("/admin/content-engine/jobs", data));

/** Explicitly runs the targeted queued job. Never triggers untargeted run-next. */
export const runJob = (jobId: string) =>
  unwrap<{ jobId: string | null; alreadyRunning: boolean }>(
    apiClient.post(`/admin/content-engine/jobs/${jobId}/run`, {}),
  );

/** Explicitly runs the targeted queued job via `/jobs/run` with `{ jobId }`. */
export const runNextJob = (jobId: string) =>
  unwrap<{ jobId: string | null; alreadyRunning: boolean }>(
    apiClient.post("/admin/content-engine/jobs/run", { jobId }),
  );

/** Read-only paginated job list ordered newest-first. */
export const listJobs = (params?: EngineJobListQuery) =>
  unwrap<EngineJobListResponse>(
    apiClient.get("/admin/content-engine/jobs", { params }),
  );

export const getJobStatus = (jobId: string) =>
  unwrap<EngineJobStatus>(apiClient.get(`/admin/content-engine/jobs/${jobId}`));

export const cancelJob = (jobId: string) =>
  unwrap<boolean>(
    apiClient.post(`/admin/content-engine/jobs/${jobId}/cancel`, {}),
  );

/**
 * §30.22 media-review actions (Phase 3A). Each is CAS'd on
 * `mediaReviewRevision`; a 409 means the candidate's media changed and the
 * reviewer must reload and decide again. The server never accepts a URL: an
 * asset is only ever an uploaded file it verifies and stores itself.
 */
const mediaPath = (candidateId: string, slotKey: string, action: string) =>
  `/admin/content-engine/candidates/${encodeURIComponent(candidateId)}/media/${encodeURIComponent(slotKey)}/${action}`;

export const attachCandidateMedia = (
  candidateId: string,
  slotKey: string,
  expectedMediaReviewRevision: number,
  file: File,
  /** The suggestion these bytes came from (a crop, or a wiki clip sent as WAV). */
  derivedFromUrl?: string,
) => {
  const form = new FormData();
  form.append("expectedMediaReviewRevision", String(expectedMediaReviewRevision));
  if (derivedFromUrl) form.append("derivedFromUrl", derivedFromUrl);
  form.append("asset", file);
  return unwrap<ReviewCandidate>(
    apiClient.post(mediaPath(candidateId, slotKey, "asset"), form),
  );
};

/** Swap the slot's image for one of the suggestions already stored on it. */
export const chooseCandidateMediaSuggestion = (
  candidateId: string,
  slotKey: string,
  data: {
    expectedMediaReviewRevision: number;
    downloadUrl: string;
    /** YouTube only: where the clip starts, when the reviewer says. */
    startSeconds?: number;
    /** With a start: exactly this long. */
    durationSeconds?: number;
  },
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(mediaPath(candidateId, slotKey, "suggestion"), data),
  );

/**
 * Take one of the slot's prepared voice clips: the server attaches it and
 * approves the slot's media review (the revision goes up by 2).
 */
export const choosePreparedClip = (
  candidateId: string,
  slotKey: string,
  data: { expectedMediaReviewRevision: number; audioUrl: string },
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(mediaPath(candidateId, slotKey, "prepared-clips/choose"), data),
  );

export const reviewCandidateMedia = (
  candidateId: string,
  slotKey: string,
  data: {
    expectedMediaReviewRevision: number;
    status: "approved" | "rejected";
    reasonCode?: string;
    explanation?: string;
  },
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(mediaPath(candidateId, slotKey, "review"), data),
  );

export const acknowledgeCandidateMediaRights = (
  candidateId: string,
  slotKey: string,
  data: { expectedMediaReviewRevision: number; note: string },
) =>
  unwrap<ReviewCandidate>(
    apiClient.post(mediaPath(candidateId, slotKey, "rights-acknowledgement"), data),
  );

const LIBRARY_PATH = "/admin/content-engine/media-library";

export const listMediaLibrary = () =>
  unwrap<MediaLibraryEntry[]>(apiClient.get(LIBRARY_PATH));

export const listPlayerFaces = () =>
  unwrap<PlayerFacesCatalog>(apiClient.get(`${LIBRARY_PATH}/player-faces`));

export const addMediaLibraryEntry = (
  fields: { name: string; nameAr?: string; aliases?: string; kind: string },
  file: File,
  options?: { preserveNames?: boolean },
) => {
  const form = new FormData();
  form.append("name", options?.preserveNames ? fields.name : fields.name.trim());
  if (fields.nameAr?.trim()) form.append("nameAr", options?.preserveNames ? fields.nameAr : fields.nameAr.trim());
  if (fields.aliases?.trim()) form.append("aliases", fields.aliases.trim());
  form.append("kind", fields.kind);
  form.append("asset", file);
  return unwrap<MediaLibraryEntry>(apiClient.post(LIBRARY_PATH, form));
};

/** What the licensed providers hold for one subject. Stores nothing. */
export const suggestMediaLibraryPictures = (name: string, kind: string) =>
  unwrap<MediaLibrarySuggestions>(
    apiClient.post(`${LIBRARY_PATH}/suggestions`, { name, kind }),
  );

/** Stores the picture a reviewer chose, with its licence on the record. */
export const adoptMediaLibraryPicture = (input: {
  name: string;
  nameAr?: string;
  kind: string;
  url: string;
  provider: string;
  licenceNote: string;
}) => unwrap<MediaLibraryEntry>(apiClient.post(`${LIBRARY_PATH}/adopt`, input));

export const removeMediaLibraryEntry = (id: string) =>
  unwrap<{ id: string }>(apiClient.delete(`${LIBRARY_PATH}/${encodeURIComponent(id)}`));

export const importVehiclePhotosZip = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return unwrap<VehiclePhotoImportSummary>(
    apiClient.post(`${LIBRARY_PATH}/vehicle-photos/import`, form, {
      timeout: 300_000,
    }),
  );
};

/** How a set of engine batches ended: what reached the owner, and what they kept. */
export interface EngineAcceptanceStats {
  jobs: number;
  generated: number;
  generationFailed: number;
  screenedOut: number;
  reachedReview: number;
  approved: number;
  rejected: number;
  pending: number;
  spentMicros: number;
  /** approved ÷ (approved + rejected); null under `minDecisions`. */
  acceptanceRate: number | null;
  /** Settled batches only: approved for every 20 generated. */
  approvedPer20: number | null;
  /** Settled batches only: spend for each approved question. */
  microsPerApproved: number | null;
}

export interface EngineAcceptance {
  days: number;
  since: string;
  minDecisions: number;
  overall: EngineAcceptanceStats;
  worlds: Array<{ worldKey: string } & EngineAcceptanceStats>;
  cells: Array<{ worldKey: string; scopeKey: string; mechanicKey: string } & EngineAcceptanceStats>;
  /** Families the owner decided on, most «معلومة غلط» first. */
  families?: EngineFamilyAcceptance[];
}

export interface EngineFamilyAcceptance {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  familyKey: string;
  familyName: string | null;
  approved: number;
  rejected: number;
  wrongFacts: number;
  acceptanceRate: number | null;
}

/** Read-only: the last `days` days of batches, per World and per cell. */
export const getAcceptance = (query: { worldKey?: string; days?: number } = {}) =>
  unwrap<EngineAcceptance>(apiClient.get("/admin/content-engine/acceptance", { params: query }));

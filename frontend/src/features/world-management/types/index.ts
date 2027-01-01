/**
 * Transport types for the World Content admin API
 * (World -> Scope -> ChallengeType -> ContentItem).
 *
 * Rules and vocabulary (families, answer modes, slots, board size, answer-mode
 * compatibility, scoring rules) are fetched from the metadata endpoint rather
 * than restated here, so the two sides cannot drift apart.
 */

export type WorldContentStatus = "draft" | "active" | "archived";
export type ContentItemStatus = "draft" | "ready" | "archived";
export type ContentReadiness = "ready" | "limited" | "not_ready";
export type ChallengeFamily = "signature" | "ryo" | "coop" | "relational";
export type WorldChallengeSlotKey = "slot_1" | "slot_2" | "slot_3" | "slot_4";
export type ContentMediaType = "none" | "image" | "audio" | "video";
export type ChallengeAnswerMode =
  | "ryo"
  | "multiple_choice"
  | "closest"
  | "match"
  | "vote"
  | "split"
  | "top_5"
  | "odd_piece"
  | "one_clue"
  | "laqatha"
  | "first_note"
  | "ekshifni"
  | "la_tahriqha"
  /** The canonical ركّبها answer mode. */
  | "rakkibha";
export type ChallengeItemStructure = "discrete_triple" | "continuous";
export type VoteConsensusRule = "exact" | "majority" | "team_match";
export type ContentPattern =
  | "generic"
  | "top_5"
  | "rakkibha"
  | "one_clue"
  | "odd_piece"
  | "laqatha"
  | "first_note"
  | "ekshifni"
  | "la_tahriqha";

export interface ContentAsset {
  url: string;
  altText?: string;
  /** A video clip's length, as the server read it from the file. */
  durationMs?: number;
}

export interface LocalizedText {
  ar: string;
  en?: string;
}

export interface WorldContentIssue {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ReadinessReport {
  readiness: ContentReadiness;
  blockers: WorldContentIssue[];
  warnings: WorldContentIssue[];
}

/** Owned by the mechanic. Media is absent here: it belongs to the ContentItem. */
/**
 * How a mechanic explains itself to players — authored once on the ChallengeType,
 * canonical across every World. Absent on legacy mechanics authored before it
 * existed.
 */
export interface ChallengePresentation {
  inputType: string;
  timerSeconds: number | null;
  soundPack?: string | null;
  revealStyle?: string | null;
}

export interface BoardSlot {
  slotKey: WorldChallengeSlotKey;
  configurationId: string;
  challengeTypeId: string;
  challengeTypeSlug: string;
  family: ChallengeFamily;
  displayName: string;
  answerMode: ChallengeAnswerMode;
  itemStructure: ChallengeItemStructure;
  scoringRuleId: string;
  sortOrder: number;
}

export interface BoardDefinition {
  worldId: string;
  slots: BoardSlot[];
  blockers: WorldContentIssue[];
  warnings: WorldContentIssue[];
}

export interface ScopeCompatibility {
  scopeId: string;
  usableSlots: BoardSlot[];
  excludedSlots: BoardSlot[];
  blockers: WorldContentIssue[];
  warnings: WorldContentIssue[];
}

export interface WorldReadinessReport extends ReadinessReport {
  worldId: string;
  board: BoardDefinition;
  scopeCompatibility: ScopeCompatibility[];
  boardReady: boolean;
  hasRelationalChallenge: boolean;
}

export interface World {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: ContentAsset;
  banner?: ContentAsset;
  /** 16:9 artwork shown behind a question that carries no gameplay media. */
  questionFallback?: ContentAsset | null;
  soundPack?: string | null;
  timerProfile?: string | null;
  toneProfile?: string | null;
  status: WorldContentStatus;
  sortOrder: number;
  scopeCount: number;
  challengeConfigurationCount: number;
  contentItemCount: number;
  readiness: WorldReadinessReport;
}

export interface Scope {
  id: string;
  worldId: string;
  name: string;
  slug: string;
  description?: string;
  image?: ContentAsset;
  excludedChallengeTypeIds: string[];
  status: WorldContentStatus;
  sortOrder: number;
  contentItemCount: number;
  readyContentItemCount: number;
  /**
   * Ready questions per challenge, not just per Scope.
   *
   * A Scope reading forty ready questions can hold none for one of its
   * mechanics, and the board offers that position anyway. Zero is the most
   * useful number here, so every usable challenge appears.
   */
  readyByChallenge?: ScopeChallengeReadyCount[];
  compatibility: ScopeCompatibility;
}

export interface ScopeChallengeReadyCount {
  challengeTypeId: string;
  challengeTypeSlug: string;
  displayName: string;
  ready: number;
}

export interface ChallengeType {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: ContentAsset;
  family: ChallengeFamily;
  itemStructure: ChallengeItemStructure;
  answerMode: ChallengeAnswerMode;
  defaultPresentation: ChallengePresentation;
  scoringRuleId: string;
  status: WorldContentStatus;
  sortOrder: number;
  worldConfigurationCount: number;
  contentItemCount: number;
  readiness: ReadinessReport;
}

export interface WorldChallengeConfiguration {
  id: string;
  worldId: string;
  challengeTypeId: string;
  slotKey: WorldChallengeSlotKey;
  /** Optional player-facing presentation overrides for this World. */
  displayName?: string;
  /** What players see: the label, or the mechanic's own name. */
  effectiveName: string;
  description?: string;
  icon?: ContentAsset;
  sortOrder: number;
  isEnabled: boolean;
  challengeType: Pick<
    ChallengeType,
    | "id"
    | "name"
    | "slug"
    | "family"
    | "answerMode"
    | "itemStructure"
    | "scoringRuleId"
    | "status"
    | "defaultPresentation"
  >;
}

export interface WorldBoard {
  worldId: string;
  configurations: WorldChallengeConfiguration[];
  board: BoardDefinition;
}

export interface ContentAnswerOption {
  id: string;
  label: LocalizedText;
}

export interface ContentAnswerPayload {
  mode: ChallengeAnswerMode;
  options?: ContentAnswerOption[] | null;
  correctOptionId?: string;
  correctValue?: number;
  acceptedTolerance?: number;
  acceptedAnswers?: string[];
  /** «وش المثل؟» only: the words a typed proverb must hold. */
  keyWords?: string[];
  consensusRule?: VoteConsensusRule;
  splitPayload?: { fragments: Array<{ seat: number; clue: LocalizedText }> };
}

export interface ContentItem {
  id: string;
  scopeId: string;
  worldId: string;
  prompt: LocalizedText;
  compatibleChallengeTypeIds: string[];
  media?: { type: ContentMediaType; assets: ContentAsset[] };
  revealMedia?: { type: ContentMediaType; assets: ContentAsset[] };
  answerPayload: ContentAnswerPayload;
  mechanicPayload?: Record<string, unknown>;
  isReusableAcrossSessions: boolean;
  /** «احتياطي»: shown only after this account's other questions run out. */
  isFallback?: boolean;
  /** ISO time the item was stored. */
  createdAt?: string;
  status: ContentItemStatus;
  metadata?: {
    source?: string;
    notes?: string;
    tags?: string[];
    familyKey?: string;
    subject?: string;
    entityId?: string;
    /** Where a clip was taken from. Admin only. */
    mediaSourceUrl?: string;
  };
  readiness: ReadinessReport;
  compatibleFamilies: ChallengeFamily[];
  isSessionReuseExempt: boolean;
}

/**
 * One playable Top 5 entry. `rank` is the whole correctness contract: 1..5 for a
 * real entry, `null` for a trap.
 */
export interface Top5Entry {
  id: string;
  label: string;
  shortLabel?: string;
  media?: ContentAsset;
  rank: number | null;
}

/** "ركّبها" content. The answer lives in answerPayload, never here. */
export interface RakkibhaCandidate {
  localId: string;
  canonicalIdentity: string;
  content?: LocalizedText;
  media: { type: ContentMediaType; assets: ContentAsset[] };
}
export interface RakkibhaPayload {
  variant: "visual-assembly";
  family: "visual-assembly";
  instruction: LocalizedText;
  reference: {
    content?: LocalizedText;
    media: { type: ContentMediaType; assets: ContentAsset[] };
  };
  candidateViews: Array<{
    id: string;
    content?: LocalizedText;
    candidates: RakkibhaCandidate[];
  }>;
  correctCanonicalIdentity: string;
  supportedTeamSizes: number[];
  authorSafetyConfirmation: boolean;
  explanation?: string;
}

export interface Top5Payload {
  variant: "keep-or-give";
  title: string;
  instruction?: string;
  rankingBasis: string;
  sourceLabel: string;
  sourceUrl?: string;
  asOfDate?: string;
  /** Exactly ten: five ranked 1..5 and five traps. */
  entries: Top5Entry[];
  explanation?: string;
}

export type OddPieceDifficulty = "easy" | "medium" | "hard";
export type OddPieceAssetOrigin = "authentic" | "ai-edited";

export interface OddPieceHotspotPoint {
  x: number;
  y: number;
}

export interface OddPieceHotspotProvenance {
  assetOrigin: OddPieceAssetOrigin;
  sourceUrl: string;
  licenceNote?: string;
  editedRegion?: string;
  editModel?: string;
}

export interface OddPieceHotspotImage {
  media: { type: "image"; assets: ContentAsset[] };
  width: number;
  height: number;
  orientation: "landscape" | "portrait" | "square";
  provenance: OddPieceHotspotProvenance;
}

export interface OddPieceHotspotPayload {
  variant: "odd-piece";
  version: 2;
  difficulty: OddPieceDifficulty;
  modifiedImage: OddPieceHotspotImage;
  originalImage: OddPieceHotspotImage;
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  intruderVehicleIdentity: string;
  intruderVehicleLabel: string;
  intruderPartIdentity: string;
  intruderPartLabel: string;
  hotspot: {
    polygon: OddPieceHotspotPoint[];
    /** The second changed area (the other lamp of a pair), when there is one. */
    secondaryPolygon?: OddPieceHotspotPoint[];
    tolerance: number;
  };
}

export interface ScoringRuleOption {
  id: string;
  description: string;
  perfectClearBonusEligible: boolean;
  allowsNegativeDelta: boolean;
  requiresMechanicBinding: boolean;
}

/**
 * Every rule the admin forms need in order to offer only valid choices, served by
 * the backend from the same constants its policies enforce. Nothing in here is
 * restated client-side (roadmap 21).
 */
export interface WorldContentMetadata {
  productionMechanics: Array<{
    slug: string;
    runtimeKey: string;
    family: ChallengeFamily;
    itemStructure: ChallengeItemStructure;
    answerMode: ChallengeAnswerMode;
    matchScoringRuleId: string;
  }>;
  families: Array<{
    value: ChallengeFamily;
    allowedAnswerModes: ChallengeAnswerMode[];
    mustBeExclusive: boolean;
    /** The family's per-item pacing budget, or null when the mechanic decides. */
    defaultTimerSeconds: number | null;
  }>;
  itemStructures: ChallengeItemStructure[];
  scoringRules: ScoringRuleOption[];
  boardSlotCount: number;
  slots: Array<{
    key: WorldChallengeSlotKey;
  }>;
  answerModeCompatibility: Array<{
    challengeAnswerMode: ChallengeAnswerMode;
    itemAnswerModes: ChallengeAnswerMode[];
    contentPattern: ContentPattern;
  }>;
}

export interface OneCluePayload {
  clues: Array<{
    order: number;
    value: number;
    text: LocalizedText;
  }>;
}

export interface LaqathaPayload {
  variant: "laqatha";
  clues: Array<{
    order: number;
    value: number;
    text?: LocalizedText;
    media?: { type: ContentMediaType; assets: ContentAsset[] };
  }>;
}
/**
 * "اكشفني" authoring: six reveal regions over the item's canonical image.
 *
 * `role` is authoring vocabulary and never reaches a player, who sees the
 * numbers 1..6. `shape` is fractions of the source image so one authored mask
 * lands on the same feature on a television and on a phone.
 */
export interface EkshifniPayload {
  variant: "ekshifni";
  regions: Array<{
    localId: string;
    role: string;
    shape: { x: number; y: number; width: number; height: number };
  }>;
}

/**
 * "لا تحرقها" authoring: one dish and its eight ingredient cards.
 *
 * `correct` is explicit on every card rather than inferred from position,
 * because the runtime shuffles the eight before anyone sees them. `localId` is
 * stable across edits so a recorded selection cannot drift onto another card.
 */
export interface LaTahriqhaPayload {
  variant: "la-tahriqha";
  /** Absent means cards. Typed dishes carry pantry keys instead of cards. */
  inputMode?: "cards" | "typed";
  dishName: LocalizedText;
  dishNote?: LocalizedText;
  /** Typed: five distinct pantry canonical keys. */
  ingredientKeys?: string[];
  /** Typed: pantry keys the dish name already mentions (refused as picks). */
  nameKeys?: string[];
  /** Typed: real but non-essential keys (refused as picks, never a burn). */
  extraKeys?: string[];
  /** Always sent; empty for a typed dish. */
  ingredients: Array<{
    localId: string;
    label: LocalizedText;
    correct: boolean;
  }>;
  timerSeconds?: number;
}

export interface FirstNotePayload {
  variant: "first-note";
  contextualClue: LocalizedText;
  clueLabel?: LocalizedText;
}

/* Permanent deletion and detach (roadmap §19.1) */

export type DeletionEntityKind =
  "world" | "scope" | "challengeType" | "contentItem" | "configuration";

/** `detach` removes an association only; `permanent_delete` removes records. */
export type DeletionOperation = "permanent_delete" | "detach";

export interface DeletionEntity {
  kind: DeletionEntityKind;
  id: string;
  name: string;
  /** Slug for Worlds, Scopes and ChallengeTypes; slot key for configurations. */
  key?: string;
  status?: string;
}

export interface DeletionBlocker {
  code: string;
  message: string;
  count: number;
  sample?: Array<{ id: string; label: string }>;
  /** True when ticking "remove disposable test history" clears this blocker. */
  clearedByHistoryPurge?: boolean;
}

/** What one entity's deletion (or detach) would change, counted by the server. */
export interface DeletionPreview {
  entity: DeletionEntity;
  operation: DeletionOperation;
  impact: {
    worlds: number;
    scopes: number;
    configurations: number;
    tutorials: number;
    scopeExclusions: number;
    content: {
      toDelete: number;
      toDeleteReady: number;
      sharedPreserved: number;
    };
    external: Record<string, Record<string, number>>;
    /** ACTIVE Worlds whose board this leaves incomplete (no longer selectable). */
    worldsBecomingIncomplete: Array<{ id: string; name: string }>;
  };
  blockers: DeletionBlocker[];
  /** Executable without the history purge. */
  safe: boolean;
  /** Executable once disposable test history is purged in the same request. */
  safeWithHistoryPurge: boolean;
  requiresHistoryPurge: boolean;
  reversible: false;
  /** Whether this operator may execute it (permanent deletion is allow-listed). */
  actorMayExecute?: boolean;
  fingerprint: string;
  generatedAt: string;
}

export interface DeletionExecuteInput {
  previewFingerprint: string;
  requestId: string;
  purgeDisposableHistory?: boolean;
}

export interface DeletionResult {
  requestId: string;
  auditId: string;
  entity: DeletionEntity;
  operation: DeletionOperation;
  counts: Record<string, number>;
  /** Media no remaining ContentItem uses. Informational: never deleted here. */
  unreferencedMediaCandidates: string[];
  /** True when this request id had already been executed. */
  replayed: boolean;
}

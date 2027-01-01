import {
  CanonicalFamilyCatalog,
  ClosestSliderMode,
  FamilyEvidenceType,
  FamilyImageAcquisition,
  FamilyRecipeImage,
  MechanicFitRating,
} from './canonical-family.types';
import type { FamilyRoomLeft } from './family-room-left';
import { ScopeHistoricalCoverageReport } from './historical-coverage.types';

export type SlotGenerationMode = 'exploitation' | 'exploration';

/**
 * Lightweight per-question generation slot directive.
 * Instructs the generator on the specific family, cognitive task, and difficulty for this index.
 */
export interface GenerationSlot {
  /** 0-based index matching candidate batch ordinal. */
  slotIndex: number;
  /** Canonical family identifier (e.g. 'anagram-rearrange'). */
  familyKey: string;
  /** Human-readable Arabic name from catalog. */
  familyNameAr: string;
  /**
   * The family's modality, as the catalogue states it.
   *
   * Carried so the media contract can tell a question *about a picture* from
   * one that merely mentions things. Media slots are declared per mechanic,
   * and اقرأ خصمك declares none — so an image family drawn through it used to
   * produce a text card that nothing asked a picture of, and the card passed
   * review with its question unanswerable.
   */
  familyModality?: string;
  /** Gameplay evidence chosen for this template, independent of answer mode. */
  evidenceType?: FamilyEvidenceType;
  /** Image acquisition selected by the family or template. */
  imageAcquisition?: FamilyImageAcquisition;
  imagePartCount?: number;
  /**
   * The template's picture is a recipe the engine draws from a Scope dataset
   * (recipe compositor): the engine picks the recipe and the hidden spot
   * before the model is asked.
   */
  recipeImage?: FamilyRecipeImage;
  /** Closest interaction chosen for this template, independent of evidence. */
  closestSliderMode?: ClosestSliderMode;
  /** Strategic generation mode. */
  mode: SlotGenerationMode;
  /** Pinned difficulty for this slot. */
  difficulty: 'easy' | 'medium' | 'hard';
  /** Primary cognitive solve required of the player. */
  cognitiveTask: string;
  /** Creative angle or challenge direction for generator inspiration. */
  creativeAngle: string;
  /** Canonical rating for this mechanic in the Scope profile. */
  mechanicFit: MechanicFitRating;
  /** Operational justification for why this family was selected. */
  selectionReason: string;
  /** The family template this slot must be written in, when it has any. */
  variantKey?: string;
  /**
   * The question this slot's template fixes, when it fixes one.
   *
   * Carried on the slot so the screen can hold the written item to the
   * sentence it was given, without resolving the catalogue a second time.
   */
  variantPrompt?: string;
}

/** What the previous batch for the same target drew, so the next differs. */
export interface RecentSlotUsage {
  familyKeys: string[];
  /** Templates used, per family. */
  variantKeys: Record<string, string[]>;
}

/**
 * Diversity configuration parameters for the creative slot allocator.
 */
export interface PlannerDiversityConfig {
  /** Long-run target exploration ratio for batches with N >= minBatchForExploration (default: 0.30). */
  targetExplorationRatio: number;
  /** Minimum batch size before any exploration slot is introduced (default: 3). */
  minBatchForExploration: number;
  /** Soft capacity threshold for verified human-approved questions per family (default: 50). */
  softCapThreshold: number;
  /** Discount multiplier applied to saturation weighting past the threshold (default: 0.25). */
  softCapDiscount: number;
  /** Maximum fraction of slots a single family may occupy when catalog has >= 3 eligible families (default: 0.50). */
  maxFamilyBatchShare: number;
  /** Approved items a family may hold per template before it is no longer drawn (default: 6). */
  familyCapacityPerVariant: number;
  /** Slots a batch may give to families the previous batch used (default: 1). */
  maxSlotsFromRecentFamilies: number;
}

export const DEFAULT_PLANNER_DIVERSITY_CONFIG: Readonly<PlannerDiversityConfig> =
  {
    targetExplorationRatio: 0.3,
    minBatchForExploration: 3,
    softCapThreshold: 50,
    softCapDiscount: 0.25,
    maxFamilyBatchShare: 0.5,
    familyCapacityPerVariant: 6,
    maxSlotsFromRecentFamilies: 1,
  };

/**
 * Authoritative constraints optionally declared by a Scope profile.
 */
export interface ScopeDiversityConstraint {
  allowedFamilyKeys?: string[];
  forbiddenFamilyKeys?: string[];
  /** Drawn more often where several families could take a slot. */
  favouredFamilyKeys?: string[];
  maxSlotsPerFamily?: Record<string, number>;
  exactFamilyDistribution?: Record<string, number>;
  /**
   * What a family that draws from a fixed list has not made yet
   * (`familyRoomLeft`), by family key. Automatic batches only.
   */
  roomLeft?: Readonly<Record<string, FamilyRoomLeft>>;
}

/**
 * Input arguments for allocating creative slots.
 */
export interface SlotAllocationInput {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
  count: number;
  difficulty?: string;
  difficultyQuotas: Record<string, number>;
  catalog?: CanonicalFamilyCatalog | null;
  coverage?: ScopeHistoricalCoverageReport | null;
  config?: Partial<PlannerDiversityConfig>;
  scopeConstraints?: ScopeDiversityConstraint;
  seed?: string;
  /** The previous batch for this target; absent means nothing to avoid. */
  recent?: RecentSlotUsage | null;
}

/**
 * Result of allocating creative slots for a batch.
 */
export interface CreativeSlotAllocationResult {
  slots: GenerationSlot[];
  catalogDigest?: string;
  coverageDigest?: string;
  exploitationCount: number;
  explorationCount: number;
  distinctFamiliesCount: number;
  diagnostics: string[];
}

/**
 * Boundary contract for future candidate-family compliance validation (Slice 3C / Phase 1c).
 * Slot assignment alone is an authoring directive, not proof of candidate compliance.
 */
export interface FamilyComplianceEvaluation {
  assignedFamilyKey: string;
  detectedFamilyKey?: string;
  isCompliant: boolean;
  verificationMethod: 'heuristic' | 'manual_review' | 'rule_evaluated';
  mismatchReason?: string;
}

export type CreativePlannerErrorCode =
  | 'FAMILY_CATALOG_MALFORMED'
  | 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC'
  | 'INVALID_ALLOCATION_PARAMETERS'
  | 'SCOPE_CONSTRAINTS_UNSATISFIABLE'
  | 'HISTORICAL_COVERAGE_INCOMPLETE'
  /** More questions asked for than the eligible families can hold; details.maxTargetCount says how many fit. */
  | 'BATCH_EXCEEDS_FAMILY_ROOM'
  /** More questions asked for than there are different-looking ideas; details.maxTargetCount says how many fit. */
  | 'BATCH_REPEATS_ONE_IDEA';

export class CreativePlannerError extends Error {
  constructor(
    readonly code: CreativePlannerErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(`CreativePlannerError [${code}]: ${message}`);
    this.name = 'CreativePlannerError';
  }
}

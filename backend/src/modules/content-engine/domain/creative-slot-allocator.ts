import { createHash } from 'crypto';
import { ideaKeyOf } from '../../world-content/domain/same-idea';
import { closestIdeaCap, countThatFits } from './closest-ideas';
import { isComposedFamily } from './composed-visuals';
import { canAuthorFamilyEvidence } from './media-requirements';
import {
  CanonicalFamily,
  FamilyVariant,
  FamilyEvidenceType,
  MechanicFitRating,
  isFamilyPausedFor,
  isVariantPausedFor,
} from './canonical-family.types';
import {
  CreativePlannerError,
  CreativeSlotAllocationResult,
  DEFAULT_PLANNER_DIVERSITY_CONFIG,
  GenerationSlot,
  PlannerDiversityConfig,
  SlotAllocationInput,
  SlotGenerationMode,
} from './creative-plan.types';

/** Name and stated pause reason of each family, for the owner-facing refusal. */
function describeFamilies(
  families: CanonicalFamily[],
  keys: string[],
): Array<{ familyKey: string; name?: string; reason?: string }> {
  return keys.map((familyKey) => {
    const fam = families.find((f) => f.familyKey === familyKey);
    return {
      familyKey,
      ...(fam?.name ? { name: fam.name } : {}),
      ...(fam?.pausedReason ? { reason: fam.pausedReason } : {}),
    };
  });
}

function effectiveEvidenceType(
  family: Partial<Pick<CanonicalFamily, 'evidenceType' | 'modality'>>,
  variant?: FamilyVariant,
): FamilyEvidenceType | undefined {
  const declared = variant?.evidenceType ?? family.evidenceType;
  if (declared) return declared;
  return family.modality === 'image' || family.modality === 'audio'
    ? family.modality
    : undefined;
}

/**
 * Whether the engine may draw `family` for `mechanicKey`, before counting how
 * full it is. `paused` is a product decision: the family stays in the library
 * and is not drawn from. `no-evidence` needs media the engine cannot author
 * for this mechanic.
 */
export function familyDrawState(
  family: CanonicalFamily,
  mechanicKey: string,
): 'open' | 'unfit' | 'paused' | 'no-evidence' {
  if (family.mechanicFit?.[mechanicKey] === 'DO_NOT_FORCE') return 'unfit';
  if (isFamilyPausedFor(family, mechanicKey)) return 'paused';
  if (!family.variants?.length) {
    return canAuthorFamilyEvidence(
      effectiveEvidenceType(family),
      mechanicKey,
      family.closestSliderMode,
      family.familyKey,
    )
      ? 'open'
      : 'no-evidence';
  }
  const unpaused = family.variants.filter(
    (variant) => !isVariantPausedFor(variant, mechanicKey),
  );
  if (!unpaused.length) return 'paused';
  return unpaused.some((variant) =>
    canAuthorFamilyEvidence(
      effectiveEvidenceType(family, variant),
      mechanicKey,
      variant.closestSliderMode ?? family.closestSliderMode,
      family.familyKey,
    ),
  )
    ? 'open'
    : 'no-evidence';
}

/**
 * Returns a deterministic pseudo-random number generator (sfc32)
 * seeded by a SHA-256 digest of the given seed string.
 */
export function createDeterministicRng(seedStr: string): () => number {
  const hash = createHash('sha256').update(seedStr).digest();
  let a = hash.readUInt32BE(0);
  let b = hash.readUInt32BE(4);
  let c = hash.readUInt32BE(8);
  let d = hash.readUInt32BE(12);

  return function sfc32(): number {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    t = (t + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

/** How much more often a family with a favourite is drawn. */
const FAVOURED_FAMILY_WEIGHT = 1.5;

/**
 * Families held to a smaller share of a batch than the ordinary cap allows.
 *
 * مين أقرب rewards a player who does NOT know: «كم هدفًا سجّل هدّاف الموسم؟»
 * is answerable from ordinary familiarity — a league top scorer is somewhere
 * between ten and twenty — and a team that reasons lands near it. A YEAR has
 * no such ladder. «في أي سنة فاز المنتخب على الأرجنتين؟» is known or it is a
 * shot in the dark; there is nothing between.
 *
 * So `event-year` is not removed — a well-chosen year is a fine question —
 * but a batch of five that spends two slots on it has spent two on recall in
 * the one mechanic built for estimation (owner, 2026-12-01).
 *
 * A share, not a count, so it holds at any batch size. Add a family here only
 * when it shows the same shape: an answer with no route for someone who does
 * not already hold it.
 *
 * The Music World's text families are held to it for another reason: its
 * questions are heard, and at most one in five is only read (owner,
 * 2026-12-31). Each Music Scope keeps ONE open text family per challenge, so
 * the family's share is the text's share.
 */
export const RECALL_ONLY_FAMILY_SHARE: Record<string, number> = {
  'event-year': 0.2,
  'artist-nickname': 0.2,
  'odd-song-out': 0.2,
  'which-planet': 0.2,
  'channel-years': 0.2,
};

/**
 * Families that together may take only so much of a batch.
 *
 * القنبلة in the Anime World: 130 of its 155 live questions asked for a
 * character's name, and the names of ordinary characters are forgotten or
 * mixed up (owner, 2026-12-31). The two families that ask for one share two
 * questions in five.
 *
 * It holds as far as the Scope's other families can fill the rest, so a Scope
 * with no other open family is not left short, and it starts to hold there the
 * day one opens.
 */
export const JOINT_FAMILY_SHARES: readonly {
  mechanicKey: string;
  familyKeys: readonly string[];
  share: number;
}[] = [
  {
    mechanicKey: 'bomb',
    familyKeys: ['character-frame', 'whose-eyes'],
    share: 0.4,
  },
];

/**
 * Computes the number of exploration slots for a batch.
 *
 * Implements the approved deterministic small-batch table for default configuration:
 * N=1 -> 0, N=2 -> 0, N=3 -> 1, N=4 -> 1, N=5 -> 1,
 * N=6 -> 2, N=7 -> 2, N=8 -> 2, N=9 -> 3, N=10 -> 3.
 */
export function computeExplorationCount(
  batchSize: number,
  config: PlannerDiversityConfig = DEFAULT_PLANNER_DIVERSITY_CONFIG,
): number {
  if (batchSize <= 0) return 0;
  if (batchSize < config.minBatchForExploration) return 0;

  // Approved small-batch exact table for default configuration
  if (
    config.targetExplorationRatio ===
      DEFAULT_PLANNER_DIVERSITY_CONFIG.targetExplorationRatio &&
    config.minBatchForExploration ===
      DEFAULT_PLANNER_DIVERSITY_CONFIG.minBatchForExploration
  ) {
    if (batchSize === 1) return 0;
    if (batchSize === 2) return 0;
    if (batchSize === 3) return 1;
    if (batchSize === 4) return 1;
    if (batchSize === 5) return 1;
    if (batchSize === 6) return 2;
    if (batchSize === 7) return 2;
    if (batchSize === 8) return 2;
    if (batchSize === 9) return 3;
    if (batchSize === 10) return 3;
  }

  // General rounding for larger batches or custom configurations
  const raw = Math.round(batchSize * config.targetExplorationRatio);
  const minExploration = config.targetExplorationRatio > 0 ? 1 : 0;
  const maxExploration =
    config.targetExplorationRatio >= 1.0
      ? batchSize
      : Math.max(0, batchSize - 1);

  return Math.max(minExploration, Math.min(maxExploration, raw));
}

/**
 * Calculates continuous, strictly positive saturation weighting based on
 * verified human-approved item count.
 *
 * Properties:
 * - Strictly positive (never zero, never negative, never hard-blocking)
 * - Monotonically decreasing
 * - Continuous at threshold T (no cliff or discontinuity)
 * - S(0) = 1 + (1 - discount) [1.75 with default discount 0.25]
 * - S(T) = 1.0
 * - S(C) decays smoothly as C > T
 */
export function calculateContinuousSaturationWeight(
  humanApprovedCount: number,
  threshold: number = DEFAULT_PLANNER_DIVERSITY_CONFIG.softCapThreshold,
  discount: number = DEFAULT_PLANNER_DIVERSITY_CONFIG.softCapDiscount,
): number {
  if (threshold <= 0) return 1.0;
  const count = Math.max(
    0,
    Number.isFinite(humanApprovedCount) ? humanApprovedCount : 0,
  );
  const effectiveDiscount = Math.max(0.01, Math.min(0.99, discount));

  if (count <= threshold) {
    return 1.0 + (1.0 - effectiveDiscount) * (1.0 - count / threshold);
  }

  return 1.0 / (1.0 + (count - threshold) / (effectiveDiscount * threshold));
}

/**
 * Maps a canonical mechanic fit rating to a numeric base multiplier.
 */
export function getMechanicFitMultiplier(rating?: MechanicFitRating): number {
  switch (rating) {
    case 'EXCELLENT':
      return 1.5;
    case 'GOOD':
      return 1.0;
    case 'LIMITED':
      return 0.5;
    case 'DO_NOT_FORCE':
      return 0.0;
    default:
      return 0.8;
  }
}

/**
 * Validates canonical family catalog format and compatibility.
 */
function validateCatalog(
  catalog: unknown,
  expectedWorldKey: string,
  expectedScopeKey: string,
): void {
  if (!catalog || typeof catalog !== 'object') {
    throw new CreativePlannerError(
      'FAMILY_CATALOG_MALFORMED',
      'Provided catalog is not a valid object',
    );
  }

  const cat = catalog as Record<string, unknown>;

  if (cat.version !== 1) {
    throw new CreativePlannerError(
      'FAMILY_CATALOG_MALFORMED',
      `Unsupported catalog version: ${String(cat.version)} (expected 1)`,
    );
  }

  if (typeof cat.worldKey !== 'string' || cat.worldKey !== expectedWorldKey) {
    throw new CreativePlannerError(
      'FAMILY_CATALOG_MALFORMED',
      `Catalog worldKey mismatch: received "${String(cat.worldKey)}", expected "${expectedWorldKey}"`,
    );
  }

  if (typeof cat.scopeKey !== 'string' || cat.scopeKey !== expectedScopeKey) {
    throw new CreativePlannerError(
      'FAMILY_CATALOG_MALFORMED',
      `Catalog scopeKey mismatch: received "${String(cat.scopeKey)}", expected "${expectedScopeKey}"`,
    );
  }

  if (!Array.isArray(cat.families) || cat.families.length === 0) {
    throw new CreativePlannerError(
      'FAMILY_CATALOG_MALFORMED',
      'Catalog must declare a non-empty array of canonical families',
    );
  }

  for (const [index, f] of cat.families.entries()) {
    if (!f || typeof f !== 'object') {
      throw new CreativePlannerError(
        'FAMILY_CATALOG_MALFORMED',
        `Catalog family at index ${index} is invalid`,
      );
    }
    const fam = f as Record<string, unknown>;
    if (typeof fam.familyKey !== 'string' || !fam.familyKey.trim()) {
      throw new CreativePlannerError(
        'FAMILY_CATALOG_MALFORMED',
        `Catalog family at index ${index} is missing a valid familyKey`,
      );
    }
    if (typeof fam.name !== 'string' || !fam.name.trim()) {
      throw new CreativePlannerError(
        'FAMILY_CATALOG_MALFORMED',
        `Catalog family "${fam.familyKey}" is missing a valid Arabic name`,
      );
    }
  }
}

/**
 * Interleaves difficulty quotas deterministically into an ordered list.
 */
function buildSlotDifficulties(
  count: number,
  difficultyQuotas: Record<string, number>,
): Array<'easy' | 'medium' | 'hard'> {
  const tiers: Array<'easy' | 'medium' | 'hard'> = ['medium', 'easy', 'hard'];
  const remaining: Record<string, number> = {
    ...difficultyQuotas,
    hard:
      (difficultyQuotas.hard ?? 0) +
      (difficultyQuotas.relatively_difficult ?? 0),
  };
  const result: Array<'easy' | 'medium' | 'hard'> = [];

  for (let i = 0; i < count; i++) {
    let assigned: 'easy' | 'medium' | 'hard' | null = null;
    for (let offset = 0; offset < tiers.length; offset++) {
      const tier = tiers[(i + offset) % tiers.length];
      if ((remaining[tier] ?? 0) > 0) {
        assigned = tier;
        remaining[tier]--;
        break;
      }
    }
    if (!assigned) {
      assigned = 'medium';
    }
    result.push(assigned);
  }
  return result;
}

/**
 * Builds slot generation mode sequence (exploitation vs exploration).
 */
function buildSlotModes(
  batchSize: number,
  explorationCount: number,
): SlotGenerationMode[] {
  if (batchSize <= 0) return [];
  if (explorationCount <= 0) {
    return Array.from({ length: batchSize }, () => 'exploitation');
  }
  if (explorationCount >= batchSize) {
    return Array.from({ length: batchSize }, () => 'exploration');
  }

  const modes: SlotGenerationMode[] = Array.from(
    { length: batchSize },
    () => 'exploitation',
  );

  // Deterministically space exploration slots across the batch
  const interval = batchSize / explorationCount;
  for (let e = 0; e < explorationCount; e++) {
    const idx = Math.min(batchSize - 1, Math.floor((e + 1) * interval - 0.5));
    modes[idx] = 'exploration';
  }

  return modes;
}

/**
 * Allocates creative slots deterministically for a batch.
 */
export function allocateCreativeSlots(
  input: SlotAllocationInput,
): CreativeSlotAllocationResult {
  if (input.count < 0) {
    throw new CreativePlannerError(
      'INVALID_ALLOCATION_PARAMETERS',
      `Requested candidate count cannot be negative: ${input.count}`,
    );
  }

  // Missing catalog: preserve V1 behavior by emitting diagnostic and returning empty slots
  if (input.catalog === null || input.catalog === undefined) {
    return {
      slots: [],
      exploitationCount: 0,
      explorationCount: 0,
      distinctFamiliesCount: 0,
      diagnostics: [
        `FAMILY_CATALOG_UNAVAILABLE: No canonical family catalog provided for scope "${input.scopeKey}"`,
      ],
    };
  }

  // Validate catalog schema and scope/world compatibility (fail closed on malformed)
  validateCatalog(input.catalog, input.worldKey, input.scopeKey);

  if (input.count === 0) {
    return {
      slots: [],
      catalogDigest: input.catalog.digest,
      exploitationCount: 0,
      explorationCount: 0,
      distinctFamiliesCount: 0,
      diagnostics: ['EMPTY_BATCH: Zero candidates requested'],
    };
  }

  // Fail closed if coverage is explicitly incomplete or unavailable
  if (input.coverage) {
    if (
      input.coverage.worldKey !== input.worldKey ||
      input.coverage.scopeKey !== input.scopeKey
    ) {
      throw new CreativePlannerError(
        'HISTORICAL_COVERAGE_INCOMPLETE',
        `Coverage report scope mismatch: coverage is for "${input.coverage.worldKey}/${input.coverage.scopeKey}", but planning requested "${input.worldKey}/${input.scopeKey}"`,
      );
    }

    const hasIncompleteWarning = (
      input.coverage.diagnostics?.warnings ?? []
    ).some(
      (w) =>
        w.includes('HISTORICAL_INVENTORY_PARTIAL') ||
        w.includes('HISTORICAL_INVENTORY_UNAVAILABLE') ||
        w.includes('HISTORICAL_INVENTORY_NOT_CONFIGURED') ||
        w.includes('HISTORICAL_INVENTORY_SCOPE_MISMATCH') ||
        w.includes('not found in database catalog'),
    );
    if (hasIncompleteWarning) {
      throw new CreativePlannerError(
        'HISTORICAL_COVERAGE_INCOMPLETE',
        `Historical coverage for scope "${input.worldKey}/${input.scopeKey}" is incomplete or unavailable`,
        { warnings: input.coverage.diagnostics?.warnings },
      );
    }
  }

  const config: PlannerDiversityConfig = {
    ...DEFAULT_PLANNER_DIVERSITY_CONFIG,
    ...input.config,
  };

  // Filter eligible families according to mechanic fit and scope constraints
  const allFamilies = [...input.catalog.families].sort((a, b) =>
    a.familyKey.localeCompare(b.familyKey),
  );

  const eligibleFamilies: CanonicalFamily[] = [];
  const diagnostics: string[] = [];
  const pausedFamilyKeys: string[] = [];
  const unsupportedEvidenceFamilyKeys: string[] = [];
  const fullFamilyKeys: string[] = [];
  const usedUpFamilyKeys: string[] = [];

  for (const fam of allFamilies) {
    const state = familyDrawState(fam, input.mechanicKey);
    if (state === 'unfit') continue;
    if (state === 'paused') {
      pausedFamilyKeys.push(fam.familyKey);
      continue;
    }
    if (state === 'no-evidence') {
      unsupportedEvidenceFamilyKeys.push(fam.familyKey);
      continue;
    }

    // Check scopeConstraints
    if (input.scopeConstraints?.forbiddenFamilyKeys?.includes(fam.familyKey)) {
      continue;
    }

    if (
      input.scopeConstraints?.allowedFamilyKeys &&
      !input.scopeConstraints.allowedFamilyKeys.includes(fam.familyKey)
    ) {
      continue;
    }

    // Full: the library already holds as many approved items of this family
    // as its templates can carry without repeating themselves.
    const approved = familyApprovedCount(
      fam,
      input.coverage,
      input.mechanicKey,
    );
    if (approved >= familyCapacity(fam, config, input.mechanicKey)) {
      fullFamilyKeys.push(fam.familyKey);
      continue;
    }

    // Used up: its fixed list holds nothing this challenge has not made.
    if (input.scopeConstraints?.roomLeft?.[fam.familyKey]?.total === 0) {
      usedUpFamilyKeys.push(fam.familyKey);
      continue;
    }

    eligibleFamilies.push(fam);
  }

  if (eligibleFamilies.length === 0 && fullFamilyKeys.length > 0) {
    throw new CreativePlannerError(
      'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
      `Every family that fits mechanic "${input.mechanicKey}" in scope "${input.scopeKey}" is full (${fullFamilyKeys.join(', ')}). Add templates or families before generating more.`,
      {
        fullFamilyKeys,
        fullFamilies: describeFamilies(allFamilies, fullFamilyKeys),
        usedUpFamilyKeys,
        usedUpFamilies: describeFamilies(allFamilies, usedUpFamilyKeys),
        mechanicKey: input.mechanicKey,
        scopeKey: input.scopeKey,
      },
    );
  }

  if (eligibleFamilies.length === 0) {
    throw new CreativePlannerError(
      'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
      usedUpFamilyKeys.length
        ? `Every family that fits mechanic "${input.mechanicKey}" in scope "${input.scopeKey}" has made all the questions its list holds (${usedUpFamilyKeys.join(', ')})`
        : pausedFamilyKeys.length
          ? `Every canonical family that fits mechanic "${input.mechanicKey}" in scope "${input.scopeKey}" is paused (${pausedFamilyKeys.join(', ')})`
          : unsupportedEvidenceFamilyKeys.length
            ? `No compatible family has authorable evidence for mechanic "${input.mechanicKey}" in scope "${input.scopeKey}" (${unsupportedEvidenceFamilyKeys.join(', ')})`
            : `No compatible canonical families found for mechanic "${input.mechanicKey}" in scope "${input.scopeKey}"`,
      {
        usedUpFamilyKeys,
        usedUpFamilies: describeFamilies(allFamilies, usedUpFamilyKeys),
        pausedFamilyKeys,
        pausedFamilies: describeFamilies(allFamilies, pausedFamilyKeys),
        unsupportedEvidenceFamilyKeys,
        totalCatalogFamilies: input.catalog.families.length,
        mechanicKey: input.mechanicKey,
        scopeKey: input.scopeKey,
      },
    );
  }

  // Check exact distribution if requested
  if (input.scopeConstraints?.exactFamilyDistribution) {
    const dist = input.scopeConstraints.exactFamilyDistribution;
    let distTotal = 0;
    for (const [key, qty] of Object.entries(dist)) {
      if (qty < 0) {
        throw new CreativePlannerError(
          'SCOPE_CONSTRAINTS_UNSATISFIABLE',
          `Negative quota specified for family "${key}": ${qty}`,
        );
      }
      distTotal += qty;
      const found = eligibleFamilies.some((f) => f.familyKey === key);
      if (!found && qty > 0) {
        throw new CreativePlannerError(
          'SCOPE_CONSTRAINTS_UNSATISFIABLE',
          `Exact distribution requested family "${key}" which is not eligible for mechanic "${input.mechanicKey}"`,
        );
      }
    }

    if (distTotal !== input.count) {
      throw new CreativePlannerError(
        'SCOPE_CONSTRAINTS_UNSATISFIABLE',
        `Sum of exactFamilyDistribution (${distTotal}) does not match requested batch count (${input.count})`,
      );
    }
  }

  // Calculate exploration count
  const explorationCount = computeExplorationCount(input.count, config);
  const exploitationCount = input.count - explorationCount;

  // PRNG initialization
  const seedString =
    input.seed ??
    `${input.worldKey}:${input.scopeKey}:${input.mechanicKey}:${input.count}:${JSON.stringify(input.difficultyQuotas)}`;
  const rng = createDeterministicRng(seedString);

  // Calculate weights for each eligible family
  interface WeightedFamily {
    family: CanonicalFamily;
    fitRating: MechanicFitRating;
    fitMultiplier: number;
    humanApprovedCount: number;
    saturationWeight: number;
    compositeWeight: number;
    maxAllowedSlots: number;
    /** Approved items the family can still take; Infinity when uncapped. */
    room: number;
  }

  const weightedFamilies: WeightedFamily[] = eligibleFamilies.map((fam) => {
    const fitRating = fam.mechanicFit?.[input.mechanicKey] ?? 'GOOD';
    const fitMultiplier = getMechanicFitMultiplier(fitRating);

    // Provenance isolation: evaluated strictly against humanApprovedCount
    const humanApprovedCount = familyApprovedCount(
      fam,
      input.coverage,
      input.mechanicKey,
    );

    const saturationWeight = calculateContinuousSaturationWeight(
      humanApprovedCount,
      config.softCapThreshold,
      config.softCapDiscount,
    );

    const compositeWeight =
      fitMultiplier *
      saturationWeight *
      (input.scopeConstraints?.favouredFamilyKeys?.includes(fam.familyKey)
        ? FAVOURED_FAMILY_WEIGHT
        : 1);

    // Determine max allowed slots for this family
    let maxAllowedSlots: number;
    if (input.scopeConstraints?.exactFamilyDistribution) {
      maxAllowedSlots =
        input.scopeConstraints.exactFamilyDistribution[fam.familyKey] ?? 0;
    } else if (
      input.scopeConstraints?.maxSlotsPerFamily?.[fam.familyKey] !== undefined
    ) {
      maxAllowedSlots = input.scopeConstraints.maxSlotsPerFamily[fam.familyKey];
    } else if (RECALL_ONLY_FAMILY_SHARE[fam.familyKey] !== undefined) {
      // Held below the ordinary diversity cap: see RECALL_ONLY_FAMILY_SHARE.
      maxAllowedSlots = Math.max(
        1,
        Math.floor(input.count * RECALL_ONLY_FAMILY_SHARE[fam.familyKey]),
      );
    } else if (
      input.scopeConstraints?.allowedFamilyKeys &&
      eligibleFamilies.length > 1
    ) {
      // The owner named the families, so each gets its share: four questions
      // from two families are two of each. Drawn freely, three of the
      // kashkool batches of 2026-12-29 came out three and one.
      maxAllowedSlots = Math.ceil(input.count / eligibleFamilies.length);
    } else if (eligibleFamilies.length >= 3) {
      // Soft diversity cap applies when catalog has >= 3 eligible families
      maxAllowedSlots = Math.max(
        1,
        Math.floor(input.count * config.maxFamilyBatchShare),
      );
    } else {
      // 1 or 2 families: relaxed cap
      maxAllowedSlots = input.count;
    }

    // A family that declares its own `capacity` is saying how many different
    // answers it has. A batch never asks it for more than are left: the God
    // of War «اقرأ خصمك» batch of 2026-12-05 asked one family of about ten
    // weapons for twenty questions and got the same weapons back (18 repeats,
    // 10 inside the batch). The per-template default is only an estimate of
    // saturation — one numeric template can carry twenty different answers —
    // so it stays a soft limit, as before.
    //
    // A family whose items are a bank (`family-bank.ts`) has exactly as many
    // as the bank holds for its open templates: a batch that asks for more is
    // refused with FAMILY_BANK_EXHAUSTED before any spend (Music, levantine
    // «وين تقع على الخط؟», 3 entries: about half of all 10-slot batches,
    // 2026-12-14). So a batch never asks a bank for more than it holds.
    //
    // `roomLeft` is what an automatic batch may ask for: the part of a fixed
    // list this challenge has not made yet.
    const room = Math.min(
      fam.capacity !== undefined
        ? Math.max(0, fam.capacity - humanApprovedCount)
        : Number.POSITIVE_INFINITY,
      familyBankRoom(fam, input.mechanicKey),
      input.scopeConstraints?.roomLeft?.[fam.familyKey]?.total ??
        Number.POSITIVE_INFINITY,
    );
    if (!input.scopeConstraints?.exactFamilyDistribution) {
      maxAllowedSlots = Math.min(maxAllowedSlots, room);
    }

    return {
      family: fam,
      fitRating,
      fitMultiplier,
      humanApprovedCount,
      saturationWeight,
      compositeWeight,
      maxAllowedSlots,
      room,
    };
  });

  // The families that share one cap, and how many slots it leaves them here.
  const joint = input.scopeConstraints?.exactFamilyDistribution
    ? undefined
    : JOINT_FAMILY_SHARES.find(
        (rule) => rule.mechanicKey === input.mechanicKey,
      );
  const sharesTheCap = (wf: WeightedFamily): boolean =>
    joint?.familyKeys.includes(wf.family.familyKey) ?? false;
  let jointLimit = input.count;
  if (joint && weightedFamilies.some(sharesTheCap)) {
    const others = weightedFamilies.filter((wf) => !sharesTheCap(wf));
    const mayTake = (wf: WeightedFamily): number =>
      input.scopeConstraints?.maxSlotsPerFamily?.[wf.family.familyKey] !==
      undefined
        ? wf.maxAllowedSlots
        : Math.min(input.count, wf.room);
    const elsewhere = others.reduce((sum, wf) => sum + mayTake(wf), 0);
    jointLimit = Math.max(
      1,
      Math.floor(input.count * joint.share),
      input.count - elsewhere,
    );
    // One other family has the rest to fill, past the ordinary diversity cap.
    const rest = input.count - jointLimit;
    if (others.reduce((sum, wf) => sum + wf.maxAllowedSlots, 0) < rest)
      for (const wf of others) wf.maxAllowedSlots = mayTake(wf);
  }

  // «مين أقرب»: how many slots one idea may take, counted over every family
  // that looks and plays like it (`same-idea.ts`).
  const ideaCap = (familyKey: string, count = input.count): number =>
    input.mechanicKey === 'closest' &&
    !input.scopeConstraints?.exactFamilyDistribution
      ? closestIdeaCap(
          familyKey,
          count,
          Boolean(input.scopeConstraints?.allowedFamilyKeys?.length),
        )
      : Number.POSITIVE_INFINITY;
  /** What the batch can hold when each family gives `slotsOf` it. */
  const heldBy = (slotsOf: (wf: WeightedFamily) => number): number => {
    const byIdea = new Map<string, number>();
    for (const wf of weightedFamilies) {
      const key = ideaKeyOf(wf.family.familyKey);
      byIdea.set(
        key,
        Math.min(
          ideaCap(wf.family.familyKey),
          (byIdea.get(key) ?? 0) + slotsOf(wf),
        ),
      );
    }
    return [...byIdea.values()].reduce((sum, slots) => sum + slots, 0);
  };

  // If constraints make total capacity < batch size, gracefully expand caps unless strict exact distribution
  if (!input.scopeConstraints?.exactFamilyDistribution) {
    const fits = countThatFits(
      input.count,
      weightedFamilies.map((wf) => ({
        familyKey: wf.family.familyKey,
        room: wf.room,
      })),
      ideaCap,
    );
    const roomInAll = weightedFamilies.reduce((sum, wf) => sum + wf.room, 0);
    if (fits < input.count && roomInAll > fits) {
      throw new CreativePlannerError(
        'BATCH_REPEATS_ONE_IDEA',
        `Only ${fits} question(s) for mechanic "${input.mechanicKey}" in scope "${input.scopeKey}" would look different from each other; ${input.count} were asked for`,
        {
          maxTargetCount: fits,
          requestedCount: input.count,
          families: describeFamilies(
            eligibleFamilies,
            eligibleFamilies.map((family) => family.familyKey),
          ),
          mechanicKey: input.mechanicKey,
          scopeKey: input.scopeKey,
        },
      );
    }
    const totalCapacity = heldBy((wf) => wf.maxAllowedSlots);
    if (totalCapacity < input.count) {
      diagnostics.push(
        `CAPS_EXPANDED: Available family slot caps (${totalCapacity}) were less than batch count (${input.count}); caps expanded gracefully`,
      );
      for (const wf of weightedFamilies) {
        wf.maxAllowedSlots = Math.min(
          input.count,
          wf.room,
          ideaCap(wf.family.familyKey),
        );
      }
    }
    // Expanding a diversity cap is fine; expanding past what a family can
    // hold is how a batch fills with repeats. Say how many fit instead.
    const totalRoom = weightedFamilies.reduce(
      (sum, wf) => sum + wf.maxAllowedSlots,
      0,
    );
    if (totalRoom < input.count) {
      throw new CreativePlannerError(
        'BATCH_EXCEEDS_FAMILY_ROOM',
        `Only ${totalRoom} more question(s) fit mechanic "${input.mechanicKey}" in scope "${input.scopeKey}" without repeating an answer (${weightedFamilies.map((wf) => `${wf.family.familyKey}: ${wf.room}`).join(', ')}); ${input.count} were asked for`,
        {
          maxTargetCount: totalRoom,
          requestedCount: input.count,
          familyRoom: Object.fromEntries(
            weightedFamilies.map((wf) => [wf.family.familyKey, wf.room]),
          ),
          mechanicKey: input.mechanicKey,
          scopeKey: input.scopeKey,
        },
      );
    }
  }

  // Generate difficulty sequence
  const slotDifficulties = buildSlotDifficulties(
    input.count,
    input.difficultyQuotas,
  );

  // Generate slot modes sequence
  const slotModes = buildSlotModes(input.count, explorationCount);

  // Allocate slots
  const familyUsageCount: Record<string, number> = {};
  for (const wf of weightedFamilies) {
    familyUsageCount[wf.family.familyKey] = 0;
  }

  const slots: GenerationSlot[] = [];

  // The previous batch for this target. A family it used may take at most
  // `maxSlotsFromRecentFamilies` slots here, so two batches in a row are
  // never the same batch with the numbers changed.
  const recentFamilies = new Set(input.recent?.familyKeys ?? []);
  let recentSlotsUsed = 0;
  let recentRuleRelaxed = false;
  const awayFromRecent = (pool: WeightedFamily[]): WeightedFamily[] => {
    if (
      recentFamilies.size === 0 ||
      recentSlotsUsed < config.maxSlotsFromRecentFamilies
    ) {
      return pool;
    }
    const fresh = pool.filter((wf) => !recentFamilies.has(wf.family.familyKey));
    if (fresh.length === 0 && pool.length > 0) recentRuleRelaxed = true;
    return fresh.length > 0 ? fresh : pool;
  };
  const variantsUsedInBatch: Record<string, string[]> = {};

  for (let slotIndex = 0; slotIndex < input.count; slotIndex++) {
    const mode = slotModes[slotIndex];
    const difficulty = slotDifficulties[slotIndex];

    let selectedWf: WeightedFamily;

    if (input.scopeConstraints?.exactFamilyDistribution) {
      // Find eligible family with remaining exact quota
      const available = weightedFamilies.filter(
        (wf) =>
          familyUsageCount[wf.family.familyKey] <
          (input.scopeConstraints?.exactFamilyDistribution?.[
            wf.family.familyKey
          ] ?? 0),
      );
      if (available.length === 0) {
        throw new CreativePlannerError(
          'SCOPE_CONSTRAINTS_UNSATISFIABLE',
          'Failed to satisfy exactFamilyDistribution',
        );
      }
      selectedWf = available[0];
    } else {
      // Families with room left in this batch, kept away from the previous
      // batch's families first — before anything else narrows the pool, so
      // "unused so far" can never be the reason a recent family comes back.
      const jointUsed = weightedFamilies
        .filter(sharesTheCap)
        .reduce((sum, wf) => sum + familyUsageCount[wf.family.familyKey], 0);
      const ideaUsed = new Map<string, number>();
      for (const [familyKey, used] of Object.entries(familyUsageCount)) {
        const key = ideaKeyOf(familyKey);
        ideaUsed.set(key, (ideaUsed.get(key) ?? 0) + used);
      }
      const open = weightedFamilies.filter(
        ({ family: { familyKey }, maxAllowedSlots }) =>
          familyUsageCount[familyKey] < maxAllowedSlots &&
          (ideaUsed.get(ideaKeyOf(familyKey)) ?? 0) < ideaCap(familyKey) &&
          (jointUsed < jointLimit || !joint?.familyKeys.includes(familyKey)),
      );
      const allowed = awayFromRecent(open.length > 0 ? open : weightedFamilies);
      // Exploration favours a family this batch has not used yet.
      const unused =
        mode === 'exploration'
          ? allowed.filter((wf) => familyUsageCount[wf.family.familyKey] === 0)
          : [];
      selectedWf = pickWeightedFamily(
        unused.length > 0 ? unused : allowed,
        rng,
        familyUsageCount,
        mode === 'exploration',
      );
    }

    familyUsageCount[selectedWf.family.familyKey]++;
    if (recentFamilies.has(selectedWf.family.familyKey)) recentSlotsUsed++;

    // Which template of the family this slot is written in: one this batch
    // has not used and the previous batch did not use, while any is left.
    const variant = pickVariant(
      selectedWf.family,
      variantsUsedInBatch[selectedWf.family.familyKey] ?? [],
      input.recent?.variantKeys?.[selectedWf.family.familyKey] ?? [],
      rng,
      input.mechanicKey,
      input.count,
      input.scopeConstraints?.roomLeft?.[selectedWf.family.familyKey]
        ?.byVariant,
    );
    if (variant) {
      (variantsUsedInBatch[selectedWf.family.familyKey] ??= []).push(
        variant.key,
      );
    }

    // Construct slot directive
    const cognitiveTask =
      selectedWf.family.playerSolve?.trim() ||
      `Solve ${selectedWf.family.name} via ${selectedWf.family.modality || 'deductive reasoning'}`;

    // Keep legacy slots byte-for-byte stable: only an explicit new contract is
    // stamped. The existing familyModality fallback still governs old catalogs.
    const templateFields = slotTemplateFields({
      family: selectedWf.family,
      variant,
      mechanicKey: input.mechanicKey,
      mode,
    });

    const selectionReason =
      mode === 'exploitation'
        ? `Exploitation: fit=${selectedWf.fitRating}, approved=${selectedWf.humanApprovedCount}`
        : `Exploration: cognitive variation within ${selectedWf.family.name}`;

    slots.push({
      slotIndex,
      familyKey: selectedWf.family.familyKey,
      familyNameAr: selectedWf.family.name,
      ...(selectedWf.family.modality
        ? { familyModality: selectedWf.family.modality }
        : {}),
      ...templateFields.evidence,
      mode,
      difficulty,
      cognitiveTask,
      creativeAngle: templateFields.creativeAngle,
      mechanicFit: selectedWf.fitRating,
      selectionReason,
      ...templateFields.template,
    });
  }

  if (fullFamilyKeys.length > 0) {
    diagnostics.push(
      `FAMILIES_FULL: ${fullFamilyKeys.length} family(ies) hold all the approved items their templates can carry and were not drawn: ${fullFamilyKeys.join(', ')}`,
    );
  }
  if (usedUpFamilyKeys.length > 0) {
    diagnostics.push(
      `FAMILIES_USED_UP: ${usedUpFamilyKeys.length} family(ies) made every question their fixed list holds and were not drawn: ${usedUpFamilyKeys.join(', ')}`,
    );
  }
  if (recentRuleRelaxed) {
    diagnostics.push(
      `RECENT_FAMILIES_REUSED: too few other families to keep this batch to ${config.maxSlotsFromRecentFamilies} slot(s) from the previous batch's families; templates were rotated instead`,
    );
  }

  const distinctFamiliesCount = Object.values(familyUsageCount).filter(
    (c) => c > 0,
  ).length;

  if (pausedFamilyKeys.length > 0) {
    diagnostics.push(
      `FAMILIES_PAUSED: ${pausedFamilyKeys.length} fitting family(ies) not drawn from by product decision: ${pausedFamilyKeys.join(', ')}`,
    );
  }
  if (unsupportedEvidenceFamilyKeys.length > 0) {
    diagnostics.push(
      `FAMILIES_UNSUPPORTED_EVIDENCE: ${unsupportedEvidenceFamilyKeys.join(', ')}`,
    );
  }

  if (eligibleFamilies.length === 1) {
    diagnostics.push(
      `SINGLE_FAMILY_CATALOG: All ${input.count} slot(s) allocated to the only compatible family "${eligibleFamilies[0].familyKey}"`,
    );
  }

  // Compute coverage digest if coverage present: must deterministically capture the exact
  // verified human-approved saturation values per eligible family that shaped allocation.
  let coverageDigest: string | undefined;
  if (input.coverage) {
    const familyCountsRecord: Record<string, number> = {};
    for (const fam of eligibleFamilies) {
      familyCountsRecord[fam.familyKey] = familyApprovedCount(
        fam,
        input.coverage,
        input.mechanicKey,
      );
    }

    coverageDigest = createHash('sha256')
      .update(
        JSON.stringify({
          worldKey: input.coverage.worldKey,
          scopeKey: input.coverage.scopeKey,
          humanApproved: input.coverage.totals.humanApproved,
          operationalApproved: input.coverage.totals.operationalApproved,
          familyCounts: familyCountsRecord,
        }),
      )
      .digest('hex');
  }

  return {
    slots,
    catalogDigest: input.catalog.digest,
    coverageDigest,
    exploitationCount,
    explorationCount,
    distinctFamiliesCount,
    diagnostics,
  };
}

/**
 * Approved items a family may hold before the planner stops drawing it.
 *
 * Only a family that says how much it can carry is capped — by its own
 * `capacity`, or by a fixed number per template it names. A family that
 * declares neither is drawn as it always was.
 */
/**
 * The slot fields a template decides: its evidence and picture settings, its
 * «مين أقرب» slider, its instructions, its key and its fixed question. The
 * allocator writes them when it picks a template, and the bank planner writes
 * them again when a slot is moved to the template of the entry it drew
 * (`planFamilyBank`), so the two can never disagree.
 */
export function slotTemplateFields(input: {
  family: CanonicalFamily;
  variant?: FamilyVariant;
  mechanicKey: string;
  mode: SlotGenerationMode;
}): {
  /** In slot order: evidenceType, imageAcquisition, imagePartCount, recipeImage, closestSliderMode. */
  evidence: Partial<
    Pick<
      GenerationSlot,
      | 'evidenceType'
      | 'imageAcquisition'
      | 'imagePartCount'
      | 'recipeImage'
      | 'closestSliderMode'
    >
  >;
  creativeAngle: string;
  template: Partial<Pick<GenerationSlot, 'variantKey' | 'variantPrompt'>>;
} {
  const { family, variant, mechanicKey, mode } = input;
  const evidenceType: FamilyEvidenceType | undefined =
    variant?.evidenceType ?? family.evidenceType;
  const imageAcquisition =
    effectiveEvidenceType(family, variant) === 'image'
      ? (variant?.imageAcquisition ?? family.imageAcquisition)
      : undefined;
  const imagePartCount =
    effectiveEvidenceType(family, variant) === 'image'
      ? (variant?.imagePartCount ?? family.imagePartCount)
      : undefined;
  const closestSliderMode =
    mechanicKey === 'closest'
      ? (variant?.closestSliderMode ?? family.closestSliderMode)
      : undefined;
  const sliderDirective =
    closestSliderMode === 'numeric-references'
      ? 'SLIDER: numeric-references. '
      : closestSliderMode === 'colour-hue'
        ? 'SLIDER: colour-hue. '
        : closestSliderMode === 'voice-mimic'
          ? 'SLIDER: voice-mimic. '
          : mechanicKey === 'closest' &&
              (closestSliderMode === 'between-anchors' ||
                (closestSliderMode === undefined &&
                  variant &&
                  family.modality === 'position-estimation'))
            ? 'SLIDER: between-anchors. '
            : '';

  const creativeAngle = isComposedFamily(family.familyKey)
    ? 'DRAWN BY THE ENGINE — return the shortest valid placeholder for this slot; it is discarded.'
    : variant
      ? variant.prompt
        ? // A template that carries its question leaves no wording to invent:
          // the sentence is given, the subject is the only choice, and the
          // exploration nudge is withheld because there is nothing to stretch.
          `TEMPLATE «${variant.name}» [${variant.key}] — ${variant.brief} THE QUESTION IS FIXED. Write \`prompt\` as exactly «${variant.prompt}», word for word, with nothing added or removed. Your choice is the SUBJECT of the picture and the answer about it, never the wording.`
        : `${sliderDirective}TEMPLATE «${variant.name}» [${variant.key}] — ${variant.brief}${
            mode === 'exploration'
              ? ' Stretch it: a framing this template has not had yet.'
              : ''
          }`
      : mode === 'exploitation'
        ? `${sliderDirective}Core execution: Standard ${mechanicKey} interaction pattern emphasizing ${family.name} mechanics.`
        : `${sliderDirective}Exploratory variation: Cognitive stretch within ${family.name}; introduce novel lateral framing or nuanced challenge.`;

  return {
    evidence: {
      ...(evidenceType ? { evidenceType } : {}),
      ...(imageAcquisition ? { imageAcquisition } : {}),
      ...(imagePartCount ? { imagePartCount } : {}),
      ...((variant?.recipeImage ?? family.recipeImage)
        ? { recipeImage: variant?.recipeImage ?? family.recipeImage }
        : {}),
      ...(closestSliderMode ? { closestSliderMode } : {}),
    },
    creativeAngle,
    template: {
      ...(variant ? { variantKey: variant.key } : {}),
      ...(variant?.prompt ? { variantPrompt: variant.prompt } : {}),
    },
  };
}

/**
 * How many slots of one batch a banked family can fill for `mechanicKey`: its
 * entries for the templates open to that mechanic. Infinity for a family with
 * no bank, and for one with an open template no entry is written for — that
 * template is the family's other home (D-114), written by the model, so the
 * bank does not bound it.
 */
export function familyBankRoom(
  family: Pick<CanonicalFamily, 'bank' | 'variants'>,
  mechanicKey: string,
): number {
  const bank = family.bank ?? [];
  if (!bank.length) return Number.POSITIVE_INFINITY;
  const open = (family.variants ?? []).filter(
    (variant) => !isVariantPausedFor(variant, mechanicKey),
  );
  if (!open.length) return bank.length;
  const serves = (key: string) =>
    bank.some((entry) => !entry.variant || entry.variant === key);
  if (!open.every((variant) => serves(variant.key)))
    return Number.POSITIVE_INFINITY;
  const openKeys = new Set(open.map((variant) => variant.key));
  return bank.filter((entry) => !entry.variant || openKeys.has(entry.variant))
    .length;
}

export function familyCapacity(
  family: Pick<CanonicalFamily, 'capacity' | 'variants'> &
    Partial<
      Pick<
        CanonicalFamily,
        | 'familyKey'
        | 'evidenceType'
        | 'modality'
        | 'closestSliderMode'
        | 'storeFed'
      >
    >,
  config: Pick<PlannerDiversityConfig, 'familyCapacityPerVariant'>,
  mechanicKey?: string,
): number {
  // Its unused facts are its room (`familyRoomLeft`), however many it made.
  if (family.storeFed) return Number.POSITIVE_INFINITY;
  if (family.capacity !== undefined) return family.capacity;
  const variants = mechanicKey
    ? (family.variants?.filter(
        (variant) =>
          !isVariantPausedFor(variant, mechanicKey) &&
          canAuthorFamilyEvidence(
            effectiveEvidenceType(family, variant),
            mechanicKey,
            variant.closestSliderMode ?? family.closestSliderMode,
            family.familyKey,
          ),
      ) ?? [])
    : (family.variants ?? []);
  return variants.length > 0
    ? variants.reduce(
        (sum, variant) =>
          sum + (variant.capacity ?? config.familyCapacityPerVariant),
        0,
      )
    : Number.POSITIVE_INFINITY;
}

/**
 * Approved items of `family` that count toward its capacity for
 * `mechanicKey`. A family whose templates are split between challenges (a
 * D-114 second home: God of War `hidden-boss`, the bomb's portrait and
 * المرحلة's «في أي جزء؟») counts only that challenge's items, so one home
 * filling up never closes the other. Every other family counts all its items,
 * as before.
 */
export function familyApprovedCount(
  family: Pick<CanonicalFamily, 'familyKey' | 'variants'>,
  coverage: SlotAllocationInput['coverage'],
  mechanicKey: string,
): number {
  const cov = coverage?.families?.[family.familyKey];
  const total =
    cov?.humanApprovedCount ?? cov?.capacityIndicator?.humanApprovedCount ?? 0;
  const splitHomes = family.variants?.some(
    (variant) => variant.pausedFor?.length,
  );
  if (!splitHomes || !cov?.byMechanic) return total;
  return cov.byMechanic[mechanicKey]?.humanApprovedCount ?? 0;
}

/**
 * The template a slot is written in. Prefers one neither this batch nor the
 * previous one used; then one this batch has not used; then any.
 */
function pickVariant(
  family: CanonicalFamily,
  usedInBatch: readonly string[],
  usedRecently: readonly string[],
  rng: () => number,
  mechanicKey: string,
  batchCount = 1,
  roomLeft?: Readonly<Record<string, number>>,
): FamilyVariant | undefined {
  const drawable = (family.variants ?? []).filter(
    (variant) =>
      !isVariantPausedFor(variant, mechanicKey) &&
      canAuthorFamilyEvidence(
        effectiveEvidenceType(family, variant),
        mechanicKey,
        variant.closestSliderMode ?? family.closestSliderMode,
        family.familyKey,
      ),
  );
  if (drawable.length === 0) return undefined;
  // A template whose own records are all taken by this batch is passed over,
  // while another has some.
  const withRecords = roomLeft
    ? drawable.filter(
        (variant) =>
          usedInBatch.filter((key) => key === variant.key).length <
          (roomLeft[variant.key] ?? Number.POSITIVE_INFINITY),
      )
    : drawable;
  const variants = withRecords.length > 0 ? withRecords : drawable;
  // A template with a share takes its turn only when the draw lets it: the
  // rotation would otherwise give it an equal turn whatever its share.
  const rationed = variants.some((variant) => variant.share !== undefined);
  const drawn = rationed
    ? variants.filter(
        (variant) => variant.share === undefined || rng() < variant.share,
      )
    : variants;
  if (drawn.length === 0) return undefined;
  // A template with a batchShare stops at its share of the batch, and waits
  // until the family's other templates have had their turn here. Without
  // one anywhere in the family, nothing below changes the draw.
  const limit = (variant: FamilyVariant) =>
    Math.max(1, Math.floor(batchCount * (variant.batchShare ?? 1)));
  const withRoom = drawn.filter(
    (variant) =>
      variant.batchShare === undefined ||
      usedInBatch.filter((key) => key === variant.key).length < limit(variant),
  );
  const open = withRoom.length > 0 ? withRoom : drawn;
  const unusedAll = open.filter(
    (variant) => !usedInBatch.includes(variant.key),
  );
  const unrationed = unusedAll.filter(
    (variant) => variant.batchShare === undefined,
  );
  const unusedHere = unrationed.length > 0 ? unrationed : unusedAll;
  const fresh = unusedHere.filter(
    (variant) => !usedRecently.includes(variant.key),
  );
  const pool =
    fresh.length > 0 ? fresh : unusedHere.length > 0 ? unusedHere : open;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

/**
 * Deterministically samples a family from a candidate pool according to composite weights.
 */
function pickWeightedFamily<
  T extends {
    family: CanonicalFamily;
    compositeWeight: number;
  },
>(
  pool: T[],
  rng: () => number,
  familyUsageCount: Record<string, number>,
  isExploration: boolean,
): T {
  if (pool.length === 1) {
    return pool[0];
  }

  // Calculate adjusted weights
  const adjusted = pool.map((item) => {
    const usage = familyUsageCount[item.family.familyKey] ?? 0;
    // For exploration, penalize already-used families to force diversity
    const usageDampening = isExploration ? 1.0 / (1.0 + usage * 2.0) : 1.0;
    return {
      item,
      weight: Math.max(0.001, item.compositeWeight * usageDampening),
    };
  });

  const totalWeight = adjusted.reduce((acc, a) => acc + a.weight, 0);
  const sample = rng() * totalWeight;

  let cumulative = 0;
  for (const { item, weight } of adjusted) {
    cumulative += weight;
    if (sample <= cumulative) {
      return item;
    }
  }

  return pool[pool.length - 1];
}

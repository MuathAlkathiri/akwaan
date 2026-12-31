import { CanonicalFamilyCatalog } from './canonical-family.types';
import {
  allocateCreativeSlots,
  calculateContinuousSaturationWeight,
  computeExplorationCount,
  familyApprovedCount,
  familyBankRoom,
  familyCapacity,
  RECALL_ONLY_FAMILY_SHARE,
} from './creative-slot-allocator';
import {
  CreativePlannerError,
  DEFAULT_PLANNER_DIVERSITY_CONFIG,
  SlotAllocationInput,
} from './creative-plan.types';
import {
  FamilyCoverageMetrics,
  ScopeHistoricalCoverageReport,
} from './historical-coverage.types';

describe('CreativeSlotAllocator (Slice 3A)', () => {
  const createMockCatalog = (familiesCount = 4): CanonicalFamilyCatalog => ({
    version: 1,
    worldKey: 'puzzles',
    scopeKey: 'wordplay-letters',
    digest: 'mock-catalog-sha256',
    structuredSources: ['profiles/puzzles/wordplay.md'],
    families: Array.from({ length: familiesCount }, (_, i) => ({
      familyKey: `family-${i + 1}`,
      name: `عائلة رقم ${i + 1}`,
      description: `وصف العائلة رقم ${i + 1}`,
      playerSolve: `حل اللغز بطريقة ${i + 1}`,
      scopeKey: 'wordplay-letters',
      worldKey: 'puzzles',
      modality: 'letter-permutation',
      source: 'profiles/puzzles/wordplay.md',
      mechanicFit: {
        'read-your-opponent':
          i === 0 ? 'EXCELLENT' : i === 1 ? 'GOOD' : 'LIMITED',
      },
    })),
  });

  const createMockCoverage = (
    familyCounts: Record<
      string,
      { human: number; operational?: number; unknown?: number }
    >,
  ): ScopeHistoricalCoverageReport => {
    const families: Record<string, FamilyCoverageMetrics> = {};
    let totalHuman = 0;
    let totalOperational = 0;

    for (const [key, counts] of Object.entries(familyCounts)) {
      totalHuman += counts.human;
      totalOperational += counts.operational ?? counts.human;
      families[key] = {
        familyKey: key,
        humanApprovedCount: counts.human,
        operationalApprovedCount: counts.operational ?? counts.human,
        approvalUnknownCount: counts.unknown ?? 0,
        playableCount: counts.human,
        approvedCount: counts.human,
        pendingCount: {
          pendingReview: 0,
          pendingPublication: 0,
          unapprovedDrafts: 0,
          total: 0,
        },
        byMechanic: {},
        capacityIndicator: {
          threshold: 50,
          humanApprovedCount: counts.human,
          operationalApprovedCount: counts.operational ?? counts.human,
          approvalUnknownCount: counts.unknown ?? 0,
          reached: counts.human >= 50,
          status: counts.human >= 50 ? 'AT_THRESHOLD' : 'BELOW_THRESHOLD',
          approvedCount: counts.human,
        },
        provenance: { source: 'CANONICAL_FAMILY_CATALOG', isClassified: true },
      };
    }

    return {
      worldKey: 'puzzles',
      scopeKey: 'wordplay-letters',
      totals: {
        operationalApproved: totalOperational,
        humanApproved: totalHuman,
        approvalUnknown: 0,
        uniquePlayable: totalHuman,
        uniquePending: 0,
        uniqueUnclassified: 0,
        uniqueApproved: totalOperational,
      },
      reconciliation: {
        operationalAndPlayable: totalHuman,
        operationalNotPlayable: 0,
        humanApprovedPlayable: totalHuman,
        humanApprovedNotPlayable: 0,
        unknownApprovalOperational: 0,
        pendingUnapprovedDrafts: 0,
        pendingReviewCandidates: 0,
        pendingPublicationCandidates: 0,
        rejectedExcludedCandidates: 0,
        archivedExcludedItems: 0,
        approvedAndPlayable: totalHuman,
        approvedNotPlayable: 0,
      },
      families,
      unclassified: {
        familyKey: 'UNCLASSIFIED',
        humanApprovedCount: 0,
        operationalApprovedCount: 0,
        approvalUnknownCount: 0,
        playableCount: 0,
        approvedCount: 0,
        pendingCount: {
          pendingReview: 0,
          pendingPublication: 0,
          unapprovedDrafts: 0,
          total: 0,
        },
        byMechanic: {},
        capacityIndicator: {
          threshold: 50,
          humanApprovedCount: 0,
          operationalApprovedCount: 0,
          approvalUnknownCount: 0,
          reached: false,
          status: 'BELOW_THRESHOLD',
          approvedCount: 0,
        },
        provenance: { source: 'UNCLASSIFIED', isClassified: false },
      },
      diagnostics: {
        isCatalogPresent: true,
        hasUnclassifiedContent: false,
        unclassifiedRatio: 0,
        hasUnknownApproval: false,
        unknownApprovalRatio: 0,
        warnings: [],
      },
    };
  };

  describe('1. Small-Batch Exploration Table (N=1..10)', () => {
    it('matches the approved deterministic small-batch table exactly for default config', () => {
      const expected = [
        { n: 1, exploration: 0 },
        { n: 2, exploration: 0 },
        { n: 3, exploration: 1 },
        { n: 4, exploration: 1 },
        { n: 5, exploration: 1 },
        { n: 6, exploration: 2 },
        { n: 7, exploration: 2 },
        { n: 8, exploration: 2 },
        { n: 9, exploration: 3 },
        { n: 10, exploration: 3 },
      ];

      for (const { n, exploration } of expected) {
        expect(
          computeExplorationCount(n, DEFAULT_PLANNER_DIVERSITY_CONFIG),
        ).toBe(exploration);
      }
    });

    it('returns 0 for non-positive batch sizes', () => {
      expect(computeExplorationCount(0)).toBe(0);
      expect(computeExplorationCount(-3)).toBe(0);
    });
  });

  describe('2. Configurable Exploration Parameters', () => {
    it('supports custom ratio and custom minBatchForExploration', () => {
      const customConfig = {
        ...DEFAULT_PLANNER_DIVERSITY_CONFIG,
        targetExplorationRatio: 0.5,
        minBatchForExploration: 2,
      };

      expect(computeExplorationCount(1, customConfig)).toBe(0);
      expect(computeExplorationCount(2, customConfig)).toBe(1);
      expect(computeExplorationCount(4, customConfig)).toBe(2);
    });

    it('returns 0 exploration slots when targetExplorationRatio is 0.0', () => {
      const customConfig = {
        ...DEFAULT_PLANNER_DIVERSITY_CONFIG,
        targetExplorationRatio: 0.0,
      };

      expect(computeExplorationCount(5, customConfig)).toBe(0);
      expect(computeExplorationCount(10, customConfig)).toBe(0);
    });
  });

  describe('3. Continuous Saturation Weighting Function', () => {
    it('is strictly continuous at threshold T=50 with no cliff', () => {
      const leftLimit = calculateContinuousSaturationWeight(49.9999, 50, 0.25);
      const atThreshold = calculateContinuousSaturationWeight(50, 50, 0.25);
      const rightLimit = calculateContinuousSaturationWeight(50.0001, 50, 0.25);

      expect(atThreshold).toBe(1.0);
      expect(Math.abs(leftLimit - 1.0)).toBeLessThan(0.001);
      expect(Math.abs(rightLimit - 1.0)).toBeLessThan(0.001);
    });

    it('is strictly monotonic decreasing across all counts', () => {
      const points = [0, 10, 25, 49, 50, 51, 75, 100, 200, 500];
      for (let i = 0; i < points.length - 1; i++) {
        const w1 = calculateContinuousSaturationWeight(points[i]);
        const w2 = calculateContinuousSaturationWeight(points[i + 1]);
        expect(w1).toBeGreaterThan(w2);
      }
    });

    it('remains strictly positive and never zero even at extreme saturations', () => {
      const w1000 = calculateContinuousSaturationWeight(1000, 50, 0.25);
      const w10000 = calculateContinuousSaturationWeight(10000, 50, 0.25);

      expect(w1000).toBeGreaterThan(0);
      expect(w10000).toBeGreaterThan(0);
    });

    it('starts at 1.75 for cold start (count=0) with default 0.25 discount', () => {
      const w0 = calculateContinuousSaturationWeight(0, 50, 0.25);
      expect(w0).toBe(1.75);
    });
  });

  describe('4. Historical Provenance Isolation', () => {
    it('evaluates saturation weight strictly against humanApprovedCount, ignoring unverified operational counts', () => {
      const catalog = createMockCatalog(2);
      // Family 1 has 0 human approvals, but 500 operational items without human proof
      const coverage = createMockCoverage({
        'family-1': { human: 0, operational: 500, unknown: 500 },
        'family-2': { human: 50, operational: 50, unknown: 0 },
      });

      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog,
        coverage,
        seed: 'test-provenance-seed',
      };

      const result = allocateCreativeSlots(input);
      expect(result.slots.length).toBe(5);

      // Family 1 must receive slots because its humanApprovedCount is 0 (healthy saturation weight 1.75)
      const f1Slots = result.slots.filter((s) => s.familyKey === 'family-1');
      expect(f1Slots.length).toBeGreaterThan(0);
    });
  });

  describe('5. Missing Catalog vs Malformed Catalog Handling', () => {
    it('returns empty slots and emits diagnostic when catalog is null or undefined (preserves V1 behavior)', () => {
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog: null,
      };

      const result = allocateCreativeSlots(input);
      expect(result.slots).toEqual([]);
      expect(result.exploitationCount).toBe(0);
      expect(result.explorationCount).toBe(0);
      expect(
        result.diagnostics.some((d) =>
          d.includes('FAMILY_CATALOG_UNAVAILABLE'),
        ),
      ).toBe(true);
    });

    it('fails closed with CreativePlannerError(FAMILY_CATALOG_MALFORMED) if catalog is malformed or incompatible', () => {
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog: {
          version: 999 as unknown as 1, // invalid version
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          families: [],
          digest: 'invalid',
          structuredSources: [],
        },
      };

      expect(() => allocateCreativeSlots(input)).toThrow(CreativePlannerError);
      try {
        allocateCreativeSlots(input);
      } catch (err: unknown) {
        expect((err as CreativePlannerError).code).toBe(
          'FAMILY_CATALOG_MALFORMED',
        );
      }
    });

    it('fails closed if catalog scopeKey does not match input scopeKey', () => {
      const catalog = createMockCatalog(2);
      catalog.scopeKey = 'different-scope';

      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 3,
        difficultyQuotas: { medium: 3 },
        catalog,
      };

      expect(() => allocateCreativeSlots(input)).toThrow(CreativePlannerError);
      try {
        allocateCreativeSlots(input);
      } catch (err: unknown) {
        expect((err as CreativePlannerError).code).toBe(
          'FAMILY_CATALOG_MALFORMED',
        );
      }
    });
  });

  describe('6b. Families paused by product decision', () => {
    const request = (
      catalog: ReturnType<typeof createMockCatalog>,
      mechanicKey = 'read-your-opponent',
    ): SlotAllocationInput => ({
      worldKey: 'puzzles',
      scopeKey: 'wordplay-letters',
      mechanicKey,
      count: 6,
      difficultyQuotas: { medium: 6 },
      catalog,
      seed: 'paused-seed',
    });

    it('never draws a paused family, and says which it skipped', () => {
      const catalog = createMockCatalog(3);
      catalog.families[0].status = 'paused';
      catalog.families[0].pausedReason = 'not in the current selection';

      const result = allocateCreativeSlots(request(catalog));
      const used = new Set(result.slots.map((s) => s.familyKey));
      expect(used.has('family-1')).toBe(false);
      expect(used.size).toBe(2);
      expect(result.diagnostics.join('\n')).toContain(
        'FAMILIES_PAUSED: 1 fitting family(ies)',
      );
      expect(result.diagnostics.join('\n')).toContain('family-1');
    });

    it('treats an explicit active status as no status at all', () => {
      const catalog = createMockCatalog(2);
      catalog.families[0].status = 'active';
      const used = new Set(
        allocateCreativeSlots(request(catalog)).slots.map((s) => s.familyKey),
      );
      expect(used).toEqual(new Set(['family-1', 'family-2']));
    });

    it('pauses a family for one mechanic and leaves it drawable for another', () => {
      const catalog = createMockCatalog(2);
      catalog.families[0].pausedFor = ['bomb'];
      for (const family of catalog.families)
        family.mechanicFit = { bomb: 'GOOD', 'read-your-opponent': 'GOOD' };

      const forBomb = new Set(
        allocateCreativeSlots(request(catalog, 'bomb')).slots.map(
          (s) => s.familyKey,
        ),
      );
      expect(forBomb).toEqual(new Set(['family-2']));

      const forRyo = new Set(
        allocateCreativeSlots(request(catalog)).slots.map((s) => s.familyKey),
      );
      expect(forRyo).toEqual(new Set(['family-1', 'family-2']));
    });

    it('fails closed, naming the paused families, when nothing else fits', () => {
      const catalog = createMockCatalog(2);
      for (const family of catalog.families) family.status = 'paused';
      try {
        allocateCreativeSlots(request(catalog));
        throw new Error('expected the allocator to refuse');
      } catch (err: unknown) {
        expect((err as CreativePlannerError).code).toBe(
          'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
        );
        expect((err as Error).message).toContain('is paused');
        expect((err as Error).message).toContain('family-1, family-2');
      }
    });
  });

  describe('6. Mechanic Fit & DO_NOT_FORCE Filtering', () => {
    it('strictly excludes families marked DO_NOT_FORCE for the requested mechanic', () => {
      const catalog = createMockCatalog(3);
      catalog.families[0].mechanicFit = {
        'read-your-opponent': 'DO_NOT_FORCE',
      };
      catalog.families[1].mechanicFit = { 'read-your-opponent': 'GOOD' };
      catalog.families[2].mechanicFit = { 'read-your-opponent': 'EXCELLENT' };

      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 6,
        difficultyQuotas: { medium: 4, easy: 1, hard: 1 },
        catalog,
        seed: 'mechanic-filter-seed',
      };

      const result = allocateCreativeSlots(input);
      const usedFamilyKeys = new Set(result.slots.map((s) => s.familyKey));
      expect(usedFamilyKeys.has('family-1')).toBe(false);
      expect(usedFamilyKeys.has('family-2')).toBe(true);
      expect(usedFamilyKeys.has('family-3')).toBe(true);
    });

    it('throws NO_COMPATIBLE_FAMILIES_FOR_MECHANIC if all families are DO_NOT_FORCE', () => {
      const catalog = createMockCatalog(2);
      catalog.families[0].mechanicFit = {
        'read-your-opponent': 'DO_NOT_FORCE',
      };
      catalog.families[1].mechanicFit = {
        'read-your-opponent': 'DO_NOT_FORCE',
      };

      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 3,
        difficultyQuotas: { medium: 3 },
        catalog,
      };

      expect(() => allocateCreativeSlots(input)).toThrow(CreativePlannerError);
      try {
        allocateCreativeSlots(input);
      } catch (err: unknown) {
        expect((err as CreativePlannerError).code).toBe(
          'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
        );
      }
    });
  });

  describe('7. 1-Family and 2-Family Catalogs Graceful Handling', () => {
    it('allocates 100% of slots to the single available family without failing diversity caps', () => {
      const catalog = createMockCatalog(1);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog,
        seed: 'single-family-seed',
      };

      const result = allocateCreativeSlots(input);
      expect(result.slots.length).toBe(5);
      expect(result.distinctFamiliesCount).toBe(1);
      expect(result.slots.every((s) => s.familyKey === 'family-1')).toBe(true);
      expect(
        result.diagnostics.some((d) => d.includes('SINGLE_FAMILY_CATALOG')),
      ).toBe(true);
    });

    it('allocates between 2 families smoothly without 50% cap violation errors', () => {
      const catalog = createMockCatalog(2);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog,
        seed: 'two-family-seed',
      };

      const result = allocateCreativeSlots(input);
      expect(result.slots.length).toBe(5);
      expect(result.distinctFamiliesCount).toBe(2);
    });
  });

  describe('8. Scope Diversity Constraints Precedence', () => {
    it('strictly satisfies exactFamilyDistribution if specified by Scope', () => {
      const catalog = createMockCatalog(4);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog,
        scopeConstraints: {
          exactFamilyDistribution: {
            'family-1': 3,
            'family-2': 2,
          },
        },
      };

      const result = allocateCreativeSlots(input);
      const count1 = result.slots.filter(
        (s) => s.familyKey === 'family-1',
      ).length;
      const count2 = result.slots.filter(
        (s) => s.familyKey === 'family-2',
      ).length;
      expect(count1).toBe(3);
      expect(count2).toBe(2);
    });

    it('strictly respects allowedFamilyKeys and forbiddenFamilyKeys', () => {
      const catalog = createMockCatalog(4);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 4,
        difficultyQuotas: { medium: 4 },
        catalog,
        scopeConstraints: {
          allowedFamilyKeys: ['family-2', 'family-3'],
          forbiddenFamilyKeys: ['family-3'],
        },
      };

      const result = allocateCreativeSlots(input);
      expect(result.slots.every((s) => s.familyKey === 'family-2')).toBe(true);
    });
  });

  describe('8c. Families the owner loves (favouredFamilyKeys)', () => {
    /** How many slots `family-1` gets over many seeds. */
    const slotsOfFirst = (scopeConstraints?: object) =>
      Array.from({ length: 200 }, (_, seed) =>
        allocateCreativeSlots({
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          mechanicKey: 'read-your-opponent',
          count: 5,
          difficultyQuotas: { medium: 5 },
          catalog: createMockCatalog(6),
          seed: String(seed),
          scopeConstraints,
        }),
      )
        .flatMap((plan) => plan.slots)
        .filter((slot) => slot.familyKey === 'family-1').length;

    it('come up more often, and still leave room for the others', () => {
      const usual = slotsOfFirst();
      const favoured = slotsOfFirst({ favouredFamilyKeys: ['family-1'] });
      expect(favoured).toBeGreaterThan(usual * 1.1);
      expect(favoured).toBeLessThan(1000 / 2);
    });

    it('stay out when the batch may not draw from them', () => {
      expect(
        slotsOfFirst({
          favouredFamilyKeys: ['family-1'],
          forbiddenFamilyKeys: ['family-1'],
        }),
      ).toBe(0);
    });
  });

  describe('8b. What each family has left (roomLeft, automatic batches)', () => {
    const plan =
      (
        count: number,
        scopeConstraints: SlotAllocationInput['scopeConstraints'],
        over: Partial<SlotAllocationInput> = {},
      ) =>
      () =>
        allocateCreativeSlots({
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          mechanicKey: 'read-your-opponent',
          count,
          difficultyQuotas: { medium: count },
          catalog: createMockCatalog(1),
          scopeConstraints,
          ...over,
        });

    it('asks a family for no more than it has left', () => {
      expect(plan(5, { roomLeft: { 'family-1': { total: 2 } } })).toThrow(
        expect.objectContaining({
          code: 'BATCH_EXCEEDS_FAMILY_ROOM',
          details: expect.objectContaining({ maxTargetCount: 2 }),
        }),
      );
      expect(
        plan(2, { roomLeft: { 'family-1': { total: 2 } } })().slots,
      ).toHaveLength(2);
    });

    it('names the families that are used up', () => {
      expect(plan(5, { roomLeft: { 'family-1': { total: 0 } } })).toThrow(
        expect.objectContaining({
          code: 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
          details: expect.objectContaining({
            usedUpFamilyKeys: ['family-1'],
          }),
        }),
      );
    });

    it('names them beside the full ones too', () => {
      const catalog = createMockCatalog(2);
      catalog.families[1].capacity = 1;
      expect(
        plan(
          5,
          { roomLeft: { 'family-1': { total: 0 } } },
          {
            catalog,
            coverage: createMockCoverage({
              'family-1': { human: 0 },
              'family-2': { human: 1 },
            }),
          },
        ),
      ).toThrow(
        expect.objectContaining({
          code: 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
          details: expect.objectContaining({
            fullFamilyKeys: ['family-2'],
            usedUpFamilyKeys: ['family-1'],
          }),
        }),
      );
    });

    it('goes on with the families that still have something', () => {
      const { slots } = plan(
        5,
        { roomLeft: { 'family-1': { total: 0 }, 'family-2': { total: 5 } } },
        { catalog: createMockCatalog(2) },
      )();
      expect(slots.map((slot) => slot.familyKey)).toEqual(
        Array(5).fill('family-2'),
      );
    });

    it('gives a template no more slots than its own records', () => {
      const catalog = createMockCatalog(1);
      catalog.families[0].variants = ['a', 'b'].map((key) => ({
        key,
        name: key,
        brief: key,
      }));
      for (const seed of ['one', 'two', 'three', 'four']) {
        const { slots } = plan(
          6,
          {
            roomLeft: {
              'family-1': { total: 6, byVariant: { a: 1, b: 5 } },
            },
          },
          { catalog, seed },
        )();
        expect(slots.filter((slot) => slot.variantKey === 'a')).toHaveLength(1);
        expect(slots.filter((slot) => slot.variantKey === 'b')).toHaveLength(5);
      }
    });
  });

  describe('9. 100% Deterministic Replayability and Seed Variation', () => {
    it('produces identical slots across multiple runs with identical seed', () => {
      const catalog = createMockCatalog(4);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 8,
        difficultyQuotas: { medium: 4, easy: 2, hard: 2 },
        catalog,
        seed: 'fixed-stable-seed-12345',
      };

      const run1 = allocateCreativeSlots(input);
      const run2 = allocateCreativeSlots(input);

      expect(run1.slots).toEqual(run2.slots);
      expect(run1.exploitationCount).toBe(run2.exploitationCount);
      expect(run1.explorationCount).toBe(run2.explorationCount);
    });

    it('produces different valid allocations when seeds differ', () => {
      const catalog = createMockCatalog(4);
      const input1: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 10,
        difficultyQuotas: { medium: 6, easy: 2, hard: 2 },
        catalog,
        seed: 'seed-alpha',
      };

      const input2: SlotAllocationInput = {
        ...input1,
        seed: 'seed-beta-differing',
      };

      const run1 = allocateCreativeSlots(input1);
      const run2 = allocateCreativeSlots(input2);

      // Both must satisfy small batch exploration count for N=10 (E=3)
      expect(run1.explorationCount).toBe(3);
      expect(run2.explorationCount).toBe(3);
      expect(run1.exploitationCount).toBe(7);
      expect(run2.exploitationCount).toBe(7);
    });
  });

  describe('10. Difficulty Quotas & Slot Directive Integrity', () => {
    it('matches difficultyQuotas exactly across slots', () => {
      const catalog = createMockCatalog(4);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 3, easy: 1, hard: 1 },
        catalog,
      };

      const result = allocateCreativeSlots(input);
      const counts: Record<string, number> = { medium: 0, easy: 0, hard: 0 };
      for (const slot of result.slots) {
        counts[slot.difficulty]++;
      }

      expect(counts.medium).toBe(3);
      expect(counts.easy).toBe(1);
      expect(counts.hard).toBe(1);
    });

    it('populates all mandatory slot fields', () => {
      const catalog = createMockCatalog(3);
      const input: SlotAllocationInput = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 3,
        difficultyQuotas: { medium: 1, easy: 1, hard: 1 },
        catalog,
      };

      const result = allocateCreativeSlots(input);
      for (const slot of result.slots) {
        expect(slot.slotIndex).toBeGreaterThanOrEqual(0);
        expect(slot.familyKey).toBeDefined();
        expect(slot.familyNameAr).toBeDefined();
        expect(['exploitation', 'exploration']).toContain(slot.mode);
        expect(['easy', 'medium', 'hard']).toContain(slot.difficulty);
        expect(slot.cognitiveTask.length).toBeGreaterThan(0);
        expect(slot.creativeAngle.length).toBeGreaterThan(0);
        expect(slot.mechanicFit).toBeDefined();
        expect(slot.selectionReason.length).toBeGreaterThan(0);
      }
    });
  });
  describe('Templates, capacity and the previous batch (2026-11-26)', () => {
    const variantsOf = (familyIndex: number, count: number) =>
      Array.from({ length: count }, (_, v) => ({
        key: `template-${v + 1}`,
        name: `قالب ${familyIndex}-${v + 1}`,
        brief: `Scenario ${v + 1} of family ${familyIndex}.`,
      }));
    const excellent = (count: number, variants = 0): CanonicalFamilyCatalog => {
      const catalog = createMockCatalog(count);
      return {
        ...catalog,
        families: catalog.families.map((family, index) => ({
          ...family,
          mechanicFit: { 'read-your-opponent': 'EXCELLENT' },
          ...(variants ? { variants: variantsOf(index + 1, variants) } : {}),
        })),
      };
    };
    const base = (over: Partial<SlotAllocationInput>): SlotAllocationInput => ({
      worldKey: 'puzzles',
      scopeKey: 'wordplay-letters',
      mechanicKey: 'read-your-opponent',
      count: 5,
      difficultyQuotas: { medium: 5 },
      seed: 'seed-1',
      ...over,
    });

    it('writes every slot in a named template, and never one twice while another is left', () => {
      const result = allocateCreativeSlots(
        base({
          catalog: excellent(2, 6),
          count: 6,
          difficultyQuotas: { medium: 6 },
        }),
      );
      for (const slot of result.slots) {
        expect(slot.variantKey).toMatch(/^template-\d$/);
        expect(slot.creativeAngle).toContain(`[${slot.variantKey}]`);
        expect(slot.creativeAngle.startsWith('TEMPLATE «')).toBe(true);
      }
      for (const familyKey of ['family-1', 'family-2']) {
        const used = result.slots
          .filter((slot) => slot.familyKey === familyKey)
          .map((slot) => slot.variantKey);
        expect(new Set(used).size).toBe(used.length);
      }
    });

    it('leaves a family without templates exactly as it was', () => {
      const result = allocateCreativeSlots(base({ catalog: excellent(3) }));
      for (const slot of result.slots) {
        expect(slot).not.toHaveProperty('variantKey');
        expect(slot.creativeAngle).not.toContain('TEMPLATE');
      }
    });

    it("gives the previous batch's families at most one slot when others can fill the rest", () => {
      for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
        const result = allocateCreativeSlots(
          base({
            catalog: excellent(6, 4),
            seed,
            recent: {
              familyKeys: ['family-1', 'family-2', 'family-3'],
              variantKeys: {},
            },
          }),
        );
        const repeated = result.slots.filter((slot) =>
          ['family-1', 'family-2', 'family-3'].includes(slot.familyKey),
        );
        expect(repeated.length).toBeLessThanOrEqual(1);
        expect(
          result.diagnostics.some((line) =>
            line.startsWith('RECENT_FAMILIES_REUSED'),
          ),
        ).toBe(false);
      }
    });

    it('rotates templates, and says so, when there are too few other families', () => {
      const result = allocateCreativeSlots(
        base({
          catalog: excellent(2, 6),
          count: 4,
          difficultyQuotas: { medium: 4 },
          recent: {
            familyKeys: ['family-1', 'family-2'],
            variantKeys: {
              'family-1': ['template-1', 'template-2'],
              'family-2': ['template-1', 'template-2'],
            },
          },
        }),
      );
      expect(result.slots).toHaveLength(4);
      for (const slot of result.slots) {
        expect(['template-1', 'template-2']).not.toContain(slot.variantKey);
      }
      expect(
        result.diagnostics.some((line) =>
          line.startsWith('RECENT_FAMILIES_REUSED'),
        ),
      ).toBe(true);
    });

    it('stops drawing a family that is full, and refuses when all are', () => {
      const catalog = excellent(3, 2); // 2 templates × 6 = 12 each
      const partlyFull = allocateCreativeSlots(
        base({
          catalog,
          coverage: createMockCoverage({
            'family-1': { human: 12 },
            'family-2': { human: 3 },
            'family-3': { human: 0 },
          }),
        }),
      );
      expect(
        partlyFull.slots.some((slot) => slot.familyKey === 'family-1'),
      ).toBe(false);
      expect(
        partlyFull.diagnostics.some((line) =>
          line.startsWith('FAMILIES_FULL: 1'),
        ),
      ).toBe(true);

      expect(() =>
        allocateCreativeSlots(
          base({
            catalog,
            coverage: createMockCoverage({
              'family-1': { human: 12 },
              'family-2': { human: 12 },
              'family-3': { human: 40 },
            }),
          }),
        ),
      ).toThrow(/is full \(family-1, family-2, family-3\)/);
    });

    it('sizes capacity from templates or an explicit number, and caps nothing else', () => {
      const config = { familyCapacityPerVariant: 6 };
      expect(familyCapacity({ variants: variantsOf(1, 5) }, config)).toBe(30);
      expect(familyCapacity({ capacity: 150 }, config)).toBe(150);
      expect(
        familyCapacity({ capacity: 9, variants: variantsOf(1, 5) }, config),
      ).toBe(9);
      expect(familyCapacity({}, config)).toBe(Number.POSITIVE_INFINITY);
    });
  });
});

/**
 * Families a batch may only spend a little of itself on.
 *
 * From a live مين أقرب batch of five for the Saudi league (owner,
 * 2026-12-01): two of the five asked for a year. مين أقرب is the mechanic
 * built for estimating, and a year is the one answer nobody estimates — it
 * is known or it is a shot in the dark. One such slot in five is a fair
 * share; two is a third of the batch spent on recall.
 */
describe('holding a recall-only family to a small share of the batch', () => {
  const catalog = (keys: string[]): CanonicalFamilyCatalog => ({
    version: 1,
    worldKey: 'football',
    scopeKey: 'saudi-league',
    digest: 'catalog-recall-share',
    structuredSources: ['profiles/football/saudi-league.md'],
    families: keys.map((familyKey) => ({
      familyKey,
      name: familyKey,
      description: familyKey,
      playerSolve: 'يقدّر الرقم',
      scopeKey: 'saudi-league',
      worldKey: 'football',
      modality: 'text',
      source: 'profiles/football/saudi-league.md',
      mechanicFit: { closest: 'EXCELLENT' as const },
    })),
  });

  const allocate = (count: number, seed: string) =>
    allocateCreativeSlots({
      worldKey: 'football',
      scopeKey: 'saudi-league',
      mechanicKey: 'closest',
      count,
      difficultyQuotas: { medium: count },
      catalog: catalog([
        'event-year',
        'career-total',
        'season-goals-choice',
        'stadium-capacity',
        'title-count-choice',
      ]),
      seed,
    });

  it('is declared as a share, so it holds at any batch size', () => {
    expect(RECALL_ONLY_FAMILY_SHARE['event-year']).toBe(0.2);
  });

  it('gives a batch of five at most one year question, whatever the seed', () => {
    for (const seed of ['a', 'b', 'c', 'saudi-league-1', 'saudi-league-2']) {
      const years = allocate(5, seed).slots.filter(
        (slot) => slot.familyKey === 'event-year',
      );
      expect(years.length).toBeLessThanOrEqual(1);
    }
  });

  it('scales with the batch rather than capping at one forever', () => {
    const years = allocate(20, 'bigger-batch').slots.filter(
      (slot) => slot.familyKey === 'event-year',
    );
    expect(years.length).toBeLessThanOrEqual(4);
  });

  it('leaves every other family on the ordinary diversity cap', () => {
    // The point is one family, not a tighter batch: nothing else moves.
    const slots = allocate(5, 'other-families').slots;
    expect(slots).toHaveLength(5);
    expect(new Set(slots.map((slot) => slot.familyKey)).size).toBeGreaterThan(
      1,
    );
  });
});

/**
 * Holding a batch to the families the owner named.
 *
 * `allowedFamilyKeys` has been in the allocator since it was written, and
 * nothing ever passed it. Without it a batch cannot be all of one family —
 * and so a batch of twenty composed questions, which costs nothing to make,
 * was impossible to ask for (owner, 2026-12-01).
 */
describe('a batch held to the families the owner chose', () => {
  const catalog = (keys: string[]): CanonicalFamilyCatalog => ({
    version: 1,
    worldKey: 'football',
    scopeKey: 'serie-a',
    digest: 'catalog-allowed-families',
    structuredSources: ['profiles/football/serie-a.md'],
    families: keys.map((familyKey) => ({
      familyKey,
      name: familyKey,
      description: familyKey,
      playerSolve: 'x',
      scopeKey: 'serie-a',
      worldKey: 'football',
      modality: 'text',
      source: 'profiles/football/serie-a.md',
      mechanicFit: { 'read-your-opponent': 'EXCELLENT' as const },
    })),
  });

  const allocate = (
    allowedFamilyKeys?: string[],
    seed = 'allowed-families-seed',
  ) =>
    allocateCreativeSlots({
      worldKey: 'football',
      scopeKey: 'serie-a',
      mechanicKey: 'read-your-opponent',
      count: 4,
      difficultyQuotas: { medium: 4 },
      catalog: catalog(['lineup-flags', 'player-photo', 'kit-season']),
      seed,
      ...(allowedFamilyKeys ? { scopeConstraints: { allowedFamilyKeys } } : {}),
    });

  it('spends the whole batch on one family when only one is allowed', () => {
    const slots = allocate(['lineup-flags']).slots;
    expect(slots).toHaveLength(4);
    expect(slots.every((slot) => slot.familyKey === 'lineup-flags')).toBe(true);
  });

  it('draws only from the allowed set when several are named', () => {
    const slots = allocate(['lineup-flags', 'kit-season']).slots;
    expect(slots).toHaveLength(4);
    expect(
      slots.every((slot) =>
        ['lineup-flags', 'kit-season'].includes(slot.familyKey),
      ),
    ).toBe(true);
  });

  // Kashkool trial 2026-12-29: three batches of four came out 3 and 1.
  it('gives every named family its share, whatever the seed', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const families = allocate(
        ['lineup-flags', 'kit-season'],
        `seed-${seed}`,
      ).slots.map((slot) => slot.familyKey);
      expect(families.filter((key) => key === 'kit-season')).toHaveLength(2);
    }
  });

  it('leaves the allocator alone when nothing is named', () => {
    expect(
      new Set(allocate().slots.map((slot) => slot.familyKey)).size,
    ).toBeGreaterThan(1);
  });

  it('refuses rather than quietly widening when no named family fits', () => {
    // The caller turns this into "none of the chosen families are available
    // in this Scope", which names the mistake instead of returning a batch
    // the owner did not ask for.
    expect(() => allocate(['no-such-family'])).toThrow(
      /NO_COMPATIBLE_FAMILIES_FOR_MECHANIC/,
    );
  });
});

/**
 * A family that declares its `capacity` is saying how many different answers
 * it has. From a live production batch (2026-12-05): God of War «اقرأ خصمك»
 * had one family of about ten weapons, was asked for twenty questions, and
 * returned the same weapons again — 18 repeats of earlier candidates and 10
 * inside the batch.
 */
describe('never asking a family for more answers than it has left', () => {
  const family = (familyKey: string, extra: Record<string, unknown> = {}) => ({
    familyKey,
    name: familyKey,
    description: familyKey,
    playerSolve: 'يحدد السلاح',
    scopeKey: 'god-of-war',
    worldKey: 'video-games',
    modality: 'text',
    source: 'profiles/video-games/god-of-war.md',
    mechanicFit: { 'read-your-opponent': 'EXCELLENT' as const },
    ...extra,
  });
  const catalog = (
    families: ReturnType<typeof family>[],
  ): CanonicalFamilyCatalog => ({
    version: 1,
    worldKey: 'video-games',
    scopeKey: 'god-of-war',
    digest: 'catalog-room',
    structuredSources: ['profiles/video-games/god-of-war.md'],
    families,
  });
  const allocate = (
    families: ReturnType<typeof family>[],
    count: number,
    approved: Record<string, number> = {},
  ) =>
    allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'god-of-war',
      mechanicKey: 'read-your-opponent',
      count,
      difficultyQuotas: { medium: count },
      catalog: catalog(families),
      coverage: {
        worldKey: 'video-games',
        scopeKey: 'god-of-war',
        totals: { humanApproved: 0, operationalApproved: 0 },
        families: Object.fromEntries(
          Object.entries(approved).map(([key, humanApprovedCount]) => [
            key,
            { humanApprovedCount },
          ]),
        ),
      } as unknown as ScopeHistoricalCoverageReport,
      seed: 'room',
    });

  it('refuses a batch larger than a lone family has answers, and says how many fit', () => {
    let error: unknown;
    try {
      allocate([family('required-weapon', { capacity: 10 })], 20);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(CreativePlannerError);
    expect((error as CreativePlannerError).code).toBe(
      'BATCH_EXCEEDS_FAMILY_ROOM',
    );
    expect((error as CreativePlannerError).details).toMatchObject({
      maxTargetCount: 10,
      requestedCount: 20,
      familyRoom: { 'required-weapon': 10 },
    });
  });

  it('counts what the library already approved against the family', () => {
    expect(() =>
      allocate([family('required-weapon', { capacity: 10 })], 8, {
        'required-weapon': 4,
      }),
    ).toThrow(/Only 6 more question/);
    expect(
      allocate([family('required-weapon', { capacity: 10 })], 6, {
        'required-weapon': 4,
      }).slots,
    ).toHaveLength(6);
  });

  it('spills the rest onto families with room instead of repeating', () => {
    const slots = allocate(
      [family('required-weapon', { capacity: 3 }), family('hidden-boss')],
      10,
    ).slots;
    expect(slots).toHaveLength(10);
    expect(
      slots.filter((slot) => slot.familyKey === 'required-weapon').length,
    ).toBeLessThanOrEqual(3);
  });

  it('leaves a family without a declared capacity as it was', () => {
    // One numeric template can carry twenty different answers: the
    // per-template default is an estimate, not a pool, and stays soft.
    expect(
      allocate(
        [
          family('gameplay-numbers', {
            variants: [{ key: 'a', name: 'a', brief: 'a' }],
          }),
        ],
        20,
      ).slots,
    ).toHaveLength(20);
  });
});

/**
 * A D-114 second home split by template (God of War `hidden-boss`: the bomb's
 * portrait, and المرحلة's «في أي جزء؟» over a bank of 33 bosses). Each home
 * counts its own approved items against its own templates' capacity, so the
 * bomb's items never fill المرحلة and the bank's size never lifts the bomb.
 */
describe('a family with a second home on another template', () => {
  const hiddenBoss = {
    familyKey: 'hidden-boss',
    variants: [
      { key: 'portrait', name: 'p', brief: 'p', pausedFor: ['marhala'] },
      {
        key: 'which-game',
        name: 'w',
        brief: 'w',
        pausedFor: ['bomb'],
        capacity: 33,
      },
    ],
  };
  const coverage = {
    families: {
      'hidden-boss': {
        humanApprovedCount: 9,
        byMechanic: { bomb: { humanApprovedCount: 9 } },
      },
    },
  } as unknown as ScopeHistoricalCoverageReport;
  const config = { familyCapacityPerVariant: 6 };

  it('sizes each home from its own templates', () => {
    expect(familyCapacity(hiddenBoss, config, 'bomb')).toBe(6);
    expect(familyCapacity(hiddenBoss, config, 'marhala')).toBe(33);
    expect(familyCapacity(hiddenBoss, config)).toBe(39);
  });

  it('counts each home’s own approved items', () => {
    expect(familyApprovedCount(hiddenBoss, coverage, 'bomb')).toBe(9);
    expect(familyApprovedCount(hiddenBoss, coverage, 'marhala')).toBe(0);
  });

  it('still counts every item of a family with one home', () => {
    expect(
      familyApprovedCount(
        {
          familyKey: 'hidden-boss',
          variants: [{ key: 'p', name: 'p', brief: 'p' }],
        },
        coverage,
        'marhala',
      ),
    ).toBe(9);
    expect(
      familyApprovedCount({ familyKey: 'hidden-boss' }, coverage, 'bomb'),
    ).toBe(9);
  });
});

/**
 * Animals/wild round 3: two very-easy standing photos in a bomb of three, and
 * «مين أقرب» to be gestation with one speed at most. A template's
 * `batchShare` caps it to its part of the batch and lets the family's other
 * templates go first; a family without one is drawn as before.
 */
describe('a template held to its share of the batch (batchShare)', () => {
  const catalog = (
    variants: Array<{ key: string; batchShare?: number }>,
  ): CanonicalFamilyCatalog => ({
    version: 1,
    worldKey: 'animals',
    scopeKey: 'wild',
    digest: 'catalog-batch-share',
    structuredSources: ['k.md'],
    families: [
      {
        familyKey: 'estimate',
        name: 'تقدير',
        description: 'd',
        playerSolve: 'p',
        scopeKey: 'wild',
        worldKey: 'animals',
        modality: 'numeric-estimation',
        closestSliderMode: 'numeric-range',
        evidenceType: 'none',
        answerModes: ['closest'],
        source: 'k.md',
        mechanicFit: { closest: 'EXCELLENT' },
        variants: variants.map((v) => ({ ...v, name: v.key, brief: v.key })),
      },
    ],
  });
  const draw = (
    variants: Array<{ key: string; batchShare?: number }>,
    count: number,
    seed: string,
    recent?: string[],
  ) =>
    allocateCreativeSlots({
      worldKey: 'animals',
      scopeKey: 'wild',
      mechanicKey: 'closest',
      count,
      difficultyQuotas: { medium: count },
      catalog: catalog(variants),
      seed,
      // Named, so the lone family may fill the batch.
      scopeConstraints: { allowedFamilyKeys: ['estimate'] },
      ...(recent
        ? { recent: { familyKeys: [], variantKeys: { estimate: recent } } }
        : {}),
    }).slots.map((slot) => slot.variantKey);

  it.each(['a', 'b', 'c', 'd', 'e', 'f'])(
    'gives a batch of three two of the open template and one of the capped one (seed %s)',
    (seed) => {
      const keys = draw(
        [{ key: 'gestation' }, { key: 'top-speed', batchShare: 0.34 }],
        3,
        seed,
      );
      expect(keys.filter((k) => k === 'top-speed')).toHaveLength(1);
      expect(keys.filter((k) => k === 'gestation')).toHaveLength(2);
      // The open template takes its turn first.
      expect(keys[0]).toBe('gestation');
    },
  );

  it('never draws the capped template in a one-slot batch while another is open', () => {
    for (const seed of ['a', 'b', 'c', 'd'])
      expect(
        draw(
          [{ key: 'in-action' }, { key: 'adult', batchShare: 0.34 }],
          1,
          seed,
          ['in-action'],
        ),
      ).toEqual(['in-action']);
  });

  it('scales the cap with the batch', () => {
    const keys = draw(
      [{ key: 'gestation' }, { key: 'top-speed', batchShare: 0.34 }],
      6,
      'six',
    );
    expect(keys.filter((k) => k === 'top-speed')).toHaveLength(2);
  });

  it('rotates a family without batchShare as before', () => {
    const keys = draw([{ key: 'a' }, { key: 'b' }, { key: 'c' }], 3, 'plain');
    expect([...keys].sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('CreativeSlotAllocator · recipe templates', () => {
  it('carries a template’s recipeImage onto its slots, and nothing onto others', () => {
    const recipeImage = {
      dataset: 'content-sources/video-games/resident-evil/recipes.json',
      hidden: 'input' as const,
    };
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'video-games',
      scopeKey: 'resident-evil',
      digest: 'd',
      structuredSources: ['k.md'],
      families: [
        {
          familyKey: 'survival-recipes',
          name: 'وصفات النجاة',
          description: 'd',
          scopeKey: 'resident-evil',
          worldKey: 'video-games',
          modality: 'image',
          evidenceType: 'image',
          source: 'k.md',
          mechanicFit: { marhala: 'EXCELLENT' },
          variants: [
            { key: 'missing-ingredient', name: 'ن', brief: 'b', recipeImage },
            { key: 'other', name: 'م', brief: 'b' },
          ],
        },
      ],
    };
    const result = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'resident-evil',
      mechanicKey: 'marhala',
      count: 6,
      difficultyQuotas: { medium: 6, easy: 0, hard: 0 },
      catalog,
      seed: 'recipe-seed',
    });
    expect(result.slots.length).toBe(6);
    for (const slot of result.slots) {
      if (slot.variantKey === 'missing-ingredient')
        expect(slot.recipeImage).toEqual(recipeImage);
      else expect(slot.recipeImage).toBeUndefined();
    }
    expect(
      result.slots.some((slot) => slot.variantKey === 'missing-ingredient'),
    ).toBe(true);
  });
});

describe('CreativeSlotAllocator · a family-wide recipe', () => {
  it('carries the family’s recipeImage onto every slot of it (Minecraft’s grid)', () => {
    const recipeImage = {
      dataset: 'content-sources/video-games/minecraft/crafting-recipes.json',
      hidden: 'input' as const,
    };
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'video-games',
      scopeKey: 'minecraft',
      digest: 'd',
      structuredSources: ['k.md'],
      families: [
        {
          familyKey: 'crafting-grid',
          name: 'طاولة التصنيع',
          description: 'd',
          scopeKey: 'minecraft',
          worldKey: 'video-games',
          modality: 'image',
          evidenceType: 'image',
          source: 'k.md',
          mechanicFit: { bomb: 'EXCELLENT' },
          recipeImage,
        },
      ],
    };
    const result = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'minecraft',
      mechanicKey: 'bomb',
      count: 3,
      difficultyQuotas: { medium: 3, easy: 0, hard: 0 },
      catalog,
      seed: 'family-recipe',
    });
    expect(result.slots.length).toBe(3);
    for (const slot of result.slots)
      expect(slot.recipeImage).toEqual(recipeImage);
  });
});

describe('familyBankRoom: a batch never asks a bank for more than it holds', () => {
  const entry = (key: string, variant?: string) =>
    ({ key, brief: key, ...(variant ? { variant } : {}) }) as never;
  const variant = (key: string, over: Record<string, unknown> = {}) =>
    ({ key, name: key, brief: key, ...over }) as never;

  it('is unbounded for a family with no bank', () => {
    expect(familyBankRoom({ variants: [variant('a')] }, 'closest')).toBe(
      Number.POSITIVE_INFINITY,
    );
  });

  it('counts the entries of the templates open to the mechanic', () => {
    // «وين تقع على الخط؟» after 2026-12-14: «في مسيرة الفنان» paused, three
    // entries for «بين أغنيتين».
    expect(
      familyBankRoom(
        {
          variants: [
            variant('between-songs'),
            variant('artist-career', { status: 'paused' }),
          ],
          bank: [
            entry('a', 'between-songs'),
            entry('b', 'between-songs'),
            entry('c', 'between-songs'),
          ],
        },
        'closest',
      ),
    ).toBe(3);
  });

  it('counts an entry written for any template, and ignores a closed one', () => {
    expect(
      familyBankRoom(
        {
          variants: [variant('x'), variant('y', { pausedFor: ['closest'] })],
          bank: [entry('a'), entry('b', 'x'), entry('c', 'y')],
        },
        'closest',
      ),
    ).toBe(2);
  });

  it('leaves a family with a bankless open template unbounded: that template is the model’s (D-114)', () => {
    expect(
      familyBankRoom(
        {
          variants: [variant('which-part'), variant('portrait')],
          bank: [entry('a', 'which-part')],
        },
        'bomb',
      ),
    ).toBe(Number.POSITIVE_INFINITY);
  });
});

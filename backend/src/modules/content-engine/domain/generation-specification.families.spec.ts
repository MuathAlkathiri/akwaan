import {
  MAX_SELECTED_FAMILY_KEYS,
  computeGenerationPlanSeed,
  normalizeFamilyKeys,
  GenerationSpecValidationError,
  GenerationSpecification,
  freezeGenerationSpecification,
} from './generation-specification';

/**
 * Choosing which families a batch draws from.
 *
 * The allocator has always accepted an allowed list; nothing ever passed one,
 * so a batch could not be held to a single family — and a batch of twenty
 * composed questions was impossible, because the allocator always mixed in
 * families a model has to write (owner, 2026-12-01).
 *
 * The choice belongs to the *specification* because the plan seed is a hash
 * of it. Carried beside the specification instead, Preflight would price one
 * plan and Submit would run another.
 */
const spec = (over: Partial<GenerationSpecification> = {}) =>
  freezeGenerationSpecification({
    specVersion: 1,
    worldKey: 'football',
    scopeKey: 'serie-a',
    mechanicKey: 'read-your-opponent',
    answerMode: 'multiple_choice',
    targetCount: 5,
    difficulty: null,
    ryoDifficultyTargets: null,
    batchGuidance: null,
    contextHash: 'ctx',
    ruleSetDigest: 'rules',
    promptVersion: 'v1',
    provider: 'openrouter',
    generationModel: 'model',
    qualityModel: null,
    temperature: null,
    omitTemperature: false,
    reasoningEffort: null,
    outputTokensPerCandidate: 500,
    maxOutputTokens: 2500,
    ...over,
  } as GenerationSpecification);

describe('the families a batch is held to', () => {
  it('trims, de-duplicates and sorts, so the same choice is the same batch', () => {
    expect(
      normalizeFamilyKeys([' lineup-flags ', 'squad-edition', 'lineup-flags']),
    ).toEqual(['lineup-flags', 'squad-edition']);
    // Named in the other order, it has to seed the identical plan.
    expect(normalizeFamilyKeys(['squad-edition', 'lineup-flags'])).toEqual([
      'lineup-flags',
      'squad-edition',
    ]);
  });

  it('reads an empty or absent choice as no choice at all', () => {
    expect(normalizeFamilyKeys(undefined)).toBeUndefined();
    expect(normalizeFamilyKeys(null)).toBeUndefined();
    expect(normalizeFamilyKeys([])).toBeUndefined();
    expect(normalizeFamilyKeys(['', '   '])).toBeUndefined();
  });

  it('refuses a shape that is not a list of keys, and a list that is too long', () => {
    expect(() => normalizeFamilyKeys('lineup-flags')).toThrow(
      GenerationSpecValidationError,
    );
    expect(() =>
      normalizeFamilyKeys(
        Array.from({ length: MAX_SELECTED_FAMILY_KEYS + 1 }, (_, i) => `f-${i}`),
      ),
    ).toThrow(GenerationSpecValidationError);
  });

  it('changes the plan seed, so Preflight and Submit cannot disagree', () => {
    const open = computeGenerationPlanSeed(spec());
    const held = computeGenerationPlanSeed(
      spec({ familyKeys: ['lineup-flags'] }),
    );
    expect(held).not.toBe(open);
    // And the same choice seeds the same plan, whatever order it arrived in.
    expect(
      computeGenerationPlanSeed(
        spec({ familyKeys: ['lineup-flags', 'squad-edition'] }),
      ),
    ).toBe(
      computeGenerationPlanSeed(
        spec({ familyKeys: ['squad-edition', 'lineup-flags'] }),
      ),
    );
  });

  it('leaves every batch that named no families hashing exactly as before', () => {
    // The field is conditional in the hashed payload for this reason: a job
    // created before families could be chosen keeps its seed and plan digest.
    expect(computeGenerationPlanSeed(spec({ familyKeys: [] }))).toBe(
      computeGenerationPlanSeed(spec()),
    );
  });

  it('carries the choice through freezing', () => {
    expect(spec({ familyKeys: ['lineup-flags'] }).familyKeys).toEqual([
      'lineup-flags',
    ]);
    expect(spec().familyKeys).toBeUndefined();
  });
});

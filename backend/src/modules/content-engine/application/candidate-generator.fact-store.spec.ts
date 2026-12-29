import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ConfigService } from '@nestjs/config';
import type { CanonicalFamily } from '../domain/canonical-family.types';
import { computedFacts } from '../domain/computed-facts';
import { withFactBanks } from '../domain/fact-bank';
import { verifyBankDirectCandidate } from '../domain/family-bank';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  BRAND_FACTS,
  FACT_NOW,
  FACT_SCOPE,
  FACT_WORLD,
  factFamily,
} from '../testing/engine-facts.fixture';
import {
  AuthoringContextService,
  ResolvedAuthoringContext,
} from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';

/**
 * Stored facts through the real generator and the real screen: a batch of
 * them calls no model and reserves no money.
 */
const storeFed = (
  familyKey: 'brand-country' | 'airport-distance',
): CanonicalFamily => {
  const family = factFamily(familyKey);
  const home = { worldKey: FACT_WORLD, scopeKey: FACT_SCOPE, familyKey };
  return withFactBanks(
    {
      version: 1,
      worldKey: FACT_WORLD,
      scopeKey: FACT_SCOPE,
      families: [family],
      digest: 'd',
      structuredSources: [],
    },
    familyKey === 'brand-country'
      ? BRAND_FACTS
      : computedFacts(family.factRecipe!, { ...home, now: FACT_NOW }),
  ).families[0];
};

const ROOT = resolve(__dirname, '../../../../..');

/** A computed family as the catalog has it, with only one of its templates. */
const fromCatalog = (
  scopeKey: string,
  familyKey: string,
  template: string,
): CanonicalFamily => {
  const home = { worldKey: 'kashkool', scopeKey };
  const catalog = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService).resolveCanonicalFamiliesForScope(home);
  const { factRecipe } = catalog.families.find(
    (family) => family.familyKey === familyKey,
  )!;
  const facts = computedFacts(factRecipe!, {
    ...home,
    familyKey,
    now: FACT_NOW,
  }).filter(({ variant }) => variant === template);
  const family = withFactBanks(catalog, facts).families.find(
    (one) => one.familyKey === familyKey,
  )!;
  return {
    ...family,
    variants: family.variants!.filter(({ key }) => key === template),
  };
};

async function run(
  family: CanonicalFamily,
  mechanicKey: string,
  count: number,
  existingEntityIds: string[] = [],
) {
  const config = { get: () => undefined } as unknown as ConfigService;
  const updateOne = jest.fn<{ exec(): Promise<unknown> }, unknown[]>(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const reserve = jest.fn();
  const generateText = jest.fn();
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    { reserve, settle: jest.fn() } as never,
    config,
    { generateText } as never,
  );
  const [variant] = family.variants!;
  const home = { worldKey: FACT_WORLD, scopeKey: FACT_SCOPE, mechanicKey };
  await generator.generate({
    jobId: '6b1ee54083296ae0accb548',
    leaseEpoch: 1,
    attempt: 1,
    count,
    existingEntityIds,
    context: {
      ...home,
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      sources: {},
      canonicalFamilies: { families: [family] },
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    } as unknown as ResolvedAuthoringContext,
    generationPlan: {
      ...new GenerationPlannerService().plan({ ...home, count }),
      slots: Array.from({ length: count }, (_none, slotIndex) => ({
        slotIndex,
        familyKey: family.familyKey,
        familyNameAr: family.name,
        familyModality: family.modality,
        evidenceType: 'none',
        ...(mechanicKey === 'closest'
          ? { closestSliderMode: 'numeric-range' }
          : {}),
        variantKey: variant.key,
        mode: 'exploitation',
        difficulty: 'medium',
        cognitiveTask: 't',
        creativeAngle: 'a',
        mechanicFit: 'EXCELLENT',
        selectionReason: 'r',
      })),
    } as never,
  } as never);
  const rows = updateOne.mock.calls.map(([, update]) => {
    const { $set, $setOnInsert } = update as Record<string, object>;
    return { ...$setOnInsert, ...$set } as {
      draft: Record<string, unknown> & { prompt: { ar: string } };
      authoring: Record<string, unknown> & {
        assignedSlot: { familyKey: string };
      };
      factualClaims: string[];
    };
  });
  const screen = new DeterministicScreenService(config);
  screen.beginBatch();
  const blockers = rows.flatMap((row, index) =>
    screen
      .screen(
        row.draft as never,
        {
          ...row.authoring,
          familyCompliance: evaluateFamilyCompliance({
            assignedFamilyKey: row.authoring.assignedSlot.familyKey,
            draft: row.draft as never,
            authoring: row.authoring,
          }),
        },
        { candidateId: `c${index}`, ...home },
      )
      .findings.filter(({ severity }) => severity === 'blocking')
      .map(({ code }) => code),
  );
  return { rows, blockers, reserve, generateText };
}

describe('a batch of stored facts', () => {
  it.each([
    ['brand-country', 'read-your-opponent', 5],
    ['airport-distance', 'closest', 10],
  ] as const)(
    '%s: every question is written and passes, with no model and no money',
    async (familyKey, mechanicKey, count) => {
      const family = storeFed(familyKey);
      const { rows, blockers, reserve, generateText } = await run(
        family,
        mechanicKey,
        count,
      );
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(rows).toHaveLength(count);
      expect(new Set(rows.map(({ draft }) => draft.prompt.ar)).size).toBe(
        count,
      );
      expect(blockers).toEqual([]);
      for (const row of rows)
        expect(
          verifyBankDirectCandidate({
            authoring: row.authoring,
            factualClaims: row.factualClaims,
            families: [family],
          })?.state,
        ).toBe('SUPPORTED');
    },
    60_000,
  );

  (existsSync(join(ROOT, 'ai/.opencode/skills')) ? it : it.skip).each([
    ['aviation', 'airport-code-city', 'ticket', 'read-your-opponent'],
    ['aviation', 'airport-code-city', 'trip', 'read-your-opponent'],
    ['tech', 'who-calls', 'who-calls', 'read-your-opponent'],
    ['tech', 'who-calls', 'which-code', 'read-your-opponent'],
    ['space-nature', 'your-weight-there', 'your-weight', 'closest'],
    ['space-nature', 'your-weight-there', 'you-lift', 'closest'],
  ])(
    '%s/%s %s: as the catalog has it, passes with no model and no money',
    async (scopeKey, familyKey, template, mechanicKey) => {
      const family = fromCatalog(scopeKey, familyKey, template);
      const count = Math.min(5, family.bank!.length);
      const { rows, blockers, reserve, generateText } = await run(
        family,
        mechanicKey,
        count,
      );
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(rows).toHaveLength(count);
      expect(blockers).toEqual([]);
    },
    60_000,
  );

  it('stops when every fact was asked, with no model to fall back on', async () => {
    const family = storeFed('brand-country');
    const used = family.bank!.map(
      ({ key }) => `family-bank:brand-country:${key}`,
    );
    await expect(run(family, 'read-your-opponent', 1, used)).rejects.toThrow(
      'FAMILY_BANK_EXHAUSTED',
    );
  }, 60_000);
});

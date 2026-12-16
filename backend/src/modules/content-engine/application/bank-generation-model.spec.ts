import type { ConfigService } from '@nestjs/config';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';
import { isBankDirectBatch } from '../domain/family-bank';
import {
  buildGenerationSpecification,
  computeGenerationPlanSeed,
  isGenerationSpecificationComplete,
} from '../domain/generation-specification';
import { CandidateGeneratorService } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';

const SONNET = 'claude-sonnet-5-5';
const HAIKU = 'claude-haiku-5-5';
const rate = { inputMicrosPerMillion: 1, outputMicrosPerMillion: 1 };
const PRICED = JSON.stringify({
  [`anthropic/${SONNET}`]: rate,
  [`anthropic/${HAIKU}`]: rate,
});

const configOf = (extra: Record<string, string> = {}) =>
  ({
    get: (key: string) =>
      ({
        ENGINE_PROVIDER_NAME: 'anthropic',
        ENGINE_GENERATION_MODEL: SONNET,
        ENGINE_MODEL_PRICING: PRICED,
        ...extra,
      })[key],
  }) as unknown as ConfigService;

const entry = (key: string) => ({
  key,
  brief: `brief ${key}`,
  subject: [key],
  accepted: [key],
});
const families = [
  {
    familyKey: 'banked',
    bank: ['a', 'b'].map(entry),
  },
  { familyKey: 'creative' },
];
const context = {
  mechanicKey: BOMB_SLUG,
  worldKey: 'w',
  scopeKey: 's',
  global: 'G',
  mechanic: 'M',
  world: 'W',
  scope: 'S',
  knowledge: 'K',
  exemplars: '',
  historicalExemplars: '',
  exemplarDiagnostics: [],
  sources: {},
  canonicalFamilies: { families },
  contextHash: 'a'.repeat(64),
  effectiveRules: { version: 1, digest: 'b'.repeat(64), rules: [] },
};

const specOf = (extra?: Record<string, string>, targetCount = 2) =>
  buildGenerationSpecification({
    config: configOf(extra),
    context: context as never,
    targetCount,
  });

const slotsOf = (keys: string[]) =>
  keys.map((familyKey, slotIndex) => ({
    slotIndex,
    familyKey,
    familyNameAr: 'ع',
    mode: 'exploitation',
    difficulty: 'medium',
    cognitiveTask: 't',
    creativeAngle: 'a',
    mechanicFit: 'EXCELLENT',
    selectionReason: 'r',
  }));

/** The model the generator asks, and the one the budget is reserved for. */
async function modelsAsked(keys: string[], extra?: Record<string, string>) {
  const reserve = jest.fn(async () => ({ reservedMicros: 1 }));
  const generateText = jest.fn(async () => {
    throw new Error('stop here');
  });
  const generator = new CandidateGeneratorService(
    { updateOne: jest.fn() } as never,
    { holdsLease: async () => true } as never,
    { reserve, settle: jest.fn(), release: jest.fn() } as never,
    configOf(extra),
    { generateText } as never,
  );
  await generator
    .generate({
      jobId: 'job',
      leaseEpoch: 1,
      attempt: 1,
      context,
      count: keys.length,
      generationSpec: specOf(extra, keys.length),
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'w',
          scopeKey: 's',
          mechanicKey: BOMB_SLUG,
          count: keys.length,
        }),
        slots: slotsOf(keys),
      },
    } as never)
    .catch(() => undefined);
  const modelOf = (mock: jest.Mock) =>
    (mock.mock.calls[0] as [{ model: string }] | undefined)?.[0].model;
  return { asked: modelOf(generateText), reserved: modelOf(reserve) };
}

describe('the model that writes a batch', () => {
  it('is Haiku when the bank fixes every question', async () => {
    expect(await modelsAsked(['banked', 'banked'])).toEqual({
      asked: HAIKU,
      reserved: HAIKU,
    });
  });

  it('stays Sonnet for a creative family, and for a batch with one creative slot', async () => {
    const sonnet = { asked: SONNET, reserved: SONNET };
    expect(await modelsAsked(['creative', 'creative'])).toEqual(sonnet);
    expect(await modelsAsked(['banked', 'creative'])).toEqual(sonnet);
  });

  it('is Sonnet for everything once the switch is off', async () => {
    const off = { ENGINE_BANK_GENERATION_MODEL: 'off' };
    expect((await modelsAsked(['banked', 'banked'], off)).asked).toBe(SONNET);
    expect(specOf(off).bankGenerationModel).toBeUndefined();
  });

  it('follows the model the switch names', () => {
    const named = {
      ENGINE_BANK_GENERATION_MODEL: 'other',
      ENGINE_MODEL_PRICING: JSON.stringify({ 'anthropic/other': rate }),
    };
    expect(specOf(named).bankGenerationModel).toBe('other');
  });

  it('stays Sonnet while Haiku has no price, rather than stopping the batch', () => {
    const unpriced = {
      ENGINE_MODEL_PRICING: JSON.stringify({ [`anthropic/${SONNET}`]: rate }),
    };
    expect(specOf(unpriced).bankGenerationModel).toBeUndefined();
  });

  it('leaves the judge on the generation model', () => {
    expect(specOf().qualityModel).toBe(SONNET);
  });

  it('is part of the specification’s identity, and changes nothing when absent', () => {
    const on = specOf();
    const off = specOf({ ENGINE_BANK_GENERATION_MODEL: 'off' });
    expect(isGenerationSpecificationComplete(on)).toBe(true);
    expect(computeGenerationPlanSeed(on)).not.toBe(
      computeGenerationPlanSeed(off),
    );
    expect(off).not.toHaveProperty('bankGenerationModel');
  });
});

describe('isBankDirectBatch', () => {
  it('needs a slot for every question', () => {
    expect(isBankDirectBatch(families, slotsOf(['banked']), 2)).toBe(false);
    expect(isBankDirectBatch(families, undefined, 1)).toBe(false);
  });

  it('is false for a template of a banked family that is written from nothing', () => {
    const twoHomes = [
      {
        familyKey: 'f',
        bank: [{ ...entry('a'), variant: 'fixed' }],
        mechanicFit: { bomb: 'EXCELLENT', marhala: 'EXCELLENT' },
        variants: [
          { key: 'fixed', pausedFor: ['bomb'] },
          { key: 'free', pausedFor: ['marhala'] },
        ],
      },
    ];
    const slot = (variantKey: string) => [{ familyKey: 'f', variantKey }];
    expect(isBankDirectBatch(twoHomes, slot('fixed'), 1)).toBe(true);
    expect(isBankDirectBatch(twoHomes, slot('free'), 1)).toBe(false);
  });
});

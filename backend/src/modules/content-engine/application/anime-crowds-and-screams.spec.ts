import { readFileSync } from 'fs';
import { join } from 'path';
import type { ConfigService } from '@nestjs/config';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import { audioIntentOf, mediaIntentOf } from '../domain/candidate-media-intent';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../domain/content-identity.policy';
import { applyDuplicateRule } from '../domain/duplicate-rule';
import {
  familyBankEntityId,
  isClosestBankDirectEntry,
  parseFamilyBank,
  planFamilyBank,
  type FamilyBankEntry,
} from '../domain/family-bank';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';

/** «كم واحد في الصورة؟» and «كم طوّلت الصرخة؟» (owner, 2026-12-31). */
const BANKS: Array<[scope: string, crowds: number, screams: number]> = [
  ['attack-on-titan', 1, 0],
  ['demon-slayer', 0, 1],
  ['dragon-ball', 2, 5],
];
const catalogOf = (scope: string) => {
  const source = join(
    __dirname,
    `../../../../../ai/.opencode/skills/worlds/anime/scopes/${scope}/KNOWLEDGE.md`,
  );
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source, text: readFileSync(source, 'utf8') }],
    { worldKey: 'anime', scopeKey: scope },
  );
};
const bankOf = (scope: string, key: string): FamilyBankEntry[] => [
  ...(catalogOf(scope).families.find(({ familyKey }) => familyKey === key)
    ?.bank ?? []),
];

describe.each(BANKS)('the banks of %s', (scope, crowds, screams) => {
  const pictures = bankOf(scope, 'crowd-count');
  const sounds = bankOf(scope, 'scream-length');

  it('hold what the owner asked for', () => {
    expect([pictures.length, sounds.length]).toEqual([crowds, screams]);
    for (const entry of [...pictures, ...sounds]) {
      const words = entry.prompt!.split(/\s+/);
      expect([entry.key, words.length <= 9]).toEqual([entry.key, true]);
      expect(isClosestBankDirectEntry(entry)).toBe(true);
    }
    for (const { correctValue, picture, slider, readings } of pictures) {
      expect(correctValue).toBeGreaterThanOrEqual(15);
      expect(picture).toBeDefined();
      expect(slider?.pictureSeconds).toBe(5);
      // Two separate counts that agree.
      expect(readings).toHaveLength(2);
      for (const { quote } of readings!)
        expect(parseInt(quote, 10)).toBe(correctValue);
    }
    for (const { sound } of sounds)
      expect(sound!.fullSeconds).toBeGreaterThanOrEqual(4);
  });
});

describe('a bank entry about one picture or one sound', () => {
  const bank = {
    answerModes: ['closest'],
    variantKeys: ['crowd-count', 'scream-length'],
    closestSliderMode: 'numeric-range' as const,
  };
  const parse = (scope: string, key: string, over: object) => {
    const [entry] = bankOf(scope, key);
    return parseFamilyBank([{ ...entry, ...over }], bank as never);
  };

  it('is refused when its picture or its sound is not whole', () => {
    const [crowd] = bankOf('attack-on-titan', 'crowd-count');
    const [scream] = bankOf('dragon-ball', 'scream-length');
    const crowdOf = (over: object) =>
      parse('attack-on-titan', 'crowd-count', over);
    const screamOf = (over: object) =>
      parse('dragon-ball', 'scream-length', over);
    expect(crowdOf({})).toHaveProperty('entries');
    expect(screamOf({})).toHaveProperty('entries');
    for (const bad of [
      crowdOf({ picture: { url: crowd.picture!.url } }),
      crowdOf({ picture: undefined }),
      crowdOf({ slider: { ...crowd.slider, pictureSeconds: 60 } }),
      screamOf({ correctValue: scream.correctValue! + 1 }),
      screamOf({ sound: { ...scream.sound, fullSeconds: 1 } }),
      screamOf({ sound: { ...scream.sound, fullSeconds: 61 } }),
    ])
      expect(bad).toHaveProperty('error');
  });
});

it('draws the longest scream left, whoever screams', () => {
  const drawn = (used: string[], seed: string) =>
    [
      ...planFamilyBank({
        families: catalogOf('dragon-ball').families,
        slots: [1, 2, 3].map(() => ({
          familyKey: 'scream-length',
          variantKey: 'scream-length',
          difficulty: 'easy',
        })),
        seed,
        used: new Set(used),
      }).plans.values(),
    ].map(({ entry }) => entry.sound!.fullSeconds);
  for (const seed of ['a', 'b', 'c'])
    expect(drawn([], seed)).toEqual([20.5, 16, 10.8]);
  const third = familyBankEntityId(
    'scream-length',
    'db-scream-goku-ssj3-third',
  );
  expect(drawn([third], 'a')).toEqual([16, 10.8, 8.6]);
});

it('takes no scream for a repeat of another', () => {
  const [first, ...others] = bankOf('dragon-ball', 'scream-length').map(
    (entry) =>
      extractContentIdentity({
        scopeKey: 'dragon-ball',
        worldKey: 'anime',
        prompt: { ar: entry.prompt },
        answerPayload: { mode: 'closest', correctValue: entry.correctValue },
        mechanicPayload: { closestSlider: entry.slider },
        media: { type: 'audio', assets: [{ url: `/${entry.key}.mp3` }] },
        metadata: { entityId: familyBankEntityId('scream-length', entry.key) },
      } as never),
  );
  for (const other of others)
    expect(
      applyDuplicateRule(
        'closest',
        first,
        other,
        compareContentIdentities(first, other),
      ).result,
    ).toBe('DISTINCT');
});

interface Row {
  draft: Record<string, unknown> & {
    mechanicPayload: { closestSlider: Record<string, unknown> };
  };
  authoring: Record<string, unknown>;
}

it('both are written by the engine alone, and say nothing of the answer', async () => {
  const items: Row[] = [];
  const catalog = catalogOf('dragon-ball');
  const plan = new GenerationPlannerService().plan({
    worldKey: 'anime',
    scopeKey: 'dragon-ball',
    mechanicKey: 'closest',
    count: 2,
    catalog,
    seed: 's',
  });
  const [slot] = plan.slots!;
  const generateText = jest.fn();
  const reserve = jest.fn();
  const config = { get: () => undefined } as unknown as ConfigService;
  await new CandidateGeneratorService(
    {
      updateOne: (_: unknown, update: { $set: Row }) => {
        items.push(update.$set);
        return { exec: async () => ({ matchedCount: 1 }) };
      },
    } as never,
    { holdsLease: async () => true } as never,
    { reserve, settle: jest.fn() } as never,
    config,
    { generateText } as never,
  ).generate({
    jobId: 'job',
    leaseEpoch: 1,
    attempt: 1,
    count: 2,
    context: {
      worldKey: 'anime',
      scopeKey: 'dragon-ball',
      mechanicKey: 'closest',
      contextHash: 'h',
      canonicalFamilies: catalog,
      assets: [],
    },
    existingEntityIds: [],
    generationPlan: {
      ...plan,
      slots: ['crowd-count', 'scream-length'].map((familyKey, slotIndex) => {
        const family = catalog.families.find(
          (one) => one.familyKey === familyKey,
        )!;
        return {
          ...slot,
          slotIndex,
          familyKey,
          familyModality: family.modality,
          evidenceType: family.evidenceType,
          variantKey: family.variants![0].key,
          closestSliderMode: 'numeric-range',
        };
      }),
    },
  } as never);
  expect(generateText).not.toHaveBeenCalled();
  expect(reserve).not.toHaveBeenCalled();
  expect(items).toHaveLength(2);
  const [crowd, scream] = items;
  expect(mediaIntentOf(crowd.authoring, 'item-image')).toMatchObject({
    exactPicture: true,
    pinned: { url: expect.stringMatching(/^https:/) as string },
  });
  expect(crowd.draft.mechanicPayload.closestSlider.pictureSeconds).toBe(5);
  const clip = audioIntentOf(scream.authoring, 'item-audio')?.pinnedClip;
  // All of the longest one the bank holds.
  expect(clip).toMatchObject({ durationSeconds: 20.5, exactLength: true });
  for (const { draft } of items)
    expect(JSON.stringify(draft)).not.toMatch(/https?:|youtube/);
  const screen = new DeterministicScreenService(config);
  screen.beginBatch();
  for (const { draft, authoring } of items)
    expect(
      screen
        .screen(draft, authoring, {
          candidateId: 'c',
          scopeKey: 'dragon-ball',
          worldKey: 'anime',
          mechanicKey: 'closest',
        })
        .findings.filter(({ severity }) => severity === 'blocking'),
    ).toEqual([]);
});

import { readFileSync } from 'fs';
import { join } from 'path';
import type { ConfigService } from '@nestjs/config';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import { audioIntentOf } from '../domain/candidate-media-intent';
import { isClosestBankDirectEntry } from '../domain/family-bank';
import { FAMILY_AUDIO_SLOT_KEY } from '../domain/media-requirements';
import { isBankSongFamily } from '../domain/song-sound';
import { CandidateGeneratorService } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';

/** «كم حلقة طوّل القتال؟», «كم مشاهدة للأوبننق؟» and القنبلة's stars (owner, 2026-12-31). */
const SCOPES = [
  'attack-on-titan',
  'bleach',
  'demon-slayer',
  'dragon-ball',
  'jujutsu-kaisen',
  'naruto',
  'one-piece',
];
const NAMES = ['character-frame', 'whose-eyes'];
const catalogOf = (scope: string): CanonicalFamilyCatalog => {
  const source = join(
    __dirname,
    `../../../../../ai/.opencode/skills/worlds/anime/scopes/${scope}/KNOWLEDGE.md`,
  );
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source, text: readFileSync(source, 'utf8') }],
    { worldKey: 'anime', scopeKey: scope },
  );
};
const planOf = (
  scope: string,
  mechanicKey: string,
  count: number,
  seed: string,
  catalog = catalogOf(scope),
) =>
  new GenerationPlannerService().plan({
    worldKey: 'anime',
    scopeKey: scope,
    mechanicKey,
    count,
    catalog,
    seed,
  });

describe.each(SCOPES)('anime closest banks in %s', (scope) => {
  const rows = catalogOf(scope).families.flatMap((family) =>
    ['fight-length', 'opening-views'].includes(family.familyKey)
      ? (family.bank ?? []).map((entry) => ({ family, entry }))
      : [],
  );

  it('asks in nine words at most and is written without a model', () => {
    expect(rows.length).toBeGreaterThan(0);
    for (const { entry } of rows) {
      const words = entry.prompt!.split(/\s+/).filter((word) => word !== 'x');
      expect([entry.key, words.length <= 9]).toEqual([entry.key, true]);
      expect([entry.key, isClosestBankDirectEntry(entry)]).toEqual([
        entry.key,
        true,
      ]);
    }
    // The same words twice are the same question.
    const asked = rows.map(({ entry }) => entry.prompt);
    expect(new Set(asked).size).toBe(asked.length);
  });

  it('plays every opening it asks about', () => {
    for (const { family, entry } of rows) {
      const plays = family.familyKey === 'opening-views';
      expect(isBankSongFamily('closest', family.familyKey)).toBe(plays);
      expect([entry.key, Boolean(entry.song)]).toEqual([entry.key, plays]);
    }
  });
});

describe.each(SCOPES)('القنبلة in %s', (scope) => {
  const catalog = catalogOf(scope);

  it('names only the stars, and leaves الكومبو as it was', () => {
    const family = catalog.families.find(
      ({ familyKey }) => familyKey === 'character-frame',
    )!;
    expect(family.answers!.length).toBeGreaterThan(10);
    expect(family.answersFor).toEqual(['bomb']);
  });

  it.each([5, 10, 15])('fills a batch of %i, two names in five', (count) => {
    const others = ['attack-on-titan', 'dragon-ball', 'jujutsu-kaisen'];
    for (let seed = 0; seed < 12; seed += 1) {
      const { slots = [] } = planOf(scope, 'bomb', count, `s-${seed}`, catalog);
      expect(slots).toHaveLength(count);
      const named = slots.filter(({ familyKey }) => NAMES.includes(familyKey));
      if (others.includes(scope))
        expect(named.length).toBeLessThanOrEqual(Math.floor(count * 0.4));
      // A Scope with no other open family is not left short.
      else expect(named).toHaveLength(count);
    }
  });
});

interface Row {
  draft: { prompt: { ar: string }; answerPayload: { correctValue: number } };
  authoring: Record<string, unknown>;
}

describe('an opening’s views', () => {
  it('are written whole by the engine, with the opening playing', async () => {
    const items: Row[] = [];
    const catalog = catalogOf('naruto');
    const plan = planOf('naruto', 'closest', 2, 's', catalog);
    const [slot] = plan.slots!;
    const generateText = jest.fn();
    const reserve = jest.fn();
    const service = new CandidateGeneratorService(
      {
        updateOne: (_: unknown, update: { $set: Row }) => {
          items.push(update.$set);
          return { exec: async () => ({ matchedCount: 1 }) };
        },
      } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle: jest.fn() } as never,
      { get: () => undefined } as unknown as ConfigService,
      { generateText } as never,
    );
    await service.generate({
      jobId: 'job',
      leaseEpoch: 1,
      attempt: 1,
      count: 2,
      context: {
        worldKey: 'anime',
        scopeKey: 'naruto',
        mechanicKey: 'closest',
        contextHash: 'h',
        canonicalFamilies: catalog,
        assets: [],
      },
      existingEntityIds: [],
      generationPlan: {
        ...plan,
        slots: ['opening-views', 'fight-length'].map((familyKey, slotIndex) => {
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
    expect(items).toHaveLength(2);
    const [opening, fight] = items;
    const sound = audioIntentOf(
      opening.authoring,
      FAMILY_AUDIO_SLOT_KEY,
    )?.songSound;
    expect(sound).toMatchObject({ recipe: 'single', partSeconds: 10 });
    expect(opening.draft.prompt.ar).toContain(sound!.parts[0].title);
    expect(opening.draft.answerPayload.correctValue).toBeGreaterThan(0);
    // The player is sent neither the exact count nor where it was read.
    expect(JSON.stringify(opening.draft)).not.toMatch(/youtube|music\.apple/);
    expect(audioIntentOf(fight.authoring, FAMILY_AUDIO_SLOT_KEY)).toBeFalsy();
    expect(fight.draft.prompt.ar).toContain('كم حلقة');
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });
});

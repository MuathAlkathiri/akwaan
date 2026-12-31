import { readFileSync } from 'fs';
import { join } from 'path';
import type { ConfigService } from '@nestjs/config';
import {
  isFamilyPausedFor,
  isVariantPausedFor,
  resolveCanonicalFamilies,
} from '../domain/canonical-families';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import { audioIntentOf } from '../domain/candidate-media-intent';
import { isRyoBankDirectEntry, parseFamilyBank } from '../domain/family-bank';
import { FAMILY_AUDIO_SLOT_KEY } from '../domain/media-requirements';
import { VOICE_FAMILY_KEYS } from '../domain/autopilot-round';
import {
  bankSongNote,
  bankSongSound,
  isBankSongFamily,
} from '../domain/song-sound';
import { CandidateGeneratorService } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';

/**
 * The Music World is heard, not read (owner, 2026-12-31): in «اقرأ خصمك» and
 * «مين أقرب» at most one question in five is only text.
 */
const SCOPES = [
  'saudi-music',
  'gulf-music',
  'egyptian-music',
  'levantine-music',
  'iraqi-music',
  'maghreb-music',
  'sheilat',
  'zaman-al-tayyibin',
  'international-music',
  'spacetoon',
];
const RYO = 'read-your-opponent';
const catalogOf = (scope: string): CanonicalFamilyCatalog => {
  const source = join(
    __dirname,
    `../../../../../ai/.opencode/skills/worlds/music/scopes/${scope}/KNOWLEDGE.md`,
  );
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source, text: readFileSync(source, 'utf8') }],
    { worldKey: 'music', scopeKey: scope },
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
    worldKey: 'music',
    scopeKey: scope,
    mechanicKey,
    count,
    catalog,
    seed,
  });

describe.each(SCOPES)('sound first in %s', (scope) => {
  const catalog = catalogOf(scope);

  it.each([RYO, 'closest'])('%s keeps one text family at most', (mechanic) => {
    const open = catalog.families
      .filter(
        (family) =>
          (family.mechanicFit as Record<string, string>)[mechanic] ===
            'EXCELLENT' && !isFamilyPausedFor(family, mechanic),
      )
      .map((family) => ({
        key: family.familyKey,
        kinds: (family.variants ?? [])
          .filter((variant) => !isVariantPausedFor(variant, mechanic))
          .map((variant) => variant.evidenceType ?? family.evidenceType),
      }))
      .filter(({ kinds }) => kinds.length);
    expect(open.filter(({ kinds }) => kinds.includes('audio'))).not.toEqual([]);
    expect(
      open.filter(({ kinds }) => kinds.includes('none')).length,
    ).toBeLessThanOrEqual(1);
  });

  it.each([RYO, 'closest'])('%s reads one question in five', (mechanic) => {
    for (let seed = 0; seed < 12; seed += 1) {
      const slots =
        planOf(scope, mechanic, 10, `seed-${seed}`, catalog).slots ?? [];
      expect(slots).toHaveLength(10);
      expect(
        slots.filter(({ evidenceType }) => evidenceType === 'none').length,
      ).toBeLessThanOrEqual(2);
    }
  });

  it.each([RYO, 'closest'])(
    '%s gives the automatic round a batch, with no counted phrase in it',
    (mechanic) => {
      // «مين أقرب» has two different ideas left here, five questions each, and
      // one in الشيلات.
      const closest = scope === 'sheilat' ? [5] : [10];
      for (const count of mechanic === 'closest' ? closest : [10, 15]) {
        const { slots = [] } = new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: scope,
          mechanicKey: mechanic,
          count,
          catalog,
          seed: 'auto',
          scopeDiversityConstraints: {
            forbiddenFamilyKeys: [...VOICE_FAMILY_KEYS],
            // What `room` answers while nobody has counted a phrase.
            roomLeft: { 'phrase-count': { total: 0 } },
          },
        });
        expect(slots).toHaveLength(count);
        const drawn = slots.map(({ familyKey }) => familyKey);
        expect(drawn).not.toContain('phrase-count');
        expect(drawn).not.toContain('voice-mimic');
      }
    },
  );

  it('never asks about a song whose name holds the answer', () => {
    for (const family of catalog.families) {
      if (!isBankSongFamily(RYO, family.familyKey)) continue;
      for (const { key, song, options } of family.bank ?? []) {
        const heard = `${song!.title} ${song!.singer}`.toLowerCase();
        expect([key, heard.includes(options![0].toLowerCase())]).toEqual([
          key,
          false,
        ]);
      }
    }
  });

  it('names a recording on every question that plays its own song', () => {
    for (const family of catalog.families) {
      if (!isBankSongFamily(RYO, family.familyKey)) continue;
      expect(family.evidenceType).toBe('audio');
      for (const entry of family.bank ?? [])
        expect([
          entry.key,
          Boolean(entry.song),
          isRyoBankDirectEntry(entry),
        ]).toEqual([entry.key, true, true]);
    }
  });
});

describe('a written question that plays its song', () => {
  type Row = {
    draft: Record<string, unknown>;
    authoring: Record<string, unknown>;
  };
  const generate = async (familyKeys: string[]) => {
    const items: Row[] = [];
    const scope = 'egyptian-music';
    const catalog = catalogOf(scope);
    const plan = planOf(scope, RYO, 1, 's', catalog);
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
      count: familyKeys.length,
      context: {
        worldKey: 'music',
        scopeKey: scope,
        mechanicKey: RYO,
        contextHash: 'h',
        canonicalFamilies: catalog,
        assets: [],
      },
      existingEntityIds: [],
      generationPlan: {
        ...plan,
        slots: familyKeys.map((familyKey, slotIndex) => {
          const family = catalog.families.find(
            (one) => one.familyKey === familyKey,
          )!;
          return {
            ...slot,
            slotIndex,
            familyKey,
            familyModality: family.modality,
            evidenceType: 'audio',
            variantKey: family.variants![0].key,
          };
        }),
      },
    } as never);
    return { items, generateText, reserve };
  };

  it('is written whole by the engine, with its clip and its draw tag', async () => {
    const { items, generateText, reserve } = await generate([
      'song-film',
      'who-made-it',
    ]);
    expect(items).toHaveLength(2);
    for (const { draft, authoring } of items) {
      const sound = audioIntentOf(authoring, FAMILY_AUDIO_SLOT_KEY)?.songSound;
      expect(sound).toMatchObject({ recipe: 'single', partSeconds: 10 });
      const [part] = sound!.parts;
      expect(part.trackId).toBeGreaterThan(0);
      expect((draft.prompt as { ar: string }).ar).toContain(part.title);
      expect(draft.mechanicPayload).toMatchObject({
        drawTags: [`song:${part.trackId}`],
      });
      // The player is sent neither the store track nor who made it.
      expect(JSON.stringify(draft)).not.toContain('music.apple.com');
      // The reviewer is told to listen for the answer.
      expect(authoring.songSound).toMatchObject({
        answer: expect.stringContaining('ما يقول الجواب'),
        songs: [{ trackId: part.trackId, title: part.title }],
      });
      expect(JSON.stringify(draft)).not.toContain('ما يقول الجواب');
    }
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  });
});

describe('the song of a bank entry', () => {
  const parse = (song: unknown) =>
    parseFamilyBank([{ key: 'k', brief: 'b', song }], { variantKeys: [] });

  it('tells the reviewer why it is doubtful, and keeps that off the clip', () => {
    const song = { trackId: 5, title: 'ت', singer: 'م', check: 'من حفلة.' };
    expect(parse(song)).toMatchObject({ entries: [{ song }] });
    expect(bankSongNote('فيلم', song)).toContain('مشكوك فيه: من حفلة.');
    expect(JSON.stringify(bankSongSound(song))).not.toContain('حفلة');
  });

  it('is kept whole or refused', () => {
    const song = { trackId: 5, title: 'ت', singer: 'م' };
    expect(parse(song)).toMatchObject({ entries: [{ song }] });
    for (const broken of [{}, { ...song, trackId: 0 }, { ...song, title: ' ' }])
      expect(parse(broken)).toHaveProperty('error');
  });
});

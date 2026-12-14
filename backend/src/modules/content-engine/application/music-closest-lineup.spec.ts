import { readFileSync } from 'fs';
import { join } from 'path';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import { planFamilyBank } from '../domain/family-bank';
import { GenerationPlannerService } from './generation-planner.service';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';

/**
 * The Music World's «مين أقرب» lineup (owner, 2026-12-14): the dry numbers
 * are paused, «كم مدة الأغنية؟» stays only where lengths really differ, the
 * release year is asked between two named reference songs, every Scope gets
 * a position line between two songs, and two Scopes get colour recall.
 */

const SCOPES_DIR = join(
  __dirname,
  '../../../../../ai/.opencode/skills/worlds/music/scopes',
);
const MUSIC_SCOPES = [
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
const catalogOf = (scope: string): CanonicalFamilyCatalog => {
  const path = join(SCOPES_DIR, scope, 'KNOWLEDGE.md');
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source: path, text: readFileSync(path, 'utf8') }],
    { worldKey: 'music', scopeKey: scope },
  );
};

describe.each(MUSIC_SCOPES)('Music «مين أقرب» lineup in %s', (scope) => {
  const catalog = catalogOf(scope);
  const family = (key: string) =>
    catalog.families.find((entry) => entry.familyKey === key);

  it('pauses the dry numbers, with the reason on each', () => {
    for (const key of ['artist-age-career', 'years-apart']) {
      const dry = family(key);
      if (!dry) continue;
      expect([key, dry.status]).toEqual([key, 'paused']);
      expect(dry.pausedReason).toMatch(/2026-12-14/);
    }
  });

  it('keeps song length only in زمن الطيبين', () => {
    const length = family('song-length');
    if (scope === 'spacetoon') {
      expect(length).toBeUndefined();
      return;
    }
    expect(length?.status).toBe(
      scope === 'zaman-al-tayyibin' ? 'active' : 'paused',
    );
  });

  it('asks the release year between two named reference songs', () => {
    const year = family('release-year')!;
    expect(year.status).toBe('active');
    expect(year.closestSliderMode).toBe('numeric-references');
    for (const variant of year.variants ?? []) {
      expect([variant.key, variant.closestSliderMode]).toEqual([
        variant.key,
        'numeric-references',
      ]);
    }
  });

  it('places a song on a bare line between two songs, as text', () => {
    const line = family('era-timeline')!;
    expect(line).toMatchObject({
      status: 'active',
      modality: 'text',
      evidenceType: 'none',
      closestSliderMode: 'between-anchors',
      answerModes: ['closest'],
      mechanicFit: {
        closest: 'EXCELLENT',
        bomb: 'DO_NOT_FORCE',
        'read-your-opponent': 'DO_NOT_FORCE',
        'first-note': 'DO_NOT_FORCE',
      },
    });
    expect(line.variants?.length).toBeGreaterThan(0);
    for (const variant of line.variants ?? []) {
      expect(variant.closestSliderMode).toBe('between-anchors');
    }
  });

  it('recalls a colour only in the two Scopes with vivid pictures, under the shared key (D-134)', () => {
    const colour = catalog.families.filter(
      (entry) => entry.closestSliderMode === 'colour-hue',
    );
    if (scope !== 'international-music' && scope !== 'spacetoon') {
      expect(colour).toEqual([]);
      return;
    }
    expect(colour).toHaveLength(1);
    expect(colour[0]).toMatchObject({
      familyKey: 'character-colour-recall',
      status: 'active',
      modality: 'image',
      evidenceType: 'image',
      answerModes: ['closest'],
      mechanicFit: { closest: 'EXCELLENT' },
    });
  });
});

/**
 * Prod job 6b2010b3cf7ad7e9a80b8029 (iraqi-music, 2026-12-14) was refused
 * with FAMILY_BANK_EXHAUSTED: the planner gave two «وين تقع على الخط؟» slots
 * the «في مسيرة الفنان» template, and the bank holds no entry for it. The
 * template is paused until it has a bank; no closest batch may be refused
 * for it again.
 */
describe.each(MUSIC_SCOPES)('a «مين أقرب» batch in %s', (scope) => {
  const catalog = catalogOf(scope);
  const SEEDS = [
    '6b2010b3cf7ad7e9a80b8029',
    ...Array.from({ length: 24 }, (_, index) => `seed-${index}`),
  ];

  it('never draws the bankless «في مسيرة الفنان» template', () => {
    const line = catalog.families.find(
      (family) => family.familyKey === 'era-timeline',
    )!;
    const career = line.variants?.find((v) => v.key === 'artist-career');
    if (career) expect(career.status).toBe('paused');
    for (const seed of SEEDS) {
      const slots =
        new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: scope,
          mechanicKey: 'closest',
          count: 10,
          catalog,
          seed,
        }).slots ?? [];
      expect(
        slots
          .filter((slot) => slot.familyKey === 'era-timeline')
          .map((slot) => slot.variantKey)
          .filter((key) => key !== 'between-songs'),
      ).toEqual([]);
    }
  });

  // A batch can still ask for more «وين تقع على الخط؟» slots than a small bank
  // holds (levantine and spacetoon hold 3); that is the bank's size, not a
  // template with no entries, and it is refused before any spend.
  it('refuses a slot only when the batch asks for more entries than the bank holds', () => {
    for (const seed of SEEDS) {
      const slots =
        new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: scope,
          mechanicKey: 'closest',
          count: 10,
          catalog,
          seed,
        }).slots ?? [];
      const bank = planFamilyBank({
        families: catalog.families as never,
        slots,
        seed,
        used: new Set(),
      });
      const held = new Map<string, number>(
        catalog.families.map((family) => [
          family.familyKey,
          family.bank?.length ?? 0,
        ]),
      );
      const asked = new Map<string, number>();
      for (const slot of slots)
        asked.set(slot.familyKey, (asked.get(slot.familyKey) ?? 0) + 1);
      for (const ordinal of bank.unplanned) {
        const familyKey = slots[ordinal].familyKey;
        expect([
          seed,
          familyKey,
          asked.get(familyKey)! > held.get(familyKey)!,
        ]).toEqual([seed, familyKey, true]);
      }
    }
  });
});

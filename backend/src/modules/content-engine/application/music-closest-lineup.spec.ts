import { readFileSync } from 'fs';
import { join } from 'path';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import { planFamilyBank } from '../domain/family-bank';
import { GenerationPlannerService } from './generation-planner.service';
import type { CanonicalFamilyCatalog } from '../domain/canonical-family.types';

/**
 * The Music World's «مين أقرب» lineup (owner, 2026-12-14): the dry numbers
 * are paused, and «كم مدة الأغنية؟» with them (2026-12-26), the release year
 * is asked between two named reference songs, every Scope gets a position line
 * between two songs, and two Scopes get colour recall.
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

  it('asks no song length', () => {
    const length = family('song-length');
    if (scope === 'spacetoon') {
      expect(length).toBeUndefined();
      return;
    }
    expect(length?.status).toBe('paused');
  });

  it('asks the release year between two named reference songs', () => {
    const year = family('release-year')!;
    expect(year.status).toBe('active');
    expect(year.closestSliderMode).toBe('numeric-references');
    for (const variant of year.variants ?? []) {
      expect([variant.key, variant.closestSliderMode]).toEqual([
        variant.key,
        // Heard, not read (owner, 2026-12-29): the song plays, on a plain range.
        variant.key === 'song-year-by-ear'
          ? 'numeric-range'
          : 'numeric-references',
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
    // The international Scope also asks its listed album covers (2026-12-26).
    expect(colour.map((entry) => entry.familyKey)).toEqual(
      scope === 'spacetoon'
        ? ['character-colour-recall', 'planet-colour-recall']
        : ['character-colour-recall', 'cover-colour'],
    );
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

  // A batch never asks a bank for more entries than it holds
  // (`familyBankRoom`): even levantine and spacetoon, whose «وين تقع على
  // الخط؟» banks hold 3, fill every slot.
  it('fills every banked slot of a 10-slot batch, whatever the seed', () => {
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
      expect([seed, bank.unplanned]).toEqual([seed, []]);
    }
  });
});

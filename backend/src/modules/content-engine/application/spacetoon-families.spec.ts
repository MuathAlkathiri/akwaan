import { readFileSync } from 'fs';
import { join } from 'path';
import { BOMB_CLIP_FAMILIES } from '../domain/bomb-clip';
import {
  resolveCanonicalFamilies,
  type CanonicalFamily,
} from '../domain/canonical-families';
import {
  isClosestBankDirectEntry,
  isRyoBankDirectEntry,
} from '../domain/family-bank';

/** The families the owner approved on 2026-12-27, as the engine reads them. */

const familiesOf = (scope: string): CanonicalFamily[] => {
  const source = join(
    __dirname,
    `../../../../../ai/.opencode/skills/worlds/music/scopes/${scope}/KNOWLEDGE.md`,
  );
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source, text: readFileSync(source, 'utf8') }],
    { worldKey: 'music', scopeKey: scope },
  ).families;
};
const spacetoon = familiesOf('spacetoon');
const family = (key: string, from = spacetoon) => {
  const found = from.find((one) => one.familyKey === key);
  if (!found) throw new Error(`no family ${key}`);
  return found;
};
const opens = (one: CanonicalFamily, mechanic: string) =>
  one.status === 'active' &&
  (one.mechanicFit as Record<string, string>)[mechanic] === 'EXCELLENT';

const RYO = ['which-planet', 'who-sang-theme', 'channel-story'];
const CLOSEST_BANKS = ['channel-years', 'planet-colour-recall'];

describe('سبيستون: the families approved on 2026-12-27', () => {
  it('asks two Bomb sounds, worded as the engine asks them', () => {
    for (const key of ['theme-clip', 'theme-last-word'] as const) {
      expect(opens(family(key), 'bomb')).toBe(true);
      expect(family(key).evidenceType).toBe('audio');
      expect(family(key).variants?.map((one) => one.prompt)).toEqual([
        BOMB_CLIP_FAMILIES[key].promptAr,
      ]);
    }
    // «اسم الكرتون من الشارة» as a text card stays paused.
    expect(family('lyric-to-song').status).toBe('paused');
  });

  it('keeps one text family in «اقرأ خصمك» (owner, 2026-12-31)', () => {
    expect(RYO.filter((key) => family(key).status === 'active')).toEqual([
      'which-planet',
    ]);
  });

  it.each(RYO)('%s fixes every question, so no model writes one', (key) => {
    const bank = family(key).bank ?? [];
    expect(bank.length).toBe(family(key).capacity);
    expect(bank.filter((entry) => !isRyoBankDirectEntry(entry))).toEqual([]);
  });

  it('channel-years fixes every year', () => {
    const { bank = [], capacity } = family('channel-years');
    expect(bank.length).toBe(capacity);
    expect(bank.filter((entry) => !isClosestBankDirectEntry(entry))).toEqual(
      [],
    );
  });

  it('keeps every new question short, sourced and without «!»', () => {
    for (const key of [...RYO, ...CLOSEST_BANKS])
      for (const entry of family(key).bank ?? []) {
        expect(entry.prompt).not.toContain('!');
        expect(entry.prompt!.split(/\s+/).length).toBeLessThanOrEqual(9);
        // A planet's colour is read off its own official frame.
        if (key === 'planet-colour-recall') continue;
        const sources = new Set(entry.readings?.map((one) => one.source));
        expect([entry.key, sources.size >= 2]).toEqual([entry.key, true]);
      }
  });

  it('never offers as wrong a planet the show later moved to', () => {
    for (const entry of family('which-planet').bank ?? [])
      if (/صقور الأرض|روبن هود/.test(entry.prompt ?? ''))
        expect(entry.options).not.toContain('مغامرات');
  });

  it('never offers a credited co-singer as a wrong answer', () => {
    const asked = (show: string) =>
      family('who-sang-theme').bank!.find((one) => one.prompt!.includes(show))!
        .options!;
    expect(asked('بوكيمون')).not.toContain('رشا رزق');
    expect(asked('كونان')).not.toContain('طارق العربي طرقان');
    expect(asked('سابق ولاحق')).not.toContain('سونيا بيطار');
    expect(asked('سابق ولاحق')).not.toContain('طارق العربي طرقان');
  });
});

describe('Bomb sounds in the other Music Scopes', () => {
  it.each([
    'saudi-music',
    'gulf-music',
    'international-music',
    'egyptian-music',
    'iraqi-music',
    'maghreb-music',
  ])('%s asks for the song, never for a cartoon', (scope) => {
    const families = familiesOf(scope);
    const clip = family('song-clip', families);
    expect(opens(clip, 'bomb')).toBe(true);
    expect(clip.variants?.map((one) => one.prompt)).toEqual([
      BOMB_CLIP_FAMILIES['song-clip'].promptAr,
    ]);
    expect(families.map((one) => one.familyKey)).not.toContain('theme-clip');
  });
});

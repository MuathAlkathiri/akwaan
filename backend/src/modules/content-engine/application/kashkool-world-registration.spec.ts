import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import { CanonicalFamily } from '../domain/canonical-family.types';
import { COMPOSED_BOMB_FAMILIES } from '../domain/composed-bomb';
import { COMPOSED_CLOSEST_FAMILIES } from '../domain/composed-closest';
import { COMPOSED_PUZZLE_FAMILIES } from '../domain/composed-puzzles';
import { COMPOSED_VISUAL_FAMILIES } from '../domain/composed-visuals';
import { resolveMediaRequirements } from '../domain/media-requirements';
import { AuthoringContextService } from './authoring-context.service';
import {
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';

/**
 * «كشكول» (owner, 2026-12-27): seven Scopes and the 59 approved families the
 * engine can hold. Its other 13 belong to «رسمسح», which is not in code. Two
 * more are fed by the fact store (2026-12-28) and paused until it has facts.
 * 32 came with the owner's next two rounds, which stopped ten (2026-12-29), and
 * six more for `tech` on 2026-12-30.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;

const MECHANICS = ['bomb', 'read-your-opponent', 'closest'] as const;
/** Families per Scope: القنبلة، اقرأ خصمك، مين أقرب، paused. */
const APPROVED: Record<string, [number, number, number, number]> = {
  brands: [5, 6, 4, 4],
  tech: [8, 9, 4, 5],
  inventions: [1, 5, 1, 5],
  aviation: [4, 5, 1, 6],
  'space-nature': [3, 5, 1, 5],
  trends: [1, 1, 0, 3],
  ramadan: [2, 3, 1, 1],
};

/** Waiting for the owner's word list and for a composer. */
const REBUS = ['brand-rebus', 'tech-rebus'];
/** Voice families with no clip found yet. */
const NO_CLIP_YET = ['tune-by-mouth', 'airport-call'];

interface DrawingWord {
  word: string;
  accepted: string[];
  family: string;
  difficulty: string;
}

describeIf('كشكول registration', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
    worlds: Record<string, { scopes: string[] }>;
    mechanics: Record<string, { boundWorld?: string }>;
  };
  const scopes = Object.keys(APPROVED);
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const familiesOf = (scopeKey: string): readonly CanonicalFamily[] =>
    service.resolveCanonicalFamiliesForScope({ worldKey: 'kashkool', scopeKey })
      .families;
  const all = scopes.flatMap((scopeKey) => [...familiesOf(scopeKey)]);
  const mechanicOf = (family: CanonicalFamily) =>
    MECHANICS.filter((key) => family.mechanicFit?.[key] !== 'DO_NOT_FORCE');
  const source = (scopeKey: string, file: string) =>
    join(ROOT, 'content-sources/kashkool', scopeKey, file);
  const read = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;

  it('names the World and its seven Scopes as the studio shows them', () => {
    expect([...manifest.worlds.kashkool.scopes].sort()).toEqual(
      [...scopes].sort(),
    );
    expect(CANONICAL_WORLD_ALIASES.kashkool).toEqual(
      expect.arrayContaining(['kashkool', 'كشكول']),
    );
    for (const scopeKey of scopes) {
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.[0]).toBe(scopeKey);
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.length).toBeGreaterThan(1);
    }
  });

  it('claims no Signature mechanic: «رسمسح» is not in code', () => {
    expect(
      Object.values(manifest.mechanics).filter(
        ({ boundWorld }) => boundWorld === 'kashkool',
      ),
    ).toEqual([]);
  });

  it('holds the approved families, each in one challenge', () => {
    for (const scopeKey of scopes) {
      const families = familiesOf(scopeKey);
      const open = families.filter((family) => family.status !== 'paused');
      expect([
        scopeKey,
        ...MECHANICS.map(
          (key) => open.filter((f) => mechanicOf(f)[0] === key).length,
        ),
        families.length - open.length,
      ]).toEqual([scopeKey, ...APPROVED[scopeKey]]);
      for (const family of families) expect(mechanicOf(family)).toHaveLength(1);
    }
    expect(all).toHaveLength(99);
    expect(new Set(all.map(({ familyKey }) => familyKey)).size).toBe(99);
  });

  it('shows real pictures only, and gives no picture to a generator or a compositor', () => {
    const pictures = all.filter(
      ({ modality, familyKey }) =>
        modality === 'image' && !REBUS.includes(familyKey),
    );
    expect(pictures).toHaveLength(35);
    const composed: readonly string[] = [
      ...COMPOSED_BOMB_FAMILIES,
      ...COMPOSED_CLOSEST_FAMILIES,
      ...COMPOSED_PUZZLE_FAMILIES,
      ...COMPOSED_VISUAL_FAMILIES,
    ];
    for (const family of pictures) {
      expect([family.familyKey, family.realPicture]).toEqual([
        family.familyKey,
        true,
      ]);
      expect(family.imageAcquisition).toBe('retrieve');
      const slots = resolveMediaRequirements({
        mechanicKey: mechanicOf(family)[0],
        scopeKey: family.scopeKey,
        familyModality: family.modality,
        imageAcquisition: family.imageAcquisition,
      });
      expect(slots.some(({ required }) => required)).toBe(true);
      for (const slot of slots)
        expect(slot.acquisition).not.toContain('generate');
    }
    // A Bomb family without a picture would become an engine-drawn card.
    for (const family of all) {
      expect(composed).not.toContain(family.familyKey);
      if (mechanicOf(family)[0] === 'bomb')
        expect(family.modality).toBe('image');
    }
  });

  it('keeps every voice family paused, and its links unheard candidates', () => {
    const voice = all.filter(({ modality }) => modality === 'audio');
    expect(voice).toHaveLength(8);
    for (const family of voice) {
      expect(family.status).toBe('paused');
      if (NO_CLIP_YET.includes(family.familyKey)) continue;
      const { candidates } = read<{
        candidates: { familyKey: string; url: string; verified: boolean }[];
      }>(source(family.scopeKey, 'voice-candidates.json'));
      const own = candidates.filter((c) => c.familyKey === family.familyKey);
      expect(own.length).toBeGreaterThan(0);
      for (const { url, verified } of own) {
        expect(url).toMatch(/^https:\/\/youtu\.be\/[\w-]{11}$/);
        expect(verified).toBe(false);
      }
    }
  });

  it('writes nothing from picture puzzles before the words are approved', () => {
    const rebus = all.filter(({ familyKey }) => REBUS.includes(familyKey));
    expect(rebus).toHaveLength(2);
    for (const { status, imageAcquisition, pausedReason } of rebus)
      expect([status, imageAcquisition, pausedReason]).toEqual([
        'paused',
        'upload',
        expect.stringContaining('اعتماد المالك'),
      ]);
  });

  it('stops the ten the owner turned down on 2026-12-28', () => {
    for (const key of [
      'hidden-use',
      'first-version-number',
      'patent-year',
      'first-version-photo',
      'airport-object',
      'aviation-year',
      'trend-year',
      'earth-records',
      'planet-number',
      'space-nature-year',
    ])
      expect(all.find(({ familyKey }) => familyKey === key)).toMatchObject({
        status: 'paused',
        pausedReason: expect.stringContaining('أوقفها المالك'),
      });
  });

  it('holds the families to the notes of the 2026-12-29 trial', () => {
    const family = (key: string) =>
      all.find(({ familyKey }) => familyKey === key);
    expect(family('xray-thing')).toMatchObject({
      status: 'paused',
      pausedReason: expect.stringContaining('أشعة'),
    });
    expect(family('letters-mean')).toMatchObject({
      status: 'paused',
      pausedReason: expect.stringContaining('مدرسية'),
    });
    const briefs = (key: string) =>
      (family(key)?.variants ?? []).map(({ brief }) => brief);
    // The rule the vision check holds each picture to.
    for (const [key, rule] of [
      ['charger-shape', 'not in the picture'],
      ['screen-memory', 'nothing covering any of it'],
      ['symbols-around', 'exactly one symbol'],
      ['brand-bag', 'no brand name readable anywhere'],
      ['from-the-window', 'no haze'],
      // The old World Trade Center towers (2026-12-30).
      ['from-the-window', 'as it stands today'],
      ['airport-look', 'country'],
    ])
      for (const brief of briefs(key)) expect(brief).toContain(rule);
    // Templates are taken in turn, so about half the pictures are from Earth.
    expect(family('earth-or-mars')?.variants?.map(({ key }) => key)).toEqual([
      'on-earth',
      'off-earth',
    ]);
    // No limit that an app can change next month.
    expect(family('hit-the-limit')?.variants?.map(({ key }) => key)).toEqual([
      'fixed',
      'at-launch',
    ]);
  });

  it('writes the six tech families of 2026-12-30 as the owner limited them', () => {
    const family = (key: string) =>
      all.find(({ familyKey }) => familyKey === key);
    for (const [key, rule] of [
      ['language-logo', 'ولا حرف'],
      ['which-iphone', 'خيار واحد بس يركب'],
      ['first-iphone-with', 'انعلنت بنفس اليوم'],
      ['launched-first', 'بسنة كاملة أو أكثر'],
      ['phone-back', 'الآيفون ممنوع هنا'],
      ['which-app-screen', 'اسم إنسان حقيقي'],
    ])
      expect(family(key)?.description).toContain(rule);
    // The brief is the rule the look holds each picture to; it keeps 500
    // characters of it (candidate-media-intent.ts).
    for (const [key, rule] of [
      ['language-logo', 'no name, letter or initials'],
      ['which-iphone', 'No model name'],
      ['phone-back', 'not an iPhone'],
      ['which-app-screen', "No real person's name, face"],
    ])
      for (const { brief } of family(key)?.variants ?? []) {
        expect(brief).toContain(rule);
        expect(brief.length).toBeLessThanOrEqual(500);
      }
    // Eight or so logos carry no letters.
    expect(family('language-logo')?.capacity).toBe(8);
  });

  it('keeps the owner’s answers of 2026-12-27', () => {
    const family = (key: string) =>
      all.find(({ familyKey }) => familyKey === key);
    // Eight planets, so eight answers.
    expect(family('planet-name')?.capacity).toBe(8);
    expect(family('which-is-older')?.variants?.[0].brief).toContain('{ثالث}');
    const { candidates } = read<{
      candidates: { line: string; needsCut?: string }[];
    }>(source('ramadan', 'voice-candidates.json'));
    expect(candidates.map(({ line }) => line)).toEqual(['اصحى يا نايم']);
    expect(candidates[0].needsCut).toBeTruthy();
    // Hate groups have used the frog as a symbol.
    for (const scopeKey of scopes)
      expect(
        readFileSync(source(scopeKey, 'drawing-words.json'), 'utf8'),
      ).not.toContain('بيبي');
  });

  it('asks in one short sentence', () => {
    for (const { variants } of all)
      for (const { prompt } of variants ?? []) {
        if (!prompt) continue;
        expect(prompt.split(/\s+/).length).toBeLessThanOrEqual(9);
        expect(prompt).not.toContain('!');
      }
  });

  it.each(scopes)('%s keeps about 40 words to draw, at three levels', (key) => {
    const { words } = read<{ words: DrawingWord[] }>(
      source(key, 'drawing-words.json'),
    );
    expect(words.length).toBeGreaterThanOrEqual(38);
    expect(new Set(words.map(({ difficulty }) => difficulty))).toEqual(
      new Set(['easy', 'medium', 'hard']),
    );
    const spellings = words.flatMap(({ word, accepted }) => [
      ...new Set([word, ...accepted]),
    ]);
    expect(new Set(spellings).size).toBe(spellings.length);
  });
});

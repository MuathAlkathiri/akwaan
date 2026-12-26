import { readFileSync } from 'fs';
import { resolve } from 'path';
import { resolveCanonicalFamilies } from './canonical-families';
import type { CanonicalFamilyCatalog } from './canonical-family.types';
import { isBombTextCard } from './media-requirements';
import { CANONICAL_SCOPE_ALIASES } from '../application/authoring-target-aliases';

/**
 * The Movies World's four production Scopes (owner brief, 2026-12-14): each
 * loads, every family validates, all four board challenges are covered,
 * colour recall keeps the shared D-134 key, the Bomb text cards wait for a
 * verified bank, and no film is asked in two Scopes.
 */

const ROOT = resolve(__dirname, '../../../../..');
const SCOPES_DIR = resolve(ROOT, 'ai/.opencode/skills/worlds/movies/scopes');
const SCOPES = ['superheroes', 'fantasy', 'disney-pixar', 'movies-mix'];
const BOARD = ['laqatha', 'read-your-opponent', 'closest', 'bomb'];

const textOf = (scope: string) =>
  readFileSync(resolve(SCOPES_DIR, scope, 'KNOWLEDGE.md'), 'utf8');
const catalogOf = (scope: string): CanonicalFamilyCatalog =>
  resolveCanonicalFamilies(
    [
      {
        slot: 'knowledge',
        source: `${scope}/KNOWLEDGE.md`,
        text: textOf(scope),
      },
    ],
    { worldKey: 'movies', scopeKey: scope },
  );
const filmsOf = (scope: string): string[] => {
  const block = /```akwaan-films\n([\s\S]*?)\n```/.exec(textOf(scope));
  return (JSON.parse(block![1]) as { films: string[] }).films;
};

const COMMON = [
  'five-clue-movie-ladder',
  'iconic-scene-decision',
  'prop-power-rule',
  'actor-or-voice',
  'odd-movie-out',
  'character-colour-recall',
  'movie-timeline',
  'voice-mimic',
  'movie-from-image',
  'character-face',
  'iconic-prop',
  'quote-missing-word',
  'quote-to-movie',
];
/** The researched text banks (2026-12-20): the same four per Scope. */
const RESEARCHED: Record<string, string[]> = Object.fromEntries(
  [
    ['superheroes', 'hero'],
    ['fantasy', 'fan'],
    ['disney-pixar', 'dp'],
    ['movies-mix', 'mix'],
  ].map(([scope, prefix]) => [
    scope,
    ['why', 'moments', 'rules', 'numbers'].map((part) => `${prefix}-${part}`),
  ]),
);
/** The owner's new text families (2026-12-26). */
const APPROVED_TEXT = [
  'who-said',
  'which-part',
  'character-age',
  'series-count',
  'film-length',
];
/** disney-pixar has no series long enough to count. */
const approved = (scope: string) => [
  ...APPROVED_TEXT.filter(
    (key) => !(scope === 'disney-pixar' && key === 'series-count'),
  ),
  'film-in-drawings',
  'whose-shadow',
];
const EXPECTED: Record<string, string[]> = {
  superheroes: [
    ...COMMON,
    'secret-identity-alias',
    ...RESEARCHED.superheroes,
    ...approved('superheroes'),
  ],
  fantasy: [
    ...COMMON,
    'secret-identity-alias',
    ...RESEARCHED.fantasy,
    ...approved('fantasy'),
  ],
  'disney-pixar': [
    ...COMMON,
    ...RESEARCHED['disney-pixar'],
    ...approved('disney-pixar'),
  ],
  'movies-mix': [
    ...COMMON,
    'secret-identity-alias',
    'oscar-count',
    ...RESEARCHED['movies-mix'],
    ...approved('movies-mix'),
  ],
};
const MECHANIC_OF: Record<string, string> = {
  'five-clue-movie-ladder': 'laqatha',
  'iconic-scene-decision': 'read-your-opponent',
  'prop-power-rule': 'read-your-opponent',
  'actor-or-voice': 'read-your-opponent',
  'secret-identity-alias': 'read-your-opponent',
  'odd-movie-out': 'read-your-opponent',
  'character-colour-recall': 'closest',
  'movie-timeline': 'closest',
  'voice-mimic': 'closest',
  'oscar-count': 'closest',
  'movie-from-image': 'bomb',
  'character-face': 'bomb',
  'iconic-prop': 'bomb',
  'quote-missing-word': 'bomb',
  'quote-to-movie': 'bomb',
  'who-said': 'read-your-opponent',
  'which-part': 'read-your-opponent',
  'character-age': 'closest',
  'series-count': 'closest',
  'film-length': 'closest',
  'film-in-drawings': 'bomb',
  'whose-shadow': 'bomb',
  ...Object.fromEntries(
    Object.values(RESEARCHED)
      .flat()
      .map((key) => [
        key,
        key.endsWith('-numbers') ? 'closest' : 'read-your-opponent',
      ]),
  ),
};
const ANSWER_MODE_OF: Record<string, string> = {
  laqatha: 'laqatha',
  'read-your-opponent': 'multiple_choice',
  closest: 'closest',
  bomb: 'match',
};

describe.each(SCOPES)('the Movies Scope %s', (scope) => {
  const catalog = catalogOf(scope);
  const family = (key: string) =>
    catalog.families.find((entry) => entry.familyKey === key)!;

  it('loads with exactly the approved lineup', () => {
    expect(catalog.families.map((f) => f.familyKey).sort()).toEqual(
      [...EXPECTED[scope]].sort(),
    );
    expect(catalog.audioSource).toBe('game-youtube');
  });

  it('puts each family on one board challenge, answered the way that challenge answers', () => {
    for (const f of catalog.families) {
      const mechanic = MECHANIC_OF[f.familyKey];
      expect([f.familyKey, f.mechanicFit]).toEqual([
        f.familyKey,
        Object.fromEntries(
          BOARD.map((key) => [
            key,
            key === mechanic ? 'EXCELLENT' : 'DO_NOT_FORCE',
          ]),
        ),
      ]);
      expect([f.familyKey, f.answerModes]).toEqual([
        f.familyKey,
        [ANSWER_MODE_OF[mechanic]],
      ]);
      expect(f.variants?.length).toBeGreaterThan(0);
    }
  });

  it('covers all four board challenges with an active family', () => {
    for (const mechanic of BOARD) {
      expect([
        mechanic,
        catalog.families.some(
          (f) =>
            f.status !== 'paused' && f.mechanicFit?.[mechanic] === 'EXCELLENT',
        ),
      ]).toEqual([mechanic, true]);
    }
  });

  it('recalls colour only under the shared D-134 key, from a retrieved picture', () => {
    const colour = catalog.families.filter(
      (f) => f.closestSliderMode === 'colour-hue',
    );
    expect(colour.map((f) => f.familyKey)).toEqual(['character-colour-recall']);
    expect(colour[0]).toMatchObject({
      modality: 'image',
      evidenceType: 'image',
      imageAcquisition: 'retrieve',
    });
  });

  it('sets each مين أقرب slider by its family', () => {
    expect(family('movie-timeline')).toMatchObject({
      closestSliderMode: 'between-anchors',
      modality: 'text',
      evidenceType: 'none',
    });
    expect(family('movie-timeline').variants?.map((v) => v.key)).toEqual([
      'between-movies',
    ]);
    expect(family('voice-mimic')).toMatchObject({
      closestSliderMode: 'voice-mimic',
      modality: 'audio',
    });
    const oscars = catalog.families.find((f) => f.familyKey === 'oscar-count');
    if (scope === 'movies-mix')
      expect(oscars).toMatchObject({
        closestSliderMode: 'numeric-references',
        modality: 'text',
      });
    else expect(oscars).toBeUndefined();
  });

  it('asks the picture Bomb with fixed questions, «وش اسم الفيلم؟» among them', () => {
    expect(family('movie-from-image').variants?.map((v) => v.prompt)).toEqual([
      'وش اسم الفيلم؟',
    ]);
    for (const key of ['movie-from-image', 'character-face', 'iconic-prop']) {
      expect(family(key)).toMatchObject({
        modality: 'image',
        evidenceType: 'image',
        imageAcquisition: 'retrieve',
        status: 'active',
      });
      for (const variant of family(key).variants ?? [])
        expect(variant.prompt).toBeTruthy();
      expect(
        isBombTextCard({
          mechanicKey: 'bomb',
          familyModality: family(key).evidenceType,
        }),
      ).toBe(false);
    }
  });

  it('makes both quote families Bomb text cards, active on their verified two-source bank', () => {
    const prompts: Record<string, [string, string]> = {
      'quote-missing-word': ['missing-word', 'وش الكلمة الناقصة؟'],
      'quote-to-movie': ['name-the-movie', 'من أي فيلم هالمقولة؟'],
    };
    for (const [key, [variant, prompt]] of Object.entries(prompts)) {
      const f = family(key);
      expect(f).toMatchObject({
        modality: 'text',
        evidenceType: 'none',
        status: 'active',
      });
      expect(f.pausedReason).toBeUndefined();
      // D-140: a card's line only ever comes from a bank read in two sources.
      expect(f.bank!.length).toBeGreaterThanOrEqual(5);
      for (const entry of f.bank!) {
        expect([entry.key, entry.variant]).toEqual([entry.key, variant]);
        expect(entry.readings!.length).toBeGreaterThanOrEqual(2);
      }
      expect(f.variants).toEqual([
        expect.objectContaining({ key: variant, prompt }),
      ]);
      expect(
        isBombTextCard({ mechanicKey: 'bomb', familyModality: f.evidenceType }),
      ).toBe(true);
    }
  });

  it('asks a secret identity only where the films have one', () => {
    const alias = catalog.families.find(
      (f) => f.familyKey === 'secret-identity-alias',
    );
    if (scope === 'disney-pixar') expect(alias).toBeUndefined();
    // Paused in the owner's review of every family (2026-12-26).
    else expect(alias?.status).toBe('paused');
  });

  it('banks only the verified families: the timeline, the two quote cards, the researched four and the new text families', () => {
    const banked = catalog.families
      .filter((f) => f.bank?.length)
      .map((f) => f.familyKey)
      .sort();
    expect(banked).toEqual(
      [
        'movie-timeline',
        'quote-missing-word',
        'quote-to-movie',
        ...RESEARCHED[scope],
        ...approved(scope).filter(
          (key) => !['film-in-drawings', 'whose-shadow'].includes(key),
        ),
      ].sort(),
    );
    for (const entry of family('movie-timeline').bank!) {
      expect(entry.slider?.mode).toBe('between-anchors');
      expect(entry.readings!.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('the Movies World as a whole', () => {
  it('asks every film in one Scope only', () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const scope of SCOPES)
      for (const film of filmsOf(scope)) {
        const key = film.toLowerCase();
        if (owner.has(key))
          clashes.push(`${film}: ${owner.get(key)} + ${scope}`);
        owner.set(key, scope);
      }
    expect(clashes).toEqual([]);
  });

  it('keeps the boundaries the owner drew (2026-12-11)', () => {
    const home = (film: string) =>
      SCOPES.filter((scope) => filmsOf(scope).includes(film));
    expect(home('The Incredibles')).toEqual(['disney-pixar']);
    expect(home('The Dark Knight')).toEqual(['superheroes']);
    expect(home('Joker')).toEqual(['superheroes']);
    expect(home('The Lord of the Rings: The Fellowship of the Ring')).toEqual([
      'fantasy',
    ]);
    expect(
      home('Pirates of the Caribbean: The Curse of the Black Pearl'),
    ).toEqual(['fantasy']);
    expect(home('Star Wars')).toEqual(['movies-mix']);
  });

  it('still resolves the two Scopes the owner widened by their old keys and their names', () => {
    expect(CANONICAL_SCOPE_ALIASES.superheroes).toEqual(
      expect.arrayContaining(['superheroes', 'marvel', 'أبطال خارقين']),
    );
    expect(CANONICAL_SCOPE_ALIASES.fantasy).toEqual(
      expect.arrayContaining(['fantasy', 'harry-potter', 'فانتازيا وسحر']),
    );
    expect(CANONICAL_SCOPE_ALIASES['disney-pixar']).toContain('ديزني وبيكسار');
    expect(CANONICAL_SCOPE_ALIASES['movies-mix']).toContain('أفلام عالمية');
  });

  it('lists the four Scopes in the authoring manifest', () => {
    const manifest = JSON.parse(
      readFileSync(
        resolve(ROOT, 'ai/.opencode/authoring-manifest.json'),
        'utf8',
      ),
    ) as { worlds: Record<string, { scopes: string[] }> };
    expect([...manifest.worlds.movies.scopes].sort()).toEqual(
      [...SCOPES].sort(),
    );
  });
});

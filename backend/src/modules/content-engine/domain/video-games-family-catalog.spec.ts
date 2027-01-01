import { readFileSync } from 'fs';
import { resolve } from 'path';
import { parseFamilyBlock, parsePictureSubject } from './canonical-families';
import { planFamilyBank } from './family-bank';
import { allocateCreativeSlots } from './creative-slot-allocator';
import { computeFamilyCatalogDigest } from './canonical-families';
import { isFcCardFamily } from './fc-card-angles';
import { isComposedFamily, isComposedVisualFamily } from './composed-visuals';

const ROOT = resolve(__dirname, '../../../../..');
const BASE = 'ai/.opencode/skills/worlds/video-games/scopes';
const VG_OPEN_FAMILIES = new Set([
  'vg-clue-card-open',
  'vg-gameplay-mechanics-open',
  'vg-story-and-lore-open',
  'vg-which-one-open',
  'vg-myth-or-fact-open',
  'vg-world-numbers-open',
  'vg-record-stats-open',
]);

const COUNTS: Record<string, number> = {
  'marvel-rivals': 19,
  valorant: 18,
  'call-of-duty': 18,
  minecraft: 21,
  gta: 27,
  overwatch: 18,
  fifa: 25,
  'god-of-war': 20,
  'resident-evil': 17,
};
const SHARED = [
  'place-and-map',
  'recognize-sound',
  'visual-recognition',
  'gameplay-numbers',
];

const MECHANICS = ['marhala', 'read-your-opponent', 'bomb', 'closest'] as const;

/**
 * Image families opened on the `retrieve` path (DAY-PLAN.md steps 0 and 1):
 * the engine finds the picture itself, so no upload and no rights pause holds
 * them. Their one home stays as the catalog's pausedFor sets it (D-114).
 *
 * Every other image family stays paused, and the assertions below hold it
 * there: a sound family, a board assembled from several authentic parts
 * (one search finds one picture), a family paused for a reason other than
 * rights or media (FC families Gate 1 refused), and the FC cards the engine
 * draws itself. runic-attacks opens on its icon angle alone: the engine takes
 * a game's icons as in-game pictures, and its video angle stays paused.
 */
// Opened for retrieval, then paused after review: the retrieved picture
// leaks the answer. Acquisition stays `retrieve` for when a composer lands.
const RETRIEVE_PAUSED = new Set([
  // Owner's review of every family (2026-12-26).
  'call-of-duty/warzone-buy-station',
  'minecraft/transformation-lab',
  // Staging batches 6b12f9e8 and 6b130b55 (2026-12-04): place pictures were
  // labelled maps or the wrong scene; runic names were invented, no icons.
  'god-of-war/place-and-map',
  'god-of-war/runic-attacks',
  // Staging batch 6b132440 (2026-12-04): perk and Stadium names were
  // invented, unverified, with no icons.
  'overwatch/hero-perks',
  'overwatch/stadium-mode',
  // Staging batch 6b133d60 (2026-12-05): one usable callout of ten; pictures
  // missing, edited, captioned or not showing the callout.
  'valorant/place-and-map',
  // Staging batch 6b133d53 (2026-12-05): all eight team-up slots came back
  // as plain hero portraits, with no Team-Up ability or partner.
  'marvel-rivals/team-up',
  // Owner, 2026-12-13 (prod job 6b1dc16f83296ae0acc28773): their القنبلة
  // questions need an in-game screenshot no search finds; the batch's items
  // came out without pictures.
  'gta/place-and-map',
  'gta/visual-recognition',
  'gta/city-stores',
]);

const RETRIEVE_OPENED = new Set([
  // Old Ultimate Team cards, each with its stored picture (owner, 2027-01-01).
  'fifa/card-rating',
  'fifa/card-edition',
  'fifa/card-edition-quick',
  // Event cards, the same way.
  'fifa/event-card-player',
  'fifa/event-card-name-quick',
  'fifa/event-card-name',
  'fifa/event-card-rating',
  'call-of-duty/place-and-map',
  'call-of-duty/visual-recognition',
  'call-of-duty/weapon-from-image',
  'call-of-duty/killstreak-recognition',
  'call-of-duty/warzone-buy-station',
  'call-of-duty/zombies-lab',
  'god-of-war/visual-recognition',
  'god-of-war/hidden-boss',
  'gta/mission-memory',
  'gta/cheat-codes',
  // The owner's replacements for المرحلة (2026-12-12): pictures the engine
  // can find by itself, questions and options from sourced banks.
  'gta/character-face',
  'gta/entry-from-cover-or-map',
  // Owner, 2026-12-12: the locator map of a famous district, for القنبلة.
  'gta/district-from-map',
  'marvel-rivals/place-and-map',
  'marvel-rivals/visual-recognition',
  'minecraft/place-and-map',
  'minecraft/visual-recognition',
  'minecraft/transformation-lab',
  'minecraft/deceptive-block',
  'minecraft/mob-drops',
  'overwatch/place-and-map',
  'overwatch/visual-recognition',
  'resident-evil/survival-recipes',
  'resident-evil/umbrella-files',
  'valorant/visual-recognition',
]);

/**
 * Families proposed for the locked challenges on 2026-12-12
 * (docs/content/scopes/video-games/LOCKED_CHALLENGES_DESIGN.md). They sit in
 * the catalog paused, waiting for the owner, and nothing draws them.
 */
const PROPOSED_PAUSED = new Set([
  // The owner's «أي جزء هذا؟», one pattern in four series Scopes.
  'gta/which-entry',
  'god-of-war/which-entry',
  // The owner's follow-up: FIFA main menu (CoD's angles went elsewhere).
  'fifa/which-entry',
]);

/**
 * Resident Evil's القنبلة, opened by the owner on 2026-12-18: each picture
 * comes from the owner's picture file (`bomb-pictures.json`), never from a
 * search, and only القنبلة draws them.
 */
const PICTURE_FILE_OPENED = new Set([
  'resident-evil/inventory-items',
  'resident-evil/character-picture',
  'resident-evil/which-entry',
]);

/**
 * Sound families opened for المرحلة (D-130): the engine writes which original
 * clip the question needs and the reviewer uploads the MP3, so no search finds
 * the sound. القنبلة never carries audio (roadmap §23.4).
 */
const AUDIO_UPLOAD_OPENED = new Set([
  'overwatch/recognize-sound',
  'marvel-rivals/recognize-sound',
  'valorant/recognize-sound',
  'minecraft/recognize-sound',
  // Sounds from YouTube (`audioSource: "game-youtube"`, 2026-12-12): the
  // reviewer picks each clip with a start second.
  'god-of-war/recognize-sound',
  'call-of-duty/recognize-sound',
]);

/**
 * GTA families whose only open home was المرحلة, paused there by the owner on
 * 2026-12-12 after rejecting a batch of ten: each question needed one exact
 * in-game shot or voice line the engine cannot fetch, so it came back with no
 * media. Paused outright (their one home, D-114), ratings kept: removing
 * `status` brings each back.
 */
const MARHALA_REJECTED = new Set([
  'gta/recognize-sound',
  'gta/gangs-and-neighborhoods',
  'gta/heists',
  'gta/niko-phone',
]);

/**
 * مين أقرب's unified types (D-134): between-anchors, colour-hue and
 * voice-mimic, on every Scope where the owner's map said they fit. Pictures
 * come from the retrieve path, sounds from the Scope's wiki (D-130).
 */
const CLOSEST_MODES: Record<string, string[]> = {
  overwatch: ['character-colour-recall', 'voice-mimic'],
  'marvel-rivals': ['character-colour-recall', 'voice-mimic'],
  valorant: ['character-colour-recall', 'voice-mimic'],
  // order-position left every Scope in the owner's review (2026-12-26).
  minecraft: ['character-colour-recall', 'voice-mimic'],
  gta: ['character-colour-recall'],
  'god-of-war': ['character-colour-recall'],
  'resident-evil': ['character-colour-recall'],
  fifa: ['character-colour-recall'],
};
const CLOSEST_MODE_OF: Record<string, string> = {
  'character-colour-recall': 'colour-hue',
  'voice-mimic': 'voice-mimic',
};
const CLOSEST_MODES_OPENED = new Set(
  Object.entries(CLOSEST_MODES).flatMap(([scope, keys]) =>
    keys.map((key) => `${scope}/${key}`),
  ),
);

/** FIFA's three text families over sourced banks (owner, 2026-12-19). */
const FIFA_TEXT_BANKS = new Set(['before-the-fame', 'not-in-toty', 'cover-star']);

describe('approved Video Games family catalogs', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(ROOT, 'ai/.opencode/authoring-manifest.json'), 'utf8'),
  ) as {
    worlds: Record<string, { scopes: string[] }>;
    scopes: Record<string, unknown>;
  };

  it('registers exactly the nine approved scopes and 183 scoped families', () => {
    expect(manifest.worlds['video-games'].scopes).toEqual(
      Object.keys(COUNTS).sort(),
    );

    let total = 0;
    let sharedUses = 0;
    for (const [scope, count] of Object.entries(COUNTS)) {
      expect(manifest.scopes[`video-games/${scope}`]).toBeDefined();
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const families = parseFamilyBlock(
        readFileSync(resolve(ROOT, source), 'utf8'),
        source,
        { worldKey: 'video-games', scopeKey: scope },
      );
      expect(families).toHaveLength(count);
      total += families.length;
      const shared = families.filter((family) =>
        SHARED.includes(family.familyKey),
      );
      expect(shared.map((family) => family.familyKey)).toEqual(
        scope === 'fifa' || scope === 'resident-evil' ? [] : SHARED,
      );
      sharedUses += shared.length;
      for (const family of families) {
        // D-114: one family, one home challenge. A family drawn for more than
        // one mechanic must say what its angle is in each. The rule is locked
        // here; WHICH challenge owns a family is not, so a family can be moved
        // by editing the catalog alone.
        const drawable = MECHANICS.filter(
          (mechanic) =>
            family.mechanicFit?.[mechanic] !== undefined &&
            family.mechanicFit[mechanic] !== 'DO_NOT_FORCE' &&
            !(family.pausedFor ?? []).includes(mechanic),
        );
        expect(drawable.length).toBeGreaterThan(0);
        if (drawable.length > 1) {
          for (const mechanic of drawable) {
            expect(
              (family as { mechanicAngles?: Record<string, string> })
                .mechanicAngles?.[mechanic],
            ).toBeTruthy();
          }
        }
        if (family.modality === 'audio' || family.modality === 'image/audio') {
          expect(family.mechanicFit?.bomb).toBe('DO_NOT_FORCE');
        }
        // FC card families are drawn by the engine's composer (D-112), so
        // they wait for no upload and no rights path (rights are the
        // owner's, never a blocker).
        // So is any family that declares a recipe (recipe compositor): the
        // Minecraft crafting grid (D-127), a real recipe with one slot
        // emptied, drawn from the game's own data.
        const engineDrawn =
          (scope === 'fifa' && isFcCardFamily(family.familyKey)) ||
          Boolean(family.recipeImage);
        const retrieved = RETRIEVE_OPENED.has(`${scope}/${family.familyKey}`);
        if (CLOSEST_MODES_OPENED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('active');
          expect(family.pausedReason).toBeUndefined();
          expect(drawable).toEqual(['closest']);
          expect(family.closestSliderMode).toBe(
            CLOSEST_MODE_OF[family.familyKey],
          );
          if (family.evidenceType === 'image') {
            expect(family.imageAcquisition).toBe('retrieve');
          }
          continue;
        }
        if (PICTURE_FILE_OPENED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('active');
          expect(family.pausedReason).toBeUndefined();
          expect(drawable).toEqual(['bomb']);
          expect(family.answerModes).toContain('match');
          expect(family.imageAcquisition).toBe('retrieve');
          expect(family.description).toContain(
            'content-sources/video-games/resident-evil/bomb-pictures.json',
          );
          continue;
        }
        if (PROPOSED_PAUSED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('paused');
          expect(family.pausedReason).toContain('بانتظار موافقة المالك');
          continue;
        }
        if (AUDIO_UPLOAD_OPENED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('active');
          expect(family.pausedReason).toBeUndefined();
          expect(family.evidenceType).toBe('audio');
          expect(drawable).toEqual(['marhala']);
          continue;
        }
        if (MARHALA_REJECTED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('paused');
          expect(family.pausedReason).toContain('2026-12-12');
          expect(drawable).toEqual(['marhala']);
          continue;
        }
        if (RETRIEVE_PAUSED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('paused');
          expect(family.pausedReason).toBeTruthy();
          expect(family.imageAcquisition).toBe('retrieve');
          continue;
        }
        if (retrieved) {
          expect(family.status).toBe('active');
          // An active family's reason can only explain a challenge it is
          // paused for (GTA mission-memory in المرحلة, 2026-12-12).
          if (family.pausedReason) expect(family.pausedFor?.length).toBeGreaterThan(0);
          else expect(family.pausedReason).toBeUndefined();
          expect(family.imageAcquisition).toBe('retrieve');
          continue;
        }
        if (
          !engineDrawn &&
          (family.modality?.includes('image') ||
            family.modality?.includes('audio'))
        ) {
          expect(family.status).toBe('paused');
          expect(family.pausedReason).toBeTruthy();
        }
        if (family.evidenceType === 'image' && !engineDrawn) {
          expect(family.imageAcquisition).toBe('upload');
        }
        for (const variant of family.variants ?? []) {
          if (variant.evidenceType === 'image') {
            expect(variant.imageAcquisition).toBe('upload');
          }
        }
        if (family.modality === 'numeric-comparison') {
          expect(family.mechanicFit?.closest).toBe('EXCELLENT');
          expect(family.closestSliderMode).toBe('numeric-references');
          expect(family.status).toBe('paused');
        }
      }
    }
    expect(total).toBe(183);
    expect(sharedUses).toBe(28);
  });

  it('holds Minecraft to the owner review of 2026-12-05 (D-126…D-128)', () => {
    const source = `${BASE}/minecraft/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'minecraft' },
    );
    const byKey = new Map(families.map((family) => [family.familyKey, family]));
    // D-127: drawn by the engine, home in القنبلة, no picture to search for.
    const grid = byKey.get('crafting-grid')!;
    expect(grid.status).toBe('active');
    expect(grid.imageAcquisition).toBeUndefined();
    expect(grid.pausedFor).not.toContain('bomb');
    // D-128: no mob that drops more than one thing is offered.
    const drops = byKey.get('mob-drops')!;
    for (const multi of [
      'Ghast →',
      'Wither Skeleton →',
      'Evoker →',
      'Elder Guardian →',
      'Cow →',
      'Chicken →',
    ])
      expect(drops.playerSolve).not.toContain(multi);
    expect(drops.playerSolve).toContain('Blaze → Blaze Rod');
    // Smelting goes Wet Sponge → Sponge, never the other way.
    const lab = byKey.get('transformation-lab')!;
    expect(lab.playerSolve).toContain('Wet Sponge → Sponge');
    expect(lab.playerSolve).not.toMatch(/(^|[^t] )Sponge → Wet Sponge/);
    // D-124 / D-126 reach every active family the model writes.
    for (const family of families.filter(
      (f) => f.status !== 'paused' && f.modality === 'image',
    ))
      expect(family.playerSolve).toContain('D-126');
  });

  it('holds Overwatch to the owner review of 2026-12-06 (D-130)', () => {
    const source = `${BASE}/overwatch/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'overwatch' },
    );
    const byKey = new Map(families.map((family) => [family.familyKey, family]));
    // A picture of an ability spells its name, so القنبلة asks for the hero.
    expect(byKey.get('visual-recognition')!.playerSolve).toContain('D-130');
    // The ultimate is heard in المرحلة, and the answer is its hero.
    const sound = byKey.get('recognize-sound')!;
    expect(sound.status).toBe('active');
    expect(sound.playerSolve).toContain('لأي بطل');
    // A spawn voice line, written out; the team names who says it.
    const quote = byKey.get('who-said-it')!;
    expect(quote.status).toBe('active');
    expect(quote.modality).toBe('text');
    expect(quote.evidenceType).toBe('none');
    expect(quote.mechanicFit?.bomb).toBe('DO_NOT_FORCE');
    expect(quote.pausedFor).toEqual(['read-your-opponent']);
    expect(quote.playerSolve).toContain('spawn');
    // المرحلة draws exactly the two D-130 families; القنبلة stays pictures.
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'overwatch',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    const drawn = (mechanicKey: string) =>
      new Set(
        allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: 'overwatch',
          mechanicKey,
          count: 12,
          difficultyQuotas: { medium: 12 },
          catalog,
          seed: `d-130-${mechanicKey}`,
        }).slots.map((slot) => slot.familyKey),
      );
    expect(drawn('marhala')).toEqual(
      new Set(['recognize-sound', 'who-said-it']),
    );
    expect(drawn('bomb')).toEqual(
      new Set(['place-and-map', 'visual-recognition', 'vg-clue-card-open']),
    );
  });

  it('gives Marvel Rivals the Overwatch sound families (D-131)', () => {
    const source = `${BASE}/marvel-rivals/KNOWLEDGE.md`;
    const text = readFileSync(resolve(ROOT, source), 'utf8');
    const families = parseFamilyBlock(text, source, {
      worldKey: 'video-games',
      scopeKey: 'marvel-rivals',
    });
    const byKey = new Map(families.map((family) => [family.familyKey, family]));
    // The engine searches this wiki for the clip the slot names.
    expect(text).toContain('"fandomWiki": "marvelrivals"');
    const sound = byKey.get('recognize-sound')!;
    expect(sound.status).toBe('active');
    expect(sound.playerSolve).toContain('لأي بطل');
    expect(sound.playerSolve).toContain('Ultimate Self and Enemy');
    const quote = byKey.get('who-said-it')!;
    expect(quote.status).toBe('active');
    expect(quote.modality).toBe('text');
    expect(quote.evidenceType).toBe('none');
    expect(quote.mechanicFit?.bomb).toBe('DO_NOT_FORCE');
    expect(quote.pausedFor).toEqual(['read-your-opponent']);
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'marvel-rivals',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    const drawn = (mechanicKey: string) =>
      new Set(
        allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: 'marvel-rivals',
          mechanicKey,
          count: 12,
          difficultyQuotas: { medium: 12 },
          catalog,
          seed: `d-131-${mechanicKey}`,
        }).slots.map((slot) => slot.familyKey),
      );
    expect(drawn('marhala')).toContain('recognize-sound');
    expect(drawn('marhala')).toContain('who-said-it');
    // القنبلة never carries sound or a written voice line (roadmap §23.4).
    expect(drawn('bomb').has('recognize-sound')).toBe(false);
    expect(drawn('bomb').has('who-said-it')).toBe(false);
  });

  it('gives Marvel Rivals two text families for اقرأ خصمك (D-132)', () => {
    const source = `${BASE}/marvel-rivals/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'marvel-rivals' },
    );
    const byKey = new Map(families.map((family) => [family.familyKey, family]));
    for (const key of ['wrong-role', 'ultimate-owner']) {
      const family = byKey.get(key)!;
      expect(family.status).toBe('active');
      expect(family.modality).toBe('text');
      expect(family.evidenceType).toBe('none');
      expect(family.answerModes).toEqual(['multiple_choice']);
      expect(family.mechanicFit?.['read-your-opponent']).toBe('EXCELLENT');
      for (const other of ['marhala', 'bomb', 'closest']) {
        expect(family.mechanicFit?.[other]).toBe('DO_NOT_FORCE');
      }
    }
    expect(byKey.get('ultimate-owner')!.playerSolve).toContain(
      "It's Jeff!",
    );
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'marvel-rivals',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    // Before D-132 this batch failed: every family was paused for RYO.
    const drawn = new Set(
      allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'marvel-rivals',
        mechanicKey: 'read-your-opponent',
        count: 5,
        difficultyQuotas: { medium: 5 },
        catalog,
        seed: 'd-132',
      }).slots.map((slot) => slot.familyKey),
    );
    expect(
      [...drawn].filter((k) => !VG_OPEN_FAMILIES.has(k!)).sort(),
    ).toEqual(['ultimate-owner', 'wrong-role']);
  });

  it.each([
    ['valorant', 'valorant', 'لأي عميل', 'UltEnemyCast'],
    ['minecraft', 'minecraft', 'لأي موب', 'Enderman idle1'],
  ])(
    'opens %s recognize-sound on its Fandom wiki (D-133)',
    (scope, wiki, question, fileForm) => {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const text = readFileSync(resolve(ROOT, source), 'utf8');
      const families = parseFamilyBlock(text, source, {
        worldKey: 'video-games',
        scopeKey: scope,
      });
      // The engine searches this wiki for the clip the slot names.
      expect(text).toContain(`"fandomWiki": "${wiki}"`);
      const sound = families.find((f) => f.familyKey === 'recognize-sound')!;
      expect(sound.status).toBe('active');
      expect(sound.playerSolve).toContain(question);
      expect(sound.playerSolve).toContain(fileForm);
      const catalog = {
        version: 1 as const,
        worldKey: 'video-games',
        scopeKey: scope,
        families,
        digest: computeFamilyCatalogDigest(families),
        structuredSources: [source],
      };
      const drawn = (mechanicKey: string) =>
        new Set(
          allocateCreativeSlots({
            worldKey: 'video-games',
            scopeKey: scope,
            mechanicKey,
            count: 12,
            difficultyQuotas: { medium: 12 },
            catalog,
            seed: `d-133-${mechanicKey}`,
          }).slots.map((slot) => slot.familyKey),
        );
      expect(drawn('marhala')).toContain('recognize-sound');
      // القنبلة never carries sound (roadmap §23.4).
      expect(drawn('bomb').has('recognize-sound')).toBe(false);
    },
  );

  it.each(Object.entries(CLOSEST_MODES))(
    'draws %s مين أقرب across its unified types (D-134)',
    (scope, keys) => {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const text = readFileSync(resolve(ROOT, source), 'utf8');
      const families = parseFamilyBlock(text, source, {
        worldKey: 'video-games',
        scopeKey: scope,
      });
      const result = allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: scope,
        mechanicKey: 'closest',
        count: 24,
        difficultyQuotas: { medium: 24 },
        catalog: {
          version: 1,
          worldKey: 'video-games',
          scopeKey: scope,
          families,
          digest: computeFamilyCatalogDigest(families),
          structuredSources: [source],
        },
        seed: `d-134-${scope}`,
      });
      const drawn = new Set(result.slots.map((slot) => slot.familyKey));
      for (const key of keys) {
        expect(drawn).toContain(key);
        for (const slot of result.slots.filter((s) => s.familyKey === key)) {
          expect(slot.closestSliderMode).toBe(CLOSEST_MODE_OF[key]);
        }
      }
      // Sounds come from the Scope's wiki, like recognize-sound (D-130).
      if (keys.includes('voice-mimic')) {
        expect(parsePictureSubject(text, source)?.fandomWiki).toBeTruthy();
      }
      // None of them reaches another challenge (D-114).
      for (const mechanicKey of ['marhala', 'read-your-opponent', 'bomb']) {
        let other: ReturnType<typeof allocateCreativeSlots>;
        try {
          other = allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: scope,
          mechanicKey,
          count: 6,
          difficultyQuotas: { medium: 6 },
          catalog: {
            version: 1,
            worldKey: 'video-games',
            scopeKey: scope,
            families,
            digest: computeFamilyCatalogDigest(families),
            structuredSources: [source],
          },
          seed: `d-134-${scope}-${mechanicKey}`,
          });
        } catch (error) {
          // A challenge with no open family here throws; nothing leaked in.
          expect(String(error)).toContain('NO_COMPATIBLE_FAMILIES');
          continue;
        }
        for (const slot of other.slots) {
          expect(keys).not.toContain(slot.familyKey);
        }
      }
    },
  );

  it('never borrows a family the puzzle composer draws (D-134)', () => {
    // Staging batch 6b15b760 (2026-12-06): Marvel Rivals declared
    // `colour-recall`, the puzzles composer's key, so the engine drew a
    // balloon and a gift instead of the hero. A picture family of a real
    // World takes the anime key, `character-colour-recall`.
    const { readdirSync, existsSync } = require('fs') as typeof import('fs');
    const worlds = resolve(ROOT, 'ai/.opencode/skills/worlds');
    let checked = 0;
    for (const world of readdirSync(worlds)) {
      if (world === 'puzzles') continue;
      const scopes = resolve(worlds, world, 'scopes');
      if (!existsSync(scopes)) continue;
      for (const scope of readdirSync(scopes)) {
        const file = resolve(scopes, scope, 'KNOWLEDGE.md');
        if (!existsSync(file)) continue;
        const text = readFileSync(file, 'utf8');
        if (!text.includes('```akwaan-families')) continue;
        const families = parseFamilyBlock(text, file, {
          worldKey: world,
          scopeKey: scope,
        });
        for (const family of families) {
          expect([world, scope, isComposedVisualFamily(family.familyKey)]).toEqual([
            world,
            scope,
            false,
          ]);
          if (
            family.closestSliderMode === 'colour-hue' &&
            // Album covers from a list, beside the Scope's own (2026-12-26).
            // Two listed-picture families of Music keep their own keys.
            !['music/cover-colour', 'music/planet-colour-recall'].includes(
              `${world}/${family.familyKey}`,
            )
          ) {
            expect([world, scope, family.familyKey]).toEqual([
              world,
              scope,
              {
                animals: 'animal-colour-recall',
                world: 'country-colour-recall',
                // Logos and app icons, not characters (2026-12-27).
                kashkool:
                  scope === 'tech' ? 'app-colour-recall' : 'logo-colour-recall',
              }[world] ?? 'character-colour-recall',
            ]);
            checked += 1;
          }
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(8 + 9 + 7);
  });

  it('replaces the old GTA catalog and keeps unsupported media paused', () => {
    const source = `${BASE}/gta/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'gta' },
    );
    expect(families.map((family) => family.familyKey)).toContain(
      'mission-memory',
    );
    expect(families.map((family) => family.familyKey)).not.toContain(
      'protagonist-to-title',
    );
    for (const family of families) {
      if (RETRIEVE_OPENED.has(`gta/${family.familyKey}`)) continue;
      if (CLOSEST_MODES_OPENED.has(`gta/${family.familyKey}`)) continue;
      if (AUDIO_UPLOAD_OPENED.has(`gta/${family.familyKey}`)) continue;
      if (MARHALA_REJECTED.has(`gta/${family.familyKey}`)) continue;
      if (family.modality === 'image' || family.modality === 'audio') {
        expect(family.status).toBe('paused');
        expect(family.pausedReason).toBeTruthy();
      }
    }
  });

  it('asks every Scope whose engine finds its pictures for in-game subjects', () => {
    // Staging job 6b129ddda5c86bd1e5f64f14: without this, place-and-map in GTA
    // came back as Lombard Street and the Golden Gate Bridge. A Scope with an
    // image family on the retrieve path declares which game it pictures.
    for (const scope of Object.keys(COUNTS)) {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const text = readFileSync(resolve(ROOT, source), 'utf8');
      const retrieves = parseFamilyBlock(text, source, {
        worldKey: 'video-games',
        scopeKey: scope,
      }).some(
        (family) =>
          family.status !== 'paused' &&
          (family.evidenceType ?? family.modality) === 'image' &&
          family.imageAcquisition !== 'upload' &&
          // The engine draws these itself; nothing is searched for.
          !isFcCardFamily(family.familyKey) &&
          !isComposedFamily(family.familyKey),
      );
      if (!retrieves) continue;
      expect([scope, parsePictureSubject(text, source)?.realm]).toEqual([
        scope,
        'in-game',
      ]);
    }
    const source = `${BASE}/gta/KNOWLEDGE.md`;
    expect(
      parsePictureSubject(readFileSync(resolve(ROOT, source), 'utf8'), source),
    ).toEqual(
      expect.objectContaining({ realm: 'in-game', title: 'Grand Theft Auto' }),
    );
  });

  it('keeps unsupported slider angles paused without hiding a supported angle', () => {
    for (const [scope, familyKey] of [
      ['call-of-duty', 'gameplay-numbers'],
      ['fifa', 'igs-total'],
      // Scope close 2026-12-05: no sourced dataset; balance values change
      // every Season, so the model would answer from memory.
      ['marvel-rivals', 'gameplay-numbers'],
    ]) {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const families = parseFamilyBlock(
        readFileSync(resolve(ROOT, source), 'utf8'),
        source,
        { worldKey: 'video-games', scopeKey: scope },
      );
      const family = families.find((row) => row.familyKey === familyKey);
      if (scope === 'call-of-duty') {
        expect(family?.status).toBeUndefined();
        expect(
          family?.variants?.find((variant) => variant.key === 'ordinary-number')
            ?.status,
        ).toBeUndefined();
        expect(
          family?.variants?.find(
            (variant) => variant.key === 'reference-comparison',
          )?.status,
        ).toBe('paused');
      } else {
        expect(family?.status).toBe('paused');
      }
    }
  });

  it('allocates only the approved numeric angles with an explicit numeric slider', () => {
    const expected: Record<string, string[]> = {
      // rank-and-unlocks: the owner's bank family (2026-12-19).
      'call-of-duty': ['gameplay-numbers', 'rank-and-unlocks'],
      // collectible-counts: the owner's bank family (2026-12-12), one shared
      // slider, no templates.
      gta: ['gameplay-numbers', 'collectible-counts'],
      // remembered-numbers: the owner's bank family (2026-12-19).
      'god-of-war': ['gameplay-numbers', 'remembered-numbers'],
      // marvel-rivals and valorant gameplay-numbers are paused: no sourced
      // dataset (Scope closes 2026-12-05).
      minecraft: ['gameplay-numbers'],
    };

    for (const [scope, familyKeys] of Object.entries(expected)) {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const families = parseFamilyBlock(
        readFileSync(resolve(ROOT, source), 'utf8'),
        source,
        { worldKey: 'video-games', scopeKey: scope },
      );
      const result = allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: scope,
        mechanicKey: 'closest',
        count: 36,
        difficultyQuotas: { medium: 36 },
        catalog: {
          version: 1,
          worldKey: 'video-games',
          scopeKey: scope,
          families,
          digest: computeFamilyCatalogDigest(families),
          structuredSources: [source],
        },
        seed: `approved-angles-${scope}`,
      });
      // The D-134 types and open text families share مين أقرب; this holds the original numeric ones.
      const numericSlots = result.slots.filter(
        (slot) =>
          !CLOSEST_MODES_OPENED.has(`${scope}/${slot.familyKey}`) &&
          !VG_OPEN_FAMILIES.has(slot.familyKey!),
      );
      expect(numericSlots.length).toBeGreaterThan(2);

      expect(new Set(numericSlots.map((slot) => slot.familyKey))).toEqual(
        new Set(familyKeys),
      );
      if (familyKeys.length === 1) {
        // GTA and God of War run one template until Data verifies more
        // (sourced numbers: the other templates are paused).
        expect(
          new Set(numericSlots.slice(0, 3).map((slot) => slot.variantKey)).size,
        ).toBe(scope === 'god-of-war' ? 1 : 3);
      }
      for (const slot of numericSlots) {
        const family = families.find(
          (item) => item.familyKey === slot.familyKey,
        );
        expect(slot.closestSliderMode).toBe('numeric-range');
        // A bank family without templates: the entry is the template.
        if (!family?.variants?.length && family?.bank?.length) continue;
        const variant = family?.variants?.find(
          (item) => item.key === slot.variantKey,
        );
        expect(variant).toBeDefined();
        expect(variant?.status).not.toBe('paused');
        expect(slot.closestSliderMode).toBe('numeric-range');
        expect(slot.creativeAngle).toContain('TEMPLATE');
      }
    }
  });

  it('keeps runic-attacks out of the bomb until its names are sourced', () => {
    const source = `${BASE}/god-of-war/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'god-of-war' },
    );
    const runic = families.filter(
      (family) => family.familyKey === 'runic-attacks',
    );
    expect(() =>
      allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'god-of-war',
        mechanicKey: 'bomb',
        count: 6,
        difficultyQuotas: { medium: 6 },
        catalog: {
          version: 1,
          worldKey: 'video-games',
          scopeKey: 'god-of-war',
          families: runic,
          digest: computeFamilyCatalogDigest(runic),
          structuredSources: [source],
        },
      } as Parameters<typeof allocateCreativeSlots>[0]),
    ).toThrow(/NO_COMPATIBLE_FAMILIES_FOR_MECHANIC/);
  });

  it('draws God of War required-weapon from its sourced bank only', () => {
    // Batch 6b12fedb (2026-12-04) was refused 20/20: the obstacle → weapon
    // pairs came from the model's memory. Every pair is now a verified row of
    // content-sources/video-games/god-of-war/required-weapon.json, and the
    // options are the engine's, all from the same game.
    const source = `${BASE}/god-of-war/KNOWLEDGE.md`;
    const family = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'god-of-war' },
    ).find((candidate) => candidate.familyKey === 'required-weapon');
    const data = JSON.parse(
      readFileSync(
        resolve(
          ROOT,
          'content-sources/video-games/god-of-war/required-weapon.json',
        ),
        'utf8',
      ),
    ) as {
      rows: Array<{
        key: string;
        game: string;
        toolEn: string;
        confidence: string;
        sources: Array<{ url: string; quote: string }>;
      }>;
      distractorPools: Record<string, Array<{ toolEn: string }>>;
    };
    const rows = new Map(data.rows.map((row) => [row.key, row]));
    expect(family?.evidenceType).toBe('none');
    expect(family?.answerModes).toEqual(['multiple_choice']);
    expect(family?.bank?.length).toBe(14);
    expect(family?.capacity).toBe(family?.bank?.length);
    for (const entry of family?.bank ?? []) {
      const row = rows.get(entry.key);
      expect(row?.confidence).toBe('verified');
      expect(entry.options?.[0]).toBe(row?.toolEn);
      expect(entry.options).toHaveLength(4);
      expect(entry.reasons).toHaveLength(3);
      expect(entry.prompt).toContain(row!.game);
      const sameGame = new Set(
        (data.distractorPools[row!.game] ?? []).map((tool) => tool.toolEn),
      );
      for (const option of entry.options ?? []) {
        expect(sameGame.has(option)).toBe(true);
      }
      expect(entry.readings?.map((reading) => reading.quote)).toEqual(
        row?.sources.map((s) => s.quote),
      );
    }
  });

  it('keeps the sourced Runic Attack names beside the paused family', () => {
    const data = JSON.parse(
      readFileSync(
        resolve(
          ROOT,
          'content-sources/video-games/god-of-war/runic-attacks.json',
        ),
        'utf8',
      ),
    ) as {
      rows: Array<{
        game: string;
        kind: string;
        nameEn: string;
        weapon: string;
        sources: Array<{ url: string }>;
      }>;
    };
    const runic = (game: string) =>
      data.rows.filter(
        (row) => row.game === game && row.kind.startsWith('runic-'),
      );
    expect(runic('God of War (2018)')).toHaveLength(31);
    expect(runic('God of War Ragnarök')).toHaveLength(28);
    for (const row of data.rows) {
      expect(row.nameEn).toBeTruthy();
      expect(row.weapon).toBeTruthy();
      expect(row.sources.length).toBeGreaterThan(0);
      for (const s of row.sources) expect(s.url).toMatch(/^https:\/\//);
    }
  });

  it('keeps resident-evil/missing-symbol a text question over sourced real puzzles', () => {
    const source = `${BASE}/resident-evil/KNOWLEDGE.md`;
    const family = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'resident-evil' },
    ).find((f) => f.familyKey === 'missing-symbol');
    const data = JSON.parse(
      readFileSync(
        resolve(
          ROOT,
          'content-sources/video-games/resident-evil/symbol-puzzles.json',
        ),
        'utf8',
      ),
    ) as {
      rows: {
        answer: string;
        distractors: string[];
        confidence: string;
        screen: { verdict: string };
        sources: { url: string }[];
      }[];
    };
    // Staging 6b133b1d invented 20 abstract puzzles from no RE game, so every
    // question now comes from the bank. Opened 2026-12-12 without a picture: a
    // bank entry cannot pin one, and search fails on this kind of shot.
    // Paused in the owner's review of every family (2026-12-26); the bank stays.
    expect(family?.status).toBe('paused');
    expect(family?.pausedReason).toContain('2026-12-26');
    expect(family?.modality).toBe('text');
    expect(family?.evidenceType).toBe('none');
    expect(family?.imageAcquisition).toBeUndefined();
    expect(family?.pausedFor).toEqual(['bomb', 'marhala']);
    const bank = family?.bank ?? [];
    const banked = data.rows.filter((row) => row.screen.verdict === 'bank');
    expect(bank).toHaveLength(banked.length);
    expect(family?.capacity).toBe(bank.length);
    for (const row of banked) {
      // Only puzzles two sources agree on reach the bank.
      expect(row.confidence).toBe('verified');
      expect(row.sources.length).toBeGreaterThanOrEqual(2);
      const entry = bank.find((e) => e.options?.[0] === row.answer);
      expect(entry).toBeDefined();
      // Four options, every wrong one a piece the game itself offers, as
      // Data recorded them.
      expect(entry?.options).toHaveLength(4);
      for (const option of entry?.options?.slice(1) ?? [])
        expect(row.distractors).toContain(option);
      expect(entry?.readings?.length).toBeGreaterThanOrEqual(2);
      // The question never names its answer.
      expect(entry?.prompt).not.toContain(row.answer);
    }
  });

  it('draws resident-evil read-your-opponent from its two banks, crests and Lord domains spread', () => {
    const source = `${BASE}/resident-evil/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'resident-evil' },
    );
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'resident-evil',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    for (let run = 0; run < 25; run += 1) {
      const { slots } = allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'resident-evil',
        mechanicKey: 'read-your-opponent',
        count: 7,
        difficultyQuotas: { medium: 7 },
        catalog,
        seed: `re-ryo-${run}`,
      });
      for (const slot of slots) {
        expect([
          'missing-symbol',
          'where-it-happens',
          'vg-gameplay-mechanics-open',
          'vg-story-and-lore-open',
          'vg-which-one-open',
          'vg-myth-or-fact-open',
        ]).toContain(slot.familyKey);
      }
      // Every slot of both families is a bank entry: nothing is invented.
      const { plans, unplanned } = planFamilyBank({
        families,
        slots,
        seed: `re-ryo-bank-${run}`,
      });
      expect(unplanned).toEqual([]);
      expect(plans.size).toBe(
        slots.filter((s) => !VG_OPEN_FAMILIES.has(s.familyKey!)).length,
      );
      const lead = (prefix: string) =>
        [...plans.values()].filter((plan) =>
          plan.entry.subject?.[0].startsWith(prefix),
        ).length;
      // The five crest rows share two leading subjects (flask, ball); the
      // four Village Lord domains share one; Rockfort's two rows share one.
      expect(lead('Village Lord f') + lead('Village Lord b')).toBeLessThanOrEqual(2);
      expect(lead('Village Lord domain')).toBeLessThanOrEqual(1);
      expect(lead('Rockfort')).toBeLessThanOrEqual(1);
    }
  });

  it('opens resident-evil/where-it-happens as a text question over sourced locations', () => {
    const source = `${BASE}/resident-evil/KNOWLEDGE.md`;
    const family = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'resident-evil' },
    ).find((f) => f.familyKey === 'where-it-happens')!;
    const data = JSON.parse(
      readFileSync(
        resolve(
          ROOT,
          'content-sources/video-games/resident-evil/locations.json',
        ),
        'utf8',
      ),
    ) as {
      rows: {
        key: string;
        location: string;
        entry: string;
        verdict: string;
        versionOnly: boolean;
      }[];
    };
    expect(family.status).toBe('active');
    expect(family.pausedReason).toBeUndefined();
    expect(family.modality).toBe('text');
    expect(family.evidenceType).toBe('none');
    expect(family.imageAcquisition).toBeUndefined();
    expect(family.answerModes).toEqual(['multiple_choice']);
    expect(family.pausedFor).toEqual(['bomb', 'marhala']);
    const bank = family.bank ?? [];
    // Honest capacity: one question per banked location.
    expect(family.capacity).toBe(bank.length);
    expect(bank.length).toBeGreaterThanOrEqual(18);
    // The Scope's mainline games (SCOPE.md); an original and its remake are
    // one entry. Requiem joined the Scope by owner decision, 2026-12-12.
    const ENTRIES = [
      'Resident Evil (1996)',
      'Resident Evil 0',
      'Resident Evil 2',
      'Resident Evil 3',
      'Resident Evil – Code: Veronica',
      'Resident Evil 4',
      'Resident Evil 5',
      'Resident Evil 6',
      'Resident Evil 7: Biohazard',
      'Resident Evil Village',
      'Resident Evil Requiem',
    ];
    const answers = new Set<string>();
    for (const entry of bank) {
      const row = data.rows.find((r) => r.key === entry.key)!;
      expect(row).toBeDefined();
      expect(row.verdict).toBe('verified');
      expect(row.versionOnly).toBe(false);
      expect(entry.options?.[0]).toBe(row.entry);
      expect(entry.options).toHaveLength(4);
      expect(entry.reasons).toHaveLength(3);
      for (const option of entry.options!) expect(ENTRIES).toContain(option);
      expect(entry.prompt).toBe(`${row.location} في أي جزء؟`);
      // No question names its answer.
      const distinctive = row.entry
        .replace('Resident Evil', '')
        .replace(/[–:()]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length > 2);
      for (const word of distinctive)
        expect(entry.prompt!.toLowerCase()).not.toContain(word.toLowerCase());
      expect(entry.readings?.length).toBe(2);
      answers.add(row.entry);
    }
    // Spread across the series, not one game's map.
    expect(answers.size).toBeGreaterThanOrEqual(9);
    // Requiem's three verified places are banked, and it is a wrong option
    // where its American, modern setting tempts.
    expect(
      bank
        .filter((entry) => entry.options![0] === 'Resident Evil Requiem')
        .map((entry) => entry.key),
    ).toEqual([
      'wrenwood-hotel',
      'rhodes-hill-chronic-care-center',
      'ark-laboratory',
    ]);
    expect(
      bank
        .filter((entry) =>
          entry.options!.slice(1).includes('Resident Evil Requiem'),
        )
        .map((entry) => entry.key),
    ).toEqual(['tall-oaks', 'baker-estate']);
  });

  it('opens Valorant wrong-role and ability-owner over the sourced agent data', () => {
    // Opened 2026-12-12 (LOCKED_CHALLENGES_DESIGN.md §2): Valorant had no
    // اقرأ خصمك family. Every question and option is a bank entry checked
    // against content-sources/video-games/valorant/agents.json (official agent
    // pages + game files, release-13.11), so no role or ability name comes from
    // the model's memory (Patch 11.10 swapped Harbor's Cascade for Storm Surge).
    const source = `${BASE}/valorant/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'valorant' },
    );
    const data = JSON.parse(
      readFileSync(
        resolve(ROOT, 'content-sources/video-games/valorant/agents.json'),
        'utf8',
      ),
    ) as {
      patch: { branch: string };
      rows: Array<{
        agent: string;
        role: string;
        abilities: Array<{ slot: string; name: string }>;
        confidence: string;
      }>;
    };
    expect(data.patch.branch).toBe('release-13.11');
    expect(data.rows).toHaveLength(30);
    const fold = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const role = new Map(data.rows.map((row) => [row.agent, row.role]));
    // Non-ultimate, non-passive abilities, by folded name → owner.
    const owner = new Map<string, string>();
    for (const row of data.rows) {
      expect(row.confidence).toBe('verified');
      for (const ability of row.abilities) {
        if (['C', 'Q', 'E'].includes(ability.slot))
          owner.set(fold(ability.name), row.agent);
      }
    }
    const agentOf = (ability: string) => owner.get(fold(ability));
    const roles = ['Duelist', 'Initiator', 'Controller', 'Sentinel'];
    const excluded = ['tailwind', 'updraft'];

    const byKey = new Map(families.map((family) => [family.familyKey, family]));
    for (const key of ['wrong-role', 'ability-owner']) {
      const family = byKey.get(key)!;
      expect(family.status).toBe('active');
      expect(family.pausedReason).toBeUndefined();
      expect(family.modality).toBe('text');
      expect(family.evidenceType).toBe('none');
      expect(family.imageAcquisition).toBeUndefined();
      expect(family.answerModes).toEqual(['multiple_choice']);
      expect(family.mechanicFit?.['read-your-opponent']).toBe('EXCELLENT');
      for (const other of ['marhala', 'bomb', 'closest']) {
        expect(family.mechanicFit?.[other]).toBe('DO_NOT_FORCE');
      }
      expect(family.capacity).toBe(family.bank?.length);
      for (const entry of family.bank ?? []) {
        expect(entry.options).toHaveLength(4);
        expect(entry.reasons).toHaveLength(3);
        expect(entry.prompt).toBeTruthy();
        // The question never names its answer.
        expect(fold(entry.prompt!)).not.toContain(fold(entry.options![0]));
        for (const reading of entry.readings ?? []) {
          expect(reading.url).toMatch(/^https:\/\//);
        }
      }
    }

    const wrongRole = byKey.get('wrong-role')!.bank!;
    expect(wrongRole).toHaveLength(20);
    for (const entry of wrongRole) {
      const [answer, ...three] = entry.options!;
      const threeRoles = new Set(three.map((agent) => role.get(agent)));
      expect(threeRoles.size).toBe(1);
      const [shared] = [...threeRoles];
      expect(roles).toContain(shared);
      expect(roles).toContain(role.get(answer));
      expect(role.get(answer)).not.toBe(shared);
      expect(entry.prompt).toBe(
        entry.variant === 'odd-one-out'
          ? `مين فيهم مو ${shared}؟`
          : `مين فيهم ${role.get(answer)}؟`,
      );
    }
    expect(wrongRole.filter((e) => e.variant === 'odd-one-out')).toHaveLength(10);

    const abilityOwner = byKey.get('ability-owner')!.bank!;
    expect(abilityOwner).toHaveLength(38);
    const askedAbilities = new Set<string>();
    for (const entry of abilityOwner) {
      if (entry.variant === 'ability-name') {
        const ability = entry.prompt!.replace(/ لأي عميل؟$/, '');
        const [answer, ...three] = entry.options!;
        // A basic or signature ability (no ultimate, no passive), of the
        // answer, with three agents of the same role.
        expect(agentOf(ability)).toBe(answer);
        expect(excluded).not.toContain(fold(ability));
        expect(askedAbilities.has(fold(ability))).toBe(false);
        askedAbilities.add(fold(ability));
        for (const agent of three) {
          expect(role.get(agent)).toBe(role.get(answer));
        }
        expect(new Set(entry.options).size).toBe(4);
        for (const agent of role.keys()) {
          expect(fold(ability)).not.toContain(fold(agent));
        }
      } else {
        expect(entry.variant).toBe('odd-ability');
        const agent = entry.prompt!.replace(/^أي قدرة مو حق (.+)؟$/, '$1');
        const [intruder, ...own] = entry.options!;
        expect(own.map(agentOf)).toEqual([agent, agent, agent]);
        const other = agentOf(intruder);
        expect(other).toBeDefined();
        expect(other).not.toBe(agent);
        expect(role.get(other!)).toBe(role.get(agent));
        for (const ability of entry.options!) {
          expect(excluded).not.toContain(fold(ability));
        }
      }
    }
    expect(abilityOwner.filter((e) => e.variant === 'odd-ability')).toHaveLength(9);

    // اقرأ خصمك draws only these two text families, every slot from the bank.
    const { slots } = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'valorant',
      mechanicKey: 'read-your-opponent',
      count: 20,
      difficultyQuotas: { medium: 20 },
      catalog: {
        version: 1,
        worldKey: 'video-games',
        scopeKey: 'valorant',
        families,
        digest: computeFamilyCatalogDigest(families),
        structuredSources: [source],
      },
      seed: 'val-ryo',
    });
    expect(slots).toHaveLength(20);
    for (const slot of slots) {
      expect([
        'wrong-role',
        'ability-owner',
        'vg-gameplay-mechanics-open',
        'vg-story-and-lore-open',
        'vg-which-one-open',
        'vg-myth-or-fact-open',
      ]).toContain(slot.familyKey);
    }
    const { plans, unplanned } = planFamilyBank({
      families,
      slots,
      seed: 'val-ryo-bank',
    });
    expect(unplanned).toEqual([]);
    expect(plans.size).toBe(
      slots.filter((s) => !VG_OPEN_FAMILIES.has(s.familyKey!)).length,
    );
  });

  describe('read-your-opponent second homes in GTA and Call of Duty (D-114, 2026-12-12)', () => {
    const load = (scope: string) => {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const families = parseFamilyBlock(
        readFileSync(resolve(ROOT, source), 'utf8'),
        source,
        { worldKey: 'video-games', scopeKey: scope },
      );
      return {
        version: 1 as const,
        worldKey: 'video-games',
        scopeKey: scope,
        families,
        digest: computeFamilyCatalogDigest(families),
        structuredSources: [source],
      };
    };
    const HOMES = [
      {
        scope: 'gta',
        familyKey: 'mission-memory',
        live: 'marhala',
        liveVariant: 'mission-shot',
        textVariant: 'mission-giver',
        paused: ['bomb'],
      },
      {
        scope: 'call-of-duty',
        familyKey: 'killstreak-recognition',
        live: 'bomb',
        liveVariant: 'streak-picture',
        textVariant: 'kill-cost',
        paused: ['marhala'],
      },
    ] as const;
    // GTA's picture home (المرحلة) was paused by the owner on 2026-12-12; its
    // text home stays, checked below with the other.
    const LIVE_HOMES = HOMES.filter((home) => home.scope !== 'gta');

    it('gta/mission-memory keeps its text home after المرحلة was paused (2026-12-12)', () => {
      const catalog = load('gta');
      const family = catalog.families.find(
        (f) => f.familyKey === 'mission-memory',
      )!;
      expect(family.status).toBe('active');
      expect(family.pausedFor).toEqual(['bomb', 'marhala']);
      expect(family.pausedReason).toContain('2026-12-12');
      expect(family.variants!.map((v) => v.key)).toEqual([
        'mission-shot',
        'mission-giver',
      ]);
      for (const seed of ['a', 'b', 'c', 'd', 'e']) {
        const { slots } = allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: 'gta',
          mechanicKey: 'marhala',
          count: 8,
          difficultyQuotas: { medium: 8 },
          catalog,
          seed: `gta-marhala-${seed}`,
        });
        expect(slots.some((slot) => slot.familyKey === 'mission-memory')).toBe(
          false,
        );
      }
    });

    it.each(LIVE_HOMES)(
      '$scope/$familyKey keeps its live picture angle and adds a text template',
      ({ scope, familyKey, live, liveVariant, textVariant, paused }) => {
        const family = load(scope).families.find(
          (f) => f.familyKey === familyKey,
        )!;
        expect(family.status).toBe('active');
        expect(family.pausedReason).toBeUndefined();
        // The family's own picture contract is the live angle's, unchanged.
        expect(family.modality).toBe('image');
        expect(family.evidenceType).toBe('image');
        expect(family.imageAcquisition).toBe('retrieve');
        expect(family.mechanicFit?.[live]).toBe('EXCELLENT');
        expect(family.mechanicFit?.['read-your-opponent']).toBe('EXCELLENT');
        expect(family.pausedFor).toEqual(paused);
        expect(family.answerModes).toEqual(['match', 'multiple_choice']);
        const [picture, text] = family.variants!;
        expect(picture).toMatchObject({
          key: liveVariant,
          pausedFor: ['read-your-opponent'],
        });
        expect(picture.evidenceType).toBeUndefined();
        expect(picture.imageAcquisition).toBeUndefined();
        expect(text).toMatchObject({ key: textVariant, evidenceType: 'none' });
        expect(text.pausedFor).toContain(live);
        // Each home is capped by its own template, on its own challenge's
        // approvals (familyApprovedCount).
        expect(family.capacity).toBeUndefined();
        expect(text.capacity).toBe(family.bank!.length);
        // Had no templates, so it was uncapped; the per-template default (6)
        // would close it early.
        expect(picture.capacity).toBe(60);
        for (const entry of family.bank!) {
          expect(entry.variant).toBe(textVariant);
          expect(entry.options).toHaveLength(4);
          expect(entry.reasons).toHaveLength(3);
          expect(entry.readings!.length).toBeGreaterThanOrEqual(2);
          // No question names its answer.
          expect(entry.prompt!.toLowerCase()).not.toContain(
            entry.options![0].toLowerCase(),
          );
        }
      },
    );

    it.each(LIVE_HOMES)(
      '$scope $live still draws $familyKey as a picture, untouched by the bank',
      ({ scope, familyKey, live, liveVariant }) => {
        const catalog = load(scope);
        for (const seed of ['a', 'b', 'c', 'd', 'e']) {
          // 40 live approvals (past the per-template default of 6) and 50 text
          // ones (past the bank): the live angle is still drawn.
          const { slots } = allocateCreativeSlots({
            worldKey: 'video-games',
            scopeKey: scope,
            mechanicKey: live,
            count: 12,
            difficultyQuotas: { medium: 12 },
            catalog,
            coverage: {
              worldKey: 'video-games',
              scopeKey: scope,
              totals: { humanApproved: 90, operationalApproved: 90 },
              families: {
                [familyKey]: {
                  humanApprovedCount: 90,
                  byMechanic: {
                    [live]: { humanApprovedCount: 40 },
                    'read-your-opponent': { humanApprovedCount: 50 },
                  },
                },
              },
            } as never,
            seed: `${scope}-${live}-${seed}`,
          });
          const ours = slots.filter((slot) => slot.familyKey === familyKey);
          expect(ours.length).toBeGreaterThan(0);
          for (const slot of ours) {
            expect(slot.variantKey).toBe(liveVariant);
            expect(slot.evidenceType).toBe('image');
            expect(slot.imageAcquisition).toBe('retrieve');
          }
          const { plans, unplanned } = planFamilyBank({
            families: catalog.families,
            slots,
            seed,
          });
          expect(unplanned).toEqual([]);
          expect(plans.size).toBe(0);
        }
      },
    );

    it.each(HOMES)(
      '$scope read-your-opponent draws only the $textVariant bank, text-only',
      ({ scope, familyKey, textVariant }) => {
        const catalog = load(scope);
        const bank = catalog.families.find((f) => f.familyKey === familyKey)!
          .bank!;
        const count = Math.min(7, bank.length);
        const { slots } = allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: scope,
          mechanicKey: 'read-your-opponent',
          count,
          difficultyQuotas: { medium: count },
          catalog,
          seed: `${scope}-ryo`,
        });
        // Call of Duty's specialist-kit and zombies-lab (owner, 2026-12-19)
        // share the challenge; both are text from a bank too.
        const ours = slots.filter((slot) => slot.familyKey === familyKey);
        expect(ours.length).toBeGreaterThan(0);
        for (const slot of slots) {
          if (slot.familyKey !== familyKey && !VG_OPEN_FAMILIES.has(slot.familyKey!))
            expect([
              'call-of-duty/specialist-kit',
              'call-of-duty/zombies-lab',
            ]).toContain(`${scope}/${slot.familyKey}`);
          else if (slot.familyKey === familyKey)
            expect(slot.variantKey).toBe(textVariant);
          expect(slot.evidenceType).toBe('none');
          expect(slot.imageAcquisition).toBeUndefined();
        }
        const { plans, unplanned } = planFamilyBank({
          families: catalog.families,
          slots,
          seed: `${scope}-ryo`,
        });
        expect(unplanned).toEqual([]);
        expect(plans.size).toBe(
          slots.filter((s) => !VG_OPEN_FAMILIES.has(s.familyKey!)).length,
        );
        // One question per game or entry while another is left.
        const firsts = [...plans.values()]
          .filter((plan) => bank.includes(plan.entry))
          .map((plan) => plan.entry.subject![0]);
        expect(firsts).toHaveLength(ours.length);
        const kinds = new Set(bank.map((entry) => entry.subject![0])).size;
        expect(new Set(firsts).size).toBe(Math.min(ours.length, kinds));
      },
    );

    it('builds the GTA bank from verified two-source rows, options from the same game', () => {
      const data = JSON.parse(
        readFileSync(
          resolve(ROOT, 'content-sources/video-games/gta/mission-givers.json'),
          'utf8',
        ),
      ) as {
        distractorPools: Record<string, { name: string }[]>;
        rows: {
          key: string;
          game: string;
          giver: string;
          confidence: string;
          bank?: boolean;
        }[];
      };
      const bank = load('gta').families.find(
        (f) => f.familyKey === 'mission-memory',
      )!.bank!;
      const verified = data.rows.filter(
        (row) => row.confidence === 'verified' && row.bank,
      );
      expect(bank.map((entry) => entry.key)).toEqual(
        verified.map((row) => row.key),
      );
      for (const entry of bank) {
        const row = verified.find((r) => r.key === entry.key)!;
        expect(entry.options![0]).toBe(row.giver);
        const pool = new Set(
          (data.distractorPools[row.game] ?? []).map((giver) => giver.name),
        );
        for (const option of entry.options!) expect(pool).toContain(option);
      }
    });

    it('builds the COD bank from verified kill costs, no second option at the same cost', () => {
      const data = JSON.parse(
        readFileSync(
          resolve(
            ROOT,
            'content-sources/video-games/call-of-duty/killstreak-costs.json',
          ),
          'utf8',
        ),
      ) as {
        streaks: {
          entry: string;
          name: string;
          kills: number;
          confidence: string;
          stable: boolean;
          inGameName?: string;
        }[];
        questions: { key: string; bank: boolean }[];
      };
      const bank = load('call-of-duty').families.find(
        (f) => f.familyKey === 'killstreak-recognition',
      )!.bank!;
      expect(bank.length).toBeGreaterThan(0);
      // Never the same question text twice with different answers (D-007).
      expect(new Set(bank.map((entry) => entry.prompt)).size).toBe(
        bank.length,
      );
      // The banked rows of the dataset, in its order (owner, 2026-12-12: the
      // 8 reversed twins and the MW2 Tactical Nuke joined the 17).
      expect(bank.map((entry) => entry.key)).toEqual(
        data.questions.filter((q) => q.bank).map((q) => q.key),
      );
      const reversed = bank.filter((entry) => /^\d+$/.test(entry.options![0]));
      expect(reversed).toHaveLength(8);
      expect(bank.map((entry) => entry.key)).toContain('mw2-tactical-nuke-25');
      for (const entry of reversed) {
        // «كم قتلة يبي الـ<Killstreak> في «…»؟»: the streak is named, the
        // options are kill counts, every one a real cost in the same entry.
        const [game, name] = entry.subject!;
        const streak = data.streaks.find(
          (s) => s.entry === game && s.name === name,
        )!;
        expect(streak.confidence).toBe('verified');
        expect(streak.stable).toBe(true);
        expect(entry.prompt).toBe(`كم قتلة يبي الـ${name} في «${game}»؟`);
        expect(entry.options![0]).toBe(String(streak.kills));
        const costs = new Set(
          data.streaks
            .filter((s) => s.entry === game)
            .map((s) => String(s.kills)),
        );
        for (const option of entry.options!) expect(costs).toContain(option);
        expect(new Set(entry.options).size).toBe(4);
      }
      for (const entry of bank.filter((e) => !reversed.includes(e))) {
        const [game] = entry.subject!;
        const cost = (name: string) =>
          data.streaks.find((s) => s.entry === game && s.name === name)!;
        const answer = cost(entry.options![0]);
        expect(answer.confidence).toBe('verified');
        expect(answer.stable).toBe(true);
        expect(entry.prompt).toContain(game);
        expect(entry.prompt).toContain(
          `${answer.kills} ${answer.kills <= 10 ? 'قتلات' : 'قتلة'} في`,
        );
        expect(entry.prompt).toMatch(/^أي Killstreak يبي \d+ .+ في «.+»؟$/);
        for (const option of entry.options!.slice(1)) {
          expect(cost(option).kills).not.toBe(answer.kills);
        }
      }
      // Names as the games' own string tables write them (2026-12-12).
      const named = (entry: string, name: string) =>
        data.streaks.find((s) => s.entry === entry && s.name === name)
          ?.inGameName;
      expect(named('Modern Warfare 2 (2009)', 'AC130')).toBe('AC130');
      expect(named('Black Ops (2010)', 'Blackbird')).toBe('Blackbird');
    });
  });

  it('opens the three FC families Gate 1 approved, one home each (D-114)', () => {
    const source = `${BASE}/fifa/KNOWLEDGE.md`;
    const text = readFileSync(resolve(ROOT, source), 'utf8');
    const families = parseFamilyBlock(text, source, {
      worldKey: 'video-games',
      scopeKey: 'fifa',
    });
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'fifa',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    const homes: Record<string, { family: string; variants: string[] }> = {
      marhala: { family: 'masked-player-card', variants: ['card-profile'] },
      'read-your-opponent': {
        family: 'card-secrets',
        variants: ['hidden-playstyle', 'hidden-stars', 'hidden-position'],
      },
      closest: {
        family: 'card-ratings',
        variants: ['hidden-stat', 'between-cards'],
      },
    };
    for (const [mechanicKey, home] of Object.entries(homes)) {
      const result = allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'fifa',
        mechanicKey,
        count: 24,
        difficultyQuotas: { medium: 24 },
        catalog,
        seed: `fc-gate-1-${mechanicKey}`,
      });
      // مين أقرب also draws the D-134 types, and each challenge the owner's
      // text bank of 2026-12-19; the FC home stays one family.
      const homeSlots = result.slots.filter(
        (slot) =>
          !CLOSEST_MODES_OPENED.has(`fifa/${slot.familyKey}`) &&
          !RETRIEVE_OPENED.has(`fifa/${slot.familyKey}`) &&
          !FIFA_TEXT_BANKS.has(slot.familyKey) &&
          !VG_OPEN_FAMILIES.has(slot.familyKey!),
      );
      expect(new Set(homeSlots.map((slot) => slot.familyKey))).toEqual(
        new Set([home.family]),
      );
      expect(new Set(homeSlots.map((slot) => slot.variantKey))).toEqual(
        new Set(home.variants),
      );
    }
    // The approved Bomb share (D-114), open since the FC27 Golds (D-119).
    const bomb = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'fifa',
      mechanicKey: 'bomb',
      count: 3,
      difficultyQuotas: { medium: 3 },
      catalog,
      seed: 'fc-gate-1-bomb',
    });
    // Three slots, five open families: which three is the allocator's to say.
    const open = [
      'masked-player-card',
      'vg-clue-card-open',
      'card-edition-quick',
      'event-card-player',
      'event-card-name-quick',
    ];
    const drawn = new Set(bomb.slots.map((slot) => slot.familyKey!));
    expect(drawn.size).toBe(3);
    expect(open).toEqual(expect.arrayContaining([...drawn]));
    expect(drawn).toContain('masked-player-card');
    for (const slot of bomb.slots.filter(
      (s) => s.familyKey === 'masked-player-card',
    )) {
      expect(slot.variantKey).toBe('walkout');
      expect(slot.variantPrompt).toBe('مين هذا اللاعب؟');
    }
    const masked = families.find((f) => f.familyKey === 'masked-player-card');
    expect(masked?.mechanicAngles?.bomb).toBeTruthy();
    expect(
      masked?.variants?.find((variant) => variant.key === 'walkout')?.pausedFor,
    ).toEqual(['marhala']);
    // Each card is its own question: the cap is the cards an angle can use
    // (production deck, 2026-12-06), not six per template. Production job
    // 6b15711f… stopped at 11 approved masked-player-card items.
    const capacities = {
      'masked-player-card': 300,
      'card-secrets': 340,
      'card-ratings': 370,
    };
    for (const [key, capacity] of Object.entries(capacities))
      expect(families.find((f) => f.familyKey === key)?.capacity).toBe(
        capacity,
      );
    const afterEleven = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'fifa',
      mechanicKey: 'bomb',
      count: 20,
      difficultyQuotas: { medium: 20 },
      catalog,
      seed: 'fc-capacity-bomb',
      coverage: {
        worldKey: 'video-games',
        scopeKey: 'fifa',
        totals: { humanApproved: 11, operationalApproved: 11 },
        families: {
          'masked-player-card': { humanApprovedCount: 11 },
        },
      },
    } as unknown as Parameters<typeof allocateCreativeSlots>[0]);
    expect(afterEleven.slots).toHaveLength(20);
    // Not approved: kept, not generated, and never paused for rights.
    for (const key of ['same-player-two-cards', 'igs-total']) {
      expect(families.find((f) => f.familyKey === key)?.status).toBe('paused');
    }
    for (const family of families) {
      expect(family.pausedReason ?? '').not.toMatch(/حقوق|مرخّص|licen/i);
    }
  });
  it('opens Overwatch read-your-opponent as two text families over sourced banks', () => {
    // Owner, 2026-12-12: build the banks and open both families. Every option
    // comes from content-sources/video-games/overwatch (Blizzard's hero pages
    // and the Overwatch Wiki, Season 6), never from the model's memory.
    const source = `${BASE}/overwatch/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'overwatch' },
    );
    const read = <T>(file: string) =>
      JSON.parse(
        readFileSync(
          resolve(ROOT, `content-sources/video-games/overwatch/${file}`),
          'utf8',
        ),
      ) as { rows: T[] };
    const roles = new Map(
      read<{ hero: string; role: string; verdict: string; bankable: boolean }>(
        'hero-roles.json',
      ).rows.map((row) => [row.hero, row]),
    );
    const abilities = read<{
      hero: string;
      ability: string;
      verdict: string;
      sharedWith?: string[];
    }>('hero-abilities.json').rows;
    const ownersOf = (ability: string) =>
      abilities.filter((row) => row.ability === ability);

    const wrongRole = families.find((f) => f.familyKey === 'wrong-role')!;
    const oddAbility = families.find((f) => f.familyKey === 'odd-ability')!;
    for (const family of [wrongRole, oddAbility]) {
      expect(family.status).toBe('active');
      expect(family.pausedReason).toBeUndefined();
      expect(family.modality).toBe('text');
      expect(family.evidenceType).toBe('none');
      expect(family.imageAcquisition).toBeUndefined();
      expect(family.answerModes).toEqual(['multiple_choice']);
      expect(family.capacity).toBe(family.bank?.length);
      for (const entry of family.bank ?? []) {
        expect(entry.options).toHaveLength(4);
        expect(entry.reasons).toHaveLength(3);
        expect(entry.readings?.length).toBeGreaterThan(0);
        // No question names its answer.
        expect(entry.prompt).not.toContain(entry.options![0]);
      }
    }
    expect(wrongRole.bank).toHaveLength(20);
    expect(oddAbility.bank).toHaveLength(30);

    // wrong-role: three heroes share a verified role, the answer does not,
    // and no hero whose role changed (or is unsettled) is ever an option.
    for (const entry of wrongRole.bank ?? []) {
      const [answer, ...others] = entry.options!.map((hero) =>
        roles.get(hero)!,
      );
      for (const row of [answer, ...others]) {
        expect(row.verdict).toBe('verified');
        expect(row.bankable).toBe(true);
      }
      expect(new Set(others.map((row) => row.role)).size).toBe(1);
      expect(answer.role).not.toBe(others[0].role);
      expect(entry.prompt).toBe(
        entry.variant === 'odd-one-out'
          ? `مين فيهم مو ${others[0].role}؟`
          : `مين فيهم ${answer.role}؟`,
      );
    }
    for (const hero of ['Doomfist', 'Symmetra', 'Sombra', 'Hudson'])
      expect(roles.get(hero)?.bankable).toBe(false);

    // odd-ability: three verified abilities of the named hero, one verified
    // ability of exactly one other hero; no name two heroes share.
    for (const entry of oddAbility.bank ?? []) {
      expect(entry.variant).toBe('ability-names');
      const hero = entry.prompt!.match(/^أي قدرة مو حق (.+)؟$/)![1];
      const [intruder, ...own] = entry.options!;
      for (const ability of own) {
        const owners = ownersOf(ability);
        expect(owners.map((row) => row.hero)).toEqual([hero]);
        expect(owners[0].verdict).toBe('verified');
        expect(owners[0].sharedWith).toBeUndefined();
      }
      const owners = ownersOf(intruder);
      expect(owners).toHaveLength(1);
      expect(owners[0].hero).not.toBe(hero);
      expect(owners[0].verdict).toBe('verified');
      expect(owners[0].sharedWith).toBeUndefined();
    }
    // A reveal confirms all four names of its question, so no name sits in
    // two questions: one would give the other away in the same match.
    const names = (oddAbility.bank ?? []).flatMap((entry) => entry.options!);
    expect(new Set(names).size).toBe(names.length);
    // The icon template stays paused; only the text one is drawn.
    const icons = oddAbility.variants?.find((v) => v.key === 'ability-icons');
    expect(icons?.status).toBe('paused');
    expect(icons?.evidenceType).toBe('image');
    expect(
      oddAbility.variants?.find((v) => v.key === 'ability-names')?.status,
    ).toBeUndefined();

    // اقرأ خصمك draws only these two, from the bank, and no other challenge
    // draws them.
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'overwatch',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    const { slots } = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'overwatch',
      mechanicKey: 'read-your-opponent',
      count: 20,
      difficultyQuotas: { medium: 20 },
      catalog,
      seed: 'ow-ryo',
    });
    expect(
      new Set(
        slots
          .map((slot) => slot.familyKey)
          .filter((k) => !VG_OPEN_FAMILIES.has(k!)),
      ),
    ).toEqual(new Set(['odd-ability', 'wrong-role']));
    for (const slot of slots.filter((s) => s.familyKey === 'odd-ability'))
      expect(slot.variantKey).toBe('ability-names');
    const { plans, unplanned } = planFamilyBank({
      families,
      slots,
      seed: 'ow-ryo',
    });
    expect(unplanned).toEqual([]);
    expect(plans.size).toBe(
      slots.filter((s) => !VG_OPEN_FAMILIES.has(s.familyKey!)).length,
    );
    for (const mechanicKey of ['marhala', 'bomb', 'closest']) {
      const drawn = allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'overwatch',
        mechanicKey,
        count: 12,
        difficultyQuotas: { medium: 12 },
        catalog,
        seed: `ow-${mechanicKey}`,
      }).slots.map((slot) => slot.familyKey);
      expect(drawn).not.toContain('odd-ability');
      expect(drawn).not.toContain('wrong-role');
    }
  });

  it('opens the Resident Evil Bomb to the picture-file families only', () => {
    const load = (scope: string) => {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const families = parseFamilyBlock(
        readFileSync(resolve(ROOT, source), 'utf8'),
        source,
        { worldKey: 'video-games', scopeKey: scope },
      );
      return {
        version: 1 as const,
        worldKey: 'video-games',
        scopeKey: scope,
        families,
        digest: computeFamilyCatalogDigest(families),
        structuredSources: [source],
      };
    };
    const draw = (scope: string, mechanicKey: string) =>
      allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: scope,
        mechanicKey,
        count: 6,
        difficultyQuotas: { medium: 6 },
        catalog: load(scope),
        seed: `locked-${scope}-${mechanicKey}`,
      });
    // Resident Evil's القنبلة opened 2026-12-18 (owner): only the three
    // families whose pictures come from the owner's picture file are drawn.
    const reBomb = draw('resident-evil', 'bomb').slots;
    expect(reBomb).toHaveLength(6);
    for (const slot of reBomb) {
      expect([
        'inventory-items',
        'character-picture',
        'which-entry',
        'vg-clue-card-open',
      ]).toContain(slot.familyKey);
    }
    // God of War's المرحلة opened with YouTube sounds and hidden-boss ›
    // which-game (2026-12-12): see «opens god-of-war hidden-boss › which-game».
  });

  it('opens god-of-war hidden-boss › which-game for المرحلة over sourced bosses, the bomb draw unchanged', () => {
    const source = `${BASE}/god-of-war/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'god-of-war' },
    );
    const catalogOf = (list: typeof families) => ({
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'god-of-war',
      families: list,
      digest: computeFamilyCatalogDigest(list),
      structuredSources: [source],
    });
    const hiddenBoss = families.find((f) => f.familyKey === 'hidden-boss')!;
    const whichGame = hiddenBoss.variants!.find((v) => v.key === 'which-game')!;
    expect(hiddenBoss.status).toBe('active');
    expect(hiddenBoss.pausedFor).toEqual(['read-your-opponent']);
    expect(whichGame.status).toBeUndefined();
    expect(whichGame.pausedFor).toEqual(['bomb']);
    expect(whichGame.evidenceType).toBe('none');
    expect(
      hiddenBoss.variants!.find((v) => v.key === 'portrait')!.pausedFor,
    ).toEqual(['marhala']);

    // The family as it was before this second home opened: which-game
    // paused, no bank, المرحلة closed. Its bomb draw is the same, slot for
    // slot, and the bank plans none of its bomb slots.
    const before = families.map((f) =>
      f.familyKey !== 'hidden-boss'
        ? f
        : {
            ...f,
            answerModes: ['match'],
            pausedFor: ['marhala', 'read-your-opponent'],
            bank: undefined,
            variants: f.variants!.map((v) =>
              v.key === 'which-game'
                ? { ...v, status: 'paused' as const, capacity: undefined }
                : { ...v, pausedFor: undefined },
            ),
          },
    );
    const project = (slots: ReturnType<typeof allocateCreativeSlots>['slots']) =>
      slots.map((slot) => ({
        familyKey: slot.familyKey,
        variantKey: slot.variantKey,
        difficulty: slot.difficulty,
        mode: slot.mode,
        evidenceType: slot.evidenceType,
        imageAcquisition: slot.imageAcquisition,
        creativeAngle: slot.creativeAngle,
      }));
    for (let run = 0; run < 25; run += 1) {
      const bomb = (list: typeof families) =>
        allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: 'god-of-war',
          mechanicKey: 'bomb',
          count: 10,
          difficultyQuotas: { medium: 10 },
          catalog: catalogOf(list),
          seed: `gow-bomb-${run}`,
        }).slots;
      const now = bomb(families);
      expect(project(now)).toEqual(project(bomb(before)));
      expect(now.some((slot) => slot.familyKey === 'hidden-boss')).toBe(true);
      const plan = planFamilyBank({ families, slots: now, seed: `b-${run}` });
      expect(plan.unplanned).toEqual([]);
      expect(
        [...plan.plans.values()].some((p) => p.familyKey === 'hidden-boss'),
      ).toBe(false);
    }

    // المرحلة: every hidden-boss slot is which-game, text, and a bank entry.
    let drawnBosses = 0;
    for (let run = 0; run < 25; run += 1) {
      const { slots } = allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'god-of-war',
        mechanicKey: 'marhala',
        count: 7,
        difficultyQuotas: { medium: 7 },
        catalog: catalogOf(families),
        seed: `gow-marhala-${run}`,
      });
      const bossSlots = slots.filter((slot) => slot.familyKey === 'hidden-boss');
      for (const slot of slots)
        expect(['recognize-sound', 'hidden-boss']).toContain(slot.familyKey);
      for (const slot of bossSlots) {
        expect(slot.variantKey).toBe('which-game');
        expect(slot.evidenceType).toBe('none');
        expect(slot.imageAcquisition).toBeUndefined();
      }
      const { plans, unplanned } = planFamilyBank({
        families,
        slots,
        seed: `m-${run}`,
      });
      expect(unplanned).toEqual([]);
      const banked = [...plans.values()].filter(
        (p) => p.familyKey === 'hidden-boss',
      );
      expect(banked).toHaveLength(bossSlots.length);
      drawnBosses += bossSlots.length;
      // The three Furies share one subject: one per batch.
      expect(
        banked.filter((p) => p.entry.subject?.[0] === 'Furies').length,
      ).toBeLessThanOrEqual(1);
    }
    expect(drawnBosses).toBeGreaterThan(25);

    // The bank: sourced, Greek era only, never naming its answer.
    const data = JSON.parse(
      readFileSync(
        resolve(ROOT, 'content-sources/video-games/god-of-war/boss-fights.json'),
        'utf8',
      ),
    ) as {
      rows: { key: string; boss: string; game: string; verdict: string }[];
      dropped: { boss: string }[];
    };
    const GREEK = [
      'God of War (2005)',
      'God of War II',
      'God of War III',
      'God of War: Chains of Olympus',
      'God of War: Ghost of Sparta',
      'God of War: Ascension',
    ];
    const bank = hiddenBoss.bank ?? [];
    // Honest capacity: one question per banked boss, on the template only.
    expect(whichGame.capacity).toBe(bank.length);
    expect(hiddenBoss.capacity).toBeUndefined();
    expect(bank.length).toBeGreaterThanOrEqual(30);
    const dropped = new Set(data.dropped.map((d) => d.boss));
    const answers = new Set<string>();
    for (const entry of bank) {
      const row = data.rows.find((r) => r.key === entry.key)!;
      expect(row).toBeDefined();
      expect(row.verdict).toBe('verified');
      expect(dropped.has(row.boss)).toBe(false);
      expect(entry.variant).toBe('which-game');
      expect(entry.prompt).toBe(`قتال ${row.boss} في أي جزء؟`);
      expect(entry.options?.[0]).toBe(row.game);
      expect(entry.options).toHaveLength(4);
      expect(entry.reasons).toHaveLength(3);
      for (const option of entry.options!) expect(GREEK).toContain(option);
      for (const word of ['Olympus', 'Sparta', 'Ascension', 'Chains'])
        expect(entry.prompt).not.toContain(word);
      answers.add(row.game);
    }
    expect(answers).toEqual(new Set(GREEK));
  });

  describe('GTA after the owner rejected a المرحلة batch of ten (2026-12-12)', () => {
    const source = `${BASE}/gta/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'gta' },
    );
    const catalog = {
      version: 1 as const,
      worldKey: 'video-games',
      scopeKey: 'gta',
      families,
      digest: computeFamilyCatalogDigest(families),
      structuredSources: [source],
    };
    const byKey = (key: string) => families.find((f) => f.familyKey === key)!;
    const data = <T,>(file: string): T =>
      JSON.parse(
        readFileSync(
          resolve(ROOT, `content-sources/video-games/gta/${file}`),
          'utf8',
        ),
      ) as T;
    type Source = { source: string; url: string; quote: string };
    const draw = (mechanicKey: string, run: number) =>
      allocateCreativeSlots({
        worldKey: 'video-games',
        scopeKey: 'gta',
        mechanicKey,
        count: 10,
        difficultyQuotas: { easy: 3, medium: 4, hard: 3 },
        catalog,
        seed: `gta-${mechanicKey}-open-${run}`,
      }).slots;
    // Every family the owner gave a bank (2026-12-12), by its home.
    const BANKED: Record<string, string[]> = {
      marhala: ['entry-from-cover-or-map', 'parody-brand', 'quote-who-said'],
      bomb: ['character-face', 'entry-from-cover-or-map', 'district-from-map'],
      closest: ['collectible-counts'],
    };

    it('pauses the five rejected families in المرحلة and keeps cheat-codes open', () => {
      for (const key of [
        'recognize-sound',
        'gangs-and-neighborhoods',
        'heists',
        'niko-phone',
      ]) {
        const family = byKey(key);
        // المرحلة was their only open home: paused outright, ratings kept.
        expect(family.status).toBe('paused');
        expect(family.mechanicFit?.marhala).toBe('EXCELLENT');
        expect(family.pausedFor ?? []).not.toContain('marhala');
        expect(family.pausedReason).toContain('2026-12-12');
      }
      expect(byKey('mission-memory').pausedFor).toContain('marhala');
      const cheat = byKey('cheat-codes');
      expect(cheat.status).toBe('active');
      expect(cheat.pausedFor).toEqual(['bomb']);
    });

    it('pauses the screenshot families in القنبلة, their last home (2026-12-13)', () => {
      for (const key of [
        'place-and-map',
        'city-stores',
        'visual-recognition',
      ]) {
        const family = byKey(key);
        expect(family.status).toBe('paused');
        // Ratings kept: it comes back by removing status.
        expect(family.mechanicFit?.bomb).toBe('EXCELLENT');
        expect(family.pausedFor ?? []).not.toContain('bomb');
        expect(family.pausedReason).toContain('2026-12-13');
      }
    });

    it('keeps GTA open in المرحلة, القنبلة and مين أقرب: never ALL_FAMILIES_PAUSED, every banked slot planned', () => {
      const OPEN: Record<string, string[]> = {
        marhala: ['cheat-codes', ...BANKED.marhala],
        // The screenshot families left القنبلة on 2026-12-13: only the
        // banks remain, so a batch is never ALL_FAMILIES_PAUSED.
        bomb: [...BANKED.bomb, 'vg-clue-card-open'],
        closest: [
          'gameplay-numbers',
          'character-colour-recall',
          'vg-world-numbers-open',
          'vg-record-stats-open',
          ...BANKED.closest,
        ],
      };
      for (const mechanic of Object.keys(OPEN)) {
        const drawn = new Set<string>();
        for (let run = 0; run < 40; run += 1) {
          // A throw here is the planner's NO_COMPATIBLE_FAMILIES_FOR_MECHANIC,
          // which the Admin reports as ALL_FAMILIES_PAUSED.
          const slots = draw(mechanic, run);
          expect(slots).toHaveLength(10);
          for (const slot of slots) {
            expect(OPEN[mechanic]).toContain(slot.familyKey);
            drawn.add(slot.familyKey!);
          }
          const { plans, unplanned } = planFamilyBank({
            families,
            slots,
            seed: `${mechanic}-${run}`,
          });
          expect(unplanned).toEqual([]);
          slots.forEach((slot, ordinal) => {
            if (!BANKED[mechanic].includes(slot.familyKey!)) return;
            // Nothing in a banked family is written from nothing.
            const plan = plans.get(ordinal)!;
            expect(plan.familyKey).toBe(slot.familyKey);
            if (mechanic === 'bomb') {
              expect(plan.entry.accepted?.length).toBeGreaterThan(0);
              expect(plan.entry.options).toBeUndefined();
              expect(plan.entry.prompt!.length).toBeLessThan(70);
            }
            if (mechanic === 'marhala')
              expect(plan.entry.options).toHaveLength(4);
            if (mechanic === 'closest')
              expect(plan.entry.correctValue).toBeDefined();
            if (slot.familyKey === 'entry-from-cover-or-map')
              expect(plan.entry.variant).toBe(
                mechanic === 'bomb' ? 'cover' : 'map',
              );
          });
        }
        expect(drawn).toEqual(new Set(OPEN[mechanic]));
      }
    });

    it('moves «وجه الشخصية» to القنبلة: the fixed sentence and the typed name', () => {
      const characters = data<{
        rows: {
          key: string;
          entry: string;
          name: string;
          fullName: string;
          difficulty: string;
          verdict: string;
          accepted: string[];
          fandom: { url: string; quote: string };
          secondSource: { url: string; quote: string };
        }[];
      }>('characters.json');
      const family = byKey('character-face');
      expect(family.status).toBe('active');
      expect(family.answerModes).toEqual(['match']);
      expect(family.imageAcquisition).toBe('retrieve');
      expect(family.mechanicFit?.bomb).toBe('EXCELLENT');
      // المرحلة keeps its rating, closed: the move is the catalog's.
      expect(family.mechanicFit?.marhala).toBe('EXCELLENT');
      expect(family.pausedFor).toEqual(['marhala']);
      const bank = family.bank!;
      const verified = characters.rows.filter((r) => r.verdict === 'verified');
      expect(bank.map((e) => e.key)).toEqual(verified.map((r) => r.key));
      expect(family.capacity).toBe(bank.length);
      // One name is the answer under one entry only, and no spelling is
      // accepted for two characters (Leone, Bellic, Cipriani… never alone).
      const owner = new Map<string, string>();
      for (const row of verified)
        for (const name of row.accepted) {
          const folded = name.toLowerCase();
          expect([folded, owner.get(folded) ?? row.key]).toEqual([
            folded,
            row.key,
          ]);
          owner.set(folded, row.key);
        }
      for (const surname of ['leone', 'bellic', 'cipriani', 'de santa', 'cassidy', 'johnson', 'vance', 'tony'])
        expect(owner.has(surname)).toBe(false);
      for (const entry of bank) {
        const row = verified.find((r) => r.key === entry.key)!;
        expect(entry.prompt).toBe('في GTA، مين هذي الشخصية؟');
        expect(entry.accepted![0]).toBe(row.name);
        expect(entry.accepted).toEqual(row.accepted);
        expect(entry.accepted!.length).toBeLessThanOrEqual(10);
        expect(entry.subject).toContain(row.name);
        expect(entry.difficulty).toBe(row.difficulty);
        expect(entry.readings).toHaveLength(2);
        expect(entry.readings![0].url).toBe(row.fandom.url);
        expect(entry.readings![1].url).toBe(row.secondSource.url);
      }
      // CJ, as the owner put it.
      const cj = bank.find((e) => e.key === 'gta-san-andreas-cj')!;
      expect(cj.accepted).toEqual(
        expect.arrayContaining(['CJ', 'Carl Johnson']),
      );
    });

    it('splits «الجزء من غلافه أو خريطته»: the cover in القنبلة, the map in المرحلة', () => {
      const entries = data<{
        rows: {
          entry: string;
          cover: {
            fandomFile: string;
            wikipediaPage: string;
            accepted: string[];
          };
          map: { fandomFile?: string; excluded?: string };
        }[];
      }>('entries.json');
      const family = byKey('entry-from-cover-or-map');
      expect(family.answerModes).toEqual(['match', 'multiple_choice']);
      expect(family.pausedFor).toBeUndefined();
      const variant = (key: string) =>
        family.variants!.find((v) => v.key === key)!;
      expect(variant('cover').pausedFor).toEqual(['marhala']);
      expect(variant('map').pausedFor).toEqual(['bomb']);
      const bank = family.bank!;
      const covers = bank.filter((e) => e.variant === 'cover');
      const maps = bank.filter((e) => e.variant === 'map');
      expect(covers).toHaveLength(entries.rows.length);
      expect(maps).toHaveLength(
        entries.rows.filter((r) => r.map.fandomFile).length,
      );
      expect(variant('cover').capacity).toBe(covers.length);
      expect(variant('map').capacity).toBe(maps.length);
      const labels = new Set(entries.rows.map((r) => r.entry));
      const typed = new Map<string, string>();
      for (const entry of covers) {
        const row = entries.rows.find((r) => r.entry === entry.subject![0])!;
        expect(entry.prompt).toBe('أي جزء من GTA هذا الغلاف؟');
        expect(entry.options).toBeUndefined();
        expect(entry.accepted).toEqual(row.cover.accepted);
        expect(entry.accepted![0]).toBe(row.entry);
        for (const name of entry.accepted!) {
          // «Vice City» is Vice City's, never Vice City Stories'.
          expect(typed.has(name.toLowerCase())).toBe(false);
          typed.set(name.toLowerCase(), row.entry);
        }
      }
      const TWINS: Record<string, string> = {
        'GTA III': 'GTA Liberty City Stories',
        'GTA Vice City': 'GTA Vice City Stories',
        'GTA IV': 'The Lost and Damned',
      };
      for (const entry of maps) {
        expect(entry.prompt).toBe('أي جزء من GTA؟');
        expect(entry.accepted).toBeUndefined();
        expect(entry.options).toHaveLength(4);
        for (const option of entry.options!) expect(labels).toContain(option);
        expect(entry.reasons).toHaveLength(3);
        const twin = TWINS[entry.options![0]];
        if (twin) expect(entry.options).not.toContain(twin);
        expect(entry.options).not.toContain('The Ballad of Gay Tony');
      }
    });

    it('builds «الماركة الساخرة» from pairs two sources state, options from the same category', () => {
      const brands = data<{
        rows: {
          key: string;
          brand: string;
          real: string;
          category: string;
          verdict: string;
          sources: Source[];
          options: string[];
        }[];
      }>('parody-brands.json');
      const family = byKey('parody-brand');
      expect(family.status).toBe('active');
      expect(family.evidenceType).toBe('none');
      expect(family.answerModes).toEqual(['multiple_choice']);
      expect(family.mechanicFit).toEqual({
        marhala: 'EXCELLENT',
        'read-your-opponent': 'DO_NOT_FORCE',
        bomb: 'DO_NOT_FORCE',
        closest: 'DO_NOT_FORCE',
      });
      const verified = brands.rows.filter((r) => r.verdict === 'verified');
      const bank = family.bank!;
      expect(bank.map((e) => e.key)).toEqual(verified.map((r) => r.key));
      expect(bank.length).toBeGreaterThanOrEqual(10);
      expect(family.capacity).toBe(bank.length);
      const pool = new Map<string, Set<string>>();
      for (const row of verified) {
        const set = pool.get(row.category) ?? new Set<string>();
        set.add(row.real);
        pool.set(row.category, set);
      }
      for (const entry of bank) {
        const row = verified.find((r) => r.key === entry.key)!;
        expect(entry.prompt).toBe(
          `في GTA، ماركة «${row.brand}» تقليد ساخر لأي ماركة حقيقية؟`,
        );
        expect(entry.options).toHaveLength(4);
        expect(entry.options![0]).toBe(row.real);
        expect(entry.reasons).toHaveLength(3);
        // The in-game name never spells the real one.
        expect(row.brand.toLowerCase()).not.toContain(row.real.toLowerCase());
        // Two sources, each naming the parody.
        expect(row.sources).toHaveLength(2);
        expect(new Set(row.sources.map((s) => s.url)).size).toBe(2);
        expect(entry.readings).toHaveLength(2);
        // A wrong option is never the real brand of another pair in the
        // same category that a player could argue for here.
        for (const option of entry.options!.slice(1))
          expect(option).not.toBe(row.real);
      }
    });

    it('builds «اقتباس مكتوب ← مين قاله» from sourced lines, options from the same entry, no name in the line', () => {
      const quotes = data<{
        rows: {
          key: string;
          quote: string;
          speaker: string;
          entry: string;
          verdict: string;
          sources: Source[];
          options: string[];
        }[];
      }>('quotes.json');
      const characters = data<{
        rows: { name: string; fullName: string; entry: string; accepted: string[] }[];
      }>('characters.json');
      const family = byKey('quote-who-said');
      expect(family.status).toBe('active');
      expect(family.evidenceType).toBe('none');
      expect(family.answerModes).toEqual(['multiple_choice']);
      expect(family.mechanicFit?.marhala).toBe('EXCELLENT');
      const verified = quotes.rows.filter((r) => r.verdict === 'verified');
      const bank = family.bank!;
      expect(bank.map((e) => e.key)).toEqual(verified.map((r) => r.key));
      expect(bank.length).toBeGreaterThanOrEqual(10);
      expect(family.capacity).toBe(bank.length);
      for (const entry of bank) {
        const row = verified.find((r) => r.key === entry.key)!;
        expect(entry.prompt).toBe(
          `«${row.quote}» — في ${row.entry}، مين قال هذي الجملة؟`,
        );
        expect(entry.options![0]).toBe(row.speaker);
        expect(entry.options).toHaveLength(4);
        expect(entry.reasons).toHaveLength(3);
        const sameEntry = characters.rows.filter((c) => c.entry === row.entry);
        for (const option of entry.options!)
          expect(sameEntry.map((c) => c.name)).toContain(option);
        // The line names no option, by any accepted spelling.
        const line = row.quote.toLowerCase();
        for (const option of entry.options!) {
          const c = sameEntry.find((x) => x.name === option)!;
          for (const name of [c.name, c.fullName])
            expect([option, line.includes(name.toLowerCase())]).toEqual([
              option,
              false,
            ]);
        }
        expect(row.sources).toHaveLength(2);
        expect(entry.readings).toHaveLength(2);
      }
    });

    it('builds «الحي من الخريطة» for القنبلة from locator maps that do not write the name', () => {
      const districts = data<{
        rows: {
          key: string;
          district: string;
          entry: string;
          verdict: string;
          accepted: string[];
          mapWritesName: boolean;
          crop: string | null;
          fandom: { url: string; mapFile: string };
          secondSource: Source;
        }[];
      }>('districts.json');
      const family = byKey('district-from-map');
      expect(family.status).toBe('active');
      expect(family.evidenceType).toBe('image');
      expect(family.imageAcquisition).toBe('retrieve');
      expect(family.answerModes).toEqual(['match']);
      expect(family.mechanicFit).toEqual({
        marhala: 'DO_NOT_FORCE',
        'read-your-opponent': 'DO_NOT_FORCE',
        bomb: 'EXCELLENT',
        closest: 'DO_NOT_FORCE',
      });
      const verified = districts.rows.filter((r) => r.verdict === 'verified');
      const bank = family.bank!;
      expect(bank.map((e) => e.key)).toEqual(verified.map((r) => r.key));
      expect(bank.length).toBeGreaterThanOrEqual(15);
      expect(family.capacity).toBe(bank.length);
      const typed = new Map<string, string>();
      for (const entry of bank) {
        const row = verified.find((r) => r.key === entry.key)!;
        // A map that writes the name is refused by the leak check unless a
        // crop removes it, and the brief says how.
        if (row.mapWritesName) expect(row.crop).toBeTruthy();
        if (row.crop) expect(entry.brief).toContain(row.crop);
        expect(entry.prompt).toBe(`في ${row.entry}، وش اسم هذا الحي؟`);
        expect(entry.prompt!.length).toBeLessThan(70);
        expect(entry.accepted).toEqual(row.accepted);
        expect(entry.accepted![0]).toBe(row.district);
        expect(row.fandom.mapFile).toMatch(/^https:\/\/gta\.fandom\.com\/wiki\/File:/);
        for (const name of entry.accepted!) {
          const key = `${row.entry}:${name.toLowerCase()}`;
          expect(typed.has(key)).toBe(false);
          typed.set(key, row.key);
        }
        expect(entry.readings).toHaveLength(2);
      }
    });

    it('builds «أرقام المقتنيات» on one shared slider, two sources a number, no value crowding the bank', () => {
      const collectibles = data<{
        slider: { min: number; max: number; step: number; unit: string };
        rows: {
          key: string;
          count: number;
          verdict: string;
          bank: boolean;
          prompt: string;
          sources: Source[];
        }[];
      }>('collectibles.json');
      const family = byKey('collectible-counts');
      expect(family.status).toBe('active');
      expect(family.answerModes).toEqual(['closest']);
      expect(family.closestSliderMode).toBe('numeric-range');
      expect(family.mechanicFit).toEqual({
        marhala: 'DO_NOT_FORCE',
        'read-your-opponent': 'DO_NOT_FORCE',
        bomb: 'DO_NOT_FORCE',
        closest: 'EXCELLENT',
      });
      const banked = collectibles.rows.filter(
        (r) => r.verdict === 'verified' && r.bank,
      );
      const bank = family.bank!;
      expect(bank.map((e) => e.key)).toEqual(banked.map((r) => r.key));
      expect(bank.length).toBeGreaterThanOrEqual(10);
      expect(family.capacity).toBe(bank.length);
      const { min, max, step } = collectibles.slider;
      const perValue = new Map<number, number>();
      for (const entry of bank) {
        const row = banked.find((r) => r.key === entry.key)!;
        expect(entry.correctValue).toBe(row.count);
        // One continuum for the family, never shaped around an answer.
        expect(entry.slider).toEqual(
          expect.objectContaining({ min, max, step }),
        );
        expect(entry.prompt).toBe(row.prompt);
        expect(entry.prompt).not.toContain(String(row.count));
        expect(row.sources).toHaveLength(2);
        perValue.set(row.count, (perValue.get(row.count) ?? 0) + 1);
      }
      // 100 and 50 are everywhere in GTA: no answer is more than a quarter
      // of the bank, so a batch is not a run of the same number.
      for (const count of perValue.values())
        expect(count).toBeLessThanOrEqual(Math.ceil(bank.length / 4));
      expect(perValue.size).toBeGreaterThanOrEqual(6);
    });
  });

  describe('the four families the owner approved on 2026-12-19', () => {
    type Source = { source: string; url: string; quote: string };
    const load = (scope: string) => {
      const source = `${BASE}/${scope}/KNOWLEDGE.md`;
      const families = parseFamilyBlock(
        readFileSync(resolve(ROOT, source), 'utf8'),
        source,
        { worldKey: 'video-games', scopeKey: scope },
      );
      return {
        version: 1 as const,
        worldKey: 'video-games',
        scopeKey: scope,
        families,
        digest: computeFamilyCatalogDigest(families),
        structuredSources: [source],
      };
    };
    const data = <T>(file: string): T =>
      JSON.parse(
        readFileSync(
          resolve(ROOT, `content-sources/video-games/${file}`),
          'utf8',
        ),
      ) as T;
    const family = (scope: string, key: string) =>
      load(scope).families.find((f) => f.familyKey === key)!;

    const HOMES: [string, string, string][] = [
      ['fifa', 'before-the-fame', 'closest'],
      ['fifa', 'not-in-toty', 'read-your-opponent'],
      ['fifa', 'cover-star', 'marhala'],
      ['call-of-duty', 'specialist-kit', 'read-your-opponent'],
    ];

    it.each(HOMES)(
      '%s/%s is open for %s only, and every entry is asked once with two sources',
      (scope, key, mechanicKey) => {
        const f = family(scope, key);
        const bank = f.bank!;
        expect(f.status).toBe('active');
        expect(f.evidenceType).toBe('none');
        expect(f.capacity).toBe(bank.length);
        for (const mechanic of MECHANICS)
          expect(f.mechanicFit?.[mechanic]).toBe(
            mechanic === mechanicKey ? 'EXCELLENT' : 'DO_NOT_FORCE',
          );
        // The same question text never appears twice (D-007).
        expect(new Set(bank.map((e) => e.prompt)).size).toBe(bank.length);
        for (const entry of bank) {
          expect(entry.readings).toHaveLength(2);
          expect(new Set(entry.readings!.map((r) => r.source)).size).toBe(2);
          for (const reading of entry.readings!)
            expect(reading.url).toMatch(/^https:/);
          // Western digits only (D-002).
          expect(entry.prompt).not.toMatch(/[٠-٩]/);
          if (mechanicKey === 'closest') continue;
          expect(entry.options).toHaveLength(4);
          expect(new Set(entry.options).size).toBe(4);
          expect(entry.reasons).toHaveLength(3);
          // The question never spells its own answer.
          expect(entry.prompt).not.toContain(entry.options![0]);
        }
        const slots = allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: scope,
          mechanicKey,
          count: 10,
          difficultyQuotas: { easy: 3, medium: 4, hard: 3 },
          catalog: load(scope),
          seed: `four-families-${key}`,
        }).slots;
        expect(slots.map((slot) => slot.familyKey)).toContain(key);
      },
    );

    it('builds «قبل لا يصير نجم» on one slider from launch ratings, one question a player', () => {
      const set = data<{
        slider: { min: number; max: number; step: number };
        rows: {
          key: string;
          player: string;
          edition: string;
          launchBase: number;
          verdict: string;
          bank: boolean;
          prompt: string;
          sources: Source[];
        }[];
        withheld: { player: string; edition: string }[];
      }>('fifa/launch-ratings.json');
      const f = family('fifa', 'before-the-fame');
      expect(f.closestSliderMode).toBe('numeric-range');
      const banked = set.rows.filter((r) => r.verdict === 'verified' && r.bank);
      expect(f.bank!.map((e) => e.key)).toEqual(banked.map((r) => r.key));
      expect(new Set(banked.map((r) => r.player)).size).toBe(banked.length);
      expect([set.slider.min, set.slider.max, set.slider.step]).toEqual([
        50, 95, 1,
      ]);
      for (const entry of f.bank!) {
        const row = banked.find((r) => r.key === entry.key)!;
        const { min, max, step } = set.slider;
        expect(entry.slider).toEqual(
          expect.objectContaining({ min, max, step }),
        );
        expect(entry.correctValue).toBe(row.launchBase);
        expect(entry.correctValue).toBeGreaterThan(min);
        expect(entry.correctValue).toBeLessThan(max);
        expect(entry.prompt).toBe(row.prompt);
        expect(entry.prompt).toContain(row.edition);
        // Launch rating, not a winter upgrade.
        expect(entry.prompt).toContain('أول ما نزلت');
        for (const source of row.sources)
          expect(source.quote).toContain(String(row.launchBase));
      }
      // A withheld reading never enters the bank.
      for (const held of set.withheld)
        expect(
          banked.some(
            (r) => r.player === held.player && r.edition === held.edition,
          ),
        ).toBe(false);
      expect(set.withheld).toContainEqual(
        expect.objectContaining({
          player: 'Erling Haaland',
          edition: 'FIFA 20',
        }),
      );
    });

    it('builds «مين مو من TOTY؟» from whole lineups, and the 12th man is never in his edition', () => {
      const set = data<{
        editions: {
          edition: string;
          goalkeeper: string;
          defenders: string[];
          midfielders: string[];
          forwards: string[];
          twelfthMan: string | null;
          sources: Source[];
        }[];
        questions: {
          key: string;
          edition: string;
          line: string;
          absent: string;
          present: string[];
          bank: boolean;
          prompt: string;
          options: string[];
        }[];
      }>('fifa/toty-lineups.json');
      const bank = family('fifa', 'not-in-toty').bank!;
      const banked = set.questions.filter((q) => q.bank);
      expect(bank.map((e) => e.key)).toEqual(banked.map((q) => q.key));
      // One Arabic name per player, so an option is who the row says he is.
      const arabic = new Map<string, string>();
      for (const q of set.questions)
        [q.absent, ...q.present].forEach((player, i) => {
          expect(arabic.get(player) ?? q.options[i]).toBe(q.options[i]);
          arabic.set(player, q.options[i]);
        });
      expect(new Set(arabic.values()).size).toBe(arabic.size);
      for (const entry of bank) {
        const q = banked.find((row) => row.key === entry.key)!;
        const edition = set.editions.find((e) => e.edition === q.edition)!;
        const line = {
          attackers: edition.forwards,
          midfielders: edition.midfielders,
          defenders: edition.defenders,
        }[q.line]!;
        const eleven = [
          edition.goalkeeper,
          ...edition.defenders,
          ...edition.midfielders,
          ...edition.forwards,
        ];
        expect(new Set(eleven).size).toBe(11);
        expect(edition.sources).toHaveLength(2);
        for (const player of q.present) expect(line).toContain(player);
        expect(eleven).not.toContain(q.absent);
        expect(entry.options).toEqual(q.options);
        expect(entry.prompt).toContain(q.edition);
        expect(entry.prompt).toContain('الأساسية');
        if (edition.twelfthMan) {
          expect([q.absent, ...q.present]).not.toContain(edition.twelfthMan);
          const name = arabic.get(edition.twelfthMan);
          if (name) expect(entry.options).not.toContain(name);
        }
      }
      // The vote began in FIFA 19, and every edition since names its winner.
      for (const edition of set.editions) {
        const year = Number(edition.edition.slice(-2));
        expect(Boolean(edition.twelfthMan)).toBe(year >= 19);
      }
    });

    it('builds «نجم الغلاف» from its rows and leaves FIFA 10, 11 and 12 out', () => {
      const set = data<{
        rows: {
          key: string;
          verdict: string;
          bank: boolean;
          prompt: string;
          options: string[];
        }[];
      }>('fifa/cover-stars.json');
      const bank = family('fifa', 'cover-star').bank!;
      const banked = set.rows.filter((r) => r.verdict === 'verified' && r.bank);
      expect(bank.map((e) => [e.key, e.prompt, e.options])).toEqual(
        banked.map((r) => [r.key, r.prompt, r.options]),
      );
      for (const entry of bank)
        for (const text of [entry.prompt!, entry.options![0]])
          expect(text).not.toMatch(/FIFA 1[012]\b/);
    });

    it('builds «سلاح وقدرة الـSpecialist» with the game named and no pair that names its owner', () => {
      const set = data<{
        rows: {
          key: string;
          verdict: string;
          bank: boolean;
          game: string;
          kind: string;
          item: string | null;
          specialist: string;
          prompt: string;
          options: string[];
        }[];
      }>('call-of-duty/specialists.json');
      const bank = family('call-of-duty', 'specialist-kit').bank!;
      const banked = set.rows.filter((r) => r.verdict === 'verified' && r.bank);
      expect(bank.map((e) => [e.key, e.prompt, e.options])).toEqual(
        banked.map((r) => [r.key, r.prompt, r.options]),
      );
      const owner = new Map<string, string>();
      for (const row of banked) {
        expect(row.prompt).toContain(row.game);
        expect(row.options[0]).toBe(row.specialist);
        if (!row.item) continue;
        // One item, one owner, across both games.
        expect(owner.has(row.item)).toBe(false);
        owner.set(row.item, row.specialist);
      }
      for (const giveaway of ['Scythe', 'Heat Wave', 'Active Camo'])
        expect(owner.has(giveaway)).toBe(false);
    });

    describe('Call of Duty ranks, unlocks and wonder weapons (owner, 2026-12-19)', () => {
      type NumberRow = {
        key: string;
        template: string;
        verdict: string;
        bank: boolean;
        game: string;
        weapon?: string;
        value: number;
        prompt: string;
        sources: Source[];
      };
      type NumberSet = {
        sliders: Record<string, { min: number; max: number; step: number }>;
        rows: NumberRow[];
      };
      const slotsFor = (
        mechanicKey: string,
        count: number,
        seed: string,
        families = load('call-of-duty').families,
      ) =>
        allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: 'call-of-duty',
          mechanicKey,
          count,
          difficultyQuotas: { medium: count },
          catalog: {
            ...load('call-of-duty'),
            families,
            digest: computeFamilyCatalogDigest(families),
          },
          seed,
        }).slots;

      it('builds «اللفل والبرستيج» from its two datasets, one slider per template', () => {
        const prestige = data<NumberSet>('call-of-duty/prestige.json');
        const unlocks = data<NumberSet>('call-of-duty/weapon-unlocks.json');
        const sliders = { ...prestige.sliders, ...unlocks.sliders };
        const rows = [...prestige.rows, ...unlocks.rows].filter(
          (r) => r.verdict === 'verified' && r.bank,
        );
        const f = family('call-of-duty', 'rank-and-unlocks');
        const bank = f.bank!;
        expect(f.status).toBe('active');
        for (const mechanic of MECHANICS)
          expect(f.mechanicFit?.[mechanic]).toBe(
            mechanic === 'closest' ? 'EXCELLENT' : 'DO_NOT_FORCE',
          );
        expect(
          bank.map((e) => [e.key, e.variant, e.prompt, e.correctValue]),
        ).toEqual(rows.map((r) => [r.key, r.template, r.prompt, r.value]));
        expect(f.variants!.map((v) => [v.key, v.capacity])).toEqual(
          Object.keys(sliders).map((key) => [
            key,
            rows.filter((r) => r.template === key).length,
          ]),
        );
        expect(new Set(bank.map((e) => e.prompt)).size).toBe(bank.length);
        for (const entry of bank) {
          const row = rows.find((r) => r.key === entry.key)!;
          const { min, max, step } = sliders[row.template];
          expect(entry.slider).toEqual(
            expect.objectContaining({ min, max, step }),
          );
          // An answer is never an end of the line.
          expect(entry.correctValue).toBeGreaterThan(min);
          expect(entry.correctValue).toBeLessThan(max);
          expect(
            new Set(entry.readings!.map((r) => r.source)).size,
          ).toBeGreaterThanOrEqual(2);
          for (const reading of entry.readings!)
            expect(reading.url).toMatch(/^https:/);
          expect(entry.prompt).not.toMatch(/[٠-٩]/);
          expect(entry.prompt).toContain(row.game);
          // Two games share each of these names, so the year is written.
          if (/Modern Warfare [23]/.test(entry.prompt!))
            expect(entry.prompt).toMatch(
              /Modern Warfare (2 \(2009\)|3 \(2011\))/,
            );
          if (row.weapon) {
            expect(entry.prompt).toContain(row.weapon);
            // MW3 opens the same weapons at other levels in Survival.
            expect(entry.prompt).toContain('مالتي بلاير');
          }
        }
        // One question per weapon across all games.
        const weapons = unlocks.rows.map((r) => r.weapon);
        expect(new Set(weapons).size).toBe(weapons.length);
        // The numbers the owner approved.
        const value = (key: string) =>
          bank.find((e) => e.key === key)?.correctValue;
        expect(value('mw2-unlock-m4a1')).toBe(4);
        expect(value('mw2-unlock-scar-h')).toBe(8);
      });

      it('leaves the generated templates of gameplay-numbers without a bank', () => {
        expect(
          family('call-of-duty', 'gameplay-numbers').bank ?? [],
        ).toHaveLength(0);
        const slots = slotsFor('closest', 12, 'cod-closest');
        const keys = new Set(slots.map((slot) => slot.familyKey));
        expect(keys).toContain('gameplay-numbers');
        expect(keys).toContain('rank-and-unlocks');
        const { plans, unplanned } = planFamilyBank({
          families: load('call-of-duty').families,
          slots,
          seed: 'cod-closest',
          mechanicKey: 'closest',
        });
        expect(unplanned).toEqual([]);
        expect(plans.size).toBe(
          slots.filter((slot) => slot.familyKey === 'rank-and-unlocks').length,
        );
      });

      it('gives zombies-lab a text home and keeps its picture home for القنبلة', () => {
        const set = data<{
          rows: {
            key: string;
            verdict: string;
            bank: boolean;
            weapon: string;
            map: string;
            prompt: string;
            options: string[];
          }[];
        }>('call-of-duty/wonder-weapons.json');
        const rows = set.rows.filter((r) => r.verdict === 'verified' && r.bank);
        const f = family('call-of-duty', 'zombies-lab');
        const bank = f.bank!;
        expect(f.evidenceType).toBe('image');
        expect(f.mechanicFit?.bomb).toBe('EXCELLENT');
        expect(f.pausedFor).toEqual(['marhala']);
        expect(f.variants).toEqual([
          expect.objectContaining({
            key: 'lab-picture',
            pausedFor: ['read-your-opponent'],
            capacity: 60,
          }),
          expect.objectContaining({
            key: 'wonder-weapon-map',
            evidenceType: 'none',
            pausedFor: ['bomb'],
            capacity: bank.length,
          }),
        ]);
        expect(bank.map((e) => [e.key, e.prompt, e.options])).toEqual(
          rows.map((r) => [r.key, r.prompt, r.options]),
        );
        expect(new Set(bank.map((e) => e.prompt)).size).toBe(bank.length);
        // Maps a weapon also appears in: never offered as a wrong option.
        const alsoIn: Record<string, string[]> = {
          'Apothicon Servant': ['Revelations'],
          Blundergat: ['Blood of the Dead'],
          'Elemental Staffs': ['Shadows of Evil', 'Revelations'],
          'Jet Gun': ['Liberty Falls'],
          Thundergun: ['Ascension', 'Nacht der Untoten', 'Revelations'],
          "Winter's Howl": ['Verrückt', 'Classified'],
          'Wunderwaffe DG-2': ['Der Riese', 'Call of the Dead', 'Verrückt'],
        };
        for (const entry of bank) {
          const row = rows.find((r) => r.key === entry.key)!;
          expect(entry.variant).toBe('wonder-weapon-map');
          expect(entry.options![0]).toBe(row.map);
          expect(new Set(entry.options).size).toBe(4);
          expect(entry.reasons).toHaveLength(3);
          expect(new Set(entry.readings!.map((r) => r.source)).size).toBe(2);
          expect(entry.prompt).toContain(row.weapon);
          expect(entry.prompt).not.toContain(row.map);
          for (const map of alsoIn[row.weapon] ?? [])
            expect(entry.options).not.toContain(map);
        }
        // Each home draws its own template.
        const only = load('call-of-duty').families.filter(
          (row) => row.familyKey === 'zombies-lab',
        );
        for (const [mechanicKey, variantKey, planned] of [
          ['bomb', 'lab-picture', 0],
          ['read-your-opponent', 'wonder-weapon-map', 4],
        ] as const) {
          const seed = `zombies-${mechanicKey}`;
          const slots = slotsFor(mechanicKey, 4, seed, only);
          expect(slots).toHaveLength(4);
          for (const slot of slots) expect(slot.variantKey).toBe(variantKey);
          const { plans, unplanned } = planFamilyBank({
            families: only,
            slots,
            seed: 'zombies',
            mechanicKey,
          });
          expect(unplanned).toEqual([]);
          expect(plans.size).toBe(planned);
        }
      });
    });

    describe('God of War endings, finds and numbers (owner, 2026-12-19)', () => {
      type Row = {
        key: string;
        template: string;
        verdict: string;
        bank: boolean;
        game: string;
        prompt: string;
        options?: string[];
        reasons?: string[];
        wrongOptions?: { option: string; basis: string; source?: Source }[];
        value?: number;
        unit?: string;
        sources: Source[];
      };
      type Dataset = {
        sliders?: Record<string, { min: number; max: number; step: number }>;
        rows: Row[];
        withheld: { what: string; reason: string }[];
      };
      const FAMILIES: [string, string][] = [
        ['famous-ends', 'read-your-opponent'],
        ['journey-finds', 'read-your-opponent'],
        ['remembered-numbers', 'closest'],
      ];
      const allocate = (
        mechanicKey: string,
        count: number,
        seed: string,
        families = load('god-of-war').families,
      ) =>
        allocateCreativeSlots({
          worldKey: 'video-games',
          scopeKey: 'god-of-war',
          mechanicKey,
          count,
          difficultyQuotas: { medium: count },
          catalog: {
            ...load('god-of-war'),
            families,
            digest: computeFamilyCatalogDigest(families),
          },
          seed,
        }).slots;

      it.each(FAMILIES)(
        '%s is its dataset word for word, for %s only',
        (key, mechanicKey) => {
          const set = data<Dataset>(`god-of-war/${key}.json`);
          const rows = set.rows.filter(
            (row) => row.verdict === 'verified' && row.bank,
          );
          const f = family('god-of-war', key);
          const bank = f.bank!;
          expect(f.status).toBe('active');
          expect(f.evidenceType).toBe('none');
          for (const mechanic of MECHANICS)
            expect(f.mechanicFit?.[mechanic]).toBe(
              mechanic === mechanicKey ? 'EXCELLENT' : 'DO_NOT_FORCE',
            );
          expect(
            bank.map((e) => [e.key, e.variant, e.prompt, e.options ?? null]),
          ).toEqual(
            rows.map((row) => [
              row.key,
              row.template,
              row.prompt,
              row.options ?? null,
            ]),
          );
          // Every template counts its own entries and can be paused alone.
          for (const variant of f.variants!)
            expect(variant.capacity).toBe(
              bank.filter((e) => e.variant === variant.key).length,
            );
          expect(set.withheld.length).toBeGreaterThan(0);
          for (const held of set.withheld) expect(held.reason).toBeTruthy();
          for (const entry of bank) {
            const row = rows.find((r) => r.key === entry.key)!;
            expect(entry.prompt).toContain(row.game);
            expect(entry.prompt).not.toMatch(/[٠-٩]/);
            expect(entry.readings).toEqual(row.sources);
            expect(
              new Set(row.sources.map((reading) => reading.source)).size,
            ).toBeGreaterThanOrEqual(2);
            for (const reading of row.sources)
              expect(reading.url).toMatch(/^https:/);
          }
        },
      );

      it('asks no question twice, here or in the other God of War banks', () => {
        const prompts = load('god-of-war').families.flatMap((f) =>
          (f.bank ?? []).map((entry) => entry.prompt),
        );
        expect(new Set(prompts).size).toBe(prompts.length);
      });

      it.each(['famous-ends', 'journey-finds'])(
        '%s gives four options and says why each wrong one is wrong',
        (key) => {
          for (const row of data<Dataset>(`god-of-war/${key}.json`).rows) {
            expect(new Set(row.options).size).toBe(4);
            expect(row.reasons).toHaveLength(3);
            // The question never spells its own answer.
            expect(row.prompt).not.toContain(row.options![0]);
            expect(row.wrongOptions?.map((wrong) => wrong.option)).toEqual(
              row.options!.slice(1),
            );
            for (const wrong of row.wrongOptions!)
              if (wrong.basis === 'evidence')
                expect(wrong.source?.url).toMatch(/^https:/);
              else expect(wrong.basis).toBeTruthy();
          }
        },
      );

      it('keeps one slider per template, with every answer inside its ends', () => {
        const set = data<Dataset>('god-of-war/remembered-numbers.json');
        for (const entry of family('god-of-war', 'remembered-numbers').bank!) {
          const row = set.rows.find((r) => r.key === entry.key)!;
          const { min, max, step } = set.sliders![row.template];
          expect(entry.slider).toEqual({ min, max, step, unit: row.unit });
          expect(entry.correctValue).toBe(row.value);
          expect(entry.correctValue).toBeGreaterThan(min);
          expect(entry.correctValue).toBeLessThan(max);
        }
      });

      it('holds the capped templates to their share of a batch', () => {
        const only = load('god-of-war').families.filter((f) =>
          ['famous-ends', 'journey-finds'].includes(f.familyKey),
        );
        const caps = { 'optional-boss-place': 1, 'after-the-gods': 1 };
        for (let i = 0; i < 12; i += 1) {
          const slots = allocate('read-your-opponent', 10, `cap-${i}`, only);
          expect(slots).toHaveLength(10);
          for (const [key, cap] of Object.entries(caps))
            expect(
              slots.filter((slot) => slot.variantKey === key).length,
            ).toBeLessThanOrEqual(cap);
          expect(
            slots.filter((slot) => slot.variantKey === 'godly-possession')
              .length,
          ).toBeLessThanOrEqual(2);
          const { plans, unplanned } = planFamilyBank({
            families: only,
            slots,
            seed: `cap-${i}`,
            mechanicKey: 'read-your-opponent',
          });
          expect(unplanned).toEqual([]);
          expect(plans.size).toBe(10);
        }
      });

      it('leaves the families that generate today in the draw', () => {
        expect(
          family('god-of-war', 'gameplay-numbers').bank ?? [],
        ).toHaveLength(0);
        for (const [mechanicKey, before, added] of [
          ['closest', 'gameplay-numbers', ['remembered-numbers']],
          [
            'read-your-opponent',
            'vg-story-and-lore-open',
            ['famous-ends', 'journey-finds'],
          ],
        ] as const) {
          const slots = allocate(mechanicKey, 20, `gow-${mechanicKey}`);
          const keys = new Set(slots.map((slot) => slot.familyKey));
          expect(keys).toContain(before);
          for (const key of added) expect(keys).toContain(key);
          const { unplanned } = planFamilyBank({
            families: load('god-of-war').families,
            slots,
            seed: `gow-${mechanicKey}`,
            mechanicKey,
          });
          expect(unplanned).toEqual([]);
        }
      });
    });
  });
});

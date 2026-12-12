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
const COUNTS: Record<string, number> = {
  'marvel-rivals': 12,
  valorant: 11,
  'call-of-duty': 9,
  minecraft: 14,
  gta: 14,
  overwatch: 11,
  fifa: 8,
  'god-of-war': 10,
  'resident-evil': 9,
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
]);

const RETRIEVE_OPENED = new Set([
  'call-of-duty/place-and-map',
  'call-of-duty/visual-recognition',
  'call-of-duty/weapon-from-image',
  'call-of-duty/killstreak-recognition',
  'call-of-duty/warzone-buy-station',
  'call-of-duty/zombies-lab',
  'god-of-war/visual-recognition',
  'god-of-war/hidden-boss',
  'gta/place-and-map',
  'gta/visual-recognition',
  'gta/mission-memory',
  'gta/gangs-and-neighborhoods',
  'gta/heists',
  'gta/city-stores',
  'gta/niko-phone',
  'gta/cheat-codes',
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
  'overwatch/wrong-role',
  'valorant/wrong-role',
  'valorant/ability-owner',
  'resident-evil/inventory-items',
  'resident-evil/where-it-happens',
  // The owner's «أي جزء هذا؟», one pattern in four series Scopes.
  'gta/which-entry',
  'resident-evil/which-entry',
  'god-of-war/which-entry',
  // The owner's follow-up: FIFA main menu (CoD's angles went elsewhere).
  'fifa/which-entry',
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
  'gta/recognize-sound',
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
  minecraft: ['order-position', 'character-colour-recall', 'voice-mimic'],
  'call-of-duty': ['order-position'],
  gta: ['order-position', 'character-colour-recall'],
  'god-of-war': ['order-position', 'character-colour-recall'],
  'resident-evil': ['order-position', 'character-colour-recall'],
  fifa: ['order-position', 'character-colour-recall'],
};
const CLOSEST_MODE_OF: Record<string, string> = {
  'order-position': 'between-anchors',
  'character-colour-recall': 'colour-hue',
  'voice-mimic': 'voice-mimic',
};
const CLOSEST_MODES_OPENED = new Set(
  Object.entries(CLOSEST_MODES).flatMap(([scope, keys]) =>
    keys.map((key) => `${scope}/${key}`),
  ),
);

describe('approved Video Games family catalogs', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(ROOT, 'ai/.opencode/authoring-manifest.json'), 'utf8'),
  ) as {
    worlds: Record<string, { scopes: string[] }>;
    scopes: Record<string, unknown>;
  };

  it('registers exactly the nine approved scopes and 98 scoped families', () => {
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
        if (RETRIEVE_PAUSED.has(`${scope}/${family.familyKey}`)) {
          expect(family.status).toBe('paused');
          expect(family.pausedReason).toBeTruthy();
          expect(family.imageAcquisition).toBe('retrieve');
          continue;
        }
        if (retrieved) {
          expect(family.status).toBe('active');
          expect(family.pausedReason).toBeUndefined();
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
    expect(total).toBe(98);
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
      new Set(['place-and-map', 'visual-recognition']),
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
    expect([...drawn].sort()).toEqual(['ultimate-owner', 'wrong-role']);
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
          if (family.closestSliderMode === 'colour-hue') {
            expect([world, scope, family.familyKey]).toEqual([
              world,
              scope,
              'character-colour-recall',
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
      'call-of-duty': ['gameplay-numbers'],
      gta: ['gameplay-numbers'],
      'god-of-war': ['gameplay-numbers'],
      // marvel-rivals and valorant gameplay-numbers are paused: no sourced
      // dataset (Scope closes 2026-12-05).
      minecraft: ['gameplay-numbers', 'enchantment-effects'],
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
      // The D-134 types share مين أقرب; this holds the numeric ones.
      const numericSlots = result.slots.filter(
        (slot) => !CLOSEST_MODES_OPENED.has(`${scope}/${slot.familyKey}`),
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
        ).toBe(scope === 'gta' || scope === 'god-of-war' ? 1 : 3);
      }
      for (const slot of numericSlots) {
        const family = families.find(
          (item) => item.familyKey === slot.familyKey,
        );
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

  it('opens resident-evil/missing-symbol as a text question over sourced real puzzles', () => {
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
    expect(family?.status).toBe('active');
    expect(family?.pausedReason).toBeUndefined();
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

  it('draws resident-evil read-your-opponent from the bank, two Village crest rows at most', () => {
    const source = `${BASE}/resident-evil/KNOWLEDGE.md`;
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'resident-evil' },
    );
    const { slots } = allocateCreativeSlots({
      worldKey: 'video-games',
      scopeKey: 'resident-evil',
      mechanicKey: 'read-your-opponent',
      count: 7,
      difficultyQuotas: { medium: 7 },
      catalog: {
        version: 1,
        worldKey: 'video-games',
        scopeKey: 'resident-evil',
        families,
        digest: computeFamilyCatalogDigest(families),
        structuredSources: [source],
      },
      seed: 're-ryo',
    });
    expect(slots.map((slot) => slot.familyKey)).toEqual(
      Array(7).fill('missing-symbol'),
    );
    // The five crest rows share two leading subjects (flask, ball), which
    // planFamilyBank keeps apart while another subject is left: up to seven
    // slots. A larger batch has to repeat one.
    for (let run = 0; run < 25; run += 1) {
      const { plans, unplanned } = planFamilyBank({
        families,
        slots,
        seed: `re-crests-${run}`,
      });
      expect(unplanned).toEqual([]);
      const crests = [...plans.values()].filter((plan) =>
        plan.entry.subject?.[0].startsWith('Village Lord'),
      );
      expect(crests).toHaveLength(2);
    }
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

    it.each(HOMES)(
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
        // Capped for the text angle only, by its bank; the live one is not.
        expect(family.capacity).toBeUndefined();
        expect(family.mechanicCapacity).toEqual({
          'read-your-opponent': family.bank!.length,
        });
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

    it.each(HOMES)(
      '$scope $live still draws $familyKey as a picture, untouched by the bank',
      ({ scope, familyKey, live, liveVariant }) => {
        const catalog = load(scope);
        for (const seed of ['a', 'b', 'c', 'd', 'e']) {
          // A library with plenty of approved items: the live angle is not
          // capped by the new per-template default or the text angle's bank.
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
              totals: { humanApproved: 60, operationalApproved: 60 },
              families: {
                [familyKey]: {
                  humanApprovedCount: 60,
                  byMechanic: { [live]: { humanApprovedCount: 60 } },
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
        expect(slots.map((slot) => slot.familyKey)).toEqual(
          Array(count).fill(familyKey),
        );
        for (const slot of slots) {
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
        expect(plans.size).toBe(count);
        // One question per game or entry while another is left.
        const firsts = [...plans.values()].map((plan) => plan.entry.subject![0]);
        const kinds = new Set(bank.map((entry) => entry.subject![0])).size;
        expect(new Set(firsts).size).toBe(Math.min(count, kinds));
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
        }[];
      };
      const bank = load('gta').families.find(
        (f) => f.familyKey === 'mission-memory',
      )!.bank!;
      const verified = data.rows.filter((row) => row.confidence === 'verified');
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
        }[];
      };
      const bank = load('call-of-duty').families.find(
        (f) => f.familyKey === 'killstreak-recognition',
      )!.bank!;
      expect(bank.length).toBeGreaterThan(0);
      for (const entry of bank) {
        const [game] = entry.subject!;
        const cost = (name: string) =>
          data.streaks.find((s) => s.entry === game && s.name === name)!;
        const answer = cost(entry.options![0]);
        expect(answer.confidence).toBe('verified');
        expect(answer.stable).toBe(true);
        expect(entry.prompt).toContain(game);
        expect(entry.prompt).toContain(`${answer.kills} قتلة`);
        expect(entry.prompt).toContain('بدون Hardline');
        for (const option of entry.options!.slice(1)) {
          expect(cost(option).kills).not.toBe(answer.kills);
        }
      }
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
        count: 8,
        difficultyQuotas: { medium: 8 },
        catalog,
        seed: `fc-gate-1-${mechanicKey}`,
      });
      // مين أقرب also draws the D-134 types; the FC home stays one family.
      const homeSlots = result.slots.filter(
        (slot) => !CLOSEST_MODES_OPENED.has(`fifa/${slot.familyKey}`),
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
    expect(new Set(bomb.slots.map((slot) => slot.familyKey))).toEqual(
      new Set(['masked-player-card']),
    );
    for (const slot of bomb.slots) {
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
  it('keeps the 2026-12-12 proposals for the locked challenges unwired', () => {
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
    // Still locked until the owner approves: no proposal is drawn.
    for (const [scope, mechanicKey] of [
      ['overwatch', 'read-your-opponent'],
      ['valorant', 'read-your-opponent'],
      ['resident-evil', 'bomb'],
    ]) {
      expect(() => draw(scope, mechanicKey)).toThrow();
    }
    // God of War's المرحلة opens with YouTube sounds only (2026-12-12); its
    // locked proposal is still not drawn.
    expect(
      new Set(
        draw('god-of-war', 'marhala').slots.map((slot) => slot.familyKey),
      ),
    ).toEqual(new Set(['recognize-sound']));
    // The odd-ability text template and the hidden-boss «which game» angle
    // are added paused; the live bomb draw of hidden-boss is untouched.
    const ow = load('overwatch').families.find(
      (f) => f.familyKey === 'odd-ability',
    )!;
    expect(ow.status).toBe('paused');
    expect(ow.variants?.find((v) => v.key === 'ability-names')?.status).toBe(
      'paused',
    );
    const gowBomb = draw('god-of-war', 'bomb').slots.filter(
      (slot) => slot.familyKey === 'hidden-boss',
    );
    for (const slot of gowBomb) expect(slot.variantKey).not.toBe('which-game');
    const hiddenBoss = load('god-of-war').families.find(
      (f) => f.familyKey === 'hidden-boss',
    )!;
    expect(hiddenBoss.pausedFor).toContain('marhala');
    expect(
      hiddenBoss.variants?.find((v) => v.key === 'which-game')?.status,
    ).toBe('paused');
  });
});

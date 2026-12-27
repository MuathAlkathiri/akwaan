import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import { generatorAnswerModeFor } from '../domain/generation-specification';
import {
  LA_TAHRIQHA_DISH_FAMILY,
  dishRecordsPath,
} from '../domain/la-tahriqha-dishes';
import {
  familyModalityOf,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import { sourcedNumberFamilyOf } from '../domain/sourced-numbers';
import { LaTahriqhaDishService } from './la-tahriqha-dish.service';
import {
  AuthoringContextService,
  AuthoringContextUnavailableError,
} from './authoring-context.service';
import {
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';

/**
 * The Food World (owner, 2026-12-10; redesigned 2026-12-18,
 * docs/content/scopes/food/REDESIGN-2026-12-18.md).
 *
 * The manifest is the one list this suite reads: rename a Scope there and
 * forget its alias here, and this fails. It also pins what Food can and cannot
 * do today — the World and its Scopes resolve, each Scope offers exactly the
 * challenges the redesign gives it (the rest show «غير متاح»), the retired
 * `arab-cuisine` offers nothing, and لا تحرقها never opens in a Scope with no
 * owner-approved dish record.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;

describeIf('Food World registration', () => {
  const manifest = existsSync(MANIFEST)
    ? (JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
        worlds: Record<string, { profile: string; scopes: string[] }>;
        mechanics: Record<
          string,
          { category?: string; boundWorld?: string; status?: string }
        >;
      })
    : { worlds: {}, mechanics: {} };
  const foodScopes = manifest.worlds.food?.scopes ?? [];
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);

  it('registers Food with the six beta Scopes', () => {
    expect(manifest.worlds.food?.profile).toBe(
      'ai/.opencode/skills/worlds/food/WORLD.md',
    );
    expect(foodScopes).toHaveLength(6);
  });

  it('gives the World and every Food Scope an engine alias of its own key', () => {
    expect(CANONICAL_WORLD_ALIASES.food).toContain('food');
    expect(CANONICAL_WORLD_ALIASES.food).toContain('الأكل');
    for (const scopeKey of foodScopes) {
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.[0]).toBe(scopeKey);
      // A key and at least one Arabic name, so the studio never shows
      // «بلا اسم معروض» once the runtime Scope exists.
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.length).toBeGreaterThan(1);
    }
  });

  it('binds لا تحرقها to Food as its Signature', () => {
    expect(manifest.mechanics['la-tahriqha']).toMatchObject({
      category: 'SIGNATURE',
      boundWorld: 'food',
      status: 'AUTHORABLE',
    });
  });

  it.each(['read-your-opponent', 'closest', 'bomb', 'la-tahriqha'])(
    'resolves %s against every Food Scope',
    (mechanicKey) => {
      for (const scopeKey of foodScopes) {
        const context = service.resolve(
          { mechanicKey, worldKey: 'food', scopeKey },
          { quiet: true },
        );
        expect(context.worldKey).toBe('food');
        expect(context.scopeKey).toBe(scopeKey);
      }
    },
  );

  it('keeps لا تحرقها off every other World', () => {
    expect(() =>
      service.resolve(
        {
          mechanicKey: 'la-tahriqha',
          worldKey: 'cars',
          scopeKey: 'german-cars',
        },
        { quiet: true },
      ),
    ).toThrow(AuthoringContextUnavailableError);
  });

  /**
   * The redesign (owner, 2026-12-18): which challenges each Scope offers
   * through an active family. لا تحرقها only in سفرة البيت and أطباق عالمية;
   * أطباق عالمية has no اقرأ خصمك or مين أقرب family, and حلا وقهوة only
   * القنبلة (its «كم عمره؟» is paused for thin data). A challenge left out
   * shows «غير متاح» on the board. Left out everywhere: voice mimicry.
   */
  const OFFERED: Record<string, string[]> = {
    'saudi-gulf-dishes': [
      'la-tahriqha',
      'read-your-opponent',
      'closest',
      'bomb',
    ],
    'world-dishes': ['la-tahriqha', 'read-your-opponent', 'closest', 'bomb'],
    'restaurants-fast-food': ['read-your-opponent', 'closest', 'bomb'],
    'sweets-coffee': ['read-your-opponent', 'closest', 'bomb'],
    'snacks-baqala': ['read-your-opponent', 'closest', 'bomb'],
    'arab-cuisine': [],
  };

  it('offers each Scope exactly the challenges of the redesign, and none of the left-out families', () => {
    expect(Object.keys(OFFERED).sort()).toEqual([...foodScopes].sort());
    for (const scopeKey of foodScopes) {
      const families = service.resolveCanonicalFamiliesForScope({
        worldKey: 'food',
        scopeKey,
      }).families;
      const active = families.filter((family) => family.status !== 'paused');
      for (const mechanicKey of [
        'la-tahriqha',
        'read-your-opponent',
        'closest',
        'bomb',
      ]) {
        expect({
          scopeKey,
          mechanicKey,
          offered: active.some((family) =>
            ['EXCELLENT', 'GOOD'].includes(
              family.mechanicFit?.[mechanicKey] ?? '',
            ),
          ),
        }).toEqual({
          scopeKey,
          mechanicKey,
          offered: OFFERED[scopeKey].includes(mechanicKey),
        });
      }
      const keys = families.map((family) => family.familyKey);
      expect(keys).not.toContain('voice-mimic');
      // «نداءات الأكل» (owner, 2026-12-26) waits for its clips.
      for (const family of families.filter(
        ({ closestSliderMode }) => closestSliderMode === 'voice-mimic',
      ))
        expect([family.familyKey, family.status]).toEqual([
          'food-call-mimic',
          'paused',
        ]);
    }
  });

  /**
   * The redesign removed «هالشخصية لأي منتج؟» (mascots) from every Scope.
   */
  it('asks no mascot picture anywhere in Food', () => {
    for (const scopeKey of foodScopes) {
      const photo = service
        .resolveCanonicalFamiliesForScope({ worldKey: 'food', scopeKey })
        .families.find((family) => family.familyKey === 'food-photo');
      const variants = (photo?.variants ?? []).map((variant) => variant.key);
      expect({ scopeKey, mascot: variants.includes('mascot') }).toEqual({
        scopeKey,
        mascot: false,
      });
    }
  });

  /**
   * Colour recall (D-134), kept by the redesign as «لون الغلاف / الكوب» in
   * البقالة and مطاعمنا only; paused elsewhere. It is the existing mode,
   * exactly as in anime, cars and football: the anime key (never the puzzle
   * composer's `colour-recall`), `colour-hue` on the family and every
   * variant, the picture retrieved and its hue measured from that picture.
   */
  const COLOUR_SCOPES = [
    'restaurants-fast-food',
    'snacks-baqala',
    'saudi-gulf-dishes',
    'world-dishes',
    'sweets-coffee',
  ];

  it('gives البقالة and مطاعمنا colour recall through the existing colour-hue path, and pauses it elsewhere', () => {
    for (const scopeKey of foodScopes) {
      if (!COLOUR_SCOPES.includes(scopeKey)) {
        const colour = service
          .resolveCanonicalFamiliesForScope({ worldKey: 'food', scopeKey })
          .families.find(
            (family) => family.familyKey === 'character-colour-recall',
          );
        expect({ scopeKey, status: colour?.status ?? 'paused' }).toEqual({
          scopeKey,
          status: 'paused',
        });
        continue;
      }
      const families = service.resolveCanonicalFamiliesForScope({
        worldKey: 'food',
        scopeKey,
      }).families;
      expect(families.map((family) => family.familyKey)).not.toContain(
        'colour-recall',
      );
      const colour = families.find(
        (family) => family.familyKey === 'character-colour-recall',
      );
      expect({ scopeKey, found: Boolean(colour) }).toEqual({
        scopeKey,
        found: true,
      });
      expect(colour).toMatchObject({
        closestSliderMode: 'colour-hue',
        evidenceType: 'image',
        status: 'active',
        mechanicFit: expect.objectContaining({ closest: 'EXCELLENT' }),
      });
      expect(colour!.variants?.length).toBeGreaterThan(0);
      for (const variant of colour!.variants ?? []) {
        expect(variant.closestSliderMode).toBe('colour-hue');
      }
      // The hue is the picture's, never asserted from memory, and the
      // question names the part; colours the wheel cannot hold are refused.
      expect(colour!.description).toContain('يقيسها المحرك من الصورة');
      expect(colour!.description).toContain('البني');
    }
  });

  it('lands a Food مين أقرب slot on colour-hue with a required picture', () => {
    for (const scopeKey of COLOUR_SCOPES) {
      const catalog = service.resolveCanonicalFamiliesForScope({
        worldKey: 'food',
        scopeKey,
      });
      const slots = allocateCreativeSlots({
        worldKey: 'food',
        scopeKey,
        mechanicKey: 'closest',
        count: 2,
        difficultyQuotas: { medium: 2 },
        catalog,
        seed: `food-colour-${scopeKey}`,
        // Asked for by name: other Closest families (order-position) are
        // active in some Food Scopes since 2026-12-10.
        scopeConstraints: { allowedFamilyKeys: ['character-colour-recall'] },
      }).slots;
      expect(slots.length).toBe(2);
      for (const slot of slots) {
        expect([scopeKey, slot.familyKey, slot.closestSliderMode]).toEqual([
          scopeKey,
          'character-colour-recall',
          'colour-hue',
        ]);
        expect(slot.creativeAngle).toContain('SLIDER: colour-hue.');
        expect(
          resolveMediaRequirements({
            mechanicKey: 'closest',
            familyModality: familyModalityOf({ assignedSlot: slot }),
          }),
        ).toMatchObject([
          { slotKey: 'item-image', mediaType: 'image', required: true },
        ]);
      }
    }
  });

  it('names the reason of every paused Food family', () => {
    for (const scopeKey of foodScopes) {
      const families = service.resolveCanonicalFamiliesForScope({
        worldKey: 'food',
        scopeKey,
      }).families;
      for (const family of families.filter((f) => f.status === 'paused')) {
        expect({
          scopeKey,
          family: family.familyKey,
          reason: Boolean(family.pausedReason),
        }).toEqual({ scopeKey, family: family.familyKey, reason: true });
      }
      const dish = families.find(
        (family) => family.familyKey === LA_TAHRIQHA_DISH_FAMILY,
      );
      if (dish?.status === 'paused') {
        expect(dish.pausedReason).toContain(dishRecordsPath(scopeKey));
      }
    }
  });

  /**
   * The two sourced «مين أقرب» families (2026-12-10): active in the catalog
   * only because the engine draws their numbers from Data's files. Each
   * catalog variant is a template of the registry entry, so a slot never
   * reaches the model without a record. The redesign keeps نصيب الفرد in
   * سفرة البيت only; in أطباق عالمية and the retired مطبخ عربي the registry
   * entry stays but the family is paused.
   */
  it('opens food-per-capita and big-mac-index only where the engine sources their numbers', () => {
    const expected: Record<string, string[]> = {};
    const pausedButSourced: Record<string, string[]> = {
      'arab-cuisine': ['food-per-capita'],
      'saudi-gulf-dishes': ['food-per-capita'],
      'world-dishes': ['food-per-capita'],
      // Dropped in the owner's family review, 2026-12-26.
      'restaurants-fast-food': ['big-mac-index'],
    };
    for (const scopeKey of foodScopes) {
      const families = service.resolveCanonicalFamiliesForScope({
        worldKey: 'food',
        scopeKey,
      }).families;
      for (const familyKey of ['food-per-capita', 'big-mac-index']) {
        const family = families.find((f) => f.familyKey === familyKey);
        const sourced = sourcedNumberFamilyOf(scopeKey, familyKey, 'closest');
        if ((pausedButSourced[scopeKey] ?? []).includes(familyKey)) {
          expect(family).toMatchObject({ status: 'paused' });
          expect(family!.pausedReason).toBeTruthy();
          expect(sourced).toBeDefined();
          continue;
        }
        if (!(expected[scopeKey] ?? []).includes(familyKey)) {
          expect({
            scopeKey,
            familyKey,
            found: Boolean(family || sourced),
          }).toEqual({ scopeKey, familyKey, found: false });
          continue;
        }
        expect(family).toMatchObject({
          status: 'active',
          closestSliderMode: 'numeric-range',
        });
        expect(family!.pausedReason).toBeUndefined();
        expect(sourced).toBeDefined();
        expect(existsSync(resolve(ROOT, sourced!.datasetPath))).toBe(true);
        for (const variant of family!.variants ?? [])
          expect(sourced!.variants[variant.key]).toBeDefined();
      }
    }
  });

  // Generatable since 2026-12-10: composed from approved dish records, so the
  // model writes nothing (`domain/la-tahriqha-dishes.ts`).
  it('generates لا تحرقها in its own answer mode', () => {
    expect(generatorAnswerModeFor('la-tahriqha')).toBe('la_tahriqha');
  });

  /**
   * The family opens by the owner's decision, and only where the Scope holds
   * at least one owner-approved dish record: flip it to active with none and
   * this fails. A Scope may hold approved records while the family stays
   * paused (the owner has not opened it yet).
   */
  it('never opens the family in a Scope with no approved dish', () => {
    const dishes = new LaTahriqhaDishService({
      get: (key: string) =>
        key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined,
    } as unknown as ConfigService);
    for (const scopeKey of foodScopes) {
      const family = service
        .resolveCanonicalFamiliesForScope({ worldKey: 'food', scopeKey })
        .families.find((f) => f.familyKey === LA_TAHRIQHA_DISH_FAMILY)!;
      if (family.status !== 'paused') {
        expect({
          scopeKey,
          approved: dishes.records(scopeKey).length > 0,
        }).toEqual({ scopeKey, approved: true });
      }
    }
  });
});

describe('the server image', () => {
  it('ships the Food dish records the engine reads at runtime', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { readFileSync } = require('fs') as typeof import('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { join } = require('path') as typeof import('path');
    const dockerfile = readFileSync(
      join(__dirname, '../../../../Dockerfile'),
      'utf8',
    );
    expect(dockerfile).toContain(
      '/app/content-sources/food ./content-sources/food',
    );
  });
});

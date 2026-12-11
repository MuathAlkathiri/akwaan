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
 * The Food World skeleton (owner, 2026-12-10).
 *
 * The six Scope keys are provisional until the Families role proposes the
 * final ones, so the manifest is the one list this suite reads: rename a Scope
 * there and forget its alias here, and this fails. It also pins what Food can
 * and cannot do today — the World and its Scopes resolve, each Scope carries
 * لا تحرقها and its Gate 1 families, colour recall for مين أقرب (owner,
 * 2026-12-10, after Gate 1), and لا تحرقها never opens in a Scope with no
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
   * Gate 1 (owner, 2026-12-10): every Scope carries لا تحرقها plus the approved
   * angles for اقرأ خصمك, مين أقرب and القنبلة, one family per mechanic or
   * more. Left out: voice mimicry anywhere in Food.
   */
  it('offers each Scope its approved families, and none of the left-out ones', () => {
    for (const scopeKey of foodScopes) {
      const families = service.resolveCanonicalFamiliesForScope({
        worldKey: 'food',
        scopeKey,
      }).families;
      const dish = families.find(
        (family) => family.familyKey === LA_TAHRIQHA_DISH_FAMILY,
      );
      expect(dish?.mechanicFit?.['la-tahriqha']).toBe('EXCELLENT');
      for (const mechanicKey of ['read-your-opponent', 'closest', 'bomb']) {
        expect({
          scopeKey,
          mechanicKey,
          offered: families.some((family) =>
            ['EXCELLENT', 'GOOD'].includes(
              family.mechanicFit?.[mechanicKey] ?? '',
            ),
          ),
        }).toEqual({ scopeKey, mechanicKey, offered: true });
      }
      const keys = families.map((family) => family.familyKey);
      expect(keys).not.toContain('voice-mimic');
      expect(
        families.some((family) => family.closestSliderMode === 'voice-mimic'),
      ).toBe(false);
    }
  });

  /**
   * Colour recall joined مين أقرب in Food after Gate 1 (owner, 2026-12-10):
   * a product's packaging, a chain's box or logo, the colour of a dish or a
   * part of it. It is the existing mode, exactly as in anime, cars and
   * football (D-134): the anime key (never the puzzle composer's
   * `colour-recall`), `colour-hue` on the family and every variant, the
   * picture retrieved and its hue measured from that picture.
   */
  it('gives every Food Scope colour recall through the existing colour-hue path', () => {
    for (const scopeKey of foodScopes) {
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
    for (const scopeKey of foodScopes) {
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
   * reaches the model without a record.
   */
  it('opens food-per-capita and big-mac-index only where the engine sources their numbers', () => {
    const expected: Record<string, string[]> = {
      'saudi-gulf-dishes': ['food-per-capita'],
      'arab-cuisine': ['food-per-capita'],
      'world-dishes': ['food-per-capita'],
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

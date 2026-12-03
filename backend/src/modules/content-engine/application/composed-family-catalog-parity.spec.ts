import { readFileSync } from 'fs';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { AuthoringContextService } from './authoring-context.service';
import {
  BOMB_VARIANTS,
  composeBomb,
  type BombFamily,
} from '../domain/composed-bomb';

/**
 * The catalogue's word and the engine's word for a composed family must be
 * the same word.
 *
 * A composed family is drawn by the engine, so its question is fixed by the
 * catalogue and the item is rejected if it asks anything else. That makes the
 * catalogue and the composer two halves of one statement, in two places, in
 * two languages — and nothing held them together. The wording of
 * `squad-edition` was changed in the composer alone, and every card in the
 * next batch was auto-rejected with FIXED_PROMPT_NOT_USED, after the batch had
 * been paid for (owner, 2026-12-01).
 */
describe('composed families, as the catalogue declares them', () => {
  const manifest = JSON.parse(
    readFileSync(
      join(__dirname, '../../../../../ai/.opencode/authoring-manifest.json'),
      'utf8',
    ),
  ) as { worlds: Record<string, { scopes?: string[] }> };

  const service = new AuthoringContextService({
    get: () => undefined,
  } as unknown as ConfigService);

  const declared: {
    worldKey: string;
    scopeKey: string;
    familyKey: BombFamily;
    variants: { key: string; prompt?: string }[];
  }[] = [];

  for (const [worldKey, world] of Object.entries(manifest.worlds ?? {})) {
    for (const scopeKey of world.scopes ?? []) {
      let families;
      try {
        families = service.resolveCanonicalFamiliesForScope({
          worldKey,
          scopeKey,
        }).families;
      } catch {
        // A Scope with no profile on disk declares nothing; that is its own
        // test's business, not this one's.
        continue;
      }
      for (const family of families) {
        if (!(family.familyKey in BOMB_VARIANTS)) continue;
        declared.push({
          worldKey,
          scopeKey,
          familyKey: family.familyKey as BombFamily,
          variants: [...(family.variants ?? [])],
        });
      }
    }
  }

  it('finds the composed families in the catalogue at all', () => {
    // Guards the loop above: a manifest this test cannot read would make
    // every assertion below pass over an empty list.
    expect(declared.length).toBeGreaterThan(0);
  });

  it.each(declared)(
    'declares $familyKey in $worldKey/$scopeKey with the templates the engine draws',
    ({ familyKey, variants }) => {
      const engine = [...(BOMB_VARIANTS[familyKey] as readonly string[])];
      expect(variants.map((variant) => variant.key).sort()).toEqual(
        engine.slice().sort(),
      );
    },
  );

  it.each(
    declared.flatMap((entry) =>
      entry.variants
        .filter((variant) => variant.prompt)
        .map((variant) => ({ ...entry, variant })),
    ),
  )(
    'asks in $familyKey/$variant.key exactly what the catalogue fixed',
    ({ familyKey, variant }) => {
      // Several seeds: a family that draws from a pool can word itself by
      // what it drew, and one seed would not show it.
      for (let i = 0; i < 8; i += 1) {
        let item;
        try {
          item = composeBomb(familyKey, `parity:${i}`, variant.key);
        } catch {
          // A family that declines to draw says nothing about its wording.
          continue;
        }
        expect(item.prompt).toBe(variant.prompt);
      }
    },
  );
});

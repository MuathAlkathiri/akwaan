import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AuthoringContextService } from './authoring-context.service';
import { ComposedVisualService } from './composed-visual.service';
import {
  isComposedFamily,
  type ComposedFamily,
} from '../domain/composed-visuals';

/**
 * A family the catalogue offers must be a family the engine can draw.
 *
 * A composed family needs no model: the engine builds it from a record it
 * holds. Where it holds no record for that Scope it can only decline, and the
 * planner — which reads the catalogue, not the record — keeps drawing it. The
 * owner met this as four different errors in one sitting, one per family,
 * with nothing in common to go on (2026-12-01):
 *
 *   no recorded final to ask winner-by-edition about in world-cup
 *
 * `status: "paused"` is the catalogue's own answer to this, and it is a
 * product decision with a reason written beside it. This test only holds the
 * catalogue to it: offer the family and it must draw, or pause it and say
 * why. The one thing it forbids is offering a family that cannot be built.
 */
describe('every composed family a Scope offers', () => {
  const manifest = JSON.parse(
    readFileSync(
      join(__dirname, '../../../../../ai/.opencode/authoring-manifest.json'),
      'utf8',
    ),
  ) as { worlds: Record<string, { scopes?: string[] }> };

  const authoring = new AuthoringContextService({
    get: () => undefined,
  } as unknown as ConfigService);
  const composer = new ComposedVisualService();

  const offered: {
    worldKey: string;
    scopeKey: string;
    familyKey: ComposedFamily;
  }[] = [];
  for (const [worldKey, world] of Object.entries(manifest.worlds ?? {})) {
    for (const scopeKey of world.scopes ?? []) {
      let families;
      try {
        families = authoring.resolveCanonicalFamiliesForScope({
          worldKey,
          scopeKey,
        }).families;
      } catch {
        // A Scope with no profile on disk offers nothing; that is its own
        // test's business.
        continue;
      }
      for (const family of families) {
        // Paused is the deliberate "not yet", and it carries its reason.
        if (family.status === 'paused') continue;
        // Authored families are written by a model and are not this test's
        // business; only the ones the engine draws itself are.
        if (!isComposedFamily(family.familyKey)) continue;
        offered.push({ worldKey, scopeKey, familyKey: family.familyKey });
      }
    }
  }

  it('finds families to check at all', () => {
    // Guards the loop: a manifest this test cannot read would make every
    // assertion below pass over an empty list.
    expect(offered.length).toBeGreaterThan(20);
  });

  it.each(offered)(
    'draws $familyKey in $worldKey/$scopeKey, or is paused with a reason',
    async ({ worldKey, scopeKey, familyKey }) => {
      // Several seeds: a family drawn from a pool can decline on one draw and
      // succeed on the next, and a family that declines on every seed is the
      // one this test is about.
      const failures: string[] = [];
      for (let i = 0; i < 8; i += 1) {
        try {
          const item = await composer.compose(familyKey, `can-draw:${i}`, {
            mechanicKey: 'bomb',
            scopeKey,
          });
          if (item) return;
        } catch (error) {
          failures.push((error as Error).message);
        }
      }
      throw new Error(
        `${worldKey}/${scopeKey} offers "${familyKey}" and the engine cannot draw it: ` +
          `${failures[0] ?? 'it declined on every seed'}. ` +
          `Either record the data it needs, or pause it with a pausedReason.`,
      );
    },
  );
});

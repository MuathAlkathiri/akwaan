import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { ConfigService } from '@nestjs/config';
import { AuthoringContextService } from './authoring-context.service';
import { RecipeQuestionService } from './recipe-question.service';
import { RecipeCompositor } from './recipe-compositor.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { RECIPE_PROMPTS } from '../domain/recipe-combine';
import { parseRecipeImage } from '../domain/canonical-family.types';
import type { FamilyRecipeImage } from '../domain/canonical-family.types';

/**
 * A template that says its picture is a drawn recipe must name a dataset the
 * engine can draw from, and fix the same question the engine writes — the
 * lesson of `composed-family-catalog-parity.spec.ts`, kept for recipes.
 */
describe('recipe templates, as the catalogue declares them', () => {
  const ROOT = resolve(__dirname, '../../../../..');
  const manifest = JSON.parse(
    readFileSync(join(ROOT, 'ai/.opencode/authoring-manifest.json'), 'utf8'),
  ) as { worlds: Record<string, { scopes?: string[] }> };
  const service = new AuthoringContextService({
    get: () => undefined,
  } as unknown as ConfigService);
  const recipes = new RecipeQuestionService(
    new RecipeCompositor(new SvgRasterizer()),
    undefined,
    {
      get: (key: string) =>
        key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined,
    } as unknown as ConfigService,
  );

  const declared: {
    where: string;
    variant: string;
    prompt?: string;
    recipeImage: FamilyRecipeImage;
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
        continue;
      }
      for (const family of families)
        for (const variant of family.variants ?? [])
          if (variant.recipeImage)
            declared.push({
              where: `${worldKey}/${scopeKey}/${family.familyKey}`,
              variant: variant.key,
              prompt: variant.prompt,
              recipeImage: variant.recipeImage,
            });
    }
  }

  it('finds Resident Evil’s two recipe templates', () => {
    expect(declared.map((d) => `${d.where}:${d.variant}`).sort()).toEqual([
      'video-games/resident-evil/survival-recipes:ingredients',
      'video-games/resident-evil/survival-recipes:missing-ingredient',
    ]);
  });

  it.each(declared)(
    '$where:$variant draws from a dataset with a recipe to ask',
    ({ recipeImage }) => {
      const { plans, unplanned } = recipes.planBatch({
        jobId: 'catalog',
        slots: [{ familyKey: 'f', recipeImage }],
      });
      expect(unplanned).toEqual([]);
      expect(plans.size).toBe(1);
    },
  );

  it.each(declared)(
    '$where:$variant fixes the question the engine writes',
    ({ prompt, recipeImage }) => {
      expect(prompt).toBe(RECIPE_PROMPTS[recipeImage.hidden]);
    },
  );

  it('refuses a malformed declaration', () => {
    expect(parseRecipeImage({ dataset: '../x.json', hidden: 'input' })).toBe(
      null,
    );
    expect(
      parseRecipeImage({
        dataset: 'content-sources/a/../../etc.json',
        hidden: 'input',
      }),
    ).toBe(null);
    expect(
      parseRecipeImage({ dataset: 'content-sources/a/b.json', hidden: 'x' }),
    ).toBe(null);
    expect(
      parseRecipeImage({
        dataset: 'content-sources/a/b.json',
        hidden: 'result',
        extra: 1,
      }),
    ).toBe(null);
    expect(
      parseRecipeImage({
        dataset: 'content-sources/a/b.json',
        hidden: 'result',
      }),
    ).toEqual({ dataset: 'content-sources/a/b.json', hidden: 'result' });
  });
});

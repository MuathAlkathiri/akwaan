import { Injectable } from '@nestjs/common';
import type { CraftingItemPlan } from '../domain/minecraft-crafting';
import type { RecipePicture } from '../domain/recipe-picture';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import {
  CRAFTING_LAYOUT,
  RecipeCompositionError,
  RecipeCompositor,
} from './recipe-compositor.service';

export { CRAFTING_LAYOUT };
export const CraftingCompositionError = RecipeCompositionError;

/** A Crafting grid plan as the recipe compositor draws it. */
export function craftingRecipePicture(plan: CraftingItemPlan): RecipePicture {
  return {
    layout: 'minecraft-crafting-grid',
    cells: plan.cells,
    result: plan.recipe.result,
    count: plan.recipe.count,
    hidden: plan.missingIndex,
  };
}

/**
 * Minecraft's Crafting grid (D-127), drawn by the general recipe compositor
 * (`minecraft-crafting-grid` layout). Kept as its own class so the crafting
 * question service and its wiring stay as they are; the picture is the same
 * byte for byte (`recipe-compositor.parity.spec.ts`).
 */
@Injectable()
export class MinecraftCraftingComposer {
  private readonly recipes: RecipeCompositor;

  constructor(rasterizer: SvgRasterizer) {
    this.recipes = new RecipeCompositor(rasterizer);
  }

  /**
   * The grid with the plan's cell left empty and marked as the one asked.
   * `icons` maps an item id to its PNG; every drawn item must have one.
   */
  buildSvg(plan: CraftingItemPlan, icons: ReadonlyMap<string, Buffer>): string {
    return this.recipes.buildSvg(craftingRecipePicture(plan), icons);
  }

  async compose(
    plan: CraftingItemPlan,
    icons: ReadonlyMap<string, Buffer>,
  ): Promise<Buffer> {
    return this.recipes.compose(craftingRecipePicture(plan), icons);
  }
}

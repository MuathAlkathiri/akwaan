import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { RecipeQuestionService } from './recipe-question.service';
import { MinecraftCraftingQuestionService } from './minecraft-crafting-question.service';

/**
 * Minecraft's Crafting grid moved from its own slot check (`scope minecraft`,
 * `family crafting-grid`) to the recipe compositor, which reads the family's
 * `recipeImage`. The move must not change one pick: these entity ids are what
 * the old `MinecraftCraftingQuestionService.planBatch` chose for the same
 * jobs, recorded before it was removed.
 */
describe('Minecraft Crafting planning through the recipe compositor', () => {
  const ROOT = resolve(__dirname, '../../../../..');
  const config = {
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService;
  const service = new RecipeQuestionService(
    undefined,
    undefined,
    config,
    new MinecraftCraftingQuestionService(undefined, undefined, config),
  );
  const grid = {
    familyKey: 'crafting-grid',
    recipeImage: {
      dataset: 'content-sources/video-games/minecraft/crafting-recipes.json',
      hidden: 'input' as const,
    },
  };
  const slots = [grid, { familyKey: 'mob-drops' }, grid, grid];
  const picks = (jobId: string, usedEntityIds?: string[]) => {
    const { plans, unplanned } = service.planBatch({
      jobId,
      slots,
      usedEntityIds,
    });
    expect(unplanned).toEqual([]);
    return [...plans].map(([ordinal, planned]) => {
      expect(planned.kind).toBe('minecraft-crafting-grid');
      return `${ordinal}=${planned.plan.entityId}`;
    });
  };

  it.each([
    [
      'pin-a',
      undefined,
      [
        '0=composed:minecraft-crafting:crossbow:2',
        '2=composed:minecraft-crafting:beehive:4',
        '3=composed:minecraft-crafting:dispenser:4',
      ],
    ],
    [
      'pin-b',
      undefined,
      [
        '0=composed:minecraft-crafting:cartography_table:0',
        '2=composed:minecraft-crafting:blast_furnace:6',
        '3=composed:minecraft-crafting:bow:1',
      ],
    ],
    [
      'pin-c',
      ['composed:minecraft-crafting:minecraft:bow:3'],
      [
        '0=composed:minecraft-crafting:detector_rail:4',
        '2=composed:minecraft-crafting:cake:0',
        '3=composed:minecraft-crafting:mushroom_stew:2',
      ],
    ],
    [
      'pin-b',
      [
        'composed:minecraft-crafting:bow:1',
        'composed:minecraft-crafting:cartography_table:0',
      ],
      [
        '0=composed:minecraft-crafting:lantern:4',
        '2=composed:minecraft-crafting:cartography_table:1',
        '3=composed:minecraft-crafting:grindstone:0',
      ],
    ],
  ])('job %s (used %j) picks what it always did', (jobId, used, expected) => {
    expect(picks(jobId, used)).toEqual(expected);
  });

  it('plans nothing for a crafting-grid family that declares no recipe', () => {
    const { plans, unplanned } = service.planBatch({
      jobId: 'pin-a',
      slots: [{ familyKey: 'crafting-grid' }],
    });
    expect(plans.size).toBe(0);
    expect(unplanned).toEqual([]);
  });
});

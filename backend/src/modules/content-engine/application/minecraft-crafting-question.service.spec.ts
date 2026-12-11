import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { MinecraftCraftingQuestionService } from './minecraft-crafting-question.service';
import {
  CRAFTING_PROMPT,
  planCraftingItem,
} from '../domain/minecraft-crafting';
import {
  CRAFTING_LAYOUT,
  MinecraftCraftingComposer,
} from './minecraft-crafting-composer.service';
import type { ComposedVisualService } from './composed-visual.service';
import { SvgRasterizer, isPng } from '../infrastructure/svg-rasterizer';

const ROOT = resolve(__dirname, '../../../../..');
const config = {
  get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
} as unknown as ConfigService;

function setup(composer?: MinecraftCraftingComposer) {
  const storePicture = jest.fn(async () => ({
    media: { type: 'image', assets: [{ url: '/uploads/grid.png' }] },
  }));
  const service = new MinecraftCraftingQuestionService(
    composer ?? new MinecraftCraftingComposer(new SvgRasterizer()),
    { storePicture } as unknown as ComposedVisualService,
    config,
  );
  return { service, storePicture };
}

/** One grid, planned as the recipe compositor plans a crafting-grid slot. */
const planFor = (service: MinecraftCraftingQuestionService, jobId: string) =>
  planCraftingItem({
    dataset: service.dataset()!,
    seed: `${jobId}:0`,
    takenRecipes: new Set(),
    takenAnswers: new Set(),
    used: new Set(),
  })!;

describe('MinecraftCraftingQuestionService', () => {
  it('builds a typed-answer item with the English answer first and the drawn grid', async () => {
    const { service, storePicture } = setup();
    const plan = planFor(service, 'job-2');
    const built = await service.build({
      plan,
      raw: {
        prompt: `وش الناقص عشان تطلع ${plan.resultName}؟`,
        acceptedAnswers: ['ترجمة غلط تماما'],
      },
      seed: 'job-2:0',
      target: { mechanicKey: 'bomb', scopeKey: 'minecraft' },
    });
    expect(built.draft.answerPayload).toEqual({
      mode: 'match',
      acceptedAnswers: [plan.answerName],
    });
    // The model's wording is never used (D-127 amendment): the fixed
    // sentence, which never names the result the picture already shows.
    expect((built.draft.prompt as { ar: string }).ar).toBe(CRAFTING_PROMPT);
    expect((built.draft.prompt as { ar: string }).ar).not.toContain(
      plan.resultName,
    );
    expect(built.draft.media).toEqual({
      type: 'image',
      assets: [{ url: '/uploads/grid.png' }],
    });
    expect(built.authoring.craftingGrid).toEqual(
      expect.objectContaining({
        recipeId: plan.recipe.id,
        missingIndex: plan.missingIndex,
        promptSource: 'fixed',
      }),
    );
    expect(built.authoring.composedVisual).toEqual(
      expect.objectContaining({ familyKey: 'crafting-grid' }),
    );
    const [png, alt] = storePicture.mock.calls[0] as unknown as [
      Buffer,
      string,
    ];
    expect(isPng(png)).toBe(true);
    expect(alt).not.toContain(plan.answerName);
  });

  it('records why when the grid cannot be drawn', async () => {
    const composer = {
      compose: jest.fn(async () => {
        throw new Error('boom');
      }),
    } as unknown as MinecraftCraftingComposer;
    const { service } = setup(composer);
    const plan = planFor(service, 'job-3');
    const built = await service.build({
      plan,
      raw: {},
      seed: 'job-3:0',
      target: { mechanicKey: 'bomb', scopeKey: 'minecraft' },
    });
    expect(built.draft.media).toBeUndefined();
    expect(
      (built.authoring.composedVisual as { failureReason?: string })
        .failureReason,
    ).toMatch(/CRAFTING_COMPOSITION_FAILED/);
  });
});

describe('MinecraftCraftingComposer', () => {
  it('leaves the asked slot empty and marked, and draws every other item', () => {
    const { service } = setup();
    const plan = planFor(service, 'job-4');
    const svg = new MinecraftCraftingComposer(new SvgRasterizer()).buildSvg(
      plan,
      service.icons(),
    );
    const drawn = plan.cells.filter(
      (item, index) => item && index !== plan.missingIndex,
    ).length;
    // The grid's items plus the result.
    expect(svg.match(/<image /g)).toHaveLength(drawn + 1);
    expect(svg).toContain(`stroke="${CRAFTING_LAYOUT.ask}"`);
    expect(svg).toContain('>?</text>');
  });

  it('refuses to draw an item it has no icon for', () => {
    const { service } = setup();
    const plan = planFor(service, 'job-5');
    expect(() =>
      new MinecraftCraftingComposer(new SvgRasterizer()).buildSvg(
        plan,
        new Map(),
      ),
    ).toThrow(/icon missing/);
  });
});

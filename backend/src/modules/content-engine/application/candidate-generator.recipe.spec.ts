import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { RecipeQuestionService } from './recipe-question.service';
import { RecipeCompositor } from './recipe-compositor.service';
import { MinecraftCraftingQuestionService } from './minecraft-crafting-question.service';
import { MinecraftCraftingComposer } from './minecraft-crafting-composer.service';
import type { ComposedVisualService } from './composed-visual.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { CRAFTING_PROMPT } from '../domain/minecraft-crafting';
import { RECIPE_PROMPTS } from '../domain/recipe-combine';
import { CandidateParseError } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';

/**
 * A batch with recipe slots, end to end through the generator: the engine
 * picks each recipe before the model is asked, the model's words keep only
 * their spellings, and the stored item carries the engine's question and
 * picture — for Minecraft's grid (D-127) and Resident Evil's combining
 * (D-137) alike, both declared by their family's `recipeImage`.
 */
describe('CandidateGeneratorService — recipe slots', () => {
  const ROOT = resolve(__dirname, '../../../../..');
  const config = {
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService;

  const context = (
    scopeKey: string,
    mechanicKey: string,
  ): ResolvedAuthoringContext =>
    ({
      mechanicKey,
      worldKey: 'video-games',
      scopeKey,
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      sources: {} as never,
      canonicalFamilies: {},
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    }) as unknown as ResolvedAuthoringContext;

  const slot = (
    slotIndex: number,
    familyKey: string,
    recipeImage: { dataset: string; hidden: 'input' | 'result' },
    variantKey?: string,
  ) => ({
    slotIndex,
    familyKey,
    familyNameAr: 'ع',
    evidenceType: 'image',
    imageAcquisition: 'retrieve',
    mode: 'exploitation',
    difficulty: 'medium',
    cognitiveTask: 't',
    creativeAngle: 'a',
    mechanicFit: 'EXCELLENT',
    selectionReason: 'r',
    recipeImage,
    ...(variantKey ? { variantKey } : {}),
  });

  async function run(input: {
    scopeKey: string;
    mechanicKey?: string;
    slots: ReturnType<typeof slot>[];
    reply: unknown[];
    existingEntityIds?: string[];
  }) {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({ candidates: input.reply }),
      usage: { promptTokens: 50, completionTokens: 100 },
    }));
    const storePicture = jest.fn(async () => ({
      media: { type: 'image', assets: [{ url: '/uploads/recipe.png' }] },
    }));
    const composed = { storePicture } as unknown as ComposedVisualService;
    const rasterizer = new SvgRasterizer();
    const crafting = new MinecraftCraftingQuestionService(
      new MinecraftCraftingComposer(rasterizer),
      composed,
      config,
    );
    const recipes = new RecipeQuestionService(
      new RecipeCompositor(rasterizer),
      composed,
      config,
      crafting,
    );
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      {
        reserve: jest.fn(async () => ({ reservedMicros: 1000 })),
        settle: jest.fn(async () => ({ actualMicros: 800 })),
      } as never,
      config,
      { generateText } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      recipes,
    );
    await generator.generate({
      jobId: 'recipe-job',
      leaseEpoch: 1,
      attempt: 1,
      context: context(input.scopeKey, input.mechanicKey ?? 'bomb'),
      count: input.slots.length,
      existingEntityIds: input.existingEntityIds,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'video-games',
          scopeKey: input.scopeKey,
          mechanicKey: input.mechanicKey ?? 'bomb',
          count: input.slots.length,
        }),
        slots: input.slots,
      } as never,
    } as never);
    const stored = (
      updateOne.mock.calls as unknown as Array<
        [
          unknown,
          {
            $set?: { draft?: Record<string, unknown>; authoring?: unknown };
            $setOnInsert?: {
              draft?: Record<string, unknown>;
              authoring?: unknown;
            };
          },
        ]
      >
    ).map(([, update]) => update.$set ?? update.$setOnInsert ?? {});
    return { stored, generateText, storePicture };
  }

  const RE = {
    dataset: 'content-sources/video-games/resident-evil/recipes.json',
    hidden: 'input' as const,
  };
  const MC = {
    dataset: 'content-sources/video-games/minecraft/crafting-recipes.json',
    hidden: 'input' as const,
  };

  it('stores a Resident Evil recipe with the engine’s question, answer and picture', async () => {
    const { stored, generateText, storePicture } = await run({
      scopeKey: 'resident-evil',
      slots: [slot(0, 'survival-recipes', RE, 'missing-ingredient')],
      // The model's own question and a translation are dropped; its
      // Arabic-letter spelling of the answer is kept.
      reply: [
        {
          slotIndex: 0,
          prompt: 'سؤال من عند الموديل',
          acceptedAnswers: ['بارود', 'باتري', 'إليكترونك قادجت'],
        },
      ],
    });
    const brief = JSON.stringify((generateText.mock.calls[0] as unknown[])[0]);
    expect(brief).toContain('ENGINE-DRAWN RECIPE');
    expect(stored).toHaveLength(1);
    const { draft, authoring } = stored[0] as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    };
    expect(draft.prompt).toEqual({ ar: RECIPE_PROMPTS.input });
    const answers = (draft.answerPayload as { acceptedAnswers: string[] })
      .acceptedAnswers;
    const recipe = authoring.recipeImage as {
      answerItem: string;
      recipeId: string;
    };
    expect([
      'battery',
      'electronic-gadget',
      'high-grade-gunpowder-yellow',
      'high-grade-gunpowder-white',
    ]).toContain(recipe.answerItem);
    expect(answers).not.toContain('بارود');
    if (recipe.answerItem === 'battery') expect(answers).toContain('باتري');
    expect(storePicture).toHaveBeenCalledTimes(1);
    expect(draft.media).toBeDefined();
  });

  it('stores a Minecraft grid through the same path, declared by its family', async () => {
    const { stored } = await run({
      scopeKey: 'minecraft',
      slots: [slot(0, 'crafting-grid', MC)],
      reply: [{ slotIndex: 0, prompt: 'x', acceptedAnswers: [] }],
    });
    expect(stored).toHaveLength(1);
    const { draft, authoring } = stored[0] as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    };
    expect(draft.prompt).toEqual({ ar: CRAFTING_PROMPT });
    expect(authoring.craftingGrid).toBeDefined();
    expect(
      (draft.metadata as { entityId: string }).entityId.startsWith(
        'composed:minecraft-crafting:',
      ),
    ).toBe(true);
  });

  it('gives المرحلة four engine options and the slot’s band (D-123)', async () => {
    const { stored } = await run({
      scopeKey: 'resident-evil',
      mechanicKey: 'marhala',
      slots: [
        // A one-item mixed batch is planned easy.
        {
          ...slot(
            0,
            'survival-recipes',
            { ...RE, hidden: 'result' },
            'ingredients',
          ),
          difficulty: 'easy',
        },
      ],
      reply: [
        {
          slotIndex: 0,
          options: [{ id: 'a', label: 'Invented Ammo' }],
          difficultyJustification: 'needs the colour rule',
        },
      ],
    });
    const { draft, authoring } = stored[0] as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    };
    expect(draft.prompt).toEqual({ ar: RECIPE_PROMPTS.result });
    const payload = draft.answerPayload as {
      mode: string;
      options: Array<{ id: string; label: { ar: string } }>;
      correctOptionId: string;
    };
    expect(payload.mode).toBe('multiple_choice');
    expect(payload.options).toHaveLength(4);
    const labels = payload.options.map((o) => o.label.ar);
    expect(labels).not.toContain('Invented Ammo');
    expect(new Set(labels).size).toBe(4);
    // The band is the slot's own, never the model's.
    expect(draft.mechanicPayload).toEqual({ marhalaDifficulty: 'easy' });
    expect(authoring.difficultyJustification).toBe('needs the colour rule');
  });

  it('leaves the Minecraft grid out of المرحلة (DO_NOT_FORCE there)', async () => {
    await expect(
      run({
        scopeKey: 'minecraft',
        mechanicKey: 'marhala',
        slots: [slot(0, 'crafting-grid', MC)],
        reply: [],
      }),
    ).rejects.toMatchObject({ code: 'CRAFTING_GRID_EXHAUSTED' });
  });

  it('refuses a batch it cannot fill before asking the model', async () => {
    await expect(
      run({
        scopeKey: 'resident-evil',
        slots: [0, 1, 2, 3].map((i) =>
          slot(i, 'survival-recipes', RE, 'missing-ingredient'),
        ),
        reply: [],
      }),
    ).rejects.toThrow(CandidateParseError);
    await expect(
      run({
        scopeKey: 'resident-evil',
        slots: [0, 1, 2, 3].map((i) =>
          slot(i, 'survival-recipes', RE, 'missing-ingredient'),
        ),
        reply: [],
      }),
    ).rejects.toMatchObject({ code: 'RECIPE_IMAGE_EXHAUSTED' });
  });
});

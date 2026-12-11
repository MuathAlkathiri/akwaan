import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FamilyRecipeImage } from '../domain/canonical-family.types';
import {
  combineBrief,
  combineClaim,
  combineOptions,
  combinePrompt,
  combineRecipePicture,
  planCombineItem,
  readCombineDataset,
  settleCombineAcceptedAnswers,
  type CombineDataset,
  type CombineItemPlan,
} from '../domain/recipe-combine';
import {
  planCraftingItem,
  type CraftingItemPlan,
} from '../domain/minecraft-crafting';
import type { RecipeLayoutKey } from '../domain/recipe-picture';
import { ComposedVisualService } from './composed-visual.service';
import { craftingRecipePicture } from './minecraft-crafting-composer.service';
import { MinecraftCraftingQuestionService } from './minecraft-crafting-question.service';
import { RecipeCompositor } from './recipe-compositor.service';

export interface RecipeSlotLike {
  familyKey?: string | null;
  variantKey?: string | null;
  difficulty?: string | null;
  recipeImage?: FamilyRecipeImage | null;
}

interface PlannedBase {
  dataset: string;
  familyKey: string;
  variantKey?: string;
  /** المرحلة's band, from the slot (D-123: answered from 4 options). */
  marhalaBand?: 'easy' | 'medium' | 'hard';
}

const MARHALA = 'marhala';

/** The dataset as one challenge sees it: without the recipes it leaves out. */
function forChallenge(
  dataset: CombineDataset,
  mechanicKey: string | undefined,
): CombineDataset {
  if (!mechanicKey) return dataset;
  return {
    ...dataset,
    recipes: dataset.recipes.filter(
      (recipe) => !recipe.notFor?.includes(mechanicKey),
    ),
  };
}

/** A recipe slot's plan; its kind is its dataset's layout. */
export type PlannedRecipe =
  | (PlannedBase & { kind: 'combine-row'; plan: CombineItemPlan })
  | (PlannedBase & {
      kind: 'minecraft-crafting-grid';
      plan: CraftingItemPlan;
    });

export interface RecipeBuiltCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
  mediaPlan?: unknown[];
  mediaReviewRevision?: number;
}

/** The typed-answer cap the match parser enforces. */
const ANSWER_CAP = 10;

/** A slot whose template draws its picture through the recipe compositor. */
export function isRecipeSlot(slot: RecipeSlotLike | undefined): boolean {
  return Boolean(slot?.recipeImage?.dataset);
}

interface LoadedDataset {
  dataset: CombineDataset;
  icons: Map<string, Buffer>;
}

/**
 * Recipe questions for any Scope that ships a recipe dataset (recipe
 * compositor): the engine picks the recipe and the hidden spot before the
 * model is asked, the model words only the accepted answers, and the engine
 * draws the picture — the pattern of the Minecraft Crafting grid (D-127) and
 * the FC card (D-116). The model never names an item or gives a picture.
 */
@Injectable()
export class RecipeQuestionService {
  private readonly loaded = new Map<string, LoadedDataset | null>();
  private readonly layouts = new Map<string, RecipeLayoutKey | null>();

  constructor(
    @Optional() private readonly compositor?: RecipeCompositor,
    @Optional() private readonly composed?: ComposedVisualService,
    @Optional() private readonly config?: ConfigService,
    @Optional()
    private readonly craftingGrids?: MinecraftCraftingQuestionService,
  ) {}

  /** The layout a dataset declares, or null when it is missing or unknown. */
  layoutOf(path: string): RecipeLayoutKey | null {
    if (this.layouts.has(path)) return this.layouts.get(path)!;
    const file = join(this.authoringRoot(), path);
    let layout: RecipeLayoutKey | null = null;
    if (existsSync(file)) {
      const raw = JSON.parse(readFileSync(file, 'utf8')) as {
        layout?: unknown;
      };
      if (
        raw?.layout === 'combine-row' ||
        raw?.layout === 'minecraft-crafting-grid'
      )
        layout = raw.layout;
    }
    this.layouts.set(path, layout);
    return layout;
  }

  /**
   * The dataset with its icons read from disk. An item whose picture file is
   * missing loses its icon, so no recipe that draws it is ever planned.
   */
  load(path: string): LoadedDataset | null {
    if (this.loaded.has(path)) return this.loaded.get(path)!;
    const file = join(this.authoringRoot(), path);
    let result: LoadedDataset | null = null;
    if (existsSync(file)) {
      const dataset = readCombineDataset(
        JSON.parse(readFileSync(file, 'utf8')) as unknown,
      );
      if (dataset) {
        const icons = new Map<string, Buffer>();
        const items: CombineDataset['items'] = {};
        for (const [id, item] of Object.entries(dataset.items)) {
          const iconFile = item.icon ? join(dirname(file), item.icon) : '';
          if (iconFile && existsSync(iconFile)) {
            icons.set(id, readFileSync(iconFile));
            items[id] = item;
          } else {
            const { icon: _missing, ...rest } = item;
            void _missing;
            items[id] = rest;
          }
        }
        result = { dataset: { ...dataset, items }, icons };
      }
    }
    this.loaded.set(path, result);
    return result;
  }

  /**
   * One plan per recipe slot, seeded by the job. A slot with no recipe left
   * is reported and the caller refuses the batch before any spend.
   */
  planBatch(input: {
    jobId: string;
    slots: ReadonlyArray<RecipeSlotLike | undefined>;
    usedEntityIds?: readonly string[];
    /** المرحلة needs four options per item, so a recipe without them is not planned. */
    mechanicKey?: string;
  }): {
    plans: Map<number, PlannedRecipe>;
    unplanned: number[];
    /** The unplanned slots that are Crafting grids (D-127's own refusal). */
    unplannedCraftingGrids: number[];
  } {
    const plans = new Map<number, PlannedRecipe>();
    const unplanned: number[] = [];
    const unplannedCraftingGrids: number[] = [];
    const used = new Set(input.usedEntityIds ?? []);
    const taken = new Map<
      string,
      { results: Set<string>; answers: Set<string> }
    >();
    input.slots.forEach((slot, ordinal) => {
      if (!slot || !isRecipeSlot(slot)) return;
      const { dataset: path, hidden } = slot.recipeImage!;
      if (!taken.has(path))
        taken.set(path, { results: new Set(), answers: new Set() });
      const seen = taken.get(path)!;
      const marhala = input.mechanicKey === MARHALA;
      const base = {
        dataset: path,
        familyKey: slot.familyKey ?? '',
        ...(slot.variantKey ? { variantKey: slot.variantKey } : {}),
        ...(marhala
          ? {
              marhalaBand: (['easy', 'medium', 'hard'].includes(
                slot.difficulty ?? '',
              )
                ? slot.difficulty
                : 'medium') as 'easy' | 'medium' | 'hard',
            }
          : {}),
      };
      if (this.layoutOf(path) === 'minecraft-crafting-grid') {
        // Minecraft's grid (D-127): one ingredient emptied, by its own rules.
        // It is answered by typing; المرحلة (options, D-123) is paused for it.
        const dataset =
          hidden === 'input' && !marhala
            ? this.craftingGrids?.dataset(path)
            : null;
        const grid = dataset
          ? planCraftingItem({
              dataset,
              seed: `${input.jobId}:${ordinal}`,
              takenRecipes: seen.results,
              takenAnswers: seen.answers,
              used,
            })
          : null;
        if (grid)
          plans.set(ordinal, {
            ...base,
            kind: 'minecraft-crafting-grid',
            plan: grid,
          });
        else {
          unplanned.push(ordinal);
          unplannedCraftingGrids.push(ordinal);
        }
        return;
      }
      const loaded = this.load(path);
      // A recipe its dataset leaves out of this challenge is never drawn.
      const dataset = loaded
        ? forChallenge(loaded.dataset, input.mechanicKey)
        : null;
      const planned = dataset
        ? planCombineItem({
            dataset,
            hidden,
            seed: `${input.jobId}:${ordinal}`,
            takenResults: seen.results,
            takenAnswers: seen.answers,
            used,
          })
        : null;
      // المرحلة is answered from four options (D-123): a recipe the dataset
      // cannot give three wrong ones for is refused like an empty slot.
      const plan =
        planned &&
        (!marhala || combineOptions(planned, dataset!, 'eligibility') !== null)
          ? planned
          : null;
      if (!plan) {
        unplanned.push(ordinal);
        return;
      }
      plans.set(ordinal, { ...base, kind: 'combine-row', plan });
    });
    return { plans, unplanned, unplannedCraftingGrids };
  }

  brief(planned: PlannedRecipe): string {
    if (planned.kind === 'minecraft-crafting-grid')
      return this.craftingGrids!.brief(planned.plan);
    const brief = combineBrief(planned.plan);
    return planned.marhalaBand
      ? `${brief}\n    المرحلة (D-123): the engine writes the four options from the game's own items; return no options. Return difficultyJustification for band "${planned.marhalaBand}".`
      : brief;
  }

  /** The picture's markup: for review samples and tests. */
  svg(planned: PlannedRecipe): string {
    if (planned.kind === 'minecraft-crafting-grid') {
      if (!this.compositor || !this.craftingGrids)
        throw new Error('recipe compositor or crafting service missing');
      return this.compositor.buildSvg(
        craftingRecipePicture(planned.plan),
        this.craftingGrids.icons(planned.dataset),
      );
    }
    const loaded = this.load(planned.dataset);
    if (!this.compositor || !loaded)
      throw new Error('recipe compositor or dataset missing');
    return this.compositor.buildSvg(
      combineRecipePicture(planned.plan),
      loaded.icons,
    );
  }

  /** The candidate: the model's spellings where they hold, the game's recipe. */
  async build(input: {
    planned: PlannedRecipe;
    raw: unknown;
    target: { mechanicKey: string; scopeKey: string };
    /** The slot's seed (`jobId:ordinal`), as the Crafting grid records it. */
    seed?: string;
  }): Promise<RecipeBuiltCandidate> {
    const { planned } = input;
    if (planned.kind === 'minecraft-crafting-grid')
      return this.craftingGrids!.build({
        plan: planned.plan,
        raw: input.raw,
        seed: input.seed ?? '',
        target: input.target,
        dataset: planned.dataset,
      });
    const { plan } = planned;
    const raw = (input.raw ?? {}) as Record<string, unknown>;
    // المرحلة's options come from the recipes المرحلة may ask, so a recipe
    // left out of it never turns up as a give-away wrong option either.
    const loadedDataset = this.load(planned.dataset)?.dataset;
    const dataset =
      loadedDataset && planned.marhalaBand
        ? forChallenge(loadedDataset, MARHALA)
        : loadedDataset;
    const items = Object.values(dataset?.items ?? {});
    const acceptedAnswers = settleCombineAcceptedAnswers(
      plan,
      raw.acceptedAnswers,
      items.map((item) => item.name),
      dataset?.items[plan.answerItem]?.aliases ?? [],
      ANSWER_CAP,
    );
    const prompt = combinePrompt(plan);
    const seed = input.seed ?? plan.entityId;
    const choice =
      planned.marhalaBand && dataset
        ? combineOptions(plan, dataset, seed)
        : null;
    if (planned.marhalaBand && !choice)
      throw new Error(`no four options for ${plan.entityId}`);
    const draft: Record<string, unknown> = {
      prompt: { ar: prompt },
      answerPayload: choice
        ? {
            mode: 'multiple_choice',
            options: choice.options.map((option) => ({
              id: option.id,
              label: { ar: option.label },
            })),
            correctOptionId: choice.correctOptionId,
          }
        : { mode: 'match', acceptedAnswers },
      ...(planned.marhalaBand
        ? { mechanicPayload: { marhalaDifficulty: planned.marhalaBand } }
        : {}),
      metadata: {
        notes: `${plan.game} recipe ${plan.recipe.id} drawn by the engine with ${plan.spot === 'result' ? 'the result' : `ingredient ${plan.spot}`} hidden; the question is fixed.`,
        entityId: plan.entityId,
      },
    };
    const picture = await this.picture(planned, input.target);
    if (picture.media) draft.media = picture.media;
    const authoring: Record<string, unknown> = {
      ...(planned.marhalaBand
        ? {
            difficultyJustification:
              typeof raw.difficultyJustification === 'string' &&
              raw.difficultyJustification.trim()
                ? raw.difficultyJustification.trim()
                : `Engine band ${planned.marhalaBand}: ${plan.game} recipe ${plan.recipe.id}.`,
          }
        : {}),
      concept:
        typeof raw.concept === 'string' && raw.concept.trim()
          ? raw.concept.trim()
          : `Recipe · ${plan.resultName} (${plan.spot === 'result' ? 'result' : `without ${plan.answerName}`})`,
      recipeImage: {
        dataset: planned.dataset,
        recipeId: plan.recipe.id,
        spot: plan.spot,
        answerItem: plan.answerItem,
        game: plan.game,
        sources: plan.sources,
        recipeSource: plan.recipe.source,
        promptSource: 'fixed',
        // Kept for review only: the model's own wording is never shown.
        ...(typeof raw.prompt === 'string' && raw.prompt.trim()
          ? { modelPrompt: raw.prompt.trim() }
          : {}),
      },
      // Read by the orchestrator and the screen: the picture is the
      // engine's, and an item without it is blocked.
      composedVisual: {
        familyKey: planned.familyKey,
        variant: planned.variantKey ?? null,
        variantKey: planned.variantKey ?? null,
        ...(picture.failureReason
          ? { failureReason: picture.failureReason }
          : {}),
      },
    };
    return {
      draft,
      factualClaims: [combineClaim(plan)],
      authoring,
      ...(picture.governed
        ? {
            mediaPlan: picture.governed.mediaPlan,
            mediaReviewRevision: picture.governed.mediaReviewRevision || 1,
          }
        : {}),
    };
  }

  /** Draws the recipe and stores it as the item's picture. */
  async picture(
    planned: Extract<PlannedRecipe, { kind: 'combine-row' }>,
    target: { mechanicKey: string; scopeKey: string },
  ): Promise<Awaited<ReturnType<ComposedVisualService['storePicture']>>> {
    const loaded = this.load(planned.dataset);
    if (!this.compositor || !this.composed || !loaded)
      return { failureReason: 'RECIPE_COMPOSER_NOT_CONFIGURED' };
    const { plan } = planned;
    try {
      const png = await this.compositor.compose(
        combineRecipePicture(plan),
        loaded.icons,
      );
      return await this.composed.storePicture(
        png,
        plan.spot === 'result'
          ? `وصفة من ${plan.game}: مكوّنات والناتج مخفي`
          : `وصفة ${plan.resultName} من ${plan.game} وفيها مكوّن ناقص`,
        { ...target, familyModality: 'image' },
      );
    } catch (error) {
      return {
        failureReason:
          (error as { code?: string })?.code ??
          `RECIPE_COMPOSITION_FAILED: ${(error as Error).message}`,
      };
    }
  }

  private authoringRoot(): string {
    const configured = this.config
      ?.get<string>('ENGINE_AUTHORING_ROOT')
      ?.trim();
    let root = configured ? resolve(configured) : process.cwd();
    if (!configured) {
      for (let i = 0; i < 6; i += 1) {
        if (existsSync(join(root, 'ai/.opencode/authoring-manifest.json')))
          break;
        root = dirname(root);
      }
    }
    return root;
  }
}

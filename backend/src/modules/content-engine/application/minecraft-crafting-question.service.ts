import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CRAFTING_DATASET_PATH,
  craftingBrief,
  craftingClaim,
  isCraftingGridSlot,
  planCraftingItem,
  readCraftingDataset,
  settleCraftingAcceptedAnswers,
  settleCraftingPrompt,
  type CraftingDataset,
  type CraftingItemPlan,
} from '../domain/minecraft-crafting';
import { ComposedVisualService } from './composed-visual.service';
import { MinecraftCraftingComposer } from './minecraft-crafting-composer.service';

export interface CraftingSlotLike {
  familyKey?: string | null;
}

export interface CraftingBuiltCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
  mediaPlan?: unknown[];
  mediaReviewRevision?: number;
}

/** The typed-answer cap the match parser enforces. */
const ANSWER_CAP = 10;

/**
 * Minecraft «طاولة التصنيع» (D-127): the engine picks the recipe and the
 * missing slot before the model is asked, the model words the question, and
 * the engine draws the grid — the FC card pattern (D-116).
 */
@Injectable()
export class MinecraftCraftingQuestionService {
  private datasetCache?: CraftingDataset | null;
  private iconCache?: Map<string, Buffer>;

  constructor(
    @Optional() private readonly composer?: MinecraftCraftingComposer,
    @Optional() private readonly composed?: ComposedVisualService,
    @Optional() private readonly config?: ConfigService,
  ) {}

  dataset(): CraftingDataset | null {
    if (this.datasetCache !== undefined) return this.datasetCache;
    const file = join(this.authoringRoot(), CRAFTING_DATASET_PATH);
    this.datasetCache = existsSync(file)
      ? readCraftingDataset(JSON.parse(readFileSync(file, 'utf8')) as unknown)
      : null;
    return this.datasetCache;
  }

  icons(): Map<string, Buffer> {
    if (this.iconCache) return this.iconCache;
    const dataset = this.dataset();
    const folder = dirname(join(this.authoringRoot(), CRAFTING_DATASET_PATH));
    const icons = new Map<string, Buffer>();
    for (const [item, meta] of Object.entries(dataset?.items ?? {})) {
      if (!meta.icon) continue;
      const file = join(folder, meta.icon);
      if (existsSync(file)) icons.set(item, readFileSync(file));
    }
    this.iconCache = icons;
    return icons;
  }

  /**
   * One plan per crafting slot, seeded by the job. A slot with no recipe
   * left is reported and the caller refuses the batch before any spend.
   */
  planBatch(input: {
    jobId: string;
    scopeKey: string;
    slots: ReadonlyArray<CraftingSlotLike | undefined>;
    usedEntityIds?: readonly string[];
  }): { plans: Map<number, CraftingItemPlan>; unplanned: number[] } {
    const plans = new Map<number, CraftingItemPlan>();
    const unplanned: number[] = [];
    const ordinals = input.slots
      .map((slot, ordinal) =>
        isCraftingGridSlot(input.scopeKey, slot?.familyKey) ? ordinal : -1,
      )
      .filter((ordinal) => ordinal >= 0);
    if (!ordinals.length) return { plans, unplanned };
    const dataset = this.dataset();
    const takenRecipes = new Set<string>();
    const takenAnswers = new Set<string>();
    const used = new Set(input.usedEntityIds ?? []);
    for (const ordinal of ordinals) {
      const plan = dataset
        ? planCraftingItem({
            dataset,
            seed: `${input.jobId}:${ordinal}`,
            takenRecipes,
            takenAnswers,
            used,
          })
        : null;
      if (plan) plans.set(ordinal, plan);
      else unplanned.push(ordinal);
    }
    return { plans, unplanned };
  }

  brief(plan: CraftingItemPlan): string {
    return craftingBrief(plan);
  }

  /** The candidate: the model's words where they hold, the game's recipe. */
  async build(input: {
    plan: CraftingItemPlan;
    raw: unknown;
    seed: string;
    target: { mechanicKey: string; scopeKey: string };
  }): Promise<CraftingBuiltCandidate> {
    const { plan, seed } = input;
    const raw = (input.raw ?? {}) as Record<string, unknown>;
    const otherNames = Object.values(this.dataset()?.items ?? {}).map(
      (item) => item.name,
    );
    const acceptedAnswers = settleCraftingAcceptedAnswers(
      plan,
      raw.acceptedAnswers,
      otherNames,
      ANSWER_CAP,
    );
    const settled = settleCraftingPrompt(
      plan,
      raw.prompt,
      seed,
      acceptedAnswers,
      { itemNames: otherNames, writtenAnswers: raw.acceptedAnswers },
    );
    const draft: Record<string, unknown> = {
      prompt: { ar: settled.prompt },
      answerPayload: { mode: 'match', acceptedAnswers },
      metadata: {
        notes: `Minecraft Java ${plan.gameVersion} recipe ${plan.recipe.id} drawn by the engine with slot ${plan.missingIndex} empty; question worded by the model (${settled.source}).`,
        entityId: plan.entityId,
      },
    };
    const picture = await this.picture(plan, input.target);
    if (picture.media) draft.media = picture.media;
    const authoring: Record<string, unknown> = {
      concept:
        typeof raw.concept === 'string' && raw.concept.trim()
          ? raw.concept.trim()
          : `Crafting · ${plan.resultName} without ${plan.answerName}`,
      craftingGrid: {
        recipeId: plan.recipe.id,
        result: plan.recipe.result,
        missingIndex: plan.missingIndex,
        answerItem: plan.answerItem,
        gameVersion: plan.gameVersion,
        sources: plan.sources,
        promptSource: settled.source,
        ...(settled.reason ? { promptFallbackReason: settled.reason } : {}),
        ...(settled.source === 'template' && typeof raw.prompt === 'string'
          ? { modelPrompt: raw.prompt }
          : {}),
      },
      // Read by the orchestrator and the screen: the picture is the
      // engine's, and an item without it is blocked.
      composedVisual: {
        familyKey: 'crafting-grid',
        variant: 'missing-ingredient',
        variantKey: 'missing-ingredient',
        ...(picture.failureReason
          ? { failureReason: picture.failureReason }
          : {}),
      },
    };
    return {
      draft,
      factualClaims: [craftingClaim(plan)],
      authoring,
      ...(picture.governed
        ? {
            mediaPlan: picture.governed.mediaPlan,
            mediaReviewRevision: picture.governed.mediaReviewRevision || 1,
          }
        : {}),
    };
  }

  /** Draws the grid and stores it as the item's picture. */
  async picture(
    plan: CraftingItemPlan,
    target: { mechanicKey: string; scopeKey: string },
  ): Promise<Awaited<ReturnType<ComposedVisualService['storePicture']>>> {
    if (!this.composer || !this.composed)
      return { failureReason: 'CRAFTING_COMPOSER_NOT_CONFIGURED' };
    try {
      const png = await this.composer.compose(plan, this.icons());
      return await this.composed.storePicture(
        png,
        `شبكة Crafting لـ${plan.resultName} وفيها خانة ناقصة`,
        { ...target, familyModality: 'image' },
      );
    } catch (error) {
      return {
        failureReason:
          (error as { code?: string })?.code ??
          `CRAFTING_COMPOSITION_FAILED: ${(error as Error).message}`,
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

import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { LocalImageStorageService } from '../../../common/uploads/local-image-storage.service';
import { FcCard } from '../../world-content/schemas/fc-card.schema';
import { COMPOSED_ENTITY_PREFIX } from '../domain/content-identity.policy';
import {
  FC_STAT_NAMES,
  enrichFcCards,
  type FcCardEnrichment,
  type FcComparisonCard,
  fcCardBrief,
  fcQuestionDeck,
  isFcCardFamily,
  planFcCardItem,
  settleFcAcceptedAnswers,
  settleFcOptions,
  settleFcPrompt,
  type FcBand,
  type FcCardItemPlan,
} from '../domain/fc-card-angles';
import type { FcCardRecord } from '../domain/fc-card.policy';
import type { FactVerificationResult } from '../domain/fact-verification.types';
import { verifyFcCardClaims } from '../domain/fc-card-facts';
import { ComposedVisualService } from './composed-visual.service';
import { FcCardComposer, type FcCardLayers } from './fc-card-composer.service';

/** A stored card: the record plus where each of its layers lives. */
type StoredFcCard = FcCardRecord & {
  layers?: {
    frame?: { url?: string };
    face?: { url?: string };
    flag?: { url?: string };
    league?: { url?: string };
    club?: { url?: string };
    playStyles?: Array<{ url?: string } | undefined>;
  };
};

export interface FcSlotLike {
  familyKey?: string | null;
  variantKey?: string;
  difficulty?: string;
}

export interface FcBuiltCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
  mediaPlan?: unknown[];
  mediaReviewRevision?: number;
}

/** Data's full names and ordinary PlayStyles for FC27 (repo-relative). */
export const FC_ENRICHMENT_PATH =
  'content-sources/video-games/fifa/fc27-fullnames-playstyles.json';

/** Data's full FC27 Icon list: flag, position, rating (repo-relative). */
export const FC_ICON_LIST_PATH =
  'content-sources/video-games/fifa/fc27-icons-list.json';

/** Data's Arabic display names, for angle-7 slider ends (repo-relative). */
export const FC_AR_NAMES_PATH =
  'content-sources/video-games/fifa/fc27-ar-names.json';

/** Data's per-card gender and fame tier for FC27 (repo-relative). */
export const FC_CARD_META_PATH =
  'content-sources/video-games/fifa/fc27-card-meta.json';

/** The typed-answer cap the marhala parser enforces (COMBO_MAX_ACCEPTED_ANSWERS). */
const COMBO_CAP = 10;

/**
 * FC card questions (video-games/fifa): the engine picks the card and the
 * answer, the model words the question, the engine draws the card.
 */
@Injectable()
export class FcCardQuestionService {
  private deckCache?: { at: number; cards: StoredFcCard[] };
  private iconListCache?: FcComparisonCard[];

  constructor(
    @Optional()
    @InjectModel(FcCard.name)
    private readonly cards?: Model<FcCard>,
    @Optional() private readonly composer?: FcCardComposer,
    @Optional() private readonly storage?: LocalImageStorageService,
    @Optional() private readonly composed?: ComposedVisualService,
    @Optional() private readonly config?: ConfigService,
  ) {}

  /**
   * Data's per-card additions (DATA.md): full names and ordinary PlayStyles,
   * read from the repository beside the card set. Absent file, no additions.
   */
  private enrichment(): FcCardEnrichment[] {
    const root = this.authoringRoot();
    return [FC_ENRICHMENT_PATH, FC_CARD_META_PATH, FC_AR_NAMES_PATH].flatMap(
      (path) => readEnrichmentFile(join(root, path)),
    );
  }

  /** The full FC27 Icon list, outfield only, for angle 1's twin check. */
  private iconList(): FcComparisonCard[] {
    if (!this.iconListCache)
      this.iconListCache = readIconList(
        join(this.authoringRoot(), FC_ICON_LIST_PATH),
      );
    return this.iconListCache;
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

  /**
   * The fact check of an FC card question: its claims against the stored
   * cards they name (see verifyFcCardClaims). `null` for any other question.
   */
  async verify(candidate: {
    authoring?: unknown;
    factualClaims?: readonly string[] | null;
  }): Promise<FactVerificationResult | null> {
    const stamp = (candidate.authoring as { fcCard?: { cardId?: unknown } })
      ?.fcCard;
    if (typeof stamp?.cardId !== 'string' || !this.cards) return null;
    const claims = candidate.factualClaims ?? [];
    const ids = [
      ...new Set(
        claims.flatMap((claim) => claim.match(/\bfc\d{2}:\d+\b/g) ?? []),
      ),
    ];
    const rows = (await this.cards
      .find({ cardId: { $in: ids } })
      .lean()
      .exec()) as unknown as FcCardRecord[];
    return verifyFcCardClaims({
      claims,
      records: new Map(rows.map((row) => [row.cardId, row])),
    });
  }

  /** Cards a question may use, with their stored layers (D-112, D-117). */
  async deck(): Promise<StoredFcCard[]> {
    if (this.deckCache && Date.now() - this.deckCache.at < 10 * 60_000)
      return this.deckCache.cards;
    if (!this.cards) return [];
    const rows = (await this.cards
      .find({ edition: 'fc27' })
      .lean()
      .exec()) as unknown as StoredFcCard[];
    const enriched = enrichFcCards(rows, this.enrichment());
    const valid = new Set(fcQuestionDeck(enriched).map((card) => card.cardId));
    const cards = enriched
      .filter((row) => valid.has(row.cardId) && row.layers?.frame?.url)
      .sort((a, b) => a.cardId.localeCompare(b.cardId));
    this.deckCache = { at: Date.now(), cards };
    return cards;
  }

  /**
   * One plan per FC slot of the batch, seeded by the job so a recovered job
   * plans the same cards. A slot that cannot be planned is reported, not
   * silently dropped: the caller refuses the batch before any money is spent.
   */
  async planBatch(input: {
    jobId: string;
    mechanicKey: string;
    scopeKey: string;
    slots: ReadonlyArray<FcSlotLike | undefined>;
  }): Promise<{ plans: Map<number, FcCardItemPlan>; unplanned: number[] }> {
    const plans = new Map<number, FcCardItemPlan>();
    const unplanned: number[] = [];
    if (input.scopeKey !== 'fifa') return { plans, unplanned };
    const fcOrdinals = input.slots
      .map((slot, ordinal) => (isFcCardFamily(slot?.familyKey) ? ordinal : -1))
      .filter((ordinal) => ordinal >= 0);
    if (!fcOrdinals.length) return { plans, unplanned };
    const deck = await this.deck();
    const iconList = this.iconList();
    const taken = new Set<string>();
    for (const ordinal of fcOrdinals) {
      const slot = input.slots[ordinal]!;
      const band = (
        ['easy', 'medium', 'hard'].includes(slot.difficulty ?? '')
          ? slot.difficulty
          : 'medium'
      ) as FcBand;
      const plan = planFcCardItem({
        familyKey: slot.familyKey!,
        mechanicKey: input.mechanicKey,
        variantKey: slot.variantKey,
        band,
        deck,
        seed: `${input.jobId}:${ordinal}`,
        taken,
        iconList,
      });
      if (plan) plans.set(ordinal, plan);
      else unplanned.push(ordinal);
    }
    return { plans, unplanned };
  }

  brief(plan: FcCardItemPlan): string {
    return fcCardBrief(plan);
  }

  /** The candidate: the model's words where they hold, the engine's facts. */
  async build(input: {
    plan: FcCardItemPlan;
    raw: unknown;
    seed: string;
    target: { mechanicKey: string; scopeKey: string };
  }): Promise<FcBuiltCandidate> {
    const { plan, seed } = input;
    const raw = (input.raw ?? {}) as Record<string, unknown>;
    const settled = settleFcPrompt(plan, raw.prompt, seed);
    const concept =
      typeof raw.concept === 'string' && raw.concept.trim()
        ? raw.concept.trim()
        : `${plan.angle} · ${plan.card.name}`;
    const answer = plan.answer;
    const entityId = `${COMPOSED_ENTITY_PREFIX}fc:${plan.angle}:${plan.cardId}${
      answer.kind === 'value'
        ? `:${answer.stat}`
        : plan.starsOf
          ? `:${plan.starsOf}`
          : ''
    }`;
    const notes = `FC27 card ${plan.cardId} composed by the engine; question worded by the model (${settled.source}).`;
    let draft: Record<string, unknown>;
    const authoring: Record<string, unknown> = { concept };
    const fcCard: Record<string, unknown> = {
      cardId: plan.cardId,
      edition: plan.card.edition,
      rarity: plan.card.rarity,
      angle: plan.angle,
      band: plan.band,
      hide: plan.hide,
      promptSource: settled.source,
      ...(settled.reason ? { promptFallbackReason: settled.reason } : {}),
      ...(typeof raw.prompt === 'string' && settled.source === 'template'
        ? { modelPrompt: raw.prompt }
        : {}),
      ...plan.notes,
    };

    if (answer.kind === 'name') {
      const acceptedAnswers = settleFcAcceptedAnswers(
        plan,
        raw.acceptedAnswers,
        COMBO_CAP,
      );
      draft = {
        prompt: { ar: settled.prompt },
        answerPayload: { mode: 'match', acceptedAnswers },
      };
    } else if (answer.kind === 'choice') {
      const settledOptions = settleFcOptions(plan, raw.options, seed);
      fcCard.optionsSource = settledOptions.source;
      draft = {
        prompt: { ar: settled.prompt },
        answerPayload: {
          mode: 'multiple_choice',
          options: settledOptions.options.map((option) => ({
            id: option.id,
            label: { ar: option.label },
          })),
          correctOptionId: settledOptions.correctOptionId,
        },
      };
      // The model's reasons, re-keyed to where its options landed. A reason
      // for an option the engine replaced is dropped, not guessed.
      const byLabel = new Map(
        settledOptions.options.map((option) => [
          option.label.toLowerCase(),
          option.id,
        ]),
      );
      const modelOptions = new Map(
        (Array.isArray(raw.options) ? raw.options : []).map((option) => [
          String((option as { id?: unknown })?.id ?? ''),
          String((option as { label?: unknown })?.label ?? '').toLowerCase(),
        ]),
      );
      const rationale = (
        Array.isArray(raw.distractorRationale) ? raw.distractorRationale : []
      )
        .map((entry) => {
          const label = modelOptions.get(
            String((entry as { optionId?: unknown })?.optionId ?? ''),
          );
          const optionId = label ? byLabel.get(label) : undefined;
          const why = String((entry as { why?: unknown })?.why ?? '').trim();
          return optionId && why && optionId !== settledOptions.correctOptionId
            ? { optionId, why }
            : null;
        })
        .filter((entry): entry is { optionId: string; why: string } =>
          Boolean(entry),
        );
      const seen = new Set<string>();
      authoring.distractorRationale = rationale.filter((entry) =>
        seen.has(entry.optionId) ? false : (seen.add(entry.optionId), true),
      );
      const confidence = raw.estimatedConfidence as
        { band?: unknown; why?: unknown } | undefined;
      if (confidence && typeof confidence.band === 'string') {
        authoring.estimatedConfidence = {
          band: confidence.band.trim(),
          why: String(confidence.why ?? '').trim(),
        };
      }
    } else {
      const slider = answer.slider;
      draft = {
        prompt: { ar: settled.prompt },
        answerPayload: { mode: 'closest', correctValue: answer.value },
        mechanicPayload: {
          closestSlider: {
            mode: 'numeric-range',
            min: slider.min,
            max: slider.max,
            step: slider.step,
            ...(slider.leftAnchor && slider.rightAnchor
              ? {
                  leftAnchor: slider.leftAnchor,
                  rightAnchor: slider.rightAnchor,
                }
              : {}),
          },
        },
      };
      authoring.answerBasis = 'reasoning';
      authoring.playerReasoningStrategy =
        typeof raw.playerReasoningStrategy === 'string' &&
        raw.playerReasoningStrategy.trim()
          ? raw.playerReasoningStrategy.trim()
          : `Read the card's rating, position and the five other stats, then place ${FC_STAT_NAMES[answer.stat].code}.`;
      authoring.domainDescription = answer.references
        ? `${FC_STAT_NAMES[answer.stat].code} on an FC27 card, between ${answer.references[0].name} ${answer.references[0].value} and ${answer.references[1].name} ${answer.references[1].value}`
        : `${FC_STAT_NAMES[answer.stat].code} on an FC27 Gold or Icon card, ${slider.min} to ${slider.max}`;
      authoring.stepsFromMin = (answer.value - slider.min) / slider.step;
    }
    // المرحلة carries its band; no other FC angle has one.
    if (plan.mechanicKey === 'marhala') {
      draft.mechanicPayload = {
        ...((draft.mechanicPayload as Record<string, unknown>) ?? {}),
        marhalaDifficulty: plan.band,
      };
      authoring.difficultyJustification =
        typeof raw.difficultyJustification === 'string' &&
        raw.difficultyJustification.trim()
          ? raw.difficultyJustification.trim()
          : `Engine band ${plan.band}: hidden ${plan.hide.join(', ')}.`;
    }
    draft.metadata = { notes, entityId, source: plan.card.source };

    const picture = await this.picture(plan, input.target);
    authoring.fcCard = fcCard;
    // Read by the orchestrator and the screen: the picture is the engine's,
    // and an item without it is blocked.
    authoring.composedVisual = {
      familyKey: plan.familyKey,
      variant: plan.angle,
      variantKey: plan.angle,
      cardId: plan.cardId,
      ...(answer.kind === 'value' ? { value: answer.value } : {}),
      ...(picture.failureReason
        ? { failureReason: picture.failureReason }
        : {}),
    };
    if (picture.media) draft.media = picture.media;
    return {
      draft,
      factualClaims: plan.factualClaims,
      authoring,
      ...(picture.governed
        ? {
            mediaPlan: picture.governed.mediaPlan,
            mediaReviewRevision: picture.governed.mediaReviewRevision || 1,
          }
        : {}),
    };
  }

  /** Draws the card with the plan's slots left empty, and stores it. */
  async picture(
    plan: FcCardItemPlan,
    target: { mechanicKey: string; scopeKey: string },
  ): Promise<Awaited<ReturnType<ComposedVisualService['storePicture']>>> {
    if (!this.composer || !this.storage || !this.composed)
      return { failureReason: 'FC_CARD_COMPOSER_NOT_CONFIGURED' };
    try {
      const png = await this.render(plan);
      if (!Buffer.isBuffer(png)) return png;
      return await this.composed.storePicture(png, altText(plan), {
        ...target,
        familyModality: 'image',
      });
    } catch (error) {
      return {
        failureReason:
          (error as { code?: string })?.code ??
          `FC_CARD_COMPOSITION_FAILED: ${(error as Error).message}`,
      };
    }
  }

  /** The PNG of the plan's card, for the batch and for a reviewer's copy. */
  async render(
    plan: FcCardItemPlan,
  ): Promise<Buffer | { failureReason: string }> {
    if (!this.composer || !this.storage)
      return { failureReason: 'FC_CARD_COMPOSER_NOT_CONFIGURED' };
    const stored = plan.card as StoredFcCard;
    const read = async (url?: string) =>
      url
        ? ((await this.storage!.readByUrl(url))?.bytes ?? undefined)
        : undefined;
    const frame = await read(stored.layers?.frame?.url);
    if (!frame) return { failureReason: 'FC_CARD_LAYER_MISSING: frame' };
    // An EA card face shows PlayStyle+ only; an ordinary PlayStyle Data
    // records is knowledge about the card, not a badge on it.
    const plusLayers = await Promise.all(
      stored.playStyles.map((style, index) =>
        style.plus ? read(stored.layers?.playStyles?.[index]?.url) : undefined,
      ),
    );
    const layers: FcCardLayers = {
      frame,
      face: await read(stored.layers?.face?.url),
      flag: await read(stored.layers?.flag?.url),
      league: await read(stored.layers?.league?.url),
      club: await read(stored.layers?.club?.url),
      playStyles: plusLayers.filter((bytes): bytes is Buffer => Boolean(bytes)),
    };
    // A layer the card shows must be there: an absent face on a card that
    // shows one would read as a hidden slot and change the question.
    const missing = (
      [
        ['face', 'face'],
        ['flag', 'nationFlag'],
        ['league', 'leagueLogo'],
        ['club', 'clubBadge'],
      ] as const
    ).filter(
      ([layer, slot]) => !plan.hide.includes(slot) && !layers[layer]?.length,
    );
    if (missing.length)
      return {
        failureReason: `FC_CARD_LAYER_MISSING: ${missing.map(([layer]) => layer).join(', ')}`,
      };
    return this.composer.compose({
      card: plan.card,
      layers,
      hide: plan.hide,
      scale: 2,
    });
  }
}

/** Says what the picture shows, never the answer. */
function altText(plan: FcCardItemPlan): string {
  const kind = plan.card.rarity === 'icon' ? 'أيقونة' : 'ذهبية نادرة';
  return `بطاقة FC27 ${kind} وفيها خانات فاضية`;
}

/**
 * One of Data's per-card files: `{ cards: [...] }` or a bare array, each row
 * keyed by `cardId` or by fut.gg `playerId` (→ `fc27:<id>`). Absent file,
 * no rows.
 */
export function readEnrichmentFile(file: string): FcCardEnrichment[] {
  if (!existsSync(file)) return [];
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  const cards = (parsed as { cards?: unknown })?.cards;
  // fc27-card-meta.json keys its rows by cardId: { cards: { "fc27:1": {...} } }.
  const rows = Array.isArray(parsed)
    ? parsed
    : Array.isArray(cards)
      ? cards
      : cards && typeof cards === 'object'
        ? Object.entries(cards as Record<string, unknown>).map(([id, row]) =>
            row && typeof row === 'object' ? { cardId: id, ...row } : row,
          )
        : [];
  return rows.flatMap((row) => {
    if (!row || typeof row !== 'object') return [];
    const record = row as Record<string, unknown>;
    const cardId =
      typeof record.cardId === 'string'
        ? record.cardId
        : typeof record.playerId === 'string' ||
            typeof record.playerId === 'number'
          ? `fc27:${record.playerId}`
          : undefined;
    return cardId
      ? [{ ...(record as object), cardId } as FcCardEnrichment]
      : [];
  });
}

/** fc27-icons-list.json: outfield Icons with a flag and a position. */
export function readIconList(file: string): FcComparisonCard[] {
  if (!existsSync(file)) return [];
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
    cards?: Array<Record<string, unknown>>;
  };
  return (Array.isArray(parsed.cards) ? parsed.cards : []).flatMap((row) => {
    const id = row.playerId;
    const nationId = row.nationId;
    const position = row.position;
    if (
      (typeof id !== 'string' && typeof id !== 'number') ||
      (typeof nationId !== 'string' && typeof nationId !== 'number') ||
      typeof position !== 'string' ||
      position === 'GK'
    )
      return [];
    return [
      {
        cardId: `fc27:${id}`,
        rarity: 'icon',
        nationId: String(nationId),
        position,
        rating: typeof row.rating === 'number' ? row.rating : 0,
        ...iconCardDetails(row),
      },
    ];
  });
}

/**
 * What the FC27 Icon list adds for the fingerprints, where the row has it:
 * the six stats, the stars, the foot, the alternate positions, the PS+.
 */
function iconCardDetails(
  row: Record<string, unknown>,
): Partial<FcComparisonCard> {
  const stats = row.stats as Record<string, unknown> | undefined;
  const six = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const;
  const details: Partial<FcComparisonCard> = {};
  if (stats && six.every((key) => typeof stats[key] === 'number'))
    details.stats = Object.fromEntries(
      six.map((key) => [key, stats[key] as number]),
    ) as FcComparisonCard['stats'];
  if (typeof row.skillMoves === 'number') details.skillMoves = row.skillMoves;
  if (typeof row.weakFoot === 'number') details.weakFoot = row.weakFoot;
  if (Array.isArray(row.altPositions))
    details.altPositions = row.altPositions.filter(
      (p): p is string => typeof p === 'string',
    );
  return details;
}

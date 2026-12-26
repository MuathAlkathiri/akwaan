import { composeBomb, isComposedBombFamily } from '../domain/composed-bomb';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';
import type { FaceLookup } from '../domain/composed-football';
import { LocalImageStorageService } from '../../../common/uploads/local-image-storage.service';
import { MediaLibraryService, libraryKey } from './media-library.service';
import {
  composeLeagueFact,
  isLeagueFactFamily,
} from '../domain/football/league-facts';
import { composeCupFact, isCupFactFamily } from '../domain/football/cup-facts';
import {
  composeAwardFact,
  isAwardFactFamily,
} from '../domain/football/award-facts';
import {
  composeTournamentFact,
  isTournamentFactFamily,
} from '../domain/football/tournament-facts';
import {
  composeTop5Fact,
  isTop5FactFamily,
  ComposedTop5Item,
} from '../domain/football/top5-facts';
import {
  composeClosest,
  isComposedClosestFamily,
} from '../domain/composed-closest';
import { Injectable, Optional } from '@nestjs/common';
import { createHash } from 'crypto';
import {
  CandidateMediaSlot,
  replaceMediaSlotAsset,
} from '../domain/candidate-media-plan';
import {
  composePuzzle,
  isComposedPuzzleFamily,
} from '../domain/composed-puzzles';
import { ComposedFamily, composeVisual } from '../domain/composed-visuals';
import { onceEntityId } from '../domain/composed-fun-kit';
import { COMPOSED_ENTITY_PREFIX } from '../domain/content-identity.policy';
import { resolveMediaRequirements } from '../domain/media-requirements';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { renderTextCard } from '../infrastructure/text-card-renderer';
import { TextCardError, readTextCard } from '../domain/bomb-text-card';
import { DifferenceSceneService } from './difference-scene.service';
import {
  ComposedDishItem,
  LA_TAHRIQHA_PROMPT_AR,
  dishSourceLine,
  isLaTahriqhaDishFamily,
} from '../domain/la-tahriqha-dishes';
import { LaTahriqhaDishService } from './la-tahriqha-dish.service';

export const COMPOSED_VISUAL_PROVIDER = 'akwaan-composer';

export const COMPOSED_LICENCE_NOTE =
  'Drawn by the Akwaan engine; no third-party source.';
const COMPOSED_NOTE =
  'Composed by the engine: the picture and the answer come from one value.';

export interface ComposedCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
  /** Set when the target's media contract governs this picture. */
  mediaPlan?: CandidateMediaSlot[];
  mediaReviewRevision?: number;
  /** What keeps two items out of one challenge (`draw-tags.ts`). */
  drawTags?: readonly string[];
  /** The item's own difficulty, where its list rates it. */
  difficulty?: string;
}

/**
 * Authors one item of a composed family: draws it, stores the picture, and
 * returns the candidate whole.
 *
 * It never throws. A picture that could not be drawn or stored leaves the
 * candidate without media and says why on `authoring.composedVisual`; the
 * screen then blocks that one candidate, and the rest of the batch — which a
 * model was paid for — is kept.
 */
/**
 * What every fact composer returns. A cup has no tally and a league has no
 * ground, so the fields they do not use are simply absent rather than
 * declared empty on both.
 */
interface RecordedFactItem {
  familyKey: string;
  variant: string;
  variantKey: string;
  prompt: string;
  options?: { id: string; label: string }[];
  correctOptionId?: string;
  value?: number;
  slider?: { min: number; max: number; step: number };
  concept: string;
  factualClaim: string;
  source: string;
}

@Injectable()
export class ComposedVisualService {
  constructor(
    @Optional() private readonly rasterizer?: SvgRasterizer,
    @Optional() private readonly ingestion?: EngineImageIngestionService,
    @Optional() private readonly differences?: DifferenceSceneService,
    // Optional like the rest: a unit test composing a drawing need not stand
    // up the library, and a badge with no faces is a valid badge.
    @Optional() private readonly library?: MediaLibraryService,
    /**
     * Reads a stored picture's bytes back. Optional like the rest: without it
     * a board simply draws no faces, which is a valid board.
     */
    @Optional() private readonly storage?: LocalImageStorageService,
    /**
     * Verified «لا تحرقها» dish records. Optional like the rest; without it
     * the records are read from the repository directly, which is what a
     * unit test composing a dish wants.
     */
    @Optional() private readonly dishes?: LaTahriqhaDishService,
  ) {}

  private dishRecords(): LaTahriqhaDishService {
    return (this.dishRecordsFallback ??=
      this.dishes ?? new LaTahriqhaDishService());
  }

  private dishRecordsFallback?: LaTahriqhaDishService;

  /**
   * Stored pictures already read, as data URIs, by their asset URL.
   *
   * One read per picture per process rather than one per candidate: a batch
   * of ten lineups would otherwise read the same eleven files ten times.
   * Bounded by the library, which holds one picture per subject.
   */
  private readonly inlined = new Map<string, string | null>();

  /**
   * The picture's bytes: rasterised from the composer's drawing, or — for
   * وش الفرق؟ — drawn by an image model and checked.
   */
  private async pictureBytes(
    svg: string,
    seed: string,
    bomb: ReturnType<typeof composeBomb> | undefined,
    notes: Record<string, unknown>,
  ): Promise<Buffer | { failureReason: string }> {
    if (!bomb?.difference) return this.rasterizer!.toPng(svg);
    if (!this.differences)
      return { failureReason: 'DIFFERENCE_IMAGE_MODEL_NOT_CONFIGURED' };
    const split = seed.lastIndexOf(':');
    const outcome = await this.differences.draw({
      jobId: split > 0 ? seed.slice(0, split) : seed,
      itemKey: split > 0 ? seed.slice(split + 1) : 'single',
      request: bomb.difference,
    });
    if (outcome.status === 'failed')
      return { failureReason: outcome.failureReason };
    notes.differenceCheck = outcome.check;
    notes.differenceArea = Math.round(outcome.area * 10_000) / 10_000;
    notes.differenceAttempts = outcome.attempts;
    notes.differenceSceneReused = outcome.sceneReused;
    return outcome.png;
  }

  /**
   * A fact item's draft. No media, no rasterizer, no ingestion: there is no
   * picture to make. Identity is the season and the family, so two items
   * about the same season of the same family are the same question however
   * the options fell.
   */
  /**
   * A Top 5 card: ten entries, five of them ranked, and no picture.
   *
   * The answer is the ranks themselves, so there is no `correctOptionId` and
   * no value — `answerPayload` carries the mode and nothing else, exactly as
   * the mechanic's contract has it.
   */
  private top5Candidate(item: ComposedTop5Item): ComposedCandidate {
    return {
      factualClaims: [item.factualClaim],
      draft: {
        prompt: { ar: item.payload.title },
        answerPayload: { mode: 'top_5' },
        mechanicPayload: item.payload,
        metadata: {
          notes: COMPOSED_NOTE,
          entityId: `${COMPOSED_ENTITY_PREFIX}${item.concept}`,
          source: item.source,
        },
      },
      authoring: {
        concept: item.concept,
        composedVisual: {
          familyKey: item.familyKey,
          variant: item.variant,
          variantKey: item.variantKey,
          recordedFact: true,
        },
      },
    };
  }

  /**
   * A لا تحرقها dish: eight cards drawn from one verified record, and no
   * picture at all. The answer is the `correct` flag on each card, so
   * `answerPayload` carries the mode and nothing else, as the runtime contract
   * has it. No `mediaIntent` either: the reveal shows one drawn plate for
   * every dish (owner, 2026-12-19).
   */
  private dishCandidate(item: ComposedDishItem): ComposedCandidate {
    return {
      factualClaims: [item.factualClaim],
      draft: {
        prompt: { ar: LA_TAHRIQHA_PROMPT_AR },
        answerPayload: { mode: 'la_tahriqha' },
        mechanicPayload: item.payload,
        metadata: {
          notes: `Composed from the approved dish record ${item.stamp.dishKey} of ${item.stamp.dataset}; no model wrote a card.`,
          entityId: item.entityId,
          source: dishSourceLine(item.stamp.sources),
        },
      },
      authoring: {
        concept: item.concept,
        composedVisual: {
          familyKey: 'dish-ingredients',
          variant: 'dish',
          variantKey: item.stamp.dishKey,
          recordedFact: true,
        },
        laTahriqhaDish: item.stamp,
      },
    };
  }

  private factCandidate(fact: RecordedFactItem): ComposedCandidate {
    const composedVisual = {
      familyKey: fact.familyKey,
      variant: fact.variant,
      variantKey: fact.variantKey,
      recordedFact: true,
    };
    return {
      factualClaims: [fact.factualClaim],
      draft: {
        prompt: { ar: fact.prompt },
        answerPayload:
          fact.value !== undefined
            ? { mode: 'closest', correctValue: fact.value }
            : {
                mode: 'multiple_choice',
                options: (fact.options ?? []).map((option) => ({
                  id: option.id,
                  label: { ar: option.label },
                })),
                correctOptionId: fact.correctOptionId,
              },
        ...(fact.slider
          ? { mechanicPayload: { closestSlider: fact.slider } }
          : {}),
        metadata: {
          notes: COMPOSED_NOTE,
          entityId: `${COMPOSED_ENTITY_PREFIX}${fact.concept}`,
          source: fact.source,
        },
      },
      authoring: { concept: fact.concept, composedVisual },
    };
  }

  /**
   * The faces the library holds, as a lookup the composer can call.
   *
   * Read once per card rather than once per player: eleven round trips to
   * answer one badge, and the badge is drawn or not drawn as a whole. The
   * all-or-nothing choice stays in the composer, which is the only place that
   * knows which eleven the seed picked.
   */
  private async faceLookup(): Promise<FaceLookup> {
    if (!this.library) return () => null;
    const held = await this.library.heldFaceUrls();
    // Inlined, never referenced. A rasteriser resolves no network and no
    // relative path: `<image href="https://…">` and `<image href="/uploads/…">`
    // both rasterise to nothing at all, with no error raised — so a board
    // built from addresses comes out with eleven empty circles and says
    // nothing about why. Only bytes inside the drawing are drawn.
    const urls = [...new Set(held.values())].filter(Boolean);
    await Promise.all(urls.map((url) => this.inline(url)));
    return (name: string) => {
      const url = held.get(libraryKey(name));
      return (url && this.inlined.get(url)) || null;
    };
  }

  /** One stored picture as a `data:` URI, or null when it cannot be read. */
  private async inline(url: string): Promise<string | null> {
    if (this.inlined.has(url)) return this.inlined.get(url) ?? null;
    const stored = this.storage ? await this.storage.readByUrl(url) : null;
    const value = stored
      ? `data:${stored.mimetype};base64,${stored.bytes.toString('base64')}`
      : null;
    this.inlined.set(url, value);
    return value;
  }

  /**
   * Stores a picture the engine drew and returns it as the item's media.
   *
   * Where the target's media contract asks for a gameplay picture, THIS is
   * that picture, and the same asset is entered in the plan — as ours, so it
   * waits only for a person to look at it.
   *
   * The slot's `acquisition` is deliberately not consulted. القنبلة's slot
   * forbids `generate`, and rightly: its subject is a real person or place
   * and a drawn likeness is not one. But a composed family under القنبلة —
   * «خمّن النادي من جنسيات لاعبيه», «أي ضلع ناقص» — draws its own board on
   * purpose, and that board IS the question. Filtering on acquisition left
   * every one of them with its drawing in the draft and its slot forever
   * unresolved: sixty cards that showed their picture and could not be
   * approved for want of one (owner, 2026-12-01).
   *
   * Public because an FC card question is written by the model and drawn by
   * the engine: its picture is stored exactly as a composed one is.
   */
  async storePicture(
    bytes: Buffer,
    altText: string,
    target?: {
      mechanicKey: string;
      scopeKey: string;
      familyModality?: string;
    },
  ): Promise<{
    media?: Record<string, unknown>;
    governed?: { mediaPlan: CandidateMediaSlot[]; mediaReviewRevision: number };
    failureReason?: string;
  }> {
    if (!this.ingestion) return { failureReason: 'COMPOSED_VISUAL_NOT_CONFIGURED' };
    const stored = await this.ingestion.ingestBytes({
      bytes,
      acquisition: 'generate',
      provenance: {
        provider: COMPOSED_VISUAL_PROVIDER,
        licenceNote: COMPOSED_LICENCE_NOTE,
      },
    });
    if (stored.status !== 'resolved') {
      return { failureReason: stored.failureReason };
    }
    const media = {
      type: 'image',
      assets: [{ url: stored.asset.url, altText }],
    };
    const requirement = target
      ? resolveMediaRequirements(target).find(
          (slot) =>
            slot.targetPath === 'media' &&
            slot.mediaType === 'image' &&
            slot.purpose === 'gameplay',
        )
      : undefined;
    if (!requirement) return { media };
    const governed = replaceMediaSlotAsset(
      { mediaPlan: [], mediaReviewRevision: 0 },
      {
        requirement,
        expectedMediaReviewRevision: 0,
        asset: stored.asset,
        provenance: {
          ...stored.provenance,
          acquisition: 'generate',
          provider: COMPOSED_VISUAL_PROVIDER,
          licenceNote: COMPOSED_LICENCE_NOTE,
        },
        rights: {
          status: 'CLEARED',
          source: 'provider',
          licence: 'Akwaan original',
          rightsHolder: 'Akwaan',
        },
      },
    );
    return { media, governed };
  }

  /**
   * القنبلة's text card (D-140): draws the text the engine wrote in
   * `prompt.ar` in the owner's template and stores it as the item's Bomb
   * picture, in the `item-image` slot like any composed Bomb picture.
   *
   * Never throws: a text the template cannot hold, or a drawing that failed,
   * comes back as `failureReason`, and the screen blocks that one item.
   */
  async drawBombTextCard(
    prompt: string,
    target: { mechanicKey: string; scopeKey: string },
  ): Promise<{
    media?: Record<string, unknown>;
    governed?: { mediaPlan: CandidateMediaSlot[]; mediaReviewRevision: number };
    failureReason?: string;
    kind?: 'lyric' | 'question';
    size?: number;
    lines?: number;
  }> {
    let content;
    try {
      content = readTextCard(prompt);
    } catch (error) {
      if (error instanceof TextCardError) return { failureReason: error.code };
      throw error;
    }
    if (!this.rasterizer) {
      return {
        failureReason: 'COMPOSED_VISUAL_NOT_CONFIGURED',
        kind: content.kind,
      };
    }
    try {
      const { png, drawing } = await renderTextCard(content, (svg) =>
        this.rasterizer!.toPng(svg),
      );
      const stored = await this.storePicture(png, drawing.altText, target);
      return {
        ...stored,
        kind: content.kind,
        size: drawing.size,
        lines: drawing.lines,
      };
    } catch (error) {
      return {
        failureReason:
          (error as { code?: string })?.code ??
          `BOMB_TEXT_CARD_FAILED: ${(error as Error).message}`,
        kind: content.kind,
      };
    }
  }

  async compose(
    familyKey: ComposedFamily,
    seed: string,
    target?: {
      mechanicKey: string;
      scopeKey: string;
      /** The family's angles the catalogue has paused for this challenge. */
      pausedVariantKeys?: readonly string[];
    },
    /** The template the slot was given; the seed chooses when there is none. */
    variantKey?: string,
    /**
     * The batch this item belongs to, and its place in it.
     *
     * A family drawn from a pool picks by hashing its own seed, which is
     * different for every candidate — so fourteen candidates drawn from six
     * lineups repeat, and a batch came back with five distinct boards out of
     * fourteen (owner, 2026-12-01). With the batch known, the pool is WALKED
     * from one place: every item is different until the pool runs out.
     */
    batch?: { seed: string; ordinal: number; usedEntityIds?: readonly string[] },
  ): Promise<ComposedCandidate> {
    // لا تحرقها: a dish from a verified record. Throws a named refusal when
    // the Scope has none left, rather than letting anyone write one.
    if (isLaTahriqhaDishFamily(familyKey)) {
      return this.dishCandidate(
        this.dishRecords().compose({
          scopeKey: target?.scopeKey ?? '',
          seed,
          ...(batch
            ? {
                place: { seed: batch.seed, ordinal: batch.ordinal },
                usedEntityIds: batch.usedEntityIds,
              }
            : {}),
        }),
      );
    }

    // Composed from recorded fact, and the only kind that draws nothing: it
    // returns before the picture machinery below is reached at all.
    // توب ٥ is composed like the fact families, and draws nothing either —
    // but its answer lives in `mechanicPayload` rather than in options, so it
    // cannot share their candidate shape.
    if (isTop5FactFamily(familyKey)) {
      const item = composeTop5Fact(
        familyKey,
        seed,
        target?.scopeKey,
        target?.pausedVariantKeys,
      );
      if (!item) {
        throw new Error(
          `no ranked table to build ${familyKey} from in ${target?.scopeKey ?? 'this Scope'}`,
        );
      }
      return this.top5Candidate(item);
    }

    if (isLeagueFactFamily(familyKey)) {
      const fact = composeLeagueFact(
        familyKey,
        seed,
        target?.scopeKey,
        variantKey,
      );
      if (!fact) {
        throw new Error(
          `no recorded season to ask ${familyKey} about in ${target?.scopeKey ?? 'this Scope'}`,
        );
      }
      return this.factCandidate(fact);
    }

    if (isTournamentFactFamily(familyKey)) {
      const fact = composeTournamentFact(
        familyKey,
        seed,
        target?.scopeKey,
        variantKey,
      );
      if (!fact) {
        throw new Error(
          `no recorded match to ask ${familyKey} about in ${target?.scopeKey ?? 'this Scope'}`,
        );
      }
      return this.factCandidate(fact);
    }

    if (isAwardFactFamily(familyKey)) {
      const fact = composeAwardFact(
        familyKey,
        seed,
        target?.scopeKey,
        variantKey,
      );
      if (!fact) {
        throw new Error(
          `no recorded year to ask ${familyKey} about in ${target?.scopeKey ?? 'this Scope'}`,
        );
      }
      return this.factCandidate(fact);
    }

    if (isCupFactFamily(familyKey)) {
      const fact = composeCupFact(
        familyKey,
        seed,
        target?.scopeKey,
        variantKey,
      );
      if (!fact) {
        throw new Error(
          `no recorded final to ask ${familyKey} about in ${target?.scopeKey ?? 'this Scope'}`,
        );
      }
      return this.factCandidate(fact);
    }

    const puzzle = isComposedPuzzleFamily(familyKey)
      ? composePuzzle(familyKey, seed, variantKey, batch)
      : undefined;
    const bomb =
      !puzzle && isComposedBombFamily(familyKey)
        ? composeBomb(familyKey, seed, variantKey, {
            faceFor: await this.faceLookup(),
            scopeKey: target?.scopeKey,
            ...(batch ? { place: batch } : {}),
          })
        : undefined;
    const reading =
      !puzzle && !bomb && isComposedClosestFamily(familyKey)
        ? composeClosest(familyKey, seed, variantKey, batch)
        : undefined;
    const visual =
      puzzle || reading || bomb
        ? undefined
        : composeVisual(familyKey as never, seed);
    const drawing = (puzzle ?? bomb ?? reading ?? visual)!;
    let media: Record<string, unknown> | undefined;
    let failureReason: string | undefined;
    let governed:
      | { mediaPlan: CandidateMediaSlot[]; mediaReviewRevision: number }
      | undefined;

    const pictureNotes: Record<string, unknown> = {};
    if (!this.rasterizer || !this.ingestion) {
      failureReason = 'COMPOSED_VISUAL_NOT_CONFIGURED';
    } else {
      try {
        const bytes = await this.pictureBytes(
          drawing.svg,
          seed,
          bomb,
          pictureNotes,
        );
        if (!Buffer.isBuffer(bytes))
          throw Object.assign(new Error(bytes.failureReason), {
            code: bytes.failureReason,
          });
        const kept = await this.storePicture(bytes, drawing.altText, target);
        media = kept.media;
        governed = kept.governed;
        failureReason = kept.failureReason;
      } catch (error) {
        failureReason =
          (error as { code?: string })?.code ??
          'COMPOSED_VISUAL_RASTERIZATION_FAILED';
      }
    }

    // What makes this item itself and no other: the drawing. Two composed
    // items can share every word and still be different puzzles, and the
    // duplicate check reads identity from the draft.
    // A Bomb item that names a drawing is that drawing: a second item about
    // the same thing is a repeat however it is drawn.
    // An entry of a list is that entry, however it is drawn.
    const itemKey = puzzle?.itemKey ?? reading?.itemKey;
    const entityId = bomb?.answerKey
      ? `${COMPOSED_ENTITY_PREFIX}bomb:${bomb.answerKey}`
      : itemKey
        ? onceEntityId(drawing.familyKey, itemKey)
        : `${COMPOSED_ENTITY_PREFIX}${drawing.familyKey}:${createHash('sha256')
          .update(drawing.svg)
          .digest('hex')
          .slice(0, 16)}`;

    const composedVisual = {
      familyKey: drawing.familyKey,
      variant: drawing.variant,
      ...(puzzle ? { variantKey: puzzle.variantKey } : {}),
      ...(reading ? { variantKey: reading.variantKey } : {}),
      ...(bomb ? { variantKey: bomb.variantKey } : {}),
      ...((visual ?? reading) ? { value: (visual ?? reading)!.value } : {}),
      ...pictureNotes,
      ...(failureReason ? { failureReason } : {}),
    };

    if (puzzle) {
      return {
        factualClaims: [puzzle.factualClaim],
        draft: {
          prompt: { ar: puzzle.prompt },
          answerPayload: puzzle.acceptedAnswers
            ? {
                mode: 'match',
                acceptedAnswers: puzzle.acceptedAnswers,
                ...(puzzle.keyWords ? { keyWords: puzzle.keyWords } : {}),
              }
            : {
                mode: 'multiple_choice',
                options: puzzle.options.map((option) => ({
                  id: option.id,
                  label: { ar: option.label },
                })),
                correctOptionId: puzzle.correctOptionId,
              },
          ...(media ? { media } : {}),
          metadata: { notes: COMPOSED_NOTE, entityId },
        },
        authoring: {
          concept: puzzle.concept,
          distractorRationale: puzzle.distractorRationale,
          composedVisual,
        },
        ...(governed ?? {}),
      };
    }

    if (bomb) {
      // Only a family that offers options can serve a choosing mechanic. One
      // that cannot stays a typed answer, and a slot that wanted options gets
      // nothing rather than a card its mechanic will refuse.
      const offered = bomb as unknown as {
        options?: { id: string; label: string }[];
        correctOptionId?: string;
      };
      const wantsChoice = target?.mechanicKey !== BOMB_SLUG;
      if (wantsChoice && offered.options && !offered.correctOptionId) {
        throw new Error(`${familyKey} offered options with no correct one`);
      }
      const choice =
        wantsChoice && offered.options?.length && offered.correctOptionId
          ? {
              options: offered.options,
              correctOptionId: offered.correctOptionId,
            }
          : null;
      return {
        factualClaims: [bomb.factualClaim],
        draft: {
          prompt: { ar: bomb.prompt },
          // القنبلة takes a typed or spoken answer; اقرأ خصمك resolves a
          // chosen option and cannot read one. A composed family both
          // mechanics claim has to answer in the shape the mechanic it was
          // drawn for can consume — `lineup-flags` was drawn for اقرأ خصمك
          // on 2026-12-01 and refused three times over for handing it a
          // match payload.
          answerPayload: choice
            ? {
                mode: 'multiple_choice',
                options: choice.options.map((option) => ({
                  id: option.id,
                  label: { ar: option.label },
                })),
                correctOptionId: choice.correctOptionId,
              }
            : {
                mode: 'match',
                acceptedAnswers: bomb.acceptedAnswers,
              },
          ...(media ? { media } : {}),
          metadata: { notes: COMPOSED_NOTE, entityId },
        },
        authoring: { concept: bomb.concept, composedVisual },
        ...(governed ?? {}),
        ...(bomb.drawTags ? { drawTags: bomb.drawTags } : {}),
        ...(bomb.difficulty ? { difficulty: bomb.difficulty } : {}),
      };
    }

    if (reading) {
      return {
        factualClaims: [reading.factualClaim],
        draft: {
          prompt: { ar: reading.prompt },
          answerPayload: { mode: 'closest', correctValue: reading.value },
          mechanicPayload: { closestSlider: reading.slider },
          ...(media ? { media } : {}),
          metadata: { notes: COMPOSED_NOTE, entityId },
        },
        authoring: {
          concept: reading.concept,
          answerBasis: 'reasoning',
          playerReasoningStrategy: reading.strategy,
          domainDescription: reading.domainDescription,
          stepsFromMin:
            (reading.value - reading.slider.min) / reading.slider.step,
          composedVisual,
        },
        ...(governed ?? {}),
      };
    }

    return {
      factualClaims: [visual!.factualClaim],
      draft: {
        prompt: { ar: visual!.prompt },
        answerPayload: { mode: 'closest', correctValue: visual!.value },
        mechanicPayload: { closestSlider: visual!.slider },
        ...(media ? { media } : {}),
        metadata: { notes: COMPOSED_NOTE, entityId },
      },
      authoring: {
        concept: visual!.concept,
        answerBasis: 'reasoning',
        playerReasoningStrategy:
          visual!.familyKey === 'colour-recall'
            ? 'Hold the colour in mind while it is shown, then find it again on the colour slider.'
            : 'Judge the drawn share by eye and place the mark at the same share of the slider.',
        domainDescription:
          visual!.familyKey === 'colour-recall'
            ? 'a hue on the colour wheel, 0 to 360'
            : 'a share of the whole, 0 to 100',
        stepsFromMin: visual!.value,
        // What the screen and a reviewer read to know this item has no
        // author, and whether its picture exists.
        composedVisual,
      },
      ...(governed ?? {}),
    };
  }
}

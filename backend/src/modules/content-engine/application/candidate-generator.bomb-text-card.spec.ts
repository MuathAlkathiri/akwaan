import type { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { ComposedVisualService } from './composed-visual.service';
import { GenerationPlannerService } from './generation-planner.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { mediaIntentOf } from '../domain/candidate-media-intent';
import { BOMB_IMAGE_SLOT } from '../domain/media-requirements';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * A Bomb batch with a text-card slot, end to end through the generator
 * (D-140): the engine draws the content the model wrote in `cardText` as
 * the item's picture, in the owner's template, and stores it in the
 * ordinary `item-image` slot; `prompt` stays the short question shown above
 * it. The photo slot beside it is untouched.
 */
describe('CandidateGeneratorService — the Bomb text card (D-140)', () => {
  const config = {
    get: () => undefined,
  } as unknown as ConfigService;

  const context = {
    mechanicKey: BOMB_SLUG,
    worldKey: 'video-games',
    scopeKey: 'god-of-war',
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
  } as unknown as ResolvedAuthoringContext;

  const slot = (
    slotIndex: number,
    familyKey: string,
    evidenceType: string,
  ) => ({
    slotIndex,
    familyKey,
    familyNameAr: 'ع',
    evidenceType,
    mode: 'exploitation',
    difficulty: 'medium',
    cognitiveTask: 't',
    creativeAngle: 'a',
    mechanicFit: 'EXCELLENT',
    selectionReason: 'r',
  });

  const noPhoto = {
    imageSubject: '',
    imageSubjectAr: '',
    imageKind: 'other',
    imageMustNotShow: [],
    imageAltText: '',
    imageParts: [],
    imageAssemblyInstruction: '',
  };
  const textCard = {
    ...noPhoto,
    slotIndex: 0,
    concept: 'The first weapon of the saga.',
    angle: 'identify',
    timeAnchor: '',
    cardText: 'سلاحه الأول في الجزء الأول، سلسلتين نار مربوطة بذراعيه',
    prompt: 'وش اسم سلاح كريتوس الأول؟',
    acceptedAnswers: ['سيوف الفوضى', 'Blades of Chaos'],
    factualClaims: ['سيوف الفوضى هي سلاح كريتوس في الجزء الأول.'],
  };
  const photo = {
    slotIndex: 1,
    concept: 'The axe on sight.',
    imageSubject: 'Leviathan Axe',
    imageSubjectAr: 'فأس ليفياثان',
    imageKind: 'object',
    imageMustNotShow: ['its name'],
    imageAltText: 'فأس جليدي.',
    prompt: 'وش اسم هذا السلاح؟',
    acceptedAnswers: ['فأس ليفياثان', 'Leviathan Axe'],
    factualClaims: ['فأس ليفياثان سلاح كريتوس في جزء 2018.'],
  };

  async function run(reply: unknown[], composed = true) {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({ candidates: reply }),
      usage: { promptTokens: 50, completionTokens: 100 },
    }));
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/text-card.png',
        mimetype: 'image/png',
        width: 1684,
        height: 832,
        sha256: 'a',
      },
      provenance: { acquisition: 'generate' },
    }));
    const composedVisuals = composed
      ? new ComposedVisualService(new SvgRasterizer(), {
          ingestBytes,
        } as never)
      : undefined;
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      {
        reserve: jest.fn(async () => ({ reservedMicros: 1000 })),
        settle: jest.fn(async () => ({ actualMicros: 800 })),
      } as never,
      config,
      { generateText } as never,
      composedVisuals,
    );
    const slots = [
      slot(0, 'first-weapon', 'none'),
      slot(1, 'weapon-on-sight', 'image'),
    ];
    await generator.generate({
      jobId: 'text-card-job',
      leaseEpoch: 1,
      attempt: 1,
      context,
      count: slots.length,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'video-games',
          scopeKey: 'god-of-war',
          mechanicKey: BOMB_SLUG,
          count: slots.length,
        }),
        slots,
      } as never,
    } as never);
    const stored = (
      updateOne.mock.calls as unknown as Array<
        [
          unknown,
          {
            $set?: Record<string, unknown>;
            $setOnInsert?: Record<string, unknown>;
          },
        ]
      >
    ).map(([, update]) => ({
      ...(update.$setOnInsert ?? {}),
      ...(update.$set ?? {}),
    }));
    return { stored, generateText, ingestBytes };
  }

  it('draws the text card, stores it as the item picture, and leaves the photo slot alone', async () => {
    const { stored, generateText, ingestBytes } = await run([textCard, photo]);
    const brief = JSON.stringify((generateText.mock.calls[0] as unknown[])[0]);
    expect(brief).toContain('Text card: NO PHOTO');
    expect(stored).toHaveLength(2);

    const card = stored[0] as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
      mediaPlan?: Array<Record<string, unknown>>;
    };
    // The short question stays the prompt; the content is the picture.
    expect(card.draft.prompt).toEqual({ ar: textCard.prompt });
    expect(card.draft.media).toEqual({
      type: 'image',
      assets: [
        {
          url: '/uploads/text-card.png',
          altText: textCard.cardText,
        },
      ],
    });
    // The content travels with the item.
    expect(card.draft.mechanicPayload).toEqual({
      bombTextCard: { text: textCard.cardText },
    });
    expect(card.authoring.bombTextCard).toEqual({
      kind: 'question',
      // Sized by the card's own text (41 to 80 characters), not the prompt.
      size: 52,
      lines: expect.any(Number),
    });
    expect(card.authoring.composedVisual).toEqual(
      expect.objectContaining({ variant: 'bomb-text-card' }),
    );
    expect(card.authoring).not.toHaveProperty('composedVisual.failureReason');
    // Nothing to search for.
    expect(mediaIntentOf(card.authoring, BOMB_IMAGE_SLOT)).toBeNull();
    const filled = card.mediaPlan?.find(
      (entry) => entry.slotKey === BOMB_IMAGE_SLOT,
    );
    expect(filled).toEqual(
      expect.objectContaining({ status: 'resolved', required: true }),
    );
    expect((filled!.rights as { status?: string }).status).toBe('CLEARED');
    // One PNG drawn and stored, for the text card only.
    expect(ingestBytes).toHaveBeenCalledTimes(1);
    const bytes = (
      ingestBytes.mock.calls[0] as unknown as [{ bytes: Buffer }]
    )[0].bytes;
    expect(bytes.subarray(1, 4).toString()).toBe('PNG');

    const pictured = stored[1] as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    };
    expect(pictured.draft).not.toHaveProperty('media');
    expect(pictured.draft).not.toHaveProperty('mechanicPayload');
    expect(pictured.authoring).not.toHaveProperty('bombTextCard');
    expect(mediaIntentOf(pictured.authoring, BOMB_IMAGE_SLOT)).toEqual(
      expect.objectContaining({ subject: 'Leviathan Axe' }),
    );
  }, 30000);

  it('marks a text card it could not draw, so the screen holds it', async () => {
    const { stored } = await run([
      { ...textCard, cardText: 'أ ____ ب ____ ج' },
      photo,
    ]);
    const card = stored[0] as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    };
    // The content stays on the item for a reviewer; no picture was made.
    expect(card.draft.mechanicPayload).toEqual({
      bombTextCard: { text: 'أ ____ ب ____ ج' },
    });
    expect(card.draft).not.toHaveProperty('media');
    expect(card.authoring.composedVisual).toEqual(
      expect.objectContaining({
        failureReason: 'BOMB_TEXT_CARD_TOO_MANY_BLANKS',
      }),
    );
  }, 30000);

  it('marks a text card when no composer is configured', async () => {
    const { stored } = await run([textCard, photo], false);
    const card = stored[0] as { authoring: Record<string, unknown> };
    expect(card.authoring.composedVisual).toEqual(
      expect.objectContaining({
        failureReason: 'COMPOSED_VISUAL_NOT_CONFIGURED',
      }),
    );
  }, 30000);
});

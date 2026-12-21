import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { BombPictureService } from './bomb-picture.service';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';
import { mediaIntentOf } from '../domain/candidate-media-intent';
import { bombPictureEntityId } from '../domain/bomb-pictures';

/**
 * «سناكات البقالة» holds `bomb-pictures.json`: the engine draws the product
 * and the owner's picture, and what the model named is not used.
 */
describe('CandidateGeneratorService — القنبلة from a list of pictured subjects', () => {
  const context = (scopeKey: string): ResolvedAuthoringContext =>
    ({
      mechanicKey: BOMB_SLUG,
      worldKey: 'food',
      scopeKey,
      global: 'GLOBAL',
      mechanic: 'MECHANIC',
      world: 'WORLD',
      scope: 'SCOPE',
      knowledge: 'KNOWLEDGE',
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

  const item = {
    slotIndex: 0,
    concept: 'A mascot everyone knows.',
    imageSubject: 'Chester Cheetah',
    imageKind: 'other',
    imageMustNotShow: ['the bag'],
    imageAltText: 'صورة منتج بدون غلاف.',
    prompt: 'هالشخصية لأي منتج؟',
    acceptedAnswers: ['منتج من عند الموديل'],
    factualClaims: ['Chester Cheetah is the Cheetos mascot.'],
  };

  const slot = {
    slotIndex: 0,
    familyKey: 'food-photo',
    familyNameAr: 'وش هذا؟ (صورة أكل)',
    familyModality: 'image',
    evidenceType: 'image',
    mode: 'match',
    difficulty: 'medium',
    cognitiveTask: 'recognition',
    creativeAngle: 'شخصية المنتج بدون كتابة',
    variantKey: 'mascot',
    variantPrompt: 'هالشخصية لأي منتج؟',
  };

  const run = async (
    scopeKey: string,
    existingEntityIds: string[] = [],
    written: Record<string, unknown> = item,
    slotOf: Record<string, unknown> = slot,
  ) => {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({ candidates: [written] }),
      usage: { promptTokens: 50, completionTokens: 100 },
    }));
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      {
        reserve: jest.fn(async () => ({ reservedMicros: 1000 })),
        settle: jest.fn(async () => ({ actualMicros: 800 })),
      } as never,
      { get: () => undefined } as never,
      { generateText } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      new BombPictureService(),
    );
    await generator.generate({
      jobId: 'job-snacks',
      leaseEpoch: 1,
      attempt: 1,
      context: context(scopeKey),
      count: 1,
      existingEntityIds,
      generationPlan: {
        count: 1,
        mechanicKey: BOMB_SLUG,
        worldKey: 'food',
        scopeKey,
        digest: 'c'.repeat(64),
        difficulty: 'medium',
        difficultyQuotas: { medium: 1 },
        archetypes: [],
        decisionLoopGuidelines: [],
        antiPatterns: [],
        correctnessRequirements: [],
        mediaIntent: {
          gameplayMediaRequired: true,
          displayArtworkPolicy: 'none',
          allowedAspectRatios: ['16:9'],
        },
        slots: [slotOf],
      } as never,
    });
    const [, update] = updateOne.mock.calls[0] as unknown as [
      unknown,
      {
        $set: {
          authoring: Record<string, unknown>;
          draft: Record<string, any>;
        };
      },
    ];
    return { ...update.$set, generateText };
  };

  it('replaces the model’s subject with a listed product and its picture', async () => {
    const service = new BombPictureService();
    const listed = service.records('food', 'snacks-baqala');
    const { authoring, draft, generateText } = await run('snacks-baqala');
    const intent = mediaIntentOf(authoring, 'item-image');
    const record = listed.find((row) => row.nameEn === intent?.subject);
    expect(record).toBeDefined();
    expect(intent?.pinned).toEqual(record!.image);
    expect(draft.prompt.ar).toBe(record!.prompt);
    expect(draft.answerPayload.acceptedAnswers[0]).toBe(record!.nameAr);
    expect(draft.answerPayload.acceptedAnswers).not.toContain(
      'منتج من عند الموديل',
    );
    expect(draft.metadata.entityId).toBe(
      bombPictureEntityId('food', 'snacks-baqala', record!.key),
    );
    expect(
      (authoring.assignedSlot as { variantPrompt?: string }).variantPrompt,
    ).toBe(record!.prompt);
    const [request] = generateText.mock.calls[0] as unknown as [unknown];
    expect(JSON.stringify(request)).toContain(record!.nameEn);
  });

  it('falls back to open model authoring when every listed product is used', async () => {
    const used = new BombPictureService()
      .records('food', 'snacks-baqala')
      .map((row) => bombPictureEntityId('food', 'snacks-baqala', row.key));
    const { authoring, draft } = await run('snacks-baqala', used);
    const intent = mediaIntentOf(authoring, 'item-image');
    expect(intent?.subject).toBe('Chester Cheetah');
    expect(intent).not.toHaveProperty('pinned');
    expect(draft.answerPayload.acceptedAnswers).toEqual([
      'منتج من عند الموديل',
    ]);
    // …and its answer is held to the list: a product it does not name stops
    // at the screen (food prod 2026-12-21).
    expect(authoring.bombPictureOpen).toEqual({ status: 'unlisted' });
  });

  describe('مطاعمنا when no picked picture is left (prod 2026-12-21)', () => {
    const scope = 'restaurants-fast-food';
    const allUsed = () =>
      new BombPictureService()
        .records('food', scope)
        .map((row) => bombPictureEntityId('food', scope, row.key));
    const placeSlot = {
      ...slot,
      familyNameAr: 'وش هالمطعم أو الوجبة؟',
      variantKey: 'which-place',
      variantPrompt: undefined,
    };
    const written = (answers: string[], subject: string) => ({
      ...item,
      imageSubject: subject,
      prompt: 'وش هالمطعم؟',
      acceptedAnswers: answers,
    });

    it('refuses «هرفي» on a picture searched as Al Baik (job 6b29657a)', async () => {
      const { authoring } = await run(
        scope,
        allUsed(),
        written(['هرفي', 'Herfy'], 'Al Baik Broasted chicken meal'),
        placeSlot,
      );
      expect(authoring.bombPictureOpen).toEqual({
        status: 'conflict',
        subject: 'هرفي',
        named: 'البيك',
      });
    });

    it('accepts «كودو» under every name the list gives it, and names the list to the model', async () => {
      const { authoring, draft, generateText } = await run(
        scope,
        allUsed(),
        written(['كودو'], 'Kudu chicken sandwich'),
        placeSlot,
      );
      expect(authoring.bombPictureOpen).toEqual({
        status: 'matched',
        subject: 'كودو',
      });
      expect(draft.answerPayload.acceptedAnswers).toEqual(['كودو', 'Kudu']);
      const [request] = generateText.mock.calls[0] as unknown as [unknown];
      expect(JSON.stringify(request)).toContain('هرفي (Herfy)');
    });

    it('deals a «وش هالوجبة؟» slot a listed dish, searched for, never a picked picture', async () => {
      const { authoring, draft, generateText } = await run(scope, [], item, {
        ...slot,
        variantKey: 'signature-dish',
        variantPrompt: 'وش هالوجبة؟',
      });
      const intent = mediaIntentOf(authoring, 'item-image');
      const listed = new BombPictureService()
        .records('food', scope)
        .find((row) => row.nameEn === intent?.subject);
      expect(listed?.variant).toBe('signature-dish');
      expect(intent).not.toHaveProperty('pinned');
      expect(intent?.searchPhrases?.[0]).toBe(
        `${listed!.chainEn} ${listed!.nameEn}`,
      );
      expect(intent?.distinctiveOf).toContain(listed!.nameEn);
      expect(intent?.mustNotShow).toContain(listed!.chainEn);
      expect(draft.prompt.ar).toBe('وش هالوجبة؟');
      expect(draft.answerPayload.acceptedAnswers[0]).toBe(listed!.nameAr);
      expect(draft.metadata.entityId).toBe(
        bombPictureEntityId('food', scope, listed!.key),
      );
      const assigned = authoring.assignedSlot as { variantKey?: string };
      expect(assigned.variantKey).toBe('signature-dish');
      const [request] = generateText.mock.calls[0] as unknown as [unknown];
      expect(JSON.stringify(request)).toContain(
        'The engine searches for its picture',
      );
    });

    it('deals a «وش هالمطعم؟» slot a restaurant, never a café', async () => {
      const { draft, authoring } = await run(scope, [], item, placeSlot);
      expect(draft.prompt.ar).toBe('وش هالمطعم؟');
      expect(mediaIntentOf(authoring, 'item-image')).not.toHaveProperty(
        'pinned',
      );
    });

    it('searches an open item from the list once it matches', async () => {
      const { authoring } = await run(
        scope,
        allUsed(),
        written(['كودو'], 'Kudu chicken sandwich'),
        placeSlot,
      );
      const intent = mediaIntentOf(authoring, 'item-image');
      expect(intent).toMatchObject({
        subject: 'Kudu',
        subjectAr: 'كودو',
        distinctiveOf: 'Kudu (كودو)',
      });
      expect(intent?.searchPhrases).toContain('Kudu restaurant interior');
    });
  });

  describe('حلا وقهوة (owner, 2026-12-21)', () => {
    it('asks a café «وش هالكافيه؟», searched as its interior and cup', async () => {
      const { authoring, draft } = await run('sweets-coffee', [], item, {
        ...slot,
        familyNameAr: 'وش هالحلا أو الكافيه؟',
        variantKey: 'cafe',
        variantPrompt: 'وش هالكافيه؟',
      });
      const intent = mediaIntentOf(authoring, 'item-image');
      expect(draft.prompt.ar).toBe('وش هالكافيه؟');
      expect(intent).not.toHaveProperty('pinned');
      expect(intent?.searchPhrases).toEqual(
        expect.arrayContaining([
          `${intent!.subject} cafe interior`,
          `${intent!.subject} coffee cup`,
        ]),
      );
      expect(intent?.distinctiveOf).toBeDefined();
    });

    it('still takes the picked picture first for dates (owner decision pending)', async () => {
      const { authoring } = await run('sweets-coffee', [], item, {
        ...slot,
        familyKey: 'date-photo',
        familyNameAr: 'وش هالتمر؟',
        variantKey: 'date',
        variantPrompt: 'وش نوع هالتمر؟',
      });
      expect(mediaIntentOf(authoring, 'item-image')?.pinned).toBeDefined();
    });
  });

  it('leaves a Scope with no list to the model, as before', async () => {
    const { authoring, draft } = await run('arab-cuisine');
    const intent = mediaIntentOf(authoring, 'item-image');
    expect(intent?.subject).toBe('Chester Cheetah');
    expect(intent).not.toHaveProperty('pinned');
    expect(draft.answerPayload.acceptedAnswers).toEqual([
      'منتج من عند الموديل',
    ]);
  });
});

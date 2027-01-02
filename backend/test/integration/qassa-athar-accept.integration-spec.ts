import { ConfigModule } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { resolve as resolvePath } from 'path';
import { Connection, Types } from 'mongoose';
import { ContentEngineReviewService } from '../../src/modules/content-engine/application/content-engine-review.service';
import { ContentEngineModule } from '../../src/modules/content-engine/content-engine.module';
import { ENGINE_AI_PROVIDER } from '../../src/modules/content-engine/domain/content-engine.constants';
import { FACT_EVIDENCE_RETRIEVER } from '../../src/modules/content-engine/domain/fact-verification.types';
import {
  qassaAtharAcceptedAnswers,
  qassaAtharFactualClaims,
} from '../../src/modules/content-engine/domain/qassa-athar-authoring';
import { FakeAiProvider } from '../../src/modules/content-engine/testing/fake-ai.provider';
import { QASSA_ATHAR_COLUMNS } from '../../src/modules/live-game-sessions/domain/qassa-athar-columns';
import { QassaAtharAnimalPayload } from '../../src/modules/live-game-sessions/domain/qassa-athar-content';
import { isolatedTestDatabaseUri } from '../helpers/test-database';

/**
 * Accepting «خمّن المخفي» animals, through the owner's own button.
 *
 * Production, 2027-01-02: ten animals of one batch were all refused with
 * QASSA_ATHAR_ALREADY_IN_WORLD and none was in the World. Each met its own
 * stored row in the inventory the screen reads. Nothing is mocked between the
 * button and the database, because every step reads that inventory again.
 */
type Animal = [name: string, slug: string, ...values: (string | number)[]];

const TEN: Animal[] = [
  ['اللاما', 'llama', 'mammal', 'herbivore', 'mountains', 150, 4],
  ['الكوالا', 'koala', 'mammal', 'herbivore', 'forest', 9, 4],
  ['الراكون', 'raccoon', 'mammal', 'omnivore', 'forest', 7, 4],
  ['الموظ', 'moose', 'mammal', 'herbivore', 'forest', 500, 4],
  ['الوشق', 'lynx', 'mammal', 'carnivore', 'forest', 21, 4],
  ['الدب الأسود', 'black-bear', 'mammal', 'omnivore', 'forest', 120, 4],
  ['الوعل', 'ibex', 'mammal', 'herbivore', 'mountains', 80, 4],
  ['الأيل', 'deer', 'mammal', 'herbivore', 'forest', 160, 4],
  ['الجاموس', 'buffalo', 'mammal', 'herbivore', 'savanna', 600, 4],
  ['الدب القطبي', 'polar-bear', 'mammal', 'carnivore', 'polar', 450, 4],
];

describe('accepting «خمّن المخفي» animals', () => {
  let database: Connection;
  let review: ContentEngineReviewService;
  let worldId: Types.ObjectId;
  let scopeIds: Record<string, Types.ObjectId>;
  let challengeTypeId: Types.ObjectId;
  let ordinal = 0;

  const actor = {
    id: 'admin-reviewer',
    fullName: 'Admin Reviewer',
    email: 'reviewer@example.test',
    role: 'admin',
    subscriptionStatus: 'active',
    freeGamesUsed: 0,
  } as never;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              CONTENT_ENGINE_ENABLED: 'true',
              ENGINE_AUTHORING_ROOT: resolvePath(__dirname, '../../..'),
              AI_PROVIDER: 'fake',
              ENGINE_GENERATION_MODEL: 'fake-model',
            }),
          ],
        }),
        MongooseModule.forRoot(isolatedTestDatabaseUri('qassa-athar-accept')),
        ContentEngineModule,
      ],
    })
      .overrideProvider(ENGINE_AI_PROVIDER)
      .useValue(new FakeAiProvider({ text: () => '{}', model: 'fake-model' }))
      .overrideProvider(FACT_EVIDENCE_RETRIEVER)
      .useValue({ retrieve: async () => [] })
      .compile();
    review = moduleRef.get(ContentEngineReviewService);
    database = moduleRef.get<Connection>(getConnectionToken());
    await database.syncIndexes();
  }, 60_000);

  afterAll(async () => {
    await database?.dropDatabase();
    await database?.close();
  });

  beforeEach(async () => {
    ordinal = 0;
    for (const name of [
      'engine_jobs',
      'engine_candidates',
      'engine_draft_publications',
      'engine_inventory_fences',
      'content_items',
      'worlds',
      'scopes',
      'challenge_types',
    ])
      await database.collection(name).deleteMany({});
    worldId = new Types.ObjectId();
    challengeTypeId = new Types.ObjectId();
    scopeIds = { wild: new Types.ObjectId(), marine: new Types.ObjectId() };
    await database.collection('worlds').insertOne({
      _id: worldId,
      name: 'Animals',
      slug: 'animals',
      status: 'active',
      sortOrder: 0,
    });
    for (const [slug, _id] of Object.entries(scopeIds))
      await database.collection('scopes').insertOne({
        _id,
        worldId,
        name: slug,
        slug,
        excludedChallengeTypeIds: [],
        status: 'active',
        sortOrder: 0,
      });
    await database.collection('challenge_types').insertOne({
      _id: challengeTypeId,
      name: 'خمّن المخفي',
      slug: 'qassa-athar',
      family: 'signature',
      itemStructure: 'single',
      answerMode: 'match',
      defaultPresentation: { inputType: 'text', timerSeconds: null },
      scoringRuleId: 'qassa-athar',
      status: 'active',
      sortOrder: 0,
    });
  });

  const newJob = async (scopeKey = 'wild') => {
    const _id = new Types.ObjectId();
    await database.collection('engine_jobs').insertOne({
      _id,
      requestHash: String(_id),
      mechanicKey: 'qassa-athar',
      worldKey: 'animals',
      scopeKey,
      targetCount: 10,
      status: 'awaiting_review',
      leaseOwner: null,
      leaseExpiresAt: null,
      leaseEpoch: 1,
      attempts: 1,
      cancellationRequested: false,
      reservedMicros: 0,
      spentMicros: 0,
      pipelineStage: 'awaiting_review',
      stageCheckpoints: {},
    });
    return String(_id);
  };

  const draftOf = ([name, slug, ...values]: Animal, aliases: string[] = []) => {
    const keys = QASSA_ATHAR_COLUMNS.map((column) => column.key);
    return {
      prompt: { ar: name },
      answerPayload: {
        mode: 'match',
        acceptedAnswers: qassaAtharAcceptedAnswers(name, aliases),
      },
      mechanicPayload: {
        variant: 'qassa-athar-animal',
        animalId: slug,
        values: Object.fromEntries(keys.map((key, i) => [key, values[i]])),
        sources: Object.fromEntries(
          keys.map((key) => [key, `https://example.test/${slug}/${key}`]),
        ),
      } as QassaAtharAnimalPayload,
      metadata: { source: 'content-engine' },
    };
  };

  /** One stored question waiting for the owner. */
  const store = async (
    jobId: string,
    animal: Animal,
    over: Record<string, unknown> = {},
    aliases: string[] = [],
  ) => {
    const draft = draftOf(animal, aliases);
    const candidateId = `${animal[1]}-${ordinal}`;
    await database.collection('engine_candidates').insertOne({
      candidateId,
      jobId,
      ordinal: ordinal++,
      status: 'awaiting_review',
      draft,
      authoring: { qassaAthar: { scopeKey: 'wild' } },
      findings: [],
      contextHash: 'fixture',
      promptVersion: 'qassa-athar-v1',
      provider: 'fake',
      model: 'fake-model',
      attempt: 1,
      failureReason: null,
      factualClaims: qassaAtharFactualClaims(
        { nameAr: animal[0] },
        draft.mechanicPayload,
      ),
      factVerification: { state: 'SUPPORTED', claims: [] },
      qualityEvaluation: null,
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      reviewRevision: 0,
      reviewStatus: 'pending',
      humanAssessment: null,
      reviewDecision: null,
      reviewEvents: [],
      publishedContentItemId: null,
      writeEpoch: 1,
      createdAt: new Date(2027, 0, 1, 0, ordinal),
      ...over,
    });
    return candidateId;
  };

  const accept = (...ids: string[]) =>
    review.bulkApproveAndPublish(
      {
        candidates: ids.map((candidateId) => ({
          candidateId,
          expectedRevision: 0,
        })),
      },
      actor,
    );
  const ready = () =>
    database.collection('content_items').countDocuments({ status: 'ready' });
  const codes = (out: Awaited<ReturnType<typeof accept>>) =>
    out.results.map((row) =>
      row.status === 'approved' ? 'approved' : row.errorCode,
    );

  it('accepts one animal that is nowhere else', async () => {
    const id = await store(await newJob(), TEN[0]);
    expect(codes(await accept(id))).toEqual(['approved']);
    expect(await ready()).toBe(1);
  });

  it('accepts the ten of one batch together, refused once before', async () => {
    const jobId = await newJob();
    const ids: string[] = [];
    for (const animal of TEN)
      ids.push(
        await store(jobId, animal, {
          publishFailure: {
            code: 'QASSA_ATHAR_ALREADY_IN_WORLD',
            message: 'Fresh screening has blocking findings',
            at: new Date(),
            revision: 0,
          },
        }),
      );
    // The inbox takes «قبول» away from a refusal it believes is final.
    const cards = await review.inboxCards(ids);
    expect(cards.map((card) => card.publishFailure?.retry)).toEqual(
      ids.map(() => true),
    );
    expect(codes(await accept(...ids))).toEqual(ids.map(() => 'approved'));
    expect(await ready()).toBe(10);
  });

  it('keeps an animal clean when it is screened again, edited, or approved', async () => {
    const id = await store(await newJob(), TEN[0]);
    const blocking = (row: {
      findings?: { severity: string; code: string }[];
    }) => (row.findings ?? []).filter((found) => found.severity === 'blocking');
    const screened = await review.rescreenCandidate(id, 0, actor);
    expect(blocking(screened)).toEqual([]);
    const draft = draftOf(TEN[0], ['لاما الجبال']);
    const edited = await review.edit(
      id,
      {
        expectedRevision: 1,
        explanation: 'اسم ثاني',
        draft,
        factualClaims: [],
      } as never,
      actor,
    );
    expect(blocking(edited)).toEqual([]);
    const approved = await review.approve(
      id,
      {
        expectedRevision: 2,
        assessmentBasis: 'HUMAN_DIRECT_REVIEW',
        readyPublicationAuthorized: true,
      },
      actor,
    );
    const again = await review.rescreenCandidate(
      id,
      approved.reviewRevision,
      actor,
    );
    expect(again.reviewStatus).toBe('approved');
    await review.createDraft(id, again.reviewRevision, actor);
    await review.publishReady(id, again.reviewRevision + 1, actor);
    expect(await ready()).toBe(1);
  });

  describe('a real repeat', () => {
    it.each([
      ['its name', TEN[0], []],
      [
        'another name of it',
        ['لاما الأنديز', 'andes-llama', 'mammal', 'herbivore', 'desert', 91, 4],
        ['اللاما'],
      ],
    ] as [string, Animal, string[]][])(
      'of a published animal is refused by %s',
      async (_by, repeat, aliases) => {
        await accept(await store(await newJob(), TEN[0]));
        const second = await store(await newJob(), repeat, {}, aliases);
        expect(codes(await accept(second))).toEqual([
          'QASSA_ATHAR_ALREADY_IN_WORLD',
        ]);
        expect(await ready()).toBe(1);
      },
    );

    it('with the same value in every column is refused', async () => {
      await accept(await store(await newJob(), TEN[0]));
      const twin = await store(await newJob(), [
        'الألبكة',
        'alpaca',
        ...TEN[0].slice(2),
      ] as unknown as Animal);
      expect(codes(await accept(twin))).toEqual(['QASSA_ATHAR_TWIN']);
    });

    it('of an animal of another Scope is refused before a draft is made', async () => {
      await accept(await store(await newJob(), TEN[0]));
      const other = await store(await newJob('marine'), TEN[0], {
        authoring: { qassaAthar: { scopeKey: 'marine' } },
      });
      expect(codes(await accept(other))).toEqual([
        'QASSA_ATHAR_ALREADY_IN_WORLD',
      ]);
      // Still the owner's to reject: no draft is left behind.
      const row = await database
        .collection('engine_candidates')
        .findOne({ candidateId: other });
      expect(row).toMatchObject({
        reviewStatus: 'pending',
        publishedContentItemId: null,
      });
      expect(
        await database.collection('content_items').countDocuments({}),
      ).toBe(1);
    });

    it('between two waiting questions: the first accepted wins, the other is refused', async () => {
      const first = await store(await newJob(), TEN[0]);
      const second = await store(await newJob(), TEN[0]);
      expect(codes(await accept(second, first))).toEqual([
        'approved',
        'QASSA_ATHAR_ALREADY_IN_WORLD',
      ]);
    });

    it('inside one batch: the first accepted wins, the other is refused', async () => {
      const jobId = await newJob();
      const first = await store(jobId, TEN[0]);
      const second = await store(jobId, TEN[0]);
      expect(codes(await accept(first, second))).toEqual([
        'approved',
        'QASSA_ATHAR_ALREADY_IN_WORLD',
      ]);
    });
  });

  it('is not held back by the same animal rejected or dropped before', async () => {
    await store(await newJob(), TEN[0], { reviewStatus: 'rejected' });
    await store(await newJob(), TEN[0], { status: 'screened_reject' });
    const id = await store(await newJob(), TEN[0]);
    expect(codes(await accept(id))).toEqual(['approved']);
  });
});

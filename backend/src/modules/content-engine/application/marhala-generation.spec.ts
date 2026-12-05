import { ConfigService } from '@nestjs/config';
import {
  CandidateGeneratorService,
  MARHALA_CANDIDATE_SCHEMA,
  MARHALA_TASK_GUIDANCE,
  COMBO_TASK_GUIDANCE,
  RYO_TASK_GUIDANCE,
  settleMarhalaOptions,
} from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import {
  buildGenerationSpecification,
  isGenerationSpecificationComplete,
  promptVersionFor,
  resolveRequestedDifficulty,
} from '../domain/generation-specification';
import { resolveMediaRequirements } from '../domain/media-requirements';
import { ContentItemCompatibilityPolicy } from '../../world-content/domain/content-item-compatibility.policy';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ContentItemStatus,
  MARHALA_OPTION_COUNT,
  MARHALA_SLUG,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import { readMultipleChoicePayload } from '../../world-content/domain/multiple-choice-payload';
import {
  challengeType,
  scope,
} from '../../world-content/domain/world-content.fixtures';
import { ContentItemView } from '../../world-content/domain/world-content.types';
import { ResolvedAuthoringContext } from './authoring-context.service';

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

const context = () =>
  ({
    mechanicKey: MARHALA_SLUG,
    worldKey: 'video-games',
    scopeKey: 'gta',
    global: 'GLOBAL',
    mechanic: 'MARHALA',
    world: 'VIDEO GAMES',
    scope: 'GTA',
    knowledge: 'KNOWLEDGE',
    contextHash: 'c'.repeat(64),
    effectiveRules: { digest: 'r'.repeat(64) },
  }) as ResolvedAuthoringContext;

const authored = (over: Record<string, unknown> = {}) => ({
  concept: 'A familiar GTA character',
  marhalaDifficulty: 'easy',
  difficultyJustification: 'Recognizable from the main story.',
  imageSubject: '',
  imageSubjectAr: '',
  imageKind: '',
  imageMustNotShow: [],
  imageAltText: '',
  audioSubject: '',
  audioSubjectAr: '',
  audioCue: '',
  audioSourceContext: '',
  prompt: 'من بطل قصة سان أندرياس؟',
  options: [
    { id: 'a', label: 'CJ' },
    { id: 'b', label: 'Tommy Vercetti' },
    { id: 'c', label: 'Niko Bellic' },
    { id: 'd', label: 'Claude' },
  ],
  correctOptionId: 'a',
  distractorRationale: [
    { optionId: 'b', why: 'Vice City protagonist, the game before.' },
    { optionId: 'c', why: 'GTA IV protagonist.' },
    { optionId: 'd', why: 'GTA III protagonist, cameo in San Andreas.' },
  ],
  factualClaims: ['Carl Johnson is the protagonist of GTA San Andreas.'],
  ...over,
});

const parse = (over: Record<string, unknown> = {}) =>
  generator().parse(
    JSON.stringify({ candidates: [authored(over)] }),
    1,
    'multiple_choice',
    { mechanicKey: MARHALA_SLUG },
  )[0];

describe('المرحلة generation', () => {
  it('keeps an exact audio upload request beside the draft and rejects an incomplete one', () => {
    const candidate = parse({
      audioSubject: 'Marvel Rivals Scarlet Witch ultimate',
      audioSubjectAr: 'صوت ألتمت سكارليت ويتش',
      audioCue: 'العبارة القصيرة التي تبدأ تفعيل الألتمت',
      audioSourceContext: 'Marvel Rivals، صوت الشخصية أثناء تفعيل القدرة',
      prompt: 'مين صاحب الصوت؟',
    });
    expect(candidate.authoring?.audioIntent).toMatchObject({
      slotKey: 'item-audio',
      subject: 'Marvel Rivals Scarlet Witch ultimate',
    });
    expect(candidate.draft).not.toHaveProperty('audioIntent');
    expect(() => parse({ audioSubject: 'Unknown cue' })).toThrow(
      /MARHALA_AUDIO_INTENT_INCOMPLETE/,
    );

    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    const assigned = { assignedSlot: { evidenceType: 'audio' } };
    expect(
      screen
        .screen(
          candidate.draft,
          { ...candidate.authoring, ...assigned },
          { mechanicKey: MARHALA_SLUG },
        )
        .findings.map((f) => f.code),
    ).not.toContain('MARHALA_AUDIO_INTENT_REQUIRED');
    expect(
      screen
        .screen(candidate.draft, assigned, { mechanicKey: MARHALA_SLUG })
        .findings.map((f) => f.code),
    ).toContain('MARHALA_AUDIO_INTENT_REQUIRED');
  });
  it('has its own version, schema and difficulty vocabulary', () => {
    expect(promptVersionFor(MARHALA_SLUG)).toBe('marhala-v6');
    expect(MARHALA_CANDIDATE_SCHEMA).toBeDefined();
    expect(resolveRequestedDifficulty(MARHALA_SLUG)).toBe('mixed');
    expect(resolveRequestedDifficulty(MARHALA_SLUG, 'hard')).toBe('hard');
    expect(() =>
      resolveRequestedDifficulty(MARHALA_SLUG, 'relatively_difficult'),
    ).toThrow(/INVALID_DIFFICULTY_SELECTION/);
    expect(() => resolveRequestedDifficulty(MARHALA_SLUG, 1)).toThrow(
      /INVALID_DIFFICULTY_SELECTION/,
    );
  });

  it('builds a complete pinned generation specification without RYO targets', () => {
    const spec = buildGenerationSpecification({
      context: context(),
      targetCount: 5,
      difficulty: 'mixed',
    });
    expect(spec).toMatchObject({
      mechanicKey: MARHALA_SLUG,
      answerMode: 'multiple_choice',
      difficulty: 'mixed',
      ryoDifficultyTargets: null,
      promptVersion: 'marhala-v6',
    });
    expect(isGenerationSpecificationComplete(spec)).toBe(true);
  });

  it('uses its own authoring guidance and keeps media optional', () => {
    const prompt = generator().buildPrompt(context(), 5, 'multiple_choice', {
      difficulty: 'mixed',
    });
    expect(prompt).toContain(MARHALA_TASK_GUIDANCE);
    expect(prompt).not.toContain(COMBO_TASK_GUIDANCE);
    expect(prompt).not.toContain(RYO_TASK_GUIDANCE);
    expect(MARHALA_TASK_GUIDANCE).toMatch(/EXACTLY FOUR options/);
    expect(MARHALA_TASK_GUIDANCE).toMatch(/D-124/);
    // A marhala difficulty, not an اقرأ خصمك one, reaches the planner.
    expect(() =>
      generator().buildPrompt(context(), 5, 'multiple_choice', {
        difficulty: 'hard',
      }),
    ).not.toThrow();
    for (const scopeKey of [
      'gta',
      'call-of-duty',
      'fifa',
      'god-of-war',
      'minecraft',
      'overwatch',
      'resident-evil',
    ]) {
      expect(
        resolveMediaRequirements({ mechanicKey: MARHALA_SLUG, scopeKey }),
      ).toEqual([]);
    }
  });

  it('plans mixed bands as evenly as the batch size permits', () => {
    const planner = new GenerationPlannerService();
    expect(
      planner.plan({
        worldKey: 'video-games',
        scopeKey: 'gta',
        mechanicKey: MARHALA_SLUG,
        count: 5,
        difficulty: 'mixed',
      }).difficultyQuotas,
    ).toEqual({ easy: 2, medium: 2, hard: 1 });
    expect(
      planner.plan({
        worldKey: 'video-games',
        scopeKey: 'gta',
        mechanicKey: MARHALA_SLUG,
        count: 5,
        difficulty: 'hard',
      }).difficultyQuotas,
    ).toEqual({ hard: 5 });
  });

  it('persists only candidates matching an explicit difficulty request', async () => {
    const updateOne = jest.fn(() => ({ exec: async () => ({}) }));
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({
        candidates: [authored({ marhalaDifficulty: 'easy' })],
      }),
      usage: { promptTokens: 10, completionTokens: 20 },
    }));
    const live = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve: async () => ({}), settle: async () => ({}) } as never,
      { get: () => undefined } as unknown as ConfigService,
      { generateText } as never,
    );
    await expect(
      live.generate({
        jobId: 'marhala-explicit',
        leaseEpoch: 1,
        attempt: 1,
        context: context(),
        count: 1,
        difficulty: 'hard',
      }),
    ).rejects.toThrow(/MARHALA_DIFFICULTY_MISMATCH/);
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('persists a mixed batch only when the authored bands match the balanced plan', async () => {
    const updateOne = jest.fn(() => ({ exec: async () => ({}) }));
    const bands = ['easy', 'medium', 'hard', 'easy', 'medium'];
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({
        candidates: bands.map((band, ordinal) =>
          authored({
            marhalaDifficulty: band,
            prompt: `ما اسم الشخصية رقم ${ordinal + 1}؟`,
          }),
        ),
      }),
      usage: { promptTokens: 10, completionTokens: 20 },
    }));
    const live = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve: async () => ({}), settle: async () => ({}) } as never,
      { get: () => undefined } as unknown as ConfigService,
      { generateText } as never,
    );
    await expect(
      live.generate({
        jobId: 'marhala-mixed',
        leaseEpoch: 1,
        attempt: 1,
        context: context(),
        count: 5,
        difficulty: 'mixed',
      }),
    ).resolves.toHaveLength(5);
    expect(updateOne).toHaveBeenCalledTimes(5);
    expect(updateOne).toHaveBeenCalledWith(
      { jobId: 'marhala-mixed', ordinal: 0 },
      expect.objectContaining({
        $set: expect.objectContaining({
          authoring: expect.objectContaining({
            difficultyJustification: 'Recognizable from the main story.',
          }),
          draft: expect.objectContaining({
            mechanicPayload: { marhalaDifficulty: 'easy' },
          }),
        }),
      }),
      { upsert: true },
    );
    bands[4] = 'easy';
    await expect(
      live.generate({
        jobId: 'marhala-unbalanced',
        leaseEpoch: 1,
        attempt: 1,
        context: context(),
        count: 5,
        difficulty: 'mixed',
      }),
    ).rejects.toThrow(/MARHALA_DIFFICULTY_DISTRIBUTION_INVALID/);
    expect(updateOne).toHaveBeenCalledTimes(5);
  });

  it('parses four options with only marhalaDifficulty and retains the justification', () => {
    const candidate = parse();
    const payload = candidate.draft.answerPayload as {
      mode: string;
      options: { id: string; label: { ar: string } }[];
      correctOptionId: string;
    };
    expect(payload.mode).toBe('multiple_choice');
    expect(payload.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(payload.options.map((o) => o.label.ar).sort()).toEqual(
      ['CJ', 'Claude', 'Niko Bellic', 'Tommy Vercetti'].sort(),
    );
    expect(
      payload.options.find((o) => o.id === payload.correctOptionId)?.label.ar,
    ).toBe('CJ');
    expect(candidate.draft.answerPayload).not.toHaveProperty(
      'acceptedAnswers',
    );
    expect(candidate.draft.mechanicPayload).toEqual({
      marhalaDifficulty: 'easy',
    });
    expect(candidate.draft).not.toHaveProperty('difficulty');
    expect(candidate.authoring?.difficultyJustification).toBe(
      'Recognizable from the main story.',
    );
    // The rationale follows its option to wherever the shuffle put it.
    const rationale = candidate.authoring?.distractorRationale as {
      optionId: string;
      why: string;
    }[];
    expect(rationale).toHaveLength(3);
    for (const entry of rationale) {
      expect(entry.optionId).not.toBe(payload.correctOptionId);
    }
    const niko = payload.options.find((o) => o.label.ar === 'Niko Bellic')!;
    expect(rationale.find((e) => e.optionId === niko.id)?.why).toBe(
      'GTA IV protagonist.',
    );
    expect(() => parse({ marhalaDifficulty: 'سهل' })).toThrow(
      /MARHALA_DIFFICULTY_INVALID/,
    );
    expect(() => parse({ difficultyJustification: '' })).toThrow(
      /MARHALA_DIFFICULTY_JUSTIFICATION_REQUIRED/,
    );
  });

  it('lays the options out by a stable shuffle, not where the model put the answer', () => {
    const positions = new Set<string>();
    for (let n = 0; n < 12; n += 1) {
      const settled = settleMarhalaOptions(
        authored({ prompt: `سؤال رقم ${n}؟` }),
      );
      positions.add(settled.correctOptionId);
      expect(settleMarhalaOptions(authored({ prompt: `سؤال رقم ${n}؟` }))).toEqual(
        settled,
      );
    }
    expect(positions.size).toBeGreaterThan(1);
    // A correct id that names no option is left empty for the screen.
    expect(
      settleMarhalaOptions(authored({ correctOptionId: 'z' })).correctOptionId,
    ).toBe('');
  });

  it('blocks anything but four distinct options, and a correct option that stands out', () => {
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    screen.beginBatch();
    const codes = (over: Record<string, unknown>) =>
      screen
        .screen(parse(over).draft, undefined, { mechanicKey: MARHALA_SLUG })
        .findings.filter((f) => f.severity === 'blocking')
        .map((f) => f.code);
    const four = authored().options as { id: string; label: string }[];
    expect(codes({ options: four.slice(0, 3) })).toContain(
      'MARHALA_ITEM_CHOICES_INVALID',
    );
    expect(
      codes({
        options: [...four.slice(0, 3), { id: 'd', label: 'niko  bellic' }],
      }),
    ).toContain('MARHALA_ITEM_CHOICES_INVALID');
    // D-124: the one Latin name among Arabic ones gives itself away.
    expect(
      codes({
        options: [
          { id: 'a', label: 'CJ' },
          { id: 'b', label: 'تومي فيرسيتي' },
          { id: 'c', label: 'نيكو بيليك' },
          { id: 'd', label: 'كلود' },
        ],
      }),
    ).toContain('MARHALA_CORRECT_OPTION_SCRIPT_STANDS_OUT');
    expect(
      codes({
        options: [
          { id: 'a', label: '2004' },
          { id: 'b', label: 'Vice City' },
          { id: 'c', label: 'Liberty City' },
          { id: 'd', label: 'Los Santos' },
        ],
      }),
    ).toContain('MARHALA_CORRECT_OPTION_NUMBER_STANDS_OUT');
    // A typed answer is no longer an المرحلة item.
    expect(
      screen
        .screen(
          {
            prompt: { ar: 'من بطل قصة سان أندرياس؟' },
            answerPayload: { mode: 'match', acceptedAnswers: ['CJ'] },
            mechanicPayload: { marhalaDifficulty: 'easy' },
          },
          undefined,
          { mechanicKey: MARHALA_SLUG },
        )
        .findings.map((f) => f.code),
    ).toContain('MARHALA_ITEM_CHOICES_INVALID');
  });

  it('blocks a missing or invalid band in deterministic screening', () => {
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    screen.beginBatch();
    const candidate = parse();
    expect(
      screen
        .screen(candidate.draft, undefined, { mechanicKey: MARHALA_SLUG })
        .findings.filter((finding) => finding.severity === 'blocking'),
    ).toEqual([]);
    for (const mechanicPayload of [undefined, { marhalaDifficulty: 'سهل' }]) {
      expect(
        screen.screen({ ...candidate.draft, mechanicPayload }, undefined, {
          mechanicKey: MARHALA_SLUG,
        }).findings,
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: 'MARHALA_DIFFICULTY_REQUIRED',
            severity: 'blocking',
          }),
        ]),
      );
    }
  });

  it('produces a draft accepted by the runtime content contract', () => {
    const candidate = parse();
    const gta = scope({
      id: 'scope-gta',
      slug: 'gta',
      worldId: 'world-video-games',
      status: WorldContentStatus.ACTIVE,
    });
    const marhala = challengeType({
      id: 'challenge-marhala',
      slug: MARHALA_SLUG,
      family: ChallengeFamily.SIGNATURE,
      answerMode: ChallengeAnswerMode.MULTIPLE_CHOICE,
      status: WorldContentStatus.ACTIVE,
    });
    const item = {
      id: 'candidate-marhala',
      scopeId: gta.id,
      worldId: gta.worldId,
      prompt: candidate.draft.prompt,
      compatibleChallengeTypeIds: [marhala.id],
      answerPayload: candidate.draft.answerPayload,
      mechanicPayload: candidate.draft.mechanicPayload,
      isReusableAcrossSessions: false,
      status: ContentItemStatus.READY,
    } as ContentItemView;
    expect(
      new ContentItemCompatibilityPolicy().evaluate({
        item,
        scope: gta,
        worldStatus: WorldContentStatus.ACTIVE,
        challengeTypes: new Map([[marhala.id, marhala]]),
        authoring: { isNewItem: true },
      }).blockers,
    ).toEqual([]);
  });

  it('is read by the runtime while المرحلة still answers in match on staging', () => {
    const candidate = parse();
    expect(
      readMultipleChoicePayload(candidate.draft.answerPayload, {
        exactCount: MARHALA_OPTION_COUNT,
      }).ok,
    ).toBe(true);
    const gta = scope({
      id: 'scope-gta',
      slug: 'gta',
      worldId: 'world-video-games',
      status: WorldContentStatus.ACTIVE,
    });
    const marhala = challengeType({
      id: 'challenge-marhala',
      slug: MARHALA_SLUG,
      family: ChallengeFamily.SIGNATURE,
      answerMode: ChallengeAnswerMode.MATCH,
      status: WorldContentStatus.ACTIVE,
    });
    const item = {
      id: 'candidate-marhala',
      scopeId: gta.id,
      worldId: gta.worldId,
      prompt: candidate.draft.prompt,
      compatibleChallengeTypeIds: [marhala.id],
      answerPayload: candidate.draft.answerPayload,
      mechanicPayload: candidate.draft.mechanicPayload,
      isReusableAcrossSessions: false,
      status: ContentItemStatus.READY,
    } as ContentItemView;
    expect(
      new ContentItemCompatibilityPolicy().evaluate({
        item,
        scope: gta,
        worldStatus: WorldContentStatus.ACTIVE,
        challengeTypes: new Map([[marhala.id, marhala]]),
        authoring: { isNewItem: true },
      }).blockers,
    ).toEqual([]);
  });
});

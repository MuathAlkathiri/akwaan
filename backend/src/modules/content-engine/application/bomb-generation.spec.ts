import { ConfigService } from '@nestjs/config';
import { DeterministicScreenService } from './deterministic-screen.service';
import { ComposedVisualService } from './composed-visual.service';
import {
  BOMB_ANGLES,
  BOMB_CANDIDATE_SCHEMA,
  BOMB_MAX_PROMPT_LENGTH,
  BOMB_TASK_GUIDANCE,
  CandidateGeneratorService,
  COMBO_MAX_ACCEPTED_ANSWERS,
  COMBO_TASK_GUIDANCE,
  generatorAnswerModeFor,
} from './candidate-generator.service';
import { ContentItemCompatibilityPolicy } from '../../world-content/domain/content-item-compatibility.policy';
import {
  BOMB_IMAGE_SLOT,
  familyModalityOf,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import { evaluateCandidateMedia } from '../domain/candidate-media-plan';
import { planCandidateMedia } from '../domain/candidate-media-planning';
import { mediaIntentOf } from '../domain/candidate-media-intent';
import { adaptSchemaForOpenAiStrict } from '../infrastructure/openrouter-ai.provider';
import {
  BOMB_SLUG,
  ChallengeAnswerMode,
  ChallengeFamily,
  ContentItemStatus,
  ContentMediaType,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import {
  challengeType,
  scope,
} from '../../world-content/domain/world-content.fixtures';
import { ContentItemView } from '../../world-content/domain/world-content.types';
import { ResolvedAuthoringContext } from './authoring-context.service';
import {
  buildGenerationSpecification,
  isGenerationSpecificationComplete,
  promptVersionFor,
} from '../domain/generation-specification';

/**
 * القنبلة as a generatable mechanic.
 *
 * The fourth mechanic the engine can author and the first whose content is a
 * picture. It shares the `match` answer mode with الكومبو, so the seam these
 * tests hold is the one between the two: القنبلة must get its own prompt,
 * schema, parser and screen, and الكومبو must keep every rule it had.
 *
 * The other half is the picture. A generated Bomb candidate has no image yet —
 * it has a statement of which real image it needs — and the canonical media
 * contract must hold it back until a person has approved one.
 */
describe('القنبلة generation (bomb → match, one picture)', () => {
  const generator = () =>
    new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as unknown as ConfigService,
    );

  const context = (): ResolvedAuthoringContext =>
    ({
      mechanicKey: BOMB_SLUG,
      worldKey: 'football',
      scopeKey: 'premier-league',
      global: 'GLOBAL-TEXT',
      mechanic: 'MECHANIC-TEXT',
      world: 'WORLD-TEXT',
      scope: 'SCOPE-TEXT',
      knowledge: 'KNOWLEDGE-TEXT',
    }) as ResolvedAuthoringContext;

  const recognition = {
    concept: 'A manager any Premier League follower knows on sight.',
    imageSubject: 'Arsène Wenger',
    imageSubjectAr: 'أرسين فينغر',
    imageKind: 'person',
    imageMustNotShow: ['his name in a caption'],
    imageAltText: 'مدرب فرنسي يقف على خط التماس.',
    prompt: 'من هذا المدرب؟',
    acceptedAnswers: ['فينغر', 'أرسين فينغر', 'Wenger'],
    factualClaims: ['أرسين فينغر درّب أرسنال من 1996 إلى 2018.'],
  };

  const response = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ candidates: [{ ...recognition, ...over }] });

  const parse = (over: Record<string, unknown> = {}) =>
    generator().parse(response(over), 1, 'match', { mechanicKey: BOMB_SLUG });

  it('is a mechanic the engine can author, in the match answer mode', () => {
    expect(generatorAnswerModeFor(BOMB_SLUG)).toBe('match');
    expect(promptVersionFor(BOMB_SLUG)).toBe('bomb-v7');
  });

  describe('prompt and schema', () => {
    it('prompts with its own guidance and not الكومبو’s', () => {
      const prompt = generator().buildPrompt(context(), 10, 'match');
      expect(prompt).toContain(BOMB_TASK_GUIDANCE);
      expect(prompt).not.toContain(COMBO_TASK_GUIDANCE);
      expect(prompt).toContain('MECHANIC-TEXT');
      expect(prompt).not.toMatch(/comboStage|ladder|Steal\/Trust|slider/);
    });

    it('leaves الكومبو’s prompt exactly as it was', () => {
      const combo = generator().buildPrompt(
        { ...context(), mechanicKey: 'combo' },
        4,
        'match',
      );
      expect(combo).toContain(COMBO_TASK_GUIDANCE);
      expect(combo).not.toContain(BOMB_TASK_GUIDANCE);
    });

    it('asks for the picture before the wording', () => {
      const item = (
        BOMB_CANDIDATE_SCHEMA.properties as {
          candidates: { items: { required: string[] } };
        }
      ).candidates.items;
      expect(item.required.indexOf('imageSubject')).toBeLessThan(
        item.required.indexOf('prompt'),
      );
      expect(item.required).toEqual(
        expect.arrayContaining([
          'imageSubject',
          'imageSubjectAr',
          'imageKind',
          'imageMustNotShow',
          'imageAltText',
          'acceptedAnswers',
          'factualClaims',
        ]),
      );
    });

    it('makes the model commit to an angle and to the moment its answer is true for', () => {
      const item = (
        BOMB_CANDIDATE_SCHEMA.properties as {
          candidates: {
            items: {
              required: string[];
              properties: Record<string, { enum?: string[] }>;
            };
          };
        }
      ).candidates.items;
      expect(item.required).toEqual(
        expect.arrayContaining(['angle', 'timeAnchor']),
      );
      // Chosen before the wording, like the picture.
      expect(item.required.indexOf('angle')).toBeLessThan(
        item.required.indexOf('prompt'),
      );
      expect(item.properties.angle.enum).toEqual([...BOMB_ANGLES]);
    });

    it('tells the model to spread the angles and to pin changeable answers to a date', () => {
      expect(BOMB_TASK_GUIDANCE).toContain('SPREAD THE ANGLES');
      expect(BOMB_TASK_GUIDANCE).toContain('NO TROPHY QUIZZES');
      expect(BOMB_TASK_GUIDANCE).not.toContain('ترمز');
      expect(BOMB_TASK_GUIDANCE).toContain(
        'at least min(N, 4) different angles',
      );
      expect(BOMB_TASK_GUIDANCE).toContain('at most one item per batch');
      // Recall angles are the slow ones and are rationed.
      expect(BOMB_TASK_GUIDANCE).toContain(
        'Use at most ceil(N / 3) of them in a batch of N',
      );
      expect(BOMB_TASK_GUIDANCE).toContain('two or three seconds of thought');
      expect(BOMB_TASK_GUIDANCE).toContain(
        'ANSWERS THAT CAN CHANGE MUST BE PINNED TO A MOMENT IN THE PROMPT',
      );
      // The moment belongs in the prompt and is not the clue the bare-prompt
      // rule forbids: it says which fact is asked, not who is pictured.
      expect(BOMB_TASK_GUIDANCE).toContain(
        'The moment is not a clue about the subject',
      );
      expect(BOMB_TASK_GUIDANCE).toContain(
        'NEVER ASK A PICTURED PERSON WHICH CLUB OR NATIONAL TEAM',
      );
      // The old instruction that there were only two shapes is gone.
      expect(BOMB_TASK_GUIDANCE).not.toContain('only two');
    });

    it('tells the model the image is found, never drawn', () => {
      expect(BOMB_TASK_GUIDANCE).toMatch(/real photograph of already exists/);
      expect(BOMB_TASK_GUIDANCE).toMatch(/Never invent a scene/);
      expect(BOMB_TASK_GUIDANCE).toContain(
        `under ${BOMB_MAX_PROMPT_LENGTH} characters`,
      );
    });

    it('survives the OpenAI strict-schema adaptation', () => {
      // An unclassified keyword throws before a paid request is sent. A schema
      // that cannot be adapted would make every openai/* Bomb batch fail.
      expect(() =>
        adaptSchemaForOpenAiStrict(BOMB_CANDIDATE_SCHEMA),
      ).not.toThrow();
    });
  });

  describe('parsing', () => {
    it('parses a recognition item into a match payload with no media yet', () => {
      const [candidate] = parse();
      expect(candidate.draft).toEqual({
        prompt: { ar: 'من هذا المدرب؟' },
        answerPayload: {
          mode: 'match',
          acceptedAnswers: ['فينغر', 'أرسين فينغر', 'Wenger'],
        },
      });
      // No stage: that is الكومبو’s, and the Bomb READY gate does not ask for it.
      expect(candidate.draft).not.toHaveProperty('mechanicPayload');
      expect(candidate.draft).not.toHaveProperty('media');
      expect(candidate.factualClaims).toHaveLength(1);
    });

    it('records which real picture the item needs, beside the draft', () => {
      const [candidate] = parse();
      expect(candidate.authoring?.mediaIntent).toEqual({
        slotKey: BOMB_IMAGE_SLOT,
        subject: 'Arsène Wenger',
        subjectAr: 'أرسين فينغر',
        kind: 'person',
        mustNotShow: ['his name in a caption'],
        altText: 'مدرب فرنسي يقف على خط التماس.',
      });
      expect(mediaIntentOf(candidate.authoring, BOMB_IMAGE_SLOT)).toEqual(
        candidate.authoring?.mediaIntent,
      );
    });

    it('parses a name-completion item whose picture shows the person named', () => {
      const [candidate] = parse({
        concept: 'A surname everyone knows, a first name fewer recall.',
        imageSubject: 'Luka Modrić',
        imageSubjectAr: 'لوكا مودريتش',
        imageMustNotShow: ['the first name Luka as readable text'],
        imageAltText: 'لاعب وسط كرواتي بقميص أبيض.',
        prompt: 'وش الاسم الأول لمودريتش؟',
        acceptedAnswers: ['لوكا', 'Luka'],
        factualClaims: ['اسم مودريتش الأول هو لوكا.'],
      });
      expect(candidate.draft.prompt).toEqual({
        ar: 'وش الاسم الأول لمودريتش؟',
      });
      expect(candidate.authoring?.mediaIntent).toMatchObject({
        subject: 'Luka Modrić',
        mustNotShow: ['the first name Luka as readable text'],
      });
    });

    it('keeps the angle and the time anchor beside the draft, and drops an angle it does not know', () => {
      const [pinned] = parse({
        angle: 'affiliation',
        timeAnchor: 'موسم 2003-04',
        prompt: 'وش النادي اللي درّبه هذا المدرب موسم 2003-04؟',
        acceptedAnswers: ['أرسنال'],
      });
      expect(pinned.authoring).toMatchObject({
        angle: 'affiliation',
        timeAnchor: 'موسم 2003-04',
      });
      const [plain] = parse({ angle: 'something-else', timeAnchor: '' });
      expect(plain.authoring).not.toHaveProperty('angle');
      expect(plain.authoring).not.toHaveProperty('timeAnchor');
    });

    it('keeps an item whose kind it does not recognise', () => {
      const [candidate] = parse({ imageKind: 'hologram' });
      expect(candidate.authoring?.mediaIntent?.kind).toBe('other');
    });

    // Owner, 2026-11-28: an item died in review for repeating its own answer,
    // because «إشبيلية» and «اشبيلية» differ only by a hamza. The grader folds
    // them; the parser did not, so it kept both and the screen called the item
    // a duplicate of itself.
    it('folds two spellings the grader cannot tell apart', () => {
      const [candidate] = parse({
        acceptedAnswers: ['إشبيلية', 'اشبيلية', 'الهلال', 'هلال'],
      });
      expect(
        (candidate.draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers,
      ).toEqual(['إشبيلية', 'الهلال']);
    });

    it('drops a repeated answer instead of grading it twice', () => {
      const [candidate] = parse({
        acceptedAnswers: ['فينغر', ' فينغر ', 'Wenger'],
      });
      expect(
        (candidate.draft.answerPayload as { acceptedAnswers: string[] })
          .acceptedAnswers,
      ).toEqual(['فينغر', 'Wenger']);
    });

    it('refuses a candidate that does not say what its picture shows', () => {
      expect(() => parse({ imageSubject: '' })).toThrow(
        /BOMB_IMAGE_SUBJECT_REQUIRED/,
      );
      expect(() => parse({ imageSubject: undefined })).toThrow(
        /BOMB_IMAGE_SUBJECT_REQUIRED/,
      );
    });

    it('refuses an unanswerable or over-long grading contract', () => {
      expect(() => parse({ acceptedAnswers: [] })).toThrow(
        /BOMB_ACCEPTED_ANSWERS_INVALID/,
      );
      expect(() =>
        parse({
          acceptedAnswers: Array.from(
            { length: COMBO_MAX_ACCEPTED_ANSWERS + 1 },
            (_, i) => `answer-${i}`,
          ),
        }),
      ).toThrow(/BOMB_ACCEPTED_ANSWERS_INVALID/);
    });

    it('refuses a candidate that states no answer-critical claim', () => {
      expect(() => parse({ factualClaims: [] })).toThrow(
        /CANDIDATE_FACTUAL_CLAIMS_REQUIRED/,
      );
    });

    it('still parses a match response as الكومبو when no mechanic is named', () => {
      // The pre-Bomb call shape. A Bomb-shaped item has no stage, so it is
      // refused there rather than slipping through as a stage-less combo.
      expect(() => generator().parse(response(), 1, 'match')).toThrow(
        /COMBO_STAGE_INVALID/,
      );
    });
  });

  describe('the media contract holds the candidate until it has a picture', () => {
    const flags = {
      enrichment: true,
      imageGeneration: false,
      wigoloDiscovery: false,
    };

    it('governs every Bomb candidate with one required image slot', () => {
      expect(
        resolveMediaRequirements({ mechanicKey: BOMB_SLUG, scopeKey: 'any' }),
      ).toHaveLength(1);
      const outcome = planCandidateMedia({
        mechanicKey: BOMB_SLUG,
        scopeKey: 'premier-league',
        flags,
      });
      expect(outcome.governed).toBe(true);
      expect(outcome.planned).toEqual([BOMB_IMAGE_SLOT]);
      expect(outcome.mediaPlan).toEqual([
        expect.objectContaining({
          slotKey: BOMB_IMAGE_SLOT,
          purpose: 'gameplay',
          required: true,
          status: 'planned',
        }),
      ]);
    });
  });

  describe('the generated draft can actually be published once it has its image', () => {
    const policy = new ContentItemCompatibilityPolicy();
    const premierLeague = scope({
      id: 'scope-pl',
      slug: 'premier-league',
      name: 'Premier League',
      worldId: 'world-football',
      status: WorldContentStatus.ACTIVE,
    });
    const bomb = challengeType({
      id: 'challenge-bomb',
      slug: BOMB_SLUG,
      family: ChallengeFamily.COOP,
      answerMode: ChallengeAnswerMode.MATCH,
      status: WorldContentStatus.ACTIVE,
    });

    const blockers = (over: Partial<ContentItemView> = {}) => {
      const [candidate] = parse();
      return policy
        .evaluate({
          item: {
            id: 'engine-bomb-draft',
            scopeId: premierLeague.id,
            worldId: premierLeague.worldId,
            prompt: candidate.draft.prompt as ContentItemView['prompt'],
            compatibleChallengeTypeIds: [bomb.id],
            answerPayload: candidate.draft
              .answerPayload as ContentItemView['answerPayload'],
            // What the media stage writes at the slot’s target path.
            media: {
              type: ContentMediaType.IMAGE,
              assets: [
                {
                  url: '/uploads/world-content/content-items/engine-abc.jpg',
                  altText: 'مدرب فرنسي يقف على خط التماس.',
                },
              ],
            } as ContentItemView['media'],
            isReusableAcrossSessions: false,
            status: ContentItemStatus.READY,
            ...over,
          },
          scope: premierLeague,
          worldStatus: WorldContentStatus.ACTIVE,
          challengeTypes: new Map([[bomb.id, bomb]]),
          authoring: { isNewItem: true },
        })
        .blockers.map((problem) => problem.code);
    };

    it('reaches READY with no blockers', () => {
      expect(blockers()).toEqual([]);
    });

    it('is refused without an accepted answer', () => {
      // The negative control: an empty blocker list above must mean the item
      // passed the gate, not that the gate never looked at it.
      expect(
        blockers({
          answerPayload: {
            mode: 'match',
            acceptedAnswers: [],
          } as unknown as ContentItemView['answerPayload'],
        }),
      ).not.toEqual([]);
    });
  });

  describe('deterministic screening', () => {
    const screener = () => {
      const service = new DeterministicScreenService({
        get: () => undefined,
      } as unknown as ConfigService);
      service.beginBatch();
      return service;
    };

    const findings = (
      draftOver: Record<string, unknown> = {},
      options: {
        mechanicKey?: string;
        authoring?: Record<string, unknown> | null;
        severity?: 'blocking' | 'warning';
      } = {},
    ) => {
      const [candidate] = parse();
      return screener()
        .screen(
          { ...candidate.draft, ...draftOver },
          options.authoring === undefined
            ? (candidate.authoring as Record<string, unknown>)
            : options.authoring,
          {
            mechanicKey:
              'mechanicKey' in options ? options.mechanicKey : BOMB_SLUG,
          },
        )
        .findings.filter(
          (finding) => finding.severity === (options.severity ?? 'blocking'),
        )
        .map((finding) => finding.code);
    };

    it('accepts a well-formed Bomb candidate', () => {
      expect(findings()).toEqual([]);
      expect(findings({}, { severity: 'warning' })).not.toContain(
        'BOMB_IMAGE_SUBJECT_MISSING',
      );
    });

    it('does not ask a Bomb item for a combo stage', () => {
      expect(findings()).not.toContain('COMBO_STAGE_REQUIRED');
    });

    it('holds a Bomb-shaped item to الكومبو’s contract when the mechanic is not named', () => {
      // Fail closed: a call site that forgets the mechanic blocks the
      // candidate, rather than letting a stage-less combo through.
      expect(findings({}, { mechanicKey: undefined })).toContain(
        'COMBO_STAGE_REQUIRED',
      );
    });

    it('blocks an answer the prompt already gives away', () => {
      expect(findings({ prompt: { ar: 'هل هذا فينغر؟' } })).toContain(
        'ANSWER_LEAKAGE',
      );
    });

    // One vocabulary of now-words for every mechanic (see NOW_WORDS): the two
    // lists written a month apart each missed what the other had, so «حتى
    // اليوم» only warned in a Bomb prompt and «الحين» was unnoticed elsewhere.
    it.each([
      'حاليًا',
      'حالياً',
      'الحين',
      'الآن',
      'هذا الموسم',
      'هذا العام',
      'حتى اليوم',
      'في الوقت الحالي',
    ])(
      'blocks a question about the present moment (%s), whose answer will change',
      (word) => {
        expect(
          findings({
            prompt: { ar: `وش النادي اللي يدربه هذا المدرب ${word}؟` },
          }),
        ).toContain('BOMB_ANSWER_NOT_PINNED_IN_TIME');
      },
    );

    /**
     * A moment named in the prompt is allowed, and asked for.
     *
     * A screen rule blocking every four-digit number was added on 2026-11-28
     * and credited to an owner decision never made; the owner caught it on
     * 2026-11-30. What the bare-prompt rule forbids is a clue that would
     * answer the question with the picture removed, and a season is not one:
     * it says which fact is asked, not who is pictured.
     */
    it('lets a prompt name the season its answer belongs to', () => {
      const [candidate] = parse({
        angle: 'affiliation',
        imageKind: 'club-or-brand-mark',
        imageSubject: 'Arsenal FC crest',
        timeAnchor: 'موسم 2003-04',
        prompt: 'مين درّب هذا النادي موسم 2003-04؟',
        acceptedAnswers: ['أرسين فينغر'],
      });
      expect(
        findings(
          { prompt: { ar: 'مين درّب هذا النادي موسم 2003-04؟' } },
          { authoring: candidate.authoring as Record<string, unknown> },
        ),
      ).toEqual([]);
    });

    // The bare-prompt rule itself — a prompt that would still be answerable
    // with the picture removed — has no deterministic check, and an epithet
    // like «صاحب الموسم بلا خسارة» passes this screen. Blocking every date was
    // a proxy for it and a bad one: it refused the pinning the owner asked
    // for. Whether that rule can be checked at all, or belongs to review, is
    // the owner's call.
    it('does not pretend to catch an epithet that names the subject', () => {
      expect(
        findings({ prompt: { ar: 'مين هذا المدرب صاحب الموسم بلا خسارة؟' } }),
      ).toEqual([]);
    });

    it('warns when the item names a moment its prompt never mentions', () => {
      const [candidate] = parse({ timeAnchor: 'موسم 2003-04' });
      expect(
        findings(
          {},
          {
            authoring: candidate.authoring as Record<string, unknown>,
            severity: 'warning',
          },
        ),
      ).toContain('BOMB_TIME_ANCHOR_NOT_IN_PROMPT');
    });

    it('blocks asking a pictured person for an answer their shirt spells out', () => {
      // The batch of 2026-11-28 came back with no pictures at all because of
      // this shape: every photograph of the coach wore the answer.
      expect(
        findings({
          prompt: { ar: 'من أي نادي جاء هذا المدرب إلى مانشستر سيتي؟' },
        }),
      ).toContain('BOMB_ANSWER_WORN_IN_THE_PICTURE');
      expect(
        findings({ prompt: { ar: 'مع أي منتخب لعب هذا اللاعب؟' } }),
      ).toContain('BOMB_ANSWER_WORN_IN_THE_PICTURE');
    });

    it('leaves nationality and the crest itself alone', () => {
      // "من أي بلد هذا المدرب؟" was the one card in that batch that kept its
      // picture, and a crest answers for itself rather than for someone beside
      // it.
      expect(
        findings({ prompt: { ar: 'من أي بلد هذا المدرب؟' } }),
      ).not.toContain('BOMB_ANSWER_WORN_IN_THE_PICTURE');
      expect(
        findings({ prompt: { ar: 'لأي نادي هذا الشعار؟' } }),
      ).not.toContain('BOMB_ANSWER_WORN_IN_THE_PICTURE');
    });

    // The wording rule reads Arabic, so it only catches the shapes it knows.
    // The angle is declared beside the candidate, so a person asked for a club
    // is caught whatever words were chosen for it.
    it.each(['affiliation', 'moved'])(
      'blocks the "%s" angle on a picture of a person, whatever the wording',
      (angle) => {
        const [candidate] = parse({
          angle,
          prompt: { ar: 'وين كان قبل؟' } as unknown as string,
        });
        expect(
          findings(
            { prompt: { ar: 'وين كان قبل؟' } },
            { authoring: candidate.authoring as Record<string, unknown> },
          ),
        ).toContain('BOMB_ANGLE_NOT_FOR_A_PICTURED_PERSON');
      },
    );

    it('leaves those angles alone when the picture is not a person', () => {
      const [candidate] = parse({
        angle: 'affiliation',
        imageKind: 'club-or-brand-mark',
        imageSubject: 'Real Madrid CF crest',
        prompt: 'لأي نادي هذا الشعار؟',
        acceptedAnswers: ['ريال مدريد'],
      });
      expect(
        findings(
          { prompt: { ar: 'لأي نادي هذا الشعار؟' } },
          { authoring: candidate.authoring as Record<string, unknown> },
        ),
      ).not.toContain('BOMB_ANGLE_NOT_FOR_A_PICTURED_PERSON');
    });

    it('leaves the angles a pictured person can carry alone', () => {
      const [candidate] = parse({ angle: 'origin' });
      expect(
        findings(
          { prompt: { ar: 'من أي بلد هذا اللاعب؟' } },
          { authoring: candidate.authoring as Record<string, unknown> },
        ),
      ).toEqual([]);
    });

    // A template that fixes its question leaves the generator only the
    // subject. A prompt that came back different is a question nobody asked
    // for, and its answer may not even be about the picture that was found.
    it('holds a slot to the question its template fixed', () => {
      const [candidate] = parse();
      const authoring = {
        ...(candidate.authoring as Record<string, unknown>),
        assignedSlot: { variantPrompt: 'مين هذا اللاعب؟' },
      };
      expect(
        findings({ prompt: { ar: 'من أي بلد هذا اللاعب؟' } }, { authoring }),
      ).toContain('FIXED_PROMPT_NOT_USED');
      expect(
        findings({ prompt: { ar: 'مين هذا اللاعب؟' } }, { authoring }),
      ).not.toContain('FIXED_PROMPT_NOT_USED');
    });

    it('does not mind the spacing and letter forms grading already folds', () => {
      const [candidate] = parse();
      const authoring = {
        ...(candidate.authoring as Record<string, unknown>),
        assignedSlot: { variantPrompt: 'مين هذا اللاعب؟' },
      };
      expect(
        findings({ prompt: { ar: '  مين هذا اللاعب ؟ ' } }, { authoring }),
      ).not.toContain('FIXED_PROMPT_NOT_USED');
    });

    // The instructions and the catalogue templates are read through this same
    // screen, for every mechanic and every Scope, in
    // engine-rules-consistency.spec.ts — the drift of 2026-11-28/29 is guarded
    // there rather than here.

    it('blocks a prompt too long to read at a glance', () => {
      const long = 'من هذا المدرب الذي '.repeat(5);
      expect([...long.trim()].length).toBeGreaterThanOrEqual(
        BOMB_MAX_PROMPT_LENGTH,
      );
      expect(findings({ prompt: { ar: long } })).toContain(
        'BOMB_PROMPT_TOO_LONG',
      );
    });

    it('accepts a prompt just under the bound', () => {
      const prompt = `${'م'.repeat(BOMB_MAX_PROMPT_LENGTH - 2)}؟`;
      expect([...prompt].length).toBe(BOMB_MAX_PROMPT_LENGTH - 1);
      expect(findings({ prompt: { ar: prompt } })).not.toContain(
        'BOMB_PROMPT_TOO_LONG',
      );
    });

    it('warns when every accepted answer is in Latin letters', () => {
      expect(
        findings(
          {
            answerPayload: { mode: 'match', acceptedAnswers: ['Porsche'] },
          },
          { severity: 'warning' },
        ),
      ).toContain('BOMB_ANSWER_HAS_NO_ARABIC_SPELLING');
      expect(
        findings(
          {
            answerPayload: {
              mode: 'match',
              acceptedAnswers: ['بورش', 'Porsche'],
            },
          },
          { severity: 'warning' },
        ),
      ).not.toContain('BOMB_ANSWER_HAS_NO_ARABIC_SPELLING');
    });

    it('blocks an empty grading contract', () => {
      expect(
        findings({ answerPayload: { mode: 'match', acceptedAnswers: [] } }),
      ).toContain('ACCEPTED_ANSWERS_REQUIRED');
    });

    it('warns, without blocking, when the candidate cannot be searched for', () => {
      // The image is still required — by the media contract. This only tells
      // the reviewer that it will have to be supplied by hand.
      expect(findings({}, { authoring: null })).toEqual([]);
      expect(findings({}, { authoring: null, severity: 'warning' })).toContain(
        'BOMB_IMAGE_SUBJECT_MISSING',
      );
    });
  });

  /**
   * D-140: a Bomb question with no photo has its short question in
   * `prompt.ar`, shown as the heading like every Bomb question, and the
   * engine draws its content (`cardText`) as the item's picture. Only a slot
   * whose family or variant declared `evidenceType: "none"` is one; the drawn
   * card fills the ordinary `item-image` slot, so every picture rule holds.
   */
  describe('the text card (D-140)', () => {
    const textCard = {
      concept: 'Four words every Spacetoon child sang.',
      imageSubject: '',
      imageSubjectAr: '',
      imageKind: 'other',
      imageMustNotShow: [],
      imageAltText: '',
      imageParts: [],
      imageAssemblyInstruction: '',
      angle: 'identify',
      timeAnchor: '',
      cardText: 'أحلام، كرة، ملعب، أبطال',
      prompt: 'وش اسم الكرتون؟',
      acceptedAnswers: ['الكابتن ماجد', 'Captain Majed'],
      factualClaims: ['هذي الكلمات من شارة الكابتن ماجد.'],
    };
    const drawnAuthoring = (authoring: unknown, failureReason?: string) => ({
      ...(authoring as Record<string, unknown>),
      assignedSlot: {
        slotIndex: 0,
        familyKey: 'four-words',
        evidenceType: 'none',
      },
      bombTextCard: { kind: 'question', size: 64, lines: 1 },
      composedVisual: {
        familyKey: 'four-words',
        variant: 'bomb-text-card',
        variantKey: 'bomb-text-card',
        ...(failureReason ? { failureReason } : {}),
      },
    });
    const drawnPicture = {
      type: 'image',
      assets: [{ url: '/uploads/text-card.png', altText: textCard.cardText }],
    };
    const parseBatch = (
      items: Record<string, unknown>[],
      bombTextCardOrdinals?: ReadonlySet<number>,
    ) =>
      generator().parse(
        JSON.stringify({ candidates: items }),
        items.length,
        'match',
        {
          mechanicKey: BOMB_SLUG,
          ...(bombTextCardOrdinals ? { bombTextCardOrdinals } : {}),
        },
      );
    const governedPlan = async () => {
      const service = new ComposedVisualService(undefined, {
        ingestBytes: jest.fn(async () => ({
          status: 'resolved',
          asset: {
            url: '/uploads/text-card.png',
            mimetype: 'image/png',
            width: 1648,
            height: 760,
            sha256: 'a',
          },
          provenance: { acquisition: 'generate' },
        })),
      } as never);
      const stored = await service.storePicture(
        Buffer.from('png'),
        textCard.cardText,
        { mechanicKey: BOMB_SLUG, scopeKey: 'spacetoon' },
      );
      return stored.governed!;
    };
    const screen = (
      draft: Record<string, unknown>,
      authoring: Record<string, unknown>,
    ) => {
      const screened = new DeterministicScreenService({
        get: () => undefined,
      } as unknown as ConfigService);
      screened.beginBatch();
      return screened
        .screen(draft, authoring, { mechanicKey: BOMB_SLUG })
        .findings.map((finding) => finding.code);
    };

    it('parses a text-card slot: the short question in prompt.ar, the content on the item', () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      expect(candidate.draft).toEqual({
        prompt: { ar: 'وش اسم الكرتون؟' },
        answerPayload: {
          mode: 'match',
          acceptedAnswers: ['الكابتن ماجد', 'Captain Majed'],
        },
        mechanicPayload: {
          bombTextCard: { text: 'أحلام، كرة، ملعب، أبطال' },
        },
      });
      // No fetch: the engine draws the picture, nothing is searched for.
      expect(candidate.authoring).not.toHaveProperty('mediaIntent');
      expect(mediaIntentOf(candidate.authoring, BOMB_IMAGE_SLOT)).toBeNull();
    });

    it('still refuses a pictured slot that names no picture', () => {
      expect(() => parseBatch([textCard])).toThrow(
        /BOMB_IMAGE_SUBJECT_REQUIRED/,
      );
      // The text card of one slot never excuses the next.
      expect(() =>
        parseBatch(
          [textCard, { ...recognition, imageSubject: '' }],
          new Set([0]),
        ),
      ).toThrow(/BOMB_IMAGE_SUBJECT_REQUIRED/);
    });

    it('refuses a text-card slot with no content to draw', () => {
      expect(() =>
        parseBatch([{ ...textCard, cardText: '  ' }], new Set([0])),
      ).toThrow(/BOMB_TEXT_CARD_TEXT_REQUIRED/);
      expect(() =>
        parseBatch(
          [{ ...textCard, cardText: undefined } as Record<string, unknown>],
          new Set([0]),
        ),
      ).toThrow(/BOMB_TEXT_CARD_TEXT_REQUIRED/);
    });

    it('lets a text card accept up to 80 names, in the parse and in the screen', () => {
      const accepting = (count: number) => ({
        ...textCard,
        acceptedAnswers: Array.from({ length: count }, (_, i) => `اسم ${i}`),
      });
      const [candidate] = parseBatch([accepting(70)], new Set([0]));
      expect(candidate.draft.answerPayload).toMatchObject({
        acceptedAnswers: accepting(70).acceptedAnswers,
      });
      expect(() => parseBatch([accepting(81)], new Set([0]))).toThrow(
        /BOMB_ACCEPTED_ANSWERS_INVALID/,
      );

      const screened = (count: number, over: Record<string, unknown> = {}) =>
        screen(
          {
            ...candidate.draft,
            media: drawnPicture,
            answerPayload: {
              mode: 'match',
              acceptedAnswers: accepting(count).acceptedAnswers,
            },
            ...over,
          },
          drawnAuthoring(candidate.authoring),
        );
      expect(screened(70)).not.toContain('ACCEPTED_ANSWERS_TOO_MANY');
      expect(screened(81)).toContain('ACCEPTED_ANSWERS_TOO_MANY');
      // A picture question keeps its ten.
      expect(screened(11, { mechanicPayload: undefined })).toContain(
        'ACCEPTED_ANSWERS_TOO_MANY',
      );
    });

    it('ignores card text on a photo slot', () => {
      const [pictured] = parseBatch([{ ...recognition, cardText: 'نص' }]);
      const [alone] = parse();
      expect(pictured).toEqual(alone);
      expect(pictured.draft).not.toHaveProperty('mechanicPayload');
    });

    it('parses a pictured slot beside a text card exactly as before', () => {
      const [, pictured] = parseBatch([textCard, recognition], new Set([0]));
      const [alone] = parse();
      expect(pictured).toEqual(alone);
      expect(mediaIntentOf(pictured.authoring, BOMB_IMAGE_SLOT)).toEqual(
        expect.objectContaining({ subject: 'Arsène Wenger' }),
      );
    });

    it('keeps every other contract on a text card', () => {
      expect(() =>
        parseBatch([{ ...textCard, factualClaims: [] }], new Set([0])),
      ).toThrow(/CANDIDATE_FACTUAL_CLAIMS_REQUIRED/);
      expect(() =>
        parseBatch([{ ...textCard, acceptedAnswers: [] }], new Set([0])),
      ).toThrow(/BOMB_ACCEPTED_ANSWERS_INVALID/);
    });

    it('asks a text card for its picture like every other Bomb item', () => {
      for (const familyModality of [undefined, 'image', 'text', 'none']) {
        expect(
          resolveMediaRequirements({
            mechanicKey: BOMB_SLUG,
            scopeKey: 'spacetoon',
            familyModality,
          }).map((slot) => [slot.slotKey, slot.required]),
        ).toEqual([[BOMB_IMAGE_SLOT, true]]);
      }
    });

    it('is held without its drawing, and drawn waits only for picture approval', async () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      const familyModality = familyModalityOf(
        drawnAuthoring(candidate.authoring),
      );
      expect(familyModality).toBe('none');
      const held = evaluateCandidateMedia({
        mechanicKey: BOMB_SLUG,
        scopeKey: 'spacetoon',
        familyModality,
        draft: candidate.draft,
        mediaPlan: [],
        mediaReviewRevision: 0,
      });
      expect(held.ready).toBe(false);
      expect(held.blockers.map((b) => b.code)).not.toEqual([
        'MEDIA_REVIEW_REQUIRED',
      ]);

      // Drawn, it waits only for the person who approves every Bomb
      // picture (D-021), as a composed board does.
      const governed = await governedPlan();
      const drawn = evaluateCandidateMedia({
        mechanicKey: BOMB_SLUG,
        scopeKey: 'spacetoon',
        familyModality,
        draft: { ...candidate.draft, media: drawnPicture },
        mediaPlan: governed.mediaPlan,
        mediaReviewRevision: governed.mediaReviewRevision || 1,
      });
      expect(drawn.blockers.map((b) => b.code)).toEqual([
        'MEDIA_REVIEW_REQUIRED',
      ]);
    });

    it('leaves the drawn picture alone when the media plan is built', async () => {
      const governed = await governedPlan();
      const outcome = planCandidateMedia({
        mechanicKey: BOMB_SLUG,
        scopeKey: 'spacetoon',
        familyModality: 'none',
        mediaPlan: governed.mediaPlan,
        flags: {
          enrichment: true,
          imageGeneration: false,
          wigoloDiscovery: false,
        },
      });
      expect(outcome.governed).toBe(true);
      expect(outcome.planned).toEqual([]);
      expect(outcome.settled).toEqual([BOMB_IMAGE_SLOT]);
    });

    it('blocks a text card whose picture was not drawn', () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      expect(
        screen(candidate.draft, drawnAuthoring(candidate.authoring)),
      ).toContain('COMPOSED_VISUAL_MISSING');
      expect(
        screen(
          { ...candidate.draft, media: drawnPicture },
          drawnAuthoring(candidate.authoring, 'BOMB_TEXT_CARD_TOO_LONG'),
        ),
      ).toContain('COMPOSED_VISUAL_MISSING');
    });

    it('passes a drawn text card without asking it to name a photo', () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      const codes = screen(
        { ...candidate.draft, media: drawnPicture },
        drawnAuthoring(candidate.authoring),
      );
      expect(codes).not.toContain('COMPOSED_VISUAL_MISSING');
      expect(codes).not.toContain('BOMB_IMAGE_SUBJECT_MISSING');
    });

    it('still holds a text card to the prompt length', () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      expect(
        screen(
          {
            ...candidate.draft,
            media: drawnPicture,
            prompt: { ar: 'ك'.repeat(BOMB_MAX_PROMPT_LENGTH) },
          },
          drawnAuthoring(candidate.authoring),
        ),
      ).toContain('BOMB_PROMPT_TOO_LONG');
    });

    it('gives the card text its own limit, and keeps the prompt to its own', () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      const withCard = (text: string) => ({
        ...candidate.draft,
        media: drawnPicture,
        mechanicPayload: { bombTextCard: { text } },
      });
      const authoring = drawnAuthoring(candidate.authoring);
      // A card far longer than any prompt may be is fine within 160.
      const long = 'كلمة '.repeat(30).trim();
      expect([...long].length).toBeGreaterThan(BOMB_MAX_PROMPT_LENGTH);
      const fine = screen(withCard(long), authoring);
      expect(fine).not.toContain('BOMB_TEXT_CARD_TOO_LONG');
      expect(fine).not.toContain('BOMB_PROMPT_TOO_LONG');
      expect(screen(withCard('ك'.repeat(161)), authoring)).toContain(
        'BOMB_TEXT_CARD_TOO_LONG',
      );
      expect(screen(withCard('أ ____ ب ____ ج'), authoring)).toContain(
        'BOMB_TEXT_CARD_TOO_MANY_BLANKS',
      );
      expect(screen(withCard(''), authoring)).toContain(
        'BOMB_TEXT_CARD_TEXT_REQUIRED',
      );
    });

    it('refuses a card that shows the answer', () => {
      const [candidate] = parseBatch([textCard], new Set([0]));
      const codes = screen(
        {
          ...candidate.draft,
          media: drawnPicture,
          mechanicPayload: {
            bombTextCard: { text: 'أحلام وكرة مع الكابتن ماجد' },
          },
        },
        drawnAuthoring(candidate.authoring),
      );
      expect(codes).toContain('BOMB_TEXT_CARD_ANSWER_LEAK');
      expect(
        screen(
          { ...candidate.draft, media: drawnPicture },
          drawnAuthoring(candidate.authoring),
        ),
      ).not.toContain('BOMB_TEXT_CARD_ANSWER_LEAK');
    });

    it('screens a photo item with no card checks at all', () => {
      const [pictured] = parse();
      const codes = screen(
        {
          ...pictured.draft,
          media: { type: 'image', assets: [{ url: '/uploads/w.webp' }] },
        },
        pictured.authoring as Record<string, unknown>,
      );
      expect(codes.filter((code) => code.startsWith('BOMB_TEXT_CARD'))).toEqual(
        [],
      );
    });

    it('tells the model a text-card slot has a short prompt and a card text', () => {
      expect(BOMB_TASK_GUIDANCE).toContain('Text card: NO PHOTO');
      expect(BOMB_TASK_GUIDANCE).toContain('D-140');
      expect(BOMB_TASK_GUIDANCE).toContain('____');
      expect(BOMB_TASK_GUIDANCE).toContain('`cardText`');
      expect(BOMB_TASK_GUIDANCE).toContain('«وش الكلمة الناقصة؟»');
      const item = (
        BOMB_CANDIDATE_SCHEMA as {
          properties: {
            candidates: {
              items: {
                required: string[];
                properties: Record<string, unknown>;
              };
            };
          };
        }
      ).properties.candidates.items;
      expect(item.required).toContain('cardText');
      expect(item.properties).toHaveProperty('cardText');
      // The picture rule itself is still there for every other slot.
      expect(BOMB_TASK_GUIDANCE).toContain(
        'EVERY item is about ONE final authentic picture.',
      );
    });
  });

  describe('the pipeline can reach the mechanic', () => {
    const config = () =>
      ({
        get: (key: string) =>
          ({
            CONTENT_ENGINE_ENABLED: 'true',
            ENGINE_PROVIDER_NAME: 'fake',
            ENGINE_GENERATION_MODEL: 'fake-model',
            ENGINE_OUTPUT_TOKENS_PER_CANDIDATE: '800',
          })[key],
      }) as unknown as ConfigService;

    const specContext = {
      mechanicKey: BOMB_SLUG,
      worldKey: 'football',
      scopeKey: 'premier-league',
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1 as const,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    };

    it('builds a complete specification a job can be queued with', () => {
      const spec = buildGenerationSpecification({
        config: config(),
        context: specContext,
        targetCount: 10,
      });
      expect(spec.answerMode).toBe('match');
      expect(spec.promptVersion).toBe('bomb-v7');
      expect(spec.difficulty).toBeNull();
      expect(isGenerationSpecificationComplete(spec)).toBe(true);
    });

    it('refuses a difficulty selection, which Bomb does not have', () => {
      expect(() =>
        buildGenerationSpecification({
          config: config(),
          context: specContext,
          targetCount: 10,
          difficulty: 'easy',
        } as never),
      ).toThrow(/DIFFICULTY_SELECTION_NOT_SUPPORTED/);
    });
  });
});

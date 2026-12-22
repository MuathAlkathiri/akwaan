import { ConfigService } from '@nestjs/config';
import {
  BOMB_CANDIDATE_SCHEMA,
  CLOSEST_CANDIDATE_SCHEMA,
  COMBO_CANDIDATE_SCHEMA,
  settleClosestGrid,
  DEFAULT_RYO_DIFFICULTY_TARGETS,
  ORIGINALITY_GUIDANCE,
  PROMPT_VERSIONS,
  RYO_DIFFICULTY_CONFIG_KEYS,
  RYO_CANDIDATE_SCHEMA,
  RYO_CONFIDENCE_BANDS,
  RYO_TARGET_CONFIDENCE_BANDS,
  RYO_TASK_GUIDANCE,
  PUZZLES_RYO_TASK_GUIDANCE,
  EXISTING_CONTENT_MAX_CHARS,
  EXISTING_CONTENT_MAX_ITEMS,
  formatExistingContent,
  MOVING_XO_CANDIDATE_SCHEMA,
  MOVING_XO_TASK_GUIDANCE,
  ODD_PIECE_CANDIDATE_SCHEMA,
  ODD_PIECE_TASK_GUIDANCE,
  CLOSEST_TASK_GUIDANCE,
  CandidateGeneratorService,
  OUTPUT_TOKENS_PER_CANDIDATE,
  estimateGenerationPromptTokens,
  filterKnowledgeToAssignedFamilies,
  parseCandidateJsonObject,
  IMAGE_INTENT_SCHEMA_FIELDS,
  imageIntentFrom,
} from './candidate-generator.service';
import { ProviderOutputTokensExhaustedError } from '../domain/content-engine.constants';
import {
  ODD_PIECE_PROMPT_POOL,
  selectOddPiecePrompt,
} from '../domain/odd-piece-prompt';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { promptVersionFor } from '../domain/generation-specification';

/**
 * Prompt construction and Closest parsing.
 *
 * These assert the *shape* of what is asked of a model and what is kept from
 * its reply. They say nothing about whether a real model then writes good
 * puzzles — only a live pilot shows that.
 */
const service = (config: Record<string, string> = {}) =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: (key: string) => config[key] } as unknown as ConfigService,
  );

const context = (over: Partial<ResolvedAuthoringContext> = {}) =>
  ({
    mechanicKey: 'closest',
    worldKey: 'puzzles',
    scopeKey: 'numbers-estimation',
    global: 'GLOBAL-TEXT',
    mechanic: 'MECHANIC-TEXT',
    world: 'WORLD-TEXT',
    scope: 'SCOPE-TEXT',
    knowledge: 'KNOWLEDGE-TEXT',
    exemplars: '',
    historicalExemplars: '',
    exemplarDiagnostics: [],
    contextHash: 'hash',
    ...over,
  }) as ResolvedAuthoringContext;

const closestItem = (over: Record<string, unknown> = {}) => ({
  concept: 'Cups in a triangular stack',
  answerBasis: 'reasoning',
  playerReasoningStrategy: 'Approximate twelve rows averaging six cups each.',
  prompt: 'كم كوبًا في الهرم كله؟',
  domainDescription: 'totals of a triangular stack, up to about 150',
  min: 0,
  max: 150,
  step: 2,
  correctValue: 78,
  stepsFromMin: 39,
  unit: 'كوب',
  factualClaims: ['A 12-row triangular stack holds 78 cups.'],
  ...over,
});

const parse = (items: unknown[]) =>
  (
    service() as unknown as {
      parse: (raw: string, count: number, mode: string) => unknown[];
    }
  ).parse(JSON.stringify({ candidates: items }), items.length, 'closest');

describe('settling the grid of a derived مين أقرب answer', () => {
  type Parsed = {
    draft: {
      answerPayload: { correctValue: number };
      mechanicPayload: { closestSlider: Record<string, number> };
    };
    authoring: Record<string, unknown>;
  };
  const parsed = (over: Record<string, unknown>) =>
    parse([closestItem(over)])[0] as Parsed;

  it('leaves a grid that already reaches the answer exactly as stated', () => {
    const item = parsed({});
    expect(item.draft.mechanicPayload.closestSlider.step).toBe(2);
    expect(item.authoring.stepsFromMin).toBe(39);
    expect(item.authoring).not.toHaveProperty('gridRepair');
  });

  it('takes a finer step when a tidy one cannot land on the answer', () => {
    // The first real batch: 22 teams home and away is 462 matches, authored
    // on 50→1000 in tens, with a stepsFromMin of 0.
    const item = parsed({
      min: 50,
      max: 1000,
      step: 10,
      correctValue: 462,
      stepsFromMin: 0,
    });
    expect(item.draft.answerPayload.correctValue).toBe(462);
    expect(item.draft.mechanicPayload.closestSlider).toMatchObject({
      min: 50,
      max: 1000,
      step: 2,
    });
    expect(item.authoring.stepsFromMin).toBe(206);
    expect(item.authoring.gridRepair).toEqual({
      statedStep: 10,
      statedStepsFromMin: 0,
    });
  });

  it('takes the roundest step that still reaches the answer and the far end', () => {
    expect(
      settleClosestGrid({ min: 0, max: 1000, step: 100, correctValue: 750 }),
    ).toEqual({ step: 50, stepsFromMin: 15 });
    expect(
      settleClosestGrid({ min: 100, max: 1000, step: 100, correctValue: 756 }),
    ).toEqual({ step: 2, stepsFromMin: 328 });
    // Never coarser than the step the author chose.
    expect(
      settleClosestGrid({ min: 0, max: 1000, step: 10, correctValue: 500 }),
    ).toEqual({ step: 10, stepsFromMin: 50 });
  });

  it('corrects a wrong stepsFromMin on a grid that was already right', () => {
    const item = parsed({ stepsFromMin: 0 });
    expect(item.draft.mechanicPayload.closestSlider.step).toBe(2);
    expect(item.authoring.stepsFromMin).toBe(39);
    expect(item.authoring.gridRepair).toEqual({
      statedStep: 2,
      statedStepsFromMin: 0,
    });
  });

  it('never moves an endpoint and never rounds the answer', () => {
    const item = parsed({ min: 3, max: 997, step: 50, correctValue: 461 });
    expect(item.draft.answerPayload.correctValue).toBe(461);
    expect(item.draft.mechanicPayload.closestSlider).toMatchObject({
      min: 3,
      max: 997,
      step: 2,
    });
  });

  it("does not touch a knowledge-anchored item: its grid is the author's claim to check", () => {
    const item = parsed({
      answerBasis: 'knowledge-anchored',
      min: 50,
      max: 1000,
      step: 10,
      correctValue: 462,
      stepsFromMin: 0,
    });
    expect(item.draft.mechanicPayload.closestSlider.step).toBe(10);
    expect(item.authoring.stepsFromMin).toBe(0);
    expect(item.authoring).not.toHaveProperty('gridRepair');
  });

  describe('between-anchors', () => {
    const yearLine = (over: Record<string, unknown> = {}) =>
      parsed({
        answerBasis: 'knowledge-anchored',
        prompt: 'بين 1 يناير و31 ديسمبر، وين يجي يوم التأسيس؟',
        sliderMode: 'between-anchors',
        leftAnchor: '1 يناير',
        rightAnchor: '31 ديسمبر',
        min: 1,
        max: 365,
        step: 5,
        correctValue: 53,
        stepsFromMin: 10,
        unit: 'يوم',
        displayFormat: 'number',
        ...over,
      });

    it('authors a labelled line with no unit, and settles its step', () => {
      const item = yearLine();
      expect(item.draft.mechanicPayload.closestSlider).toEqual({
        mode: 'between-anchors',
        min: 1,
        max: 365,
        // 5 cannot land on day 53; the players never see the step.
        step: 1,
        leftAnchor: '1 يناير',
        rightAnchor: '31 ديسمبر',
      });
      expect(item.draft.answerPayload.correctValue).toBe(53);
      expect(item.authoring.stepsFromMin).toBe(52);
    });

    it('rejects a line without two distinct labels', () => {
      expect(() => yearLine({ rightAnchor: '' })).toThrow(
        /two distinct labels/,
      );
      expect(() => yearLine({ rightAnchor: '1 يناير' })).toThrow(
        /two distinct labels/,
      );
    });

    it('keeps an ordinary item numeric when the field is absent or numeric-range', () => {
      expect(parsed({}).draft.mechanicPayload.closestSlider.mode).toBe(
        'numeric-range',
      );
      expect(
        parsed({ sliderMode: 'numeric-range', leftAnchor: '', rightAnchor: '' })
          .draft.mechanicPayload.closestSlider,
      ).not.toHaveProperty('leftAnchor');
    });

    it('tells the model when to use it and to stay off the centre', () => {
      expect(CLOSEST_TASK_GUIDANCE).toMatch(/FIVE AUTHORABLE SLIDERS/);
      expect(CLOSEST_TASK_GUIDANCE).toMatch(/SLIDER: between-anchors/);
      expect(CLOSEST_TASK_GUIDANCE).toMatch(/middle fifth/);
    });
  });

  it('authors named numeric references without turning them into a position line', () => {
    const item = parsed({
      sliderMode: 'numeric-references',
      leftAnchor: 'سلاح منخفض الضرر',
      rightAnchor: 'سلاح مرتفع الضرر',
      min: 20,
      max: 80,
      step: 1,
      correctValue: 53,
      unit: 'ضرر',
      factualClaims: [
        'المرجع الأدنى قيمته 20',
        'المرجع الأعلى قيمته 80',
        'الهدف قيمته 53',
      ],
    });
    expect(item.draft.mechanicPayload.closestSlider).toEqual({
      mode: 'numeric-range',
      min: 20,
      max: 80,
      step: 1,
      unit: 'ضرر',
      leftAnchor: 'سلاح منخفض الضرر',
      rightAnchor: 'سلاح مرتفع الضرر',
    });
    expect(() =>
      parsed({
        sliderMode: 'numeric-references',
        leftAnchor: '',
        rightAnchor: 'سلاح آخر',
        factualClaims: ['الأول', 'الثاني', 'الثالث'],
      }),
    ).toThrow(/two distinct labels/);
    expect(() =>
      parsed({
        sliderMode: 'numeric-references',
        leftAnchor: 'الأول',
        rightAnchor: 'الثاني',
      }),
    ).toThrow(/separate reviewable claims/);
    expect(() =>
      parsed({
        sliderMode: 'numeric-references',
        leftAnchor: 'الأول',
        rightAnchor: 'الثاني',
        min: 20,
        correctValue: 20,
        factualClaims: ['الأول', 'الثاني', 'الثالث'],
      }),
    ).toThrow(/strictly between/);
  });

  it('authors colour-hue items with target part and mediaIntent', () => {
    const item = parsed({
      prompt: 'ما درجة لون سترة ناروتو أوزوماكي؟',
      sliderMode: 'colour-hue',
      min: 0,
      max: 360,
      step: 1,
      correctValue: 28,
      unit: '°',
      colourTargetPart: 'orange jumpsuit jacket',
      imageSubject: 'Naruto Uzumaki',
      imageSubjectAr: 'ناروتو أوزوماكي',
      imageKind: 'person',
      imageMustNotShow: [],
      imageAltText: 'ناروتو أوزوماكي يرتدي سترته البرتقالية',
      factualClaims: ['سترة ناروتو أوزوماكي برتقالية اللون'],
    });
    expect(item.draft.mechanicPayload.closestSlider).toEqual({
      mode: 'colour-hue',
      min: 0,
      max: 360,
      step: 1,
      revealSeconds: 3,
    });
    expect(item.draft.answerPayload.correctValue).toBe(28);
    expect(item.authoring.colourTargetPart).toBe('orange jumpsuit jacket');
    expect(item.authoring.mediaIntent).toMatchObject({
      slotKey: 'item-image',
      subject: 'Naruto Uzumaki',
      kind: 'person',
    });
    expect(() =>
      parsed({
        sliderMode: 'colour-hue',
        min: 0,
        max: 360,
        step: 1,
        correctValue: 28,
        colourTargetPart: '',
        imageSubject: 'Naruto Uzumaki',
        imageKind: 'person',
      }),
    ).toThrow(/colourTargetPart/);
    expect(() =>
      parsed({
        sliderMode: 'colour-hue',
        min: 0,
        max: 360,
        step: 1,
        correctValue: 28,
        colourTargetPart: 'orange jumpsuit jacket',
      }),
    ).toThrow(/imageSubject/);
  });

  it('authors voice-mimic items with clip metadata and audioIntent', () => {
    const item = parsed({
      prompt: 'قلّد صرخة ناروتو الشهيرة: راسينغان!',
      sliderMode: 'voice-mimic',
      min: 0,
      max: 100,
      step: 1,
      correctValue: 100,
      unit: '%',
      voiceClipKind: 'speech',
      voiceCharacterOrSource: 'ناروتو أوزوماكي',
      voiceReferenceTranscript: 'راسينغان!',
      voiceMaxRecordSeconds: 6,
      audioSubject: 'Naruto Uzumaki',
      audioSubjectAr: 'ناروتو أوزوماكي',
      audioCue: 'Naruto shouting Rasengan in Japanese',
      audioSourceContext: 'Naruto Shippuden iconic jutsu battle cry',
      factualClaims: ['راسينغان هي التقنية الأشهر التي ينادي بها ناروتو أوزوماكي'],
    });
    expect(item.draft.mechanicPayload.closestSlider).toEqual({
      mode: 'voice-mimic',
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      clipKind: 'speech',
      maxRecordSeconds: 6,
      characterOrSource: 'ناروتو أوزوماكي',
      referenceTranscript: 'راسينغان!',
    });
    expect(item.draft.answerPayload.correctValue).toBe(100);
    expect(item.authoring.audioIntent).toEqual({
      slotKey: 'item-audio',
      subject: 'Naruto Uzumaki',
      subjectAr: 'ناروتو أوزوماكي',
      cue: 'Naruto shouting Rasengan in Japanese',
      sourceContext: 'Naruto Shippuden iconic jutsu battle cry',
    });
    expect(() =>
      parsed({
        sliderMode: 'voice-mimic',
        voiceClipKind: 'speech',
        voiceCharacterOrSource: 'ناروتو أوزوماكي',
        voiceMaxRecordSeconds: 6,
        audioSubject: 'Naruto Uzumaki',
        audioCue: '',
        audioSourceContext: 'Naruto Shippuden',
      }),
    ).toThrow(/audioCue/);
  });

  it('leaves what it cannot settle for the screen to judge', () => {
    expect(
      settleClosestGrid({ min: 0, max: 10, step: 1, correctValue: 2.5 }),
    ).toBeUndefined();
    expect(
      settleClosestGrid({ min: 10, max: 10, step: 1, correctValue: 10 }),
    ).toBeUndefined();
    expect(
      settleClosestGrid({ min: 0, max: 100, step: 1, correctValue: 140 }),
    ).toBeUndefined();
    expect(
      settleClosestGrid({ min: 0, max: 100, step: 0, correctValue: 40 }),
    ).toBeUndefined();
  });
});

describe('Closest generation schema', () => {
  const item = (
    CLOSEST_CANDIDATE_SCHEMA.properties as {
      candidates: { items: { required: string[]; properties: object } };
    }
  ).candidates.items;

  it('requires the concept and the reasoning route before any number', () => {
    expect(item.required).toContain('concept');
    expect(item.required).toContain('playerReasoningStrategy');
    const order = Object.keys(item.properties);
    // Field order is the authoring order: a strict schema generates top to
    // bottom, so the concept has to exist before a value can be chosen.
    expect(order.indexOf('concept')).toBeLessThan(
      order.indexOf('correctValue'),
    );
    expect(order.indexOf('playerReasoningStrategy')).toBeLessThan(
      order.indexOf('correctValue'),
    );
  });

  it('makes the span precede the answer, preserving the domain-first rule', () => {
    const order = Object.keys(item.properties);
    for (const field of ['domainDescription', 'min', 'max', 'step']) {
      expect(order.indexOf(field)).toBeLessThan(order.indexOf('correctValue'));
    }
  });

  it('requires the step-grid arithmetic to be stated, not implied', () => {
    expect(item.required).toContain('stepsFromMin');
    expect(
      (item.properties as { stepsFromMin: { type: string } }).stepsFromMin.type,
    ).toBe('integer');
  });
});

describe('both content directions are representable', () => {
  const item = (
    CLOSEST_CANDIDATE_SCHEMA.properties as {
      candidates: {
        items: {
          required: string[];
          properties: Record<string, { enum?: string[]; description?: string }>;
        };
      };
    }
  ).candidates.items;

  it('requires the direction to be declared', () => {
    expect(item.required).toContain('answerBasis');
    expect(item.properties.answerBasis.enum).toEqual([
      'reasoning',
      'knowledge-anchored',
    ]);
  });

  it('does not demand a prompt-derivable answer for knowledge questions', () => {
    // The Phase 2f wording required every answer to be reachable from the
    // prompt, which excluded knowledge-anchored Closest content outright.
    const described = item.properties.playerReasoningStrategy.description ?? '';
    expect(described).toMatch(/knowledge-anchored/);
    expect(described).toMatch(/do NOT pretend the fact is derivable/i);
  });

  it('keeps a knowledge-anchored candidate', () => {
    const [parsed] = parse([
      closestItem({
        answerBasis: 'knowledge-anchored',
        concept: 'Goals across a finished tournament',
        playerReasoningStrategy:
          'Roughly sixty matches at a couple of goals each.',
      }),
    ]) as { authoring: Record<string, unknown> }[];
    expect(parsed.authoring.answerBasis).toBe('knowledge-anchored');
  });

  it('leaves the field unset rather than guessing for older candidates', () => {
    const [parsed] = parse([closestItem({ answerBasis: undefined })]) as {
      authoring: Record<string, unknown>;
    }[];
    expect(parsed.authoring.answerBasis).toBeUndefined();
  });

  it('ignores a value outside the enum', () => {
    const [parsed] = parse([
      closestItem({ answerBasis: 'something-else' }),
    ]) as { authoring: Record<string, unknown> }[];
    expect(parsed.authoring.answerBasis).toBeUndefined();
  });
});

describe('OpenAI strict structured-output compliance', () => {
  // A GPT-5 run was rejected with HTTP 400 before any inference, because two
  // properties were optional. OpenAI strict mode requires every declared
  // property to appear in `required`; optionality is expressed by a nullable
  // type. Gemini accepted the looser schema, which is why this went unnoticed
  // until a paid request failed.
  type SchemaObject = {
    type?: unknown;
    properties?: Record<string, unknown>;
    required?: string[];
    additionalProperties?: unknown;
  };
  const walk = (
    node: unknown,
    path: string,
    check: (o: SchemaObject, p: string) => void,
  ) => {
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;
    if (obj.type === 'object' && obj.properties)
      check(obj as SchemaObject, path);
    for (const [key, value] of Object.entries(obj)) {
      walk(value, `${path}.${key}`, check);
    }
  };

  it('lists every property as required, at every level', () => {
    const offenders: string[] = [];
    walk(CLOSEST_CANDIDATE_SCHEMA, '$', (obj, path) => {
      const declared = Object.keys(obj.properties as object);
      const required: string[] = obj.required ?? [];
      for (const key of declared) {
        if (!required.includes(key)) offenders.push(`${path}.${key}`);
      }
    });
    expect(offenders).toEqual([]);
  });

  it('closes every object to additional properties', () => {
    const offenders: string[] = [];
    walk(CLOSEST_CANDIDATE_SCHEMA, '$', (obj, path) => {
      if (obj.additionalProperties !== false) offenders.push(path);
    });
    expect(offenders).toEqual([]);
  });

  it('expresses optional content as a value, not a missing key or a type list', () => {
    const item = (
      CLOSEST_CANDIDATE_SCHEMA.properties as {
        candidates: {
          items: { properties: Record<string, { type: unknown }> };
        };
      }
    ).candidates.items;
    // A type list beside an `enum` is rejected by Anthropic and Google, so a
    // request that works on one upstream fails on the next. Plain strings.
    expect(item.properties.unit.type).toBe('string');
    expect(item.properties.displayFormat.type).toBe('string');
    expect(
      (item.properties.displayFormat as { enum?: unknown[] }).enum,
    ).toEqual(['number', 'calendar-year']);
  });

  it('carries no type list anywhere in any generation schema', () => {
    const typeLists: string[] = [];
    const walk = (node: unknown, path: string) => {
      if (Array.isArray(node)) {
        node.forEach((entry, index) => walk(entry, `${path}[${index}]`));
        return;
      }
      if (!node || typeof node !== 'object') return;
      for (const [key, value] of Object.entries(node)) {
        if (key === 'type' && Array.isArray(value)) typeLists.push(path);
        walk(value, `${path}.${key}`);
      }
    };
    for (const [name, schema] of Object.entries({
      closest: CLOSEST_CANDIDATE_SCHEMA,
      multipleChoice: RYO_CANDIDATE_SCHEMA,
      combo: COMBO_CANDIDATE_SCHEMA,
      bomb: BOMB_CANDIDATE_SCHEMA,
    }))
      walk(schema, name);
    expect(typeLists).toEqual([]);
  });

  it('parses a candidate that returns an empty unit and the ordinary format', () => {
    const [parsed] = parse([
      closestItem({ unit: '', displayFormat: 'number' }),
    ]) as { draft: Record<string, unknown> }[];
    const slider = (
      parsed.draft.mechanicPayload as { closestSlider: Record<string, unknown> }
    ).closestSlider;
    expect(slider.unit).toBeUndefined();
    expect(slider.displayFormat).toBeUndefined();
  });

  it('parses a candidate that returns null for the optional fields', () => {
    const [parsed] = parse([
      closestItem({ unit: null, displayFormat: null }),
    ]) as { draft: Record<string, unknown> }[];
    const slider = (
      parsed.draft.mechanicPayload as { closestSlider: Record<string, unknown> }
    ).closestSlider;
    expect(slider.unit).toBeUndefined();
    expect(slider.displayFormat).toBeUndefined();
  });
});

describe('Closest task guidance', () => {
  it('starts from the mechanic-native table experience', () => {
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/GAMEPLAY-FIRST INTENT/);
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/plausible[\s\S]*competing guesses/);
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/something to discuss/);
  });

  it('states the anchor test, not an estimation-only test', () => {
    expect(CLOSEST_TASK_GUIDANCE).toContain('ANCHOR TEST');
    // The decisive sentence: a factual answer is not the defect.
    expect(CLOSEST_TASK_GUIDANCE).toMatch(
      /not "is the answer a fact"\. It is "is there a way in"/,
    );
  });

  it('presents both directions as equally valid', () => {
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/TWO VALID DIRECTIONS/);
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/A factual answer is NOT a defect/);
  });

  it('names the three concept classes that are always rejected', () => {
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/MOVES/);
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/comparison set/i);
    expect(CLOSEST_TASK_GUIDANCE).toMatch(/specialist/i);
  });

  it('leaves originality to the shared block rather than restating it', () => {
    // It used to live here, which is why the multiple-choice path — appending
    // nothing — ended on generic formatting lines instead.
    expect(CLOSEST_TASK_GUIDANCE).not.toMatch(/RETIRED SUBJECT/);
  });

  it('tells the author to change the step, never an endpoint or the answer', () => {
    expect(CLOSEST_TASK_GUIDANCE).toMatch(
      /change the STEP[\s\S]*never move an endpoint, never round the answer/,
    );
  });

  it('defers to the World and Scope on which directions are permitted', () => {
    expect(CLOSEST_TASK_GUIDANCE).toMatch(
      /most Worlds permit both, some permit only one/,
    );
  });

  it('rejects supplied-operation arithmetic without banning reasoning prompts', () => {
    expect(CLOSEST_TASK_GUIDANCE).toMatch(
      /supplies every number and the exact[\s\S]*straightforward arithmetic/,
    );
    expect(CLOSEST_TASK_GUIDANCE).toMatch(
      /reasoning prompt may[\s\S]*supply necessary information/,
    );
    expect(CLOSEST_TASK_GUIDANCE).toMatch(
      /estimation,[\s\S]*visualisation, comparison or approximation/,
    );
  });
});

describe('RYO gameplay and difficulty guidance', () => {
  it('centres opponent prediction rather than ordinary quiz difficulty', () => {
    expect(RYO_TASK_GUIDANCE).toMatch(/GAMEPLAY-FIRST INTENT/);
    expect(RYO_TASK_GUIDANCE).toMatch(
      /opposing team must predict whether the[\s\S]*answering team will get it right/,
    );
    expect(RYO_TASK_GUIDANCE).toMatch(
      /Difficulty changes the knowledge demand[\s\S]*plausible the alternatives/,
    );
  });

  it('keeps every difficulty tier clear, fair and separate from ambiguity', () => {
    expect(RYO_TASK_GUIDANCE).toMatch(
      /never come from ambiguity, trick wording, an unstated criterion/,
    );
    expect(RYO_TASK_GUIDANCE).toMatch(
      /Easy, medium and relatively difficult items all have[\s\S]*clear, fair and factually defensible/,
    );
    expect(RYO_TASK_GUIDANCE).toMatch(
      /Difficulty is not proof[\s\S]*apply the certainty test separately/,
    );
  });

  it('uses the approved experimental 25/50/25 defaults', () => {
    const prompt = service().buildPrompt(
      context({ worldKey: 'football' }),
      10,
      'multiple_choice',
    );
    expect(DEFAULT_RYO_DIFFICULTY_TARGETS).toEqual({
      easy: 25,
      medium: 50,
      relativelyDifficult: 25,
    });
    expect(prompt).toContain('easy: 25%');
    expect(prompt).toContain('medium: 50%');
    expect(prompt).toContain('relatively difficult: 25%');
    expect(prompt).toMatch(/configurable and unvalidated/);
    expect(prompt).toMatch(/do not force exact quotas in a small batch/i);
  });

  it('reads a configured mix deterministically from the existing config seam', () => {
    const configured = service({
      [RYO_DIFFICULTY_CONFIG_KEYS.easy]: '20',
      [RYO_DIFFICULTY_CONFIG_KEYS.medium]: '60',
      [RYO_DIFFICULTY_CONFIG_KEYS.relativelyDifficult]: '20',
    });
    const first = configured.buildPrompt(
      context({ worldKey: 'football' }),
      10,
      'multiple_choice',
    );
    const second = configured.buildPrompt(
      context({ worldKey: 'football' }),
      10,
      'multiple_choice',
    );
    expect(first).toBe(second);
    expect(first).toContain('easy: 20%');
    expect(first).toContain('medium: 60%');
    expect(first).toContain('relatively difficult: 20%');
  });

  it('fails closed when configured targets do not total 100', () => {
    const configured = service({
      [RYO_DIFFICULTY_CONFIG_KEYS.easy]: '25',
      [RYO_DIFFICULTY_CONFIG_KEYS.medium]: '25',
      [RYO_DIFFICULTY_CONFIG_KEYS.relativelyDifficult]: '25',
    });
    expect(() =>
      configured.buildPrompt(
        context({ worldKey: 'football' }),
        10,
        'multiple_choice',
      ),
    ).toThrow(
      expect.objectContaining({ code: 'RYO_DIFFICULTY_TARGETS_INVALID' }),
    );
  });

  it('does not inject the RYO mix into Closest prompts', () => {
    expect(service().buildPrompt(context(), 10, 'closest')).not.toContain(
      'EXPERIMENTAL DIFFICULTY MIX',
    );
  });
});

describe('originality guidance reaches every mechanic', () => {
  // The Phase 2m RYO pilot returned three verbatim copies of the Scope's
  // worked examples. Its prompt ended on "The correct answer must never appear
  // in the prompt text" and said nothing about originality in the task block
  // at all, while Closest ended on exactly that instruction. These assert the
  // resolved prompt, not a constant, because a constant nothing appends is
  // documentation rather than instruction.
  const tail = (mode: 'multiple_choice' | 'closest') =>
    service().buildPrompt(
      context({ exemplars: 'EXEMPLAR-TEXT', worldKey: 'football' }),
      3,
      mode,
    );

  it.each(['multiple_choice', 'closest'] as const)(
    'ends the %s prompt with the originality block',
    (mode) => {
      const prompt = tail(mode);
      expect(prompt.endsWith(ORIGINALITY_GUIDANCE)).toBe(true);
    },
  );

  it.each(['multiple_choice', 'closest'] as const)(
    'states every originality rule in the %s prompt',
    (mode) => {
      const prompt = tail(mode);
      expect(prompt).toMatch(/RETIRED SUBJECT/);
      expect(prompt).toMatch(/do not copy or paraphrase an example question/i);
      expect(prompt).toMatch(/its answer target, or its option set/i);
      expect(prompt).toMatch(/with a value, a name or a number changed/i);
      expect(prompt).toMatch(
        /Superficial wording\s*\n?\s*changes do not make an item new/i,
      );
      expect(prompt).toMatch(
        /Author genuinely new questions inside this same World, Scope/i,
      );
    },
  );

  it('says exemplars teach properties, not questions', () => {
    expect(ORIGINALITY_GUIDANCE).toMatch(
      /teach you which PROPERTIES make an item work/,
    );
  });

  it('keeps the quality bar attached to the originality demand', () => {
    // Originality must not be bought with a worse question.
    expect(ORIGINALITY_GUIDANCE).toMatch(/factually defensible/);
    expect(ORIGINALITY_GUIDANCE).toMatch(/distractors genuinely/);
    expect(ORIGINALITY_GUIDANCE).toMatch(/opposing team has a/);
  });

  it('gives both mechanics the identical block — one source, not a copy', () => {
    const mc = tail('multiple_choice');
    const closest = tail('closest');
    expect(mc.slice(mc.indexOf('ORIGINALITY —'))).toBe(
      closest.slice(closest.indexOf('ORIGINALITY —')),
    );
  });

  describe('إكس أو المتحرك', () => {
    const xo = () =>
      service().buildPrompt(
        context({ mechanicKey: 'moving-xo' }),
        3,
        'multiple_choice',
      );

    it('is authored as a timed puzzle, not as a bet', () => {
      const prompt = xo();
      expect(prompt).toContain(MOVING_XO_TASK_GUIDANCE);
      expect(prompt).toMatch(/fifteen seconds/);
      expect(prompt).toMatch(/EXACTLY ONE OPTION IS RIGHT/);
      expect(prompt).not.toMatch(/This mechanic is a bet/);
      expect(prompt).not.toMatch(/EXPERIMENTAL DIFFICULTY MIX/);
      expect(prompt.endsWith(ORIGINALITY_GUIDANCE)).toBe(true);
    });

    it('asks for four options and no Steal/Trust estimate', () => {
      const item = (
        (MOVING_XO_CANDIDATE_SCHEMA.properties as Record<string, unknown>)
          .candidates as {
          items: {
            required: string[];
            properties: Record<
              string,
              { minItems?: number; maxItems?: number }
            >;
          };
        }
      ).items;
      expect(item.required).toEqual([
        'concept',
        // The picture fields, shared by every mechanic: إكس أو الحسم carries
        // image families too, and inherits them from اقرأ خصمك's schema.
        ...IMAGE_INTENT_SCHEMA_FIELDS,
        'prompt',
        'options',
        'correctOptionId',
        'distractorRationale',
        'factualClaims',
      ]);
      expect(item.properties).not.toHaveProperty('estimatedConfidence');
      expect(item.properties.options).toMatchObject({
        minItems: 4,
        maxItems: 4,
      });
      // The اقرأ خصمك schema it is built from is left as it was.
      expect(JSON.stringify(RYO_CANDIDATE_SCHEMA)).toContain(
        'estimatedConfidence',
      );
    });

    it('has its own prompt contract', () => {
      expect(promptVersionFor('moving-xo')).toBe('moving-xo-v3');
      expect(promptVersionFor('read-your-opponent')).toBe('mc-v4');
    });
  });

  describe('the library the generator must not repeat', () => {
    const withLibrary = (existingPrompts: string[]) =>
      service().buildPrompt(context(), 3, 'closest', { existingPrompts });

    it('lists what the Scope already holds, before the originality block', () => {
      const prompt = withLibrary([
        'كم مرة ينكتب الرقم 7 من 1 إلى 300؟',
        '30 واحد في قروب، وكل واحد أرسل رسالة خاصة لكل واحد من الباقين. كم رسالة؟',
      ]);
      expect(prompt).toMatch(/ALREADY IN THE LIBRARY — DO NOT REPEAT/);
      expect(prompt).toContain('  - كم مرة ينكتب الرقم 7 من 1 إلى 300؟');
      expect(prompt.indexOf('ALREADY IN THE LIBRARY')).toBeLessThan(
        prompt.indexOf('ORIGINALITY —'),
      );
      expect(prompt.endsWith(ORIGINALITY_GUIDANCE)).toBe(true);
    });

    it('says nothing when the Scope is empty', () => {
      expect(withLibrary([])).not.toMatch(/ALREADY IN THE LIBRARY/);
      expect(formatExistingContent(undefined)).toBeUndefined();
      expect(formatExistingContent(['  ', ''])).toBeUndefined();
    });

    it('drops repeats, shortens long lines and keeps the newest', () => {
      const many = Array.from({ length: 100 }, (_, i) => `سؤال رقم ${i}`);
      const block = formatExistingContent([
        ...many,
        many[99],
        'ط'.repeat(400),
      ])!;
      const lines = block.split('\n').filter((line) => line.startsWith('  - '));
      expect(lines).toHaveLength(EXISTING_CONTENT_MAX_ITEMS);
      expect(block).not.toContain('  - سؤال رقم 0\n');
      expect(block).toContain('  - سؤال رقم 99');
      expect(lines[lines.length - 1]).toBe(
        `  - ${'ط'.repeat(EXISTING_CONTENT_MAX_CHARS)}…`,
      );
    });
  });

  describe('اقرأ خصمك in عالم الألغاز', () => {
    const puzzlesRyo = () =>
      service().buildPrompt(
        context({ mechanicKey: 'read-your-opponent', worldKey: 'puzzles' }),
        5,
        'multiple_choice',
      );

    it('asks for the plain know-it-or-not question, not a hard-to-call one', () => {
      const prompt = puzzlesRyo();
      expect(prompt).toContain(PUZZLES_RYO_TASK_GUIDANCE);
      expect(prompt).toMatch(/a read of PEOPLE, not of the question/);
      expect(prompt).toMatch(/medium leaning EASY/);
      expect(prompt).toMatch(/NEVER a trap/);
      expect(prompt).toMatch(
        /Riddles, proverbs and everyday word knowledge ARE allowed/,
      );
    });

    it('drops the general guidance it contradicts', () => {
      const prompt = puzzlesRyo();
      expect(prompt).not.toContain(RYO_TASK_GUIDANCE);
      expect(prompt).not.toMatch(/EXPERIMENTAL DIFFICULTY MIX/);
      expect(prompt).not.toMatch(/SOLVED, NOT RECALLED/);
      expect(prompt).not.toMatch(/NO 100% ELEMENTARY TRIVIA/);
      expect(prompt).not.toMatch(/40-80% CONFIDENCE SWEET SPOT/);
    });

    it('is one level even though the form sends "mixed"', () => {
      expect(puzzlesRyo()).toMatch(/medium: exactly 5 item\(s\)/);
      expect(puzzlesRyo()).not.toMatch(/easy: exactly/);
    });

    it('leaves every other World on the general contract', () => {
      const prompt = service().buildPrompt(
        context({ mechanicKey: 'read-your-opponent', worldKey: 'football' }),
        5,
        'multiple_choice',
      );
      expect(prompt).toContain(RYO_TASK_GUIDANCE);
      expect(prompt).not.toContain(PUZZLES_RYO_TASK_GUIDANCE);
    });
  });

  it('appends RYO task guidance where there was none', () => {
    const prompt = tail('multiple_choice');
    expect(prompt).toMatch(/This mechanic is a bet, not a quiz/);
    expect(prompt).toMatch(/THE CERTAINTY TEST/);
    expect(prompt).toMatch(/distractorRationale/);
    expect(prompt).toMatch(/estimatedConfidence/);
    // And closest keeps its own, unchanged.
    expect(tail('closest')).toMatch(/ANCHOR TEST/);
    expect(tail('closest')).not.toMatch(/This mechanic is a bet/);
  });
});

describe('buildPrompt', () => {
  it('versions every prompt contract without changing payload schemas', () => {
    // Exact, not a superset: a new mechanic has to arrive with its own prompt
    // version, and an existing one cannot change contract without bumping.
    expect(PROMPT_VERSIONS).toEqual({
      multiple_choice: 'mc-v4',
      closest: 'closest-v6',
      match: 'combo-v4',
      // توب ٥ has a version and no schema, which is the point of it: every
      // family of it is composed from a ranked table, the batch is fully
      // composed, and the model is never called. The version exists only so
      // the request hash changes when the composition does.
      top_5: 'top5-v1',
      odd_piece: 'odd-piece-v8',
      // لا تحرقها, the same way: composed from verified dish records, never
      // asked of the model (2026-12-10).
      la_tahriqha: 'la-tahriqha-v1',
      // رسالة من المسافر: the engine draws the place, the model writes the
      // clues and forbidden words from its article (2026-12-23).
      travel_call: 'travel-call-v1',
    });
    expect(RYO_CANDIDATE_SCHEMA).toBeDefined();
    expect(CLOSEST_CANDIDATE_SCHEMA).toBeDefined();
    expect(COMBO_CANDIDATE_SCHEMA).toBeDefined();
  });

  it('carries every canonical section verbatim', () => {
    const prompt = service().buildPrompt(context(), 3, 'closest');
    for (const text of [
      'GLOBAL-TEXT',
      'MECHANIC-TEXT',
      'WORLD-TEXT',
      'SCOPE-TEXT',
      'KNOWLEDGE-TEXT',
    ]) {
      expect(prompt).toContain(text);
    }
  });

  it('includes Scope exemplars when the Scope supplies them', () => {
    const prompt = service().buildPrompt(
      context({ exemplars: 'EXEMPLAR-TEXT' }),
      3,
      'closest',
    );
    expect(prompt).toContain('## 6. EXEMPLARS');
    expect(prompt).toContain('EXEMPLAR-TEXT');
  });

  it('does not leak the historical exemplar corpus into the generation prompt', () => {
    const prompt = service().buildPrompt(
      context({
        exemplars: 'APPROVED-EXEMPLAR',
        historicalExemplars: 'WITHHELD-ANSWER-MUST-NOT-LEAK',
      }),
      3,
      'multiple_choice',
    );
    expect(prompt).toContain('APPROVED-EXEMPLAR');
    expect(prompt).not.toContain('WITHHELD-ANSWER-MUST-NOT-LEAK');
  });

  it('puts the exemplars after the Scope and before the task', () => {
    const prompt = service().buildPrompt(
      context({ exemplars: 'EXEMPLAR-TEXT' }),
      3,
      'closest',
    );
    expect(prompt.indexOf('SCOPE-TEXT')).toBeLessThan(
      prompt.indexOf('EXEMPLAR-TEXT'),
    );
    expect(prompt.indexOf('EXEMPLAR-TEXT')).toBeLessThan(
      prompt.indexOf('## TASK'),
    );
  });

  it('appends closest guidance only for closest', () => {
    expect(service().buildPrompt(context(), 3, 'closest')).toContain(
      'ANCHOR TEST',
    );
    expect(
      service().buildPrompt(context(), 3, 'multiple_choice'),
    ).not.toContain('ANCHOR TEST');
  });
});

describe('generator capability guard', () => {
  it('rejects an unsupported mechanic before provider or budget work', async () => {
    const budget = { reserve: jest.fn() };
    const generator = new CandidateGeneratorService(
      {} as never,
      { holdsLease: async () => true } as never,
      budget as never,
      { get: () => undefined } as unknown as ConfigService,
    );

    await expect(
      generator.generate({
        jobId: 'job-unsupported',
        leaseEpoch: 1,
        attempt: 1,
        // Any mechanic absent from MECHANIC_ANSWER_MODES. توب ٥ stood here
        // until 2026-11-30, when it became generatable: every family of it is
        // composed from a ranked table the engine holds.
        context: context({ mechanicKey: 'guess-your-teammate' }),
        count: 1,
      }),
    ).rejects.toMatchObject({ code: 'MECHANIC_NOT_GENERATABLE' });
    expect(budget.reserve).not.toHaveBeenCalled();
  });
});

describe('parsing a closest candidate', () => {
  it('keeps the authoring rationale beside the draft, never inside it', () => {
    const [parsed] = parse([closestItem()]) as {
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    }[];
    // `CreateContentItemDto` is validated with forbidNonWhitelisted, so an
    // extra key on the draft would fail publication outright.
    expect(parsed.draft.authoring).toBeUndefined();
    expect(parsed.authoring).toMatchObject({
      concept: 'Cups in a triangular stack',
      stepsFromMin: 39,
      domainDescription: 'totals of a triangular stack, up to about 150',
    });
    expect(parsed.authoring.playerReasoningStrategy).toMatch(/twelve rows/);
  });

  it('still produces the canonical closest payload', () => {
    const [parsed] = parse([closestItem()]) as {
      draft: Record<string, unknown>;
    }[];
    expect(parsed.draft.answerPayload).toMatchObject({
      mode: 'closest',
      correctValue: 78,
    });
    expect(
      (parsed.draft.mechanicPayload as { closestSlider: object }).closestSlider,
    ).toMatchObject({ mode: 'numeric-range', min: 0, max: 150, step: 2 });
  });

  it('tolerates a reply that omits the rationale rather than losing the item', () => {
    // The screen, not the parser, is the authority on whether a candidate is
    // acceptable; dropping a whole candidate here would hide it from review.
    const [parsed] = parse([
      closestItem({
        concept: undefined,
        playerReasoningStrategy: undefined,
        stepsFromMin: undefined,
      }),
    ]) as { authoring: Record<string, unknown> }[];
    expect(parsed.authoring.concept).toBeUndefined();
    expect(parsed.authoring.stepsFromMin).toBeUndefined();
  });
});

describe('RYO authoring rationale', () => {
  const ryoItem = (over: Record<string, unknown> = {}) => ({
    concept: 'People reach for oxygen before nitrogen.',
    prompt: 'ما الغاز الأكثر في الغلاف الجوي؟',
    options: [
      { id: 'a', label: 'النيتروجين' },
      { id: 'b', label: 'الأكسجين' },
    ],
    correctOptionId: 'a',
    distractorRationale: [{ optionId: 'b', why: 'The breathing association.' }],
    estimatedConfidence: { band: 'even', why: 'A common misconception.' },
    factualClaims: ['Nitrogen is about 78% of the atmosphere.'],
    ...over,
  });

  const parseMc = (items: unknown[]) =>
    (
      service() as unknown as {
        parse: (raw: string, count: number, mode: string) => unknown[];
      }
    ).parse(
      JSON.stringify({ candidates: items }),
      items.length,
      'multiple_choice',
    ) as {
      draft: Record<string, unknown>;
      authoring: {
        concept?: string;
        distractorRationale?: { optionId: string; why: string }[];
        estimatedConfidence?: { band: string; why: string };
      };
    }[];

  it('requires all three fields in the schema', () => {
    const item = (
      RYO_CANDIDATE_SCHEMA.properties as {
        candidates: { items: { required: string[] } };
      }
    ).candidates.items;
    expect(item.required).toContain('concept');
    expect(item.required).toContain('distractorRationale');
    expect(item.required).toContain('estimatedConfidence');
  });

  it('keys each rationale to an option id rather than a position', () => {
    const entry = (
      RYO_CANDIDATE_SCHEMA.properties as {
        candidates: {
          items: {
            properties: Record<string, { items?: { required?: string[] } }>;
          };
        };
      }
    ).candidates.items.properties.distractorRationale.items;
    expect(entry!.required).toEqual(['optionId', 'why']);
  });

  it('offers five defined bands, not a fabricated probability', () => {
    expect(RYO_CONFIDENCE_BANDS).toEqual([
      'near-certain',
      'likely',
      'even',
      'unlikely',
      'near-impossible',
    ]);
    expect(RYO_TARGET_CONFIDENCE_BANDS).toEqual(['likely', 'even']);
  });

  it('keeps the rationale beside the draft, never inside it', () => {
    // `CreateContentItemDto` is validated with forbidNonWhitelisted, so a key
    // here would fail publication — and nothing here is gameplay.
    const [parsed] = parseMc([ryoItem()]);
    expect(parsed.draft.authoring).toBeUndefined();
    expect(parsed.draft.distractorRationale).toBeUndefined();
    expect(parsed.draft.estimatedConfidence).toBeUndefined();
    expect(parsed.authoring.concept).toMatch(/oxygen before nitrogen/);
    expect(parsed.authoring.distractorRationale).toEqual([
      { optionId: 'b', why: 'The breathing association.' },
    ]);
    expect(parsed.authoring.estimatedConfidence).toEqual({
      band: 'even',
      why: 'A common misconception.',
    });
  });

  it('leaves the player-facing answer payload exactly as before', () => {
    const [parsed] = parseMc([ryoItem()]);
    expect(parsed.draft.answerPayload).toEqual({
      mode: 'multiple_choice',
      options: [
        { id: 'a', label: { ar: 'النيتروجين' } },
        { id: 'b', label: { ar: 'الأكسجين' } },
      ],
      correctOptionId: 'a',
    });
  });

  it('records absence as absence for a reply that omits the fields', () => {
    const [parsed] = parseMc([
      ryoItem({
        concept: undefined,
        distractorRationale: undefined,
        estimatedConfidence: undefined,
      }),
    ]);
    expect(parsed.authoring.concept).toBeUndefined();
    expect(parsed.authoring.distractorRationale).toBeUndefined();
    expect(parsed.authoring.estimatedConfidence).toBeUndefined();
    // And the candidate survives — the screen, not the parser, judges it.
    expect(parsed.draft.answerPayload).toBeDefined();
  });

  it('tolerates a malformed rationale rather than losing the candidate', () => {
    // Dropping it here would hide a reviewable item; the screen blocks it.
    const [parsed] = parseMc([
      ryoItem({ distractorRationale: [{ optionId: 'zzz' }] }),
    ]);
    expect(parsed.authoring.distractorRationale).toEqual([
      { optionId: 'zzz', why: '' },
    ]);
  });

  it('strips a redundant correctOptionId entry when all wrong options already carry rationales', () => {
    // Staging job 6b155635: Claude Haiku included `"a": "الإجابة الصحيحة"` alongside
    // all 3 real distractor rationales ("b", "c", "d").
    const [parsed] = parseMc([
      ryoItem({
        options: [
          { id: 'a', label: 'سينغوكو' },
          { id: 'b', label: 'غارب' },
          { id: 'c', label: 'أكاينو' },
          { id: 'd', label: 'كيزارو' },
        ],
        correctOptionId: 'a',
        distractorRationale: [
          { optionId: 'a', why: 'الإجابة الصحيحة هنا.' },
          { optionId: 'b', why: 'مشتت قريب.' },
          { optionId: 'c', why: 'شخصية من نفس الحقبة.' },
          { optionId: 'd', why: 'خلط شائع.' },
        ],
      }),
    ]);
    expect(parsed.authoring.distractorRationale).toEqual([
      { optionId: 'b', why: 'مشتت قريب.' },
      { optionId: 'c', why: 'شخصية من نفس الحقبة.' },
      { optionId: 'd', why: 'خلط شائع.' },
    ]);
  });

  it('keeps a correctOptionId entry when wrong options are missing so the screener still blocks it', () => {
    const [parsed] = parseMc([
      ryoItem({
        correctOptionId: 'a',
        distractorRationale: [{ optionId: 'a', why: 'it is correct' }],
      }),
    ]);
    expect(parsed.authoring.distractorRationale).toEqual([
      { optionId: 'a', why: 'it is correct' },
    ]);
  });
});

describe('filterKnowledgeToAssignedFamilies', () => {
  it('prunes unassigned and paused families from the akwaan-families block while preserving prose and assigned families', () => {
    const knowledge = [
      '# Scope Knowledge',
      'Important prose rules stay intact.',
      '```akwaan-families',
      JSON.stringify(
        {
          version: 1,
          scope: 'anime.one-piece',
          families: [
            { familyKey: 'bounty-estimate', name: 'المكافأة' },
            { familyKey: 'character-age', name: 'عمر الشخصية', status: 'paused' },
            { familyKey: 'epithet-to-character', name: 'اللقب' },
          ],
        },
        null,
        2,
      ),
      '```',
    ].join('\n');

    const trimmed = filterKnowledgeToAssignedFamilies(
      knowledge,
      new Set(['bounty-estimate']),
    );
    expect(trimmed).toContain('Important prose rules stay intact.');
    expect(trimmed).toContain('"familyKey": "bounty-estimate"');
    expect(trimmed).not.toContain('"familyKey": "character-age"');
    expect(trimmed).not.toContain('"familyKey": "epithet-to-character"');
  });
});

describe('output budget', () => {
  it('is the single number used for both reservation and max_tokens', () => {
    expect(OUTPUT_TOKENS_PER_CANDIDATE).toBeGreaterThan(0);
    expect(Number.isInteger(OUTPUT_TOKENS_PER_CANDIDATE)).toBe(true);
  });
});

describe('Phase A generation contract in CandidateGeneratorService', () => {
  it('rejects candidate counts exceeding configured capacity rather than truncating', async () => {
    const gen = new CandidateGeneratorService(
      {} as never,
      { holdsLease: async () => true } as never,
      {} as never,
      {
        get: (key: string) => (key === 'ENGINE_BATCH_SIZE' ? '10' : undefined),
      } as unknown as ConfigService,
    );
    await expect(
      gen.generate({
        jobId: 'job-1',
        leaseEpoch: 1,
        attempt: 1,
        context: context({ mechanicKey: 'read-your-opponent' }),
        count: 11,
      }),
    ).rejects.toMatchObject({
      code: 'CANDIDATE_COUNT_EXCEEDS_CAPACITY',
    });
  });

  it('supports single-difficulty RYO modes (easy, medium, relatively_difficult) and rejects Quality Judge "hard"', () => {
    const gen = service();
    const ryoCtx = context({
      mechanicKey: 'read-your-opponent',
      worldKey: 'football',
    });

    const easyPrompt = gen.buildPrompt(ryoCtx, 3, 'multiple_choice', {
      difficulty: 'easy',
    });
    expect(easyPrompt).toContain('- requested difficulty mode: easy');
    expect(easyPrompt).toContain('- easy: 100%');

    const relDiffPrompt = gen.buildPrompt(ryoCtx, 3, 'multiple_choice', {
      difficulty: 'relatively_difficult',
    });
    expect(relDiffPrompt).toContain(
      '- requested difficulty mode: relatively_difficult',
    );
    expect(relDiffPrompt).toContain('- relatively difficult: 100%');

    expect(() =>
      gen.buildPrompt(ryoCtx, 3, 'multiple_choice', {
        difficulty: 'hard' as never,
      }),
    ).toThrow(/INVALID_DIFFICULTY_SELECTION/);
  });

  it('rejects difficulty selection for closest while keeping closest prompt versioned', () => {
    const gen = service();
    const closestCtx = context({ mechanicKey: 'closest' });

    expect(() =>
      gen.buildPrompt(closestCtx, 3, 'closest', {
        difficulty: 'easy',
      }),
    ).toThrow(/DIFFICULTY_SELECTION_NOT_SUPPORTED/);
  });

  it('places batchGuidance immediately before ORIGINALITY_GUIDANCE as subordinate framing and rejects > 1,000 chars', () => {
    const gen = service();
    const ryoCtx = context({ mechanicKey: 'read-your-opponent' });

    const prompt = gen.buildPrompt(ryoCtx, 3, 'multiple_choice', {
      batchGuidance: 'Focus on classical Arabic idioms.',
    });
    const guidanceIdx = prompt.indexOf(
      '## OPERATOR BATCH GUIDANCE (SUBORDINATE TO CANONICAL RULES)',
    );
    const originalityIdx = prompt.indexOf(ORIGINALITY_GUIDANCE);
    expect(guidanceIdx).toBeGreaterThan(0);
    expect(originalityIdx).toBeGreaterThan(guidanceIdx);
    expect(prompt).toContain(
      'strictly subordinate to the Global Governance, Mechanic Profile, World Profile, Scope Profile, Scope Knowledge',
    );
    expect(prompt).toContain('Focus on classical Arabic idioms.');

    expect(() =>
      gen.buildPrompt(ryoCtx, 3, 'multiple_choice', {
        batchGuidance: 'x'.repeat(1001),
      }),
    ).toThrow(/BATCH_GUIDANCE_TOO_LONG/);
  });

  it('executes using pinned generationSpec (model, promptVersion, temperature, omitTemperature, reasoningEffort, difficulty, guidance, count, maxOutputTokens, contextHash) even when ConfigService drifts', async () => {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const reserve = jest.fn(async () => ({ reservedMicros: 123 }));
    const settle = jest.fn(async () => ({ actualMicros: 100 }));
    const generateText = jest.fn(async () => ({
      text: JSON.stringify({
        candidates: [
          {
            concept: 'c1',
            prompt: 'سؤال ١؟',
            options: [
              { id: 'a', label: 'أ' },
              { id: 'b', label: 'ب' },
            ],
            correctOptionId: 'a',
            distractorRationale: [{ optionId: 'b', why: 'w' }],
            estimatedConfidence: { band: 'even', why: 'w' },
            factualClaims: ['claim 1'],
          },
          {
            concept: 'c2',
            prompt: 'سؤال ٢؟',
            options: [
              { id: 'a', label: 'أ' },
              { id: 'b', label: 'ب' },
            ],
            correctOptionId: 'a',
            distractorRationale: [{ optionId: 'b', why: 'w' }],
            estimatedConfidence: { band: 'likely', why: 'w' },
            factualClaims: ['claim 2'],
          },
        ],
      }),
      usage: { promptTokens: 500, completionTokens: 200 },
    }));

    // Live ConfigService has drifted in every configurable dimension after job creation
    const driftedConfig = {
      get: (key: string) =>
        ({
          ENGINE_PROVIDER_NAME: 'drifted-provider',
          ENGINE_GENERATION_MODEL: 'drifted-model',
          ENGINE_QUALITY_MODEL: 'drifted-quality-model',
          ENGINE_GENERATION_TEMPERATURE: '1.5',
          ENGINE_OMIT_TEMPERATURE: 'true',
          ENGINE_REASONING_EFFORT: 'high',
          ENGINE_OUTPUT_TOKENS_PER_CANDIDATE: '400',
          ENGINE_BATCH_SIZE: '1',
          ENGINE_RYO_DIFFICULTY_EASY_PERCENT: '90',
          ENGINE_RYO_DIFFICULTY_MEDIUM_PERCENT: '5',
          ENGINE_RYO_DIFFICULTY_RELATIVELY_DIFFICULT_PERCENT: '5',
        })[key],
    } as unknown as ConfigService;

    const gen = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle } as never,
      driftedConfig,
      { generateText } as never,
    );

    const ryoCtx = context({
      mechanicKey: 'read-your-opponent',
      worldKey: 'football',
    });
    const pinnedContextHash = 'a'.repeat(64);
    const pinnedSpec = {
      specVersion: 'generation-spec-v1' as const,
      worldKey: ryoCtx.worldKey,
      scopeKey: ryoCtx.scopeKey,
      mechanicKey: 'read-your-opponent',
      answerMode: 'multiple_choice' as const,
      targetCount: 2,
      difficulty: 'relatively_difficult' as const,
      ryoDifficultyTargets: {
        easy: 0,
        medium: 0,
        relativelyDifficult: 100,
      },
      batchGuidance: 'Pinned guidance: focus on historical milestones.',
      promptVersion: 'mc-v4',
      provider: 'pinned-provider',
      generationModel: 'pinned-gen-model',
      qualityModel: 'pinned-quality-model',
      temperature: 0.45,
      omitTemperature: false,
      reasoningEffort: 'low' as const,
      outputTokensPerCandidate: 950,
      maxOutputTokens: 1900,
      contextHash: pinnedContextHash,
      ruleSetDigest: 'b'.repeat(64),
    };

    const candidates = await gen.generate({
      jobId: 'job-provenance-1',
      leaseEpoch: 3,
      attempt: 1,
      context: ryoCtx,
      count: 2,
      generationSpec: pinnedSpec,
    });

    expect(candidates).toHaveLength(2);
    expect(reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'pinned-provider',
        model: 'pinned-gen-model',
        expected: expect.objectContaining({
          maxOutputTokens: 1900,
        }),
      }),
    );
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'pinned-gen-model',
        promptVersion: 'mc-v4',
        omitTemperature: false,
        temperature: 0.45,
        reasoningEffort: 'low',
        maxOutputTokens: 1900,
        prompt: expect.stringContaining(
          'Pinned guidance: focus on historical milestones.',
        ),
      }),
    );
    const sentPrompt = (
      generateText.mock.calls[0] as unknown as [{ prompt: string }]
    )[0].prompt;
    expect(sentPrompt).toContain(
      '- requested difficulty mode: relatively_difficult',
    );
    expect(sentPrompt).toContain('- relatively difficult: 100%');
    expect(sentPrompt).toContain(
      'Author exactly 2 candidate items for the mechanic above',
    );

    expect(updateOne).toHaveBeenCalledWith(
      { jobId: 'job-provenance-1', ordinal: 0 },
      expect.objectContaining({
        $set: expect.objectContaining({
          contextHash: pinnedContextHash,
          promptVersion: 'mc-v4',
          provider: 'pinned-provider',
          model: 'pinned-gen-model',
        }),
      }),
      { upsert: true },
    );
  });

  describe('billing ambiguity settlement on provider failure', () => {
    it('releases reservation when provider declined with definitelyNotBilled: true (HTTP 4xx)', async () => {
      const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
      const settle = jest.fn(async () => ({ actualMicros: 0 }));
      const generateText = jest.fn(async () => {
        const error = new Error('OpenRouter responded 400: Bad Request');
        (error as { definitelyNotBilled?: boolean }).definitelyNotBilled = true;
        throw error;
      });

      const gen = new CandidateGeneratorService(
        { updateOne: jest.fn() } as never,
        { holdsLease: async () => true } as never,
        { reserve, settle } as never,
        { get: () => 'fake' } as never,
        { generateText } as never,
      );

      await expect(
        gen.generate({
          jobId: 'job-400',
          leaseEpoch: 1,
          attempt: 1,
          context: context({ mechanicKey: 'closest' }),
          count: 1,
        }),
      ).rejects.toThrow('Ambiguous provider outcome during generation');

      expect(settle).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'job-400:generation:1',
          providerRejected: true,
        }),
      );
    });

    it('charges full reservation when provider fails ambiguously with definitelyNotBilled: false (HTTP 500/504)', async () => {
      const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
      const settle = jest.fn(async () => ({ actualMicros: 1000 }));
      const generateText = jest.fn(async () => {
        const error = new Error('OpenRouter responded 504: Gateway Timeout');
        (error as { definitelyNotBilled?: boolean }).definitelyNotBilled =
          false;
        throw error;
      });

      const gen = new CandidateGeneratorService(
        { updateOne: jest.fn() } as never,
        { holdsLease: async () => true } as never,
        { reserve, settle } as never,
        { get: () => 'fake' } as never,
        { generateText } as never,
      );

      await expect(
        gen.generate({
          jobId: 'job-504',
          leaseEpoch: 1,
          attempt: 1,
          context: context({ mechanicKey: 'closest' }),
          count: 1,
        }),
      ).rejects.toThrow('Ambiguous provider outcome during generation');

      expect(settle).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'job-504:generation:1',
          timedOut: true,
        }),
      );
    });

    it('releases reservation (providerRejected: true) when OpenRouterAiProvider fails locally before dispatch', async () => {
      const { OpenRouterAiProvider } =
        await import('../infrastructure/openrouter-ai.provider');
      const fetchImpl = jest.fn() as unknown as typeof fetch;
      const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
      const settle = jest.fn(async () => ({ actualMicros: 0 }));
      const providerConfig = {
        get: (key: string) =>
          ({
            OPENROUTER_API_KEY: '',
            ENGINE_GENERATION_MODEL: 'openai/gpt-5',
            ENGINE_PROVIDER_NAME: 'openrouter',
          })[key],
      };
      const provider = new OpenRouterAiProvider(
        providerConfig as never,
        fetchImpl,
      );

      const gen = new CandidateGeneratorService(
        { updateOne: jest.fn() } as never,
        { holdsLease: async () => true } as never,
        { reserve, settle } as never,
        providerConfig as never,
        provider,
      );

      await expect(
        gen.generate({
          jobId: 'job-pre-dispatch-fail',
          leaseEpoch: 1,
          attempt: 1,
          context: context({ mechanicKey: 'closest' }),
          count: 1,
        }),
      ).rejects.toThrow('Ambiguous provider outcome during generation');

      expect(fetchImpl).not.toHaveBeenCalled();
      expect(settle).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'job-pre-dispatch-fail:generation:1',
          providerRejected: true,
        }),
      );
    });
  });

  describe('estimateGenerationPromptTokens', () => {
    it('estimates prompt tokens conservatively at 2 chars/token for Arabic/JSON content', () => {
      // 90,519 characters (as seen in pilot) yields 45,260 estimated tokens (safe ceiling over 42,064 actual)
      expect(estimateGenerationPromptTokens('a'.repeat(90_519))).toBe(45_260);
      expect(estimateGenerationPromptTokens('')).toBe(0);
      expect(estimateGenerationPromptTokens('   ')).toBe(0);
      expect(estimateGenerationPromptTokens('سحاب')).toBe(2);
    });
  });
});

/**
 * The picture a question is about, on a mechanic that is not القنبلة.
 *
 * An image family is a property of the family, so «قميص أي موسم» needs its
 * shirt under مين أقرب exactly as under القنبلة. Before these fields existed
 * the model was never asked what the picture showed on those mechanics, and
 * discovery had nothing to search for: sixty-one image-family slots across
 * اقرأ خصمك, الكومبو and مين أقرب could only ever be finished by a hand upload.
 */
describe('the image a non-Bomb candidate is about', () => {
  const schemaItem = (schema: Record<string, unknown>) =>
    (
      schema.properties as {
        candidates: {
          items: { required: string[]; properties: Record<string, unknown> };
        };
      }
    ).candidates.items;

  it.each([
    ['اقرأ خصمك', RYO_CANDIDATE_SCHEMA],
    ['مين أقرب', CLOSEST_CANDIDATE_SCHEMA],
    ['الكومبو', COMBO_CANDIDATE_SCHEMA],
    ['إكس أو الحسم', MOVING_XO_CANDIDATE_SCHEMA],
  ])('asks %s for the picture, every field of it required', (_name, schema) => {
    const item = schemaItem(schema);
    for (const field of IMAGE_INTENT_SCHEMA_FIELDS) {
      expect(item.properties).toHaveProperty(field);
      // OpenAI's strict mode rejects a schema whose properties hold a key its
      // `required` omits — with HTTP 400, before any inference runs. So the
      // fields are required and emptiness is the way to say "no picture".
      expect(item.required).toContain(field);
    }
  });

  it('lets the empty subject stand for "this question is not about a picture"', () => {
    expect(
      imageIntentFrom({
        imageSubject: '',
        imageKind: '',
        imageMustNotShow: [],
        imageAltText: '',
      }),
    ).toBeUndefined();
    expect(imageIntentFrom({})).toBeUndefined();
  });

  it('files the intent under the one slot the media contract registers', () => {
    const intent = imageIntentFrom({
      imageSubject: 'FC Barcelona',
      imageSubjectAr: 'برشلونة',
      imageKind: 'club-or-brand-mark',
      imageMustNotShow: ['the club name printed on the shirt', '  '],
      imageAltText: 'قميص نادٍ بخطوط رأسية',
    });
    // `mediaIntentOf` matches an intent to a slot by key: filed under any
    // other name it reads as absent and the picture is never searched for.
    expect(intent).toEqual({
      slotKey: 'item-image',
      subject: 'FC Barcelona',
      subjectAr: 'برشلونة',
      kind: 'club-or-brand-mark',
      mustNotShow: ['the club name printed on the shirt'],
      altText: 'قميص نادٍ بخطوط رأسية',
    });
  });

  it('keeps a flattened image request with its ordered authentic parts', () => {
    expect(imageIntentFrom({
      imageSubject: 'Two ability icons from one game edition',
      imageKind: 'work-or-scene',
      imageParts: [' first ability icon ', 'second ability icon'],
      imageAssemblyInstruction: 'Place both original icons side by side.',
    })).toMatchObject({
      slotKey: 'item-image',
      parts: ['first ability icon', 'second ability icon'],
      assemblyInstruction: 'Place both original icons side by side.',
    });
  });

  it('keeps an item whose kind is unrecognised, as "other"', () => {
    // A kind only tunes the search. Losing a good question over it would be a
    // worse trade than searching a little less well.
    expect(
      imageIntentFrom({ imageSubject: 'Ajax', imageKind: 'crest' })?.kind,
    ).toBe('other');
  });

  const parseAs = (mode: string, items: unknown[], mechanicKey?: string) =>
    (
      service() as unknown as {
        parse: (
          raw: string,
          count: number,
          mode: string,
          options?: { mechanicKey?: string },
        ) => { authoring?: Record<string, unknown> }[];
      }
    ).parse(
      JSON.stringify({ candidates: items }),
      items.length,
      mode,
      mechanicKey ? { mechanicKey } : undefined,
    );

  const picture = {
    imageSubject: 'FC Barcelona',
    imageSubjectAr: 'برشلونة',
    imageKind: 'club-or-brand-mark',
    imageMustNotShow: ['the season printed on the shirt'],
    imageAltText: 'قميص نادٍ',
  };
  const noPicture = {
    imageSubject: '',
    imageSubjectAr: '',
    imageKind: '',
    imageMustNotShow: [],
    imageAltText: '',
  };

  /** The shortest item اقرأ خصمك parses: the picture fields are what is under test. */
  const mcItem = () => ({
    concept: 'People misremember which season this shirt belongs to.',
    prompt: 'هذا القميص من أي موسم؟',
    options: [
      { id: 'a', label: '2008-09' },
      { id: 'b', label: '2010-11' },
    ],
    correctOptionId: 'a',
    distractorRationale: [
      { optionId: 'b', why: 'The treble season is louder in memory.' },
    ],
    estimatedConfidence: { band: 'even', why: 'Two shirts look alike.' },
    factualClaims: ['Barcelona wore this shirt in 2008-09.'],
  });

  it('carries the intent through اقرأ خصمك, and leaves a text item without one', () => {
    const [shirt, text] = parseAs('multiple_choice', [
      { ...mcItem(), ...picture },
      { ...mcItem(), ...noPicture },
    ]);
    expect(shirt.authoring?.mediaIntent).toMatchObject({
      slotKey: 'item-image',
      subject: 'FC Barcelona',
    });
    expect(text.authoring).not.toHaveProperty('mediaIntent');
  });

  it('carries the intent through مين أقرب', () => {
    const [item] = parseAs('closest', [{ ...closestItem(), ...picture }]);
    expect(item.authoring?.mediaIntent).toMatchObject({
      slotKey: 'item-image',
      subjectAr: 'برشلونة',
    });
  });

  it('carries the intent through الكومبو', () => {
    const [item] = parseAs(
      'match',
      [
        {
          concept: 'The shirt of a season people remember',
          comboStage: 2,
          stageJustification: 'A follower of the Scope places the season.',
          prompt: 'هذا القميص من أي موسم؟',
          acceptedAnswers: ['2008-09'],
          factualClaims: ['Barcelona wore this shirt in 2008-09.'],
          ...picture,
        },
      ],
      'combo',
    );
    expect(item.authoring?.mediaIntent).toMatchObject({
      slotKey: 'item-image',
      kind: 'club-or-brand-mark',
    });
  });
});

describe('parseCandidateJsonObject and truncation diagnostics', () => {
  it('parses fenced JSON and JSON with trailing prose, while rejecting truncated JSON', () => {
    expect(parseCandidateJsonObject('{"candidates":[1]}')).toEqual({
      candidates: [1],
    });
    expect(
      parseCandidateJsonObject('```json\n{"candidates":[{"a":"x}y"}]}\n```'),
    ).toEqual({ candidates: [{ a: 'x}y' }] });
    expect(
      parseCandidateJsonObject(
        'Here is the batch:\n{"candidates":[{"a":"ok"}]}\nDone!',
      ),
    ).toEqual({ candidates: [{ a: 'ok' }] });
    expect(() =>
      parseCandidateJsonObject('{"candidates":[{"prompt":"cut off'),
    ).toThrow();
  });

  it('throws ProviderOutputTokensExhaustedError when partial JSON ended on finishReason=length', () => {
    const svc = new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as never,
    );
    expect(() =>
      (
        svc as unknown as {
          parse: (
            raw: string,
            count: number,
            mode: string,
            options: Record<string, unknown>,
          ) => unknown;
        }
      ).parse('{"candidates":[{"slotIndex":0,"prompt":"cut off', 10, 'match', {
        providerDiagnostics: { finishReason: 'length', reasoningTokens: 4000 },
        providerUsage: { promptTokens: 12000, completionTokens: 8192 },
      }),
    ).toThrow(ProviderOutputTokensExhaustedError);
  });

  it('includes parseError, length, finishReason, and tail on CANDIDATE_JSON_INVALID', () => {
    const svc = new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as never,
    );
    expect(() =>
      (
        svc as unknown as {
          parse: (
            raw: string,
            count: number,
            mode: string,
            options: Record<string, unknown>,
          ) => unknown;
        }
      ).parse('{"candidates":[{"prompt":"broken tail marker', 1, 'match', {
        providerDiagnostics: { finishReason: 'stop' },
        providerUsage: { completionTokens: 320 },
      }),
    ).toThrow(/len=44 \| finish=stop \| completion=320 \| tail=.*broken tail marker/);
  });
});

describe('odd-piece fixed wording and car-only claims', () => {
  const parseOddPiece = (candidates: Record<string, unknown>[]) => {
    const svc = service() as unknown as {
      parse: (
        raw: string,
        count: number,
        mode: 'odd_piece',
      ) => Array<{
        factualClaims: string[];
        draft: Record<string, unknown>;
        authoring?: Record<string, unknown>;
      }>;
    };
    return svc.parse(JSON.stringify({ candidates }), candidates.length, 'odd_piece');
  };

  const baseOddPieceCandidate = (over: Record<string, unknown> = {}) => ({
    concept: 'Ford Mustang S550 interior with Tesla Model 3 touchscreen',
    difficulty: 'medium',
    targetVehicleIdentity: 'ford-mustang-s550-2015',
    targetVehicleLabel: 'Ford Mustang S550 (2015)',
    intruderVehicleIdentity: 'tesla-model-3-2017',
    intruderVehicleLabel: 'Tesla Model 3 (2017)',
    intruderPartIdentity: 'center-touchscreen',
    intruderPartLabel: 'Center touchscreen',
    viewType: 'interior-cockpit',
    targetSearchQuery: 'Ford Mustang S550 interior dashboard',
    intruderSearchQuery: 'Tesla Model 3 center touchscreen',
    segmentationPrompt: 'center console screen',
    editInstruction: 'Replace center screen with Tesla Model 3 touchscreen',
    factualClaims: [
      'The Ford Mustang S550 was introduced for the 2015 model year.',
      'The vertical center touchscreen belongs to the Tesla Model 3 (2017 model year), not to the Mustang.',
    ],
    ...over,
  });

  it('schema no longer requires or declares prompt for odd-piece and keeps strict required/properties parity', () => {
    const itemSchema = (
      (ODD_PIECE_CANDIDATE_SCHEMA.properties as Record<string, unknown>)
        .candidates as {
        items: {
          required: string[];
          properties: Record<string, { description?: string }>;
        };
      }
    ).items;

    expect(itemSchema.required).not.toContain('prompt');
    expect(itemSchema.properties).not.toHaveProperty('prompt');
    expect([...itemSchema.required].sort()).toEqual(
      Object.keys(itemSchema.properties).sort(),
    );
    expect(itemSchema.properties.factualClaims.description).toMatch(
      /empty array/i,
    );
    expect(ODD_PIECE_TASK_GUIDANCE).not.toContain(
      'The Arabic prompt must NEVER name',
    );
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/factualClaims: return an empty array/);
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/Prefer exterior views/);
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/Exterior only: never use viewType interior-cockpit/);
  });

  it('always sets draft.prompt.ar from the fixed pool and ignores any model-provided prompt', () => {
    const leakyPrompt = 'وسط المقصورة فيه مفتاح تحكم مختلف عن بقية الكونسول، أشر عليه.';
    const [parsed] = parseOddPiece([
      baseOddPieceCandidate({ prompt: leakyPrompt }),
    ]);
    const promptAr = (parsed.draft.prompt as { ar: string }).ar;

    expect(ODD_PIECE_PROMPT_POOL).toContain(promptAr);
    expect(promptAr).not.toBe(leakyPrompt);
    expect(promptAr).toBe(
      selectOddPiecePrompt({
        targetVehicleIdentity: 'ford-mustang-s550-2015',
        intruderPartIdentity: 'center-touchscreen',
      }),
    );
  });

  it('chooses the fixed prompt deterministically from targetVehicleIdentity + intruderPartIdentity', () => {
    const [a] = parseOddPiece([
      baseOddPieceCandidate({
        intruderVehicleIdentity: 'tesla-model-3-2017',
      }),
    ]);
    const [b] = parseOddPiece([
      baseOddPieceCandidate({
        intruderVehicleIdentity: 'porsche-taycan-2020',
      }),
    ]);

    expect((a.draft.prompt as { ar: string }).ar).toBe(
      (b.draft.prompt as { ar: string }).ar,
    );
  });

  it('ignores model claims and writes one existence claim per vehicle', () => {
    const [parsed] = parseOddPiece([
      baseOddPieceCandidate({
        factualClaims: [
          'The 2019 Silverado 1500 is the third generation.',
          'The intruder wheel design comes from the 2015 Ford F-150.',
        ],
      }),
    ]);

    expect(parsed.factualClaims).toEqual([
      'The Ford Mustang S550 (2015) is a real production car model.',
      'The Tesla Model 3 (2017) is a real production car model.',
    ]);
  });

  it('always asks for a side view for a wheel-rim swap', () => {
    const [wheel] = parseOddPiece([
      baseOddPieceCandidate({
        intruderPartIdentity: 'wheel-rim',
        viewType: 'exterior-front',
      }),
    ]);
    const [grille] = parseOddPiece([
      baseOddPieceCandidate({
        intruderPartIdentity: 'front-grille',
        viewType: 'exterior-front',
      }),
    ]);
    const intent = (parsed: { authoring?: Record<string, unknown> }) =>
      parsed.authoring?.oddPieceMediaIntent as { viewType: string };

    expect(intent(wheel).viewType).toBe('exterior-side');
    expect(intent(grille).viewType).toBe('exterior-front');
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(
      /wheel-rim always uses viewType exterior-side/,
    );
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/platform twin/);
    // Donor parts must differ in a big trait, not colour; grilles only on
    // cars with a real upper grille; labels pair generation and year.
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/Contrast test/);
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/two five-spoke wheels fail/);
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/plain black lower mesh/);
    expect(ODD_PIECE_TASK_GUIDANCE).toMatch(/generation code and the model year/);
  });

  it('accepts a candidate with an empty factualClaims array', () => {
    const [parsed] = parseOddPiece([
      baseOddPieceCandidate({ factualClaims: [] }),
    ]);
    expect(parsed.factualClaims).toHaveLength(2);
  });

  it('adds the owner photo library to the odd-piece prompt only when it has cars', () => {
    const library = [
      {
        make: 'Chevrolet',
        model: 'Silverado',
        generation: 'T1XX',
        yearFrom: 2019,
        yearTo: 2024,
        views: ['exterior-front' as const, 'interior-cockpit' as const],
        parts: ['front-grille' as const, 'steering-wheel' as const],
        photoCount: 4,
      },
    ];
    const withLibrary = service().buildPrompt(
      context({ worldKey: 'cars', mechanicKey: 'odd-piece' }),
      5,
      'odd_piece',
      { vehiclePhotoLibrary: library },
    );
    expect(withLibrary).toContain('## OWNER PHOTO LIBRARY');
    expect(withLibrary).toContain(
      '- Chevrolet Silverado (T1XX, 2019–2024): views exterior-front, interior-cockpit; parts front-grille, steering-wheel',
    );

    const without = service().buildPrompt(
      context({ worldKey: 'cars', mechanicKey: 'odd-piece' }),
      5,
      'odd_piece',
      { vehiclePhotoLibrary: [] },
    );
    expect(without).not.toContain('## OWNER PHOTO LIBRARY');

    const otherMode = service().buildPrompt(
      context({ worldKey: 'cars' }),
      5,
      'multiple_choice',
      { vehiclePhotoLibrary: library },
    );
    expect(otherMode).not.toContain('## OWNER PHOTO LIBRARY');
  });
});

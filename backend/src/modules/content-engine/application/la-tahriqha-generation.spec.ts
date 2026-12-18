import { ConfigService } from '@nestjs/config';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { FOOD_PANTRY_PATH } from '../domain/food-pantry';
import { LA_TAHRIQHA_STAPLE_KEYS } from '../../world-content/domain/world-content.constants';
import { validateLaTahriqhaPayload } from '../../world-content/domain/la-tahriqha-content.policy';
import { planCandidateMedia } from '../domain/candidate-media-planning';
import type { CandidateMediaSlot } from '../domain/candidate-media-plan';
import {
  generatorAnswerModeFor,
  promptVersionFor,
} from '../domain/generation-specification';
import {
  isComposedFamily,
  isFullyComposedPlan,
} from '../domain/composed-visuals';
import {
  LA_TAHRIQHA_DISH_FAMILY,
  LA_TAHRIQHA_PROMPT_AR,
  dishEntityId,
  dishRecordsPath,
  type DishRecord,
} from '../domain/la-tahriqha-dishes';
import { resolveMediaRequirements } from '../domain/media-requirements';
import { CandidateGeneratorService } from './candidate-generator.service';
import { CandidateMediaEnrichmentService } from './candidate-media-enrichment.service';
import { ComposedVisualService } from './composed-visual.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import {
  LaTahriqhaDishService,
  LaTahriqhaDishUnavailableError,
} from './la-tahriqha-dish.service';
import type { ResolvedAuthoringContext } from './authoring-context.service';

/**
 * لا تحرقها from the engine, end to end without a database: a Scope's
 * owner-approved dish records → the composed candidate → the screen → the record-backed fact
 * check → the optional reveal picture. No model is asked at any point.
 */

const SCOPE = 'arab-cuisine';
const SOURCES = ['wiki', 'book', 'site'].map((id) => ({
  id,
  name: id,
  url: `https://example.org/${id}`,
}));
const ALL = SOURCES.map((source) => source.id);

/** Owner-approved, common knowledge, no sources (the 2026-12-10 rule). */
const dish = (dishKey: string, ar: string, en: string): DishRecord => ({
  dishKey,
  dishName: { ar, en },
  canonical: ['رز', 'عدس', 'معكرونة', 'حمص حب', 'صلصة طماطم'].map((card) => ({
    ar: card,
  })),
  distractors: ['لحم مفروم', 'فول', 'برغل'].map((card) => ({
    ar: card,
    sisterDish: 'جار',
    whyWrong: 'مو فيه',
  })),
  neverCard: ['شطة'],
  status: 'approved',
  basis: 'common-knowledge',
  approvedBy: 'owner',
  approvedAt: '2026-12-10',
});

/** Verified under the earlier three-source rule: still drawn from. */
const sourcedDish = (dishKey: string, ar: string, en: string): DishRecord => {
  const base = dish(dishKey, ar, en);
  return {
    dishKey,
    dishName: base.dishName,
    sources: SOURCES,
    canonical: base.canonical.map((card) => ({ ...card, sourceIds: ALL })),
    distractors: base.distractors.map((card) => ({
      ...card,
      absentFromSourceIds: ALL,
    })),
    neverCard: base.neverCard,
    confidence: 'verified',
  };
};

let root: string;
const writeRecords = (scope: string, dishes: DishRecord[]) => {
  const file = join(root, dishRecordsPath(scope));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ version: 1, scopeKey: scope, dishes }));
};
const config = () =>
  ({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? root : undefined),
  }) as unknown as ConfigService;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'la-tahriqha-'));
  writeRecords(SCOPE, [
    dish('koshary', 'كشري', 'Koshary'),
    sourcedDish('koshary-alex', 'كشري إسكندراني', 'Alexandrian koshary'),
  ]);
  writeRecords('world-dishes', [
    { ...dish('pending', 'طبق', 'Dish'), status: 'pending' },
  ]);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('لا تحرقها is generatable, and composed', () => {
  it('has its own answer mode and prompt revision', () => {
    expect(generatorAnswerModeFor('la-tahriqha')).toBe('la_tahriqha');
    expect(promptVersionFor('la-tahriqha')).toBe('la-tahriqha-v1');
  });

  it('is a composed family, so a batch of it asks no model and costs nothing', () => {
    expect(isComposedFamily(LA_TAHRIQHA_DISH_FAMILY)).toBe(true);
    expect(
      isFullyComposedPlan([{ familyKey: LA_TAHRIQHA_DISH_FAMILY }], 1),
    ).toBe(true);
  });

  it('refuses a model-written dish at the parser', () => {
    const generator = new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      config(),
    );
    expect(() =>
      generator.parse(
        JSON.stringify({ candidates: [{ dishName: 'كشري' }] }),
        1,
        'la_tahriqha',
        { mechanicKey: 'la-tahriqha' },
      ),
    ).toThrow(/MECHANIC_NOT_AUTHORED_BY_MODEL/);
  });
});

describe('the dish service', () => {
  it('draws only approved records, a different one per slot', () => {
    const service = new LaTahriqhaDishService(config());
    expect(service.records(SCOPE)).toHaveLength(2);
    expect(service.records('world-dishes')).toEqual([]);
    const keys = [0, 1].map(
      (ordinal) =>
        service.compose({
          scopeKey: SCOPE,
          seed: `job:${ordinal}`,
          place: { seed: 'job', ordinal },
        }).stamp.dishKey,
    );
    expect(new Set(keys).size).toBe(2);
  });

  it('refuses by name a Scope with no approved dish, or too few unused ones', () => {
    const service = new LaTahriqhaDishService(config());
    const refusal = (fn: () => unknown) => {
      try {
        fn();
      } catch (error) {
        return (error as LaTahriqhaDishUnavailableError).code;
      }
      return null;
    };
    expect(
      refusal(() =>
        service.assertCanFill({ scopeKey: 'world-dishes', dishSlots: 1 }),
      ),
    ).toBe('LA_TAHRIQHA_NO_APPROVED_DISH');
    expect(
      refusal(() =>
        service.assertCanFill({ scopeKey: 'sweets-coffee', dishSlots: 1 }),
      ),
    ).toBe('LA_TAHRIQHA_NO_APPROVED_DISH');
    expect(
      refusal(() =>
        service.assertCanFill({
          scopeKey: SCOPE,
          dishSlots: 2,
          usedEntityIds: [dishEntityId(SCOPE, 'koshary')],
        }),
      ),
    ).toBe('LA_TAHRIQHA_DISHES_EXHAUSTED');
    expect(
      refusal(() => service.assertCanFill({ scopeKey: SCOPE, dishSlots: 2 })),
    ).toBeNull();
  });
});

describe('a composed dish candidate', () => {
  const compose = async (ordinal = 0) => {
    const dishes = new LaTahriqhaDishService(config());
    const composer = new ComposedVisualService(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      dishes,
    );
    return {
      dishes,
      candidate: await composer.compose(
        LA_TAHRIQHA_DISH_FAMILY,
        `job:${ordinal}`,
        { mechanicKey: 'la-tahriqha', scopeKey: SCOPE },
        undefined,
        { seed: 'job', ordinal },
      ),
    };
  };

  it('carries the runtime payload, no gameplay picture, and a reveal-picture intent', async () => {
    const { candidate } = await compose();
    expect(candidate.draft.prompt).toEqual({ ar: LA_TAHRIQHA_PROMPT_AR });
    expect(candidate.draft.answerPayload).toEqual({ mode: 'la_tahriqha' });
    expect(
      validateLaTahriqhaPayload(candidate.draft.mechanicPayload as never),
    ).toEqual([]);
    expect(candidate.draft.media).toBeUndefined();
    expect(candidate.authoring).toEqual(
      expect.objectContaining({
        composedVisual: expect.objectContaining({ recordedFact: true }),
        mediaIntent: expect.objectContaining({ slotKey: 'dish-image' }),
        laTahriqhaDish: expect.objectContaining({ scopeKey: SCOPE }),
      }),
    );
    expect(
      (candidate.draft.metadata as { entityId?: string }).entityId,
    ).toMatch(/^composed:dish:arab-cuisine:/);
  });

  it('passes the screen, and the screen blocks a dish that breaks the card rules', async () => {
    const { candidate } = await compose();
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    const blocking = (draft: Record<string, unknown>) => {
      screen.beginBatch();
      return screen
        .screen(draft, candidate.authoring as never, {
          mechanicKey: 'la-tahriqha',
        })
        .findings.filter((finding) => finding.severity === 'blocking')
        .map((finding) => finding.code);
    };
    expect(blocking(candidate.draft)).toEqual([]);

    const payload = candidate.draft.mechanicPayload as {
      ingredients: {
        localId: string;
        label: { ar: string };
        correct: boolean;
      }[];
    };
    const broken = {
      ...candidate.draft,
      mechanicPayload: {
        ...payload,
        // A distractor turned into a sixth «correct» card, and that card salt.
        ingredients: payload.ingredients.map((card) =>
          card === payload.ingredients.find((entry) => !entry.correct)
            ? { ...card, label: { ar: 'ملح' }, correct: true }
            : card,
        ),
      },
    };
    expect(blocking(broken)).toEqual(
      expect.arrayContaining([
        'LA_TAHRIQHA_CARD_TRIVIAL',
        'LA_TAHRIQHA_CORRECT_COUNT_INVALID',
      ]),
    );
  });

  it('is fact-checked card by card against its record', async () => {
    const { candidate, dishes } = await compose();
    expect(dishes.verify(candidate)?.state).toBe('SUPPORTED');
    const payload = candidate.draft.mechanicPayload as {
      ingredients: { correct: boolean }[];
    };
    const lie = {
      ...candidate,
      draft: {
        ...candidate.draft,
        mechanicPayload: {
          ...payload,
          ingredients: payload.ingredients.map((card) => ({
            ...card,
            correct: !card.correct,
          })),
        },
      },
    };
    expect(dishes.verify(lie)?.state).toBe('CONTRADICTED');
    expect(dishes.verify({ authoring: {}, draft: {} })).toBeNull();
  });
});

describe('the generator', () => {
  const generatorWith = (generateText: jest.Mock) => {
    const dishes = new LaTahriqhaDishService(config());
    return new CandidateGeneratorService(
      { updateOne: jest.fn(() => ({ exec: async () => ({}) })) } as never,
      { holdsLease: async () => true } as never,
      { reserve: async () => ({}), settle: async () => ({}) } as never,
      config(),
      { generateText } as never,
      new ComposedVisualService(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        dishes,
      ),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      dishes,
    );
  };
  const context = (scopeKey: string) =>
    ({
      mechanicKey: 'la-tahriqha',
      worldKey: 'food',
      scopeKey,
      global: 'GLOBAL',
      mechanic: 'MECHANIC',
      world: 'FOOD',
      scope: 'SCOPE',
      knowledge: 'KNOWLEDGE',
      contextHash: 'c'.repeat(64),
      effectiveRules: { digest: 'r'.repeat(64) },
    }) as ResolvedAuthoringContext;
  const plan = (count: number) =>
    ({
      ...new GenerationPlannerService().plan({
        worldKey: 'food',
        scopeKey: SCOPE,
        mechanicKey: 'la-tahriqha',
        count,
      } as never),
      slots: Array.from({ length: count }, (_, slotIndex) => ({
        slotIndex,
        familyKey: LA_TAHRIQHA_DISH_FAMILY,
        familyNameAr: 'لا تحرقها',
        mode: 'exploitation',
        difficulty: 'medium',
        cognitiveTask: 'recipe_discrimination',
        creativeAngle: '',
      })),
    }) as never;

  it('refuses, before any model or write, a Scope with no approved dish', async () => {
    const generateText = jest.fn();
    await expect(
      generatorWith(generateText).generate({
        jobId: 'dish-none',
        leaseEpoch: 1,
        attempt: 1,
        context: context('world-dishes'),
        count: 1,
        generationPlan: plan(1),
      }),
    ).rejects.toThrow(/LA_TAHRIQHA_NO_APPROVED_DISH/);
    expect(generateText).not.toHaveBeenCalled();
  });

  it('refuses a batch larger than the unused approved dishes', async () => {
    const generateText = jest.fn();
    await expect(
      generatorWith(generateText).generate({
        jobId: 'dish-many',
        leaseEpoch: 1,
        attempt: 1,
        context: context(SCOPE),
        count: 2,
        generationPlan: plan(2),
        existingEntityIds: [dishEntityId(SCOPE, 'koshary-alex')],
      }),
    ).rejects.toThrow(/LA_TAHRIQHA_DISHES_EXHAUSTED/);
    expect(generateText).not.toHaveBeenCalled();
  });

  it('composes a whole batch without asking the model', async () => {
    const generateText = jest.fn();
    const saved = await generatorWith(generateText).generate({
      jobId: 'dish-two',
      leaseEpoch: 1,
      attempt: 1,
      context: context(SCOPE),
      count: 2,
      generationPlan: plan(2),
    });
    expect(generateText).not.toHaveBeenCalled();
    const names = saved.map(
      (candidate) =>
        (candidate.draft.mechanicPayload as { dishName: { ar: string } })
          .dishName.ar,
    );
    expect(new Set(names)).toEqual(new Set(['كشري', 'كشري إسكندراني']));
  });
});

describe('the dish picture', () => {
  it('is an optional reveal picture, never gameplay media', () => {
    expect(
      resolveMediaRequirements({ mechanicKey: 'la-tahriqha', scopeKey: SCOPE }),
    ).toEqual([
      expect.objectContaining({
        slotKey: 'dish-image',
        purpose: 'decorative',
        required: false,
        targetPath: 'revealMedia',
        acquisition: ['retrieve', 'upload'],
      }),
    ]);
  });

  it('is looked for by the existing discovery and lands in revealMedia', async () => {
    const planned = planCandidateMedia({
      mechanicKey: 'la-tahriqha',
      scopeKey: SCOPE,
      mediaPlan: null,
      flags: { enrichment: true } as never,
    });
    const [slot] = planned.mediaPlan as CandidateMediaSlot[];
    expect(slot.status).toBe('skipped');

    const discover = jest.fn(async () => ({
      candidates: [
        {
          provider: 'wikimedia-commons',
          rank: 0,
          matchedPhrase: 'Koshary',
          title: 'Koshary.jpg',
          downloadUrl: 'https://img.example/koshary.jpg',
          width: 1280,
          height: 960,
          originalUrl: 'https://img.example/koshary.jpg',
          pageUrl: 'https://commons.example/File:Koshary.jpg',
          originalMimetype: 'image/jpeg',
          licence: {
            name: 'CC BY-SA 4.0',
            url: null,
            attributionRequired: true,
          },
          author: 'Someone',
          credit: null,
          subjectVerified: true,
        },
      ],
      reports: [],
    }));
    const ingestRemote = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/world-content/content-items/engine-koshary.jpg',
        mimetype: 'image/jpeg',
        width: 1280,
        height: 960,
        sha256: 'k'.repeat(64),
      },
      provenance: { acquisition: 'retrieve', provider: 'wikimedia-commons' },
      rights: { status: 'UNKNOWN', source: 'unrecorded' },
      storage: { objectKey: 'k', mirrored: true, reusedLocalFile: false },
    }));
    const enrichment = new CandidateMediaEnrichmentService(
      { discover, isAvailable: () => true, hasFallback: () => false } as never,
      { ingestRemote } as never,
    );
    const outcome = await enrichment.enrich({
      mechanicKey: 'la-tahriqha',
      scopeKey: SCOPE,
      authoring: {
        mediaIntent: {
          slotKey: 'dish-image',
          subject: 'Koshary',
          subjectAr: 'كشري',
          kind: 'object',
          mustNotShow: [],
          altText: 'صورة كشري',
        },
      },
      mediaPlan: [slot],
    });
    expect(outcome.resolved).toEqual(['dish-image']);
    expect(outcome.set['draft.revealMedia']).toEqual({
      type: 'image',
      assets: [
        {
          url: '/uploads/world-content/content-items/engine-koshary.jpg',
          altText: 'صورة كشري',
        },
      ],
    });
    expect(outcome.set['draft.media']).toBeUndefined();
  });

  it('is not looked for when the candidate did not ask for one', async () => {
    const discover = jest.fn();
    const enrichment = new CandidateMediaEnrichmentService(
      { discover, isAvailable: () => true, hasFallback: () => false } as never,
      { ingestRemote: jest.fn() } as never,
    );
    await enrichment.enrich({
      mechanicKey: 'la-tahriqha',
      scopeKey: SCOPE,
      authoring: {},
      mediaPlan: [
        {
          slotKey: 'dish-image',
          purpose: 'decorative',
          required: false,
          status: 'skipped',
        },
      ],
    });
    expect(discover).not.toHaveBeenCalled();
  });
});

describe('typed dishes behind ENGINE_LA_TAHRIQHA_TYPED_ENABLED', () => {
  const KEYS = ['رز', 'عدس', 'معكرونة', 'حمص حب', 'صلصة طماطم'];
  const typedDish = (dishKey: string, ar: string, en: string): DishRecord => ({
    ...dish(dishKey, ar, en),
    sources: SOURCES,
    singleRecipe: true,
    typedKeys: KEYS,
    nameKeys: [],
    coreCheck: { keys: KEYS, sourceIds: ['wiki', 'book'] },
  });
  const writePantry = (entries?: unknown) => {
    const file = join(root, FOOD_PANTRY_PATH);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(
      file,
      JSON.stringify({
        version: 1,
        entries:
          entries ??
          [...LA_TAHRIQHA_STAPLE_KEYS, ...KEYS.map(normalizeAnswer)].map(
            (key) => ({ canonicalKey: key, forms: [key] }),
          ),
      }),
    );
  };
  const flag = (on: boolean) =>
    ({
      get: (key: string) =>
        key === 'ENGINE_AUTHORING_ROOT'
          ? root
          : key === 'ENGINE_LA_TAHRIQHA_TYPED_ENABLED'
            ? String(on)
            : undefined,
    }) as unknown as ConfigService;
  const draw = (service: LaTahriqhaDishService, ordinal: number) =>
    service.compose({
      scopeKey: SCOPE,
      seed: `job:${ordinal}`,
      place: { seed: 'job', ordinal },
    });

  beforeEach(() => {
    writeRecords(SCOPE, [
      typedDish('koshary', 'كشري', 'Koshary'),
      dish('plain', 'طبق عادي', 'Plain'),
    ]);
    writePantry();
  });

  it('switch off: cards exactly as before, even with typed-ready records', () => {
    const service = new LaTahriqhaDishService(flag(false));
    [0, 1].forEach((ordinal) =>
      expect(draw(service, ordinal).payload.inputMode).toBeUndefined(),
    );
    const bare = new LaTahriqhaDishService(config());
    expect(draw(bare, 1).payload.inputMode).toBeUndefined();
  });

  it('switch on: a typed item accompanies the cards, with its own identity', () => {
    const service = new LaTahriqhaDishService(flag(true));
    const cards = draw(service, 0);
    const typed = draw(service, 1);
    expect(cards.payload.inputMode).toBeUndefined();
    expect(typed.payload.inputMode).toBe('typed');
    expect(typed.entityId).toBe(dishEntityId(SCOPE, 'koshary', 'typed'));
    expect(
      validateLaTahriqhaPayload(typed.payload, service.pantry().keys!),
    ).toEqual([]);
  });

  it('switch on, typed dish already in the library: the slot falls back to cards', () => {
    const service = new LaTahriqhaDishService(flag(true));
    const item = service.compose({
      scopeKey: SCOPE,
      seed: 'job:1',
      place: { seed: 'job', ordinal: 1 },
      usedEntityIds: [dishEntityId(SCOPE, 'koshary', 'typed')],
    });
    expect(item.payload.inputMode).toBeUndefined();
  });

  it.each([
    ['missing', () => rmSync(join(root, FOOD_PANTRY_PATH))],
    ['invalid', () => writePantry([{ canonicalKey: 'رز', forms: ['رز'] }])],
  ])(
    'a %s pantry: typed yields nothing, cards are unaffected, nothing throws',
    (_n, break_) => {
      break_();
      const service = new LaTahriqhaDishService(flag(true));
      expect(service.pantry().keys).toBeNull();
      expect(service.pantry().problems.length).toBeGreaterThan(0);
      expect(service.typedRecords(SCOPE)).toEqual([]);
      expect(() => draw(service, 1)).not.toThrow();
      expect(draw(service, 1).payload.inputMode).toBeUndefined();
    },
  );

  it('checks a typed item against its record, and blocks one that drifted', () => {
    const service = new LaTahriqhaDishService(flag(true));
    const item = draw(service, 1);
    const verify = (payload: unknown) =>
      service.verify({
        authoring: { laTahriqhaDish: item.stamp },
        draft: { mechanicPayload: payload },
      });
    expect(verify(item.payload)?.state).toBe('SUPPORTED');
    expect(
      verify({
        ...item.payload,
        ingredientKeys: [...item.payload.ingredientKeys!.slice(0, 4), 'عدس'],
      })?.state,
    ).toBe('CONTRADICTED');
    rmSync(join(root, FOOD_PANTRY_PATH));
    const noPantry = new LaTahriqhaDishService(flag(true));
    expect(
      noPantry.verify({
        authoring: { laTahriqhaDish: item.stamp },
        draft: { mechanicPayload: item.payload },
      })?.state,
    ).toBe('UNSUPPORTED');
  });

  it('a typed-only record (no card data) is composed even with no card dish in the Scope', () => {
    writeRecords(SCOPE, [
      {
        ...typedDish('koshary', 'كشري', 'Koshary'),
        canonical: [],
        distractors: [],
      },
    ]);
    const service = new LaTahriqhaDishService(flag(true));
    expect(draw(service, 1).payload.inputMode).toBe('typed');
    expect(() => draw(service, 0)).toThrow(/NO_APPROVED_DISH/);
  });
});

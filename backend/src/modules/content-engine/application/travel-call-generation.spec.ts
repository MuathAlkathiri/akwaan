import { ConfigService } from '@nestjs/config';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../domain/content-identity.policy';
import { applyDuplicateRule } from '../domain/duplicate-rule';
import {
  generatorAnswerModeFor,
  promptVersionFor,
} from '../domain/generation-specification';
import { avoidLineOf } from '../domain/library-avoid-list';
import {
  placeEntityId,
  travelCallPlacesPath,
} from '../domain/travel-call-places';
import {
  READY_COUNTRY,
  READY_LANDMARK,
} from '../domain/travel-call-ready.fixture';
import type { WikipediaArticleReader } from '../infrastructure/wikipedia-article.reader';
import type { ResolvedAuthoringContext } from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import { TravelCallPlaceService } from './travel-call-place.service';

/**
 * «رسالة من المسافر» from the engine, end to end without a database or a paid
 * call: the Scope's list → the writer → the source check → the stored
 * candidate → the screen.
 */

const SCOPE = 'east-asia';
const NAMES: Record<string, string> = { a: 'جبل فوجي', b: 'سور', c: 'معبد' };
const place = (key: string) => ({
  key,
  nameAr: NAMES[key],
  nameEn: `Place ${key.toUpperCase()}`,
  telling: [`${NAMES[key].split(' ').pop()}`],
  city: { label: 'أوساكا', forms: ['Osaka'] },
  countryAr: 'اليابان',
  countryIso3: 'JPN',
  lat: 35.360556,
  lng: 138.7275,
  positionSource: `https://www.wikidata.org/wiki/${key}`,
  article: `https://en.wikipedia.org/wiki/${key}`,
});
const TEXT =
  'People climb it at night to see the sunrise. The top is white with snow for five months. A lake lies at its foot.';
const reply = (slotIndex: number, over: Record<string, unknown> = {}) => ({
  slotIndex,
  placeForms: ['قمة'],
  city: { label: '', forms: [] },
  countryForms: ['Japan'],
  giveaways: [{ label: 'سوشي', forms: ['sushi'] }],
  clues: [
    {
      text: 'مشينا بالليل عشان نلحق الشروق',
      quote: 'People climb it at night to see the sunrise',
    },
    {
      text: 'راسه أبيض خمسة شهور في السنة',
      quote: 'The top is white with snow for five months',
    },
    { text: 'تحته بحيرة هادية', quote: 'A lake lies at its foot' },
  ],
  ...over,
});
const usage = { promptTokens: 1, completionTokens: 1 };
const supported = (n: number) => ({
  text: JSON.stringify({
    clues: Array.from({ length: n * 3 }, (_, i) => ({
      index: i + 1,
      added: [],
    })),
  }),
  usage,
});

let root: string;
const listPlaces = (places: unknown[]) => {
  const file = join(root, travelCallPlacesPath(SCOPE));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ places }));
};
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'travel-call-gen-'));
  listPlaces(['a', 'b', 'c'].map(place));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const context = {
  mechanicKey: 'travel-call',
  worldKey: 'world',
  scopeKey: SCOPE,
  global: 'GLOBAL',
  mechanic: 'MECHANIC',
  world: 'WORLD',
  scope: 'SCOPE',
  knowledge: 'KNOWLEDGE',
  contextHash: 'c'.repeat(64),
  effectiveRules: { digest: 'r'.repeat(64) },
} as ResolvedAuthoringContext;

function setup(replies: unknown[]) {
  const generateText = jest.fn();
  for (const entry of replies) generateText.mockResolvedValueOnce(entry);
  const config = {
    get: (key: string) =>
      ({
        ENGINE_AUTHORING_ROOT: root,
        ENGINE_FACT_ASSESSMENT_MODEL: 'reader',
        ENGINE_GENERATION_MODEL: 'writer',
      })[key],
  } as unknown as ConfigService;
  const budget = {
    reserve: jest.fn(async () => undefined),
    settle: jest.fn(async () => undefined),
  };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- typed for mock.calls
  const updateOne = jest.fn((..._args: unknown[]) => ({
    exec: async () => ({}),
  }));
  const service = new TravelCallPlaceService(
    config,
    {
      read: async (url: string) => ({ url, text: TEXT }),
    } as unknown as WikipediaArticleReader,
    budget as never,
    { generateText } as never,
  );
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    budget as never,
    config,
    { generateText } as never,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    service,
  );
  const generate = (count: number, over: Record<string, unknown> = {}) =>
    generator.generate({
      jobId: 'trip',
      leaseEpoch: 1,
      attempt: 1,
      context,
      count,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'world',
          scopeKey: SCOPE,
          mechanicKey: 'travel-call',
          count,
        } as never),
        slots: Array.from({ length: count }, (_, slotIndex) => ({
          slotIndex,
          familyKey: 'traveller-place',
          familyNameAr: 'مكان',
          mode: 'exploitation',
          difficulty: 'medium',
          cognitiveTask: 'place_deduction',
          creativeAngle: '',
        })),
      } as never,
      ...over,
    });
  return { generator, generate, generateText, budget, updateOne };
}

describe('travel-call is generatable', () => {
  it('has its own answer mode and prompt revision', () => {
    expect(generatorAnswerModeFor('travel-call')).toBe('travel_call');
    expect(promptVersionFor('travel-call')).toBe('travel-call-v2');
  });

  it('is never read as another challenge by the parser', () => {
    const { generator } = setup([]);
    expect(() =>
      generator.parse(
        JSON.stringify({ candidates: [reply(0)] }),
        1,
        'travel_call',
        { mechanicKey: 'travel-call' },
      ),
    ).toThrow(/MECHANIC_NOT_AUTHORED_BY_MODEL/);
  });
});

describe('a batch of places', () => {
  it('stores each place with the facts of the list and the words of the model', async () => {
    const { generate, generateText, updateOne } = setup([
      { text: JSON.stringify({ candidates: [reply(1), reply(0)] }), usage },
      supported(2),
    ]);
    const saved = await generate(2);
    expect(saved).toHaveLength(2);
    expect(updateOne).toHaveBeenCalledTimes(2);
    const drafts = saved.map(
      (entry) =>
        entry.draft as {
          metadata: { entityId: string };
          mechanicPayload: { placeName: { ar: string }; lat: number };
        },
    );
    expect(new Set(drafts.map((d) => d.metadata.entityId)).size).toBe(2);
    expect(drafts[0].mechanicPayload.lat).toBe(35.360556);

    const { prompt, responseSchema } = generateText.mock.calls[0][0];
    // The writer is shown each drawn place with its article, in slot order.
    const first = prompt.indexOf(
      `PLACE 0: ${drafts[0].mechanicPayload.placeName.ar}`,
    );
    const second = prompt.indexOf(
      `PLACE 1: ${drafts[1].mechanicPayload.placeName.ar}`,
    );
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(first);
    expect(prompt).toContain('A lake lies at its foot');
    const item = responseSchema.properties.candidates.items;
    expect(item.required).toEqual(
      expect.arrayContaining(['slotIndex', 'clues', 'giveaways']),
    );
    expect(item.properties).not.toHaveProperty('lat');
  });

  it('refuses before any spend when the list has no unused place left', async () => {
    const { generate, generateText, budget } = setup([]);
    await expect(
      generate(2, {
        existingEntityIds: [placeEntityId('a'), placeEntityId('b')],
      }),
    ).rejects.toThrow(/TRAVEL_CALL_PLACES_EXHAUSTED/);
    expect(generateText).not.toHaveBeenCalled();
    expect(budget.reserve).not.toHaveBeenCalled();
  });

  it('tells the writer what is already forbidden and how many words are left', async () => {
    const { generate, generateText } = setup([
      { text: JSON.stringify({ candidates: [reply(0)] }), usage },
      supported(1),
    ]);
    await generate(1, {
      existingEntityIds: [placeEntityId('b'), placeEntityId('c')],
    });
    const { prompt } = generateText.mock.calls[0][0];
    // The place, its city, its country and «جبل»: one word is left to write.
    expect(prompt).toMatch(/Already forbidden: .*أوساكا.*يابانيين.*جبال/);
    expect(prompt).toContain('Giveaways to write: 1');
    expect(prompt).not.toContain('one fewer if you give a city');
  });

  it('writes a place refused in an earlier batch only after the fresh ones', async () => {
    const { generate } = setup([
      { text: JSON.stringify({ candidates: [reply(0), reply(1)] }), usage },
      supported(2),
    ]);
    const saved = await generate(2, { triedEntityIds: [placeEntityId('a')] });
    expect(
      saved
        .map(
          ({ draft }) =>
            (draft as { metadata: { entityId: string } }).metadata.entityId,
        )
        .sort(),
    ).toEqual([placeEntityId('b'), placeEntityId('c')]);
  });

  it('refuses a batch when the places service is not bound', async () => {
    const generator = new CandidateGeneratorService(
      {} as never,
      { holdsLease: async () => true } as never,
      {} as never,
      { get: () => undefined } as never,
      { generateText: jest.fn() } as never,
    );
    await expect(
      generator.generate({
        jobId: 'x',
        leaseEpoch: 1,
        attempt: 1,
        context,
        count: 1,
      }),
    ).rejects.toThrow(/TRAVEL_CALL_NOT_CONFIGURED/);
  });
});

describe('a batch of ready places', () => {
  type Draft = {
    prompt: { ar: string };
    metadata: { entityId: string };
    mechanicPayload: { answer: string; clues: { ar: string }[] };
  };
  const byPlace = (saved: { draft: unknown }[]) =>
    new Map(
      saved.map(({ draft }) => [
        (draft as Draft).metadata.entityId,
        draft as Draft,
      ]),
    );

  it('becomes questions with no model asked and no money set aside', async () => {
    listPlaces([READY_COUNTRY, READY_LANDMARK]);
    const { generate, generateText, budget, updateOne } = setup([]);
    const saved = byPlace(await generate(2));
    expect(generateText).not.toHaveBeenCalled();
    expect(budget.reserve).not.toHaveBeenCalled();
    expect(budget.settle).not.toHaveBeenCalled();
    expect(updateOne).toHaveBeenCalledTimes(2);

    const country = saved.get(placeEntityId('ready-country'))!;
    expect(country.prompt.ar).toBe('المسافر في أي دولة؟');
    expect(country.mechanicPayload.answer).toBe('country');
    expect(country.mechanicPayload.clues.map(({ ar }) => ar)).toEqual(
      READY_COUNTRY.clues!.map(({ text }) => text),
    );
    expect(
      saved.get(placeEntityId('ready-landmark'))!.mechanicPayload.answer,
    ).toBe('landmark');
  });

  it('pays only for the places that still need writing', async () => {
    listPlaces([READY_COUNTRY, place('a')]);
    const { generate, generateText } = setup([
      { text: JSON.stringify({ candidates: [reply(0), reply(1)] }), usage },
      supported(1),
    ]);
    const saved = byPlace(await generate(2));
    // One writing and one check of what was written.
    expect(generateText).toHaveBeenCalledTimes(2);
    const { prompt } = generateText.mock.calls[0][0];
    expect(prompt).toMatch(/### PLACE [01]: DRAWN BY THE ENGINE/);
    expect(prompt).toMatch(/### PLACE [01]: جبل فوجي/);
    expect(prompt).not.toContain('تايلاند');
    expect(
      saved
        .get(placeEntityId('ready-country'))!
        .mechanicPayload.clues.map(({ ar }) => ar),
    ).toEqual(READY_COUNTRY.clues!.map(({ text }) => text));
    expect(
      saved.get(placeEntityId('a'))!.mechanicPayload.clues.map(({ ar }) => ar),
    ).toEqual(reply(0).clues.map(({ text }) => text));
  });
});

describe('a clue that says what it may not', () => {
  const problemsOf = (updateOne: jest.Mock) =>
    (
      updateOne.mock.calls[0] as [
        unknown,
        {
          $set: {
            authoring: { travelCallPlace: { problems: { code: string }[] } };
          };
        },
      ]
    )[1].$set.authoring.travelCallPlace.problems;
  const clueSaying = (word: string) => {
    const clues = reply(0).clues.map((clue) => ({ ...clue }));
    clues[2].text = `تحت ${word} بحيرة هادية`;
    return reply(0, { clues });
  };

  it.each([
    ['the place', 'جبل فوجي'],
    ['its telling word alone', 'فوجي'],
    ['its city, which the model left out', 'أوساكا'],
    ['its country', 'اليابان'],
    ['a giveaway', 'السوشي'],
  ])('is written again, and dropped if it still says %s', async (_n, word) => {
    const { generate, generateText, updateOne } = setup([
      { text: JSON.stringify({ candidates: [clueSaying(word)] }), usage },
      { text: JSON.stringify({ candidates: [clueSaying(word)] }), usage },
    ]);
    await generate(1, {
      existingEntityIds: [placeEntityId('b'), placeEntityId('c')],
    });
    expect(problemsOf(updateOne).map(({ code }) => code)).toEqual([
      'TRAVEL_CALL_CLUE_SAYS_FORBIDDEN',
    ]);
    // Written, then rewritten; no source check is paid for either.
    expect(generateText).toHaveBeenCalledTimes(2);
    expect(generateText.mock.calls[1][0].prompt).toContain('clue 3');
  });

  it('is accepted once the rewrite no longer says it', async () => {
    const { generate, updateOne } = setup([
      { text: JSON.stringify({ candidates: [clueSaying('فوجي')] }), usage },
      { text: JSON.stringify({ candidates: [reply(0)] }), usage },
      supported(1),
    ]);
    await generate(1, {
      existingEntityIds: [placeEntityId('b'), placeEntityId('c')],
    });
    expect(problemsOf(updateOne)).toEqual([]);
  });
});

describe('the screen', () => {
  const blockingOf = (
    candidate: Record<string, unknown>,
    replies: unknown[] = [supported(1)],
  ) =>
    blockingAfter([
      { text: JSON.stringify({ candidates: [candidate] }), usage },
      ...replies,
    ]);
  const blockingAfter = async (replies: unknown[]) => {
    const { generate, updateOne } = setup(replies);
    await generate(1);
    const saved = (
      updateOne.mock.calls[0][1] as {
        $set: {
          draft: Record<string, unknown>;
          authoring: Record<string, unknown>;
        };
      }
    ).$set;
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    screen.beginBatch();
    const result = screen.screen(saved.draft, saved.authoring, {
      mechanicKey: 'travel-call',
      scopeKey: SCOPE,
      worldKey: 'world',
    });
    return result.findings
      .filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);
  };

  it('passes a checked place that has no photo yet', async () => {
    expect(await blockingOf(reply(0))).toEqual([]);
  });

  it('blocks a place that failed its checks twice, by the reason', async () => {
    const bad = reply(0, {
      clues: [
        ...reply(0).clues.slice(0, 2),
        { text: 'أطول جبل في آسيا', quote: 'The tallest mountain in Asia' },
      ],
    });
    expect(
      await blockingOf(bad, [
        { text: JSON.stringify({ candidates: [bad] }), usage },
      ]),
    ).toEqual(['TRAVEL_CALL_CLUE_QUOTE_MISSING']);
  });

  it('passes a ready country, and blocks one that breaks a rule', async () => {
    listPlaces([READY_COUNTRY]);
    expect(await blockingAfter([])).toEqual([]);
    listPlaces([{ ...READY_COUNTRY, clues: READY_COUNTRY.clues!.slice(0, 2) }]);
    expect(await blockingAfter([])).toEqual(['TRAVEL_CALL_CLUE_COUNT_INVALID']);
  });

  it('blocks a place nobody wrote a checked record for', () => {
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    screen.beginBatch();
    const codes = screen
      .screen(
        {
          prompt: { ar: 'وين هذا المكان؟' },
          answerPayload: { mode: 'travel_call' },
        },
        {},
        { mechanicKey: 'travel-call' },
      )
      .findings.map((finding) => finding.code);
    expect(codes).toContain('TRAVEL_CALL_PLACE_UNCHECKED');
  });
});

describe('the same place is one question', () => {
  const item = (nameAr: string, clue: string, scopeKey = SCOPE) => ({
    scopeKey,
    worldKey: 'world',
    prompt: { ar: 'وين هذا المكان؟' },
    answerPayload: { mode: 'travel_call' },
    mechanicPayload: { placeName: { ar: nameAr }, clues: [{ ar: clue }] },
    metadata: {},
  });
  const compare = (a: unknown, b: unknown) => {
    const [left, right] = [a, b].map((entry) =>
      extractContentIdentity(entry as never),
    );
    return applyDuplicateRule(
      'travel-call',
      left,
      right,
      compareContentIdentities(left, right),
    ).result;
  };

  it('whatever its clues say, and never another place', () => {
    expect(compare(item('جبل فوجي', 'أ'), item('جبل فوجى', 'ب'))).toBe(
      'DUPLICATE',
    );
    expect(compare(item('جبل فوجي', 'أ'), item('معبد', 'أ'))).toBe('DISTINCT');
  });

  it('is told to the avoid list by its name, not its shared question', () => {
    expect(avoidLineOf('travel-call', item('جبل فوجي', 'أ'))).toBe('جبل فوجي');
  });
});

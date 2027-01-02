import { ConfigService } from '@nestjs/config';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import {
  generatorAnswerModeFor,
  promptVersionFor,
} from '../domain/generation-specification';
import { TOY_STORY, TOY_STORY_CLUES } from '../domain/laqatha-film.fixture';
import { filmEntityId, laqathaFilmsPath } from '../domain/laqatha-films';
import { dropReasonOf } from '../domain/replacement-rounds';
import type { ResolvedAuthoringContext } from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import {
  LaqathaFilmService,
  type LaqathaFilmStamp,
} from './laqatha-film.service';

/**
 * «القطها» from the engine, end to end without a database or a paid call: the
 * Scope's list → the writer → the two checks → the stored candidate → the
 * screen.
 */

const SCOPE = 'disney-pixar';
const TITLES: Record<string, string> = { a: 'Alpha', b: 'Bravo', c: 'Charlie' };
const film = (key: string) => ({
  ...TOY_STORY,
  key,
  titleEn: TITLES[key],
  titleAr: `فيلم ${TITLES[key]}`,
  accepted: [],
  series: undefined,
});
const usage = { promptTokens: 1, completionTokens: 1 };
const says = (value: unknown) => ({ text: JSON.stringify(value), usage });
const reply = (slotIndex: number, clues = TOY_STORY_CLUES) => ({
  slotIndex,
  clues: clues.map((text, index) => ({ scene: index + 1, text })),
});
const sourced = (films: number, added: Record<number, unknown[]> = {}) =>
  says({
    clues: Array.from({ length: films * 5 }, (_, index) => ({
      index: index + 1,
      added: added[index + 1] ?? [],
    })),
  });
const guessed = (...rows: Record<string, unknown>[]) =>
  says({
    questions: rows.map((row, index) => ({
      index: index + 1,
      afterClue4: row.afterClue5,
      alsoFits: [],
      outOfOrder: [],
      unclear: [],
      ...row,
    })),
  });

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'laqatha-gen-'));
  const file = join(root, laqathaFilmsPath(SCOPE));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ films: ['a', 'b', 'c'].map(film) }));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const context = {
  mechanicKey: 'laqatha',
  worldKey: 'movies',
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
  const updateOne = jest.fn(() => ({ exec: async () => ({}) }));
  const service = new LaqathaFilmService(
    config,
    budget as never,
    { generateText } as never,
  );
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    budget as never,
    config,
    { generateText } as never,
    ...([...Array.from({ length: 13 }), service] as never[]),
  );
  const generate = async (
    count: number,
    over: Record<string, unknown> = {},
  ) => {
    const saved = await generator.generate({
      jobId: 'film-job',
      leaseEpoch: 1,
      attempt: 1,
      context,
      count,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'movies',
          scopeKey: SCOPE,
          mechanicKey: 'laqatha',
          count,
        } as never),
        slots: Array.from({ length: count }, (_, slotIndex) => ({
          slotIndex,
          familyKey: 'five-clue-movie-ladder',
          familyNameAr: 'خمسة أدلة على الفيلم',
          mode: 'exploitation',
          difficulty: 'medium',
          cognitiveTask: 'recognition',
          creativeAngle: '',
        })),
      } as never,
      ...over,
    });
    return (
      saved as unknown as Array<{
        draft: {
          prompt: { ar: string };
          answerPayload: { mode: string; acceptedAnswers: string[] };
          mechanicPayload: { clues: { text: { ar: string } }[] };
          metadata: { entityId: string };
        };
        authoring: { laqathaFilm: LaqathaFilmStamp };
      }>
    ).map((entry, index) => ({
      ...entry,
      authoring: (
        updateOne.mock.calls as unknown as Array<
          [unknown, { $setOnInsert?: any; $set?: any }]
        >
      ).map(([, update]) => ({ ...update.$setOnInsert, ...update.$set }))[index]
        .authoring as { laqathaFilm: LaqathaFilmStamp },
    }));
  };
  return { service, generator, generate, generateText, budget };
}

/** One film is left, so the spec knows which the batch draws. */
const onlyA = { existingEntityIds: [filmEntityId('b'), filmEntityId('c')] };

const screen = (candidate: { draft: unknown; authoring: unknown }) =>
  new DeterministicScreenService({ get: () => undefined } as never).screen(
    candidate.draft as Record<string, unknown>,
    candidate.authoring as Record<string, unknown>,
    { mechanicKey: 'laqatha' } as never,
  );

describe('laqatha is generatable', () => {
  it('is matched by text, with its own prompt revision', () => {
    expect(generatorAnswerModeFor('laqatha')).toBe('match');
    expect(promptVersionFor('laqatha')).toBe('laqatha-v1');
  });
});

describe('a batch of films', () => {
  it('stores each film with the answers of the list and the clues of the model', async () => {
    const { generate, generateText } = setup([
      says({ candidates: [reply(1), reply(0)] }),
      sourced(2),
      // Whichever was drawn first: both guesses are checked below.
      guessed({ afterClue5: 'Alpha' }, { afterClue5: 'Alpha' }),
      says({ candidates: [] }),
    ]);
    const saved = await generate(2, { existingEntityIds: [filmEntityId('c')] });
    expect(saved.map(({ draft }) => draft.metadata.entityId).sort()).toEqual([
      filmEntityId('a'),
      filmEntityId('b'),
    ]);
    for (const { draft } of saved) {
      expect(draft.prompt.ar).toBe('خمّن الفيلم من الأدلة الخمسة');
      expect(draft.answerPayload.mode).toBe('match');
      expect(draft.mechanicPayload.clues.map(({ text }) => text.ar)).toEqual(
        TOY_STORY_CLUES,
      );
    }
    // The blind player said «Alpha» for both, so only that film passes.
    const passed = saved.filter((entry) => screen(entry).passed);
    expect(passed.map(({ draft }) => draft.metadata.entityId)).toEqual([
      filmEntityId('a'),
    ]);

    const { prompt, responseSchema } = generateText.mock.calls[0][0];
    expect(prompt).toContain('## «القطها» — WHAT YOU WRITE');
    expect(prompt).toContain('1. [level 1] A birthday party frightens');
    expect(prompt).not.toContain('الكومبو');
    expect(responseSchema.properties.candidates.items.required).toEqual(
      expect.arrayContaining(['slotIndex', 'clues']),
    );
  });

  it('never tells the blind player the film', async () => {
    const { generate, generateText } = setup([
      says({ candidates: [reply(0)] }),
      sourced(1),
      guessed({ afterClue5: 'Alpha' }),
    ]);
    const [saved] = await generate(1, onlyA);
    const asked = generateText.mock.calls.map(
      ([call]) => call as { prompt: string; model: string },
    );
    expect(asked.map(({ model }) => model)).toEqual([
      'writer',
      'reader',
      'reader',
    ]);
    expect(asked[1].prompt).toContain('CLUE 1 (Alpha)');
    expect(asked[2].prompt).toContain(TOY_STORY_CLUES[0]);
    expect(asked[2].prompt).not.toContain('Alpha');
    expect(screen(saved)).toMatchObject({ passed: true });
  });

  it('refuses before any spend when the list has no unused film left', async () => {
    const { generate, generateText, budget } = setup([]);
    await expect(generate(2, onlyA)).rejects.toThrow(/LAQATHA_FILMS_EXHAUSTED/);
    expect(generateText).not.toHaveBeenCalled();
    expect(budget.reserve).not.toHaveBeenCalled();
  });

  it('refuses a batch when the films service is not bound', async () => {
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
    ).rejects.toThrow(/LAQATHA_NOT_CONFIGURED/);
  });
});

describe('the films of a batch', () => {
  it('come from different series, the replacement too', () => {
    const shared = { a: 'Saga', b: 'Saga', c: 'Other' } as const;
    writeFileSync(
      join(root, laqathaFilmsPath(SCOPE)),
      JSON.stringify({
        films: (['a', 'b', 'c'] as const).map((key) => ({
          ...film(key),
          giveaways: [shared[key]],
        })),
      }),
    );
    const { service: films } = setup([]);
    // Any seed: the draw order alone would pair the two in some of these.
    for (const seed of ['1', '2', '3', '4', '5', '6', '7', '8']) {
      expect(
        films
          .planBatch({ seed, scopeKey: SCOPE, count: 2 })
          .map(({ key }) => key),
      ).toContain('c');
      expect(
        films
          .planBatch({
            seed,
            scopeKey: SCOPE,
            count: 1,
            usedEntityIds: [filmEntityId('a')],
            batchEntityIds: [filmEntityId('a')],
          })
          .map(({ key }) => key),
      ).toEqual(['c']);
    }
  });
});

describe('what the checks find', () => {
  const better = ['هدية تخوّف الكل', ...TOY_STORY_CLUES.slice(1)];

  it('writes a clue its scene does not support again, once', async () => {
    const { generate, generateText } = setup([
      says({ candidates: [reply(0)] }),
      sourced(1, { 1: [{ detail: 'في المطار', kind: 'place' }] }),
      guessed({ afterClue5: 'Alpha' }),
      says({ candidates: [reply(0, better)] }),
      sourced(1),
      guessed({ afterClue5: 'Alpha' }),
    ]);
    const [saved] = await generate(1, onlyA);
    expect(generateText).toHaveBeenCalledTimes(6);
    expect(generateText.mock.calls[3][0].prompt).toContain('«في المطار»');
    expect(saved.draft.mechanicPayload.clues[0].text.ar).toBe(better[0]);
    expect(screen(saved).passed).toBe(true);
  });

  it('refuses a question that is still wrong after that', async () => {
    const wrong = sourced(1, { 2: [{ detail: 'خمسة', kind: 'number' }] });
    const { generate, service } = setup([
      says({ candidates: [reply(0)] }),
      wrong,
      guessed({ afterClue5: 'Alpha' }),
      says({ candidates: [reply(0)] }),
      wrong,
      guessed({ afterClue5: 'Alpha' }),
    ]);
    const [saved] = await generate(1, onlyA);
    const result = screen(saved);
    expect(result.passed).toBe(false);
    expect(result.findings.map(({ code }) => code)).toContain(
      'LAQATHA_CLUE_NOT_IN_SOURCE',
    );
    expect(service.verify(saved)?.state).toBe('UNSUPPORTED');
  });

  it('pays for no check of a question the code already refuses', async () => {
    const { generate, generateText } = setup([
      says({
        candidates: [reply(0, ['Alpha يضيع', ...TOY_STORY_CLUES.slice(1)])],
      }),
      says({ candidates: [reply(0)] }),
      sourced(1),
      guessed({ afterClue5: 'Alpha' }),
    ]);
    const [saved] = await generate(1, onlyA);
    expect(generateText.mock.calls[1][0].prompt).toContain(
      'clue 1 says «Alpha»',
    );
    expect(screen(saved).passed).toBe(true);
  });

  it('keeps a question with a weakness when its rewrite is worse', async () => {
    const { generate } = setup([
      says({ candidates: [reply(0)] }),
      sourced(1),
      guessed({ afterClue5: 'Alpha', outOfOrder: [1] }),
      says({ candidates: [reply(0, better)] }),
      sourced(1),
      guessed({ afterClue5: 'Bravo' }),
    ]);
    const [saved] = await generate(1, onlyA);
    expect(saved.draft.mechanicPayload.clues[0].text.ar).toBe(
      TOY_STORY_CLUES[0],
    );
    const { passed, findings } = screen(saved);
    expect(passed).toBe(true);
    // The reviewer is told.
    expect(findings).toContainEqual(
      expect.objectContaining({ code: 'LAQATHA_ORDER', severity: 'warning' }),
    );
  });

  it('gives a check room to think about every film of the batch', async () => {
    const limits = async (count: number, existingEntityIds: string[]) => {
      const { generate, generateText, budget } = setup([
        says({
          candidates: Array.from({ length: count }, (_, index) => reply(index)),
        }),
      ]);
      // Neither check answers: what they were sent is all this reads.
      generateText.mockResolvedValue({ text: 'not json', usage });
      await generate(count, { existingEntityIds });
      const sent = generateText.mock.calls
        .map(([call]) => call)
        .filter(({ model }) => model === 'reader');
      const held = (
        budget.reserve.mock.calls as unknown as Array<
          [{ model: string; expected: { maxOutputTokens: number } }]
        >
      )
        .map(([call]) => call)
        .filter(({ model }) => model === 'reader');
      expect(sent).toHaveLength(2);
      expect(held.map(({ expected }) => expected.maxOutputTokens)).toEqual(
        sent.map(({ maxOutputTokens }) => maxOutputTokens),
      );
      return sent[0].maxOutputTokens as number;
    };
    // Job 6b395592c5a639725372ced6: 3000 ran out on the ten clues of two films.
    const two = await limits(2, [filmEntityId('c')]);
    expect(two).toBeGreaterThanOrEqual(12_000);
    expect(await limits(3, [])).toBeGreaterThan(two);
  });

  it('blames the service, not the film, when a check never answers', async () => {
    const { generate, generateText } = setup([
      says({ candidates: [reply(0)] }),
      sourced(1),
      { text: 'not json', usage },
    ]);
    const [saved] = await generate(1, onlyA);
    expect(generateText).toHaveBeenCalledTimes(3);
    const { passed, findings } = screen(saved);
    expect(passed).toBe(false);
    expect(dropReasonOf({ findings })).toBe('service_down');
  });
});

describe('the fact check', () => {
  it('gives every clue the page and the words behind it', async () => {
    const { generate, service } = setup([
      says({ candidates: [reply(0)] }),
      sourced(1),
      guessed({ afterClue5: 'Alpha' }),
    ]);
    const [saved] = await generate(1, onlyA);
    const result = service.verify(saved)!;
    expect(result.state).toBe('SUPPORTED');
    expect(result.claims).toHaveLength(6);
    expect(result.claims[1]).toMatchObject({
      claim: TOY_STORY_CLUES[0],
      evidence: [
        { url: TOY_STORY.scenes[0].source, excerpt: TOY_STORY.scenes[0].quote },
      ],
    });
    // A clue changed since is not the one that was checked.
    saved.draft.mechanicPayload.clues[0].text.ar = 'شي ثاني';
    expect(service.verify(saved)?.state).toBe('UNSUPPORTED');
  });

  it('leaves every other question to its own check', () => {
    expect(setup([]).service.verify({ draft: {}, authoring: {} })).toBeNull();
  });
});

describe('the screen', () => {
  it('refuses a film nobody checked', () => {
    const { passed, findings } = screen({
      draft: {
        prompt: { ar: 'خمّن الفيلم' },
        answerPayload: { mode: 'match', acceptedAnswers: ['Alpha'] },
      },
      authoring: {},
    });
    expect(passed).toBe(false);
    expect(findings.map(({ code }) => code)).toContain(
      'LAQATHA_FILM_UNCHECKED',
    );
  });
});

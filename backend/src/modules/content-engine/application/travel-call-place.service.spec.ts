import { ConfigService } from '@nestjs/config';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import {
  placeEntityId,
  travelCallPlacesPath,
} from '../domain/travel-call-places';
import type { WikipediaArticleReader } from '../infrastructure/wikipedia-article.reader';
import { TravelCallPlaceService } from './travel-call-place.service';

const SCOPE = 'east-asia';
const place = (key: string) => ({
  key,
  nameAr: `مكان ${key}`,
  nameEn: `Place ${key}`,
  telling: [`كلمة ${key}`],
  countryAr: 'اليابان',
  countryIso3: 'JPN',
  lat: 35,
  lng: 138,
  positionSource: `https://www.wikidata.org/wiki/${key}`,
  article: `https://en.wikipedia.org/wiki/${key}`,
});
const TEXT =
  'People climb it at night to see the sunrise. The top is white with snow for five months. A lake lies at its foot.';
const goodReply = {
  placeForms: ['فوجي'],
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
};
const badReply = {
  ...goodReply,
  clues: [
    goodReply.clues[0],
    goodReply.clues[1],
    { text: 'أطول جبل في آسيا', quote: 'The tallest mountain in Asia' },
  ],
};
const usage = { promptTokens: 1, completionTokens: 1 };
const supportAll = (n = 3) => ({
  text: JSON.stringify({
    clues: Array.from({ length: n }, (_, i) => ({
      index: i + 1,
      added: [],
    })),
  }),
  usage,
});

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'travel-call-'));
  const file = join(root, travelCallPlacesPath(SCOPE));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ places: ['a', 'b', 'c'].map(place) }));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function setup(replies: Array<unknown> = [], read = jest.fn()) {
  if (!read.getMockImplementation())
    read.mockImplementation(async (url: string) => ({ url, text: TEXT }));
  const generateText = jest.fn();
  for (const reply of replies)
    if (reply instanceof Error) generateText.mockRejectedValueOnce(reply);
    else generateText.mockResolvedValueOnce(reply);
  const budget = {
    reserve: jest.fn(async () => undefined),
    settle: jest.fn(async () => undefined),
  };
  const service = new TravelCallPlaceService(
    {
      get: (key: string) =>
        ({
          ENGINE_AUTHORING_ROOT: root,
          ENGINE_FACT_ASSESSMENT_MODEL: 'reader',
        })[key],
    } as unknown as ConfigService,
    { read } as unknown as WikipediaArticleReader,
    budget as never,
    { generateText } as never,
  );
  return { service, generateText, budget, read };
}
const plan = (
  service: TravelCallPlaceService,
  count = 1,
  used: string[] = [],
) =>
  service.planBatch({ seed: 's', scopeKey: SCOPE, count, usedEntityIds: used });
const writer = {
  model: 'writer',
  provider: 'fake',
  maxOutputTokens: (count: number) => count * 800,
};

describe('planning a batch of places', () => {
  it('gives every slot its own place and article', async () => {
    const { service } = setup();
    const plans = await plan(service, 3);
    expect(new Set(plans.map((entry) => entry.record.key)).size).toBe(3);
    expect(plans[0].article.text).toBe(TEXT);
  });

  it('refuses by name, before anything is fetched, when the list is spent', async () => {
    const { service, read } = setup();
    await expect(plan(service, 3, [placeEntityId('a')])).rejects.toMatchObject({
      code: 'TRAVEL_CALL_PLACES_EXHAUSTED',
    });
    await expect(
      service.planBatch({ seed: 's', scopeKey: 'africa', count: 1 }),
    ).rejects.toMatchObject({ code: 'TRAVEL_CALL_PLACES_EXHAUSTED' });
    expect(read).not.toHaveBeenCalled();
  });

  it('leaves a place that failed in an earlier batch for last', async () => {
    const { service } = setup();
    const plans = await service.planBatch({
      seed: 's',
      scopeKey: SCOPE,
      count: 3,
      triedEntityIds: [placeEntityId('b')],
    });
    expect(plans[2].record.key).toBe('b');
  });

  it('moves on to another place when an article cannot be read', async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce(null)
      .mockImplementation(async (url: string) => ({ url, text: TEXT }));
    const { service } = setup([], read);
    expect(await plan(service, 2)).toHaveLength(2);
    const down = setup([], jest.fn().mockResolvedValue(null));
    await expect(plan(down.service, 1)).rejects.toMatchObject({
      code: 'TRAVEL_CALL_ARTICLE_UNAVAILABLE',
    });
  });
});

describe('writing the places', () => {
  const write = async (context: ReturnType<typeof setup>, raws: unknown[]) =>
    context.service.write({
      jobId: 'job',
      reservationKey: 'job:generation:1',
      writer,
      scopeKey: SCOPE,
      plans: await plan(context.service, raws.length),
      raws,
    });

  it('stores a checked place with its photo request and its proof', async () => {
    const context = setup([supportAll()]);
    const [built] = await write(context, [goodReply]);
    const { record } = (await plan(context.service))[0];
    expect(built.draft).toMatchObject({
      answerPayload: { mode: 'travel_call' },
      metadata: { entityId: placeEntityId(record.key), subject: record.nameAr },
      mechanicPayload: { variant: 'travel-call', mapKey: SCOPE },
    });
    expect(built.authoring.travelCallPlace.problems).toEqual([]);
    expect(built.authoring.mediaIntent).toMatchObject({
      subject: record.nameEn,
      kind: 'place',
      placePhoto: true,
    });
    // The words are read for in the picture as answers are: a volcano is
    // what the photo shows, and only its written name gives it away.
    expect(built.authoring.mediaIntent.mustNotShow).toEqual([]);
    expect(context.generateText).toHaveBeenCalledTimes(1);
    expect(context.generateText.mock.calls[0][0].model).toBe('reader');
  });

  it('writes a failing place again once, told why, and keeps the good one', async () => {
    const context = setup([
      supportAll(),
      { text: JSON.stringify({ candidates: [goodReply] }), usage },
      supportAll(),
    ]);
    const built = await write(context, [badReply, goodReply]);
    expect(
      built.map((entry) => entry.authoring.travelCallPlace.problems),
    ).toEqual([[], []]);
    const rewrite = context.generateText.mock.calls[1][0];
    expect(rewrite.model).toBe('writer');
    expect(rewrite.prompt).toContain('TRAVEL_CALL_CLUE_QUOTE_MISSING');
    expect(rewrite.prompt).toContain('أطول جبل في آسيا');
    expect(rewrite.maxOutputTokens).toBe(800);
  });

  it('gives the second writing the time a batch gets, and a source check two minutes', async () => {
    const context = setup([
      supportAll(),
      { text: JSON.stringify({ candidates: [goodReply] }), usage },
      supportAll(),
    ]);
    await write(context, [badReply, goodReply]);
    expect(
      context.generateText.mock.calls.map(([call]) => [
        call.model,
        call.timeoutMs,
      ]),
    ).toEqual([
      ['reader', 120_000],
      ['writer', 280_000],
      ['reader', 120_000],
    ]);
  });

  it('keeps the reason on a place that fails twice', async () => {
    const context = setup([
      { text: JSON.stringify({ candidates: [badReply] }), usage },
    ]);
    const [built] = await write(context, [badReply]);
    expect(built.authoring.travelCallPlace.problems.map((p) => p.code)).toEqual(
      ['TRAVEL_CALL_CLUE_QUOTE_MISSING'],
    );
    expect(context.generateText).toHaveBeenCalledTimes(1);
  });

  it('rewrites a clue whose quote does not say what the clue says', async () => {
    const unsupported = {
      text: JSON.stringify({
        clues: [1, 2, 3].map((index) => ({
          index,
          added:
            index === 2 ? [{ detail: 'nine, not five', kind: 'number' }] : [],
        })),
      }),
      usage,
    };
    const context = setup([
      unsupported,
      { text: JSON.stringify({ candidates: [goodReply] }), usage },
      unsupported,
    ]);
    const [built] = await write(context, [goodReply]);
    // Told which words to take out, not only that it failed.
    expect(context.generateText.mock.calls[1][0].prompt).toContain(
      'clue 2: take out «nine, not five» (number)',
    );
    expect(built.authoring.travelCallPlace.problems).toEqual([
      expect.objectContaining({ code: 'TRAVEL_CALL_CLUE_NOT_IN_SOURCE' }),
    ]);
  });

  it('pays for no rewrite when all a clue adds is ordinary description', async () => {
    const context = setup([
      {
        text: JSON.stringify({
          clues: [1, 2, 3].map((index) => ({
            index,
            added: [
              { detail: 'people take photos', kind: 'scene' },
              { detail: 'it is tall', kind: 'follows' },
            ],
          })),
        }),
        usage,
      },
    ]);
    const [built] = await write(context, [goodReply]);
    expect(built.authoring.travelCallPlace.problems).toEqual([]);
    expect(context.generateText).toHaveBeenCalledTimes(1);
  });

  it('never passes a clue nobody could check, and does not pay to rewrite it', async () => {
    for (const failure of [
      new Error('down'),
      { text: 'not json', usage },
      { text: '{"clues":[]}', usage },
      { text: '{"clues":[{"index":1},{"index":2},{"index":3}]}', usage },
    ]) {
      const context = setup([failure]);
      const [built] = await write(context, [goodReply]);
      expect(
        built.authoring.travelCallPlace.problems.map((p) => p.code),
      ).toEqual(['TRAVEL_CALL_SOURCE_CHECK_FAILED']);
      expect(context.generateText).toHaveBeenCalledTimes(1);
      expect(context.budget.settle).toHaveBeenCalledTimes(1);
    }
  });

  it('settles the facts from its own record, never a web search', async () => {
    const context = setup([supportAll()]);
    const [built] = await write(context, [goodReply]);
    const row = { draft: built.draft, authoring: built.authoring };
    const verdict = context.service.verify(row)!;
    expect(verdict.state).toBe('SUPPORTED');
    expect(verdict.claims).toHaveLength(4);
    expect(verdict.claims[0].evidence[0].url).toContain('wikidata.org');

    const moved = structuredClone(row);
    (moved.draft.mechanicPayload as { lat: number }).lat = 1;
    expect(context.service.verify(moved)!.state).toBe('CONTRADICTED');
    const reworded = structuredClone(row);
    (
      reworded.draft.mechanicPayload as { clues: { ar: string }[] }
    ).clues[0].ar = 'شي ثاني';
    expect(context.service.verify(reworded)!.state).toBe('UNSUPPORTED');
    expect(context.service.verify({ draft: {}, authoring: {} })).toBeNull();
  });
});

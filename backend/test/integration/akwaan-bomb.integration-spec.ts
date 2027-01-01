import { randomUUID } from 'crypto';
import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import { BombClock } from '../../src/modules/akwaan-bomb/application/bomb-clock';
import { BombSweeper } from '../../src/modules/akwaan-bomb/application/bomb-sweeper';
import { BombSwitch } from '../../src/modules/akwaan-bomb/application/bomb-switch';
import { BombTally } from '../../src/modules/akwaan-bomb/application/bomb-tally';
import { BOMB_DECK } from '../../src/modules/akwaan-bomb/domain/bomb-deck';
import type { BombQuestion } from '../../src/modules/akwaan-bomb/domain/bomb-question';
import { createIntegrationTestApp } from '../helpers/test-app';
import {
  connectTestDatabase,
  isolatedTestDatabaseUri,
  resetTestDatabase,
} from '../helpers/test-database';
import {
  fixtureCredentials,
  seedIntegrationFixtures,
} from '../fixtures/integration.fixture';
import { loginForToken } from '../helpers/auth-helper';

const SUITE = 'akwaan_bomb';
const RIGHT = 'صحيح';
/** Three topics, and every question of it knows its own in `imageUrl`. */
const DECK: BombQuestion[] = (
  ['anime', 'ball', 'games/fifa/rating', 'games/cod/map'] as const
).flatMap((kind) =>
  [1, 2, 3].map((n) => ({
    id: `${kind}-${n}`,
    kind,
    prompt: `سؤال ${kind} ${n}`,
    options: [RIGHT, 'غلط', 'خطأ', 'لا'],
    picture: `https://media.test/${kind}/${n}.webp`,
    // Every question hides something but the anime ones.
    ...(kind === 'anime'
      ? {}
      : { reveal: `https://media.test/${kind}/${n}-whole.webp` }),
    source: 'the-source',
  })),
);
/** The whole picture of what a question showed. */
const wholeOf = ({ imageUrl }: Question) =>
  imageUrl!.includes('/anime/')
    ? null
    : imageUrl!.replace('.webp', '-whole.webp');
const topic = ({ imageUrl }: Question) => imageUrl!.split('/')[3];
const COLLECTIONS = [
  'bomb_bombs',
  'bomb_turns',
  'bomb_phones',
  'bomb_days',
  'bomb_state',
];

interface Thrower {
  kind: string;
  name: string | null;
  region: string | null;
}
interface Offer {
  offerId: string;
  count: number;
  from: Thrower;
  linkState: string;
}
interface Question {
  prompt: string;
  options: { id: string; text: string }[];
  imageUrl: string | null;
}
interface Turn {
  turnId: string;
  count: number;
  skipsLeft: number;
  question: Question;
}
type Skipped = Turn & { skippedRevealUrl: string | null };
interface Verdict {
  outcome: string;
  correctOptionId: string;
  revealUrl: string | null;
  count: number;
  lockedUntil: null;
  regionPlace: { key: string; place: number; moved: string } | null;
}
interface ThrowState {
  throwId: string;
  to: string;
  state: string;
  target: { name: string | null; region: string | null } | null;
  hops: { region: string | null }[];
  bomb: { count: number; blewUp: boolean };
  canName: boolean;
}
interface Me {
  lockedUntil: null;
  region: string | null;
  regionFixed: boolean;
  openTurn:
    | (Turn & { stage: string; secondsLeft: number | null })
    | (Omit<Turn, 'question'> & {
        stage: string;
        question: null;
        secondsLeft: null;
      })
    | null;
  news: ThrowState[];
}
interface Board {
  postId: string | null;
  enabled: boolean;
  blewUpToday: number;
  longestToday: number;
  last: { name: string | null; thrower: Thrower } | null;
  regions: {
    key: string;
    place: number | null;
    rate: number;
    turns: number;
    blewUp: number;
    needed: number;
  }[];
  yesterdayWinner: string | null;
}

const NOBODY: Thrower = { kind: 'maqmaq', name: null, region: null };

describe('قنبلة أكوان over HTTP', () => {
  let app: INestApplication;
  let database: Connection;
  let admin: string;
  let user: string;
  let now: Date;
  const phone = () => randomUUID();
  const wait = (ms: number) => {
    now = new Date(now.getTime() + ms);
  };

  const send = async <T>(
    method: 'get' | 'post',
    path: string,
    phoneId: string,
    body?: object,
    status = 200,
  ) => {
    const asked = request(app.getHttpServer())
      [method](`/bomb/${path}`)
      .set('x-bomb-phone', phoneId);
    const response = await (body ? asked.send(body) : asked);
    expect({ status: response.status, body: response.body as unknown }).toEqual(
      { status, body: response.body },
    );
    return response.body as T;
  };
  /** The code of a refusal; every one of them carries one. */
  const refused = async (path: string, phoneId: string, body: object) => {
    const response = await request(app.getHttpServer())
      .post(`/bomb/${path}`)
      .set('x-bomb-phone', phoneId)
      .send(body);
    expect(response.status).toBeGreaterThanOrEqual(400);
    return (response.body as { code: string }).code;
  };
  const me = (id: string) => send<Me>('get', 'me', id);
  const board = (id = phone()) => send<Board>('get', 'board', id);
  const freshBoard = () => {
    app.get(BombTally).forget();
    return board();
  };
  const offer = (id: string, link?: string) =>
    send<Offer>('post', 'offers', id, link ? { link } : {});
  const take = (id: string, offerId: string, region: string | null = null) =>
    send<Turn>('post', 'turns', id, { offerId, region });
  const start = (id: string, turnId: string) =>
    send<{ seconds: number }>('post', `turns/${turnId}/start`, id, {});
  /** Offered, caught, and its clock running. */
  const hold = async (id: string, region: string | null = null) => {
    const turn = await take(id, (await offer(id)).offerId, region);
    await start(id, turn.turnId);
    return turn;
  };
  const answer = (id: string, turn: Turn, right = true) =>
    send<Verdict>('post', `turns/${turn.turnId}/answer`, id, {
      optionId: turn.question.options.find(
        ({ text }) => (text === RIGHT) === right,
      )!.id,
    });
  const skip = (id: string, { turnId, skipsLeft }: Turn) =>
    send<Skipped>('post', `turns/${turnId}/skip`, id, { skipsLeft });
  const play = async (
    id: string,
    right = true,
    region: string | null = null,
  ) => {
    const turn = await hold(id, region);
    return { turnId: turn.turnId, ...(await answer(id, turn, right)) };
  };
  const toss = (id: string, turnId: string, name?: string) =>
    send<{ throwId: string; link: string | null }>(
      'post',
      `turns/${turnId}/throw`,
      id,
      name ? { to: 'friend', name } : { to: 'stranger' },
    );
  const follow = (id: string, throwId: string) =>
    send<ThrowState>('get', `throws/${throwId}`, id);
  const rows = (name: string) =>
    database.db!.collection<{ _id: string } & Record<string, unknown>>(name);

  beforeAll(async () => {
    database = await connectTestDatabase(SUITE);
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri(SUITE) },
      configure: (builder) =>
        builder
          .overrideProvider(BombClock)
          .useValue({ now: () => now })
          .overrideProvider(BOMB_DECK)
          .useValue(DECK),
    });
    admin = await loginForToken(app, fixtureCredentials.admin);
    user = await loginForToken(app, fixtureCredentials.user);
    // Only the tests end turns, at the moment they choose.
    app.get(BombSweeper).onModuleDestroy();
  });

  beforeEach(async () => {
    // What the test before counted, written before it is wiped.
    await app.get(BombTally).flush();
    now = new Date('2027-01-05T12:00:00Z');
    await Promise.all(COLLECTIONS.map((name) => rows(name).deleteMany({})));
    app.get(BombTally).forget();
    await app.get(BombSwitch).set({ enabled: true });
  });

  afterAll(async () => {
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  it('starts switched off, and says so', async () => {
    await rows('bomb_state').deleteMany({});
    app.get(BombSwitch).forget();
    app.get(BombTally).forget();
    const id = phone();
    expect((await board()).enabled).toBe(false);
    expect(await refused('offers', id, {})).toBe('BOMB_OFF');
    expect(await refused('turns', id, { offerId: 'new-1', region: null })).toBe(
      'BOMB_OFF',
    );
    expect(await rows('bomb_bombs').countDocuments()).toBe(0);
  });

  it('has nothing to show before anybody has played', async () => {
    const empty = await board();
    expect(empty).toMatchObject({
      enabled: true,
      blewUpToday: 0,
      longestToday: 0,
      last: null,
      yesterdayWinner: null,
    });
    expect(empty.regions).toHaveLength(12);
    expect(await me(phone())).toEqual({
      lockedUntil: null,
      region: null,
      regionFixed: false,
      openTurn: null,
      news: [],
    });
  });

  it('asks for the phone’s own id', async () => {
    await request(app.getHttpServer()).get('/bomb/me').expect(400);
    await request(app.getHttpServer())
      .get('/bomb/me')
      .set('x-bomb-phone', '{"$gt":""}')
      .expect(400);
  });

  it('gives a new bomb from مقمق, and writes nothing until it is caught', async () => {
    expect(await offer(phone())).toEqual({
      offerId: expect.any(String) as string,
      count: 0,
      from: NOBODY,
      linkState: 'none',
    });
    expect(await rows('bomb_bombs').countDocuments()).toBe(0);
  });

  it('never sends the right answer before the player has answered', async () => {
    const id = phone();
    const given = await offer(id);
    const turn = await take(id, given.offerId);
    const started = await start(id, turn.turnId);
    expect(turn).toEqual({
      turnId: expect.any(String) as string,
      count: 0,
      skipsLeft: 2,
      question: {
        prompt: expect.any(String) as string,
        options: expect.any(Array) as unknown[],
        imageUrl: expect.stringContaining('https://media.test/') as string,
        // It says that something is hidden, and nothing of what.
        ...(wholeOf(turn.question) ? { partial: true } : {}),
      },
    });
    expect(started).toEqual({ seconds: 7 });
    // The ids are ours, so neither they nor «correct» may be there.
    const sent = JSON.stringify([given, turn, started, await me(id)]);
    expect(sent).not.toMatch(/correct|the-source|topic|whole|reveal/i);
    expect(turn.question.options.map((option) => Object.keys(option))).toEqual(
      Array(4).fill(['id', 'text']),
    );
    const { correctOptionId } = await answer(id, turn, false);
    expect(
      turn.question.options.find((option) => option.id === correctOptionId),
    ).toMatchObject({ text: RIGHT });
  });

  describe('a picture with something taken off it', () => {
    it.each([
      ['right', true],
      ['wrong', false],
    ])(
      'comes back whole with a %s answer, sent twice too',
      async (_, right) => {
        const id = phone();
        const turn = await hold(id);
        const verdict = await answer(id, turn, right);
        expect(verdict.revealUrl).toBe(wholeOf(turn.question));
        expect(await answer(id, turn, right)).toEqual(verdict);
      },
    );

    it('comes back whole when the time ran out', async () => {
      const id = phone();
      const turn = await hold(id);
      wait(60_000);
      expect(await answer(id, turn)).toMatchObject({
        outcome: 'blew-up',
        revealUrl: wholeOf(turn.question),
      });
    });

    it('comes back whole after a skip, and the next one stays hidden', async () => {
      const id = phone();
      let turn: Turn = await hold(id);
      for (let skips = 0; skips < 2; skips += 1) {
        const next = await skip(id, turn);
        const { skippedRevealUrl, ...rest } = next;
        expect(skippedRevealUrl).toBe(wholeOf(turn.question));
        expect(JSON.stringify(rest)).not.toMatch(/whole/);
        // A page opened again is told of neither.
        expect(JSON.stringify(await me(id))).not.toMatch(/whole/);
        // The reply was lost and it asks again.
        expect(await skip(id, turn)).toEqual(next);
        await start(id, turn.turnId);
        turn = next;
      }
    });

    it('is not told for one that was swapped, which was never asked', async () => {
      const id = phone();
      const turn = await take(id, (await offer(id)).offerId);
      const swapped = await send<Turn>(
        'post',
        `turns/${turn.turnId}/swap`,
        id,
        {
          skipsLeft: turn.skipsLeft,
        },
      );
      expect(JSON.stringify([swapped, await me(id)])).not.toMatch(
        /whole|reveal/i,
      );
    });
  });

  it('puts the right answer in every place', async () => {
    const places = new Set<string>();
    for (let i = 0; i < 90 && places.size < 4; i += 1) {
      const turn = await take(phone(), `new-${randomUUID()}`);
      places.add(turn.question.options.find(({ text }) => text === RIGHT)!.id);
    }
    expect(places.size).toBe(4);
  });

  it('asks nothing twice before all of its topic was seen', async () => {
    const id = phone();
    const asked: Question[] = [];
    for (let n = 0; n < 12; n += 1) {
      const { question } = await hold(id);
      asked.push(question);
      await me(id);
      wait(13_000);
    }
    for (const [name, size] of [
      ['anime', 3],
      ['ball', 3],
      ['games', 6],
    ] as const) {
      const own = asked.filter((question) => topic(question) === name);
      expect(new Set(own.slice(0, size).map(({ prompt }) => prompt)).size).toBe(
        Math.min(own.length, size),
      );
    }
  });

  it('lets one phone alone hold a bomb that many reach for', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower);
    await toss(thrower, turnId);
    const [{ _id: offerId }] = await rows('bomb_bombs').find().toArray();
    wait(1);
    const statuses = await Promise.all(
      Array.from({ length: 12 }, () =>
        request(app.getHttpServer())
          .post('/bomb/turns')
          .set('x-bomb-phone', phone())
          .send({ offerId, region: null })
          .then(({ status, body }) =>
            status === 200 ? 'mine' : (body as { code: string }).code,
          ),
      ),
    );
    expect(statuses.filter((status) => status === 'mine')).toHaveLength(1);
    expect(
      statuses.filter((status) => status === 'BOMB_OFFER_GONE'),
    ).toHaveLength(11);
    expect(
      await rows('bomb_turns').countDocuments({
        bombId: offerId,
        hop: { $gt: 1 },
      }),
    ).toBe(1);
  });

  it('gives one bomb to a phone that presses twice at once', async () => {
    const id = phone();
    const { offerId } = await offer(id);
    await Promise.all(
      [1, 2, 3].map(() =>
        request(app.getHttpServer())
          .post('/bomb/turns')
          .set('x-bomb-phone', id)
          .send({ offerId, region: null }),
      ),
    );
    expect(await rows('bomb_turns').countDocuments()).toBe(1);
    // And the same turn when the reply was lost.
    const turn = (await me(id)).openTurn!;
    expect((await take(id, offerId)).turnId).toBe(turn.turnId);
  });

  it('shows a waiting bomb to one phone, and to the next after a minute', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower, true, 'riyadh');
    await toss(thrower, turnId);
    wait(1000);
    const [first, second] = [phone(), phone()];
    const seen = await offer(first);
    expect(seen).toMatchObject({
      count: 1,
      from: { kind: 'stranger', name: null, region: 'riyadh' },
    });
    // The same phone keeps it on a second look; another does not get it.
    expect((await offer(first)).offerId).toBe(seen.offerId);
    expect((await offer(second)).from.kind).toBe('maqmaq');
    wait(61_000);
    expect((await offer(second)).offerId).toBe(seen.offerId);
    expect((await take(second, seen.offerId)).count).toBe(1);
    expect(
      await refused('turns', first, { offerId: seen.offerId, region: null }),
    ).toBe('BOMB_OFFER_GONE');
    expect((await hold(first)).count).toBe(0);
  });

  it('gives the oldest first, and never your own or one you passed', async () => {
    const [a, b, c] = [phone(), phone(), phone()];
    const old = await play(a);
    await toss(a, old.turnId);
    wait(1000);
    expect((await offer(a)).from.kind).toBe('maqmaq');
    const young = await take(b, `new-${randomUUID()}`);
    await answer(b, young);
    await toss(b, young.turnId);
    wait(1000);
    const [oldest] = await rows('bomb_bombs')
      .find()
      .sort({ since: 1 })
      .toArray();
    expect((await offer(c)).offerId).toBe(oldest._id);
    // a's bomb passes b, and must not come back to a.
    wait(61_000);
    const passed = await play(b);
    expect(passed.count).toBe(2);
    await toss(b, passed.turnId);
    await rows('bomb_bombs').deleteMany({ _id: { $ne: oldest._id } });
    wait(1000);
    expect((await offer(a)).from.kind).toBe('maqmaq');
  });

  describe('when it blows up', () => {
    it('gives that phone a new bomb straight away, with its own count', async () => {
      // Somebody else's bomb is waiting; the new one is still a new one.
      const thrower = phone();
      const thrown = await play(thrower);
      const loser = phone();
      const first = await hold(loser);
      await toss(thrower, thrown.turnId);
      wait(1000);
      expect(await answer(loser, first, false)).toMatchObject({
        outcome: 'blew-up',
        lockedUntil: null,
      });
      expect(await me(loser)).toMatchObject({
        lockedUntil: null,
        openTurn: null,
      });
      const next = await offer(loser);
      expect(next).toMatchObject({ count: 0, from: { kind: 'maqmaq' } });
      const second = await take(loser, next.offerId);
      await start(loser, second.turnId);
      expect(second.turnId).not.toBe(first.turnId);
      expect(second.question.prompt).not.toBe(first.question.prompt);
      const won = await answer(loser, second);
      expect(won).toMatchObject({ outcome: 'survived', count: 1 });
      await toss(loser, second.turnId);
      // Once: after it, the waiting one is for this phone as for any other.
      expect((await offer(loser)).from.kind).toBe('stranger');
      const over = await rows('bomb_bombs').find({ state: 'done' }).toArray();
      expect(over).toHaveLength(1);
    });

    it('still gives a friend’s bomb to a phone one just went off on', async () => {
      const friend = phone();
      const { turnId } = await play(friend);
      const { link } = await toss(friend, turnId, 'نوف');
      const loser = phone();
      await play(loser, false);
      expect(await offer(loser, link!)).toMatchObject({
        linkState: 'ok',
        from: { name: 'نوف' },
      });
    });

    it('lets in a phone that was locked earlier today', async () => {
      const id = phone();
      await play(id);
      // As the version before this one left it.
      await rows('bomb_phones').updateMany(
        {},
        {
          $set: { lockedDay: '2027-01-05' },
          $unset: { bombId: 1, busyUntil: 1 },
        },
      );
      expect((await me(id)).lockedUntil).toBeNull();
      expect((await play(id)).outcome).toBe('survived');
    });

    it('keeps the numbers and names right when it goes off twice in a day', async () => {
      const id = phone();
      const first = await play(id, false, 'hail');
      const second = await play(id, false, 'hail');
      expect(
        await send('post', `turns/${first.turnId}/name`, id, { name: 'سعد' }),
      ).toEqual({ name: 'سعد', shown: false });
      expect((await freshBoard()).last!.name).toBeNull();
      expect(
        await send('post', `turns/${second.turnId}/name`, id, { name: 'فهد' }),
      ).toEqual({ name: 'فهد', shown: true });
      const seen = await freshBoard();
      // «انفجرت اليوم على شخص واحد»: two explosions, one person.
      expect(seen.blewUpToday).toBe(1);
      expect(seen.last!.name).toBe('فهد');
      expect(seen.regions.find(({ key }) => key === 'hail')).toMatchObject({
        turns: 2,
        blewUp: 2,
      });
      await play(phone(), false);
      expect((await freshBoard()).blewUpToday).toBe(2);
      now = new Date('2027-01-05T21:00:00Z'); // 00:00
      await play(id, false);
      expect((await freshBoard()).blewUpToday).toBe(1);
    });

    it('catches one new bomb at a time when the last one ran out', async () => {
      const id = phone();
      const old = await hold(id);
      wait(13_000);
      const asked = await Promise.all(
        Array.from({ length: 4 }, () =>
          request(app.getHttpServer())
            .post('/bomb/turns')
            .set('x-bomb-phone', id)
            .send({ offerId: `new-${randomUUID()}`, region: null }),
        ),
      );
      await app.get(BombSweeper).sweep();
      const held = await rows('bomb_bombs').find({ state: 'held' }).toArray();
      expect(held).toHaveLength(1);
      expect(held[0].turnId).not.toBe(old.turnId);
      const given = asked.filter(({ status }) => status === 200);
      expect(given.length).toBeGreaterThan(0);
      expect((await me(id)).openTurn!.turnId).toBe(held[0].turnId);
    });

    it('takes another bomb after one that was gone, and the last ran out', async () => {
      const id = phone();
      await hold(id);
      wait(13_000);
      expect(
        await refused('turns', id, { offerId: randomUUID(), region: null }),
      ).toBe('BOMB_OFFER_GONE');
      await hold(id);
    });

    it('counts for the day the seven seconds ended in', async () => {
      now = new Date('2027-01-05T20:59:30Z');
      const id = phone();
      await hold(id);
      now = new Date('2027-01-05T21:10:00Z');
      await app.get(BombSweeper).sweep();
      expect((await freshBoard()).blewUpToday).toBe(0);
      expect(
        await rows('bomb_days').findOne({ _id: '2027-01-05' }),
      ).toMatchObject({ exploded: 1 });
      expect(await rows('bomb_turns').findOne({})).toMatchObject({
        result: 'late',
      });
    });

    it('counts a late answer as late, right or not', async () => {
      const id = phone();
      const turn = await hold(id);
      wait(12_500);
      expect((await answer(id, turn)).outcome).toBe('blew-up');
      const other = phone();
      const second = await hold(other);
      expect(
        await send<Verdict>('post', `turns/${second.turnId}/answer`, other, {
          optionId: null,
        }),
      ).toMatchObject({ outcome: 'blew-up' });
      expect(await rows('bomb_turns').distinct('result')).toEqual(['late']);
    });

    it('allows for a slow network', async () => {
      const id = phone();
      const turn = await hold(id);
      wait(10_000);
      expect((await answer(id, turn)).outcome).toBe('survived');
    });

    it('runs the clock from the start, once, and not from the catch', async () => {
      const id = phone();
      const turn = await take(id, (await offer(id)).offerId);
      wait(9_000);
      await start(id, turn.turnId);
      wait(6_000);
      // Sent again: it does not begin again.
      expect(await start(id, turn.turnId)).toEqual({ seconds: 7 });
      expect((await me(id)).openTurn).toMatchObject({
        stage: 'answering',
        secondsLeft: 1,
      });
      wait(6_500);
      expect((await answer(id, turn)).outcome).toBe('blew-up');
    });

    it('goes off when it was caught and never started', async () => {
      const id = phone();
      const turn = await take(id, (await offer(id)).offerId);
      expect((await me(id)).openTurn).toMatchObject({
        stage: 'caught',
        secondsLeft: null,
      });
      wait(31_000);
      expect(await refused(`turns/${turn.turnId}/start`, id, {})).toBe(
        'BOMB_TURN_OVER',
      );
      expect((await me(id)).openTurn).toBeNull();
      expect((await freshBoard()).blewUpToday).toBe(1);
    });

    it('ends the turn of a phone that left, and tells its thrower', async () => {
      const thrower = phone();
      const { turnId } = await play(thrower);
      await toss(thrower, turnId);
      wait(1000);
      const gone = phone();
      await hold(gone);
      wait(13_000);
      // Even before the sweeper has passed.
      expect((await me(gone)).openTurn).toBeNull();
      expect((await me(thrower)).news).toMatchObject([
        { throwId: turnId, state: 'blew-up', canName: true },
      ]);
    });

    it('answers once: sent twice, it says the first again', async () => {
      const id = phone();
      const turn = await hold(id, 'hail');
      const first = await answer(id, turn, false);
      expect(await answer(id, turn, true)).toEqual(first);
      expect((await freshBoard()).blewUpToday).toBe(1);
    });

    it('refuses an answer to somebody else’s question', async () => {
      const turn = await hold(phone());
      expect(
        await refused(`turns/${turn.turnId}/answer`, phone(), {
          optionId: '0',
        }),
      ).toBe('BOMB_TURN_OVER');
    });
  });

  it('gives the open question back, with the time left, to the same phone', async () => {
    const id = phone();
    const turn = await hold(id);
    wait(4_000);
    expect((await me(id)).openTurn).toEqual({
      ...turn,
      stage: 'answering',
      secondsLeft: 3,
    });
  });

  describe('«تخطي»', () => {
    const seen = async () =>
      ((await rows('bomb_phones').findOne({}))!.seen as string[]).length;

    it('gives two new questions, each with its own seven seconds', async () => {
      const id = phone();
      let turn = await hold(id);
      const topics = [topic(turn.question)];
      for (const skipsLeft of [1, 0]) {
        wait(6_000);
        const next = await skip(id, turn);
        expect(next).toMatchObject({
          turnId: turn.turnId,
          count: turn.count,
          skipsLeft,
        });
        topics.push(topic(next.question));
        // Nothing runs until the page says that the question is on screen.
        wait(20_000);
        expect((await me(id)).openTurn).toMatchObject({
          stage: 'caught',
          skipsLeft,
          secondsLeft: null,
        });
        await start(id, turn.turnId);
        expect((await me(id)).openTurn).toMatchObject({
          stage: 'answering',
          skipsLeft,
          secondsLeft: 7,
        });
        turn = next;
      }
      // Both games are one topic.
      expect(topics.sort()).toEqual(['anime', 'ball', 'games']);
      expect(await seen()).toBe(3);
      // None is left, whatever the page says it has.
      for (const skipsLeft of [0, -1])
        await request(app.getHttpServer())
          .post(`/bomb/turns/${turn.turnId}/skip`)
          .set('x-bomb-phone', id)
          .send({ skipsLeft })
          .expect(400);
      expect(await skip(id, { ...turn, skipsLeft: 1 })).toEqual(turn);
      expect((await answer(id, turn)).outcome).toBe('survived');
    });

    it('is two again with the next bomb, also one passed around', async () => {
      const id = phone();
      const turn = await skip(id, await hold(id));
      await start(id, turn.turnId);
      await answer(id, turn);
      await toss(id, turn.turnId);
      const other = phone();
      const caught = await hold(other);
      expect(caught).toMatchObject({ count: 1, skipsLeft: 2 });
      await answer(other, caught, false);
      expect((await hold(other)).skipsLeft).toBe(2);
      expect((await hold(id)).skipsLeft).toBe(2);
    });

    it('spends one when pressed at once, or again after a lost reply', async () => {
      const id = phone();
      const turn = await hold(id);
      const all = await Promise.all(
        Array.from({ length: 5 }, () => skip(id, turn)),
      );
      const [next] = all;
      expect(next.skipsLeft).toBe(1);
      expect(all).toEqual(Array(5).fill(next));
      await start(id, next.turnId);
      expect(await skip(id, turn)).toEqual(next);
      expect(await seen()).toBe(2);
      // And its clock did not begin again.
      expect((await me(id)).openTurn).toMatchObject({ stage: 'answering' });
    });

    it('is not a turn: neither the day nor the region counts it', async () => {
      const id = phone();
      const turn = await skip(id, await hold(id, 'najran'));
      const najran = async () =>
        (await freshBoard()).regions.find(({ key }) => key === 'najran')!.turns;
      expect(await najran()).toBe(0);
      expect((await freshBoard()).blewUpToday).toBe(0);
      expect(await rows('bomb_turns').countDocuments()).toBe(1);
      await start(id, turn.turnId);
      await answer(id, turn, false);
      expect(await najran()).toBe(1);
      expect((await freshBoard()).blewUpToday).toBe(1);
    });

    it('comes too late once the time is over', async () => {
      const id = phone();
      const turn = await hold(id);
      wait(12_500);
      const { turnId, skipsLeft } = turn;
      expect(await refused(`turns/${turnId}/skip`, id, { skipsLeft })).toBe(
        'BOMB_TURN_OVER',
      );
      expect(
        await send<Verdict>('post', `turns/${turnId}/answer`, id, {
          optionId: null,
          skipsLeft,
        }),
      ).toMatchObject({ outcome: 'blew-up' });
    });

    it('goes off when the new question never starts', async () => {
      const id = phone();
      const { turnId, skipsLeft } = await skip(id, await hold(id));
      wait(1_000);
      // Not before the question it gave was on screen.
      expect(await refused(`turns/${turnId}/skip`, id, { skipsLeft })).toBe(
        'BOMB_TURN_OVER',
      );
      wait(30_000);
      expect((await me(id)).openTurn).toBeNull();
      expect((await freshBoard()).blewUpToday).toBe(1);
    });

    it('is for the phone that holds it alone', async () => {
      const { turnId, skipsLeft } = await hold(phone());
      expect(
        await refused(`turns/${turnId}/skip`, phone(), { skipsLeft }),
      ).toBe('BOMB_TURN_OVER');
    });

    it('leaves an answer to the old question unjudged', async () => {
      const id = phone();
      const turn = await hold(id);
      const next = await skip(id, turn);
      await start(id, next.turnId);
      for (const optionId of ['0', '1', '2', null])
        expect(
          await refused(`turns/${turn.turnId}/answer`, id, {
            optionId,
            skipsLeft: turn.skipsLeft,
          }),
        ).toBe('BOMB_TURN_OVER');
      expect((await answer(id, next)).outcome).toBe('survived');
    });

    it('does not let a late start of the old question run its clock', async () => {
      const id = phone();
      const turn = await hold(id);
      await skip(id, turn);
      expect(
        await refused(`turns/${turn.turnId}/start`, id, {
          skipsLeft: turn.skipsLeft,
        }),
      ).toBe('BOMB_TURN_OVER');
      expect((await me(id)).openTurn).toMatchObject({ stage: 'caught' });
    });

    it('lets one win when an answer comes at the same moment', async () => {
      for (let n = 0; n < 12; n += 1) {
        const id = phone();
        const turn = await hold(id);
        const { turnId, skipsLeft } = turn;
        const right = turn.question.options.find(
          ({ text }) => text === RIGHT,
        )!.id;
        const ask = (step: string, body: object) =>
          request(app.getHttpServer())
            .post(`/bomb/turns/${turnId}/${step}`)
            .set('x-bomb-phone', id)
            .send({ skipsLeft, ...body });
        // Each of them first, half of the time.
        const both = await Promise.all(
          n % 2
            ? [ask('skip', {}), ask('answer', { optionId: right })]
            : [ask('answer', { optionId: right }), ask('skip', {})],
        );
        const [skipped, answered] = n % 2 ? both : both.reverse();
        expect([skipped.status, answered.status].sort()).toEqual([200, 409]);
        if (answered.status === 200)
          expect((answered.body as Verdict).outcome).toBe('survived');
        else expect((await me(id)).openTurn?.stage).toBe('caught');
      }
    });

    it('works as before for a page opened before there were any', async () => {
      const id = phone();
      const turn = await hold(id);
      expect((await answer(id, turn)).outcome).toBe('survived');
    });
  });

  it('lets a survivor who reloads still throw it, for five minutes', async () => {
    const id = phone();
    const { turnId } = await play(id);
    expect((await me(id)).openTurn).toEqual({
      turnId,
      skipsLeft: 2,
      stage: 'throwing',
      count: 1,
      question: null,
      secondsLeft: null,
    });
    wait(301_000);
    await app.get(BombSweeper).sweep();
    expect(
      await refused(`turns/${turnId}/throw`, id, { to: 'friend', name: 'فهد' }),
    ).toBe('BOMB_TURN_OVER');
    // Where it went by itself is where they wanted it.
    expect(await toss(id, turnId)).toEqual({ throwId: turnId, link: null });
    wait(1000);
    expect((await offer(phone())).count).toBe(1);
  });

  describe("a friend's link", () => {
    const thrown = async (name = 'فهد') => {
      const sender = phone();
      const { turnId } = await play(sender);
      const { link } = await toss(sender, turnId, name);
      wait(1000);
      return { sender, turnId, link: link! };
    };

    it('waits for the link alone, and the first to press owns it', async () => {
      const { link } = await thrown();
      expect((await offer(phone())).from.kind).toBe('maqmaq');
      const [a, b] = [phone(), phone()];
      const seen = await offer(a, link);
      expect(seen).toMatchObject({
        count: 1,
        from: { kind: 'friend', name: 'فهد' },
        linkState: 'ok',
      });
      expect((await offer(b, link)).linkState).toBe('ok');
      await take(a, seen.offerId);
      expect(
        await refused('turns', b, { offerId: seen.offerId, region: null }),
      ).toBe('BOMB_OFFER_GONE');
      expect(await offer(phone(), link)).toMatchObject({
        linkState: 'used',
        from: NOBODY,
      });
    });

    it('ends after a day, and tells the sender', async () => {
      const { sender, turnId, link } = await thrown();
      expect((await follow(sender, turnId)).state).toBe('waiting');
      const id = phone();
      const { offerId } = await offer(id, link);
      wait(24 * 3_600_000 + 1);
      expect(await offer(phone(), link)).toMatchObject({
        linkState: 'expired',
        from: NOBODY,
      });
      expect(await refused('turns', id, { offerId, region: null })).toBe(
        'BOMB_OFFER_GONE',
      );
      expect((await me(sender)).news).toMatchObject([
        { throwId: turnId, state: 'expired', target: null, canName: false },
      ]);
    });

    it('says when it is not a link of ours, or the sender’s own', async () => {
      expect((await offer(phone(), 'nothing-here')).linkState).toBe('unknown');
      const { sender, link } = await thrown();
      expect(await offer(sender, link)).toMatchObject({
        linkState: 'own',
        from: NOBODY,
      });
      expect((await offer(phone(), link)).count).toBe(1);
    });

    it('is the same link when the sender presses again', async () => {
      const { sender, turnId, link } = await thrown();
      expect((await toss(sender, turnId, 'فهد')).link).toBe(link);
    });

    it('does not count a friend who sends it back twice', async () => {
      const { sender, link } = await thrown();
      const friend = phone();
      const turn = await take(friend, (await offer(friend, link)).offerId);
      expect((await answer(friend, turn)).count).toBe(2);
      const back = await toss(friend, turn.turnId, 'نوف');
      const again = await take(
        sender,
        (await offer(sender, back.link!)).offerId,
      );
      expect((await answer(sender, again)).count).toBe(2);
    });
  });

  describe('names', () => {
    it.each(['<b>سعد</b>', 'سعد & فهد', 'اسم أطول من اللازم', 'ش ر م و ط', ''])(
      'refuses %j everywhere a name is taken',
      async (name) => {
        const id = phone();
        const { turnId } = await play(id);
        expect(
          await refused(`turns/${turnId}/throw`, id, { to: 'friend', name }),
        ).toBe('BOMB_NAME_REFUSED');
        expect((await me(id)).openTurn!.stage).toBe('throwing');
        const loser = phone();
        const lost = await play(loser, false);
        expect(
          await refused(`turns/${lost.turnId}/name`, loser, { name }),
        ).toBe('BOMB_NAME_REFUSED');
        expect((await freshBoard()).last!.name).toBeNull();
      },
    );

    it('puts both names on the board, each given once by its owner', async () => {
      const thrower = phone();
      const { turnId } = await play(thrower, true, 'asir');
      await toss(thrower, turnId);
      wait(1000);
      const loser = phone();
      const lost = await play(loser, false, 'jazan');
      const give = (id: string, name: string) =>
        send<{ name: string; shown: boolean }>(
          'post',
          `turns/${lost.turnId}/name`,
          id,
          { name },
        );
      expect(
        await refused(`turns/${lost.turnId}/name`, phone(), { name: 'دخيل' }),
      ).toBe('BOMB_TURN_OVER');
      expect(await give(loser, ' سعد ')).toEqual({ name: 'سعد', shown: true });
      // The reply was lost and it is sent again.
      expect((await give(loser, 'سعد')).name).toBe('سعد');
      expect(
        await refused(`turns/${lost.turnId}/name`, loser, { name: 'غيره' }),
      ).toBe('BOMB_TURN_OVER');
      // A throw is signed by its own address, not by the turn's.
      expect(
        await refused(`turns/${turnId}/name`, thrower, { name: 'فهد' }),
      ).toBe('BOMB_TURN_OVER');
      await send('post', `throws/${turnId}/name`, thrower, { name: 'فهد' });
      expect((await freshBoard()).last).toEqual({
        name: 'سعد',
        thrower: { kind: 'stranger', name: 'فهد', region: 'asir' },
      });
      expect((await me(thrower)).news).toMatchObject([
        { target: { name: 'سعد', region: 'jazan' }, canName: false },
      ]);
    });

    it('says when somebody else has blown up since', async () => {
      const first = phone();
      const lost = await play(first, false);
      wait(1000);
      await play(phone(), false);
      expect(
        await send('post', `turns/${lost.turnId}/name`, first, { name: 'سعد' }),
      ).toEqual({ name: 'سعد', shown: false });
    });

    it('does not take a name from a thrower whose bomb has not blown up', async () => {
      const id = phone();
      const { turnId } = await play(id);
      await toss(id, turnId);
      expect(await refused(`throws/${turnId}/name`, id, { name: 'فهد' })).toBe(
        'BOMB_TURN_OVER',
      );
    });
  });

  it('follows a throw by its real hops, for its thrower alone', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower);
    await toss(thrower, turnId);
    expect(await follow(thrower, turnId)).toEqual({
      throwId: turnId,
      to: 'stranger',
      state: 'waiting',
      target: null,
      hops: [],
      bomb: { count: 1, blewUp: false },
      canName: false,
    });
    await send('get', `throws/${turnId}`, phone(), undefined, 409);
    wait(1000);
    const second = phone();
    const turn = await hold(second, 'western');
    expect(await follow(thrower, turnId)).toMatchObject({
      state: 'caught',
      target: { name: null, region: 'western' },
    });
    await answer(second, turn);
    await toss(second, turn.turnId);
    wait(1000);
    await play(phone(), false, 'outside');
    expect(await follow(thrower, turnId)).toMatchObject({
      state: 'survived',
      hops: [{ region: 'western' }, { region: null }],
      bomb: { count: 2, blewUp: true },
      canName: false,
    });
    expect((await follow(second, turn.turnId)).state).toBe('blew-up');
  });

  it('tells each piece of news until it was seen', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower);
    await toss(thrower, turnId);
    expect((await me(thrower)).news).toEqual([]);
    wait(1000);
    await play(phone());
    expect((await me(thrower)).news).toMatchObject([{ state: 'survived' }]);
    await send('post', 'news/seen', phone(), { throwIds: [turnId] }, 204);
    expect((await me(thrower)).news).toHaveLength(1);
    await send('post', 'news/seen', thrower, { throwIds: [turnId] }, 204);
    expect((await me(thrower)).news).toEqual([]);
  });

  describe('the regions', () => {
    it('keeps a phone in its first region until midnight', async () => {
      const id = phone();
      const { turnId } = await play(id, true, 'qassim');
      await toss(id, turnId);
      expect(await me(id)).toMatchObject({
        region: 'qassim',
        regionFixed: true,
      });
      await play(id, true, 'riyadh');
      const table = (await freshBoard()).regions;
      expect(table.find(({ key }) => key === 'qassim')!.turns).toBe(2);
      expect(table.find(({ key }) => key === 'riyadh')!.turns).toBe(0);
      now = new Date('2027-01-05T21:00:00Z');
      expect(await me(id)).toMatchObject({
        region: 'qassim',
        regionFixed: false,
      });
    });

    it('has a player’s own turn in the table they are shown after it', async () => {
      await board();
      const id = phone();
      const turn = await hold(id, 'najran');
      await answer(id, turn);
      // The page shows how it ended for this long before it asks.
      await new Promise((done) => setTimeout(done, 550));
      expect(
        (await board()).regions.find(({ key }) => key === 'najran')!.turns,
      ).toBe(1);
    });

    describe('a phone’s first three turns of the day', () => {
      const najran = async () => {
        const { turns, blewUp, needed } = (await freshBoard()).regions.find(
          ({ key }) => key === 'najran',
        )!;
        return { turns, blewUp, needed };
      };
      const counted = { turns: 3, blewUp: 1, needed: 17 };

      it('are its region’s, and the fourth is only its own', async () => {
        const id = phone();
        await play(id, false, 'najran');
        for (let n = 0; n < 2; n += 1)
          await toss(id, (await play(id, true, 'najran')).turnId);
        expect(await najran()).toEqual(counted);

        // Enough for a place, so that only the rule keeps the fourth silent.
        await rows('bomb_days').updateOne(
          { _id: '2027-01-05' },
          { $inc: { 'regions.najran.right': 30 } },
        );
        const fourth = await play(id, false, 'najran');
        expect(fourth).toMatchObject({
          outcome: 'blew-up',
          regionPlace: null,
        });
        expect(await najran()).toMatchObject({ turns: 33, blewUp: 1 });
        // The rest of the day is about everybody's every turn.
        expect((await freshBoard()).last).not.toBeNull();
        const other = await play(phone(), true, 'najran');
        expect(other.regionPlace).toMatchObject({ key: 'najran', place: 1 });

        now = new Date('2027-01-05T21:00:00Z'); // 00:00
        await play(id, true, 'najran');
        expect((await najran()).turns).toBe(1);
      });

      it('are not used up by an answer sent again, or at once', async () => {
        const id = phone();
        for (let n = 0; n < 3; n += 1) {
          const turn = await hold(id, 'najran');
          const right = n > 0;
          const { id: optionId } = turn.question.options.find(
            ({ text }) => (text === RIGHT) === right,
          )!;
          // At once: one of them ends the turn, the others may be too early.
          await Promise.all(
            Array.from({ length: 4 }, () =>
              request(app.getHttpServer())
                .post(`/bomb/turns/${turn.turnId}/answer`)
                .set('x-bomb-phone', id)
                .send({ optionId }),
            ),
          );
          const first = await answer(id, turn, right);
          expect(await answer(id, turn, !right)).toEqual(first);
          if (right) await toss(id, turn.turnId);
          expect((await najran()).turns).toBe(n + 1);
        }
        expect(await najran()).toEqual(counted);
      });

      it('are not used up by turns with no region', async () => {
        const unknown = phone();
        for (let n = 0; n < 4; n += 1) await play(unknown, false);
        await play(unknown, false, 'najran');
        expect((await najran()).turns).toBe(1);
      });
    });

    it('counts no region for one that is unknown, outside or made up', async () => {
      await play(phone(), false);
      await play(phone(), false, 'outside');
      expect(
        (
          await request(app.getHttpServer())
            .post('/bomb/turns')
            .set('x-bomb-phone', phone())
            .send({ offerId: 'new-1', region: 'makkah' })
        ).status,
      ).toBe(400);
      const seen = await freshBoard();
      expect(seen.blewUpToday).toBe(2);
      expect(seen.regions.every(({ turns }) => turns === 0)).toBe(true);
    });

    it('says what a turn did, and starts again at midnight', async () => {
      await rows('bomb_days').insertOne({
        _id: '2027-01-05',
        regions: {
          hail: { right: 18, blew: 2 },
          tabuk: { right: 17, blew: 2 },
        },
      });
      const id = phone();
      expect((await play(id, true, 'tabuk')).regionPlace).toEqual({
        key: 'tabuk',
        place: 2,
        moved: 'up',
      });
      const seen = await freshBoard();
      expect(seen.regions.find(({ key }) => key === 'tabuk')).toEqual({
        key: 'tabuk',
        place: 2,
        rate: 90,
        turns: 20,
        blewUp: 2,
        needed: 0,
      });
      now = new Date('2027-01-05T21:00:01Z');
      const next = await freshBoard();
      expect(next.yesterdayWinner).toBe('hail');
      expect(next.regions.every(({ turns }) => turns === 0)).toBe(true);
    });
  });

  it('changes a picture that would not load once, before the clock', async () => {
    const id = phone();
    const swap = (own: Turn) =>
      send<Turn>('post', `turns/${own.turnId}/swap`, id, {});
    const turn = await take(id, `new-${randomUUID()}`);
    wait(20_000);
    const swapped = await swap(turn);
    // The same topic, another picture, and no skip spent.
    expect(swapped).toMatchObject({ turnId: turn.turnId, skipsLeft: 2 });
    expect(topic(swapped.question)).toBe(topic(turn.question));
    expect(swapped.question.imageUrl).not.toBe(turn.question.imageUrl);
    expect(await refused(`turns/${turn.turnId}/swap`, id, {})).toBe(
      'BOMB_TURN_OVER',
    );
    wait(20_000);
    await start(id, turn.turnId);
    // A question from a skip may be changed too, and its topic stays its own.
    const next = await skip(id, swapped);
    const other = await swap(next);
    expect(other.skipsLeft).toBe(1);
    expect(topic(other.question)).toBe(topic(next.question));
    await start(id, turn.turnId);
    const last = await skip(id, other);
    expect(
      new Set([turn, next, last].map(({ question }) => topic(question))).size,
    ).toBe(3);
    await start(id, turn.turnId);
    expect((await answer(id, last)).outcome).toBe('survived');
  });

  describe('a bomb in hand from before the deck', () => {
    /** As the last version wrote it. */
    const old = async (id: string, patch: object = {}) => {
      const turn = await hold(id);
      await rows('bomb_bombs').updateOne({ turnId: turn.turnId }, {
        $set: {
          question: {
            id: '6b21a5365bc44f123281211e',
            prompt: 'سؤال قديم',
            options: ['غلط', RIGHT, 'خطأ'],
            correct: 1,
            ...patch,
          },
        },
        $unset: { topics: 1 },
      } as object);
      const { openTurn } = await me(id);
      return openTurn as Turn;
    };

    it('is answered as it was', async () => {
      const id = phone();
      const turn = await old(id);
      expect(turn.question).toMatchObject({
        prompt: 'سؤال قديم',
        imageUrl: null,
      });
      expect((await answer(id, turn)).outcome).toBe('survived');
    });

    it('can be skipped, and its picture changed', async () => {
      const id = phone();
      const next = await skip(id, await old(id));
      await start(id, next.turnId);
      const last = await skip(id, next);
      expect(topic(last.question)).not.toBe(topic(next.question));

      const other = phone();
      const turn = await old(other, { picture: 'https://media.test/old.png' });
      await rows('bomb_bombs').updateOne({ turnId: turn.turnId }, {
        $unset: { started: 1 },
      } as object);
      const swapped = await send<Turn>(
        'post',
        `turns/${turn.turnId}/swap`,
        other,
        {},
      );
      expect(topic(swapped.question)).toBeTruthy();
    });
  });

  it('keeps no phone id and no address', async () => {
    const id = phone();
    const { turnId } = await play(id, true, 'riyadh');
    await toss(id, turnId);
    const kept = JSON.stringify(
      await Promise.all(COLLECTIONS.map((name) => rows(name).find().toArray())),
    );
    expect(kept).not.toContain(id);
    expect(kept).not.toMatch(/127\.0\.0\.1|::1/);
  });

  it('limits one phone strictly', async () => {
    const id = phone();
    const codes: string[] = [];
    for (let i = 0; i < 40; i += 1) {
      const { status, body } = await request(app.getHttpServer())
        .post('/bomb/offers')
        .set('x-bomb-phone', id)
        .send({});
      codes.push(status === 200 ? 'ok' : (body as { code: string }).code);
    }
    expect(codes.slice(0, 30).every((code) => code === 'ok')).toBe(true);
    expect(codes.at(-1)).toBe('BOMB_BUSY');
    await offer(phone());
  });

  describe('in Admin', () => {
    const asAdmin = (method: 'get' | 'put' | 'delete', path = '') =>
      request(app.getHttpServer())
        [method](`/admin/bomb${path}`)
        .set('Authorization', `Bearer ${admin}`);

    it('is closed to everybody else', async () => {
      await request(app.getHttpServer()).get('/admin/bomb').expect(401);
      await request(app.getHttpServer())
        .put('/admin/bomb/switch')
        .set('Authorization', `Bearer ${user}`)
        .send({ enabled: false })
        .expect(403);
    });

    it('switches the page off at once', async () => {
      await asAdmin('put', '/switch').send({ enabled: false }).expect(200);
      expect((await board()).enabled).toBe(false);
      expect(await refused('offers', phone(), {})).toBe('BOMB_OFF');
      await asAdmin('put', '/switch').send({ enabled: true }).expect(200);
      expect((await board()).enabled).toBe(true);
    });

    it('keeps the post that results are replies to, and tells the page', async () => {
      const save = (link: string) => asAdmin('put', '/post').send({ link });
      expect((await board()).postId).toBeNull();
      await save('https://x.com/playakwaan/status/2004857312345678901?s=20')
        .expect(200)
        .expect({ data: { postId: '2004857312345678901' } });
      expect((await board()).postId).toBe('2004857312345678901');

      await save('https://example.com/status/1').expect(400);
      await save('2004857312345678901').expect(400);
      expect((await board()).postId).toBe('2004857312345678901');

      // The switch and the post are kept apart.
      await asAdmin('put', '/switch').send({ enabled: false }).expect(200);
      await asAdmin('put', '/switch').send({ enabled: true }).expect(200);
      const { body } = await asAdmin('get').expect(200);
      expect((body as { data: object }).data).toMatchObject({
        enabled: true,
        postId: '2004857312345678901',
      });

      await save(' ').expect(200);
      expect(await board()).toMatchObject({ enabled: true, postId: null });
    });

    it('shows the day’s numbers', async () => {
      const id = phone();
      const { turnId } = await play(id);
      await toss(id, turnId, 'فهد');
      const other = phone();
      const skipped = await skip(other, await hold(other));
      await start(other, skipped.turnId);
      await answer(other, skipped, false);
      for (const event of ['open', 'link-open', 'mini-press', 'share'])
        await send('post', 'counts', id, { event }, 204);
      const { body } = await asAdmin('get').expect(200);
      const { data } = body as {
        data: { enabled: boolean; days: { day: string; counts: object }[] };
      };
      expect(data.enabled).toBe(true);
      expect(data.days[0]).toMatchObject({
        day: '2027-01-05',
        exploded: 1,
        longest: 1,
        counts: {
          open: 1,
          'link-open': 1,
          catch: 2,
          right: 1,
          wrong: 1,
          late: 0,
          skip: 1,
          'throw-stranger': 0,
          'throw-friend': 1,
          'mini-press': 1,
          share: 1,
        },
      });
    });

    it('clears a name from everywhere it is shown', async () => {
      const sender = phone();
      const { turnId } = await play(sender);
      const { link } = await toss(sender, turnId, 'فهد');
      const loser = phone();
      const lost = await play(loser, false);
      await send('post', `turns/${lost.turnId}/name`, loser, { name: 'سعد' });
      const { body } = await asAdmin('get').expect(200);
      const { names } = (body as { data: { names: { turnId: string }[] } })
        .data;
      expect(names).toHaveLength(2);
      for (const row of names)
        await asAdmin('delete', `/names/${row.turnId}`).expect(204);
      expect((await offer(phone(), link!)).from.name).toBeNull();
      expect((await freshBoard()).last!.name).toBeNull();
      // Cleared, not open to be written again.
      expect(
        await refused(`turns/${lost.turnId}/name`, loser, { name: 'سعد' }),
      ).toBe('BOMB_TURN_OVER');
    });
  });
});

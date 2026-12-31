import { randomUUID } from 'crypto';
import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import { BombClock } from '../../src/modules/akwaan-bomb/application/bomb-clock';
import { BombQuestions } from '../../src/modules/akwaan-bomb/application/bomb-questions';
import { BombSweeper } from '../../src/modules/akwaan-bomb/application/bomb-sweeper';
import { BombSwitch } from '../../src/modules/akwaan-bomb/application/bomb-switch';
import { BombTally } from '../../src/modules/akwaan-bomb/application/bomb-tally';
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
const COLLECTIONS = [
  'bomb_bombs',
  'bomb_turns',
  'bomb_phones',
  'bomb_days',
  'bomb_state',
];

interface Body {
  enabled: boolean;
  stage?: string;
  notice?: string;
  board?: {
    exploded?: number;
    longest?: number;
    last?: { name?: string; by?: string };
  };
  news?: { turnId: string; outcome: string; name?: string; canClaim: boolean };
  bomb?: {
    id?: string;
    count: number;
    from: { kind: string; name?: string; city?: string };
  };
  turnId?: string;
  count?: number;
  seconds?: number;
  prompt?: string;
  options?: string[];
  picture?: string;
  result?: string;
  to?: string;
  token?: string;
  state?: string;
  hops?: { city?: string }[];
  end?: { name?: string; direct: boolean };
}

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

  const post = async (path: string, body: object, status = 200) =>
    (
      await request(app.getHttpServer())
        .post(`/bomb/${path}`)
        .send(body)
        .expect(status)
    ).body as Body;
  const open = (phoneId: string, token?: string) =>
    post('open', { phoneId, ...(token ? { token } : {}) });
  const hold = (phoneId: string, body: object = {}) =>
    post('catch', { phoneId, ...body });
  const answer = (phoneId: string, turn: Body, right = true) =>
    post('answer', {
      phoneId,
      turnId: turn.turnId,
      choice: right
        ? turn.options!.indexOf(RIGHT)
        : turn.options!.findIndex((option) => option !== RIGHT),
    });
  /** Opens, catches what it is shown and answers it. */
  const play = async (phoneId: string, right = true, city?: string) => {
    const { bomb } = await open(phoneId);
    const turn = await hold(phoneId, { bombId: bomb!.id, city });
    return { turnId: turn.turnId!, ...(await answer(phoneId, turn, right)) };
  };
  const toss = (phoneId: string, turnId: string, body: object) =>
    post('throw', { phoneId, turnId, ...body });
  const follow = async (turnId: string) =>
    (
      await request(app.getHttpServer())
        .get(`/bomb/follow/${turnId}`)
        .expect(200)
    ).body as Body;
  const rows = (name: string) =>
    database.db!.collection<{ _id: string } & Record<string, unknown>>(name);

  const world = new Types.ObjectId();
  const closed = new Types.ObjectId();
  const item = (n: number, patch: object = {}) => ({
    worldId: world,
    scopeId: new Types.ObjectId(),
    status: 'ready',
    prompt: { ar: `سؤال رقم ${n}` },
    answerPayload: {
      mode: 'multiple_choice',
      correctOptionId: 'the-right-one',
      options: [
        { id: 'the-right-one', label: { ar: RIGHT } },
        { id: 'b', label: { ar: 'غلط' } },
        { id: 'c', label: { ar: 'خطأ' } },
      ],
    },
    ...patch,
  });

  beforeAll(async () => {
    database = await connectTestDatabase(SUITE);
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    await database.db!.collection('worlds').deleteMany({});
    await database.db!.collection('content_items').deleteMany({});
    await database.db!.collection('worlds').insertMany([
      { _id: world, name: 'مفتوح', slug: 'open-world', status: 'active' },
      { _id: closed, name: 'مقفل', slug: 'closed-world', status: 'draft' },
    ]);
    await database
      .db!.collection('content_items')
      .insertMany([
        ...Array.from({ length: 6 }, (_, n) => item(n)),
        item(90, { status: 'draft', prompt: { ar: 'مسودة' } }),
        item(91, { worldId: closed, prompt: { ar: 'عالم مقفل' } }),
      ]);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri(SUITE) },
      configure: (builder) =>
        builder.overrideProvider(BombClock).useValue({ now: () => now }),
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
    await app.get(BombSwitch).set(true);
  });

  afterAll(async () => {
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  it('starts switched off, and says so without failing', async () => {
    await rows('bomb_state').deleteMany({});
    app.get(BombSwitch).forget();
    const id = phone();
    expect(await open(id)).toEqual({ enabled: false });
    expect(await hold(id)).toEqual({ enabled: false });
    expect(await rows('bomb_bombs').countDocuments()).toBe(0);
  });

  it('gives a new bomb from مقمق, and writes nothing until it is caught', async () => {
    const view = await open(phone());
    expect(view).toMatchObject({
      stage: 'bomb',
      bomb: { count: 0, from: { kind: 'maqmaq' } },
    });
    // No number yet: the page leaves those lines out.
    expect(view.board).toEqual({});
    expect(await rows('bomb_bombs').countDocuments()).toBe(0);
  });

  it('never sends the right answer before the player has answered', async () => {
    const id = phone();
    const shown = await open(id);
    const turn = await hold(id);
    expect(Object.keys(turn).sort()).toEqual([
      'count',
      'enabled',
      'options',
      'prompt',
      'seconds',
      'stage',
      'turnId',
    ]);
    // The ids are ours, so neither they nor «correct» may be there.
    const sent = JSON.stringify([shown, turn, await open(id)]);
    expect(sent).not.toMatch(/correct|the-right-one/i);
    expect(turn.options).toHaveLength(3);
    expect(turn.seconds).toBe(7);
  });

  it('asks only published questions of open Worlds, never one twice', async () => {
    const id = phone();
    const asked: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const turn = await hold(id);
      asked.push(turn.prompt!);
      await answer(id, turn);
      await toss(id, turn.turnId!, { to: 'stranger' });
    }
    expect(new Set(asked).size).toBe(6);
    expect(asked.every((prompt) => prompt.startsWith('سؤال رقم'))).toBe(true);
  });

  it('lets one phone alone hold a bomb that many reach for', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower);
    await toss(thrower, turnId, { to: 'stranger' });
    const [{ _id: bombId }] = await rows('bomb_bombs').find().toArray();
    wait(1);
    const turns = await Promise.all(
      Array.from({ length: 12 }, () => hold(phone(), { bombId })),
    );
    expect(turns.filter((turn) => turn.count === 1)).toHaveLength(1);
    // Everybody else has a bomb of their own at once: nobody waits.
    expect(turns.every((turn) => turn.stage === 'question')).toBe(true);
    expect(
      await rows('bomb_turns').countDocuments({ bombId, hop: { $gt: 1 } }),
    ).toBe(1);
  });

  it('shows a waiting bomb to one phone, and to the next after a minute', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower, true, 'riyadh');
    await toss(thrower, turnId, { to: 'stranger' });
    wait(1000);
    const first = phone();
    const second = phone();
    const seen = await open(first);
    expect(seen.bomb).toMatchObject({
      count: 1,
      from: { kind: 'stranger', city: 'riyadh' },
    });
    // The same phone keeps it on a second look; another does not get it.
    expect((await open(first)).bomb!.id).toBe(seen.bomb!.id);
    expect((await open(second)).bomb!.from.kind).toBe('maqmaq');
    wait(61_000);
    expect((await open(second)).bomb!.id).toBe(seen.bomb!.id);
    // The first comes back late: caught by the second, so it gets another.
    expect((await hold(second, { bombId: seen.bomb!.id })).count).toBe(1);
    const late = await hold(first, { bombId: seen.bomb!.id });
    expect(late).toMatchObject({ stage: 'question', count: 0 });
  });

  it('gives the oldest first, and never your own or one you passed', async () => {
    const [a, b, c] = [phone(), phone(), phone()];
    const old = await play(a);
    await toss(a, old.turnId, { to: 'stranger' });
    wait(1000);
    expect((await open(a)).bomb!.from.kind).toBe('maqmaq');
    const young = await hold(b);
    await answer(b, young);
    await toss(b, young.turnId!, { to: 'stranger' });
    wait(1000);
    const [oldest] = await rows('bomb_bombs')
      .find()
      .sort({ since: 1 })
      .toArray();
    expect((await open(c)).bomb!.id).toBe(oldest._id);
    // a's bomb passes b, and must not come back to a.
    wait(61_000);
    const passed = await play(b);
    expect(passed.count).toBe(2);
    await toss(b, passed.turnId, { to: 'stranger' });
    await rows('bomb_bombs').deleteMany({ _id: { $ne: oldest._id } });
    wait(1000);
    expect((await open(a)).bomb!.from.kind).toBe('maqmaq');
  });

  describe('when it blows up', () => {
    it('locks that phone alone until midnight in Riyadh', async () => {
      now = new Date('2027-01-05T20:59:00Z'); // 23:59
      const loser = phone();
      expect(await play(loser, false)).toMatchObject({
        result: 'wrong',
        count: 0,
      });
      expect((await open(loser)).stage).toBe('locked');
      expect((await hold(loser)).stage).toBe('locked');
      expect((await open(phone())).stage).toBe('bomb');
      now = new Date('2027-01-05T21:00:00Z'); // 00:00
      expect((await open(loser)).stage).toBe('bomb');
      expect((await hold(loser)).stage).toBe('question');
    });

    it('locks for the day the seven seconds ended in', async () => {
      now = new Date('2027-01-05T20:59:30Z');
      const id = phone();
      await hold(id);
      now = new Date('2027-01-05T21:10:00Z');
      await app.get(BombSweeper).sweep();
      expect((await open(id)).stage).toBe('bomb');
      expect(await rows('bomb_turns').findOne({})).toMatchObject({
        result: 'late',
      });
    });

    it('counts a late answer as late, right or not', async () => {
      const id = phone();
      const turn = await hold(id);
      wait(12_500);
      expect((await answer(id, turn)).result).toBe('late');
      const other = phone();
      const second = await hold(other);
      expect(
        (
          await post('answer', {
            phoneId: other,
            turnId: second.turnId,
            choice: null,
          })
        ).result,
      ).toBe('late');
    });

    it('allows for a slow network', async () => {
      const id = phone();
      const turn = await hold(id);
      wait(10_000);
      expect((await answer(id, turn)).result).toBe('right');
    });

    it('ends the turn of a phone that left, and tells its thrower', async () => {
      const thrower = phone();
      const { turnId } = await play(thrower);
      await toss(thrower, turnId, { to: 'stranger' });
      wait(1000);
      const gone = phone();
      const shown = await open(gone);
      await hold(gone, { bombId: shown.bomb!.id });
      wait(13_000);
      // Even before the sweeper has passed.
      expect((await open(gone)).stage).toBe('locked');
      expect((await open(thrower)).news).toMatchObject({
        turnId,
        outcome: 'blew',
        canClaim: true,
      });
    });

    it('answers once: a second try does not change the first', async () => {
      const id = phone();
      const turn = await hold(id);
      expect((await answer(id, turn, false)).result).toBe('wrong');
      expect((await answer(id, turn, true)).result).toBe('wrong');
      expect((await open(phone())).board!.exploded).toBe(1);
    });

    it('refuses an answer to somebody else’s question', async () => {
      const turn = await hold(phone());
      await post(
        'answer',
        { phoneId: phone(), turnId: turn.turnId, choice: 0 },
        404,
      );
    });
  });

  it('gives the open question back, with the time left, to the same phone', async () => {
    const id = phone();
    const turn = await hold(id);
    wait(4_000);
    const again = await hold(id);
    expect(again).toMatchObject({
      turnId: turn.turnId,
      options: turn.options,
      seconds: 3,
    });
    expect(await rows('bomb_bombs').countDocuments()).toBe(1);
  });

  it('lets a survivor who reloads still throw it', async () => {
    const id = phone();
    const { turnId } = await play(id);
    expect(await open(id)).toMatchObject({ stage: 'choose', turnId, count: 1 });
    expect(await hold(id)).toMatchObject({ stage: 'choose', turnId });
    // Nothing chosen for five minutes: it goes to strangers.
    wait(301_000);
    await app.get(BombSweeper).sweep();
    expect(await toss(id, turnId, { to: 'friend' })).toEqual({
      to: 'stranger',
    });
    wait(1000);
    expect((await open(phone())).bomb!.count).toBe(1);
  });

  describe("a friend's link", () => {
    const thrown = async (name?: string) => {
      const sender = phone();
      const { turnId } = await play(sender);
      const { token } = await toss(sender, turnId, { to: 'friend', name });
      wait(1000);
      return { sender, turnId, token: token! };
    };

    it('waits for the link alone, and the first to press owns it', async () => {
      const { token } = await thrown('فهد');
      expect((await open(phone())).bomb!.from.kind).toBe('maqmaq');
      const [a, b] = [phone(), phone()];
      expect((await open(a, token)).bomb).toMatchObject({
        count: 1,
        from: { kind: 'friend', name: 'فهد' },
      });
      expect((await open(b, token)).bomb!.count).toBe(1);
      const both = await Promise.all([a, b].map((id) => hold(id, { token })));
      expect(both.map(({ count }) => count).sort()).toEqual([0, 1]);
      expect(both.map(({ notice }) => notice).filter(Boolean)).toEqual([
        'used',
      ]);
      expect(await open(phone(), token)).toMatchObject({
        stage: 'bomb',
        notice: 'used',
        bomb: { from: { kind: 'maqmaq' } },
      });
    });

    it('ends after a day', async () => {
      const { token } = await thrown();
      wait(24 * 3_600_000 + 1);
      const id = phone();
      expect(await open(id, token)).toMatchObject({
        notice: 'expired',
        bomb: { from: { kind: 'maqmaq' } },
      });
      expect(await hold(id, { token })).toMatchObject({
        stage: 'question',
        notice: 'expired',
        count: 0,
      });
    });

    it('says when it is not a link of ours, or the sender’s own', async () => {
      expect((await open(phone(), 'nothing-here')).notice).toBe('unknown');
      const { sender, token } = await thrown();
      expect((await open(sender, token)).notice).toBe('own');
      expect(await hold(sender, { token })).toMatchObject({
        notice: 'own',
        count: 0,
      });
      expect((await open(phone(), token)).bomb!.count).toBe(1);
    });

    it('is the same link when the sender presses again', async () => {
      const { sender, turnId, token } = await thrown();
      expect(await toss(sender, turnId, { to: 'friend' })).toEqual({
        to: 'friend',
        token,
      });
    });

    it('does not count a friend who sends it back twice', async () => {
      const { sender, token } = await thrown();
      const friend = phone();
      const turn = await hold(friend, { token });
      expect((await answer(friend, turn)).count).toBe(2);
      const back = await toss(friend, turn.turnId!, { to: 'friend' });
      const again = await hold(sender, { token: back.token });
      expect((await answer(sender, again)).count).toBe(2);
    });
  });

  describe('names', () => {
    it.each(['<b>سعد</b>', 'سعد & فهد', 'اسم أطول من اللازم', 'ش ر م و ط'])(
      'refuses %j everywhere a name is taken',
      async (name) => {
        const id = phone();
        const { turnId } = await play(id);
        await post('throw', { phoneId: id, turnId, to: 'friend', name }, 400);
        expect((await open(id)).stage).toBe('choose');
        const loser = phone();
        const lost = await play(loser, false);
        await post('name', { phoneId: loser, turnId: lost.turnId, name }, 400);
        app.get(BombTally).forget();
        // «واحد ما اعترف»: the page's words for a missing name.
        expect((await open(phone())).board!.last!.name).toBeUndefined();
      },
    );

    it('puts both names on the board, each given once by its owner', async () => {
      const thrower = phone();
      const { turnId } = await play(thrower);
      await toss(thrower, turnId, { to: 'stranger' });
      wait(1000);
      const loser = phone();
      const lost = await play(loser, false);
      expect(lost.count).toBe(1);
      const give = (
        phoneId: string,
        turn: string,
        name: string,
        status = 200,
      ) => post('name', { phoneId, turnId: turn, name }, status);
      await give(phone(), lost.turnId, 'دخيل', 404);
      expect(await give(loser, lost.turnId, ' سعد ')).toMatchObject({
        name: 'سعد',
        shown: true,
      });
      await give(loser, lost.turnId, 'غيره', 409);
      await give(thrower, turnId, 'فهد');
      app.get(BombTally).forget();
      expect((await open(phone())).board).toEqual({
        exploded: 1,
        longest: 1,
        last: { name: 'سعد', by: 'فهد' },
      });
      expect((await open(thrower)).news).toMatchObject({
        name: 'سعد',
        canClaim: false,
      });
    });

    it('says when somebody else has blown up since', async () => {
      const first = phone();
      const lost = await play(first, false);
      wait(1000);
      await play(phone(), false);
      expect(
        await post('name', {
          phoneId: first,
          turnId: lost.turnId,
          name: 'سعد',
        }),
      ).toEqual({ name: 'سعد', shown: false });
    });

    it('does not take a name from a thrower whose bomb has not blown up', async () => {
      const id = phone();
      const { turnId } = await play(id);
      await toss(id, turnId, { to: 'stranger' });
      await post('name', { phoneId: id, turnId, name: 'فهد' }, 404);
    });
  });

  it('follows a throw by its real hops', async () => {
    const thrower = phone();
    const { turnId } = await play(thrower);
    await toss(thrower, turnId, { to: 'stranger' });
    expect(await follow(turnId)).toMatchObject({ state: 'waiting', hops: [] });
    wait(1000);
    const second = phone();
    const passed = await play(second, true, 'jeddah');
    await toss(second, passed.turnId, { to: 'stranger' });
    wait(1000);
    // A key that is not on the list is no city at all.
    const lost = await play(phone(), false, 'makkah');
    const seen = await follow(turnId);
    expect(seen).toMatchObject({
      state: 'done',
      count: 2,
      hops: [{ city: 'jeddah' }, {}],
      end: { direct: false },
    });
    expect(seen.hops![1].city).toBeUndefined();
    expect((await follow(passed.turnId)).end!.direct).toBe(true);
    expect((await open(thrower)).news).toMatchObject({ outcome: 'survived' });
    expect(JSON.stringify(seen)).not.toContain(lost.turnId);
  });

  it('changes a picture that would not load once, for a question without one', async () => {
    const items = database.db!.collection('content_items');
    await items.updateMany(
      { status: 'ready' },
      {
        $set: {
          media: { type: 'image', assets: [{ url: '/uploads/a.png' }] },
        },
      },
    );
    const plain = item(50, { prompt: { ar: 'بدون صورة' } });
    await items.insertOne(plain);
    await app.get(BombQuestions).refresh();
    try {
      let id = phone();
      let turn = await hold(id);
      while (!turn.picture) {
        id = phone();
        turn = await hold(id);
      }
      wait(6_000);
      const swapped = await post('swap', { phoneId: id, turnId: turn.turnId });
      expect(swapped).toMatchObject({ prompt: 'بدون صورة', seconds: 7 });
      expect(swapped.picture).toBeUndefined();
      await post('swap', { phoneId: id, turnId: turn.turnId }, 404);
      wait(8_000);
      expect((await answer(id, swapped)).result).toBe('right');
    } finally {
      await items.updateMany({ status: 'ready' }, { $unset: { media: 1 } });
      await items.deleteOne({ 'prompt.ar': 'بدون صورة' });
      await app.get(BombQuestions).refresh();
    }
  });

  it('keeps no phone id and no address', async () => {
    const id = phone();
    const { turnId } = await play(id, true, 'riyadh');
    await toss(id, turnId, { to: 'stranger' });
    const kept = JSON.stringify(
      await Promise.all(COLLECTIONS.map((name) => rows(name).find().toArray())),
    );
    expect(kept).not.toContain(id);
    expect(kept).not.toMatch(/127\.0\.0\.1|::1/);
  });

  it('limits one phone strictly', async () => {
    const id = phone();
    const statuses: number[] = [];
    for (let i = 0; i < 40; i += 1) {
      const response = await request(app.getHttpServer())
        .post('/bomb/open')
        .send({ phoneId: id });
      statuses.push(response.status);
    }
    expect(statuses.slice(0, 30).every((status) => status === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    expect((await open(phone())).enabled).toBe(true);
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
      expect(await open(phone())).toEqual({ enabled: false });
      await asAdmin('put', '/switch').send({ enabled: true }).expect(200);
      expect((await open(phone())).enabled).toBe(true);
    });

    it('shows the day’s numbers', async () => {
      const id = phone();
      const { turnId } = await play(id);
      const { token } = await toss(id, turnId, { to: 'friend' });
      await open(phone(), token);
      await play(phone(), false);
      await post('count', { phoneId: id, event: 'mini' }, 204);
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
          open: 3,
          catch: 2,
          right: 1,
          wrong: 1,
          late: 0,
          'throw-stranger': 0,
          'throw-friend': 1,
          'friend-open': 1,
          mini: 1,
        },
      });
    });

    it('clears a name from everywhere it is shown', async () => {
      const sender = phone();
      const { turnId } = await play(sender);
      const { token } = await toss(sender, turnId, {
        to: 'friend',
        name: 'فهد',
      });
      const loser = phone();
      const lost = await play(loser, false);
      await post('name', { phoneId: loser, turnId: lost.turnId, name: 'سعد' });
      const { body } = await asAdmin('get').expect(200);
      const { names } = (body as { data: { names: { turnId: string }[] } })
        .data;
      expect(names).toHaveLength(2);
      for (const row of names)
        await asAdmin('delete', `/names/${row.turnId}`).expect(204);
      const view = await open(phone(), token);
      expect(view.bomb!.from.name).toBeUndefined();
      expect(view.board!.last!.name).toBeUndefined();
      // Cleared, not open to be written again.
      await post(
        'name',
        { phoneId: loser, turnId: lost.turnId, name: 'سعد' },
        409,
      );
    });
  });
});

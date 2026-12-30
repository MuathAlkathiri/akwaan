import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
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

const SUITE = 'admin_overview';
const ADMIN = '700000000000000000000002';
const USER = '700000000000000000000003';

describe('Admin overview HTTP integration', () => {
  let app: INestApplication;
  let database: Connection;
  // A second ago, so every "today" row is today unless the suite starts in
  // the first second after midnight in Riyadh.
  const now = Date.now();
  const at = (msAgo: number) => new Date(now - msAgo);
  const HOUR = 3_600_000;

  beforeAll(async () => {
    database = await connectTestDatabase(SUITE);
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    const db = database.db!;
    // The fixture accounts signed up a month ago; only one player joined today.
    await db
      .collection('users')
      .updateMany({}, { $set: { createdAt: at(30 * 24 * HOUR) } });
    await db.collection('users').insertOne({
      _id: new Types.ObjectId(),
      email: 'new-player@integration.invalid',
      fullName: 'New Player',
      role: 'user',
      createdAt: at(1000),
      updatedAt: at(1000),
    });
    await db.collection('purchase_intents').insertMany([
      // A player's sale today, with a code.
      {
        providerPaymentId: 'p1',
        provider: 'moyasar',
        accountId: USER,
        packId: 'three',
        amountHalalas: 2500,
        discountCode: 'EID',
        fulfilledAt: at(1000),
        createdAt: at(2000),
      },
      // An admin's test purchase: left out.
      {
        providerPaymentId: 'p2',
        provider: 'moyasar',
        accountId: ADMIN,
        packId: 'one',
        amountHalalas: 1200,
        fulfilledAt: at(1000),
        createdAt: at(2000),
      },
      // A checkout opened two hours ago and never paid.
      {
        providerPaymentId: 'p3',
        provider: 'moyasar',
        accountId: USER,
        packId: 'one',
        amountHalalas: 1200,
        createdAt: at(2 * HOUR),
      },
      // Opened a minute ago: still within the grace period.
      {
        providerPaymentId: 'p4',
        provider: 'moyasar',
        accountId: USER,
        packId: 'one',
        amountHalalas: 1200,
        createdAt: at(60_000),
      },
    ]);
    await db.collection('live_game_sessions').insertMany([
      {
        sessionId: 's-user',
        controllerActorId: USER,
        status: 'active',
        modeKey: 'm',
        modeVersion: 1,
        revision: 1,
        expiresAt: at(-HOUR),
        state: {},
      },
      {
        sessionId: 's-admin',
        controllerActorId: ADMIN,
        status: 'active',
        modeKey: 'm',
        modeVersion: 1,
        revision: 1,
        expiresAt: at(-HOUR),
        state: {},
      },
    ]);
    const match = (matchId: string, liveSessionId: string, extra: object) => ({
      matchId,
      liveSessionId,
      stage: 'board',
      revision: 1,
      teams: [],
      createdAt: at(1000),
      updatedAt: at(1000),
      stageEnteredAt: at(1000),
      ...extra,
    });
    await db.collection('matches').insertMany([
      // Stalled: active, and its stage has not moved for three hours.
      match('m1', 's-user', {
        status: 'active',
        stageEnteredAt: at(3 * HOUR),
        teams: [
          { id: 't1', name: 'الصقور' },
          { id: 't2', name: 'النمور' },
        ],
        occurrences: [{ occurrenceIndex: 0, worldId: 'w-football' }],
        scoreEvents: [
          { teamId: 't1', delta: 1 },
          { teamId: 't1', delta: 1 },
          { teamId: 't2', delta: 1 },
        ],
        challengeResults: [{}, {}, {}],
      }),
      match('m2', 's-user', { status: 'completed', completedAt: at(1000) }),
      match('m3', 's-admin', {
        status: 'active',
        stageEnteredAt: at(5 * HOUR),
      }),
    ]);
    await db.collection('live_game_sessions').updateOne(
      { sessionId: 's-user' },
      {
        $set: {
          'state.participants': [
            { id: 'tv', role: 'controller' },
            { id: 'p1', role: 'team-player' },
          ],
        },
      },
    );
    await db.collection('match_stop_traces').insertOne({
      matchId: 'm1',
      lastRefusal: { code: 'PHONE_NOT_READY', at: at(3 * HOUR - 60_000) },
    });
    await db.collection('token_ledger_entries').insertMany([
      {
        accountId: USER,
        delta: 1,
        reason: 'match.refund',
        idempotencyKey: 'r1',
        balanceAfter: 1,
        createdAt: at(1000),
      },
      {
        accountId: ADMIN,
        delta: 1,
        reason: 'match.refund',
        idempotencyKey: 'r2',
        balanceAfter: 1,
        createdAt: at(1000),
      },
    ]);
    await db.collection('content_signals').insertMany([
      {
        kind: 'defect',
        contentItemId: 'q1',
        participantId: 'a',
        matchId: 'm2',
        createdAt: at(1000),
      },
      {
        kind: 'defect',
        contentItemId: 'q1',
        participantId: 'b',
        matchId: 'm2',
        createdAt: at(1000),
      },
      {
        kind: 'liked',
        contentItemId: 'q2',
        participantId: 'a',
        matchId: 'm2',
        createdAt: at(1000),
      },
    ]);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri(SUITE) },
    });
  });

  afterAll(async () => {
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  it('is for admins only', async () => {
    await request(app.getHttpServer()).get('/admin/overview').expect(401);
    const token = await loginForToken(app, fixtureCredentials.user);
    await request(app.getHttpServer())
      .get('/admin/overview')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('counts the day for players, leaving admin accounts out', async () => {
    const token = await loginForToken(app, fixtureCredentials.admin);
    const { body } = await request(app.getHttpServer())
      .get('/admin/overview')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const overview = body.data;
    expect(overview.timezone).toBe('Asia/Riyadh');
    expect(overview.sales.today).toEqual({
      count: 1,
      halalas: 2500,
      discounted: 1,
    });
    expect(overview.sales.unfinished7).toBe(1);
    expect(overview.matches).toMatchObject({
      startedToday: 2,
      completedToday: 1,
      activeNow: 1,
      stuck: 1,
      refundedToday: 1,
    });
    expect(overview.matches.oldestStuckMinutes).toBeGreaterThanOrEqual(179);
    expect(overview.players).toMatchObject({ newToday: 1, playedLast7: 1 });
    expect(overview.players.total).toBe(3);
    expect(overview.feedback).toEqual({
      defectsToday: 2,
      defects7: 2,
      questionsReported7: 1,
    });
    expect(overview.trend).toHaveLength(14);
    const today = overview.trend[13];
    expect(today).toMatchObject({
      salesHalalas: 2500,
      salesCount: 1,
      matchesStarted: 2,
    });
    expect(JSON.stringify(overview)).not.toContain(ADMIN);
  });

  it('lists purchases newest first with the account named, admins left out', async () => {
    const token = await loginForToken(app, fixtureCredentials.admin);
    const get = (query: string) =>
      request(app.getHttpServer())
        .get(`/admin/purchases${query}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .then((response) => response.body.data);

    const all = await get('');
    expect(
      all.items.map((p: { providerPaymentId: string }) => p.providerPaymentId),
    ).toEqual(['p1', 'p4', 'p3']);
    expect(all.items.map((p: { state: string }) => p.state)).toEqual([
      'paid',
      'pending',
      'unfinished',
    ]);
    expect(all.items[0].account).toMatchObject({
      email: fixtureCredentials.user.email,
      isAdmin: false,
    });
    expect(all.nextBefore).toBeNull();

    expect((await get('?filter=paid')).items).toHaveLength(1);
    expect(
      (await get('?filter=unfinished')).items.map(
        (p: { providerPaymentId: string }) => p.providerPaymentId,
      ),
    ).toEqual(['p3']);
    const withAdmins = await get('?includeAdmins=true');
    expect(
      withAdmins.items.some(
        (p: { account: { isAdmin: boolean } }) => p.account.isAdmin,
      ),
    ).toBe(true);

    const first = await get('?limit=1');
    expect(first.nextBefore).toEqual(expect.any(String));
    const second = await get(
      `?limit=1&before=${encodeURIComponent(first.nextBefore)}`,
    );
    expect(second.items[0].providerPaymentId).not.toBe(
      first.items[0].providerPaymentId,
    );
  });

  it('lists Matches with owner, teams, score and stalls', async () => {
    const token = await loginForToken(app, fixtureCredentials.admin);
    const get = (query: string) =>
      request(app.getHttpServer())
        .get(`/admin/matches${query}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .then((response) => response.body.data);

    const stuck = await get('?filter=stuck');
    expect(stuck.items).toHaveLength(1);
    expect(stuck.items[0]).toMatchObject({
      matchId: 'm1',
      stuck: true,
      worldIds: ['w-football'],
      challengesPlayed: 3,
      teams: [
        { id: 't1', name: 'الصقور', score: 2 },
        { id: 't2', name: 'النمور', score: 1 },
      ],
      account: { email: fixtureCredentials.user.email },
    });
    expect(stuck.items[0].idleMinutes).toBeGreaterThanOrEqual(179);
    // Where it stopped, from the room and what was noted beside the Match.
    expect(stuck.items[0].stopped).toMatchObject({
      place: 'between',
      challengesPlayed: 3,
      phonesJoined: 1,
      refusal: { code: 'PHONE_NOT_READY' },
    });
    expect(stuck.items[0]).not.toHaveProperty('stopFacts');
    expect((await get('?filter=completed')).items[0].stopped).toBeNull();

    expect(
      (await get('')).items.map((m: { matchId: string }) => m.matchId).sort(),
    ).toEqual(['m1', 'm2']);
    expect((await get('?filter=completed')).items).toHaveLength(1);
    expect((await get('?includeAdmins=true&filter=stuck')).items).toHaveLength(
      2,
    );
    await request(app.getHttpServer())
      .get('/admin/matches?filter=nonsense')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });

  it('shows one account: its profile, only its rows, and when each balance change happened', async () => {
    const token = await loginForToken(app, fixtureCredentials.admin);
    const get = (path: string, status = 200) =>
      request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${token}`)
        .expect(status)
        .then((response) => response.body.data);

    const profile = await get(`/admin/accounts/${USER}`);
    expect(profile.account).toMatchObject({
      accountId: USER,
      email: fixtureCredentials.user.email,
      isAdmin: false,
      createdAt: expect.any(String),
    });
    expect(profile.purchases).toMatchObject({ paid: 1, paidHalalas: 2500 });
    expect(profile.matches).toMatchObject({
      total: 2,
      completed: 1,
      active: 1,
    });
    expect(profile.matches.lastStartedAt).toEqual(expect.any(String));

    // An admin's own profile shows its rows: the account filter wins.
    const admin = await get(`/admin/accounts/${ADMIN}`);
    expect(admin.account.isAdmin).toBe(true);
    expect(admin.purchases.paid).toBe(1);
    expect(
      (await get(`/admin/purchases?accountId=${ADMIN}`)).items.map(
        (p: { providerPaymentId: string }) => p.providerPaymentId,
      ),
    ).toEqual(['p2']);
    expect(
      (await get(`/admin/matches?accountId=${ADMIN}`)).items.map(
        (m: { matchId: string }) => m.matchId,
      ),
    ).toEqual(['m3']);
    expect(
      (await get(`/admin/purchases?accountId=${USER}&filter=paid`)).items,
    ).toHaveLength(1);

    await get(`/admin/accounts/${new Types.ObjectId().toHexString()}`, 404);
    await get('/admin/accounts/not-an-id', 404);
    await get('/admin/purchases?accountId=not-an-id', 400);

    const ledger = await request(app.getHttpServer())
      .get(`/tokens/accounts/${USER}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .then((response) => response.body);
    expect(ledger.movements[0].at).toEqual(expect.any(String));
  });

  it('lists users newest first with balance, Matches, purchases and last activity', async () => {
    await request(app.getHttpServer()).get('/admin/users').expect(401);
    const userToken = await loginForToken(app, fixtureCredentials.user);
    await request(app.getHttpServer())
      .get('/admin/users')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    await database
      .db!.collection('token_balances')
      .insertOne({ accountId: USER, balance: 3 });
    const token = await loginForToken(app, fixtureCredentials.admin);
    const get = (path: string, status = 200) =>
      request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${token}`)
        .expect(status)
        .then((response) => response.body.data);

    type Row = {
      account: {
        accountId: string;
        email: string;
        isAdmin: boolean;
        createdAt: string;
      };
      balance: number;
      matches: { completed: number; lastStartedAt: string | null };
      purchases: { paid: number; paidHalalas: number };
      lastActiveAt: string | null;
    };
    const all = (await get('/admin/users')) as {
      items: Row[];
      nextCursor: string | null;
    };
    expect(all.nextCursor).toBeNull();
    // The player who joined today is newest; nothing done yet, so its last
    // activity is its sign-up.
    const newest = all.items[0];
    expect(newest.account.email).toBe('new-player@integration.invalid');
    expect(newest).toMatchObject({
      balance: 0,
      matches: { completed: 0, lastStartedAt: null },
      purchases: { paid: 0, paidHalalas: 0 },
    });
    expect(newest.lastActiveAt).toBe(newest.account.createdAt);

    const user = all.items.find((row) => row.account.accountId === USER)!;
    expect(user).toMatchObject({
      balance: 3,
      matches: { completed: 1 },
      purchases: { paid: 1, paidHalalas: 2500 },
    });
    expect(new Date(user.lastActiveAt!).getTime()).toBeGreaterThan(
      new Date(user.account.createdAt).getTime(),
    );
    // Admins are listed, and marked.
    expect(
      all.items.find((row) => row.account.accountId === ADMIN)?.account.isAdmin,
    ).toBe(true);

    // Search runs on the server, by email (or name, or phone).
    const found = (await get('/admin/users?q=USER@integration')) as {
      items: Row[];
    };
    expect(found.items.map((row) => row.account.accountId)).toEqual([USER]);
    expect((await get('/admin/users?q=(')).items).toEqual([]);

    // One at a time: every account once, though the fixtures share a sign-up instant.
    const walked: string[] = [];
    let cursor: string | null = null;
    do {
      const pageOf = (await get(
        `/admin/users?limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
      )) as { items: Row[]; nextCursor: string | null };
      walked.push(...pageOf.items.map((row) => row.account.accountId));
      cursor = pageOf.nextCursor;
    } while (cursor && walked.length <= all.items.length);
    expect(walked).toEqual(all.items.map((row) => row.account.accountId));

    await get('/admin/users?limit=0', 400);
  });

  it('says per World how many players are close to running out', async () => {
    const token = await loginForToken(app, fixtureCredentials.admin);
    const reading = (
      accountId: string,
      worldId: string,
      remaining: number,
    ) => ({
      accountId,
      worldId,
      remaining,
      totalReady: 100,
      exhausted: 100 - remaining,
      rebuiltAt: new Date(),
    });
    await database.db!.collection('world_remaining').insertMany([
      reading(USER, 'w-a', 12),
      reading(new Types.ObjectId().toHexString(), 'w-a', 0),
      reading(new Types.ObjectId().toHexString(), 'w-a', 80),
      reading(ADMIN, 'w-a', 1), // an admin: left out
      reading(USER, 'w-b', 30), // exactly the threshold: not low
    ]);
    const body = await request(app.getHttpServer())
      .get('/admin/players-left')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .then((response) => response.body.data);
    expect(body.threshold).toBe(30);
    expect(body.worlds).toEqual([
      {
        worldId: 'w-a',
        players: 3,
        runningLow: 1,
        outOfQuestions: 1,
        lowestRemaining: 0,
        totalReady: 100,
      },
      {
        worldId: 'w-b',
        players: 1,
        runningLow: 0,
        outOfQuestions: 0,
        lowestRemaining: 30,
        totalReady: 100,
      },
    ]);
  });

  it('says which code runs, that the database answers, and when a player last paid', async () => {
    await request(app.getHttpServer()).get('/admin/system-health').expect(401);
    const token = await loginForToken(app, fixtureCredentials.admin);
    const body = await request(app.getHttpServer())
      .get('/admin/system-health')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .then((response) => response.body.data);
    expect(body.database.ok).toBe(true);
    expect(typeof body.database.pingMs).toBe('number');
    expect(typeof body.payments.secretKeyConfigured).toBe('boolean');
    expect(JSON.stringify(body)).not.toMatch(/sk_(test|live)_/);
    // The player's sale, not the admin's test one at the same moment.
    expect(body.payments.lastPaidAt).toBe(at(1000).toISOString());
    expect(new Date(body.server.startedAt).getTime()).toBeLessThanOrEqual(
      Date.now(),
    );
  });
});

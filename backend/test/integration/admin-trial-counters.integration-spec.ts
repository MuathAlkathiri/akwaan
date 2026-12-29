import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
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

const SUITE = 'admin_trial_counters';
const PATH = '/admin/trial-counters';

interface Report {
  packs: string[];
  totals: Record<string, number>;
  bySource: { source: string; totals: Record<string, number> }[];
  byDay: { day: string; totals: Record<string, number> }[];
}

describe('Admin solo trial numbers HTTP integration', () => {
  let app: INestApplication;
  let database: Connection;
  let admin: string;
  let user: string;

  const row = (
    day: string,
    packId: string,
    source: string,
    event: string,
    count: number,
    version = 1,
  ) => ({ day, packId, version, source, event, count });

  beforeAll(async () => {
    database = await connectTestDatabase(SUITE);
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    await database
      .db!.collection('trial_counters')
      .insertMany([
        row('2026-12-18', 'games-1', 'x', 'open', 100),
        row('2026-12-19', 'games-1', 'x', 'open', 10),
        row('2026-12-19', 'games-1', 'x', 'open', 5, 2),
        row('2026-12-19', 'games-1', 'friends', 'open', 3),
        row('2026-12-19', 'games-1', 'x', 'player-won', 4),
        row('2026-12-20', 'football-1', 'snap', 'open', 7),
        row('2026-12-20', 'football-1', 'snap', 'draw', 1),
      ]);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri(SUITE) },
    });
    admin = await loginForToken(app, fixtureCredentials.admin);
    user = await loginForToken(app, fixtureCredentials.user);
  });

  afterAll(async () => {
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  const read = async (query: Record<string, string>): Promise<Report> => {
    const response = await request(app.getHttpServer())
      .get(PATH)
      .query(query)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    return (response.body as { data: Report }).data;
  };

  it('refuses a visitor and an ordinary account', async () => {
    await request(app.getHttpServer()).get(PATH).expect(401);
    await request(app.getHttpServer())
      .get(PATH)
      .set('Authorization', `Bearer ${user}`)
      .expect(403);
  });

  it('adds up the days asked for, both ends included', async () => {
    const report = await read({ from: '2026-12-19', to: '2026-12-20' });
    expect(report.totals).toMatchObject({
      open: 25,
      'player-won': 4,
      'opponent-won': 0,
      draw: 1,
    });
    expect(report.bySource.map((line) => [line.source, line.totals.open]))
      // Every source is listed, in the fixed order, counted or not.
      .toEqual([
        ['x', 15],
        ['snap', 7],
        ['tiktok', 0],
        ['instagram', 0],
        ['whatsapp', 0],
        ['friends', 3],
        ['other', 0],
      ]);
    expect(report.byDay.map((line) => [line.day, line.totals.open])).toEqual([
      ['2026-12-20', 7],
      ['2026-12-19', 18],
    ]);
  });

  it('reads everything without dates, and one pack when asked', async () => {
    expect((await read({})).totals.open).toBe(125);
    const football = await read({ packId: 'football-1' });
    expect(football.totals.open).toBe(7);
    // The choice of packs does not shrink with the filter.
    expect(football.packs).toEqual(['football-1', 'games-1']);
  });

  it('answers zeros for days with nothing counted', async () => {
    const report = await read({ from: '2027-01-01' });
    expect(report.totals.open).toBe(0);
    expect(report.byDay).toEqual([]);
  });

  it.each([{ from: '19-12-2026' }, { to: 'today' }, { packId: 'Games 1' }])(
    'refuses %j',
    async (query) => {
      await request(app.getHttpServer())
        .get(PATH)
        .query(query)
        .set('Authorization', `Bearer ${admin}`)
        .expect(400);
    },
  );

  describe('the post on X results are replies to', () => {
    const ADMIN_PATH = '/admin/trial-reply-posts';
    const LINK = 'https://x.com/playakwaan/status/2004857312345678901';
    const save = (link: string, token = admin, packId = 'games-1') =>
      request(app.getHttpServer())
        .put(`${ADMIN_PATH}/${packId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ link });
    const postOf = async (packId: string) => {
      const response = await request(app.getHttpServer())
        .get(`/trial-reply-posts/${packId}`)
        .expect(200);
      return (response.body as { data: { postId: string | null } }).data.postId;
    };

    it('is set by an admin alone', async () => {
      await request(app.getHttpServer())
        .put(`${ADMIN_PATH}/games-1`)
        .send({ link: LINK })
        .expect(401);
      await save(LINK, user).expect(403);
      expect(await postOf('games-1')).toBeNull();
    });

    it('keeps the number alone, for its own pack, until it is cleared', async () => {
      await save(LINK).expect(200);
      expect(await postOf('games-1')).toBe('2004857312345678901');
      expect(await postOf('football-1')).toBeNull();
      const [row] = await database
        .db!.collection('trial_reply_posts')
        .find()
        .toArray();
      expect(Object.keys(row).sort()).toEqual(['_id', 'packId', 'postId']);

      await save('https://example.com/a/status/1').expect(400);
      expect(await postOf('games-1')).toBe('2004857312345678901');

      await save('').expect(200);
      expect(await postOf('games-1')).toBeNull();
    });

    it('leaves a line in the activity log', async () => {
      const lines = await database
        .db!.collection('admin_audit_log')
        .find({ action: 'TrialReplyPostAdminController.save', outcome: 'ok' })
        .toArray();
      expect(lines.length).toBeGreaterThan(0);
      expect(lines[0].params).toEqual({ packId: 'games-1' });
    });

    it('refuses a pack that is not a pack id', async () => {
      await save(LINK, admin, 'Games%201').expect(400);
      await request(app.getHttpServer())
        .get('/trial-reply-posts/Games%201')
        .expect(400);
    });
  });
});

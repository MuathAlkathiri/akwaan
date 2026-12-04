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

const SUITE = 'admin_audit';
const ADMIN = '700000000000000000000002';

describe('Admin audit log HTTP integration', () => {
  let app: INestApplication;
  let database: Connection;
  let admin: string;
  let user: string;

  beforeAll(async () => {
    database = await connectTestDatabase(SUITE);
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    // A permanent deletion committed an hour ago.
    await database.db!.collection('admin_deletion_log').insertOne({
      requestId: 'req-1',
      operation: 'permanent_delete',
      entity: {
        kind: 'scope',
        id: '700000000000000000000099',
        name: 'الدوري السعودي',
      },
      actor: {
        id: ADMIN,
        email: fixtureCredentials.admin.email,
        role: 'admin',
      },
      previewFingerprint: 'f',
      options: {},
      counts: { contentItems: 12 },
      affectedIds: {},
      unreferencedMediaCandidates: [],
      committedAt: new Date(Date.now() - 3_600_000),
    });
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

  const log = () => database.db!.collection('admin_audit_log');

  it('is for admins only', async () => {
    await request(app.getHttpServer()).get('/admin/audit-log').expect(401);
    await request(app.getHttpServer())
      .get('/admin/audit-log')
      .set('Authorization', `Bearer ${user}`)
      .expect(403);
  });

  it('records an admin write, without its body', async () => {
    await request(app.getHttpServer())
      .post('/admin/discount-codes')
      .set('Authorization', `Bearer ${admin}`)
      .send({ code: 'EID-AUDIT', percentOff: 20, note: 'private note' })
      .expect(201);
    const row = await log().findOne({
      action: 'DiscountCodesAdminController.create',
    });
    expect(row).toMatchObject({
      actor: {
        id: ADMIN,
        email: fixtureCredentials.admin.email,
        name: 'Integration Admin',
      },
      area: 'sales',
      method: 'POST',
      outcome: 'ok',
      status: null,
    });
    expect(JSON.stringify(row)).not.toContain('private note');
  });

  it('records a write that failed, with its status', async () => {
    await request(app.getHttpServer())
      .patch('/admin/discount-codes/NOPE-CODE/active')
      .set('Authorization', `Bearer ${admin}`)
      .send({ active: false })
      .expect(404);
    const row = await log().findOne({
      action: 'DiscountCodesAdminController.setActive',
    });
    expect(row).toMatchObject({
      outcome: 'failed',
      status: 404,
      params: { code: 'NOPE-CODE' },
    });
  });

  it('leaves out reads, players, and admin POSTs that change nothing', async () => {
    const before = await log().countDocuments();
    await request(app.getHttpServer())
      .get('/admin/discount-codes')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    await request(app.getHttpServer())
      .post('/tokens/redeem')
      .set('Authorization', `Bearer ${user}`)
      .send({ code: 'NOT-A-CODE' });
    await request(app.getHttpServer())
      .post('/admin/worlds/validate-match-selection')
      .set('Authorization', `Bearer ${admin}`)
      .send({});
    expect(await log().countDocuments()).toBe(before);
  });

  it('lists both logs in Arabic, newest first, with filters', async () => {
    const response = await request(app.getHttpServer())
      .get('/admin/audit-log')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    const { rows, actors, nextBefore } = response.body.data;
    expect(rows.map((row: { label: string }) => row.label)).toEqual([
      'غيّر حالة كود خصم',
      'أنشأ كود خصم',
      'حذف نطاق نهائيًا',
    ]);
    expect(rows[2].deletion).toMatchObject({
      entity: { name: 'الدوري السعودي' },
      counts: { contentItems: 12 },
    });
    expect(actors).toEqual([
      {
        id: ADMIN,
        email: fixtureCredentials.admin.email,
        name: 'Integration Admin',
      },
    ]);
    expect(nextBefore).toBeNull();

    const failed = await request(app.getHttpServer())
      .get('/admin/audit-log?outcome=failed')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    expect(failed.body.data.rows).toHaveLength(1);

    const sales = await request(app.getHttpServer())
      .get('/admin/audit-log?area=sales&limit=1')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    expect(sales.body.data.rows).toHaveLength(1);
    expect(sales.body.data.nextBefore).not.toBeNull();
  });

  it('keeps rows a year, by a TTL index', async () => {
    const indexes = await log().indexes();
    expect(
      indexes.find((index) => index.key.at === 1)?.expireAfterSeconds,
    ).toBe(365 * 24 * 60 * 60);
  });
});

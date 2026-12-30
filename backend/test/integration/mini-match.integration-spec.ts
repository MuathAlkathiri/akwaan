import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { UpdateParticipantPresence } from '../../src/modules/live-game-sessions/application/update-participant-presence.use-case';
import { MiniMatchSweeper } from '../../src/modules/match/application/mini-match.sweeper';
import {
  fixtureCredentials,
  seedIntegrationFixtures,
} from '../fixtures/integration.fixture';
import { seedMiniMatchWorld } from '../fixtures/mini-match.fixture';
import { loginForToken } from '../helpers/auth-helper';
import { createIntegrationTestApp } from '../helpers/test-app';
import {
  connectTestDatabase,
  isolatedTestDatabaseUri,
  resetTestDatabase,
} from '../helpers/test-database';

interface Seat {
  sessionId: string;
  participantId: string;
  credential: string;
  joinCode?: string;
  snapshot: Record<string, any>;
}

/** «أكوان مصغّر» over HTTP: no account, no TV, two phones. */
describe('mini match', () => {
  let app: INestApplication;
  let database: Connection;
  let admin: string;
  let worldId: string;
  let scopeIds: string[];

  const http = () => request(app.getHttpServer());
  const data = (response: request.Response) =>
    (response.body?.data ?? response.body) as Record<string, any>;
  const codeOf = (response: request.Response) =>
    String(response.body?.code ?? response.body?.error?.code);

  beforeAll(async () => {
    database = await connectTestDatabase('mini-match');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: {
        MONGODB_URI: isolatedTestDatabaseUri('mini-match'),
        MINI_MATCH_ENABLED: 'true',
      },
      contentCheckAtCreation: true,
    });
    admin = await loginForToken(app, fixtureCredentials.admin);
    ({ worldId, scopeIds } = await seedMiniMatchWorld(
      async (method, path, body) => {
        const response = await http()
          [method](path)
          .set('Authorization', `Bearer ${admin}`)
          .send(body);
        if (response.status >= 300) {
          throw new Error(`${path}: ${JSON.stringify(response.body)}`);
        }
        return { id: String(data(response).id) };
      },
    ));
  }, 120_000);

  afterAll(async () => {
    delete process.env.MINI_MATCH_ENABLED;
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  const open = (body: Record<string, unknown> = {}) =>
    http()
      .post('/mini-match')
      .send({
        phoneId: randomUUID(),
        worldId,
        selectedScopeIds: scopeIds.slice(0, 4),
        displayName: 'نورة',
        requestId: randomUUID(),
        ...body,
      });
  const join = (code: string, displayName: string) =>
    http()
      .post(`/live-game-session-join/${code}`)
      .send({ displayName, joinRequestId: randomUUID() });
  const act = (
    seat: Seat,
    path: string,
    body: Record<string, unknown> = {},
    sessionId = seat.sessionId,
  ) =>
    http()
      .post(`/live-game-sessions/${sessionId}/${path}`)
      .set('Authorization', `Bearer ${seat.credential}`)
      .send(body);

  /** Two seated, connected players. */
  const room = async (phoneId: string = randomUUID()) => {
    const first = data(await open({ phoneId }).expect(201)) as Seat;
    const friend = data(
      await join(String(first.joinCode), 'فهد').expect(201),
    ) as Seat;
    const presence = app.get(UpdateParticipantPresence, { strict: false });
    for (const seat of [first, friend]) {
      await presence.connected(
        seat.sessionId,
        seat.participantId,
        `socket-${seat.participantId}`,
      );
    }
    return { first, friend };
  };

  it('opens a one-World room for a phone and charges nobody', async () => {
    const seat = data(await open().expect(201)) as Seat;
    expect(seat.joinCode).toBeTruthy();
    expect(seat.credential).toBeTruthy();
    expect(seat.snapshot.screens).toBe('phones');
    expect(seat.snapshot.hostParticipantId).toBe(seat.participantId);
    expect(seat.snapshot.match.unified.board.totalPositionCount).toBe(4);
    expect(JSON.stringify(seat.snapshot)).not.toContain('phone:');
    expect(
      await database.collection('token_ledger').countDocuments({
        accountId: /^phone:/,
      }),
    ).toBe(0);
    expect(
      await database.collection('free_match_claims').countDocuments({
        accountId: /^phone:/,
      }),
    ).toBe(0);
  });

  it('is closed while the switch is off', async () => {
    const { first } = await room();
    process.env.MINI_MATCH_ENABLED = 'false';
    try {
      expect(data(await http().get('/mini-match').expect(200))).toEqual({
        enabled: false,
        worldSlugs: [],
      });
      await open().expect(404);
      await act(first, 'mini-match/begin').expect(404);
    } finally {
      process.env.MINI_MATCH_ENABLED = 'true';
    }
  });

  it('names the sides after the players and begins only for the first', async () => {
    const { first, friend } = await room();
    expect(
      friend.snapshot.teams.map((team: { name: string }) => team.name),
    ).toEqual(['نورة', 'فهد']);
    await act(friend, 'mini-match/begin').expect(403);
    await act(friend, 'mini-match/scopes', {
      commandId: randomUUID(),
      expectedMatchRevision: friend.snapshot.match.revision,
      selectedScopeIds: scopeIds.slice(1, 5),
    }).expect(403);
    const begun = data(await act(first, 'mini-match/begin').expect(200));
    expect(begun.status).toBe('active');
    // A second press changes nothing.
    await act(first, 'mini-match/begin').expect(200);
  });

  it('lets the first player change the Scopes before it begins', async () => {
    const { first } = await room();
    const current = data(await act(first, 'mini-match/begin', {}));
    expect(current.status).toBe('active');
    const { first: other } = await room();
    const changed = data(
      await act(other, 'mini-match/scopes', {
        commandId: randomUUID(),
        expectedMatchRevision: other.snapshot.match.revision,
        selectedScopeIds: scopeIds.slice(1, 5),
      }).expect(200),
    );
    expect(JSON.stringify(changed.match.unified)).toContain(scopeIds[4]);
  });

  it('will not begin alone', async () => {
    const seat = data(await open().expect(201)) as Seat;
    const refused = await act(seat, 'mini-match/begin').expect(400);
    expect(codeOf(refused)).toBe('MINI_MATCH_WAITING_FOR_FRIEND');
  });

  it('plays one game per phone a day, and an unanswered link costs nothing', async () => {
    const phoneId = randomUUID();
    await open({ phoneId }).expect(201);
    const { first } = await room(phoneId);
    const { first: second } = await room(phoneId);
    await act(first, 'mini-match/begin').expect(200);
    const refused = await act(second, 'mini-match/begin').expect(400);
    expect(codeOf(refused)).toBe('MINI_MATCH_DAY_USED');
    expect(codeOf(await open({ phoneId }).expect(400))).toBe(
      'MINI_MATCH_DAY_USED',
    );
  });

  it('refuses a third person, and a thief typing a player’s name', async () => {
    const { first } = await room();
    const third = await join(String(first.joinCode), 'ريم').expect(409);
    expect(codeOf(third)).toBe('SESSION_FULL');
    await join(String(first.joinCode), 'فهد').expect(409);
  });

  it('refuses a credential of another room, and a changed side', async () => {
    const one = await room();
    const two = await room();
    for (const path of ['begin', 'continue', 'end']) {
      await act(
        one.first,
        `mini-match/${path}`,
        {},
        two.first.sessionId,
      ).expect(403);
    }
    await http()
      .get(`/live-game-sessions/${two.first.sessionId}`)
      .set('Authorization', `Bearer ${one.first.credential}`)
      .expect((response) => {
        if (response.status < 400) throw new Error('another room was read');
      });
    await http()
      .post(`/live-game-participants/${one.first.participantId}/team`)
      .set('Authorization', `Bearer ${one.first.credential}`)
      .send({
        teamId: one.first.snapshot.teams[1].id,
        expectedRevision: 1,
        commandId: randomUUID(),
      })
      .expect((response) => {
        if (response.status < 400) throw new Error('a side was changed');
      });
  });

  it('ends early only when the other player has gone', async () => {
    const { first, friend } = await room();
    await act(first, 'mini-match/begin').expect(200);
    expect(codeOf(await act(friend, 'mini-match/end').expect(400))).toBe(
      'MINI_MATCH_OPPONENT_PRESENT',
    );
    expect(codeOf(await act(friend, 'mini-match/continue').expect(400))).toBe(
      'MINI_MATCH_NOT_FINISHED',
    );
    await database.collection('live_session_presence').updateMany(
      { sessionId: first.sessionId, participantId: first.participantId },
      {
        $set: {
          connections: [],
          lastSeenAt: new Date(Date.now() - 121_000),
        },
      },
    );
    const ended = data(await act(friend, 'mini-match/end').expect(200));
    expect(ended.status).toBe('cancelled');
  });

  it('pauses القنبلة when a player drops and resumes when they are back', async () => {
    const { first, friend } = await room();
    let snapshot = data(await act(first, 'mini-match/begin').expect(200));
    const picker = snapshot.teams.findIndex(
      (team: { id: string }) =>
        team.id === snapshot.match.unified.selectingTeamId,
    );
    const seat = picker === 0 ? first : friend;
    snapshot = data(
      await act(seat, 'match/unified/challenges/pick', {
        commandId: randomUUID(),
        expectedMatchRevision: snapshot.match.revision,
        occurrenceIndex: 0,
        slotKey: 'slot_1',
      }).expect(201),
    );
    snapshot = data(
      await act(seat, 'match/unified/challenges/start', {
        commandId: randomUUID(),
        expectedMatchRevision: snapshot.match.revision,
      }).expect(201),
    );
    expect(snapshot.match.stage.key).toBe('challenge');

    const presence = app.get(UpdateParticipantPresence, { strict: false });
    const sweeper = app.get(MiniMatchSweeper, { strict: false });
    const matchRow = () =>
      database
        .collection('matches')
        .findOne({ liveSessionId: first.sessionId });
    await presence.disconnected(
      friend.sessionId,
      friend.participantId,
      `socket-${friend.participantId}`,
    );
    await sweeper.sweep();
    expect((await matchRow())?.stage).toBe('challenge');
    await database
      .collection('live_session_presence')
      .updateOne(
        { sessionId: friend.sessionId, participantId: friend.participantId },
        { $set: { lastSeenAt: new Date(Date.now() - 11_000) } },
      );
    await sweeper.sweep();
    expect((await matchRow())?.pausedChallenge).toBeTruthy();

    await presence.connected(friend.sessionId, friend.participantId, 'back');
    await sweeper.sweep();
    const resumed = await matchRow();
    expect(resumed?.stage).toBe('challenge');
    expect(resumed?.pausedChallenge).toBeFalsy();
  });

  it('refuses a World that is not open yet', async () => {
    const refused = await open({ worldId: 'ffffffffffffffffffffffff' }).expect(
      400,
    );
    expect(codeOf(refused)).toBe('MINI_MATCH_WORLD_UNAVAILABLE');
  });
});

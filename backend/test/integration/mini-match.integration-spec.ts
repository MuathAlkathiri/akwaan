import { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Types, type Connection, type Model } from 'mongoose';
import { io as connectClient, type Socket } from 'socket.io-client';
import request from 'supertest';
import { UpdateParticipantPresence } from '../../src/modules/live-game-sessions/application/update-participant-presence.use-case';
import { miniMatchControllerId } from '../../src/modules/match/domain/mini-match';
import { PublicJoinRateLimiter } from '../../src/modules/live-game-sessions/infrastructure/public-join-rate-limiter';
import { ContentItem } from '../../src/modules/world-content/schemas/content-item.schema';
import { MiniMatchSweeper } from '../../src/modules/match/application/mini-match.sweeper';
import {
  fixtureCredentials,
  seedIntegrationFixtures,
} from '../fixtures/integration.fixture';
import {
  MINI_OWN_CHALLENGES,
  seedMiniMatchWorld,
} from '../fixtures/mini-match.fixture';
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
  const types: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const data = (response: request.Response) =>
    (response.body?.data ?? response.body) as Record<string, any>;
  const codeOf = (response: request.Response) =>
    String(response.body?.code ?? response.body?.error?.code);

  const send: Parameters<typeof seedMiniMatchWorld>[0] = async (
    method,
    path,
    body,
  ) => {
    const response = await http()
      [method](path)
      .set('Authorization', `Bearer ${admin}`)
      .send(body);
    if (response.status >= 300) {
      throw new Error(`${path}: ${JSON.stringify(response.body)}`);
    }
    return { id: String(data(response).id) };
  };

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
      send,
      undefined,
      undefined,
      undefined,
      undefined,
      types,
    ));
  }, 120_000);

  // Every room here comes from one address: more than an hour allows it.
  beforeEach(() =>
    (
      app.get(PublicJoinRateLimiter, { strict: false }) as unknown as {
        attempts: Map<string, number[]>;
      }
    ).attempts.clear(),
  );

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
  const join = (code: string, displayName: string, requestedTeamId?: string) =>
    http()
      .post(`/live-game-session-join/${code}`)
      .send({
        displayName,
        joinRequestId: randomUUID(),
        ...(requestedTeamId ? { requestedTeamId } : {}),
      });
  const resolve = (code: string) =>
    http().get(`/live-game-session-join/${code}`);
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

  it('refuses a thief typing a player’s name', async () => {
    const { first } = await room();
    const resolved = data(await resolve(String(first.joinCode)).expect(200));
    await join(
      String(first.joinCode),
      'فهد',
      resolved.teams[0].id as string,
    ).expect(409);
  });

  it('seats two without asking, lets the next ones pick, and closes at eight', async () => {
    const first = data(await open().expect(201)) as Seat;
    const code = String(first.joinCode);
    expect(data(await resolve(code).expect(200))).toMatchObject({
      assignmentPolicy: 'balanced',
      teams: [],
      teamCapacity: 4,
      maximumParticipantCount: 8,
    });
    await join(code, 'فهد').expect(201);

    const choice = data(await resolve(code).expect(200));
    expect(choice.assignmentPolicy).toBe('explicit');
    expect(
      choice.teams.map((team: { name: string; playerCount: number }) => [
        team.name,
        team.playerCount,
      ]),
    ).toEqual([
      ['الأزرق', 1],
      ['الوردي', 1],
    ]);
    // A friend chooses whose side to be on, so the page says who is where.
    expect(
      choice.teams.map((team: { playerNames: string[] }) => team.playerNames),
    ).toEqual([['نورة'], ['فهد']]);
    expect(codeOf(await join(code, 'ريم').expect(400))).toBe(
      'TEAM_SELECTION_REQUIRED',
    );
    const [blue, pink] = choice.teams.map((team: { id: string }) => team.id);
    for (const name of ['ريم', 'سعد', 'هند']) {
      await join(code, name, blue).expect(201);
    }
    expect(codeOf(await join(code, 'علي', blue).expect(409))).toBe('TEAM_FULL');
    // Two in the same second: both get in.
    await Promise.all(
      ['علي', 'لمى'].map((name) => join(code, name, pink).expect(201)),
    );
    const eighth = data(await join(code, 'بدر', pink).expect(201)) as Seat;
    expect(
      eighth.snapshot.teams.map((team: { name: string }) => team.name),
    ).toEqual(['الأزرق', 'الوردي']);
    expect(codeOf(await join(code, 'زائد', pink).expect(409))).toBe(
      'SESSION_FULL',
    );
    await act(first, 'mini-match/begin').expect(200);
    expect(codeOf(await resolve(code).expect(409))).toBe('SESSION_STARTED');
  });

  it('closes the room to latecomers once the game has begun', async () => {
    const { first } = await room();
    await act(first, 'mini-match/begin').expect(200);
    expect(codeOf(await join(String(first.joinCode), 'ريم').expect(409))).toBe(
      'SESSION_STARTED',
    );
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

  describe('when the Scopes are short of «مين أقرب»', () => {
    /** The app's own model: an Admin's change, which is seen at once. */
    const items = () =>
      app.get<Model<ContentItem>>(getModelToken(ContentItem.name));
    /** Only these Scopes keep their «مين أقرب» questions. */
    const keepClosestIn = (kept: string[]) =>
      items().updateMany(
        {
          'answerPayload.mode': 'closest',
          scopeId: {
            $in: scopeIds
              .filter((id) => !kept.includes(id))
              .map((id) => new Types.ObjectId(id)),
          },
        },
        { $set: { status: 'archived' } },
      );
    const draw = (body: Record<string, unknown> = {}) =>
      http()
        .post('/mini-match/scopes')
        .send({ phoneId: randomUUID(), worldId, ...body });

    afterEach(() =>
      items().updateMany(
        { 'answerPayload.mode': 'closest' },
        { $set: { status: 'ready' } },
      ),
    );

    it('draws only four that can play all four challenges', async () => {
      await keepClosestIn([scopeIds[4]]);
      for (let turn = 0; turn < 6; turn += 1) {
        const drawn = data(await draw().expect(200)).selectedScopeIds;
        expect(new Set(drawn).size).toBe(4);
        expect(drawn).toContain(scopeIds[4]);
        const seat = data(
          await open({ selectedScopeIds: drawn }).expect(201),
        ) as Seat;
        expect(
          seat.snapshot.match.unified.board.positions.map(
            (one: { unavailableReason?: string }) => one.unavailableReason,
          ),
        ).not.toContain('content_short');
      }
    });

    it('refuses a short set before the room, and keeps the phone its game', async () => {
      await keepClosestIn([scopeIds[4]]);
      const phoneId = randomUUID();
      const refused = await open({ phoneId }).expect(400);
      expect(codeOf(refused)).toBe('MATCH_SCOPE_CONTENT_SHORT');
      expect(
        await database.collection('mini_match_days').countDocuments({
          phoneKey: miniMatchControllerId(phoneId),
        }),
      ).toBe(0);
      await items().updateMany(
        { 'answerPayload.mode': 'closest' },
        { $set: { status: 'ready' } },
      );
      const { first } = await room(phoneId);
      await act(first, 'mini-match/begin').expect(200);
    });

    it('refuses changing to a short set in the room, naming the Scope', async () => {
      const { first } = await room();
      await keepClosestIn([scopeIds[0]]);
      const refused = await act(first, 'mini-match/scopes', {
        commandId: randomUUID(),
        expectedMatchRevision: first.snapshot.match.revision,
        selectedScopeIds: scopeIds.slice(1, 5),
      }).expect(400);
      expect(codeOf(refused)).toBe('MATCH_SCOPE_CONTENT_SHORT');
      expect(JSON.stringify(refused.body)).toContain('ما فيه أسئلة كافية');
    });

    it('says so when no four can play this World', async () => {
      await keepClosestIn([]);
      const refused = await draw().expect(400);
      expect(codeOf(refused)).toBe('MINI_MATCH_NO_SCOPES');
    });
  });

  it.each([
    ['anime', 'world-1785615381449'],
    ['food', 'food'],
    ['puzzles', 'world-1786388973542'],
    ['games', 'world-1785784447249'],
    ['animals', 'animals'],
    ['movies', 'world-1787503885931'],
    ['music', 'music'],
  ])(
    'opens %s with four Scopes that can play all four challenges',
    async (key, slug) => {
      const own = await seedMiniMatchWorld(
        send,
        undefined,
        slug,
        undefined,
        MINI_OWN_CHALLENGES[key],
        types,
      );
      const drawn = data(
        await http()
          .post('/mini-match/scopes')
          .send({ phoneId: randomUUID(), worldId: own.worldId })
          .expect(200),
      ).selectedScopeIds as string[];
      expect(new Set(drawn).size).toBe(4);
      const seat = data(
        await open({ worldId: own.worldId, selectedScopeIds: drawn }).expect(
          201,
        ),
      ) as Seat;
      expect(
        seat.snapshot.match.unified.board.positions.map(
          (one: { unavailableReason?: string }) => one.unavailableReason,
        ),
      ).not.toContain('content_short');
    },
    60_000,
  );

  it('refuses a World that is not open yet', async () => {
    const refused = await open({ worldId: 'ffffffffffffffffffffffff' }).expect(
      400,
    );
    expect(codeOf(refused)).toBe('MINI_MATCH_WORLD_UNAVAILABLE');
  });

  describe('the chat', () => {
    const sockets: Socket[] = [];
    beforeEach(() => {
      process.env.MINI_CHAT_ENABLED = 'true';
    });
    afterEach(() => {
      delete process.env.MINI_CHAT_ENABLED;
      sockets.splice(0).forEach((socket) => socket.disconnect());
    });

    /** A phone as the site connects it, and everything it was ever sent. */
    const phone = async (seat: Seat, asks = seat.sessionId) => {
      const address = (await app.getUrl()).replace('[::1]', '127.0.0.1');
      const socket = connectClient(`${address}/live-game-sessions`, {
        auth: { token: seat.credential },
        transports: ['websocket'],
        reconnection: false,
      });
      sockets.push(socket);
      const sent: unknown[][] = [];
      socket.onAny((...event: unknown[]) => sent.push(event));
      await new Promise((resolve) => socket.once('connect', () => resolve(0)));
      await socket.emitWithAck('live-session:participant-subscribe', {
        sessionId: seat.sessionId,
      });
      const answer = new Promise<unknown[]>((resolve) =>
        socket.onAny((...event: unknown[]) => {
          if (/^chat:(recent|refused|off)$/.test(String(event[0]))) {
            resolve(event);
          }
        }),
      );
      socket.emit('chat:join', { sessionId: asks });
      const [event, recent] = await answer;
      return {
        socket,
        sent,
        event,
        recent: ((recent ?? []) as { text: string }[]).map(({ text }) => text),
        say: (to: string, text: string) =>
          socket.emitWithAck('chat:send', { to, text }),
      };
    };
    const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
    const three = async () => {
      const { first, friend } = await room();
      const [blue] = first.snapshot.teams as { id: string }[];
      const mate = data(
        await join(String(first.joinCode), 'سارة', blue.id).expect(201),
      ) as Seat;
      return { first, friend, mate };
    };

    it('sends a team its own message and nobody else, live or on coming back', async () => {
      const { first, friend, mate } = await three();
      const [noura, fahd] = await Promise.all([phone(first), phone(friend)]);
      expect(await noura.say('all', 'كلام-للكل')).toEqual({ ok: true });
      expect(await noura.say('team', 'سر-الأزرق')).toEqual({ ok: true });
      const sara = await phone(mate);
      expect(sara.recent).toEqual(['كلام-للكل', 'سر-الأزرق']);
      expect(await fahd.say('team', 'سر-الوردي')).toEqual({ ok: true });
      await settle();
      fahd.socket.disconnect();
      const again = await phone(friend);
      expect(again.recent).toEqual(['كلام-للكل', 'سر-الوردي']);
      for (const one of [fahd, again]) {
        expect(JSON.stringify(one.sent)).not.toContain('سر-الأزرق');
      }
      for (const one of [noura, sara]) {
        expect(JSON.stringify(one.sent)).not.toContain('سر-الوردي');
      }
    });

    it('is never written to the database', async () => {
      const { first, friend } = await room();
      const noura = await phone(first);
      await phone(friend);
      await noura.say('all', 'ما-ينحفظ');
      await settle();
      const collections = await database.db!.collections();
      expect(collections.length).toBeGreaterThan(5);
      for (const collection of collections) {
        const rows = await collection.find({}).toArray();
        expect(JSON.stringify(rows)).not.toContain('ما-ينحفظ');
      }
    });

    it('is shut to another room, and everywhere while it is switched off', async () => {
      const [here, there] = [await room(), await room()];
      const outsider = await phone(here.first, there.first.sessionId);
      expect(outsider.event).toBe('chat:refused');
      expect(await outsider.say('all', 'هلا')).toEqual({
        ok: false,
        code: 'CHAT_NOT_SEATED',
      });
      process.env.MINI_CHAT_ENABLED = 'false';
      expect((await phone(here.friend)).event).toBe('chat:off');
    });
  });
});

import crypto from 'crypto';
import request from 'supertest';
import { io as connectClient, Socket } from 'socket.io-client';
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
import { productionMechanicFixture } from '../fixtures/production-mechanic.fixture';
import { loginForToken } from '../helpers/auth-helper';
import { giveMatchTokens } from '../helpers/match-tokens';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  ERASER_SLUG,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import { CLOSEST_MODE_KEY } from '../../src/modules/live-game-sessions/domain/closest-gameplay.plugin';
import { BOMB_MODE_KEY } from '../../src/modules/live-game-sessions/domain/bomb-gameplay.plugin';
import { RYO_MODE_KEY } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import { LiveGameSessionSnapshot } from '../../src/modules/live-game-sessions/application/live-game-session.snapshot';
import { LiveSessionActor } from '../../src/modules/live-game-sessions/application/live-session-actor';
import {
  MarkSessionReady,
  StartLiveGameSession,
} from '../../src/modules/live-game-sessions/application/live-session-lifecycle.use-cases';
import { CreateSessionJoinAccess } from '../../src/modules/live-game-sessions/application/live-session-join-access.use-cases';
import {
  JoinLiveSession,
  SetParticipantReadiness,
} from '../../src/modules/live-game-sessions/application/live-participant.use-cases';
import { UpdateParticipantPresence } from '../../src/modules/live-game-sessions/application/update-participant-presence.use-case';
import { GameplayDeadlineScheduler } from '../../src/modules/live-game-sessions/application/gameplay-deadline.scheduler';
import { GetGameplayRuntime } from '../../src/modules/live-game-sessions/application/gameplay-runtime.queries';
import { GameplayRuntimeSocketFacade } from '../../src/modules/live-game-sessions/application/gameplay-runtime.socket-facade';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import {
  EraserRoundResult,
  EraserWord,
} from '../../src/modules/live-game-sessions/domain/eraser-gameplay.plugin';
import { ParticipantCredentialService } from '../../src/modules/live-game-sessions/application/participant-credential.service';
import { EraserDrawingService } from '../../src/modules/live-game-sessions/application/eraser-drawing.service';
import { DrawingOp } from '../../src/modules/live-game-sessions/domain/eraser-canvas';
import { readyDrawingFor } from '../../src/modules/live-game-sessions/domain/eraser-ready-drawings';
import { MatchStage } from '../../src/modules/match/domain/match.constants';

/**
 * «رسمسح» end to end: a real database, the production scheduler, and a real
 * socket for every phone and for the TV.
 *
 * The unit tests hold the rules. What only this tier can show: which device is
 * ever sent the word, by any event; that one drawing is the same on every
 * screen; that a phone that lies gains nothing; and that a server that goes away
 * in the middle of a round comes back with the drawing.
 */

type MatchSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']>;
};

const SLOT = WorldChallengeSlotKey.SLOT_1;
const SWITCH = 'ERASER_ENABLED';
/** Eight the character can draw, for teams of one, and four it cannot. */
const WORDS = [
  'شمس',
  'قمر',
  'طيّارة',
  'صاروخ',
  'قطار',
  'كاميرا',
  'ساعة',
  'مفتاح',
  'فانوس',
  'خيمة',
  'بئر',
  'مسبحة',
];
const alias = (index: number) => `اسم ثاني ${'أبتثجحخدذرزس'[index]}`;

describe('رسمسح lifecycle integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];
  const before = process.env[SWITCH];
  const phones: Phone[] = [];

  const uuid = () => crypto.randomUUID();
  const wait = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  const boot = () =>
    createIntegrationTestApp({
      env: {
        MONGODB_URI: isolatedTestDatabaseUri('eraser-lifecycle'),
        [SWITCH]: 'true',
      },
    });

  beforeAll(async () => {
    database = await connectTestDatabase('eraser-lifecycle');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await boot();
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = String(
      unwrap<{ id: string }>(await bearer(http().get('/auth/me')).expect(200))
        .id,
    );
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds } = await seedWorld());
  }, 240_000);

  beforeEach(async () => {
    process.env[SWITCH] = 'true';
    await database.collection('content_exposures').deleteMany({});
  });
  // A Match left in the middle would play on by itself, and spend words that
  // the next test's Match, on the same account, has drawn.
  afterEach(async () => {
    for (const phone of phones.splice(0)) phone.socket.disconnect();
    await wait(300);
    await database.collection('gameplay_runtimes').deleteMany({});
    const scheduler = app.get(GameplayDeadlineScheduler);
    for (const id of scheduler.retainedSessionIds()) scheduler.forget(id);
    app.get(EraserDrawingService).stop();
  });

  afterAll(async () => {
    if (before === undefined) delete process.env[SWITCH];
    else process.env[SWITCH] = before;
    app?.get(GameplayDeadlineScheduler)?.onModuleDestroy();
    await app?.close();
    if (database) await resetTestDatabase(database);
    await database?.close();
  });

  const http = () => request(app.getHttpServer());
  const bearer = <T extends request.Test>(value: T): T =>
    value.set('Authorization', `Bearer ${token}`) as T;
  const unwrap = <T>(response: request.Response): T =>
    (response.body?.data ?? response.body) as T;

  const seedWorld = async () => {
    const type = async (slug: string) => {
      const response = await bearer(http().post('/admin/challenge-types')).send(
        productionMechanicFixture(slug, { status: WorldContentStatus.ACTIVE }),
      );
      if (response.status !== 201)
        throw new Error(
          `${slug}: ${response.status} ${JSON.stringify(response.body)}`,
        );
      return response.body.data as { id: string };
    };
    const eraser = await type(ERASER_SLUG);
    const ryo = await type(RYO_MODE_KEY);
    const closest = await type(CLOSEST_MODE_KEY);
    const bomb = await type(BOMB_MODE_KEY);
    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'كشكول', slug: 'eraser-world' })
        .expect(201)
    ).body.data as { id: string };
    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = (
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `كشكول ${index + 1}`,
            slug: `eraser-scope-${index + 1}`,
            status: WorldContentStatus.ACTIVE,
          })
          .expect(201)
      ).body.data as { id: string };
      scopes.push(String(scope.id));
    }
    for (const [index, [challengeTypeId, slotKey]] of [
      [eraser.id, SLOT],
      [ryo.id, WorldChallengeSlotKey.SLOT_2],
      [closest.id, WorldChallengeSlotKey.SLOT_3],
      [bomb.id, WorldChallengeSlotKey.SLOT_4],
    ].entries()) {
      await bearer(
        http().post(`/admin/worlds/${world.id}/challenge-configurations`),
      )
        .send({ challengeTypeId, slotKey, isEnabled: true, sortOrder: index })
        .expect(201);
    }
    for (const [index, word] of WORDS.entries()) {
      const created = await bearer(http().post('/admin/content-items')).send({
        scopeId: scopes[index % 4],
        prompt: { ar: 'ارسموا الكلمة' },
        compatibleChallengeTypeIds: [eraser.id],
        answerPayload: { mode: ChallengeAnswerMode.ERASER },
        mechanicPayload: {
          variant: 'eraser',
          word,
          accepted: [alias(index)],
          difficulty: ['easy', 'medium', 'hard'][index % 3],
        },
        status: ContentItemStatus.READY,
      });
      if (created.status !== 201)
        throw new Error(
          `word: ${created.status} ${JSON.stringify(created.body)}`,
        );
    }
    for (const [scopeIndex, scopeId] of scopes.entries()) {
      for (let copy = 0; copy < 3; copy += 1) {
        const label = `p${scopeIndex}-${copy}`;
        await bearer(http().post('/admin/content-items'))
          .send({
            scopeId,
            prompt: { ar: `أقرب ${label}` },
            compatibleChallengeTypeIds: [closest.id],
            answerPayload: {
              mode: ChallengeAnswerMode.CLOSEST,
              correctValue: 42,
            },
            mechanicPayload: {
              closestSlider: {
                mode: 'numeric-range',
                min: 0,
                max: 100,
                step: 1,
              },
            },
            status: ContentItemStatus.READY,
          })
          .expect(201);
        await bearer(http().post('/admin/content-items'))
          .send({
            scopeId,
            prompt: { ar: `قنبلة ${label}` },
            compatibleChallengeTypeIds: [bomb.id],
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: [`قنبلة-${label}`],
            },
            status: ContentItemStatus.READY,
          })
          .expect(201);
        await bearer(http().post('/admin/content-items'))
          .send({
            scopeId,
            prompt: { ar: `خصم ${label}` },
            compatibleChallengeTypeIds: [ryo.id],
            answerPayload: {
              mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
              options: [
                { id: 'yes', label: { ar: 'صح' } },
                { id: 'no', label: { ar: 'خطأ' } },
              ],
              correctOptionId: 'yes',
            },
            status: ContentItemStatus.READY,
          })
          .expect(201);
      }
    }
    await bearer(http().patch(`/admin/worlds/${world.id}`))
      .send({ status: WorldContentStatus.ACTIVE })
      .expect(200);
    return {
      worldId: String(world.id),
      scopeIds: scopes,
    };
  };

  const sessionRevision = async (sessionId: string) =>
    unwrap<{ revision: number }>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    ).revision;
  const runtimeRepository = () =>
    app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);
  const runtime = async (sessionId: string) =>
    (await runtimeRepository().findBySessionId(sessionId))!;
  const rawRuntime = (sessionId: string) =>
    database
      .collection('gameplay_runtimes')
      .findOne({ sessionId }, { sort: { createdAt: -1 } });
  const rawState = async (sessionId: string) => {
    const document = await rawRuntime(sessionId);
    return (document!.state as { runtimeState: Record<string, unknown> })
      .runtimeState;
  };
  const rounds = async (sessionId: string) =>
    JSON.parse(
      String((await rawState(sessionId)).resultsJson),
    ) as EraserRoundResult[];
  /** This session's own; an earlier test's room may still be playing. */
  const exposedCount = async (sessionId: string) =>
    database.collection('content_exposures').countDocuments({
      state: 'exposed',
      matchId: (await snapshot(sessionId)).match.id,
    });

  /** How many players each team has; one in either lets the character draw for it. */
  const startSession = async (playersPerTeam: [number, number] = [2, 2]) => {
    const created = unwrap<{ snapshot: LiveGameSessionSnapshot }>(
      await bearer(http().post('/live-game-sessions'))
        .send({
          modeKey: 'core-timed-turns',
          modeVersion: 1,
        })
        .expect(201),
    ).snapshot;
    const access = await app.get(CreateSessionJoinAccess).execute({
      sessionId: created.sessionId,
      actorId: controllerId,
      assignmentPolicy: 'explicit',
    });
    /** Team index → its players, in the order they joined. */
    const roster: LiveSessionActor[][] = [];
    for (const [teamIndex, team] of created.teams.entries()) {
      const members: LiveSessionActor[] = [];
      for (let seat = 0; seat < playersPerTeam[teamIndex]; seat += 1) {
        const joined = await app.get(JoinLiveSession).execute({
          joinCode: access.joinCode,
          displayName: `لاعب ${teamIndex + 1}-${seat + 1}`,
          requestedTeamId: team.id,
          joinRequestId: uuid(),
        });
        const actor: LiveSessionActor = {
          kind: 'participant',
          actorId: joined.participantId,
          sessionId: created.sessionId,
          participantId: joined.participantId,
          role: 'team-player',
          credentialVersion: 1,
        };
        await app
          .get(UpdateParticipantPresence)
          .connected(
            created.sessionId,
            joined.participantId,
            `socket-${joined.participantId}`,
          );
        await app.get(SetParticipantReadiness).execute({
          actor,
          ready: true,
          expectedRevision: await sessionRevision(created.sessionId),
          commandId: uuid(),
        });
        members.push(actor);
      }
      roster.push(members);
    }
    const ready = await app.get(MarkSessionReady).execute({
      sessionId: created.sessionId,
      actorId: controllerId,
      commandId: uuid(),
      expectedRevision: await sessionRevision(created.sessionId),
    });
    await app.get(StartLiveGameSession).execute({
      sessionId: created.sessionId,
      actorId: controllerId,
      commandId: uuid(),
      expectedRevision: ready.revision,
    });
    return {
      sessionId: created.sessionId,
      teamIds: created.teams.map((team) => team.id),
      roster,
    };
  };

  const matchRoute = (sessionId: string, path = '') =>
    `/live-game-sessions/${sessionId}/match${path}`;
  const snapshot = async (sessionId: string) =>
    unwrap<MatchSnapshot>(
      await bearer(http().get(matchRoute(sessionId))).expect(200),
    );
  const createMatch = async (sessionId: string) => {
    const created = await bearer(
      http().post(matchRoute(sessionId, '/unified')),
    ).send({
      occurrences: [0, 1, 2].map((occurrenceIndex) => ({
        occurrenceIndex,
        worldId,
        selectedScopeIds: scopeIds,
      })),
    });
    if (created.status !== 201)
      throw new Error(
        `match: ${created.status} ${JSON.stringify(created.body)}`,
      );
  };
  const launch = async (sessionId: string) => {
    await createMatch(sessionId);
    let selectingTeamId = '';
    for (const path of ['prepare', 'launch']) {
      const current = await snapshot(sessionId);
      if (path === 'prepare')
        selectingTeamId = String(current.match.unified!.selectingTeamId);
      const response = await bearer(
        http().post(matchRoute(sessionId, `/unified/challenges/${path}`)),
      ).send({
        commandId: uuid(),
        expectedMatchRevision: current.match.revision,
        occurrenceIndex: 0,
        slotKey: SLOT,
        selectingTeamId,
      });
      if (response.status !== 201)
        throw new Error(
          `${path}: ${response.status} ${JSON.stringify(response.body)}`,
        );
    }
    return { selectingTeamId };
  };

  const controller = (): LiveSessionActor => ({
    kind: 'user',
    actorId: controllerId,
  });
  const present = async (sessionId: string) => {
    const current = await runtime(sessionId);
    const checkpoint = current.currentPresentationCheckpoint();
    await app.get(GameplayRuntimeSocketFacade).presentationReady(
      controller(),
      {
        sessionId,
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: current.revision,
        ...(checkpoint
          ? { presentationGeneration: checkpoint.generation }
          : {}),
      },
      'shared-screen-socket',
    );
  };
  const command = async (
    sessionId: string,
    actor: LiveSessionActor,
    commandType: string,
    payload: Record<string, number | string> = {},
  ) => {
    const current = await runtime(sessionId);
    return app.get(SubmitGameplayCommand).execute({
      sessionId,
      roundId: current.serialize().activeRound!.id,
      actor,
      commandId: uuid(),
      commandType,
      payload,
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: current.revision,
    });
  };

  const projection = async (sessionId: string, actor: LiveSessionActor) =>
    (await app.get(GetGameplayRuntime).execute(sessionId, actor)).gameplay!
      .modeState;

  /** Brings the server's next wake-up forward to now, and every other time of
   * the round by the same amount, then leaves the scheduler to find it. */
  const passTime = async (
    sessionId: string,
    until: (state: Record<string, unknown>) => boolean,
  ) => {
    const document = await rawRuntime(sessionId);
    const state = await rawState(sessionId);
    const shift = Date.parse(String(state.deadlineAt)) - Date.now() + 5;
    await database.collection('gameplay_runtimes').updateOne(
      { runtimeId: document!.runtimeId },
      {
        $set: Object.fromEntries(
          Object.entries(state)
            .filter(
              ([, value]) =>
                typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value),
            )
            .map(([key, value]) => [
              `state.runtimeState.${key}`,
              new Date(Date.parse(String(value)) - shift).toISOString(),
            ]),
        ),
      },
    );
    await app.get(GameplayDeadlineScheduler).synchronize(sessionId);
    return reach(sessionId, until);
  };
  const reach = async (
    sessionId: string,
    until: (state: Record<string, unknown>) => boolean,
  ) => {
    const limit = Date.now() + 10_000;
    for (;;) {
      const next = await rawState(sessionId);
      if (until(next)) return next;
      if (Date.now() > limit)
        throw new Error(`the server never moved on: ${String(next.phase)}`);
      await wait(50);
    }
  };

  type Session = Awaited<ReturnType<typeof startSession>>;
  interface Phone {
    actor: LiveSessionActor;
    socket: Socket;
    /** Everything this device was ever sent. */
    sent: unknown[][];
    /** The drawing as this device has it, by number. */
    log: DrawingOp[];
    room: string;
    refused: number;
    acks: number[];
    state: Record<string, unknown>;
  }

  /** A device as the site connects it: it subscribes, then joins the drawing. */
  const connect = async (
    sessionId: string,
    actor: LiveSessionActor,
  ): Promise<Phone> => {
    let auth = token;
    if (actor.kind === 'participant') {
      ({ credential: auth } = await app
        .get(ParticipantCredentialService)
        .issue({
          sessionId,
          participantId: actor.participantId,
          role: actor.role,
          credentialVersion: 1,
        } as never));
    }
    const socket = connectClient(
      `${(await app.getUrl()).replace('[::1]', '127.0.0.1')}/live-game-sessions`,
      { auth: { token: auth }, transports: ['websocket'], reconnection: false },
    );
    const phone: Phone = {
      actor,
      socket,
      sent: [],
      log: [],
      room: '',
      refused: 0,
      acks: [],
      state: {},
    };
    phones.push(phone);
    socket.onAny((...event: unknown[]) => phone.sent.push(event));
    socket.on('draw:replay', (replay) => {
      phone.room = replay.room;
      phone.state = replay.state;
      phone.log = [...phone.log.slice(0, replay.after), ...replay.ops];
    });
    socket.on('draw:op', (number: number, op: DrawingOp) => {
      phone.log[number - 1] = op;
    });
    socket.on('draw:state', (state) => (phone.state = state));
    socket.on('draw:refused', () => (phone.refused += 1));
    socket.on('draw:ack', (number: number) => phone.acks.push(number));
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    for (const event of [
      'live-session:subscribe',
      'live-session:runtime-subscribe',
    ]) {
      const ack: unknown = await socket.emitWithAck(event, { sessionId });
      phone.sent.push([event, ack]);
    }
    // The place `startSession` held for this phone. A player has room for two.
    if (actor.kind === 'participant')
      await app
        .get(UpdateParticipantPresence)
        .disconnected(
          sessionId,
          actor.participantId,
          `socket-${actor.participantId}`,
        );
    return phone;
  };
  const connectAll = async (session: Session) => {
    const all: Phone[] = [];
    for (const actor of [controller(), ...session.roster.flat()])
      all.push(await connect(session.sessionId, actor));
    return all;
  };
  const eventually = async (check: () => boolean, what: string) => {
    const limit = Date.now() + 5_000;
    while (!check()) {
      if (Date.now() > limit) throw new Error(`never happened: ${what}`);
      await wait(20);
    }
  };
  const joinDrawing = async (sessionId: string, all: Phone[]) => {
    for (const phone of all) {
      phone.room = '';
      phone.log = [];
      phone.socket.emit('draw:join', { sessionId });
    }
    await eventually(
      () => all.every(({ room }) => room),
      'every device joined',
    );
  };
  const drawAs = async (phone: Phone, ops: DrawingOp[]) => {
    for (const op of ops) {
      const mine = phone.acks.length;
      phone.socket.emit('draw:op', op);
      await eventually(() => phone.acks.length > mine, 'an ack');
      phone.log[phone.acks[mine] - 1] = op;
    }
  };
  /** A line across the sheet through one row of blocks, so every one has ink. */
  const pen = (id: number, row: number): DrawingOp => [
    'p',
    id,
    0,
    0,
    [8, row * 8 + 4, 248, row * 8 + 4],
  ];

  /** Launched, counted in, and the first drawer has chosen a word. */
  const openRound = async (session: Session) => {
    await present(session.sessionId);
    await passTime(session.sessionId, (state) => state.phase === 'choosing');
    return chooseWord(session);
  };
  const cast = async (session: Session, all: Phone[] = []) => {
    const state = await rawState(session.sessionId);
    const actors = session.roster.flat();
    const of = (id: unknown) =>
      actors.find((actor) => actor.participantId === id)!;
    const phone = (id: unknown) =>
      all.find((candidate) => candidate.actor.participantId === id)!;
    const drawTeam = session.roster.find((team) =>
      team.some(({ participantId }) => participantId === state.drawerId),
    )!;
    const guesser = drawTeam?.find(
      ({ participantId }) => participantId !== state.drawerId,
    );
    return {
      drawer: of(state.drawerId),
      eraser: of(state.eraserId),
      guesser: guesser!,
      phones: {
        drawer: phone(state.drawerId),
        eraser: phone(state.eraserId),
        guesser: phone(guesser?.participantId),
      },
    };
  };
  const chooseWord = async (session: Session): Promise<EraserWord> => {
    const { drawer } = await cast(session);
    const { roundIndex } = await rawState(session.sessionId);
    await command(session.sessionId, drawer, 'pick-eraser-word', {
      roundIndex: Number(roundIndex),
      index: 0,
    });
    return currentWord(session.sessionId);
  };
  const currentWord = async (sessionId: string) => {
    const state = await rawState(sessionId);
    expect(state.phase).toBe('drawing');
    return (JSON.parse(String(state.wordsJson)) as EraserWord[]).find(
      ({ id }) => id === state.wordId,
    )!;
  };
  const guess = async (session: Session, text: string) => {
    const { guesser } = await cast(session);
    const { roundIndex } = await rawState(session.sessionId);
    await command(session.sessionId, guesser, 'guess-eraser-word', {
      roundIndex: Number(roundIndex),
      text,
    });
  };

  it('is closed until the switch is on, and nothing is spent by asking', async () => {
    process.env[SWITCH] = 'false';
    const session = await startSession();
    await expect(launch(session.sessionId)).rejects.toThrow();
    expect(await exposedCount(session.sessionId)).toBe(0);
  }, 60_000);

  it('sends the word to the drawer and the rival’s eraser only, by any event, until the round ends', async () => {
    const session = await startSession([3, 2]);
    await launch(session.sessionId);
    const all = await connectAll(session);
    await present(session.sessionId);
    await passTime(session.sessionId, (state) => state.phase === 'choosing');

    // While choosing, the two words are the drawer's own.
    const first = await cast(session, all);
    const offered = JSON.parse(
      String((await rawState(session.sessionId)).offerJson),
    ) as string[];
    const words = JSON.parse(
      String((await rawState(session.sessionId)).wordsJson),
    ) as EraserWord[];
    const texts = (list: EraserWord[]) =>
      list.flatMap(({ word, accepted }) => [word, ...accepted]);
    const look = async (phone: Phone) => {
      phone.sent.push([
        'reconnect',
        await app
          .get(GetGameplayRuntime)
          .execute(session.sessionId, phone.actor),
        await phone.socket.emitWithAck('live-session:request-snapshot', {
          sessionId: session.sessionId,
        }),
        await phone.socket.emitWithAck(
          'live-session:runtime-request-snapshot',
          {
            sessionId: session.sessionId,
          },
        ),
        phone.actor.kind === 'user' ? await snapshot(session.sessionId) : null,
      ]);
    };
    const knows = (phone: Phone, secrets: string[]) => {
      const heard = JSON.stringify(phone.sent);
      return secrets.filter((secret) => heard.includes(secret));
    };
    const offer = texts(words.filter(({ id }) => offered.includes(id)));
    const rest = texts(words.filter(({ id }) => !offered.includes(id)));
    for (const phone of all) await look(phone);
    for (const phone of all) {
      const seen = knows(phone, offer).length > 0;
      expect([phone.actor.actorId, seen]).toEqual([
        phone.actor.actorId,
        phone === first.phones.drawer,
      ]);
      expect(knows(phone, rest)).toEqual([]);
    }

    const word = await chooseWord(session);
    const passedOver = texts(
      words.filter(({ id }) => offered.includes(id) && id !== word.id),
    );
    await joinDrawing(session.sessionId, all);
    await drawAs(first.phones.drawer, [pen(1, 5), pen(2, 10)]);
    first.phones.eraser.socket.emit('draw:op', ['e', 1, [165, 166]]);
    await eventually(
      () => all.every(({ log }) => log.length === 3),
      'the erasing on every screen',
    );
    await guess(session, 'غلط');
    for (const phone of all) await look(phone);

    // One phone drops and comes back in the middle of the round.
    const back = await connect(session.sessionId, first.guesser);
    await joinDrawing(session.sessionId, [back]);
    await look(back);
    all.push(back);

    const secrets = [word.word, ...word.accepted];
    for (const phone of all) {
      const allowed = [first.phones.drawer, first.phones.eraser].includes(
        phone,
      );
      expect([phone.actor.actorId, knows(phone, secrets).length > 0]).toEqual([
        phone.actor.actorId,
        allowed,
      ]);
      // The word passed over may still come up, so only its reader knows it.
      if (phone !== first.phones.drawer)
        expect(knows(phone, [...passedOver, ...rest])).toEqual([]);
    }
    expect(await exposedCount(session.sessionId)).toBe(1);

    // The letters say how it begins, on every screen, and not the word.
    await passTime(
      session.sessionId,
      (state) =>
        state.phase === 'revealed' ||
        Date.parse(String(state.deadlineAt)) > Date.now() + 1_000,
    );
    await look(all[0]);
    expect(knows(all[0], secrets)).toEqual([]);
    // `passTime` moved the last guess to now, and guesses need a gap.
    await wait(500);

    await guess(session, word.word);
    for (const phone of all) await look(phone);
    for (const phone of all)
      expect(knows(phone, [word.word])).toEqual([word.word]);
  }, 120_000);

  it('shows one drawing on every screen, and gives a phone that lies nothing', async () => {
    const session = await startSession();
    await launch(session.sessionId);
    const all = await connectAll(session);
    await openRound(session);
    await joinDrawing(session.sessionId, all);
    const { phones: who } = await cast(session, all);
    const [tv] = all;
    await drawAs(who.drawer, [pen(1, 5), pen(2, 10), ['f', 3, 4, 0, 200, 200]]);

    // Nobody else draws, nobody else erases, and nobody sends rubbish.
    const lies: [Phone, unknown][] = [
      [who.guesser, pen(9, 10)],
      [who.eraser, pen(9, 10)],
      [tv, pen(9, 10)],
      [who.drawer, ['e', 1, [165]]],
      [who.guesser, ['e', 1, [165]]],
      [who.guesser, ['b', 1]],
      [who.drawer, ['p', 4, 99, 0, [1, 1]]],
      [who.drawer, { op: 'p' }],
      [who.drawer, null],
    ];
    for (const [phone, lie] of lies) phone.socket.emit('draw:op', lie);
    // A swipe of twenty blocks counts eight, and the next must wait.
    const row = (from: number, count: number) =>
      Array.from({ length: count }, (_, at) => from + at);
    who.eraser.socket.emit('draw:op', ['e', 1, row(161, 20)]);
    who.eraser.socket.emit('draw:lift', 1);
    who.eraser.socket.emit('draw:op', ['e', 2, row(330, 5)]);
    await eventually(() => tv.state.left === 12, 'eight blocks were used');
    await wait(400);
    expect(tv.state).toMatchObject({ left: 12, guardUsed: false });
    expect(tv.log).toHaveLength(4);
    expect(tv.log[3]).toEqual(['e', 1, row(161, 8)]);

    who.drawer.socket.emit('draw:op', ['b', 1]);
    await eventually(() => tv.state.guardUsed === true, 'the swipe came back');
    who.drawer.socket.emit('draw:op', ['b', 1]);
    await drawAs(who.drawer, [pen(5, 15)]);
    await eventually(() => tv.log.length === 6, 'drawing goes on');
    expect(tv.log[4][0]).toBe('b');

    // A device that comes now has what the others have.
    const late = await connect(session.sessionId, who.guesser.actor);
    await joinDrawing(session.sessionId, [late]);
    for (const phone of [...all, late]) expect(phone.log).toEqual(tv.log);

    // Not even the drawer draws after the word is known.
    const { word } = await currentWord(session.sessionId);
    await guess(session, word);
    const refused = who.drawer.refused;
    who.drawer.socket.emit('draw:op', pen(6, 10));
    await eventually(() => who.drawer.refused > refused, 'the refusal');
    expect(tv.log).toHaveLength(6);
  }, 120_000);

  it('goes on with the drawing after the server restarts in the middle of a round', async () => {
    const session = await startSession();
    await launch(session.sessionId);
    let all = await connectAll(session);
    const word = await openRound(session);
    await joinDrawing(session.sessionId, all);
    let { phones: who } = await cast(session, all);
    await drawAs(who.drawer, [pen(1, 5), pen(2, 10)]);
    who.eraser.socket.emit('draw:op', ['e', 1, [165, 166, 167]]);
    await eventually(() => all[0].log.length === 3, 'the erasing');
    await wait(300);
    const drawn = [...all[0].log];
    const running = await rawState(session.sessionId);

    // Taken away, not closed politely: nothing more is saved.
    app.get(EraserDrawingService).stop();
    for (const phone of phones.splice(0)) phone.socket.disconnect();
    await wait(500);
    app.get(GameplayDeadlineScheduler).onModuleDestroy();
    await app.close();
    app = await boot();

    expect(await rawState(session.sessionId)).toMatchObject({
      phase: 'drawing',
      endsAt: running.endsAt,
      wordId: running.wordId,
      attempt: running.attempt,
    });
    all = await connectAll(session);
    await joinDrawing(session.sessionId, all);
    for (const phone of all) {
      expect(phone.log).toEqual(drawn);
      expect(phone.state).toMatchObject({ left: 17, guardUsed: false });
    }
    ({ phones: who } = await cast(session, all));
    await drawAs(who.drawer, [pen(4, 15)]);
    await eventually(() => all[0].log.length === 4, 'the drawing goes on');

    await guess(session, word.word);
    const [round] = await rounds(session.sessionId);
    expect(round).toMatchObject({
      contentItemId: word.id,
      drawerId: running.drawerId,
    });
    expect(round.points[round.drawTeamId]).toBeGreaterThan(0);
    await command(session.sessionId, controller(), 'advance-eraser');
    expect((await rawState(session.sessionId)).phase).toBe('choosing');
  }, 180_000);

  it('stops with the challenge put aside on the board, and goes on from there', async () => {
    const session = await startSession();
    await launch(session.sessionId);
    const all = await connectAll(session);
    await openRound(session);
    await joinDrawing(session.sessionId, all);
    const { phones: who } = await cast(session, all);
    await drawAs(who.drawer, [pen(1, 5)]);
    const move = async (path: 'pause' | 'resume', body = {}) => {
      const current = await snapshot(session.sessionId);
      await bearer(
        http().post(
          matchRoute(session.sessionId, `/unified/challenges/${path}`),
        ),
      )
        .send({
          commandId: uuid(),
          expectedMatchRevision: current.match.revision,
          ...body,
        })
        .expect(201);
    };
    const left = async () =>
      Date.parse(String((await rawState(session.sessionId)).endsAt)) -
      Date.now();
    await move('pause');
    const leftAtPause = await left();
    const refused = who.drawer.refused;
    who.drawer.socket.emit('draw:op', pen(2, 10));
    await eventually(
      () => who.drawer.refused > refused,
      'no drawing meanwhile',
    );
    await wait(1_500);
    await move('resume', { occurrenceIndex: 0, slotKey: SLOT });
    // The wait on the board cost the round nothing.
    expect(await left()).toBeGreaterThan(leftAtPause - 1_000);
    await joinDrawing(session.sessionId, all);
    expect(all[0].log).toEqual([pen(1, 5)]);
    await drawAs(who.drawer, [pen(2, 10)]);
  }, 60_000);

  it('lets the character draw for a team of one, and the lone player guess and hold «صدّ!»', async () => {
    const session = await startSession([1, 1]);
    await launch(session.sessionId);
    const all = await connectAll(session);
    await present(session.sessionId);
    await passTime(session.sessionId, (state) => state.phase === 'choosing');
    await passTime(session.sessionId, (state) => state.phase === 'drawing');
    const word = await currentWord(session.sessionId);
    expect(word.ready).toBe(readyDrawingFor(word.word));
    await joinDrawing(session.sessionId, all);
    await eventually(() => all[0].log.length >= 3, 'the character is drawing');

    const state = await rawState(session.sessionId);
    const eraser = all.find(
      ({ actor }) => actor.participantId === state.eraserId,
    )!;
    const lone = all.find(
      (phone) => phone !== eraser && phone.actor.kind === 'participant',
    )!;
    const view = (await projection(session.sessionId, lone.actor)) as Record<
      string,
      unknown
    >;
    expect(view).toMatchObject({ role: 'guesser', holdsGuard: true });
    expect(JSON.stringify(lone.sent)).not.toContain(word.word);
    // Wherever its ink is by now: only blocks with ink count.
    for (let from = 0; from < 1024; from += 64)
      eraser.socket.emit('draw:op', [
        'e',
        1,
        Array.from({ length: 64 }, (_, at) => from + at),
      ]);
    await eventually(() => Number(all[0].state.left) < 20, 'the rival erased');
    await wait(350);
    lone.socket.emit('draw:op', ['b', 1]);
    await eventually(() => all[0].state.guardUsed === true, '«صدّ!»');
    const { roundIndex } = state;
    await command(session.sessionId, lone.actor, 'guess-eraser-word', {
      roundIndex: Number(roundIndex),
      text: word.word,
    });
    expect((await rounds(session.sessionId))[0]).toMatchObject({
      guessedBy: lone.actor.participantId,
    });
  }, 90_000);

  it('gives the round to another drawer when the first is gone, on an empty sheet', async () => {
    const session = await startSession([3, 3]);
    await launch(session.sessionId);
    const all = await connectAll(session);
    await openRound(session);
    await joinDrawing(session.sessionId, all);
    const { drawer, phones: who } = await cast(session, all);
    await drawAs(who.drawer, [pen(1, 5)]);
    who.drawer.socket.disconnect();
    // Eight real seconds, and nobody asks for anything.
    const next = await reach(session.sessionId, (state) => state.attempt === 1);
    expect(next.drawerId).not.toBe(drawer.participantId);
    await passTime(session.sessionId, (state) => state.phase === 'drawing');
    const others = all.filter((phone) => phone !== who.drawer);
    await joinDrawing(session.sessionId, others);
    expect(others.every(({ log }) => log.length === 0)).toBe(true);
  }, 60_000);

  it('plays four rounds, the choosing team first, and gives the Match one point', async () => {
    const session = await startSession();
    const { selectingTeamId } = await launch(session.sessionId);
    await present(session.sessionId);
    await passTime(session.sessionId, (state) => state.phase === 'choosing');
    for (const round of [0, 1, 2, 3]) {
      const word = await chooseWord(session);
      if (round % 2 === 0) await guess(session, word.accepted[0]);
      else {
        for (;;) {
          const { phase } = await rawState(session.sessionId);
          if (phase !== 'drawing') break;
          await passTime(
            session.sessionId,
            (state) =>
              state.phase !== phase ||
              // The next wake-up is a real one again: a letter was given.
              Date.parse(String(state.deadlineAt)) > Date.now() + 1_000,
          );
        }
      }
      expect((await rawState(session.sessionId)).phase).toBe('revealed');
      expect(await exposedCount(session.sessionId)).toBe(round + 1);
      await command(session.sessionId, controller(), 'advance-eraser');
    }
    const played = (await database
      .collection('gameplay_runtimes')
      .findOne({ sessionId: session.sessionId }))!.state as {
      runtimeState: Record<string, unknown>;
    };
    const results = JSON.parse(
      String(played.runtimeState.resultsJson),
    ) as EraserRoundResult[];
    const other = session.teamIds.find((id) => id !== selectingTeamId)!;
    expect(results.map(({ drawTeamId }) => drawTeamId)).toEqual([
      selectingTeamId,
      other,
      selectingTeamId,
      other,
    ]);
    // Two words guessed at once, and two of the other team's never guessed.
    const finished = await snapshot(session.sessionId);
    expect(finished.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    expect(finished.match.challengeResult).toMatchObject({
      challengeKey: ERASER_SLUG,
      winnerTeamId: selectingTeamId,
      details: { mechanicTotals: { [selectingTeamId]: 8, [other]: 0 } },
    });
    expect(finished.match.challengeHistory).toHaveLength(1);
    expect(await exposedCount(session.sessionId)).toBe(4);
  }, 120_000);
});

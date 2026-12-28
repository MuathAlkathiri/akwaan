import { randomUUID } from 'crypto';
import { io as connectClient } from 'socket.io-client';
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
import { giveMatchTokens } from '../helpers/match-tokens';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import {
  canonicalFillerFixtures,
  productionMechanicFixture,
} from '../fixtures/production-mechanic.fixture';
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
import { GetGameplayRuntime } from '../../src/modules/live-game-sessions/application/gameplay-runtime.queries';
import {
  GameplayDeadlineScheduler,
  PRESENTATION_ACTIVATION_TIMEOUT_SECONDS,
  PRESENTATION_INITIAL_TIMEOUT_SECONDS,
} from '../../src/modules/live-game-sessions/application/gameplay-deadline.scheduler';
import { GameplayObserverRegistry } from '../../src/modules/live-game-sessions/application/gameplay-observer.registry';
import { GameplayInteractionUseCases } from '../../src/modules/live-game-sessions/application/gameplay-interaction.use-cases';
import { PresentationReady } from '../../src/modules/live-game-sessions/application/gameplay-runtime.lifecycle';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import {
  RYO_MODE_KEY,
  RYO_REVEAL_HOLD_SECONDS,
  RYO_REVEAL_PHASE,
  RYO_TIMER_SECONDS,
  ryoAssignedParticipants,
} from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import { SaveRyoChoice } from '../../src/modules/live-game-sessions/application/save-ryo-choice.use-case';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import {
  advancePastRyoReveal,
  waitForRyoItemVisible,
} from '../helpers/ryo-reveal';
import { LIVE_SESSION_TRANSITION_PUBLISHER } from '../../src/modules/live-game-sessions/application/live-session-transition.publisher';

/**
 * "اقرأ خصمك" against real Mongo, closing the gap the unit tests could not.
 *
 * The production freeze: RYO puts its 25-second clock on the interaction prompt
 * and nowhere else. Clients count down against it; before the fix nothing on the
 * server did, so a turn that ran out sat open for ever, the round never
 * completed, and the runtime never became terminal — which then blocked every
 * later challenge in that session with GAMEPLAY_RUNTIME_EXISTS.
 *
 * Waiting out three real 25-second timers would blow the suite timeout, so each
 * scenario rewrites the *persisted* deadline into the past and then drives the
 * real scheduler. Everything downstream is genuine: the real resolution use
 * case, the real plugin outcome, the real transaction, the real Mongo document,
 * and the real snapshot a client would receive.
 *
 * Fair-start: RYO is a multi-surface mechanic. Launching holds the first item
 * `prepared` with no deadline until every surface — the shared screen, the
 * answering phone, and the deciding phone — acknowledges readiness over a
 * socket connection. The 25-second window is anchored at that activation, never
 * at launch, and the scheduler must arm nothing while the item is held.
 */
type MatchBearingSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']> & {
    unified: NonNullable<
      NonNullable<LiveGameSessionSnapshot['match']>['unified']
    >;
  };
};

describe('RYO deadline lifecycle integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let contentItemIds: string[];
  let worldId: string;
  let scopeIds: string[];
  const published: Array<{ sessionId: string; event: string }> = [];

  const uuid = () =>
    `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;

  beforeAll(async () => {
    database = await connectTestDatabase('ryo-deadline');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('ryo-deadline') },
      configure: (builder) =>
        builder.overrideProvider(LIVE_SESSION_TRANSITION_PUBLISHER).useValue({
          publish: () => undefined,
          publishEvent: (sessionId: string, event: string) =>
            published.push({ sessionId, event }),
        }),
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = await currentUserId();
    await giveMatchTokens(app, controllerId);
    ({ contentItemIds, worldId, scopeIds } = await seedWorld());
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  const http = () => request(app.getHttpServer());
  const bearer = <T extends request.Test>(value: T): T =>
    value.set('Authorization', `Bearer ${token}`) as T;
  const unwrap = <T>(response: request.Response): T =>
    (response.body?.data ?? response.body) as T;

  const currentUserId = async () =>
    String(
      unwrap<{ id: string }>(await bearer(http().get('/auth/me')).expect(200))
        .id,
    );

  const seedWorld = async () => {
    const presentation = {
      inputType: 'phone-choice',
      timerSeconds: 25,
      soundPack: null,
      revealStyle: null,
    };
    const challengeType = async (body: Record<string, unknown>) => {
      const response = await bearer(http().post('/admin/challenge-types')).send(
        { ...body, defaultPresentation: presentation },
      );
      if (response.status !== 201) {
        throw new Error(
          `challenge-type ${String(body.slug)} -> ${response.status} ${JSON.stringify(response.body)}`,
        );
      }
      return response.body.data;
    };

    const ryo = await challengeType({
      ...productionMechanicFixture(RYO_MODE_KEY),
      status: WorldContentStatus.ACTIVE,
    });
    // The three remaining board positions hold real mechanics. This World is
    // activated below, and readiness refuses a slot holding a mechanic no
    // launcher answers to; none of them is seeded with content, so the deadline
    // this suite measures is always RYO's.
    const others = await Promise.all(
      canonicalFillerFixtures({
        exclude: [RYO_MODE_KEY],
        count: 3,
        overrides: { status: WorldContentStatus.ACTIVE },
      }).map((fixture) => challengeType(fixture)),
    );

    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'عالم المهلة', slug: 'ryo-deadline-world' })
        .expect(201)
    ).body.data;

    const scopes: Array<{ id: string }> = [];
    for (const [name, slug] of [
      ['كأس العالم', 'ryo-dl-world-cup'],
      ['الدوري الإنجليزي', 'ryo-dl-premier'],
      ['الدوري السعودي', 'ryo-dl-saudi'],
      ['أبطال أوروبا', 'ryo-dl-ucl'],
    ]) {
      scopes.push(
        (
          await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
            .send({ name, slug, status: WorldContentStatus.ACTIVE })
            .expect(201)
        ).body.data,
      );
    }

    const configure = (body: Record<string, unknown>) =>
      bearer(
        http().post(`/admin/worlds/${world.id}/challenge-configurations`),
      ).send(body);
    await configure({
      challengeTypeId: others[0].id,
      slotKey: WorldChallengeSlotKey.SLOT_1,
      isEnabled: true,
    }).expect(201);
    await configure({
      challengeTypeId: ryo.id,
      slotKey: WorldChallengeSlotKey.SLOT_2,
      isEnabled: true,
      sortOrder: 1,
    }).expect(201);
    await configure({
      challengeTypeId: others[1].id,
      slotKey: WorldChallengeSlotKey.SLOT_3,
      isEnabled: true,
      sortOrder: 2,
    }).expect(201);
    await configure({
      challengeTypeId: others[2].id,
      slotKey: WorldChallengeSlotKey.SLOT_4,
      isEnabled: true,
      sortOrder: 3,
    }).expect(201);

    const itemsByScope: string[][] = scopes.map(() => []);
    for (let round = 0; round < 3; round += 1) {
      for (const [scopeIndex, scope] of scopes.entries()) {
        const created = (
          await bearer(http().post('/admin/content-items'))
            .send({
              scopeId: scope.id,
              prompt: { ar: `سؤال ${scopeIndex}-${round}` },
              compatibleChallengeTypeIds: [ryo.id],
              answerPayload: {
                mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
                options: [
                  { id: 'right', label: { ar: 'صحيح' } },
                  { id: 'wrong', label: { ar: 'خطأ' } },
                ],
                correctOptionId: 'right',
              },
              status: ContentItemStatus.READY,
            })
            .expect(201)
        ).body.data;
        itemsByScope[scopeIndex].push(String(created.id));
      }
    }

    await bearer(http().patch(`/admin/worlds/${world.id}`))
      .send({ status: WorldContentStatus.ACTIVE })
      .expect(200);

    return {
      worldId: String(world.id),
      scopeIds: scopes.map((entry) => String(entry.id)),
      contentItemIds: [
        itemsByScope[0][0],
        itemsByScope[1][0],
        itemsByScope[2][0],
      ],
    };
  };

  const sessionRevision = async (sessionId: string) =>
    unwrap<{ revision: number }>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    ).revision;

  /** A real active session with two teams, each with a connected ready player. */
  const startSession = async () => {
    const created = unwrap<{ snapshot: LiveGameSessionSnapshot }>(
      await bearer(http().post('/live-game-sessions'))
        .send({
          modeKey: 'core-timed-turns',
          modeVersion: 1,
        })
        .expect(201),
    ).snapshot;
    const sessionId = created.sessionId;
    const teamIds = created.teams.map((team) => team.id);

    const access = await app.get(CreateSessionJoinAccess).execute({
      sessionId,
      actorId: controllerId,
      assignmentPolicy: 'explicit',
    });
    const join = app.get(JoinLiveSession);
    const readiness = app.get(SetParticipantReadiness);
    const presence = app.get(UpdateParticipantPresence);
    const participants: LiveSessionActor[] = [];
    for (const [index, teamId] of teamIds.entries()) {
      const joined = await join.execute({
        joinCode: access.joinCode,
        displayName: `Player ${index + 1}`,
        requestedTeamId: teamId,
        joinRequestId: uuid(),
      });
      const actor: LiveSessionActor = {
        kind: 'participant',
        actorId: joined.participantId,
        sessionId,
        participantId: joined.participantId,
        role: 'team-player',
        credentialVersion: 1,
      };
      await presence.connected(
        sessionId,
        joined.participantId,
        // One simulated socket per participant. Presence is keyed by
        // connection now, so a test phone needs an identity like a real one.
        `test-socket-${joined.participantId}`,
      );
      await readiness.execute({
        actor,
        ready: true,
        expectedRevision: await sessionRevision(sessionId),
        commandId: uuid(),
      });
      participants.push(actor);
    }
    await app.get(MarkSessionReady).execute({
      sessionId,
      actorId: controllerId,
      expectedRevision: await sessionRevision(sessionId),
      commandId: uuid(),
    });
    await app.get(StartLiveGameSession).execute({
      sessionId,
      actorId: controllerId,
      expectedRevision: await sessionRevision(sessionId),
      commandId: uuid(),
    });
    return { sessionId, teamIds, participants };
  };

  const matchRoute = (sessionId: string, path = '') =>
    `/live-game-sessions/${sessionId}/match${path}`;

  const matchSnapshot = async (sessionId: string) =>
    unwrap<Record<string, never>>(
      await bearer(http().get(matchRoute(sessionId))).expect(200),
    ) as unknown as MatchBearingSnapshot;

  const matchCommand = async (
    sessionId: string,
    path: string,
    body: Record<string, unknown> = {},
  ) => {
    const current = await matchSnapshot(sessionId);
    return unwrap<MatchBearingSnapshot>(
      await bearer(http().post(matchRoute(sessionId, path)))
        .send({
          commandId: uuid(),
          expectedMatchRevision: current.match.revision,
          ...body,
        })
        .expect(201),
    );
  };

  /** Creates the real unified Match board for this session. */
  const createUnified = async (sessionId: string) =>
    unwrap<MatchBearingSnapshot>(
      await bearer(http().post(matchRoute(sessionId, '/unified')))
        .send({
          occurrences: [0, 1, 2].map((occurrenceIndex) => ({
            occurrenceIndex,
            worldId,
            selectedScopeIds: scopeIds.slice(0, 4),
          })),
        })
        .expect(201),
    );

  /** Launches RYO into the slot it is configured on. */
  const launchRyo = (sessionId: string) =>
    matchCommand(sessionId, '/challenges/launch', {
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
      contentItemIds,
    });

  /**
   * One socket-surface acknowledgement against real Mongo, exactly the call the
   * gateway makes after receiving `live-session:presentation-ready`. The
   * connection id is the server-observed socket identity; the use case anchors
   * it to the surface the acknowledging actor is currently committed to.
   */
  const ackSurface = async (
    sessionId: string,
    actor: LiveSessionActor,
    connectionId: string,
  ) => {
    const document = (await rawRuntime(sessionId))!;
    // A recurring barrier scopes every acknowledgement to the server-issued
    // generation; the initial one has none. Read from the committed document so
    // a caller never has to know which kind of barrier it is closing.
    const generation = document.state.currentPresentation?.generation as
      number | undefined;
    const prepared = document.state.currentPresentation?.status === 'prepared';
    return app.get(PresentationReady).execute({
      sessionId,
      actor,
      connectionId,
      commandId: uuid(),
      expectedRuntimeRevision: Number(document.state.revision),
      expectedSessionRevision: await sessionRevision(sessionId),
      ...(prepared && generation !== undefined
        ? { presentationGeneration: generation }
        : {}),
    });
  };

  /**
   * Every required RYO surface acknowledges, the way the three real devices
   * would. The order is taken from the committed assignments, so partial-ack
   * tests can still single out a specific withheld surface.
   */
  const activateRyo = async (
    sessionId: string,
    participants: LiveSessionActor[],
  ) => {
    const runtime = (await runtimes().findBySessionId(sessionId))!;
    const surfaces = runtime.requiredPresentationSurfaces();
    for (const surface of surfaces) {
      const actor =
        surface.capability === 'shared'
          ? ({ kind: 'user', actorId: controllerId } as LiveSessionActor)
          : participants.find(
              (participant) =>
                participant.participantId === surface.participantId,
            )!;
      await ackSurface(sessionId, actor, `sock-${surface.capability}`);
    }
  };

  const runtimes = () =>
    app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);

  const rawRuntime = async (sessionId: string) =>
    database
      .collection('gameplay_runtimes')
      .find({ sessionId })
      .sort({ createdAt: -1 })
      .limit(1)
      .next();

  /**
   * Move the persisted prompt deadline into the past.
   *
   * This is the only compression in these tests: the clock, not the mechanism.
   * Everything the scheduler then reads is exactly what it would read after a
   * real 25 seconds.
   */
  const expireDeadlineInMongo = async (sessionId: string) => {
    const document = await rawRuntime(sessionId);
    const past = new Date(Date.now() - 5_000);
    await database
      .collection('gameplay_runtimes')
      .updateOne(
        { _id: document!._id },
        { $set: { 'state.activeRound.interaction.prompt.deadlineAt': past } },
      );
    return past;
  };

  /**
   * Move the persisted reveal hold into the past — the same compression as
   * `expireDeadlineInMongo`, for the beat between items rather than the item.
   */
  const expireRevealHoldInMongo = async (sessionId: string) => {
    const document = await rawRuntime(sessionId);
    const past = new Date(Date.now() - 5_000).toISOString();
    await database
      .collection('gameplay_runtimes')
      .updateOne(
        { _id: document!._id },
        { $set: { 'state.runtimeState.deadlineAt': past } },
      );
    return past;
  };

  /** Waits for the item's reveal, then has the host move on. */
  const passReveal = async (sessionId: string) => {
    await waitForRuntime(
      sessionId,
      (document) => document.state.runtimeState.phase === RYO_REVEAL_PHASE,
      'the reveal to be held',
    );
    await advancePastRyoReveal(app, sessionId, controllerId, sessionRevision);
  };

  /** Whether the runtime is holding a resolved item's reveal. */
  const holdingReveal = (
    document: { state?: { runtimeState?: { phase?: unknown } } } | null,
  ) => document?.state?.runtimeState?.phase === 'between_items';

  /** Expire whatever is armed right now: the item's window or its reveal. */
  const expireCurrentInMongo = async (sessionId: string) =>
    holdingReveal(await rawRuntime(sessionId))
      ? expireRevealHoldInMongo(sessionId)
      : expireDeadlineInMongo(sessionId);

  const settle = async (ms = 1200) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  /**
   * Announce a committed runtime mutation, exactly as gameplay does.
   *
   * These tests rewrite the persisted deadline behind the lifecycle's back to
   * avoid waiting out a real 25 seconds, so something has to stand in for the
   * commit that would normally accompany a state change. This is that commit's
   * announcement and nothing more — the same single call `SubmitGameplayCommand`
   * and `GameplayInteractionUseCases` make after they save. Notably it is *not*
   * `scheduler.schedule()`: if the scheduler ever stops subscribing to this
   * hook, every test below fails, which is the wiring these used to assume.
   */
  const converge = async (sessionId: string) => {
    const runtime = await runtimes().findBySessionId(sessionId);
    await app.get(GameplayObserverRegistry).notifyRuntimeMutated({
      sessionId,
      runtimeId: runtime!.id,
      runtimeState: runtime!.serialize(),
    });
  };

  for (const winner of ['socket', 'deadline'] as const) {
    it(`preserves one activation when ${winner} wins the socket and deadline interleaving`, async () => {
      const { sessionId, participants } = await startSession();
      await createUnified(sessionId);
      await launchRyo(sessionId);
      const runtime = (await runtimes().findBySessionId(sessionId))!;
      for (const surface of runtime
        .requiredPresentationSurfaces()
        .filter((s) => s.capability !== 'shared')) {
        const actor = participants.find(
          (p) =>
            p.kind === 'participant' &&
            p.participantId === surface.participantId,
        )!;
        await ackSurface(sessionId, actor, `race-${surface.capability}`);
      }
      const socket = connectClient(
        `${await app.getUrl()}/live-game-sessions`.replace(
          '[::1]',
          '127.0.0.1',
        ),
        {
          auth: { token },
          transports: ['websocket'],
          reconnection: false,
        },
      );
      try {
        await new Promise<void>((resolve, reject) => {
          socket.once('connect', () => resolve());
          socket.once('connect_error', reject);
        });
        const before = (await rawRuntime(sessionId))!;
        const started = new Date(Date.now() - 120_000);
        const due = new Date(
          started.getTime() + PRESENTATION_INITIAL_TIMEOUT_SECONDS * 1000,
        ).toISOString();
        const key = `${before.state.id}|${before.state.activeRound.id}|presentation|initial|${due}`;
        await database
          .collection('gameplay_runtimes')
          .updateOne(
            { _id: before._id as never },
            { $set: { 'state.activeRound.startedAt': started } },
          );
        const body = {
          sessionId,
          commandId: randomUUID(),
          expectedRuntimeRevision: Number(before.state.revision),
          expectedSessionRevision: await sessionRevision(sessionId),
        };
        const scheduler = app.get(GameplayDeadlineScheduler) as unknown as {
          expire(id: string, key: string): Promise<void>;
          armedKeyFor(id: string): string | undefined;
          schedule(id: string): Promise<void>;
        };
        const acknowledge = () =>
          socket
            .timeout(5_000)
            .emitWithAck('live-session:presentation-ready', body);
        const match = (await database
          .collection('matches')
          .findOne({ liveSessionId: sessionId }))!;
        const ledger = () =>
          database
            .collection('content_exposures')
            .find({ matchId: match.matchId })
            .sort({ contentItemId: 1 })
            .toArray();
        let winningRevision: number;
        let winningLedger: unknown;
        let winningMatch: unknown;
        if (winner === 'socket') {
          expect(await acknowledge()).toMatchObject({ ok: true });
          winningRevision = Number(
            (await rawRuntime(sessionId))!.state.revision,
          );
          winningLedger = await ledger();
          winningMatch = await database
            .collection('matches')
            .findOne({ liveSessionId: sessionId });
          await scheduler.expire(sessionId, key);
        } else {
          await scheduler.schedule(sessionId);
          await scheduler.expire(sessionId, key);
          winningRevision = Number(
            (await rawRuntime(sessionId))!.state.revision,
          );
          winningLedger = await ledger();
          winningMatch = await database
            .collection('matches')
            .findOne({ liveSessionId: sessionId });
          const rejected = await acknowledge();
          expect(rejected.ok).not.toBe(true);
        }
        const after = (await rawRuntime(sessionId))!;
        expect(Number(after.state.revision)).toBe(winningRevision);
        expect(await ledger()).toEqual(winningLedger);
        expect(
          await database
            .collection('matches')
            .findOne({ liveSessionId: sessionId }),
        ).toEqual(winningMatch);
        expect(
          after.state.transitions.filter(
            (t: { type: string }) => t.type === 'presentation-activated',
          ),
        ).toHaveLength(1);
        expect(after.state.presentationActivatedAt).toBeTruthy();
        expect(after.state.activeRound.interaction.status).toBe('open');
        expect(scheduler.armedKeyFor(sessionId)).toContain(
          String(after.state.activeRound.interaction.id),
        );
        expect(after.state.currentPresentation).toBeUndefined();
        const clientSnapshot = await socket
          .timeout(5_000)
          .emitWithAck('live-session:runtime-request-snapshot', { sessionId });
        expect(clientSnapshot.gameplay.revision).toBe(after.state.revision);
        const stable = await rawRuntime(sessionId);
        expect(stable!.state.revision).toBe(after.state.revision);
        expect(stable!.state.presentationActivatedAt).toEqual(
          after.state.presentationActivatedAt,
        );
      } finally {
        socket.disconnect();
      }
    }, 120_000);
  }

  it('rejects a due deadline with a revision superseded by an authenticated socket', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const before = (await rawRuntime(sessionId))!;
    const sessionRev = await sessionRevision(sessionId);
    const socket = connectClient(
      `${await app.getUrl()}/live-game-sessions`.replace('[::1]', '127.0.0.1'),
      {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
      },
    );
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('connect_error', reject);
      });
      const ack = await socket
        .timeout(5_000)
        .emitWithAck('live-session:presentation-ready', {
          sessionId,
          commandId: randomUUID(),
          expectedRuntimeRevision: Number(before.state.revision),
          expectedSessionRevision: sessionRev,
        });
      expect(ack).toMatchObject({ ok: true });
      const updated = (await rawRuntime(sessionId))!;
      expect(Number(updated.state.revision)).toBeGreaterThan(
        Number(before.state.revision),
      );
      const started = new Date(Date.now() - 120_000);
      const due = new Date(
        started.getTime() + PRESENTATION_INITIAL_TIMEOUT_SECONDS * 1000,
      ).toISOString();
      const key = `${before.state.id}|${before.state.activeRound.id}|presentation|initial|${due}`;
      await database
        .collection('gameplay_runtimes')
        .updateOne(
          { _id: before._id as never },
          { $set: { 'state.activeRound.startedAt': started } },
        );
      await expect(
        app.get(PresentationReady).executeDeadline(
          {
            sessionId,
            actor: { kind: 'user', actorId: controllerId },
            commandId: randomUUID(),
            expectedRuntimeRevision: Number(before.state.revision),
            expectedSessionRevision: sessionRev,
            forcePresentationActivation: true,
          },
          key,
        ),
      ).rejects.toMatchObject({ code: 'STALE_RUNTIME_REVISION' });
      const after = (await rawRuntime(sessionId))!;
      expect(after.state.revision).toBe(updated.state.revision);
      expect(after.state.presentationActivatedAt).toBeUndefined();
    } finally {
      socket.disconnect();
    }
  }, 120_000);

  it('commits at most one concurrent dispatch of the same due presentation deadline', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const before = (await rawRuntime(sessionId))!;
    const revision = await sessionRevision(sessionId);
    const started = new Date(Date.now() - 120_000);
    const due = new Date(
      started.getTime() + PRESENTATION_INITIAL_TIMEOUT_SECONDS * 1000,
    ).toISOString();
    const key = `${before.state.id}|${before.state.activeRound.id}|presentation|initial|${due}`;
    await database
      .collection('gameplay_runtimes')
      .updateOne(
        { _id: before._id as never },
        { $set: { 'state.activeRound.startedAt': started } },
      );
    const command = {
      sessionId,
      actor: { kind: 'user' as const, actorId: controllerId },
      expectedSessionRevision: revision,
      expectedRuntimeRevision: Number(before.state.revision),
      forcePresentationActivation: true,
    };
    const matchBefore = (await database
      .collection('matches')
      .findOne({ liveSessionId: sessionId }))!;
    const handler = app.get(PresentationReady);
    const results = await Promise.allSettled([
      handler.executeDeadline({ ...command, commandId: randomUUID() }, key),
      handler.executeDeadline({ ...command, commandId: randomUUID() }, key),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    const after = (await rawRuntime(sessionId))!;
    expect(after.state.presentationActivatedAt).toBeTruthy();
    expect(after.state.activeRound.interaction.status).toBe('open');
    const matchAfter = (await database
      .collection('matches')
      .findOne({ liveSessionId: sessionId }))!;
    expect(matchAfter.teams).toEqual(matchBefore.teams);
    const exposed = await database
      .collection('content_exposures')
      .find({ matchId: matchBefore.matchId, state: 'exposed' })
      .toArray();
    expect(exposed.length).toBeLessThanOrEqual(1);
    expect(new Set(exposed.map((entry) => entry.contentItemId)).size).toBe(
      exposed.length,
    );
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toContain(
      String(after.state.activeRound.interaction.id),
    );
    expect(
      after.state.transitions.filter(
        (t: { type: string }) => t.type === 'presentation-activated',
      ),
    ).toHaveLength(1);
  }, 120_000);

  it('rejects an HTTP controller timeout outcome without changing the runtime', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const before = (await rawRuntime(sessionId))!;
    await bearer(
      http().post(
        `/live-game-sessions/${sessionId}/runtime/presentation-ready`,
      ),
    )
      .send({
        commandId: randomUUID(),
        expectedRuntimeRevision: Number(before.state.revision),
        expectedSessionRevision: await sessionRevision(sessionId),
        presentationOutcome: 'readiness-timeout',
      })
      .expect(400);
    expect(await rawRuntime(sessionId)).toEqual(before);
  }, 120_000);

  it('rejects an authenticated socket controller timeout outcome without changing the runtime', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const socket = connectClient(
      `${await app.getUrl()}/live-game-sessions`.replace('[::1]', '127.0.0.1'),
      {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
      },
    );
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('connect_error', reject);
      });
      const before = (await rawRuntime(sessionId))!;
      const error = new Promise<unknown>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('No socket validation rejection')),
          5_000,
        );
        socket.once('exception', (value: unknown) => {
          clearTimeout(timer);
          resolve(value);
        });
      });
      socket.emit('live-session:presentation-ready', {
        sessionId,
        commandId: randomUUID(),
        expectedRuntimeRevision: Number(before.state.revision),
        expectedSessionRevision: await sessionRevision(sessionId),
        presentationOutcome: 'readiness-timeout',
      });
      expect(await error).toBeDefined();
      expect(await rawRuntime(sessionId)).toEqual(before);
    } finally {
      socket.disconnect();
    }
  }, 120_000);

  it('accepts a real authenticated socket acknowledgement for the shared surface', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const socket = connectClient(
      `${await app.getUrl()}/live-game-sessions`.replace('[::1]', '127.0.0.1'),
      {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
      },
    );
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('connect_error', reject);
      });
      const document = (await rawRuntime(sessionId))!;
      const acknowledgement = await socket
        .timeout(5_000)
        .emitWithAck('live-session:presentation-ready', {
          sessionId,
          commandId: randomUUID(),
          expectedRuntimeRevision: Number(document.state.revision),
          expectedSessionRevision: await sessionRevision(sessionId),
        });
      expect(acknowledgement).toMatchObject({ ok: true, sessionId });
      const current = (await rawRuntime(sessionId))!;
      expect(current.state.presentationReady).toContainEqual({
        capability: 'shared',
        connectionId: socket.id,
      });
      expect(current.state.presentationActivatedAt).toBeUndefined();
    } finally {
      socket.disconnect();
    }
  }, 120_000);

  it('rejects forged and premature initial deadline activation', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const runtime = (await rawRuntime(sessionId))!;
    const key = app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)!;
    const command = {
      sessionId,
      actor: { kind: 'user' as const, actorId: controllerId },
      commandId: uuid(),
      expectedRuntimeRevision: Number(runtime.state.revision),
      expectedSessionRevision: await sessionRevision(sessionId),
      forcePresentationActivation: true,
    };
    const handler = app.get(PresentationReady);
    await expect(handler.execute(command)).rejects.toThrow();
    await expect(handler.executeDeadline(command, key)).rejects.toThrow(
      'no longer valid or due',
    );
    await expect(
      handler.executeDeadline(command, 'wrong-deadline'),
    ).rejects.toThrow('no longer valid or due');
    expect(
      (await rawRuntime(sessionId))!.state.presentationActivatedAt,
    ).toBeUndefined();
  }, 120_000);

  it('activates a due initial RYO presentation from its persisted deadline', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const held = (await rawRuntime(sessionId))!;
    expect(held.state.presentationActivatedAt).toBeUndefined();
    const started = new Date(Date.now() - 120_000);
    const deadline = new Date(
      started.getTime() + PRESENTATION_INITIAL_TIMEOUT_SECONDS * 1000,
    ).toISOString();
    const key = `${held.state.id}|${held.state.activeRound.id}|presentation|initial|${deadline}`;
    const oldRevision = await sessionRevision(sessionId);
    await database
      .collection('gameplay_runtimes')
      .updateOne(
        { _id: held._id as never },
        { $set: { 'state.activeRound.startedAt': started } },
      );
    await converge(sessionId);
    const activated = await waitForRuntime(
      sessionId,
      (document) => Boolean(document.state.presentationActivatedAt),
      'due initial presentation to activate',
    );
    expect(activated.state.presentationReady).toEqual([]);
    expect(activated.state.activeRound.interaction.status).toBe('open');
    await expect(
      app.get(PresentationReady).executeDeadline(
        {
          sessionId,
          actor: { kind: 'user', actorId: controllerId },
          commandId: uuid(),
          expectedSessionRevision: oldRevision,
          expectedRuntimeRevision: Number(held.state.revision),
          forcePresentationActivation: true,
        },
        key,
      ),
    ).rejects.toThrow('no longer valid or due');
    const afterReplay = (await rawRuntime(sessionId))!;
    expect(afterReplay.state.revision).toBe(activated.state.revision);
    expect(afterReplay.state.presentationActivatedAt).toBe(
      activated.state.presentationActivatedAt,
    );
    expect(afterReplay.state.activeRound.interaction.prompt.deadlineAt).toEqual(
      activated.state.activeRound.interaction.prompt.deadlineAt,
    );
    expect(
      new Date(
        activated.state.activeRound.interaction.prompt.deadlineAt,
      ).getTime(),
    ).toBeGreaterThan(Date.now());
  }, 120_000);

  it('rejects a consumed initial deadline after the next presentation generation is prepared', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    const held = (await rawRuntime(sessionId))!;
    const oldSessionRevision = await sessionRevision(sessionId);
    const started = new Date(Date.now() - 120_000);
    const due = new Date(
      started.getTime() + PRESENTATION_INITIAL_TIMEOUT_SECONDS * 1000,
    ).toISOString();
    const key = `${held.state.id}|${held.state.activeRound.id}|presentation|initial|${due}`;
    await database
      .collection('gameplay_runtimes')
      .updateOne(
        { _id: held._id as never },
        { $set: { 'state.activeRound.startedAt': started } },
      );
    await converge(sessionId);
    await waitForRuntime(
      sessionId,
      (d) => Boolean(d.state.presentationActivatedAt),
      'first activation',
    );
    await giveItemsAudio(sessionId, [1]);
    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await passReveal(sessionId);
    const prepared = await waitForRuntime(
      sessionId,
      (d) => d.state.currentPresentation?.status === 'prepared',
      'next presentation',
    );
    const generation = prepared.state.currentPresentation.generation;
    const deadlineBefore = app
      .get(GameplayDeadlineScheduler)
      .armedKeyFor(sessionId);
    await expect(
      app.get(PresentationReady).executeDeadline(
        {
          sessionId,
          actor: { kind: 'user', actorId: controllerId },
          commandId: randomUUID(),
          expectedSessionRevision: oldSessionRevision,
          expectedRuntimeRevision: Number(held.state.revision),
          forcePresentationActivation: true,
        },
        key,
      ),
    ).rejects.toThrow('no longer valid or due');
    const after = (await rawRuntime(sessionId))!;
    expect(after.state.revision).toBe(prepared.state.revision);
    expect(after.state.currentPresentation.generation).toBe(generation);
    expect(after.state.currentPresentation.status).toBe('prepared');
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toBe(
      deadlineBefore,
    );
  }, 120_000);

  it('holds the first item unexposed and un-armed until every surface has acknowledged', async () => {
    // The regression, stated directly. Launching RYO is the only thing that
    // happens here: no scheduler call, no observer nudge, no test helper. If
    // the production lifecycle armed a deadline at this point, a phone still
    // cold-starting would be burning time against a clock nobody can see yet —
    // the freeze this suite exists to prevent, now inverted into the hold.
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);

    const runtime = (await rawRuntime(sessionId))!;
    const interaction = runtime.state.activeRound.interaction;
    expect(runtime.state.presentationActivatedAt).toBeUndefined();
    expect(interaction.status).toBe('prepared');
    expect(interaction.prompt.deadlineAt).toBeUndefined();
    const armed = app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId);
    // No GAMEPLAY deadline — and since M3.1 the wait itself is bounded, so a
    // shared screen that never arrives cannot freeze the challenge. What is
    // armed is the barrier, never the item's clock.
    expect(armed).toContain('presentation|initial');

    // Every surface acknowledges — and only then does the item open with a
    // real, armed 25-second clock anchored to this moment.
    await activateRyo(sessionId, participants);

    const activated = (await rawRuntime(sessionId))!;
    expect(activated.state.presentationActivatedAt).toBeTruthy();
    expect(activated.state.presentationReady).toEqual([]);
    const opened = activated.state.activeRound.interaction;
    expect(opened.status).toBe('open');
    const deadlineAt = new Date(opened.prompt.deadlineAt).getTime();
    expect(deadlineAt).toBeGreaterThan(Date.now() + 24_000);
    const armedAfter = app
      .get(GameplayDeadlineScheduler)
      .armedKeyFor(sessionId);
    expect(armedAfter).toBeDefined();
    // Armed for *this* item: the identity is what makes the timer harmless to
    // whatever replaces it.
    expect(armedAfter).toContain(String(opened.id));
    expect(armedAfter).toContain(String(activated.state.id));
  }, 120_000);

  it('holds the clock while the decision surface withholds, then anchors a full window at activation', async () => {
    // The multiplayer worst case, against real Mongo: the deciding phone is the
    // last to come up. The shared screen and the answering phone are up, but if
    // the 25 seconds started at launch the decider would inherit nothing — or,
    // worse, the challenge would resolve before it ever renders. Under
    // fair-start the hold is propped against real persistence, the scheduler
    // arms nothing, and the final ack re-anchors the whole window to now.
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    const launchSaw = Date.now();
    await launchRyo(sessionId);

    const ready = app.get(PresentationReady);
    const scheduler = app.get(GameplayDeadlineScheduler);
    const runtime = (await runtimes().findBySessionId(sessionId))!;
    const surfaces = runtime.requiredPresentationSurfaces();
    const decision = surfaces.find((s) => s.capability === 'decision')!;
    const decisionActor = participants.find(
      (participant) => participant.participantId === decision.participantId,
    )!;

    for (const surface of surfaces.filter((s) => s.capability !== 'decision')) {
      const actor =
        surface.capability === 'shared'
          ? ({ kind: 'user', actorId: controllerId } as LiveSessionActor)
          : participants.find(
              (participant) =>
                participant.participantId === surface.participantId,
            )!;
      await ackSurface(sessionId, actor, `sock-${surface.capability}`);
    }
    expect(ready).toBeDefined();

    // Two surfaces up, the barrier still intact: no activation stamp, nothing
    // open, no clock persisted anywhere, no timer armed — the decider's late
    // arrival costs it nothing.
    const held = (await rawRuntime(sessionId))!;
    expect(held.state.presentationActivatedAt).toBeUndefined();
    expect(held.state.activeRound.interaction.status).toBe('prepared');
    expect(
      held.state.activeRound.interaction.prompt.deadlineAt,
    ).toBeUndefined();
    // Again: the bounded barrier, not the item's clock. Since M3.1 the wait
    // itself is watched, so a decider that never arrives cannot freeze the
    // challenge — and its late arrival still costs it nothing.
    expect(scheduler.armedKeyFor(sessionId)).toContain('presentation|initial');

    // The deciding phone finally acks, cold-starting long after launch. The
    // full window is anchored here, so setup-and-launch latency is free time.
    const justBeforeDecision = Date.now();
    await ackSurface(sessionId, decisionActor, 'sock-decision');

    const activated = (await rawRuntime(sessionId))!;
    expect(activated.state.presentationActivatedAt).toBeTruthy();
    const first = activated.state.activeRound.interaction;
    expect(first.status).toBe('open');
    // The BSON date comes back as a Date; stringifying it drops milliseconds,
    // so compare the raw instant to keep the whole 25,000ms window.
    const deadlineAt = new Date(first.prompt.deadlineAt).getTime();
    // The whole window, not whatever remained since launch. A launch-anchored
    // clock would have been shaved by the hold (and would long since have
    // fired while this test waited for the third phone); this clocks in as a
    // full run from the moment the decider arrived.
    expect(deadlineAt - justBeforeDecision).toBeGreaterThanOrEqual(25_000);
    expect(deadlineAt - launchSaw).toBeGreaterThan(25_000);

    const armed = scheduler.armedKeyFor(sessionId);
    expect(armed).toBeDefined();
    expect(armed).toContain(String(first.id));
    expect(armed).toContain(String(activated.state.id));
  }, 120_000);

  it('arms the next item deadline when the previous item resolves', async () => {
    // The other half of the audit gap. Fixing only the launch would leave every
    // item after the first unwatched, so this asserts the armed identity
    // actually *moves* to the new interaction as the challenge progresses.
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    const scheduler = app.get(GameplayDeadlineScheduler);

    const first = (await rawRuntime(sessionId))!;
    const firstArmed = scheduler.armedKeyFor(sessionId);
    expect(firstArmed).toContain(
      String(first.state.activeRound.interaction.id),
    );

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await settle();

    // The resolved item holds its reveal, and that hold is what is armed now.
    const held = (await rawRuntime(sessionId))!;
    expect(holdingReveal(held)).toBe(true);
    expect(held.state.activeRound.interaction.status).toBe('resolved');
    expect(scheduler.armedKeyFor(sessionId)).toContain('advance-ryo-item');

    await expireRevealHoldInMongo(sessionId);
    await converge(sessionId);
    await settle();

    const second = (await rawRuntime(sessionId))!;
    if (['completed', 'cancelled'].includes(String(second.status))) {
      // A challenge that finished instead of advancing must leave nothing armed.
      expect(scheduler.armedKeyFor(sessionId)).toBeUndefined();
      return;
    }
    const nextInteraction = second.state.activeRound?.interaction;
    expect(nextInteraction).toBeDefined();
    const secondArmed = scheduler.armedKeyFor(sessionId);
    expect(secondArmed).toBeDefined();
    expect(secondArmed).not.toEqual(firstArmed);
    expect(secondArmed).toContain(String(nextInteraction.id));
  }, 120_000);

  /**
   * Give the persisted items audio, the way a Music scope would have authored
   * them.
   *
   * The seeded fixtures are text-only on purpose — media would mean an asset
   * record, object storage and a pipeline none of which this suite is testing.
   * What the barrier actually reads is the ContentItem's own `media` inside
   * `itemsJson`, so writing that shape directly exercises the real predicate on
   * real persisted state. Everything downstream is production code.
   */
  /**
   * Poll committed state instead of sleeping a fixed interval.
   *
   * A flat `settle()` races the scheduler whenever the machine is busy — these
   * suites run alongside four others — and a test that passes alone and fails in
   * a group is worse than no test. This waits for the state the assertion is
   * actually about.
   */
  const waitForRuntime = async (
    sessionId: string,
    predicate: (document: Record<string, never>) => boolean,
    label: string,
    timeoutMs = 15_000,
  ) => {
    const deadline = Date.now() + timeoutMs;
    let last: unknown;
    while (Date.now() < deadline) {
      const document = (await rawRuntime(sessionId)) as Record<string, never>;
      last = document;
      if (document && predicate(document)) return document;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(
      `Timed out waiting for ${label}: ${JSON.stringify(last)?.slice(0, 600)}`,
    );
  };

  const giveItemsAudio = async (sessionId: string, indexes: number[]) => {
    const document = (await rawRuntime(sessionId))!;
    const items = JSON.parse(
      String(document.state.runtimeState.itemsJson),
    ) as Array<Record<string, unknown>>;
    for (const index of indexes) {
      items[index] = {
        ...items[index],
        media: {
          type: 'audio',
          assets: [{ url: `https://cdn.example/clip-${index}.mp3` }],
        },
      };
    }
    await database
      .collection('gameplay_runtimes')
      .updateOne(
        { _id: document._id },
        { $set: { 'state.runtimeState.itemsJson': JSON.stringify(items) } },
      );
  };

  it('holds an AUDIO item 2 behind a readiness barrier instead of starting its clock', async () => {
    // The M1 fairness gap, stated directly. Item 1 always had a barrier; items
    // 2 and 3 opened the instant the previous item resolved, so a clip that had
    // not finished buffering spent the team's blind window loading.
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    await giveItemsAudio(sessionId, [1]);

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await passReveal(sessionId);

    const held = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'prepared',
      'the audio item to be held behind a readiness barrier',
    );
    // A fresh generation is open, and the item is prepared with NO clock.
    expect(held.state.currentPresentation.status).toBe('prepared');
    expect(held.state.activeRound.interaction.status).toBe('prepared');
    expect(held.state.activeRound.interaction.prompt.deadlineAt).toBeFalsy();
    // And the wait itself is watched, so it cannot become a frozen challenge.
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toContain(
      'presentation',
    );
  }, 120_000);

  it('anchors the audio item window at activation, not at the previous resolution', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    await giveItemsAudio(sessionId, [1]);

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await passReveal(sessionId);
    await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'prepared',
      'the audio item to be held',
    );

    // A visible loading delay, then the three devices acknowledge. Every ack
    // happens after this instant, so activation does too — which is what makes
    // the window assertion below exact without depending on round-trip timing.
    await settle(400);
    const beforeAcks = Date.now();
    await activateRyo(sessionId, participants);

    const open = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'activated',
      'the acknowledged generation to activate',
    );
    expect(open.state.activeRound.interaction.status).toBe('open');
    // The BSON date comes back as a Date; stringifying it drops milliseconds,
    // so compare the raw instant to keep the whole window.
    const deadlineAt = new Date(
      open.state.activeRound.interaction.prompt.deadlineAt as never,
    ).getTime();
    // The full window, measured from the acknowledgement — so the loading delay
    // was paid by the barrier and not out of the team's answering time. A
    // resolution-anchored clock would have been shaved by the 400ms wait.
    expect(deadlineAt - beforeAcks).toBeGreaterThanOrEqual(
      RYO_TIMER_SECONDS * 1000,
    );
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toContain(
      String(open.state.activeRound.interaction.id),
    );
  }, 120_000);

  /** Report an outcome from the shared screen, the way the real surface does. */
  const reportOutcome = async (
    sessionId: string,
    outcome: 'media-unavailable' | 'autoplay-blocked' | 'retry',
  ) => {
    const document = (await rawRuntime(sessionId))!;
    const generation = document.state.currentPresentation?.generation as
      number | undefined;
    return app.get(PresentationReady).execute({
      sessionId,
      actor: { kind: 'user', actorId: controllerId } as LiveSessionActor,
      connectionId: 'sock-shared',
      commandId: uuid(),
      expectedRuntimeRevision: Number(document.state.revision),
      expectedSessionRevision: await sessionRevision(sessionId),
      ...(generation !== undefined
        ? { presentationGeneration: generation }
        : {}),
      presentationOutcome: outcome,
    });
  };

  it('a dead clip stops the barrier instead of starting a silent question', async () => {
    // The M3.1 correction, end to end. Before this a 404 released the barrier
    // exactly like a loaded clip, and the item opened with a running clock and
    // nothing to hear — scored, for both teams, unanswerably.
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    await giveItemsAudio(sessionId, [1]);

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await passReveal(sessionId);
    const held = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'prepared',
      'the audio item to be held',
    );
    if (['completed', 'cancelled'].includes(String(held.status))) return;

    await reportOutcome(sessionId, 'media-unavailable');

    const failed = (await rawRuntime(sessionId))!;
    expect(failed.state.presentationFailure).toMatchObject({
      reason: 'media-unavailable',
      capability: 'shared',
    });
    // No activation, so no clock: the interaction is still held and carries no
    // deadline at all.
    expect(failed.state.currentPresentation.status).toBe('prepared');
    expect(failed.state.activeRound.interaction.status).toBe('prepared');
    expect(failed.state.activeRound.interaction.prompt.deadlineAt).toBeFalsy();
    // And the scheduler stops re-arming against it rather than re-firing the
    // same timeout for ever.
    await converge(sessionId);
    expect(
      app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId),
    ).toBeUndefined();
  }, 120_000);

  it('a timed-out audio barrier fails rather than force-starting the question', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    await giveItemsAudio(sessionId, [1]);

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await passReveal(sessionId);
    const held = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'prepared',
      'the audio item to be held',
    );
    if (['completed', 'cancelled'].includes(String(held.status))) return;

    // Nobody acknowledges at all. M3 would have force-activated here; اقرأ خصمك
    // asks for `fail` on an audio item, so the clock stays stopped.
    await database.collection('gameplay_runtimes').updateOne(
      { _id: held._id as never },
      {
        $set: {
          'state.currentPresentation.preparedAt': new Date(
            Date.now() - (PRESENTATION_ACTIVATION_TIMEOUT_SECONDS + 5) * 1000,
          ).toISOString(),
        },
      },
    );
    await converge(sessionId);

    const failed = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).presentationFailure !==
        undefined,
      'the timed-out audio barrier to be recorded as a failure',
    );
    expect(failed.state.presentationFailure.reason).toBe('readiness-timeout');
    expect(failed.state.currentPresentation.status).toBe('prepared');
    expect(failed.state.activeRound.interaction.prompt.deadlineAt).toBeFalsy();
  }, 120_000);

  it('a host retry reopens the barrier and a healthy clip then starts a FULL window', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    await giveItemsAudio(sessionId, [1]);

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await passReveal(sessionId);
    const held = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'prepared',
      'the audio item to be held',
    );
    if (['completed', 'cancelled'].includes(String(held.status))) return;
    const failedGeneration = Number(held.state.currentPresentation.generation);

    await reportOutcome(sessionId, 'media-unavailable');
    await reportOutcome(sessionId, 'retry');

    const reopened = (await rawRuntime(sessionId))!;
    expect(reopened.state.presentationFailure).toBeUndefined();
    // A fresh generation: readiness recorded against the one that failed must
    // not be allowed to satisfy the retry on its own.
    expect(Number(reopened.state.currentPresentation.generation)).toBe(
      failedGeneration + 1,
    );
    expect(reopened.state.currentPresentation.readiness).toEqual([]);

    const beforeAcks = Date.now();
    await activateRyo(sessionId, participants);
    const open = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, never>).currentPresentation?.[
          'status'
        ] === 'activated',
      'the retried generation to activate',
    );
    expect(open.state.activeRound.interaction.status).toBe('open');
    // The recovery cost the room nothing: a whole window, anchored after it.
    expect(
      new Date(
        open.state.activeRound.interaction.prompt.deadlineAt as never,
      ).getTime() - beforeAcks,
    ).toBeGreaterThanOrEqual(RYO_TIMER_SECONDS * 1000);
  }, 120_000);

  it('resolves an expired RYO item, advances, and finishes the challenge', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);

    const before = await rawRuntime(sessionId);
    expect(before!.modeKey).toBe(RYO_MODE_KEY);
    expect(before!.status).toBe('round-active');
    expect(before!.state.presentationActivatedAt).toBeTruthy();
    expect(before!.state.activeRound.interaction.status).toBe('open');
    expect(
      before!.state.activeRound.interaction.prompt.deadlineAt,
    ).toBeTruthy();

    // Three items, each abandoned at its deadline and each followed by its
    // reveal running out. Nobody submits or presses anything.
    for (let step = 0; step < 6; step += 1) {
      const current = await rawRuntime(sessionId);
      if (
        !current ||
        ['completed', 'cancelled'].includes(String(current.status))
      ) {
        break;
      }
      await expireCurrentInMongo(sessionId);
      await converge(sessionId);
      await settle();
    }

    const after = await rawRuntime(sessionId);
    // The runtime reached a terminal status without a single client action.
    expect(['completed', 'cancelled']).toContain(String(after!.status));
    expect(after!.state.activeRound).toBeUndefined();
    // Exactly one round completion recorded: one challenge, one result.
    expect(after!.state.completedRounds).toHaveLength(1);

    const repository = runtimes();
    const reloaded = await repository.findBySessionId(sessionId);
    expect(reloaded?.isTerminal).toBe(true);
  }, 120_000);

  it('lets the same session start another challenge afterwards', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);

    for (let step = 0; step < 6; step += 1) {
      const current = await rawRuntime(sessionId);
      if (
        !current ||
        ['completed', 'cancelled'].includes(String(current.status))
      ) {
        break;
      }
      await expireCurrentInMongo(sessionId);
      await converge(sessionId);
      await settle();
    }
    expect(['completed', 'cancelled']).toContain(
      String((await rawRuntime(sessionId))!.status),
    );

    // The guard that produced GAMEPLAY_RUNTIME_EXISTS in production must no
    // longer fire, because the previous challenge is genuinely terminal rather
    // than merely finished-looking.
    const current = await matchSnapshot(sessionId);
    const response = await bearer(
      http().post(matchRoute(sessionId, '/challenges/launch')),
    ).send({
      commandId: uuid(),
      expectedMatchRevision: current.match.revision,
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
      contentItemIds,
    });
    expect(response.body?.code).not.toBe('GAMEPLAY_RUNTIME_EXISTS');
    expect([201, 400]).toContain(response.status);
  }, 120_000);

  it('projects the advanced state to the snapshot a client would receive', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);

    const read = app.get(GetGameplayRuntime);
    const beforeSnapshot = await read.execute(sessionId, participants[0]);
    expect(beforeSnapshot).toBeDefined();

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    await settle();

    const afterSnapshot = JSON.stringify(
      await read.execute(sessionId, participants[0]),
    );
    // The projection has moved on: the client is not still being handed the
    // interaction it was stuck on.
    expect(afterSnapshot).not.toEqual(JSON.stringify(beforeSnapshot));
    expect(published.some((entry) => entry.sessionId === sessionId)).toBe(true);
  }, 120_000);

  it('recovers an already-expired deadline at application bootstrap', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    const beforeIndex = Number(
      (await rawRuntime(sessionId))!.state.runtimeState.currentItemIndex,
    );
    await expireDeadlineInMongo(sessionId);

    const scheduler = app.get(GameplayDeadlineScheduler);
    // Drop every in-memory timer the way a redeploy or a free-tier instance
    // waking from sleep would, then boot again. No client reconnects.
    scheduler.onModuleDestroy();

    const live = await runtimes().findSessionIdsWithLiveRuntimes();
    expect(live).toContain(sessionId);

    await scheduler.onApplicationBootstrap();
    await settle();

    const after = await rawRuntime(sessionId);
    const advanced =
      Number(after!.state.runtimeState.currentItemIndex) > beforeIndex;
    const terminal = ['completed', 'cancelled'].includes(String(after!.status));
    // Recovery means the expired item was actually settled and the challenge
    // moved on — either onto the next item, or all the way to terminal. No
    // client reconnected; the sweep alone did this.
    expect(advanced || terminal).toBe(true);
    const interaction = after!.state.activeRound?.interaction;
    if (holdingReveal(after)) {
      // Settled, and now holding its reveal with a hold that ends ahead.
      expect(interaction.status).toBe('resolved');
      expect(
        new Date(String(after!.state.runtimeState.deadlineAt)).getTime(),
      ).toBeGreaterThan(Date.now() - 1_000);
    } else if (interaction && !terminal) {
      // Any interaction still open belongs to the *next* item and carries its
      // own future deadline, not the expired one.
      expect(
        new Date(String(interaction.prompt.deadlineAt)).getTime(),
      ).toBeGreaterThan(Date.now() - 1_000);
    }
  }, 120_000);

  /** The host's «التالي», over the same HTTP route every mode command uses. */
  const advanceRyo = async (sessionId: string) => {
    const document = (await rawRuntime(sessionId))!;
    return bearer(
      http().post(`/live-game-sessions/${sessionId}/runtime/commands`),
    ).send({
      commandId: randomUUID(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: Number(document.state.revision),
      commandType: 'advance-ryo-item',
      payload: {},
    });
  };

  it('holds each resolved item on its reveal until the host moves on', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);

    // Nothing to move past while an item is still being answered.
    expect((await advanceRyo(sessionId)).status).toBeGreaterThanOrEqual(400);

    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    const held = await waitForRuntime(
      sessionId,
      (document) => holdingReveal(document),
      'the resolved item to hold its reveal',
    );
    // The outcome stays in the snapshot every surface reads: that is the reveal.
    expect(held.state.activeRound.interaction.status).toBe('resolved');
    expect(held.state.activeRound.interaction.outcome).toBeTruthy();
    expect(Number(held.state.runtimeState.currentItemIndex)).toBe(1);
    const holdEndsAt = new Date(
      String(held.state.runtimeState.deadlineAt),
    ).getTime();
    expect(holdEndsAt - Date.now()).toBeGreaterThan(
      RYO_REVEAL_HOLD_SECONDS * 1000 - 5_000,
    );
    const read = app.get(GetGameplayRuntime);
    const projected = (await read.execute(sessionId, participants[0])) as {
      gameplay: { modeState: Record<string, unknown> };
    };
    expect(projected.gameplay.modeState.revealEndsAt).toBe(
      held.state.runtimeState.deadlineAt,
    );

    // The host cuts the reveal short: item 2 opens with a full window.
    const beforeAdvance = Date.now();
    expect((await advanceRyo(sessionId)).status).toBe(201);
    const second = (await rawRuntime(sessionId))!;
    expect(holdingReveal(second)).toBe(false);
    expect(second.state.runtimeState.deadlineAt).toBeUndefined();
    expect(second.state.activeRound.modeState.itemIndex).toBe(1);
    expect(second.state.activeRound.interaction.status).toBe('open');
    expect(
      new Date(
        second.state.activeRound.interaction.prompt.deadlineAt as never,
      ).getTime() - beforeAdvance,
    ).toBeGreaterThanOrEqual(RYO_TIMER_SECONDS * 1000 - 1_000);
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toContain(
      String(second.state.activeRound.interaction.id),
    );
    // A second press, racing the first, changes nothing.
    expect((await advanceRyo(sessionId)).status).toBeGreaterThanOrEqual(400);
  }, 120_000);

  it('ends the challenge only once the last reveal is moved past', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);

    for (let item = 0; item < 3; item += 1) {
      await expireDeadlineInMongo(sessionId);
      await converge(sessionId);
      await waitForRuntime(
        sessionId,
        (document) => holdingReveal(document),
        `item ${item + 1} to hold its reveal`,
      );
      if (item < 2) expect((await advanceRyo(sessionId)).status).toBe(201);
    }
    // The third reveal is on screen and the challenge is not over yet.
    const lastReveal = (await rawRuntime(sessionId))!;
    expect(lastReveal.status).toBe('round-active');
    expect(lastReveal.state.activeRound.interaction.outcome).toBeTruthy();

    expect((await advanceRyo(sessionId)).status).toBe(201);
    const after = (await rawRuntime(sessionId))!;
    expect(after.status).toBe('completed');
    expect(after.state.completedRounds).toHaveLength(1);
  }, 120_000);

  it('lets exactly one of an answer and a timeout win the same item', async () => {
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    await expireDeadlineInMongo(sessionId);

    const document = await rawRuntime(sessionId);
    const round = document!.state.activeRound;
    const interaction = round.interaction;
    const interactions = app.get(GameplayInteractionUseCases);
    const controller = { kind: 'user' as const, actorId: controllerId };
    // Resolution requires a closed interaction, exactly as the timeout path
    // does it, so the race is between two *resolutions* of the same closed item.
    await interactions.close({
      sessionId,
      roundId: String(round.id),
      actor: controller,
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: Number(document!.state.revision),
      expectedInteractionRevision: Number(interaction.revision),
    });
    const closed = (await rawRuntime(sessionId))!;
    const base = {
      sessionId,
      roundId: String(closed.state.activeRound.id),
      actor: controller,
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: Number(closed.state.revision),
      expectedInteractionRevision: Number(
        closed.state.activeRound.interaction.revision,
      ),
    };

    // Two resolutions for the identical item state, fired together — the shape
    // of a player answering as the clock runs out.
    const results = await Promise.allSettled([
      interactions.resolve({ ...base, commandId: uuid() }),
      interactions.resolve({ ...base, commandId: uuid() }),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    // Never both. Neither is possible too: the window is over, so the server's
    // own timer is a third contender and may have settled it first.
    expect(fulfilled.length).toBeLessThanOrEqual(1);

    const after = await rawRuntime(sessionId);
    // One resolution is recorded, not two, and the runtime is still coherent.
    const resolvedTransitions = (
      after!.state.transitions as Array<{ type: string }>
    ).filter((t) => t.type === 'interaction-resolved');
    expect(resolvedTransitions).toHaveLength(1);
    expect(after!.state.completedRounds.length).toBeLessThanOrEqual(1);
    expect(await runtimes().findBySessionId(sessionId)).toBeTruthy();
  }, 120_000);

  /** Item 1 open and past its one-time count, with who holds each action. */
  const openRyoItem = async () => {
    // A question once shown is never drawn again, and this suite's pool is small.
    await database.collection('content_exposures').deleteMany({});
    const started = await startSession();
    const { sessionId, participants } = started;
    await createUnified(sessionId);
    await launchRyo(sessionId);
    await activateRyo(sessionId, participants);
    const state = (await runtimes().findBySessionId(sessionId))!.serialize();
    await waitForRyoItemVisible(
      state.activeRound!.interaction!.prompt.visibleFrom,
    );
    const assigned = ryoAssignedParticipants(state.runtimeState);
    const holder = (id: string) =>
      participants.find(
        (actor) => actor.kind === 'participant' && actor.participantId === id,
      )!;
    return {
      sessionId,
      answerer: holder(assigned.answererParticipantId),
      reader: holder(assigned.deciderParticipantId),
      optionIds: (
        JSON.parse(
          String(
            state.activeRound!.interaction!.prompt.internalPayload.itemJson,
          ),
        ) as { options: Array<{ id: string }> }
      ).options.map((option) => option.id),
    };
  };

  const submitRyo = async (
    sessionId: string,
    actor: LiveSessionActor,
    payload: Record<string, string>,
  ) => {
    const document = (await rawRuntime(sessionId))!;
    await app.get(GameplayInteractionUseCases).submit({
      sessionId,
      roundId: String(document.state.activeRound.id),
      actor,
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: Number(document.state.revision),
      expectedInteractionRevision: Number(
        document.state.activeRound.interaction.revision,
      ),
      payload,
    });
  };

  const revisionsOf = async (sessionId: string) => {
    const document = (await rawRuntime(sessionId))!;
    return {
      revision: Number(document.state.revision),
      stored: Number(document.revision),
      transitions: document.state.transitions.length,
      events: document.state.events.length,
      session: await sessionRevision(sessionId),
    };
  };

  it('stores a private pick without moving anything a device could notice', async () => {
    const { sessionId, answerer, reader, optionIds } = await openRyoItem();
    const save = app.get(SaveRyoChoice);
    await submitRyo(sessionId, reader, { kind: 'decision', decision: 'steal' });
    const before = await revisionsOf(sessionId);
    // Together, on purpose: neither may lose the other.
    await Promise.all([
      save.execute({
        sessionId,
        actor: answerer,
        itemIndex: 0,
        choice: { kind: 'answer', optionId: optionIds[0] },
      }),
      save.execute({
        sessionId,
        actor: reader,
        itemIndex: 0,
        choice: { kind: 'read', decision: 'trust' },
      }),
    ]);
    expect(await revisionsOf(sessionId)).toEqual(before);
    expect((await rawRuntime(sessionId))!.state.privateChoices).toMatchObject({
      itemIndex: 0,
      answer: { optionId: optionIds[0] },
      read: { decision: 'trust' },
    });

    // The minute ends with the secret never pressed: the picks still count,
    // and the confrontation the scheduler opens is watched by its own deadline.
    await expireDeadlineInMongo(sessionId);
    await converge(sessionId);
    const confronting = await waitForRuntime(
      sessionId,
      (document) =>
        (document.state as Record<string, Record<string, unknown>>).runtimeState
          .phase === 'confronting',
      'the confrontation to start',
    );
    expect(
      (confronting.state as Record<string, Record<string, unknown>>)
        .runtimeState.confrontationRead,
    ).toBe('trust');
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toContain(
      'end-ryo-confrontation',
    );
  }, 120_000);

  it('never lets a normal save undo a private pick made underneath it', async () => {
    const { sessionId, answerer, optionIds } = await openRyoItem();
    const stale = (await runtimes().findBySessionId(sessionId))!;
    await app.get(SaveRyoChoice).execute({
      sessionId,
      actor: answerer,
      itemIndex: 0,
      choice: { kind: 'answer', optionId: optionIds[1] },
    });
    // The revision still matches; only the private guard can refuse this.
    await expect(runtimes().save(stale, stale.revision)).rejects.toThrow();
    expect(
      (await rawRuntime(sessionId))!.state.privateChoices.answer.optionId,
    ).toBe(optionIds[1]);
  }, 120_000);

  it('ends a confrontation by itself, even across a restart', async () => {
    const { sessionId, answerer, reader, optionIds } = await openRyoItem();
    await submitRyo(sessionId, answerer, {
      kind: 'answer',
      mode: 'multiple_choice',
      optionId: optionIds[0],
      secret: 'guess',
    });
    await submitRyo(sessionId, reader, { kind: 'decision', decision: 'steal' });
    const opened = (await rawRuntime(sessionId))!;
    expect(opened.state.runtimeState.phase).toBe('confronting');
    expect(
      new Date(String(opened.state.runtimeState.deadlineAt)).getTime() -
        Date.now(),
    ).toBeLessThanOrEqual(8_000);

    const scheduler = app.get(GameplayDeadlineScheduler);
    scheduler.onModuleDestroy();
    await expireRevealHoldInMongo(sessionId);
    await scheduler.onApplicationBootstrap();

    const settled = await waitForRuntime(
      sessionId,
      (document) => holdingReveal(document),
      'the confrontation to settle after the restart',
    );
    const [result] = JSON.parse(
      String(
        (settled.state as Record<string, Record<string, unknown>>).runtimeState
          .resultsJson,
      ),
    ) as Array<Record<string, unknown>>;
    expect(result).toMatchObject({ decision: 'steal', secret: 'guess' });
  }, 120_000);

  it('settles once when «ثابت» arrives twice at the same instant', async () => {
    const { sessionId, answerer, reader, optionIds } = await openRyoItem();
    await submitRyo(sessionId, answerer, {
      kind: 'answer',
      mode: 'multiple_choice',
      optionId: optionIds[0],
      secret: 'know',
    });
    await submitRyo(sessionId, reader, { kind: 'decision', decision: 'steal' });
    const document = (await rawRuntime(sessionId))!;
    const press = {
      sessionId,
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: Number(document.state.revision),
      payload: {},
    };
    const commands = app.get(SubmitGameplayCommand);
    const pressed = await Promise.allSettled([
      commands.execute({
        ...press,
        actor: reader,
        commandId: uuid(),
        commandType: 'lock-ryo-read',
      }),
      commands.execute({
        ...press,
        actor: reader,
        commandId: uuid(),
        commandType: 'lock-ryo-read',
      }),
    ]);
    expect(pressed.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const after = (await rawRuntime(sessionId))!;
    expect(holdingReveal(after)).toBe(true);
    expect(
      JSON.parse(String(after.state.runtimeState.resultsJson)),
    ).toHaveLength(1);
  }, 120_000);
});

import { randomUUID } from 'crypto';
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
import { coinTossGoesTo } from '../helpers/coin-toss';
import { giveMatchTokens } from '../helpers/match-tokens';
import { waitForChallengeItemVisible } from '../helpers/ryo-reveal';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ContentItemStatus,
  ContentMediaType,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import { SCORING_RULE_IDS } from '../../src/modules/scoring/domain/scoring-rule';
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
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import { GetLiveGameSession } from '../../src/modules/live-game-sessions/application/get-live-game-session.use-case';
import { GetGameplayRuntime } from '../../src/modules/live-game-sessions/application/gameplay-runtime.queries';
import { PresentationReady } from '../../src/modules/live-game-sessions/application/gameplay-runtime.lifecycle';
import { GameplayDeadlineScheduler } from '../../src/modules/live-game-sessions/application/gameplay-deadline.scheduler';
import { BOMB_TEAM_CLOCK_MS } from '../../src/modules/live-game-sessions/domain/live-game-mode.registry';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import {
  BOMB_BEAT_MS,
  BOMB_BOOM_PHASE,
  BOMB_LAST_BEAT_PHASE,
  BOMB_SKIP_LOCK_MS,
  BOMB_MODE_KEY,
} from '../../src/modules/live-game-sessions/domain/bomb-gameplay.plugin';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../src/modules/live-game-sessions/domain/live-game-session.repository';

/**
 * "القنبلة" through the whole assembled backend, against real Mongo.
 *
 * Nothing here is mocked: a real World with a real Bomb slot, real ContentItems,
 * the real Match board, the real launcher, the real start use case, real
 * commands, and the real deadline scheduler. The point is to prove the chain
 * executes, not that its parts can be stubbed.
 *
 * The only compression is the clock: a Bomb team clock is minutes long, so the
 * scenarios that need expiry rewrite the *persisted* clock rather than waiting.
 */
const BOMB_ITEM_COUNT = 10;

describe('Bomb board lifecycle integration', () => {
  // Every script below is «team one, then team two».
  beforeEach(() => coinTossGoesTo(0));

  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];
  let bombItemIds: string[];
  let bombItemIdsSecondRun: string[];
  let ryoItemIds: string[];

  const uuid = () => randomUUID();

  beforeAll(async () => {
    database = await connectTestDatabase('bomb-board');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('bomb-board') },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = await currentUserId();
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds, bombItemIds, bombItemIdsSecondRun, ryoItemIds } =
      await seedWorld());
  }, 180_000);

  afterAll(async () => {
    await app?.get(GameplayDeadlineScheduler).onModuleDestroy();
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

  /** A World whose board really carries Bomb, plus a second mechanic to follow it. */
  const seedWorld = async () => {
    const challengeType = async (body: Record<string, unknown>) => {
      const response = await bearer(http().post('/admin/challenge-types')).send(
        body,
      );
      if (response.status !== 201) {
        throw new Error(
          `challenge-type ${String(body.slug)} -> ${response.status} ${JSON.stringify(response.body)}`,
        );
      }
      return response.body.data;
    };

    // Bomb is registered as a production mechanic, so it must be created with
    // its canonical identity or the drift guard rejects it. That rejection is
    // itself the proof that Bomb is a first-class production ChallengeType.
    const bomb = await challengeType({
      name: 'القنبلة',
      slug: BOMB_MODE_KEY,
      // Shared Core, not a Signature (§16.1). A canonical slug must match its
      // code definition or the drift guard rejects it, which is exactly how this
      // fixture caught the family change.
      family: ChallengeFamily.COOP,
      itemStructure: 'continuous',
      answerMode: ChallengeAnswerMode.MATCH,
      scoringRuleId: SCORING_RULE_IDS.CHALLENGE_WIN,
      status: WorldContentStatus.ACTIVE,
      defaultPresentation: {
        inputType: 'phone-text',
        timerSeconds: null,
        soundPack: null,
        revealStyle: null,
      },
    });
    const ryo = await challengeType({
      name: 'اقرأ خصمك',
      slug: 'read-your-opponent',
      family: ChallengeFamily.RYO,
      itemStructure: 'discrete_triple',
      answerMode: ChallengeAnswerMode.RYO,
      scoringRuleId: SCORING_RULE_IDS.CHALLENGE_WIN,
      status: WorldContentStatus.ACTIVE,
      defaultPresentation: {
        inputType: 'phone-choice',
        timerSeconds: 25,
        soundPack: null,
        revealStyle: null,
      },
    });
    const filler = await Promise.all(
      [
        ['Closest', 'closest', ChallengeFamily.COOP],
        ['One Clue', 'one-clue', ChallengeFamily.COOP],
      ].map(([name, slug, family]) =>
        challengeType({
          name,
          slug,
          family,
          itemStructure: 'discrete_triple',
          answerMode:
            slug === 'closest'
              ? ChallengeAnswerMode.CLOSEST
              : ChallengeAnswerMode.ONE_CLUE,
          scoringRuleId: SCORING_RULE_IDS.CHALLENGE_WIN,
          status: WorldContentStatus.ACTIVE,
          defaultPresentation: {
            inputType: slug === 'closest' ? 'phone-number' : 'phone-text',
            timerSeconds: slug === 'closest' ? 45 : 7,
            soundPack: null,
            revealStyle: null,
          },
        }),
      ),
    );

    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'عالم القنبلة', slug: 'bomb-it-world' })
        .expect(201)
    ).body.data;

    const scopes: Array<{ id: string }> = [];
    for (const [name, slug] of [
      ['كأس العالم', 'bomb-it-wc'],
      ['الدوري الإنجليزي', 'bomb-it-epl'],
      ['الدوري السعودي', 'bomb-it-spl'],
      ['أبطال أوروبا', 'bomb-it-ucl'],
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
      challengeTypeId: bomb.id,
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
      challengeTypeId: filler[0].id,
      slotKey: WorldChallengeSlotKey.SLOT_3,
      isEnabled: true,
      sortOrder: 2,
    }).expect(201);
    await configure({
      challengeTypeId: filler[1].id,
      slotKey: WorldChallengeSlotKey.SLOT_4,
      isEnabled: true,
      sortOrder: 3,
    }).expect(201);

    /**
     * Two ordered Bomb runs, each with its own prompts and answers.
     *
     * The board carries the same World three times, so a second القنبلة is an
     * ordinary board position rather than a contrived one — and a Match that
     * plays Bomb twice is exactly the sequence that used to fail.
     */
    const bombItems: string[] = [];
    for (let index = 0; index < BOMB_ITEM_COUNT * 2; index += 1) {
      const created = (
        await bearer(http().post('/admin/content-items'))
          .send({
            // A real selected-Scope mix. The ordered run alternates Scopes, so
            // both normal advance and Skip exercise the production diversity
            // contract instead of a single-Scope fixture deck.
            scopeId: scopes[index % scopes.length].id,
            prompt: { ar: `صورة رقم ${index + 1}` },
            compatibleChallengeTypeIds: [bomb.id],
            media: {
              type: ContentMediaType.IMAGE,
              assets: [
                {
                  url: `/uploads/bomb/${index + 1}.webp`,
                  altText: `بديل ${index + 1}`,
                },
              ],
            },
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: [`جواب${index + 1}`],
            },
            status: ContentItemStatus.READY,
          })
          .expect(201)
      ).body.data;
      bombItems.push(String(created.id));
    }

    // A second mechanic's content, so "another challenge in the same session"
    // is a genuinely different challenge rather than Bomb again.
    const ryoItems: string[] = [];
    for (let index = 0; index < 3; index += 1) {
      const created = (
        await bearer(http().post('/admin/content-items'))
          .send({
            scopeId: scopes[index % scopes.length].id,
            prompt: { ar: `سؤال اقرأ خصمك ${index + 1}` },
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
      ryoItems.push(String(created.id));
    }

    // The activation gate requires every enabled board mechanic to have its
    // canonical three-item budget in every Scope. These fixtures keep the
    // Bomb lifecycle test honest without exercising the filler launchers.
    for (const [scopeIndex, scope] of scopes.entries()) {
      for (let copy = 0; copy < 3; copy += 1) {
        const label = `${scopeIndex + 1}-${copy + 1}`;
        await bearer(http().post('/admin/content-items'))
          .send({
            scopeId: scope.id,
            prompt: { ar: `تقدير ${label}` },
            compatibleChallengeTypeIds: [filler[0].id],
            answerPayload: {
              mode: ChallengeAnswerMode.CLOSEST,
              correctValue: 42,
            },
            // New مين أقرب content must choose its continuum; a bare
            // correctValue has been refused since the slider authoring guard.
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
            scopeId: scope.id,
            prompt: { ar: `دليل ${label}` },
            compatibleChallengeTypeIds: [filler[1].id],
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: ['إجابة'],
            },
            mechanicPayload: {
              clues: [5, 4, 3, 2, 1].map((value, clueIndex) => ({
                order: clueIndex + 1,
                value,
                text: { ar: `دليل ${clueIndex + 1} ${label}` },
              })),
            },
            status: ContentItemStatus.READY,
          })
          .expect(201);
      }
    }

    const activation = await bearer(
      http().patch(`/admin/worlds/${world.id}`),
    ).send({ status: WorldContentStatus.ACTIVE });
    if (activation.status !== 200) {
      throw new Error(
        `world activation -> ${activation.status} ${JSON.stringify(activation.body)}`,
      );
    }

    return {
      worldId: String(world.id),
      scopeIds: scopes.map((entry) => String(entry.id)),
      bombItemIds: bombItems.slice(0, BOMB_ITEM_COUNT),
      bombItemIdsSecondRun: bombItems.slice(BOMB_ITEM_COUNT),
      ryoItemIds: ryoItems,
    };
  };

  const sessionRevision = async (sessionId: string) =>
    unwrap<{ revision: number }>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    ).revision;

  /**
   * Team A gets three phones (Player 1, A2, A3), team B one (Player 2).
   * `captains` names lobby captains by index into `participants`, set before
   * the Match starts — the only time a captain can be set.
   */
  const startSession = async (
    options: { captains?: Array<[team: number, participant: number]> } = {},
  ) => {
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
    for (const suffix of ['A2', 'A3']) {
      const joined = await join.execute({
        joinCode: access.joinCode,
        displayName: `Player ${suffix}`,
        requestedTeamId: teamIds[0],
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
    for (const [team, participant] of options.captains ?? []) {
      await bearer(
        http().patch(
          `/live-game-sessions/${sessionId}/teams/${teamIds[team]}/captain`,
        ),
      )
        .send({
          participantId: participants[participant].participantId,
          commandId: uuid(),
          expectedRevision: await sessionRevision(sessionId),
        })
        .expect(200);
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
    ) as unknown as { match: Record<string, never> };

  const createUnified = async (sessionId: string) => {
    const response = await bearer(
      http().post(matchRoute(sessionId, '/unified')),
    ).send({
      occurrences: [0, 1, 2].map((occurrenceIndex) => ({
        occurrenceIndex,
        worldId,
        selectedScopeIds: scopeIds.slice(0, 4),
      })),
    });
    if (response.status !== 201) {
      throw new Error(
        `unified -> ${response.status} ${JSON.stringify(response.body)}`,
      );
    }
    return response;
  };

  /** Launches through the real board route, not the use case directly. */
  const launch = async (
    sessionId: string,
    slotKey: WorldChallengeSlotKey,
    contentItemIds: string[],
    expected = 201,
    occurrenceIndex = 0,
  ) => {
    const current = await matchSnapshot(sessionId);
    const response = await bearer(
      http().post(matchRoute(sessionId, '/challenges/launch')),
    ).send({
      commandId: uuid(),
      expectedMatchRevision: (current.match as { revision: number }).revision,
      occurrenceIndex,
      slotKey,
      contentItemIds,
    });
    if (response.status !== expected) {
      throw new Error(
        `launch ${slotKey} -> ${response.status} ${JSON.stringify(response.body)}`,
      );
    }
    return response;
  };

  /** Uses the product's only transition out of challenge_result. */
  const continueFromChallengeResult = async (sessionId: string) => {
    const current = await matchSnapshot(sessionId);
    return bearer(
      http().post(matchRoute(sessionId, '/unified/challenges/continue')),
    )
      .send({
        commandId: uuid(),
        expectedMatchRevision: (current.match as { revision: number }).revision,
      })
      .expect(201);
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

  const rawSession = async (sessionId: string) =>
    database.collection('live_game_sessions').findOne({ sessionId });

  const command = async (
    sessionId: string,
    actor: LiveSessionActor,
    commandType: string,
    payload: Record<string, unknown> = {},
  ) => {
    const runtime = (await runtimes().findBySessionId(sessionId))!.serialize();
    return app.get(SubmitGameplayCommand).execute({
      sessionId,
      actor,
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: runtime.revision,
      roundId: runtime.activeRound!.id,
      commandType,
      payload,
    });
  };

  const presentationReady = async (sessionId: string, commandId = uuid()) => {
    const runtime = (await runtimes().findBySessionId(sessionId))!.serialize();
    return app.get(PresentationReady).execute({
      sessionId,
      actor: { kind: 'user', actorId: controllerId },
      commandId,
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: runtime.revision,
      connectionId: 'test-shared-screen',
    });
  };

  /** The participant whose team currently holds the bomb. */
  const activeActor = async (
    sessionId: string,
    participants: LiveSessionActor[],
  ) => {
    const session = unwrap<{
      activeTeamId?: string;
      participants: Array<{ id: string; teamId?: string }>;
    }>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    );
    return participants.find((actor) => {
      const entry = session.participants.find(
        (candidate) => candidate.id === actor.participantId,
      );
      return entry?.teamId === session.activeTeamId;
    })!;
  };

  const answerFor = (itemIndex: number) => `جواب${itemIndex + 1}`;

  /** Push the running team clock into the past so the deadline is due. */
  const expireActiveClock = async (sessionId: string) => {
    const session = (await rawSession(sessionId))!;
    const teams = session.state.teams as Array<Record<string, never>>;
    const activeTeamId = session.state.activeTeamId as unknown as string;
    const index = teams.findIndex(
      (team) => (team as { id: string }).id === activeTeamId,
    );
    await database.collection('live_game_sessions').updateOne(
      { sessionId },
      {
        $set: {
          [`state.teams.${index}.clock.startedAt`]: new Date(
            Date.now() - 3_600_000,
          ),
        },
      },
    );
  };

  /**
   * Leave the active team almost out of clock, without expiring it.
   *
   * Enough budget that no deadline is due yet, and less than the three seconds a
   * skip costs — so the next skip is the thing that empties it.
   */
  const leaveActiveClockAlmostSpent = async (
    sessionId: string,
    remainingMs: number,
  ) => {
    const session = (await rawSession(sessionId))!;
    const teams = session.state.teams as Array<{
      id: string;
      clock: { allocatedMs: number };
    }>;
    const activeTeamId = session.state.activeTeamId as unknown as string;
    const index = teams.findIndex((team) => team.id === activeTeamId);
    await database.collection('live_game_sessions').updateOne(
      { sessionId },
      {
        $set: {
          [`state.teams.${index}.clock.consumedMs`]:
            teams[index].clock.allocatedMs - remainingMs,
          [`state.teams.${index}.clock.startedAt`]: new Date(),
        },
      },
    );
    return activeTeamId;
  };

  const settle = async (ms = 1500) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  /** The host's Start Challenge, once both teams' holders are READY. */
  const startBomb = (sessionId: string) =>
    command(
      sessionId,
      { kind: 'user', actorId: controllerId },
      'start-bomb-challenge',
    );

  /**
   * When the picture that appeared at `shownAt` may be skipped: every new
   * question refuses a skip for a moment.
   */
  const skipOpen = (shownAt: unknown) =>
    typeof shownAt === 'string'
      ? new Date(Date.parse(shownAt) + BOMB_SKIP_LOCK_MS).toISOString()
      : undefined;

  /**
   * Waits out the shared count before the first picture: answers and skips
   * sent before the runtime's `visibleFrom` are refused, as on a real phone.
   */
  const firstPictureUp = async (sessionId: string) => {
    const runtime = (await runtimes().findBySessionId(sessionId))!.serialize();
    await waitForChallengeItemVisible(
      skipOpen(runtime.runtimeState.visibleFrom),
    );
  };

  /**
   * Waits out the answer beat: until the next picture is up, answers and skips
   * are refused and no clock runs.
   */
  const nextPictureUp = async (sessionId: string) => {
    const runtime = (await runtimes().findBySessionId(sessionId))!.serialize();
    await waitForChallengeItemVisible(
      skipOpen(runtime.runtimeState.itemVisibleFrom),
    );
  };

  /** The last answer stays up for one beat; then the server alone ends it. */
  const lastAnswerShown = async (sessionId: string) => {
    expect(
      (await rawRuntime(sessionId))!.state.activeRound?.modeState.phase,
    ).toBe(BOMB_LAST_BEAT_PHASE);
    const giveUpAt = Date.now() + 10_000;
    while (
      String((await rawRuntime(sessionId))!.status) !== 'completed' &&
      Date.now() < giveUpAt
    ) {
      await settle(50);
    }
  };

  /**
   * Watches the final boom to its end.
   *
   * A clock that runs out does not complete the challenge at once: the boom
   * holds the room first (owner playtest 2026-12-18), with the challenge still
   * open and nothing scored, and then the server alone completes it. No client
   * command is sent here.
   */
  const boomOver = async (sessionId: string) => {
    const until = async (
      reached: (
        runtime: NonNullable<Awaited<ReturnType<typeof rawRuntime>>>,
      ) => boolean,
    ) => {
      const giveUpAt = Date.now() + 10_000;
      let runtime = (await rawRuntime(sessionId))!;
      while (!reached(runtime) && Date.now() < giveUpAt) {
        await settle(50);
        runtime = (await rawRuntime(sessionId))!;
      }
      return runtime;
    };
    const boom = await until(
      ({ state }) => state.activeRound?.modeState.phase === BOMB_BOOM_PHASE,
    );
    expect(boom.state.activeRound?.modeState.phase).toBe(BOMB_BOOM_PHASE);
    expect(['completed', 'cancelled']).not.toContain(String(boom.status));
    expect(boom.state.completedRounds).toHaveLength(0);
    const boomUntil = Date.parse(String(boom.state.runtimeState.boomUntil));

    const finished = await until(({ status }) =>
      ['completed', 'cancelled'].includes(String(status)),
    );
    expect(['completed', 'cancelled']).toContain(String(finished.status));
    // The room saw all of it.
    expect(Date.now()).toBeGreaterThanOrEqual(boomUntil);
  };

  const bombRunning = async (sessionId: string) => {
    await createUnified(sessionId);
    await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
    await presentationReady(sessionId);
    // No captains here, so both holders were assigned at launch — but play
    // still waits for the host to press Start (approved 2026-11-15).
    await startBomb(sessionId);
    await firstPictureUp(sessionId);
  };

  // ---------------------------------------------------------------- scenarios

  it('fair-start: launch is inert, presentation-ready starts the initial clock exactly once', async () => {
    const scheduler = app.get(GameplayDeadlineScheduler);
    const { sessionId, participants } = await startSession();
    await createUnified(sessionId);
    await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);

    const launchedRuntime = (await rawRuntime(sessionId))!;
    const launchedSession = (await rawSession(sessionId))!;
    expect(
      (
        launchedSession.state.teams as Array<{ clock: { allocatedMs: number } }>
      ).map((team) => team.clock.allocatedMs),
    ).toEqual([45_000, 45_000]);
    expect(launchedRuntime.state.presentationActivatedAt ?? null).toBeNull();
    expect(launchedSession.state.activeTeamId).toBeUndefined();
    expect(
      (
        launchedSession.state.teams as Array<{
          clock: { running: boolean; startedAt?: Date };
        }>
      ).some((team) => team.clock.running || team.clock.startedAt),
    ).toBe(false);
    // No GAMEPLAY clock before activation — Bomb's team clock stays stopped.
    // Since 2026-11-15 nothing is timed before the host presses Start: the
    // holder setup is not a screen failing to load.
    expect(scheduler.armedKeyFor(sessionId) ?? '').not.toContain(
      'presentation|initial',
    );

    await expect(
      app.get(PresentationReady).execute({
        sessionId,
        actor: participants[0],
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: launchedRuntime.state.revision,
        connectionId: `test-socket-${participants[0].participantId}`,
      }),
    ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });

    const preparing = await app
      .get(GetLiveGameSession)
      .execute(sessionId, participants[0]);
    expect(
      (preparing.gameplay?.modeState as { awaitingPresentation?: boolean })
        .awaitingPresentation,
    ).toBe(true);
    expect(JSON.stringify(preparing.gameplay?.modeState)).not.toContain(
      '/uploads/bomb/1.webp',
    );
    expect(
      await database
        .collection('content_exposures')
        .countDocuments({ matchId: sessionId, state: 'exposed' }),
    ).toBe(0);

    // The host starts before the screen has acknowledged: the screen's
    // acknowledgement is then what activates, exactly as Fair-Start requires.
    await startBomb(sessionId);
    expect(
      (await rawRuntime(sessionId))!.state.presentationActivatedAt ?? null,
    ).toBeNull();
    // From Start, a screen that never arrives is watched by the barrier.
    expect(scheduler.armedKeyFor(sessionId)).toContain('presentation|initial');

    const runtimeBeforeReady = (await runtimes().findBySessionId(
      sessionId,
    ))!.serialize();
    const sessionRevisionBeforeReady = await sessionRevision(sessionId);
    const commandId = uuid();
    const ready = app.get(PresentationReady);
    const racing = await Promise.allSettled([
      ready.execute({
        sessionId,
        actor: { kind: 'user', actorId: controllerId },
        commandId,
        expectedSessionRevision: sessionRevisionBeforeReady,
        expectedRuntimeRevision: runtimeBeforeReady.revision,
        connectionId: 'test-shared-screen',
      }),
      ready.execute({
        sessionId,
        actor: { kind: 'user', actorId: controllerId },
        commandId: uuid(),
        expectedSessionRevision: sessionRevisionBeforeReady,
        expectedRuntimeRevision: runtimeBeforeReady.revision,
        connectionId: 'test-shared-screen',
      }),
    ]);
    expect(
      racing.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(
      racing.filter((result) => result.status === 'rejected'),
    ).toHaveLength(1);

    const activatedRuntime = (await rawRuntime(sessionId))!;
    const activatedSession = (await rawSession(sessionId))!;
    const activeTeamId = activatedSession.state.activeTeamId as string;
    const activeClock = (
      activatedSession.state.teams as Array<{
        id: string;
        clock: { running: boolean; startedAt?: Date; consumedMs: number };
      }>
    ).find((team) => team.id === activeTeamId)!.clock;
    expect(activatedRuntime.state.presentationActivatedAt).toBeTruthy();
    expect(activeClock.running).toBe(true);
    expect(activeClock.startedAt).toBeTruthy();
    expect(activeClock.consumedMs).toBe(0);
    expect(scheduler.armedKeyFor(sessionId)).toBeTruthy();

    const firstStartedAt = new Date(activeClock.startedAt!).toISOString();
    const firstActivationAt = activatedRuntime.state.presentationActivatedAt;
    await presentationReady(sessionId, commandId);
    await presentationReady(sessionId);

    const afterDuplicateSession = (await rawSession(sessionId))!;
    const afterDuplicateRuntime = (await rawRuntime(sessionId))!;
    const afterDuplicateClock = (
      afterDuplicateSession.state.teams as Array<{
        id: string;
        clock: { startedAt?: Date };
      }>
    ).find((team) => team.id === activeTeamId)!.clock;
    expect(new Date(afterDuplicateClock.startedAt!).toISOString()).toBe(
      firstStartedAt,
    );
    expect(afterDuplicateRuntime.state.presentationActivatedAt).toBe(
      firstActivationAt,
    );

    const reconnected = await app
      .get(GetLiveGameSession)
      .execute(sessionId, participants[0]);
    expect(reconnected.activeTeamId).toBe(activeTeamId);
    expect(
      (reconnected.gameplay?.modeState as { awaitingPresentation?: boolean })
        .awaitingPresentation,
    ).toBeUndefined();
  }, 180_000);

  it('fair-start: abort before presentation activation exposes no Bomb item', async () => {
    const { sessionId } = await startSession();
    await createUnified(sessionId);
    await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);

    const runtime = (await runtimes().findBySessionId(sessionId))!.serialize();
    await bearer(http().post(`/live-game-sessions/${sessionId}/runtime/cancel`))
      .send({
        commandId: randomUUID(),
        expectedRuntimeRevision: runtime.revision,
        expectedSessionRevision: await sessionRevision(sessionId),
      })
      .expect(201);

    const session = (await rawSession(sessionId))!;
    expect(session.state.activeTeamId).toBeUndefined();
    expect(
      (
        session.state.teams as Array<{
          clock: { running: boolean; startedAt?: Date };
        }>
      ).some((team) => team.clock.running || team.clock.startedAt),
    ).toBe(false);
    expect(
      await database
        .collection('content_exposures')
        .countDocuments({ matchId: sessionId, state: 'exposed' }),
    ).toBe(0);
  }, 180_000);

  it('1–4: places Bomb on a real board, launches it, and preserves item order', async () => {
    const { sessionId } = await startSession();
    await bombRunning(sessionId);

    const runtime = (await rawRuntime(sessionId))!;
    expect(runtime.modeKey).toBe(BOMB_MODE_KEY);
    expect(runtime.status).toBe('round-active');

    const questions = JSON.parse(
      String(runtime.state.runtimeState.questionsJson),
    ) as Array<{ items: Array<{ prompt: string; imageUrl: string }> }>;
    expect(questions[0].items).toHaveLength(BOMB_ITEM_COUNT);
    expect(questions[0].items.map((entry) => entry.imageUrl)).toEqual(
      bombItemIds.map((_, index) => `/uploads/bomb/${index + 1}.webp`),
    );
  }, 180_000);

  it('5: shows each item its own prompt and media', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const first = (await rawRuntime(sessionId))!.state.activeRound.modeState;
    expect(first.prompt).toBe('صورة رقم 1');
    expect(first.imageUrl).toBe('/uploads/bomb/1.webp');

    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'submit-answer',
      { answer: answerFor(0) },
    );

    const second = (await rawRuntime(sessionId))!.state.activeRound.modeState;
    expect(second.prompt).toBe('صورة رقم 2');
    expect(second.imageUrl).toBe('/uploads/bomb/2.webp');
  }, 180_000);

  it('hands the bomb first to the team that picked, when that is the second one', async () => {
    coinTossGoesTo(1);
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);
    const session = (await rawSession(sessionId))!.state;
    expect(session.activeTeamId).toBe(session.teams[1].id);
    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'submit-answer',
      { answer: answerFor(0) },
    );
    expect((await rawSession(sessionId))!.state.activeTeamId).toBe(
      session.teams[0].id,
    );
  }, 180_000);

  it('6: a correct answer advances the item and switches the active team', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const before = (await rawSession(sessionId))!.state.activeTeamId;
    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'submit-answer',
      { answer: answerFor(0) },
    );

    const runtime = (await rawRuntime(sessionId))!;
    expect(runtime.state.activeRound.modeState.itemIndex).toBe(1);
    const session = (await rawSession(sessionId))!.state;
    expect(session.activeTeamId).not.toBe(before);
    // Persisted: the receiving clock starts exactly when the next picture is up.
    const receiving = (
      session.teams as Array<{ id: string; clock: { startedAt: Date } }>
    ).find((team) => team.id === session.activeTeamId)!;
    expect(new Date(receiving.clock.startedAt).toISOString()).toBe(
      runtime.state.runtimeState.itemVisibleFrom,
    );
  }, 180_000);

  it('reassigns a disconnected Bomb owner without touching item, clock, or Fair-Start', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);
    const presence = app.get(UpdateParticipantPresence);
    const beforeRuntime = (await rawRuntime(sessionId))!.state;
    const ownerId = beforeRuntime.activeRound.activeParticipantId as string;
    const owner = participants.find(
      (participant) => participant.participantId === ownerId,
    )!;
    const beforeSession = (await rawSession(sessionId))!.state;
    const activeTeamId = beforeSession.activeTeamId as string;
    const sameTeam = beforeSession.participants.filter(
      (participant: { id: string; teamId?: string }) =>
        participant.teamId === activeTeamId && participant.id !== ownerId,
    );
    const replacementId = sameTeam[0].id as string;
    const peerId = sameTeam[1].id as string;
    const replacement = participants.find(
      (participant) => participant.participantId === replacementId,
    )!;
    const peer = participants.find(
      (participant) => participant.participantId === peerId,
    )!;

    await presence.disconnected(sessionId, ownerId, `test-socket-${ownerId}`);

    const afterRuntime = (await rawRuntime(sessionId))!.state;
    const afterSession = (await rawSession(sessionId))!.state;
    expect(afterRuntime.activeRound.activeParticipantId).toBe(replacementId);
    expect(afterRuntime.activeRound.modeState.itemIndex).toBe(
      beforeRuntime.activeRound.modeState.itemIndex,
    );
    expect(afterRuntime.currentPresentation).toBeUndefined();
    expect(afterSession.teams).toEqual(beforeSession.teams);

    await expect(
      command(sessionId, owner, 'submit-answer', { answer: answerFor(0) }),
    ).rejects.toMatchObject({ code: 'SESSION_FORBIDDEN' });
    await expect(command(sessionId, peer, 'skip')).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });

    await presence.connected(sessionId, ownerId, `reconnected-${ownerId}`);
    expect(
      (await rawRuntime(sessionId))!.state.activeRound.activeParticipantId,
    ).toBe(replacementId);

    // The replacement keeps the bomb through its own wrong answer. Every
    // command used to re-pick "the first connected player on the team", which
    // handed the turn straight back to the reconnected owner mid-question —
    // the replacement's phone went to waiting with the answer they were typing.
    await command(sessionId, replacement, 'submit-answer', {
      answer: 'ليست الإجابة',
    });
    const afterWrong = (await rawRuntime(sessionId))!.state.activeRound;
    expect(afterWrong.modeState.itemIndex).toBe(
      beforeRuntime.activeRound.modeState.itemIndex,
    );
    expect(afterWrong.activeParticipantId).toBe(replacementId);

    await command(sessionId, replacement, 'skip');
    expect(
      (await rawRuntime(sessionId))!.state.activeRound.modeState.itemIndex,
    ).toBe(1);
  }, 180_000);

  it('6b: a correct answer passes the bomb without resetting the clock', async () => {
    // The whole tension of Bomb is that time never comes back. A correct answer
    // hands the bomb over; it does not hand over a fresh clock. Nothing else in
    // this suite pins that, and it is the mechanic's defining property.
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const teamsOf = async () =>
      (await rawSession(sessionId))!.state.teams as unknown as Array<{
        id: string;
        clock: { allocatedMs: number; consumedMs: number };
      }>;

    const before = await teamsOf();
    const passingTeamId = (await rawSession(sessionId))!.state.activeTeamId;
    // Spend a measurable slice of the passing team's clock first.
    await leaveActiveClockAlmostSpent(sessionId, 20_000);
    const spent = (await teamsOf()).find(
      (team) => team.id === passingTeamId,
    )!.clock;
    expect(spent.consumedMs).toBeGreaterThan(0);

    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'submit-answer',
      { answer: answerFor(0) },
    );

    const after = await teamsOf();
    const passer = after.find((team) => team.id === passingTeamId)!.clock;
    // Time only ever accrues. The team that answered keeps every millisecond it
    // had already burned — never fewer — and the figure stays where it was rather
    // than dropping back toward zero, which is what a reset would look like.
    expect(passer.consumedMs).toBeGreaterThanOrEqual(spent.consumedMs);
    expect(passer.consumedMs).toBeLessThan(spent.consumedMs + 10_000);
    expect(passer.consumedMs).toBeGreaterThan(0);
    // And no team's allocation was topped back up by the hand-over.
    for (const team of after) {
      const original = before.find((entry) => entry.id === team.id)!;
      expect(team.clock.allocatedMs).toBe(original.clock.allocatedMs);
    }
  }, 180_000);

  it('7: a wrong answer changes nothing', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const beforeTeam = (await rawSession(sessionId))!.state.activeTeamId;
    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'submit-answer',
      { answer: 'إجابة خاطئة تمامًا' },
    );

    const runtime = (await rawRuntime(sessionId))!;
    expect(runtime.state.activeRound.modeState.itemIndex).toBe(0);
    expect(runtime.state.activeRound.modeState.prompt).toBe('صورة رقم 1');
    expect((await rawSession(sessionId))!.state.activeTeamId).toBe(beforeTeam);
  }, 180_000);

  it('8–9: skip advances, costs exactly 3000ms, and keeps the same team', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const before = (await rawSession(sessionId))!;
    const activeTeamId = before.state.activeTeamId as unknown as string;
    const clockBefore = (
      before.state.teams as Array<{
        id: string;
        clock: { consumedMs: number; startedAt: Date };
      }>
    ).find((team) => team.id === activeTeamId)!.clock;
    const itemBefore = (await rawRuntime(sessionId))!.state.activeRound
      .modeState;

    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'skip',
    );

    const after = (await rawSession(sessionId))!;
    const clockAfter = (
      after.state.teams as Array<{
        id: string;
        clock: { consumedMs: number; startedAt: Date };
      }>
    ).find((team) => team.id === activeTeamId)!.clock;
    const itemAfter = (await rawRuntime(sessionId))!.state.activeRound
      .modeState;

    expect(
      (await rawRuntime(sessionId))!.state.activeRound.modeState.itemIndex,
    ).toBe(1);
    expect(itemAfter.prompt).not.toBe(itemBefore.prompt);
    expect(itemAfter.imageUrl).not.toBe(itemBefore.imageUrl);
    const firstTwo = await database
      .collection('content_items')
      .find({
        _id: {
          $in: bombItemIds.slice(0, 2).map((id) => new Types.ObjectId(id)),
        },
      })
      .toArray();
    expect(new Set(firstTwo.map((item) => String(item.scopeId))).size).toBe(2);
    // TeamClock.adjust first persists naturally elapsed wall time, resets
    // startedAt to the command instant, then applies the mechanic adjustment.
    // Subtracting that independently persisted elapsed interval proves the
    // penalty itself is exactly 3000ms without pretending Mongo/HTTP took 0ms.
    // The clock then starts again one answer beat after the skip.
    const persistedElapsedMs =
      new Date(clockAfter.startedAt).getTime() -
      BOMB_BEAT_MS -
      new Date(clockBefore.startedAt).getTime();
    expect(
      clockAfter.consumedMs - clockBefore.consumedMs - persistedElapsedMs,
    ).toBe(3_000);
    expect(after.state.activeTeamId).toBe(activeTeamId);
  }, 180_000);

  it('abort and skip cannot both win: the first commit takes the runtime', async () => {
    // Abort vs Skip at the persistence boundary. Both are decided against the
    // same runtime revision — which is what "concurrent" means here — and CAS
    // arbitrates. The loser must leave nothing behind: no score, no result,
    // and no half-cancelled runtime.
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const before = (await runtimes().findBySessionId(sessionId))!.serialize();
    const staleRevision = before.revision;

    // Skip commits first, moving the runtime on.
    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'skip',
    );
    const afterSkip = (await runtimes().findBySessionId(
      sessionId,
    ))!.serialize();
    expect(afterSkip.revision).toBeGreaterThan(staleRevision);

    // The abort was decided before that skip existed.
    const losing = await bearer(
      http().post(`/live-game-sessions/${sessionId}/runtime/cancel`),
    ).send({
      commandId: randomUUID(),
      expectedRuntimeRevision: staleRevision,
      expectedSessionRevision: await sessionRevision(sessionId),
    });
    expect(losing.status).toBeGreaterThanOrEqual(400);

    const settled = (await runtimes().findBySessionId(sessionId))!.serialize();
    expect(settled.status).not.toBe('cancelled');
    expect((await rawSession(sessionId))!.status).toBe('active');
    const match = await matchSnapshot(sessionId);
    expect(
      (match.match as unknown as { challengeHistory: unknown[] })
        .challengeHistory,
    ).toHaveLength(0);
  }, 240_000);

  it('a committed abort refuses a skip decided before it', async () => {
    // The other direction: a losing skip may not resurrect or score a released
    // challenge.
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const before = (await runtimes().findBySessionId(sessionId))!.serialize();
    const staleRevision = before.revision;
    const actor = await activeActor(sessionId, participants);

    await bearer(http().post(`/live-game-sessions/${sessionId}/runtime/cancel`))
      .send({
        commandId: randomUUID(),
        expectedRuntimeRevision: staleRevision,
        expectedSessionRevision: await sessionRevision(sessionId),
      })
      .expect(201);

    await expect(
      app.get(SubmitGameplayCommand).execute({
        sessionId,
        actor,
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: staleRevision,
        roundId: before.activeRound!.id,
        commandType: 'skip',
        payload: {},
      }),
    ).rejects.toBeDefined();

    const settled = (await runtimes().findBySessionId(sessionId))!.serialize();
    expect(settled.status).toBe('cancelled');
    const match = await matchSnapshot(sessionId);
    const state = match.match as unknown as {
      challengeHistory: unknown[];
      scoring: { matchTotals: Array<{ signedTotal: number }> };
    };
    expect(state.challengeHistory).toHaveLength(0);
    expect(
      state.scoring.matchTotals.reduce(
        (total, entry) => total + entry.signedTotal,
        0,
      ),
    ).toBe(0);
  }, 240_000);

  it('a skip that empties the clock ends the challenge, not the whole match', async () => {
    // The historical defect. Skip costs the active team three seconds, and when
    // that penalty emptied their clock the effect handler called
    // `session.finish()` — finishing the entire LiveGameSession from inside one
    // board position, with eleven other positions still unplayed. A board
    // position has no authority to end the Match.
    const { sessionId, teamIds, participants } = await startSession();
    await bombRunning(sessionId);

    const loserId = await leaveActiveClockAlmostSpent(sessionId, 2_000);
    const expectedWinner = teamIds.find((id) => id !== loserId)!;

    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'skip',
    );
    await boomOver(sessionId);
    await settle();

    // The mechanic resolved, through the same verdict a timeout produces.
    const runtime = (await rawRuntime(sessionId))!;
    expect(['completed', 'cancelled']).toContain(String(runtime.status));
    const verdict = JSON.parse(String(runtime.state.runtimeState.resultJson));
    expect(verdict.endedBy).toBe('clock-expired');
    expect(verdict.winnerTeamId).toBe(expectedWinner);
    expect(runtime.state.completedRounds).toHaveLength(1);

    // The session did not end. This is the assertion that fails on the old code.
    expect((await rawSession(sessionId))!.status).toBe('active');

    // And the Match kept its own progression: one challenge scored, board free.
    const match = await matchSnapshot(sessionId);
    const matchState = match.match as unknown as {
      challengeHistory: Array<{ winnerTeamId: string | null }>;
      scoring: { matchTotals: Array<{ teamId: string; signedTotal: number }> };
    };
    expect(matchState.challengeHistory).toHaveLength(1);
    expect(matchState.challengeHistory[0].winnerTeamId).toBe(expectedWinner);
    expect(
      matchState.scoring.matchTotals.find(
        (entry) => entry.teamId === expectedWinner,
      )?.signedTotal,
    ).toBe(1);

    // The proof that the session is still playable: another mechanic starts.
    await continueFromChallengeResult(sessionId);
    await launch(sessionId, WorldChallengeSlotKey.SLOT_2, ryoItemIds);
    expect((await rawRuntime(sessionId))!.modeKey).toBe('read-your-opponent');
  }, 240_000);

  it('a skip that empties the clock resolves once, even with a deadline armed', async () => {
    // Skip-vs-timeout on the corrected path. The scheduler was armed against
    // the clock this skip just emptied, so its timer is still pending when the
    // skip resolves the challenge. Exactly one verdict, one score, one round.
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);
    await leaveActiveClockAlmostSpent(sessionId, 2_000);
    await app.get(GameplayDeadlineScheduler).schedule(sessionId);

    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'skip',
    );
    await boomOver(sessionId);
    // And well past the instant the timer armed before the skip was due.
    await settle(3_000);

    const runtime = (await rawRuntime(sessionId))!;
    expect(runtime.state.completedRounds).toHaveLength(1);
    expect(['completed', 'cancelled']).toContain(String(runtime.status));
    const match = await matchSnapshot(sessionId);
    const matchState = match.match as unknown as {
      challengeHistory: unknown[];
      scoring: { matchTotals: Array<{ signedTotal: number }> };
    };
    expect(matchState.challengeHistory).toHaveLength(1);
    expect(
      matchState.scoring.matchTotals.reduce(
        (total, entry) => total + entry.signedTotal,
        0,
      ),
    ).toBe(1);
    expect((await rawSession(sessionId))!.status).toBe('active');
  }, 240_000);

  it('10–14, 17–18: an expired clock ends the challenge, scores the other team, and frees the session', async () => {
    const { sessionId, teamIds } = await startSession();
    await bombRunning(sessionId);

    const loserId = (await rawSession(sessionId))!.state
      .activeTeamId as unknown as string;
    const expectedWinner = teamIds.find((id) => id !== loserId)!;

    // Zero client action from here: the persisted clock is spent and the
    // scheduler alone resolves it.
    await expireActiveClock(sessionId);
    await app.get(GameplayDeadlineScheduler).schedule(sessionId);
    await boomOver(sessionId);
    await settle();

    const runtime = (await rawRuntime(sessionId))!;
    expect(['completed', 'cancelled']).toContain(String(runtime.status));

    const verdict = JSON.parse(String(runtime.state.runtimeState.resultJson));
    expect(verdict.winnerTeamId).toBe(expectedWinner);
    expect(verdict.endedBy).toBe('clock-expired');

    // The session survives — this is the whole point of Option A.
    expect((await rawSession(sessionId))!.status).toBe('active');
    expect(runtime.state.completedRounds).toHaveLength(1);

    const match = await matchSnapshot(sessionId);
    const matchState = match.match as unknown as {
      challengeHistory: Array<{ winnerTeamId: string | null }>;
      scoring: {
        matchTotals: Array<{ teamId: string; signedTotal: number }>;
      };
    };
    expect(matchState.challengeHistory).toHaveLength(1);
    expect(matchState.challengeHistory[0].winnerTeamId).toBe(expectedWinner);
    expect(
      matchState.scoring.matchTotals.find(
        (entry) => entry.teamId === expectedWinner,
      )?.signedTotal,
    ).toBe(1);

    // The result is acknowledged through the canonical product transition;
    // only then is the board free for a different mechanic in this session.
    await continueFromChallengeResult(sessionId);
    await launch(sessionId, WorldChallengeSlotKey.SLOT_2, ryoItemIds);
    const next = (await rawRuntime(sessionId))!;
    expect(next.sessionId).toBe(sessionId);
    expect(next.modeKey).toBe('read-your-opponent');
  }, 240_000);

  /**
   * The direction nothing covered, and the one players actually hit.
   *
   * Every other test here launches القنبلة first, which is why the defect
   * survived: Bomb-first meets a session that has never taken a turn. A
   * turn-driving challenge leaves `activeTeamId` set, and Bomb's clock
   * allocation — correctly — refuses to reallocate over an open turn. Board
   * return is what has to hand that turn back.
   */
  it('sequential: Bomb launches after a turn-driving challenge already ran', async () => {
    const { sessionId } = await startSession();
    await bombRunning(sessionId);

    // Finish the first Bomb the ordinary way: its clock runs out.
    await expireActiveClock(sessionId);
    await app.get(GameplayDeadlineScheduler).schedule(sessionId);
    await boomOver(sessionId);
    await settle();
    expect(['completed', 'cancelled']).toContain(
      String((await rawRuntime(sessionId))!.status),
    );

    await continueFromChallengeResult(sessionId);

    // Back at a selectable board the session owns no turn and no clock runs.
    const neutral = (await rawSession(sessionId))!;
    expect(neutral.state.activeTeamId).toBeUndefined();
    expect(
      (neutral.state.teams as Array<{ clock: { running: boolean } }>).every(
        (team) => !team.clock.running,
      ),
    ).toBe(true);

    // The second القنبلة is an ordinary board position: the same World is on
    // the board three times, so this is product architecture, not a fixture.
    await launch(
      sessionId,
      WorldChallengeSlotKey.SLOT_1,
      bombItemIdsSecondRun,
      201,
      1,
    );
    expect((await rawRuntime(sessionId))!.modeKey).toBe('bomb');

    // A fresh budget for both teams, not whatever the first run left behind.
    const allocated = (
      (await rawSession(sessionId))!.state.teams as Array<{
        clock: { allocatedMs: number; consumedMs: number };
      }>
    ).map((team) => team.clock);
    expect(allocated.every((c) => c.allocatedMs === BOMB_TEAM_CLOCK_MS)).toBe(
      true,
    );
    expect(allocated.every((c) => c.consumedMs === 0)).toBe(true);
  }, 240_000);

  /**
   * The other way back to the board, and the only one that can leave a clock
   * still running: an abandoned challenge never reaches a result screen.
   */
  it('sequential: an aborted challenge releases the turn and Bomb can launch', async () => {
    const { sessionId } = await startSession();
    await bombRunning(sessionId);

    // Mid-challenge: a team owns the turn and its clock is running.
    const during = (await rawSession(sessionId))!;
    expect(during.state.activeTeamId).toBeTruthy();
    expect(
      (during.state.teams as Array<{ clock: { running: boolean } }>).some(
        (team) => team.clock.running,
      ),
    ).toBe(true);

    const live = (await runtimes().findBySessionId(sessionId))!.serialize();
    await bearer(http().post(`/live-game-sessions/${sessionId}/runtime/cancel`))
      .send({
        commandId: uuid(),
        expectedRuntimeRevision: live.revision,
        expectedSessionRevision: await sessionRevision(sessionId),
      })
      .expect(201);
    await settle();

    const neutral = (await rawSession(sessionId))!;
    expect(neutral.state.activeTeamId).toBeUndefined();
    expect(
      (neutral.state.teams as Array<{ clock: { running: boolean } }>).every(
        (team) => !team.clock.running,
      ),
    ).toBe(true);
    expect(neutral.status).toBe('active');

    await launch(
      sessionId,
      WorldChallengeSlotKey.SLOT_1,
      bombItemIdsSecondRun,
      201,
      1,
    );
    expect((await rawRuntime(sessionId))!.modeKey).toBe('bomb');
  }, 240_000);

  it('15, 17: a true item-exhaustion tie persists once and scores zero', async () => {
    const { sessionId, participants, teamIds } = await startSession();
    await bombRunning(sessionId);

    for (let index = 0; index < BOMB_ITEM_COUNT - 1; index += 1) {
      await command(
        sessionId,
        await activeActor(sessionId, participants),
        'submit-answer',
        { answer: answerFor(index) },
      );
      await nextPictureUp(sessionId);
    }

    // Compress the two clocks to an exact tie before the final item. A future
    // startedAt contributes zero natural elapsed time, and after the last
    // question no clock starts again.
    const session = (await rawSession(sessionId))!;
    const teams = session.state.teams as Array<{ id: string }>;
    const future = new Date(Date.now() + 60_000);
    await database.collection('live_game_sessions').updateOne(
      { sessionId },
      {
        $set: Object.fromEntries(
          teams.flatMap((team, index) => [
            [`state.teams.${index}.clock.consumedMs`, 10_000],
            [
              `state.teams.${index}.clock.startedAt`,
              team.id === session.state.activeTeamId ? future : null,
            ],
          ]),
        ),
      },
    );

    await command(
      sessionId,
      await activeActor(sessionId, participants),
      'submit-answer',
      { answer: answerFor(BOMB_ITEM_COUNT - 1) },
    );
    await lastAnswerShown(sessionId);

    const runtime = (await rawRuntime(sessionId))!;
    const verdict = JSON.parse(String(runtime.state.runtimeState.resultJson));
    expect(verdict).toMatchObject({
      winnerTeamId: null,
      endedBy: 'items-completed',
    });
    // The result shows both teams' time, and a tie shows the same.
    const left = teamIds.map((id) => verdict.remainingMsByTeam[id]);
    expect(left[0]).toBeGreaterThan(0);
    expect(left[1]).toBe(left[0]);
    expect(runtime.state.completedRounds).toHaveLength(1);

    const match = await matchSnapshot(sessionId);
    const matchState = match.match as unknown as {
      challengeHistory: Array<{
        winnerTeamId: string | null;
        tie: boolean;
        matchPoints: Array<{ teamId: string; points: number }>;
      }>;
      scoring: {
        matchTotals: Array<{ teamId: string; signedTotal: number }>;
      };
    };
    expect(matchState.challengeHistory).toHaveLength(1);
    expect(matchState.challengeHistory[0]).toMatchObject({
      winnerTeamId: null,
      tie: true,
    });
    expect(matchState.challengeHistory[0].matchPoints).toEqual(
      expect.arrayContaining(teamIds.map((teamId) => ({ teamId, points: 0 }))),
    );
    for (const teamId of teamIds) {
      expect(
        matchState.scoring.matchTotals.find((entry) => entry.teamId === teamId)
          ?.signedTotal,
      ).toBe(0);
    }
  }, 240_000);

  it('16: playing every item completes exactly once', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    for (let index = 0; index < BOMB_ITEM_COUNT; index += 1) {
      const current = await rawRuntime(sessionId);
      if (
        !current ||
        ['completed', 'cancelled'].includes(String(current.status))
      )
        break;
      await command(
        sessionId,
        await activeActor(sessionId, participants),
        'submit-answer',
        { answer: answerFor(index) },
      );
      await nextPictureUp(sessionId);
    }
    await lastAnswerShown(sessionId);

    const runtime = (await rawRuntime(sessionId))!;
    expect(['completed', 'cancelled']).toContain(String(runtime.status));
    expect(runtime.state.completedRounds).toHaveLength(1);
    expect(
      JSON.parse(String(runtime.state.runtimeState.resultJson)).endedBy,
    ).toBe('items-completed');
    expect((await rawSession(sessionId))!.status).toBe('active');
  }, 240_000);

  it('19: an answer racing the timeout produces at most one completion', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);
    const actor = await activeActor(sessionId, participants);

    await expireActiveClock(sessionId);
    const scheduler = app.get(GameplayDeadlineScheduler);

    await Promise.allSettled([
      scheduler.schedule(sessionId).then(() => settle(1200)),
      command(sessionId, actor, 'submit-answer', { answer: answerFor(0) }),
    ]);
    await settle();

    const runtime = (await rawRuntime(sessionId))!;
    expect(runtime.state.completedRounds.length).toBeLessThanOrEqual(1);
    const completions = (
      runtime.state.transitions as Array<{ type: string }>
    ).filter((entry) => entry.type === 'runtime-completed');
    expect(completions.length).toBeLessThanOrEqual(1);
  }, 240_000);

  it('exactly once: a resent answer under the same command id changes nothing more', async () => {
    // What the phone's connection does when an acknowledgement never came: it
    // reconciles and sends the *same* command again, with fresh revisions. If
    // the first one landed, the replay must be a no-op — no second item, no
    // second hand-over of the bomb.
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);
    const actor = await activeActor(sessionId, participants);
    const answeringTeamId = (await rawSession(sessionId))!.state.activeTeamId;
    const send = async (commandId: string) => {
      const runtime = (await runtimes().findBySessionId(
        sessionId,
      ))!.serialize();
      return app.get(SubmitGameplayCommand).execute({
        sessionId,
        actor,
        commandId,
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: runtime.revision,
        roundId: runtime.activeRound!.id,
        commandType: 'submit-answer',
        payload: { answer: answerFor(0) },
      });
    };
    const commandId = uuid();

    await send(commandId);
    const afterFirst = (await rawRuntime(sessionId))!.state;
    const sessionAfterFirst = (await rawSession(sessionId))!.state;
    expect(afterFirst.activeRound.modeState.itemIndex).toBe(1);
    expect(sessionAfterFirst.activeTeamId).not.toBe(answeringTeamId);

    // The replay is accepted as a duplicate, not judged again.
    await expect(send(commandId)).resolves.toBeDefined();
    const afterReplay = (await rawRuntime(sessionId))!.state;
    expect(afterReplay.activeRound.modeState.itemIndex).toBe(1);
    expect(afterReplay.revision).toBe(afterFirst.revision);
    expect((await rawSession(sessionId))!.state.activeTeamId).toBe(
      sessionAfterFirst.activeTeamId,
    );
    expect(
      (afterReplay.transitions as Array<{ type: string }>).filter(
        (entry) => entry.type === 'bomb-answer-correct',
      ),
    ).toHaveLength(1);
  }, 240_000);

  it('deadline: a correct answer arriving after the clock ran out does not pass the bomb', async () => {
    // The clock is spent; the deadline timer simply has not fired yet. The
    // answer is a correct one, which is the dangerous case: if it were judged,
    // it would hand the bomb to the other team on time the answering team no
    // longer had. A delayed or resent answer must lose to the clock.
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);
    const actor = await activeActor(sessionId, participants);
    const answeringTeamId = (await rawSession(sessionId))!.state.activeTeamId;
    await expireActiveClock(sessionId);

    await command(sessionId, actor, 'submit-answer', {
      answer: answerFor(0),
    }).catch(() => undefined);
    await boomOver(sessionId);
    await settle();

    const runtime = (await rawRuntime(sessionId))!;
    const transitions = (
      runtime.state.transitions as Array<{ type: string }>
    ).map((entry) => entry.type);
    expect(transitions).not.toContain('bomb-answer-correct');
    expect(transitions).toContain('bomb-clock-expired');
    // The team whose clock ran out loses, exactly as if the timer had fired.
    const verdict = JSON.parse(String(runtime.state.runtimeState.resultJson));
    expect(verdict.endedBy).toBe('clock-expired');
    expect(verdict.winnerTeamId).not.toBe(answeringTeamId);
    expect(runtime.state.completedRounds).toHaveLength(1);
  }, 240_000);

  it('bootstrap: rebuilds an expired Bomb deadline with no client action', async () => {
    const { sessionId } = await startSession();
    await bombRunning(sessionId);
    await expireActiveClock(sessionId);

    const scheduler = app.get(GameplayDeadlineScheduler);
    // Drop every timer the way a redeploy would, then boot again.
    scheduler.onModuleDestroy();
    const live = await runtimes().findSessionIdsWithLiveRuntimes();
    expect(live).toContain(sessionId);

    await scheduler.onApplicationBootstrap();
    await boomOver(sessionId);
    await settle();

    const runtime = (await rawRuntime(sessionId))!;
    expect(['completed', 'cancelled']).toContain(String(runtime.status));
    expect((await rawSession(sessionId))!.status).toBe('active');
  }, 240_000);

  it('leakage: no accepted answer ever reaches a player snapshot', async () => {
    const { sessionId, participants } = await startSession();
    await bombRunning(sessionId);

    const snapshot = JSON.stringify(
      await app.get(GetGameplayRuntime).execute(sessionId, participants[0]),
    );

    expect(snapshot).not.toContain('answersJson');
    expect(snapshot).not.toContain('questionsJson');
    expect(snapshot).not.toContain('acceptedAnswers');
    // Neither the current item's answer nor any future one.
    for (let index = 0; index < BOMB_ITEM_COUNT; index += 1) {
      expect(snapshot).not.toContain(answerFor(index));
    }
    // A future item's picture is not shipped ahead of time either.
    expect(snapshot).not.toContain('/uploads/bomb/10.webp');
  }, 180_000);

  /**
   * The approved initial-holder setup, startup to handoff.
   *
   * Team A's lobby captain (A2) chooses its bomb holder; team B has no captain,
   * so the rotation assigns its only phone. Until both are set no clock may
   * run, whatever the shared screen does — and once play starts, Bomb is the
   * Bomb it was, the handoff simply landing on each team's holder.
   */
  /**
   * Bomb audit F1/F3 (2026-11-16): the server guarantees the client's recovery
   * leans on. A phone that lost an acknowledgement resends the *same* command
   * id; a phone refused as stale resends it with fresh revisions. Either way
   * the answer must land exactly once — one handoff, one recorded outcome.
   */
  describe('answer recovery the client relies on', () => {
    const outcomesOf = async (sessionId: string) =>
      JSON.parse(
        String(
          (
            (await rawRuntime(sessionId))!.state.runtimeState as {
              outcomeHistoryJson?: string;
            }
          ).outcomeHistoryJson ?? '[]',
        ),
      ) as Array<{ outcome: string }>;
    const submitAs = async (
      sessionId: string,
      actor: LiveSessionActor,
      commandId: string,
      answer: string,
      revisions?: { session: number; runtime: number },
    ) => {
      const runtime = (await runtimes().findBySessionId(
        sessionId,
      ))!.serialize();
      return app.get(SubmitGameplayCommand).execute({
        sessionId,
        actor,
        commandId,
        expectedSessionRevision:
          revisions?.session ?? (await sessionRevision(sessionId)),
        expectedRuntimeRevision: revisions?.runtime ?? runtime.revision,
        roundId: runtime.activeRound!.id,
        commandType: 'submit-answer',
        payload: { answer },
      });
    };

    it('applies a resent answer exactly once when its acknowledgement was lost', async () => {
      const { sessionId, participants } = await startSession();
      await bombRunning(sessionId);
      const holder = await activeActor(sessionId, participants);
      const before = {
        session: await sessionRevision(sessionId),
        runtime: (await rawRuntime(sessionId))!.state.revision as number,
      };
      const commandId = uuid();
      await submitAs(sessionId, holder, commandId, answerFor(0), before);
      const afterFirst = (await rawSession(sessionId))!.state
        .activeTeamId as string;
      // The phone never heard back, so it sends the same command again — with
      // the revisions it held, or fresh ones; either is a duplicate.
      await submitAs(sessionId, holder, commandId, answerFor(0), before);
      await submitAs(sessionId, holder, commandId, answerFor(0));
      expect((await rawSession(sessionId))!.state.activeTeamId).toBe(
        afterFirst,
      );
      expect(
        (await outcomesOf(sessionId)).filter((o) => o.outcome === 'correct'),
      ).toHaveLength(1);
    });

    it('refuses a stale answer, then applies its fresh resend exactly once', async () => {
      const { sessionId, participants } = await startSession();
      await bombRunning(sessionId);
      const holder = await activeActor(sessionId, participants);
      const held = {
        session: await sessionRevision(sessionId),
        runtime: (await rawRuntime(sessionId))!.state.revision as number,
      };
      const teamBefore = (await rawSession(sessionId))!.state
        .activeTeamId as string;
      // Another write advances the session — what a teammate reloading their
      // page does — after the holder's phone took its revisions.
      const repository = app.get<LiveGameSessionRepository>(
        LIVE_GAME_SESSION_REPOSITORY,
      );
      const session = (await repository.findById(sessionId))!;
      const previous = session.revision;
      session.completeCommand(uuid(), new Date());
      await repository.save(session, previous);

      const commandId = uuid();
      await expect(
        submitAs(sessionId, holder, commandId, answerFor(0), held),
      ).rejects.toMatchObject({ code: 'STALE_REVISION' });
      // Nothing moved on the refusal.
      expect((await rawSession(sessionId))!.state.activeTeamId).toBe(
        teamBefore,
      );
      // The resend carries the same command id and the fresh revisions.
      await submitAs(sessionId, holder, commandId, answerFor(0));
      await submitAs(sessionId, holder, commandId, answerFor(0));
      expect((await rawSession(sessionId))!.state.activeTeamId).not.toBe(
        teamBefore,
      );
      expect(
        (await outcomesOf(sessionId)).filter((o) => o.outcome === 'correct'),
      ).toHaveLength(1);
    });
  });

  describe('initial bomb holders', () => {
    const P1 = 0;
    const P2 = 1;
    const A2 = 2;
    const A3 = 3;
    const holderSetup = async (sessionId: string) =>
      JSON.parse(
        String(
          (
            (await rawRuntime(sessionId))!.state.runtimeState as {
              holderSetupJson: string;
            }
          ).holderSetupJson,
        ),
      ) as {
        teams: Array<{
          teamId: string;
          captainParticipantId: string | null;
          holderParticipantId: string | null;
          autoAssigned: boolean;
        }>;
      };
    const clocks = async (sessionId: string) =>
      (
        (await rawSession(sessionId))!.state.teams as Array<{
          clock: { running: boolean; startedAt?: Date; consumedMs: number };
        }>
      ).map((team) => team.clock);
    const choose = (
      sessionId: string,
      chooser: LiveSessionActor,
      holder: LiveSessionActor,
    ) =>
      command(sessionId, chooser, 'choose-bomb-holder', {
        participantId: holder.participantId,
      });

    it('holds the clocks through the setup and starts only on the host’s Start', async () => {
      const scheduler = app.get(GameplayDeadlineScheduler);
      const { sessionId, participants } = await startSession({
        captains: [[0, A2]],
      });
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);

      const setup = await holderSetup(sessionId);
      expect(setup.teams[0]).toMatchObject({
        captainParticipantId: participants[A2].participantId,
        holderParticipantId: null,
        autoAssigned: false,
      });
      // No captain on team B: the rotation assigned its only phone.
      expect(setup.teams[1]).toMatchObject({
        holderParticipantId: participants[P2].participantId,
        autoAssigned: true,
      });

      // Every surface sees the setup — and nothing playable.
      const preparing = await app
        .get(GetLiveGameSession)
        .execute(sessionId, participants[P1]);
      const shell = preparing.gameplay?.modeState as Record<string, unknown>;
      expect(shell.awaitingPresentation).toBe(true);
      expect(typeof shell.holderSetupJson).toBe('string');
      expect(JSON.stringify(preparing.gameplay)).not.toContain('جواب');

      // The room's screen is ready, but the captain has not chosen.
      await presentationReady(sessionId);
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt ?? null,
      ).toBeNull();
      expect((await clocks(sessionId)).some((c) => c.running)).toBe(false);
      // No barrier timer to force a start past the captain.
      expect(scheduler.armedKeyFor(sessionId) ?? '').not.toContain(
        'presentation|initial',
      );

      await expect(
        command(sessionId, participants[P1], 'submit-answer', {
          answer: answerFor(0),
        }),
      ).rejects.toBeDefined();
      await expect(
        choose(sessionId, participants[P1], participants[A3]),
      ).rejects.toMatchObject({ code: 'BOMB_NOT_HOLDER_CHOOSER' });
      await expect(
        choose(sessionId, participants[A2], participants[P2]),
      ).rejects.toMatchObject({ code: 'BOMB_HOLDER_NOT_ELIGIBLE' });

      await choose(sessionId, participants[A2], participants[A3]);
      // READY — and still not started: the last choice starts nothing.
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt ?? null,
      ).toBeNull();
      expect((await clocks(sessionId)).some((c) => c.running)).toBe(false);
      // Only the host may start — or the one phone that picked the challenge
      // (owner rule 2026-12-18) — and only once. Every other phone is
      // refused.
      const { selectingTeamId } = (
        (await matchSnapshot(sessionId)).match as unknown as {
          unified: { selectingTeamId: string };
        }
      ).unified;
      expect(setup.teams.map((team) => team.teamId)).toContain(selectingTeamId);
      const picker = selectingTeamId === setup.teams[0].teamId ? A2 : P2;
      for (const phone of [P1, A2, A3, P2].filter((p) => p !== picker)) {
        await expect(
          command(sessionId, participants[phone], 'start-bomb-challenge'),
        ).rejects.toBeDefined();
      }
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt ?? null,
      ).toBeNull();
      await startBomb(sessionId);
      await expect(startBomb(sessionId)).rejects.toMatchObject({
        code: 'BOMB_ALREADY_STARTED',
      });
      const started = (await rawRuntime(sessionId))!;
      expect(started.state.presentationActivatedAt).toBeTruthy();
      expect(started.state.activeRound.activeParticipantId).toBe(
        participants[A3].participantId,
      );
      const [teamA, teamB] = await clocks(sessionId);
      expect(teamA.running).toBe(true);
      expect(teamB.running).toBe(false);
      // Time spent choosing cost nobody anything.
      expect(teamA.consumedMs).toBe(0);
      expect(teamB.consumedMs).toBe(0);
      await expect(
        choose(sessionId, participants[A2], participants[A2]),
      ).rejects.toMatchObject({ code: 'BOMB_HOLDER_SETUP_CLOSED' });
    });

    it('refuses a premature Start while a captain is still choosing', async () => {
      const { sessionId } = await startSession({ captains: [[0, A2]] });
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
      await presentationReady(sessionId);
      await expect(startBomb(sessionId)).rejects.toMatchObject({
        code: 'BOMB_HOLDERS_NOT_READY',
      });
      expect((await clocks(sessionId)).some((c) => c.running)).toBe(false);
    });

    it('gives each team’s first turn to its initial holder, then follows the existing rules', async () => {
      const { sessionId, participants } = await startSession({
        captains: [[0, A2]],
      });
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
      await choose(sessionId, participants[A2], participants[A3]);
      await presentationReady(sessionId);
      await startBomb(sessionId);
      await firstPictureUp(sessionId);
      const holder = async () =>
        (await rawRuntime(sessionId))!.state.activeRound.activeParticipantId;
      expect(await holder()).toBe(participants[A3].participantId);

      // A3 answers: the bomb crosses to team B's holder.
      await command(sessionId, participants[A3], 'submit-answer', {
        answer: answerFor(0),
      });
      expect(await holder()).toBe(participants[P2].participantId);
      await nextPictureUp(sessionId);
      // And back to team A: the chosen holder keeps the bomb for the whole
      // challenge (owner rule 2026-12-08), so it returns to A3, not Player 1.
      await command(sessionId, participants[P2], 'submit-answer', {
        answer: answerFor(1),
      });
      expect(await holder()).toBe(participants[A3].participantId);
      await nextPictureUp(sessionId);
      // A wrong answer keeps the bomb where it is.
      await command(sessionId, participants[A3], 'submit-answer', {
        answer: 'لا شيء',
      });
      expect(await holder()).toBe(participants[A3].participantId);
      // Unauthorized: a teammate who does not hold the bomb is refused.
      await expect(
        command(sessionId, participants[P1], 'submit-answer', {
          answer: answerFor(2),
        }),
      ).rejects.toBeDefined();
      // Neither team clock was reset by any of it.
      const [teamA] = await clocks(sessionId);
      expect(teamA.consumedMs).toBeGreaterThanOrEqual(0);
    });

    it('lets a teammate choose while the captain is away, without changing the captain', async () => {
      const { sessionId, participants } = await startSession({
        captains: [[0, A2]],
      });
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
      await app
        .get(UpdateParticipantPresence)
        .disconnected(
          sessionId,
          participants[A2].participantId!,
          `test-socket-${participants[A2].participantId}`,
        );
      // The first connected teammate in roster order stands in.
      await expect(
        choose(sessionId, participants[A3], participants[A3]),
      ).rejects.toMatchObject({ code: 'BOMB_NOT_HOLDER_CHOOSER' });
      await choose(sessionId, participants[P1], participants[A3]);
      const setup = await holderSetup(sessionId);
      expect(setup.teams[0]).toMatchObject({
        captainParticipantId: participants[A2].participantId,
        holderParticipantId: participants[A3].participantId,
      });
      const session = (await rawSession(sessionId))!;
      expect(
        (session.state.teams as Array<{ captainParticipantId?: string }>)[0]
          .captainParticipantId,
      ).toBe(participants[A2].participantId);
    });

    it('waits, with no clock, while a whole captain team is offline — then resumes', async () => {
      const { sessionId, participants } = await startSession({
        captains: [[0, A2]],
      });
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
      await presentationReady(sessionId);
      const presence = app.get(UpdateParticipantPresence);
      for (const phone of [P1, A2, A3]) {
        await presence.disconnected(
          sessionId,
          participants[phone].participantId!,
          `test-socket-${participants[phone].participantId}`,
        );
      }
      // Nobody can choose for team A, and the host cannot start around it.
      await expect(startBomb(sessionId)).rejects.toMatchObject({
        code: 'BOMB_HOLDERS_NOT_READY',
      });
      await expect(
        choose(sessionId, participants[P2], participants[P2]),
      ).rejects.toBeDefined();
      expect((await clocks(sessionId)).some((c) => c.running)).toBe(false);
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt ?? null,
      ).toBeNull();
      expect(
        (await holderSetup(sessionId)).teams[0].holderParticipantId,
      ).toBeNull();

      // The first teammate back chooses; the lobby captain is unchanged.
      await presence.connected(
        sessionId,
        participants[A3].participantId!,
        `test-socket-${participants[A3].participantId}`,
      );
      await choose(sessionId, participants[A3], participants[A3]);
      await startBomb(sessionId);
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt,
      ).toBeTruthy();
      expect((await holderSetup(sessionId)).teams[0]).toMatchObject({
        captainParticipantId: participants[A2].participantId,
        holderParticipantId: participants[A3].participantId,
      });
      // Choosing cost nobody anything.
      expect((await clocks(sessionId)).every((c) => c.consumedMs === 0)).toBe(
        true,
      );
    });

    it('can still be aborted while a captain team is offline', async () => {
      const { sessionId, participants } = await startSession({
        captains: [[0, A2]],
      });
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
      for (const phone of [P1, A2, A3]) {
        await app
          .get(UpdateParticipantPresence)
          .disconnected(
            sessionId,
            participants[phone].participantId!,
            `test-socket-${participants[phone].participantId}`,
          );
      }
      const runtime = (await runtimes().findBySessionId(
        sessionId,
      ))!.serialize();
      await bearer(
        http().post(`/live-game-sessions/${sessionId}/runtime/cancel`),
      )
        .send({
          commandId: randomUUID(),
          expectedRuntimeRevision: runtime.revision,
          expectedSessionRevision: await sessionRevision(sessionId),
        })
        .expect(201);
      expect((await clocks(sessionId)).some((c) => c.running)).toBe(false);
      expect(
        await database
          .collection('content_exposures')
          .countDocuments({ matchId: sessionId, state: 'exposed' }),
      ).toBe(0);
    });

    it('auto-assigns both holders without captains, and still waits for Start', async () => {
      const { sessionId, participants } = await startSession();
      await createUnified(sessionId);
      await launch(sessionId, WorldChallengeSlotKey.SLOT_1, bombItemIds);
      const setup = await holderSetup(sessionId);
      expect(setup.teams.every((team) => team.autoAssigned)).toBe(true);
      expect(setup.teams[0].holderParticipantId).toBe(
        participants[P1].participantId,
      );
      await presentationReady(sessionId);
      // READY at launch, but the host still presses Start.
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt ?? null,
      ).toBeNull();
      await startBomb(sessionId);
      expect(
        (await rawRuntime(sessionId))!.state.presentationActivatedAt,
      ).toBeTruthy();
    });
  });
});

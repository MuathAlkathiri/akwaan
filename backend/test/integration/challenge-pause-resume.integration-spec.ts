import crypto from 'crypto';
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
import { productionMechanicFixture } from '../fixtures/production-mechanic.fixture';
import { loginForToken } from '../helpers/auth-helper';
import { giveMatchTokens } from '../helpers/match-tokens';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import {
  MatchSlotStatus,
  MatchStage,
} from '../../src/modules/match/domain/match.constants';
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
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../../src/modules/match/persistence/match.repository';
import { CLOSEST_MODE_KEY } from '../../src/modules/live-game-sessions/domain/closest-gameplay.plugin';
import { ONE_CLUE_MODE_KEY } from '../../src/modules/live-game-sessions/domain/one-clue-gameplay.plugin';
import { RYO_MODE_KEY } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import { TOP5_SLUG } from '../../src/modules/world-content/domain/world-content.constants';

/**
 * «العودة إلى اللوحة» pauses, on real replica-set Mongo (owner, 2026-12-21).
 *
 * Reopening the same position must continue the same challenge — the same
 * runtime, the same drawn questions, the same round — with no clock running
 * while it waited on the board. Setup below is the abort suite's, verbatim.
 *
 * (Original abort-suite notes follow.)
 * Abort as a first-class lifecycle transition, on real replica-set Mongo.
 *
 * The product rule behind all of this: starting a challenge and changing your
 * mind must never be able to freeze the game. Abort is therefore a real
 * transition rather than a client-side navigation — it releases the runtime,
 * releases the Match's ownership of the board position, and scores nothing.
 *
 * The races below are deterministic without sleeps or timing luck. Every
 * concurrent lifecycle command in this system carries the runtime revision it
 * was decided against, so "two operations racing" is expressed exactly as a
 * concurrent client would express it: hold the revision read before the other
 * operation committed, then send. CAS decides, and the loser is refused.
 */

type MatchBearingSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']> & {
    unified: NonNullable<
      NonNullable<LiveGameSessionSnapshot['match']>['unified']
    >;
  };
};

describe('challenge pause and resume integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];

  // Real UUIDs: the command DTOs validate the format, and a lifecycle command
  // rejected for a malformed id proves nothing about the lifecycle.
  const uuid = () => crypto.randomUUID();

  beforeAll(async () => {
    database = await connectTestDatabase('challenge-pause');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('challenge-pause') },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = await currentUserId();
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds } = await seedWorld());
  }, 240_000);

  /**
   * A fresh content history for every scenario.
   *
   * These scenarios relaunch the same board position repeatedly as one fixture
   * account, so the per-account no-repeat rule would legitimately exhaust the
   * seeded content partway through. That rule has its own suite; this one is about
   * abort and launch-time recovery, so each scenario starts as a first-time
   * account would.
   */
  beforeEach(async () => {
    await database.collection('content_exposures').deleteMany({});
  });

  afterAll(async () => {
    app?.get(GameplayDeadlineScheduler).onModuleDestroy();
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

  /**
   * A board carrying three genuinely different mechanics.
   *
   * Closest and One-Clue are the two the abort contract had never been proven
   * against on real Mongo; RYO is included so a race can be run on the mechanic
   * whose lifecycle is interaction-driven rather than mode-command-driven.
   */
  const seedWorld = async () => {
    const challengeType = async (slug: string) => {
      const response = await bearer(http().post('/admin/challenge-types')).send(
        // Active, because a draft mechanic cannot legally fill a board slot.
        productionMechanicFixture(slug, {
          status: WorldContentStatus.ACTIVE,
        }),
      );
      if (response.status !== 201) {
        throw new Error(
          `challenge-type ${slug} -> ${response.status} ${JSON.stringify(response.body)}`,
        );
      }
      return response.body.data as { id: string };
    };

    const closest = await challengeType(CLOSEST_MODE_KEY);
    const oneClue = await challengeType(ONE_CLUE_MODE_KEY);
    const ryo = await challengeType(RYO_MODE_KEY);
    // A fourth, distinct mechanic: a World refuses the same challenge type in
    // two board positions, and a unified Match needs all four configured.
    const top5 = await challengeType(TOP5_SLUG);

    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'عالم الإلغاء', slug: 'pause-world' })
        .expect(201)
    ).body.data as { id: string };

    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = (
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `نطاق ${index}`,
            slug: `pause-scope-${index}`,
            status: WorldContentStatus.ACTIVE,
          })
          .expect(201)
      ).body.data as { id: string };
      scopes.push(String(scope.id));
    }

    const configure = (body: Record<string, unknown>) =>
      bearer(
        http().post(`/admin/worlds/${world.id}/challenge-configurations`),
      ).send(body);
    for (const [index, [challengeTypeId, slotKey]] of [
      [closest.id, WorldChallengeSlotKey.SLOT_1],
      [ryo.id, WorldChallengeSlotKey.SLOT_2],
      [oneClue.id, WorldChallengeSlotKey.SLOT_3],
      [top5.id, WorldChallengeSlotKey.SLOT_4],
    ].entries()) {
      await configure({
        challengeTypeId,
        slotKey,
        isEnabled: true,
        sortOrder: index,
      }).expect(201);
    }

    /** Enough ready items per mechanic that a position can be relaunched. */
    const seedItems = async (
      mechanicId: string,
      answerPayload: Record<string, unknown>,
      label: string,
      mechanicPayload?: Record<string, unknown>,
    ) => {
      const ids: string[] = [];
      for (const [scopeIndex, scopeId] of scopes.entries()) {
        for (let round = 0; round < 3; round += 1) {
          const response = await bearer(
            http().post('/admin/content-items'),
          ).send({
            scopeId,
            prompt: { ar: `${label} ${scopeIndex}-${round}` },
            compatibleChallengeTypeIds: [mechanicId],
            answerPayload,
            ...(mechanicPayload ? { mechanicPayload } : {}),
            status: ContentItemStatus.READY,
          });
          if (response.status !== 201) {
            throw new Error(
              `content-item ${label} -> ${response.status} ${JSON.stringify(response.body)}`,
            );
          }
          ids.push(String((response.body.data as { id: string }).id));
        }
      }
      return ids;
    };

    const items: Record<string, string[]> = {
      [CLOSEST_MODE_KEY]: await seedItems(
        closest.id,
        { mode: ChallengeAnswerMode.CLOSEST, correctValue: 42 },
        'أقرب',
        // Test-only filler: مين أقرب content now has to name its continuum.
        {
          closestSlider: { mode: 'numeric-range', min: 0, max: 100, step: 1 },
        },
      ),
      [ONE_CLUE_MODE_KEY]: await seedItems(
        oneClue.id,
        { mode: ChallengeAnswerMode.MATCH, acceptedAnswers: ['ميسي'] },
        'بدليل',
        {
          clues: [5, 4, 3, 2, 1].map((value, index) => ({
            order: index + 1,
            value,
            text: { ar: `دليل ${index + 1}` },
          })),
        },
      ),
      [RYO_MODE_KEY]: await seedItems(
        ryo.id,
        {
          mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
          options: [
            { id: 'right', label: { ar: 'صحيح' } },
            { id: 'wrong', label: { ar: 'خطأ' } },
          ],
          correctOptionId: 'right',
        },
        'اقرأ',
      ),
    };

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
      scopeIds: scopes,
      itemsByMechanic: items,
    };
  };

  /** A live session with two teams, each holding one ready, connected phone. */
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
    const participants: LiveSessionActor[] = [];
    for (const [index, teamId] of teamIds.entries()) {
      const joined = await app.get(JoinLiveSession).execute({
        joinCode: access.joinCode,
        displayName: `لاعب ${index}`,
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
      await app
        .get(UpdateParticipantPresence)
        .connected(
          sessionId,
          joined.participantId,
          `socket-${joined.participantId}`,
        );
      await app.get(SetParticipantReadiness).execute({
        actor,
        ready: true,
        expectedRevision: await sessionRevision(sessionId),
        commandId: uuid(),
      });
      participants.push(actor);
    }

    const ready = await app.get(MarkSessionReady).execute({
      sessionId,
      actorId: controllerId,
      commandId: uuid(),
      expectedRevision: await sessionRevision(sessionId),
    });
    await app.get(StartLiveGameSession).execute({
      sessionId,
      actorId: controllerId,
      commandId: uuid(),
      expectedRevision: ready.revision,
    });
    return { sessionId, teamIds, participants };
  };

  const sessionRevision = async (sessionId: string) =>
    unwrap<{ revision: number }>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    ).revision;

  const matchRoute = (sessionId: string, path = '') =>
    `/live-game-sessions/${sessionId}/match${path}`;

  const snapshotOf = async (sessionId: string) =>
    unwrap<MatchBearingSnapshot>(
      await bearer(http().get(matchRoute(sessionId))).expect(200),
    );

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

  /**
   * Prepare, then launch — the two-step flow every phone-required mechanic
   * takes. No ContentItem id travels either way: the server draws its own
   * content at launch, after re-checking the phones are in the room.
   */
  const launch = async (
    sessionId: string,
    slotKey: WorldChallengeSlotKey,
    occurrenceIndex = 0,
    expected = 201,
  ) => {
    const send = async (path: 'prepare' | 'launch', expectStatus?: number) => {
      const current = await snapshotOf(sessionId);
      const response = await bearer(
        http().post(matchRoute(sessionId, `/unified/challenges/${path}`)),
      ).send({
        commandId: uuid(),
        expectedMatchRevision: current.match.revision,
        occurrenceIndex,
        slotKey,
        selectingTeamId: current.match.unified.selectingTeamId,
      });
      if (expectStatus !== undefined)
        expect(response.status).toBe(expectStatus);
      return response;
    };
    const stage = (await snapshotOf(sessionId)).match.stage.key;
    if (stage !== MatchStage.PREFLIGHT) {
      const prepared = await send('prepare');
      // A refusal at prepare is the answer; there is nothing left to launch.
      if (prepared.status !== 201) {
        expect(prepared.status).toBe(expected);
        return prepared;
      }
    }
    return send('launch', expected);
  };

  const runtimes = () =>
    app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);

  const currentRuntime = async (sessionId: string) =>
    (await runtimes().findBySessionId(sessionId))!.serialize();

  // Fair-start: Closest and One Clue arm no deadline until a surface acknowledges
  // it can present. A test that wants a live, armed challenge presents it first.
  const present = async (sessionId: string) => {
    const runtime = await currentRuntime(sessionId);
    await bearer(
      http().post(
        `/live-game-sessions/${sessionId}/runtime/presentation-ready`,
      ),
    )
      .send({
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: runtime.revision,
      })
      .expect(201);
  };

  const positionOf = (snapshot: MatchBearingSnapshot, key: string) =>
    snapshot.match.unified.board.positions.find(
      (position) => position.positionKey === key,
    )!;

  const command = async (
    sessionId: string,
    path: 'pause' | 'resume',
    body: Record<string, unknown> = {},
  ) => {
    const current = await snapshotOf(sessionId);
    return bearer(
      http().post(matchRoute(sessionId, `/unified/challenges/${path}`)),
    ).send({
      commandId: uuid(),
      expectedMatchRevision: current.match.revision,
      ...body,
    });
  };

  /** Runtime state with every instant blanked: what play has produced. */
  const playState = (state: Record<string, unknown>) =>
    JSON.parse(
      JSON.stringify(state).replace(
        /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g,
        'T',
      ),
    ) as Record<string, unknown>;

  it.each([
    ['مين أقرب', CLOSEST_MODE_KEY, WorldChallengeSlotKey.SLOT_1, '0#slot_1'],
    ['اقرأ خصمك', RYO_MODE_KEY, WorldChallengeSlotKey.SLOT_2, '0#slot_2'],
  ])(
    '%s: launch → back to board → reopen continues the same challenge',
    async (_label, modeKey, slotKey, positionKey) => {
      const { sessionId } = await startSession();
      await createUnified(sessionId);
      await launch(sessionId, slotKey);
      if (modeKey === CLOSEST_MODE_KEY) await present(sessionId);
      const scheduler = app.get(GameplayDeadlineScheduler);
      const before = await currentRuntime(sessionId);
      const launched = await snapshotOf(sessionId);
      const exposuresBefore = await database
        .collection('content_exposures')
        .countDocuments({});
      const matchBefore = (await app
        .get<MatchRepository>(MATCH_REPOSITORY)
        .findActiveBySessionId(sessionId))!;
      const contentBefore = [...matchBefore.currentChallenge!.contentItemIds];
      expect(contentBefore.length).toBeGreaterThan(0);

      // Back to the board.
      const paused = await command(sessionId, 'pause');
      expect(paused.status).toBe(201);
      const onBoard = await snapshotOf(sessionId);
      expect(onBoard.match.stage.key).toBe(MatchStage.BOARD);
      expect(onBoard.match.currentChallenge).toBeUndefined();
      const position = positionOf(onBoard, positionKey);
      expect(position.status).toBe(MatchSlotStatus.IN_PROGRESS);
      expect(position.pausedAt).toEqual(expect.any(String));
      const suspended = await currentRuntime(sessionId);
      expect(suspended.id).toBe(before.id);
      expect(suspended.suspendedAt).toEqual(expect.any(String));
      expect(scheduler.armedKeyFor(sessionId)).toBeUndefined();
      // Nothing was released: the questions stay reserved for this challenge.
      expect(
        await database.collection('content_exposures').countDocuments({}),
      ).toBe(exposuresBefore);

      // Another position cannot open while this one waits.
      const other = await bearer(
        http().post(matchRoute(sessionId, '/unified/challenges/prepare')),
      ).send({
        commandId: uuid(),
        expectedMatchRevision: onBoard.match.revision,
        occurrenceIndex: 1,
        slotKey: WorldChallengeSlotKey.SLOT_1,
        selectingTeamId: onBoard.match.unified.selectingTeamId,
      });
      expect(other.status).toBe(400);
      expect(JSON.stringify(other.body)).toContain('MATCH_CHALLENGE_PAUSED');

      // Play from a phone is refused while paused.
      const refused = await bearer(
        http().post(
          `/live-game-sessions/${sessionId}/runtime/presentation-ready`,
        ),
      ).send({
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: suspended.revision,
      });
      expect(refused.status).toBeGreaterThanOrEqual(400);

      // Reopen the same circle.
      const resumed = await command(sessionId, 'resume', {
        occurrenceIndex: 0,
        slotKey,
      });
      expect(resumed.status).toBe(201);
      const back = await snapshotOf(sessionId);
      expect(back.match.stage.key).toBe(MatchStage.CHALLENGE);
      expect(back.match.currentChallenge?.runtimeId).toBe(before.id);
      expect(back.match.currentChallenge?.startedAt).toBe(
        launched.match.currentChallenge?.startedAt,
      );
      const after = await currentRuntime(sessionId);
      expect(after.id).toBe(before.id);
      expect(after.suspendedAt ?? null).toBeNull();
      expect(after.activeRound?.id).toBe(before.activeRound?.id);
      expect(playState(after.runtimeState)).toEqual(
        playState(before.runtimeState),
      );
      const matchAfter = (await app
        .get<MatchRepository>(MATCH_REPOSITORY)
        .findActiveBySessionId(sessionId))!;
      expect(matchAfter.currentChallenge!.contentItemIds).toEqual(
        contentBefore,
      );
      if (modeKey === CLOSEST_MODE_KEY) {
        // Its answer clock is armed again, never earlier than it was.
        expect(scheduler.armedKeyFor(sessionId)).toBeDefined();
        const deadline = (state: Record<string, unknown>) =>
          Date.parse(String(state.deadlineAt ?? ''));
        if (Number.isFinite(deadline(before.runtimeState))) {
          expect(deadline(after.runtimeState)).toBeGreaterThanOrEqual(
            deadline(before.runtimeState),
          );
        }
      }
    },
    240_000,
  );
});

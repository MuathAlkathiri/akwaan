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
  ContentMediaType,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import {
  MatchStage,
  MatchStatus,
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
  MATCH_REPOSITORY,
  MatchRepository,
} from '../../src/modules/match/persistence/match.repository';
import { GameplayObserverRegistry } from '../../src/modules/live-game-sessions/application/gameplay-observer.registry';
import { PresentationReady } from '../../src/modules/live-game-sessions/application/gameplay-runtime.lifecycle';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import {
  BOMB_MODE_KEY,
  BOMB_SKIP_LOCK_MS,
  BOMB_UNSPENT_MS,
} from '../../src/modules/live-game-sessions/domain/bomb-gameplay.plugin';
import { waitForChallengeItemVisible } from '../helpers/ryo-reveal';
import { CLOSEST_MODE_KEY } from '../../src/modules/live-game-sessions/domain/closest-gameplay.plugin';
import { ONE_CLUE_MODE_KEY } from '../../src/modules/live-game-sessions/domain/one-clue-gameplay.plugin';
import { RYO_MODE_KEY } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';

/**
 * Playing a finished Match again from «مبارياتي» with the same questions, on
 * real replica-set Mongo (owner, 2026-12-21). Setup is the pause suite's.
 */

type MatchBearingSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']> & {
    unified: NonNullable<
      NonNullable<LiveGameSessionSnapshot['match']>['unified']
    >;
  };
};

describe('match replay integration', () => {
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
    database = await connectTestDatabase('match-replay');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('match-replay') },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = await currentUserId();
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds } = await seedWorld());
  }, 240_000);

  /**
   * (Kept from the pause suite.) A fresh content history for every scenario.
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
    const bomb = await challengeType(BOMB_MODE_KEY);

    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'عالم الإعادة', slug: 'replay-world' })
        .expect(201)
    ).body.data as { id: string };

    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = (
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `نطاق ${index}`,
            slug: `replay-scope-${index}`,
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
      [bomb.id, WorldChallengeSlotKey.SLOT_4],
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
      /** Fields that must differ between items: Bomb's picture and answer. */
      own?: (key: string) => Record<string, unknown>,
      perScope = 3,
    ) => {
      const ids: string[] = [];
      for (const [scopeIndex, scopeId] of scopes.entries()) {
        for (let round = 0; round < perScope; round += 1) {
          const response = await bearer(
            http().post('/admin/content-items'),
          ).send({
            scopeId,
            prompt: { ar: `${label} ${scopeIndex}-${round}` },
            compatibleChallengeTypeIds: [mechanicId],
            answerPayload,
            ...(mechanicPayload ? { mechanicPayload } : {}),
            ...(own?.(`${scopeIndex}-${round}`) ?? {}),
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
      // Enough for a run in each of two Matches of one account.
      [BOMB_MODE_KEY]: await seedItems(
        bomb.id,
        {},
        'صورة',
        undefined,
        (key) => ({
          media: {
            type: ContentMediaType.IMAGE,
            assets: [{ url: `/uploads/bomb/${key}.webp`, altText: key }],
          },
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: [`جواب ${key}`],
          },
        }),
        5,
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

  const matches = () => app.get<MatchRepository>(MATCH_REPOSITORY);

  const runtimes = () =>
    app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);
  const runtimeOf = async (sessionId: string) =>
    (await runtimes().findBySessionId(sessionId))!;
  const host = (): LiveSessionActor => ({
    kind: 'user',
    actorId: controllerId,
  });

  /** Every surface the runtime waits for says it is showing the challenge. */
  const showChallenge = async (
    sessionId: string,
    participants: LiveSessionActor[],
  ) => {
    const surfaces = (
      await runtimeOf(sessionId)
    ).requiredPresentationSurfaces() ?? [{ capability: 'shared' as const }];
    for (const surface of surfaces) {
      const phone =
        'participantId' in surface
          ? participants.find((entry) =>
              entry.kind === 'participant'
                ? entry.participantId === surface.participantId
                : false,
            )
          : undefined;
      await app.get(PresentationReady).execute({
        sessionId,
        actor: phone ?? host(),
        connectionId: `screen-${surface.capability}`,
        commandId: uuid(),
        expectedRuntimeRevision: (await runtimeOf(sessionId)).revision,
        expectedSessionRevision: await sessionRevision(sessionId),
      });
    }
  };

  const send = async (
    sessionId: string,
    commandType: string,
    actor: LiveSessionActor = host(),
  ) => {
    const runtime = (await runtimeOf(sessionId)).serialize();
    return app.get(SubmitGameplayCommand).execute({
      sessionId,
      actor,
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: runtime.revision,
      roundId: runtime.activeRound!.id,
      commandType,
      payload: {},
    });
  };

  const until = async (what: string, done: () => Promise<boolean>) => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (await done()) return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`timed out waiting for ${what}`);
  };

  /** Three اقرأ خصمك items nobody answers, each reveal moved past by the host. */
  const finishRyo = async (
    sessionId: string,
    participants: LiveSessionActor[],
  ) => {
    await showChallenge(sessionId, participants);
    for (let item = 0; item < 3; item += 1) {
      // Only the clock is compressed; the scheduler resolves the item itself.
      await database.collection('gameplay_runtimes').updateOne(
        { sessionId, status: 'round-active' },
        {
          $set: {
            'state.activeRound.interaction.prompt.deadlineAt': new Date(
              Date.now() - 5_000,
            ),
          },
        },
      );
      const runtime = await runtimeOf(sessionId);
      await app.get(GameplayObserverRegistry).notifyRuntimeMutated({
        sessionId,
        runtimeId: runtime.id,
        runtimeState: runtime.serialize(),
      });
      await until(
        `item ${item + 1} to resolve`,
        async () =>
          (await runtimeOf(sessionId)).serialize().runtimeState.phase ===
          'between_items',
      );
      await send(sessionId, 'advance-ryo-item');
    }
  };

  /** One picture skipped, then the clock runs out on the second. */
  const finishBombOnSecondPicture = async (
    sessionId: string,
    participants: LiveSessionActor[],
  ) => {
    await showChallenge(sessionId, participants);
    await send(sessionId, 'start-bomb-challenge');
    const { visibleFrom } = (await runtimeOf(sessionId)).serialize()
      .runtimeState;
    // A new question refuses a skip for a moment after it appears.
    await waitForChallengeItemVisible(
      new Date(
        Date.parse(String(visibleFrom)) + BOMB_SKIP_LOCK_MS,
      ).toISOString(),
    );
    const holder = (await runtimeOf(sessionId)).serialize().activeRound!
      .activeParticipantId;
    await send(
      sessionId,
      'skip',
      participants.find((entry) => entry.actorId === holder),
    );
    // A picture that has only just appeared when the clock runs out is not used
    // up, so this one is left on screen past that first moment.
    const { itemVisibleFrom } = (await runtimeOf(sessionId)).serialize()
      .runtimeState;
    const usedUpAt = Date.parse(String(itemVisibleFrom)) + BOMB_UNSPENT_MS;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, usedUpAt - Date.now()) + 100),
    );
    const session = (await database
      .collection('live_game_sessions')
      .findOne({ sessionId }))!;
    const active = (session.state.teams as Array<{ id: string }>).findIndex(
      (team) => team.id === session.state.activeTeamId,
    );
    await database.collection('live_game_sessions').updateOne(
      { sessionId },
      {
        $set: {
          // Spent now, not an hour before the picture appeared.
          [`state.teams.${active}.clock.startedAt`]: new Date(),
          [`state.teams.${active}.clock.consumedMs`]:
            session.state.teams[active].clock.allocatedMs,
        },
      },
    );
    await app.get(GameplayDeadlineScheduler).schedule(sessionId);
    // The boom holds the room first; the challenge ends when the hold does.
    await until(
      'the bomb to end',
      async () =>
        !(await matches().findActiveBySessionId(sessionId))!.currentChallenge,
    );
  };

  /** Back to the board from the result screen. */
  const backToBoard = async (sessionId: string) =>
    bearer(http().post(matchRoute(sessionId, '/unified/challenges/continue')))
      .send({
        commandId: uuid(),
        expectedMatchRevision: (await snapshotOf(sessionId)).match.revision,
      })
      .expect(201);

  /** Replays the Match in a new room; what each of the two positions plays. */
  const replayedDecks = async (sourceMatchId: string) => {
    const decks: Record<string, string[] | string> = {};
    const room = await startSession();
    await bearer(http().post(matchRoute(room.sessionId, '/unified/replay')))
      .send({ sourceMatchId })
      .expect(201);
    for (const slotKey of [
      WorldChallengeSlotKey.SLOT_2,
      WorldChallengeSlotKey.SLOT_4,
    ]) {
      const board = (await snapshotOf(room.sessionId)).match.unified.board;
      const position = board.positions.find(
        (entry) => entry.positionKey === `0#${slotKey}`,
      )!;
      if (position.status === 'unavailable') {
        decks[slotKey] = 'unavailable';
        continue;
      }
      await launch(room.sessionId, slotKey);
      const active = (await matches().findActiveBySessionId(room.sessionId))!;
      decks[slotKey] = [...active.currentChallenge!.contentItemIds];
      await bearer(
        http().post(`/live-game-sessions/${room.sessionId}/runtime/cancel`),
      )
        .send({
          commandId: uuid(),
          expectedRuntimeRevision: (await runtimeOf(room.sessionId)).revision,
          expectedSessionRevision: await sessionRevision(room.sessionId),
        })
        .expect(201);
    }
    return decks;
  };

  it('records what اقرأ خصمك and القنبلة showed when they finish, and replays exactly that', async () => {
    const first = await startSession();
    await createUnified(first.sessionId);
    await launch(first.sessionId, WorldChallengeSlotKey.SLOT_2);
    await finishRyo(first.sessionId, first.participants);
    await backToBoard(first.sessionId);
    await launch(first.sessionId, WorldChallengeSlotKey.SLOT_4);
    await finishBombOnSecondPicture(first.sessionId, first.participants);

    const played = (await matches().findActiveBySessionId(first.sessionId))!;
    const [ryo, bomb] = played.challengeResults;
    expect(ryo.challengeKey).toBe(RYO_MODE_KEY);
    expect(bomb.challengeKey).toBe(BOMB_MODE_KEY);
    expect(ryo.contentItemIds).toHaveLength(3);
    expect(bomb.contentItemIds.length).toBeGreaterThanOrEqual(10);

    // Ten more positions are other suites' business: only the status moves,
    // both results stay as the real completion wrote them.
    await database.collection('matches').updateOne(
      { matchId: played.id },
      {
        $set: {
          status: MatchStatus.COMPLETED,
          stage: MatchStage.MATCH_COMPLETE,
          completedAt: new Date(),
        },
      },
    );
    const shown = {
      [WorldChallengeSlotKey.SLOT_2]: ryo.contentItemIds,
      [WorldChallengeSlotKey.SLOT_4]: bomb.contentItemIds.slice(0, 2),
    };
    expect({
      [WorldChallengeSlotKey.SLOT_2]: ryo.presentedContentItemIds,
      [WorldChallengeSlotKey.SLOT_4]: bomb.presentedContentItemIds,
    }).toEqual(shown);
    expect(await replayedDecks(played.id)).toEqual(shown);
  }, 240_000);

  it('replays a Match stored with empty shown lists from the no-repeat history, and nothing when the history has none', async () => {
    const first = await startSession();
    await createUnified(first.sessionId);
    await launch(first.sessionId, WorldChallengeSlotKey.SLOT_2);
    await finishRyo(first.sessionId, first.participants);
    await backToBoard(first.sessionId);
    await launch(first.sessionId, WorldChallengeSlotKey.SLOT_4);
    await finishBombOnSecondPicture(first.sessionId, first.participants);
    const played = (await matches().findActiveBySessionId(first.sessionId))!;
    const [ryo, bomb] = played.challengeResults;

    // As every Match finished between 2026-12-21 and this fix is stored.
    await database.collection('matches').updateOne(
      { matchId: played.id },
      {
        $set: {
          status: MatchStatus.COMPLETED,
          stage: MatchStage.MATCH_COMPLETE,
          completedAt: new Date(),
          'challengeResults.0.presentedContentItemIds': [],
          'challengeResults.1.presentedContentItemIds': [],
        },
      },
    );
    expect(await replayedDecks(played.id)).toEqual({
      [WorldChallengeSlotKey.SLOT_2]: ryo.contentItemIds,
      [WorldChallengeSlotKey.SLOT_4]: bomb.contentItemIds.slice(0, 2),
    });

    await database
      .collection('content_exposures')
      .deleteMany({ matchId: played.id });
    expect(await replayedDecks(played.id)).toEqual({
      [WorldChallengeSlotKey.SLOT_2]: 'unavailable',
      [WorldChallengeSlotKey.SLOT_4]: 'unavailable',
    });
  }, 240_000);

  it('replays an older finished Match: only what the history says was shown comes back, the unplayed position stays «غير متاح»', async () => {
    // The first evening: one position played for real, so its questions are
    // the server's own draw and are already in this account's history.
    const first = await startSession();
    await createUnified(first.sessionId);
    await launch(first.sessionId, WorldChallengeSlotKey.SLOT_2);
    const played = (await matches().findActiveBySessionId(first.sessionId))!;
    const recorded = [...played.currentChallenge!.contentItemIds];
    expect(recorded.length).toBeGreaterThan(0);
    const challengeTypeId = played
      .unifiedBoard()
      .find(
        (position) =>
          position.occurrenceIndex === 0 &&
          position.slotKey === WorldChallengeSlotKey.SLOT_2,
      )!.challengeTypeId;

    // Finishing twelve challenges is other suites' business: the stored Match
    // is moved to its finished state with that one result, written as a Match
    // finished before shown questions were recorded on results — so what it
    // showed can only come from the no-repeat history.
    const completedAt = new Date();
    await database.collection('matches').updateOne(
      { matchId: played.id },
      {
        $set: {
          status: MatchStatus.COMPLETED,
          stage: MatchStage.MATCH_COMPLETE,
          completedAt,
          challengeResults: [
            {
              id: uuid(),
              positionKey: '0#slot_2',
              occurrenceIndex: 0,
              slotKey: WorldChallengeSlotKey.SLOT_2,
              worldId,
              selectedScopeIds: scopeIds.slice(0, 4),
              challengeTypeId,
              challengeTypeSlug: RYO_MODE_KEY,
              challengeKey: RYO_MODE_KEY,
              runtimeId: played.currentChallenge!.runtimeId,
              contentItemIds: recorded,
              winnerTeamId: null,
              tie: true,
              scoreEventIds: [],
              details: {},
              startedAt: completedAt,
              completedAt,
            },
          ],
        },
        $unset: { currentChallenge: '' },
      },
    );
    // Drawn but never shown: the history holds only reservations, so the
    // replay has nothing it may show there.
    const unshownRoom = await startSession();
    expect(
      (
        await bearer(
          http().post(matchRoute(unshownRoom.sessionId, '/unified/replay')),
        ).send({ sourceMatchId: played.id })
      ).status,
    ).toBe(201);
    const unshown = await snapshotOf(unshownRoom.sessionId);
    expect(
      unshown.match.unified.board.positions.find(
        (position) => position.positionKey === '0#slot_2',
      )!.status,
    ).toBe('unavailable');
    await database
      .collection('matches')
      .updateOne(
        { liveSessionId: unshownRoom.sessionId, status: MatchStatus.ACTIVE },
        { $set: { status: MatchStatus.CANCELLED } },
      );

    // The players saw them: the history now says so under the original Match.
    await database.collection('content_exposures').updateMany(
      { matchId: played.id },
      {
        $set: {
          state: 'exposed',
          exposedAt: completedAt,
          reservationExpiresAt: null,
        },
      },
    );
    const exposuresBefore = await database
      .collection('content_exposures')
      .countDocuments({});

    // Another evening, a new room: «العبوها من جديد».
    const second = await startSession();
    const replayed = await bearer(
      http().post(matchRoute(second.sessionId, '/unified/replay')),
    ).send({ sourceMatchId: played.id });
    expect(replayed.status).toBe(201);
    const replay = (await matches().findActiveBySessionId(second.sessionId))!;
    expect(replay.id).not.toBe(played.id);
    expect(replay.replaySource?.sourceMatchId).toBe(played.id);

    // A position the original never played is «غير متاح» and cannot be
    // opened: it is never refilled with a new question.
    const board = await snapshotOf(second.sessionId);
    const neverPlayed = board.match.unified.board.positions.find(
      (position) => position.positionKey === '0#slot_1',
    )!;
    expect(neverPlayed.status).toBe('unavailable');
    const refused = await bearer(
      http().post(matchRoute(second.sessionId, '/unified/challenges/prepare')),
    ).send({
      commandId: uuid(),
      expectedMatchRevision: board.match.revision,
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_1,
      selectingTeamId: board.match.unified.selectingTeamId,
    });
    expect(refused.status).toBe(400);
    expect(JSON.stringify(refused.body)).toContain(
      'MATCH_REPLAY_POSITION_UNAVAILABLE',
    );

    await launch(second.sessionId, WorldChallengeSlotKey.SLOT_2);
    const launched = (await matches().findActiveBySessionId(second.sessionId))!;
    expect(launched.currentChallenge!.contentItemIds).toEqual(recorded);
    // Nothing was reserved or recorded for the replayed questions.
    expect(
      await database.collection('content_exposures').countDocuments({}),
    ).toBe(exposuresBefore);

    // The finished Match is untouched.
    const source = (await matches().findById(played.id))!;
    expect(source.status).toBe(MatchStatus.COMPLETED);
    expect(source.challengeResults).toHaveLength(1);
  }, 240_000);

  it('refuses to replay a Match that has not finished', async () => {
    const first = await startSession();
    await createUnified(first.sessionId);
    const active = (await matches().findActiveBySessionId(first.sessionId))!;
    const second = await startSession();

    const refused = await bearer(
      http().post(matchRoute(second.sessionId, '/unified/replay')),
    ).send({ sourceMatchId: active.id });

    expect(refused.status).toBe(400);
    expect(JSON.stringify(refused.body)).toContain('MATCH_REPLAY_NOT_FINISHED');
  }, 240_000);
});

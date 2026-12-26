import { MEDIA_OBJECT_STORAGE } from '../../src/common/uploads/media-object-storage';
import crypto from 'crypto';
import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import { coinTossGoesTo } from '../helpers/coin-toss';
import { giveMatchTokens } from '../helpers/match-tokens';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import { MatchStage } from '../../src/modules/match/domain/match.constants';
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
import {
  VoiceMimicJudgeService,
  VoiceMimicJudgeUnavailableError,
} from '../../src/modules/live-game-sessions/application/voice-mimic-judge.service';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import { GameplayDeadlineScheduler } from '../../src/modules/live-game-sessions/application/gameplay-deadline.scheduler';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import { CLOSEST_MODE_KEY } from '../../src/modules/live-game-sessions/domain/closest-gameplay.plugin';
import { ONE_CLUE_MODE_KEY } from '../../src/modules/live-game-sessions/domain/one-clue-gameplay.plugin';
import { RYO_MODE_KEY } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import { TOP5_SLUG } from '../../src/modules/world-content/domain/world-content.constants';

/**
 * «تقليد الصوت» judged behind the play, over HTTP on real replica-set Mongo.
 *
 * The judge is a fake the test answers by hand, so «the model is slow» and
 * «the model failed» are exact moments rather than sleeps. No model is called.
 */

type MatchBearingSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']> & {
    unified: NonNullable<
      NonNullable<LiveGameSessionSnapshot['match']>['unified']
    >;
  };
};

describe('voice-mimic background judging integration', () => {
  // Every script below is «team one, then team two».
  beforeEach(() => coinTossGoesTo(0));

  /** Judge calls waiting for the test to answer them, oldest first. */
  type Call = {
    attempt: string;
    answer: (score: number) => void;
    fail: () => void;
  };
  let calls: Call[] = [];
  const judge = {
    judge: ({ attemptBuffer }: { attemptBuffer: Buffer }) =>
      new Promise((resolve, reject) => {
        calls.push({
          attempt: attemptBuffer.toString(),
          answer: (score) =>
            resolve({ score, commentAr: `تعليق ${score}`, source: 'ai' }),
          fail: () => reject(new VoiceMimicJudgeUnavailableError()),
        });
      }),
    compareTakes: () => Promise.resolve(null),
  };

  /** The media bucket, in memory. */
  const files = new Map<string, Buffer>();
  const bucket = {
    enabled: true,
    put: async (key: string, body: Buffer) => void files.set(key, body),
    remove: async (key: string) => void files.delete(key),
    erase: async (key: string) => void files.delete(key),
    get: async (key: string) =>
      files.has(key) ? { bytes: files.get(key)! } : null,
    publicUrl: () => undefined,
  };

  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];

  type Phone = { teamId: string; participantId: string; credential: string };

  // Real UUIDs: the command DTOs validate the format, and a lifecycle command
  // rejected for a malformed id proves nothing about the lifecycle.
  const uuid = () => crypto.randomUUID();

  beforeAll(async () => {
    database = await connectTestDatabase('voice-judging');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('voice-judging') },
      configure: (builder) =>
        builder
          .overrideProvider(VoiceMimicJudgeService)
          .useValue(judge)
          .overrideProvider(MEDIA_OBJECT_STORAGE)
          .useValue(bucket),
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
    calls = [];
    app.get(ConfigService).set('VOICE_CLIP_SAVING_ENABLED', 'false');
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
        .send({ name: 'عالم الإلغاء', slug: 'voice-world' })
        .expect(201)
    ).body.data as { id: string };

    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = (
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `نطاق ${index}`,
            slug: `voice-scope-${index}`,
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
    const participants: Phone[] = [];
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
      participants.push({
        teamId,
        participantId: joined.participantId,
        credential: joined.credential,
      });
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

  const until = async <T>(
    read: () => Promise<T | undefined | false> | T | undefined | false,
    what: string,
  ): Promise<T> => {
    const giveUpAt = Date.now() + 20_000;
    for (;;) {
      const value = await read();
      if (value) return value;
      if (Date.now() > giveUpAt) throw new Error(`timed out: ${what}`);
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
  };

  const updateRuntimeState = (
    sessionId: string,
    fields: Record<string, unknown>,
  ) =>
    database.collection('gameplay_runtimes').updateOne(
      { sessionId },
      {
        $set: Object.fromEntries(
          Object.entries(fields).map(([key, value]) => [
            `state.runtimeState.${key}`,
            value,
          ]),
        ),
      },
    );

  /** What one phone is shown when it opens the page. */
  const phoneState = (phone: Phone) =>
    http()
      .post('/live-game-participants/reconnect')
      .set('Authorization', `Bearer ${phone.credential}`);

  const sendTake = (
    sessionId: string,
    phone: Phone,
    body: Record<string, unknown>,
  ) =>
    http()
      .post(`/live-game-sessions/${sessionId}/closest/voice-mimic`)
      .set('Authorization', `Bearer ${phone.credential}`)
      .send(body);
  const record = (sessionId: string, phone: Phone, words: string) =>
    sendTake(sessionId, phone, {
      audioBase64: Buffer.from(words).toString('base64'),
      mimeType: 'audio/wav',
      durationMs: 2100,
    });

  /** A launched «مين أقرب» whose first question is a voice one, past its count. */
  const openVoiceQuestion = async () => {
    const started = await startSession();
    const { sessionId } = started;
    await createUnified(sessionId);
    await launch(sessionId, WorldChallengeSlotKey.SLOT_1);
    // Which item is drawn first is random, so the drawn one is made a voice
    // question here rather than hoping for one.
    const items = JSON.parse(
      String((await currentRuntime(sessionId)).runtimeState.itemsJson),
    ) as Array<Record<string, unknown>>;
    items[0] = {
      ...items[0],
      correctValue: 100,
      media: { type: 'audio', assets: [{ url: '/uploads/clip.mp3' }] },
      slider: {
        mode: 'voice-mimic',
        min: 0,
        max: 100,
        step: 1,
        clipKind: 'speech',
        clipSeconds: 2,
      },
    };
    await updateRuntimeState(sessionId, { itemsJson: JSON.stringify(items) });
    await present(sessionId);
    const { visibleFrom } = (await currentRuntime(sessionId)).runtimeState;
    await until(
      () => Date.now() > Date.parse(String(visibleFrom)),
      'the count before the question',
    );
    const [first, second] = started.teamIds.map((teamId) =>
      started.participants.find((phone) => phone.teamId === teamId)!,
    );
    return { sessionId, first, second };
  };

  const stateOf = async (sessionId: string) =>
    (await currentRuntime(sessionId)).runtimeState;
  const resultOf = async (sessionId: string) =>
    until(async () => {
      const state = await stateOf(sessionId);
      return (
        state.phase === 'revealed' &&
        (
          JSON.parse(String(state.resultsJson)) as Array<
            Record<string, unknown>
          >
        )[0]
      );
    }, 'the reveal');
  const heard = (words: string, nth = 1) =>
    until(
      () => calls.filter((call) => call.attempt === words)[nth - 1],
      `the judge hearing ${words}`,
    );

  it('plays both turns without waiting, keeps the first score private, and reveals both together', async () => {
    const { sessionId, first, second } = await openVoiceQuestion();

    const sent = await record(sessionId, first, 'take-one');
    expect(sent.status).toBe(201);
    const answer = unwrap<Record<string, unknown>>(sent);
    expect(answer.received).toBe(true);
    expect(answer).not.toHaveProperty('score');
    expect(answer).not.toHaveProperty('commentAr');
    // The judge has not answered and the second team is already up.
    expect((await stateOf(sessionId)).voiceTurnTeamId).toBe(second.teamId);

    (await heard('take-one')).answer(83);
    await until(
      async () => String((await stateOf(sessionId)).answersJson).includes('83'),
      'the first verdict',
    );
    // On the server, and on nobody's screen: neither phone, nor the TV.
    for (const phone of [first, second]) {
      const shown = await phoneState(phone).expect(201);
      expect(JSON.stringify(shown.body)).toContain('submissionStatusJson');
      expect(JSON.stringify(shown.body)).not.toMatch(/تعليق 83|[:,{]83\b/);
    }
    for (const path of ['', '/match', '/runtime']) {
      const shown = await bearer(
        http().get(`/live-game-sessions/${sessionId}${path}`),
      ).expect(200);
      expect(JSON.stringify(shown.body)).not.toMatch(/تعليق 83|[:,{]83\b/);
    }

    expect((await record(sessionId, second, 'take-two')).status).toBe(201);
    const waiting = await stateOf(sessionId);
    expect(waiting).toMatchObject({
      phase: 'collecting',
      voiceAwaitingJudge: true,
    });
    (await heard('take-two')).answer(61);

    expect(await resultOf(sessionId)).toMatchObject({
      answers: { [first.teamId]: 83, [second.teamId]: 61 },
      winnerTeamId: first.teamId,
      resolutionReason: 'both-submitted',
    });
  }, 120_000);

  it('gives nobody the point when a real take fails twice, and goes on', async () => {
    const { sessionId, first, second } = await openVoiceQuestion();
    await record(sessionId, first, 'take-one').expect(201);
    (await heard('take-one')).fail();
    await record(sessionId, second, 'take-two').expect(201);
    (await heard('take-two')).answer(70);
    (await heard('take-one', 2)).fail();

    const result = await resultOf(sessionId);
    expect(result).toMatchObject({
      noScoreReason: 'voice-unjudged',
      winnerTeamId: null,
      tie: false,
      answers: { [first.teamId]: null, [second.teamId]: null },
    });
    expect(JSON.stringify(result)).not.toContain('تعليق');
    expect(app.get(GameplayDeadlineScheduler).armedKeyFor(sessionId)).toContain(
      'advance-closest-item',
    );
  }, 120_000);

  it('holds a verdict that lands during a pause and reveals after the return', async () => {
    const { sessionId, first, second } = await openVoiceQuestion();
    await record(sessionId, first, 'take-one').expect(201);
    (await heard('take-one')).answer(55);
    await record(sessionId, second, 'take-two').expect(201);
    const verdict = await heard('take-two');

    expect((await command(sessionId, 'pause')).status).toBe(201);
    verdict.answer(90);
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect((await stateOf(sessionId)).phase).toBe('collecting');

    const resumed = await command(sessionId, 'resume', {
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_1,
    });
    expect(resumed.status).toBe(201);
    expect(await resultOf(sessionId)).toMatchObject({
      answers: { [first.teamId]: 55, [second.teamId]: 90 },
      winnerTeamId: second.teamId,
    });
  }, 120_000);

  it('ends the wait by itself when a restart lost the takes, and drops what lands later', async () => {
    const { sessionId, first, second } = await openVoiceQuestion();
    await record(sessionId, first, 'take-one').expect(201);
    await record(sessionId, second, 'take-two').expect(201);
    const late = await heard('take-two');

    // The process that comes back knows only what is in the database: a wait
    // with an end, and no job that will ever answer it.
    const scheduler = app.get(GameplayDeadlineScheduler);
    scheduler.onModuleDestroy();
    await updateRuntimeState(sessionId, {
      deadlineAt: new Date(Date.now() + 300).toISOString(),
    });
    scheduler.onModuleInit();
    await scheduler.onApplicationBootstrap();
    await until(
      () => scheduler.armedKeyFor(sessionId),
      'the deadline armed again',
    );

    expect(await resultOf(sessionId)).toMatchObject({
      noScoreReason: 'voice-unjudged',
      winnerTeamId: null,
    });
    const before = await stateOf(sessionId);
    late.answer(99);
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(await stateOf(sessionId)).toEqual(before);
  }, 120_000);

  it('refuses a score sent from a phone, and answers a take sent twice once', async () => {
    const { sessionId, first } = await openVoiceQuestion();
    const runtime = await currentRuntime(sessionId);
    const actor: LiveSessionActor = {
      kind: 'participant',
      actorId: first.participantId,
      sessionId,
      participantId: first.participantId,
      role: 'team-player',
      credentialVersion: 1,
    };
    await expect(
      app.get(SubmitGameplayCommand).execute({
        sessionId,
        roundId: runtime.activeRound!.id,
        actor,
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: runtime.revision,
        commandType: 'submit-estimate',
        payload: { value: 100 },
      }),
    ).rejects.toMatchObject({ code: 'MODE_COMMAND_UNAVAILABLE' });

    await record(sessionId, first, 'take-one').expect(201);
    const again = await record(sessionId, first, 'take-one');
    expect(again.status).toBe(201);
    expect(unwrap<Record<string, unknown>>(again).received).toBe(true);
    await heard('take-one');
    expect(calls).toHaveLength(1);
  }, 120_000);

  /** The owner's switch, as the environment would set it. */
  const saveClipsFrom = (hosts: string) => {
    app.get(ConfigService).set('VOICE_CLIP_SAVING_ENABLED', 'true');
    app.get(ConfigService).set('VOICE_CLIP_SAVING_HOST_EMAILS', hosts);
  };
  const savedClips = () =>
    database.collection('saved_voice_clips').find().toArray();

  it('keeps nothing from the match of a host who is not listed', async () => {
    saveClipsFrom('someone-else@example.com');
    const { sessionId, first, second } = await openVoiceQuestion();
    await record(sessionId, first, 'not-kept-a');
    await record(sessionId, second, 'not-kept-b');
    (await heard('not-kept-a')).answer(88);
    (await heard('not-kept-b')).answer(61);
    await resultOf(sessionId);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(files.size).toBe(0);
    expect(await savedClips()).toEqual([]);
  });

  it("keeps the takes of a listed host's match, for admins only, until they are deleted", async () => {
    saveClipsFrom(` ${fixtureCredentials.admin.email.toUpperCase()} `);
    const { sessionId, first, second } = await openVoiceQuestion();
    await record(sessionId, first, 'keep-me');
    const skipped = await http()
      .post(`/live-game-sessions/${sessionId}/closest/voice-mimic`)
      .set('Authorization', `Bearer ${second.credential}`)
      .send({ skip: true })
      .expect(201);
    expect(JSON.stringify(skipped.body)).not.toMatch(/saved|voice-clips/);
    (await heard('keep-me')).answer(88);
    const result = await resultOf(sessionId);
    const clipId = (result.voiceClips as Record<string, string>)[first.teamId];

    for (let i = 0; i < 50 && (await savedClips()).length === 0; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    // The skipped turn left nothing.
    expect([...files.values()].map(String)).toEqual(['keep-me']);
    const saved = await savedClips();
    expect(saved).toHaveLength(1);
    const [record_] = saved;
    expect(record_).toMatchObject({
      _id: clipId,
      sessionId,
      score: 88,
      durationMs: 2100,
      mimeType: 'audio/wav',
      worldId,
      savedAt: expect.any(Date),
    });
    expect(record_.scopeName).toMatch(/^نطاق /);
    expect(JSON.stringify(record_)).not.toContain(first.participantId);

    // Admins only, and never the file's own address.
    await http().get('/admin/voice-clips').expect(401);
    await http().get(`/admin/voice-clips/${clipId}/audio`).expect(401);
    await http()
      .get(`/admin/voice-clips/${clipId}/audio`)
      .set('Authorization', `Bearer ${first.credential}`)
      .expect(401);
    const player = await loginForToken(app, fixtureCredentials.user);
    await http()
      .delete(`/admin/voice-clips/${clipId}`)
      .set('Authorization', `Bearer ${player}`)
      .expect(403);
    const listed = await bearer(http().get('/admin/voice-clips')).expect(200);
    expect(unwrap<unknown[]>(listed)).toHaveLength(1);
    expect(JSON.stringify(listed.body)).not.toContain(record_.objectKey);
    const audio = await bearer(
      http().get(`/admin/voice-clips/${clipId}/audio`).buffer(),
    ).expect(200);
    expect(Buffer.from(audio.body).toString()).toBe('keep-me');

    await bearer(http().delete(`/admin/voice-clips/${clipId}`)).expect(200);
    expect(files.size).toBe(0);
    expect(
      await database.collection('saved_voice_clips').countDocuments(),
    ).toBe(0);
    expect(
      await database
        .collection('admin_audit_log')
        .findOne({ action: 'SavedVoiceClipsAdminController.remove' }),
    ).toMatchObject({ outcome: 'ok', params: { id: clipId } });
  });
});

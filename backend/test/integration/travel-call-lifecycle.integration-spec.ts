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
  TRAVEL_CALL_SLUG,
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
  TravelCallRoundResult,
  TravelCallRuntimePlace,
} from '../../src/modules/live-game-sessions/domain/travel-call-gameplay.plugin';
import { MatchStage } from '../../src/modules/match/domain/match.constants';

/**
 * «رسالة من المسافر» end to end, against a real database.
 *
 * The unit tests hold the rules. What only this tier can show: a place the
 * Admin accepted really launches, the production scheduler alone carries a
 * round through its clues, a real snapshot names no place before the result,
 * and the Match gives exactly one point.
 */

type MatchSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']>;
};

const SLOT = WorldChallengeSlotKey.SLOT_1;
const ROME = { lat: 41.8902, lng: 12.4922 };
const PARIS = { lat: 48.8566, lng: 2.3522 };
/** Every place has its own country, since no play asks about one twice. */
const CAPITALS: Record<string, { lat: number; lng: number }> = {
  ITA: ROME,
  FRA: PARIS,
  ESP: { lat: 40.42, lng: -3.7 },
  PRT: { lat: 38.75, lng: -9.1 },
  DEU: { lat: 52.52, lng: 13.4 },
  NLD: { lat: 52.37, lng: 4.9 },
  BEL: { lat: 50.85, lng: 4.35 },
  CHE: { lat: 46.95, lng: 7.45 },
  AUT: { lat: 48.21, lng: 16.37 },
  NOR: { lat: 59.95, lng: 10.8 },
  SWE: { lat: 59.35, lng: 17.9 },
  FIN: { lat: 60.25, lng: 24.95 },
};

describe('رسالة من المسافر lifecycle integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];
  let travelCallTypeId: string;

  const uuid = () => crypto.randomUUID();

  beforeAll(async () => {
    database = await connectTestDatabase('travel-call-lifecycle');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('travel-call-lifecycle') },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = String(
      unwrap<{ id: string }>(await bearer(http().get('/auth/me')).expect(200))
        .id,
    );
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds, travelCallTypeId } = await seedWorld());
  }, 240_000);

  beforeEach(async () => {
    await database.collection('content_exposures').deleteMany({});
  });

  afterAll(async () => {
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

  const placePayload = (label: string, countryIso3: string) => ({
    variant: 'travel-call',
    mapKey: 'western-europe',
    answer: 'landmark',
    placeName: { ar: `المكان السري ${label}` },
    country: { ar: `الدولة السرية ${label}` },
    countryIso3,
    ...ROME,
    positionSource: 'https://example.org/position',
    forbidden: [1, 2, 3].map((word) => ({
      label: `ممنوعة ${label} ${word}`,
      forms: [`ممنوعة ${label} ${word}`],
    })),
    clues: ['صعب', 'متوسط', 'سهل'].map((level) => ({
      ar: `دليل ${level} ${label}`,
    })),
    clueSources: ['https://example.org/clues'],
  });
  /** The whole country, by a sight in it. */
  const countryPayload = (label: string, countryIso3: string) => ({
    ...placePayload(label, countryIso3),
    answer: 'country',
    sight: { ar: `ممنوعة ${label} 3` },
    lat: undefined,
    lng: undefined,
    positionSource: undefined,
  });

  /** Three places in each Scope, made the way the Admin makes them. */
  const seedPlaces = async (
    typeId: string,
    scopes: string[],
    payloadOf: typeof placePayload | typeof countryPayload,
  ) => {
    for (const [index, countryIso3] of Object.keys(CAPITALS).entries()) {
      const label = `p${index % 4}-${Math.floor(index / 4)}`;
      const created = await bearer(http().post('/admin/content-items')).send({
        scopeId: scopes[index % 4],
        prompt: { ar: `وين هالمكان؟ ${label}` },
        compatibleChallengeTypeIds: [typeId],
        media: {
          type: ContentMediaType.IMAGE,
          assets: [{ url: `https://cdn.test/secret-photo-${label}.webp` }],
        },
        answerPayload: { mode: ChallengeAnswerMode.TRAVEL_CALL },
        mechanicPayload: payloadOf(label, countryIso3),
        status: ContentItemStatus.READY,
      });
      if (created.status !== 201)
        throw new Error(
          `content item: ${created.status} ${JSON.stringify(created.body)}`,
        );
    }
  };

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
    const travelCall = await type(TRAVEL_CALL_SLUG);
    const ryo = await type(RYO_MODE_KEY);
    const closest = await type(CLOSEST_MODE_KEY);
    const bomb = await type(BOMB_MODE_KEY);
    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'الدول', slug: 'travel-call-world' })
        .expect(201)
    ).body.data as { id: string };
    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = (
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `دول ${index + 1}`,
            slug: `travel-call-scope-${index + 1}`,
            status: WorldContentStatus.ACTIVE,
          })
          .expect(201)
      ).body.data as { id: string };
      scopes.push(String(scope.id));
    }
    for (const [index, [challengeTypeId, slotKey]] of [
      [travelCall.id, SLOT],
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
    await seedPlaces(travelCall.id, scopes, placePayload);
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
      travelCallTypeId: travelCall.id,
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
  const currentPlace = async (sessionId: string) => {
    const state = await rawState(sessionId);
    return (JSON.parse(String(state.placesJson)) as TravelCallRuntimePlace[])[
      Number(state.roundIndex)
    ];
  };
  const rounds = async (sessionId: string) =>
    JSON.parse(
      String((await rawState(sessionId)).resultsJson),
    ) as TravelCallRoundResult[];
  /** This session's own; an earlier test's room may still be playing. */
  const exposedCount = async (sessionId: string) =>
    database.collection('content_exposures').countDocuments({
      state: 'exposed',
      matchId: (await snapshot(sessionId)).match.id,
    });

  /** How many players each team has; one in either is the character form. */
  const startSession = async (playersPerTeam: [number, number] = [2, 1]) => {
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
  const launch = async (sessionId: string) => {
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

  /**
   * Brings the server's next wake-up forward to now, moving every other time in
   * the round by the same amount, then leaves the production scheduler to find it.
   */
  const passTime = async (
    sessionId: string,
    until: (state: Record<string, unknown>) => boolean,
  ) => {
    const document = await rawRuntime(sessionId);
    const state = await rawState(sessionId);
    const shift = Date.parse(String(state.deadlineAt)) - Date.now() + 5;
    const earlier = (value: unknown) =>
      typeof value === 'string'
        ? new Date(Date.parse(value) - shift).toISOString()
        : value;
    await database.collection('gameplay_runtimes').updateOne(
      { runtimeId: document!.runtimeId },
      {
        $set: Object.fromEntries(
          ['deadlineAt', 'endsAt', 'briefingUntil', 'gatherUntil'].map(
            (key) => [`state.runtimeState.${key}`, earlier(state[key]) ?? null],
          ),
        ),
      },
    );
    await app.get(GameplayDeadlineScheduler).synchronize(sessionId);
    const limit = Date.now() + 10_000;
    for (;;) {
      const next = await rawState(sessionId);
      if (until(next)) return next;
      if (Date.now() > limit) {
        throw new Error(`the scheduler never moved on: ${String(next.phase)}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };

  const open = async (sessionId: string) => {
    await present(sessionId);
    return passTime(sessionId, (state) => state.phase === 'playing');
  };

  type Session = Awaited<ReturnType<typeof startSession>>;
  /** Who holds one of a team's roles now, as the actor their phone is. */
  const roleOf = async (
    session: Session,
    teamIndex: number,
    role: 'travellerId' | 'holderId',
  ) => {
    const state = await rawState(session.sessionId);
    const id = (
      JSON.parse(String(state.rolesJson)) as Record<
        string,
        Record<typeof role, string | null>
      >
    )[session.teamIds[teamIndex]][role];
    return session.roster[teamIndex].find(
      (member) => member.participantId === id,
    )!;
  };
  /** Both travellers' photos have loaded, so the 45 seconds are running. */
  const photosReady = async (session: Session) => {
    const { roundIndex } = await rawState(session.sessionId);
    for (const teamIndex of [0, 1])
      await command(
        session.sessionId,
        await roleOf(session, teamIndex, 'travellerId'),
        'ready-travel-call-photo',
        { roundIndex: Number(roundIndex) },
      );
  };
  const openTraveller = async (session: Session) => {
    await present(session.sessionId);
    await passTime(session.sessionId, (state) => state.phase === 'briefing');
    await photosReady(session);
    expect((await rawState(session.sessionId)).phase).toBe('playing');
  };

  const lock = async (
    session: Session,
    teamIndex: number,
    at: { lat: number; lng: number },
  ) => {
    const state = await rawState(session.sessionId);
    await command(
      session.sessionId,
      await roleOf(session, teamIndex, 'holderId'),
      'lock-travel-call-pin',
      { roundIndex: Number(state.roundIndex), ...at },
    );
  };

  it('lets the scheduler alone carry round 1 through its clues, to the result and on', async () => {
    const session = await startSession();
    await launch(session.sessionId);
    expect((await rawState(session.sessionId)).phase).toBe('preparing');
    expect(await exposedCount(session.sessionId)).toBe(0);

    await present(session.sessionId);
    expect((await rawState(session.sessionId)).phase).toBe('gathering');
    expect(await exposedCount(session.sessionId)).toBe(0);

    await passTime(session.sessionId, (state) => state.phase === 'playing');
    expect(await exposedCount(session.sessionId)).toBe(1);
    const place = await currentPlace(session.sessionId);
    for (const clueIndex of [0, 1, 2]) {
      const state = await rawState(session.sessionId);
      expect(state).toMatchObject({ phase: 'playing', clueIndex });
      // What each real snapshot says about the place: the clues so far.
      for (const actor of [controller(), ...session.roster.flat()]) {
        const view = await app
          .get(GetGameplayRuntime)
          .execute(session.sessionId, actor);
        const text = JSON.stringify(view);
        for (const secret of [
          place.placeName,
          place.country,
          'secret-photo',
          String(place.lat),
          'ممنوعة',
          ...place.clues.slice(clueIndex + 1),
        ]) {
          expect(text).not.toContain(secret);
        }
        expect(text).toContain(place.clues[clueIndex]);
      }
      await passTime(session.sessionId, (next) =>
        clueIndex === 2
          ? next.phase === 'revealed'
          : next.clueIndex === clueIndex + 1,
      );
    }
    const reveal = await projection(session.sessionId, session.roster[0][0]);
    expect(String(reveal.revealJson)).toContain(place.placeName);
    expect(String(reveal.revealJson)).toContain('secret-photo');

    const second = await passTime(
      session.sessionId,
      (state) => state.roundIndex === 1,
    );
    expect(second.phase).toBe('playing');
    expect(await exposedCount(session.sessionId)).toBe(2);
  }, 120_000);

  it('plays three rounds and gives the Match exactly one point', async () => {
    const session = await startSession([2, 2]);
    await launch(session.sessionId);
    const [teamA, teamB] = session.teamIds;
    await openTraveller(session);
    for (const [index, [a, b]] of [
      [ROME, PARIS],
      [ROME, ROME],
      [ROME, PARIS],
    ].entries()) {
      if (index > 0) await photosReady(session);
      await lock(session, 0, a);
      await lock(session, 1, b);
      expect((await rawState(session.sessionId)).phase).toBe('revealed');
      await command(session.sessionId, controller(), 'advance-travel-call');
    }
    expect(
      (await rounds(session.sessionId)).map((round) =>
        round.teams.map((team) => team.points),
      ),
    ).toEqual([
      [3, 1],
      [3, 3],
      [3, 1],
    ]);

    const finished = await snapshot(session.sessionId);
    expect(finished.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    expect(finished.match.challengeResult).toMatchObject({
      challengeKey: TRAVEL_CALL_SLUG,
      winnerTeamId: teamA,
      details: { mechanicTotals: { [teamA]: 9, [teamB]: 5 } },
    });
    expect(finished.match.challengeHistory).toHaveLength(1);
    const totals = (
      finished.match as unknown as {
        scoring: { matchTotals: { teamId: string; signedTotal: number }[] };
      }
    ).scoring.matchTotals;
    expect(
      totals.find((entry) => entry.teamId === teamB)?.signedTotal ?? 0,
    ).toBe(0);
    expect(await exposedCount(session.sessionId)).toBe(3);
  }, 120_000);

  it('shows the photo and the words to the two travellers’ real snapshots only', async () => {
    const session = await startSession([3, 2]);
    await launch(session.sessionId);
    await openTraveller(session);
    const place = await currentPlace(session.sessionId);
    const roundIndex = 0;
    const [travellerA, travellerB] = [
      await roleOf(session, 0, 'travellerId'),
      await roleOf(session, 1, 'travellerId'),
    ];
    const say = (actor: LiveSessionActor, text: string) =>
      command(session.sessionId, actor, 'send-travel-call-message', {
        roundIndex,
        text,
      });
    const answer = await say(travellerA, 'برج مايل');
    // What the sender's own phone gets back carries it too.
    expect(JSON.stringify(answer)).toContain('برج مايل');
    await say(travellerB, `أنا في ${place.forbidden[0].forms[0]} الحين`);

    for (const actor of [controller(), ...session.roster.flat()]) {
      const text = JSON.stringify(
        await app.get(GetGameplayRuntime).execute(session.sessionId, actor),
      );
      const travels = [travellerA, travellerB].includes(actor);
      const holds = (secret: string, may: boolean) =>
        expect([secret, text.includes(secret)]).toEqual([secret, may]);
      holds('secret-photo', travels);
      holds(place.forbidden[0].label, travels);
      holds('برج مايل', session.roster[0].includes(actor));
      holds('الحين', actor === travellerB);
      for (const secret of [
        place.placeName,
        place.country,
        String(place.lat),
        ...place.clues,
      ])
        holds(secret, false);
    }
  }, 60_000);

  it('replaces a traveller who drops after 5 real seconds, with no command to wake it', async () => {
    const session = await startSession([3, 2]);
    await launch(session.sessionId);
    await openTraveller(session);
    const dropped = await roleOf(session, 0, 'travellerId');
    const holder = await roleOf(session, 0, 'holderId');
    const before = await rawState(session.sessionId);
    const leave = Date.now();
    await app
      .get(UpdateParticipantPresence)
      .disconnected(
        session.sessionId,
        dropped.participantId!,
        `socket-${dropped.participantId}`,
      );
    expect((await rawState(session.sessionId)).rolesJson).toBe(
      before.rolesJson,
    );

    // Nothing from here on but reading the database.
    while (
      (await rawState(session.sessionId)).rolesJson === before.rolesJson &&
      Date.now() - leave < 15_000
    )
      await new Promise((resolve) => setTimeout(resolve, 100));
    const waited = Date.now() - leave;
    expect(waited).toBeGreaterThanOrEqual(5_000);
    expect(waited).toBeLessThan(9_000);

    const after = await rawState(session.sessionId);
    expect(after).toMatchObject({
      phase: 'playing',
      endsAt: before.endsAt,
      deadlineAt: before.endsAt,
    });
    const replacement = await roleOf(session, 0, 'travellerId');
    expect(replacement).not.toBe(dropped);
    expect((await roleOf(session, 0, 'holderId')).participantId).toBe(
      holder.participantId,
    );
    expect(
      String((await projection(session.sessionId, replacement)).travellerJson),
    ).toContain('secret-photo');
  }, 60_000);

  const wait = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  /**
   * One press on a phone, sent the way the phone sends it. The socket gives a
   * stale refusal three sends on fresh revisions; then the challenge's screen
   * waits 0.8 s and starts again. Always the same command id, always what was
   * pressed. A lock gives up after five more goes, as its button does.
   */
  const press = async (
    session: Session,
    actor: LiveSessionActor,
    commandType: string,
    payload: Record<string, number | string>,
    stillWanted: () => boolean = () => true,
  ) => {
    const commandId = uuid();
    const locking = commandType === 'lock-travel-call-pin';
    let sends = 0;
    for (let goes = 0; !locking || goes <= 5; goes += 1) {
      if (goes > 0) await wait(800);
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (!stillWanted()) return { sends, landed: false };
        const current = await runtime(session.sessionId);
        sends += 1;
        try {
          await app.get(SubmitGameplayCommand).execute({
            sessionId: session.sessionId,
            roundId: current.serialize().activeRound!.id,
            actor,
            commandId,
            commandType,
            payload,
            expectedSessionRevision: await sessionRevision(session.sessionId),
            expectedRuntimeRevision: current.revision,
          });
          return { sends, landed: true };
        } catch (error) {
          const code = String((error as { code?: unknown }).code);
          if (!['STALE_RUNTIME_REVISION', 'STALE_REVISION'].includes(code))
            throw error;
        }
      }
    }
    throw new Error(`${commandType} gave up after ${sends} sends`);
  };

  it.each(['time runs out', 'both teams lock'])(
    'takes ten pins and five messages from each team at once, each exactly once, until %s',
    async (ending) => {
      const session = await startSession([2, 2]);
      await launch(session.sessionId);
      await openTraveller(session);
      const roundIndex = 0;
      const PINS = 10;
      const words = ['أول', 'ثاني', 'ثالث', 'رابع', 'خامس'];
      const text = (team: number, at: number) =>
        `${['شمال', 'جنوب'][team]} ${words[at]}`;
      // The last one is each team's own, and none of the others is near it.
      const pin = (team: number, at: number) =>
        at === PINS - 1
          ? [ROME, PARIS][team]
          : { lat: 50 + team + at / 10, lng: 20 + at / 10 };
      const presses: { sends: number; landed: boolean }[] = [];

      await Promise.all(
        [0, 1].map(async (team) => {
          const holder = await roleOf(session, team, 'holderId');
          const traveller = await roleOf(session, team, 'travellerId');
          // A finger does not wait for the last pin's answer; a pin that was
          // moved again is not worth sending twice.
          const pins = async () => {
            const moves: Promise<{ sends: number; landed: boolean }>[] = [];
            let latest = 0;
            for (let at = 0; at < PINS; at += 1) {
              latest = at;
              moves.push(
                press(
                  session,
                  holder,
                  'place-travel-call-pin',
                  { roundIndex, ...pin(team, at) },
                  () => latest === at,
                ),
              );
              await wait(200);
            }
            const moved = await Promise.all(moves);
            expect(moved[PINS - 1].landed).toBe(true);
            presses.push(...moved);
          };
          // The box waits for the answer before it takes the next message.
          const messages = async () => {
            for (let at = 0; at < words.length; at += 1) {
              presses.push(
                await press(session, traveller, 'send-travel-call-message', {
                  roundIndex,
                  text: text(team, at),
                }),
              );
              await wait(200);
            }
          };
          await Promise.all([pins(), messages()]);
          // What the server holds before any lock could cover for a lost pin.
          const state = await rawState(session.sessionId);
          expect(
            (JSON.parse(String(state.pinsJson)) as Record<string, unknown>)[
              session.teamIds[team]
            ],
          ).toEqual(pin(team, PINS - 1));
        }),
      );
      expect(presses).toHaveLength(2 * (PINS + words.length));
      // Without a clash this would not have been a test of clashing.
      expect(Math.max(...presses.map(({ sends }) => sends))).toBeGreaterThan(1);

      if (ending === 'time runs out') {
        await passTime(
          session.sessionId,
          (state) => state.phase === 'revealed',
        );
      } else {
        const locks = await Promise.all(
          [0, 1].map(async (team) =>
            press(
              session,
              await roleOf(session, team, 'holderId'),
              'lock-travel-call-pin',
              { roundIndex, ...pin(team, PINS - 1) },
            ),
          ),
        );
        expect(locks.every(({ landed }) => landed)).toBe(true);
        presses.push(...locks);
        expect((await rawState(session.sessionId)).phase).toBe('revealed');
      }
      const results = await rounds(session.sessionId);
      expect(results).toHaveLength(1);
      for (const team of [0, 1]) {
        expect(results[0].teams[team]).toMatchObject({
          teamId: session.teamIds[team],
          pin: pin(team, PINS - 1),
          points: [3, 1][team],
          messages: words.map((_, at) => text(team, at)),
        });
      }
      process.stderr.write(
        `SENDS ${JSON.stringify(presses.map((p) => p.sends))}\n`,
      );
    },
    60_000,
  );

  it('counts a lock once when its answer is lost and it is sent again', async () => {
    const session = await startSession([2, 2]);
    await launch(session.sessionId);
    await openTraveller(session);
    const holder = await roleOf(session, 0, 'holderId');
    const current = await runtime(session.sessionId);
    const lockOnce = {
      sessionId: session.sessionId,
      roundId: current.serialize().activeRound!.id,
      actor: holder,
      commandId: uuid(),
      commandType: 'lock-travel-call-pin',
      payload: { roundIndex: 0, ...ROME },
      expectedSessionRevision: await sessionRevision(session.sessionId),
      expectedRuntimeRevision: current.revision,
    };
    await app.get(SubmitGameplayCommand).execute(lockOnce);
    const locked = await rawState(session.sessionId);
    await app.get(SubmitGameplayCommand).execute(lockOnce);
    expect(await rawState(session.sessionId)).toEqual(locked);
    // The round goes on, and the same press again cannot touch the next one.
    await lock(session, 1, PARIS);
    await command(session.sessionId, controller(), 'advance-travel-call');
    await photosReady(session);
    const next = await rawState(session.sessionId);
    await app.get(SubmitGameplayCommand).execute(lockOnce);
    expect(await rawState(session.sessionId)).toEqual(next);
  }, 60_000);

  it('leaves the third place unused when the room stops in round 2', async () => {
    const session = await startSession();
    await launch(session.sessionId);
    await open(session.sessionId);
    await lock(session, 0, ROME);
    await lock(session, 1, ROME);
    await command(session.sessionId, controller(), 'advance-travel-call');
    await bearer(
      http().post(`/live-game-sessions/${session.sessionId}/runtime/cancel`),
    )
      .send({
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(session.sessionId),
        expectedRuntimeRevision: (await runtime(session.sessionId)).revision,
      })
      .expect(201);
    expect(await exposedCount(session.sessionId)).toBe(2);
    expect((await snapshot(session.sessionId)).match.stage.key).toBe(
      MatchStage.BOARD,
    );
  }, 60_000);

  it('asks about whole countries as the Admin accepted them', async () => {
    // Last on purpose: from here on the World holds no landmark.
    await database
      .collection('content_items')
      .deleteMany({ 'mechanicPayload.variant': 'travel-call' });
    await seedPlaces(travelCallTypeId, scopeIds, countryPayload);
    const session = await startSession();
    await launch(session.sessionId);
    await open(session.sessionId);
    const places = JSON.parse(
      String((await rawState(session.sessionId)).placesJson),
    ) as TravelCallRuntimePlace[];
    expect(new Set(places.map((place) => place.countryIso3)).size).toBe(3);

    const [place] = places;
    const code = new RegExp(`\\b${place.countryIso3}\\b`);
    for (const actor of [controller(), ...session.roster.flat()]) {
      const view = await app
        .get(GetGameplayRuntime)
        .execute(session.sessionId, actor);
      expect(view.gameplay!.modeState.answer).toBe('country');
      const text = JSON.stringify(view);
      for (const secret of [place.placeName, place.country, place.sight!])
        expect(text).not.toContain(secret);
      expect(text).not.toMatch(code);
    }

    await lock(session, 0, CAPITALS[place.countryIso3]);
    // In the Atlantic, farther than pays from every one of them.
    await lock(session, 1, { lat: 20, lng: -45 });
    const [round] = await rounds(session.sessionId);
    expect(round.teams).toMatchObject([
      { points: 3, km: 0 },
      { points: 0, lockedAtClue: 0 },
    ]);
    const reveal = await projection(session.sessionId, session.roster[0][0]);
    expect(JSON.parse(String(reveal.revealJson))).toMatchObject({
      answer: 'country',
      placeName: place.placeName,
      countryIso3: place.countryIso3,
      sight: place.sight,
    });
  }, 60_000);
});

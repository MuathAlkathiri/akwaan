import crypto from 'crypto';
import request from 'supertest';
import { waitForChallengeItemVisible } from '../helpers/ryo-reveal';
import { INestApplication } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import { normalizeAnswer } from '../../src/common/utils/answer-normalization.util';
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
  LA_TAHRIQHA_SLUG,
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
  LaTahriqhaDishResult,
  LaTahriqhaRuntimeDish,
} from '../../src/modules/live-game-sessions/domain/la-tahriqha-gameplay.plugin';
import { MatchStage } from '../../src/modules/match/domain/match.constants';

/**
 * Typed «لا تحرقها» end to end, against a real database.
 *
 * The phone sees only the dish name; the captain picks from a Food-wide pantry.
 * This suite runs the whole authoritative path with the typed switch on: the
 * pantry is the World answer library (kind `ingredient`), the three dishes are
 * typed items the Admin accepted, a staple and a dish-name key are refused, a
 * key outside the dish burns, any five correct keys make the full dish (one
 * dish lists eight), one dish is committed by the production scheduler, and
 * nothing a phone is sent before a dish resolves lets anyone derive that
 * dish's keys.
 */

type MatchSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']>;
};

const SLOT = WorldChallengeSlotKey.SLOT_1;
const PER_TEAM = 3;
const SWITCH = 'LA_TAHRIQHA_TYPED_PLAY_ENABLED';

const DISHES = [
  {
    name: 'كبسة دجاج',
    nameKeys: ['دجاج'],
    // Every true core ingredient counts (spec §10.2): eight, not five.
    keys: ['أرز', 'طماطم', 'هيل', 'لومي', 'جزر', 'قرنفل', 'قرفة', 'زبيب'],
  },
  {
    name: 'مكرونة بالجبن',
    nameKeys: ['جبن'],
    keys: ['معكرونة', 'حليب', 'دقيق', 'قشطة', 'فطر', 'كريمة'],
  },
  {
    name: 'سلطة خضار',
    nameKeys: ['خضار'],
    keys: ['خيار', 'خس', 'جرجير', 'ليمون', 'فجل'],
  },
];
const STAPLES = ['ملح', 'ماء', 'زيت', 'سمن', 'زبدة', 'سكر', 'بصل', 'ثوم'];
const EXTRAS = ['دجاج', 'جبن', 'خضار', 'سمك', 'باذنجان', 'تمر'];
const PANTRY = [
  ...new Set([...DISHES.flatMap((dish) => dish.keys), ...STAPLES, ...EXTRAS]),
];

describe('لا تحرقها typed lifecycle integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];
  let previousSwitch: string | undefined;

  const uuid = () => crypto.randomUUID();

  beforeAll(async () => {
    previousSwitch = process.env[SWITCH];
    database = await connectTestDatabase('la-tahriqha-typed');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: {
        MONGODB_URI: isolatedTestDatabaseUri('la-tahriqha-typed'),
        [SWITCH]: 'true',
      },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = String(
      unwrap<{ id: string }>(await bearer(http().get('/auth/me')).expect(200))
        .id,
    );
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds } = await seedWorld());
  }, 240_000);

  beforeEach(async () => {
    await database.collection('content_exposures').deleteMany({});
  });

  afterAll(async () => {
    app?.get(GameplayDeadlineScheduler)?.onModuleDestroy();
    await app?.close();
    if (database) await resetTestDatabase(database);
    await database?.close();
    if (previousSwitch === undefined) delete process.env[SWITCH];
    else process.env[SWITCH] = previousSwitch;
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
    const laTahriqha = await type(LA_TAHRIQHA_SLUG);
    const ryo = await type(RYO_MODE_KEY);
    const closest = await type(CLOSEST_MODE_KEY);
    const bomb = await type(BOMB_MODE_KEY);
    const world = (
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'الأكل', slug: 'la-tahriqha-typed-food' })
        .expect(201)
    ).body.data as { id: string };
    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = (
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `أكل ${index + 1}`,
            slug: `la-tahriqha-typed-scope-${index + 1}`,
            status: WorldContentStatus.ACTIVE,
          })
          .expect(201)
      ).body.data as { id: string };
      scopes.push(String(scope.id));
    }
    for (const [index, [challengeTypeId, slotKey]] of [
      [laTahriqha.id, SLOT],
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
    // The pantry: World-wide answer-library entries of kind `ingredient`.
    await database.collection('answer_aliases').insertMany(
      PANTRY.map((word) => ({
        worldId: new Types.ObjectId(String(world.id)),
        canonicalKey: normalizeAnswer(word),
        forms: [word],
        kind: 'ingredient',
        reviewedEquivalences: [],
        createdBy: 'integration-test',
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    );
    // Every Scope must hold ready content, so each holds all three typed
    // dishes; the draw picks three of them and the test reads back which.
    for (const scopeId of scopes) {
      for (const dish of DISHES) {
        const created = await bearer(http().post('/admin/content-items')).send({
          scopeId,
          prompt: { ar: `وش مكوّنات ${dish.name}؟` },
          compatibleChallengeTypeIds: [laTahriqha.id],
          answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
          mechanicPayload: {
            variant: 'la-tahriqha',
            inputMode: 'typed',
            dishName: { ar: dish.name },
            ingredientKeys: dish.keys.map(normalizeAnswer),
            nameKeys: dish.nameKeys.map(normalizeAnswer),
            ingredients: [],
          },
          status: ContentItemStatus.READY,
        });
        if (created.status !== 201)
          throw new Error(
            `typed item: ${created.status} ${JSON.stringify(created.body)}`,
          );
      }
    }
    await bearer(http().patch(`/admin/worlds/${world.id}`))
      .send({ status: WorldContentStatus.ACTIVE })
      .expect(200);
    return { worldId: String(world.id), scopeIds: scopes };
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
  const currentDish = async (sessionId: string) => {
    const state = await rawState(sessionId);
    const dishes = JSON.parse(
      String(state.dishesJson),
    ) as LaTahriqhaRuntimeDish[];
    return dishes[Number(state.currentDishIndex)];
  };
  const dishResults = async (sessionId: string) =>
    JSON.parse(
      String((await rawState(sessionId)).resultsJson),
    ) as LaTahriqhaDishResult[];
  const startSession = async () => {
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
      for (let seat = 0; seat < PER_TEAM; seat += 1) {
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
    const unified = await bearer(
      http().post(matchRoute(sessionId, '/unified')),
    ).send({
      occurrences: [0, 1, 2].map((occurrenceIndex) => ({
        occurrenceIndex,
        worldId,
        selectedScopeIds: scopeIds,
      })),
    });
    if (unified.status !== 201)
      throw new Error(
        `unified: ${unified.status} ${JSON.stringify(unified.body)}`,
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
    // The first dish opens behind «3، 2، 1، يلا!» and refuses picks until its
    // `visibleFrom`, as a real phone would be refused; later dishes open at once.
    const { visibleFrom } = await rawState(sessionId);
    await waitForChallengeItemVisible(
      typeof visibleFrom === 'string' ? visibleFrom : undefined,
    );
  };
  const command = async (
    sessionId: string,
    actor: LiveSessionActor,
    commandType: string,
    payload: Record<string, string> = {},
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
   * Who each team's قائد الطبق is right now, read from committed state.
   *
   * Deliberately from the persisted assignment rather than from a projection: a
   * dish waiting on Fair-Start projects no mode state at all to anybody, which
   * is exactly right, and the rotation still has to be provably correct while it
   * waits — it happened on the advance, not on the activation.
   */
  const captains = async (sessionId: string) => {
    const assignments = JSON.parse(
      String((await rawState(sessionId)).teamActionJson),
    ) as { assignments: Array<{ action: string; participantId: string }> };
    return Object.fromEntries(
      assignments.assignments.map((assignment) => [
        assignment.action.replace('la-tahriqha.dish.', ''),
        assignment.participantId,
      ]),
    ) as Record<string, string>;
  };

  const actorFor = (
    session: Awaited<ReturnType<typeof startSession>>,
    teamId: string,
    participantId: string,
  ) =>
    session.roster[session.teamIds.indexOf(teamId)].find(
      (member) => member.participantId === participantId,
    )!;

  const teamGrade = (
    results: LaTahriqhaDishResult[],
    index: number,
    teamId: string,
  ) => results[index].teams.find((team) => team.teamId === teamId)!;

  const refusal = async (
    sessionId: string,
    actor: LiveSessionActor,
    commandType: string,
    ingredientKey: string,
    code: string,
    message?: string,
  ) => {
    await expect(
      command(sessionId, actor, commandType, { ingredientKey }),
    ).rejects.toMatchObject({ code, ...(message ? { message } : {}) });
  };

  /** Dish keys as the runtime holds them: every correct key, and the name keys. */
  const dishKeys = async (sessionId: string) => {
    const dish = await currentDish(sessionId);
    return {
      correct: dish.ingredients.map((ingredient) => ingredient.localId),
      nameKeys: ((dish as { nameKeys?: string[] }).nameKeys ?? []).map(
        normalizeAnswer,
      ),
      dishName: (dish as { dishName: { ar: string } }).dishName.ar,
    };
  };

  /** Everything a phone is sent that could leak the dish keys, before the reveal. */
  const assertNoLeak = async (
    session: Awaited<ReturnType<typeof startSession>>,
    correct: string[],
    ownPicks: [string[], string[]],
  ) => {
    const current = await captains(session.sessionId);
    const captainOf = (index: number) =>
      actorFor(
        session,
        session.teamIds[index],
        current[session.teamIds[index]],
      );
    const actors = [
      controller(),
      session.roster[0][0],
      session.roster[1][0],
      captainOf(0),
      captainOf(1),
    ];
    for (const actor of actors) {
      const modeState = await projection(session.sessionId, actor);
      const { pantryChoicesJson, resultsJson, ownSelectedJson, ...rest } =
        modeState;
      void pantryChoicesJson;
      void resultsJson;
      void ownSelectedJson;
      const text = JSON.stringify(rest);
      for (const key of correct) expect(text).not.toContain(key);
    }
    // Each captain is told their own picks, exactly, and never the other team's.
    for (const index of [0, 1]) {
      const own = await projection(session.sessionId, captainOf(index));
      expect(JSON.parse(String(own.ownSelectedJson))).toEqual(ownPicks[index]);
    }
  };

  const typedPlay = async (
    session: Awaited<ReturnType<typeof startSession>>,
    teamId: string,
    keys: string[],
    commit = true,
  ) => {
    const captain = actorFor(
      session,
      teamId,
      (await captains(session.sessionId))[teamId],
    );
    for (const ingredientKey of keys) {
      await command(
        session.sessionId,
        captain,
        'select-la-tahriqha-ingredient',
        { ingredientKey },
      );
    }
    if (commit) {
      await command(session.sessionId, captain, 'lock-la-tahriqha-dish');
    }
    return captain;
  };

  it('a typed challenge runs three dishes to a winner', async () => {
    const session = await startSession();
    await launch(session.sessionId);
    const [teamA, teamB] = session.teamIds;

    const before = await rawState(session.sessionId);
    expect(before.phase).toBe('preparing');
    await present(session.sessionId);

    // The phone sees a dish name and the pantry, never five cards.
    const shared = await projection(session.sessionId, controller());
    expect(shared.inputMode).toBe('typed');
    const pantry = JSON.parse(String(shared.pantryChoicesJson)) as Array<{
      key: string;
    }>;
    expect(pantry.map((entry) => entry.key).sort()).toEqual(
      PANTRY.map(normalizeAnswer).sort(),
    );
    const shown = JSON.parse(String(shared.currentDishJson)) as Record<
      string,
      unknown
    >;
    expect(Object.keys(shown).sort()).toEqual(['dishName', 'id']);

    // ---- Dish 1: a staple and a name key are refused; 3 against 4. --------
    const one = await dishKeys(session.sessionId);
    await assertNoLeak(session, one.correct, [[], []]);
    const captainA1 = actorFor(
      session,
      teamA,
      (await captains(session.sessionId))[teamA],
    );
    await refusal(
      session.sessionId,
      captainA1,
      'select-la-tahriqha-ingredient',
      normalizeAnswer('ملح'),
      'LA_TAHRIQHA_INGREDIENT_STAPLE',
      'هذا من المكونات الأساسية، اختر غيره',
    );
    await refusal(
      session.sessionId,
      captainA1,
      'select-la-tahriqha-ingredient',
      one.nameKeys[0],
      'LA_TAHRIQHA_INGREDIENT_IN_DISH_NAME',
      'مذكور في اسم الطبق، اختر غيره',
    );
    await refusal(
      session.sessionId,
      captainA1,
      'select-la-tahriqha-ingredient',
      'غير-موجود',
      'LA_TAHRIQHA_INGREDIENT_NOT_IN_PANTRY',
    );
    // Refusals changed nothing.
    expect(
      JSON.parse(
        String(
          (await projection(session.sessionId, captainA1)).ownSelectedJson,
        ),
      ),
    ).toEqual([]);

    await typedPlay(session, teamA, one.correct.slice(0, 3));
    await assertNoLeak(session, one.correct, [one.correct.slice(0, 3), []]);
    await typedPlay(session, teamB, one.correct.slice(0, 4));
    expect((await rawState(session.sessionId)).phase).toBe('revealed');
    const resultsOne = await dishResults(session.sessionId);
    expect(resultsOne[0].resolutionReason).toBe('both-locked');
    expect(teamGrade(resultsOne, 0, teamA).points).toBe(3);
    expect(teamGrade(resultsOne, 0, teamB).points).toBe(4);
    expect(resultsOne[0].totalsAfter).toEqual({ [teamA]: 3, [teamB]: 4 });

    // ---- Dish 2: a burn against a perfect dish. ---------------------------
    await command(session.sessionId, controller(), 'advance-la-tahriqha');
    await present(session.sessionId);
    const two = await dishKeys(session.sessionId);
    await assertNoLeak(session, two.correct, [[], []]);
    const outsider = PANTRY.map(normalizeAnswer).find(
      (key) => !two.correct.includes(key) && !two.nameKeys.includes(key),
    )!;
    const burnPicks = [...two.correct.slice(0, 4), outsider];
    await typedPlay(session, teamA, burnPicks);
    await assertNoLeak(session, two.correct, [burnPicks, []]);
    // Any five of the dish's correct keys make the full dish.
    await typedPlay(session, teamB, two.correct.slice(-5));
    const resultsTwo = await dishResults(session.sessionId);
    const burned = teamGrade(resultsTwo, 1, teamA);
    expect(burned.burned).toBe(true);
    expect(burned.points).toBe(0);
    expect(teamGrade(resultsTwo, 1, teamB).perfect).toBe(true);
    expect(teamGrade(resultsTwo, 1, teamB).points).toBe(7);
    expect(resultsTwo[1].totalsAfter).toEqual({ [teamA]: 3, [teamB]: 11 });

    // ---- Dish 3: the production scheduler commits an unattended dish. ------
    await command(session.sessionId, controller(), 'advance-la-tahriqha');
    await present(session.sessionId);
    const three = await dishKeys(session.sessionId);
    await assertNoLeak(session, three.correct, [[], []]);
    await typedPlay(session, teamA, three.correct.slice(0, 3), false);
    await typedPlay(session, teamB, three.correct.slice(0, 2), false);
    await assertNoLeak(session, three.correct, [
      three.correct.slice(0, 3),
      three.correct.slice(0, 2),
    ]);
    const document = await rawRuntime(session.sessionId);
    await database.collection('gameplay_runtimes').updateOne(
      { runtimeId: document!.runtimeId },
      {
        $set: {
          'state.runtimeState.deadlineAt': new Date(
            Date.now() - 1_000,
          ).toISOString(),
        },
      },
    );
    await app.get(GameplayDeadlineScheduler).synchronize(session.sessionId);
    await waitFor(session.sessionId, (state) => state.phase === 'revealed');
    const resultsThree = await dishResults(session.sessionId);
    expect(resultsThree[2].resolutionReason).toBe('deadline');
    expect(teamGrade(resultsThree, 2, teamA).points).toBe(3);
    expect(teamGrade(resultsThree, 2, teamB).understaffed).toBe(true);
    expect(teamGrade(resultsThree, 2, teamB).points).toBe(0);

    // Each result lists every correct key of its dish, however many it has,
    // and the dish with eight was among the three.
    const played = [one, two, three];
    resultsThree.forEach((result, index) => {
      expect([...result.correctIngredientIds].sort()).toEqual(
        [...played[index].correct].sort(),
      );
    });
    expect(played.map((dish) => dish.correct.length).sort()).toEqual([5, 6, 8]);

    // The reveal releases the truth, and only now.
    const reveal = JSON.parse(
      String((await projection(session.sessionId, controller())).revealJson),
    ) as { totalsAfter: Record<string, number> };
    expect(reveal.totalsAfter).toEqual({ [teamA]: 6, [teamB]: 11 });

    // ---- Convergence. -----------------------------------------------------
    await command(session.sessionId, controller(), 'advance-la-tahriqha');
    const finished = await snapshot(session.sessionId);
    expect(finished.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    expect(finished.match.challengeResult?.challengeKey).toBe(LA_TAHRIQHA_SLUG);
    expect(finished.match.challengeResult?.winnerTeamId).toBe(teamB);
    expect(finished.match.challengeResult?.details.mechanicTotals).toEqual({
      [teamA]: 6,
      [teamB]: 11,
    });
    expect(finished.match.challengeResult?.details.burns).toBe(1);
    expect(finished.match.challengeHistory).toHaveLength(1);
  }, 180_000);

  const waitFor = async (
    sessionId: string,
    predicate: (state: Record<string, unknown>) => boolean,
    timeoutMs = 15_000,
  ): Promise<Record<string, unknown>> => {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
      const state = await rawState(sessionId);
      if (predicate(state)) return state;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('state condition not met within timeout');
  };
});

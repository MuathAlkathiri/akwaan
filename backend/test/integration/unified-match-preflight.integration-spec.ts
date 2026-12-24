import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import {
  advancePastRyoReveal,
  waitForRyoItemVisible,
} from '../helpers/ryo-reveal';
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
import {
  MatchStage,
  MatchStatus,
} from '../../src/modules/match/domain/match.constants';
import {
  RYO_MODE_KEY,
  ryoAssignedParticipants,
} from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import { CLOSEST_MODE_KEY } from '../../src/modules/live-game-sessions/domain/closest-gameplay.plugin';
import {
  JoinLiveSession,
  RemoveLiveParticipant,
} from '../../src/modules/live-game-sessions/application/live-participant.use-cases';
import { UpdateParticipantPresence } from '../../src/modules/live-game-sessions/application/update-participant-presence.use-case';
import { GameplayInteractionUseCases } from '../../src/modules/live-game-sessions/application/gameplay-interaction.use-cases';
import { PresentationReady } from '../../src/modules/live-game-sessions/application/gameplay-runtime.lifecycle';
import { LiveSessionActor } from '../../src/modules/live-game-sessions/application/live-session-actor';
import { LiveGameSessionSnapshot } from '../../src/modules/live-game-sessions/application/live-game-session.snapshot';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';

/**
 * The challenge preflight, end to end.
 *
 * The defect this closes: a phone-required mechanic used to start the moment its
 * tile was clicked, and then fail because nobody was in the room. Now the position
 * is *prepared*, the host is given the session's join code, phones pair, and only a
 * server-side readiness check lets the runtime start.
 *
 * It plays a real اقرأ خصمك challenge to completion so the whole loop is proven:
 * prepare → pair → launch → play → reconcile → board, with the same participants
 * still available for the next challenge (مين أقرب).
 *
 * This suite used ركّبها until the owner switched it off on 2026-12-05
 * (`RETIRED_MECHANIC_SLUGS`): its 2–3-phone range was the only one with a
 * maximum, so the range assertions below are now RYO's one-phone minimum. The
 * 2–3 range is still covered by `rakkibha.integration-spec`, skipped while the
 * mechanic is retired.
 */
type MatchSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']> & {
    unified: NonNullable<
      NonNullable<LiveGameSessionSnapshot['match']>['unified']
    >;
  };
};

type Phone = LiveSessionActor & { teamId: string; connectionId: string };

describe('Unified Match preflight integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let scopeIds: string[];

  const uuid = () =>
    `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;

  beforeAll(async () => {
    database = await connectTestDatabase('unified-preflight');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('unified-preflight') },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = String(
      unwrap<{ id: string }>(await bearer(http().get('/auth/me')).expect(200))
        .id,
    );
    await giveMatchTokens(app, controllerId);
    ({ worldId, scopeIds } = await seedWorld());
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

  /**
   * One active World: the canonical RYO mechanic in the first position, مين أقرب
   * in the second, and two canonical fillers. Four Scopes, each holding one RYO
   * item and one مين أقرب item, so both mechanics can draw.
   */
  const seedWorld = async () => {
    const presentation = {
      inputType: 'phone-text',
      timerSeconds: 60,
      soundPack: null,
      revealStyle: null,
    };
    const challengeType = async (body: Record<string, unknown>) =>
      unwrap<{ id: string }>(
        await bearer(http().post('/admin/challenge-types'))
          .send({ ...body, defaultPresentation: presentation })
          .expect(201),
      );

    const ryo = await challengeType({
      ...productionMechanicFixture(RYO_MODE_KEY),
      status: WorldContentStatus.ACTIVE,
    });
    const closest = await challengeType({
      ...productionMechanicFixture(CLOSEST_MODE_KEY),
      status: WorldContentStatus.ACTIVE,
    });
    // Real mechanics, not padding with invented slugs: this World must activate
    // for the suite to reach preflight at all, and readiness correctly refuses a
    // slot holding a mechanic no launcher answers to. Neither filler is seeded
    // with content, so only RYO and مين أقرب can draw — which is the point.
    const filler = await Promise.all(
      canonicalFillerFixtures({
        exclude: [RYO_MODE_KEY, CLOSEST_MODE_KEY],
        count: 2,
        overrides: { status: WorldContentStatus.ACTIVE },
      }).map((fixture) => challengeType(fixture)),
    );

    const world = unwrap<{ id: string }>(
      await bearer(http().post('/admin/worlds'))
        .send({ name: 'عالم التجهيز', slug: 'preflight-world' })
        .expect(201),
    );
    const scopes: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const scope = unwrap<{ id: string }>(
        await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
          .send({
            name: `نطاق ${index}`,
            slug: `preflight-scope-${index}`,
            status: WorldContentStatus.ACTIVE,
          })
          .expect(201),
      );
      scopes.push(String(scope.id));
    }

    for (const [index, [challengeTypeId, slotKey]] of [
      [ryo.id, WorldChallengeSlotKey.SLOT_1],
      [closest.id, WorldChallengeSlotKey.SLOT_2],
      [filler[0].id, WorldChallengeSlotKey.SLOT_3],
      [filler[1].id, WorldChallengeSlotKey.SLOT_4],
    ].entries()) {
      await bearer(
        http().post(`/admin/worlds/${world.id}/challenge-configurations`),
      )
        .send({ challengeTypeId, slotKey, isEnabled: true, sortOrder: index })
        .expect(201);
    }

    // One مين أقرب item per Scope, so the second challenge can draw its three.
    for (const [index, scopeId] of scopes.entries()) {
      await bearer(http().post('/admin/content-items'))
        .send({
          scopeId,
          prompt: { ar: `كم؟ ${index}` },
          compatibleChallengeTypeIds: [closest.id],
          answerPayload: {
            mode: ChallengeAnswerMode.CLOSEST,
            correctValue: 42,
          },
          // Test-only filler: مين أقرب content has to name its continuum.
          mechanicPayload: {
            closestSlider: { mode: 'numeric-range', min: 0, max: 100, step: 1 },
          },
          status: ContentItemStatus.READY,
        })
        .expect(201);
    }
    // One RYO item per Scope, so the first challenge can draw its three.
    for (const [index, scopeId] of scopes.entries()) {
      await bearer(http().post('/admin/content-items'))
        .send({
          scopeId,
          prompt: { ar: `سؤال ${index}` },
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
        .expect(201);
    }

    await bearer(http().patch(`/admin/worlds/${world.id}`))
      .send({ status: WorldContentStatus.ACTIVE })
      .expect(200);

    return { worldId: String(world.id), scopeIds: scopes };
  };

  /** An active session with two teams and, deliberately, no phones at all. */
  const startSession = async () => {
    const created = unwrap<{ snapshot: LiveGameSessionSnapshot }>(
      await bearer(http().post('/live-game-sessions'))
        .send({
          modeKey: 'core-timed-turns',
          modeVersion: 1,
        })
        .expect(201),
    ).snapshot;
    const sessionId = created.snapshot?.sessionId ?? created.sessionId;
    const lifecycle = async (path: string) =>
      bearer(http().post(`/live-game-sessions/${sessionId}/${path}`))
        .send({
          commandId: crypto.randomUUID(),
          expectedRevision: await sessionRevision(sessionId),
        })
        .expect(201);
    await lifecycle('ready');
    await lifecycle('start');
    return { sessionId, teamIds: created.teams.map((team) => team.id) };
  };

  const sessionRevision = async (sessionId: string) =>
    unwrap<{ revision: number }>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    ).revision;

  const matchRoute = (sessionId: string, path = '') =>
    `/live-game-sessions/${sessionId}/match${path}`;

  const snapshotOf = async (sessionId: string) =>
    unwrap<MatchSnapshot>(
      await bearer(http().get(matchRoute(sessionId))).expect(200),
    );

  /** One World at all three occurrences, each with the same four Scopes. */
  const createMatch = async (sessionId: string) =>
    unwrap<MatchSnapshot>(
      await bearer(http().post(matchRoute(sessionId, '/unified')))
        .send({
          occurrences: [0, 1, 2].map((occurrenceIndex) => ({
            occurrenceIndex,
            worldId,
            selectedScopeIds: scopeIds,
          })),
        })
        .expect(201),
    );

  const unifiedCommand = async (
    sessionId: string,
    path: string,
    body: Record<string, unknown> = {},
    expected = 201,
  ) => {
    const current = await snapshotOf(sessionId);
    const response = await bearer(
      http().post(matchRoute(sessionId, `/unified/challenges/${path}`)),
    )
      .send({
        commandId: uuid(),
        expectedMatchRevision: current.match.revision,
        ...body,
      })
      .expect(expected);
    return unwrap<MatchSnapshot>(response);
  };

  const prepare = (
    sessionId: string,
    occurrenceIndex: number,
    slotKey: WorldChallengeSlotKey,
    expected = 201,
  ) =>
    unifiedCommand(
      sessionId,
      'prepare',
      { occurrenceIndex, slotKey },
      expected,
    );

  const launch = (
    sessionId: string,
    occurrenceIndex: number,
    slotKey: WorldChallengeSlotKey,
    expected = 201,
  ) =>
    unifiedCommand(sessionId, 'launch', { occurrenceIndex, slotKey }, expected);

  const runtimes = () =>
    app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);

  /** Pairs one phone to a team through the real public join route. */
  const pairPhone = async (
    sessionId: string,
    joinCode: string,
    teamId: string,
    seat: number,
  ): Promise<Phone> => {
    const joined = await app.get(JoinLiveSession).execute({
      joinCode,
      displayName: `لاعب ${teamId}-${seat}`,
      requestedTeamId: teamId,
      joinRequestId: uuid(),
    });
    const connectionId = `preflight-socket-${joined.participantId}`;
    await app
      .get(UpdateParticipantPresence)
      .connected(sessionId, joined.participantId, connectionId);
    return {
      kind: 'participant',
      actorId: joined.participantId,
      sessionId,
      participantId: joined.participantId,
      role: 'team-player',
      credentialVersion: 1,
      teamId,
      connectionId,
    };
  };

  /**
   * Plays one RYO item with the phones the runtime assigned: the answerer picks
   * the right option and the decider trusts it.
   *
   * RYO holds a prepared interaction closed until the shared screen and both
   * assigned phones acknowledge presentation, so that barrier is satisfied first.
   */
  const playRyoItem = async (sessionId: string, phones: Phone[]) => {
    const interactions = app.get(GameplayInteractionUseCases);
    const phoneOf = (participantId: string) =>
      phones.find((phone) => phone.participantId === participantId)!;
    const held = (await runtimes().findBySessionId(sessionId))!.serialize();
    const assigned = ryoAssignedParticipants(held.runtimeState);
    if (held.activeRound?.interaction?.status === 'prepared') {
      const surfaces: Array<{ actor: LiveSessionActor; connectionId: string }> =
        [
          {
            actor: { kind: 'user', actorId: controllerId },
            connectionId: 'preflight-shared-screen',
          },
          ...[
            assigned.answererParticipantId,
            assigned.deciderParticipantId,
          ].map((participantId) => {
            const phone = phoneOf(String(participantId));
            return { actor: phone, connectionId: phone.connectionId };
          }),
        ];
      for (const surface of surfaces) {
        const current = (await runtimes().findBySessionId(
          sessionId,
        ))!.serialize();
        await app.get(PresentationReady).execute({
          sessionId,
          actor: surface.actor,
          commandId: uuid(),
          expectedSessionRevision: await sessionRevision(sessionId),
          expectedRuntimeRevision: current.revision,
          connectionId: surface.connectionId,
        });
      }
    }

    const runtime = (await runtimes().findBySessionId(sessionId))!.serialize();
    const round = runtime.activeRound!;
    await waitForRyoItemVisible(round.interaction?.prompt.visibleFrom);
    await interactions.submit({
      sessionId,
      roundId: round.id,
      actor: phoneOf(String(assigned.answererParticipantId)),
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: runtime.revision,
      expectedInteractionRevision: round.interaction!.revision,
      payload: { kind: 'answer', mode: 'multiple_choice', optionId: 'right' },
    });
    const afterAnswer = (await runtimes().findBySessionId(
      sessionId,
    ))!.serialize();
    await interactions.submit({
      sessionId,
      roundId: round.id,
      actor: phoneOf(String(assigned.deciderParticipantId)),
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: afterAnswer.revision,
      expectedInteractionRevision:
        afterAnswer.activeRound!.interaction!.revision,
      payload: { kind: 'decision', decision: 'trust' },
    });
    // The item now holds its reveal; the host moves on, as at a real table.
    await advancePastRyoReveal(app, sessionId, controllerId, sessionRevision);
  };

  it('prepares without starting anything, then launches only once phones are ready', async () => {
    const { sessionId, teamIds } = await startSession();
    const created = await createMatch(sessionId);
    expect(created.match.stage.key).toBe(MatchStage.BOARD);
    expect(created.match.unified.board.positions).toHaveLength(12);
    // Nothing is on screen before a tile is chosen.
    expect(created.match.unified.preflight).toBeUndefined();

    // ── Prepare اقرأ خصمك at occurrence 2 ──────────────────────────────────────
    const prepared = await prepare(sessionId, 2, WorldChallengeSlotKey.SLOT_1);
    expect(prepared.match.stage.key).toBe(MatchStage.PREFLIGHT);
    // The defect this phase fixes: no runtime exists yet.
    expect(await runtimes().findBySessionId(sessionId)).toBeNull();
    expect(prepared.gameplay).toBeUndefined();
    expect(prepared.match.currentChallenge).toBeUndefined();

    const preflight = prepared.match.unified.preflight!;
    expect(preflight).toMatchObject({
      positionKey: '2#slot_1',
      occurrenceIndex: 2,
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeKey: RYO_MODE_KEY,
      requiresPhones: true,
      readyToLaunch: false,
    });
    // Its own Scope pool, and the phones RYO actually needs: one per team.
    expect(preflight.selectedScopes).toHaveLength(4);
    expect(preflight.requirement).toEqual({
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
    });
    // A join code the phones can use, and no private credential.
    const joinCode = preflight.join!.joinCode;
    expect(joinCode).toMatch(/^[A-Z0-9]+$/);
    expect(preflight.join!.joinPath).toBe(
      `/join/live-session/${encodeURIComponent(joinCode)}`,
    );
    expect(JSON.stringify(preflight)).not.toContain('contentItem');
    expect(JSON.stringify(preflight)).not.toContain('credential');
    // The position is still available; preparing consumed nothing.
    expect(
      prepared.match.unified.board.positions.find(
        (position) => position.positionKey === '2#slot_1',
      )!.status,
    ).toBe('available');

    // A refresh restores the same preflight.
    const reread = await snapshotOf(sessionId);
    expect(reread.match.unified.preflight).toEqual(preflight);
    expect(reread.match.stage.key).toBe(MatchStage.PREFLIGHT);

    // ── Launching before the phones arrive is refused ─────────────────────────
    const tooEarly = await launch(
      sessionId,
      2,
      WorldChallengeSlotKey.SLOT_1,
      400,
    );
    expect((tooEarly as unknown as { code: string }).code).toBe(
      'MATCH_CHALLENGE_NOT_READY',
    );
    expect(await runtimes().findBySessionId(sessionId)).toBeNull();

    // ── Pair two phones per team through the real join route ──────────────────
    const phones = [
      await pairPhone(sessionId, joinCode, teamIds[0], 0),
      await pairPhone(sessionId, joinCode, teamIds[0], 1),
      await pairPhone(sessionId, joinCode, teamIds[1], 0),
      await pairPhone(sessionId, joinCode, teamIds[1], 1),
    ];

    const ready = await snapshotOf(sessionId);
    const readyPreflight = ready.match.unified.preflight!;
    expect(readyPreflight.readyToLaunch).toBe(true);
    expect(readyPreflight.allTeamsReady).toBe(true);
    expect(readyPreflight.blockingReasons).toEqual([]);
    expect(
      readyPreflight.teams.map((team) => [team.connectedCount, team.ready]),
    ).toEqual([
      [2, true],
      [2, true],
    ]);
    // The host can see who is in the room.
    expect(
      readyPreflight.teams.flatMap((team) => team.participants),
    ).toHaveLength(4);

    // ── Launch ───────────────────────────────────────────────────────────────
    const launched = await launch(sessionId, 2, WorldChallengeSlotKey.SLOT_1);
    expect(launched.match.stage.key).toBe(MatchStage.CHALLENGE);
    expect(launched.match.unified.preflight).toBeUndefined();
    expect(launched.match.currentChallenge).toMatchObject({
      occurrenceIndex: 2,
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeKey: RYO_MODE_KEY,
    });
    // Exactly one runtime, and it is the bound one.
    const runtime = (await runtimes().findBySessionId(sessionId))!;
    expect(runtime.id).toBe(launched.match.currentChallenge!.runtimeId);

    // ── Play the challenge to the end ────────────────────────────────────────
    for (let item = 0; item < 3; item += 1) {
      await playRyoItem(sessionId, phones);
    }

    // ── Stop on the result, then continue back to the board ──────────────────
    const resolved = await snapshotOf(sessionId);
    expect(resolved.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    await unifiedCommand(sessionId, 'continue');
    const reconciled = await snapshotOf(sessionId);
    expect(reconciled.match.stage.key).toBe(MatchStage.BOARD);
    expect(reconciled.match.status).toBe(MatchStatus.ACTIVE);
    expect(reconciled.match.currentChallenge).toBeUndefined();
    expect(reconciled.match.unified.preflight).toBeUndefined();
    expect(
      reconciled.match.unified.board.positions.find(
        (position) => position.positionKey === '2#slot_1',
      )!.status,
    ).toBe('completed');
    expect(reconciled.match.unified.board.completedPositionCount).toBe(1);
    // Somebody scored.
    expect(
      reconciled.match.scoring.matchTotals.reduce(
        (total, team) => total + team.signedTotal,
        0,
      ),
    ).toBeGreaterThan(0);

    // ── The phones are still paired ──────────────────────────────────────────
    const session = unwrap<LiveGameSessionSnapshot>(
      await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(200),
    );
    const players = session.participants.filter(
      (participant) => participant.role === 'team-player',
    );
    expect(players).toHaveLength(4);
    expect(players.every((participant) => participant.connected)).toBe(true);

    // ── A second challenge reuses them, with no rescanning ───────────────────
    const second = await prepare(sessionId, 0, WorldChallengeSlotKey.SLOT_2);
    const secondPreflight = second.match.unified.preflight!;
    expect(secondPreflight.challengeKey).toBe(CLOSEST_MODE_KEY);
    // Ready immediately: the players never left.
    expect(secondPreflight.readyToLaunch).toBe(true);
    // The same join code, so an existing phone is never invalidated.
    expect(secondPreflight.join!.joinCode).toBe(joinCode);
    // مين أقرب declares its own requirement, read from its own launcher.
    expect(secondPreflight.requirement).toEqual({
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
    });

    const relaunched = await launch(sessionId, 0, WorldChallengeSlotKey.SLOT_2);
    expect(relaunched.match.stage.key).toBe(MatchStage.CHALLENGE);
    expect(relaunched.match.currentChallenge).toMatchObject({
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
      challengeKey: CLOSEST_MODE_KEY,
    });
  }, 120_000);

  describe('preflight guards', () => {
    it('cancels back to the board without consuming anything', async () => {
      const { sessionId } = await startSession();
      const created = await createMatch(sessionId);
      const prepared = await prepare(
        sessionId,
        1,
        WorldChallengeSlotKey.SLOT_1,
      );
      expect(prepared.match.stage.key).toBe(MatchStage.PREFLIGHT);

      const current = await snapshotOf(sessionId);
      const cancelled = unwrap<MatchSnapshot>(
        await bearer(
          http().post(matchRoute(sessionId, '/unified/challenges/cancel')),
        )
          .send({
            commandId: uuid(),
            expectedMatchRevision: current.match.revision,
          })
          .expect(201),
      );

      expect(cancelled.match.stage.key).toBe(MatchStage.BOARD);
      expect(cancelled.match.unified.preflight).toBeUndefined();
      expect(await runtimes().findBySessionId(sessionId)).toBeNull();
      // Same board, same turn, same score.
      expect(cancelled.match.unified.board.completedPositionCount).toBe(0);
      expect(cancelled.match.unified.selectingTeamId).toBe(
        created.match.unified.selectingTeamId,
      );
      expect(
        cancelled.match.unified.board.positions.find(
          (position) => position.positionKey === '1#slot_1',
        )!.status,
      ).toBe('available');
      // And it can be prepared again.
      expect(
        (await prepare(sessionId, 1, WorldChallengeSlotKey.SLOT_1)).match.stage
          .key,
      ).toBe(MatchStage.PREFLIGHT);
    });

    it('holds only one prepared position at a time', async () => {
      const { sessionId } = await startSession();
      await createMatch(sessionId);
      await prepare(sessionId, 1, WorldChallengeSlotKey.SLOT_1);

      const second = await prepare(
        sessionId,
        0,
        WorldChallengeSlotKey.SLOT_1,
        400,
      );
      expect((second as unknown as { code: string }).code).toBe(
        'MATCH_STAGE_INVALID',
      );
      expect(
        (await snapshotOf(sessionId)).match.unified.preflight!.positionKey,
      ).toBe('1#slot_1');
    });

    it('drops readiness when a required phone disconnects, and refuses the launch', async () => {
      const { sessionId, teamIds } = await startSession();
      await createMatch(sessionId);
      const prepared = await prepare(
        sessionId,
        1,
        WorldChallengeSlotKey.SLOT_1,
      );
      const joinCode = prepared.match.unified.preflight!.join!.joinCode;

      // RYO needs one phone per team, so team one's only phone is required.
      const alpha = [await pairPhone(sessionId, joinCode, teamIds[0], 0)];
      await pairPhone(sessionId, joinCode, teamIds[1], 0);
      expect(
        (await snapshotOf(sessionId)).match.unified.preflight!.readyToLaunch,
      ).toBe(true);

      // That phone leaves the room.
      await app
        .get(UpdateParticipantPresence)
        .disconnected(
          sessionId,
          alpha[0].participantId!,
          alpha[0].connectionId,
        );

      const dropped = (await snapshotOf(sessionId)).match.unified.preflight!;
      expect(dropped.readyToLaunch).toBe(false);
      expect(dropped.teams[0].connectedCount).toBe(0);
      expect(dropped.blockingReasons[0]).toMatchObject({
        code: 'TEAM_NEEDS_MORE_PLAYERS',
        connectedCount: 0,
        required: 1,
      });
      // The server refuses even though the host may still be looking at a stale page.
      const refused = await launch(
        sessionId,
        1,
        WorldChallengeSlotKey.SLOT_1,
        400,
      );
      expect((refused as unknown as { code: string }).code).toBe(
        'MATCH_CHALLENGE_NOT_READY',
      );
      expect(await runtimes().findBySessionId(sessionId)).toBeNull();

      // It comes back when the phone does, without a duplicate participant.
      await app
        .get(UpdateParticipantPresence)
        .connected(sessionId, alpha[0].participantId!, alpha[0].connectionId);
      const recovered = (await snapshotOf(sessionId)).match.unified.preflight!;
      expect(recovered.readyToLaunch).toBe(true);
      expect(recovered.teams.flatMap((team) => team.participants)).toHaveLength(
        2,
      );
    });

    it('counts neither the controller nor a removed phone', async () => {
      const { sessionId, teamIds } = await startSession();
      await createMatch(sessionId);
      const prepared = await prepare(
        sessionId,
        2,
        WorldChallengeSlotKey.SLOT_1,
      );
      const joinCode = prepared.match.unified.preflight!.join!.joinCode;

      const extra = await pairPhone(sessionId, joinCode, teamIds[0], 0);
      await pairPhone(sessionId, joinCode, teamIds[0], 1);
      await pairPhone(sessionId, joinCode, teamIds[1], 0);

      const before = (await snapshotOf(sessionId)).match.unified.preflight!;
      // Two phones, and the host is not one of them.
      expect(before.teams[0].connectedCount).toBe(2);
      expect(before.readyToLaunch).toBe(true);

      await app.get(RemoveLiveParticipant).execute({
        sessionId,
        participantId: extra.participantId!,
        actorId: controllerId,
        expectedRevision: await sessionRevision(sessionId),
        commandId: uuid(),
      });
      const after = (await snapshotOf(sessionId)).match.unified.preflight!;
      expect(after.teams[0].connectedCount).toBe(1);
      expect(after.readyToLaunch).toBe(true);
    });

    it('does not duplicate a participant when the same phone rejoins', async () => {
      const { sessionId, teamIds } = await startSession();
      await createMatch(sessionId);
      const prepared = await prepare(
        sessionId,
        0,
        WorldChallengeSlotKey.SLOT_1,
      );
      const joinCode = prepared.match.unified.preflight!.join!.joinCode;

      const joinRequestId = uuid();
      const join = app.get(JoinLiveSession);
      const first = await join.execute({
        joinCode,
        displayName: 'لاعب متكرر',
        requestedTeamId: teamIds[0],
        joinRequestId,
      });
      // The same phone retrying its join, exactly as a flaky network would.
      const again = await join.execute({
        joinCode,
        displayName: 'لاعب متكرر',
        requestedTeamId: teamIds[0],
        joinRequestId,
      });

      expect(again.participantId).toBe(first.participantId);
      const session = unwrap<LiveGameSessionSnapshot>(
        await bearer(http().get(`/live-game-sessions/${sessionId}`)).expect(
          200,
        ),
      );
      expect(
        session.participants.filter(
          (participant) => participant.role === 'team-player',
        ),
      ).toHaveLength(1);
    });

    // A mechanic with no launcher can no longer be reached from a Match:
    // readiness refuses to activate a World holding one, and Match creation
    // refuses to open over an unready board, so no Match ever holds one. The
    // refusal is covered in `match-world-launchability.spec`, and the gate that
    // now prevents the state in `board-launchability-readiness.spec`.
  });
});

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
import { PresentationReady } from '../../src/modules/live-game-sessions/application/gameplay-runtime.lifecycle';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import { SCORING_RULE_IDS } from '../../src/modules/scoring/domain/scoring-rule';
import {
  canonicalFillerFixtures,
  productionMechanicFixture,
} from '../fixtures/production-mechanic.fixture';
import {
  MatchSetupMode,
  MatchSlotStatus,
  MatchStage,
  MatchStatus,
} from '../../src/modules/match/domain/match.constants';
import {
  TOP5_PICK_ACTION,
  Top5Topic,
  Top5TrapsResult,
  top5PlantAction,
} from '../../src/modules/live-game-sessions/domain/top5-traps.plugin';
import {
  TOP5_ENTRY_COUNT,
  TOP5_RANKED_COUNT,
  TOP5_SLUG as TOP5_MODE_KEY,
  TOP5_VARIANT,
} from '../../src/modules/world-content/domain/world-content.constants';
import { parseTeamActionAssignments } from '../../src/modules/live-game-sessions/domain/team-action-assignment';
import { LiveSessionDomainError } from '../../src/modules/live-game-sessions/domain/live-session.errors';
import { RYO_MODE_KEY } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import { LiveGameSessionSnapshot } from '../../src/modules/live-game-sessions/application/live-game-session.snapshot';
import { LiveSessionActor } from '../../src/modules/live-game-sessions/application/live-session-actor';
import {
  MarkSessionReady,
  StartLiveGameSession,
} from '../../src/modules/live-game-sessions/application/live-session-lifecycle.use-cases';
import { CreateSessionJoinAccess } from '../../src/modules/live-game-sessions/application/live-session-join-access.use-cases';
import { GameplayInteractionUseCases } from '../../src/modules/live-game-sessions/application/gameplay-interaction.use-cases';
import { ryoAssignedParticipants } from '../../src/modules/live-game-sessions/domain/ryo-gameplay.plugin';
import {
  JoinLiveSession,
  SetParticipantReadiness,
} from '../../src/modules/live-game-sessions/application/live-participant.use-cases';
import { UpdateParticipantPresence } from '../../src/modules/live-game-sessions/application/update-participant-presence.use-case';
import { SubmitGameplayCommand } from '../../src/modules/live-game-sessions/application/submit-gameplay-command.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../src/modules/live-game-sessions/domain/gameplay-runtime';
import { MatchReconciliationService } from '../../src/modules/match/application/match-reconciliation.service';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../../src/modules/match/persistence/match.repository';
import { waitForRyoItemVisible } from '../helpers/ryo-reveal';

type MatchBearingSnapshot = LiveGameSessionSnapshot & {
  match: NonNullable<LiveGameSessionSnapshot['match']> & {
    unified: NonNullable<
      NonNullable<LiveGameSessionSnapshot['match']>['unified']
    >;
  };
};

const CARD_COUNT = TOP5_ENTRY_COUNT;

/**
 * أفضل 5, played through the unified Match orchestration layer.
 *
 * Every trap and every name is a real gameplay command from a real participant's
 * actor; nothing about the plugin's state is hand-written. Two players per team,
 * so the rotation is observable: exactly one of them is authorised per turn, and
 * the server refuses the other one. The Match learns the topics finished from
 * the runtime itself, records an immutable result, and *stops there* until the
 * host says otherwise.
 */
describe('Match Top 5 integration', () => {
  let app: INestApplication;
  let database: Connection;
  let token: string;
  let controllerId: string;
  let worldId: string;
  let contentItemIds: string[];
  let scopeIds: string[];
  /** An active World whose Top 5 position holds only unplayable content. */
  let classicWorldId: string;
  let classicScopeIds: string[];

  const uuid = () =>
    `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;

  beforeAll(async () => {
    database = await connectTestDatabase('match-top5');
    await resetTestDatabase(database);
    await seedIntegrationFixtures(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('match-top5') },
    });
    token = await loginForToken(app, fixtureCredentials.admin);
    controllerId = await currentUserId();
    await giveMatchTokens(app, controllerId);
    ({ worldId, contentItemIds, scopeIds, classicWorldId, classicScopeIds } =
      await seedWorld());
  }, 60_000);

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

  /** Ten entries: five ranked 1..5 and five traps. */
  const top5Payload = (topic: number) => ({
    variant: TOP5_VARIANT,
    title: `أكثر خمسة لاعبين تسجيلاً ${topic}`,
    instruction: 'عشرة أسماء، خمسة منها هي أفضل 5',
    rankingBasis: 'إجمالي الأهداف',
    sourceLabel: 'أرشيف البطولة',
    sourceUrl: 'https://example.invalid/top-scorers',
    asOfDate: '2026-01-01',
    entries: Array.from({ length: CARD_COUNT }, (_, index) => ({
      id: `entry-${index + 1}`,
      label: `مرشح ${topic}-${index + 1}`,
      rank: index < TOP5_RANKED_COUNT ? index + 1 : null,
    })),
  });

  /**
   * Two active Worlds sharing one complete board of mechanics.
   *
   * `top5-world` holds two playable Top 5 items plus an unplayable sibling the
   * server must never draw. `top5-empty-world` holds nothing playable at all, so
   * launching its Top 5 position has nothing to draw.
   */
  const seedWorld = async () => {
    const presentation = {
      inputType: 'phone-card-choice',
      timerSeconds: 6,
      soundPack: null,
      revealStyle: 'random-ownership-reveal',
    };
    const challengeType = async (body: Record<string, unknown>) =>
      unwrap<{ id: string }>(
        await bearer(http().post('/admin/challenge-types'))
          .send({ ...body, defaultPresentation: presentation })
          .expect(201),
      );

    const top5 = await challengeType({
      ...productionMechanicFixture(TOP5_MODE_KEY),
      status: WorldContentStatus.ACTIVE,
    });
    const ryo = await challengeType({
      ...productionMechanicFixture(RYO_MODE_KEY),
      status: WorldContentStatus.ACTIVE,
    });
    // The two remaining board positions are padding, and padding still has to
    // be launchable: these Worlds are activated, and readiness refuses a slot
    // holding a mechanic no launcher answers to. Neither is seeded with
    // content, so only أفضل 5 and RYO draw.
    const [secondary, relational] = await Promise.all(
      canonicalFillerFixtures({
        exclude: [TOP5_MODE_KEY, RYO_MODE_KEY],
        count: 2,
        overrides: { status: WorldContentStatus.ACTIVE },
      }).map((fixture) => challengeType(fixture)),
    );

    /** A World whose four board positions are the mechanics created above. */
    const createConfiguredWorld = async ({
      name,
      slug,
      scopeNames,
      seedItems,
    }: {
      name: string;
      slug: string;
      scopeNames: string[];
      seedItems: (scopes: Array<{ id: string }>) => Promise<void>;
    }) => {
      const world = unwrap<{ id: string }>(
        await bearer(http().post('/admin/worlds'))
          .send({ name, slug })
          .expect(201),
      );
      const scopes = [] as Array<{ id: string }>;
      for (const [index, scopeName] of scopeNames.entries()) {
        scopes.push(
          unwrap<{ id: string }>(
            await bearer(http().post(`/admin/worlds/${world.id}/scopes`))
              .send({
                name: scopeName,
                slug: `${slug}-scope-${index}`,
                status: WorldContentStatus.ACTIVE,
              })
              .expect(201),
          ),
        );
      }
      const configure = (body: Record<string, unknown>) =>
        bearer(
          http().post(`/admin/worlds/${world.id}/challenge-configurations`),
        ).send(body);
      await configure({
        challengeTypeId: top5.id,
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
        challengeTypeId: secondary.id,
        slotKey: WorldChallengeSlotKey.SLOT_3,
        isEnabled: true,
        sortOrder: 2,
      }).expect(201);
      await configure({
        challengeTypeId: relational.id,
        slotKey: WorldChallengeSlotKey.SLOT_4,
        isEnabled: true,
        sortOrder: 3,
      }).expect(201);
      await seedItems(scopes);
      await bearer(http().patch(`/admin/worlds/${world.id}`))
        .send({ status: WorldContentStatus.ACTIVE })
        .expect(200);
      return {
        worldId: String(world.id),
        scopeIds: scopes.map((entry) => String(entry.id)),
      };
    };

    const top5World = await createConfiguredWorld({
      name: 'عالم أفضل 5',
      slug: 'top5-world',
      scopeNames: ['الدوري', 'الكأس', 'القارية', 'الودية'],
      seedItems: async (scopes) => {
        const [scope, ...rest] = scopes;
        contentItemIds = [];
        for (const topic of [1, 2]) {
          const item = unwrap<{ id: string }>(
            await bearer(http().post('/admin/content-items'))
              .send({
                scopeId: scope.id,
                prompt: { ar: `رتّب أفضل خمسة ${topic}` },
                compatibleChallengeTypeIds: [top5.id],
                answerPayload: { mode: ChallengeAnswerMode.TOP_5 },
                mechanicPayload: top5Payload(topic),
                status: ContentItemStatus.READY,
              })
              .expect(201),
          );
          contentItemIds.push(String(item.id));
        }
        // A sibling in the same Scope that Top 5 must never draw: it answers a
        // different way and is compatible with a different mechanic entirely.
        await bearer(http().post('/admin/content-items'))
          .send({
            scopeId: scope.id,
            prompt: { ar: 'سؤال في نفس النطاق لآلية أخرى' },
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
        for (const [index, entry] of rest.entries()) {
          await bearer(http().post('/admin/content-items'))
            .send({
              scopeId: entry.id,
              prompt: { ar: `سؤال إضافي ${index}` },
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
      },
    });

    const classicWorld = await createConfiguredWorld({
      name: 'عالم أفضل 5 بلا محتوى',
      slug: 'top5-empty-world',
      scopeNames: ['الموسم', 'النهائيات', 'المنتخبات', 'التجارب'],
      seedItems: async (scopes) => {
        for (const [index, scope] of scopes.entries()) {
          await bearer(http().post('/admin/content-items'))
            .send({
              scopeId: scope.id,
              prompt: { ar: `سؤال عادي ${index + 1}` },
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
      },
    });

    return {
      worldId: top5World.worldId,
      contentItemIds,
      scopeIds: top5World.scopeIds,
      classicWorldId: classicWorld.worldId,
      classicScopeIds: classicWorld.scopeIds,
    };
  };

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
    const participants: Array<LiveSessionActor & { teamId: string }> = [];
    // Two per team on purpose: with one player each, "the assigned participant"
    // and "anyone on the team" would be indistinguishable.
    for (const [index, teamId] of teamIds.entries()) {
      for (const seat of [1, 2]) {
        const joined = await join.execute({
          joinCode: access.joinCode,
          displayName: `Player ${index + 1}-${seat}`,
          requestedTeamId: teamId,
          joinRequestId: uuid(),
        });
        const actor = {
          kind: 'participant' as const,
          actorId: joined.participantId,
          sessionId,
          participantId: joined.participantId,
          role: 'team-player' as const,
          credentialVersion: 1,
          teamId,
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

  /** All three occurrences are the same Top 5 World, from its four Scopes. */
  const configuration = () => [
    { occurrenceIndex: 0, worldId, selectedScopeIds: scopeIds },
    { occurrenceIndex: 1, worldId, selectedScopeIds: scopeIds },
    { occurrenceIndex: 2, worldId, selectedScopeIds: scopeIds },
  ];

  const createUnified = async (
    sessionId: string,
    occurrences: ReturnType<typeof configuration> = configuration(),
  ) =>
    unwrap<MatchBearingSnapshot>(
      await bearer(http().post(matchRoute(sessionId, '/unified')))
        .send({ occurrences })
        .expect(201),
    );

  /** One unified challenge command: a position, and nothing else. */
  const challengeCommand = async (
    sessionId: string,
    path: 'prepare' | 'launch' | 'cancel' | 'continue',
    body: {
      occurrenceIndex?: number;
      slotKey?: WorldChallengeSlotKey;
      selectingTeamId?: string;
      commandId?: string;
      expectedMatchRevision?: number;
    } = {},
    expected = 201,
  ) => {
    const current = await snapshotOf(sessionId);
    const response = await bearer(
      http().post(matchRoute(sessionId, `/unified/challenges/${path}`)),
    )
      .send({
        commandId: body.commandId ?? uuid(),
        expectedMatchRevision:
          body.expectedMatchRevision ?? current.match.revision,
        ...(body.occurrenceIndex !== undefined
          ? { occurrenceIndex: body.occurrenceIndex }
          : {}),
        ...(body.slotKey ? { slotKey: body.slotKey } : {}),
        ...(body.selectingTeamId
          ? { selectingTeamId: body.selectingTeamId }
          : {}),
      })
      .expect(expected);
    return unwrap<MatchBearingSnapshot>(response);
  };

  /**
   * Prepare, then launch — the two-step flow a phone-required mechanic needs.
   *
   * No ContentItem id travels in either direction: the server draws the content at
   * launch, after it has re-checked that the phones are in the room.
   */
  const launchUnified = async (
    sessionId: string,
    body: {
      occurrenceIndex: number;
      slotKey: WorldChallengeSlotKey;
      selectingTeamId?: string;
      commandId?: string;
      expectedMatchRevision?: number;
    },
    expected = 201,
  ) => {
    const stage = (await snapshotOf(sessionId)).match.stage.key;
    if (stage !== MatchStage.PREFLIGHT) {
      const prepared = await challengeCommand(
        sessionId,
        'prepare',
        body,
        expected === 201 ? 201 : undefined,
      );
      // A refusal at prepare is the answer; there is nothing to launch.
      if ((prepared as unknown as { code?: string }).code) return prepared;
    }
    return challengeCommand(
      sessionId,
      'launch',
      {
        occurrenceIndex: body.occurrenceIndex,
        slotKey: body.slotKey,
        ...(body.selectingTeamId
          ? { selectingTeamId: body.selectingTeamId }
          : {}),
      },
      expected,
    );
  };

  /** The ContentItems the server actually bound, read from stored Match state. */
  const boundContentItemIds = async (
    sessionId: string,
    occurrenceIndex: number,
    slotKey: WorldChallengeSlotKey,
  ) => {
    const match = (await app
      .get<MatchRepository>(MATCH_REPOSITORY)
      .findActiveBySessionId(sessionId))!;
    const occurrence = match
      .serialize()
      .occurrences.find((entry) => entry.index === occurrenceIndex)!;
    return occurrence.slots[slotKey]?.contentItemIds ?? [];
  };

  const positionOf = (snapshot: MatchBearingSnapshot, positionKey: string) =>
    snapshot.match.unified.board.positions.find(
      (position) => position.positionKey === positionKey,
    )!;

  const runtimes = () =>
    app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);

  const runtimeState = async (
    sessionId: string,
  ): Promise<GameplayRuntimeState> =>
    (await runtimes().findBySessionId(sessionId))!.serialize();

  /** One real gameplay command against the live runtime. */
  const modeCommand = async (
    sessionId: string,
    actor: LiveSessionActor,
    commandType: string,
    payload: Record<string, unknown> = {},
  ) => {
    const runtime = await runtimeState(sessionId);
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

  /** Who the server currently authorises, straight from the runtime. */
  const holderOf = async (sessionId: string, action: string) =>
    parseTeamActionAssignments(
      (await runtimeState(sessionId)).runtimeState.teamActionJson,
    ).assignments.find((entry) => entry.action === action)!;

  it('plants in secret, opens names in turn, plays two topics, stops on its result, and reconciles automatically', async () => {
    const { sessionId, teamIds, participants } = await startSession();
    const created = await createUnified(sessionId);
    expect(created.match.setupMode).toBe(MatchSetupMode.UNIFIED_PRECONFIGURED);
    expect(created.match.status).toBe(MatchStatus.ACTIVE);
    expect(created.match.stage.key).toBe(MatchStage.BOARD);
    expect(positionOf(created, '0#slot_1')).toMatchObject({
      challengeKey: TOP5_MODE_KEY,
      launchability: 'launchable',
    });

    // 1. Launch the position through the unified challenge-launch route.
    const launched = await launchUnified(sessionId, {
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_1,
      selectingTeamId: created.match.unified.selectingTeamId,
    });
    expect(launched.match.stage.key).toBe(MatchStage.CHALLENGE);
    expect(launched.match.currentChallenge).toMatchObject({
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_1,
      challengeKey: TOP5_MODE_KEY,
    });
    const runtimeId = launched.match.currentChallenge!.runtimeId;
    expect(launched.gameplay?.runtimeId).toBe(runtimeId);
    // Three were wanted and the Scope has two: both are drawn, the sibling not.
    const bound = await boundContentItemIds(
      sessionId,
      0,
      WorldChallengeSlotKey.SLOT_1,
    );
    expect([...bound].sort()).toEqual([...contentItemIds].sort());

    // 1b. The room's screen is up, so the count runs and the server's clock is
    //     the one that moves the challenge on from here.
    await app.get(PresentationReady).execute({
      sessionId,
      actor: { kind: 'user', actorId: controllerId },
      commandId: uuid(),
      expectedSessionRevision: await sessionRevision(sessionId),
      expectedRuntimeRevision: (await runtimeState(sessionId)).revision,
      connectionId: 'test-shared-screen',
    });
    const opensAt = Date.parse(
      String((await runtimeState(sessionId)).runtimeState.visibleFrom),
    );
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, opensAt - Date.now()) + 50),
    );

    const actorOf = (participantId: string) =>
      participants.find((person) => person.participantId === participantId)!;
    const until = async (...phases: string[]) => {
      const deadline = Date.now() + 20_000;
      while (Date.now() < deadline) {
        const state = await runtimeState(sessionId);
        if (phases.includes(String(state.runtimeState.phase))) return state;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error(`Never reached ${phases.join('/')}`);
    };
    /** The answer key: from the store, never from anything a screen is sent. */
    const topic = async () => {
      const { runtimeState: state } = await runtimeState(sessionId);
      const current = (JSON.parse(String(state.topicsJson)) as Top5Topic[])[
        Number(state.topicIndex)
      ];
      const real = current.entries
        .filter((entry) => entry.rank !== null)
        .map((entry) => entry.id);
      const wrong = current.entries
        .filter((entry) => entry.rank === null)
        .map((entry) => entry.id);
      return { real, wrong };
    };
    /** The shared screen, as the host's own page reads it. */
    const screen = async () =>
      JSON.stringify((await snapshotOf(sessionId)).gameplay);
    const pickers: string[] = [];
    const pickingTeams: string[] = [];
    const pick = async (topicIndex: number, entryId: string) => {
      await until('picking');
      const holder = await holderOf(sessionId, TOP5_PICK_ACTION);
      pickers.push(holder.participantId);
      pickingTeams.push(holder.teamId);
      await modeCommand(
        sessionId,
        actorOf(holder.participantId),
        'pick-top5-name',
        { topicIndex, entryId },
      );
    };

    // 2. Both teams plant at the same moment: neither waits for the other, and
    //    a refused revision is simply sent again, as the page does.
    const first = await topic();
    const planters = await Promise.all(
      teamIds.map((teamId) => holderOf(sessionId, top5PlantAction(teamId))),
    );
    const teammate = participants.find(
      (person) =>
        person.teamId === planters[0].teamId &&
        person.participantId !== planters[0].participantId,
    )!;
    await expect(
      modeCommand(sessionId, teammate, 'plant-top5-traps', {
        topicIndex: 0,
        trapIds: first.wrong.slice(0, 3).join(','),
      }),
    ).rejects.toBeInstanceOf(LiveSessionDomainError);
    const plant = async (
      participantId: string,
      topicIndex: number,
      ids: string[],
    ) => {
      for (let attempt = 0; ; attempt += 1) {
        try {
          return await modeCommand(
            sessionId,
            actorOf(participantId),
            'plant-top5-traps',
            { topicIndex, trapIds: ids.join(',') },
          );
        } catch (error) {
          if (attempt >= 5) throw error;
        }
      }
    };
    await Promise.all(
      planters.map((holder) =>
        plant(holder.participantId, 0, first.wrong.slice(0, 3)),
      ),
    );
    const planted = await until('picking');
    const traps = JSON.parse(String(planted.runtimeState.trapsJson)) as Record<
      string,
      string[]
    >;
    for (const teamId of teamIds)
      expect(traps[teamId]).toEqual(first.wrong.slice(0, 3));
    // The room's screen reads the same ten names and not one trap or rank.
    const secret =
      /\\?"(rank|traps\w*|ownTrapsJson|resultJson|topicsJson)\\?":/;
    expect(await screen()).not.toMatch(secret);

    // 3. The first team falls in a trap; then the five open in turn.
    const starting = String(planted.runtimeState.startingTeamId);
    const opponent = teamIds.find((id) => id !== starting)!;
    const wrongTeam = participants.find(
      (person) => person.teamId === opponent,
    )!;
    await expect(
      modeCommand(sessionId, wrongTeam, 'pick-top5-name', {
        topicIndex: 0,
        entryId: first.real[0],
      }),
    ).rejects.toBeInstanceOf(LiveSessionDomainError);
    await pick(0, first.wrong[0]);
    // The held breath says which name, and nothing about it.
    expect(String((await until('suspense')).runtimeState.pendingEntryId)).toBe(
      first.wrong[0],
    );
    expect(await screen()).not.toMatch(secret);
    for (const id of first.real) await pick(0, id);
    expect(pickingTeams).toEqual([
      starting,
      opponent,
      starting,
      opponent,
      starting,
      opponent,
    ]);
    // …and inside each team, its two players took turns.
    expect(new Set(pickers).size).toBe(4);
    expect(pickers[0]).not.toBe(pickers[2]);
    expect(pickers[0]).toBe(pickers[4]);

    // 4. The end of the topic shows everything, then the second one opens.
    await until('topic-end');
    expect(await screen()).toMatch(/\\?"traps\\?"/);
    await until('planting');
    expect(await screen()).not.toMatch(secret);
    const second = await topic();
    for (const teamId of teamIds) {
      const holder = await holderOf(sessionId, top5PlantAction(teamId));
      await plant(holder.participantId, 1, second.wrong.slice(0, 3));
    }
    pickingTeams.length = 0;
    for (const id of second.real) await pick(1, id);
    expect(pickingTeams[0]).toBe(opponent);
    const terminal = await until('completed');
    expect(terminal.status).toBe('completed');
    const pluginResult = JSON.parse(
      String(terminal.runtimeState.resultJson),
    ) as Top5TrapsResult;
    // A trap and three names against two, then three against two.
    expect(pluginResult).toMatchObject({
      totals: { [starting]: 4, [opponent]: 8 },
      winnerTeamId: opponent,
      decidedBy: 'points',
    });
    expect(pluginResult.topics).toHaveLength(2);

    // 5. The Match stopped on its result rather than returning to the board.
    const resolved = await snapshotOf(sessionId);
    expect(resolved.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    expect(resolved.match.currentChallenge).toBeUndefined();
    expect(positionOf(resolved, '0#slot_1').status).toBe(
      MatchSlotStatus.COMPLETED,
    );
    const result = resolved.match.challengeResult!;
    expect(result).toMatchObject({
      positionKey: '0#slot_1',
      challengeKey: TOP5_MODE_KEY,
      winnerTeamId: pluginResult.winnerTeamId,
    });
    expect(result.matchPoints).toEqual(
      expect.arrayContaining([
        { teamId: pluginResult.winnerTeamId, points: 1 },
      ]),
    );
    const details = result.details as unknown as Top5TrapsResult;
    expect(details.topics).toEqual(pluginResult.topics);
    expect(details.topics[0].entries).toHaveLength(CARD_COUNT);
    expect(resolved.match.challengeHistory).toHaveLength(1);

    // 6. A refresh during the result restores exactly the same result.
    const refreshed = await snapshotOf(sessionId);
    expect(refreshed.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    expect(refreshed.match.challengeResult!.id).toBe(result.id);
    expect(
      (refreshed.match.challengeResult!.details as unknown as Top5TrapsResult)
        .topics,
    ).toEqual(pluginResult.topics);

    // 7. Exactly one Top 5 ScoreEvent, imported once.
    const matches = app.get<MatchRepository>(MATCH_REPOSITORY);
    const stored = (await matches.findLatestBySessionId(sessionId))!;
    const events = stored.serialize().scoreEvents;
    expect(events).toHaveLength(1);
    expect(events[0].scoringRuleId).toBe(SCORING_RULE_IDS.CHALLENGE_WIN);
    expect(events[0].delta).toBe(1);
    expect(events[0].challengeSessionId).toBe(runtimeId);

    // 8. Reconciling the same terminal runtime again changes nothing.
    const revisionBefore = stored.revision;
    await app.get(MatchReconciliationService).onRuntimeMutated({
      sessionId,
      runtimeId,
      runtimeState: terminal,
    });
    const afterRepeat = (await matches.findLatestBySessionId(sessionId))!;
    expect(afterRepeat.revision).toBe(revisionBefore);
    expect(afterRepeat.serialize().scoreEvents).toHaveLength(1);
    expect(afterRepeat.challengeResults).toHaveLength(1);

    // 9. Continuing returns to the board and awards nothing further.
    const continued = await challengeCommand(sessionId, 'continue');
    expect(continued.match.stage.key).toBe(MatchStage.BOARD);
    expect(continued.match.challengeResult).toBeUndefined();
    expect(continued.match.challengeHistory).toHaveLength(1);
    expect(
      (await matches.findLatestBySessionId(sessionId))!.serialize().scoreEvents,
    ).toHaveLength(1);

    // 10. A repeated continue is refused rather than double-advancing, and the
    //    score is untouched either way.
    await challengeCommand(sessionId, 'continue', {}, 400);
    const afterRepeatedContinue = await snapshotOf(sessionId);
    expect(afterRepeatedContinue.match.stage.key).toBe(MatchStage.BOARD);
    expect(
      (await matches.findLatestBySessionId(sessionId))!.serialize().scoreEvents,
    ).toHaveLength(1);

    // 11. Nothing private about the topics ever leaked into the live projection.
    const projected = JSON.stringify(afterRepeatedContinue.match.unified);
    expect(projected).not.toContain('topicsJson');
    expect(projected).not.toContain('trapsJson');
  }, 180_000);

  it('gives RYO one authoritative answerer and one authoritative decider per item', async () => {
    const { sessionId, participants } = await startSession();
    const created = await createUnified(sessionId);
    const launched = await launchUnified(sessionId, {
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
      selectingTeamId: created.match.unified.selectingTeamId,
    });
    expect(launched.match.currentChallenge!.challengeKey).toBe(RYO_MODE_KEY);

    const interactions = app.get(GameplayInteractionUseCases);
    const submit = async (
      actor: LiveSessionActor,
      payload: Record<string, unknown>,
    ) => {
      const runtime = await runtimeState(sessionId);
      const round = runtime.activeRound!;
      return interactions.submit({
        sessionId,
        roundId: round.id,
        actor,
        commandId: uuid(),
        expectedSessionRevision: await sessionRevision(sessionId),
        expectedRuntimeRevision: runtime.revision,
        expectedInteractionRevision: round.interaction!.revision,
        payload: payload as never,
      });
    };

    /**
     * Satisfy RYO's multi-surface barrier for the item now held.
     *
     * RYO declares three required surfaces — the shared screen, the assigned
     * answerer's phone and the assigned decider's phone — and holds the prepared
     * interaction closed until all three acknowledge. Without this the first
     * submission is refused with `Cannot perform this action while interaction
     * is prepared`, which is the barrier doing its job rather than a defect.
     */
    const openThroughPresentation = async (
      answererParticipantId: string,
      deciderParticipantId: string,
    ) => {
      const runtime = await runtimeState(sessionId);
      if (runtime.activeRound?.interaction?.status !== 'prepared') return;
      const ready = app.get(PresentationReady);
      const surfaces: Array<{
        actor: LiveSessionActor;
        connectionId: string;
      }> = [
        {
          actor: { kind: 'user', actorId: controllerId },
          connectionId: 'test-shared-screen',
        },
        ...[answererParticipantId, deciderParticipantId].map(
          (participantId) => {
            const phone = participants.find(
              (person) => person.participantId === participantId,
            )!;
            return {
              actor: phone,
              connectionId: `test-socket-${participantId}`,
            };
          },
        ),
      ];
      for (const surface of surfaces) {
        const current = await runtimeState(sessionId);
        await ready.execute({
          sessionId,
          actor: surface.actor,
          commandId: uuid(),
          expectedSessionRevision: await sessionRevision(sessionId),
          expectedRuntimeRevision: current.revision,
          connectionId: surface.connectionId,
        });
      }
    };

    const seenAnswerers: string[] = [];
    const seenDeciders: string[] = [];
    for (let item = 0; item < 3; item += 1) {
      const runtime = await runtimeState(sessionId);
      const assigned = ryoAssignedParticipants(runtime.runtimeState);
      const answeringTeamId = String(
        runtime.activeRound!.modeState.answeringTeamId,
      );
      seenAnswerers.push(assigned.answererParticipantId);
      seenDeciders.push(assigned.deciderParticipantId);

      const answerer = participants.find(
        (person) => person.participantId === assigned.answererParticipantId,
      )!;
      const decider = participants.find(
        (person) => person.participantId === assigned.deciderParticipantId,
      )!;
      expect(answerer.teamId).toBe(answeringTeamId);
      expect(decider.teamId).not.toBe(answeringTeamId);

      await openThroughPresentation(
        assigned.answererParticipantId,
        assigned.deciderParticipantId,
      );
      await waitForRyoItemVisible(
        (await runtimeState(sessionId)).activeRound?.interaction?.prompt
          .visibleFrom,
      );

      if (item === 0) {
        // A teammate of the answerer is on the answering team and still refused.
        const answerersTeammate = participants.find(
          (person) =>
            person.teamId === answerer.teamId &&
            person.participantId !== answerer.participantId,
        )!;
        await expect(
          submit(answerersTeammate, {
            kind: 'answer',
            mode: 'multiple_choice',
            optionId: 'right',
          }),
        ).rejects.toThrow(/assigned player/);
        // Same on the reading side.
        const decidersTeammate = participants.find(
          (person) =>
            person.teamId === decider.teamId &&
            person.participantId !== decider.participantId,
        )!;
        await expect(
          submit(decidersTeammate, { kind: 'decision', decision: 'steal' }),
        ).rejects.toThrow(/assigned player/);
        // And the sides themselves are still enforced.
        await expect(
          submit(decider, {
            kind: 'answer',
            mode: 'multiple_choice',
            optionId: 'right',
          }),
        ).rejects.toThrow(/not available to your team/);
      }

      // Blind and simultaneous is preserved: the answer alone resolves nothing,
      // and neither side can read the other before both have arrived.
      await submit(answerer, {
        kind: 'answer',
        mode: 'multiple_choice',
        optionId: 'right',
      });
      const midItem = await runtimeState(sessionId);
      expect(midItem.activeRound!.interaction!.status).toBe('open');
      expect(midItem.activeRound!.interaction!.outcome).toBeUndefined();

      await submit(decider, { kind: 'decision', decision: 'trust' });
    }

    // Both teams acted once per item, so both rotations advanced: with two
    // players a side, the second item used the other pair.
    expect(seenAnswerers[0]).not.toBe(seenAnswerers[1]);
    expect(seenAnswerers[0]).toBe(seenAnswerers[2]);
    expect(seenDeciders[0]).not.toBe(seenDeciders[1]);
    expect(new Set([...seenAnswerers, ...seenDeciders]).size).toBe(4);

    // Three items completed and the Match stopped on the RYO result.
    const resolved = await snapshotOf(sessionId);
    expect(resolved.match.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
    const result = resolved.match.challengeResult!;
    expect(result.challengeKey).toBe(RYO_MODE_KEY);
    const details = result.details as unknown as {
      itemsPlayed: number;
      items: Array<Record<string, unknown>>;
    };
    expect(details.itemsPlayed).toBe(3);
    // The recap can explain all three interactions, including who took them.
    expect(details.items[0]).toMatchObject({
      answererParticipantId: seenAnswerers[0],
      deciderParticipantId: seenDeciders[0],
      decision: 'trust',
      correct: true,
    });
    await challengeCommand(sessionId, 'continue');
    expect((await snapshotOf(sessionId)).match.stage.key).toBe(
      MatchStage.BOARD,
    );
  }, 120_000);

  it('refuses unplayable content without stranding the Match', async () => {
    const { sessionId } = await startSession();
    const created = await createUnified(sessionId, [
      {
        occurrenceIndex: 0,
        worldId: classicWorldId,
        selectedScopeIds: classicScopeIds,
      },
      {
        occurrenceIndex: 1,
        worldId: classicWorldId,
        selectedScopeIds: classicScopeIds,
      },
      {
        occurrenceIndex: 2,
        worldId: classicWorldId,
        selectedScopeIds: classicScopeIds,
      },
    ]);
    expect(created.match.stage.key).toBe(MatchStage.BOARD);
    // The mechanic itself is launchable; it is the content that cannot be played.
    expect(positionOf(created, '0#slot_1')).toMatchObject({
      challengeKey: TOP5_MODE_KEY,
      launchability: 'launchable',
    });

    // Every item in the pool answers a different way, which Top 5 never
    // accepts — so the server has nothing to draw.
    const refused = await launchUnified(
      sessionId,
      { occurrenceIndex: 0, slotKey: WorldChallengeSlotKey.SLOT_1 },
      400,
    );
    expect((refused as unknown as { code: string }).code).toBe(
      'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
    );

    // A refused launch never strands the Match: no content was bound, no runtime
    // was created, and the preflight is still held so the host can back out.
    const after = await snapshotOf(sessionId);
    expect(after.match.stage.key).toBe(MatchStage.PREFLIGHT);
    expect(after.match.currentChallenge).toBeUndefined();
    expect(positionOf(after, '0#slot_1').status).toBe(
      MatchSlotStatus.AVAILABLE,
    );
    expect(
      await boundContentItemIds(sessionId, 0, WorldChallengeSlotKey.SLOT_1),
    ).toEqual([]);
    expect(after.gameplay).toBeUndefined();

    // Backing out returns to the board, which says the catalogue has nothing
    // for this position rather than offering it again (owner, 2026-12-16).
    const cancelled = await challengeCommand(sessionId, 'cancel');
    expect(cancelled.match.stage.key).toBe(MatchStage.BOARD);
    expect(positionOf(cancelled, '0#slot_1')).toMatchObject({
      status: MatchSlotStatus.UNAVAILABLE,
      unavailableReason: 'content_short',
    });
  }, 60_000);
});

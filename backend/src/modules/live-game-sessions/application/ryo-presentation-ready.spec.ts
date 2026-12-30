import {
  GameplayTransactionContext,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { PresentationReady } from './gameplay-runtime.lifecycle';
import { LiveSessionClock } from './live-session-clock';
import { LiveSessionTransitionPublisher } from './live-session-transition.publisher';
import { GameplayObserverRegistry } from './gameplay-observer.registry';
import { GameplayDeadlineSynchronizer } from './gameplay-deadline.port';
import { GameplayRuntimeExecutor } from './gameplay-runtime.executor';
import { LiveSessionActor } from './live-session-actor';
import { GameplayRuntime } from '../domain/gameplay-runtime';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../domain/live-game-session';
import { LiveGameModeRules } from '../domain/live-game-mode.registry';
import { TeamClock } from '../domain/team-clock';
import {
  serializeTeamActionAssignments,
  TeamActionAssignmentState,
} from '../domain/team-action-assignment';
import {
  openRyoItemAssignments,
  RYO_COUNT_LEAD_MS,
  RYO_COUNTDOWN_MS,
  RYO_GAMEPLAY_PLUGIN,
  RYO_MODE_KEY,
  RYO_TIMER_SECONDS,
} from '../domain/ryo-gameplay.plugin';
import { GameplayModeState } from '../domain/gameplay-mode.plugin';
import {
  LiveSessionForbiddenError,
  StaleLiveSessionRevisionError,
  StaleGameplayRuntimeRevisionError,
} from '../domain/live-session.errors';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import { GameplayAuthorization } from './gameplay-authorization';
import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';

/**
 * The multi-surface presentation acknowledgement use case: for RYO, activation
 * must be held until the shared screen, the assigned answerer, and the assigned
 * decider have all acknowledged over their own socket connections. This spec
 * proves the enforcement the domain cannot — identity/security (who may ack which
 * surface, connection-bound, reassignment-aware), the withhold-until-final-ack
 * barrier, and one-time commit under CAS — with a fake unit of work and a
 * controlled clock, no sleeps, no Mongo.
 */
const LAUNCH = new Date('2026-01-01T00:00:00.000Z');
const SESSION_ID = 'session-1';
const CONTROLLER = 'actor-controller';
const TEAM_A = 'team-a';
const TEAM_B = 'team-b';
const ANSWERER_ID = 'p-answerer';
const DECIDER_ID = 'p-decider';
const CONN_SHARED = 'conn-shared';
const CONN_ANSWER = 'conn-answerer';
const CONN_DECISION = 'conn-decider';

const RYO_RULES: LiveGameModeRules = {
  key: RYO_MODE_KEY,
  version: 1,
  initialTeamDurationMs: 120_000,
  minimumTeamCount: 2,
  maximumTeamCount: 2,
  onlyOneClockRuns: true,
  timePersistsBetweenTurns: true,
  expirationMs: 24 * 60 * 60 * 1000,
  unjoinedExpirationMs: 6 * 60 * 60 * 1000,
  defaultJoinPolicy: 'host-assigned',
  readyPlayersRequiredPerTeam: 1,
};

const CONTROLLER_ACTOR: LiveSessionActor = {
  kind: 'user',
  actorId: CONTROLLER,
};

function teamPlayerActor(
  participantId: string,
  role: 'team-player' | 'observer' = 'team-player',
): LiveSessionActor {
  return {
    kind: 'participant',
    actorId: `actor-of-${participantId}`,
    sessionId: SESSION_ID,
    participantId,
    role,
    credentialVersion: 1,
  };
}

const ANSWERER_ACTOR = teamPlayerActor(ANSWERER_ID);
const DECIDER_ACTOR = teamPlayerActor(DECIDER_ID);

const ITEM = (index: number) => ({
  id: `item-${index}`,
  itemIndex: index,
  prompt: { ar: `سؤال ${index + 1}` },
  answerMode: 'multiple_choice',
  correctOptionId: `item-${index}-opt-2`,
  options: [
    { id: `item-${index}-opt-1`, label: { ar: 'خيار ١' } },
    { id: `item-${index}-opt-2`, label: { ar: 'خيار ٢' } },
  ],
});

function openedAssignments(
  deciderId: string,
  deciderTeamId: string,
): TeamActionAssignmentState {
  return openRyoItemAssignments({
    state: {
      rotations: [
        { teamId: TEAM_A, order: [ANSWERER_ID], cursor: 0 },
        { teamId: deciderTeamId, order: [deciderId], cursor: 0 },
      ],
      assignments: [],
      nextSequence: 1,
    },
    answeringTeamId: TEAM_A,
    opposingTeamId: deciderTeamId,
    now: new Date('2026-01-01T00:00:00.000Z'),
    participants: [
      { participantId: ANSWERER_ID, teamId: TEAM_A, connected: true },
      { participantId: deciderId, teamId: deciderTeamId, connected: true },
    ],
  }).state;
}

function ryoRuntimeState(
  assignments: TeamActionAssignmentState,
): GameplayModeState {
  return RYO_GAMEPLAY_PLUGIN.validateRuntimeState({
    challengeId: 'challenge-1',
    worldId: 'world-1',
    slotKey: 'slot_2',
    currentItemIndex: 0,
    startingTeamId: TEAM_A,
    phase: 'intro',
    itemsJson: JSON.stringify([ITEM(0), ITEM(1), ITEM(2)]),
    teamIdsJson: JSON.stringify([TEAM_A, TEAM_B]),
    scoreEventsJson: '[]',
    resultsJson: '[]',
    teamActionJson: serializeTeamActionAssignments(assignments),
  });
}

function buildRuntime(
  assignments = openedAssignments(DECIDER_ID, TEAM_B),
): GameplayRuntime {
  const built = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: SESSION_ID,
    plugin: RYO_GAMEPLAY_PLUGIN,
    commandId: 'cmd-runtime-create',
    actorId: CONTROLLER,
    now: LAUNCH,
    expiresAt: new Date(LAUNCH.getTime() + 3_600_000),
    initialState: ryoRuntimeState(assignments),
  });
  built.start('cmd-runtime-start', CONTROLLER, LAUNCH);
  const round = built.createRound(
    { commandId: 'cmd-round-create', actorId: CONTROLLER },
    LAUNCH,
  );
  built.startRound(round.id, 'cmd-round-start', CONTROLLER, LAUNCH);
  const prompt = RYO_GAMEPLAY_PLUGIN.interaction!.preparePrompt(
    {
      sessionId: SESSION_ID,
      runtimeId: 'runtime-1',
      activeTeamId: TEAM_A,
      awaitingPresentationActivation: true,
    },
    {
      itemJson: JSON.stringify(ITEM(0)),
      opposingTeamId: TEAM_B,
      answererParticipantId: ANSWERER_ID,
      deciderParticipantId: DECIDER_ID,
    },
    LAUNCH,
  );
  built.prepareInteraction(prompt, 'cmd-prepare', CONTROLLER, LAUNCH);
  return built;
}

function sessionState(): LiveGameSessionState {
  const clock = TeamClock.create(120_000).serialize();
  return {
    id: SESSION_ID,
    parentGameId: 'game-1',
    parentGameQuestionId: 'game-question-1',
    modeKey: RYO_MODE_KEY,
    modeVersion: 1,
    status: 'active',
    controllerActorId: CONTROLLER,
    teams: [
      {
        id: TEAM_A,
        name: 'الفريق الأول',
        active: true,
        colorId: 'crimson',
        clock,
      },
      {
        id: TEAM_B,
        name: 'الفريق الثاني',
        active: true,
        colorId: 'sky',
        clock,
      },
    ],
    participants: [
      {
        id: 'p-controller',
        actorId: CONTROLLER,
        displayName: 'Host',
        normalizedDisplayName: 'host',
        role: 'controller',
        reconnectTokenHash: 'h1',
        ready: true,
        joinedAt: LAUNCH,
        connected: true,
        connectedDeviceCount: 1,
        lastSeenAt: LAUNCH,
        credentialVersion: 1,
      },
      {
        id: ANSWERER_ID,
        actorId: `actor-of-${ANSWERER_ID}`,
        displayName: 'Answerer',
        normalizedDisplayName: 'answerer',
        role: 'team-player',
        teamId: TEAM_A,
        reconnectTokenHash: 'h2',
        ready: true,
        joinedAt: LAUNCH,
        connected: true,
        connectedDeviceCount: 1,
        lastSeenAt: LAUNCH,
        credentialVersion: 1,
      },
      {
        id: DECIDER_ID,
        actorId: `actor-of-${DECIDER_ID}`,
        displayName: 'Decider',
        normalizedDisplayName: 'decider',
        role: 'team-player',
        teamId: TEAM_B,
        reconnectTokenHash: 'h3',
        ready: true,
        joinedAt: LAUNCH,
        connected: true,
        connectedDeviceCount: 1,
        lastSeenAt: LAUNCH,
        credentialVersion: 1,
      },
    ],
    activeTeamId: TEAM_A,
    currentRound: 1,
    turnHistory: [],
    processedCommandIds: [],
    createdAt: LAUNCH,
    lastTransitionAt: LAUNCH,
    expiresAt: new Date(LAUNCH.getTime() + 24 * 60 * 60 * 1000),
    revision: 5,
  };
}

function buildSession(): LiveGameSession {
  return LiveGameSession.restore(sessionState(), RYO_RULES);
}

interface Harness {
  useCase: PresentationReady;
  session: LiveGameSession;
  runtime: GameplayRuntime;
  snapshot: jest.Mock;
  notifyRuntimeMutated: jest.Mock;
  publishEvent: jest.Mock;
  synchronize: jest.Mock;
  setNow: (date: Date) => void;
}

function makeHarness(overrides?: {
  assignments?: TeamActionAssignmentState;
}): Harness {
  const session = buildSession();
  const runtime = buildRuntime(overrides?.assignments);
  let now = LAUNCH;
  const clock: LiveSessionClock = { now: () => now };
  const snapshot = jest.fn(
    (_s: unknown, _r: unknown, actor: unknown, at: unknown) => ({
      sessionId: SESSION_ID,
      actor,
      at,
    }),
  );
  const executor = {
    snapshot,
  } as unknown as GameplayRuntimeExecutor;
  const notifyRuntimeMutated = jest.fn();
  const publishEvent = jest.fn();
  const synchronize = jest.fn();
  const observers = {
    notifyRuntimeMutated,
    enrichSnapshot: jest.fn(async (value: unknown) => value),
  } as unknown as GameplayObserverRegistry;
  const publisher = {
    publishEvent,
  } as unknown as LiveSessionTransitionPublisher;
  const deadlines = {
    synchronize,
    assertPresentationDeadline: jest.fn(),
  } as unknown as GameplayDeadlineSynchronizer;

  const unitOfWork: GameplayTransactionUnitOfWork = {
    execute: async (work) => {
      const context = {
        findSession: async () => session,
        findRuntime: async () => runtime,
        saveSession: jest.fn(async () => undefined),
        saveRuntime: jest.fn(async () => undefined),
      } satisfies GameplayTransactionContext;
      return work(context);
    },
  };

  const useCase = new PresentationReady(
    executor,
    unitOfWork,
    clock,
    observers,
    publisher,
    deadlines,
  );

  return {
    useCase,
    session,
    runtime,
    snapshot,
    notifyRuntimeMutated,
    publishEvent,
    synchronize,
    setNow: (date) => {
      now = date;
    },
  };
}

function ack(
  h: Harness,
  actor: LiveSessionActor,
  connectionId: string,
  commandId: string,
) {
  return h.useCase.execute({
    sessionId: SESSION_ID,
    actor,
    commandId,
    expectedRuntimeRevision: h.runtime.revision,
    expectedSessionRevision: h.session.revision,
    connectionId,
  });
}

describe('PresentationReady (RYO multi-surface)', () => {
  it('rejects internal timeout requests without a deadline identity', async () => {
    const h = makeHarness();
    await expect(
      h.useCase.executeDeadline(
        {
          sessionId: SESSION_ID,
          actor: CONTROLLER_ACTOR,
          commandId: 'missing-key',
          expectedRuntimeRevision: h.runtime.revision,
          expectedSessionRevision: h.session.revision,
          forcePresentationActivation: true,
        },
        undefined as never,
      ),
    ).rejects.toBeInstanceOf(LiveSessionForbiddenError);
  });

  it('rejects a controller timeout outcome through the ordinary path', async () => {
    const h = makeHarness();
    await expect(
      h.useCase.execute({
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'forged-timeout',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        presentationOutcome: 'readiness-timeout',
      }),
    ).rejects.toBeInstanceOf(LiveSessionForbiddenError);
    expect(h.runtime.presentationFailure()).toBeUndefined();
  });

  it('rejects a forged forced activation through the public command path', async () => {
    const h = makeHarness();
    await expect(
      h.useCase.execute({
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'forged',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        forcePresentationActivation: true,
      }),
    ).rejects.toBeInstanceOf(LiveSessionForbiddenError);
  });

  it('activates an initial barrier through the validated internal path', async () => {
    const h = makeHarness();
    h.setNow(new Date(LAUNCH.getTime() + 60_000));
    await h.useCase.executeDeadline(
      {
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'deadline',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        forcePresentationActivation: true,
      },
      'test-deadline',
    );
    expect(h.runtime.serialize().presentationActivatedAt).toBeDefined();
  });

  describe('surface identity and security enforcement', () => {
    it('maps the controller to the shared surface', async () => {
      const h = makeHarness();
      await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared');

      const ready = h.runtime.serialize().presentationReady!;
      expect(ready).toEqual([
        { capability: 'shared', connectionId: CONN_SHARED },
      ]);
      expect(h.runtime.serialize().presentationActivatedAt).toBeUndefined();
      expect(h.runtime.serialize().activeRound!.interaction!.status).toBe(
        'prepared',
      );
    });

    it('maps the assigned answerer and decider to the participant surfaces', async () => {
      const h = makeHarness();
      await ack(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-answerer');
      await ack(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-decider');
      const ready = h.runtime
        .serialize()
        .presentationReady!.map((entry) => entry.capability);
      expect(ready).toEqual(['answering', 'decision']);
    });

    it('refuses an unassigned team-player (not the current answerer or decider)', async () => {
      const h = makeHarness();
      await expect(
        ack(h, teamPlayerActor('p-other'), 'conn-other', 'cmd-other'),
      ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
      expect(h.runtime.serialize().presentationReady ?? []).toHaveLength(0);
    });

    it('refuses an observer-role participant', async () => {
      const h = makeHarness();
      await expect(
        ack(
          h,
          teamPlayerActor(DECIDER_ID, 'observer'),
          CONN_DECISION,
          'cmd-decider',
        ),
      ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
    });

    it('refuses a multi-surface acknowledgement that is not over a socket connection', async () => {
      const h = makeHarness();
      await expect(
        h.useCase.execute({
          sessionId: SESSION_ID,
          actor: CONTROLLER_ACTOR,
          commandId: 'cmd-nosocket',
          expectedRuntimeRevision: h.runtime.revision,
          expectedSessionRevision: h.session.revision,
        }),
      ).rejects.toMatchObject({
        code: 'PRESENTATION_SURFACE_INVALID',
        message: expect.stringContaining('socket connection'),
      });
    });

    it('refuses a participant actor claiming another session', async () => {
      const h = makeHarness();
      await expect(
        h.useCase.execute({
          sessionId: SESSION_ID,
          actor: {
            kind: 'participant',
            actorId: 'actor-of-answerer',
            sessionId: 'session-other',
            participantId: ANSWERER_ID,
            role: 'team-player',
            credentialVersion: 1,
          },
          commandId: 'cmd-foreign',
          expectedRuntimeRevision: h.runtime.revision,
          expectedSessionRevision: h.session.revision,
          connectionId: 'conn-foreign',
        }),
      ).rejects.toBeInstanceOf(LiveSessionForbiddenError);
    });

    it('re-checks the binding against committed state after a reassignment', async () => {
      const h = makeHarness();
      await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared');
      await ack(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-answer');

      const reassigned = openedAssignments('p-decider-2', TEAM_B);
      h.runtime.applyModeState({
        commandId: 'cmd-reassign',
        actorId: 'system',
        runtimeState: ryoRuntimeState(reassigned),
        roundState: h.runtime.serialize().activeRound!.modeState,
        eventType: 'decision-reassigned',
        eventPayload: {},
        now: LAUNCH,
        sessionRevision: h.session.revision,
      });

      // The displaced decider can no longer acknowledge the decision surface.
      await expect(
        ack(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-decider-stale'),
      ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });

      // The replacement decider closes the barrier and activates.
      await ack(
        h,
        teamPlayerActor('p-decider-2'),
        'conn-decider-2',
        'cmd-decider-new',
      );
      expect(h.runtime.serialize().presentationActivatedAt).toBeDefined();
    });

    it('enforces the stale-revision CAS guard without committing anything', async () => {
      const h = makeHarness();
      await expect(
        h.useCase.execute({
          sessionId: SESSION_ID,
          actor: CONTROLLER_ACTOR,
          commandId: 'cmd-stale',
          expectedRuntimeRevision: h.runtime.revision - 1,
          expectedSessionRevision: h.session.revision,
          connectionId: CONN_SHARED,
        }),
      ).rejects.toBeInstanceOf(StaleGameplayRuntimeRevisionError);
      expect(h.runtime.serialize().presentationReady ?? []).toHaveLength(0);
    });

    it('enforces the session CAS guard', async () => {
      const h = makeHarness();
      await expect(
        h.useCase.execute({
          sessionId: SESSION_ID,
          actor: CONTROLLER_ACTOR,
          commandId: 'cmd-stale-session',
          expectedRuntimeRevision: h.runtime.revision,
          expectedSessionRevision: h.session.revision - 1,
          connectionId: CONN_SHARED,
        }),
      ).rejects.toBeInstanceOf(StaleLiveSessionRevisionError);
    });

    it('treats a duplicate command id as a safe no-op that still returns a snapshot', async () => {
      const h = makeHarness();
      await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared');
      const revisionBefore = h.runtime.revision;
      const publishCountAfterFirst = h.publishEvent.mock.calls.length;
      const notifyCountAfterFirst = h.notifyRuntimeMutated.mock.calls.length;

      await h.useCase.execute({
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'cmd-shared',
        expectedRuntimeRevision: revisionBefore,
        expectedSessionRevision: h.session.revision,
        connectionId: CONN_SHARED,
      });

      expect(h.runtime.revision).toBe(revisionBefore);
      expect(h.runtime.serialize().presentationReady ?? []).toHaveLength(1);
      expect(h.notifyRuntimeMutated).toHaveBeenCalledTimes(
        notifyCountAfterFirst,
      );
      expect(h.publishEvent).toHaveBeenCalledTimes(publishCountAfterFirst);
    });
  });

  describe('the withhold-until-final-ack barrier', () => {
    it('does not activate on a cold start that outlives the old window', async () => {
      const h = makeHarness();
      await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared');
      await ack(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-answer');

      // The decider's phone is a cold start that would have missed a
      // launch-anchored 25-second window entirely.
      h.setNow(new Date(LAUNCH.getTime() + 60_000));
      const withheld = h.runtime.serialize();
      expect(withheld.presentationActivatedAt).toBeUndefined();
      expect(withheld.activeRound!.interaction!.status).toBe('prepared');
      expect(
        withheld.activeRound!.interaction!.prompt.deadlineAt,
      ).toBeUndefined();

      // The final ack activates and anchors the FULL window to that late moment.
      const late = new Date(LAUNCH.getTime() + 60_000);
      await h.useCase.execute({
        sessionId: SESSION_ID,
        actor: DECIDER_ACTOR,
        commandId: 'cmd-decider',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        connectionId: CONN_DECISION,
      });
      const activated = h.runtime.serialize();
      expect(activated.presentationActivatedAt).toBe(late.toISOString());
      const opened = activated.activeRound!.interaction!;
      expect(opened.status).toBe('open');
      expect(new Date(opened.prompt.deadlineAt!).getTime()).toBe(
        late.getTime() +
          RYO_COUNT_LEAD_MS +
          RYO_COUNTDOWN_MS +
          RYO_TIMER_SECONDS * 1000,
      );
    });

    it('changes and announces nothing for an acknowledgement already given', async () => {
      const h = makeHarness();
      await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared');
      await ack(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-answerer');
      const { revision } = h.runtime;
      h.publishEvent.mockClear();
      h.notifyRuntimeMutated.mockClear();

      await expect(
        ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared-again'),
      ).resolves.toBeDefined();

      expect(h.runtime.revision).toBe(revision);
      expect(h.publishEvent).not.toHaveBeenCalled();
      expect(h.notifyRuntimeMutated).not.toHaveBeenCalled();
    });

    it('activates exactly once when the final surface acknowledges', async () => {
      const h = makeHarness();
      await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-shared');
      await ack(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-answer');
      const activateAt = new Date(LAUNCH.getTime() + 25_000);
      h.setNow(activateAt);

      await ack(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-decider');

      const after = h.runtime.serialize();
      expect(after.presentationActivatedAt).toBe(activateAt.toISOString());
      expect(after.presentationReady).toEqual([]);
      expect(after.activeRound!.interaction!.status).toBe('open');
      // RYO activation carries no session effects, so only the runtime commits.
      expect(h.notifyRuntimeMutated).toHaveBeenCalledTimes(3);
      expect(h.publishEvent).toHaveBeenCalledTimes(3);
      expect(h.publishEvent).toHaveBeenLastCalledWith(
        SESSION_ID,
        'live-session:presentation-activated',
        expect.objectContaining({ runtimeRevision: after.revision }),
      );
      // Snapshot is produced for the acking actor on every ack.
      expect(h.snapshot).toHaveBeenCalledTimes(3);
      const [sessionArg, runtimeArg, actorArg, nowArg] =
        h.snapshot.mock.calls[h.snapshot.mock.calls.length - 1];
      expect(actorArg).toEqual(DECIDER_ACTOR);
      expect(nowArg).toBe(activateAt);
      expect(sessionArg).toBe(h.session);
      expect(runtimeArg).toBe(h.runtime);
    });
  });
});

/**
 * A2 recurring fair-start: once the runtime has PREPARED a recurring presentation
 * (A1's `currentPresentation` checkpoint), every acknowledgement is scoped to that
 * server-issued generation. The same multi-surface barrier, identity, CAS, and
 * disconnect model apply — held on the recurring checkpoint — and the final ack
 * activates that exact generation once, never touching the immutable INITIAL
 * activation. Reuses the RYO harness above; fake unit of work, controlled clock.
 */
describe('PresentationReady (recurring generation)', () => {
  const T_PREP = new Date(LAUNCH.getTime() + 60_000);
  const T_ACT = new Date(LAUNCH.getTime() + 90_000);

  async function preparedHarness(): Promise<{
    h: Harness;
    generation: number;
  }> {
    const h = makeHarness();
    // Close the INITIAL barrier so the runtime is initial fair-start activated.
    await ack(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-init-shared');
    await ack(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-init-answer');
    await ack(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-init-decide');
    expect(h.runtime.serialize().presentationActivatedAt).toBeDefined();
    const generation = h.runtime.prepareNextPresentation(
      'cmd-prepare-recurring',
      CONTROLLER,
      T_PREP,
    );
    return { h, generation };
  }

  function recurAck(
    h: Harness,
    actor: LiveSessionActor,
    connectionId: string | undefined,
    commandId: string,
    generation: number | undefined,
  ) {
    h.setNow(T_ACT);
    return h.useCase.execute({
      sessionId: SESSION_ID,
      actor,
      commandId,
      expectedRuntimeRevision: h.runtime.revision,
      expectedSessionRevision: h.session.revision,
      connectionId,
      presentationGeneration: generation,
    });
  }

  async function recurBarrier(h: Harness, generation: number) {
    await recurAck(
      h,
      CONTROLLER_ACTOR,
      CONN_SHARED,
      'cmd-r-shared',
      generation,
    );
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-r-answer', generation);
    await recurAck(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-r-decide', generation);
  }

  const currentPresentation = (h: Harness) =>
    h.runtime.serialize().currentPresentation!;

  // ── GENERATION ────────────────────────────────────────────────────────────
  it('accepts an acknowledgement for the current generation', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-r1', generation);
    expect(currentPresentation(h).readiness).toEqual([
      { capability: 'shared', connectionId: CONN_SHARED },
    ]);
    expect(currentPresentation(h).status).toBe('prepared');
  });

  // ── BOUNDED FAILURE PATH ──────────────────────────────────────────────────
  //
  // A barrier with no bound is a frozen challenge. The scheduler arms a
  // deadline against a prepared generation and, when it expires, activates that
  // generation on the server's own authority through this very use case. These
  // prove the forced path is a *narrow* escape hatch: it skips the surface
  // capability check and nothing else.
  it('force-activates a generation whose surfaces never acknowledged', async () => {
    const { h, generation } = await preparedHarness();
    h.setNow(T_ACT);
    await h.useCase.executeDeadline(
      {
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'cmd-forced',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        presentationGeneration: generation,
        forcePresentationActivation: true,
      },
      'test-deadline',
    );
    expect(currentPresentation(h).status).toBe('activated');
    expect(currentPresentation(h).activatedAt).toBe(T_ACT.toISOString());
  });

  it('force-activation needs no connection id and records no readiness', async () => {
    const { h, generation } = await preparedHarness();
    h.setNow(T_ACT);
    // A real multi-surface acknowledgement without a connection is refused —
    // this one is not, because there is no surface to bind. It must also not
    // invent provenance for surfaces that never acknowledged anything.
    await h.useCase.executeDeadline(
      {
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'cmd-forced-noconn',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        presentationGeneration: generation,
        forcePresentationActivation: true,
      },
      'test-deadline',
    );
    expect(currentPresentation(h).readiness).toEqual([]);
  });

  it('force-activation still refuses a stale generation', async () => {
    const { h, generation } = await preparedHarness();
    h.setNow(T_ACT);
    await expect(
      h.useCase.executeDeadline(
        {
          sessionId: SESSION_ID,
          actor: CONTROLLER_ACTOR,
          commandId: 'cmd-forced-stale',
          expectedRuntimeRevision: h.runtime.revision,
          expectedSessionRevision: h.session.revision,
          presentationGeneration: generation - 1,
          forcePresentationActivation: true,
        },
        'test-deadline',
      ),
    ).rejects.toMatchObject({ code: 'STALE_PRESENTATION_GENERATION' });
    expect(currentPresentation(h).status).toBe('prepared');
  });

  it('a late real acknowledgement after a forced activation is a safe no-op', async () => {
    const { h, generation } = await preparedHarness();
    h.setNow(T_ACT);
    await h.useCase.executeDeadline(
      {
        sessionId: SESSION_ID,
        actor: CONTROLLER_ACTOR,
        commandId: 'cmd-forced-first',
        expectedRuntimeRevision: h.runtime.revision,
        expectedSessionRevision: h.session.revision,
        presentationGeneration: generation,
        forcePresentationActivation: true,
      },
      'test-deadline',
    );
    const activatedAt = currentPresentation(h).activatedAt;
    // The shared screen finally finishes buffering and acks. The window must
    // not be re-anchored under a room that is already playing.
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-late', generation);
    expect(currentPresentation(h).activatedAt).toBe(activatedAt);
  });

  // ── FAILURE OUTCOMES (M3.1) ───────────────────────────────────────────────
  //
  // A barrier has three outcomes, not two. Before this, "cannot present"
  // collapsed into "ready": a clip that 404'd released the barrier exactly like
  // one that had loaded, and the question started its blind window in silence.
  const report = (
    h: Harness,
    outcome:
      'media-unavailable' | 'autoplay-blocked' | 'readiness-timeout' | 'retry',
    actor: LiveSessionActor,
    commandId: string,
    generation?: number,
  ) => {
    h.setNow(T_ACT);
    const command = {
      sessionId: SESSION_ID,
      actor,
      commandId,
      expectedRuntimeRevision: h.runtime.revision,
      expectedSessionRevision: h.session.revision,
      connectionId: CONN_SHARED,
      ...(generation !== undefined
        ? { presentationGeneration: generation }
        : {}),
      presentationOutcome: outcome,
    };
    return outcome === 'readiness-timeout'
      ? h.useCase.executeDeadline(command, 'test-deadline')
      : h.useCase.execute(command);
  };

  it('records a media failure without activating', async () => {
    const { h, generation } = await preparedHarness();
    await report(
      h,
      'media-unavailable',
      CONTROLLER_ACTOR,
      'cmd-fail',
      generation,
    );
    // The clock is only ever started by an activation, so refusing to activate
    // IS the mechanism that keeps an unplayable question from burning its
    // window. Nothing here is advisory.
    expect(currentPresentation(h).status).toBe('prepared');
    expect(h.runtime.presentationFailure()).toMatchObject({
      reason: 'media-unavailable',
      capability: 'shared',
      generation,
    });
  });

  it('records an autoplay block as its own reason, not as a media failure', async () => {
    const { h, generation } = await preparedHarness();
    await report(
      h,
      'autoplay-blocked',
      CONTROLLER_ACTOR,
      'cmd-block',
      generation,
    );
    // The host's fix differs: the clip is fine and the browser wants a gesture.
    expect(h.runtime.presentationFailure()?.reason).toBe('autoplay-blocked');
    expect(currentPresentation(h).status).toBe('prepared');
  });

  it('refuses a failure report from a phone — only the shared screen plays it', async () => {
    const { h, generation } = await preparedHarness();
    await expect(
      report(h, 'media-unavailable', ANSWERER_ACTOR, 'cmd-phone', generation),
    ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
    expect(h.runtime.presentationFailure()).toBeUndefined();
  });

  it('leaves readiness already recorded by other surfaces alone', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-a', generation);
    await report(h, 'media-unavailable', CONTROLLER_ACTOR, 'cmd-f', generation);
    // The two phones really are ready. A retry should not make them say so again.
    expect(
      currentPresentation(h).readiness.map((entry) => entry.capability),
    ).toContain('answering');
  });

  it('is idempotent for a repeated identical failure report', async () => {
    const { h, generation } = await preparedHarness();
    await report(
      h,
      'media-unavailable',
      CONTROLLER_ACTOR,
      'cmd-f1',
      generation,
    );
    const revision = h.runtime.revision;
    await report(
      h,
      'media-unavailable',
      CONTROLLER_ACTOR,
      'cmd-f2',
      generation,
    );
    expect(h.runtime.revision).toBe(revision);
  });

  it('lets a later readiness clear a standing failure and activate', async () => {
    const { h, generation } = await preparedHarness();
    await report(h, 'media-unavailable', CONTROLLER_ACTOR, 'cmd-f', generation);
    await recurBarrier(h, generation);
    // The surface recovered on its own. The room must not be left staring at a
    // stale error for a barrier that is now satisfiable.
    expect(h.runtime.presentationFailure()).toBeUndefined();
    expect(currentPresentation(h).status).toBe('activated');
  });

  it('lets the host retry, which opens a FRESH generation', async () => {
    const { h, generation } = await preparedHarness();
    await report(h, 'media-unavailable', CONTROLLER_ACTOR, 'cmd-f', generation);
    await report(h, 'retry', CONTROLLER_ACTOR, 'cmd-retry', generation);
    expect(h.runtime.presentationFailure()).toBeUndefined();
    // Readiness recorded against the generation that failed must not satisfy
    // the retry on its own — the surfaces have to say so again.
    expect(currentPresentation(h).generation).toBe(generation + 1);
    expect(currentPresentation(h).readiness).toEqual([]);
    expect(currentPresentation(h).status).toBe('prepared');
  });

  it('refuses a retry from a player — recovery belongs to the host', async () => {
    const { h, generation } = await preparedHarness();
    await report(h, 'media-unavailable', CONTROLLER_ACTOR, 'cmd-f', generation);
    await expect(
      report(h, 'retry', ANSWERER_ACTOR, 'cmd-retry-player', generation),
    ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
    expect(h.runtime.presentationFailure()).toBeDefined();
  });

  it('ignores a failure reported after the generation already activated', async () => {
    const { h, generation } = await preparedHarness();
    await recurBarrier(h, generation);
    expect(currentPresentation(h).status).toBe('activated');
    const activatedAt = currentPresentation(h).activatedAt;
    await report(
      h,
      'media-unavailable',
      CONTROLLER_ACTOR,
      'cmd-late',
      generation,
    );
    // The room is already playing. A late failure report is noise, not a reason
    // to stop a question whose clock is running.
    expect(currentPresentation(h).status).toBe('activated');
    expect(currentPresentation(h).activatedAt).toBe(activatedAt);
    expect(h.runtime.presentationFailure()).toBeUndefined();
  });

  it('a forced activation still wins a failure reported for an older generation', async () => {
    const { h, generation } = await preparedHarness();
    await report(h, 'media-unavailable', CONTROLLER_ACTOR, 'cmd-f', generation);
    await report(h, 'retry', CONTROLLER_ACTOR, 'cmd-retry', generation);
    const next = currentPresentation(h).generation;
    await expect(
      report(h, 'media-unavailable', CONTROLLER_ACTOR, 'cmd-stale', generation),
    ).rejects.toMatchObject({ code: 'STALE_PRESENTATION_GENERATION' });
    expect(currentPresentation(h).generation).toBe(next);
  });

  it('a timeout and a readiness landing together cannot both commit', async () => {
    // The race §7 names. Both paths go through the same transaction and the
    // same revision CAS, so whichever commits second is reading a revision that
    // no longer exists — there is no window in which the clock both starts and
    // does not.
    const { h, generation } = await preparedHarness();
    const revision = h.runtime.revision;
    h.setNow(T_ACT);
    const stale = {
      sessionId: SESSION_ID,
      actor: CONTROLLER_ACTOR,
      expectedRuntimeRevision: revision,
      expectedSessionRevision: h.session.revision,
      presentationGeneration: generation,
    };
    // The server's timeout lands first and records the failure.
    await h.useCase.executeDeadline(
      {
        ...stale,
        commandId: 'cmd-timeout',
        connectionId: CONN_SHARED,
        presentationOutcome: 'readiness-timeout',
      },
      'test-deadline',
    );
    expect(h.runtime.presentationFailure()?.reason).toBe('readiness-timeout');
    // The shared screen's acknowledgement, in flight at the same instant, was
    // built against the revision the timeout has now consumed.
    await expect(
      h.useCase.execute({
        ...stale,
        commandId: 'cmd-ready',
        connectionId: CONN_SHARED,
      }),
    ).rejects.toBeDefined();
    expect(currentPresentation(h).status).toBe('prepared');
  });

  it('the screen recovers by acknowledging again at the current revision', async () => {
    // And the loser of that race is not stranded: its next attempt reads the
    // committed state, clears the stale failure and closes the barrier.
    const { h, generation } = await preparedHarness();
    await report(h, 'readiness-timeout', CONTROLLER_ACTOR, 'cmd-t', generation);
    await recurBarrier(h, generation);
    expect(h.runtime.presentationFailure()).toBeUndefined();
    expect(currentPresentation(h).status).toBe('activated');
  });

  it('an aborted challenge refuses a late failure report as firmly as a late readiness', async () => {
    // §7's abort-while-waiting case. A runtime that is gone cannot be failed
    // any more than it can be activated — both are writes to a challenge that
    // no longer exists.
    const { h, generation } = await preparedHarness();
    h.runtime.cancel('cmd-abort', CONTROLLER, T_ACT);
    await expect(
      report(
        h,
        'media-unavailable',
        CONTROLLER_ACTOR,
        'cmd-late-fail',
        generation,
      ),
    ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
  });

  it('rejects a stale generation', async () => {
    const { h, generation } = await preparedHarness();
    await expect(
      recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-stale', generation - 1),
    ).rejects.toMatchObject({ code: 'STALE_PRESENTATION_GENERATION' });
  });

  it('rejects a future generation', async () => {
    const { h, generation } = await preparedHarness();
    await expect(
      recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-future', generation + 1),
    ).rejects.toMatchObject({ code: 'STALE_PRESENTATION_GENERATION' });
  });

  it('requires a generation once a recurring presentation exists', async () => {
    const { h } = await preparedHarness();
    await expect(
      recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-nogen', undefined),
    ).rejects.toMatchObject({ code: 'PRESENTATION_GENERATION_REQUIRED' });
  });

  it('does not carry prior-generation readiness into a new generation', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-g1', generation);
    const next = h.runtime.prepareNextPresentation(
      'cmd-prep-2',
      CONTROLLER,
      T_ACT,
    );
    expect(next).toBe(generation + 1);
    expect(currentPresentation(h).readiness).toEqual([]);
    // The prior-generation acknowledgement can no longer satisfy the new one.
    await expect(
      recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-g1-again', generation),
    ).rejects.toMatchObject({ code: 'STALE_PRESENTATION_GENERATION' });
  });

  // ── BARRIER ───────────────────────────────────────────────────────────────
  it('holds prepared while readiness is partial', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-p1', generation);
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-p2', generation);
    expect(currentPresentation(h).status).toBe('prepared');
    expect(currentPresentation(h).activatedAt).toBeUndefined();
    expect(currentPresentation(h).readiness).toHaveLength(2);
  });

  it('activates the current generation only on the final surface', async () => {
    const { h, generation } = await preparedHarness();
    await recurBarrier(h, generation);
    expect(currentPresentation(h).status).toBe('activated');
    expect(currentPresentation(h).activatedAt).toBe(T_ACT.toISOString());
    expect(currentPresentation(h).readiness).toEqual([]);
  });

  // ── ATOMICITY / IDEMPOTENCY ───────────────────────────────────────────────
  it('activates a generation exactly once; a later ack is a safe no-op', async () => {
    const { h, generation } = await preparedHarness();
    await recurBarrier(h, generation);
    const revisionAfter = h.runtime.revision;
    const activatedAt = currentPresentation(h).activatedAt;
    const snap = await recurAck(
      h,
      CONTROLLER_ACTOR,
      CONN_SHARED,
      'cmd-late',
      generation,
    );
    expect(snap).toBeDefined();
    expect(h.runtime.revision).toBe(revisionAfter);
    expect(currentPresentation(h).activatedAt).toBe(activatedAt);
  });

  it('is idempotent for a duplicate surface acknowledgement', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-d1', generation);
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-d2', generation);
    expect(currentPresentation(h).readiness).toEqual([
      { capability: 'shared', connectionId: CONN_SHARED },
    ]);
  });

  it('a final ack that lost the CAS race cannot double-activate', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-c1', generation);
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-c2', generation);
    // Two concurrent "final" deciders carrying the same pre-activation revision:
    // the first activates, the second is stale and refused — one activation only.
    const staleRevision = h.runtime.revision;
    await recurAck(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-c3', generation);
    expect(currentPresentation(h).status).toBe('activated');
    await expect(
      h.useCase.execute({
        sessionId: SESSION_ID,
        actor: DECIDER_ACTOR,
        commandId: 'cmd-c3-retry',
        expectedRuntimeRevision: staleRevision,
        expectedSessionRevision: h.session.revision,
        connectionId: CONN_DECISION,
        presentationGeneration: generation,
      }),
    ).rejects.toBeInstanceOf(StaleGameplayRuntimeRevisionError);
  });

  // ── REQUIREMENT VALIDITY ──────────────────────────────────────────────────
  it('rederives required surfaces so a displaced surface no longer satisfies', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-rr1', generation);
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-rr2', generation);
    const reassigned = openedAssignments('p-decider-2', TEAM_B);
    h.runtime.applyModeState({
      commandId: 'cmd-reassign',
      actorId: 'system',
      runtimeState: ryoRuntimeState(reassigned),
      roundState: h.runtime.serialize().activeRound!.modeState,
      eventType: 'decision-reassigned',
      eventPayload: {},
      now: T_ACT,
      sessionRevision: h.session.revision,
    });
    await expect(
      recurAck(
        h,
        DECIDER_ACTOR,
        CONN_DECISION,
        'cmd-stale-decider',
        generation,
      ),
    ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
    await recurAck(
      h,
      teamPlayerActor('p-decider-2'),
      'conn-decider-2',
      'cmd-new-decider',
      generation,
    );
    expect(currentPresentation(h).status).toBe('activated');
  });

  // ── CONNECTION ────────────────────────────────────────────────────────────
  it('withdraws a disconnected surface readiness before activation', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-w1', generation);
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-w2', generation);
    h.runtime.withdrawCurrentPresentationReadiness(CONN_SHARED);
    expect(
      currentPresentation(h).readiness.map((entry) => entry.capability),
    ).toEqual(['answering']);
    // The barrier no longer closes on the decider alone.
    await recurAck(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-w3', generation);
    expect(currentPresentation(h).status).toBe('prepared');
  });

  it('requires a fresh acknowledgement from a reconnecting surface', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-re1', generation);
    h.runtime.withdrawCurrentPresentationReadiness(CONN_SHARED);
    await recurAck(h, ANSWERER_ACTOR, CONN_ANSWER, 'cmd-re2', generation);
    await recurAck(h, DECIDER_ACTOR, CONN_DECISION, 'cmd-re3', generation);
    expect(currentPresentation(h).status).toBe('prepared');
    // The reconnecting shared surface acks again over a NEW connection id.
    await recurAck(h, CONTROLLER_ACTOR, 'conn-shared-2', 'cmd-re4', generation);
    expect(currentPresentation(h).status).toBe('activated');
  });

  it('a disconnect after activation does not revert the presentation', async () => {
    const { h, generation } = await preparedHarness();
    const initialActivatedAt = h.runtime.serialize().presentationActivatedAt;
    await recurBarrier(h, generation);
    const activatedAt = currentPresentation(h).activatedAt;
    h.runtime.withdrawCurrentPresentationReadiness(CONN_SHARED);
    expect(currentPresentation(h).status).toBe('activated');
    expect(currentPresentation(h).activatedAt).toBe(activatedAt);
    expect(h.runtime.serialize().presentationActivatedAt).toBe(
      initialActivatedAt,
    );
  });

  // ── RECONNECT DURING A LIVE GENERATION (Odd Piece V2, Phase C.2) ──────────
  //
  // A surface that reconnects while the recurring generation is already live
  // projects a generation-less reconnect surface. Its acknowledgement belongs to
  // the active-surface bookkeeping; refusing it as a missing generation left a
  // reconnected phone unable to rejoin the puzzle. Before activation the
  // generation is still required (see "requires a generation once a recurring
  // presentation exists").
  it('accepts a generation-less reconnect acknowledgement from a participant once active', async () => {
    const { h, generation } = await preparedHarness();
    await recurBarrier(h, generation);
    const activatedAt = currentPresentation(h).activatedAt;
    h.runtime.withdrawCurrentPresentationReadiness(CONN_ANSWER);

    await expect(
      recurAck(
        h,
        ANSWERER_ACTOR,
        'conn-answer-2',
        'cmd-reconnect-answer',
        undefined,
      ),
    ).resolves.toBeDefined();

    expect(currentPresentation(h).status).toBe('activated');
    expect(currentPresentation(h).generation).toBe(generation);
    expect(currentPresentation(h).activatedAt).toBe(activatedAt);
  });

  it('accepts a generation-less reconnect acknowledgement from the shared screen once active', async () => {
    const { h, generation } = await preparedHarness();
    const initialActivatedAt = h.runtime.serialize().presentationActivatedAt;
    await recurBarrier(h, generation);
    const activatedAt = currentPresentation(h).activatedAt;
    h.runtime.withdrawCurrentPresentationReadiness(CONN_SHARED);

    await expect(
      recurAck(
        h,
        CONTROLLER_ACTOR,
        'conn-shared-2',
        'cmd-reconnect-shared',
        undefined,
      ),
    ).resolves.toBeDefined();

    expect(currentPresentation(h).status).toBe('activated');
    expect(currentPresentation(h).activatedAt).toBe(activatedAt);
    expect(h.runtime.serialize().presentationActivatedAt).toBe(
      initialActivatedAt,
    );
  });

  // ── ABORT / CAS ───────────────────────────────────────────────────────────
  it('refuses to activate a terminal runtime (post-abort)', async () => {
    const { h, generation } = await preparedHarness();
    h.runtime.cancel('cmd-abort', CONTROLLER, T_ACT);
    await expect(
      recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-after-abort', generation),
    ).rejects.toMatchObject({ code: 'PRESENTATION_SURFACE_INVALID' });
  });

  it('never overwrites the initial fair-start activation timestamp', async () => {
    const { h, generation } = await preparedHarness();
    const initial = h.runtime.serialize().presentationActivatedAt;
    await recurBarrier(h, generation);
    expect(h.runtime.serialize().presentationActivatedAt).toBe(initial);
    expect(currentPresentation(h).activatedAt).not.toBe(initial);
  });

  // ── RESTORE ───────────────────────────────────────────────────────────────
  it('restores a prepared generation', async () => {
    const { h, generation } = await preparedHarness();
    const restored = GameplayRuntime.restore(
      h.runtime.serialize(),
      RYO_GAMEPLAY_PLUGIN,
    );
    expect(restored.currentPresentationCheckpoint()).toEqual({
      generation,
      status: 'prepared',
    });
  });

  it('restores partial recurring readiness', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-rp', generation);
    const restored = GameplayRuntime.restore(
      h.runtime.serialize(),
      RYO_GAMEPLAY_PLUGIN,
    );
    expect(restored.serialize().currentPresentation!.readiness).toEqual([
      { capability: 'shared', connectionId: CONN_SHARED },
    ]);
    expect(restored.areAllRequiredSurfacesReadyForCurrentPresentation()).toBe(
      false,
    );
  });

  it('restores an activated generation without restamping', async () => {
    const { h, generation } = await preparedHarness();
    await recurBarrier(h, generation);
    const activatedAt = currentPresentation(h).activatedAt;
    const restored = GameplayRuntime.restore(
      h.runtime.serialize(),
      RYO_GAMEPLAY_PLUGIN,
    );
    expect(restored.currentPresentationCheckpoint()).toEqual({
      generation,
      status: 'activated',
    });
    expect(restored.serialize().currentPresentation!.activatedAt).toBe(
      activatedAt,
    );
  });

  // ── PROJECTION ────────────────────────────────────────────────────────────
  const mapper = () =>
    new GameplayRuntimeSnapshotMapper(
      new GameplayModeRegistry(),
      new GameplayAuthorization(),
    );

  it('projects awaitingPresentation and a safe generation while prepared', async () => {
    const { h, generation } = await preparedHarness();
    const snap = mapper().toSnapshot(
      h.runtime,
      h.session,
      CONTROLLER_ACTOR,
      T_PREP,
    );
    expect(
      (snap.modeState as { awaitingPresentation?: boolean })
        .awaitingPresentation,
    ).toBe(true);
    expect(
      (snap.presentationSurface as { generation?: number }).generation,
    ).toBe(generation);
    expect(
      (snap.presentationSurface as { capability?: string }).capability,
    ).toBe('shared');
  });

  it('hides playable content and readiness/connection detail while prepared', async () => {
    const { h, generation } = await preparedHarness();
    await recurAck(h, CONTROLLER_ACTOR, CONN_SHARED, 'cmd-proj', generation);
    const snap = mapper().toSnapshot(
      h.runtime,
      h.session,
      ANSWERER_ACTOR,
      T_PREP,
    );
    const json = JSON.stringify(snap);
    expect(json).not.toContain(CONN_SHARED);
    expect(json).not.toContain('readiness');
    expect(json).not.toContain('correctOptionId');
    // The answerer sees only its own safe surface capability.
    expect(
      (snap.presentationSurface as { capability?: string }).capability,
    ).toBe('answering');
  });

  it('resumes normal projection once the recurring presentation activates', async () => {
    const { h, generation } = await preparedHarness();
    await recurBarrier(h, generation);
    const snap = mapper().toSnapshot(
      h.runtime,
      h.session,
      CONTROLLER_ACTOR,
      T_ACT,
    );
    expect(
      (snap.modeState as { awaitingPresentation?: boolean })
        .awaitingPresentation,
    ).toBeUndefined();
  });
});

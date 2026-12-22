import {
  GameplayTransactionContext,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { GameplayInteractionUseCases } from './gameplay-interaction.use-cases';
import { SubmitGameplayCommand } from './submit-gameplay-command.use-case';
import { GameplayAuthorization } from './gameplay-authorization';
import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';
import { LiveGameSessionSnapshotMapper } from './live-game-session.snapshot';
import { LiveSessionClock } from './live-session-clock';
import { LiveSessionTransitionPublisher } from './live-session-transition.publisher';
import { GameplayObserverRegistry } from './gameplay-observer.registry';
import { LiveSessionActor } from './live-session-actor';
import { GameplayRuntime } from '../domain/gameplay-runtime';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../domain/live-game-session';
import { LiveGameModeRules } from '../domain/live-game-mode.registry';
import { TeamClock } from '../domain/team-clock';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import {
  parseTeamActionAssignments,
  reassignUnavailableActions,
  serializeTeamActionAssignments,
  TeamActionAssignmentState,
} from '../domain/team-action-assignment';
import {
  openRyoItemAssignments,
  RYO_ADVANCE_COMMAND,
  RYO_LOCK_READ_COMMAND,
  RYO_COUNT_LEAD_MS,
  RYO_COUNTDOWN_MS,
  RYO_GAMEPLAY_PLUGIN,
  RYO_MODE_KEY,
  RYO_REVEAL_HOLD_SECONDS,
  RYO_REVEAL_PHASE,
  RYO_TIMER_SECONDS,
  ryoAssignedParticipants,
} from '../domain/ryo-gameplay.plugin';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { RyoPayoffMatrixRule } from '../../scoring/application/ryo-payoff-matrix.rule';

/**
 * اقرأ خصمك played from the phones: the one-time count before the first
 * question, the twenty-second reveal hold, who may move the room on from
 * their phone, the per-item points the reveal reads, and that nothing a team
 * picked reaches the screen or the other team before the reveal.
 *
 * Real use cases, real plugin, real scoring; only persistence and publishing
 * are faked.
 */
const T0 = new Date('2026-01-01T00:00:00.000Z');
const SESSION_ID = 'session-1';
const CONTROLLER = 'actor-controller';
const TEAM_A = 'team-a';
const TEAM_B = 'team-b';
const A_CAPTAIN = 'p-a1';
const A_MATE = 'p-a2';
const B_ONE = 'p-b1';
const B_TWO = 'p-b2';

const RULES: LiveGameModeRules = {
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
const player = (participantId: string): LiveSessionActor => ({
  kind: 'participant',
  actorId: `actor-of-${participantId}`,
  sessionId: SESSION_ID,
  participantId,
  role: 'team-player',
  credentialVersion: 1,
});

const WRONG_OPTION = 'item-0-opt-pick-me-wrong';
const ITEM = (index: number) => ({
  id: `item-${index}`,
  itemIndex: index,
  prompt: { ar: `سؤال ${index + 1}` },
  answerMode: 'multiple_choice',
  correctOptionId: `item-${index}-opt-right`,
  options: [
    { id: `item-${index}-opt-right`, label: { ar: 'صح' } },
    {
      id: index === 0 ? WRONG_OPTION : `item-${index}-opt-wrong`,
      label: { ar: 'غلط' },
    },
  ],
});

function participantState(
  id: string,
  teamId: string,
  connected = true,
): LiveGameSessionState['participants'][number] {
  return {
    id,
    actorId: `actor-of-${id}`,
    displayName: id,
    normalizedDisplayName: id,
    role: 'team-player',
    teamId,
    reconnectTokenHash: `h-${id}`,
    ready: true,
    joinedAt: T0,
    connected,
    connectedDeviceCount: connected ? 1 : 0,
    lastSeenAt: T0,
    credentialVersion: 1,
  };
}

function sessionState(
  disconnected: readonly string[] = [],
): LiveGameSessionState {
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
        captainParticipantId: A_CAPTAIN,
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
        reconnectTokenHash: 'h-host',
        ready: true,
        joinedAt: T0,
        connected: true,
        connectedDeviceCount: 1,
        lastSeenAt: T0,
        credentialVersion: 1,
      },
      ...[
        [A_CAPTAIN, TEAM_A],
        [A_MATE, TEAM_A],
        [B_ONE, TEAM_B],
        [B_TWO, TEAM_B],
      ].map(([id, team]) =>
        participantState(id, team, !disconnected.includes(id)),
      ),
    ],
    activeTeamId: TEAM_A,
    currentRound: 1,
    turnHistory: [],
    processedCommandIds: [],
    createdAt: T0,
    lastTransitionAt: T0,
    expiresAt: new Date(T0.getTime() + 24 * 60 * 60 * 1000),
    revision: 5,
  };
}

const ALL_CONNECTED = [
  { participantId: A_CAPTAIN, teamId: TEAM_A, connected: true },
  { participantId: A_MATE, teamId: TEAM_A, connected: true },
  { participantId: B_ONE, teamId: TEAM_B, connected: true },
  { participantId: B_TWO, teamId: TEAM_B, connected: true },
];

function firstItemAssignments(): TeamActionAssignmentState {
  return openRyoItemAssignments({
    state: {
      rotations: [
        {
          teamId: TEAM_A,
          order: [A_CAPTAIN, A_MATE],
          cursor: 0,
          captainId: A_CAPTAIN,
        },
        { teamId: TEAM_B, order: [B_ONE, B_TWO], cursor: 0 },
      ],
      assignments: [],
      nextSequence: 1,
    },
    answeringTeamId: TEAM_A,
    opposingTeamId: TEAM_B,
    now: T0,
    participants: ALL_CONNECTED,
  }).state;
}

/** A runtime whose first item is held behind the barrier, as launch leaves it. */
function buildRuntime(): GameplayRuntime {
  const assignments = firstItemAssignments();
  const runtime = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: SESSION_ID,
    plugin: RYO_GAMEPLAY_PLUGIN,
    commandId: 'cmd-runtime-create',
    actorId: CONTROLLER,
    now: T0,
    expiresAt: new Date(T0.getTime() + 3_600_000),
    initialState: RYO_GAMEPLAY_PLUGIN.validateRuntimeState({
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
    }),
  });
  runtime.start('cmd-runtime-start', CONTROLLER, T0);
  const round = runtime.createRound(
    { commandId: 'cmd-round-create', actorId: CONTROLLER },
    T0,
  );
  runtime.startRound(round.id, 'cmd-round-start', CONTROLLER, T0);
  runtime.applyModeState({
    commandId: 'cmd-round-state',
    actorId: CONTROLLER,
    runtimeState: { ...runtime.serialize().runtimeState, phase: 'collecting' },
    roundState: {
      phase: 'collecting',
      itemIndex: 0,
      answeringTeamId: TEAM_A,
      opposingTeamId: TEAM_B,
      answererParticipantId: A_CAPTAIN,
      deciderParticipantId: B_ONE,
    },
    eventType: 'ryo-started',
    eventPayload: {},
    now: T0,
    sessionRevision: 5,
    activeTeamId: TEAM_A,
    activeParticipantId: A_CAPTAIN,
  });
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
      answererParticipantId: A_CAPTAIN,
      deciderParticipantId: B_ONE,
    },
    T0,
  );
  runtime.prepareInteraction(prompt, 'cmd-prepare', CONTROLLER, T0);
  return runtime;
}

function makeHarness() {
  let session = LiveGameSession.restore(sessionState(), RULES);
  const runtime = buildRuntime();
  let now = T0;
  const clock: LiveSessionClock = { now: () => now };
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
  const modes = new GameplayModeRegistry();
  const authorization = new GameplayAuthorization();
  const gameplaySnapshots = new GameplayRuntimeSnapshotMapper(
    modes,
    authorization,
  );
  const sessionSnapshots = {
    toSnapshot: () => ({ availableActions: [] }),
  } as unknown as LiveGameSessionSnapshotMapper;
  const publisher = {
    publishEvent: jest.fn(),
    publishSnapshot: jest.fn(),
    publish: jest.fn(),
  } as unknown as LiveSessionTransitionPublisher;
  const observers = {
    notifyRuntimeMutated: jest.fn(async () => undefined),
    enrichSnapshot: jest.fn(async (value: unknown) => value),
  } as unknown as GameplayObserverRegistry;
  const registry = new ScoringRuleRegistry();
  registry.bind(new RyoPayoffMatrixRule());
  const scoring = new ScoringService(registry);
  const interactions = new GameplayInteractionUseCases(
    unitOfWork,
    modes,
    authorization,
    clock,
    sessionSnapshots,
    gameplaySnapshots,
    observers,
    publisher,
    scoring,
  );
  const commands = new SubmitGameplayCommand(
    unitOfWork,
    modes,
    authorization,
    clock,
    sessionSnapshots,
    gameplaySnapshots,
    publisher,
    scoring,
    observers,
  );
  let sequence = 0;
  const h = {
    runtime,
    get session() {
      return session;
    },
    setSession(disconnected: readonly string[]) {
      session = LiveGameSession.restore(sessionState(disconnected), RULES);
    },
    setNow(date: Date) {
      now = date;
    },
    activate(at: Date) {
      now = at;
      runtime.activatePresentation('cmd-activate', CONTROLLER, at);
    },
    snapshot(actor: LiveSessionActor) {
      return gameplaySnapshots.toSnapshot(runtime, session, actor, now);
    },
    submit(actor: LiveSessionActor, payload: Record<string, string>) {
      const state = runtime.serialize();
      sequence += 1;
      return interactions.submit({
        sessionId: SESSION_ID,
        roundId: state.activeRound!.id,
        actor,
        commandId: `cmd-submit-${sequence}`,
        expectedSessionRevision: session.revision,
        expectedRuntimeRevision: runtime.revision,
        expectedInteractionRevision: state.activeRound!.interaction!.revision,
        payload,
      });
    },
    answer(actor: LiveSessionActor, optionId: string) {
      return h.submit(actor, {
        kind: 'answer',
        mode: 'multiple_choice',
        optionId,
      });
    },
    decide(actor: LiveSessionActor, decision: 'steal' | 'trust') {
      return h.submit(actor, { kind: 'decision', decision });
    },
    /** «ثابت»: ends the confrontation at once. */
    lock(actor: LiveSessionActor) {
      sequence += 1;
      return commands.execute({
        sessionId: SESSION_ID,
        actor,
        commandId: `cmd-lock-${sequence}`,
        expectedSessionRevision: session.revision,
        expectedRuntimeRevision: runtime.revision,
        commandType: RYO_LOCK_READ_COMMAND,
        payload: {},
      });
    },
    advance(actor: LiveSessionActor, expectedRuntimeRevision?: number) {
      sequence += 1;
      return commands.execute({
        sessionId: SESSION_ID,
        actor,
        commandId: `cmd-advance-${sequence}`,
        expectedSessionRevision: session.revision,
        expectedRuntimeRevision: expectedRuntimeRevision ?? runtime.revision,
        commandType: RYO_ADVANCE_COMMAND,
        payload: {},
      });
    },
  };
  return h;
}

const visibleAt = new Date(T0.getTime() + RYO_COUNT_LEAD_MS + RYO_COUNTDOWN_MS);

/** Item 0 resolved: team A answered wrong, team B read «إيه» and stood by it. */
async function resolvedFirstItem() {
  const h = makeHarness();
  h.activate(T0);
  h.setNow(new Date(visibleAt.getTime() + 5_000));
  await h.answer(player(A_CAPTAIN), WRONG_OPTION);
  await h.decide(player(B_ONE), 'steal');
  await h.lock(player(B_ONE));
  return h;
}

async function rejectionCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return String(
      (error as { code?: string }).code ?? (error as Error).constructor.name,
    );
  }
  return 'accepted';
}

describe('اقرأ خصمك played from the phones', () => {
  describe('the one-time count before the first question', () => {
    it('shows the first question after the count and starts its minute there', () => {
      const h = makeHarness();
      h.activate(T0);
      const prompt = h.runtime.serialize().activeRound!.interaction!.prompt;
      expect(prompt.visibleFrom!.getTime()).toBe(
        T0.getTime() + RYO_COUNT_LEAD_MS + RYO_COUNTDOWN_MS,
      );
      expect(prompt.deadlineAt!.getTime()).toBe(
        T0.getTime() +
          RYO_COUNT_LEAD_MS +
          RYO_COUNTDOWN_MS +
          RYO_TIMER_SECONDS * 1000,
      );
      expect(RYO_COUNTDOWN_MS).toBe(2650);
      expect(RYO_COUNT_LEAD_MS).toBe(1200);
      // Every surface derives the count from these two and the server clock.
      const snap = h.snapshot(CONTROLLER_ACTOR);
      expect(snap.activeRound!.interaction!.prompt!.visibleFrom).toBe(
        visibleAt.toISOString(),
      );
      expect(snap.serverTimestamp).toBe(T0.toISOString());
    });

    it('refuses an answer or a read sent during the count', async () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(new Date(visibleAt.getTime() - 1));
      expect(
        await rejectionCode(h.answer(player(A_CAPTAIN), WRONG_OPTION)),
      ).toBe('RYO_ITEM_NOT_STARTED');
      expect(await rejectionCode(h.decide(player(B_ONE), 'steal'))).toBe(
        'RYO_ITEM_NOT_STARTED',
      );
      expect(
        h.runtime.serialize().activeRound!.interaction!.submissions,
      ).toHaveLength(0);

      h.setNow(visibleAt);
      expect(
        await rejectionCode(h.answer(player(A_CAPTAIN), WRONG_OPTION)),
      ).toBe('accepted');
    });

    it('does not count again before the second or third question', async () => {
      const h = await resolvedFirstItem();
      const advancedAt = new Date(
        h.runtime.serialize().runtimeState.deadlineAt as string,
      );
      h.setNow(advancedAt);
      await h.advance(CONTROLLER_ACTOR);
      const prompt = h.runtime.serialize().activeRound!.interaction!.prompt;
      expect(prompt.visibleFrom!.getTime()).toBe(advancedAt.getTime());
      // A text item opens at once; its window is the ordinary one.
      expect(prompt.deadlineAt!.getTime()).toBeLessThanOrEqual(
        advancedAt.getTime() + 10_000 + RYO_TIMER_SECONDS * 1000,
      );
      const { answererParticipantId } = ryoAssignedParticipants(
        h.runtime.serialize().runtimeState,
      );
      expect(
        await rejectionCode(
          h.answer(player(answererParticipantId), 'item-1-opt-right'),
        ),
      ).toBe('accepted');
    });
  });

  describe('the reveal', () => {
    it('holds each reveal for twenty seconds', async () => {
      expect(RYO_REVEAL_HOLD_SECONDS).toBe(20);
      const h = await resolvedFirstItem();
      const state = h.runtime.serialize().runtimeState;
      expect(state.phase).toBe(RYO_REVEAL_PHASE);
      const resolvedAt = visibleAt.getTime() + 5_000;
      expect(Date.parse(String(state.deadlineAt))).toBe(resolvedAt + 20_000);
    });

    it('says what each side did and what each team scored on the item', async () => {
      const h = await resolvedFirstItem();
      const outcome =
        h.snapshot(CONTROLLER_ACTOR).activeRound!.interaction!.outcome!.payload;
      expect(outcome).toMatchObject({
        answerSubmitted: true,
        decisionSubmitted: true,
        correct: false,
        decision: 'steal',
        // «إيه» on a wrong answer: the read missed, and nothing is taken away.
        opposingTeamPoints: 0,
        answeringTeamPoints: 0,
      });
      expect(JSON.parse(String(outcome.pointsByTeamJson))).toEqual({
        [TEAM_A]: 0,
        [TEAM_B]: 0,
      });
      // The recap record carries the same fields.
      const results = JSON.parse(
        String(h.runtime.serialize().runtimeState.resultsJson),
      ) as Array<Record<string, unknown>>;
      expect(results[0]).toMatchObject({
        answerSubmitted: true,
        decisionSubmitted: true,
        opposingTeamPoints: 0,
        answeringTeamPoints: 0,
      });
    });

    it('records a read nobody made as no read at all', async () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(new Date(visibleAt.getTime() + 1_000));
      await h.answer(player(A_CAPTAIN), 'item-0-opt-right');
      const state = h.runtime.serialize();
      const deadline = state.activeRound!.interaction!.prompt.deadlineAt!;
      // What the deadline path resolves with when the window closes on one
      // side only.
      const outcome = RYO_GAMEPLAY_PLUGIN.interaction!.createOutcome(
        state.activeRound!.interaction!.submissions,
        deadline,
        state.activeRound!.interaction!.prompt,
      ).outcome.publicPayload;
      expect(outcome.decisionSubmitted).toBe(false);
      expect(outcome.answerSubmitted).toBe(true);
      expect(outcome.decision).toBeNull();
    });
  });

  describe('who moves the room on from their phone', () => {
    it('is the answering team’s captain, and the snapshot says so to everyone', async () => {
      const h = await resolvedFirstItem();
      for (const actor of [
        CONTROLLER_ACTOR,
        player(A_CAPTAIN),
        player(A_MATE),
        player(B_ONE),
      ]) {
        expect(h.snapshot(actor).ryoNavigator).toEqual({
          teamId: TEAM_A,
          participantId: A_CAPTAIN,
          isCaptain: true,
        });
      }
      const can = (actor: LiveSessionActor) =>
        h
          .snapshot(actor)
          .availableActions.includes(`mode:${RYO_ADVANCE_COMMAND}`);
      expect(can(CONTROLLER_ACTOR)).toBe(true);
      expect(can(player(A_CAPTAIN))).toBe(true);
      expect(can(player(A_MATE))).toBe(false);
      expect(can(player(B_ONE))).toBe(false);
      expect(can(player(B_TWO))).toBe(false);
    });

    it('refuses the captain’s teammate and the other team while the captain is here', async () => {
      const h = await resolvedFirstItem();
      expect(await rejectionCode(h.advance(player(A_MATE)))).toBe(
        'SESSION_FORBIDDEN',
      );
      expect(await rejectionCode(h.advance(player(B_ONE)))).toBe(
        'SESSION_FORBIDDEN',
      );
      expect(h.runtime.serialize().runtimeState.phase).toBe(RYO_REVEAL_PHASE);
      expect(await rejectionCode(h.advance(player(A_CAPTAIN)))).toBe(
        'accepted',
      );
      expect(h.runtime.serialize().activeRound!.modeState.itemIndex).toBe(1);
    });

    it('passes to the team’s answer holder when the captain has left', async () => {
      const h = await resolvedFirstItem();
      h.setSession([A_CAPTAIN]);
      // The absence handoff moves the captain's `ryo.answer` to the teammate.
      const state = h.runtime.serialize();
      const reassigned = reassignUnavailableActions(
        parseTeamActionAssignments(state.runtimeState.teamActionJson),
        ALL_CONNECTED.map((entry) =>
          entry.participantId === A_CAPTAIN
            ? { ...entry, connected: false }
            : entry,
        ),
        T0,
      ).state;
      const runtimeState = {
        ...state.runtimeState,
        teamActionJson: serializeTeamActionAssignments(reassigned),
      };
      const auth = new GameplayAuthorization();
      const withHandoff = { ...state, runtimeState };
      const allowed = (participantId: string) =>
        auth.can(
          'controller-or-ryo-navigator',
          player(participantId),
          h.session.serialize(),
          withHandoff,
        );
      expect(allowed(A_MATE)).toBe(true);
      expect(allowed(A_CAPTAIN)).toBe(false);
      expect(allowed(B_ONE)).toBe(false);
      expect(allowed(B_TWO)).toBe(false);
      expect(
        auth.can(
          'controller-or-ryo-navigator',
          CONTROLLER_ACTOR,
          h.session.serialize(),
          withHandoff,
        ),
      ).toBe(true);
    });

    it('is nobody outside a held reveal, not even the captain', () => {
      const h = makeHarness();
      h.activate(T0);
      expect(h.snapshot(CONTROLLER_ACTOR).ryoNavigator).toBeUndefined();
      expect(
        new GameplayAuthorization().can(
          'controller-or-ryo-navigator',
          player(A_CAPTAIN),
          h.session.serialize(),
          h.runtime.serialize(),
        ),
      ).toBe(false);
    });

    it('moves exactly one item when the captain and the host press together', async () => {
      const h = await resolvedFirstItem();
      const revision = h.runtime.revision;
      const results = await Promise.allSettled([
        h.advance(player(A_CAPTAIN), revision),
        h.advance(CONTROLLER_ACTOR, revision),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(h.runtime.serialize().activeRound!.modeState.itemIndex).toBe(1);
      expect(h.runtime.serialize().runtimeState.phase).toBe('collecting');
      // A late press with a fresh revision finds no reveal to move past.
      expect(await rejectionCode(h.advance(CONTROLLER_ACTOR))).toBe(
        'RYO_ADVANCE_UNAVAILABLE',
      );
      expect(h.runtime.serialize().activeRound!.modeState.itemIndex).toBe(1);
    });
  });

  describe('nothing a team picked reaches the screen or the other team before the reveal', () => {
    const leaks = (value: unknown, secrets: readonly string[]) => {
      const text = JSON.stringify(value);
      return secrets.filter((secret) => text.includes(secret));
    };

    it('keeps the answer from the TV and the reading team', async () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(visibleAt);
      await h.answer(player(A_CAPTAIN), WRONG_OPTION);
      for (const actor of [CONTROLLER_ACTOR, player(B_ONE), player(B_TWO)]) {
        const snap = h.snapshot(actor);
        const interaction = snap.activeRound!.interaction!;
        expect(interaction.outcome).toBeUndefined();
        // That team A locked is public; what it locked is not.
        expect(interaction.submissions.map((s) => s.payload)).toEqual([
          { status: 'pending-adjudication', kind: 'answer' },
        ]);
        expect(
          leaks(interaction.submissions, [WRONG_OPTION, 'optionId']),
        ).toEqual([]);
        expect(leaks(snap.modeState, [WRONG_OPTION])).toEqual([]);
        expect(leaks(snap.activeRound!.modeState, [WRONG_OPTION])).toEqual([]);
        expect(leaks(snap, ['"optionId"', 'selectedAnswer'])).toEqual([]);
      }
    });

    it('keeps the read from the TV and the answering team', async () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(visibleAt);
      await h.decide(player(B_ONE), 'steal');
      for (const actor of [
        CONTROLLER_ACTOR,
        player(A_CAPTAIN),
        player(A_MATE),
      ]) {
        const snap = h.snapshot(actor);
        const interaction = snap.activeRound!.interaction!;
        expect(interaction.outcome).toBeUndefined();
        expect(interaction.submissions.map((s) => s.payload)).toEqual([
          { status: 'pending-adjudication', kind: 'decision' },
        ]);
        expect(leaks(snap, ['steal', 'STEAL', '"decision":'])).toEqual([]);
      }
    });
  });
});

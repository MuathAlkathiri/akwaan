import {
  GameplayTransactionContext,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { SubmitGameplayCommand } from './submit-gameplay-command.use-case';
import { GameplayAuthorization } from './gameplay-authorization';
import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';
import { LiveGameSessionSnapshotMapper } from './live-game-session.snapshot';
import { LiveSessionClock } from './live-session-clock';
import { LiveSessionTransitionPublisher } from './live-session-transition.publisher';
import { GameplayObserverRegistry } from './gameplay-observer.registry';
import { LiveSessionActor } from './live-session-actor';
import { pendingDeadline } from './gameplay-deadline.scheduler';
import { GameplayRuntime } from '../domain/gameplay-runtime';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../domain/live-game-session';
import { LiveGameModeRules } from '../domain/live-game-mode.registry';
import { TeamClock } from '../domain/team-clock';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import {
  assignNextTeamActionOrHold,
  assignmentFor,
  createTeamActionAssignmentState,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
} from '../domain/team-action-assignment';
import {
  CLOSEST_ADVANCE_COMMAND,
  CLOSEST_GAMEPLAY_PLUGIN,
  CLOSEST_MODE_KEY,
  CLOSEST_REVEAL_HOLD_SECONDS,
  CLOSEST_TIMER_SECONDS,
  ClosestItemResult,
  closestAnswerAction,
} from '../domain/closest-gameplay.plugin';
import {
  CHALLENGE_COUNT_LEAD_MS,
  CHALLENGE_COUNT_MS,
} from '../domain/challenge-count';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';

/**
 * «مين أقرب» played from the phones, batch 2: the shared count before the
 * first question, the twenty-second reveal hold that moves on by itself, who
 * may move the room on from their phone (the picking team's captain, else its
 * players in turn), and the between-anchors answer label that only the reveal
 * may carry.
 *
 * Real use case, real plugin, real authorization and snapshot; persistence and
 * publishing are faked.
 */
const T0 = new Date('2026-01-01T00:00:00.000Z');
const SESSION_ID = 'session-1';
const CONTROLLER = 'actor-controller';
const TEAM_A = 'team-a';
const TEAM_B = 'team-b';
const A1 = 'p-a1';
const A2 = 'p-a2';
const A3 = 'p-a3';
const B1 = 'p-b1';
const B2 = 'p-b2';

const RULES: LiveGameModeRules = {
  key: CLOSEST_MODE_KEY,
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

const ANCHOR_LABEL = '22 فبراير';
const ITEMS = [
  {
    id: 'item-0',
    prompt: { ar: 'متى؟' },
    correctValue: 53,
    slider: {
      mode: 'between-anchors' as const,
      min: 0,
      max: 365,
      step: 1,
      leftAnchor: 'رأس السنة',
      rightAnchor: 'آخر السنة',
      answerLabel: ANCHOR_LABEL,
    },
  },
  { id: 'item-1', prompt: { ar: 'كم؟' }, correctValue: 20 },
  { id: 'item-2', prompt: { ar: 'كم مرة؟' }, correctValue: 7 },
];

interface RosterOptions {
  disconnected?: readonly string[];
  /** Team A's lobby captain; `null` for a team with none. */
  captainA?: string | null;
}

function participantState(
  id: string,
  teamId: string,
  connected: boolean,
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

function sessionState(options: RosterOptions = {}): LiveGameSessionState {
  const clock = TeamClock.create(120_000).serialize();
  const disconnected = options.disconnected ?? [];
  const captainA =
    options.captainA === undefined ? A1 : (options.captainA ?? undefined);
  return {
    id: SESSION_ID,
    parentGameId: 'game-1',
    parentGameQuestionId: 'game-question-1',
    modeKey: CLOSEST_MODE_KEY,
    modeVersion: 1,
    status: 'active',
    controllerActorId: CONTROLLER,
    teams: [
      {
        id: TEAM_A,
        name: 'الفريق الأول',
        active: true,
        colorId: 'crimson',
        ...(captainA ? { captainParticipantId: captainA } : {}),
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
      ...(
        [
          [A1, TEAM_A],
          [A2, TEAM_A],
          [A3, TEAM_A],
          [B1, TEAM_B],
          [B2, TEAM_B],
        ] as const
      ).map(([id, team]) =>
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

/** The runtime as the Closest launch leaves it, before any screen is ready. */
function buildRuntime(options: RosterOptions): GameplayRuntime {
  const captainA =
    options.captainA === undefined ? A1 : (options.captainA ?? undefined);
  const participants = [
    { participantId: A1, teamId: TEAM_A, connected: true },
    { participantId: A2, teamId: TEAM_A, connected: true },
    { participantId: A3, teamId: TEAM_A, connected: true },
    { participantId: B1, teamId: TEAM_B, connected: true },
    { participantId: B2, teamId: TEAM_B, connected: true },
  ];
  let assignments = createTeamActionAssignmentState([
    {
      teamId: TEAM_A,
      order: [A1, A2, A3],
      cursor: 0,
      ...(captainA ? { captainId: captainA } : {}),
    },
    { teamId: TEAM_B, order: [B1, B2], cursor: 0 },
  ]);
  for (const teamId of [TEAM_A, TEAM_B]) {
    assignments = assignNextTeamActionOrHold(assignments, {
      teamId,
      action: closestAnswerAction(teamId),
      participants,
      now: T0,
    }).state;
  }
  const runtime = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: SESSION_ID,
    plugin: CLOSEST_GAMEPLAY_PLUGIN,
    commandId: 'cmd-runtime-create',
    actorId: CONTROLLER,
    now: T0,
    expiresAt: new Date(T0.getTime() + 3_600_000),
    initialState: CLOSEST_GAMEPLAY_PLUGIN.validateRuntimeState({
      challengeId: 'challenge-1',
      worldId: 'world-1',
      slotKey: 'slot_3',
      itemsJson: JSON.stringify(ITEMS),
      teamIdsJson: JSON.stringify([TEAM_A, TEAM_B]),
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(assignments),
      // Team A picked this challenge on the board.
      pickingTeamId: TEAM_A,
      deadlineAt: new Date(
        T0.getTime() + CLOSEST_TIMER_SECONDS * 1000,
      ).toISOString(),
    }),
  });
  runtime.start('cmd-runtime-start', CONTROLLER, T0);
  const round = runtime.createRound(
    { commandId: 'cmd-round-create', actorId: CONTROLLER },
    T0,
  );
  runtime.startRound(round.id, 'cmd-round-start', CONTROLLER, T0);
  return runtime;
}

function makeHarness(options: RosterOptions = {}) {
  let roster = options;
  let session = LiveGameSession.restore(sessionState(roster), RULES);
  const runtime = buildRuntime(options);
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
  const commands = new SubmitGameplayCommand(
    unitOfWork,
    modes,
    authorization,
    clock,
    sessionSnapshots,
    gameplaySnapshots,
    publisher,
    new ScoringService(new ScoringRuleRegistry()),
    observers,
  );
  let sequence = 0;
  const h = {
    runtime,
    get session() {
      return session;
    },
    setRoster(next: RosterOptions) {
      roster = { ...roster, ...next };
      session = LiveGameSession.restore(sessionState(roster), RULES);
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
    view(actor: LiveSessionActor = CONTROLLER_ACTOR) {
      return h.snapshot(actor).modeState as Record<string, unknown>;
    },
    command(
      actor: LiveSessionActor,
      commandType: string,
      payload: Record<string, string | number> = {},
      expectedRuntimeRevision?: number,
    ) {
      sequence += 1;
      return commands.execute({
        sessionId: SESSION_ID,
        actor,
        commandId: `cmd-${commandType}-${sequence}`,
        expectedSessionRevision: session.revision,
        expectedRuntimeRevision: expectedRuntimeRevision ?? runtime.revision,
        commandType,
        payload,
      });
    },
    /** The participant who answers for a team on the item on screen. */
    answerer(teamId: string): string {
      return assignmentFor(
        parseTeamActionAssignments(
          String(runtime.serialize().runtimeState.teamActionJson),
        ),
        closestAnswerAction(teamId),
      )!.participantId;
    },
    estimate(teamId: string, value: number) {
      return h.command(player(h.answerer(teamId)), 'submit-estimate', {
        value,
      });
    },
    advance(actor: LiveSessionActor, expectedRuntimeRevision?: number) {
      return h.command(
        actor,
        CLOSEST_ADVANCE_COMMAND,
        {},
        expectedRuntimeRevision,
      );
    },
    /** What the deadline scheduler would arm for the state as it stands. */
    armed() {
      return pendingDeadline(
        runtime.serialize(),
        CLOSEST_GAMEPLAY_PLUGIN.deadline,
      );
    },
  };
  return h;
}

const visibleAt = new Date(
  T0.getTime() + CHALLENGE_COUNT_LEAD_MS + CHALLENGE_COUNT_MS,
);

async function revealedItem(h: ReturnType<typeof makeHarness>, at: Date) {
  h.setNow(at);
  await h.estimate(TEAM_A, 50);
  await h.estimate(TEAM_B, 60);
  return h;
}

async function rejectionCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    const response = (
      error as { getResponse?: () => { code?: string } }
    ).getResponse?.();
    return String(
      (error as { code?: string }).code ??
        response?.code ??
        (error as Error).constructor.name,
    );
  }
  return 'accepted';
}

describe('«مين أقرب» played from the phones', () => {
  describe('the shared count before the first question', () => {
    it('opens the first question after the count and starts its 45 seconds there', () => {
      const h = makeHarness();
      h.activate(T0);
      const view = h.view();
      expect(view.visibleFrom).toBe(visibleAt.toISOString());
      expect(view.deadlineAt).toBe(
        new Date(
          visibleAt.getTime() + CLOSEST_TIMER_SECONDS * 1000,
        ).toISOString(),
      );
      // The scheduler arms the answer window from there, not from activation.
      expect(h.armed()).toMatchObject({
        commandType: 'expire-closest-item',
        deadlineAt: view.deadlineAt,
      });
    });

    it('refuses an estimate sent during the count, and takes it once the question is up', async () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(new Date(visibleAt.getTime() - 1));
      expect(await rejectionCode(h.estimate(TEAM_A, 50))).toBe(
        'CHALLENGE_ITEM_NOT_STARTED',
      );
      h.setNow(visibleAt);
      expect(await rejectionCode(h.estimate(TEAM_A, 50))).toBe('accepted');
    });

    it('lets a screen that reloads mid-count rejoin it from the same instant', () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(new Date(T0.getTime() + 2_000));
      const reloaded = h.snapshot(player(B1));
      expect((reloaded.modeState as Record<string, unknown>).visibleFrom).toBe(
        visibleAt.toISOString(),
      );
      expect(reloaded.serverTimestamp).toBe(
        new Date(T0.getTime() + 2_000).toISOString(),
      );
    });

    it('does not count again before the second question', async () => {
      const h = makeHarness();
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      const at = new Date(visibleAt.getTime() + 10_000);
      h.setNow(at);
      await h.advance(CONTROLLER_ACTOR);
      const view = h.view();
      expect(view.currentItemIndex).toBe(1);
      expect(view.visibleFrom).toBeNull();
      expect(view.deadlineAt).toBe(
        new Date(at.getTime() + CLOSEST_TIMER_SECONDS * 1000).toISOString(),
      );
      expect(await rejectionCode(h.estimate(TEAM_A, 10))).toBe('accepted');
    });
  });

  describe('the reveal hold', () => {
    it('holds each reveal for twenty seconds, then the scheduler moves on by itself', async () => {
      const h = makeHarness();
      h.activate(T0);
      const resolvedAt = new Date(visibleAt.getTime() + 5_000);
      await revealedItem(h, resolvedAt);
      const view = h.view();
      expect(view.phase).toBe('revealed');
      const advanceAt = new Date(
        resolvedAt.getTime() + CLOSEST_REVEAL_HOLD_SECONDS * 1000,
      ).toISOString();
      expect(CLOSEST_REVEAL_HOLD_SECONDS).toBe(20);
      expect(view.advanceAt).toBe(advanceAt);
      // No answer timer is drawn on a reveal.
      expect(view.deadlineAt).toBeNull();
      expect(h.armed()).toMatchObject({
        kind: 'mode-command',
        commandType: CLOSEST_ADVANCE_COMMAND,
        deadlineAt: advanceAt,
      });
      // The scheduler issues the command as the host when the hold ends.
      h.setNow(new Date(advanceAt));
      await h.advance(CONTROLLER_ACTOR);
      expect(h.view().currentItemIndex).toBe(1);
      expect(h.view().phase).toBe('collecting');
    });

    it('completes the challenge after the last reveal', async () => {
      const h = makeHarness();
      h.activate(T0);
      let at = new Date(visibleAt.getTime() + 1_000);
      for (let index = 0; index < 3; index += 1) {
        await revealedItem(h, at);
        at = new Date(at.getTime() + 25_000);
        h.setNow(at);
        await h.advance(CONTROLLER_ACTOR);
      }
      expect(h.view().phase).toBe('completed');
      expect(h.armed()).toBeUndefined();
    });

    it('moves exactly one item when the navigator and the host press together', async () => {
      const h = makeHarness();
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      const seen = h.runtime.revision;
      const results = await Promise.allSettled([
        h.advance(player(A1), seen),
        h.advance(CONTROLLER_ACTOR, seen),
      ]);
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(h.view().currentItemIndex).toBe(1);
      // A late press on the next item's question is refused, not a skip.
      expect(await rejectionCode(h.advance(player(A1), seen))).not.toBe(
        'accepted',
      );
      expect(h.view().currentItemIndex).toBe(1);
    });
  });

  describe('who moves the room on from their phone', () => {
    it('is the picking team’s captain, and the snapshot says so to everyone', async () => {
      const h = makeHarness();
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      for (const actor of [CONTROLLER_ACTOR, player(B1), player(A2)]) {
        expect(h.snapshot(actor).navigator).toEqual({
          teamId: TEAM_A,
          participantId: A1,
          isCaptain: true,
        });
      }
      expect(h.snapshot(player(A1)).availableActions).toContain(
        `mode:${CLOSEST_ADVANCE_COMMAND}`,
      );
      for (const other of [A2, B1]) {
        expect(h.snapshot(player(other)).availableActions).not.toContain(
          `mode:${CLOSEST_ADVANCE_COMMAND}`,
        );
        expect(await rejectionCode(h.advance(player(other)))).toBe(
          'SESSION_FORBIDDEN',
        );
      }
      expect(await rejectionCode(h.advance(player(A1)))).toBe('accepted');
    });

    it('is nobody while the item is being answered', () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(visibleAt);
      expect(h.snapshot(player(A1))).not.toHaveProperty('navigator');
      expect(h.snapshot(player(A1)).availableActions).not.toContain(
        `mode:${CLOSEST_ADVANCE_COMMAND}`,
      );
    });

    it('rotates through the team, one reveal each, when it has no captain', async () => {
      const h = makeHarness({ captainA: null });
      h.activate(T0);
      let at = new Date(visibleAt.getTime() + 1_000);
      const navigators: string[] = [];
      for (let index = 0; index < 2; index += 1) {
        await revealedItem(h, at);
        const navigator = h.snapshot(CONTROLLER_ACTOR).navigator!;
        expect(navigator.isCaptain).toBe(false);
        navigators.push(navigator.participantId);
        expect(
          await rejectionCode(h.advance(player(navigator.participantId))),
        ).toBe('accepted');
        at = new Date(at.getTime() + 25_000);
      }
      expect(navigators).toEqual([A1, A2]);
      // The scheduler's own advance uses the turn too: the third goes to A3.
      await revealedItem(h, at);
      expect(h.snapshot(CONTROLLER_ACTOR).navigator?.participantId).toBe(A3);
    });

    it('passes to the next connected player when the holder leaves mid-reveal', async () => {
      const h = makeHarness({ captainA: null });
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      expect(h.snapshot(CONTROLLER_ACTOR).navigator?.participantId).toBe(A1);
      h.setRoster({ disconnected: [A1] });
      expect(h.snapshot(CONTROLLER_ACTOR).navigator).toEqual({
        teamId: TEAM_A,
        participantId: A2,
        isCaptain: false,
      });
      expect(await rejectionCode(h.advance(player(A2)))).toBe('accepted');
    });

    it('falls back to the team’s players when the captain has left', async () => {
      const h = makeHarness();
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      h.setRoster({ disconnected: [A1] });
      expect(h.snapshot(CONTROLLER_ACTOR).navigator).toEqual({
        teamId: TEAM_A,
        participantId: A2,
        isCaptain: false,
      });
    });

    it('is null when nobody on the picking team is connected, and the host still moves on', async () => {
      const h = makeHarness();
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      h.setRoster({ disconnected: [A1, A2, A3] });
      expect(h.snapshot(player(B1)).navigator).toBeNull();
      expect(await rejectionCode(h.advance(CONTROLLER_ACTOR))).toBe('accepted');
    });
  });

  describe('the between-anchors answer label', () => {
    it('is never on the question while it is being answered', () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(visibleAt);
      for (const actor of [CONTROLLER_ACTOR, player(A1), player(B1)]) {
        expect(JSON.stringify(h.snapshot(actor))).not.toContain(ANCHOR_LABEL);
        // No result exists before the reveal, so no result slider either.
        const view = h.view(actor);
        expect(view.revealedResultJson ?? null).toBeNull();
        expect(JSON.parse(String(view.resultsJson))).toEqual([]);
      }
    });

    it('is on the revealed result, and on nothing else', async () => {
      const h = makeHarness();
      h.activate(T0);
      await revealedItem(h, new Date(visibleAt.getTime() + 5_000));
      const view = h.view(player(B1));
      const revealed = JSON.parse(
        String(view.revealedResultJson),
      ) as ClosestItemResult;
      expect(revealed.answerLabel).toBe(ANCHOR_LABEL);
      expect(revealed.correctValue).toBe(53);
      // The recap reads the item's numbers the way play did, from the result.
      expect(revealed.slider).toEqual({
        mode: 'between-anchors',
        min: 0,
        max: 365,
        step: 1,
        leftAnchor: 'رأس السنة',
        rightAnchor: 'آخر السنة',
      });
      // The same result is what the Match keeps for the challenge recap.
      const stored = JSON.parse(
        String(view.resultsJson),
      ) as ClosestItemResult[];
      expect(stored[0].slider?.mode).toBe('between-anchors');
      expect(String(view.currentItemJson)).not.toContain(ANCHOR_LABEL);
    });
  });
});

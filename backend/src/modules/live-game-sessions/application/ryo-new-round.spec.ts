import {
  GameplayTransactionContext,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { GameplayInteractionUseCases } from './gameplay-interaction.use-cases';
import { SaveRyoChoice } from './save-ryo-choice.use-case';
import { pendingDeadline } from './gameplay-deadline.scheduler';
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
  RYO_CHANGE_READ_COMMAND,
  RYO_CONFRONTATION_PHASE,
  RYO_END_CONFRONTATION_COMMAND,
  RYO_LOCK_READ_COMMAND,
  RYO_COUNT_LEAD_MS,
  RYO_COUNTDOWN_MS,
  RYO_GAMEPLAY_PLUGIN,
  RYO_MODE_KEY,
  RYO_REVEAL_HOLD_SECONDS,
  RYO_REVEAL_PHASE,
  RYO_TIMER_SECONDS,
} from '../domain/ryo-gameplay.plugin';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { RyoPayoffMatrixRule } from '../../scoring/application/ryo-payoff-matrix.rule';

/**
 * اقرأ خصمك's new round (owner, 2026-12-22), end to end on the server: the
 * private picks, the eight-second confrontation, the points in every case, the
 * three ways the minute can run out, and what each device is told at each stage.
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
  const choices = new SaveRyoChoice(unitOfWork, authorization, clock);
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
    /** «أعرفها» / «بهبد»: the answer and its secret in one press. */
    send(actor: LiveSessionActor, optionId: string, secret: 'know' | 'guess') {
      return h.submit(actor, {
        kind: 'answer',
        mode: 'multiple_choice',
        optionId,
        secret,
      });
    },
    pick(actor: LiveSessionActor, optionId: string, itemIndex = 0) {
      return choices.execute({
        sessionId: SESSION_ID,
        actor,
        itemIndex,
        choice: { kind: 'answer', optionId },
      });
    },
    reread(
      actor: LiveSessionActor,
      decision: 'steal' | 'trust',
      itemIndex = 0,
    ) {
      return choices.execute({
        sessionId: SESSION_ID,
        actor,
        itemIndex,
        choice: { kind: 'read', decision },
      });
    },
    command(
      actor: LiveSessionActor,
      commandType: string,
      payload: Record<string, string> = {},
      options: { revision?: number; serverOwned?: boolean } = {},
    ) {
      sequence += 1;
      return commands.execute(
        {
          sessionId: SESSION_ID,
          actor,
          commandId: `cmd-mode-${sequence}`,
          expectedSessionRevision: session.revision,
          expectedRuntimeRevision: options.revision ?? runtime.revision,
          commandType,
          payload,
        },
        options.serverOwned ? { serverOwned: true } : undefined,
      );
    },
    /** What the deadline scheduler does when the answering minute ends. */
    async windowEnds() {
      now = new Date(
        runtime.serialize().activeRound!.interaction!.prompt.deadlineAt!,
      );
      for (const step of ['close', 'resolve'] as const) {
        const state = runtime.serialize();
        sequence += 1;
        await interactions[step]({
          sessionId: SESSION_ID,
          roundId: state.activeRound!.id,
          actor: CONTROLLER_ACTOR,
          commandId: `cmd-window-${sequence}`,
          expectedSessionRevision: session.revision,
          expectedRuntimeRevision: runtime.revision,
          expectedInteractionRevision: state.activeRound!.interaction!.revision,
        });
      }
    },
    interactions,
    publisher,
    observers,
    get now() {
      return now;
    },
    decide(actor: LiveSessionActor, decision: 'steal' | 'trust') {
      return h.submit(actor, { kind: 'decision', decision });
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
const RIGHT = 'item-0-opt-right';
const ANSWERER = player(A_CAPTAIN);
const READER = player(B_ONE);
const OTHERS = [CONTROLLER_ACTOR, player(A_MATE), player(B_TWO)];

function openItem() {
  const h = makeHarness();
  h.activate(T0);
  h.setNow(new Date(visibleAt.getTime() + 5_000));
  return h;
}

async function confronting(
  read: 'steal' | 'trust' = 'steal',
  optionId = RIGHT,
  secret: 'know' | 'guess' = 'guess',
) {
  const h = openItem();
  await h.send(ANSWERER, optionId, secret);
  await h.decide(READER, read);
  return h;
}

const after = (h: ReturnType<typeof makeHarness>, ms: number) =>
  h.setNow(new Date(h.now.getTime() + ms));
const phase = (h: ReturnType<typeof makeHarness>) =>
  h.runtime.serialize().runtimeState.phase;
const outcomeOf = (h: ReturnType<typeof makeHarness>) =>
  h.snapshot(CONTROLLER_ACTOR).activeRound!.interaction!.outcome!.payload;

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

describe('اقرأ خصمك: the new round', () => {
  describe('the confrontation', () => {
    it('starts when both sides are done, whoever finished first, for eight seconds', async () => {
      for (const readFirst of [true, false]) {
        const h = openItem();
        if (readFirst) await h.decide(READER, 'steal');
        await h.send(ANSWERER, RIGHT, 'know');
        if (!readFirst) {
          expect(phase(h)).toBe('collecting');
          await h.decide(READER, 'steal');
        }
        expect(phase(h)).toBe(RYO_CONFRONTATION_PHASE);
        const state = h.runtime.serialize();
        expect(state.activeRound!.modeState.phase).toBe(
          RYO_CONFRONTATION_PHASE,
        );
        expect(Date.parse(String(state.runtimeState.deadlineAt))).toBe(
          h.now.getTime() + 8_000,
        );
        expect(h.snapshot(CONTROLLER_ACTOR).modeState).toMatchObject({
          phase: 'confronting',
          confrontationRead: 'steal',
          confrontationReadChanged: false,
          confrontationEndsAt: state.runtimeState.deadlineAt,
        });
        expect(state.activeRound!.interaction!.outcome).toBeUndefined();
        expect(state.runtimeState.scoreEventsJson).toBe('[]');
      }
    });

    it('is the one deadline armed, under the server’s own command', async () => {
      const h = await confronting();
      const pending = pendingDeadline(
        h.runtime.serialize(),
        RYO_GAMEPLAY_PLUGIN.deadline,
        undefined,
        { multiSurface: true },
      );
      expect(pending).toMatchObject({
        kind: 'mode-command',
        commandType: RYO_END_CONFRONTATION_COMMAND,
        deadlineAt: h.runtime.serialize().runtimeState.deadlineAt,
      });
    });

    it('«ثابت» reveals at once', async () => {
      const h = await confronting('steal');
      after(h, 1_500);
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(phase(h)).toBe(RYO_REVEAL_PHASE);
      expect(outcomeOf(h)).toMatchObject({
        decision: 'steal',
        correct: true,
        secret: 'guess',
        resolvedAt: h.now.toISOString(),
      });
      // The reveal holds as long as it always did.
      expect(
        Date.parse(String(h.runtime.serialize().runtimeState.deadlineAt)),
      ).toBe(h.now.getTime() + RYO_REVEAL_HOLD_SECONDS * 1000);
    });

    it('«غيّرت رأيي» flips the read on screen and leaves the clock where it was', async () => {
      const h = await confronting('steal');
      const endsAt = h.runtime.serialize().runtimeState.deadlineAt;
      after(h, 3_000);
      await h.command(READER, RYO_CHANGE_READ_COMMAND, { decision: 'trust' });
      expect(h.snapshot(CONTROLLER_ACTOR).modeState).toMatchObject({
        phase: 'confronting',
        confrontationRead: 'trust',
        confrontationReadChanged: true,
        confrontationEndsAt: endsAt,
      });
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h)).toMatchObject({
        decision: 'trust',
        readMatchedOutcome: false,
        opposingTeamPoints: 0,
        answeringTeamPoints: 1,
      });
    });

    it('counts a double press on «غيّرت رأيي» once', async () => {
      const h = await confronting('steal');
      const revision = h.runtime.revision;
      const presses = await Promise.allSettled([
        h.command(
          READER,
          RYO_CHANGE_READ_COMMAND,
          { decision: 'trust' },
          { revision },
        ),
        h.command(
          READER,
          RYO_CHANGE_READ_COMMAND,
          { decision: 'trust' },
          { revision },
        ),
      ]);
      expect(presses.filter((p) => p.status === 'fulfilled')).toHaveLength(1);
      // The phone's own retry with a fresh revision changes nothing further.
      await h.command(READER, RYO_CHANGE_READ_COMMAND, { decision: 'trust' });
      expect(h.runtime.serialize().runtimeState.confrontationRead).toBe(
        'trust',
      );
    });

    it('settles once when «ثابت» and «غيّرت رأيي» land together', async () => {
      const h = await confronting('steal');
      const revision = h.runtime.revision;
      const presses = await Promise.allSettled([
        h.command(READER, RYO_LOCK_READ_COMMAND, {}, { revision }),
        h.command(
          READER,
          RYO_CHANGE_READ_COMMAND,
          { decision: 'trust' },
          { revision },
        ),
      ]);
      expect(presses.filter((p) => p.status === 'fulfilled')).toHaveLength(1);
      expect(phase(h)).toBe(RYO_REVEAL_PHASE);
      expect(
        JSON.parse(String(h.runtime.serialize().runtimeState.resultsJson)),
      ).toHaveLength(1);
    });

    it('ends by itself at eight seconds with the last read', async () => {
      const h = await confronting('steal', WRONG_OPTION);
      await h.command(READER, RYO_CHANGE_READ_COMMAND, { decision: 'trust' });
      after(h, 7_999);
      expect(
        await rejectionCode(
          h.command(
            CONTROLLER_ACTOR,
            RYO_END_CONFRONTATION_COMMAND,
            {},
            { serverOwned: true },
          ),
        ),
      ).toBe('RYO_CONFRONTATION_RUNNING');
      after(h, 1);
      await h.command(
        CONTROLLER_ACTOR,
        RYO_END_CONFRONTATION_COMMAND,
        {},
        { serverOwned: true },
      );
      expect(outcomeOf(h)).toMatchObject({
        decision: 'trust',
        correct: false,
        opposingTeamPoints: 1,
      });
    });

    it('refuses a press at or after the end, and it disturbs nothing', async () => {
      const h = await confronting('steal');
      after(h, 8_000);
      for (const [type, payload] of [
        [RYO_LOCK_READ_COMMAND, {}],
        [RYO_CHANGE_READ_COMMAND, { decision: 'trust' }],
      ] as const) {
        expect(await rejectionCode(h.command(READER, type, payload))).toBe(
          'RYO_CONFRONTATION_OVER',
        );
      }
      await h.command(
        CONTROLLER_ACTOR,
        RYO_END_CONFRONTATION_COMMAND,
        {},
        { serverOwned: true },
      );
      expect(
        await rejectionCode(
          h.command(READER, RYO_CHANGE_READ_COMMAND, { decision: 'trust' }),
        ),
      ).toBe('RYO_CONFRONTATION_OVER');
      expect(outcomeOf(h).decision).toBe('steal');
    });

    it('belongs to the assigned reader alone', async () => {
      const h = await confronting();
      for (const actor of [ANSWERER, ...OTHERS]) {
        for (const type of [RYO_LOCK_READ_COMMAND, RYO_CHANGE_READ_COMMAND]) {
          expect(
            await rejectionCode(h.command(actor, type, { decision: 'trust' })),
          ).not.toBe('accepted');
        }
      }
      // Nor can anybody send the server's own ending, not even the host.
      for (const actor of [CONTROLLER_ACTOR, READER]) {
        after(h, 9_000);
        expect(
          await rejectionCode(h.command(actor, RYO_END_CONFRONTATION_COMMAND)),
        ).toBe('SESSION_FORBIDDEN');
      }
      expect(phase(h)).toBe(RYO_CONFRONTATION_PHASE);
    });

    it('takes no more answers, picks or withdrawals', async () => {
      const h = await confronting();
      expect(
        await rejectionCode(h.send(ANSWERER, WRONG_OPTION, 'know')),
      ).not.toBe('accepted');
      expect(await rejectionCode(h.pick(ANSWERER, WRONG_OPTION))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
      expect(await rejectionCode(h.reread(READER, 'trust'))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
      expect(outcomeSoFar(h)).toBeUndefined();
    });

    it('freezes with the challenge and comes back with the same time left', async () => {
      const h = await confronting();
      after(h, 3_000);
      h.runtime.suspend('cmd-suspend', CONTROLLER, h.now);
      after(h, 60_000);
      expect(
        await rejectionCode(h.command(READER, RYO_LOCK_READ_COMMAND)),
      ).not.toBe('accepted');
      h.runtime.resumeFromSuspension('cmd-resume', CONTROLLER, h.now);
      expect(
        Date.parse(String(h.runtime.serialize().runtimeState.deadlineAt)) -
          h.now.getTime(),
      ).toBe(5_000);
    });

    it('survives a restart: the stored state alone carries it', async () => {
      const h = await confronting('trust', RIGHT, 'know');
      const stored = JSON.parse(
        JSON.stringify(h.runtime.serialize()),
      ) as ReturnType<typeof h.runtime.serialize>;
      const restored = GameplayRuntime.restore(stored, RYO_GAMEPLAY_PLUGIN);
      expect(restored.serialize().runtimeState).toMatchObject({
        phase: 'confronting',
        confrontationRead: 'trust',
        deadlineAt: h.runtime.serialize().runtimeState.deadlineAt,
      });
    });
  });

  describe('the points', () => {
    it.each([
      ['steal', RIGHT, 0, 1],
      ['steal', WRONG_OPTION, 1, 0],
      ['trust', RIGHT, 1, 0],
      ['trust', WRONG_OPTION, 0, 1],
    ] as const)(
      'read %s, answered %s: the answer %i, the read %i, whatever the secret',
      async (read, optionId, answering, reading) => {
        for (const secret of ['know', 'guess'] as const) {
          const h = await confronting(read, optionId, secret);
          await h.command(READER, RYO_LOCK_READ_COMMAND);
          expect(outcomeOf(h)).toMatchObject({
            secret,
            answeringTeamPoints: answering,
            opposingTeamPoints: reading,
            readMatchedOutcome: reading === 1,
          });
          const [result] = JSON.parse(
            String(h.runtime.serialize().runtimeState.resultsJson),
          ) as Array<Record<string, unknown>>;
          expect(result.resolvedAt).toBe(h.now.toISOString());
          expect(JSON.parse(String(result.itemScoreEventsJson))).toHaveLength(
            answering + reading,
          );
        }
      },
    );

    it('plays on after an item that paid nobody', async () => {
      const h = openItem();
      await h.windowEnds();
      expect(h.runtime.serialize().runtimeState.scoreEventsJson).toBe('[]');
      await h.advance(CONTROLLER_ACTOR);
      expect(h.runtime.serialize().activeRound!.modeState).toMatchObject({
        phase: 'collecting',
        itemIndex: 1,
      });
    });
  });

  describe('when the minute runs out', () => {
    it('pays a «لا» when there is no answer', async () => {
      const h = openItem();
      await h.decide(READER, 'trust');
      await h.windowEnds();
      expect(phase(h)).toBe(RYO_REVEAL_PHASE);
      expect(outcomeOf(h)).toMatchObject({
        answerSubmitted: false,
        decisionSubmitted: true,
        correct: false,
        selectedAnswer: null,
        opposingTeamPoints: 1,
        answeringTeamPoints: 0,
      });
    });

    it('pays an «إيه» too when there is no answer', async () => {
      const h = openItem();
      await h.decide(READER, 'steal');
      await h.windowEnds();
      expect(outcomeOf(h)).toMatchObject({
        correct: false,
        // The record agrees with who was paid.
        readMatchedOutcome: true,
        opposingTeamPoints: 1,
        answeringTeamPoints: 0,
      });
    });

    it('counts an answer picked without its secret, after a normal confrontation', async () => {
      const h = openItem();
      await h.pick(ANSWERER, WRONG_OPTION);
      await h.pick(ANSWERER, RIGHT);
      await h.decide(READER, 'steal');
      // The secret is missing, so the minute runs to its end.
      expect(phase(h)).toBe('collecting');
      await h.windowEnds();
      expect(phase(h)).toBe(RYO_CONFRONTATION_PHASE);
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h)).toMatchObject({
        answerSubmitted: true,
        secret: null,
        correct: true,
        answererParticipantId: A_CAPTAIN,
        answeringTeamPoints: 0,
        opposingTeamPoints: 1,
      });
    });

    it('gives the answerer the point when nobody read, right or wrong', async () => {
      for (const [optionId, correct] of [
        [RIGHT, true],
        [WRONG_OPTION, false],
      ] as const) {
        const h = openItem();
        await h.send(ANSWERER, optionId, 'know');
        await h.windowEnds();
        expect(phase(h)).toBe(RYO_REVEAL_PHASE);
        expect(outcomeOf(h)).toMatchObject({
          decision: null,
          decisionSubmitted: false,
          readMatchedOutcome: false,
          correct,
          opposingTeamPoints: 0,
          answeringTeamPoints: 1,
        });
      }
    });

    it('is a normal scoreless result when nobody did anything', async () => {
      const h = openItem();
      await h.windowEnds();
      expect(outcomeOf(h)).toMatchObject({
        answerSubmitted: false,
        decisionSubmitted: false,
        answeringTeamPoints: 0,
        opposingTeamPoints: 0,
        answererParticipantId: A_CAPTAIN,
        deciderParticipantId: B_ONE,
      });
    });

    it('takes the last read, not the first', async () => {
      const h = openItem();
      await h.decide(READER, 'steal');
      await h.reread(READER, 'trust');
      await h.windowEnds();
      expect(outcomeOf(h).decision).toBe('trust');
    });

    it('cannot be ended early by the host', async () => {
      const h = openItem();
      await h.decide(READER, 'steal');
      const state = h.runtime.serialize();
      for (const step of ['close', 'resolve'] as const) {
        expect(
          await rejectionCode(
            h.interactions[step]({
              sessionId: SESSION_ID,
              roundId: state.activeRound!.id,
              actor: CONTROLLER_ACTOR,
              commandId: `early-${step}`,
              expectedSessionRevision: h.session.revision,
              expectedRuntimeRevision: h.runtime.revision,
              expectedInteractionRevision:
                state.activeRound!.interaction!.revision,
            }),
          ),
        ).toBe('RYO_ITEM_STILL_OPEN');
      }
    });

    it('cannot be resolved again while its reveal is up', async () => {
      const h = openItem();
      after(h, 50_000);
      await h.decide(READER, 'steal');
      await h.send(ANSWERER, RIGHT, 'know');
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(phase(h)).toBe('between_items');
      after(h, 15_000);
      const state = h.runtime.serialize();
      expect(
        await rejectionCode(
          h.interactions.resolve({
            sessionId: SESSION_ID,
            roundId: state.activeRound!.id,
            actor: CONTROLLER_ACTOR,
            commandId: 'resolve-again',
            expectedSessionRevision: h.session.revision,
            expectedRuntimeRevision: h.runtime.revision,
            expectedInteractionRevision:
              state.activeRound!.interaction!.revision,
          }),
        ),
      ).toBe('INVALID_INTERACTION_TRANSITION');
      expect(phase(h)).toBe('between_items');
    });
  });

  describe('secrecy', () => {
    /** Every device's whole snapshot, as the text a devtools panel would show. */
    const seenBy = (
      h: ReturnType<typeof makeHarness>,
      actors: readonly LiveSessionActor[],
    ) => actors.map((actor) => JSON.stringify(h.snapshot(actor)));
    const quietly = async (
      h: ReturnType<typeof makeHarness>,
      actors: readonly LiveSessionActor[],
      act: () => Promise<unknown>,
    ) => {
      const before = seenBy(h, actors);
      const revision = h.runtime.revision;
      (h.publisher.publishEvent as jest.Mock).mockClear();
      (h.observers.notifyRuntimeMutated as jest.Mock).mockClear();
      await act();
      expect(seenBy(h, actors)).toEqual(before);
      expect(h.runtime.revision).toBe(revision);
      expect(h.publisher.publishEvent).not.toHaveBeenCalled();
      expect(h.observers.notifyRuntimeMutated).not.toHaveBeenCalled();
    };

    it('tells nobody an answer was picked, moved or not sent yet', async () => {
      const h = openItem();
      const others = [READER, ...OTHERS];
      await quietly(h, others, () => h.pick(ANSWERER, WRONG_OPTION));
      await quietly(h, others, () => h.pick(ANSWERER, RIGHT));
      expect(h.snapshot(ANSWERER).ryoOwnChoice).toEqual({
        role: 'answering',
        answerSent: false,
        optionId: RIGHT,
      });
    });

    it('tells nobody the reader changed their mind during the minute', async () => {
      const h = openItem();
      await h.decide(READER, 'steal');
      const others = [ANSWERER, ...OTHERS];
      await quietly(h, others, () => h.reread(READER, 'trust'));
      await quietly(h, others, () => h.reread(READER, 'steal'));
      await quietly(h, others, () => h.reread(READER, 'trust'));
      expect(h.snapshot(READER).ryoOwnChoice).toEqual({
        role: 'deciding',
        decision: 'trust',
      });
      // …and not afterwards either: the confrontation opens on the last word
      // with no trace of the ones before it.
      await h.send(ANSWERER, RIGHT, 'know');
      expect(h.snapshot(CONTROLLER_ACTOR).modeState).toMatchObject({
        confrontationRead: 'trust',
        confrontationReadChanged: false,
      });
    });

    it('shows a sent answer and its secret to its owner alone until the reveal', async () => {
      const h = openItem();
      await h.send(ANSWERER, WRONG_OPTION, 'guess');
      const hidden = [
        '"guess"',
        '"know"',
        'secret',
        'ryoOwnChoice":{"role":"answering"',
        'selectedAnswer',
        'correctOptionId',
      ];
      const check = () => {
        for (const text of seenBy(h, [READER, ...OTHERS])) {
          expect(hidden.filter((word) => text.includes(word))).toEqual([]);
        }
        expect(h.snapshot(ANSWERER).ryoOwnChoice).toEqual({
          role: 'answering',
          answerSent: true,
          optionId: WRONG_OPTION,
          secret: 'guess',
        });
      };
      check();
      await h.decide(READER, 'steal');
      check();
      await h.command(READER, RYO_CHANGE_READ_COMMAND, { decision: 'trust' });
      check();
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h).secret).toBe('guess');
      expect(h.snapshot(ANSWERER).ryoOwnChoice).toBeUndefined();
    });

    it('shows the read to its owner alone until the confrontation', async () => {
      const h = openItem();
      await h.decide(READER, 'steal');
      for (const text of seenBy(h, [ANSWERER, ...OTHERS])) {
        expect(text).not.toMatch(/steal|trust|confrontationRead/i);
      }
      await h.send(ANSWERER, RIGHT, 'know');
      expect(JSON.stringify(h.snapshot(ANSWERER))).toContain(
        '"confrontationRead":"steal"',
      );
    });

    it('lets go of the picks once the item settles', async () => {
      const h = openItem();
      await h.pick(ANSWERER, RIGHT);
      await h.decide(READER, 'steal');
      await h.reread(READER, 'trust');
      await h.send(ANSWERER, WRONG_OPTION, 'know');
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(h.runtime.serialize().privateChoices).toBeNull();
      expect(outcomeOf(h)).toMatchObject({ decision: 'trust', correct: false });
    });

    it('never projects a round field nobody listed', () => {
      expect(
        RYO_GAMEPLAY_PLUGIN.projectRoundState({
          phase: 'collecting',
          itemIndex: 0,
          answeringTeamId: TEAM_A,
          opposingTeamId: TEAM_B,
          somethingPrivate: 'x',
        }),
      ).not.toHaveProperty('somethingPrivate');
    });
  });

  describe('who may do what', () => {
    it('refuses everybody but the holder, a foreign option and another item', async () => {
      const h = openItem();
      expect(await rejectionCode(h.pick(player(A_MATE), RIGHT))).toBe(
        'RYO_NOT_ASSIGNED_PARTICIPANT',
      );
      expect(await rejectionCode(h.pick(READER, RIGHT))).toBe(
        'RYO_NOT_ASSIGNED_PARTICIPANT',
      );
      expect(await rejectionCode(h.pick(CONTROLLER_ACTOR, RIGHT))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
      expect(await rejectionCode(h.pick(ANSWERER, 'made-up'))).toBe(
        'INVALID_RYO_SUBMISSION',
      );
      expect(await rejectionCode(h.send(ANSWERER, 'made-up', 'know'))).toBe(
        'INVALID_RYO_SUBMISSION',
      );
      expect(await rejectionCode(h.pick(ANSWERER, RIGHT, 1))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
      // A first read is public that it happened, so it is never kept quietly.
      expect(await rejectionCode(h.reread(READER, 'steal'))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
      expect(h.runtime.serialize().privateChoices ?? null).toBeNull();
    });

    it('refuses a pick during the count, after the minute and while paused', async () => {
      const h = makeHarness();
      h.activate(T0);
      h.setNow(new Date(visibleAt.getTime() - 1));
      expect(await rejectionCode(h.pick(ANSWERER, RIGHT))).toBe(
        'RYO_ITEM_NOT_STARTED',
      );
      h.setNow(visibleAt);
      h.runtime.suspend('cmd-suspend', CONTROLLER, h.now);
      expect(await rejectionCode(h.pick(ANSWERER, RIGHT))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
      h.runtime.resumeFromSuspension('cmd-resume', CONTROLLER, h.now);
      after(h, RYO_TIMER_SECONDS * 1000);
      expect(await rejectionCode(h.pick(ANSWERER, RIGHT))).toBe(
        'RYO_CHOICE_UNAVAILABLE',
      );
    });

    it('keeps a sent answer final', async () => {
      const h = openItem();
      await h.send(ANSWERER, RIGHT, 'know');
      expect(await rejectionCode(h.pick(ANSWERER, WRONG_OPTION))).toBe(
        'SUBMISSION_POLICY_VIOLATION',
      );
      const { interaction, id } = h.runtime.serialize().activeRound!;
      expect(
        await rejectionCode(
          h.interactions.withdraw({
            sessionId: SESSION_ID,
            roundId: id,
            actor: ANSWERER,
            commandId: 'withdraw',
            expectedSessionRevision: h.session.revision,
            expectedRuntimeRevision: h.runtime.revision,
            expectedInteractionRevision: interaction!.revision,
            submissionId: interaction!.submissions[0].id,
          }),
        ),
      ).toBe('SUBMISSION_POLICY_VIOLATION');
    });

    it('accepts an answer from a page loaded before the secret existed', async () => {
      const h = openItem();
      await h.answer(ANSWERER, RIGHT);
      await h.decide(READER, 'steal');
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h)).toMatchObject({ secret: null, correct: true });
    });
  });

  describe('a player who left', () => {
    /** The absence handoff, as `ReassignTeamActions` writes it. */
    const leaves = (h: ReturnType<typeof makeHarness>, gone: string) => {
      h.setSession([gone]);
      const state = h.runtime.serialize();
      const next = reassignUnavailableActions(
        parseTeamActionAssignments(state.runtimeState.teamActionJson),
        ALL_CONNECTED.map((entry) => ({
          ...entry,
          connected: entry.participantId !== gone,
        })),
        h.now,
      ).state;
      h.runtime.applyModeState({
        commandId: `leave-${gone}`,
        actorId: 'system',
        runtimeState: {
          ...state.runtimeState,
          teamActionJson: serializeTeamActionAssignments(next),
        },
        roundState: state.activeRound!.modeState,
        eventType: 'team-action-reassigned',
        eventPayload: {},
        now: h.now,
        sessionRevision: h.session.revision,
      });
    };

    it('leaves an unsent answer to the replacement, who can change and send it', async () => {
      const h = openItem();
      await h.pick(ANSWERER, WRONG_OPTION);
      leaves(h, A_CAPTAIN);
      expect(h.snapshot(player(A_MATE)).ryoOwnChoice).toEqual({
        role: 'answering',
        answerSent: false,
        optionId: WRONG_OPTION,
      });
      await h.decide(READER, 'steal');
      await h.send(player(A_MATE), RIGHT, 'know');
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h)).toMatchObject({
        correct: true,
        answererParticipantId: A_MATE,
      });
    });

    it('leaves a sent answer sent, with its secret still hidden from the replacement', async () => {
      const h = openItem();
      await h.send(ANSWERER, RIGHT, 'guess');
      leaves(h, A_CAPTAIN);
      expect(h.snapshot(player(A_MATE)).ryoOwnChoice).toEqual({
        role: 'answering',
        answerSent: true,
      });
      expect(
        await rejectionCode(h.send(player(A_MATE), WRONG_OPTION, 'know')),
      ).toBe('SUBMISSION_POLICY_VIOLATION');
      await h.decide(READER, 'steal');
      await h.command(READER, RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h)).toMatchObject({
        answererParticipantId: A_CAPTAIN,
        secret: 'guess',
      });
    });

    it('hands the read over, in the minute and in the confrontation', async () => {
      const h = openItem();
      await h.decide(READER, 'steal');
      leaves(h, B_ONE);
      expect(h.snapshot(player(B_TWO)).ryoOwnChoice).toEqual({
        role: 'deciding',
        decision: 'steal',
      });
      await h.reread(player(B_TWO), 'trust');
      await h.send(ANSWERER, WRONG_OPTION, 'know');
      expect(h.runtime.serialize().runtimeState.confrontationReaderId).toBe(
        B_TWO,
      );
      await h.command(player(B_TWO), RYO_LOCK_READ_COMMAND);
      expect(outcomeOf(h)).toMatchObject({
        decision: 'trust',
        deciderParticipantId: B_TWO,
      });
    });
  });
});

function outcomeSoFar(h: ReturnType<typeof makeHarness>) {
  return h.runtime.serialize().activeRound!.interaction!.outcome;
}

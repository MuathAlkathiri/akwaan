import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { SetTeamCaptain } from '../../live-game-sessions/application/live-participant.use-cases';
import { GameplayRuntimeExecutor } from '../../live-game-sessions/application/gameplay-runtime.executor';
import {
  ResumeSuspendedGameplayRuntime,
  SuspendGameplayRuntime,
} from '../../live-game-sessions/application/gameplay-runtime.lifecycle';
import { pendingDeadline } from '../../live-game-sessions/application/gameplay-deadline.scheduler';
import { ReassignTeamActions } from '../../live-game-sessions/application/reassign-team-actions.use-case';
import {
  GameplayRuntime,
  GameplayRuntimeState,
} from '../../live-game-sessions/domain/gameplay-runtime';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../../live-game-sessions/domain/live-game-session';
import { CORE_TIMED_TURNS_MODE } from '../../live-game-sessions/domain/live-game-mode.registry';
import {
  openRyoItemAssignments,
  RYO_GAMEPLAY_PLUGIN,
  RYO_MODE_KEY,
} from '../../live-game-sessions/domain/ryo-gameplay.plugin';
import {
  buildTeamRotations,
  createTeamActionAssignmentState,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
} from '../../live-game-sessions/domain/team-action-assignment';
import { Match } from '../domain/match';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
} from '../domain/match.constants';
import { MatchChallengePauseUseCases } from './match-challenge-pause.use-cases';

/**
 * A room pauses «اقرأ خصمك», changes the captain from the board, and resumes
 * (seen on production, 2026-12-30: three changes, none of them reached the
 * challenge). Everything below is the real code; only storage is faked.
 */
const T0 = new Date('2026-12-30T18:00:00.000Z');
const HOST = 'host';
const SLOT = WorldChallengeSlotKey.SLOT_2;
const PLAYERS = { 'team-a': ['a1', 'a2', 'a3'], 'team-b': ['b1', 'b2'] };

const item = (index: number) => ({
  id: `item-${index}`,
  itemIndex: index,
  prompt: { ar: `سؤال ${index + 1}` },
  answerMode: 'multiple_choice',
  correctOptionId: `item-${index}-opt-2`,
  options: [
    { id: `item-${index}-opt-1`, label: { ar: 'خيار 1' } },
    { id: `item-${index}-opt-2`, label: { ar: 'خيار 2' } },
  ],
});

function room() {
  let now = T0;
  const clock = { now: () => now };
  const away = new Set<string>();

  let session: LiveGameSessionState = {
    id: 'session-1',
    modeKey: CORE_TIMED_TURNS_MODE.key,
    modeVersion: CORE_TIMED_TURNS_MODE.version,
    status: 'active',
    controllerActorId: HOST,
    teams: Object.entries(PLAYERS).map(([id, players]) => ({
      id,
      name: id,
      active: true,
      captainParticipantId: players[0],
      clock: { allocatedMs: 120_000, consumedMs: 0, running: false },
    })),
    participants: Object.entries(PLAYERS).flatMap(([teamId, players]) =>
      players.map((id) => ({
        id,
        actorId: `actor-${id}`,
        displayName: id,
        normalizedDisplayName: id,
        role: 'team-player',
        teamId,
        ready: true,
        joinedAt: T0,
        connected: true,
        connectedDeviceCount: 1,
        lastSeenAt: T0,
        credentialVersion: 1,
      })),
    ),
    currentRound: 1,
    turnHistory: [],
    processedCommandIds: [],
    createdAt: T0,
    lastTransitionAt: T0,
    expiresAt: new Date(T0.getTime() + 86_400_000),
    revision: 1,
  } as unknown as LiveGameSessionState;

  const participants = Object.entries(PLAYERS).flatMap(([teamId, players]) =>
    players.map((participantId) => ({
      participantId,
      teamId,
      connected: true,
    })),
  );
  const opened = openRyoItemAssignments({
    state: createTeamActionAssignmentState(
      buildTeamRotations({
        teams: ['team-a', 'team-b'],
        participants,
        randomIndex: () => 0,
        captains: { 'team-a': 'a1', 'team-b': 'b1' },
      }),
    ),
    answeringTeamId: 'team-a',
    opposingTeamId: 'team-b',
    participants,
    now: T0,
  });
  const built = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: 'session-1',
    plugin: RYO_GAMEPLAY_PLUGIN,
    commandId: 'create',
    actorId: HOST,
    now: T0,
    expiresAt: new Date(T0.getTime() + 86_400_000),
    initialState: {
      challengeId: 'challenge-1',
      worldId: 'w1',
      slotKey: SLOT,
      currentItemIndex: 0,
      startingTeamId: 'team-a',
      phase: 'intro',
      itemsJson: JSON.stringify([item(0), item(1), item(2)]),
      teamIdsJson: JSON.stringify(['team-a', 'team-b']),
      scoreEventsJson: '[]',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(opened.state),
    },
  });
  built.start('start', HOST, T0);
  const round = built.createRound(
    {
      commandId: 'round',
      actorId: HOST,
      activeTeamId: 'team-a',
      activeParticipantId: 'a1',
    },
    T0,
  );
  built.startRound(round.id, 'round-start', HOST, T0);
  built.prepareInteraction(
    RYO_GAMEPLAY_PLUGIN.interaction!.preparePrompt(
      {
        sessionId: 'session-1',
        runtimeId: 'runtime-1',
        activeTeamId: 'team-a',
        awaitingPresentationActivation: true,
      },
      {
        itemJson: JSON.stringify(item(0)),
        opposingTeamId: 'team-b',
        answererParticipantId: opened.answererParticipantId,
        deciderParticipantId: opened.deciderParticipantId,
      },
      T0,
    ),
    'prepare',
    HOST,
    T0,
  );
  let runtime: GameplayRuntimeState = built.serialize();
  let runtimeSaves = 0;

  const worldIds = ['w1', 'w2', 'w3'];
  let match = Match.createUnified({
    liveSessionId: 'session-1',
    teams: [
      { id: 'team-a', name: 'أ' },
      { id: 'team-b', name: 'ب' },
    ],
    occurrences: worldIds.map((worldId, index) => ({
      occurrenceIndex: index,
      worldId,
      selectedScopeIds: ['a', 'b', 'c', 'd'].map((s) => `${index}-${s}`),
    })),
    boardPositions: worldIds.flatMap((worldId, index) =>
      MATCH_SLOT_ORDER.map((slotKey) => ({
        occurrenceIndex: index,
        worldId,
        slotKey,
        challengeTypeId: 'type-ryo',
        challengeTypeSlug: RYO_MODE_KEY,
        displayName: 'اقرأ خصمك',
      })),
    ),
    coinToss: { winnerTeamId: 'team-a', roll: 0.2, resolvedAt: T0 },
    now: T0,
  });
  match.launchChallenge({
    commandId: 'launch',
    now: T0,
    occurrenceIndex: 0,
    slotKey: SLOT,
    challengeKey: RYO_MODE_KEY,
    runtimeId: 'runtime-1',
    contentItemIds: ['q1', 'q2', 'q3'],
    launchability: MatchSlotLaunchability.LAUNCHABLE,
  });

  const sessions = {
    findById: () => {
      const restored = LiveGameSession.restore(
        structuredClone(session),
        CORE_TIMED_TURNS_MODE,
      );
      restored.applyPresence(
        new Map(
          participants.map(({ participantId }) => [
            participantId,
            {
              connected: !away.has(participantId),
              connectedDeviceCount: away.has(participantId) ? 0 : 1,
              lastSeenAt: T0,
            },
          ]),
        ),
      );
      return Promise.resolve(restored);
    },
    save: (next: LiveGameSession) => {
      session = structuredClone(next.serialize());
      return Promise.resolve();
    },
  };
  const runtimes = {
    findBySessionId: () =>
      Promise.resolve(
        GameplayRuntime.restore(structuredClone(runtime), RYO_GAMEPLAY_PLUGIN),
      ),
    save: (next: GameplayRuntime) => {
      runtimeSaves += 1;
      runtime = structuredClone(next.serialize());
      return Promise.resolve();
    },
  };
  const matches = {
    findActiveBySessionId: () =>
      Promise.resolve(Match.restore(match.serialize(), [])),
    save: (next: Match) => {
      match = next;
      return Promise.resolve();
    },
  };
  const publisher = { publish: jest.fn(), publishEvent: jest.fn() } as never;
  const snapshots = {
    toSnapshot: () => ({ availableActions: [] }),
  } as never;
  const executor = new GameplayRuntimeExecutor(
    runtimes as never,
    sessions as never,
    clock,
    snapshots,
    { toSnapshot: () => ({}) } as never,
    publisher,
    {
      notifyRuntimeMutated: () => Promise.resolve(),
      enrichSnapshot: (value: unknown) => Promise.resolve(value),
    } as never,
  );
  const reassign = new ReassignTeamActions(
    sessions as never,
    runtimes as never,
    clock,
    snapshots,
    publisher,
  );
  const captains = new SetTeamCaptain(
    sessions as never,
    clock,
    snapshots,
    publisher,
    reassign,
  );
  const pauses = new MatchChallengePauseUseCases(
    matches as never,
    sessions as never,
    runtimes as never,
    clock,
    new SuspendGameplayRuntime(executor),
    new ResumeSuspendedGameplayRuntime(executor),
    { publish: jest.fn() } as never,
    { releaseUnseen: () => Promise.resolve(0) } as never,
    {} as never,
    reassign,
    { onPaused: () => undefined } as never,
  );
  let sequence = 0;
  const holder = (action: string) =>
    parseTeamActionAssignments(
      runtime.runtimeState.teamActionJson,
    ).assignments.find((held) => held.action === action)!;
  return {
    away,
    reassign,
    after: (ms: number) => {
      now = new Date(now.getTime() + ms);
    },
    now: () => now,
    pause: () =>
      pauses.pause({
        sessionId: 'session-1',
        actorId: HOST,
        commandId: `pause-${(sequence += 1)}`,
        expectedMatchRevision: match.revision,
      }),
    resume: () =>
      pauses.resume({
        sessionId: 'session-1',
        actorId: HOST,
        commandId: `resume-${(sequence += 1)}`,
        expectedMatchRevision: match.revision,
        occurrenceIndex: 0,
        slotKey: SLOT,
      }),
    captain: (teamId: string, participantId: string | null) =>
      captains.execute({
        sessionId: 'session-1',
        actorId: HOST,
        teamId,
        participantId,
        expectedRevision: session.revision,
        commandId: `captain-${(sequence += 1)}`,
      }),
    runtime: () => runtime,
    runtimeSaves: () => runtimeSaves,
    answerer: () => holder('ryo.answer'),
    decider: () => holder('ryo.decision'),
  };
}

describe('a captain changed while the challenge is paused', () => {
  it('holds the action once the challenge resumes', async () => {
    const r = room();
    expect(r.answerer().participantId).toBe('a1');
    await r.pause();
    await r.captain('team-a', 'a2');
    r.after(60_000);
    await r.resume();
    expect(r.answerer().participantId).toBe('a2');
    expect(r.runtime().activeRound?.activeParticipantId).toBe('a2');
    // The other team is mid-thought and keeps its own.
    expect(r.decider().participantId).toBe('b1');
    // The new captain gets a whole turn, not one that ran out on the board.
    expect(r.answerer().openedAt).toBe(r.now().toISOString());
  });

  it('writes nothing to the paused challenge, and arms no clock', async () => {
    const r = room();
    await r.pause();
    const paused = structuredClone(r.runtime());
    const saves = r.runtimeSaves();
    await r.captain('team-a', 'a2');
    expect(r.runtimeSaves()).toBe(saves);
    expect(r.runtime()).toEqual(paused);
    expect(pendingDeadline(r.runtime())).toBeUndefined();
  });

  it('goes to the last of several changes, in either team', async () => {
    const r = room();
    await r.pause();
    await r.captain('team-a', 'a2');
    await r.captain('team-b', 'b2');
    await r.captain('team-a', 'a1');
    await r.captain('team-a', 'a3');
    await r.resume();
    expect(r.answerer().participantId).toBe('a3');
    expect(r.decider().participantId).toBe('b2');
  });

  it('leaves the challenge alone when the change was taken back', async () => {
    const r = room();
    const before = r.answerer();
    await r.pause();
    await r.captain('team-a', 'a2');
    await r.captain('team-a', 'a1');
    await r.resume();
    expect(r.answerer()).toEqual(before);
  });

  it('replaces a captain who disconnected during the pause', async () => {
    const r = room();
    await r.pause();
    r.away.add('a1');
    await r.captain('team-a', 'a3');
    await r.resume();
    expect(r.answerer().participantId).toBe('a3');
  });

  it('gives a teammate the turn when the new captain is the one who left', async () => {
    const r = room();
    await r.pause();
    await r.captain('team-a', 'a2');
    r.away.add('a1').add('a2');
    await r.resume();
    expect(r.answerer().participantId).toBe('a3');
  });

  it('hands over after the resume when a captain left and nobody was named', async () => {
    const r = room();
    await r.pause();
    r.away.add('a1');
    r.after(60_000);
    await r.resume();
    expect(['a2', 'a3']).toContain(r.answerer().participantId);
  });

  it('does not refuse a phone that connects while the challenge is paused', async () => {
    // Connecting runs the same reassignment, and its refusal used to put the
    // arriving phone straight back out of the room.
    const r = room();
    await r.pause();
    r.away.add('a1');
    r.after(60_000);
    await expect(r.reassign.forSession('session-1')).resolves.toEqual([]);
  });
});

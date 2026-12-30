import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { Match } from '../domain/match';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchSlotStatus,
  MatchStage,
} from '../domain/match.constants';
import { MatchChallengePauseUseCases } from './match-challenge-pause.use-cases';

const NOW = new Date('2026-12-21T10:00:00.000Z');
const TEAM_A = { id: 'team-a', name: 'أ' };
const TEAM_B = { id: 'team-b', name: 'ب' };

function matchInChallenge(): Match {
  const worldIds = ['w1', 'w2', 'w3'];
  const match = Match.createUnified({
    liveSessionId: 'session-1',
    teams: [TEAM_A, TEAM_B],
    occurrences: worldIds.map((worldId, index) => ({
      occurrenceIndex: index,
      worldId,
      selectedScopeIds: ['a', 'b', 'c', 'd'].map((s) => `scope-${index}-${s}`),
    })),
    boardPositions: worldIds.flatMap((worldId, index) =>
      MATCH_SLOT_ORDER.map((slotKey) => ({
        occurrenceIndex: index,
        worldId,
        slotKey,
        challengeTypeId: 'type-bomb',
        challengeTypeSlug: 'bomb',
        displayName: 'القنبلة',
      })),
    ),
    coinToss: { winnerTeamId: TEAM_A.id, roll: 0.2, resolvedAt: NOW },
    now: NOW,
  });
  match.launchChallenge({
    commandId: 'launch',
    now: NOW,
    occurrenceIndex: 0,
    slotKey: WorldChallengeSlotKey.SLOT_2,
    challengeKey: 'bomb',
    runtimeId: 'runtime-1',
    contentItemIds: ['q1', 'q2', 'q3', 'q4'],
    launchability: MatchSlotLaunchability.LAUNCHABLE,
  });
  return match;
}

function harness(options: { runtimeStatus?: string } = {}) {
  let stored = matchInChallenge();
  let clock = NOW;
  const runtime = {
    id: 'runtime-1',
    revision: 4,
    status: options.runtimeStatus ?? 'round-active',
    isSuspended: false,
    get isTerminal() {
      return ['completed', 'cancelled'].includes(this.status);
    },
  };
  // A clock that was running for team A (القنبلة's session clock).
  const teamClock = {
    running: true,
    startedAt: NOW,
    allocatedMs: 45_000,
    consumedMs: 0,
  };
  const session = {
    revision: 10,
    controllerActorId: 'host-1',
    pauseTurn: jest.fn(() => {
      teamClock.running = false;
    }),
    resumeTurn: jest.fn(() => {
      teamClock.running = true;
    }),
    completeCommand: jest.fn(),
    serialize: () => ({
      status: 'active',
      activeTeamId: TEAM_A.id,
      teams: [{ id: TEAM_A.id, clock: teamClock }],
    }),
  };
  const matches = {
    findActiveBySessionId: jest.fn(() =>
      Promise.resolve(Match.restore(stored.serialize(), [])),
    ),
    save: jest.fn((match: Match) => {
      stored = match;
      return Promise.resolve();
    }),
  };
  const sessions = {
    findById: jest.fn(() => Promise.resolve(session)),
    save: jest.fn(() => Promise.resolve()),
  };
  const runtimes = {
    findBySessionId: jest.fn(() => Promise.resolve(runtime)),
  };
  const suspend = {
    execute: jest.fn(() => {
      runtime.isSuspended = true;
      runtime.revision += 1;
      return Promise.resolve({});
    }),
  };
  const resume = {
    execute: jest.fn(() => {
      runtime.isSuspended = false;
      runtime.revision += 1;
      return Promise.resolve({});
    }),
  };
  const releaseUnseen = jest.fn(() => Promise.resolve(0));
  // The pause path must never draw content or launch anything.
  const matchUseCases = new Proxy(
    {},
    {
      get: (_target, name) => () => {
        throw new Error(`MatchUseCases.${String(name)} must not be called`);
      },
    },
  );
  const onPaused = jest.fn();
  const useCases = new MatchChallengePauseUseCases(
    matches as never,
    sessions as never,
    runtimes as never,
    { now: () => clock },
    suspend as never,
    resume as never,
    { publish: jest.fn() } as never,
    { releaseUnseen } as never,
    matchUseCases as never,
    {
      retargetCaptain: () => Promise.resolve([]),
      forSession: () => Promise.resolve([]),
    } as never,
    { onPaused } as never,
  );
  return {
    useCases,
    stored: () => stored,
    runtime,
    session,
    suspend,
    resume,
    releaseUnseen,
    onPaused,
    advance: (ms: number) => {
      clock = new Date(clock.getTime() + ms);
    },
  };
}

describe('MatchChallengePauseUseCases', () => {
  it('pause → resume keeps the same runtime, questions and clock owner', async () => {
    const h = harness();
    const match = await h.useCases.pause({
      sessionId: 'session-1',
      actorId: 'host-1',
      commandId: 'pause-1',
      expectedMatchRevision: 1,
    });
    expect(h.suspend.execute).toHaveBeenCalledTimes(1);
    expect(h.session.pauseTurn).toHaveBeenCalledTimes(1);
    expect(match.stage).toBe(MatchStage.BOARD);
    expect(h.onPaused).toHaveBeenCalledWith(match);
    expect(h.stored().pausedChallenge).toMatchObject({
      runtimeId: 'runtime-1',
      contentItemIds: ['q1', 'q2', 'q3', 'q4'],
      sessionClock: { teamId: TEAM_A.id, startsInMs: 0 },
    });

    h.advance(300_000);
    const resumed = await h.useCases.resume({
      sessionId: 'session-1',
      actorId: 'host-1',
      commandId: 'resume-1',
      expectedMatchRevision: h.stored().revision,
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
    });
    expect(resumed.stage).toBe(MatchStage.CHALLENGE);
    expect(resumed.currentChallenge).toMatchObject({
      runtimeId: 'runtime-1',
      contentItemIds: ['q1', 'q2', 'q3', 'q4'],
    });
    expect(h.session.resumeTurn).toHaveBeenCalledTimes(1);
    expect(h.resume.execute).toHaveBeenCalledTimes(1);
    expect(h.runtime.isSuspended).toBe(false);
    expect(h.releaseUnseen).not.toHaveBeenCalled();
  });

  it('refuses a pause from anyone but the host', async () => {
    const h = harness();
    await expect(
      h.useCases.pause({
        sessionId: 'session-1',
        actorId: 'someone-else',
        commandId: 'pause-1',
        expectedMatchRevision: 1,
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(h.stored().stage).toBe(MatchStage.CHALLENGE);
  });

  it('releases the position when the paused runtime has ended meanwhile', async () => {
    const h = harness();
    await h.useCases.pause({
      sessionId: 'session-1',
      actorId: 'host-1',
      commandId: 'pause-1',
      expectedMatchRevision: 1,
    });
    h.runtime.status = 'cancelled';
    const match = await h.useCases.resume({
      sessionId: 'session-1',
      actorId: 'host-1',
      commandId: 'resume-1',
      expectedMatchRevision: h.stored().revision,
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
    });
    expect(match.stage).toBe(MatchStage.BOARD);
    expect(match.pausedChallenge).toBeUndefined();
    expect(match.occurrences[0].slots[WorldChallengeSlotKey.SLOT_2]).toEqual({
      status: MatchSlotStatus.AVAILABLE,
    });
    expect(h.resume.execute).not.toHaveBeenCalled();
    expect(h.releaseUnseen).toHaveBeenCalledTimes(1);
  });
});

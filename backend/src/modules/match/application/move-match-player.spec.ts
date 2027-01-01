import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import {
  AssignParticipantTeam,
  ChooseOwnTeam,
  MoveParticipantDuringMatch,
} from '../../live-game-sessions/application/live-participant.use-cases';
import { CORE_TIMED_TURNS_MODE } from '../../live-game-sessions/domain/live-game-mode.registry';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../../live-game-sessions/domain/live-game-session';
import { LiveSessionConcurrencyError } from '../../live-game-sessions/domain/live-session.errors';
import { Match } from '../domain/match';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchStage,
} from '../domain/match.constants';
import { matchPicker } from './match-picker';
import { MoveMatchPlayer } from './move-match-player.use-case';

const T0 = new Date('2026-12-30T18:00:00.000Z');
const HOST = 'host';
const SLOT = WorldChallengeSlotKey.SLOT_2;
const clock = { now: () => T0 };

function room(
  players: Record<string, string[]> = {
    'team-a': ['a1', 'a2', 'a3'],
    'team-b': ['b1', 'b2'],
  },
) {
  const away = new Set<string>();
  let session = {
    id: 'session-1',
    modeKey: CORE_TIMED_TURNS_MODE.key,
    modeVersion: CORE_TIMED_TURNS_MODE.version,
    status: 'active',
    controllerActorId: HOST,
    teams: Object.entries(players).map(([id, [captain]]) => ({
      id,
      name: id,
      active: true,
      captainParticipantId: captain,
      clock: { allocatedMs: 120_000, consumedMs: 0, running: false },
    })),
    participants: Object.entries(players).flatMap(([teamId, ids]) =>
      ids.map((id) => ({
        id,
        displayName: id,
        normalizedDisplayName: id,
        role: 'team-player',
        teamId,
        ready: true,
        joinedAt: T0,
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
  const load = () => {
    const restored = LiveGameSession.restore(
      structuredClone(session),
      CORE_TIMED_TURNS_MODE,
    );
    restored.applyPresence(
      new Map(
        session.participants.map(({ id }) => [
          id,
          {
            connected: !away.has(id),
            connectedDeviceCount: away.has(id) ? 0 : 1,
            lastSeenAt: T0,
          },
        ]),
      ),
    );
    return restored;
  };
  let losesRace = 0;
  const sessions = {
    findById: () => Promise.resolve(load()),
    save: (next: LiveGameSession) => {
      if (losesRace > 0) {
        losesRace -= 1;
        return Promise.reject(new LiveSessionConcurrencyError());
      }
      session = structuredClone(next.serialize());
      return Promise.resolve();
    },
  };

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
        challengeTypeSlug: 'read-your-opponent',
        displayName: 'اقرأ خصمك',
      })),
    ),
    coinToss: { winnerTeamId: 'team-a', roll: 0.2, resolvedAt: T0 },
    now: T0,
  });
  const matches = {
    findActiveBySessionId: () =>
      Promise.resolve(Match.restore(match.serialize(), [])),
    save: (next: Match, expected: number) => {
      if (expected !== match.revision) throw new Error('stale');
      match = Match.restore(next.serialize(), []);
      return Promise.resolve();
    },
  };
  const access = {
    findCurrentBySessionId: () => Promise.resolve(undefined),
  } as never;
  const snapshots = {
    toSnapshot: () => ({ sessionId: 'session-1' }),
  } as never;
  const publisher = { publish: jest.fn(), publishEvent: jest.fn() };
  const notifier = { publish: jest.fn() };
  const useCase = new MoveMatchPlayer(
    matches as never,
    new MoveParticipantDuringMatch(
      sessions as never,
      clock,
      snapshots,
      publisher as never,
      access,
    ),
    notifier as never,
  );
  let sequence = 0;
  const teamOf = (id: string) =>
    session.participants.find((person) => person.id === id)?.teamId;
  return {
    away,
    publisher,
    notifier,
    teamOf,
    load,
    match: () => match,
    captainOf: (id: string) =>
      session.teams.find((team) => team.id === id)?.captainParticipantId,
    loseRace: (times: number) => (losesRace = times),
    edit: (change: (current: Match) => void) => change(match),
    force: (patch: object) => {
      match = Match.restore({ ...match.serialize(), ...patch } as never, []);
    },
    move: (participantId: string, teamId: string, actorId = HOST) =>
      useCase.execute({
        sessionId: 'session-1',
        actorId,
        participantId,
        teamId,
        commandId: `move-${(sequence += 1)}`,
        expectedMatchRevision: match.revision,
      }),
    chooseOwn: (participantId: string, teamId: string) =>
      new ChooseOwnTeam(
        sessions as never,
        clock,
        snapshots,
        publisher as never,
        access,
      ).execute({
        actor: {
          kind: 'participant',
          actorId: participantId,
          participantId,
          sessionId: 'session-1',
          role: 'team-player',
          credentialVersion: 1,
        },
        teamId,
        expectedRevision: session.revision,
        commandId: 'own',
      }),
    lobbyRoute: (participantId: string, teamId: string) =>
      new AssignParticipantTeam(
        sessions as never,
        clock,
        snapshots,
        publisher as never,
        access,
      ).execute({
        sessionId: 'session-1',
        actorId: HOST,
        participantId,
        teamId,
        expectedRevision: session.revision,
        commandId: 'lobby',
      }),
  };
}

const launch = (match: Match) =>
  match.launchChallenge({
    commandId: 'launch',
    now: T0,
    occurrenceIndex: 0,
    slotKey: SLOT,
    challengeKey: 'read-your-opponent',
    runtimeId: 'runtime-1',
    contentItemIds: ['q1'],
    launchability: MatchSlotLaunchability.LAUNCHABLE,
  });

describe('the host moves a player between challenges', () => {
  it('moves them on the board and tells every screen', async () => {
    const r = room();
    await r.move('a2', 'team-b');
    expect(r.teamOf('a2')).toBe('team-b');
    expect(r.captainOf('team-a')).toBe('a1');
    expect(r.publisher.publish).toHaveBeenCalledWith(
      'live-session:participant-team-changed',
      expect.anything(),
      { participantId: 'a2' },
    );
    expect(r.notifier.publish).toHaveBeenCalledWith(
      expect.anything(),
      'player-moved',
    );
  });

  it('moves them from the result screen, and leaves the results alone', async () => {
    const r = room();
    const results = [
      {
        id: 'r1',
        winnerTeamId: 'team-a',
        selectedScopeIds: [],
        contentItemIds: [],
        matchPoints: [{ teamId: 'team-a', points: 1 }],
        mechanicScoreEvents: [],
        scoreEventIds: [],
        double: { consumedTeamIds: [], appliedTeamId: null },
      },
    ];
    r.force({
      stage: MatchStage.CHALLENGE_RESULT,
      challengeResults: results,
      pendingResultId: 'r1',
    });
    const before = r.match().serialize();
    await r.move('a2', 'team-b');
    const after = r.match().serialize();
    expect(r.teamOf('a2')).toBe('team-b');
    expect(after.challengeResults).toEqual(before.challengeResults);
    expect(after.scoreEvents).toEqual(before.scoreEvents);
    expect(after.stage).toBe(MatchStage.CHALLENGE_RESULT);
    expect(after.playerMoves).toEqual([
      { participantId: 'a2', fromTeamId: 'team-a', resultsBefore: 1 },
    ]);
  });

  it('leaves the old team without its captain, and the new one with its own', async () => {
    const r = room();
    await r.move('a1', 'team-b');
    expect(r.captainOf('team-a')).toBeUndefined();
    expect(r.captainOf('team-b')).toBe('b1');
    // The picking turn stays with the team, and reads the new roster.
    const { pickingTeamId, picker } = matchPicker(
      r.match(),
      r.load().serialize(),
    );
    expect(pickingTeamId).toBe('team-a');
    expect(['a2', 'a3']).toContain(picker?.participantId);
  });

  it('refuses while a challenge is in play, or paused on the board', async () => {
    const r = room();
    r.edit(launch);
    await expect(r.move('a2', 'team-b')).rejects.toMatchObject({
      response: { code: 'MATCH_MOVE_NOT_BETWEEN_CHALLENGES' },
    });
    r.edit((match) =>
      match.pauseChallenge({
        commandId: 'pause',
        now: T0,
        runtimeId: 'runtime-1',
      }),
    );
    expect(r.match().stage).toBe(MatchStage.BOARD);
    await expect(r.move('a2', 'team-b')).rejects.toMatchObject({
      response: { code: 'MATCH_MOVE_WHILE_PAUSED' },
    });
    expect(r.teamOf('a2')).toBe('team-a');
  });

  it.each([MatchStage.PREFLIGHT, MatchStage.MATCH_COMPLETE])(
    'refuses in %s',
    async (stage) => {
      const r = room();
      r.force({ stage });
      await expect(r.move('a2', 'team-b')).rejects.toMatchObject({
        response: { code: 'MATCH_MOVE_NOT_BETWEEN_CHALLENGES' },
      });
      expect(r.teamOf('a2')).toBe('team-a');
    },
  );

  it('refuses to leave a team with no connected player', async () => {
    const r = room();
    r.away.add('b2');
    await expect(r.move('b1', 'team-a')).rejects.toMatchObject({
      code: 'TEAM_WOULD_BE_EMPTY',
    });
    expect(r.captainOf('team-b')).toBe('b1');
    // The one whose phone is off may go: b1 still plays.
    await r.move('b2', 'team-a');
    expect(r.teamOf('b2')).toBe('team-a');
  });

  it('refuses a full team', async () => {
    const r = room({
      'team-a': ['a1', 'a2'],
      'team-b': ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
    });
    await expect(r.move('a2', 'team-b')).rejects.toMatchObject({
      code: 'TEAM_FULL',
    });
  });

  it('is the host only: no player, by this way or their own', async () => {
    const r = room();
    await expect(r.move('a2', 'team-b', 'a2')).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });
    await expect(r.chooseOwn('a2', 'team-b')).rejects.toMatchObject({
      code: 'INVALID_SESSION_TRANSITION',
    });
    // The lobby's route has no Match to ask, so it stays closed in play too.
    await expect(r.lobbyRoute('a2', 'team-b')).rejects.toMatchObject({
      code: 'INVALID_SESSION_TRANSITION',
    });
    expect(r.teamOf('a2')).toBe('team-a');
  });

  it('makes a challenge prepared at the same moment read the new teams', async () => {
    const r = room();
    const seen = r.match().revision;
    await r.move('a2', 'team-b');
    expect(() => r.match().assertRevision(seen)).toThrow();
  });

  it('still lands when someone joins at the same moment', async () => {
    const r = room();
    r.loseRace(1);
    await r.move('a2', 'team-b');
    expect(r.teamOf('a2')).toBe('team-b');
  });
});

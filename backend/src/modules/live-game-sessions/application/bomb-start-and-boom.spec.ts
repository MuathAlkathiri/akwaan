import { GameplayAuthorization } from './gameplay-authorization';
import { pendingDeadline } from './gameplay-deadline.scheduler';
import { initialBombHolderSetup } from './start-bomb-from-content.use-case';
import { UpdateParticipantPresence } from './update-participant-presence.use-case';
import { PresenceEffectsReconciler } from './presence-effects.reconciler';
import { LiveSessionActor } from './live-session-actor';
import {
  BOMB_BOOM_HOLD_MS,
  BOMB_FINISH_BOOM_COMMAND,
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_MODE_KEY,
} from '../domain/bomb-gameplay.plugin';
import {
  BOMB_START_COMMAND,
  BombHolderSetup,
  bombStartNavigator,
} from '../domain/bomb-holder-setup';
import { GameplayRuntimeState } from '../domain/gameplay-runtime';
import { LiveGameSessionState } from '../domain/live-game-session';

/**
 * Playtest 2026-12-18 fixes for القنبلة and the preflight:
 *
 * - the phone that picked the challenge may press the bomb's Start itself, so
 *   the room does not have to walk to the big screen a second time;
 * - a team with no captain gets a different automatic holder each Bomb;
 * - the final boom stays on screen before the result;
 * - every screen hears when a phone drops, so Start buttons follow presence.
 */
const A = 'team-a';
const B = 'team-b';
const HOST = 'host-1';
const NOW = new Date('2026-01-01T00:00:00.000Z');

const items = [
  {
    prompt: 'س١',
    imageUrl: '/a.webp',
    altText: 'a',
    acceptedAnswers: ['ميسي'],
  },
  {
    prompt: 'س٢',
    imageUrl: '/b.webp',
    altText: 'b',
    acceptedAnswers: ['رونالدو'],
  },
];

interface Roster {
  disconnected?: string[];
  captainA?: string;
}

function session(roster: Roster = {}): LiveGameSessionState {
  const off = roster.disconnected ?? [];
  const player = (id: string, teamId: string) => ({
    id,
    actorId: `actor-${id}`,
    displayName: id,
    role: 'team-player',
    teamId,
    connected: !off.includes(id),
    credentialVersion: 1,
  });
  return {
    controllerActorId: HOST,
    teams: [
      {
        id: A,
        name: 'أ',
        active: true,
        ...(roster.captainA ? { captainParticipantId: roster.captainA } : {}),
      },
      { id: B, name: 'ب', active: true },
    ],
    participants: [
      player('a1', A),
      player('a2', A),
      player('a3', A),
      player('b1', B),
      player('b2', B),
    ],
  } as unknown as LiveGameSessionState;
}

const ready = (startedAt?: string): BombHolderSetup => ({
  ...(startedAt ? { startedAt } : {}),
  teams: [
    {
      teamId: A,
      captainParticipantId: null,
      holderParticipantId: 'a1',
      autoAssigned: true,
    },
    {
      teamId: B,
      captainParticipantId: null,
      holderParticipantId: 'b1',
      autoAssigned: true,
    },
  ],
});

function runtime(
  runtimeState: Record<string, unknown>,
  roundPhase = 'presenting',
): GameplayRuntimeState {
  return {
    id: 'runtime-1',
    sessionId: 'session-1',
    modeKey: BOMB_MODE_KEY,
    modeVersion: 1,
    status: 'round-active',
    presentationActivatedAt: NOW.toISOString(),
    runtimeState: {
      phase: 'ready',
      questionIndex: 0,
      questionsJson: JSON.stringify([{ id: 'q1', prompt: 'س١', items }]),
      ...runtimeState,
    },
    activeRound: {
      id: 'round-1',
      status: 'active',
      modeState: { phase: roundPhase },
    },
  } as unknown as GameplayRuntimeState;
}

const phone = (participantId: string): LiveSessionActor => ({
  kind: 'participant',
  actorId: `actor-${participantId}`,
  sessionId: 'session-1',
  participantId,
  role: 'team-player',
  credentialVersion: 1,
});
const host: LiveSessionActor = { kind: 'user', actorId: HOST };

describe('القنبلة started from the phone that picked it', () => {
  const authorization = new GameplayAuthorization();
  const startAction = `mode:${BOMB_START_COMMAND}`;
  const actionsOf = (
    actor: LiveSessionActor,
    state: GameplayRuntimeState,
    roster?: Roster,
  ) =>
    authorization.availableActions(
      actor,
      session(roster),
      state,
      BOMB_GAMEPLAY_PLUGIN,
    );
  const picked = (extra: Record<string, unknown> = {}) =>
    runtime({
      holderSetupJson: JSON.stringify(ready()),
      pickingTeamId: A,
      pickerParticipantId: 'a2',
      ...extra,
    });

  it('offers Start to the picker once both teams are ready, and to the host', () => {
    const state = picked();
    expect(actionsOf(phone('a2'), state)).toContain(startAction);
    expect(actionsOf(host, state)).toContain(startAction);
    for (const other of ['a1', 'a3', 'b1']) {
      expect(actionsOf(phone(other), state)).not.toContain(startAction);
    }
    expect(
      bombStartNavigator({
        runtimeState: state.runtimeState,
        participants: [
          { participantId: 'a1', teamId: A, connected: true },
          { participantId: 'a2', teamId: A, connected: true },
        ],
        captains: {},
      }),
    ).toEqual({ teamId: A, participantId: 'a2', isCaptain: false });
  });

  it('really lets the picker start, and only once', () => {
    const state = picked();
    expect(
      authorization.can(
        'controller-or-navigator',
        phone('a2'),
        session(),
        state,
      ),
    ).toBe(true);
    const started = picked({
      holderSetupJson: JSON.stringify(ready(NOW.toISOString())),
    });
    expect(actionsOf(phone('a2'), started)).not.toContain(startAction);
    expect(
      authorization.can(
        'controller-or-navigator',
        phone('a2'),
        session(),
        started,
      ),
    ).toBe(false);
  });

  it('waits while a captain is still choosing', () => {
    const choosing: BombHolderSetup = {
      teams: [
        {
          teamId: A,
          captainParticipantId: 'a3',
          holderParticipantId: null,
          autoAssigned: false,
        },
        ready().teams[1],
      ],
    };
    const state = picked({ holderSetupJson: JSON.stringify(choosing) });
    expect(actionsOf(phone('a2'), state)).not.toContain(startAction);
  });

  it('passes to the captain, else the next player, when the picker has left', () => {
    expect(
      actionsOf(phone('a3'), picked(), { disconnected: ['a2'] }),
    ).toContain(startAction);
    expect(
      actionsOf(phone('a1'), picked(), {
        disconnected: ['a2'],
        captainA: 'a1',
      }),
    ).toContain(startAction);
  });

  it('leaves an older Bomb with no picker to the host alone', () => {
    const legacy = runtime({ holderSetupJson: JSON.stringify(ready()) });
    expect(actionsOf(phone('a2'), legacy)).not.toContain(startAction);
    expect(actionsOf(host, legacy)).toContain(startAction);
  });
});

describe('the automatic Bomb holder of a team without a captain', () => {
  it('moves to the next connected player each Bomb challenge', () => {
    const holderOf = (turn: number, roster?: Roster) =>
      initialBombHolderSetup(
        session(roster) as Parameters<typeof initialBombHolderSetup>[0],
        [A, B],
        turn,
      ).teams[0].holderParticipantId;
    expect([0, 1, 2, 3].map((turn) => holderOf(turn))).toEqual([
      'a1',
      'a2',
      'a3',
      'a1',
    ]);
    // A player who is away is skipped, not waited for.
    expect(holderOf(1, { disconnected: ['a2'] })).toBe('a3');
  });
});

describe('the final boom holds the room before the result', () => {
  it('arms the end of the boom, not the spent clock, while it is on screen', () => {
    const boomUntil = new Date(NOW.getTime() + BOMB_BOOM_HOLD_MS).toISOString();
    const spentClock = {
      serialize: () => ({
        status: 'active',
        activeTeamId: A,
        teams: [
          {
            id: A,
            clock: {
              running: true,
              startedAt: new Date(NOW.getTime() - 60_000),
              allocatedMs: 45_000,
              consumedMs: 0,
            },
          },
        ],
      }),
    };
    const during = pendingDeadline(
      runtime({ boomUntil }, 'boom'),
      BOMB_GAMEPLAY_PLUGIN.deadline,
      spentClock,
    );
    expect(during).toMatchObject({
      kind: 'mode-command',
      commandType: BOMB_FINISH_BOOM_COMMAND,
      deadlineAt: boomUntil,
    });
    // Without a boom the spent clock is the deadline, exactly as before.
    expect(
      pendingDeadline(runtime({}), BOMB_GAMEPLAY_PLUGIN.deadline, spentClock),
    ).toMatchObject({ commandType: 'expire-team' });
  });

  it('is ended only by the server', () => {
    const authorization = new GameplayAuthorization();
    const state = runtime({}, 'boom');
    expect(
      authorization.can('internal', host, session(), state, {
        serverOwned: true,
      }),
    ).toBe(true);
    expect(authorization.can('internal', host, session(), state)).toBe(false);
  });
});

describe('a phone dropping during the preflight', () => {
  it('is announced to every screen, so readiness and Start follow it', async () => {
    const publisher = { publish: jest.fn(), publishEvent: jest.fn() };
    const reconciler = new PresenceEffectsReconciler(
      {} as never,
      { now: () => NOW } as never,
      {} as never,
      {} as never,
      {} as never,
      publisher,
      {} as never,
      {} as never,
    );
    const presence = new UpdateParticipantPresence(
      { disconnect: jest.fn(async () => true) } as never,
      { now: () => NOW } as never,
      { forSession: jest.fn(async () => undefined) } as never,
      { forConnection: jest.fn(async () => undefined) } as never,
      reconciler,
      {} as never,
    );

    await presence.disconnected('session-1', 'b1', 'socket-1');

    expect(publisher.publishEvent).toHaveBeenCalledWith(
      'session-1',
      'live-session:participant-presence-changed',
      { participantId: 'b1', presence: 'disconnected' },
    );
  });
});

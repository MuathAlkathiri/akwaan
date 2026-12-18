import {
  CORE_TIMED_TURNS_MODE,
  LiveGameModeRegistry,
} from '../domain/live-game-mode.registry';
import { LiveGameSession } from '../domain/live-game-session';
import { LiveGameSessionRepository } from '../domain/live-game-session.repository';
import {
  LiveSessionConcurrencyError,
  LiveSessionDomainError,
  LiveSessionForbiddenError,
} from '../domain/live-session.errors';
import { PLAYER_AVATAR_KEYS } from '../domain/player-avatars';
import { LiveSessionActor } from './live-session-actor';
import { LiveGameSessionSnapshotMapper } from './live-game-session.snapshot';
import {
  FollowNextSession,
  TAKE_OVER_WINDOW_MS,
  TakeOverPreviousPlayers,
} from './next-session.use-cases';

class MemoryRepository implements LiveGameSessionRepository {
  rows = new Map<string, ReturnType<LiveGameSession['serialize']>>();
  /** Fails the next N saves of a given session, as a racing phone would. */
  conflicts = new Map<string, number>();
  private readonly rules = new LiveGameModeRegistry().resolve(
    CORE_TIMED_TURNS_MODE.key,
    CORE_TIMED_TURNS_MODE.version,
  );

  async create(session: LiveGameSession) {
    this.rows.set(session.id, session.serialize());
  }
  async findById(id: string) {
    const row = this.rows.get(id);
    return row ? LiveGameSession.restore(row, this.rules) : null;
  }
  async findOwnedSessionRefs() {
    return [];
  }
  async findTitleRosters() {
    return [];
  }
  async findSessionIdsInBombCountdown() {
    return [];
  }
  async findRecentlyActiveOwnedSessionIds(
    controllerActorId: string,
    since: Date,
    limit: number,
  ) {
    return [...this.rows.values()]
      .filter(
        (row) =>
          row.controllerActorId === controllerActorId &&
          row.lastTransitionAt.getTime() >= since.getTime(),
      )
      .sort(
        (a, b) => b.lastTransitionAt.getTime() - a.lastTransitionAt.getTime(),
      )
      .slice(0, limit)
      .map((row) => row.id);
  }
  async save(session: LiveGameSession, expectedRevision: number) {
    const pending = this.conflicts.get(session.id) ?? 0;
    if (pending > 0) {
      this.conflicts.set(session.id, pending - 1);
      throw new LiveSessionConcurrencyError();
    }
    const row = this.rows.get(session.id);
    if (!row || row.revision !== expectedRevision) {
      throw new LiveSessionConcurrencyError();
    }
    this.rows.set(session.id, session.serialize());
  }
}

describe('a next game takes over the previous game’s players', () => {
  const rules = new LiveGameModeRegistry().resolve(
    CORE_TIMED_TURNS_MODE.key,
    CORE_TIMED_TURNS_MODE.version,
  );
  let now: Date;
  let repository: MemoryRepository;
  let published: Array<{ event: string; sessionId: string }>;
  let takeOver: TakeOverPreviousPlayers;
  let follow: FollowNextSession;

  function newSession(id: string, host = 'host'): LiveGameSession {
    return LiveGameSession.create({
      id,
      controllerActorId: host,
      controllerDisplayName: 'Host',
      teamNames: ['الأزرق', 'الأحمر'],
      reconnectTokenHash: 'hash',
      rules,
      now,
    });
  }

  async function seed(session: LiveGameSession) {
    await repository.create(session);
    return session;
  }

  /** Credentials are opaque here: the token is the participant's own path. */
  function credentialFor(sessionId: string, participantId: string) {
    return `${sessionId}/${participantId}`;
  }

  beforeEach(() => {
    now = new Date('2026-12-06T20:00:00.000Z');
    repository = new MemoryRepository();
    published = [];
    const clock = { now: () => now };
    const snapshots = new LiveGameSessionSnapshotMapper();
    const publisher = {
      publish: (event: string, snapshot: { sessionId: string }) =>
        published.push({ event, sessionId: snapshot.sessionId }),
      publishEvent: jest.fn(),
    };
    const credentials = {
      authenticate: async (token: string): Promise<LiveSessionActor> => {
        const [sessionId, participantId] = token.split('/');
        const session = await repository.findById(sessionId);
        const participant = session?.participantById(participantId);
        if (!participant || participant.removedAt) {
          throw new LiveSessionForbiddenError();
        }
        return {
          kind: 'participant',
          actorId: participantId,
          sessionId,
          participantId,
          role: participant.role as 'team-player',
          credentialVersion: participant.credentialVersion,
        };
      },
      issue: async (input: { sessionId: string; participantId: string }) => ({
        credential: credentialFor(input.sessionId, input.participantId),
        expiresAt: new Date(now.getTime() + 86_400_000).toISOString(),
      }),
    };
    const composer = {
      compose: (session: LiveGameSession, actor: { actorId: string }) =>
        Promise.resolve(snapshots.toSnapshot(session, actor.actorId, now)),
    };
    takeOver = new TakeOverPreviousPlayers(
      repository,
      clock,
      snapshots,
      publisher as never,
    );
    follow = new FollowNextSession(
      repository,
      clock,
      credentials as never,
      composer as never,
      publisher as never,
    );
  });

  /** A finished-looking previous game with two players on opposite sides. */
  async function previousGame() {
    const previous = newSession('previous');
    const [blue, red] = previous.serialize().teams;
    const sara = previous.enrollParticipant({
      displayName: 'سارة',
      avatarKey: PLAYER_AVATAR_KEYS[3],
      teamId: blue.id,
      role: 'team-player',
      joinRequestId: 'join-sara',
      now,
    });
    const fahad = previous.enrollParticipant({
      displayName: 'فهد',
      teamId: red.id,
      role: 'team-player',
      joinRequestId: 'join-fahad',
      now,
    });
    previous.setTeamCaptain(red.id, fahad.id, now);
    await seed(previous);
    return { previous, sara, fahad };
  }

  it('links the host’s previous game to the new one, both ways', async () => {
    await previousGame();
    now = new Date(now.getTime() + 60_000);
    await seed(newSession('next'));

    const result = await takeOver.execute({
      sessionId: 'next',
      actorId: 'host',
    });

    expect(result).toEqual({
      previousSessionId: 'previous',
      invitedPlayerCount: 2,
    });
    expect((await repository.findById('previous'))!.nextSessionId).toBe('next');
    expect((await repository.findById('next'))!.previousSessionId).toBe(
      'previous',
    );
    // The old room is told, so its phones refetch and see where to go.
    expect(published).toContainEqual({
      event: 'live-session:state-changed',
      sessionId: 'previous',
    });
  });

  it('exposes the next game on the old room’s snapshot', async () => {
    await previousGame();
    await seed(newSession('next'));
    await takeOver.execute({ sessionId: 'next', actorId: 'host' });

    const snapshot = new LiveGameSessionSnapshotMapper().toSnapshot(
      (await repository.findById('previous'))!,
      'host',
      now,
    );
    expect(snapshot.nextSessionId).toBe('next');
  });

  it('leaves another host’s game, and an old one, alone', async () => {
    const stranger = newSession('stranger', 'someone-else');
    stranger.enrollParticipant({
      displayName: 'X',
      role: 'team-player',
      joinRequestId: 'x',
      now,
    });
    await seed(stranger);
    const old = newSession('old');
    old.enrollParticipant({
      displayName: 'Y',
      role: 'team-player',
      joinRequestId: 'y',
      now,
    });
    await seed(old);

    now = new Date(now.getTime() + TAKE_OVER_WINDOW_MS + 60_000);
    await seed(newSession('next'));

    await expect(
      takeOver.execute({ sessionId: 'next', actorId: 'host' }),
    ).resolves.toEqual({ invitedPlayerCount: 0 });
    expect((await repository.findById('old'))!.nextSessionId).toBeUndefined();
  });

  it('passes over a game nobody joined', async () => {
    await previousGame();
    now = new Date(now.getTime() + 60_000);
    await seed(newSession('empty'));
    now = new Date(now.getTime() + 60_000);
    await seed(newSession('next'));

    const result = await takeOver.execute({
      sessionId: 'next',
      actorId: 'host',
    });
    expect(result.previousSessionId).toBe('previous');
  });

  it('refuses anyone but the new game’s host', async () => {
    await previousGame();
    await seed(newSession('next'));
    await expect(
      takeOver.execute({ sessionId: 'next', actorId: 'intruder' }),
    ).rejects.toBeInstanceOf(LiveSessionForbiddenError);
  });

  it('seats a following phone with the same name, character, side and armband', async () => {
    const { sara, fahad } = await previousGame();
    await seed(newSession('next'));
    await takeOver.execute({ sessionId: 'next', actorId: 'host' });

    const saraSeat = await follow.execute(credentialFor('previous', sara.id));
    const fahadSeat = await follow.execute(credentialFor('previous', fahad.id));

    const next = (await repository.findById('next'))!.serialize();
    const [blue, red] = next.teams;
    const seatedSara = next.participants.find(
      (p) => p.id === saraSeat.participantId,
    )!;
    const seatedFahad = next.participants.find(
      (p) => p.id === fahadSeat.participantId,
    )!;
    expect(saraSeat.sessionId).toBe('next');
    expect(seatedSara).toMatchObject({
      displayName: 'سارة',
      avatarKey: PLAYER_AVATAR_KEYS[3],
      teamId: blue.id,
      role: 'team-player',
    });
    expect(seatedFahad.teamId).toBe(red.id);
    expect(red.captainParticipantId).toBe(seatedFahad.id);
    expect(blue.captainParticipantId).toBeUndefined();
    expect(published).toContainEqual({
      event: 'live-session:participant-joined',
      sessionId: 'next',
    });
  });

  it('gives the same seat back when a phone follows twice', async () => {
    const { sara } = await previousGame();
    await seed(newSession('next'));
    await takeOver.execute({ sessionId: 'next', actorId: 'host' });

    const first = await follow.execute(credentialFor('previous', sara.id));
    const second = await follow.execute(credentialFor('previous', sara.id));

    expect(second.participantId).toBe(first.participantId);
    const players = (await repository.findById('next'))!.activeTeamPlayers();
    expect(players).toHaveLength(1);
  });

  it('survives a room of phones racing to follow', async () => {
    const { sara } = await previousGame();
    await seed(newSession('next'));
    await takeOver.execute({ sessionId: 'next', actorId: 'host' });
    repository.conflicts.set('next', 2);

    await expect(
      follow.execute(credentialFor('previous', sara.id)),
    ).resolves.toMatchObject({ sessionId: 'next' });
  });

  it('hands out a free character when theirs is already taken', async () => {
    const { sara } = await previousGame();
    const next = newSession('next');
    next.enrollParticipant({
      displayName: 'جديد',
      avatarKey: PLAYER_AVATAR_KEYS[3],
      role: 'team-player',
      joinRequestId: 'scanned',
      now,
    });
    await seed(next);
    await takeOver.execute({ sessionId: 'next', actorId: 'host' });

    const seat = await follow.execute(credentialFor('previous', sara.id));
    const seated = (await repository.findById('next'))!.participantById(
      seat.participantId,
    );
    expect(seated.avatarKey).toBeDefined();
    expect(seated.avatarKey).not.toBe(PLAYER_AVATAR_KEYS[3]);
  });

  it('says there is nowhere to go before the host opens a next game', async () => {
    const { sara } = await previousGame();
    await expect(
      follow.execute(credentialFor('previous', sara.id)),
    ).rejects.toMatchObject({ code: 'NO_NEXT_SESSION' });
  });

  it('refuses a next game that has stopped taking players', async () => {
    const { sara } = await previousGame();
    await seed(newSession('next'));
    await takeOver.execute({ sessionId: 'next', actorId: 'host' });
    const fresh = (await repository.findById('next'))!;
    const revision = fresh.revision;
    fresh.cancel(now);
    await repository.save(fresh, revision);

    const error = await follow
      .execute(credentialFor('previous', sara.id))
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(LiveSessionDomainError);
    expect((error as LiveSessionDomainError).code).toBe('NEXT_SESSION_CLOSED');
  });
});

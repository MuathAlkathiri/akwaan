import { CORE_TIMED_TURNS_MODE } from './live-game-mode.registry';
import { BOMB_TEAM_CLOCK_MS } from './live-game-mode.registry';
import { LiveGameSession } from './live-game-session';
import { LiveSessionDomainError } from './live-session.errors';

describe('LiveGameSession', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  function create() {
    return LiveGameSession.create({
      id: 'session-id',
      controllerActorId: 'actor-1',
      controllerDisplayName: 'Host',
      teamNames: ['One', 'Two', 'Three'],
      reconnectTokenHash: 'hash',
      rules: CORE_TIMED_TURNS_MODE,
      now,
    });
  }

  describe('renameTeam', () => {
    const nameOf = (session: LiveGameSession, index: number) =>
      session.serialize().teams[index].name;

    it('renames a team, trimming and collapsing spaces', () => {
      const session = create();
      const [first] = session.serialize().teams;
      session.renameTeam(first.id, '  النمور   الذهبية ', now);
      expect(nameOf(session, 0)).toBe('النمور الذهبية');
    });

    it('refuses an empty, over-long or duplicate name, and an unknown team', () => {
      const session = create();
      const [first] = session.serialize().teams;
      expect(() => session.renameTeam(first.id, '   ', now)).toThrow(
        expect.objectContaining({ code: 'INVALID_TEAM_NAME' }),
      );
      expect(() => session.renameTeam(first.id, 'أ'.repeat(21), now)).toThrow(
        expect.objectContaining({ code: 'INVALID_TEAM_NAME' }),
      );
      expect(() => session.renameTeam(first.id, ' Two ', now)).toThrow(
        expect.objectContaining({ code: 'TEAM_NAME_TAKEN' }),
      );
      expect(() => session.renameTeam('nope', 'X', now)).toThrow(
        expect.objectContaining({ code: 'UNKNOWN_TEAM' }),
      );
      expect(nameOf(session, 0)).toBe('One');
    });

    it('strips invisible format characters before measuring and comparing', () => {
      const session = create();
      const [first] = session.serialize().teams;
      // A zero-width space or a bidi mark must not make «Two» a different name.
      expect(() =>
        session.renameTeam(first.id, 'T\u200Bw\u202Eo\u2066', now),
      ).toThrow(expect.objectContaining({ code: 'TEAM_NAME_TAKEN' }));
      // Nor can a name made only of them pass as non-empty.
      expect(() =>
        session.renameTeam(first.id, '\u200B\u200F\u2060', now),
      ).toThrow(expect.objectContaining({ code: 'INVALID_TEAM_NAME' }));
      // Nor do they count towards the length.
      session.renameTeam(first.id, `${'أ'.repeat(20)}\u200F\u200B`, now);
      expect(nameOf(session, 0)).toBe('أ'.repeat(20));
    });

    it('is allowed mid-session but not once it has ended', () => {
      const session = create();
      const [first] = session.serialize().teams;
      session.markReady(now);
      session.start(now);
      session.renameTeam(first.id, 'Mid', now);
      expect(nameOf(session, 0)).toBe('Mid');
      session.finish('completed', undefined, undefined, now);
      expect(() => session.renameTeam(first.id, 'Late', now)).toThrow(
        LiveSessionDomainError,
      );
    });
  });

  it('enforces lifecycle transitions', () => {
    const session = create();
    expect(() => session.start(now)).toThrow(LiveSessionDomainError);
    session.markReady(now);
    session.start(now);
    session.pause(new Date(now.getTime() + 1_000));
    session.resume(new Date(now.getTime() + 2_000));
    session.finish('completed', undefined, undefined, now);
    expect(session.serialize().status).toBe('finished');
    expect(() => session.start(now)).toThrow(LiveSessionDomainError);
  });

  it('runs only the active clock and preserves clocks when switching', () => {
    const session = create();
    session.markReady(now);
    session.start(now);
    const [first, second] = session.serialize().teams;
    session.startTurn(first.id, 'initial', now);
    session.switchTurn(second.id, 'manual', new Date(now.getTime() + 5_000));
    const state = session.serialize();
    expect(state.activeTeamId).toBe(second.id);
    expect(state.teams[0].clock.running).toBe(false);
    expect(state.teams[0].clock.consumedMs).toBe(5_000);
    expect(state.teams[1].clock.running).toBe(true);
    expect(state.turnHistory).toHaveLength(2);
  });

  it('allocates one 30-second Bomb clock per team and preserves it across returns', () => {
    const session = create();
    for (const [index, team] of session.serialize().teams.entries()) {
      const player = session.enrollParticipant({
        id: `bomb-player-${index}`,
        displayName: `Bomb ${index}`,
        teamId: team.id,
        role: 'team-player',
        joinRequestId: `bomb-join-${index}`,
        now,
      });
      session.setParticipantReady(player.id, true, now);
    }
    session.markReady(now);
    session.start(now);
    session.allocateChallengeTeamClocks(BOMB_TEAM_CLOCK_MS, now);
    expect(
      session.serialize().teams.map((team) => team.clock.allocatedMs),
    ).toEqual([30_000, 30_000, 30_000]);

    const [first, second] = session.serialize().teams;
    session.startTurn(first.id, 'bomb-start', now);
    session.switchTurn(second.id, 'correct', new Date(now.getTime() + 4_000));
    session.switchTurn(first.id, 'correct', new Date(now.getTime() + 7_000));
    const returned = session.serialize();
    expect(returned.teams[0].clock).toMatchObject({
      allocatedMs: 30_000,
      consumedMs: 4_000,
      running: true,
    });
    expect(returned.teams[1].clock).toMatchObject({
      allocatedMs: 30_000,
      consumedMs: 3_000,
      running: false,
    });
    expect(30_000 - returned.teams[0].clock.consumedMs - 2_000).toBe(24_000);
  });

  describe('lobby captain', () => {
    const lobby = () => {
      const session = create();
      const [one, two] = session.serialize().teams;
      const enroll = (
        id: string,
        teamId: string,
        role: 'team-player' | 'observer' = 'team-player',
      ) =>
        session.enrollParticipant({
          id,
          displayName: id,
          teamId,
          role,
          joinRequestId: `join-${id}`,
          now,
        });
      enroll('a1', one.id);
      enroll('a2', one.id);
      enroll('b1', two.id);
      return { session, one: one.id, two: two.id };
    };
    const captainOf = (session: LiveGameSession, teamId: string) =>
      session.serialize().teams.find((team) => team.id === teamId)
        ?.captainParticipantId;

    it('has no captain by default: the team rotates', () => {
      const { session, one } = lobby();
      expect(captainOf(session, one)).toBeUndefined();
    });

    it('names a captain from that team, and clears it', () => {
      const { session, one } = lobby();
      session.setTeamCaptain(one, 'a2', now);
      expect(captainOf(session, one)).toBe('a2');
      session.setTeamCaptain(one, undefined, now);
      expect(captainOf(session, one)).toBeUndefined();
    });

    it('refuses a captain from another team, or an unknown team', () => {
      const { session, one } = lobby();
      expect(() => session.setTeamCaptain(one, 'b1', now)).toThrow(
        expect.objectContaining({ code: 'CAPTAIN_NOT_ON_TEAM' }),
      );
      expect(() => session.setTeamCaptain('nope', 'a1', now)).toThrow(
        expect.objectContaining({ code: 'UNKNOWN_TEAM' }),
      );
    });

    it('clears the captaincy when the captain changes team', () => {
      const { session, one, two } = lobby();
      session.setTeamCaptain(one, 'a1', now);
      session.assignParticipantTeam('a1', two, now);
      expect(captainOf(session, one)).toBeUndefined();
      expect(captainOf(session, two)).toBeUndefined();
    });

    it('keeps the captaincy when the captain is re-assigned to the same team', () => {
      const { session, one } = lobby();
      session.setTeamCaptain(one, 'a1', now);
      session.assignParticipantTeam('a1', one, now);
      expect(captainOf(session, one)).toBe('a1');
    });

    it('clears the captaincy when the captain is removed', () => {
      const { session, one } = lobby();
      session.setTeamCaptain(one, 'a1', now);
      session.removeParticipant('a1', now);
      expect(captainOf(session, one)).toBeUndefined();
      expect(() => session.setTeamCaptain(one, 'a1', now)).toThrow();
    });

    it('can still be moved once the Match has started', () => {
      const { session, one } = lobby();
      session.setTeamCaptain(one, 'a1', now);
      // Every team needs a ready player before the Match can start.
      for (const id of ['a1', 'a2', 'b1']) {
        session.setParticipantReady(id, true, now);
      }
      session.enrollParticipant({
        id: 'c1',
        displayName: 'c1',
        teamId: session.serialize().teams[2].id,
        role: 'team-player',
        joinRequestId: 'join-c1',
        now,
      });
      session.setParticipantReady('c1', true, now);
      session.markReady(now);
      session.start(now);
      // The captain used to be locked here, and that lock cost a real room a
      // whole challenge: the captain left mid-match and the host could not name
      // anyone else. The host owns the room, so the armband has to be movable.
      session.setTeamCaptain(one, 'a2', now);
      expect(captainOf(session, one)).toBe('a2');
      session.setTeamCaptain(one, undefined, now);
      expect(captainOf(session, one)).toBeUndefined();
      // The rule that survives: a captain is a player on that team.
      expect(() => session.setTeamCaptain(one, 'b1', now)).toThrow(
        LiveSessionDomainError,
      );
    });

    it('survives a restore', () => {
      const { session, one } = lobby();
      session.setTeamCaptain(one, 'a2', now);
      const restored = LiveGameSession.restore(
        session.serialize(),
        CORE_TIMED_TURNS_MODE,
      );
      expect(captainOf(restored, one)).toBe('a2');
    });
  });

  /**
   * The two halves of the Bomb sequential-launch defect, pinned together.
   *
   * Refusing to reallocate a clock mid-turn is correct and must stay correct.
   * What was missing is the other half: once the turn has properly ended, the
   * very same allocation has to succeed, because that is what a second القنبلة
   * on the same board does.
   */
  describe('releasing a challenge turn before the next allocation', () => {
    const started = () => {
      const session = create();
      session.markReady(now);
      session.start(now);
      return session;
    };

    it('still refuses to reallocate while a turn is active', () => {
      const session = started();
      const [first] = session.serialize().teams;
      session.startTurn(first.id, 'bomb-start', now);
      expect(() =>
        session.allocateChallengeTeamClocks(
          BOMB_TEAM_CLOCK_MS,
          new Date(now.getTime() + 1_000),
        ),
      ).toThrow(
        expect.objectContaining({ code: 'ACTIVE_CLOCK_CANNOT_BE_REALLOCATED' }),
      );
    });

    it('allocates again once the turn has been released', () => {
      const session = started();
      const [first] = session.serialize().teams;
      session.startTurn(first.id, 'bomb-start', now);
      const returned = new Date(now.getTime() + 8_000);

      expect(session.releaseChallengeTurn('challenge-ended', returned)).toBe(
        true,
      );
      const neutral = session.serialize();
      expect(neutral.activeTeamId).toBeUndefined();
      expect(neutral.teams.every((team) => !team.clock.running)).toBe(true);

      session.allocateChallengeTeamClocks(BOMB_TEAM_CLOCK_MS, returned);
      expect(
        session.serialize().teams.map((team) => team.clock.allocatedMs),
      ).toEqual([30_000, 30_000, 30_000]);
      // A fresh budget, not the time the previous challenge burned.
      expect(
        session.serialize().teams.every((team) => team.clock.consumedMs === 0),
      ).toBe(true);
    });

    it('releases nothing, and complains about nothing, after a turnless mechanic', () => {
      // مين أقرب and اقرأ خصمك never take a session turn, so board return has to
      // be a no-op for them rather than an error.
      const session = started();
      expect(session.releaseChallengeTurn('challenge-ended', now)).toBe(false);
      session.allocateChallengeTeamClocks(BOMB_TEAM_CLOCK_MS, now);
      expect(session.serialize().teams[0].clock.allocatedMs).toBe(30_000);
    });

    it('is idempotent when the same board return is replayed', () => {
      const session = started();
      const [first] = session.serialize().teams;
      session.startTurn(first.id, 'bomb-start', now);
      expect(session.releaseChallengeTurn('challenge-ended', now)).toBe(true);
      expect(session.releaseChallengeTurn('challenge-ended', now)).toBe(false);
      expect(session.serialize().activeTeamId).toBeUndefined();
    });
  });

  it('rejects unknown teams and stale revisions', () => {
    const session = create();
    expect(() => session.assertRevision(1)).toThrow(
      expect.objectContaining({ code: 'STALE_REVISION' }),
    );
    session.markReady(now);
    session.start(now);
    expect(() => session.startTurn('browser-supplied-id', 'bad', now)).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_TEAM' }),
    );
  });

  it('recognizes completed command ids for retry idempotency', () => {
    const session = create();
    session.completeCommand('command-1', now);
    expect(session.isDuplicate('command-1')).toBe(true);
    expect(session.revision).toBe(1);
  });

  it('requires a ready enrolled player for every active team', () => {
    const session = create();
    for (const [index, team] of session.serialize().teams.entries()) {
      session.enrollParticipant({
        id: `player-${index}`,
        displayName: `Player ${index}`,
        teamId: team.id,
        role: 'team-player',
        joinRequestId: `join-${index}`,
        now,
      });
    }
    session.setParticipantReady('player-0', true, now);
    session.setParticipantReady('player-1', true, now);
    expect(() => session.markReady(now)).toThrow(
      expect.objectContaining({ code: 'SESSION_NOT_READY' }),
    );
    session.setParticipantReady('player-2', true, now);
    expect(() => session.markReady(now)).not.toThrow();
  });

  it('keeps enrollment idempotent and revokes removed participants', () => {
    const session = create();
    const teamId = session.serialize().teams[0].id;
    const first = session.enrollParticipant({
      id: 'player-1',
      displayName: ' Player ',
      teamId,
      role: 'team-player',
      joinRequestId: 'join-1',
      now,
    });
    const retried = session.enrollParticipant({
      displayName: 'Ignored',
      role: 'team-player',
      joinRequestId: 'join-1',
      now,
    });
    expect(retried.id).toBe(first.id);
    expect(() =>
      session.enrollParticipant({
        displayName: 'player',
        role: 'team-player',
        joinRequestId: 'join-2',
        now,
      }),
    ).toThrow(expect.objectContaining({ code: 'DISPLAY_NAME_TAKEN' }));
    session.removeParticipant('player-1', now);
    expect(session.participantById('player-1')).toMatchObject({
      removedAt: now,
      credentialVersion: 2,
      ready: false,
    });
    expect(() => session.setParticipantReady('player-1', true, now)).toThrow(
      expect.objectContaining({ code: 'PARTICIPANT_REMOVED' }),
    );
  });
});

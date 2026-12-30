import { LiveGameSessionSnapshotMapper } from '../application/live-game-session.snapshot';
import { CORE_TIMED_TURNS_MODE } from './live-game-mode.registry';
import { LiveGameSession } from './live-game-session';
import { LiveSessionForbiddenError } from './live-session.errors';

const NOW = new Date('2026-12-30T18:00:00.000Z');
const LATER = new Date(NOW.getTime() + 60_000);

function room(screens?: 'phones') {
  const session = LiveGameSession.create({
    id: 'session-1',
    controllerActorId: 'phone:abc',
    controllerDisplayName: 'أكوان',
    teamNames: ['الأول', 'الثاني'],
    reconnectTokenHash: 'hash',
    rules: CORE_TIMED_TURNS_MODE,
    now: NOW,
    ...(screens ? { screens } : {}),
  });
  const seat = (name: string, side: number) =>
    session.enrollParticipant({
      displayName: name,
      teamId: session.serialize().teams[side].id,
      role: 'team-player',
      joinRequestId: `join-${name}`,
      now: NOW,
    });
  return { session, seat };
}

describe('a session played on phones alone', () => {
  it('names each side after its player, and the first player is its host', () => {
    const { session, seat } = room('phones');
    const first = seat('نورة', 0);
    seat('فهد', 1);
    expect(session.serialize().teams.map((team) => team.name)).toEqual([
      'نورة',
      'فهد',
    ]);
    expect(session.hostParticipantId).toBe(first.id);
  });

  it('never hands a seat to somebody who types the absent player’s name', () => {
    const { session, seat } = room('phones');
    seat('نورة', 0);
    expect(
      session.reclaimParticipantByName({
        displayName: 'نورة',
        joinRequestId: 'thief',
        now: LATER,
      }),
    ).toBeUndefined();
  });

  it('keeps each player on their own side', () => {
    const { session, seat } = room('phones');
    const player = seat('نورة', 0);
    const other = session.serialize().teams[1].id;
    expect(() =>
      session.assignParticipantTeam(player.id, other, new Date()),
    ).toThrow(LiveSessionForbiddenError);
  });

  it('has one seat a side, whatever the link still allows', () => {
    const { seat } = room('phones');
    seat('نورة', 0);
    seat('فهد', 1);
    expect(() => seat('ريم', 0)).toThrow('Session participant capacity');
  });

  it('tells its phones there is no TV, and who starts it', () => {
    const { session, seat } = room('phones');
    const first = seat('نورة', 0);
    const second = seat('فهد', 1);
    const mapper = new LiveGameSessionSnapshotMapper();
    expect(mapper.toSnapshot(session, first.id, NOW)).toMatchObject({
      screens: 'phones',
      hostParticipantId: first.id,
    });
    expect(
      JSON.stringify(mapper.toSnapshot(session, second.id, NOW)),
    ).not.toContain('phone:abc');
  });

  it('leaves a session with a TV as it was', () => {
    const { session, seat } = room();
    const first = seat('نورة', 0);
    expect(session.serialize().teams[0].name).toBe('الأول');
    expect(session.hostParticipantId).toBeUndefined();
    const snapshot = new LiveGameSessionSnapshotMapper().toSnapshot(
      session,
      first.id,
      NOW,
    );
    expect(snapshot).not.toHaveProperty('screens');
    expect(snapshot).not.toHaveProperty('hostParticipantId');
    expect(
      session.reclaimParticipantByName({
        displayName: 'نورة',
        joinRequestId: 'again',
        now: LATER,
      })?.id,
    ).toBe(first.id);
  });
});

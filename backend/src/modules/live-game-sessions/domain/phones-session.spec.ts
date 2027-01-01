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

const captain = (team: { captainParticipantId?: string }) =>
  team.captainParticipantId;
const code = (act: () => unknown): string | undefined => {
  try {
    act();
  } catch (error) {
    return (error as { code?: string }).code;
  }
  return undefined;
};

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

  it('keeps one against one on their own sides', () => {
    const { session, seat } = room('phones');
    const player = seat('نورة', 0);
    const other = session.serialize().teams[1].id;
    expect(() =>
      session.assignParticipantTeam(player.id, other, LATER),
    ).toThrow(LiveSessionForbiddenError);
  });

  it('turns the sides into teams with captains from the third player on', () => {
    const { session, seat } = room('phones');
    const first = seat('نورة', 0);
    const second = seat('فهد', 1);
    expect(session.serialize().teams.map(captain)).toEqual([
      undefined,
      undefined,
    ]);
    seat('ريم', 1);
    const teams = session.serialize().teams;
    expect(teams.map((team) => team.name)).toEqual(['الأزرق', 'الوردي']);
    expect(teams.map(captain)).toEqual([first.id, second.id]);
  });

  it('lets a player change teams, and passes on the lead they leave', () => {
    const { session, seat } = room('phones');
    const first = seat('نورة', 0);
    const second = seat('فهد', 1);
    const third = seat('ريم', 1);
    const blue = session.serialize().teams[0].id;
    session.assignParticipantTeam(second.id, blue, NOW);
    expect(session.serialize().teams.map(captain)).toEqual([
      first.id,
      third.id,
    ]);
    // An empty side has nobody to lead it.
    session.assignParticipantTeam(third.id, blue, NOW);
    expect(session.serialize().teams.map(captain)).toEqual([
      first.id,
      undefined,
    ]);
  });

  it('holds four a side and eight in all', () => {
    const { session, seat } = room('phones');
    for (const name of ['أ', 'ب', 'ج', 'د']) seat(name, 0);
    expect(code(() => seat('هـ', 0))).toBe('TEAM_FULL');
    const fifth = seat('هـ', 1);
    expect(
      code(() =>
        session.assignParticipantTeam(
          fifth.id,
          session.serialize().teams[0].id,
          NOW,
        ),
      ),
    ).toBe('TEAM_FULL');
    for (const name of ['و', 'ز', 'ح']) seat(name, 1);
    expect(code(() => seat('ط', 1))).toBe('SESSION_FULL');
  });

  it('closes when the game begins; a room with a TV stays open', () => {
    const { session, seat } = room('phones');
    seat('نورة', 0);
    seat('فهد', 1);
    expect(session.acceptsNewParticipants(NOW)).toBe(true);
    session.begin(NOW);
    expect(session.acceptsNewParticipants(NOW)).toBe(false);
    expect(code(() => seat('ريم', 0))).toBe('SESSION_STARTED');

    const tv = room();
    tv.seat('نورة', 0);
    tv.session.begin(NOW);
    expect(tv.session.acceptsNewParticipants(NOW)).toBe(true);
    tv.seat('فهد', 1);
  });

  it('waits for a phone that is away only when its side has no other', () => {
    const { session, seat } = room('phones');
    const first = seat('نورة', 0);
    const second = seat('فهد', 1);
    const ids = () => session.phonesToWaitFor().map(({ id }) => id);
    const connect = (...here: string[]) =>
      session.applyPresence(
        new Map(
          here.map((id) => [
            id,
            { connected: true, connectedDeviceCount: 1, lastSeenAt: NOW },
          ]),
        ),
      );
    connect(first.id);
    expect(ids()).toEqual([first.id, second.id]);
    const third = seat('ريم', 1);
    connect(first.id, third.id);
    expect(ids()).toEqual([first.id, third.id]);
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

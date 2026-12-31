import { bombPlay } from './bomb-play.fixture';

/** A copy of the TV is watched by a player, so it is told less than the TV. */
const copy = {
  kind: 'viewer',
  actorId: 'viewer:link-1',
  linkId: 'link-1',
  sessionId: 'session-1',
} as never;
const host = { kind: 'user', actorId: 'host' } as never;

describe('what a copy of the TV is told', () => {
  it('shows the question on screen and may do nothing with it', () => {
    const view = bombPlay().at(4_000).snapshot(copy);
    expect(JSON.stringify(view)).toContain('سؤال');
    expect(view.availableActions).toEqual([]);
  });

  it('is not sent the coming pictures, nor any description', () => {
    const play = bombPlay();
    expect(play.at(4_000).snapshot(host).upcomingMedia?.length).toBeGreaterThan(
      0,
    );
    const view = play.at(4_000).snapshot(copy);
    expect(view.upcomingMedia).toBeUndefined();
    expect(JSON.stringify(view)).not.toContain('وصف');
  });
});

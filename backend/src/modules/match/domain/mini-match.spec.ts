import { CANONICAL_WORLD_ALIASES } from '../../content-engine/application/authoring-target-aliases';
import { MatchStage, MatchStatus } from './match.constants';
import {
  canEndWithoutOpponent,
  MINI_MATCH_WORLD_SLUGS,
  miniMatchControllerId,
  miniMatchDay,
  miniMatchStep,
  MiniMatchView,
} from './mini-match';

/**
 * The slug a World carries in the database, from the table that records it.
 * Most Worlds were created before they had a real slug (football is `test`),
 * so the authoring key is the slug only when no other one is recorded.
 */
const storedSlug = (key: string): string =>
  CANONICAL_WORLD_ALIASES[key].find(
    (alias) => alias !== key && /^[a-z0-9-]+$/.test(alias),
  ) ?? key;

describe('the Worlds a mini match opens', () => {
  it('are these, by every slug their World may really have', () => {
    expect(storedSlug('football')).toBe('test');
    expect([...MINI_MATCH_WORLD_SLUGS].sort()).toEqual(
      [
        storedSlug('football'),
        'anime',
        storedSlug('anime'),
        'food',
        // Production's own; the alias table finds that World by its name.
        'world-1796835723444',
        'puzzles',
        storedSlug('puzzles'),
        'video-games',
        storedSlug('video-games'),
        'animals',
        'movies',
        storedSlug('movies'),
        'music',
        storedSlug('world'),
      ].sort(),
    );
  });
});

const NOW = new Date('2026-12-30T12:00:00.000Z');
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);
const here = { teamId: 'a', connected: true, lastSeenAt: ago(300) };
const away = (seconds: number, teamId = 'b') => ({
  teamId,
  connected: false,
  lastSeenAt: ago(seconds),
});

const view = (extra: Partial<MiniMatchView> = {}): MiniMatchView => ({
  screens: 'phones',
  status: MatchStatus.ACTIVE,
  stage: MatchStage.CHALLENGE,
  paused: false,
  stageEnteredAt: ago(60),
  players: [here, { ...here, teamId: 'b' }],
  ...extra,
});

describe('what the server does in a mini game nobody hosts', () => {
  it('pauses a challenge once a player has been away ten seconds', () => {
    expect(
      miniMatchStep(view({ players: [here, away(9)] }), NOW),
    ).toBeUndefined();
    expect(miniMatchStep(view({ players: [here, away(10)] }), NOW)).toBe(
      'pause',
    );
  });

  it('resumes only when both are back', () => {
    const paused = { stage: MatchStage.BOARD, paused: true };
    expect(miniMatchStep(view(paused), NOW)).toBe('resume');
    expect(
      miniMatchStep(view({ ...paused, players: [here, away(2)] }), NOW),
    ).toBeUndefined();
  });

  it('plays on while one of a side is still here', () => {
    const mates = [here, away(60), { ...here, teamId: 'b' }];
    expect(miniMatchStep(view({ players: mates }), NOW)).toBeUndefined();
    const paused = { stage: MatchStage.BOARD, paused: true };
    expect(miniMatchStep(view({ ...paused, players: mates }), NOW)).toBe(
      'resume',
    );
    // The side is gone when its last player is.
    const both = [here, away(60), away(9)];
    expect(miniMatchStep(view({ players: both }), NOW)).toBeUndefined();
    expect(
      miniMatchStep(view({ players: [here, away(60), away(10)] }), NOW),
    ).toBe('pause');
  });

  it('leaves a board nobody paused alone', () => {
    expect(
      miniMatchStep(view({ stage: MatchStage.BOARD }), NOW),
    ).toBeUndefined();
  });

  it('leaves the last result after 45 seconds, and no other result', () => {
    const last = {
      stage: MatchStage.CHALLENGE_RESULT,
      status: MatchStatus.COMPLETED,
    };
    expect(
      miniMatchStep(view({ ...last, stageEnteredAt: ago(44) }), NOW),
    ).toBeUndefined();
    expect(miniMatchStep(view({ ...last, stageEnteredAt: ago(45) }), NOW)).toBe(
      'finish',
    );
    expect(
      miniMatchStep(view({ stage: MatchStage.CHALLENGE_RESULT }), NOW),
    ).toBeUndefined();
  });

  it('never touches a Match with a TV', () => {
    expect(
      miniMatchStep(view({ screens: 'tv', players: [here, away(60)] }), NOW),
    ).toBeUndefined();
  });

  it('lets a player end it once the whole other side is away two minutes', () => {
    expect(canEndWithoutOpponent([away(119)], NOW)).toBe(false);
    expect(canEndWithoutOpponent([away(120)], NOW)).toBe(true);
    expect(canEndWithoutOpponent([here], NOW)).toBe(false);
    expect(canEndWithoutOpponent([], NOW)).toBe(true);
    expect(canEndWithoutOpponent([away(300), away(119)], NOW)).toBe(false);
    expect(canEndWithoutOpponent([away(300), away(120)], NOW)).toBe(true);
  });

  it('counts days by Riyadh', () => {
    expect(miniMatchDay(new Date('2026-12-30T20:59:00Z'))).toBe('2026-12-30');
    expect(miniMatchDay(new Date('2026-12-30T21:00:00Z'))).toBe('2026-12-31');
  });

  it('names a controller no login can be, without the phone’s own id', () => {
    const id = miniMatchControllerId('6f0e1c1e-0000-4000-8000-000000000001');
    expect(id).toMatch(/^phone:[0-9a-f]{64}$/);
    expect(id).not.toContain('6f0e1c1e');
  });
});

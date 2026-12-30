import { MatchStage, MatchStatus } from './match.constants';
import {
  canEndWithoutOpponent,
  miniMatchControllerId,
  miniMatchDay,
  miniMatchStep,
  MiniMatchView,
} from './mini-match';

const NOW = new Date('2026-12-30T12:00:00.000Z');
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);
const here = { connected: true, lastSeenAt: ago(300) };
const away = (seconds: number) => ({
  connected: false,
  lastSeenAt: ago(seconds),
});

const view = (extra: Partial<MiniMatchView> = {}): MiniMatchView => ({
  screens: 'phones',
  status: MatchStatus.ACTIVE,
  stage: MatchStage.CHALLENGE,
  paused: false,
  stageEnteredAt: ago(60),
  players: [here, here],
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

  it('leaves a board nobody paused alone', () => {
    expect(
      miniMatchStep(view({ stage: MatchStage.BOARD }), NOW),
    ).toBeUndefined();
  });

  it('leaves the last result after half a minute, and no other result', () => {
    const last = {
      stage: MatchStage.CHALLENGE_RESULT,
      status: MatchStatus.COMPLETED,
    };
    expect(
      miniMatchStep(view({ ...last, stageEnteredAt: ago(29) }), NOW),
    ).toBeUndefined();
    expect(miniMatchStep(view({ ...last, stageEnteredAt: ago(30) }), NOW)).toBe(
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

  it('lets a player end it once the other is away two minutes', () => {
    expect(canEndWithoutOpponent(away(119), NOW)).toBe(false);
    expect(canEndWithoutOpponent(away(120), NOW)).toBe(true);
    expect(canEndWithoutOpponent(here, NOW)).toBe(false);
    expect(canEndWithoutOpponent(undefined, NOW)).toBe(true);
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

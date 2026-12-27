import { BOMB_CLIP_MAX_MS } from '../../live-game-sessions/domain/bomb-gameplay.plugin';
import { BOMB_MAX_CLIP_SECONDS } from '../../world-content/domain/bomb-content.policy';

// The runtime restates the authoring limit rather than importing it. Match may
// read both modules, so the two are compared here.
it('gives القنبلة one longest clip, in authoring and in play', () => {
  expect(BOMB_CLIP_MAX_MS).toBe(BOMB_MAX_CLIP_SECONDS * 1_000);
});

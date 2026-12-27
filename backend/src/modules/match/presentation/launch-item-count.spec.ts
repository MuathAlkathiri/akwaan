import { BOMB_MAX_ITEMS } from '../../world-content/domain/bomb-content.policy';
import { MATCH_LAUNCH_CONTENT_ITEM_MAX } from '../domain/match.constants';

describe('a launch that names its items', () => {
  it('has room for the longest القنبلة', () => {
    expect(MATCH_LAUNCH_CONTENT_ITEM_MAX).toBeGreaterThanOrEqual(
      BOMB_MAX_ITEMS,
    );
  });
});

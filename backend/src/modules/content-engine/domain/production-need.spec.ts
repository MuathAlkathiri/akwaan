import { ConfigService } from '@nestjs/config';
import { BombChallengeLauncher } from '../../match/application/bomb-challenge.launcher';
import { ChallengeLauncherRegistry } from '../../match/application/challenge-launcher.registry';
import { ClosestChallengeLauncher } from '../../match/application/closest-challenge.launcher';
import { MarhalaChallengeLauncher } from '../../match/application/marhala-challenge.launcher';
import { MovingXoChallengeLauncher } from '../../match/application/moving-xo-challenge.launcher';
import { RyoChallengeLauncher } from '../../match/application/ryo-challenge.launcher';
import { cellNeed, itemsPerChallenge, matchesLeft } from './production-need';

const registry = new ChallengeLauncherRegistry();
const none = null as never;
const launchers = {
  bomb: new BombChallengeLauncher(registry, none, none),
  'moving-xo': new MovingXoChallengeLauncher(
    registry,
    none,
    none,
    new ConfigService({}),
  ),
  closest: new ClosestChallengeLauncher(registry, none, none),
  'read-your-opponent': new RyoChallengeLauncher(registry, none, none),
  marhala: new MarhalaChallengeLauncher(registry, none, none),
};

describe('production need', () => {
  it.each([
    // challenge, items per challenge, need for 5 Matches. القنبلة may draw 30,
    // but a run shows about half and the rest stay unspent, so stock is
    // planned for 15 (2026-12-27).
    ['bomb', 15, 19],
    ['moving-xo', 24, 30],
    ['closest', 3, 4],
    ['read-your-opponent', 3, 4],
    ['marhala', 10, 13],
  ] as const)(
    '%s plays %i items, so 5 Matches need %i in each Scope',
    (key, perChallenge, need) => {
      const items = itemsPerChallenge(launchers[key].launchRequirements);
      expect(items).toBe(perChallenge);
      expect(cellNeed(5, items!)).toBe(need);
    },
  );

  it('has no need to state when the launcher states no count at all', () => {
    expect(itemsPerChallenge({ contentItemCount: 0 })).toBeNull();
  });

  it('turns stock into Matches left, capped at the target', () => {
    expect(matchesLeft(0, 10, 5)).toBe(0);
    expect(matchesLeft(2, 10, 5)).toBe(0);
    expect(matchesLeft(5, 10, 5)).toBe(2);
    expect(matchesLeft(12, 10, 5)).toBe(4);
    expect(matchesLeft(500, 10, 5)).toBe(5);
  });

  it('reaches the target exactly when the need is met', () => {
    for (const perChallenge of [1, 3, 8, 10, 15, 24])
      for (const target of [1, 5, 7]) {
        const need = cellNeed(target, perChallenge);
        expect(matchesLeft(need, perChallenge, target)).toBe(target);
        expect(matchesLeft(need - 1, perChallenge, target)).toBeLessThan(
          target,
        );
      }
  });
});

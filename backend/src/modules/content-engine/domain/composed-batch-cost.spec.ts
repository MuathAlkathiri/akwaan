import {
  composedSlotCount,
  isFullyComposedPlan,
} from './composed-visuals';

/**
 * Which slots a batch is charged for.
 *
 * A composed family is drawn by the engine: no model writes it, and
 * `mayJudge` refuses it outright, so it costs nothing to produce. The price
 * estimate used to quote every slot as authored, and the batch cap then
 * refused twenty composed questions that would have cost zero (owner,
 * 2026-12-01). These two predicates are what the estimate and the generator
 * both read, so neither can drift from the other.
 */
describe('counting the slots a batch actually pays for', () => {
  const slots = (...keys: string[]) => keys.map((familyKey) => ({ familyKey }));

  it('calls a plan fully composed only when every counted slot is drawn', () => {
    expect(isFullyComposedPlan(slots('lineup-flags', 'squad-edition'), 2)).toBe(
      true,
    );
    expect(
      isFullyComposedPlan(slots('lineup-flags', 'player-photo'), 2),
    ).toBe(false);
  });

  it('counts only the first `count` slots, because a plan may carry more', () => {
    const plan = slots('lineup-flags', 'lineup-flags', 'player-photo');
    expect(isFullyComposedPlan(plan, 2)).toBe(true);
    expect(composedSlotCount(plan, 2)).toBe(2);
    expect(composedSlotCount(plan, 3)).toBe(2);
  });

  it('refuses a plan with fewer slots than the batch asks for', () => {
    // One slot short means one question a model must write after all.
    expect(isFullyComposedPlan(slots('lineup-flags'), 2)).toBe(false);
  });

  it('treats no plan, and a batch of none, as nothing composed', () => {
    expect(isFullyComposedPlan(undefined, 5)).toBe(false);
    expect(isFullyComposedPlan(null, 5)).toBe(false);
    expect(isFullyComposedPlan(slots('lineup-flags'), 0)).toBe(false);
    expect(composedSlotCount(undefined, 5)).toBe(0);
    expect(composedSlotCount(slots('lineup-flags'), 0)).toBe(0);
  });

  it('counts a mixed plan slot by slot', () => {
    expect(
      composedSlotCount(
        slots('lineup-flags', 'player-photo', 'squad-edition', 'kit-season'),
        4,
      ),
    ).toBe(2);
  });
});

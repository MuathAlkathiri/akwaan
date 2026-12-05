import { PRODUCTION_MECHANICS } from './production-mechanic.definition';
import {
  RAKKIBHA_SLUG,
  RETIRED_MECHANIC_SLUGS,
  isRetiredMechanic,
} from './world-content.constants';

/**
 * ركّبها is switched off, not deleted (owner decision, 2026-12-05).
 *
 * The retired list is the one place that says so on the backend; every entry
 * point asks `isRetiredMechanic` rather than restating the slug.
 */
describe('retired mechanics', () => {
  it('retires ركّبها under its runtime slug and its legacy Production slug', () => {
    expect(RETIRED_MECHANIC_SLUGS).toEqual(
      expect.arrayContaining([RAKKIBHA_SLUG, 'distributed-information']),
    );
    expect(isRetiredMechanic(RAKKIBHA_SLUG)).toBe(true);
    expect(isRetiredMechanic('distributed-information')).toBe(true);
  });

  it('leaves every other production mechanic live', () => {
    for (const mechanic of PRODUCTION_MECHANICS) {
      if (mechanic.slug === RAKKIBHA_SLUG) continue;
      expect(isRetiredMechanic(mechanic.slug)).toBe(false);
    }
  });

  it('matches exactly, like the launcher registry', () => {
    expect(isRetiredMechanic('Rakkibha')).toBe(false);
    expect(isRetiredMechanic(' rakkibha')).toBe(false);
    expect(isRetiredMechanic('')).toBe(false);
  });

  it('keeps the ركّبها definition in source so it can be switched back on', () => {
    expect(
      PRODUCTION_MECHANICS.some((mechanic) => mechanic.slug === RAKKIBHA_SLUG),
    ).toBe(true);
  });
});

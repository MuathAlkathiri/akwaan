import { ConfigService } from '@nestjs/config';
import {
  FACT_SCOPE,
  FACT_WORLD,
  factFamily,
} from '../testing/engine-facts.fixture';
import { FactTopupSweeper } from './fact-topup.sweeper';

const sweeper = (
  env: Record<string, string>,
  harvest: { enabled: boolean; low: boolean },
) => {
  const start = jest.fn(async () => ({
    runId: 'r',
    finished: Promise.resolve(),
  }));
  const plain = { ...factFamily('brand-country'), factRecipe: undefined };
  const one = new FactTopupSweeper(
    new ConfigService(env),
    { enabled: () => true } as never,
    {
      catalog: () => ({
        scopes: [{ worldKey: FACT_WORLD, scopeKey: FACT_SCOPE }],
      }),
      resolveCanonicalFamiliesForScope: () => ({
        families: [
          plain,
          factFamily('brand-country'),
          factFamily('airport-distance'),
        ],
      }),
    } as never,
    {
      enabled: () => harvest.enabled,
      needsMore: async () => harvest.low,
      start,
    } as never,
  );
  return { one, start };
};
const ON = { ENGINE_FACT_TOPUP_ENABLED: 'true' };

describe('FactTopupSweeper', () => {
  it('collects for one low family a pass', async () => {
    const { one, start } = sweeper(ON, { enabled: true, low: true });
    await one.tick();
    expect(start).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledWith(
      expect.objectContaining({
        familyKey: 'brand-country',
        startedBy: 'topup',
      }),
    );
  });

  it.each([
    ['its own key is off', {}, { enabled: true, low: true }],
    ['the store is off', ON, { enabled: false, low: true }],
    ['no family is low', ON, { enabled: true, low: false }],
  ])('spends nothing when %s', async (_why, env, harvest) => {
    const { one, start } = sweeper(env, harvest);
    await one.tick();
    expect(start).not.toHaveBeenCalled();
  });
});

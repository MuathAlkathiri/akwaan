import type { ConfigService } from '@nestjs/config';
import {
  BRAND_FACTS,
  brandFact,
  FACT_SCOPE,
  FACT_WORLD,
  factFamily,
} from '../testing/engine-facts.fixture';
import { memoryCollection } from '../testing/memory-collection';
import { FactFeed } from './fact-feed.service';

const catalog = {
  version: 1 as const,
  worldKey: FACT_WORLD,
  scopeKey: FACT_SCOPE,
  families: [factFamily('brand-country')],
  digest: 'd',
  structuredSources: [],
};
const feedOf = (on: string | undefined, facts = [...BRAND_FACTS]) => {
  const collection = memoryCollection(facts);
  const config = {
    get: (key: string) =>
      key === 'ENGINE_FACT_STORE_ENABLED' ? on : undefined,
  } as unknown as ConfigService;
  return { collection, feed: new FactFeed(collection as never, config) };
};

describe('the stored facts in a Scope’s catalog', () => {
  it.each([undefined, 'false', ''])(
    'switched «%s», nothing is read and nothing changes',
    async (on) => {
      const { collection, feed } = feedOf(on);
      await feed.onModuleInit();
      expect(feed.apply(catalog)).toBe(catalog);
      expect(collection.find).not.toHaveBeenCalled();
    },
  );

  it('switched on, a family asks its own Scope’s confirmed facts', async () => {
    const { feed } = feedOf('true', [
      ...BRAND_FACTS,
      brandFact('ثانية', 'كندا', 'ca', { status: 'disputed' }),
      brandFact('قديمة', 'ألمانيا', 'de', { recheckAt: new Date(0) }),
      brandFact('بعيدة', 'إسبانيا', 'es', { scopeKey: 'cars' }),
    ]);
    await feed.onModuleInit();
    const [family] = feed.apply(catalog).families;
    expect(family.status).toBe('active');
    expect(family.bank!.map(({ key }) => key).sort()).toEqual([
      'fact-fr',
      'fact-it',
      'fact-jp',
      'fact-se',
      'fact-us',
    ]);
  });

  it('keeps the last facts when the database stops answering', async () => {
    const { collection, feed } = feedOf('true');
    await feed.refresh();
    collection.find.mockImplementation(() => {
      throw new Error('down');
    });
    await feed.refresh();
    expect(feed.apply(catalog).families[0].bank).toHaveLength(5);
  });
});

import type { ConfigService } from '@nestjs/config';
import {
  BRAND_FACTS,
  brandFact,
  FACT_SCOPE,
  FACT_WORLD,
  factFamily,
} from '../testing/engine-facts.fixture';
import { familyBankEntityId } from '../domain/family-bank';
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
const JOB = { _id: 'job-1', worldKey: FACT_WORLD, scopeKey: FACT_SCOPE };
/** A review of a question, made from a stored fact unless said otherwise. */
const review = (
  at: number,
  explanation: string | null,
  over: Record<string, unknown> = {},
) => ({
  jobId: 'job-1',
  reviewStatus: explanation === null ? 'approved' : 'rejected',
  reviewDecision: {
    decidedAt: new Date(at * 1_000),
    ...(explanation === null ? {} : { reasonCode: 'LOW_QUALITY', explanation }),
  },
  authoring: { assignedSlot: { familyKey: 'brand-country' } },
  draft: {
    prompt: { ar: `سؤال ${at}` },
    metadata: { entityId: familyBankEntityId('brand-country', `fact-${at}`) },
  },
  ...over,
});
const feedOf = (
  on: string | undefined,
  facts = [...BRAND_FACTS],
  reviews: Array<ReturnType<typeof review>> = [],
) => {
  const collection = memoryCollection(facts);
  const config = {
    get: (key: string) =>
      key === 'ENGINE_FACT_STORE_ENABLED' ? on : undefined,
  } as unknown as ConfigService;
  return {
    collection,
    feed: new FactFeed(
      collection as never,
      memoryCollection([JOB]) as never,
      memoryCollection(reviews) as never,
      config,
    ),
  };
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

  it('closes a family the owner turned down, and says why', async () => {
    const { feed } = feedOf(
      'true',
      undefined,
      [1, 2, 3, 4, 5].map((at) => review(at, at > 3 ? 'غامض' : 'ممل')),
    );
    await feed.refresh();
    const [family] = feed.apply(catalog).families;
    expect(family.status).toBe('paused');
    expect(family.bank).toBeUndefined();
    expect(family.pausedReason).toContain('ممل (3)، غامض (2)');
    expect(
      (await feed.earlyStop({ ...JOB, familyKey: 'brand-country' }))!
        .rejections[0],
    ).toEqual({ question: 'سؤال 1', reason: 'ممل' });
  });

  it('counts only this family’s questions from stored facts', async () => {
    const four = [1, 2, 3, 4].map((at) => review(at, 'ممل'));
    const { feed } = feedOf('true', undefined, [
      ...four,
      review(5, 'ممل', { draft: { metadata: { entityId: 'written' } } }),
      review(6, 'ممل', {
        authoring: { assignedSlot: { familyKey: 'other' } },
      }),
      review(7, 'ممل', { jobId: 'job-of-another-scope' }),
      review(8, 'ممل', { reviewStatus: 'pending' }),
    ]);
    await feed.refresh();
    expect(feed.apply(catalog).families[0].status).toBe('active');
  });
});

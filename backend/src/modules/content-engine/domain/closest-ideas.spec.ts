import { SAME_IDEA_GROUPS } from '../../world-content/domain/same-idea';
import type {
  CanonicalFamily,
  CanonicalFamilyCatalog,
} from './canonical-family.types';
import { closestIdeaCap, familiesOfFullIdeas } from './closest-ideas';
import type { SlotAllocationInput } from './creative-plan.types';
import { allocateCreativeSlots } from './creative-slot-allocator';

const catalog = (keys: string[], over: Partial<CanonicalFamily> = {}) =>
  ({
    version: 1,
    worldKey: 'puzzles',
    scopeKey: 'x',
    digest: 'd',
    structuredSources: ['k.md'],
    families: keys.map((familyKey) => ({
      familyKey,
      name: familyKey,
      description: 'd',
      playerSolve: 'p',
      scopeKey: 'x',
      worldKey: 'puzzles',
      modality: 'composed-visual',
      source: 'k.md',
      mechanicFit: { closest: 'EXCELLENT' },
      ...over,
    })),
  }) as unknown as CanonicalFamilyCatalog;

const draw = (
  keys: string[],
  count: number,
  over: Partial<SlotAllocationInput> = {},
) =>
  allocateCreativeSlots({
    worldKey: 'puzzles',
    scopeKey: 'x',
    mechanicKey: 'closest',
    count,
    difficultyQuotas: { medium: count },
    catalog: catalog(keys),
    seed: 's',
    ...over,
  }).slots.map((slot) => slot.familyKey);

const PERCENT = ['how-far-along', 'battery-level', 'how-much-left'];

describe('one idea in a «مين أقرب» batch', () => {
  it('lists no family in two groups', () => {
    const keys = SAME_IDEA_GROUPS.flatMap((group) => [...group.familyKeys]);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('takes one of a group, whatever its families are called', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const drawn = draw([...PERCENT, 'thread-length', 'how-tilted'], 5, {
        seed,
      });
      expect(drawn.filter((key) => PERCENT.includes(key))).toHaveLength(1);
    }
  });

  it('says how many fit instead of filling up with one idea', () => {
    for (const count of [4, 9, 30])
      expect(() => draw([...PERCENT, 'thread-length'], count)).toThrow(
        expect.objectContaining({
          code: 'BATCH_REPEATS_ONE_IDEA',
          details: expect.objectContaining({ maxTargetCount: 3 }),
        }),
      );
    expect(draw([...PERCENT, 'thread-length'], 3)).toHaveLength(3);
  });

  it('holds a family about things to four, and a big batch to a third', () => {
    expect(() => draw(['aircraft-number'], 10)).toThrow(
      expect.objectContaining({
        details: expect.objectContaining({ maxTargetCount: 4 }),
      }),
    );
    expect(draw(['a-year', 'b-year', 'c-year'], 30)).toHaveLength(30);
  });

  it('gives a person the family they named, except inside a group', () => {
    const named = (familyKey: string) => ({
      scopeConstraints: { allowedFamilyKeys: [familyKey] },
    });
    expect(draw(['thread-length'], 8, named('thread-length'))).toHaveLength(8);
    expect(() => draw(PERCENT, 8, named('battery-level'))).toThrow(
      expect.objectContaining({
        details: expect.objectContaining({ maxTargetCount: 1 }),
      }),
    );
  });

  it('fills no batch with two of the several families a person named', () => {
    const named = (allowedFamilyKeys: string[]) => ({
      scopeConstraints: { allowedFamilyKeys },
    });
    const keys = ['release-year', 'view-count', 'phrase-count'];
    expect(() => draw(keys, 10, named(keys.slice(0, 2)))).toThrow(
      expect.objectContaining({
        details: expect.objectContaining({ maxTargetCount: 8 }),
      }),
    );
    const drawn = draw(keys, 10, named(keys));
    for (const key of keys)
      expect(drawn.filter((one) => one === key).length).toBeLessThanOrEqual(4);
    expect(draw(['release-year'], 10, named(['release-year']))).toHaveLength(
      10,
    );
  });

  it('leaves the other challenges alone', () => {
    expect(
      draw(PERCENT, 9, {
        mechanicKey: 'moving-xo',
        catalog: catalog(PERCENT, { mechanicFit: { 'moving-xo': 'GOOD' } }),
      }),
    ).toHaveLength(9);
  });

  it('keeps the older answer when the families are out of questions', () => {
    expect(() =>
      draw(['a-year', 'b-year'], 9, {
        catalog: catalog(['a-year', 'b-year'], { capacity: 2 }),
      }),
    ).toThrow(
      expect.objectContaining({
        code: 'BATCH_EXCEEDS_FAMILY_ROOM',
        details: expect.objectContaining({ maxTargetCount: 4 }),
      }),
    );
  });
});

describe('an idea its World holds enough of', () => {
  it('counts every name of the idea, and batches on their way', () => {
    const held = new Map([
      ['how-far-along', 3],
      ['battery-level', 2],
      ['thread-length', 11],
    ]);
    const keys = ['how-much-left', 'thread-length', 'a-year'];
    expect(familiesOfFullIdeas(keys, held)).toEqual([]);
    expect(familiesOfFullIdeas(keys, held, 1)).toEqual([
      'how-much-left',
      'thread-length',
    ]);
  });

  it('never closes a family that asks about things', () => {
    expect(familiesOfFullIdeas(['a-year'], new Map([['a-year', 90]]))).toEqual(
      [],
    );
    expect(closestIdeaCap('a-year', 30)).toBe(10);
  });
});

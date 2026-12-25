import { thing } from './composed-fun-kit';
import { COMPOSED_PUZZLE_VARIANTS, composePuzzle } from './composed-puzzles';
import {
  FUN_RYO_VARIANTS,
  FunRyoFamily,
  LEGS,
  ODD_GROUPS,
  legSets,
  oddItems,
} from './composed-ryo-fun';
import { FUN_XO_VARIANTS } from './composed-xo-fun';
import { isWalkedFamily } from './composed-visuals';

const FAMILIES = Object.keys(FUN_RYO_VARIANTS) as FunRyoFamily[];
const CASES = FAMILIES.flatMap((family) =>
  (FUN_RYO_VARIANTS[family] as readonly string[]).map(
    (variant) => [family, variant] as const,
  ),
);
const SEEDS = Array.from({ length: 80 }, (_, at) => `seed-${at}`);
const shownIn = (svg: string) =>
  [...svg.matchAll(/data-thing="([^"]+)"/g)].map((found) => found[1]);
const rightOf = (item: ReturnType<typeof composePuzzle>) =>
  item.options.find((option) => option.id === item.correctOptionId)?.label;

describe('the funny families of اقرأ خصمك', () => {
  it('are registered, walk their lists, and are not إكس أو families', () => {
    for (const family of FAMILIES) {
      expect(COMPOSED_PUZZLE_VARIANTS[family]).toEqual(
        FUN_RYO_VARIANTS[family],
      );
      expect(isWalkedFamily(family)).toBe(true);
      expect(FUN_XO_VARIANTS).not.toHaveProperty(family);
    }
  });

  it.each(CASES)('%s/%s: one short question, four choices', (family, key) => {
    for (const seed of SEEDS) {
      const item = composePuzzle(family, seed, key);
      expect(composePuzzle(family, seed, key)).toEqual(item);
      expect(item.prompt.split(' ').length).toBeLessThanOrEqual(9);
      expect(item.options).toHaveLength(4);
      expect(new Set(item.options.map(({ label }) => label)).size).toBe(4);
      expect(item.distractorRationale).toHaveLength(3);
      // The picture has no words at all, so it cannot tell the answer.
      expect(item.svg).not.toContain('<text');
      expect(item.svg).not.toContain('NaN');
    }
  });

  it.each(CASES)('%s/%s repeats nothing in a batch of 10', (family, key) => {
    for (const seed of ['one', 'two', 'three']) {
      const batch = Array.from({ length: 10 }, (_, ordinal) =>
        composePuzzle(family, `${seed}:${ordinal}`, key, { seed, ordinal }),
      );
      expect(new Set(batch.map(({ itemKey }) => itemKey)).size).toBe(10);
    }
  });
});

describe('«مين الغريب بينهم؟»', () => {
  it('has groups of three or more, and an odd one that is never a member', () => {
    for (const variant of Object.keys(ODD_GROUPS)) {
      const items = oddItems(variant);
      expect(new Set(items.map(({ key }) => key)).size).toBe(items.length);
      for (const { group, odd } of items) {
        expect(group.members.length).toBeGreaterThanOrEqual(3);
        expect(group.members).not.toContain(odd);
        for (const key of [...group.members, odd])
          expect(() => thing(key)).not.toThrow();
      }
    }
  });

  it('answers with the one drawing from outside the group', () => {
    for (const [family, variant] of CASES.slice(0, 3))
      for (const seed of SEEDS) {
        const item = composePuzzle(family, seed, variant);
        const shown = shownIn(item.svg);
        const groups = ODD_GROUPS[variant].filter(
          ({ members }) =>
            shown.filter((key) => members.includes(key)).length === 3,
        );
        expect(shown).toHaveLength(4);
        expect(
          groups.map(({ members }) => shown.find((k) => !members.includes(k))),
        ).toContain(shown.find((key) => thing(key).ar === rightOf(item)));
      }
  });

  // Four cards that also split another way would have two right answers.
  it('never draws four cards of which a different one is odd', () => {
    for (const groups of Object.values(ODD_GROUPS))
      for (const { members, odd } of groups)
        for (const one of odd)
          for (const other of groups) {
            if (!other.members.includes(one)) continue;
            expect(
              members.filter((key) => other.members.includes(key)).length,
            ).toBeLessThan(2);
          }
  });
});

describe('«كم رجل عندهم كلهم؟»', () => {
  it('adds the legs of the animals drawn', () => {
    for (const variant of FUN_RYO_VARIANTS['count-the-legs']) {
      expect(legSets(variant).length).toBeGreaterThan(90);
      for (const seed of SEEDS) {
        const item = composePuzzle('count-the-legs', seed, variant);
        const shown = shownIn(item.svg);
        expect(shown).toHaveLength(variant === 'four-animals' ? 4 : 3);
        expect(Number(rightOf(item))).toBe(
          shown.reduce((sum, key) => sum + LEGS[key], 0),
        );
        for (const { label } of item.options) expect(Number(label) % 2).toBe(0);
      }
    }
  });
});

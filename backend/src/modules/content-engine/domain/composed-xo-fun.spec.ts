import {
  areKeyWordsValid,
  holdsKeyWords,
} from '../../../common/utils/key-word-matching.util';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { thing } from './composed-fun-kit';
import { PROVERBS } from './composed-proverbs';
import { COMPOSED_PUZZLE_VARIANTS, composePuzzle } from './composed-puzzles';
import {
  FITS,
  FUN_XO_VARIANTS,
  FunXoFamily,
  JOINS,
  Swap,
  ballAfter,
  joinItems,
  suspectsOf,
  wrongFits,
  wrongJoins,
} from './composed-xo-fun';
import { isWalkedFamily } from './composed-visuals';

const FAMILIES = Object.keys(FUN_XO_VARIANTS) as FunXoFamily[];
const CASES = FAMILIES.flatMap((family) =>
  (FUN_XO_VARIANTS[family] as readonly string[]).map(
    (variant) => [family, variant] as const,
  ),
);
const SEEDS = Array.from({ length: 60 }, (_, at) => `seed-${at}`);
const words = (svg: string) =>
  [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((found) => found[1]);
const rightOf = (item: ReturnType<typeof composePuzzle>) =>
  item.options.find((option) => option.id === item.correctOptionId)?.label;

describe('the funny families of إكس أو', () => {
  it('are registered and walk their lists', () => {
    for (const family of FAMILIES) {
      expect(COMPOSED_PUZZLE_VARIANTS[family]).toEqual(FUN_XO_VARIANTS[family]);
      expect(isWalkedFamily(family)).toBe(true);
    }
  });

  it.each(CASES)('%s/%s asks one short question', (family, variant) => {
    for (const seed of SEEDS) {
      const item = composePuzzle(family, seed, variant);
      expect(composePuzzle(family, seed, variant)).toEqual(item);
      expect(item.prompt.split(' ').length).toBeLessThanOrEqual(9);
      expect(item.prompt).not.toMatch(/[٠-٩]/);
      expect(item.svg).not.toContain('NaN');
      if (family === 'picture-proverb' || family === 'two-meanings') {
        expect(item.options).toEqual([]);
        continue;
      }
      expect(item.acceptedAnswers).toBeUndefined();
      expect(item.options).toHaveLength(4);
      expect(new Set(item.options.map(({ label }) => label)).size).toBe(4);
      expect(
        item.options.filter(({ id }) => id === item.correctOptionId),
      ).toHaveLength(1);
      expect(item.distractorRationale).toHaveLength(3);
      // Letters name every cup and every drawing, the right one among them.
      if (family !== 'cup-game' && family !== 'which-is-right')
        expect(words(item.svg)).not.toContain(rightOf(item));
    }
  });

  it.each(CASES)(
    '%s/%s repeats nothing in a batch of 10',
    (family, variant) => {
      // «أي وحدة الصح؟» has seven things a template.
      const size = family === 'which-is-right' ? 7 : 10;
      for (const seed of ['one', 'two', 'three']) {
        const batch = Array.from({ length: size }, (_, ordinal) =>
          composePuzzle(family, `${seed}:${ordinal}`, variant, {
            seed,
            ordinal,
          }),
        );
        expect(new Set(batch.map(({ svg }) => svg)).size).toBe(size);
        if (batch[0].itemKey)
          expect(new Set(batch.map(({ itemKey }) => itemKey)).size).toBe(size);
      }
    },
  );
});

describe('«وش يجمع الثلاثة؟»', () => {
  it('names drawings that exist', () => {
    for (const join of Object.values(JOINS).flat())
      for (const key of [...join.things, ...(join.also ?? [])])
        expect(() => thing(key)).not.toThrow();
  });

  it('has three wrong answers for each three, none true of two of them', () => {
    const joins = Object.values(JOINS).flat();
    expect(new Set(joins.map(({ answer }) => answer)).size).toBe(joins.length);
    for (const variant of Object.keys(JOINS))
      for (const item of joinItems(variant)) {
        const wrong = wrongJoins(item);
        expect(wrong.length).toBeGreaterThanOrEqual(3);
        for (const answer of wrong) {
          const join = joins.find((one) => one.answer === answer)!;
          const all = [...join.things, ...(join.also ?? [])];
          expect(
            item.three.filter((key) => all.includes(key)).length,
          ).toBeLessThanOrEqual(1);
        }
      }
  });

  it('draws the three the answer is about', () => {
    for (const seed of SEEDS) {
      const item = composePuzzle('what-joins-them', seed, 'what-they-have');
      const shown = [...item.svg.matchAll(/data-thing="([^"]+)"/g)].map(
        (found) => found[1],
      );
      const join = Object.values(JOINS)
        .flat()
        .find(({ answer }) => answer === rightOf(item))!;
      expect(shown).toHaveLength(3);
      for (const key of shown) expect(join.things).toContain(key);
    }
  });
});

describe('«وش الكلمة اللي تركب قبل الثلاث؟»', () => {
  it('never offers a word that goes before one of the three', () => {
    const all = Object.values(FITS).flat();
    expect(new Set(all.map(([word]) => word)).size).toBe(all.length);
    for (const fit of all) {
      const [word, after] = fit;
      expect(after).toHaveLength(3);
      const wrong = wrongFits(fit);
      expect(wrong).not.toContain(word);
      expect(wrong.length).toBeGreaterThan(10);
      for (const other of wrong)
        for (const one of all.find(([name]) => name === other)![1])
          expect(after).not.toContain(one);
    }
  });
});

describe('«مين الحرامي؟»', () => {
  it.each(['two-clues', 'three-clues'])(
    '%s: one suspect fits, and every clue is needed',
    (variant) => {
      for (const seed of SEEDS)
        for (const culprit of ['fox', 'penguin']) {
          const { suspects, clues } = suspectsOf(seed, variant, culprit);
          const fitting = (used: typeof clues) =>
            suspects.filter((one) => used.every((clue) => clue.fits(one)));
          expect(suspects).toHaveLength(4);
          expect(fitting(clues).map(({ key }) => key)).toEqual([culprit]);
          for (const clue of clues)
            expect(
              fitting(clues.filter((one) => one !== clue)).length,
            ).toBeGreaterThan(1);
        }
    },
  );

  it('draws the hats and glasses the clues speak of', () => {
    for (const seed of SEEDS) {
      const item = composePuzzle('who-did-it', seed, 'three-clues');
      const [, culprit, ...rest] = item.variant.split(':');
      expect(rightOf(item)).toBe(thing(culprit).the);
      const count = (mark: string) => item.svg.split(mark).length - 1;
      expect(count('data-glasses')).toBe(
        rest.filter((one) => one.includes('+glasses')).length,
      );
      expect(count('data-thing="hat"')).toBe(
        rest.filter((one) => one.includes('+hat')).length,
      );
    }
  });
});

describe('«الكورة صارت تحت أي كاسة؟»', () => {
  it.each(['three-swaps', 'four-swaps'])(
    '%s: following the arrows drawn gives the answer',
    (variant) => {
      for (const seed of SEEDS) {
        const item = composePuzzle('cup-game', seed, variant);
        const start = Number(/data-ball="(\d)"/.exec(item.svg)![1]);
        const swaps = [...item.svg.matchAll(/data-swap="(\d)-(\d)"/g)].map(
          (found): Swap => [Number(found[1]), Number(found[2])],
        );
        expect(swaps).toHaveLength(variant === 'four-swaps' ? 4 : 3);
        const end = ballAfter(start, swaps);
        expect(end).not.toBe(start);
        expect(rightOf(item)).toBe(['أ', 'ب', 'ج', 'د'][end]);
      }
    },
  );
});

describe('«وش المثل؟»', () => {
  const all = Object.values(PROVERBS).flat();

  it('is typed, and carries its key words to the item', () => {
    const item = composePuzzle('picture-proverb', 'a', 'animals');
    expect(item.acceptedAnswers!.length).toBeGreaterThan(0);
    expect(areKeyWordsValid(item.keyWords)).toBe(true);
  });

  it('every way of saying it holds its own key words, and no digit', () => {
    expect(new Set(all.map(({ key }) => key)).size).toBe(all.length);
    for (const { said, keyWords } of all) {
      expect(areKeyWordsValid(keyWords)).toBe(true);
      expect(new Set(said.map(normalizeAnswer)).size).toBe(said.length);
      for (const one of said) {
        expect(one).not.toMatch(/\p{Nd}/u);
        expect([one, holdsKeyWords(one, keyWords, said)]).toEqual([one, true]);
      }
    }
  });

  it('no proverb is judged right for another', () => {
    for (const { key, said, keyWords } of all)
      for (const other of all.filter((one) => one.key !== key))
        for (const typed of other.said)
          expect([key, typed, holdsKeyWords(typed, keyWords, said)]).toEqual([
            key,
            typed,
            false,
          ]);
  });

  it('never writes a word of it on the picture', () => {
    for (const { draw } of all)
      for (const word of words(draw())) expect(word).toMatch(/^[؟=≠Z]$/);
  });
});

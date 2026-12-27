import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { composePuzzle } from './composed-puzzles';
import {
  LONGEST_TIME_VARIANTS,
  SPANS,
  SWAPPED_PROVERBS,
  TWO_MEANINGS,
  otherWords,
  spanSets,
  swapWord,
} from './composed-word-games';

describe('«وش الكلمة الغلط؟»', () => {
  const all = Object.values(SWAPPED_PROVERBS).flat();

  it('swaps one word, and leaves three others to doubt', () => {
    expect(new Set(all.map(([said]) => said)).size).toBe(all.length);
    for (const swapped of all) {
      const [said, right, wrong] = swapped;
      const written = swapWord(swapped);
      expect(said.split(' ')).toContain(right);
      expect(said.split(' ')).not.toContain(wrong);
      expect(written.split(' ').filter((word) => word === wrong)).toHaveLength(
        1,
      );
      expect([said, otherWords(swapped).length >= 3]).toEqual([said, true]);
    }
  });
});

describe('«أيهم أطول؟»', () => {
  it.each(LONGEST_TIME_VARIANTS)(
    '%s: one of the four is longer than the rest, however long a month is',
    (variant) => {
      const sets = spanSets(variant);
      expect(sets.length).toBeGreaterThan(40);
      for (const set of sets)
        for (const shorter of set.slice(0, 3))
          expect(set[3][1]).toBeGreaterThan(shorter[2]);
      const names = SPANS[variant].map(([said]) => said);
      expect(new Set(names).size).toBe(names.length);
    },
  );

  it('answers with the longest', () => {
    for (let at = 0; at < 60; at += 1) {
      const item = composePuzzle('longest-time', `seed-${at}`, 'calendar');
      const spanOf = (said: string) =>
        SPANS.calendar.find(([name]) => name === said)!;
      const right = item.options.find(({ id }) => id === item.correctOptionId)!;
      for (const { label } of item.options)
        if (label !== right.label)
          expect(spanOf(right.label)[1]).toBeGreaterThan(spanOf(label)[2]);
    }
  });
});

describe('«وش الكلمة؟»', () => {
  const all = Object.values(TWO_MEANINGS).flat();

  it('has a word once, and never writes it in its own clues', () => {
    expect(new Set(all.map(([word]) => word)).size).toBe(all.length);
    for (const [word, one, other, more = []] of all) {
      expect(one).not.toBe(other);
      for (const clue of [one, other]) {
        expect(clue.split(' ').map(normalizeAnswer)).not.toContain(
          normalizeAnswer(word),
        );
        expect(clue.split(' ').length).toBeLessThanOrEqual(4);
      }
      expect(more).not.toContain(word);
    }
  });

  it('is typed: the word and its other spellings are the answers', () => {
    const item = composePuzzle('two-meanings', 'a', 'out-there');
    expect(item.options).toEqual([]);
    expect(item.acceptedAnswers).toContain(item.itemKey);
  });
});

import { EraserWord } from '../domain/eraser-gameplay.plugin';
import { easyBesideHard } from './start-eraser-gameplay.use-case';

const word = (id: string, difficulty: string) =>
  ({ id, difficulty }) as unknown as EraserWord;

describe('the pairs a drawer chooses from', () => {
  it('puts an easier word beside a harder one', () => {
    const pairs = easyBesideHard([
      word('h1', 'hard'),
      word('e1', 'easy'),
      word('m1', 'medium'),
      word('e2', 'easy'),
      word('h2', 'hard'),
      word('m2', 'medium'),
    ]).map(({ difficulty }) => difficulty);
    expect(pairs).toEqual(['easy', 'hard', 'easy', 'hard', 'medium', 'medium']);
  });

  it('keeps every word once', () => {
    for (const count of [4, 5, 8]) {
      const words = Array.from({ length: count }, (_, i) =>
        word(`w${i}`, 'easy'),
      );
      expect(new Set(easyBesideHard(words)).size).toBe(count);
    }
  });
});

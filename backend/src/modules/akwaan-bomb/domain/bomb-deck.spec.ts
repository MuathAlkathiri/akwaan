import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { bombDeck } from './bomb-deck';
import { BOMB_KINDS } from './bomb-question';

const length = (text: string) => [...text].length;

/** What the bomb asks. Taking a question out is deleting its line. */
describe('the bomb’s deck', () => {
  it('has every topic', () => {
    const topics = new Set(bombDeck.map(({ kind }) => kind.split('/')[0]));
    expect([...topics].sort()).toEqual(['anime', 'ball', 'games']);
  });

  it.each(bombDeck.map((question) => [question.id, question] as const))(
    'can ask number %s in seven seconds',
    (id, { kind, prompt, options, picture, reveal }) => {
      expect(id).toMatch(/^[1-9]\d*$/);
      expect(BOMB_KINDS).toContain(kind);
      expect(length(prompt)).toBeGreaterThan(0);
      expect(length(prompt)).toBeLessThanOrEqual(45);
      expect(options).toHaveLength(4);
      expect(new Set(options.map((option) => option.trim())).size).toBe(4);
      for (const option of options) {
        expect(length(option)).toBeGreaterThan(0);
        expect(length(option)).toBeLessThanOrEqual(18);
      }
      for (const address of reveal ? [picture, reveal] : [picture]) {
        const { protocol, host, search } = new URL(address);
        expect([protocol, host, search]).toEqual([
          'https:',
          'media.playakwaan.com',
          '',
        ]);
      }
      // What comes back whole is another file than the one that was asked.
      expect(reveal).not.toBe(picture);
      expect([prompt, ...options].some(mentionsIsrael)).toBe(false);
    },
  );

  it('repeats no number and no picture', () => {
    for (const all of [
      bombDeck.map(({ id }) => id),
      bombDeck.map(({ picture }) => picture),
    ])
      expect(new Set(all).size).toBe(all.length);
  });
});

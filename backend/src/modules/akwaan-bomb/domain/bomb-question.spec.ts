import {
  BombKind,
  BombQuestion,
  dealBombQuestion,
  pickBombQuestion,
  topicOf,
} from './bomb-question';

const some = (kind: BombKind, count: number): BombQuestion[] =>
  Array.from({ length: count }, (_, n) => ({
    id: `${kind}-${n}`,
    kind,
    prompt: 'مين هذا؟',
    options: ['صح', 'أ', 'ب', 'ج'],
    picture: `https://media.test/${kind}-${n}.webp`,
  }));
/** As lopsided as the real one, and more. */
const deck = [
  ...some('anime', 90),
  ...some('ball', 12),
  ...some('games/fifa/owner', 3),
  ...some('games/fifa/rating', 40),
  ...some('games/cod/weapon', 8),
  ...some('games/cod/map', 4),
];
const ids = (kind: string) =>
  deck.filter((q) => q.kind.startsWith(kind)).map(({ id }) => id);
const DRAWS = 6000;
/** How often each part of the deck comes, out of one. */
const shares = (...kinds: string[]) => {
  const drawn = Array.from(
    { length: DRAWS },
    () => pickBombQuestion(deck, new Set()).kind,
  );
  return kinds.map(
    (kind) => drawn.filter((own) => own.startsWith(kind)).length / DRAWS,
  );
};

describe('picking a question', () => {
  it('gives each topic the same chance, whatever its size', () => {
    for (const share of shares('anime', 'ball', 'games'))
      expect(share).toBeCloseTo(1 / 3, 1);
  });

  it('gives each game the same chance, and then each kind of question', () => {
    for (const share of shares('games/fifa', 'games/cod'))
      expect(Math.abs(share - 1 / 6)).toBeLessThan(0.03);
    for (const share of shares(
      'games/fifa/owner',
      'games/fifa/rating',
      'games/cod/weapon',
      'games/cod/map',
    ))
      expect(Math.abs(share - 1 / 12)).toBeLessThan(0.02);
  });

  it('asks nothing twice until all of its topic was seen', () => {
    const seen = new Set(ids('ball').slice(1));
    const only = { shown: ['anime', 'games'] as const };
    for (let n = 0; n < 20; n += 1)
      expect(pickBombQuestion(deck, seen, only).id).toBe('ball-0');
    seen.add('ball-0');
    expect(topicOf(pickBombQuestion(deck, seen, only))).toBe('ball');
  });

  it('shows a seen one rather than the same topic again', () => {
    const seen = new Set([...ids('ball'), ...ids('games')]);
    for (let n = 0; n < 50; n += 1)
      expect(
        topicOf(pickBombQuestion(deck, seen, { shown: ['anime'] })),
      ).not.toBe('anime');
  });

  it('can stay with one topic, without the question that is there', () => {
    const seen = new Set(ids('ball'));
    for (let n = 0; n < 50; n += 1) {
      const picked = pickBombQuestion(deck, seen, {
        topic: 'ball',
        not: 'ball-3',
      });
      expect(topicOf(picked)).toBe('ball');
      expect(picked.id).not.toBe('ball-3');
    }
  });

  it('always has one, also with more skips than topics', () => {
    expect(
      pickBombQuestion(deck, new Set(), {
        shown: ['anime', 'ball', 'games'],
      }),
    ).toBeDefined();
  });
});

describe('dealing the choices', () => {
  const [four] = some('ball', 1);

  it('keeps every choice and always knows where the right one went', () => {
    const places = new Set<number>();
    for (let i = 0; i < 200; i += 1) {
      const dealt = dealBombQuestion(four);
      expect([...dealt.options].sort()).toEqual([...four.options].sort());
      expect(dealt.options[dealt.correct]).toBe('صح');
      places.add(dealt.correct);
    }
    expect(places.size).toBe(4);
  });
});

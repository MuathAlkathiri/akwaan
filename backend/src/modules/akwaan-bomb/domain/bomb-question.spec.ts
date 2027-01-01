import {
  BombQuestion,
  dealBombQuestion,
  pickBombQuestion,
  readBombQuestion,
} from './bomb-question';

const item = (patch: Record<string, unknown> = {}) => ({
  _id: 'q1',
  worldId: 'w1',
  prompt: { ar: 'وش الحيوان في شعار فيراري؟' },
  answerPayload: {
    mode: 'multiple_choice',
    options: [
      { id: 'correct', label: { ar: 'حصان' } },
      { id: 'b', label: { ar: 'ثور' } },
      { id: 'c', label: { ar: 'أسد' } },
    ],
    correctOptionId: 'correct',
  },
  ...patch,
});
const picture = (count = 1, size?: number) => ({
  type: 'image',
  assets: Array.from({ length: count }, (_, i) => ({
    url: `/uploads/p${i}.png`,
    altText: 'حصان',
    size,
  })),
});

describe('which published question fits seven seconds', () => {
  it('reads a short one with choices, right one first', () => {
    expect(readBombQuestion(item())).toEqual({
      id: 'q1',
      worldId: 'w1',
      prompt: 'وش الحيوان في شعار فيراري؟',
      options: ['حصان', 'ثور', 'أسد'],
      correct: 0,
    });
  });

  it('takes one picture, by its address alone', () => {
    const question = readBombQuestion(item({ media: picture() }));
    expect(question?.picture).toBe('/uploads/p0.png');
    expect(JSON.stringify(question)).not.toContain('altText');
  });

  it.each([
    ['a long prompt', { prompt: { ar: 'س'.repeat(46) } }],
    ['two pictures', { media: picture(2) }],
    ['a heavy picture', { media: picture(1, 5_000_000) }],
    ['a picture type with no file', { media: { type: 'image', assets: [] } }],
    ['sound', { media: { ...picture(), type: 'audio' } }],
    ['video', { media: { ...picture(), type: 'video' } }],
    ['a typed answer', { answerPayload: { mode: 'match' } }],
    ['a banned mention', { prompt: { ar: 'وش عاصمة اسرائيل؟' } }],
  ])('leaves out %s', (_name, patch) => {
    expect(readBombQuestion(item(patch))).toBeUndefined();
  });

  it('leaves out a long choice, and more than four', () => {
    const options = (labels: string[]) => ({
      answerPayload: {
        mode: 'multiple_choice',
        options: labels.map((ar, i) => ({ id: `${i}`, label: { ar } })),
        correctOptionId: '0',
      },
    });
    expect(
      readBombQuestion(item(options(['أ', 'ب'.repeat(19)]))),
    ).toBeUndefined();
    expect(
      readBombQuestion(item(options(['أ', 'ب', 'ج', 'د', 'هـ']))),
    ).toBeUndefined();
    expect(readBombQuestion(item(options(['أ', 'ب', 'ج', 'د'])))).toBeDefined();
  });
});

describe('picking one', () => {
  const question = (id: string, worldId: string): BombQuestion => ({
    id,
    worldId,
    prompt: id,
    options: ['1', '2'],
    correct: 0,
  });
  const pool = [
    ...Array.from({ length: 90 }, (_, i) => question(`big${i}`, 'big')),
    question('small0', 'small'),
    question('small1', 'small'),
  ];

  it('gives a small World the same turn as a big one', () => {
    const small = Array.from({ length: 4000 }, () =>
      pickBombQuestion(pool, new Set()),
    ).filter((picked) => picked?.worldId === 'small').length;
    expect(small).toBeGreaterThan(1700);
    expect(small).toBeLessThan(2300);
  });

  it('never repeats one while others remain, then starts again', () => {
    const seen = new Set(pool.slice(1).map(({ id }) => id));
    for (let i = 0; i < 20; i += 1)
      expect(pickBombQuestion(pool, seen)?.id).toBe('big0');
    seen.add('big0');
    expect(pickBombQuestion(pool, seen)).toBeDefined();
  });

  it('can be asked for one without a picture', () => {
    const drawn = { ...question('drawn', 'big'), picture: '/p.png' };
    const picked = pickBombQuestion([drawn, pool[90]], new Set(), {
      withoutPicture: true,
    });
    expect(picked?.id).toBe('small0');
  });

  it('has nothing to give from an empty pool', () => {
    expect(pickBombQuestion([], new Set())).toBeUndefined();
  });
});

describe('dealing the choices', () => {
  const four: BombQuestion = {
    id: 'q',
    worldId: 'w',
    prompt: 'س',
    options: ['صح', 'أ', 'ب', 'ج'],
    correct: 0,
  };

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

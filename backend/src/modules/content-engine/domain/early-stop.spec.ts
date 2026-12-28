import { earlyStopOf, type ReviewedQuestion } from './early-stop';

const reviews = (...marks: Array<string | null>): ReviewedQuestion[] =>
  marks.map((explanation, at) => ({
    rejected: explanation !== null,
    decidedAt: new Date(at * 1_000),
    question: `سؤال ${at}`,
    ...(explanation === null ? {} : { reasonCode: 'LOW_QUALITY', explanation }),
  }));
const bad = (count: number) => Array<string>(count).fill('ممل');
const good = (count: number) => Array<null>(count).fill(null);

describe('a family stops after five rejections of its first ten', () => {
  it('stops at the fifth, and not at the fourth', () => {
    expect(earlyStopOf(reviews(...good(6), ...bad(4)))).toBeNull();
    expect(earlyStopOf(reviews(...good(5), ...bad(5)))).toMatchObject({
      reviewed: 10,
    });
    expect(earlyStopOf(reviews(...bad(5)))).toMatchObject({ reviewed: 5 });
  });

  it('looks at the first ten by the time of the decision', () => {
    const late = reviews(...good(6), ...bad(9));
    expect(earlyStopOf(late)).toBeNull();
    expect(earlyStopOf([...late].reverse())).toBeNull();
  });

  it('a rejection for the picture is not counted, and takes no place', () => {
    const pictures = Array<string>(5).fill('بدون صورة');
    expect(earlyStopOf(reviews(...pictures, ...bad(4)))).toBeNull();
    expect(
      earlyStopOf(reviews(...pictures, ...good(5), ...bad(5))),
    ).toMatchObject({ reviewed: 10 });
  });

  it('keeps each reason, the code’s name where the owner wrote none', () => {
    const [first, ...rest] = reviews(...bad(5));
    const stop = earlyStopOf([
      {
        ...first,
        reasonCode: 'FACTUAL_ERROR',
        explanation: '',
        note: ' قديم ',
      },
      ...rest,
    ])!;
    expect(stop.rejections[0]).toEqual({
      question: 'سؤال 0',
      reason: 'معلومة غلط',
      note: 'قديم',
    });
  });
});

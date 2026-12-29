import {
  asksWhichNever,
  factQuestionOf,
  isCurrentSource,
  isSocialSource,
  questionStatesNumberOf,
} from './fact-question';

describe('asksWhichNever', () => {
  it.each([
    ['أي وحدة ما سوّتها ليغو؟', true],
    ['وش اللي ما باعته هارلي ديفيدسون؟', true],
    ['أي شركة ما قد صنعت سيارة؟', true],
    ['تويتر أول ما طلع، كم حد الحروف في التغريدة؟', false],
    ['وش يصير كل ما نزل المطر؟', false],
    ['بيك باعت مرة وش؟', false],
    ['ليش الكابتن ومساعده ما ياكلون نفس الوجبة؟', false],
  ])('%s: %s', (prompt, expected) => {
    expect(asksWhichNever(prompt)).toBe(expected);
  });
});

describe('questionStatesNumberOf', () => {
  const question = { prompt: 'مزاد ٢٠١٠؟', answers: ['350'] };
  it('reads Arabic digits and the answer', () => {
    expect(questionStatesNumberOf('Sold in 2010.', question)).toBe(true);
    expect(questionStatesNumberOf('Sold for $350.', question)).toBe(true);
    expect(questionStatesNumberOf('Closed in 2014.', question)).toBe(false);
  });
});

describe('isCurrentSource', () => {
  const row = {
    sourceId: 's',
    sourceName: 's',
    url: 'https://s.test',
    excerpt: 'e',
    retrievedAt: '2026-12-29T00:00:00.000Z',
    relation: 'supports' as const,
  };
  it('takes the official page or one of the last year, never an undated one', () => {
    expect(isCurrentSource(row)).toBe(false);
    expect(isCurrentSource({ ...row, official: true })).toBe(true);
    expect(isCurrentSource({ ...row, publishedAt: '2026-03-01' })).toBe(true);
    expect(isCurrentSource({ ...row, publishedAt: '2024-03-01' })).toBe(false);
  });
});

describe('isSocialSource', () => {
  it.each([
    ['https://www.instagram.com/p/1/', true],
    ['https://m.facebook.com/lamborghini', true],
    ['https://old.reddit.com/r/cars', true],
    ['https://www.pinterest.co.uk/pin/1', true],
    ['https://youtu.be/abc', true],
    ['https://www.lamborghini.com/en-en', false],
    ['https://www.netflix.com/title/1', false],
  ])('%s: %s', (url, expected) => {
    expect(isSocialSource({ url })).toBe(expected);
  });
});

describe('factQuestionOf', () => {
  it('reads the right option and every label', () => {
    expect(
      factQuestionOf({
        prompt: { ar: 'س؟' },
        answerPayload: {
          options: [
            { id: 'a', label: { ar: 'واحد' } },
            { id: 'b', label: { ar: 'اثنين' } },
          ],
          correctOptionId: 'b',
        },
      }),
    ).toEqual({ prompt: 'س؟', answers: ['اثنين'], options: ['واحد', 'اثنين'] });
  });
  it('reads a number and accepted answers, and survives no draft', () => {
    expect(
      factQuestionOf({
        prompt: { ar: 'كم؟' },
        answerPayload: { correctValue: 30 },
      }).answers,
    ).toEqual(['30']);
    expect(
      factQuestionOf({ answerPayload: { acceptedAnswers: ['ماسنجر'] } })
        .answers,
    ).toEqual(['ماسنجر']);
    expect(factQuestionOf(null)).toEqual({ prompt: '', answers: [] });
  });
});

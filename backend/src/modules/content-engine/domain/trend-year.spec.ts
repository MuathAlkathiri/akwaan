import type { FoundPage, ReadPage } from './fact-evidence';
import { provenTrendYear } from './trend-year';

const page = (title: string, text: string): ReadPage => ({
  url: 'https://news.example/x',
  title,
  text,
});
const prove = (
  sentence: string,
  over: {
    year?: number | null;
    title?: string;
    text?: string;
    found?: FoundPage[];
    naming?: number[];
  } = {},
) =>
  provenTrendYear({
    reading: {
      year: over.year === undefined ? 2026 : over.year,
      month: 5,
      yearPage: 0,
      yearSentence: sentence,
    },
    names: ['زوزو', 'Zuzu'],
    pages: [page(over.title ?? 'Zuzu', over.text ?? sentence)],
    naming: new Set(over.naming ?? [0]),
    found: over.found ?? [],
    isOnPage: (text, one) => Boolean(one && text && one.text.includes(text)),
  });

describe('the year a thing spread', () => {
  it('is proved by a sentence that says it spread then', () => {
    expect(prove('The Zuzu trend took off in 2026.')).toEqual({
      year: 2026,
      month: 5,
    });
  });

  it.each([
    ['when an old song came out', 'The Zuzu trend song was released in 2026.'],
    ['another year', 'The Zuzu trend took off in 2019.'],
    ['no spread at all', 'Zuzu was in Paris in 2026.'],
  ])('is not proved by a sentence that gives %s', (_what, sentence) => {
    expect(prove(sentence)).toBeNull();
  });

  it('is not proved by a sentence no page holds, or a page about another thing', () => {
    const sentence = 'The Zuzu trend took off in 2026.';
    expect(prove(sentence, { text: 'nothing' })).toBeNull();
    expect(prove(sentence, { naming: [] })).toBeNull();
  });

  it('is proved by the title of a list of that year’s trends', () => {
    const title = 'أشهر ترندات 2026 في السعودية';
    expect(prove('', { year: null, title, text: 'زوزو' })).toEqual({
      year: 2026,
      month: null,
    });
  });

  describe('from a dated result', () => {
    const row = (title: string, snippet: string, url = 'https://a.example/x') =>
      prove('', { found: [{ url, title, snippet }] });

    it('that names the trend in that year', () => {
      expect(row('قصة ترند زوزو', 'منشور في 8 مايو 2026')?.year).toBe(2026);
      expect(row('ترند زوزو', '', 'https://a.example/2026/05/08/x')?.year).toBe(
        2026,
      );
    });

    it('and not one of this year that tells of an older trend', () => {
      expect(row('ترند زوزو', 'نذكر ترند 2019. منشور في 2026')).toBeNull();
      expect(row('زوزو', 'منشور في 2026')).toBeNull();
    });
  });
});

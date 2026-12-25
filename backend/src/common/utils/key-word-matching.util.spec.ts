import { areKeyWordsValid, holdsKeyWords } from './key-word-matching.util';

const accepted = ['القرد في عين أمه غزال'];
const keys = ['قرد', 'غزال'];
const judge = (typed: string) => holdsKeyWords(typed, keys, accepted);

describe('a proverb judged by its key words', () => {
  it.each([
    'القرد في عين أمه غزال',
    'قرد بعين امه غزال',
    'غزال القرد',
    'القِرد في عين امّه غزال!',
    'والقرد عند أمه غزال',
  ])('takes «%s»', (typed) => expect(judge(typed)).toBe(true));

  it.each([
    '',
    'قرد',
    'غزال',
    'القرد في عين أمه',
    'إذا غاب القط العب يا فار',
    // Every animal at once is a list, not the proverb.
    'قرد غزال قط فار أسد كلب حمار جمل',
  ])('refuses «%s»', (typed) => expect(judge(typed)).toBe(false));

  it('forgives one typo in a longer word, and one only', () => {
    expect(judge('القرد في عين أمه غزل')).toBe(true);
    expect(judge('القرد في عين أمه غزاال')).toBe(true);
    // «قرد» is short: a letter off is another word.
    expect(judge('البرد في عين أمه غزال')).toBe(false);
    const long = ['عصفور', 'شجرة'];
    expect(holdsKeyWords('عصفرو شجرة', long, ['عصفور باليد شجرة'])).toBe(true);
    expect(holdsKeyWords('عصفرو شجرا', ['عصفور', 'شجرات'], ['x'])).toBe(false);
  });

  it('one typed word never answers for two key words', () => {
    expect(holdsKeyWords('حجر', ['حجر', 'حجر'], ['حجر على حجر'])).toBe(false);
  });

  it('takes another form of a key word when the item names it', () => {
    const forms = ['قط|قطة|بس', 'فار'];
    const said = ['إذا غاب القط العب يا فار'];
    expect(holdsKeyWords('غاب البس العب يا فأر', forms, said)).toBe(true);
    expect(holdsKeyWords('غاب الكلب العب يا فأر', forms, said)).toBe(false);
  });

  it('refuses key words that cannot judge anything', () => {
    for (const bad of [
      undefined,
      [],
      ['قرد'],
      ['قرد', ' '],
      ['قرد', 5],
      ['قرد', 'عين امه'],
    ])
      expect(areKeyWordsValid(bad)).toBe(false);
    expect(areKeyWordsValid(keys)).toBe(true);
    expect(holdsKeyWords('قرد', ['قرد'], accepted)).toBe(false);
  });
});

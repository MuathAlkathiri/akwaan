import { countriesCalled } from './brand-home';

const called = (text: string, title = 'Testa') => [
  ...new Set(
    countriesCalled({ title, text }, ['Testa', 'تيستا'], 2_500).map(
      ({ country }) => country,
    ),
  ),
];

describe('the countries a page calls a brand’s own', () => {
  it.each([
    ['Testa is an Italian fashion brand founded in France.', ['it']],
    ['Testa is a French house based in Paris.', ['fr']],
    ['The company is headquartered in Milan, Italy.', ['it']],
    ['تيستا هي شركة ملابس فرنسية تأسست في لندن.', ['fr']],
    ['تيستا شركة قديمة ومقرها في باريس.', ['fr']],
  ])('%s', (text, countries) => expect(called(text)).toEqual(countries));

  it.each([
    ['its owner', 'Testa is a clothing brand owned by a Japanese group.'],
    ['one office of many', 'Testa has its European office, based in Paris.'],
    ['where it sells', 'Testa is a clothing brand with shops in Japan.'],
    ['another company', 'Novara is a Japanese clothing brand.'],
  ])('takes no country from %s', (_what, text) =>
    expect(called(text)).toEqual([]),
  );
});

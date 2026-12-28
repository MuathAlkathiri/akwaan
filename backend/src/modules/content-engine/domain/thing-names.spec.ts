import {
  canBeOneThing,
  isAnotherThing,
  isSameName,
  namesThing,
  searchName,
} from './thing-names';

describe('two names of one thing', () => {
  it.each([
    ['لوك الثمانينيات', 'ترند الثمانينات'],
    ['دمية لابوبو', 'لابوبو'],
    ['بلغاري', 'بولغاري'],
    ['قاع الهامور', 'شكاوى أهالي قاع الهامور'],
    ['The Zuzu trend', 'Zuzu'],
    ['زوزو', 'Zuzu'],
    ['لوك الثمانينيات', "The '80s photo trend"],
    ['ترند الثمانينات', '1980s AI trend'],
  ])('«%s» and «%s» can be one', (a, b) => {
    expect(canBeOneThing(a, b)).toBe(true);
    expect(isAnotherThing(a, b)).toBe(false);
  });

  it.each([
    ['تحدي الثلج', 'تحدي الثلج والملح'],
    ['لوك الثمانينيات', 'لوك التسعينيات'],
    ['ترند 2016', 'ترند 2026'],
    ['ترند الورد', 'ترند البرد'],
    ['زلزال', 'الزلزالي'],
    ['لوك الثمانينيات', '1970s AI trend'],
  ])('«%s» and «%s» are two', (a, b) => {
    expect(canBeOneThing(a, b)).toBe(false);
  });

  it('a name that adds a word is another thing', () => {
    expect(isAnotherThing('تحدي الثلج', 'تحدي الثلج والملح')).toBe(true);
    expect(isAnotherThing('زوزو', 'كيكو')).toBe(false);
  });

  it('what is stored once is found under another spelling, not another kind', () => {
    expect(isSameName('ترند الثمانينيات', 'لوك الثمانينات')).toBe(true);
    expect(isSameName('تحدي الثلج', 'لعبة الثلج')).toBe(false);
  });
});

describe('the name a search is made with', () => {
  it.each([
    ['ترند السبعينيات', 'السبعينيات'],
    ['Zuzu trend (2026)', 'Zuzu'],
    ['تحدي الثلج', 'تحدي الثلج'],
    ['ترند', 'ترند'],
  ])('%s → %s', (name, short) => expect(searchName(name)).toBe(short));
});

describe('a text that names a thing', () => {
  it('a shortened name counts only in a line that says it spread', () => {
    const name = 'لوك الثمانينيات';
    expect(namesThing('اجتاح ترند صور الثمانينات المنصات', name)).toBe(true);
    expect(namesThing('كانت الثمانينات سنوات جميلة', name)).toBe(false);
    expect(namesThing('كانت الثمانينات جميلة\nهذا ترند جديد', name)).toBe(
      false,
    );
  });

  it('attached letters are not the word, and a longer word is another', () => {
    expect(namesThing('اشترت بنايكي وأديداس', 'أديداس')).toBe(true);
    expect(namesThing('Zuzuland opened', 'Zuzu')).toBe(false);
  });
});

import { findForbidden } from './travel-call-forbidden.policy';

const PISA = [
  { label: 'بيزا', forms: ['بيزا', 'Pisa'] },
  { label: 'إيطاليا', forms: ['إيطاليا', 'Italy'] },
];

describe('the forbidden words of a place', () => {
  it.each([
    'بيزا',
    'بِيـزا',
    'في بيزا',
    'وبيزا',
    'لبيزا',
    'ب ي ز ا',
    'ب.ي.ز.ا',
    'بي-زا',
    'PISA',
    'pisa!',
    'P I S A',
    'رحت «بيزا»، حلوة',
    'بي_زا',
    'بي/زا',
    'بي*زا',
    'بي،زا',
  ])('blocks %s', (text) => expect(findForbidden(text, PISA)).toBe('بيزا'));

  it.each(['ايطاليا', 'بايطاليا', 'والإيطاليا', 'Italy', 'فإيطاليا'])(
    'blocks %s',
    (text) => expect(findForbidden(text, PISA)).toBe('إيطاليا'),
  );

  it.each(['أكلت بيتزا', 'برج مايل', 'كبي زاوية', 'إيطالي', 'بي زاوية', ''])(
    'allows %s',
    (text) => expect(findForbidden(text, PISA)).toBeNull(),
  );

  const CITY = [
    { label: 'القاهرة', forms: ['القاهرة', 'Cairo'] },
    { label: 'برج إيفل', forms: ['برج إيفل', 'إيفل', 'Eiffel Tower'] },
    { label: 'نيويورك', forms: ['نيويورك', 'نيو يورك', 'New York'] },
    { label: 'باريس', forms: ['باريس', 'Paris'] },
    { label: 'إيفل', forms: ['The Eiffel'] },
  ];

  it.each([
    ['القاهره', 'القاهرة'],
    ['للقاهرة', 'القاهرة'],
    ['قاهرة المعز', 'القاهرة'],
    ['بالقاهرة', 'القاهرة'],
    ['وبالقاهرة', 'القاهرة'],
    ['عالقاهرة', 'القاهرة'],
    ['هالقاهرة', 'القاهرة'],
    ['وهالقاهرة', 'القاهرة'],
    ['ا ل ق ا ه ر ة', 'القاهرة'],
    ['شفت برج ايفل', 'برج إيفل'],
    ['برجايفل', 'برج إيفل'],
    ['the EIFFEL tower', 'برج إيفل'],
    ['eiffel', 'إيفل'],
    ['نيو يورك', 'نيويورك'],
    ['new-york', 'نيويورك'],
    ['newyork', 'نيويورك'],
    ['في نيو يورك', 'نيويورك'],
    ['باريس', 'باريس'],
    ['بباريس', 'باريس'],
    ['مدينة ب ا ر ي س الحلوة', 'باريس'],
  ])('reads %s as %s', (text, label) =>
    expect(findForbidden(text, CITY)).toBe(label),
  );

  it.each([
    'عالم',
    'هالة',
    'عالي',
    'برج،طويل',
    'برج طويل',
    'نيو كاسل',
    'قهر',
    'اريس',
    'أبراج',
  ])('leaves %s alone', (text) => expect(findForbidden(text, CITY)).toBeNull());

  it('keeps a word whose own first letter looks like a prefix', () => {
    const words = [{ label: 'لندن', forms: ['لندن'] }];
    expect(findForbidden('لندن', words)).toBe('لندن');
    expect(findForbidden('ندن', words)).toBeNull();
  });

  it('catches letters after a one-letter word that is not part of them', () => {
    expect(findForbidden('و ب ي ز ا', PISA)).toBe('بيزا');
  });

  it('compares the word the traveller reads, listed as a spelling or not', () => {
    expect(findForbidden('بيزا', [{ label: 'بيزا', forms: ['Pisa'] }])).toBe(
      'بيزا',
    );
  });

  /** «أل» of the word itself is not the article: «ألمع» is not «مع». */
  const OWN_AL = [
    { label: 'رجال ألمع', forms: ['رجال ألمع', 'ألمع'] },
    { label: 'ألمانيا', forms: ['ألمانيا', 'ألماني', 'ألمان'] },
  ];

  it.each(['الناس تتصور مع بعض', 'ماني عارف وين أنا', 'سبايدر مان'])(
    'never takes «أل» off a word that starts with it: %s',
    (text) => expect(findForbidden(text, OWN_AL)).toBeNull(),
  );

  it.each([
    ['المع', 'رجال ألمع'],
    ['في ألمع', 'رجال ألمع'],
    ['رجال المع', 'رجال ألمع'],
    ['الماني', 'ألمانيا'],
    ['أكل ألماني', 'ألمانيا'],
    ['بالألمان', 'ألمانيا'],
    ['والمانيا', 'ألمانيا'],
    ['ا ل م ا ن ي', 'ألمانيا'],
  ])('still reads %s as %s', (text, label) =>
    expect(findForbidden(text, OWN_AL)).toBe(label),
  );

  /** Everyday words whose first letter is their own, not «ب» or «ف» or «ك». */
  const BALL_AND_DOOR = [
    { label: 'كرة', forms: ['كرة'] },
    { label: 'باب', forms: ['باب'] },
  ];

  it.each(['أشوفكم بكرة', 'وبكرة نرجع', 'عندي فكرة', 'الفكرة حلوة', 'وكباب'])(
    'leaves %s alone',
    (text) => expect(findForbidden(text, BALL_AND_DOOR)).toBeNull(),
  );

  it.each([
    ['وكرة', 'كرة'],
    ['بالكرة', 'كرة'],
    ['للباب', 'باب'],
    ['بباب', 'باب'],
  ])('still reads %s as %s', (text, label) =>
    expect(findForbidden(text, BALL_AND_DOOR)).toBe(label),
  );

  it('never matches an empty spelling', () => {
    expect(
      findForbidden('كلام', [{ label: 'x', forms: ['', '…'] }]),
    ).toBeNull();
  });
});

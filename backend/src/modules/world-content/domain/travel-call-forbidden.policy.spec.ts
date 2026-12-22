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

  it('never matches an empty spelling', () => {
    expect(
      findForbidden('كلام', [{ label: 'x', forms: ['', '…'] }]),
    ).toBeNull();
  });
});

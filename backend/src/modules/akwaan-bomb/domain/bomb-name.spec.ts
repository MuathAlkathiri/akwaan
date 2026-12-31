import { screenBombName } from './bomb-name';

describe('a name on the bomb board', () => {
  it.each([
    ['  فهد  ', 'فهد'],
    ['أبو   سعد', 'أبو سعد'],
    ['Fahad 7', 'Fahad 7'],
    ['فـــهـد', 'فهد'],
    ['سَعْد', 'سعد'],
    ['نيكول', 'نيكول'],
    ['خولة', 'خولة'],
    ['كسرى', 'كسرى'],
    ['زبيدة', 'زبيدة'],
    ['عبدالله', 'عبدالله'],
    ['عبد الله', 'عبد الله'],
    ['حسام', 'حسام'],
    ['Cassie', 'Cassie'],
    ['Hassan', 'Hassan'],
  ])('keeps %j', (typed, kept) => {
    expect(screenBombName(typed)).toEqual({ ok: true, name: kept });
  });

  it.each([
    '',
    '   ',
    '<b>x</b>',
    'سعد!',
    'a@b.com',
    '😀',
    'سعد\u202e',
    'Иван',
    'اسم طويل جدا جدا',
  ])('refuses the shape of %j', (typed) => {
    expect(screenBombName(typed)).toEqual({ ok: false, reason: 'shape' });
  });

  it.each([
    'شرموط',
    'ش ر م و ط',
    'شررررموط',
    'شر3موط',
    'كس',
    'ك س',
    'كسسس امك',
    'قحبه',
    'قـحـبـة',
    'fuck',
    'f u c k',
    'fuuuck',
    'fuck you',
    'sh1t',
    'b1tch',
    'FUCK7',
    'الله',
    'بن سلمان',
    'اسرائيل',
    'إسـرائيل',
    'اس رائيل',
    'israel',
    '1srael',
  ])('refuses the word in %j', (typed) => {
    expect(screenBombName(typed)).toEqual({ ok: false, reason: 'word' });
  });
});

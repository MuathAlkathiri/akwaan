import {
  matchSpokenAnswer,
  normalizeSpokenAnswer,
} from './spoken-answer-matching.util';

const hit = (heard: string[], accepted: string[]) =>
  matchSpokenAnswer(heard, accepted)?.acceptedIndex;

describe('spoken answer matching', () => {
  it('folds digits in every script and spoken number words', () => {
    expect(normalizeSpokenAnswer('٢٠١٨')).toBe('2018');
    expect(hit(['ثلاثة صفر'], ['3-0'])).toBe(0);
    expect(hit(['٣'], ['ثلاثة'])).toBe(0);
  });

  it('folds hamza seats and spacing inside compound names', () => {
    expect(hit(['عبد الله'], ['عبدالله'])).toBe(0);
    expect(hit(['مسؤول'], ['مسوول'])).toBe(0);
  });

  it('takes the answer said inside a short sentence', () => {
    expect(hit(['هذا ميسي'], ['ليونيل ميسي', 'ميسي'])).toBe(1);
    expect(hit(['اعتقد انه ريال مدريد'], ['ريال مدريد'])).toBe(0);
  });

  it('refuses a long sentence that only mentions the answer', () => {
    expect(
      hit(['برشلونة ولا اتلتيكو ولا يوفنتوس ولا ريال مدريد'], ['ريال مدريد']),
    ).toBeUndefined();
  });

  it('forgives one spelling difference in a long word', () => {
    expect(hit(['كرستيانو رونالدو'], ['كريستيانو رونالدو'])).toBe(0);
    expect(hit(['امبابي'], ['مبابي'])).toBe(0);
  });

  it('keeps short words and numbers exact', () => {
    expect(hit(['قط'], ['قطر'])).toBeUndefined();
    expect(hit(['2019'], ['2018'])).toBeUndefined();
    expect(hit(['ريال مدريد'], ['اتلتيكو مدريد'])).toBeUndefined();
  });

  it('prefers an exact second reading over a loose first one', () => {
    expect(matchSpokenAnswer(['هذا ميسي', 'ميسي'], ['ميسي'])?.heard).toBe(
      'ميسي',
    );
  });

  it('never matches nothing', () => {
    expect(hit(['', '  '], ['ميسي'])).toBeUndefined();
  });
});

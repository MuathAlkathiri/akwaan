import {
  isOnlyFiller,
  matchSpokenAnswer,
  normalizeSpokenAnswer,
  soundSkeleton,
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

  describe('a name said inside a sentence', () => {
    it('drops ال from every word, not only the first', () => {
      expect(hit(['هذا الهلال'], ['الهلال'])).toBe(0);
      expect(hit(['اعتقد انه الاتحاد'], ['الاتحاد'])).toBe(0);
      expect(hit(['نادي الهلال'], ['الهلال'])).toBe(0);
    });

    it('looks past hesitation and lead-ins', () => {
      expect(hit(['اممم الهلال'], ['الهلال'])).toBe(0);
      expect(hit(['اووه هذا الهلال'], ['الهلال'])).toBe(0);
      expect(hit(['يا شباب والله اعتقد انه الهلال'], ['الهلال'])).toBe(0);
      expect(hit(['امم هذا كريستيانو رونالدو'], ['كريستيانو رونالدو'])).toBe(0);
    });

    it('still matches an answer that contains a lead-in word', () => {
      expect(hit(['هذا هو'], ['هذا هو'])).toBe(0);
    });

    it('keeps refusing a reading that names something else', () => {
      expect(hit(['اممم النصر'], ['الهلال'])).toBeUndefined();
      expect(hit(['هذا'], ['الهلال'])).toBeUndefined();
    });

    it('knows a reading made only of hesitation', () => {
      expect(isOnlyFiller('اممم')).toBe(true);
      expect(isOnlyFiller('اوه هذا')).toBe(true);
      expect(isOnlyFiller('اممم الهلال')).toBe(false);
      expect(isOnlyFiller('')).toBe(false);
    });

    it('folds ال per word in both the heard and the accepted text', () => {
      expect(normalizeSpokenAnswer('هذا الهلال')).toBe('هذا هلال');
      expect(normalizeSpokenAnswer('كأس العالم')).toBe('كاس عالم');
    });
  });

  describe('a name said in Arabic for an answer authored in English', () => {
    it('reduces both scripts to the same consonants', () => {
      expect(soundSkeleton('Naruto')).toBe(soundSkeleton('ناروتو'));
      expect(soundSkeleton('Porsche')).toBe(soundSkeleton('بورش'));
      expect(soundSkeleton('Lamborghini')).toBe(soundSkeleton('لامبورغيني'));
      expect(soundSkeleton('Real Madrid')).toBe(soundSkeleton('ريال مدريد'));
    });

    it('accepts the transliteration a recogniser writes', () => {
      expect(hit(['ناروتو'], ['Naruto'])).toBe(0);
      expect(hit(['بورش'], ['Porsche'])).toBe(0);
      expect(hit(['هذا بورشه'], ['Porsche'])).toBe(0);
      expect(hit(['مرسيدس'], ['Mercedes'])).toBe(0);
      expect(hit(['لامبورجيني'], ['Lamborghini'])).toBe(0);
      expect(hit(['ريال مدريد'], ['Real Madrid'])).toBe(0);
      expect(hit(['اممم كاكاشي'], ['Kakashi'])).toBe(0);
    });

    it('works the other way, English heard for an Arabic answer', () => {
      expect(hit(['Naruto'], ['ناروتو'])).toBe(0);
    });

    it('refuses a different name that only shares a few sounds', () => {
      expect(hit(['ساسكي'], ['Naruto'])).toBeUndefined();
      expect(hit(['فيراري'], ['Porsche'])).toBeUndefined();
      expect(hit(['برشلونه'], ['Real Madrid'])).toBeUndefined();
      expect(hit(['ميسي'], ['Mbappe'])).toBeUndefined();
    });

    it('leaves names too short to tell apart to their spellings', () => {
      // L F is Luffy, but also too many other things.
      expect(hit(['لوفي'], ['Luffy'])).toBeUndefined();
    });
  });
});

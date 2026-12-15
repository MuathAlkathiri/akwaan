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

  it('takes the answer out of a long, overlapping sentence', () => {
    // Owner, 2026-12-10: when voices overlap and the right answer is among
    // what was heard, it counts. This used to be refused as "reading a list".
    expect(
      hit(['برشلونة ولا اتلتيكو ولا يوفنتوس ولا ريال مدريد'], ['ريال مدريد']),
    ).toBe(0);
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

  describe('a name the recogniser misheard (closed vocabulary)', () => {
    const pool = (heard: string[], accepted: string[], others: string[]) =>
      matchSpokenAnswer(heard, accepted, { otherAnswers: others })
        ?.acceptedIndex;

    it("accepts the owner's case: «جيرايا» heard as «جيرية»", () => {
      expect(hit(['جيرية'], ['جيرايا'])).toBe(0);
      expect(hit(['جيرية'], ['Jiraiya', 'جيرايا'])).toBe(1);
    });

    it('treats long vowels and a final ة/ا/ه as half a difference', () => {
      expect(hit(['اتاشي'], ['ايتاتشي'])).toBe(0);
      expect(hit(['زرو'], ['زورو'])).toBe(0);
      expect(hit(['لفي'], ['لوفي'])).toBe(0);
      expect(hit(['مانشستر ستي'], ['مانشستر سيتي'])).toBe(0);
    });

    it('treats letters a recogniser swaps as half a difference', () => {
      expect(hit(['جوكو'], ['غوكو'])).toBe(0);
      expect(hit(['قوكو'], ['غوكو'])).toBe(0);
      expect(hit(['طنجيرو'], ['تانجيرو'])).toBe(0);
    });

    it('ignores where the recogniser put the spaces', () => {
      expect(hit(['بن زيمه'], ['بنزيما'])).toBe(0);
      expect(hit(['ليه فاي'], ['ليفاي'])).toBe(0);
    });

    it('finds a misheard name inside a long, overlapping sentence', () => {
      expect(hit(['قول قول بسرعه الوقت يخلص جيرايا'], ['جيرايا'])).toBe(0);
      expect(hit(['قول قول بسرعه الوقت يخلص جيرية'], ['جيرايا'])).toBe(0);
      expect(hit(['ناروتو لا ساسكي لا جيرايا صح'], ['جيرايا'])).toBe(0);
      expect(
        hit(['برشلونه لا لا ريال مدري يا رجال بسرعه'], ['ريال مدريد']),
      ).toBe(0);
    });

    it('still refuses a different name', () => {
      expect(hit(['ناروتو'], ['جيرايا'])).toBeUndefined();
      // A name half said is not said: this is what an interim reading looks
      // like a moment before the player finishes the word.
      expect(hit(['جير'], ['جيرايا'])).toBeUndefined();
      expect(hit(['كاكا'], ['كاكاشي'])).toBeUndefined();
      expect(hit(['ساكورا'], ['ساسكي'])).toBeUndefined();
      expect(hit(['رونالدينيو'], ['رونالدو'])).toBeUndefined();
      expect(hit(['النصر'], ['الهلال'])).toBeUndefined();
      expect(hit(['قط'], ['قطر'])).toBeUndefined();
      expect(hit(['2019'], ['2018'])).toBeUndefined();
      expect(hit(['يا شباب بسرعه الوقت يخلص'], ['جيرايا'])).toBeUndefined();
    });

    it('never lets a near name in the same pool cross-accept', () => {
      // «ايران» is one letter from «ايرين», and is itself another item.
      expect(pool(['ايران'], ['ايرين'], ['ايران'])).toBeUndefined();
      expect(pool(['ايران'], ['ايرين'], [])).toBe(0);
      // Said the other item, nearly: closer to it than to this one.
      expect(pool(['موسي'], ['ميسي'], ['موسى'])).toBeUndefined();
      expect(pool(['غوهان'], ['غوكو'], ['غوهان'])).toBeUndefined();
      expect(pool(['كاكا'], ['كاكاشي'], ['كاكا'])).toBeUndefined();
      // Halfway between two items is nobody's answer.
      expect(pool(['سانو'], ['سانجي'], ['سابو'])).toBeUndefined();
      // The item's own answer is never blocked by another item's.
      expect(pool(['ايرين'], ['ايرين'], ['ايران'])).toBe(0);
      expect(pool(['جيرية'], ['جيرايا'], ['ناروتو', 'ساسكي'])).toBe(0);
      // An answer two items share blocks neither.
      expect(pool(['ميسي'], ['ميسي'], ['ميسي'])).toBe(0);
    });

    it('applies the pool check to the one-letter and cross-script passes', () => {
      // «كاكا» sounds like the start of "Kakashi", but it is another item.
      expect(pool(['كاكاشي'], ['Kakashi'], ['كاكا'])).toBe(0);
      expect(pool(['كريستيانو'], ['كرستيانو'], ['كريستيانو'])).toBeUndefined();
      expect(pool(['بورشه'], ['Porsche'], ['بورشه'])).toBeUndefined();
    });

    it('takes a short name through the slips a Gulf room and a recogniser make', () => {
      // ض/ظ and ث/ت are one sound in Gulf speech; a recogniser drops ع and
      // hears ح as ه. Each is one slip, and fits a three-letter name.
      expect(hit(['تور'], ['ثور'])).toBe(0);
      expect(hit(['الظبع'], ['الضبع'])).toBe(0);
      expect(hit(['همد'], ['حمد'])).toBe(0);
      expect(hit(['هوت'], ['حوت'])).toBe(0);
      expect(hit(['فحد'], ['فهد'])).toBe(0);
      expect(hit(['امر'], ['عمر'])).toBe(0);
      expect(hit(['هذا تور'], ['ثور'])).toBe(0);
      // A four-letter name already allowed any one slip; it still does.
      expect(hit(['ظاري'], ['ضاري'])).toBe(0);
      expect(hit(['ميثي'], ['ميسي'])).toBe(0);
      expect(hit(['كطر'], ['قطر'])).toBe(0);
    });

    it('still refuses a short name that is a different word', () => {
      expect(hit(['فين'], ['فيل'])).toBeUndefined();
      expect(hit(['اسط'], ['أسد'])).toBeUndefined();
      expect(hit(['نور'], ['ثور'])).toBeUndefined();
      // Two letters leave no room for any slip.
      expect(hit(['ضب'], ['دب'])).toBeUndefined();
      // Two slips in three letters is another word.
      expect(hit(['تحر'], ['ثهر'])).toBeUndefined();
    });

    it('lets a pool answer refuse a homophone slip toward it', () => {
      // «تور» is one slip from «ثور», but it is exactly «تور», another item.
      expect(pool(['تور'], ['ثور'], ['تور'])).toBeUndefined();
      expect(pool(['همد'], ['حمد'], ['همد'])).toBeUndefined();
      expect(pool(['ظب'], ['ضب'], ['دب'])).toBeUndefined();
      // A pool answer further away blocks nothing.
      expect(pool(['تور'], ['ثور'], ['نور', 'نمر'])).toBe(0);
    });
  });

  describe('invisible format marks from phone dictation', () => {
    it('matches Arabic answers prefixed with U+200F (RLM)', () => {
      expect(hit(['\u200Fالنسر'], ['النسر', 'Eagle'])).toBe(0);
      expect(hit(['\u200Fالدب'], ['الدب', 'Bear'])).toBe(0);
      expect(hit(['\u200Fالأسد'], ['الأسد', 'Lion'])).toBe(0);
      expect(hit(['\u200Fميتسوري'], ['ميتسوري', 'Mitsuri'])).toBe(0);
    });

    it('matches a joined multi-word answer (regression guard for rolling window)', () => {
      expect(hit(['نجم البحر'], ['نجم البحر'])).toBe(0);
    });
  });
});

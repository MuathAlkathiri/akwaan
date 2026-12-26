import {
  ComposedPuzzleDrawing,
  W,
  asOptions,
  frame,
  sameReason,
  seededRandom,
  shuffled,
} from './composed-kit';
import {
  DrawPlace,
  card,
  goldPill,
  label,
  nextOf,
  onceEntityId,
} from './composed-fun-kit';

/**
 * Three text puzzles the engine writes itself (owner, 2026-12-26): the wrong
 * word in a proverb and the longest time, for اقرأ خصمك; the word with two
 * meanings, typed, for إكس أو.
 */
export const WRONG_WORD_VARIANTS = ['animals', 'sayings'] as const;
export const LONGEST_TIME_VARIANTS = ['clock', 'calendar'] as const;
export const TWO_MEANINGS_VARIANTS = ['body-and-home', 'out-there'] as const;

// ---------------------------------------------------------------------------
// «وش الكلمة الغلط؟»: a well-known proverb with one word swapped
// ---------------------------------------------------------------------------

/** [the proverb as people say it, its word, what is written instead]. */
type Swapped = readonly [said: string, right: string, wrong: string];

export const SWAPPED_PROVERBS: Record<
  (typeof WRONG_WORD_VARIANTS)[number],
  readonly Swapped[]
> = {
  animals: [
    ['القرد في عين أمه غزال', 'غزال', 'أسد'],
    ['عصفور باليد ولا عشرة على الشجرة', 'الشجرة', 'السطح'],
    ['إذا غاب القط العب يا فار', 'القط', 'الكلب'],
    ['اللي ما يعرف الصقر يشويه', 'يشويه', 'يطبخه'],
    ['الطيور على أشكالها تقع', 'تقع', 'تطير'],
    ['ضرب عصفورين بحجر واحد', 'بحجر', 'بسهم'],
    ['القشة التي قصمت ظهر البعير', 'البعير', 'الحصان'],
    ['الديك الفصيح من البيضة يصيح', 'يصيح', 'يطير'],
    ['كل ديك على مزبلته صياح', 'مزبلته', 'شجرته'],
    ['القافلة تسير والكلاب تنبح', 'والكلاب', 'والقطط'],
    ['السمك الكبير ياكل الصغير', 'ياكل', 'يحب'],
    ['هذا الشبل من ذاك الأسد', 'الأسد', 'النمر'],
    ['لا تحط العربة قبل الحصان', 'الحصان', 'الجمل'],
    ['ياكل مع الذيب ويبكي مع الراعي', 'ويبكي', 'ويضحك'],
    ['الكلب اللي ينبح ما يعض', 'يعض', 'ينام'],
  ],
  sayings: [
    ['القرش الأبيض ينفع في اليوم الأسود', 'الأسود', 'الأحمر'],
    ['اللي يخاف من العفريت يطلع له', 'العفريت', 'المدير'],
    ['يسوي من الحبة قبة', 'قبة', 'خيمة'],
    ['رجعت حليمة لعادتها القديمة', 'حليمة', 'فاطمة'],
    ['مصائب قوم عند قوم فوائد', 'فوائد', 'هدايا'],
    ['في التأني السلامة وفي العجلة الندامة', 'الندامة', 'الغرامة'],
    ['الوقاية خير من العلاج', 'العلاج', 'السهر'],
    ['الوقت كالسيف إن لم تقطعه قطعك', 'كالسيف', 'كالحبل'],
    ['من جد وجد ومن زرع حصد', 'حصد', 'أكل'],
    ['من طلب العلا سهر الليالي', 'العلا', 'النوم'],
    ['رب أخ لم تلده أمك', 'أمك', 'خالتك'],
    ['على قد لحافك مد رجولك', 'رجولك', 'يدينك'],
    ['ما كل ما يلمع ذهب', 'ذهب', 'فضة'],
    ['لا تحط البيض كله في سلة وحدة', 'سلة', 'ثلاجة'],
    ['كلام الليل يمحوه النهار', 'النهار', 'المطر'],
    ['من حفر حفرة لأخيه وقع فيها', 'وقع', 'نام'],
    ['يصطاد في الماء العكر', 'يصطاد', 'يسبح'],
    ['اللي في القدر يطلعه الملاس', 'القدر', 'الثلاجة'],
    ['بعد ما شاب ودوه الكتاب', 'الكتاب', 'الملعب'],
    ['يد وحدة ما تصفق', 'تصفق', 'تطبخ'],
    ['إذا كان الكلام من فضة فالسكوت من ذهب', 'ذهب', 'خشب'],
    ['خير الكلام ما قل ودل', 'الكلام', 'الطعام'],
    ['العقل السليم في الجسم السليم', 'الجسم', 'البيت'],
    ['درهم وقاية خير من قنطار علاج', 'علاج', 'عسل'],
    ['العين بصيرة واليد قصيرة', 'قصيرة', 'طويلة'],
    ['اللي يده في الموية مو مثل اللي يده في النار', 'النار', 'الثلج'],
    ['ما حك جلدك مثل ظفرك', 'ظفرك', 'مشطك'],
    ['تجري الرياح بما لا تشتهي السفن', 'السفن', 'الطيور'],
    ['لا تؤجل عمل اليوم إلى الغد', 'عمل', 'نوم'],
    ['رضا الناس غاية لا تدرك', 'الناس', 'الأطفال'],
    ['كل إناء بما فيه ينضح', 'ينضح', 'يطبخ'],
    ['إن غدا لناظره قريب', 'قريب', 'بعيد'],
    ['رحلة الألف ميل تبدأ بخطوة', 'بخطوة', 'بسيارة'],
    ['الضربة اللي ما تقتلك تقويك', 'تقويك', 'تضحكك'],
    ['اللي بيته من زجاج ما يرمي الناس بالحجارة', 'زجاج', 'خشب'],
    ['امش عدل يحتار عدوك فيك', 'عدوك', 'جارك'],
    ['خذ الحكمة من أفواه المجانين', 'المجانين', 'التماسيح'],
    ['الساكت عن الحق شيطان أخرس', 'أخرس', 'أحمر'],
    ['رب صدفة خير من ألف ميعاد', 'ميعاد', 'ريال'],
    ['من راقب الناس مات هما', 'الناس', 'الطيور'],
    ['الباب اللي يجيك منه الريح سده واستريح', 'الريح', 'الجيران'],
    ['أعط الخباز خبزه ولو أكل نصفه', 'الخباز', 'النجار'],
    ['يا رايح كثر ملايح', 'ملايح', 'فلوسك'],
  ],
};

/** Laid out right to left even when it opens with a digit («200 دقيقة»). */
const rtl = (value: string): string => `\u200F${value}`;

/** Little words nobody would suspect: offered only when nothing else is left. */
const SMALL = new Set(
  'من في ما لا على إلى يا اللي التي إن عن مو لم كل ولا ولو إذا وفي ومن بما رب'.split(
    ' ',
  ),
);

export const swapWord = ([said, right, wrong]: Swapped): string => {
  const words = said.split(' ');
  // The last one: where a word comes twice, the ending is the one people know.
  words[words.lastIndexOf(right)] = wrong;
  return words.join(' ');
};

/** The other words of the sentence, the telling ones first. */
export const otherWords = (swapped: Swapped): string[] => {
  const words = [...new Set(swapWord(swapped).split(' '))].filter(
    (word) => word !== swapped[2],
  );
  return [
    ...words.filter((word) => !SMALL.has(word)),
    ...words.filter((word) => SMALL.has(word)),
  ];
};

/** Text on two lines when it is long, each as big as it fits. */
function bigText(value: string, cy: number, width: number, most: number) {
  const words = value.split(' ');
  const half = Math.ceil(words.length / 2);
  const lines =
    value.length > 20
      ? [words.slice(0, half).join(' '), words.slice(half).join(' ')]
      : [value];
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.min(most, width / (longest * 0.56));
  return lines
    .map((line, at) =>
      label(line, W / 2, cy + (at - (lines.length - 1) / 2) * size * 1.7, size),
    )
    .join('');
}

export function composeWrongWord(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`wrong-word-proverb:${variantKey}:${seed}`);
  const swapped = nextOf(
    SWAPPED_PROVERBS[variantKey as (typeof WRONG_WORD_VARIANTS)[number]],
    `swapped:${variantKey}`,
    seed,
    place,
    ([said]) => onceEntityId('wrong-word-proverb', said),
  );
  const [said, right, wrong] = swapped;
  const written = swapWord(swapped);
  const others = otherWords(swapped);
  const telling = others.filter((word) => !SMALL.has(word));
  const chosen = asOptions(
    [
      wrong,
      ...(telling.length >= 3 ? shuffled(telling, random) : others).slice(0, 3),
    ],
    wrong,
    random,
  );
  return {
    familyKey: 'wrong-word-proverb',
    variantKey,
    variant: `${variantKey}:${said}`,
    itemKey: said,
    prompt: 'وش الكلمة الغلط؟',
    ...chosen,
    distractorRationale: sameReason(
      chosen.options,
      chosen.correctOptionId,
      `مكانها صح، والمثل: ${said}`,
    ),
    altText: `مثل فيه كلمة غلط: ${written}`,
    concept: 'Spot the one swapped word of a proverb everybody knows.',
    factualClaim: `The proverb is «${said}»: «${wrong}» stands in for «${right}».`,
    svg: frame(card(60, 110, 1080, 455) + bigText(written, 337, 1000, 120)),
  };
}

// ---------------------------------------------------------------------------
// «أيهم أطول؟»: four lengths of time in different words
// ---------------------------------------------------------------------------

/** [as it is written, its least, its most]: a month is 28 days or 31. */
type Span = readonly [said: string, least: number, most: number];

const exact = (said: string, value: number): Span => [said, value, value];

export const SPANS: Record<
  (typeof LONGEST_TIME_VARIANTS)[number],
  readonly Span[]
> = {
  // Seconds.
  clock: [
    exact('100 ثانية', 100),
    exact('دقيقة ونص', 90),
    exact('دقيقتين', 120),
    exact('200 ثانية', 200),
    exact('3 دقايق', 180),
    exact('4 دقايق', 240),
    exact('300 ثانية', 300),
    exact('80 دقيقة', 4800),
    exact('ساعة وربع', 4500),
    exact('ساعة ونص', 5400),
    exact('100 دقيقة', 6000),
    exact('ساعتين إلا ربع', 6300),
    exact('ساعتين', 7200),
    exact('130 دقيقة', 7800),
    exact('150 دقيقة', 9000),
    exact('ساعتين وربع', 8100),
    exact('3 ساعات', 10800),
    exact('200 دقيقة', 12000),
  ],
  // Days.
  calendar: [
    exact('10 أيام', 10),
    exact('200 ساعة', 200 / 24),
    exact('أسبوع', 7),
    exact('أسبوعين', 14),
    exact('300 ساعة', 12.5),
    exact('50 يوم', 50),
    exact('6 أسابيع', 42),
    ['شهرين', 59, 62],
    exact('70 يوم', 70),
    exact('100 يوم', 100),
    ['3 شهور', 89, 92],
    exact('12 أسبوع', 84),
    ['4 شهور', 120, 123],
    exact('15 أسبوع', 105),
    ['سنة', 365, 366],
    exact('50 أسبوع', 350),
    exact('400 يوم', 400),
    ['11 شهر', 334, 337],
    ['سنة ونص', 546, 550],
    exact('500 يوم', 500),
    exact('70 أسبوع', 490),
    ['16 شهر', 485, 489],
  ],
};

/** What a length is counted in, so that a set is never four of one unit. */
const unitOf = ([said]: Span): string => {
  const [first, second] = said.split(' ');
  return (/^\d/.test(first) ? second : first).slice(0, 3);
};

/**
 * Fours worth asking: close enough to need a sum, one clearly the longest,
 * no two that may be equal, and at least two units among them.
 */
export function spanSets(variantKey: string): Span[][] {
  const all = [
    ...SPANS[variantKey as (typeof LONGEST_TIME_VARIANTS)[number]],
  ].sort((a, b) => a[1] - b[1]);
  const sets: Span[][] = [];
  const grow = (from: number, set: Span[]): void => {
    if (set.length === 4) {
      if (new Set(set.map(unitOf)).size > 1) sets.push(set);
      return;
    }
    for (let at = from; at < all.length; at += 1) {
      const last = set[set.length - 1];
      if (last && all[at][1] <= last[2] * 1.02) continue;
      if (set.length && all[at][1] > set[0][2] * 1.9) break;
      grow(at + 1, [...set, all[at]]);
    }
  };
  grow(0, []);
  return sets;
}

export function composeLongestTime(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`longest-time:${variantKey}:${seed}`);
  const keyOf = (set: readonly Span[]) => set.map(([said]) => said).join('+');
  const set = nextOf(
    spanSets(variantKey),
    `spans:${variantKey}`,
    seed,
    place,
    (one) => onceEntityId('longest-time', keyOf(one)),
    (one) => one[3][0],
  );
  const answer = set[3][0];
  const chosen = asOptions(
    set.map(([said]) => said),
    answer,
    random,
  );
  return {
    familyKey: 'longest-time',
    variantKey,
    variant: `${variantKey}:${keyOf(set)}`,
    itemKey: keyOf(set),
    prompt: 'أيهم أطول؟',
    ...chosen,
    distractorRationale: sameReason(
      chosen.options,
      chosen.correctOptionId,
      `أقصر من ${answer}`,
    ),
    altText: `أربع مدد: ${chosen.options.map(({ label: said }) => said).join('، ')}`,
    concept: 'Turn four lengths of time into one unit and pick the longest.',
    factualClaim: `From the shortest: ${set
      .map(([said, least, most]) => {
        const count =
          least === most
            ? String(Math.round(least * 10) / 10)
            : `${least} to ${most}`;
        return `${said} = ${count} ${variantKey === 'clock' ? 'seconds' : 'days'}`;
      })
      .join('; ')}.`,
    svg: frame(
      chosen.options
        .map(({ label: said }, at) => {
          const x = at % 2 ? 60 : 610;
          const y = at < 2 ? 45 : 350;
          return (
            card(x, y, 530, 280) +
            label(
              rtl(said),
              x + 265,
              y + 140,
              Math.min(96, 460 / (said.length * 0.52)),
            )
          );
        })
        .join(''),
    ),
  };
}

// ---------------------------------------------------------------------------
// «وش الكلمة؟»: one word, two meanings
// ---------------------------------------------------------------------------

/** [the word, one meaning, the other, more ways it is typed]. */
type Meanings = readonly [string, string, string, (readonly string[])?];

export const TWO_MEANINGS: Record<
  (typeof TWO_MEANINGS_VARIANTS)[number],
  readonly Meanings[]
> = {
  'body-and-home': [
    ['عين', 'نشوف فيها', 'يطلع منها الماء', ['عيون']],
    ['أسنان', 'في الفم', 'في المشط', ['سن', 'ضروس']],
    ['لسان', 'في الفم', 'في الجزمة'],
    ['كف', 'في اليد', 'يوجع الخد', ['كفوف']],
    ['رجل', 'في الجسم', 'في الطاولة', ['رجول', 'رجلين', 'ساق']],
    ['ظهر', 'عكس البطن', 'وقت صلاة', ['الظهر']],
    ['راس', 'فوق الرقبة', 'مع الثوم والبصل', ['رأس']],
    ['قلب', 'ينبض في الصدر', 'لايك في إنستقرام'],
    ['كعب', 'في القدم', 'في الجزمة'],
    ['لوز', 'من المكسرات', 'توجع في الحلق', ['لوزتين', 'لوزات']],
    ['بصمة', 'في الإصبع', 'رسالة صوتية', ['بصمات']],
    ['مفتاح', 'يفتح الباب', 'في البيانو', ['مفاتيح']],
    ['ورقة', 'على الشجرة', 'في الدفتر', ['ورق', 'أوراق']],
    ['حلقة', 'في الأذن', 'في المسلسل', ['حلق']],
    ['ساعة', 'على اليد', 'ستين دقيقة'],
    ['عقرب', 'يلسع', 'في الساعة', ['عقارب']],
    ['كاس', 'نشرب فيه', 'ياخذه البطل', ['كأس']],
    ['صحن', 'ناكل فيه', 'فوق سطح البيت', ['صحون']],
    ['سكر', 'في الشاي', 'مرض معروف', ['سكري']],
    ['سلطة', 'فيها خس', 'عند المسؤول'],
    ['كبسة', 'أكلة مشهورة', 'ضغطة زر'],
    ['خيار', 'في السلطة', 'واحد من أربعة', ['خيارات']],
    ['نافذة', 'في الجدار', 'في ويندوز', ['نوافذ']],
    ['بيت', 'نسكن فيه', 'في القصيدة', ['بيوت']],
    ['خال', 'أخو الأم', 'نقطة سودا بالوجه'],
    ['حمام', 'طيور', 'نتروش فيه', ['حمامات']],
    ['ذاكرة', 'في الراس', 'في الجوال'],
    ['فار', 'يخاف من القط', 'جنب الكيبورد', ['فأر', 'فأرة', 'فارة']],
    ['قصة', 'قبل النوم', 'عند الحلاق', ['قصص']],
    ['شريط', 'فيه أغاني زمان', 'على الهدية', ['شريطة', 'أشرطة']],
  ],
  'out-there': [
    ['شبكة', 'في الجوال', 'مع الصياد', ['شبكات', 'شبك']],
    ['قرن', 'فوق راس الثور', '100 سنة', ['قرون']],
    ['هلال', 'في السماء', 'نادي سعودي'],
    ['نصر', 'عكس الهزيمة', 'نادي سعودي'],
    ['شباب', 'عكس الشيبان', 'نادي في الرياض'],
    ['فتح', 'عكس سكّر', 'نادي في الأحساء'],
    ['جدة', 'أم الأم', 'مدينة على البحر'],
    ['خميس', 'يوم', 'مدينة جنب أبها', ['خميس مشيط']],
    ['عود', 'ينعزف عليه', 'يتبخرون فيه'],
    ['برج', 'بناية طويلة', 'الأسد والحوت', ['أبراج']],
    ['ميزان', 'نوزن فيه', 'من الأبراج'],
    ['خط', 'نرسمه بالمسطرة', 'طريق سفر طويل', ['خطوط']],
    ['ملك', 'على العرش', 'في الشطرنج'],
    ['وزير', 'في الحكومة', 'في الشطرنج'],
    ['حصان', 'يصهل', 'في الشطرنج', ['خيل', 'أحصنة']],
    ['خلية', 'بيت النحل', 'في إكسل', ['خلايا']],
    ['صفر', 'رقم', 'شهر هجري'],
    ['جمعة', 'يوم إجازة', 'لمة الأهل'],
    ['ذهب', 'معدن غالي', 'راح بالفصحى'],
    ['نجمة', 'في السماء', 'ممثلة مشهورة', ['نجم', 'نجوم']],
    ['جناح', 'للطير', 'في الفندق', ['أجنحة', 'جنحان']],
    ['إشارة', 'حمرا في الشارع', 'نسويها باليد', ['إشارات']],
    ['موسم', 'كل حلقات المسلسل', 'في الرياض كل شتا'],
    ['دور', 'في العمارة', 'ننتظره بالطابور', ['أدوار']],
    ['محطة', 'فيها بنزين', 'يوقف فيها القطار', ['محطات']],
    ['مقلب', 'نسويه بصديقنا', 'للزبالة', ['مقالب']],
    ['حكم', 'في الملعب', 'عند القاضي', ['أحكام']],
    ['هدف', 'في المرمى', 'نحققه في حياتنا', ['أهداف']],
    ['سهم', 'مع القوس', 'في البورصة', ['أسهم', 'سهام']],
    ['بحر', 'فيه سمك', 'وزن في الشعر', ['بحور']],
    ['فصل', 'في المدرسة', 'الشتا والصيف', ['فصول']],
    ['حصة', 'في المدرسة', 'اسم بنت'],
    ['أمل', 'عكس اليأس', 'اسم بنت'],
    ['هند', 'اسم بنت', 'بلد البرياني'],
    ['ريم', 'غزال', 'اسم بنت'],
    ['موجة', 'في البحر', 'في الراديو', ['موج', 'أمواج', 'موجات']],
    ['قناة', 'في التلفزيون', 'في السويس', ['قنوات']],
    ['تيار', 'في الكهرب', 'يسحب السباح'],
    ['علم', 'فوق السارية', 'عكس الجهل'],
    ['نقطة', 'آخر السطر', 'مكان التفتيش', ['نقاط']],
    ['رصاص', 'في القلم', 'في المسدس', ['رصاصة']],
    ['كرت', 'أحمر في الملعب', 'للشحن', ['كروت']],
  ],
};

export function composeTwoMeanings(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const [word, one, other, more = []] = nextOf(
    TWO_MEANINGS[variantKey as (typeof TWO_MEANINGS_VARIANTS)[number]],
    `meanings:${variantKey}`,
    seed,
    place,
    ([answer]) => onceEntityId('two-meanings', answer),
  );
  const row = (clue: string, number: string, y: number) =>
    card(60, y, 1080, 270) +
    goldPill(number, 960, y + 65, 140, 140, 90) +
    label(rtl(clue), 500, y + 135, Math.min(110, 800 / (clue.length * 0.56)));
  return {
    familyKey: 'two-meanings',
    variantKey,
    variant: `${variantKey}:${word}`,
    itemKey: word,
    prompt: 'وش الكلمة؟',
    options: [],
    correctOptionId: '',
    acceptedAnswers: [word, ...more],
    distractorRationale: [],
    altText: `كلمة وحدة لها معنيين: ${one}، و${other}`,
    concept: 'Find the one word that two clues share.',
    factualClaim: `«${word}»: ${one}؛ ${other}.`,
    svg: frame(row(one, '1', 45) + row(other, '2', 360)),
  };
}

import {
  ComposedPuzzleDrawing,
  INK,
  LETTERS,
  RED,
  W,
  asOptions,
  frame,
  letterBadge,
  round,
  sameReason,
  seededRandom,
  shuffled,
} from './composed-kit';
import {
  BLUE,
  DrawPlace,
  WHITE,
  card,
  cardRow,
  drawn,
  goldPill,
  label,
  nextOf,
  onceEntityId,
  standing,
  thing,
} from './composed-fun-kit';
import { FROM_ABOVE_VARIANTS, composeFromAbove } from './composed-from-above';
import { PROVERB_VARIANTS, composeProverb } from './composed-proverbs';
import {
  TWO_MEANINGS_VARIANTS,
  composeTwoMeanings,
} from './composed-word-games';
import {
  WHICH_IS_RIGHT_VARIANTS,
  composeWhichIsRight,
} from './composed-which-is-right';

/**
 * إكس أو, funny and understood at a glance (owner, 2026-12-25). Four choices
 * everywhere but «وش المثل؟», which is typed and judged by its key words, and
 * «وش الكلمة؟», which is one typed word.
 */
export const FUN_XO_VARIANTS = {
  'what-joins-them': ['what-they-do', 'what-they-have', 'what-they-are'],
  'one-word-fits': ['at-home', 'out-and-about'],
  'who-did-it': ['two-clues', 'three-clues'],
  'cup-game': ['three-swaps', 'four-swaps'],
  'picture-proverb': PROVERB_VARIANTS,
  'two-meanings': TWO_MEANINGS_VARIANTS,
  'which-is-right': WHICH_IS_RIGHT_VARIANTS,
  'from-above': FROM_ABOVE_VARIANTS,
} as const;

export type FunXoFamily = keyof typeof FUN_XO_VARIANTS;

export const isFunXoFamily = (
  familyKey: string | null | undefined,
): familyKey is FunXoFamily =>
  Object.prototype.hasOwnProperty.call(FUN_XO_VARIANTS, familyKey ?? '');

// ---------------------------------------------------------------------------
// «وش يجمع الثلاثة؟»
// ---------------------------------------------------------------------------

interface Join {
  answer: string;
  things: readonly string[];
  /** True of these too, so the answer is never offered beside them. */
  also?: readonly string[];
}

export const JOINS: Record<string, readonly Join[]> = {
  'what-they-do': [
    {
      answer: 'تذوب',
      things: ['candle', 'ice-cream', 'snowman', 'chocolate'],
      also: ['cheese', 'soap', 'lollipop'],
    },
    {
      answer: 'تطير',
      things: ['airplane', 'kite', 'eagle', 'rocket', 'bee', 'helicopter'],
      also: ['bird', 'butterfly', 'bat', 'balloon', 'ufo', 'parrot', 'owl'],
    },
    {
      answer: 'تنوّر',
      things: ['sun', 'candle', 'bulb', 'flashlight'],
      also: ['fire', 'crescent', 'tv', 'phone', 'computer', 'volcano'],
    },
    {
      answer: 'تلسع',
      things: ['bee', 'scorpion', 'jellyfish'],
      also: ['ant', 'fire', 'hot-pepper', 'cactus', 'syringe', 'sun', 'snake'],
    },
    {
      answer: 'تبيض',
      things: ['chicken', 'snake', 'turtle', 'penguin', 'crocodile', 'duck'],
      also: [
        ...['eagle', 'bee', 'spider', 'dinosaur', 'fish', 'bird', 'owl'],
        ...['frog', 'octopus', 'butterfly', 'parrot'],
      ],
    },
    {
      answer: 'تقول لك الوقت',
      things: ['watch', 'hourglass', 'alarm-clock'],
      also: ['phone', 'computer', 'sun'],
    },
    {
      answer: 'تكبّر لك الأشياء',
      things: ['magnifier', 'telescope', 'microscope'],
      also: ['glasses', 'camera'],
    },
    {
      answer: 'تنفخ فيها',
      things: ['trumpet', 'balloon', 'saxophone'],
      also: ['candle', 'fire'],
    },
    {
      answer: 'تنفتح وتتقفل',
      things: ['door', 'umbrella', 'window', 'books', 'lock'],
      also: [
        ...['scissors', 'luggage', 'laptop', 'box', 'toolbox', 'backpack'],
        ...['car', 'gift', 'envelope', 'bulb', 'tv', 'computer', 'printer'],
        ...['flashlight', 'sunflower', 'rose', 'fire-truck'],
      ],
    },
  ],
  'what-they-have': [
    {
      answer: 'لها مفاتيح',
      things: ['lock', 'keyboard', 'piano', 'car'],
      also: ['door', 'house', 'trumpet', 'saxophone', 'motorcycle', 'bus'],
    },
    {
      answer: 'لها أوراق',
      things: ['tree', 'books', 'rose', 'newspaper'],
      also: [
        ...['palm', 'sunflower', 'printer', 'apple', 'carrot', 'corn'],
        ...['strawberry', 'tomato', 'cherries', 'orange', 'lemon'],
      ],
    },
    {
      answer: 'لها أسنان',
      things: ['shark', 'crocodile', 'gear'],
      also: ['lion', 'cat', 'dinosaur', 'monkey', 'key', 'whale', 'horse'],
    },
    {
      answer: 'فيها أرقام',
      things: ['telephone', 'ruler', 'watch', 'scale'],
      also: [
        ...['alarm-clock', 'thermometer', 'keyboard', 'phone', 'car', 'bus'],
        ...['computer', 'tv', 'laptop', 'books', 'newspaper', 'printer'],
      ],
    },
    {
      answer: 'لها شوك',
      things: ['cactus', 'rose', 'hedgehog'],
      also: ['pineapple', 'fish'],
    },
    {
      answer: 'لها كفرات',
      things: ['car', 'bicycle', 'skateboard', 'tractor', 'motorcycle'],
      also: ['bus', 'cart', 'scooter', 'airplane', 'luggage', 'truck'],
    },
    {
      answer: 'لها ذيل',
      things: ['cat', 'kite', 'monkey', 'crocodile', 'horse'],
      also: [
        ...['lion', 'cow', 'snake', 'fish', 'airplane', 'mouse', 'zebra'],
        ...['turtle', 'shark', 'scorpion', 'dinosaur', 'elephant', 'eagle'],
      ],
    },
    {
      answer: 'لها أجنحة',
      things: ['airplane', 'butterfly', 'chicken', 'bat', 'bee'],
      also: ['eagle', 'duck', 'penguin', 'bird', 'owl', 'parrot'],
    },
    {
      answer: 'لها قشر',
      things: ['banana', 'egg', 'watermelon', 'coconut', 'orange'],
      also: [
        ...['lemon', 'corn', 'potato', 'onion', 'apple', 'chocolate'],
        ...['fish', 'tomato'],
      ],
    },
    {
      answer: 'فيها فتحة',
      things: ['doughnut', 'ring', 'cheese'],
      also: ['lock', 'guitar', 'bell', 'door', 'window'],
    },
  ],
  'what-they-are': [
    {
      answer: 'لونها أصفر',
      things: ['sun', 'banana', 'lemon'],
      also: ['cheese', 'corn', 'crown', 'trophy', 'bee', 'taxi', 'bell'],
    },
    {
      answer: 'لونها أحمر',
      things: ['strawberry', 'tomato', 'fire-truck', 'apple', 'cherries'],
      also: ['hot-pepper', 'crab', 'extinguisher', 'magnet', 'balloon'],
    },
    {
      answer: 'أبيض وأسود',
      things: ['zebra', 'panda', 'penguin'],
      also: ['cow', 'football', 'piano', 'die', 'newspaper'],
    },
    {
      answer: 'تنلبس على الراس',
      things: ['hat', 'crown', 'graduation-cap', 'headphones', 'cap'],
      also: ['glasses', 'sunglasses', 'diving-mask'],
    },
    {
      answer: 'تنعزف',
      things: ['guitar', 'drum', 'trumpet', 'piano'],
      also: ['saxophone'],
    },
    {
      answer: 'تعيش في البحر',
      things: ['shark', 'octopus', 'whale', 'jellyfish', 'squid'],
      also: ['fish', 'dolphin', 'shrimp', 'crab', 'turtle', 'seal', 'penguin'],
    },
    {
      answer: 'حارة',
      things: ['sun', 'volcano', 'hot-pepper', 'fire'],
      also: ['candle', 'coffee-cup', 'teapot', 'bulb', 'pizza'],
    },
    {
      answer: 'تشتغل بالكهرب',
      things: ['tv', 'printer', 'bulb', 'computer'],
      also: [
        ...['radio', 'phone', 'keyboard', 'flashlight', 'laptop', 'camera'],
        ...['telephone', 'scale', 'car', 'guitar', 'alarm-clock', 'watch'],
      ],
    },
  ],
};

interface JoinItem {
  join: Join;
  three: readonly string[];
}

/** Threes of one join sharing at most one drawing: each is worth asking. */
function threesOf(things: readonly string[]): string[][] {
  const kept: string[][] = [];
  for (let a = 0; a < things.length; a += 1)
    for (let b = a + 1; b < things.length; b += 1)
      for (let c = b + 1; c < things.length; c += 1) {
        const three = [things[a], things[b], things[c]];
        if (
          kept.every(
            (other) => other.filter((key) => three.includes(key)).length < 2,
          )
        )
          kept.push(three);
      }
  return kept;
}

export const joinItems = (variantKey: string): JoinItem[] =>
  JOINS[variantKey].flatMap((join) =>
    threesOf(join.things).map((three) => ({ join, three })),
  );

const holds = (join: Join, key: string): boolean =>
  join.things.includes(key) || Boolean(join.also?.includes(key));

/** The answers that are plainly wrong of these three: true of one at most. */
export const wrongJoins = (item: JoinItem): string[] =>
  Object.values(JOINS)
    .flat()
    .filter(
      (other) =>
        other.answer !== item.join.answer &&
        item.three.filter((key) => holds(other, key)).length <= 1,
    )
    .map((other) => other.answer);

const joinKey = ({ join, three }: JoinItem): string =>
  `${join.answer}:${[...three].sort().join('+')}`.replace(/ /g, '-');

function composeJoin(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`what-joins-them:${variantKey}:${seed}`);
  const item = nextOf(
    joinItems(variantKey),
    `joins:${variantKey}`,
    seed,
    place,
    (one) => onceEntityId('what-joins-them', joinKey(one)),
    (one) => one.join.answer,
  );
  const three = shuffled(item.three, random);
  // One of the wrong ones is true of one drawing, so all three are looked at.
  const wrong = shuffled(wrongJoins(item), random);
  const near = wrong.filter((answer) =>
    Object.values(JOINS)
      .flat()
      .some(
        (join) =>
          join.answer === answer && three.some((key) => holds(join, key)),
      ),
  );
  const picked = [...new Set([...near.slice(0, 2), ...wrong])].slice(0, 3);
  const { options, correctOptionId } = asOptions(
    [item.join.answer, ...picked],
    item.join.answer,
    random,
  );
  return {
    familyKey: 'what-joins-them',
    variantKey,
    variant: `${variantKey}:${joinKey(item)}`,
    itemKey: joinKey(item),
    prompt: 'وش يجمع الثلاثة؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'مو صحيح إلا على واحد منها أو ولا واحد.',
    ),
    altText: `ثلاث رسمات: ${three.map((key) => thing(key).ar).join('، ')}`,
    concept: 'Say the one thing three drawings share.',
    factualClaim: `${three.join(', ')} share "${item.join.answer}".`,
    svg: frame(cardRow(three, 260)),
  };
}

// ---------------------------------------------------------------------------
// «وش الكلمة اللي تركب قبل الثلاث؟»
// ---------------------------------------------------------------------------

/** A word, the words it goes before, and the words that would nearly do. */
type Fit = [word: string, after: readonly string[], never?: readonly string[]];

export const FITS: Record<string, readonly Fit[]> = {
  'at-home': [
    ['ورق', ['عنب', 'جدران', 'لعب']],
    ['فرشاة', ['أسنان', 'شعر', 'رسم']],
    ['بيت', ['العنكبوت', 'الدرج', 'الشعر']],
    ['كيس', ['نوم', 'فشار', 'ملاكمة']],
    ['غرفة', ['نوم', 'جلوس', 'عمليات']],
    ['كرسي', ['هزاز', 'متحرك', 'حلاق']],
    ['نظارة', ['شمسية', 'طبية', 'غوص']],
    ['ملعقة', ['سكر', 'شاي', 'خشب']],
    ['عصير', ['برتقال', 'مانجو', 'رمان']],
    ['شاي', ['كرك', 'نعناع', 'أخضر']],
    ['قهوة', ['عربية', 'تركية', 'سوداء']],
    ['خبز', ['تميس', 'صامولي', 'توست']],
    ['زيت', ['زيتون', 'ذرة', 'محرك']],
    ['قلم', ['رصاص', 'حبر', 'روج']],
    ['ساعة', ['يد', 'رملية', 'حائط']],
    ['شنطة', ['سفر', 'مدرسة', 'ظهر']],
    ['صندوق', ['بريد', 'عدة', 'كنز']],
    ['لوحة', ['مفاتيح', 'إعلانات', 'سيارة']],
    ['سماعة', ['راس', 'طبيب', 'بلوتوث']],
    ['شبكة', ['صيد', 'واي فاي', 'العنكبوت']],
    ['أصابع', ['زينب', 'بطاطس', 'اليد']],
    ['نص', ['ساعة', 'كيلو', 'دجاجة']],
    ['حزام', ['أمان', 'أسود', 'البنطلون']],
    ['ماء', ['زمزم', 'ورد', 'البحر']],
    ['طبق', ['طاير', 'بيض', 'رئيسي']],
  ],
  'out-and-about': [
    ['كرة', ['قدم', 'سلة', 'طائرة']],
    ['شهر', ['العسل', 'رمضان', 'مارس']],
    ['يوم', ['الجمعة', 'التأسيس', 'العلم'], ['شهر', 'عيد']],
    ['عيد', ['الفطر', 'الأضحى', 'ميلاد'], ['يوم']],
    ['سيارة', ['إسعاف', 'أجرة', 'سباق']],
    ['رخصة', ['قيادة', 'بناء', 'عمل']],
    ['بطاقة', ['صعود', 'هدية', 'صراف'], ['كرت']],
    ['كرت', ['أحمر', 'أصفر', 'شحن'], ['بطاقة', 'خط', 'علامة']],
    ['خط', ['أحمر', 'الاستواء', 'النهاية'], ['نقطة', 'كرت']],
    ['نقطة', ['تفتيش', 'ضعف', 'البداية'], ['خط']],
    ['ملك', ['الغابة', 'الشطرنج', 'البوب']],
    ['سن', ['العقل', 'الفيل', 'الرشد']],
    ['علامة', ['استفهام', 'تعجب', 'تجارية']],
    ['أبو', ['ظبي', 'نواس', 'الهول'], ['ابن', 'أم']],
    ['أم', ['كلثوم', 'القرى', 'أربع وأربعين'], ['ابن', 'أبو']],
    ['ابن', ['سينا', 'بطوطة', 'خلدون'], ['أبو', 'أم']],
    ['برج', ['إيفل', 'بيزا', 'خليفة']],
    ['كوكب', ['المريخ', 'زحل', 'الأرض']],
    ['البحر', ['الأحمر', 'الميت', 'المتوسط']],
    ['رجل', ['ثلج', 'أعمال', 'إطفاء']],
    ['فيلم', ['رعب', 'أكشن', 'كرتون']],
    ['حارس', ['مرمى', 'أمن', 'شخصي']],
    ['دكتور', ['أسنان', 'عيون', 'أطفال']],
    ['ضربة', ['جزاء', 'شمس', 'حظ']],
    ['سباق', ['خيل', 'هجن', 'سيارات']],
    ['راس', ['السنة', 'المال', 'الجبل']],
  ],
};

/** Words that go before none of the three. */
export function wrongFits([word, after, never = []]: Fit): string[] {
  const bare = (one: string) => one.replace(/^ال/, '');
  const shown = after.map(bare);
  return Object.values(FITS)
    .flat()
    .filter(
      ([other, its]) =>
        other !== word &&
        !never.includes(other) &&
        !its.some((one) => shown.includes(bare(one))),
    )
    .map(([other]) => other);
}

function composeFit(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`one-word-fits:${variantKey}:${seed}`);
  const fit = nextOf(FITS[variantKey], variantKey, seed, place, ([word]) =>
    onceEntityId('one-word-fits', word),
  );
  const [word, after] = fit;
  const { options, correctOptionId } = asOptions(
    [word, ...shuffled(wrongFits(fit), random).slice(0, 3)],
    word,
    random,
  );
  const rows = shuffled(after, random)
    .map((one, at) => {
      const y = 40 + at * 204;
      return (
        card(150, y, 900, 186) +
        goldPill('؟', 700, y + 28, 310, 130, 84) +
        label(one, 415, y + 88, 84)
      );
    })
    .join('');
  return {
    familyKey: 'one-word-fits',
    variantKey,
    variant: `${variantKey}:${word}`,
    itemKey: word,
    prompt: 'وش الكلمة اللي تركب قبل الثلاث؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'ما تركب قبل الثلاث كلها.',
    ),
    altText: `ثلاث كلمات قبل كل وحدة فراغ: ${after.join('، ')}`,
    concept: 'Find the one word that goes before three others.',
    factualClaim: `"${word}" goes before ${after.join(', ')}.`,
    svg: frame(rows),
  };
}

// ---------------------------------------------------------------------------
// «مين اللي أكل الكيكة؟»
// ---------------------------------------------------------------------------

const CRIMES = [
  'مين اللي أكل الكيكة؟',
  'مين اللي سرق الهدية؟',
  'مين اللي أكل البيتزا؟',
  'مين اللي سرق التاج؟',
  'مين اللي كسر الشباك؟',
  'مين اللي أكل الموزة؟',
  'مين اللي خذ المفتاح؟',
  'مين اللي أكل الشوكولاتة؟',
  'مين اللي خبّى الجوال؟',
  'مين اللي فجّر البالونة؟',
] as const;

/** Where a hat sits and the eyes are, on the drawing's own 32-unit square. */
const SUSPECTS: Record<string, { hat: number; eyes: number; wide: number }> = {
  bear: { hat: 6.5, eyes: 18, wide: 18 },
  panda: { hat: 7, eyes: 17.6, wide: 20 },
  koala: { hat: 5, eyes: 17.5, wide: 20 },
  lion: { hat: 4.5, eyes: 14.5, wide: 17 },
  fox: { hat: 8, eyes: 19.5, wide: 17 },
  frog: { hat: 5, eyes: 8.5, wide: 24 },
  wolf: { hat: 8, eyes: 16.5, wide: 18 },
  owl: { hat: 3, eyes: 9.5, wide: 20 },
  penguin: { hat: 3.2, eyes: 8, wide: 13 },
};

const HELD: Record<string, string> = {
  balloon: 'بالونة',
  luggage: 'شنطة',
  umbrella: 'مظلة',
  guitar: 'قيتار',
  football: 'كورة',
  trophy: 'كاس',
};

export interface Suspect {
  key: string;
  hat: boolean;
  glasses: boolean;
  held: string;
}

export interface Clue {
  text: string;
  fits: (suspect: Suspect) => boolean;
}

const CARD_WIDTH = 262;

function suspectSvg(suspect: Suspect, x: number): string {
  const { hat, eyes, wide } = SUSPECTS[suspect.key];
  const size = 200;
  const unit = size / 32;
  const cx = x + CARD_WIDTH / 2;
  const top = 270;
  const face = drawn(suspect.key, cx, top + size / 2, size);
  const glasses = suspect.glasses
    ? glassesSvg(cx, top + eyes * unit, wide * unit)
    : '';
  const worn = suspect.hat
    ? standing('hat', cx, top + hat * unit + 14, 104)
    : '';
  return (
    `<g data-suspect="${suspect.key}">` +
    card(x, 152, CARD_WIDTH, 508) +
    face +
    glasses +
    worn +
    drawn(suspect.held, cx, 568, 150) +
    '</g>'
  );
}

/** Dark glasses drawn to fit the face: the same pair on every suspect. */
function glassesSvg(cx: number, cy: number, width: number): string {
  const r = width * 0.25;
  return (
    `<g data-glasses="1"><path d="M ${round(cx - width / 2 - 6)} ${round(cy - r * 0.5)} H ${round(cx + width / 2 + 6)}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` +
    [-1, 1]
      .map(
        (side) =>
          `<circle cx="${round(cx + side * width * 0.27)}" cy="${round(cy)}" r="${round(r)}" fill="${INK}"/>` +
          `<path d="M ${round(cx + side * width * 0.27 - r * 0.45)} ${round(cy + r * 0.1)} l ${round(r * 0.5)} ${round(-r * 0.5)}" stroke="${WHITE}" stroke-width="6" stroke-linecap="round"/>`,
      )
      .join('') +
    '</g>'
  );
}

export function suspectsOf(
  seed: string,
  variantKey: string,
  culprit: string,
): { suspects: Suspect[]; clues: Clue[] } {
  const random = seededRandom(`who-did-it:${variantKey}:${seed}`);
  const [wanted, second] = shuffled(Object.keys(HELD), random);
  const guilty: Suspect = {
    key: culprit,
    hat: random() < 0.5,
    glasses: random() < 0.5,
    held: wanted,
  };
  const without = random() < 0.5;
  const about: Array<Clue & { spoil: (one: Suspect) => Suspect }> = [
    {
      text: guilty.hat ? 'لابس قبعة' : 'بدون قبعة',
      fits: (one) => one.hat === guilty.hat,
      spoil: (one) => ({ ...one, hat: !guilty.hat }),
    },
    {
      text: guilty.glasses ? 'لابس نظارة' : 'بدون نظارة',
      fits: (one) => one.glasses === guilty.glasses,
      spoil: (one) => ({ ...one, glasses: !guilty.glasses }),
    },
    {
      text: without ? `ما معه ${HELD[second]}` : `معه ${HELD[wanted]}`,
      fits: (one) => (without ? one.held !== second : one.held === wanted),
      spoil: (one) => ({ ...one, held: second }),
    },
  ];
  const count = variantKey === 'three-clues' ? 3 : 2;
  const used = shuffled(about, random).slice(0, count);
  const free = about.filter((clue) => !used.includes(clue));
  const others = shuffled(
    Object.keys(SUSPECTS).filter((key) => key !== culprit),
    random,
  )
    .slice(0, 3)
    .map((key, at) => {
      // Each clue rules out somebody no other clue does, so all are needed.
      let one = used[at % count].spoil({ ...guilty, key });
      if (at >= count) one = used[(at + 1) % count].spoil(one);
      for (const clue of free) if (random() < 0.5) one = clue.spoil(one);
      return one;
    });
  return { suspects: shuffled([guilty, ...others], random), clues: used };
}

function composeWhoDidIt(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`who-did-it:options:${variantKey}:${seed}`);
  const culprit = nextOf(
    Object.keys(SUSPECTS),
    `culprit:${variantKey}`,
    seed,
    place,
  );
  const prompt = nextOf(CRIMES, `crime:${variantKey}`, seed, place);
  const { suspects, clues } = suspectsOf(seed, variantKey, culprit);
  const { options, correctOptionId } = asOptions(
    suspects.map(({ key }) => thing(key).the),
    thing(culprit).the,
    random,
  );
  const width = (1110 - (clues.length - 1) * 18) / clues.length;
  return {
    familyKey: 'who-did-it',
    variantKey,
    variant: `${variantKey}:${culprit}:${suspects.map((one) => `${one.key}${one.hat ? '+hat' : ''}${one.glasses ? '+glasses' : ''}+${one.held}`).join(':')}`,
    prompt,
    options,
    correctOptionId,
    distractorRationale: options
      .filter((option) => option.id !== correctOptionId)
      .map((option) => {
        const one = suspects.find(
          ({ key }) => thing(key).the === option.label,
        )!;
        return {
          optionId: option.id,
          why: `ما يطابق: ${clues
            .filter((clue) => !clue.fits(one))
            .map((clue) => clue.text)
            .join('، ')}.`,
        };
      }),
    altText: 'أربعة مشتبه فيهم فوقهم الأدلة',
    concept: 'Follow the clues to the one suspect who fits them all.',
    factualClaim: `Only "${culprit}" fits: ${clues.map((clue) => clue.text).join(', ')}.`,
    svg: frame(
      clues
        .map((clue, at) =>
          goldPill(
            clue.text,
            W - 45 - at * (width + 18) - width,
            24,
            width,
            104,
            clues.length === 3 ? 50 : 60,
          ),
        )
        .join('') +
        suspects
          .map((one, at) => suspectSvg(one, 45 + at * (CARD_WIDTH + 20.6)))
          .join(''),
    ),
  };
}

// ---------------------------------------------------------------------------
// «الكورة صارت تحت أي كاسة؟»
// ---------------------------------------------------------------------------

const CUPS = LETTERS.length;
/** The first cup is on the right, where reading starts. */
const cupX = (at: number): number => 950 - at * 235;

const cup = (cx: number, y: number, size: number): string =>
  `<path d="M ${round(cx - size * 0.36)} ${y} H ${round(cx + size * 0.36)} L ${round(cx + size * 0.5)} ${round(y + size * 0.82)} H ${round(cx - size * 0.5)} Z" fill="${BLUE}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;

export type Swap = readonly [number, number];

/** Where a ball under `start` is after the swaps. */
export const ballAfter = (start: number, swaps: readonly Swap[]): number =>
  swaps.reduce(
    (at, [one, other]) => (at === one ? other : at === other ? one : at),
    start,
  );

/**
 * Every game worth playing: the ball moves at least twice, is left alone once,
 * never ends at home, and no swap undoes the one before it.
 */
export function cupGames(
  count: number,
): Array<{ start: number; swaps: Swap[] }> {
  const pairs: Swap[] = [];
  for (let one = 0; one < CUPS; one += 1)
    for (let other = one + 1; other < CUPS; other += 1)
      pairs.push([one, other]);
  let runs: Swap[][] = [[]];
  for (let at = 0; at < count; at += 1)
    runs = runs.flatMap((run) =>
      pairs
        .filter((pair) => pair !== run[run.length - 1])
        .map((pair) => [...run, pair]),
    );
  return runs.flatMap((swaps) =>
    Array.from({ length: CUPS }, (_, start) => ({ start, swaps })).filter(
      ({ start }) => {
        const stops = swaps.map((_, at) =>
          ballAfter(start, swaps.slice(0, at + 1)),
        );
        const moved = stops.filter(
          (stop, at) => stop !== (stops[at - 1] ?? start),
        ).length;
        return moved >= 2 && moved < count && stops[count - 1] !== start;
      },
    ),
  );
}

const cupKey = ({ start, swaps }: { start: number; swaps: Swap[] }) =>
  `${start}:${swaps.map((swap) => swap.join('-')).join(':')}`;

function composeCups(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const count = variantKey === 'four-swaps' ? 4 : 3;
  const game = nextOf(cupGames(count), variantKey, seed, place, (one) =>
    onceEntityId('cup-game', cupKey(one)),
  );
  const { start, swaps } = game;
  const end = ballAfter(start, swaps);
  const first = 268;
  const step = count === 4 ? 66 : 86;
  const rows = swaps
    .map(([one, other], at) => {
      const y = first + at * step;
      const [left, right] = [cupX(other) + 14, cupX(one) - 14];
      return (
        Array.from(
          { length: CUPS },
          (_, dot) =>
            `<circle cx="${cupX(dot)}" cy="${y}" r="7" fill="#B9B2A4"/>`,
        ).join('') +
        `<path data-swap="${one}-${other}" d="M ${left} ${y} H ${right} M ${left + 24} ${y - 18} L ${left} ${y} L ${left + 24} ${y + 18} M ${right - 24} ${y - 18} L ${right} ${y} L ${right - 24} ${y + 18}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` +
        letterBadge(String(at + 1), 1115, y, 27)
      );
    })
    .join('');
  const options = LETTERS.map((letter, at) => ({
    id: ['a', 'b', 'c', 'd'][at],
    label: letter,
  }));
  const correctOptionId = options[end].id;
  return {
    familyKey: 'cup-game',
    variantKey,
    variant: `${variantKey}:${cupKey(game)}`,
    itemKey: cupKey(game),
    prompt: 'الكورة صارت تحت أي كاسة؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'الكورة ما وقفت هنا بعد آخر تبديلة.',
    ),
    altText: 'أربع كاسات تحت وحدة منها كورة، وأسهم مرقّمة تبدّل أماكنها',
    concept: 'Follow the ball through the numbered swaps.',
    factualClaim: `The ball starts under cup ${start + 1} and ends under cup ${end + 1}.`,
    svg: frame(
      Array.from({ length: CUPS }, (_, at) => {
        const lifted = at === start;
        return (
          (lifted
            ? `<circle data-ball="${at}" cx="${cupX(at)}" cy="196" r="27" fill="${RED}" stroke="${INK}" stroke-width="7"/>`
            : '') + cup(cupX(at), lifted ? 18 : 70, 160)
        );
      }).join('') +
        rows +
        LETTERS.map(
          (letter, at) =>
            cup(cupX(at), 540, 140) + label(letter, cupX(at), 590, 62, WHITE),
        ).join(''),
    ),
  };
}

export function composeFunXo(
  familyKey: FunXoFamily,
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  if (familyKey === 'what-joins-them')
    return composeJoin(seed, variantKey, place);
  if (familyKey === 'one-word-fits') return composeFit(seed, variantKey, place);
  if (familyKey === 'who-did-it')
    return composeWhoDidIt(seed, variantKey, place);
  if (familyKey === 'cup-game') return composeCups(seed, variantKey, place);
  if (familyKey === 'two-meanings')
    return composeTwoMeanings(seed, variantKey, place);
  if (familyKey === 'which-is-right')
    return composeWhichIsRight(seed, variantKey, place);
  if (familyKey === 'from-above')
    return composeFromAbove(seed, variantKey, place);
  return composeProverb(seed, variantKey, place);
}

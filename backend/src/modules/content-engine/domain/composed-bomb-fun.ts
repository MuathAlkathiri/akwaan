import type { MoreBomb } from './composed-bomb-more';
import {
  GOLD,
  H,
  INK,
  NAMED_COLOURS,
  PUZZLE_FONT_FAMILY,
  RED,
  W,
  frame,
  pick,
  round,
  seededRandom,
  shuffled,
} from './composed-kit';
import {
  DrawPlace,
  SOFT,
  WHITE,
  card,
  dealtOf,
  label,
  letterTiles,
  namesOf,
  nextOf,
  onceEntityId,
  standing,
  thing,
} from './composed-fun-kit';

/**
 * القنبلة, a laugh at a glance (owner, 2026-12-25): one picture, one short
 * answer a player shouts. Nothing is counted and nothing is worked out.
 */
export const FUN_BOMB_VARIANTS = {
  'what-is-missing': [
    'clock',
    'rainbow',
    'keypad',
    'letters',
    'weekdays',
    'steps',
    'known-four',
  ],
  'word-backwards': ['animals', 'food', 'things'],
  'whose-head': ['faces', 'necks'],
  'ink-colour': ['colour-names', 'fruit-names', 'three-words'],
  'who-is-hiding': ['box', 'wall', 'fence'],
} as const;

export type FunBombFamily = keyof typeof FUN_BOMB_VARIANTS;

export const isFunBombFamily = (
  familyKey: string | null | undefined,
): familyKey is FunBombFamily =>
  Object.prototype.hasOwnProperty.call(FUN_BOMB_VARIANTS, familyKey ?? '');

/** The id a stored item carries: القنبلة keeps one list of its answers. */
const entity = (answerKey: string) => onceEntityId('bomb', answerKey);

// ---------------------------------------------------------------------------
// «وش الناقص؟»
// ---------------------------------------------------------------------------

/** The names a player says for each colour, the shown one first. */
const COLOUR_ANSWERS: Record<string, readonly string[]> = {
  red: ['أحمر', 'حمراء', 'حمرا'],
  blue: ['أزرق', 'زرقاء', 'زرقا'],
  green: ['أخضر', 'خضراء', 'خضرا'],
  yellow: ['أصفر', 'صفراء', 'صفرا'],
  orange: ['برتقالي', 'برتقالية', 'اورنج'],
  purple: ['بنفسجي', 'بنفسجية', 'موف', 'أرجواني'],
};

/**
 * A large «؟» beside the missing band, with a line to it: a mark inside the
 * band is too small for a sofa. An outer band is marked from the corner, an
 * inner one from under the arch, so the line stays short.
 */
const rainbowMark = (r: number): string => {
  const outer = r > 340;
  const [x, y, size] = outer ? [1080, 120, 200] : [600, 545, 170];
  const angle = outer ? Math.PI / 4 : Math.PI / 2;
  const [toX, toY] = [600 + r * Math.cos(angle), 610 - r * Math.sin(angle)];
  const [fromX, fromY] = outer ? [1025, 185] : [600, 470];
  return (
    `<path data-mark-to="${Math.round(r)}" d="M${fromX} ${fromY}L${toX.toFixed(1)} ${toY.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="${toX.toFixed(1)}" cy="${toY.toFixed(1)}" r="15" fill="${INK}"/>` +
    label('؟', x, y, size)
  );
};

const ALPHABET: ReadonlyArray<readonly [string, ...string[]]> = [
  ['أ', 'ألف', 'ا'],
  ['ب', 'باء', 'با'],
  ['ت', 'تاء', 'تا'],
  ['ث', 'ثاء', 'ثا'],
  ['ج', 'جيم'],
  ['ح', 'حاء', 'حا'],
  ['خ', 'خاء', 'خا'],
  ['د', 'دال'],
  ['ذ', 'ذال'],
  ['ر', 'راء', 'را'],
  ['ز', 'زاي', 'زين', 'زا'],
  ['س', 'سين'],
  ['ش', 'شين'],
  ['ص', 'صاد'],
  ['ض', 'ضاد'],
  ['ط', 'طاء', 'طا'],
  ['ظ', 'ظاء', 'ظا'],
  ['ع', 'عين'],
  ['غ', 'غين'],
  ['ف', 'فاء', 'فا'],
  ['ق', 'قاف'],
  ['ك', 'كاف'],
  ['ل', 'لام'],
  ['م', 'ميم'],
  ['ن', 'نون'],
  ['ه', 'هاء', 'ها'],
  ['و', 'واو'],
  ['ي', 'ياء', 'يا'],
];

const WEEKDAYS: ReadonlyArray<readonly [string, ...string[]]> = [
  ['الأحد'],
  ['الاثنين', 'الإثنين'],
  ['الثلاثاء', 'الثلوث', 'الثلاثا'],
  ['الأربعاء', 'الربوع', 'الأربعا'],
  ['الخميس'],
  ['الجمعة'],
  ['السبت'],
];

const FOURS = [
  {
    key: 'season',
    prompt: 'وش الفصل الناقص؟',
    names: [['الشتاء', 'الشتا'], ['الربيع'], ['الصيف'], ['الخريف']],
  },
  {
    key: 'direction',
    prompt: 'وش الاتجاه الناقص؟',
    names: [['شمال'], ['جنوب'], ['شرق'], ['غرب']],
  },
];

/** Every number run asked about: steady steps a child counts in. */
const STEPS = [2, 5, 10, 100].flatMap((step) =>
  [0, 1, 2, 3].flatMap((from) => [1, 2, 3].map((gap) => ({ step, from, gap }))),
);

/** Words on cards, right to left, the missing one a gold question mark. */
function wordCards(words: readonly string[], missing: number): string {
  const wide = 1100 / words.length;
  return words
    .map((word, at) => {
      const x = W - 50 - wide * (at + 1) + 10;
      const lost = at === missing;
      return (
        card(x, 217, wide - 20, 240, lost ? SOFT : WHITE) +
        label(
          lost ? '؟' : word,
          x + wide / 2 - 10,
          H / 2 - (lost ? 0 : 6),
          lost ? 110 : 60,
          lost ? GOLD : INK,
        )
      );
    })
    .join('');
}

function clockFace(missing: number, random: () => number): string {
  const [cx, cy, r] = [600, 337, 300];
  let body = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${WHITE}" stroke="${INK}" stroke-width="14"/>`;
  for (let hour = 1; hour <= 12; hour += 1) {
    if (hour === missing) continue;
    const angle = (hour * Math.PI) / 6;
    body += label(
      hour,
      cx + 232 * Math.sin(angle),
      cy - 232 * Math.cos(angle),
      62,
    );
  }
  // The short hand never points at the hole.
  const shown = pick(
    [1, 2, 3, 4, 5, 7, 8, 9, 10, 11].filter((hour) => hour !== missing),
    random,
  );
  const angle = (shown * Math.PI) / 6;
  return (
    body +
    `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 160}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` +
    `<line x1="${cx}" y1="${cy}" x2="${round(cx + 115 * Math.sin(angle))}" y2="${round(cy - 115 * Math.cos(angle))}" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="17" fill="${RED}"/>`
  );
}

function missing(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): MoreBomb {
  const random = seededRandom(`what-is-missing:${variantKey}:${seed}`);
  const from = <T>(items: readonly T[], key: (item: T) => string): T =>
    nextOf(items, `missing:${variantKey}`, seed, place, (item) =>
      entity(`missing-${variantKey}-${key(item)}`),
    );
  const done = (
    key: string,
    prompt: string,
    answer: Pick<MoreBomb, 'answers' | 'answerNumber'>,
    altText: string,
    body: string,
  ): MoreBomb => ({
    variant: `${variantKey}:${key}`,
    answerKey: `missing-${variantKey}-${key}`,
    prompt,
    ...answer,
    altText,
    concept: 'Name the one member missing from a set everybody knows.',
    factualClaim: `The drawing leaves out ${key} and nothing else.`,
    svg: frame(body),
  });
  if (variantKey === 'clock') {
    const hour = from(
      Array.from({ length: 12 }, (_, at) => at + 1),
      String,
    );
    return done(
      String(hour),
      'وش الرقم الناقص؟',
      { answerNumber: hour },
      'ساعة ناقصها رقم',
      clockFace(hour, random),
    );
  }
  if (variantKey === 'rainbow') {
    const order = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
    const lost = from(order, String);
    const bands = order
      .map((key, at) => {
        const r = 485 - at * 58;
        const fill =
          key === lost
            ? '#D9D4C7'
            : NAMED_COLOURS.find((colour) => colour.key === key)!.colour;
        return `<path data-band="${key === lost ? 'missing' : key}" d="M${600 - r} 610A${r} ${r} 0 0 1 ${600 + r} 610" fill="none" stroke="${fill}" stroke-width="59"/>`;
      })
      .join('');
    return done(
      lost,
      'وش اللون الناقص من قوس قزح؟',
      { answers: [...COLOUR_ANSWERS[lost]] },
      'قوس قزح ناقصه لون',
      bands + rainbowMark(485 - order.indexOf(lost) * 58),
    );
  }
  if (variantKey === 'keypad') {
    const pad = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
    const lost = from(pad, String);
    const keys = pad
      .map((digit, at) => {
        const col = digit === 0 ? 1 : at % 3;
        const row = digit === 0 ? 3 : Math.floor(at / 3);
        const x = 375 + col * 155;
        const y = 34 + row * 154;
        return (
          card(x, y, 140, 140, digit === lost ? SOFT : WHITE) +
          (digit === lost ? '' : label(digit, x + 70, y + 70, 74))
        );
      })
      .join('');
    return done(
      String(lost),
      'وش الرقم الناقص؟',
      lost === 0 ? { answers: ['0', '٠', 'صفر'] } : { answerNumber: lost },
      'أرقام الجوال ناقصها رقم',
      keys,
    );
  }
  if (variantKey === 'letters') {
    const at = from(
      Array.from({ length: 24 }, (_, index) => index + 2),
      String,
    );
    const start = at - 1 - Math.floor(random() * 2);
    return done(
      String(at),
      'وش الحرف الناقص؟',
      { answers: [...ALPHABET[at]] },
      'حروف بالترتيب ناقصها حرف',
      letterTiles(
        [0, 1, 2, 3, 4].map((step) =>
          start + step === at ? '' : ALPHABET[(start + step) % 28][0],
        ),
      ),
    );
  }
  if (variantKey === 'weekdays') {
    const at = from([0, 1, 2, 3, 4, 5, 6], String);
    const before = 1 + Math.floor(random() * 2);
    const row = [0, 1, 2, 3].map(
      (step) => WEEKDAYS[(at - before + step + 7) % 7][0],
    );
    return done(
      String(at),
      'وش اليوم الناقص؟',
      { answers: [...WEEKDAYS[at]] },
      'أيام بالترتيب ناقصها يوم',
      wordCards(row, before),
    );
  }
  if (variantKey === 'steps') {
    const {
      step,
      from: first,
      gap,
    } = from(STEPS, (run) => `${run.step}-${run.from + run.gap}`);
    const run = [0, 1, 2, 3, 4].map((at) => String((first + 1 + at) * step));
    return done(
      `${step}-${first + gap}`,
      'وش الرقم الناقص؟',
      { answerNumber: (first + 1 + gap) * step },
      'أرقام بالترتيب ناقصها رقم',
      wordCards([...run], gap),
    );
  }
  const four = from(
    FOURS.flatMap((set) => set.names.map((names, at) => ({ set, names, at }))),
    (item) => `${item.set.key}-${item.at}`,
  );
  return done(
    `${four.set.key}-${four.at}`,
    four.set.prompt,
    { answers: [...four.names] },
    'أربعة نعرفهم ناقصهم واحد',
    wordCards(
      four.set.names.map(([name]) => name),
      four.at,
    ),
  );
}

// ---------------------------------------------------------------------------
// «الكلمة المقلوبة»
// ---------------------------------------------------------------------------

/**
 * Words of four letters or more that nobody spells two ways without both
 * being listed, and none of which reads as another word backwards.
 */
export const BACKWARD_WORDS: Record<string, readonly string[]> = {
  animals: [
    'زرافة',
    'تمساح',
    'عصفور|عصفورة',
    'سلحفاة|سلحفا',
    'ديناصور',
    'خروف',
    'أرنب',
    'ضفدع',
    'فراشة',
    'عنكبوت',
    'بطريق',
    'ببغاء|ببغا',
    'دجاجة',
    'سنجاب',
    'غوريلا|قوريلا',
    'كنغر|كنقر',
    'ثعلب',
    'قنفذ',
    'طاووس|طاوس',
    'أخطبوط',
    'خفاش',
    'حلزون',
  ],
  food: [
    'شاورما',
    'كبسة',
    'بطاطس',
    'بيتزا',
    'برجر|برقر',
    'شوكولاتة|شوكولاته|شوكلاتة',
    'سمبوسة|سنبوسة',
    'كنافة',
    'معكرونة|مكرونة',
    'فراولة',
    'برتقال',
    'بطيخ',
    'طماطم',
    'قهوة',
    'عصير',
    'زيتون',
    'ليمون',
    'بسبوسة',
    'فلافل',
    'أناناس',
    'آيسكريم|ايسكريم',
    'زنجبيل',
  ],
  things: [
    'تلفزيون',
    'ثلاجة',
    'سيارة',
    'طيارة',
    'مفتاح',
    'شاحن',
    'مدرسة',
    'مطار',
    'سينما',
    'مستشفى',
    'صاروخ',
    'نظارة',
    'سماعة',
    'شنطة',
    'مخدة',
    'حديقة',
    'مروحة',
    'مطبخ',
    'كمبيوتر',
    'فستان',
    'ملعقة',
    'صابون',
  ],
};

/** The letters as they stand alone on a tile. */
const lettersOf = (word: string): string[] => [...word];

function backwards(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): MoreBomb {
  const entry = nextOf(
    BACKWARD_WORDS[variantKey],
    `backwards:${variantKey}`,
    seed,
    place,
    (item) => entity(`backwards-${item.split('|')[0]}`),
  );
  const answers = entry.split('|');
  return {
    variant: `${variantKey}:${answers[0]}`,
    answerKey: `backwards-${answers[0]}`,
    prompt: 'وش الكلمة لو قريتها بالعكس؟',
    answers,
    altText: 'حروف كلمة مرصوصة بالعكس',
    concept: 'Read a well-known word from its last letter to its first.',
    factualClaim: `The tiles, read from the left, are «${answers[0]}».`,
    svg: frame(letterTiles(lettersOf(answers[0]).reverse())),
  };
}

// ---------------------------------------------------------------------------
// «راس مين؟»
// ---------------------------------------------------------------------------

type Point = readonly [number, number];

interface HeadCut {
  /** What is kept of the drawing, on its 32-unit square. */
  keep: readonly Point[];
  /** The middle of the cut, which sits on the body's. */
  joint: Point;
  scale: number;
}

const box = (x1: number, y1: number, x2: number, y2: number): Point[] => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];

/** A face that fills its drawing is a head already: it hides the neck. */
const FACE: HeadCut = {
  keep: box(0, 0, 32, 32),
  joint: [16, 25],
  scale: 0.52,
};

export const HEADS: Record<string, Record<string, HeadCut>> = {
  faces: {
    bear: FACE,
    panda: FACE,
    koala: FACE,
    lion: FACE,
    fox: FACE,
    frog: FACE,
    wolf: FACE,
    owl: { keep: box(0, 0, 32, 15.8), joint: [16, 15], scale: 0.6 },
    monkey: {
      keep: [
        [2, 5],
        [18, 5],
        [18, 12.8],
        [14.5, 13.6],
        [12.5, 16.6],
        [7, 16.6],
        [2, 13],
      ],
      joint: [10, 15.5],
      scale: 0.95,
    },
  },
  necks: {
    giraffe: { keep: box(0, 0, 14, 12), joint: [9, 11.7], scale: 1.25 },
    camel: { keep: box(0, 0, 12.7, 13), joint: [9.5, 12.8], scale: 1.05 },
    deer: { keep: box(0, 0, 16, 12), joint: [9, 11.8], scale: 1.05 },
    horse: { keep: box(0, 0, 18, 12), joint: [11, 11.8], scale: 0.95 },
    zebra: { keep: box(0, 0, 15.5, 12), joint: [11, 11.8], scale: 1 },
    cow: { keep: box(0, 0, 13.5, 13), joint: [9, 12.6], scale: 1 },
    sheep: { keep: box(0, 0, 15, 12.5), joint: [9, 12.2], scale: 1 },
    flamingo: {
      keep: [
        [3, 0],
        [15, 0],
        [15, 6],
        [9.2, 12.6],
        [3, 12.6],
      ],
      joint: [7, 12.4],
      scale: 1.3,
    },
    duck: { keep: box(0, 0, 16, 13), joint: [9.6, 12.8], scale: 1.05 },
    rooster: { keep: box(0, 0, 14, 12), joint: [9, 11.8], scale: 1.1 },
    parrot: { keep: box(0, 0, 17, 9.6), joint: [11.3, 9.4], scale: 1.1 },
    dog: { keep: box(0, 0, 14.6, 14.4), joint: [10.5, 14], scale: 1.05 },
    cat: { keep: box(0, 0, 13.2, 17), joint: [9, 16.4], scale: 0.95 },
  },
};

/** A body with its own head taken off; the joint is where a neck goes. */
export const BODIES: Record<string, { keep: readonly Point[]; joint: Point }> =
  {
    penguin: { keep: box(0, 12.6, 32, 32), joint: [16, 13.2] },
    gorilla: {
      keep: [
        [8.6, 10.5],
        [32, 10.5],
        [32, 32],
        [0, 32],
        [0, 13],
        [8.6, 13],
      ],
      joint: [12, 11.5],
    },
    zebra: {
      keep: [
        [0, 12],
        [22, 12],
        [22, 0],
        [32, 0],
        [32, 32],
        [0, 32],
      ],
      joint: [11, 12.6],
    },
    giraffe: { keep: box(0, 13.6, 32, 32), joint: [11, 14.4] },
    horse: {
      keep: [
        [0, 12],
        [22, 12],
        [22, 0],
        [32, 0],
        [32, 32],
        [0, 32],
      ],
      joint: [11, 12.6],
    },
    camel: {
      keep: [
        [0, 13],
        [13, 13],
        [13, 0],
        [32, 0],
        [32, 32],
        [0, 32],
      ],
      joint: [10, 13.6],
    },
    dinosaur: {
      keep: [
        [0, 12],
        [22, 12],
        [22, 0],
        [32, 0],
        [32, 32],
        [0, 32],
      ],
      joint: [10.5, 12.8],
    },
    duck: { keep: box(0, 13, 32, 32), joint: [9.3, 13.8] },
    rooster: {
      keep: [
        [4.9, 12],
        [14, 12],
        [14, 0],
        [32, 0],
        [32, 32],
        [4.9, 32],
      ],
      joint: [9, 12.8],
    },
  };

/** The camel's own colour: their heads would melt into its body. */
const SANDY = ['cat', 'dog', 'deer', 'sheep'];

const HEAD_ENTITY = (head: string, body: string) =>
  entity(`whose-head-${head}-on-${body}`);

function whoseHead(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): MoreBomb {
  const heads = Object.keys(HEADS[variantKey]);
  const used = new Set(place?.usedEntityIds);
  const bodiesOf = (head: string) =>
    Object.keys(BODIES).filter(
      (body) => body !== head && !(body === 'camel' && SANDY.includes(head)),
    );
  // The heads take turns, so no two items of a batch have one answer.
  const head = nextOf(heads, `head:${variantKey}`, seed, place, (one) =>
    bodiesOf(one).every((body) => used.has(HEAD_ENTITY(one, body)))
      ? [...used][0]
      : 'free',
  );
  const bodies = shuffled(
    bodiesOf(head),
    seededRandom(`whose-head:${head}:${seed}`),
  );
  const body =
    bodies.find((one) => !used.has(HEAD_ENTITY(head, one))) ?? bodies[0];
  const cut = HEADS[variantKey][head];
  const under = BODIES[body];
  const inkOf = (key: string, keep: readonly Point[]) => {
    const [x, y, width, height] = thing(key).box;
    const xs = keep.map(([at]) => at);
    const ys = keep.map(([, at]) => at);
    return [
      Math.max(x, Math.min(...xs)),
      Math.max(y, Math.min(...ys)),
      Math.min(x + width, Math.max(...xs)),
      Math.min(y + height, Math.max(...ys)),
    ];
  };
  const [bx1, by1, bx2, by2] = inkOf(body, under.keep);
  const on = (value: number, axis: 0 | 1) =>
    under.joint[axis] + (value - cut.joint[axis]) * cut.scale;
  const [hx1, hy1, hx2] = inkOf(head, cut.keep);
  const [left, right] = [Math.min(bx1, on(hx1, 0)), Math.max(bx2, on(hx2, 0))];
  const top = Math.min(by1, on(hy1, 1));
  const scale = Math.min(610 / (by2 - top), 1000 / (right - left));
  const points = (keep: readonly Point[]) =>
    keep.map((at) => at.join(',')).join(' ');
  const line = scale * 0.5;
  const y = 32 + (under.joint[1] - top) * scale;
  return {
    variant: `${variantKey}:${head}:${body}`,
    answerKey: `whose-head-${head}-on-${body}`,
    prompt: 'راس مين هذا؟',
    answers: namesOf(head),
    altText: 'راس حيوان راكب على جسم حيوان ثاني',
    concept: 'Name the animal whose head was put on another body.',
    factualClaim: `The head is the «${head}» drawing's; the body is the «${body}» one's.`,
    svg: frame(
      `<clipPath id="body"><polygon points="${points(under.keep)}"/></clipPath>` +
        `<clipPath id="head"><polygon points="${points(cut.keep)}"/></clipPath>` +
        `<g fill="none" transform="translate(${round(W / 2 - ((left + right) / 2) * scale)} ${round(32 - top * scale)}) scale(${round(scale)})">` +
        `<g data-body="${body}" clip-path="url(#body)">${thing(body).body}</g>` +
        `<g data-head="${head}" transform="translate(${on(0, 0).toFixed(3)} ${on(0, 1).toFixed(3)}) scale(${cut.scale})"><g clip-path="url(#head)">${thing(head).body}</g></g></g>` +
        (variantKey === 'necks'
          ? `<line x1="${W / 2 - 330}" y1="${round(y - line)}" x2="${W / 2 + 330}" y2="${round(y - line)}" stroke="${INK}" stroke-width="5" stroke-dasharray="16 12"/>`
          : ''),
    ),
  };
}

// ---------------------------------------------------------------------------
// «لا تقرا الكلمة»
// ---------------------------------------------------------------------------

/** Words that name a colour, and the ink each may never be written in. */
const COLOUR_WORDS = [
  ...NAMED_COLOURS.map(({ key }) => ({
    key,
    word: COLOUR_ANSWERS[key][0],
    not: key,
  })),
  { key: 'white', word: 'أبيض', not: '' },
  { key: 'black', word: 'أسود', not: '' },
  { key: 'pink', word: 'وردي', not: '' },
  { key: 'brown', word: 'بني', not: '' },
];
/** Things whose colour everyone sees at once. */
const THING_WORDS = [
  { key: 'banana', word: 'موز', not: 'yellow' },
  { key: 'tomato', word: 'طماطم', not: 'red' },
  { key: 'strawberry', word: 'فراولة', not: 'red' },
  { key: 'lemon', word: 'ليمون', not: 'yellow' },
  { key: 'cucumber', word: 'خيار', not: 'green' },
  { key: 'orange-fruit', word: 'برتقال', not: 'orange' },
  { key: 'carrot', word: 'جزر', not: 'orange' },
  { key: 'sea', word: 'بحر', not: 'blue' },
  { key: 'sky', word: 'سماء', not: 'blue' },
  { key: 'aubergine', word: 'باذنجان', not: 'purple' },
  { key: 'grass', word: 'عشب', not: 'green' },
  { key: 'milk', word: 'حليب', not: '' },
];
const inked = (
  words: ReadonlyArray<{ key: string; word: string; not: string }>,
) =>
  words.flatMap((entry) =>
    NAMED_COLOURS.filter((colour) => colour.key !== entry.not).map((ink) => ({
      ...entry,
      ink,
    })),
  );

const bigWord = (
  word: string,
  x: number,
  y: number,
  size: number,
  fill: string,
) =>
  `<text data-ink="${fill}" x="${x}" y="${y}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="${size}" fill="${fill}">${word}</text>`;

function inkColour(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): MoreBomb {
  const random = seededRandom(`ink-colour:${variantKey}:${seed}`);
  const { key, word, ink } = nextOf(
    inked(variantKey === 'fruit-names' ? THING_WORDS : COLOUR_WORDS),
    `ink:${variantKey}`,
    seed,
    place,
    (item) => entity(`ink-${variantKey}-${item.key}-${item.ink.key}`),
  );
  const three = variantKey === 'three-words';
  let body = bigWord(word, 600, 430, 260, ink.colour);
  if (three) {
    // Each word another word and another ink, so the asked one is one of three.
    const words = shuffled(
      COLOUR_WORDS.filter((entry) => entry.key !== key),
      random,
    ).slice(0, 2);
    const rows = [{ word, ink: ink.colour }];
    const inks = shuffled(
      NAMED_COLOURS.filter((colour) => colour.key !== ink.key),
      random,
    );
    for (const other of words)
      rows.push({
        word: other.word,
        ink: inks.splice(
          inks.findIndex((colour) => colour.key !== other.not),
          1,
        )[0].colour,
      });
    body = shuffled(rows, random)
      .map((row, at) => bigWord(row.word, 600, 185 + at * 205, 140, row.ink))
      .join('');
  }
  return {
    variant: `${variantKey}:${key}:${ink.key}`,
    answerKey: `ink-${variantKey}-${key}-${ink.key}`,
    prompt: three ? `وش لون كلمة «${word}»؟` : 'وش لون الكلمة؟',
    answers: [...COLOUR_ANSWERS[ink.key]],
    altText: three ? 'ثلاث كلمات بألوان مختلفة' : 'كلمة مكتوبة بلون يلخبط',
    concept: 'Say the colour of the ink and not the word it spells.',
    factualClaim: `«${word}» is written in ${ink.key}.`,
    svg: frame(body),
  };
}

// ---------------------------------------------------------------------------
// «مين المتخبّي؟»
// ---------------------------------------------------------------------------

/** Known from the half that shows, whichever half that is. */
export const HIDERS = [
  'camel',
  'rooster',
  'giraffe',
  'elephant',
  'lion',
  'bear',
  'panda',
  'fox',
  'frog',
  'monkey',
  'zebra',
  'cow',
  'horse',
  'duck',
  'penguin',
  'owl',
  'dinosaur',
  'parrot',
  'flamingo',
  'kangaroo',
  'koala',
  'deer',
  'sheep',
  'dog',
  'cat',
  'tiger',
  'mouse',
  'gorilla',
  'snail',
  'octopus',
] as const;

function hiding(seed: string, variantKey: string, place?: DrawPlace): MoreBomb {
  const covers = FUN_BOMB_VARIANTS['who-is-hiding'] as readonly string[];
  const key = dealtOf(
    HIDERS,
    covers.indexOf(variantKey),
    covers.length,
    'hiding',
    seed,
    place,
    (one) => entity(`hiding-${variantKey}-${one}`),
  );
  const bottom = 640;
  const drawing = standing(key, 600, bottom, 590);
  const [, , wide, tall] = thing(key).box;
  const width = (590 * wide) / tall;
  const left = 600 - width / 2;
  let cover: string;
  let prompt: string;
  if (variantKey === 'box') {
    const top = bottom - 590 * 0.52;
    const [x, across] = [600 - width / 2 - 30, width + 60];
    prompt = 'مين متخبّي ورا الكرتون؟';
    cover =
      `<rect data-cover="box" x="${round(x)}" y="${round(top)}" width="${round(across)}" height="${round(bottom + 12 - top)}" rx="12" fill="#C48A4C" stroke="${INK}" stroke-width="8"/>` +
      `<rect x="555" y="${round(top + 4)}" width="90" height="${round(bottom + 4 - top)}" fill="#E0B27A"/>`;
  } else if (variantKey === 'wall') {
    // They all look left: the wall hides the back.
    const x = left + width * 0.46;
    prompt = 'مين متخبّي ورا الجدار؟';
    let bricks = '';
    for (let row = 0; row < 8; row += 1) {
      const y = 34 + row * 76;
      bricks += `<line x1="${round(x)}" y1="${y}" x2="1170" y2="${y}" stroke="#8F3B2B" stroke-width="6"/>`;
      for (let at = x + (row % 2 ? 80 : 160); at < 1165; at += 160)
        bricks += `<line x1="${round(at)}" y1="${y}" x2="${round(at)}" y2="${y + 76}" stroke="#8F3B2B" stroke-width="6"/>`;
    }
    cover = `<rect data-cover="wall" x="${round(x)}" y="34" width="${round(1170 - x)}" height="608" fill="#C9634A"/>${bricks}<rect x="${round(x)}" y="34" width="${round(1170 - x)}" height="608" fill="none" stroke="${INK}" stroke-width="8"/>`;
  } else {
    prompt = 'مين متخبّي ورا السور؟';
    cover = '';
    const pitch = 128;
    for (let at = 0; at < 9; at += 1)
      cover += `<rect data-cover="plank" x="${36 + at * pitch}" y="60" width="60" height="582" rx="10" fill="#B9834B" stroke="${INK}" stroke-width="7"/>`;
    cover += `<rect x="10" y="520" width="1180" height="44" fill="#9A6A38" stroke="${INK}" stroke-width="6"/>`;
  }
  return {
    variant: `${variantKey}:${key}`,
    answerKey: `hiding-${variantKey}-${key}`,
    prompt,
    answers: namesOf(key),
    altText: 'حيوان متخبّي وباين جزء منه',
    concept: 'Name an animal from the part of it that shows.',
    factualClaim: `The hidden drawing is «${key}».`,
    svg: frame(drawing + cover),
  };
}

export function composeFunBomb(
  familyKey: FunBombFamily,
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): MoreBomb {
  switch (familyKey) {
    case 'what-is-missing':
      return missing(seed, variantKey, place);
    case 'word-backwards':
      return backwards(seed, variantKey, place);
    case 'whose-head':
      return whoseHead(seed, variantKey, place);
    case 'ink-colour':
      return inkColour(seed, variantKey, place);
    default:
      return hiding(seed, variantKey, place);
  }
}

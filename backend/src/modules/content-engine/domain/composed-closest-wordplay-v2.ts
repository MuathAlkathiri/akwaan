import {
  GOLD,
  H,
  INK,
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
  ClosestSlider,
  cellMiddle,
  cellPlaceable,
  dealt,
} from './composed-closest-paths';
import { withoutDots } from './composed-bomb-more';

/**
 * Clean, TV-legible, 1-second-understood Closest families for
 * `puzzles.wordplay-letters` (owner redesign 2026-12-16).
 */
export const WORDPLAY_V2_CLOSEST_VARIANTS = {
  'odd-letter-spot': ['dot-twin', 'dotless-twin', 'lookalike'],
  'sentence-dots-count': ['count-dots', 'count-letters'],
  'letter-hunt-board': ['single-letter', 'dotted-letters'],
  'sentence-dotted-ratio': ['dotted-percent', 'dotless-percent'],
  'alphabet-position': ['alphabet-order', 'letter-subset', 'keyboard-row'],
  'alphabet-counts': [
    'dotless-letters',
    'total-dots',
    'non-connecting',
    'letters-in-names',
    'dots-above-or-below',
  ],
} as const;

export type WordplayV2ClosestFamily = keyof typeof WORDPLAY_V2_CLOSEST_VARIANTS;

export const isWordplayV2ClosestFamily = (
  familyKey: string | null | undefined,
): familyKey is WordplayV2ClosestFamily =>
  Object.prototype.hasOwnProperty.call(
    WORDPLAY_V2_CLOSEST_VARIANTS,
    familyKey ?? '',
  );

export interface WordplayV2Reading {
  familyKey: WordplayV2ClosestFamily;
  variantKey: string;
  variant: string;
  value: number;
  prompt: string;
  slider: ClosestSlider;
  altText: string;
  concept: string;
  strategy: string;
  domainDescription: string;
  factualClaim: string;
  svg: string;
}

const GREY = '#6B6558';

const DOT_COUNTS: Record<string, number> = {
  ب: 1,
  ت: 2,
  ث: 3,
  ج: 1,
  خ: 1,
  ذ: 1,
  ز: 1,
  ش: 3,
  ض: 1,
  ظ: 1,
  غ: 1,
  ف: 1,
  ق: 2,
  ن: 1,
  ي: 2,
  ة: 2,
};

const ARABIC_LETTER = /[\u0621-\u064A]/;

const dotsIn = (text: string): number =>
  [...text].reduce((sum, ch) => sum + (DOT_COUNTS[ch] ?? 0), 0);

const lettersIn = (text: string): string[] =>
  [...text].filter((ch) => ARABIC_LETTER.test(ch));

const isDottedLetter = (ch: string): boolean => (DOT_COUNTS[ch] ?? 0) > 0;

/**
 * 24 crisp, familiar Arabic sentences/proverbs (5–7 words each, no diacritics,
 * no ambiguous spellings) so huge-font SVG cards are readable from 5 metres.
 */
const SENTENCES: readonly string[] = [
  'الصبر مفتاح الفرج والعمل طريق النجاح',
  'الوقت كالسيف إن لم تقطعه قطعك',
  'من جد وجد ومن زرع حصد',
  'العلم نور والجهل ظلام في كل زمان',
  'خير الكلام ما قل ودل على المعنى',
  'الصديق وقت الضيق يظهر معدنه الأصيل',
  'في التأني السلامة وفي العجلة الندامة',
  'القناعة كنز لا يفنى مهما طال الزمن',
  'طريق الألف ميل يبدأ بخطوة واحدة',
  'العقل السليم في الجسم السليم دائماً',
  'الجار قبل الدار والرفيق قبل الطريق',
  'الطيور على أشكالها تقع في كل مكان',
  'من طلب العلا سهر الليالي الطويلة',
  'رب أخ لك لم تلده أمك أبداً',
  'لا تؤجل عمل اليوم إلى الغد القريب',
  'البسمة في وجه أخيك صدقة جميلة',
  'الكلمة الطيبة تفتح القلوب المغلقة بسهولة',
  'الكتاب خير جليس في كل الأوقات',
  'الصدق منجاة والكذب طريق الخسارة والندم',
  'التعاون يصنع المعجزات ويقرب المسافات البعيدة',
  'النجاح لا يأتي بالصدفة بل بالاجتهاد',
  'الطموح العالي يقود صاحبه نحو القمة',
  'الهدوء عند الغضب دليل قوة وحكمة',
  'كل بداية صعبة لكن النهاية تستحق التعب',
];

/**
 * Pick the most dot-ambiguous word in a sentence (preferring words with ب/ت/ث/ن/ي)
 * so stripping its dots turns the card into a real reading + estimation puzzle.
 */
function pickTrickyWordIndex(words: readonly string[]): number {
  let bestIdx = 0;
  let bestScore = -1;
  words.forEach((w, idx) => {
    const btny = [...w].filter((c) => 'بتثني'.includes(c)).length;
    const score = btny * 3 + dotsIn(w);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

function renderSentenceLine(
  words: readonly string[],
  startIdx: number,
  dotlessIdx: number,
): string {
  return words
    .map((w, offset) => {
      const globalIdx = startIdx + offset;
      if (globalIdx === dotlessIdx) {
        return `<tspan fill="${RED}">${withoutDots(w)}</tspan>`;
      }
      return w;
    })
    .join(' ');
}

function sentenceCardSvg(
  sentence: string,
  badge: string,
  hideTrickyWordDots = false,
): string {
  const words = sentence.split(/\s+/);
  const mid = Math.ceil(words.length / 2);
  const dotlessIdx = hideTrickyWordDots ? pickTrickyWordIndex(words) : -1;
  const line1 = renderSentenceLine(words.slice(0, mid), 0, dotlessIdx);
  const line2 = renderSentenceLine(words.slice(mid), mid, dotlessIdx);
  return frame(
    `<rect x="90" y="135" width="1020" height="405" rx="36" fill="#FFFFFF" stroke="${INK}" stroke-width="10"/>` +
      `<rect x="355" y="99" width="490" height="72" rx="36" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
      `<text x="${W / 2}" y="147" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="32" fill="${INK}">${badge}</text>` +
      `<text x="${W / 2}" y="315" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="54" fill="${INK}">${line1}</text>` +
      `<text x="${W / 2}" y="425" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="54" fill="${INK}">${line2}</text>`,
  );
}

// ---------------------------------------------------------------------------
// 1. odd-letter-spot (وين الحرف المختلف في الصف؟)
// ---------------------------------------------------------------------------

const ODD_LETTER_PAIRS: Record<
  'dot-twin' | 'dotless-twin' | 'lookalike',
  readonly [string, string][]
> = {
  'dot-twin': [
    ['ع', 'غ'],
    ['ح', 'خ'],
    ['ح', 'ج'],
    ['د', 'ذ'],
    ['ر', 'ز'],
    ['س', 'ش'],
    ['ص', 'ض'],
    ['ط', 'ظ'],
  ],
  'dotless-twin': [
    ['غ', 'ع'],
    ['خ', 'ح'],
    ['ذ', 'د'],
    ['ز', 'ر'],
    ['ش', 'س'],
    ['ض', 'ص'],
    ['ظ', 'ط'],
    ['ق', 'ف'],
  ],
  lookalike: [
    ['ب', 'ت'],
    ['ب', 'ن'],
    ['ت', 'ث'],
    ['ن', 'ي'],
    ['ك', 'ل'],
    ['ف', 'ق'],
  ],
};

function composeOddLetterSpot(
  seed: string,
  variantKey: string,
): WordplayV2Reading {
  const random = seededRandom(`odd-letter-spot:${variantKey}:${seed}`);
  const kind = (
    variantKey in ODD_LETTER_PAIRS ? variantKey : 'dot-twin'
  ) as keyof typeof ODD_LETTER_PAIRS;
  const [common, oddLetter] = pick(ODD_LETTER_PAIRS[kind], random);
  const count = 18;
  const places: number[] = [];
  for (let i = 1; i < count; i += 1) {
    if (cellPlaceable(i, count)) places.push(i);
  }
  const oddIndex = dealt(seed, places, random);
  // The row starts on the right and the pointer on the left.
  const value = cellMiddle(count - 1 - oddIndex);
  const max = count * 2;

  const marginX = 72;
  const usableW = W - marginX * 2;
  const cellW = usableW / count;
  const rowY = 340;

  // RTL layout: index 0 ("أول الصف") sits on the RIGHT, index count-1 ("آخر الصف") on the LEFT.
  const cells = Array.from({ length: count }, (_, idx) => {
    const x = W - marginX - (idx + 1) * cellW;
    const ch = idx === oddIndex ? oddLetter : common;
    return (
      `<rect x="${round(x + 2)}" y="${rowY - 56}" width="${round(cellW - 4)}" height="112" rx="12" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>` +
      `<text x="${round(x + cellW / 2)}" y="${rowY + 18}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="46" fill="${INK}">${ch}</text>`
    );
  }).join('');

  const body =
    `<rect x="360" y="108" width="480" height="72" rx="36" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
    `<text x="${W / 2}" y="156" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="32" fill="${INK}">وين الحرف المختلف؟</text>` +
    cells +
    `<text x="${W - marginX - 4}" y="${rowY + 106}" text-anchor="end" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="28" fill="${GREY}">أول الصف ◄</text>` +
    `<text x="${marginX + 4}" y="${rowY + 106}" text-anchor="start" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="28" fill="${GREY}">► آخر الصف</text>`;

  return {
    familyKey: 'odd-letter-spot',
    variantKey,
    variant: `${variantKey}:${common}->${oddLetter}@${oddIndex}`,
    value,
    prompt: 'في الصف حرف واحد مختلف عن الباقي. وين مكانه؟',
    slider: {
      mode: 'between-anchors',
      min: 0,
      max,
      step: 1,
      leftAnchor: 'آخر الصف',
      rightAnchor: 'أول الصف',
    },
    altText: `صف من ${count} حرف متطابق (${common}) يتوسطها حرف مختلف واحد (${oddLetter})`,
    concept: 'Spot the single differing Arabic letter along a bold row.',
    strategy: 'Scan the row quickly for the dot or shape break and place the slider at its relative position.',
    domainDescription: 'a position along the row of letters',
    factualClaim: `The odd letter «${oddLetter}» sits at place ${value} of ${max} from the left in a row of «${common}».`,
    svg: frame(body),
  };
}

// ---------------------------------------------------------------------------
// 2. sentence-dots-count (كم نقطة / كم حرف في الجملة؟)
// ---------------------------------------------------------------------------

function composeSentenceDotsCount(
  seed: string,
  variantKey: string,
): WordplayV2Reading {
  const random = seededRandom(`sentence-dots-count:${variantKey}:${seed}`);
  const sentence = dealt(seed, [...SENTENCES], random);
  const countDots = variantKey !== 'count-letters';

  if (countDots) {
    const total = dotsIn(sentence);
    return {
      familyKey: 'sentence-dots-count',
      variantKey,
      variant: `${variantKey}:dots-${total}`,
      value: total,
      prompt: 'كم نقطة (فوق وتحت الحروف) في هالجملة كلها — مع نقاط الكلمة الحمراء؟',
      slider: { mode: 'numeric-range', min: 0, max: 45, step: 1, unit: 'نقطة' },
      altText: `بطاقة مكتوب عليها الجملة: ${sentence}`,
      concept: 'Estimate the total number of Arabic letter dots in a short proverb including one dotless tricky word.',
      strategy: 'Read the red dotless word from context, then estimate the total dots across the whole proverb.',
      domainDescription: 'total dots in the displayed Arabic sentence',
      factualClaim: `The sentence «${sentence}» contains exactly ${total} dots.`,
      svg: sentenceCardSvg(sentence, 'كم نقطة في الجملة؟', true),
    };
  }

  const total = lettersIn(sentence).length;
  return {
    familyKey: 'sentence-dots-count',
    variantKey,
    variant: `${variantKey}:letters-${total}`,
    value: total,
    prompt: 'كم حرف (بدون المسافات) في هالجملة كلها؟',
    slider: { mode: 'numeric-range', min: 10, max: 55, step: 1, unit: 'حرف' },
    altText: `بطاقة مكتوب عليها الجملة: ${sentence}`,
    concept: 'Estimate the total number of Arabic letters (excluding spaces) in a short proverb.',
    strategy: 'Multiply the word count by average word length.',
    domainDescription: 'total letters (excluding spaces) in the displayed sentence',
    factualClaim: `The sentence «${sentence}» contains exactly ${total} letters.`,
    svg: sentenceCardSvg(sentence, 'كم حرف في الجملة؟'),
  };
}

// ---------------------------------------------------------------------------
// 3. letter-hunt-board (كم مرة ظهر الحرف في اللوحة؟)
// ---------------------------------------------------------------------------

const HUNT_LETTERS = ['ع', 'م', 'س', 'ق', 'ن', 'ك', 'ر', 'ب', 'ل', 'ف', 'ش', 'ح'] as const;
const DOTTED_POOL = ['ب', 'ت', 'ث', 'ج', 'خ', 'ذ', 'ز', 'ش', 'ض', 'غ', 'ف', 'ق', 'ن', 'ي'] as const;
const DOTLESS_POOL = ['أ', 'ح', 'د', 'ر', 'س', 'ص', 'ط', 'ع', 'ك', 'ل', 'م', 'ه', 'و'] as const;

function composeLetterHuntBoard(
  seed: string,
  variantKey: string,
): WordplayV2Reading {
  const random = seededRandom(`letter-hunt-board:${variantKey}:${seed}`);
  const cols = 6;
  const rows = 5;
  const totalCells = cols * rows; // 30 big tiles

  const cellW = 136;
  const cellH = 82;
  const gapX = 16;
  const gapY = 14;
  const gridW = cols * cellW + (cols - 1) * gapX;
  const startX = (W - gridW) / 2;
  const startY = 175;

  const renderGrid = (tiles: string[], badge: string): string => {
    const rects = tiles
      .map((ch, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = startX + c * (cellW + gapX);
        const y = startY + r * (cellH + gapY);
        return (
          `<rect x="${round(x)}" y="${round(y)}" width="${cellW}" height="${cellH}" rx="16" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/>` +
          `<text x="${round(x + cellW / 2)}" y="${round(y + 56)}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="46" fill="${INK}">${ch}</text>`
        );
      })
      .join('');
    return frame(
      `<rect x="300" y="64" width="600" height="72" rx="36" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
        `<text x="${W / 2}" y="112" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="32" fill="${INK}">${badge}</text>` +
        rects,
    );
  };

  if (variantKey === 'dotted-letters') {
    const dottedCount = 7 + Math.floor(random() * 17); // 7..23
    const tiles = shuffled(
      [
        ...Array.from({ length: dottedCount }, () => pick(DOTTED_POOL, random)),
        ...Array.from({ length: totalCells - dottedCount }, () =>
          pick(DOTLESS_POOL, random),
        ),
      ],
      random,
    );
    return {
      familyKey: 'letter-hunt-board',
      variantKey,
      variant: `${variantKey}:${dottedCount}`,
      value: dottedCount,
      prompt: 'كم حرف فيه نقط في هاللوحة تقريبًا؟',
      slider: { mode: 'numeric-range', min: 0, max: totalCells, step: 1, unit: 'حرف' },
      altText: 'لوحة فيها 30 حرفًا عربيًا كبيرًا بينها حروف منقوطة وغير منقوطة',
      concept: 'Estimate how many of the 30 large letters carry dots.',
      strategy: 'Estimate the dotted share of one row and multiply by 5.',
      domainDescription: 'count of dotted letters on a 30-letter board',
      factualClaim: `Exactly ${dottedCount} of the 30 letters on the board carry dots.`,
      svg: renderGrid(tiles, 'كم حرف فيه نقط؟'),
    };
  }

  // single-letter
  const target = pick(HUNT_LETTERS, random);
  const others = shuffled(
    HUNT_LETTERS.filter((l) => l !== target),
    random,
  ).slice(0, 4);
  const targetCount = 5 + Math.floor(random() * 14); // 5..18
  const tiles = shuffled(
    [
      ...Array.from({ length: targetCount }, () => target),
      ...Array.from({ length: totalCells - targetCount }, () =>
        pick(others, random),
      ),
    ],
    random,
  );

  return {
    familyKey: 'letter-hunt-board',
    variantKey,
    variant: `${variantKey}:${target}=${targetCount}`,
    value: targetCount,
    prompt: `كم مرة ظهر حرف «${target}» في هاللوحة تقريبًا؟`,
    slider: { mode: 'numeric-range', min: 0, max: totalCells, step: 1, unit: 'مرة' },
    altText: `لوحة فيها 30 حرفًا عربيًا كبيرًا يتكرر فيها حرف ${target}`,
    concept: 'Estimate how many times one target letter appears on a 30-tile board.',
    strategy: 'Scan a row or two to gauge density, then scale to all 5 rows.',
    domainDescription: `occurrences of letter ${target} on a 30-letter board`,
    factualClaim: `The letter «${target}» appears exactly ${targetCount} times on the 30-tile board.`,
    svg: renderGrid(tiles, `كم مرة ظهر حرف «${target}»؟`),
  };
}

// ---------------------------------------------------------------------------
// 4. sentence-dotted-ratio (نسبة الحروف المنقوطة في الجملة — 0% إلى 100%)
// ---------------------------------------------------------------------------

function composeSentenceDottedRatio(
  seed: string,
  variantKey: string,
): WordplayV2Reading {
  const random = seededRandom(`sentence-dotted-ratio:${variantKey}:${seed}`);
  const sentence = dealt(seed, [...SENTENCES], random);
  const all = lettersIn(sentence);
  const dotted = all.filter(isDottedLetter).length;
  const dotless = all.length - dotted;
  const askDotless = variantKey === 'dotless-percent';
  const pct = Math.round(((askDotless ? dotless : dotted) / all.length) * 100);

  return {
    familyKey: 'sentence-dotted-ratio',
    variantKey,
    variant: `${variantKey}:${pct}pct`,
    value: pct,
    prompt: askDotless
      ? 'تقريبًا كم بالمئة من حروف هالجملة بدون نقاط؟'
      : 'تقريبًا كم بالمئة من حروف هالجملة فيها نقاط؟',
    slider: { mode: 'numeric-range', min: 0, max: 100, step: 1, unit: '%' },
    altText: `بطاقة مكتوب عليها الجملة: ${sentence}`,
    concept: 'Estimate the percentage of dotted or dotless letters in a displayed Arabic sentence.',
    strategy: 'Judge visually whether dotted letters are below, near, or above half of the sentence.',
    domainDescription: 'percentage (0–100%) of dotted or dotless letters in the sentence',
    factualClaim: `In «${sentence}», ${askDotless ? dotless : dotted} of ${all.length} letters (${pct}%) are ${askDotless ? 'dotless' : 'dotted'}.`,
    svg: sentenceCardSvg(
      sentence,
      askDotless ? 'نسبة الحروف بدون نقاط %' : 'نسبة الحروف المنقوطة %',
      true,
    ),
  };
}

// ---------------------------------------------------------------------------
// 5. alphabet-position (وين في الترتيب؟ — مجاني 100% بدون LLM أو Serper)
// ---------------------------------------------------------------------------

const ALPHABET_28 = [
  'أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
] as const;

const KEYBOARD_ROWS = [
  {
    name: 'الصف العلوي في كيبورد الجوال',
    keys: ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  },
  {
    name: 'الصف الأوسط في كيبورد الجوال',
    keys: ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
  },
] as const;

function anchorCardSvg(
  target: string,
  badge: string,
  leftLabel: string,
  rightLabel: string,
): string {
  return frame(
    `<rect x="110" y="125" width="980" height="425" rx="36" fill="#FFFFFF" stroke="${INK}" stroke-width="10"/>` +
      `<rect x="360" y="89" width="480" height="72" rx="36" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
      `<text x="${W / 2}" y="137" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="32" fill="${INK}">${badge}</text>` +
      `<circle cx="${W / 2}" cy="310" r="88" fill="${GOLD}" stroke="${INK}" stroke-width="8"/>` +
      `<text x="${W / 2}" y="340" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="92" fill="${INK}">${target}</text>` +
      `<line x1="220" y1="470" x2="980" y2="470" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>` +
      `<circle cx="220" cy="470" r="14" fill="${RED}" stroke="${INK}" stroke-width="4"/>` +
      `<circle cx="980" cy="470" r="14" fill="${RED}" stroke="${INK}" stroke-width="4"/>` +
      `<text x="980" y="520" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="30" fill="${INK}">${rightLabel}</text>` +
      `<text x="220" y="520" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="30" fill="${INK}">${leftLabel}</text>`,
  );
}

function composeAlphabetPosition(
  seed: string,
  variantKey: string,
): WordplayV2Reading {
  const random = seededRandom(`alphabet-position:${variantKey}:${seed}`);

  if (variantKey === 'keyboard-row') {
    const row = pick(KEYBOARD_ROWS, random);
    const len = row.keys.length;
    const indices = Array.from({ length: len - 2 }, (_, i) => i + 1);
    const idx = dealt(seed, indices, random);
    const letter = row.keys[idx];
    const first = row.keys[0];
    const last = row.keys[len - 1];
    return {
      familyKey: 'alphabet-position',
      variantKey,
      variant: `${variantKey}:${letter}@${idx + 1}`,
      value: idx + 1,
      prompt: `في ${row.name} (من اليسار لليمين)، بين «${first}» و«${last}»، وين مكان حرف «${letter}»؟`,
      slider: {
        mode: 'between-anchors',
        min: 1,
        max: len,
        step: 1,
        leftAnchor: `${first} (يسار)`,
        rightAnchor: `${last} (يمين)`,
      },
      altText: `بطاقة تسأل عن موضع حرف ${letter} في ${row.name}`,
      concept: 'Place an Arabic letter along a mobile keyboard row.',
      strategy: 'Picture typing on your phone keyboard and mark where the key sits.',
      domainDescription: 'position along an Arabic keyboard row',
      factualClaim: `On ${row.name}, «${letter}» is key ${idx + 1} of ${len} from left to right.`,
      svg: anchorCardSvg(letter, 'وين الحرف في الكيبورد؟', `${first} (يسار)`, `${last} (يمين)`),
    };
  }

  if (variantKey === 'letter-subset') {
    const spans: Array<[number, number]> = [
      [1, 15],
      [3, 19],
      [6, 22],
      [9, 25],
      [12, 27],
    ];
    const [lo, hi] = pick(spans, random);
    const inner = Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i);
    const idx = dealt(seed, inner, random);
    const startLetter = ALPHABET_28[lo];
    const endLetter = ALPHABET_28[hi];
    const target = ALPHABET_28[idx];
    const [min, max] = [lo + 1, hi + 1];
    // The later letter stands on the left, where the pointer starts.
    const value = min + max - (idx + 1);
    return {
      familyKey: 'alphabet-position',
      variantKey,
      variant: `${variantKey}:${startLetter}-${endLetter}:${target}@${idx + 1}`,
      value,
      prompt: `في الأبجدية بين «${startLetter}» و«${endLetter}»، وين مكان حرف «${target}»؟`,
      slider: {
        mode: 'between-anchors',
        min,
        max,
        step: 1,
        leftAnchor: endLetter,
        rightAnchor: startLetter,
      },
      altText: `بطاقة تسأل عن موضع حرف ${target} بين ${startLetter} و${endLetter}`,
      concept: 'Place an Arabic letter between two interior alphabet anchors.',
      strategy: 'Recite the letters between the two anchors and judge the fraction.',
      domainDescription: 'position in a slice of the Arabic alphabet',
      factualClaim: `«${target}» is letter #${idx + 1} in the Arabic alphabet, between «${startLetter}» (#${min}) and «${endLetter}» (#${max}): place ${value} on a line from «${endLetter}» (${min}) to «${startLetter}» (${max}).`,
      svg: anchorCardSvg(
        target,
        'وين في الترتيب الأبجدي؟',
        endLetter,
        startLetter,
      ),
    };
  }

  // alphabet-order (1..28, excluding trivial 1 and 28)
  const indices = Array.from({ length: 26 }, (_, i) => i + 1);
  const idx = dealt(seed, indices, random);
  const target = ALPHABET_28[idx];
  const [min, max] = [1, 28];
  // «ي» stands on the left, where the pointer starts.
  const value = min + max - (idx + 1);
  return {
    familyKey: 'alphabet-position',
    variantKey,
    variant: `${variantKey}:${target}@${idx + 1}`,
    value,
    prompt: `بين «أ» و«ي»، وين مكان حرف «${target}» في الأبجدية؟`,
    slider: {
      mode: 'between-anchors',
      min,
      max,
      step: 1,
      leftAnchor: 'ي',
      rightAnchor: 'أ',
    },
    altText: `بطاقة تسأل عن موضع حرف ${target} في الأبجدية العربية`,
    concept: 'Place an Arabic letter along the 28-letter alphabet.',
    strategy: 'Use mid-alphabet landmarks (س، ص، ع، ق) to place the letter quickly.',
    domainDescription: 'position in the 28-letter Arabic alphabet',
    factualClaim: `«${target}» is letter #${idx + 1} of 28 in the Arabic alphabet: place ${value} on a line from «ي» (${min}) to «أ» (${max}).`,
    svg: anchorCardSvg(target, 'وين في الأبجدية؟', 'ي', 'أ'),
  };
}

// ---------------------------------------------------------------------------
// 6. alphabet-counts (من لغتنا — حقائق محققة بالكود، مجاني 100%)
// ---------------------------------------------------------------------------

interface AlphabetFact {
  key: string;
  badge: string;
  headline: string;
  prompt: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  claim: string;
}

const ALPHABET_FACTS: Record<
  'dotless-letters' | 'total-dots' | 'non-connecting' | 'letters-in-names' | 'dots-above-or-below',
  readonly AlphabetFact[]
> = {
  'dotless-letters': [
    {
      key: 'dotless-all',
      badge: 'من لغتنا',
      headline: 'حروف بدون نقاط',
      prompt: 'كم حرف في الأبجدية العربية (28 حرف) بدون أي نقطة؟',
      value: 13,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '13 of the 28 Arabic letters have no dots.',
    },
    {
      key: 'dotted-all',
      badge: 'من لغتنا',
      headline: 'حروف فيها نقاط',
      prompt: 'كم حرف في الأبجدية العربية (28 حرف) فيه نقطة واحدة أو أكثر؟',
      value: 15,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '15 of the 28 Arabic letters carry at least one dot.',
    },
    {
      key: 'one-dot-only',
      badge: 'من لغتنا',
      headline: 'حروف بنقطة واحدة',
      prompt: 'كم حرف في الأبجدية العربية (28 حرف) عليه نقطة واحدة فقط؟',
      value: 10,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '10 Arabic letters carry exactly one dot (ب ج خ ذ ز ض ظ غ ف ن).',
    },
  ],
  'total-dots': [
    {
      key: 'all-dots-28',
      badge: 'من لغتنا',
      headline: 'مجموع نقاط الأبجدية',
      prompt: 'كم مجموع النقاط في الأبجدية العربية كلها (28 حرف)؟',
      value: 22,
      min: 0,
      max: 40,
      unit: 'نقطة',
      claim: 'The 28 Arabic letters carry 22 dots in total (10×1 + 3×2 + 2×3).',
    },
    {
      key: 'dots-above-sum',
      badge: 'من لغتنا',
      headline: 'النقاط فوق الحروف',
      prompt: 'كم نقطة تجي فوق الحروف في الأبجدية العربية كلها (بدون النقاط اللي تحت)؟',
      value: 18,
      min: 0,
      max: 35,
      unit: 'نقطة',
      claim: '18 dots sit above letters in the 28-letter Arabic alphabet (22 total minus 4 below).',
    },
  ],
  'non-connecting': [
    {
      key: 'non-join',
      badge: 'من لغتنا',
      headline: 'حروف ما تتصل',
      prompt: 'كم حرف في الأبجدية العربية (28 حرف) ما يتصل بالحرف اللي بعده؟',
      value: 6,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '6 Arabic letters do not connect to the following letter (أ د ذ ر ز و).',
    },
    {
      key: 'joining-all',
      badge: 'من لغتنا',
      headline: 'حروف تتصل بما بعدها',
      prompt: 'كم حرف في الأبجدية العربية (28 حرف) يتصل بالحرف اللي بعده؟',
      value: 22,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '22 of the 28 Arabic letters connect to the following letter.',
    },
  ],
  'letters-in-names': [
    {
      key: 'days-of-week',
      badge: 'حروف أسماء معروفة',
      headline: 'أيام الأسبوع السبعة',
      prompt: 'لو كتبت أسماء أيام الأسبوع السبعة (بدون «ال» التعريف)، كم مجموع حروفها؟',
      value: lettersIn('أحد إثنين ثلاثاء أربعاء خميس جمعة سبت').length,
      min: 15,
      max: 50,
      unit: 'حرف',
      claim: 'The seven Arabic weekday names without ال total 31 letters.',
    },
    {
      key: 'four-seasons',
      badge: 'حروف أسماء معروفة',
      headline: 'الفصول الأربعة',
      prompt: 'لو كتبت أسماء الفصول الأربعة (شتاء، ربيع، صيف، خريف)، كم مجموع حروفها؟',
      value: lettersIn('شتاء ربيع صيف خريف').length,
      min: 5,
      max: 30,
      unit: 'حرف',
      claim: 'شتاء + ربيع + صيف + خريف total 15 letters.',
    },
    {
      key: 'five-prayers',
      badge: 'حروف أسماء معروفة',
      headline: 'الصلوات الخمس',
      prompt: 'لو كتبت أسماء الصلوات الخمس (فجر، ظهر، عصر، مغرب، عشاء)، كم مجموع حروفها؟',
      value: lettersIn('فجر ظهر عصر مغرب عشاء').length,
      min: 5,
      max: 30,
      unit: 'حرف',
      claim: 'فجر + ظهر + عصر + مغرب + عشاء total 17 letters.',
    },
  ],
  'dots-above-or-below': [
    {
      key: 'letters-dots-above',
      badge: 'من لغتنا',
      headline: 'حروف نقاطها فوق',
      prompt: 'كم حرف في الأبجدية العربية نقاطه فوق الحرف؟',
      value: 12,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '12 Arabic letters carry their dots above (ت ث خ ذ ز ش ض ظ غ ف ق ن).',
    },
    {
      key: 'sun-letters',
      badge: 'من لغتنا',
      headline: 'الحروف الشمسية',
      prompt: 'كم عدد الحروف الشمسية في الأبجدية العربية (28 حرف)؟',
      value: 14,
      min: 0,
      max: 28,
      unit: 'حرف',
      claim: '14 of the 28 Arabic letters are sun letters (الحروف الشمسية).',
    },
  ],
};

function composeAlphabetCounts(
  seed: string,
  variantKey: string,
): WordplayV2Reading {
  const random = seededRandom(`alphabet-counts:${variantKey}:${seed}`);
  const bucket = (
    variantKey in ALPHABET_FACTS ? variantKey : 'dotless-letters'
  ) as keyof typeof ALPHABET_FACTS;
  const fact = dealt(seed, [...ALPHABET_FACTS[bucket]], random);
  const svg = frame(
    `<rect x="110" y="135" width="980" height="405" rx="36" fill="#FFFFFF" stroke="${INK}" stroke-width="10"/>` +
      `<rect x="380" y="99" width="440" height="72" rx="36" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
      `<text x="${W / 2}" y="147" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="32" fill="${INK}">${fact.badge}</text>` +
      `<text x="${W / 2}" y="355" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="64" fill="${INK}">${fact.headline}</text>`,
  );
  return {
    familyKey: 'alphabet-counts',
    variantKey,
    variant: `${variantKey}:${fact.key}`,
    value: fact.value,
    prompt: fact.prompt,
    slider: {
      mode: 'numeric-range',
      min: fact.min,
      max: fact.max,
      step: 1,
      unit: fact.unit,
    },
    altText: `بطاقة من لغتنا: ${fact.headline}`,
    concept: 'Estimate an exact structural count in the Arabic alphabet or closed word sets.',
    strategy: 'Recall the letter groups mentally and estimate the total.',
    domainDescription: 'count of Arabic letters or dots',
    factualClaim: fact.claim,
    svg,
  };
}

export function composeWordplayV2Closest(
  familyKey: WordplayV2ClosestFamily,
  seed: string,
  variantKey?: string,
): WordplayV2Reading {
  const variants = WORDPLAY_V2_CLOSEST_VARIANTS[familyKey] as readonly string[];
  const chosen =
    variantKey && variants.includes(variantKey)
      ? variantKey
      : pick(variants, seededRandom(`${familyKey}:variant:${seed}`));
  switch (familyKey) {
    case 'odd-letter-spot':
      return composeOddLetterSpot(seed, chosen);
    case 'sentence-dots-count':
      return composeSentenceDotsCount(seed, chosen);
    case 'letter-hunt-board':
      return composeLetterHuntBoard(seed, chosen);
    case 'alphabet-position':
      return composeAlphabetPosition(seed, chosen);
    case 'alphabet-counts':
      return composeAlphabetCounts(seed, chosen);
    default:
      return composeSentenceDottedRatio(seed, chosen);
  }
}

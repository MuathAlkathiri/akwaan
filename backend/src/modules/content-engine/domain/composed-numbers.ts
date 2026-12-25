import {
  ComposedPuzzleDrawing,
  GOLD,
  H,
  INK,
  NAMED_COLOURS,
  PAPER,
  PUZZLE_FONT_FAMILY,
  RED,
  W,
  asOptions,
  frame,
  pick,
  round,
  sameReason,
  seededRandom,
  shuffled,
} from './composed-kit';
import { DrawPlace, nextOf } from './composed-fun-kit';

/**
 * Drawn visual puzzles for `puzzles.numbers-estimation` (Moving XO).
 *
 * Every family produces a crisp 1200×675 SVG and 4 multiple-choice options
 * directly from one seed: zero LLM hallucination, zero RTL emoji breakage,
 * and zero overlap with Closest's battery-level slider.
 */
export const NUMBERS_VARIANTS = {
  'colour-pattern-position': [
    'nth-in-cycle',
    'two-shape-cycle',
    'how-many-of-one',
  ],
  'balance-scale-weight': ['two-scales', 'chain-scales', 'numbered-pan'],
  'proportion-estimate': ['pie-slice', 'beaker-fill', 'shaded-grid'],
  'time-angle-intuition': ['on-the-hour', 'half-hour', 'dial-angle'],
  'structured-subitizing-count': [
    'equal-groups',
    'groups-plus-extra',
    'dice-clusters',
  ],
  'visual-quantity-estimate': ['marbles-jar', 'star-field', 'coin-scatter'],
} as const;

export type NumbersFamily = keyof typeof NUMBERS_VARIANTS;

type NamedColour = (typeof NAMED_COLOURS)[number];

/** Four distinct numeric options around `correct`, guaranteed positive & unique. */
function numericChoices(
  correct: number,
  candidates: readonly number[],
  random: () => number,
  suffix = '',
): { options: Array<{ id: string; label: string }>; correctOptionId: string } {
  const wrong = shuffled(
    [...new Set(candidates)].filter((n) => n !== correct && n > 0),
    random,
  ).slice(0, 3);
  let fallback = correct + 1;
  while (wrong.length < 3) {
    if (fallback !== correct && !wrong.includes(fallback)) {
      wrong.push(fallback);
    }
    fallback += 1;
  }
  const labels = [correct, ...wrong].map((n) => `${n}${suffix}`);
  return asOptions(labels, `${correct}${suffix}`, random);
}

// ---------------------------------------------------------------------------
// 1. colour-pattern-position (النمط الملوّن — مرسوم SVG)
// ---------------------------------------------------------------------------

function drawBead(
  cx: number,
  cy: number,
  r: number,
  colour: string,
  shape: 'circle' | 'square' | 'diamond',
  indexLabel?: string,
): string {
  let glyph = '';
  if (shape === 'circle') {
    glyph = `<circle cx="${round(cx)}" cy="${round(cy)}" r="${r}" fill="${colour}" stroke="${INK}" stroke-width="5"/>`;
  } else if (shape === 'square') {
    const s = r * 1.75;
    glyph = `<rect x="${round(cx - s / 2)}" y="${round(cy - s / 2)}" width="${round(s)}" height="${round(s)}" rx="12" fill="${colour}" stroke="${INK}" stroke-width="5"/>`;
  } else {
    const d = r * 1.15;
    glyph = `<polygon points="${round(cx)},${round(cy - d)} ${round(cx + d)},${round(cy)} ${round(cx)},${round(cy + d)} ${round(cx - d)},${round(cy)}" fill="${colour}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  }
  const num = indexLabel
    ? `<text x="${round(cx)}" y="${round(cy + r + 38)}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="24" fill="${INK}">${indexLabel}</text>`
    : '';
  return glyph + num;
}

function composeColourPattern(
  seed: string,
  variantKey: string,
): ComposedPuzzleDrawing {
  const random = seededRandom(`numbers:colour-pattern:${variantKey}:${seed}`);
  const palette = shuffled(NAMED_COLOURS, random);
  const cycleLen = pick([3, 4] as const, random);
  const cycle = palette.slice(0, cycleLen);
  const distractorPool = palette.slice(0, 4);

  const shownCount = cycleLen * 2;
  const shapes: Array<'circle' | 'square' | 'diamond'> =
    variantKey === 'two-shape-cycle'
      ? ['circle', 'square', 'diamond', 'circle']
      : ['circle', 'circle', 'circle', 'circle'];

  const startX = 115;
  const stepX = shownCount === 6 ? 115 : 92;
  const cy = 310;
  const r = shownCount === 6 ? 38 : 33;

  const beads = Array.from({ length: shownCount }, (_, i) => {
    const c = cycle[i % cycleLen];
    const shape = shapes[i % cycleLen];
    return drawBead(startX + i * stepX, cy, r, c.colour, shape, String(i + 1));
  }).join('');

  const railEndX = startX + (shownCount - 1) * stepX + r + 24;

  if (variantKey === 'how-many-of-one') {
    const total = pick([12, 15, 16, 18, 20, 21, 24] as const, random);
    const targetIdx = Math.floor(random() * cycleLen);
    const targetColour = cycle[targetIdx];
    const fullCycles = Math.floor(total / cycleLen);
    const rem = total % cycleLen;
    const answer = fullCycles + (targetIdx < rem ? 1 : 0);

    const { options, correctOptionId } = numericChoices(
      answer,
      [answer - 2, answer - 1, answer + 1, answer + 2, answer + 3],
      random,
    );

    const badgeX = Math.min(railEndX + 125, W - 140);
    const body =
      `<line x1="${startX}" y1="${cy}" x2="${round(badgeX - 75)}" y2="${cy}" stroke="${INK}" stroke-width="6" stroke-dasharray="12 10" opacity="0.35"/>` +
      beads +
      `<rect x="${round(badgeX - 85)}" y="${cy - 54}" width="170" height="108" rx="22" fill="#FFFFFF" stroke="${INK}" stroke-width="6"/>` +
      `<text x="${round(badgeX)}" y="${cy - 8}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="24" fill="${INK}">حتى رقم</text>` +
      `<text x="${round(badgeX)}" y="${cy + 34}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="38" fill="${RED}">${total}</text>`;

    return {
      familyKey: 'colour-pattern-position',
      variantKey,
      variant: `${variantKey}:len-${cycleLen}:total-${total}`,
      prompt: `إذا استمر هذا النمط المتكرر، كم دائرة باللون ${targetColour.name} ستظهر في أول ${total} دوائر؟`,
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `الدورة تتكرر كل ${cycleLen} دوائر، وعدد دوائر اللون ${targetColour.name} في أول ${total} هو ${answer}.`,
      ),
      altText: `سلسلة دوائر ملونة متكررة بطول دورة ${cycleLen}`,
      concept: 'Count occurrences of one colour in a repeating visual cycle.',
      factualClaim: `In a repeating ${cycleLen}-colour cycle, ${targetColour.key} appears ${answer} times in the first ${total} positions.`,
      svg: frame(body),
    };
  }

  const targetPos = pick([11, 13, 14, 15, 17, 18, 19, 22, 23] as const, random);
  const answerColour: NamedColour = cycle[(targetPos - 1) % cycleLen];
  const { options, correctOptionId } = asOptions(
    distractorPool.map((c) => c.name),
    answerColour.name,
    random,
  );

  const targetX = Math.min(railEndX + 130, W - 135);
  const body =
    `<line x1="${startX}" y1="${cy}" x2="${round(targetX - 55)}" y2="${cy}" stroke="${INK}" stroke-width="6" stroke-dasharray="12 10" opacity="0.35"/>` +
    beads +
    `<circle cx="${round(targetX)}" cy="${cy}" r="50" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
    `<text x="${round(targetX)}" y="${cy + 16}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="48" fill="${INK}">؟</text>` +
    `<rect x="${round(targetX - 62)}" y="${cy + 66}" width="124" height="44" rx="14" fill="${INK}"/>` +
    `<text x="${round(targetX)}" y="${cy + 96}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="24" fill="${PAPER}">رقم ${targetPos}</text>`;

  return {
    familyKey: 'colour-pattern-position',
    variantKey,
    variant: `${variantKey}:len-${cycleLen}:pos-${targetPos}`,
    prompt: `ما لون الشكل رقم ${targetPos} في هذا النمط المتكرر؟`,
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      `النمط يتكرر كل ${cycleLen} خطوات، والموضع ${targetPos} يوافق اللون ${answerColour.name}.`,
    ),
    altText: `سلسلة أشكال ملونة متكررة مع خانة مجهولة في الموضع ${targetPos}`,
    concept: 'Identify the colour at a distant index in a drawn repeating cycle.',
    factualClaim: `Position ${targetPos} in a ${cycleLen}-step repeating cycle is ${answerColour.key}.`,
    svg: frame(body),
  };
}

// ---------------------------------------------------------------------------
// 2. balance-scale-weight (أوزان كفة الميزان — مرسوم SVG)
// ---------------------------------------------------------------------------

function drawToken(
  kind: 'circle' | 'square' | 'triangle' | 'diamond',
  cx: number,
  cy: number,
  r: number,
  colour: string,
): string {
  if (kind === 'circle') {
    return `<circle cx="${round(cx)}" cy="${round(cy)}" r="${r}" fill="${colour}" stroke="${INK}" stroke-width="4.5"/>`;
  }
  if (kind === 'square') {
    const s = r * 1.7;
    return `<rect x="${round(cx - s / 2)}" y="${round(cy - s / 2)}" width="${round(s)}" height="${round(s)}" rx="8" fill="${colour}" stroke="${INK}" stroke-width="4.5"/>`;
  }
  if (kind === 'triangle') {
    return `<polygon points="${round(cx)},${round(cy - r * 1.1)} ${round(cx + r * 1.05)},${round(cy + r * 0.85)} ${round(cx - r * 1.05)},${round(cy + r * 0.85)}" fill="${colour}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
  }
  return `<polygon points="${round(cx)},${round(cy - r * 1.1)} ${round(cx + r * 1.05)},${round(cy)} ${round(cx)},${round(cy + r * 1.1)} ${round(cx - r * 1.05)},${round(cy)}" fill="${colour}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
}

function drawPanScale(
  cx: number,
  baseY: number,
  leftItems: string,
  rightItems: string,
): string {
  const beamY = baseY - 62;
  const half = 175;
  return (
    // Fulcrum triangle + base
    `<polygon points="${cx},${beamY + 6} ${cx - 34},${baseY} ${cx + 34},${baseY}" fill="${INK}"/>` +
    `<rect x="${cx - 75}" y="${baseY - 6}" width="150" height="12" rx="6" fill="${INK}"/>` +
    // Horizontal beam
    `<line x1="${cx - half}" y1="${beamY}" x2="${cx + half}" y2="${beamY}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${beamY}" r="10" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>` +
    // Left & right pans
    `<rect x="${cx - half - 55}" y="${beamY - 12}" width="150" height="14" rx="7" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>` +
    `<rect x="${cx + half - 95}" y="${beamY - 12}" width="150" height="14" rx="7" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>` +
    leftItems +
    rightItems
  );
}

function rowOfTokens(
  tokens: Array<{
    kind: 'circle' | 'square' | 'triangle' | 'diamond';
    colour: string;
  }>,
  centerX: number,
  panTopY: number,
): string {
  const r = tokens.length <= 3 ? 24 : tokens.length <= 5 ? 19 : 16;
  const gap = r * 2 + 8;
  const start = centerX - ((tokens.length - 1) * gap) / 2;
  return tokens
    .map((t, i) =>
      drawToken(t.kind, start + i * gap, panTopY - r - 6, r, t.colour),
    )
    .join('');
}

function composeBalanceScale(
  seed: string,
  variantKey: string,
): ComposedPuzzleDrawing {
  const random = seededRandom(`numbers:balance-scale:${variantKey}:${seed}`);
  const colours = shuffled(NAMED_COLOURS, random);
  const shapes = shuffled(
    [
      { kind: 'square' as const, ar: 'المربع' },
      { kind: 'circle' as const, ar: 'الكرة' },
      { kind: 'triangle' as const, ar: 'المثلث' },
      { kind: 'diamond' as const, ar: 'المعيّن' },
    ],
    random,
  );
  const A = { ...shapes[0], colour: colours[0].colour };
  const B = { ...shapes[1], colour: colours[1].colour };
  const C = { ...shapes[2], colour: colours[2].colour };

  if (variantKey === 'chain-scales') {
    const k1 = pick([2, 3] as const, random);
    const k2 = pick([2, 3, 4] as const, random);
    const answer = k1 * k2;
    const { options, correctOptionId } = numericChoices(
      answer,
      [k1 + k2, answer - 1, answer + 1, answer + 2, answer - 2],
      random,
    );

    const pan1 = drawPanScale(
      340,
      280,
      rowOfTokens([A], 340 - 155, 206),
      rowOfTokens(
        Array.from({ length: k1 }, () => B),
        340 + 155,
        206,
      ),
    );
    const pan2 = drawPanScale(
      860,
      280,
      rowOfTokens([B], 860 - 155, 206),
      rowOfTokens(
        Array.from({ length: k2 }, () => C),
        860 + 155,
        206,
      ),
    );
    const pan3 = drawPanScale(
      600,
      565,
      rowOfTokens([A], 600 - 155, 491),
      `<text x="${600 + 155}" y="465" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="44" fill="${RED}">؟ ×</text>` +
        drawToken(C.kind, 600 + 215, 452, 22, C.colour),
    );

    return {
      familyKey: 'balance-scale-weight',
      variantKey,
      variant: `${variantKey}:${k1}x${k2}=${answer}`,
      prompt: `بناءً على الميزانين المتوازنين، كم قطعة من (${C.ar}) تعادل قطعة واحدة من (${A.ar})؟`,
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `${A.ar} = ${k1} × ${B.ar}، وكل ${B.ar} = ${k2} × ${C.ar}، إذن المجموع ${answer}.`,
      ),
      altText: 'ثلاثة موازين ذات كفتين بأشكال هندسية ملونة',
      concept: 'Chain two balance-scale equivalences to find the unknown weight.',
      factualClaim: `If 1 A = ${k1} B and 1 B = ${k2} C, then 1 A = ${answer} C.`,
      svg: frame(pan1 + pan2 + pan3),
    };
  }

  if (variantKey === 'numbered-pan') {
    const unitA = pick([3, 4, 5, 6, 7, 8] as const, random);
    const countA = pick([2, 3, 4] as const, random);
    const total1 = unitA * countA;
    const unitB = pick([2, 3, 4, 5, 6] as const, random);
    const total2 = unitA + unitB * 2;
    const answer = unitB;

    const { options, correctOptionId } = numericChoices(
      answer,
      [unitA, answer - 1, answer + 1, answer + 2, answer + 3],
      random,
      ' كجم',
    );

    const weightBox = (cx: number, bottomY: number, kg: number) =>
      `<rect x="${cx - 46}" y="${bottomY - 64}" width="92" height="60" rx="12" fill="${INK}"/>` +
      `<text x="${cx}" y="${bottomY - 24}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="30" fill="${GOLD}">${kg}</text>`;

    const pan1 = drawPanScale(
      600,
      275,
      rowOfTokens(
        Array.from({ length: countA }, () => A),
        600 - 155,
        201,
      ),
      weightBox(600 + 155, 201, total1),
    );
    const pan2 = drawPanScale(
      600,
      545,
      rowOfTokens([A, B, B], 600 - 155, 471),
      weightBox(600 + 155, 471, total2),
    );

    return {
      familyKey: 'balance-scale-weight',
      variantKey,
      variant: `${variantKey}:A=${unitA}:B=${unitB}`,
      prompt: `الميزانان متوازنان والأوزان بالكيلوجرام. كم وزن (${B.ar}) الواحد؟`,
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `من الميزان الأول وزن ${A.ar} = ${unitA} كجم، إذن وزن ${B.ar} = (${total2} − ${unitA}) ÷ 2 = ${answer} كجم.`,
      ),
      altText: 'ميزانان متوازنان بأشكال ملونة وأوزان مرقمة',
      concept: 'Deduce an unknown shape weight from two numbered balance scales.',
      factualClaim: `If ${countA} A = ${total1} and A + 2 B = ${total2}, then B = ${answer}.`,
      svg: frame(pan1 + pan2),
    };
  }

  // two-scales
  const k = pick([2, 3, 4] as const, random);
  const m = pick([1, 2] as const, random);
  const n = pick([1, 2, 3] as const, random);
  const answer = m * k + n;
  const { options, correctOptionId } = numericChoices(
    answer,
    [answer - 2, answer - 1, answer + 1, answer + 2, m + n + k],
    random,
  );

  const pan1 = drawPanScale(
    600,
    275,
    rowOfTokens([A], 600 - 155, 201),
    rowOfTokens(
      Array.from({ length: k }, () => B),
      600 + 155,
      201,
    ),
  );
  const leftTokens = [
    ...Array.from({ length: m }, () => A),
    ...Array.from({ length: n }, () => B),
  ];
  const pan2 = drawPanScale(
    600,
    545,
    rowOfTokens(leftTokens, 600 - 155, 471),
    `<text x="${600 + 145}" y="445" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="44" fill="${RED}">؟ ×</text>` +
      drawToken(B.kind, 600 + 208, 432, 22, B.colour),
  );

  return {
    familyKey: 'balance-scale-weight',
    variantKey,
    variant: `${variantKey}:1A=${k}B:${m}A+${n}B=${answer}`,
    prompt: `إذا كان الميزان الأول متوازناً، فكم قطعة من (${B.ar}) نحتاج لموازنة الكفة في الميزان الثاني؟`,
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      `كل ${A.ar} يعادل ${k} من ${B.ar}، إذن المجموع ${m}×${k} + ${n} = ${answer}.`,
    ),
    altText: 'ميزانان بكفتين بأشكال ملونة',
    concept: 'Substitute one balance-scale equivalence into a second scale.',
    factualClaim: `If 1 A = ${k} B, then ${m} A + ${n} B = ${answer} B.`,
    svg: frame(pan1 + pan2),
  };
}

// ---------------------------------------------------------------------------
// 3. proportion-estimate (تقدير النسبة المظللة — قرص / كوب / شبكة، بدون بطارية!)
// ---------------------------------------------------------------------------

function proportionOptions(
  pct: number,
  random: () => number,
): { options: Array<{ id: string; label: string }>; correctOptionId: string } {
  const step = 20;
  // Pick a 4-option evenly spaced ladder containing `pct` inside [10, 95]
  const ladders: number[][] = [];
  for (let pos = 0; pos < 4; pos += 1) {
    const start = pct - pos * step;
    const end = start + 3 * step;
    if (start >= 10 && end <= 95) {
      ladders.push([start, start + step, start + 2 * step, end]);
    }
  }
  const chosen = pick(ladders, random);
  return asOptions(
    chosen.map((n) => `${n}%`),
    `${pct}%`,
    random,
  );
}

function composeProportion(
  seed: string,
  variantKey: string,
): ComposedPuzzleDrawing {
  const random = seededRandom(`numbers:proportion:${variantKey}:${seed}`);
  const accent = pick(NAMED_COLOURS, random);

  if (variantKey === 'pie-slice') {
    const pct = pick([20, 25, 30, 35, 40, 60, 65, 70, 75, 80] as const, random);
    const { options, correctOptionId } = proportionOptions(pct, random);
    const cx = 600;
    const cy = 340;
    const r = 215;
    const angle = (pct / 100) * Math.PI * 2;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + angle;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = pct > 50 ? 1 : 0;

    const body =
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="${INK}" stroke-width="8"/>` +
      `<path d="M ${cx} ${cy} L ${round(x1)} ${round(y1)} A ${r} ${r} 0 ${largeArc} 1 ${round(x2)} ${round(y2)} Z" fill="${accent.colour}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
      `<circle cx="${cx}" cy="${cy}" r="10" fill="${INK}"/>`;

    return {
      familyKey: 'proportion-estimate',
      variantKey,
      variant: `${variantKey}:${pct}`,
      prompt: `كم النسبة المئوية التقريبية للجزء المظلل باللون ${accent.name} في هذا القرص؟`,
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `القطاع المظلل يغطي ${pct}% من مساحة الدائرة.`,
      ),
      altText: `قرص دائري مظلل جزئياً باللون ${accent.name}`,
      concept: 'Estimate the shaded percentage of an unmarked pie chart.',
      factualClaim: `The shaded pie sector is ${pct}% of the circle.`,
      svg: frame(body),
    };
  }

  if (variantKey === 'beaker-fill') {
    const pct = pick([20, 30, 35, 40, 60, 65, 75, 80] as const, random);
    const { options, correctOptionId } = proportionOptions(pct, random);
    const bx = 460;
    const by = 115;
    const bw = 280;
    const bh = 440;
    const fillH = round((pct / 100) * bh);
    const fillY = by + bh - fillH;

    const body =
      `<defs><clipPath id="beaker-clip"><rect x="${bx + 6}" y="${by + 6}" width="${bw - 12}" height="${bh - 12}" rx="20"/></clipPath></defs>` +
      `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="24" fill="#FFFFFF" stroke="${INK}" stroke-width="8"/>` +
      `<rect x="${bx}" y="${fillY}" width="${bw}" height="${fillH + 10}" fill="${accent.colour}" opacity="0.88" clip-path="url(#beaker-clip)"/>` +
      `<line x1="${bx + 12}" y1="${fillY}" x2="${bx + bw - 12}" y2="${fillY}" stroke="${INK}" stroke-width="5" opacity="0.6"/>` +
      // Beaker lip
      `<line x1="${bx - 18}" y1="${by}" x2="${bx + bw + 18}" y2="${by}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;

    return {
      familyKey: 'proportion-estimate',
      variantKey,
      variant: `${variantKey}:${pct}`,
      prompt: `كم النسبة المئوية التقريبية لامتلاء هذا الكوب بالسائل ${accent.name}؟`,
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `ارتفاع السائل يعادل ${pct}% من سعة الكوب.`,
      ),
      altText: `كوب زجاجي ممتلئ جزئياً بسائل بلون ${accent.name}`,
      concept: 'Estimate the liquid fill percentage of an unmarked beaker.',
      factualClaim: `The beaker is filled to ${pct}% of its height.`,
      svg: frame(body),
    };
  }

  // shaded-grid (5x4 = 20 cells, each cell = 5%)
  const pct = pick([20, 25, 30, 35, 40, 60, 65, 70, 75, 80] as const, random);
  const shadedCount = pct / 5;
  const { options, correctOptionId } = proportionOptions(pct, random);
  const cols = 5;
  const rows = 4;
  const cell = 104;
  const gx = (W - cols * cell) / 2;
  const gy = (H - rows * cell) / 2;
  const indices = shuffled(
    Array.from({ length: cols * rows }, (_, i) => i),
    random,
  );
  const shadedSet = new Set(indices.slice(0, shadedCount));

  const cells = Array.from({ length: cols * rows }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const fill = shadedSet.has(i) ? accent.colour : '#FFFFFF';
    return `<rect x="${gx + c * cell}" y="${gy + r * cell}" width="${cell}" height="${cell}" fill="${fill}" stroke="${INK}" stroke-width="5"/>`;
  }).join('');

  return {
    familyKey: 'proportion-estimate',
    variantKey,
    variant: `${variantKey}:${pct}`,
    prompt: `كم النسبة المئوية للمربعات المظللة باللون ${accent.name} من كامل الشبكة؟`,
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      `عدد المربعات المظللة ${shadedCount} من أصل 20، أي ${pct}%.`,
    ),
    altText: `شبكة مربعات فيها مربعات مظللة باللون ${accent.name}`,
    concept: 'Estimate or compute the shaded percentage of a 20-cell grid.',
    factualClaim: `${shadedCount} of 20 grid cells are shaded, which is ${pct}%.`,
    svg: frame(cells),
  };
}

// ---------------------------------------------------------------------------
// 4. time-angle-intuition (زوايا عقارب الساعة — مرسوم SVG)
// ---------------------------------------------------------------------------

function clockSvg(
  hourAngleDeg: number,
  minuteAngleDeg: number,
  showArc = false,
): string {
  const cx = 600;
  const cy = 340;
  const r = 230;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const inner = i % 3 === 0 ? r - 30 : r - 18;
    const outer = r - 6;
    const w = i % 3 === 0 ? 8 : 4;
    return `<line x1="${round(cx + inner * Math.cos(a))}" y1="${round(cy + inner * Math.sin(a))}" x2="${round(cx + outer * Math.cos(a))}" y2="${round(cy + outer * Math.sin(a))}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;
  }).join('');

  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const hx = cx + 125 * Math.cos(rad(hourAngleDeg));
  const hy = cy + 125 * Math.sin(rad(hourAngleDeg));
  const mx = cx + 180 * Math.cos(rad(minuteAngleDeg));
  const my = cy + 180 * Math.sin(rad(minuteAngleDeg));

  let arc = '';
  if (showArc) {
    const diff = ((minuteAngleDeg - hourAngleDeg + 360) % 360);
    const startDeg = diff <= 180 ? hourAngleDeg : minuteAngleDeg;
    const span = diff <= 180 ? diff : 360 - diff;
    const endDeg = startDeg + span;
    const ar = 66;
    const ax1 = cx + ar * Math.cos(rad(startDeg));
    const ay1 = cy + ar * Math.sin(rad(startDeg));
    const ax2 = cx + ar * Math.cos(rad(endDeg));
    const ay2 = cy + ar * Math.sin(rad(endDeg));
    arc = `<path d="M ${cx} ${cy} L ${round(ax1)} ${round(ay1)} A ${ar} ${ar} 0 0 1 ${round(ax2)} ${round(ay2)} Z" fill="${GOLD}" opacity="0.55"/>`;
  }

  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="${INK}" stroke-width="10"/>` +
    arc +
    ticks +
    `<line x1="${cx}" y1="${cy}" x2="${round(mx)}" y2="${round(my)}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>` +
    `<line x1="${cx}" y1="${cy}" x2="${round(hx)}" y2="${round(hy)}" stroke="${RED}" stroke-width="14" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="14" fill="${GOLD}" stroke="${INK}" stroke-width="5"/>`
  );
}

function composeTimeAngle(
  seed: string,
  variantKey: string,
): ComposedPuzzleDrawing {
  const random = seededRandom(`numbers:time-angle:${variantKey}:${seed}`);

  if (variantKey === 'on-the-hour') {
    const hour = pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11] as const, random);
    const raw = (hour % 12) * 30;
    const angle = raw <= 180 ? raw : 360 - raw;
    const { options, correctOptionId } = numericChoices(
      angle,
      [30, 60, 90, 120, 150],
      random,
      '°',
    );
    return {
      familyKey: 'time-angle-intuition',
      variantKey,
      variant: `${variantKey}:${hour}:00=${angle}`,
      prompt: 'كم قياس الزاوية الصغرى بين عقربي هذه الساعة؟',
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `كل ساعة تمثل 30 درجة، والزاوية الصغرى عند الساعة ${hour}:00 هي ${angle}°.`,
      ),
      altText: `ساعة تناظرية تشير إلى تمام الساعة ${hour}:00`,
      concept: 'Identify the smaller angle between clock hands on the hour.',
      factualClaim: `At ${hour}:00, the smaller angle between the clock hands is ${angle} degrees.`,
      svg: frame(clockSvg(raw, 0, true)),
    };
  }

  if (variantKey === 'half-hour') {
    const hour = pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11] as const, random);
    const hourDeg = (hour % 12) * 30 + 15;
    const minDeg = 180;
    const diff = Math.abs(minDeg - hourDeg);
    const angle = diff <= 180 ? diff : 360 - diff;
    const { options, correctOptionId } = numericChoices(
      angle,
      [15, 45, 75, 105, 135, 165],
      random,
      '°',
    );
    return {
      familyKey: 'time-angle-intuition',
      variantKey,
      variant: `${variantKey}:${hour}:30=${angle}`,
      prompt: 'كم قياس الزاوية الصغرى بين عقربي هذه الساعة؟',
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `عند ${hour}:30 يكون عقرب الساعات في منتصف المسافة، فتكون الزاوية الصغرى ${angle}°.`,
      ),
      altText: `ساعة تناظرية تشير إلى الساعة ${hour}:30`,
      concept: 'Identify the smaller angle between clock hands at a half-hour.',
      factualClaim: `At ${hour}:30, the smaller angle between the clock hands is ${angle} degrees.`,
      svg: frame(clockSvg(hourDeg, minDeg, true)),
    };
  }

  // dial-angle: two arrows on a circular dial separated by a multiple of 15°
  const angle = pick([30, 45, 60, 75, 90, 105, 120, 135, 150] as const, random);
  const start = pick([0, 30, 60, 90, 120, 180, 210, 240] as const, random);
  const end = (start + angle) % 360;
  const { options, correctOptionId } = numericChoices(
    angle,
    [angle - 30, angle - 15, angle + 15, angle + 30, angle + 45].filter(
      (a) => a >= 15 && a <= 165,
    ),
    random,
    '°',
  );
  return {
    familyKey: 'time-angle-intuition',
    variantKey,
    variant: `${variantKey}:start-${start}:deg-${angle}`,
    prompt: 'كم قياس الزاوية الصغرى بين المؤشرين على هذا القرص؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      `الانفراج بين المؤشرين يساوي ${angle}°.`,
    ),
    altText: 'قرص دائري عليه مؤشران يشكلان زاوية مظللة',
    concept: 'Estimate the exact angle between two hands on a circular dial.',
    factualClaim: `The smaller angle between the two dial pointers is ${angle} degrees.`,
    svg: frame(clockSvg(start, end, true)),
  };
}

// ---------------------------------------------------------------------------
// 5. structured-subitizing-count (العد السريع للمجموعات — مرسوم SVG)
// ---------------------------------------------------------------------------

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

function drawPipCard(
  cx: number,
  cy: number,
  size: number,
  count: number,
  dotColour: string,
  dashed = false,
): string {
  const half = size / 2;
  const offset = size * 0.27;
  const r = size * 0.1;
  const pips = (PIP_LAYOUTS[count] ?? PIP_LAYOUTS[1])
    .map(
      ([dx, dy]) =>
        `<circle cx="${round(cx + dx * offset)}" cy="${round(cy + dy * offset)}" r="${round(r)}" fill="${dotColour}" stroke="${INK}" stroke-width="3"/>`,
    )
    .join('');
  return (
    `<rect x="${round(cx - half)}" y="${round(cy - half)}" width="${size}" height="${size}" rx="22" fill="#FFFFFF" stroke="${INK}" stroke-width="6"${dashed ? ' stroke-dasharray="10 8"' : ''}/>` +
    pips
  );
}

/** [groups, dots in each, dots left over]: 8 to 20 dots in all. */
export const dotGroups = (
  variantKey: string,
): Array<readonly [number, number, number]> =>
  [2, 3, 4, 5, 6].flatMap((groups) =>
    [2, 3, 4, 5, 6].flatMap((each) =>
      (variantKey === 'groups-plus-extra' ? [1, 2, 3] : [0])
        .filter((extra) => extra < each)
        .map((extra) => [groups, each, extra] as const)
        .filter(([many, dots, more]) => {
          const total = many * dots + more;
          return total >= 8 && total <= 20;
        }),
    ),
  );

function composeSubitizing(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`numbers:subitizing:${variantKey}:${seed}`);
  const colour = pick(NAMED_COLOURS, random);

  if (variantKey === 'dice-clusters') {
    const numDice = pick([3, 4] as const, random);
    const faces = Array.from({ length: numDice }, () =>
      pick([2, 3, 4, 5, 6] as const, random),
    );
    const total = faces.reduce((a, b) => a + b, 0);
    const { options, correctOptionId } = numericChoices(
      total,
      [total - 3, total - 2, total - 1, total + 1, total + 2, total + 3],
      random,
    );
    const size = 230;
    const gap = 40;
    const cols = numDice <= 4 ? numDice : 3;
    const rows = Math.ceil(numDice / cols);
    const totalW = cols * size + (cols - 1) * gap;
    const totalH = rows * size + (rows - 1) * gap;
    const startX = (W - totalW) / 2 + size / 2;
    const startY = (H - totalH) / 2 + size / 2;

    const cards = faces
      .map((val, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return drawPipCard(
          startX + c * (size + gap),
          startY + r * (size + gap),
          size,
          val,
          colour.colour,
        );
      })
      .join('');

    return {
      familyKey: 'structured-subitizing-count',
      variantKey,
      variant: `${variantKey}:${faces.join('+')}=${total}`,
      prompt: 'كم نقطة على النرد؟',
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `مجموع النقاط (${faces.join(' + ')}) يساوي ${total}.`,
      ),
      altText: `${numDice} وجوه نرد بنقاط ملونة`,
      concept: 'Sum pips across organized dice faces quickly.',
      factualClaim: `The dice faces ${faces.join(', ')} sum to ${total}.`,
      svg: frame(cards),
    };
  }

  const [groups, perGroup, extra] = nextOf(
    dotGroups(variantKey),
    `dot-groups:${variantKey}`,
    seed,
    place,
    undefined,
    ([many, each, more]) => String(many * each + more),
  );
  const total = groups * perGroup + extra;
  const { options, correctOptionId } = numericChoices(
    total,
    [
      total - perGroup,
      total - 2,
      total - 1,
      total + 1,
      total + 2,
      total + perGroup,
    ],
    random,
  );

  const allCards = [
    ...Array.from({ length: groups }, () => ({ count: perGroup, dashed: false })),
    ...(extra > 0 ? [{ count: extra, dashed: true }] : []),
  ];
  const size = 230;
  const gap = 40;
  const cols = allCards.length <= 4 ? allCards.length : Math.ceil(allCards.length / 2);
  const rows = Math.ceil(allCards.length / cols);
  const totalW = cols * size + (cols - 1) * gap;
  const totalH = rows * size + (rows - 1) * gap;
  const startX = (W - totalW) / 2 + size / 2;
  const startY = (H - totalH) / 2 + size / 2;

  const cards = allCards
    .map((card, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      return drawPipCard(
        startX + c * (size + gap),
        startY + r * (size + gap),
        size,
        card.count,
        colour.colour,
        card.dashed,
      );
    })
    .join('');

  return {
    familyKey: 'structured-subitizing-count',
    variantKey,
    variant: `${variantKey}:${groups}x${perGroup}+${extra}=${total}`,
    prompt: 'كم نقطة في الصورة؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      `هناك ${groups} مجموعات × ${perGroup}${extra ? ` + ${extra}` : ''} = ${total} نقطة.`,
    ),
    altText: `مجموعات منظمة من النقاط الملونة`,
    concept: 'Subitize equal groups of dots to find the exact total.',
    factualClaim: `${groups} groups of ${perGroup}${extra ? ` plus ${extra}` : ''} equals ${total}.`,
    svg: frame(cards),
  };
}

// ---------------------------------------------------------------------------
// 6. visual-quantity-estimate (تقدير الكمية البصرية — مرسوم SVG)
// ---------------------------------------------------------------------------

function scatterPoints(
  count: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  minDist: number,
  random: () => number,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const minDistSq = minDist * minDist;
  for (let i = 0; i < count; i += 1) {
    let placed = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const x = x0 + random() * w;
      const y = y0 + random() * h;
      if (
        pts.every(([px, py]) => (px - x) * (px - x) + (py - y) * (py - y) >= minDistSq)
      ) {
        pts.push([x, y]);
        placed = true;
        break;
      }
    }
    if (!placed) {
      pts.push([x0 + random() * w, y0 + random() * h]);
    }
  }
  return pts;
}

function starPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const rad = ((i * 36 - 90) * Math.PI) / 180;
    const dist = i % 2 === 0 ? r : r * 0.44;
    pts.push(`${round(cx + dist * Math.cos(rad))},${round(cy + dist * Math.sin(rad))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>`;
}

function composeQuantityEstimate(
  seed: string,
  variantKey: string,
): ComposedPuzzleDrawing {
  const random = seededRandom(`numbers:quantity:${variantKey}:${seed}`);
  // Well-separated ladders so visual estimation is fair in 15 seconds
  const ladder = pick(
    [
      [20, 45, 75, 105],
      [25, 50, 80, 110],
      [18, 40, 68, 95],
      [22, 48, 76, 108],
    ] as const,
    random,
  );
  const count = pick(ladder, random);
  const { options, correctOptionId } = asOptions(
    ladder.map(String),
    String(count),
    random,
  );

  if (variantKey === 'star-field') {
    const pts = scatterPoints(count, 160, 110, 880, 455, 32, random);
    const stars = pts.map(([x, y]) => starPath(x, y, 16)).join('');
    const body =
      `<rect x="115" y="70" width="970" height="535" rx="32" fill="${INK}" stroke="${GOLD}" stroke-width="8"/>` +
      stars;
    return {
      familyKey: 'visual-quantity-estimate',
      variantKey,
      variant: `${variantKey}:${count}`,
      prompt: 'كم نجمة ذهبية تظهر في هذه السماء تقريباً؟',
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `العدد الفعلي للنجوم المرسومة في اللوحة هو ${count}.`,
      ),
      altText: 'سماء ليلية مرصعة بنجوم ذهبية متناثرة',
      concept: 'Estimate the count of scattered stars without counting one by one.',
      factualClaim: `There are exactly ${count} stars drawn in the sky frame.`,
      svg: frame(body),
    };
  }

  if (variantKey === 'coin-scatter') {
    const pts = scatterPoints(count, 175, 125, 850, 425, 32, random);
    const coins = pts
      .map(
        ([x, y]) =>
          `<circle cx="${round(x)}" cy="${round(y)}" r="15" fill="${GOLD}" stroke="${INK}" stroke-width="3.5"/>` +
          `<circle cx="${round(x)}" cy="${round(y)}" r="8" fill="none" stroke="${INK}" stroke-width="1.8" opacity="0.5"/>`,
      )
      .join('');
    const body =
      `<rect x="130" y="85" width="940" height="505" rx="36" fill="#2A5D4B" stroke="${INK}" stroke-width="8"/>` +
      coins;
    return {
      familyKey: 'visual-quantity-estimate',
      variantKey,
      variant: `${variantKey}:${count}`,
      prompt: 'كم قطعة نقدية ذهبية مبعثرة على هذه الطاولة تقريباً؟',
      options,
      correctOptionId,
      distractorRationale: sameReason(
        options,
        correctOptionId,
        `العدد الفعلي للقطع النقدية المرسومة هو ${count}.`,
      ),
      altText: 'طاولة خضراء عليها قطع نقدية ذهبية متناثرة',
      concept: 'Estimate the count of scattered coins on a tray.',
      factualClaim: `There are exactly ${count} coins drawn on the tray.`,
      svg: frame(body),
    };
  }

  // marbles-jar
  const pts = scatterPoints(count, 320, 155, 560, 415, 31, random);
  const marbles = pts
    .map(([x, y], i) => {
      const c = NAMED_COLOURS[i % NAMED_COLOURS.length].colour;
      return (
        `<circle cx="${round(x)}" cy="${round(y)}" r="15" fill="${c}" stroke="${INK}" stroke-width="3"/>` +
        `<circle cx="${round(x - 4)}" cy="${round(y - 4)}" r="4" fill="#FFFFFF" opacity="0.65"/>`
      );
    })
    .join('');
  const body =
    // Jar neck
    `<rect x="440" y="75" width="320" height="44" rx="14" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
    // Jar body
    `<rect x="285" y="119" width="630" height="486" rx="44" fill="#FFFFFF" stroke="${INK}" stroke-width="8"/>` +
    marbles;
  return {
    familyKey: 'visual-quantity-estimate',
    variantKey,
    variant: `${variantKey}:${count}`,
    prompt: 'كم كرة ملونة داخل هذا البرطمان تقريباً؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      `العدد الفعلي للكرات المرسومة داخل البرطمان هو ${count}.`,
    ),
    altText: 'برطمان زجاجي مليء بكرات ملونة متناثرة',
    concept: 'Estimate the count of scattered marbles inside a jar.',
    factualClaim: `There are exactly ${count} marbles drawn inside the jar.`,
    svg: frame(body),
  };
}

// ---------------------------------------------------------------------------
// Entrypoint
// ---------------------------------------------------------------------------

export function composeNumbers(
  familyKey: NumbersFamily,
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  switch (familyKey) {
    case 'colour-pattern-position':
      return composeColourPattern(seed, variantKey);
    case 'balance-scale-weight':
      return composeBalanceScale(seed, variantKey);
    case 'proportion-estimate':
      return composeProportion(seed, variantKey);
    case 'time-angle-intuition':
      return composeTimeAngle(seed, variantKey);
    case 'structured-subitizing-count':
      return composeSubitizing(seed, variantKey, place);
    case 'visual-quantity-estimate':
      return composeQuantityEstimate(seed, variantKey);
  }
}

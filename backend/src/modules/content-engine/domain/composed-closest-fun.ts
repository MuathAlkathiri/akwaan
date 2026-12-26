import {
  GOLD,
  H,
  INK,
  RED,
  W,
  frame,
  pick,
  round,
  seededRandom,
} from './composed-kit';
import {
  BLUE,
  DrawPlace,
  GREEN,
  WHITE,
  label,
  nextOf,
  onceEntityId,
  standing,
  thing,
} from './composed-fun-kit';
import { ClosestSlider } from './composed-closest-paths';
import {
  COLOUR_MIX_VARIANTS,
  HOW_FAR_VARIANTS,
  composeColourMix,
  composeHowFar,
} from './composed-closest-everyday';

/**
 * مين أقرب, understood at a glance (owner, 2026-12-25): one picture, one short
 * question, and a number the eye guesses. No sums, no counting, no rules.
 */
export const FUN_CLOSEST_VARIANTS = {
  'stack-height': ['tall-animals', 'tall-plants', 'tall-things'],
  'how-much-left': ['pizza', 'fuel', 'juice', 'chocolate'],
  'hidden-line-exit': ['rising', 'falling', 'wide-wall'],
  'how-many-fill': ['goal', 'food-box', 'animal-box'],
  'how-tilted': ['buildings', 'nature', 'things'],
  'how-far-along': HOW_FAR_VARIANTS,
  'colour-mix': COLOUR_MIX_VARIANTS,
} as const;

export type FunClosestFamily = keyof typeof FUN_CLOSEST_VARIANTS;

export const isFunClosestFamily = (
  familyKey: string | null | undefined,
): familyKey is FunClosestFamily =>
  Object.prototype.hasOwnProperty.call(FUN_CLOSEST_VARIANTS, familyKey ?? '');

export interface FunReading {
  familyKey: FunClosestFamily;
  variantKey: string;
  variant: string;
  /** One question however it is drawn, for the library's memory. */
  itemKey?: string;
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

const whole = (from: number, to: number, random: () => number): number =>
  from + Math.floor(random() * (to - from + 1));

const GROUND = 600;
const ground = `<line x1="80" y1="${GROUND}" x2="1120" y2="${GROUND}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;

// ---------------------------------------------------------------------------
// «كم واحد بطوله؟»
// ---------------------------------------------------------------------------

/** Drawn upright, so that their height is the height a player sees. */
const TALL: Record<string, readonly string[]> = {
  'tall-animals': [
    'giraffe',
    'camel',
    'elephant',
    'dinosaur',
    'flamingo',
    'kangaroo',
  ],
  'tall-plants': ['palm', 'tree', 'cactus', 'sunflower'],
  'tall-things': ['castle', 'house', 'snowman', 'door', 'trophy'],
};
const SMALL = [
  'cat',
  'mouse',
  'duck',
  'frog',
  'chicken',
  'penguin',
  'turtle',
  'apple',
  'burger',
  'egg',
  'strawberry',
  'football',
  'orange',
  'gift',
  'teddy',
] as const;

function composeStack(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const random = seededRandom(`stack-height:${variantKey}:${seed}`);
  const pairs = TALL[variantKey].flatMap((tall) =>
    SMALL.map((small) => ({ tall, small })),
  );
  const { tall, small } = nextOf(pairs, variantKey, seed, place, (pair) =>
    onceEntityId('stack-height', `${pair.tall}:${pair.small}`),
  );
  const value = whole(3, 10, random);
  const height = 540;
  return {
    familyKey: 'stack-height',
    variantKey,
    variant: `${variantKey}:${small}:${tall}:${value}`,
    itemKey: `${tall}:${small}`,
    value,
    prompt: `كم ${oneOf(small)} فوق بعض بطول ${thing(tall).the}؟`,
    slider: { mode: 'numeric-range', min: 1, max: 20, step: 1 },
    altText: `${thing(tall).ar} وجنبها ${thing(small).ar} أصغر منها`,
    concept: 'Guess how many of a small thing, stacked, reach a tall one.',
    strategy: 'Carry the small one up the tall one by eye.',
    domainDescription: 'how many small things stack up to the tall one',
    factualClaim: `"${tall}" is drawn ${value} times as tall as "${small}".`,
    svg: frame(
      ground +
        standing(tall, 720, GROUND - 3, height) +
        standing(small, 260, GROUND - 3, height / value),
    ),
  };
}

// ---------------------------------------------------------------------------
// «كم باقي؟»
// ---------------------------------------------------------------------------

const SHARES = Array.from({ length: 85 }, (_, index) => index + 8).filter(
  (share) => [25, 50, 75].every((plain) => Math.abs(share - plain) > 1),
);

function pizzaSvg(share: number): string {
  const [cx, cy, r] = [600, 337, 275];
  const angle = (share / 100) * 2 * Math.PI;
  const wedge = `M${cx} ${cy}V${cy - r}A${r} ${r} 0 ${share > 50 ? 1 : 0} 1 ${round(cx + r * Math.sin(angle))} ${round(cy - r * Math.cos(angle))}Z`;
  let toppings = '';
  for (let at = 0; at < 26; at += 1) {
    const turn = at * 2.4;
    const far = 40 + at * 8;
    toppings += `<circle cx="${round(cx + far * Math.sin(turn))}" cy="${round(cy - far * Math.cos(turn))}" r="19" fill="${RED}"/>`;
  }
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r + 24}" fill="${WHITE}" stroke="${INK}" stroke-width="6"/>` +
    `<clipPath id="left"><path d="${wedge}"/></clipPath>` +
    `<g clip-path="url(#left)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#C9822F"/><circle cx="${cx}" cy="${cy}" r="${r - 26}" fill="#F4C64E"/>${toppings}</g>`
  );
}

function fuelSvg(share: number): string {
  const [cx, cy] = [600, 520];
  const at = (part: number, r: number) => {
    const angle = Math.PI * (1 - part / 100);
    return `${round(cx + r * Math.cos(angle))} ${round(cy - r * Math.sin(angle))}`;
  };
  return (
    `<path d="M190 ${cy}A410 410 0 0 1 1010 ${cy}Z" fill="${WHITE}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
    `<path d="M${at(1.5, 365)}A365 365 0 0 1 ${at(16, 365)}" fill="none" stroke="${RED}" stroke-width="28"/>` +
    `<path d="M${cx} ${cy}L${at(share, 325)}" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="36" fill="${INK}"/>` +
    label('فاضي', 250, 585, 52) +
    label('فل', 950, 585, 52)
  );
}

function juiceSvg(share: number): string {
  const [left, top, width, height] = [430, 70, 340, 540];
  const level = top + height * (1 - share / 100);
  return (
    `<path d="M${left + 230} ${top + 300}L${left + 300} 18" stroke="${RED}" stroke-width="22" stroke-linecap="round"/>` +
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${WHITE}" opacity="0.7"/>` +
    `<rect x="${left}" y="${round(level)}" width="${width}" height="${round(top + height - level)}" fill="#F08A24"/>` +
    `<path d="M${left} ${top}V${top + height}H${left + width}V${top}" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<line x1="${left}" y1="${top}" x2="${left + width}" y2="${top}" stroke="${INK}" stroke-width="5" stroke-dasharray="16 12"/>`
  );
}

function chocolateSvg(share: number): string {
  const [left, top, width, height] = [120, 190, 960, 290];
  const kept = (width * share) / 100;
  let grooves = '';
  for (let at = 1; at < 8; at += 1)
    grooves += `<line x1="${left + at * 120}" y1="${top}" x2="${left + at * 120}" y2="${top + height}" stroke="#5B3318" stroke-width="9"/>`;
  grooves += `<line x1="${left}" y1="${top + height / 2}" x2="${left + width}" y2="${top + height / 2}" stroke="#5B3318" stroke-width="9"/>`;
  return (
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${WHITE}" stroke="${INK}" stroke-width="6" stroke-dasharray="18 13"/>` +
    `<clipPath id="left"><rect x="${left}" y="${top}" width="${round(kept)}" height="${height}"/></clipPath>` +
    `<g clip-path="url(#left)"><rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#8A4F27"/>${grooves}</g>` +
    `<rect x="${left}" y="${top}" width="${round(kept)}" height="${height}" fill="none" stroke="${INK}" stroke-width="9"/>`
  );
}

const LEFT: Record<
  string,
  { prompt: string; alt: string; draw: (share: number) => string }
> = {
  pizza: {
    prompt: 'كم بالمية باقي من البيتزا؟',
    alt: 'بيتزا مأكول منها',
    draw: pizzaSvg,
  },
  fuel: {
    prompt: 'كم بالمية باقي بنزين؟',
    alt: 'عداد بنزين بين فاضي وفل',
    draw: fuelSvg,
  },
  juice: {
    prompt: 'كم بالمية باقي من العصير؟',
    alt: 'كاسة عصير مشروب منها',
    draw: juiceSvg,
  },
  chocolate: {
    prompt: 'كم بالمية باقي من الشوكولاتة؟',
    alt: 'لوح شوكولاتة مأكول منه',
    draw: chocolateSvg,
  },
};

function composeLeft(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const value = nextOf(SHARES, `left:${variantKey}`, seed, place, (share) =>
    onceEntityId('how-much-left', `${variantKey}:${share}`),
  );
  const { prompt, alt, draw } = LEFT[variantKey];
  return {
    familyKey: 'how-much-left',
    variantKey,
    variant: `${variantKey}:${value}`,
    itemKey: `${variantKey}:${value}`,
    value,
    prompt,
    slider: { mode: 'numeric-range', min: 0, max: 100, step: 1, unit: '%' },
    altText: alt,
    concept: 'Guess what share of a thing everyone knows is left.',
    strategy: 'Compare what is left with the whole outline around it.',
    domainDescription: 'a share of the whole, 0 to 100',
    factualClaim: `${value}% of it is drawn.`,
    svg: frame(`<g data-share="${value}">${draw(value)}</g>`),
  };
}

// ---------------------------------------------------------------------------
// «وين بيطلع الخط؟»
// ---------------------------------------------------------------------------

function composeHiddenLine(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const random = seededRandom(`hidden-line-exit:${variantKey}:${seed}`);
  const [startX, ruler, zero, unit] = [50, 1050, 607, 27];
  const falling =
    variantKey === 'falling' || (variantKey === 'wide-wall' && random() < 0.5);
  const value = nextOf(
    Array.from({ length: 13 }, (_, at) => (falling ? 1 : 7) + at),
    `line:${variantKey}:${falling}`,
    seed,
    place,
  );
  const exit = zero - unit * value;
  // Never a flat line, and never off the page.
  const lift = whole(110, 330, random);
  const startY = Math.max(60, Math.min(615, exit + (falling ? -lift : lift)));
  const y = (x: number) =>
    startY + ((exit - startY) * (x - startX)) / (ruler - startX);
  const wall = variantKey === 'wide-wall' ? whole(280, 300, random) : 350;
  const wallEnd = variantKey === 'wide-wall' ? 960 : whole(780, 900, random);
  const two = (at: number) => Math.round(at * 100) / 100;
  let marks = '';
  for (let at = 0; at <= 20; at += 1) {
    const mark = zero - unit * at;
    const named = at % 5 === 0;
    marks +=
      `<line x1="${ruler}" y1="${mark}" x2="${ruler + (named ? 38 : 22)}" y2="${mark}" stroke="${INK}" stroke-width="${named ? 7 : 4}"/>` +
      (named ? label(at, ruler + 82, mark, 42) : '');
  }
  return {
    familyKey: 'hidden-line-exit',
    variantKey,
    variant: `${variantKey}:${value}:${round(startY)}:${wallEnd}`,
    value,
    prompt: 'وين بيطلع الخط من ورا الجدار؟',
    slider: { mode: 'numeric-range', min: 0, max: 20, step: 1 },
    altText: 'خط يدخل ورا جدار، وبعده مسطرة من 0 إلى 20',
    concept: 'Carry a straight line on behind a wall to where it comes out.',
    strategy: 'Keep the slope of the part in sight and follow it across.',
    domainDescription: 'a mark on the ruler, 0 to 20',
    factualClaim: `The line reaches the ruler at ${value}.`,
    svg: frame(
      `<g data-zero="${zero}" data-unit="${unit}" data-ruler="${ruler}" data-wall="${wall}">` +
        `<line data-line="seen" x1="${startX}" y1="${two(startY)}" x2="${wall + 20}" y2="${two(y(wall + 20))}" stroke="${falling ? BLUE : RED}" stroke-width="14" stroke-linecap="round"/>` +
        `<rect x="${wall}" y="34" width="${wallEnd - wall}" height="607" rx="16" fill="${INK}"/>` +
        label('؟', (wall + wallEnd) / 2, H / 2, 170, GOLD) +
        `<line x1="${ruler}" y1="${zero}" x2="${ruler}" y2="${zero - unit * 20}" stroke="${INK}" stroke-width="7"/>` +
        marks +
        `</g>`,
    ),
  };
}

// ---------------------------------------------------------------------------
// «كم واحد يعبّيه؟»
// ---------------------------------------------------------------------------

/** Drawings about as wide as they are tall: one fills its square. */
const FILLERS: Record<string, readonly string[]> = {
  goal: ['football', 'basketball', 'volleyball'],
  'food-box': ['apple', 'lemon', 'watermelon', 'peach', 'cookie', 'orange'],
  'animal-box': ['frog', 'bear', 'panda', 'koala', 'fox', 'owl', 'penguin'],
};
const SIZES = [4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap((cols) =>
  [3, 4, 5, 6, 7, 8]
    .map((rows) => ({ cols, rows }))
    .filter(
      ({ rows }) =>
        cols >= rows &&
        cols <= rows * 2.4 &&
        Math.min(860 / cols, 560 / rows) >= 80,
    ),
);
/** Said the way a player says one of them. */
const ONE: Record<string, string> = {
  watermelon: 'بطيخة',
  football: 'كورة',
  basketball: 'كورة سلة',
  volleyball: 'كورة طايرة',
};
const oneOf = (key: string): string => ONE[key] ?? thing(key).ar;

function composeFill(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const goal = variantKey === 'goal';
  const { one, cols, rows } = nextOf(
    FILLERS[variantKey].flatMap((key) =>
      SIZES.map((size) => ({ one: key, ...size })),
    ),
    `fill:${variantKey}`,
    seed,
    place,
    (item) =>
      onceEntityId('how-many-fill', `${item.one}:${item.cols}x${item.rows}`),
  );
  const value = cols * rows;
  const side = Math.floor(Math.min(860 / cols, 560 / rows, 120));
  const [width, height] = [cols * side, rows * side];
  const left = 270 + (890 - width) / 2;
  const top = (H - height) / 2;
  let net = '';
  if (goal) {
    for (let x = left + side / 3; x < left + width - 1; x += side / 3)
      net += `<line x1="${round(x)}" y1="${top}" x2="${round(x)}" y2="${top + height}" stroke="#D5CFC1" stroke-width="3"/>`;
    for (let y = top + side / 3; y < top + height - 1; y += side / 3)
      net += `<line x1="${left}" y1="${round(y)}" x2="${left + width}" y2="${round(y)}" stroke="#D5CFC1" stroke-width="3"/>`;
  }
  const { box } = thing(one);
  // Its longer side is the square's side.
  const tall = (side * box[3]) / Math.max(box[2], box[3]);
  const name = oneOf(one);
  return {
    familyKey: 'how-many-fill',
    variantKey,
    variant: `${variantKey}:${one}:${cols}x${rows}`,
    itemKey: `${one}:${cols}x${rows}`,
    value,
    prompt: goal
      ? `كم ${name} تعبّي المرمى؟`
      : `كم ${name} ${name.endsWith('ة') ? 'تعبّي' : 'يعبّي'} الصندوق؟`,
    slider: { mode: 'numeric-range', min: 1, max: 100, step: 1 },
    altText: goal ? 'مرمى فاضي وجنبه كورة' : `صندوق فاضي وجنبه ${name}`,
    concept: 'Guess how many of one thing fill an empty space.',
    strategy: 'Guess how many fit along the bottom, then how many rows.',
    domainDescription: 'how many fill it, side by side in rows',
    factualClaim: `${cols} across and ${rows} up: ${value}.`,
    svg: frame(
      `<rect data-one="${side}" data-width="${width}" data-tall="${height}" x="${left}" y="${top}" width="${width}" height="${height}" fill="${WHITE}"/>` +
        net +
        (goal
          ? `<path d="M${left - 9} ${top + height}V${top - 9}H${left + width + 9}V${top + height}" fill="none" stroke="${INK}" stroke-width="18" stroke-linejoin="round"/>` +
            `<line x1="60" y1="${top + height + 4}" x2="1160" y2="${top + height + 4}" stroke="${GREEN}" stroke-width="10" stroke-linecap="round"/>`
          : `<rect x="${left - 6}" y="${top - 6}" width="${width + 12}" height="${height + 12}" fill="none" stroke="#8A5A2B" stroke-width="12"/>`) +
        standing(one, 160, top + height, tall),
    ),
  };
}

// ---------------------------------------------------------------------------
// «كم مايل؟»
// ---------------------------------------------------------------------------

/** `she`: the adjective agrees with the noun. */
const LEANERS: Record<string, ReadonlyArray<{ key: string; she?: boolean }>> = {
  buildings: [{ key: 'house' }, { key: 'castle', she: true }, { key: 'door' }],
  nature: [
    { key: 'palm', she: true },
    { key: 'tree', she: true },
    { key: 'snowman' },
    { key: 'cactus' },
  ],
  things: [
    { key: 'trophy' },
    { key: 'chair' },
    { key: 'extinguisher', she: true },
    { key: 'penguin' },
  ],
};

function composeTilt(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const random = seededRandom(`how-tilted:${variantKey}:${seed}`);
  const { key, she } = nextOf(
    LEANERS[variantKey],
    `tilt:${variantKey}`,
    seed,
    place,
  );
  const value = whole(6, 42, random);
  const turn = value * pick([1, -1], random);
  return {
    familyKey: 'how-tilted',
    variantKey,
    variant: `${variantKey}:${key}:${turn}`,
    value,
    prompt: `كم درجة ${thing(key).the} ${she ? 'مايلة' : 'مايل'}؟`,
    slider: { mode: 'numeric-range', min: 0, max: 45, step: 1, unit: 'درجة' },
    altText: `${thing(key).ar} مايل على الأرض`,
    concept: 'Guess how far a thing that should stand straight is leaning.',
    strategy: 'Upright is 0 and halfway to the ground is 45.',
    domainDescription: 'degrees away from upright, 0 to 45',
    factualClaim: `"${key}" is drawn turned ${value} degrees.`,
    svg: frame(
      `<line x1="600" y1="70" x2="600" y2="560" stroke="${INK}" stroke-width="5" stroke-dasharray="16 14" opacity="0.45"/>` +
        `<g transform="rotate(${turn} 600 560)">${standing(key, 600, 575, 460)}</g>` +
        // Set into the ground, so no corner of it hangs in the air.
        `<rect x="0" y="560" width="${W}" height="115" fill="#D9C79B"/>` +
        `<line x1="0" y1="560" x2="${W}" y2="560" stroke="${INK}" stroke-width="7"/>`,
    ),
  };
}

export function composeFunClosest(
  familyKey: FunClosestFamily,
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  switch (familyKey) {
    case 'stack-height':
      return composeStack(seed, variantKey, place);
    case 'how-much-left':
      return composeLeft(seed, variantKey, place);
    case 'hidden-line-exit':
      return composeHiddenLine(seed, variantKey, place);
    case 'how-many-fill':
      return composeFill(seed, variantKey, place);
    case 'how-far-along':
      return composeHowFar(seed, variantKey, place);
    case 'colour-mix':
      return composeColourMix(seed, variantKey, place);
    default:
      return composeTilt(seed, variantKey, place);
  }
}

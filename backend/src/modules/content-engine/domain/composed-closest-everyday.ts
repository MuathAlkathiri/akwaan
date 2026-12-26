import { H, INK, RED, frame, round } from './composed-kit';
import {
  BLUE,
  DrawPlace,
  GREEN,
  WHITE,
  drawn,
  label,
  nextOf,
  onceEntityId,
} from './composed-fun-kit';
import type { FunReading } from './composed-closest-fun';

/**
 * Two مين أقرب families the owner added on 2026-12-26: how far along a thing
 * everyone sees daily has come, and the colour two paints make.
 */
export const HOW_FAR_VARIANTS = [
  'film',
  'download',
  'voice-note',
  'road',
  'palm-climb',
] as const;
export const COLOUR_MIX_VARIANTS = ['two-paints'] as const;

// ---------------------------------------------------------------------------
// «كم بالمية وصل؟»
// ---------------------------------------------------------------------------

/** Every share but the ends, and the plain ones a glance names. */
const SHARES = Array.from({ length: 87 }, (_, index) => index + 7).filter(
  (share) => [25, 50, 75].every((plain) => Math.abs(share - plain) > 1),
);

const bar = (
  x: number,
  y: number,
  width: number,
  height: number,
  share: number,
  fill: string,
): string => {
  const done = round((width * share) / 100);
  return (
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#CFC9BB"/>` +
    `<rect data-done="${done}" data-whole="${width}" x="${x}" y="${y}" width="${done}" height="${height}" fill="${fill}"/>`
  );
};

function filmSvg(share: number): string {
  const at = 120 + (960 * share) / 100;
  return (
    `<rect x="70" y="40" width="1060" height="595" rx="34" fill="${INK}"/>` +
    `<circle cx="600" cy="280" r="104" fill="${WHITE}" opacity="0.16"/>` +
    `<path d="M566 218L666 280L566 342Z" fill="${WHITE}"/>` +
    bar(120, 520, 960, 24, share, RED) +
    `<circle cx="${round(at)}" cy="532" r="27" fill="${RED}" stroke="${WHITE}" stroke-width="6"/>`
  );
}

function downloadSvg(share: number): string {
  return (
    `<path d="M600 70V270M510 190L600 280L690 190M440 250V340H760V250" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>` +
    bar(120, 440, 960, 100, share, GREEN) +
    `<rect x="120" y="440" width="960" height="100" fill="none" stroke="${INK}" stroke-width="10"/>`
  );
}

/** Heights of the message's bars: a voice, not a pattern that can be read. */
const VOICE = [
  3, 5, 9, 6, 4, 8, 10, 7, 3, 4, 6, 9, 10, 8, 5, 3, 2, 4, 7, 9, 6, 8, 10, 5, 3,
  6, 8, 4, 5, 9, 7, 3,
];

function voiceSvg(share: number): string {
  const [left, width] = [290, 790];
  const step = width / VOICE.length;
  const done = left + (width * share) / 100;
  const waves = VOICE.map(
    (tall, at) =>
      `<rect x="${round(left + at * step + 5)}" y="${337 - tall * 11}" width="${round(step - 10)}" height="${tall * 22}" rx="7"/>`,
  ).join('');
  return (
    `<rect x="70" y="170" width="1060" height="335" rx="60" fill="${WHITE}" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M140 262L240 337L140 412Z" fill="${INK}"/>` +
    `<g fill="#CFC9BB">${waves}</g>` +
    `<clipPath id="heard"><rect x="${left}" y="180" width="${round(done - left)}" height="315"/></clipPath>` +
    `<g clip-path="url(#heard)" fill="${BLUE}">${waves}</g>` +
    `<circle data-done="${round(done - left)}" data-whole="${width}" cx="${round(done)}" cy="337" r="22" fill="${BLUE}" stroke="${INK}" stroke-width="5"/>`
  );
}

/** The road bends, so its share is measured along it and not across. */
export const roadPoints = (): Array<readonly [number, number]> =>
  Array.from({ length: 401 }, (_, at) => {
    const part = at / 400;
    return [
      1010 - 820 * part,
      330 + 170 * Math.sin(part * Math.PI * 3),
    ] as const;
  });

export function alongRoad(share: number): readonly [number, number] {
  const points = roadPoints();
  const far = [0];
  for (let at = 1; at < points.length; at += 1)
    far.push(
      far[at - 1] +
        Math.hypot(
          points[at][0] - points[at - 1][0],
          points[at][1] - points[at - 1][1],
        ),
    );
  const goal = (far[far.length - 1] * share) / 100;
  return points[far.findIndex((length) => length >= goal)];
}

function roadSvg(share: number): string {
  const path = roadPoints()
    .map(([x, y], at) => `${at ? 'L' : 'M'}${round(x)} ${round(y)}`)
    .join('');
  const [x, y] = alongRoad(share);
  return (
    `<path d="${path}" fill="none" stroke="#6B6558" stroke-width="58" stroke-linecap="round"/>` +
    `<path d="${path}" fill="none" stroke="${WHITE}" stroke-width="6" stroke-dasharray="26 22"/>` +
    drawn('house', 1105, 330, 120) +
    drawn('tent', 95, 330, 120) +
    `<g data-at="${round(x)} ${round(y)}">${drawn('car', x, y - 14, 112)}</g>`
  );
}

function palmSvg(share: number): string {
  const [bottom, top] = [600, 215];
  const at = bottom - ((bottom - top) * share) / 100;
  return (
    `<path d="M575 ${bottom}Q592 400 580 ${top}H620Q632 400 640 ${bottom}Z" fill="#A9743F" stroke="${INK}" stroke-width="6"/>` +
    [-1, 1]
      .map(
        (side) =>
          `<path d="M600 ${top}Q${600 + side * 130} 70 ${600 + side * 290} 190Q${600 + side * 150} 130 600 ${top}ZM600 ${top}Q${600 + side * 60} 30 ${600 + side * 190} 60Q${600 + side * 90} 90 600 ${top}Z" fill="${GREEN}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
      )
      .join('') +
    `<line x1="200" y1="${bottom}" x2="1000" y2="${bottom}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>` +
    `<g data-climbed="${round(bottom - at)}" data-whole="${bottom - top}">` +
    `<line x1="650" y1="${round(at)}" x2="760" y2="${round(at)}" stroke="${RED}" stroke-width="9" stroke-linecap="round"/>` +
    drawn('monkey', 830, at, 120) +
    `</g>`
  );
}

const FAR: Record<
  (typeof HOW_FAR_VARIANTS)[number],
  { prompt: string; alt: string; draw: (share: number) => string }
> = {
  film: {
    prompt: 'كم بالمية شفنا من الفيلم؟',
    alt: 'شاشة فيلم وتحتها شريط التشغيل',
    draw: filmSvg,
  },
  download: {
    prompt: 'كم بالمية وصل التحميل؟',
    alt: 'شريط تحميل بدون رقم',
    draw: downloadSvg,
  },
  'voice-note': {
    prompt: 'كم بالمية سمعنا من الرسالة الصوتية؟',
    alt: 'رسالة صوتية انسمع جزء منها',
    draw: voiceSvg,
  },
  road: {
    prompt: 'كم بالمية مشت السيارة من البيت للخيمة؟',
    alt: 'سيارة على طريق متعرج بين بيت وخيمة',
    draw: roadSvg,
  },
  'palm-climb': {
    prompt: 'كم بالمية طلع القرد من جذع النخلة؟',
    alt: 'قرد يتسلق نخلة',
    draw: palmSvg,
  },
};

export function composeHowFar(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const value = nextOf(SHARES, `far:${variantKey}`, seed, place, (share) =>
    onceEntityId('how-far-along', `${variantKey}:${share}`),
  );
  const { prompt, alt, draw } = FAR[variantKey as keyof typeof FAR];
  return {
    familyKey: 'how-far-along',
    variantKey,
    variant: `${variantKey}:${value}`,
    itemKey: `${variantKey}:${value}`,
    value,
    prompt,
    slider: { mode: 'numeric-range', min: 0, max: 100, step: 1, unit: '%' },
    altText: alt,
    concept: 'Guess how much of a familiar journey is behind.',
    strategy: 'Compare the part that is done with the whole way.',
    domainDescription: 'a share of the whole way, 0 to 100',
    factualClaim: `${value}% of the way is done.`,
    svg: frame(`<g data-share="${value}">${draw(value)}</g>`),
  };
}

// ---------------------------------------------------------------------------
// «وش يطلع لو خلطنا أحمر وأصفر؟»
// ---------------------------------------------------------------------------

const PAINTS = {
  red: { name: 'أحمر', fill: '#E02B20' },
  orange: { name: 'برتقالي', fill: '#F28A1C' },
  yellow: { name: 'أصفر', fill: '#FFD91A' },
  green: { name: 'أخضر', fill: '#27A844' },
  blue: { name: 'أزرق', fill: '#1F62E0' },
  purple: { name: 'بنفسجي', fill: '#7D2BC9' },
} as const;
type Paint = keyof typeof PAINTS;

/**
 * The painter's wheel: two primaries make the colour between them, and so do
 * a primary and the mixed colour beside it. The number is the result's place
 * on the slider's wheel. White and black are left out: they change how light
 * a colour is, which the slider does not hold.
 */
export const MIXES: ReadonlyArray<
  readonly [first: Paint, second: Paint, hue: number, made: string]
> = [
  ['red', 'yellow', 30, 'orange'],
  ['yellow', 'blue', 125, 'green'],
  ['red', 'blue', 280, 'purple'],
  ['red', 'orange', 15, 'red-orange'],
  ['yellow', 'orange', 45, 'yellow-orange'],
  ['yellow', 'green', 80, 'yellow-green'],
  ['blue', 'green', 180, 'blue-green'],
  ['blue', 'purple', 252, 'blue-violet'],
  ['red', 'purple', 325, 'red-violet'],
];

const blob = (cx: number, fill: string): string =>
  `<path d="M${cx - 150} 340Q${cx - 170} 210 ${cx - 40} 200Q${cx + 60} 130 ${cx + 130} 230Q${cx + 200} 330 ${cx + 120} 430Q${cx + 20} 500 ${cx - 70} 455Q${cx - 150} 440 ${cx - 150} 340Z" fill="${fill}" stroke="${INK}" stroke-width="8"/>`;

export function composeColourMix(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): FunReading {
  const [first, second, hue, made] = nextOf(
    MIXES,
    'colour-mix',
    seed,
    place,
    ([one, other]) => onceEntityId('colour-mix', `${one}+${other}`),
  );
  const [one, other] = [PAINTS[first], PAINTS[second]];
  return {
    familyKey: 'colour-mix',
    variantKey,
    variant: `${variantKey}:${first}+${second}`,
    itemKey: `${first}+${second}`,
    value: hue,
    prompt: `وش يطلع لو خلطنا ${one.name} و${other.name}؟`,
    slider: { mode: 'colour-hue', min: 0, max: 360, step: 1, revealSeconds: 3 },
    altText: `بقعة لون ${one.name} وبقعة لون ${other.name} وعلامة استفهام`,
    concept: 'Know the colour two paints make and find it on the wheel.',
    strategy: 'The result sits between the two colours on the wheel.',
    domainDescription: 'a hue on the colour wheel, 0 to 360',
    factualClaim: `On the painter's wheel ${first} and ${second} make ${made} (hue ${hue}).`,
    svg: frame(
      blob(1015, one.fill) +
        label('+', 807, H / 2, 110) +
        blob(600, other.fill) +
        label('=', 370, H / 2, 110) +
        `<circle cx="180" cy="${H / 2}" r="125" fill="${WHITE}" stroke="${INK}" stroke-width="8" stroke-dasharray="26 18"/>` +
        label('؟', 180, H / 2, 150),
    ),
  };
}

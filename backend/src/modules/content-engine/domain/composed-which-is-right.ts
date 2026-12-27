import {
  ComposedPuzzleDrawing,
  GOLD,
  INK,
  LETTERS,
  RED,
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
  GREEN,
  WHITE,
  card,
  label,
  nextOf,
  onceEntityId,
} from './composed-fun-kit';

/**
 * «أي واحد الصح؟» (owner, 2026-12-26): a thing seen every day, drawn right
 * once and wrong three times. Everything is drawn around (0, 0) and fits a
 * card 230 wide and 340 tall.
 */
export const WHICH_IS_RIGHT_VARIANTS = ['street-and-home', 'screens'] as const;

interface Everyday {
  key: string;
  prompt: string;
  alt: string;
  /** What is right about the right one, for the reviewer. */
  fact: string;
  /** The right drawing first, then the three wrong ones. */
  draw: readonly [string, string, string, string];
}

const YELLOW = '#F6C21C';
const line = (d: string, stroke: string, width: number) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const lights = (colours: readonly string[]): string =>
  `<rect x="-62" y="-160" width="124" height="320" rx="30" fill="${INK}"/>` +
  colours
    .map(
      (colour, at) =>
        `<circle cx="0" cy="${-98 + at * 98}" r="40" fill="${colour}"/>`,
    )
    .join('');

const pad = (rows: readonly string[]): string =>
  `<rect x="-105" y="-140" width="210" height="280" rx="24" fill="${INK}"/>` +
  rows
    .flatMap((row, y) =>
      [...row].map((digit, x) => {
        const [cx, cy] = [-65 + x * 65, -100 + y * 67];
        return digit === ' '
          ? ''
          : `<circle cx="${cx}" cy="${cy}" r="28" fill="${WHITE}"/>` +
              label(digit, cx, cy, 40);
      }),
    )
    .join('');

const RAINBOW = [RED, '#F08A24', YELLOW, GREEN, BLUE, '#7D2BC9'];
const rainbow = (colours: readonly string[]): string =>
  colours
    .map((colour, at) => {
      const r = 104 - at * 13;
      return `<path d="M${-r} 60A${r} ${r} 0 0 1 ${r} 60" fill="none" stroke="${colour}" stroke-width="13.5"/>`;
    })
    .join('');

/** A wall socket's holes, as [x, y, width, height]. */
const socket = (
  holes: ReadonlyArray<readonly [number, number, number, number]>,
): string =>
  `<rect x="-100" y="-100" width="200" height="200" rx="22" fill="${WHITE}" stroke="${INK}" stroke-width="7"/>` +
  holes
    .map(
      ([x, y, width, height]) =>
        `<rect x="${x - width / 2}" y="${y - height / 2}" width="${width}" height="${height}" rx="4" fill="${INK}"/>`,
    )
    .join('');

const clock = (numbers: readonly number[]): string =>
  `<circle r="106" fill="${WHITE}" stroke="${INK}" stroke-width="8"/>` +
  numbers
    .map((value, at) => {
      const angle = ((at + 1) * Math.PI) / 6;
      return label(
        value,
        round(82 * Math.sin(angle)),
        round(-82 * Math.cos(angle)),
        27,
      );
    })
    .join('') +
  line('M0 0V-52M0 0L34 20', INK, 8);
const HOURS = Array.from({ length: 12 }, (_, at) => at + 1);
/** The numbers walked around the dial, `from` at the first place. */
const turned = (by: number) => HOURS.map((_, at) => ((at + by + 12) % 12) + 1);

const sign = (points: number, turn: number): string => {
  const corners = Array.from({ length: points }, (_, at) => {
    const angle = ((at * 360) / points + turn) * (Math.PI / 180);
    return `${round(106 * Math.sin(angle))} ${round(-106 * Math.cos(angle))}`;
  });
  return (
    `<path d="M${corners.join('L')}Z" fill="${RED}" stroke="${WHITE}" stroke-width="7" stroke-linejoin="round"/>` +
    label('قف', 0, points === 3 ? 18 : -4, points === 3 ? 50 : 66, WHITE)
  );
};

const noEntry = (inner: string, fill = RED): string =>
  `<circle r="104" fill="${fill}" stroke="${WHITE}" stroke-width="6"/>${inner}`;

const parking = (letter: string, fill: string): string =>
  `<rect x="-95" y="-95" width="190" height="190" rx="22" fill="${fill}"/>` +
  label(letter, 0, -4, 140, WHITE);

const play = (d: string): string =>
  `<circle r="104" fill="${INK}"/><path d="${d}" fill="${WHITE}"/>`;

const wifi = (turn: number): string =>
  `<g transform="rotate(${turn})">` +
  [38, 74, 110]
    .map((r) => {
      const at = round(r * Math.SQRT1_2);
      return line(
        `M${-at} ${58 - at}A${r} ${r} 0 0 1 ${at} ${58 - at}`,
        INK,
        17,
      );
    })
    .join('') +
  `<circle cy="58" r="15" fill="${INK}"/></g>`;

const rings = (colours: readonly string[]): string =>
  (
    [
      [-68, -22],
      [0, -22],
      [68, -22],
      [-34, 16],
      [34, 16],
    ] as const
  )
    .map(
      ([x, y], at) =>
        `<circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${colours[at]}" stroke-width="8"/>`,
    )
    .join('');

const keys = (letters: string): string =>
  [...letters]
    .map((letter, at) => {
      const [x, y] = [-68 + (at % 3) * 68, -36 + Math.floor(at / 3) * 72];
      return (
        `<rect x="${x - 30}" y="${y - 32}" width="60" height="64" rx="10" fill="${WHITE}" stroke="${INK}" stroke-width="5"/>` +
        label(letter, x, y - 2, 38)
      );
    })
    .join('');

const signal = (bars: readonly number[]): string =>
  bars
    .map(
      (tall, at) =>
        `<rect x="${-94 + at * 50}" y="${70 - tall * 36}" width="38" height="${tall * 36}" rx="7" fill="${INK}"/>`,
    )
    .join('');

export const EVERYDAY: Record<
  (typeof WHICH_IS_RIGHT_VARIANTS)[number],
  readonly Everyday[]
> = {
  'street-and-home': [
    {
      key: 'traffic-light',
      prompt: 'أي إشارة مرور ترتيبها صح؟',
      alt: 'أربع إشارات مرور بترتيب ألوان مختلف',
      fact: 'Red is on top, yellow in the middle, green at the bottom.',
      draw: [
        lights([RED, YELLOW, GREEN]),
        lights([GREEN, YELLOW, RED]),
        lights([RED, GREEN, YELLOW]),
        lights([YELLOW, RED, GREEN]),
      ],
    },
    {
      key: 'rainbow',
      prompt: 'أي قوس قزح ألوانه صح؟',
      alt: 'أربعة أقواس قزح بترتيب ألوان مختلف',
      fact: 'Red is the outer band and violet the inner one.',
      draw: [
        rainbow(RAINBOW),
        rainbow([...RAINBOW].reverse()),
        rainbow([RAINBOW[2], ...RAINBOW.slice(0, 2), ...RAINBOW.slice(3)]),
        rainbow([...RAINBOW.slice(3), ...RAINBOW.slice(0, 3)]),
      ],
    },
    {
      key: 'socket',
      prompt: 'أي فيش كهرباء فتحاته صح؟',
      alt: 'أربعة أفياش جدار بفتحات مختلفة',
      fact: 'The type G socket: one upright hole on top, two flat ones below.',
      draw: [
        socket([
          [0, -45, 20, 46],
          [-48, 36, 42, 20],
          [48, 36, 42, 20],
        ]),
        socket([
          [0, 45, 20, 46],
          [-48, -36, 42, 20],
          [48, -36, 42, 20],
        ]),
        socket([
          [0, -45, 46, 20],
          [-48, 36, 20, 42],
          [48, 36, 20, 42],
        ]),
        socket([
          [-48, 0, 42, 20],
          [0, 0, 20, 46],
          [48, 0, 42, 20],
        ]),
      ],
    },
    {
      key: 'clock',
      prompt: 'أي ساعة أرقامها صح؟',
      alt: 'أربع ساعات بترتيب أرقام مختلف',
      fact: 'Twelve is on top and the numbers run clockwise.',
      draw: [
        clock(HOURS),
        clock([...HOURS.slice(0, 11).reverse(), 12]),
        clock(turned(1)),
        clock(turned(6)),
      ],
    },
    {
      key: 'stop-sign',
      prompt: 'أي لوحة «قف» شكلها صح؟',
      alt: 'أربع لوحات قف بأشكال مختلفة',
      fact: 'The stop sign has eight sides.',
      draw: [sign(8, 22.5), sign(3, 0), sign(4, 45), sign(5, 0)],
    },
    {
      key: 'no-entry',
      prompt: 'أي لوحة ممنوع الدخول صح؟',
      alt: 'أربع لوحات مرور دائرية',
      fact: 'No entry is a white level bar on a red disc.',
      draw: [
        noEntry(
          `<rect x="-70" y="-19" width="140" height="38" fill="${WHITE}"/>`,
        ),
        noEntry(
          `<rect x="-19" y="-70" width="38" height="140" fill="${WHITE}"/>`,
        ),
        noEntry(
          `<rect x="-70" y="-19" width="140" height="38" fill="${WHITE}"/>`,
          BLUE,
        ),
        noEntry(
          `<rect x="-70" y="-19" width="140" height="38" fill="${RED}"/>`,
          WHITE,
        ) + `<circle r="104" fill="none" stroke="${RED}" stroke-width="16"/>`,
      ],
    },
    {
      key: 'parking',
      prompt: 'أي لوحة مواقف سيارات صح؟',
      alt: 'أربع لوحات عليها حرف',
      fact: 'Parking is a white P on a blue square.',
      draw: [
        parking('P', BLUE),
        parking('P', RED),
        parking('B', BLUE),
        parking('P', GOLD),
      ],
    },
  ],
  screens: [
    {
      key: 'phone-pad',
      prompt: 'أي لوحة أرقام جوال صح؟',
      alt: 'أربع لوحات أرقام بترتيب مختلف',
      fact: 'A phone has 1 2 3 on top and 0 at the bottom.',
      draw: [
        pad(['123', '456', '789', ' 0 ']),
        pad(['789', '456', '123', ' 0 ']),
        pad(['321', '654', '987', ' 0 ']),
        pad([' 0 ', '123', '456', '789']),
      ],
    },
    {
      key: 'calculator',
      prompt: 'أي آلة حاسبة ترتيب أرقامها صح؟',
      alt: 'أربع لوحات أرقام بترتيب مختلف',
      fact: 'A calculator has 7 8 9 on top, unlike a phone.',
      draw: [
        pad(['789', '456', '123', ' 0 ']),
        pad(['123', '456', '789', ' 0 ']),
        pad(['987', '654', '321', ' 0 ']),
        pad(['147', '258', '369', ' 0 ']),
      ],
    },
    {
      key: 'play-button',
      prompt: 'أي زر تشغيل صح؟',
      alt: 'أربعة أزرار فيها مثلث باتجاه مختلف',
      fact: 'The play triangle points right.',
      draw: [
        play('M-32 -54L62 0L-32 54Z'),
        play('M32 -54L-62 0L32 54Z'),
        play('M-54 32L0 -62L54 32Z'),
        play('M-54 -32L0 62L54 -32Z'),
      ],
    },
    {
      key: 'wifi',
      prompt: 'أي علامة واي فاي صح؟',
      alt: 'أربع علامات واي فاي باتجاهات مختلفة',
      fact: 'The arcs open upwards from a dot at the bottom.',
      draw: [wifi(0), wifi(180), wifi(90), wifi(-90)],
    },
    {
      key: 'olympic-rings',
      prompt: 'أي حلقات أولمبية ألوانها صح؟',
      alt: 'أربع مجموعات من خمس حلقات ملونة',
      fact: 'Blue, black and red on top; yellow and green below.',
      draw: [
        rings([BLUE, INK, RED, YELLOW, GREEN]),
        rings([RED, INK, BLUE, YELLOW, GREEN]),
        rings([BLUE, YELLOW, RED, INK, GREEN]),
        rings([GREEN, INK, RED, YELLOW, BLUE]),
      ],
    },
    {
      key: 'keyboard',
      prompt: 'أي كيبورد إنجليزي ترتيبه صح؟',
      alt: 'أربع مجموعات من ستة حروف إنجليزية',
      fact: 'The top row of an English keyboard starts Q W E R T Y.',
      draw: [keys('QWERTY'), keys('QWETRY'), keys('QEWRTY'), keys('WQERTY')],
    },
    {
      key: 'phone-signal',
      prompt: 'أي علامة إرسال جوال صح؟',
      alt: 'أربع مجموعات أعمدة بأطوال مختلفة',
      fact: 'The bars grow from left to right.',
      draw: [
        signal([1, 2, 3, 4]),
        signal([4, 3, 2, 1]),
        signal([1, 3, 2, 4]),
        signal([4, 1, 1, 4]),
      ],
    },
  ],
};

export function composeWhichIsRight(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`which-is-right:${variantKey}:${seed}`);
  const item = nextOf(
    EVERYDAY[variantKey as keyof typeof EVERYDAY],
    `right:${variantKey}`,
    seed,
    place,
    (one) => onceEntityId('which-is-right', one.key),
  );
  const order = shuffled([0, 1, 2, 3], random);
  const options = LETTERS.map((letter, at) => ({
    id: ['a', 'b', 'c', 'd'][at],
    label: letter,
  }));
  const correctOptionId = options[order.indexOf(0)].id;
  const width = 262;
  return {
    familyKey: 'which-is-right',
    variantKey,
    variant: `${variantKey}:${item.key}:${order.join('')}`,
    itemKey: item.key,
    prompt: item.prompt,
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'رسمتها غير عن الموجود في الحقيقة.',
    ),
    altText: item.alt,
    concept: 'Pick the one drawing of an everyday thing that is right.',
    factualClaim: item.fact,
    svg: frame(
      order
        .map((which, at) => {
          // The first card is on the right, where reading starts.
          const cx = 600 + (1.5 - at) * (width + 20);
          return (
            card(cx - width / 2, 70, width, 535, '#E9E2D2') +
            `<g data-right="${which === 0}" transform="translate(${cx} 280)">${item.draw[which]}</g>` +
            letterBadge(LETTERS[at], cx, 545, 36)
          );
        })
        .join(''),
    ),
  };
}

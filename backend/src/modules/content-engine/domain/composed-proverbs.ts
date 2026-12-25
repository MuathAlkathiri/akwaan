import {
  ComposedPuzzleDrawing,
  GOLD,
  INK,
  RED,
  frame,
  round,
} from './composed-kit';
import {
  DrawPlace,
  WHITE,
  drawn,
  label,
  nextOf,
  onceEntityId,
  standing,
} from './composed-fun-kit';

/**
 * «وش المثل؟»: a proverb told in drawings, for إكس أو alone. It is typed with
 * no choices, so each carries the words that must be in the answer; the small
 * words between them are nobody's business (owner, 2026-12-25).
 */
export const PROVERB_VARIANTS = ['animals', 'things'] as const;

export interface Proverb {
  key: string;
  /** As people say it. The first is the one the reveal shows. */
  said: readonly string[];
  /** Each must be typed, in any order; other forms of it after a bar. */
  keyWords: readonly string[];
  /** What the drawing says, for the reviewer. */
  shows: string;
  draw: () => string;
}

// ── The few things the library has no drawing of ──────────────────────────

const SKIN = '#F2C49B';
const STRAW = '#E0B04A';
const WATER = '#4FA3E3';
const line = (d: string, width = 9, colour: string = INK, fill = 'none') =>
  `<path d="${d}" fill="${fill}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x: number, y: number, body: string, turn = 0, scale = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${body}</g>`;

/** Seen from the other side. */
const mirrored = (cx: number, body: string) =>
  `<g transform="translate(${2 * cx} 0) scale(-1 1)">${body}</g>`;

const cross = (cx: number, cy: number, r: number) =>
  line(
    `M ${cx - r} ${cy - r} L ${cx + r} ${cy + r} M ${cx + r} ${cy - r} L ${cx - r} ${cy + r}`,
    24,
    RED,
  );

/** What somebody has in mind: a cloud, and two bubbles towards them. */
const thought = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  toX: number,
  toY: number,
  body: string,
) => {
  const dx = toX - cx;
  const dy = toY - cy;
  const edge = 1 / Math.hypot(dx / rx, dy / ry);
  const on = (share: number) => {
    const t = edge + (1 - edge) * share;
    return [round(cx + dx * t), round(cy + dy * t)];
  };
  const [ax, ay] = on(0.3);
  const [bx, by] = on(0.72);
  return (
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${WHITE}" stroke="${INK}" stroke-width="7"/>` +
    `<circle cx="${ax}" cy="${ay}" r="22" fill="${WHITE}" stroke="${INK}" stroke-width="7"/>` +
    `<circle cx="${bx}" cy="${by}" r="13" fill="${WHITE}" stroke="${INK}" stroke-width="7"/>` +
    body
  );
};

const wind = (x: number, y: number, scale = 1) =>
  at(
    x,
    y,
    line(
      'M 0 0 H 190 C 250 0 250 -76 196 -76 C 162 -76 158 -36 186 -32 M -30 48 H 250 C 316 48 312 128 254 122 C 226 118 226 88 250 86 M 20 96 H 150',
      14,
      '#7FA9C9',
    ),
    0,
    scale,
  );

const sparkle = (x: number, y: number, r: number) =>
  `<path d="M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z" fill="${GOLD}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;

const rays = (cx: number, cy: number, from: number, to: number, colour = RED) =>
  [-60, -30, 0, 30, 60]
    .map((degrees) => {
      const a = ((degrees - 90) * Math.PI) / 180;
      return line(
        `M ${round(cx + Math.cos(a) * from)} ${round(cy + Math.sin(a) * from)} L ${round(cx + Math.cos(a) * to)} ${round(cy + Math.sin(a) * to)}`,
        12,
        colour,
      );
    })
    .join('');

/** A round face, its features given. */
const face = (cx: number, cy: number, r: number, features: string) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>` +
  `<circle cx="${cx - r * 0.36}" cy="${cy - r * 0.18}" r="${round(r * 0.1)}" fill="${INK}"/><circle cx="${cx + r * 0.36}" cy="${cy - r * 0.18}" r="${round(r * 0.1)}" fill="${INK}"/>` +
  features;

/** An open hand, its wrist at the bottom, about 200 by 260. */
const hand = (x: number, y: number, turn = 0, scale = 1) =>
  at(
    x,
    y,
    `<path d="M -62 120 V 10 V -70 a 20 20 0 0 1 40 0 V -112 a 20 20 0 0 1 40 0 V -92 a 20 20 0 0 1 40 0 V -50 a 18 18 0 0 1 36 0 V 50 Q 94 96 60 120 Z" fill="${SKIN}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
      `<path d="M -62 60 Q -112 40 -116 -2 a 19 19 0 0 1 37 -8 Q -74 14 -58 18" fill="${SKIN}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
      line('M -22 -66 V -6 M 18 -88 V -6 M 58 -46 V 0', 6),
    turn,
    scale,
  );

const ear = (x: number, y: number, scale = 1) =>
  at(
    x,
    y,
    `<path d="M -40 60 C -80 -10 -50 -90 10 -88 C 70 -86 82 -20 44 20 C 20 46 24 84 -8 88 C -28 90 -36 78 -40 60 Z" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>` +
      line('M -18 10 C -30 -40 10 -64 34 -38 C 50 -16 14 4 6 30', 7),
    0,
    scale,
  );

const speech = (x: number, y: number, body = '', tail: 1 | -1 = 1) =>
  `<path d="M ${x - 130} ${y - 85} H ${x + 130} Q ${x + 160} ${y - 85} ${x + 160} ${y - 55} V ${y + 45} Q ${x + 160} ${y + 75} ${x + 130} ${y + 75} H ${x + tail * 40} L ${x + tail * 110} ${y + 130} L ${x - tail * 20} ${y + 75} H ${x - 130} Q ${x - 160} ${y + 75} ${x - 160} ${y + 45} V ${y - 55} Q ${x - 160} ${y - 85} ${x - 130} ${y - 85} Z" fill="${WHITE}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
  (body ||
    line(
      `M ${x - 100} ${y - 30} H ${x + 100} M ${x - 100} ${y + 20} H ${x + 40}`,
      12,
    ));

const waves = (y: number, colour = WATER) =>
  `<path d="M 60 ${y} q 45 -44 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 t 90 0 V 650 H 60 Z" fill="${colour}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>`;

const straw = (x: number, y: number, turn: number, length = 150) =>
  at(
    x,
    y,
    `<path d="M ${-length / 2} 0 H ${length / 2}" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M ${-length / 2} 0 H ${length / 2}" stroke="${STRAW}" stroke-width="12" stroke-linecap="round"/>`,
    turn,
  );

const basket = (cx: number, top: number) =>
  `<path d="M ${cx - 230} ${top} H ${cx + 230} L ${cx + 170} ${top + 230} H ${cx - 170} Z" fill="#C98B47" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
  line(
    `M ${cx - 214} ${top + 62} H ${cx + 214} M ${cx - 198} ${top + 122} H ${cx + 198} M ${cx - 184} ${top + 180} H ${cx + 184} M ${cx - 110} ${top} L ${cx - 84} ${top + 230} M ${cx} ${top} V ${top + 230} M ${cx + 110} ${top} L ${cx + 84} ${top + 230}`,
    6,
    '#7A4E20',
  );

const ground = (y = 600) => line(`M 80 ${y} H 1120`, 7);
const row = (keys: readonly string[], height: number, bottom: number) =>
  keys
    .map((key, index) =>
      standing(
        key,
        1200 - (1200 / keys.length) * (index + 0.5),
        bottom,
        height,
      ),
    )
    .join('');

// ── The proverbs ──────────────────────────────────────────────────────────

export const PROVERBS: Record<
  (typeof PROVERB_VARIANTS)[number],
  readonly Proverb[]
> = {
  animals: [
    {
      key: 'monkey-deer',
      said: ['القرد في عين أمه غزال'],
      keyWords: ['قرد', 'غزال|غزالة'],
      shows: 'قردة تشوف ولدها القرد غزال',
      draw: () =>
        standing('monkey', 880, 620, 340) +
        standing('monkey', 590, 620, 170) +
        thought(320, 230, 230, 175, 720, 330, drawn('deer', 320, 230, 240)),
    },
    {
      key: 'cat-away',
      said: ['إذا غاب القط العب يا فار', 'غاب القط العب يا فار'],
      keyWords: ['قط|قطة|قطو|بس|بسة', 'فار|فئران|فيران'],
      shows: 'القط مو موجود والفيران تلعب',
      draw: () =>
        drawn('cat', 960, 330, 290) +
        cross(960, 330, 150) +
        drawn('mouse', 220, 380, 230) +
        drawn('mouse', 540, 380, 230) +
        drawn('balloon', 390, 130, 190) +
        drawn('football', 380, 570, 100),
    },
    {
      key: 'bird-in-hand',
      said: ['عصفور باليد ولا عشرة على الشجرة'],
      keyWords: ['عصفور|عصفورة|طير', 'شجرة|شجر|الشجر'],
      shows: 'عصفور في اليد وعصافير كثيرة على الشجرة',
      draw: () =>
        ground(630) +
        standing('tree', 330, 630, 560) +
        [
          [210, 170],
          [330, 120],
          [450, 180],
          [250, 290],
          [400, 300],
        ]
          .map(([x, y]) => drawn('bird', x, y, 92))
          .join('') +
        hand(880, 480, 0, 1.1) +
        drawn('bird', 885, 260, 190),
    },
    {
      key: 'falcon-grill',
      said: ['اللي ما يعرف الصقر يشويه'],
      keyWords: ['صقر', 'يشويه|يشوي|شواه|يشويها|شوي'],
      shows: 'واحد محتار وصقر فوق النار',
      draw: () =>
        drawn('eagle', 360, 210, 330) +
        drawn('fire', 360, 520, 240) +
        line('M 120 400 H 600', 12) +
        face(900, 430, 150, line('M 840 500 Q 900 470 960 500', 9)) +
        label('؟', 760, 170, 130, RED) +
        label('؟', 900, 130, 170, RED) +
        label('؟', 1040, 170, 130, RED),
    },
    {
      key: 'white-shark',
      said: ['القرش الأبيض ينفع في اليوم الأسود'],
      keyWords: ['قرش', 'ابيض', 'اسود'],
      shows: 'سمكة قرش بيضاء ويوم غيمته سوداء',
      draw: () =>
        waves(480) +
        `<g transform="translate(470 330) scale(1.05)"><path d="M -300 60 Q -120 -90 120 -70 L 160 -190 Q 210 -140 215 -50 Q 270 -30 310 -20 L 390 -110 Q 380 0 400 90 L 300 40 Q 100 130 -140 120 Z" fill="${WHITE}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><circle cx="-160" cy="20" r="12" fill="${INK}"/>${line('M -250 74 L -220 60 L -200 82 L -176 62 L -152 86 L -126 66 L -100 88 M -20 0 V 60 M 14 -6 V 60', 8)}</g>` +
        `<g transform="translate(960 150)"><path d="M -150 70 a 62 62 0 0 1 8 -122 a 92 92 0 0 1 172 -24 a 74 74 0 0 1 104 146 Z" fill="${INK}"/>${line('M -90 110 L -110 160 M 0 110 L -20 160 M 90 110 L 70 160', 12, WATER)}</g>`,
    },
    {
      key: 'birds-of-a-kind',
      said: ['الطيور على أشكالها تقع', 'إن الطيور على أشكالها تقع'],
      keyWords: ['طيور|طير', 'اشكالها|شكلها|اشكال'],
      shows: 'كل نوع من الطيور مع نوعه',
      draw: () =>
        line('M 600 60 V 620', 7, '#B9B2A4') +
        [
          [170, 200],
          [420, 200],
          [295, 460],
        ]
          .map(([x, y]) => drawn('parrot', x, y, 210))
          .join('') +
        [
          [780, 200],
          [1030, 200],
          [905, 460],
        ]
          .map(([x, y]) => drawn('owl', x, y, 210))
          .join(''),
    },
    {
      key: 'tongue-horse',
      said: [
        'لسانك حصانك إن صنته صانك',
        'لسانك حصانك',
        'لسانك حصانك إن صنته صانك وإن خنته خانك',
      ],
      keyWords: ['لسانك|لسان|لساني', 'حصانك|حصان|حصاني'],
      shows: 'لسان وحصان',
      draw: () =>
        face(
          860,
          320,
          210,
          `<path d="M 750 380 Q 860 450 970 380 Z" fill="${INK}"/><path d="M 815 402 V 520 a 45 45 0 0 0 90 0 V 402 Z" fill="#F0647A" stroke="${INK}" stroke-width="8"/>${line('M 860 420 V 510', 6)}`,
        ) +
        label('=', 575, 320, 130) +
        drawn('horse', 300, 330, 400),
    },
    {
      key: 'two-birds',
      said: ['ضرب عصفورين بحجر واحد', 'اضرب عصفورين بحجر'],
      keyWords: ['عصفورين|عصافير|طيرين', 'حجر|حصاة'],
      shows: 'حجر واحد رايح لعصفورين',
      draw: () =>
        drawn('bird', 260, 200, 230) +
        drawn('bird', 480, 470, 230) +
        drawn('rock', 960, 430, 200) +
        line(
          'M 830 370 L 430 230 M 478 208 L 424 228 L 460 276 M 830 460 L 640 470 M 682 432 L 636 470 L 682 508',
          14,
        ),
    },
    {
      key: 'camel-straw',
      said: ['القشة التي قصمت ظهر البعير', 'القشة اللي قصمت ظهر البعير'],
      keyWords: ['قشة|قش', 'بعير|جمل|ناقة|ظهر'],
      shows: 'قشة تنزل على ظهر جمل تعبان',
      draw: () =>
        ground() +
        standing('camel', 600, 600, 400) +
        straw(690, 120, -14, 190) +
        line('M 690 150 V 185 M 672 170 L 690 190 L 708 170', 9) +
        line(
          'M 800 240 L 850 190 M 820 280 L 890 260 M 540 220 L 500 170',
          12,
          RED,
        ),
    },
    {
      key: 'eloquent-rooster',
      said: ['الديك الفصيح من البيضة يصيح'],
      keyWords: ['ديك', 'بيضة|بيض'],
      shows: 'ديك يصيح وهو في البيضة',
      draw: () =>
        drawn('rooster', 640, 250, 380) +
        `<path d="M 430 390 L 490 330 L 550 390 L 610 330 L 670 390 L 730 330 L 790 390 L 840 340 Q 850 620 640 630 Q 430 620 430 390 Z" fill="#FFF6E6" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
        line(
          'M 400 150 L 320 110 M 390 210 H 290 M 400 270 L 325 310',
          14,
          RED,
        ),
    },
    {
      key: 'goose-swims',
      said: ['ابن الوز عوام', 'ابن البط عوام', 'فرخ البط عوام'],
      keyWords: ['وز|وزة|بط|بطة|اوز', 'عوام|يعوم|سباح|يسبح'],
      shows: 'بطة وولدها يسبحون',
      draw: () =>
        drawn('duck', 440, 310, 400) +
        drawn('duck', 880, 415, 190) +
        waves(480),
    },
    {
      key: 'lion-cub',
      said: ['هذا الشبل من ذاك الأسد'],
      keyWords: ['شبل', 'اسد'],
      shows: 'أسد كبير وجنبه أسد صغير',
      draw: () =>
        drawn('lion', 780, 320, 460) +
        drawn('lion', 330, 450, 200) +
        line('M 540 330 Q 440 250 350 320 M 392 268 L 348 322 L 412 336', 11),
    },
    {
      key: 'rooster-dump',
      said: ['كل ديك على مزبلته صياح', 'الديك على مزبلته صياح'],
      keyWords: ['ديك', 'مزبلته|مزبلة|زبالته|زبالة'],
      shows: 'ديك يصيح فوق الزبالة',
      draw: () =>
        standing('rooster', 600, 330, 300) +
        standing('bin', 600, 650, 330) +
        drawn('banana', 330, 580, 130) +
        drawn('fish', 880, 590, 130) +
        line('M 400 100 L 330 60 M 385 165 H 290 M 400 225 L 335 265', 14, RED),
    },
    {
      key: 'caravan-dogs',
      said: ['القافلة تسير والكلاب تنبح'],
      keyWords: ['قافلة|جمال|قوافل', 'كلاب|كلب'],
      shows: 'جمال ماشية وكلاب تنبح',
      draw: () =>
        ground(330) +
        [430, 720, 1010].map((x) => standing('camel', x, 330, 230)).join('') +
        line('M 250 210 H 110 M 145 175 L 106 210 L 145 245', 12) +
        ground(630) +
        [420, 790]
          .map(
            (x) =>
              standing('dog', x, 630, 190) +
              line(
                `M ${x - 125} 470 L ${x - 175} 440 M ${x - 130} 510 H ${x - 190} M ${x - 125} 550 L ${x - 175} 575`,
                11,
                RED,
              ),
          )
          .join(''),
    },
    {
      key: 'horse-stumble',
      said: ['لكل جواد كبوة', 'لكل حصان كبوة'],
      keyWords: ['جواد|حصان|فرس', 'كبوة|كبوه'],
      shows: 'حصان طايح',
      draw: () =>
        ground(610) +
        `<g transform="rotate(-52 560 400)">${drawn('horse', 560, 380, 400)}</g>` +
        [
          [800, 300],
          [880, 190],
          [960, 330],
        ]
          .map(([x, y]) => sparkle(x, y, 40))
          .join('') +
        line('M 240 330 Q 190 260 230 190 M 300 280 Q 260 220 290 160', 12),
    },
    {
      key: 'cart-horse',
      said: ['لا تحط العربة قبل الحصان', 'وضع العربة أمام الحصان'],
      keyWords: ['عربة|عربية', 'حصان'],
      shows: 'العربة قدّام الحصان',
      draw: () =>
        ground() +
        `<path d="M 110 330 H 500 L 460 470 H 150 Z" fill="#C98B47" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
        [190, 420]
          .map(
            (x) =>
              `<circle cx="${x}" cy="520" r="76" fill="${WHITE}" stroke="${INK}" stroke-width="12"/>` +
              line(`M ${x - 70} 520 H ${x + 70} M ${x} 450 V 590`, 7),
          )
          .join('') +
        line('M 500 380 H 640', 14) +
        standing('horse', 830, 600, 420),
    },
    {
      key: 'big-fish',
      said: ['السمك الكبير ياكل الصغير', 'السمكة الكبيرة تاكل الصغيرة'],
      keyWords: ['سمك|سمكة|حوت', 'صغير|صغيرة|صغار'],
      shows: 'سمكة كبيرة تلحق سمكة صغيرة',
      draw: () =>
        `<rect x="40" y="40" width="1120" height="595" rx="40" fill="#BFE3F7"/>` +
        drawn('fish', 780, 340, 540) +
        drawn('fish', 330, 370, 120) +
        drawn('fish', 170, 280, 90),
    },
    {
      key: 'camel-and-load',
      said: ['الجمل بما حمل'],
      keyWords: ['جمل|بعير', 'حمل|حامل|محمل|شال'],
      shows: 'جمل محمّل كل شي',
      draw: () =>
        ground(640) +
        standing('camel', 600, 640, 330) +
        standing('luggage', 660, 325, 130) +
        standing('gift', 765, 340, 110) +
        standing('tv', 700, 205, 110) +
        standing('teapot', 800, 235, 90) +
        standing('chair', 720, 102, 88),
    },
    {
      key: 'flying-goat',
      said: ['عنز ولو طارت', 'عنزة ولو طارت'],
      keyWords: ['عنز|عنزة|معزة|ماعز|تيس', 'طارت|طار|تطير|يطير'],
      shows: 'عنز طايرة',
      draw: () =>
        drawn('cloud', 210, 200, 220) +
        drawn('cloud', 1010, 500, 220) +
        drawn('goat', 600, 350, 380) +
        `<path d="M 640 300 C 660 140 800 60 920 70 C 890 120 880 140 850 160 C 870 170 860 190 820 210 C 830 230 800 250 770 262 C 740 300 690 320 640 300 Z" fill="${WHITE}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
        line('M 300 560 H 420 M 260 510 H 360', 11, '#7FA9C9'),
    },
  ],
  things: [
    {
      key: 'door-wind',
      said: [
        'الباب اللي يجيك منه الريح سده واستريح',
        'الباب اللي تجيك منه الريح سده واستريح',
      ],
      keyWords: ['باب', 'ريح|هوا|هواء'],
      shows: 'باب يجي منه هوا',
      draw: () =>
        standing('door', 860, 620, 540) +
        wind(330, 230, 1.2) +
        wind(270, 470, 1),
    },
    {
      key: 'book-title',
      said: [
        'الكتاب يبان من عنوانه',
        'الكتاب باين من عنوانه',
        'المكتوب باين من عنوانه',
      ],
      keyWords: ['كتاب|مكتوب', 'عنوانه|عنوان'],
      shows: 'كتاب وسهم على عنوانه',
      draw: () =>
        `<rect x="380" y="50" width="420" height="575" rx="22" fill="#2F6FE0" stroke="${INK}" stroke-width="10"/>` +
        line('M 440 54 V 622', 9) +
        `<rect x="480" y="130" width="280" height="120" rx="14" fill="${WHITE}" stroke="${INK}" stroke-width="7"/>` +
        line('M 520 172 H 720 M 550 210 H 690', 13) +
        line('M 1080 190 H 850 M 895 140 L 845 190 L 895 240', 18, RED) +
        drawn('magnifier', 210, 220, 250),
    },
    {
      key: 'patience-key',
      said: ['الصبر مفتاح الفرج'],
      keyWords: ['صبر', 'مفتاح|فرج'],
      shows: 'واحد ينتظر، ثم مفتاح، ثم فرحة',
      draw: () =>
        drawn('hourglass', 990, 250, 270) +
        face(990, 520, 95, line('M 950 560 H 1030', 9)) +
        line('M 830 340 H 760 M 785 310 L 752 340 L 785 370', 13) +
        drawn('key', 600, 340, 260) +
        line('M 445 340 H 375 M 400 310 L 367 340 L 400 370', 13) +
        face(210, 340, 140, line('M 140 370 Q 210 460 280 370', 11)) +
        rays(210, 340, 165, 215, GOLD),
    },
    {
      key: 'quilt-legs',
      said: ['على قد لحافك مد رجولك', 'مد رجولك على قد لحافك'],
      keyWords: ['لحافك|لحاف', 'رجولك|رجليك|رجلك|رجول|رجلينك'],
      shows: 'لحاف قصير ورجول طالعة منه',
      draw: () =>
        `<rect x="90" y="470" width="1020" height="90" rx="20" fill="#C98B47" stroke="${INK}" stroke-width="9"/>` +
        line('M 140 560 V 620 M 1060 560 V 620', 26) +
        `<rect x="860" y="370" width="220" height="100" rx="40" fill="${WHITE}" stroke="${INK}" stroke-width="9"/>` +
        face(890, 340, 92, line('M 850 380 H 930', 8)) +
        [410, 446]
          .map(
            (y) =>
              `<path d="M 520 ${y} H 215" stroke="${INK}" stroke-width="54" stroke-linecap="round"/><path d="M 520 ${y} H 215" stroke="${SKIN}" stroke-width="38" stroke-linecap="round"/>`,
          )
          .join('') +
        [330, 366]
          .map(
            (y) =>
              `<ellipse cx="205" cy="${y + 34}" rx="34" ry="70" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>`,
          )
          .join('') +
        `<path d="M 800 470 V 380 Q 800 330 750 330 H 520 Q 480 330 480 370 V 470 Z" fill="#8A4FD0" stroke="${INK}" stroke-width="9"/>` +
        line('M 590 335 V 466 M 690 335 V 466', 8, '#C9A9F0'),
    },
    {
      key: 'short-rope',
      said: ['حبل الكذب قصير'],
      keyWords: ['حبل', 'كذب|كذاب|كذبة'],
      shows: 'كذّاب خشمه طويل ومعه حبل قصير',
      draw: () =>
        face(
          900,
          300,
          170,
          line('M 860 405 Q 910 430 955 400', 9) +
            `<path d="M 890 312 H 560 a 24 24 0 0 0 0 48 H 890 Z" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>`,
        ) +
        `<path d="M 180 520 Q 230 470 280 520 T 380 520" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/><path d="M 180 520 Q 230 470 280 520 T 380 520" fill="none" stroke="${STRAW}" stroke-width="30" stroke-linecap="round"/>` +
        line(
          'M 180 610 H 380 M 205 585 L 178 610 L 205 635 M 355 585 L 382 610 L 355 635',
          9,
        ),
    },
    {
      key: 'glass-house',
      said: [
        'اللي بيته من زجاج ما يرمي الناس بحجر',
        'اللي بيته من قزاز ما يرمي الناس بالحجارة',
      ],
      keyWords: ['بيته|بيت|بيوتهم', 'زجاج|قزاز|زجاجي', 'حجر|حجارة|حصى|بالحجر'],
      shows: 'بيت من زجاج وحجر',
      draw: () =>
        ground(620) +
        `<path d="M 120 300 L 360 90 L 600 300 V 620 H 120 Z" fill="#CDEBFA" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>` +
        line('M 120 300 H 600 M 360 300 V 620 M 120 460 H 600', 8) +
        line(
          'M 180 420 L 240 350 M 190 450 L 280 345 M 430 580 L 520 480',
          9,
          WHITE,
        ) +
        drawn('rock', 930, 300, 220) +
        line('M 790 260 L 700 230 M 780 320 H 680 M 795 375 L 710 405', 13),
    },
    {
      key: 'time-sword',
      said: [
        'الوقت كالسيف إن لم تقطعه قطعك',
        'الوقت كالسيف',
        'الوقت مثل السيف',
      ],
      keyWords: ['وقت', 'سيف|كالسيف'],
      shows: 'ساعة وسيف',
      draw: () =>
        drawn('alarm-clock', 880, 330, 380) +
        label('=', 600, 330, 130) +
        at(
          300,
          330,
          `<path d="M -26 120 V -230 L 0 -280 L 26 -230 V 120 Z" fill="#DCE3EA" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>${line('M 0 -230 V 100', 6)}<rect x="-90" y="120" width="180" height="34" rx="14" fill="${GOLD}" stroke="${INK}" stroke-width="8"/><rect x="-20" y="154" width="40" height="100" rx="14" fill="#7A4E20" stroke="${INK}" stroke-width="8"/>`,
          24,
        ),
    },
    {
      key: 'glitter-gold',
      said: ['ما كل ما يلمع ذهب', 'ليس كل ما يلمع ذهبا', 'مو كل شي يلمع ذهب'],
      keyWords: ['يلمع|تلمع|لمع|لامع', 'ذهب|ذهبا'],
      shows: 'حصى يلمع ومو ذهب',
      draw: () =>
        drawn('rock', 880, 370, 330) +
        sparkle(730, 190, 60) +
        sparkle(1010, 170, 46) +
        sparkle(1060, 330, 36) +
        label('≠', 580, 350, 150, RED) +
        [
          [200, 470],
          [400, 470],
          [300, 350],
        ]
          .map(
            ([x, y]) =>
              `<path d="M ${x - 95} ${y + 110} L ${x - 65} ${y} H ${x + 65} L ${x + 95} ${y + 110} Z" fill="${GOLD}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`,
          )
          .join(''),
    },
    {
      key: 'eggs-basket',
      said: ['لا تحط البيض كله في سلة وحدة', 'لا تضع البيض كله في سلة واحدة'],
      keyWords: ['بيض|بيضك|بيضة', 'سلة'],
      shows: 'بيض كثير في سلة وحدة',
      draw: () =>
        [
          [430, 270],
          [600, 270],
          [770, 270],
          [510, 170],
          [690, 170],
        ]
          .map(
            ([x, y]) =>
              `<ellipse cx="${x}" cy="${y}" rx="78" ry="102" fill="#FFF6E6" stroke="${INK}" stroke-width="9"/>`,
          )
          .join('') + basket(600, 340),
    },
    {
      key: 'drowning-straw',
      said: ['الغريق يتعلق بقشة', 'الغرقان يتعلق بقشة'],
      keyWords: ['غريق|غرقان', 'قشة|قش'],
      shows: 'واحد يغرق وماسك قشة',
      draw: () =>
        `<path d="M 400 480 V 300" stroke="${INK}" stroke-width="66"/><path d="M 400 480 V 300" stroke="${SKIN}" stroke-width="50"/>` +
        hand(400, 210, 0, 0.75) +
        straw(395, 215, -24, 360) +
        face(
          690,
          400,
          130,
          `<ellipse cx="690" cy="455" rx="26" ry="34" fill="${INK}"/>`,
        ) +
        waves(490),
    },
    {
      key: 'silence-gold',
      said: [
        'إذا كان الكلام من فضة فالسكوت من ذهب',
        'السكوت من ذهب',
        'الصمت من ذهب',
      ],
      keyWords: ['سكوت|صمت|فالسكوت|ساكت', 'ذهب'],
      shows: 'واحد ساكت يساوي ذهب',
      draw: () =>
        face(
          880,
          330,
          210,
          line('M 800 420 H 960', 12) +
            line(
              'M 820 395 V 445 M 855 395 V 445 M 890 395 V 445 M 925 395 V 445',
              9,
            ),
        ) +
        label('=', 575, 330, 130) +
        [
          [190, 480],
          [400, 480],
          [295, 355],
        ]
          .map(
            ([x, y]) =>
              `<path d="M ${x - 98} ${y + 110} L ${x - 66} ${y} H ${x + 66} L ${x + 98} ${y + 110} Z" fill="${GOLD}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`,
          )
          .join('') +
        sparkle(410, 260, 44) +
        sparkle(180, 250, 32),
    },
    {
      key: 'night-talk',
      said: ['كلام الليل يمحوه النهار'],
      keyWords: ['ليل', 'نهار|صبح|يمحوه|يمحيه'],
      shows: 'كلام بالليل واختفى بالنهار',
      draw: () =>
        `<rect x="600" y="0" width="600" height="675" fill="#26305E"/>` +
        drawn('crescent', 1050, 150, 190) +
        speech(860, 400) +
        drawn('sun', 170, 150, 210) +
        `<g opacity="0.3">${speech(330, 400)}</g>` +
        cross(330, 400, 110),
    },
    {
      key: 'sun-sieve',
      said: ['الشمس ما تتغطى بغربال', 'ما تغطي الشمس بغربال'],
      keyWords: ['شمس', 'غربال|منخل|منخال'],
      shows: 'غربال قدّام الشمس',
      draw: () =>
        drawn('sun', 520, 320, 560) +
        `<circle cx="720" cy="390" r="190" fill="#F6F1E7" fill-opacity="0.72" stroke="#7A4E20" stroke-width="30"/>` +
        line(
          [-120, -60, 0, 60, 120]
            .map((d) => {
              const half = Math.round(Math.sqrt(172 ** 2 - d ** 2));
              return `M ${720 + d} ${390 - half} V ${390 + half} M ${720 - half} ${390 + d} H ${720 + half}`;
            })
            .join(' '),
          5,
          '#7A4E20',
        ) +
        hand(975, 560, -40, 0.8),
    },
    {
      key: 'dig-a-hole',
      said: ['من حفر حفرة لأخيه وقع فيها', 'اللي يحفر حفرة لأخوه يطيح فيها'],
      keyWords: ['حفرة|حفره', 'وقع|طاح|يطيح|يوقع|يقع'],
      shows: 'واحد طايح في الحفرة اللي حفرها',
      draw: () =>
        `<path d="M 60 330 H 380 V 640 H 820 V 330 H 1140 V 660 H 60 Z" fill="#B07A45" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
        face(600, 500, 105, line('M 555 560 Q 600 525 645 560', 9)) +
        line('M 600 110 V 330 M 560 285 L 600 335 L 640 285', 16, RED) +
        `<path d="M 860 330 Q 960 190 1080 330 Z" fill="#8A5A2B" stroke="${INK}" stroke-width="9"/>` +
        at(
          210,
          200,
          `<path d="M 0 -150 V 60" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="M 0 -150 V 60" stroke="#C98B47" stroke-width="14" stroke-linecap="round"/><path d="M -46 40 H 46 V 96 Q 0 160 -46 96 Z" fill="#AEB8C2" stroke="${INK}" stroke-width="8"/>${line('M -30 -152 H 30', 16)}`,
          10,
        ),
    },
    {
      key: 'hot-iron',
      said: [
        'دق الحديد وهو حامي',
        'اضرب الحديد وهو ساخن',
        'اطرق الحديد وهو ساخن',
      ],
      keyWords: ['حديد|حديدة', 'حامي|ساخن|حار|حاميه'],
      shows: 'مطرقة على حديدة حامية',
      draw: () =>
        `<path d="M 260 440 H 900 L 830 510 H 700 V 590 H 780 V 640 H 400 V 590 H 480 V 510 H 340 Z" fill="#6E7884" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
        `<rect x="330" y="392" width="440" height="48" rx="10" fill="#FF6A2B" stroke="${INK}" stroke-width="8"/>` +
        rays(430, 392, 40, 100, '#FF6A2B') +
        `<g transform="rotate(-24 760 220)">${drawn('hammer', 720, 210, 300)}</g>` +
        drawn('fire', 1020, 500, 220),
    },
    {
      key: 'murky-water',
      said: ['يصطاد في الماء العكر', 'يصيد في الموية العكرة'],
      keyWords: ['يصطاد|يصيد|صيد|اصطاد|الصيد', 'عكر|عكرة'],
      shows: 'سنارة في موية وسخة',
      draw: () =>
        waves(400, '#8B7A4A') +
        [
          [220, 520],
          [470, 580],
          [760, 510],
          [980, 580],
        ]
          .map(
            ([x, y]) =>
              `<ellipse cx="${x}" cy="${y}" rx="46" ry="20" fill="#5F5230"/>`,
          )
          .join('') +
        line('M 1100 330 L 560 70 V 470 q 0 40 -34 34', 12) +
        face(1050, 250, 100, line('M 1010 295 Q 1050 325 1090 295', 8)),
    },
    {
      key: 'walls-ears',
      said: ['الحيطان لها آذان', 'الجدران لها آذان', 'الجدران لها أذون'],
      keyWords: ['حيطان|جدران|جدار|حيط|حيطه', 'اذان|اذون|اذن|اذنين|اذاني'],
      shows: 'جدار له آذان',
      draw: () =>
        `<rect x="130" y="70" width="940" height="550" fill="#C96F4A" stroke="${INK}" stroke-width="10"/>` +
        line(
          [0, 1, 2, 3, 4]
            .map((r) => {
              const y = 70 + r * 110;
              const shift = r % 2 ? 78 : 0;
              return (
                (r ? `M 130 ${y} H 1070 ` : '') +
                [1, 2, 3, 4, 5, 6]
                  .map((c) => 130 + c * 157 - shift)
                  .filter((x) => x > 140 && x < 1060)
                  .map((x) => `M ${x} ${y} V ${y + 110}`)
                  .join(' ')
              );
            })
            .join(' '),
          7,
          '#F3D9C8',
        ) +
        ear(330, 340, 1.35) +
        ear(620, 340, 1.35) +
        ear(900, 340, 1.35),
    },
    {
      key: 'sleep-sultan',
      said: ['النوم سلطان'],
      keyWords: ['نوم', 'سلطان'],
      shows: 'واحد نايم وعلى راسه تاج',
      draw: () =>
        `<rect x="90" y="470" width="1020" height="90" rx="20" fill="#C98B47" stroke="${INK}" stroke-width="9"/>` +
        line('M 140 560 V 620 M 1060 560 V 620', 26) +
        `<rect x="800" y="370" width="280" height="100" rx="40" fill="${WHITE}" stroke="${INK}" stroke-width="9"/>` +
        `<circle cx="850" cy="330" r="115" fill="${SKIN}" stroke="${INK}" stroke-width="8"/>` +
        line(
          'M 790 320 q 20 22 40 0 M 870 320 q 20 22 40 0 M 830 385 q 20 14 40 0',
          9,
        ) +
        standing('crown', 850, 250, 140) +
        `<path d="M 760 470 V 380 Q 760 330 700 330 H 200 Q 150 330 150 380 V 470 Z" fill="#2F6FE0" stroke="${INK}" stroke-width="9"/>` +
        label('Z', 620, 230, 110) +
        label('Z', 520, 150, 80) +
        label('Z', 440, 90, 56),
    },
    {
      key: 'mountain-wind',
      said: ['يا جبل ما يهزك ريح'],
      keyWords: ['جبل', 'ريح|هوا|رياح'],
      shows: 'جبل واقف قدّام الريح',
      draw: () =>
        ground(630) +
        standing('mountain', 820, 630, 500) +
        wind(130, 250, 1.1) +
        wind(100, 480, 1),
    },
    {
      key: 'pot-ladle',
      said: ['اللي في القدر يطلعه الملاس'],
      keyWords: ['قدر|جدر', 'ملاس|مغرفة|ملعقة'],
      shows: 'قدر والملاس يطلّع اللي فيه',
      draw: () =>
        `<path d="M 330 330 H 870 V 520 Q 870 620 770 620 H 430 Q 330 620 330 520 Z" fill="#6E7884" stroke="${INK}" stroke-width="10"/>` +
        `<ellipse cx="600" cy="330" rx="270" ry="58" fill="#E08A3C" stroke="${INK}" stroke-width="10"/>` +
        line('M 330 420 H 270 V 480 H 330 M 870 420 H 930 V 480 H 870', 16) +
        `<path d="M 640 270 L 860 40" stroke="${INK}" stroke-width="32" stroke-linecap="round"/><path d="M 640 270 L 860 40" stroke="#AEB8C2" stroke-width="18" stroke-linecap="round"/>` +
        `<path d="M 480 200 H 680 Q 680 310 580 310 Q 480 310 480 200 Z" fill="#AEB8C2" stroke="${INK}" stroke-width="9"/><ellipse cx="580" cy="200" rx="100" ry="26" fill="#E08A3C" stroke="${INK}" stroke-width="9"/>` +
        line(
          'M 400 230 q -24 -40 0 -80 M 780 230 q 24 -40 0 -80',
          11,
          '#B9B2A4',
        ),
    },
    {
      key: 'old-to-school',
      said: ['بعد ما شاب ودوه الكتاب', 'يوم شاب ودوه الكتاب'],
      keyWords: ['شاب|شايب', 'كتاب|كتاتيب|مدرسة'],
      shows: 'شايب شايل شنطة المدرسة',
      draw: () =>
        face(
          780,
          310,
          190,
          `<path d="M 600 340 Q 610 590 780 610 Q 950 590 960 340 Q 900 420 780 400 Q 660 420 600 340 Z" fill="${WHITE}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
            line('M 735 455 Q 780 485 825 455', 9) +
            line(
              'M 680 225 Q 712 205 744 225 M 816 225 Q 848 205 880 225',
              16,
              '#C9C9CF',
            ) +
            `<path d="M 600 250 Q 620 110 780 110 Q 940 110 960 250 Q 880 170 780 172 Q 680 170 600 250 Z" fill="${WHITE}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>`,
        ) +
        drawn('backpack', 420, 250, 270) +
        drawn('books', 240, 510, 210) +
        drawn('pencil', 450, 520, 170),
    },
    {
      key: 'one-hand-clap',
      said: ['يد وحدة ما تصفق', 'اليد الواحدة لا تصفق'],
      keyWords: ['يد|ايد|كف', 'تصفق|تصفيق|يصفق|اصفق'],
      shows: 'يد وحدة وما فيه تصفيق',
      draw: () =>
        hand(830, 380, 0, 1.7) +
        at(
          360,
          380,
          hand(-90, 10, 24, 0.95) + mirrored(0, hand(-90, 10, 24, 0.95)),
        ) +
        rays(360, 230, 30, 90, GOLD) +
        cross(360, 370, 190),
    },
  ],
};

export function composeProverb(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const proverb = nextOf(
    PROVERBS[variantKey as (typeof PROVERB_VARIANTS)[number]],
    variantKey,
    seed,
    place,
    ({ key }) => onceEntityId('picture-proverb', key),
  );
  return {
    familyKey: 'picture-proverb',
    variantKey,
    variant: `${variantKey}:${proverb.key}`,
    itemKey: proverb.key,
    prompt: 'وش المثل؟',
    options: [],
    correctOptionId: '',
    acceptedAnswers: [...proverb.said],
    keyWords: [...proverb.keyWords],
    distractorRationale: [],
    altText: proverb.shows,
    concept: 'Read a well-known proverb off a drawing.',
    factualClaim: `The drawing tells "${proverb.said[0]}".`,
    svg: frame(proverb.draw()),
  };
}

import {
  ComposedPuzzleDrawing,
  GOLD,
  INK,
  RED,
  asOptions,
  frame,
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
  nextOf,
  onceEntityId,
} from './composed-fun-kit';

/**
 * «وش هذا من فوق؟» (owner, 2026-12-26): a thing everyone knows, seen from the
 * one side nobody looks from. Drawn around (0, 0), within 300 each way.
 */
export const FROM_ABOVE_VARIANTS = ['at-home', 'out-there'] as const;

interface Above {
  key: string;
  name: string;
  /** Wrong names are taken from things with the same outline. */
  outline: 'round' | 'long' | 'square';
  svg: string;
}

const WOOD = '#B9803F';
const GREY = '#8C8778';
const edge = `stroke="${INK}" stroke-width="8" stroke-linejoin="round"`;
const disc = (r: number, fill: string, cx = 0, cy = 0) =>
  `<circle cx="${round(cx)}" cy="${round(cy)}" r="${r}" fill="${fill}" ${edge}/>`;
const box = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  rx = 14,
) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${fill}" ${edge}/>`;
const shape = (d: string, fill: string) =>
  `<path d="${d}" fill="${fill}" ${edge}/>`;
const line = (d: string, width = 8, stroke = INK) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const around = (count: number, r: number, from = 0) =>
  Array.from({ length: count }, (_, at) => {
    const angle = (at / count) * 2 * Math.PI + from;
    return [round(r * Math.sin(angle)), round(-r * Math.cos(angle))] as const;
  });
const spin = (count: number, body: string) =>
  Array.from(
    { length: count },
    (_, at) => `<g transform="rotate(${(at * 360) / count})">${body}</g>`,
  ).join('');

export const ABOVE: Record<
  (typeof FROM_ABOVE_VARIANTS)[number],
  readonly Above[]
> = {
  'at-home': [
    {
      key: 'tea-cup',
      name: 'كوب شاي',
      outline: 'round',
      svg:
        disc(270, WHITE) +
        box(120, -26, 100, 52, WHITE, 24) +
        disc(150, WHITE) +
        disc(122, '#A8481E'),
    },
    {
      key: 'chair',
      name: 'كرسي',
      outline: 'square',
      svg:
        box(-170, -150, 340, 340, WOOD, 40) +
        box(-190, -220, 380, 70, '#8A5A2B', 30) +
        box(-140, -120, 280, 280, '#E6C48F', 30),
    },
    {
      key: 'bed',
      name: 'سرير',
      outline: 'long',
      svg:
        box(-190, -290, 380, 580, WOOD, 20) +
        box(-170, -260, 340, 530, WHITE, 20) +
        box(-150, -240, 140, 100, '#E9E2D2', 26) +
        box(10, -240, 140, 100, '#E9E2D2', 26) +
        box(-170, -90, 340, 360, BLUE, 20) +
        box(-170, -110, 340, 60, WHITE, 10),
    },
    {
      key: 'frying-pan',
      name: 'مقلاة',
      outline: 'long',
      svg:
        box(140, -28, 340, 56, INK, 28) +
        disc(200, '#4A4A52') +
        disc(165, '#2C2C33') +
        shape(
          'M-90 0Q-110 -80 -20 -80Q60 -110 80 -20Q110 70 10 80Q-90 90 -90 0Z',
          WHITE,
        ) +
        disc(36, '#F6B21C', -5, -5),
    },
    {
      key: 'ceiling-fan',
      name: 'مروحة سقف',
      outline: 'round',
      svg:
        spin(4, shape('M-20 -40L-52 -285Q0 -310 52 -285L20 -40Z', WOOD)) +
        disc(62, GREY) +
        disc(26, WHITE),
    },
    {
      key: 'sofa',
      name: 'كنب',
      outline: 'long',
      svg:
        box(-420, -170, 840, 330, '#8E3B2E', 40) +
        box(-340, -80, 330, 220, '#C8604F', 24) +
        box(10, -80, 330, 220, '#C8604F', 24),
    },
    {
      key: 'dining-table',
      name: 'طاولة أكل',
      outline: 'square',
      svg:
        [-150, 150]
          .map(
            (x) =>
              box(x - 60, -285, 120, 90, '#8A5A2B', 24) +
              box(x - 60, 195, 120, 90, '#8A5A2B', 24),
          )
          .join('') +
        box(-300, -210, 600, 420, WOOD, 26) +
        [-150, 150]
          .map(
            (x) =>
              disc(56, WHITE, x, -120) +
              disc(34, WHITE, x, -120) +
              disc(56, WHITE, x, 120) +
              disc(34, WHITE, x, 120),
          )
          .join(''),
    },
    {
      key: 'birthday-cake',
      name: 'كيكة ميلاد',
      outline: 'round',
      svg:
        disc(290, WHITE) +
        disc(225, '#F3A9BC') +
        around(12, 190)
          .map(([x, y]) => disc(20, WHITE, x, y))
          .join('') +
        around(6, 95)
          .map(([x, y]) => disc(30, BLUE, x, y) + disc(12, '#F6B21C', x, y))
          .join(''),
    },
    {
      key: 'cooking-pot',
      name: 'قدر',
      outline: 'round',
      svg:
        box(-300, -46, 600, 92, GREY, 40) +
        disc(225, '#C9CDD2') +
        disc(185, '#DDE1E5') +
        disc(44, INK),
    },
    {
      key: 'pencil',
      name: 'قلم رصاص',
      outline: 'round',
      svg:
        shape(
          `M${around(6, 260)
            .map(([x, y]) => `${x} ${y}`)
            .join('L')}Z`,
          '#F6C21C',
        ) +
        disc(185, '#EBC893') +
        disc(58, '#3A3A3A'),
    },
    {
      key: 'drink-can',
      name: 'علبة مشروب',
      outline: 'round',
      svg:
        disc(255, '#C9CDD2') +
        disc(215, '#E2E5E8') +
        `<ellipse cx="0" cy="-95" rx="70" ry="86" fill="${INK}"/>` +
        shape('M-46 -20Q-60 130 0 140Q60 130 46 -20Q0 -50 -46 -20Z', GREY) +
        disc(24, '#E2E5E8', 0, 92) +
        disc(12, '#C9CDD2', 0, 0),
    },
    {
      key: 'burger',
      name: 'برجر',
      outline: 'round',
      svg:
        spin(
          14,
          shape('M-50 -225Q-40 -285 0 -262Q40 -285 50 -225Z', '#5FB548'),
        ) +
        disc(235, '#D98B3A') +
        [...around(5, 80), ...around(10, 160, 0.3)]
          .map(
            ([x, y], at) =>
              `<ellipse cx="${x}" cy="${y}" rx="17" ry="9" fill="#FFF0CF" transform="rotate(${at * 47} ${x} ${y})"/>`,
          )
          .join(''),
    },
    {
      key: 'teapot',
      name: 'إبريق شاي',
      outline: 'round',
      svg:
        shape('M150 -40L330 -20Q350 0 330 20L150 40Z', GREY) +
        line('M-170 0H-330', 34) +
        disc(195, '#C9CDD2') +
        disc(110, '#E2E5E8') +
        disc(34, INK),
    },
  ],
  'out-there': [
    {
      key: 'umbrella',
      name: 'مظلة',
      outline: 'round',
      svg:
        shape(
          `M${around(8, 280)
            .map(([x, y]) => `${x} ${y}`)
            .join('L')}Z`,
          RED,
        ) +
        line(
          around(8, 280)
            .map(([x, y]) => `M0 0L${x} ${y}`)
            .join(''),
        ) +
        disc(16, INK),
    },
    {
      key: 'car',
      name: 'سيارة',
      outline: 'long',
      svg:
        [-210, 210]
          .map(
            (x) =>
              box(x - 50, -172, 100, 36, INK, 10) +
              box(x - 50, 136, 100, 36, INK, 10),
          )
          .join('') +
        box(-380, -150, 760, 300, BLUE, 90) +
        shape('M-150 -115L-100 -90V90L-150 115Q-190 0 -150 -115Z', '#BFE1F2') +
        shape('M210 -110L160 -85V85L210 110Q235 0 210 -110Z', '#BFE1F2') +
        box(-100, -92, 260, 184, '#4B86EA', 24) +
        disc(16, '#FFE9A8', -350, -95) +
        disc(16, '#FFE9A8', -350, 95),
    },
    {
      key: 'palm',
      name: 'نخلة',
      outline: 'round',
      svg:
        spin(10, shape('M0 0Q-62 -150 0 -300Q62 -150 0 0Z', GREEN)) +
        spin(10, line('M0 -40V-250', 5, '#1E7A46')) +
        around(5, 36)
          .map(([x, y]) => disc(20, '#A8481E', x, y))
          .join(''),
    },
    {
      key: 'mexican-hat',
      name: 'قبعة مكسيكية',
      outline: 'round',
      svg:
        disc(290, '#E8C06A') +
        disc(250, RED) +
        disc(225, '#E8C06A') +
        disc(120, '#D9A945') +
        disc(60, '#E8C06A'),
    },
    {
      key: 'airplane',
      name: 'طيارة',
      outline: 'long',
      svg:
        shape('M-30 -40L70 -290H140L110 -40V40L140 290H70L-30 40Z', '#C9CDD2') +
        shape('M290 -30L340 -120H385L370 0L385 120H340L290 30Z', '#C9CDD2') +
        shape(
          'M-390 0Q-370 -52 -280 -52H330Q390 0 330 52H-280Q-370 52 -390 0Z',
          WHITE,
        ) +
        shape('M-335 -30Q-315 0 -335 30L-300 34V-34Z', BLUE),
    },
    {
      key: 'boat',
      name: 'قارب',
      outline: 'long',
      svg:
        shape(
          'M-400 0Q-240 -170 60 -170H330Q360 0 330 170H60Q-240 170 -400 0Z',
          WOOD,
        ) +
        shape(
          'M-300 0Q-180 -120 60 -125H290V125H60Q-180 120 -300 0Z',
          '#E6C48F',
        ) +
        box(-60, -122, 60, 244, WOOD, 4) +
        box(140, -122, 60, 244, WOOD, 4),
    },
    {
      key: 'tent',
      name: 'خيمة',
      outline: 'square',
      svg:
        box(-250, -250, 500, 500, '#E8D9B5', 8) +
        shape('M0 0L-250 -250H250Z', '#D3BE8E') +
        shape('M0 0L-250 250H250Z', '#D3BE8E') +
        disc(14, INK) +
        line(
          'M-250 -250L-300 -300M250 -250L300 -300M-250 250L-300 300M250 250L300 300',
        ),
    },
    {
      key: 'football-pitch',
      name: 'ملعب كورة',
      outline: 'long',
      svg:
        box(-420, -270, 840, 540, GREEN, 6) +
        line(
          'M0 -250V250M-400 -250H400V250H-400ZM-400 -130H-270V130H-400M400 -130H270V130H400',
          7,
          WHITE,
        ) +
        `<circle r="80" fill="none" stroke="${WHITE}" stroke-width="7"/><circle r="9" fill="${WHITE}"/>`,
    },
    {
      key: 'swimming-pool',
      name: 'مسبح',
      outline: 'long',
      svg:
        box(-420, -240, 840, 480, '#E8E2D4', 30) +
        box(-370, -190, 740, 380, '#5CC1E6', 40) +
        line(
          'M-250 -70q30 -26 60 0t60 0t60 0M40 60q30 -26 60 0t60 0t60 0M-200 110q30 -26 60 0t60 0',
          9,
          WHITE,
        ) +
        line('M300 -230V-130M340 -230V-130M300 -160H340', 10, GREY),
    },
    {
      key: 'bus',
      name: 'باص',
      outline: 'long',
      svg:
        box(-430, -125, 860, 250, '#F6B21C', 34) +
        box(-415, -105, 50, 210, '#BFE1F2', 14) +
        box(-230, -62, 130, 124, WHITE, 14) +
        box(130, -62, 130, 124, WHITE, 14) +
        line(
          'M-195 -40V40M-165 -40V40M-135 -40V40M165 -40V40M195 -40V40M225 -40V40',
          6,
          GREY,
        ) +
        shape(
          'M-420 -125L-450 -165H-410L-390 -125ZM-420 125L-450 165H-410L-390 125Z',
          INK,
        ),
    },
    {
      key: 'helicopter',
      name: 'هليكوبتر',
      outline: 'long',
      svg:
        box(60, -18, 330, 36, RED, 14) +
        box(350, -80, 30, 160, INK, 10) +
        shape(
          'M-250 0Q-240 -110 -90 -112Q100 -90 120 0Q100 90 -90 112Q-240 110 -250 0Z',
          RED,
        ) +
        shape('M-232 0Q-225 -84 -130 -92V92Q-225 84 -232 0Z', '#BFE1F2') +
        spin(4, box(-13, -300, 26, 290, INK, 12)) +
        disc(30, GREY),
    },
    {
      key: 'roundabout',
      name: 'دوّار',
      outline: 'round',
      svg:
        box(-75, -310, 150, 620, GREY, 0) +
        box(-310, -75, 620, 150, GREY, 0) +
        `<circle r="200" fill="${GREY}"/>` +
        line('M0 -300V-215M0 300V215M-300 0H-215M300 0H215', 7, WHITE) +
        disc(110, GREEN) +
        disc(38, '#1E7A46'),
    },
    {
      key: 'skateboard',
      name: 'سكيت بورد',
      outline: 'long',
      svg:
        [-240, 240]
          .map(
            (x) =>
              box(x - 34, -142, 68, 44, GOLD, 12) +
              box(x - 34, 98, 68, 44, GOLD, 12),
          )
          .join('') +
        box(-400, -105, 800, 210, '#3A3A3A', 105) +
        [-240, 240]
          .flatMap((x) =>
            [-24, 24].flatMap((dx) =>
              [-24, 24].map((dy) => disc(6, WHITE, x + dx, dy)),
            ),
          )
          .join(''),
    },
    {
      key: 'man-in-shemagh',
      name: 'رجّال لابس شماغ',
      outline: 'round',
      svg:
        `<ellipse cx="0" cy="30" rx="330" ry="130" fill="${WHITE}" ${edge}/>` +
        shape('M-150 -90Q0 -190 150 -90L215 190Q0 290 -215 190Z', '#E9544A') +
        line(
          'M-120 -80L-150 205M-60 -110L-70 225M0 -120V235M60 -110L70 225M120 -80L150 205M-165 0H165M-185 70H185M-195 140H195',
          6,
          WHITE,
        ) +
        `<circle r="112" fill="#E9544A"/><circle r="92" fill="none" stroke="${INK}" stroke-width="22"/><circle r="118" fill="none" stroke="${INK}" stroke-width="22"/>`,
    },
  ],
};

const every = (): Above[] => Object.values(ABOVE).flat();

export function composeFromAbove(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`from-above:${variantKey}:${seed}`);
  const item = nextOf(
    ABOVE[variantKey as keyof typeof ABOVE],
    `above:${variantKey}`,
    seed,
    place,
    (one) => onceEntityId('from-above', one.key),
  );
  const others = shuffled(
    every().filter((one) => one.key !== item.key),
    random,
  );
  const wrong = [
    ...others.filter((one) => one.outline === item.outline),
    ...others.filter((one) => one.outline !== item.outline),
  ].slice(0, 3);
  const { options, correctOptionId } = asOptions(
    [item.name, ...wrong.map((one) => one.name)],
    item.name,
    random,
  );
  return {
    familyKey: 'from-above',
    variantKey,
    variant: `${variantKey}:${item.key}`,
    itemKey: item.key,
    prompt: 'وش هذا من فوق؟',
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'شكله من فوق غير.',
    ),
    altText: 'رسمة لشيء معروف من فوق',
    concept: 'Name an everyday thing drawn from above.',
    factualClaim: `The drawing is "${item.key}" seen from above.`,
    svg: frame(`<g transform="translate(600 337)">${item.svg}</g>`),
  };
}

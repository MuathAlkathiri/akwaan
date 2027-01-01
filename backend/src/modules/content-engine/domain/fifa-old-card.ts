/**
 * An old Ultimate Team card (FIFA 15 to FIFA 23), ordinary or of an event, drawn from its own layers:
 * the edition's blank frame, the player's face, the flag and the badge, with
 * the numbers and the name written over them.
 *
 * A question that asks for the rating gets a card drawn without it, and one
 * that asks who the player is gets it without the face and the name. Neither
 * is ever drawn, so there is nothing under a patch to uncover (D-113: a
 * hidden slot is left empty).
 *
 * Positions were read on 2026-12-31 from the page FUT.GG draws each card on.
 * `y`, `h` and `faceY` are percentages of the card's height, the rest of its
 * width; text sizes are fractions of the width.
 */
export const OLD_CARD_EDITIONS = [
  'FIFA 15',
  'FIFA 16',
  'FIFA 17',
  'FIFA 18',
  'FIFA 19',
  'FIFA 20',
  'FIFA 21',
  'FIFA 22',
  'FIFA 23',
] as const;
export type OldCardEdition = (typeof OLD_CARD_EDITIONS)[number];

export type OldCardLayer = 'frame' | 'face' | 'nation' | 'club';

export interface OldCardRow {
  key: string;
  edition: OldCardEdition;
  rating: number;
  position: string;
  cardName: string;
  /** PAC, SHO, PAS, DRI, DEF, PHY. */
  stats: number[];
  colours: { rating: string; position: string; stats: string; name: string };
  layers: Record<OldCardLayer, string>;
}

interface TextAt {
  x: number;
  y: number;
  size: number;
  /** Height of the line, in text sizes: `y` is the top of the line. */
  line: number;
}
interface BoxAt {
  x: number;
  y: number;
  w: number;
  /** Absent: as tall as it is wide. */
  h?: number;
}
interface OldCardLayout {
  /** Width over height. */
  aspect: number;
  weight: 400 | 500;
  face: BoxAt;
  rating: TextAt;
  position: TextAt;
  nation: BoxAt;
  club: BoxAt;
  name: TextAt;
  stats: { left: number; right: number; tops: number[]; size: number };
  /** The thin lines of the newer cards. */
  rules?: boolean;
}

const EM = 0.095;
const NEW_EM = 0.063603;

/** FIFA 19 to FIFA 23 share one arrangement. */
const NEWER: OldCardLayout = {
  aspect: 0.71527778,
  weight: 500,
  face: { x: 32, y: 12.5, w: 55.4 },
  rating: { x: 29, y: 16.5, size: 2.9 * NEW_EM, line: 0.8 },
  position: { x: 29, y: 27.05, size: 1.4 * NEW_EM, line: 1 },
  nation: { x: 22.25, y: 35.4, w: 13.5, h: 6 },
  club: { x: 22.5, y: 43.4, w: 13 },
  name: { x: 50, y: 54.3, size: 1.8 * NEW_EM, line: 0.8 },
  stats: { left: 26, right: 55, tops: [64, 69.7, 75.4], size: 1.35 * NEW_EM },
  rules: true,
};

const LAYOUTS: Record<OldCardEdition, OldCardLayout> = {
  'FIFA 15': {
    aspect: 0.7042,
    weight: 400,
    face: { x: 38.6, y: 13.6, w: 56.2 },
    rating: { x: 20.4, y: 15.3, size: 1.62 * EM, line: 0.55 },
    position: { x: 39.4, y: 15.7, size: 0.87 * EM, line: 1.25 },
    nation: { x: 14.8, y: 41.7, w: 20.7, h: 10 },
    club: { x: 14.8, y: 25.8, w: 20.7 },
    name: { x: 48.8, y: 4.6, size: 1.12 * EM, line: 1.2 },
    stats: { left: 17.8, right: 53.3, tops: [62, 71.2, 80.4], size: EM },
  },
  'FIFA 16': {
    aspect: 0.6324,
    weight: 500,
    face: { x: 35.5, y: 13, w: 59.4 },
    rating: { x: 27.2, y: 7.9, size: 1.84 * EM, line: 1.39 },
    position: { x: 27.2, y: 19, size: 1.05 * EM, line: 1.38 },
    nation: { x: 18.1, y: 40.3, w: 18.8, h: 8.7 },
    club: { x: 18.1, y: 28.5, w: 18.8 },
    name: { x: 50.3, y: 49, size: 1.12 * EM, line: 1.38 },
    stats: {
      left: 11.2,
      right: 56.2,
      tops: [57.3, 64.8, 72.7],
      size: 1.12 * EM,
    },
  },
  'FIFA 17': {
    aspect: 0.6504,
    weight: 500,
    face: { x: 35, y: 9.8, w: 62.5 },
    rating: { x: 28, y: 6.5, size: 1.97 * EM, line: 1.2 },
    position: { x: 28, y: 18.7, size: 1.18 * EM, line: 1.22 },
    nation: { x: 17.4, y: 40.7, w: 21.2, h: 8.9 },
    club: { x: 18.3, y: 27.2, w: 19.4 },
    name: { x: 50, y: 49, size: 1.18 * EM, line: 1.22 },
    stats: { left: 15, right: 52, tops: [60, 67.6, 75.2], size: 1.12 * EM },
  },
  'FIFA 18': {
    aspect: 0.6576,
    weight: 500,
    face: { x: 29, y: 7, w: 62.1 },
    rating: { x: 14, y: 11.7, size: 1.74 * EM, line: 1.21 },
    position: { x: 14, y: 22.6, size: EM, line: 1.2 },
    nation: { x: 6.6, y: 41.2, w: 14.8, h: 7.4 },
    club: { x: 5.1, y: 29.2, w: 17.8 },
    name: { x: 60.1, y: 47, size: 1.12 * EM, line: 1.2 },
    stats: { left: 31.4, right: 65.1, tops: [58, 65.4, 73.2], size: 1.12 * EM },
  },
  'FIFA 19': { ...NEWER, face: { ...NEWER.face, y: 13.5 } },
  'FIFA 20': NEWER,
  'FIFA 21': NEWER,
  'FIFA 22': NEWER,
  'FIFA 23': NEWER,
};

const STATS = ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'] as const;

const esc = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * The card as an SVG. `eraseRating` draws it with no rating at all, and
 * `erasePlayer` with no face and no name.
 */
export function oldCardSvg(input: {
  card: OldCardRow;
  /** PNG bytes: the SVG renderer draws a WebP layer as nothing. */
  layers: Record<OldCardLayer, Buffer>;
  eraseRating?: boolean;
  erasePlayer?: boolean;
  width?: number;
}): string {
  const { card, layers } = input;
  const at = LAYOUTS[card.edition];
  if (!at) throw new Error(`${card.key}: no layout for ${card.edition}`);
  for (const layer of ['frame', 'face', 'nation', 'club'] as const)
    if (!layers[layer]?.length)
      throw new Error(`${card.key}: the ${layer} layer is missing`);
  const W = input.width ?? 600;
  const H = Math.round(W / at.aspect);
  const px = (part: number) => +((part / 100) * W).toFixed(2);
  const py = (part: number) => +((part / 100) * H).toFixed(2);

  const image = (layer: OldCardLayer, box: BoxAt, align: string): string => {
    const h = box.h === undefined ? px(box.w) : py(box.h);
    return `<image x="${px(box.x)}" y="${py(box.y)}" width="${px(box.w)}" height="${h}" preserveAspectRatio="${align}" href="data:image/png;base64,${layers[layer].toString('base64')}"/>`;
  };
  const write = (
    value: string,
    slot: TextAt,
    fill: string,
    options: { start?: boolean; fit?: number } = {},
  ): string => {
    // A long name is drawn smaller, so it stays inside the card.
    const wide = value.length * slot.size * 0.5 * 100;
    const size =
      slot.size *
      W *
      (options.fit && wide > options.fit ? options.fit / wide : 1);
    const y = py(slot.y) + (slot.line * slot.size * W) / 2;
    return `<text x="${px(slot.x)}" y="${y.toFixed(2)}" font-family="ArchivoCondensed" font-weight="${at.weight}" font-size="${size.toFixed(2)}" fill="${fill}" text-anchor="${options.start ? 'start' : 'middle'}" dominant-baseline="central">${esc(value)}</text>`;
  };
  const rule = (x: number, y: number, w: number, h: number): string =>
    `<rect x="${px(x)}" y="${py(y)}" width="${w ? px(w) : 1.5}" height="${h ? py(h) : 1.5}" fill="${card.colours.position}" opacity="0.45"/>`;

  const parts = [
    `<image x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" href="data:image/png;base64,${layers.frame.toString('base64')}"/>`,
    ...(input.erasePlayer ? [] : [image('face', at.face, 'xMidYMin meet')]),
    image('nation', at.nation, 'xMidYMid meet'),
    image('club', at.club, 'xMidYMid meet'),
  ];
  if (!input.eraseRating)
    parts.push(write(String(card.rating), at.rating, card.colours.rating));
  parts.push(write(card.position, at.position, card.colours.position));
  if (!input.erasePlayer)
    parts.push(
      write(card.cardName.toUpperCase(), at.name, card.colours.name, {
        fit: 74,
      }),
    );
  STATS.forEach((label, index) => {
    parts.push(
      write(
        `${card.stats[index]} ${label}`,
        {
          x: index < 3 ? at.stats.left : at.stats.right,
          y: at.stats.tops[index % 3],
          size: at.stats.size,
          line: 1.1,
        },
        card.colours.stats,
        { start: true },
      ),
    );
  });
  if (at.rules)
    parts.push(
      rule(24.5, 34.3, 9, 0),
      rule(24.5, 42.4, 9, 0),
      rule(23, 61.8, 54, 0),
      rule(50, 63, 0, 18.6),
      rule(43, 84, 14, 0),
    );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

/** Where the rating is written, in pixels: the only part an erased card changes. */
export function oldCardRatingBox(
  edition: OldCardEdition,
  width = 600,
): { left: number; top: number; right: number; bottom: number } {
  const { rating, aspect } = LAYOUTS[edition];
  const height = Math.round(width / aspect);
  const size = rating.size * width;
  const x = (rating.x / 100) * width;
  const y = (rating.y / 100) * height + (rating.line * size) / 2;
  return {
    left: x - size,
    top: y - size * 0.7,
    right: x + size,
    bottom: y + size * 0.7,
  };
}

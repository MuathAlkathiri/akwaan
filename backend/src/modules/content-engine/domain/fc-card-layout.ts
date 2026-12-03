/**
 * Where everything sits on a composed FC card.
 *
 * Every number is a fraction of the 285x389 CSS box EA itself uses, and every
 * one was read from EA's own stylesheet rather than estimated from a picture.
 * `docs/content/fc-cards/fc_layout_spec.json` carries the same values with the
 * CSS rule quoted beside each; fc-card-layout.spec.ts fails if the two drift.
 */

export const FC_CARD_BOX = { w: 285, h: 389 } as const;

/** The frame art is drawn `object-fit: contain`, not stretched. */
export const FC_FRAME_NATURAL = { w: 256, h: 356 } as const;

export const FC_STAT_ORDER = [
  'pac',
  'sho',
  'pas',
  'dri',
  'def',
  'phy',
] as const;
export type FcStatSlot = (typeof FC_STAT_ORDER)[number];

export interface FcTextSlot {
  family: 'Archivo' | 'ArchivoCondensed';
  weight: 400 | 500;
  /** Font size as a fraction of box height. Line-height equals the size. */
  sizeFrac: number;
  /** Left edge and width of the centred box, as fractions of box width. */
  x: number;
  w: number;
  /** Top of the LINE BOX, as a fraction of box height. */
  y: number;
  trackingEm?: number;
}

export const FC_TYPOGRAPHY = {
  rating: {
    family: 'ArchivoCondensed',
    weight: 500,
    sizeFrac: 0.10797,
    x: 0.1614,
    y: 0.2057,
    w: 0.1754,
  },
  position: {
    family: 'ArchivoCondensed',
    weight: 500,
    sizeFrac: 0.05141,
    x: 0.1614,
    y: 0.3085,
    w: 0.1754,
  },
  name: {
    family: 'Archivo',
    weight: 500,
    sizeFrac: 0.0617,
    x: 0.1053,
    y: 0.6478,
    w: 0.7649,
    trackingEm: -0.03125,
  },
  statLabel: {
    family: 'ArchivoCondensed',
    weight: 400,
    sizeFrac: 0.03599,
    x: 0,
    y: 0.7147,
    w: 0.1179,
  },
  statValue: {
    family: 'ArchivoCondensed',
    weight: 500,
    sizeFrac: 0.05141,
    x: 0,
    y: 0.7506,
    w: 0.1179,
  },
} as const satisfies Record<string, FcTextSlot>;

/** Left edge of each of the six stat columns, as fractions of box width. */
export const FC_STAT_COLUMNS = [
  0.1376, 0.2555, 0.3734, 0.4912, 0.6091, 0.727,
] as const;

export const FC_INK = '#4a3a12';

/**
 * `.fc25-card .pid-pos{left:70px;right:30px;bottom:140px}` on a 285x389 card
 * puts a 185x185 square at (70,64). An earlier estimate of y=0.075 sat it
 * about 35px too high, which read as a face floating above the frame.
 */
export const FC_FACE = { x: 0.2456, y: 0.1645, w: 0.6491 } as const;

/**
 * `.fc25-card__details{top:315px;left:0;right:0;gap:5px}` with three cells of
 * `flex: 0 0 30px`, centred.
 */
export const FC_BADGE_ROW = {
  y: 0.8097,
  rowH: 0.0694,
  centresX: [0.3772, 0.5, 0.6228],
  flag: { w: 0.0982, h: 0.0437 },
  league: { w: 0.0947, h: 0.0694 },
  club: { w: 0.0912, h: 0.0668 },
} as const;

/**
 * The pills hang off the card's left and right edges, so the composed image is
 * wider than the card: the card sits centred inside a canvas with this much
 * bleed on each side (as a fraction of the card's own width). Without it the
 * overhanging art is clipped, which is a crop, not a design.
 * Widest extents today: playStyle x -0.068 on the left, skillWeakFoot x1 1.075
 * on the right. Nothing overhangs vertically.
 */
export const FC_CARD_BLEED = 0.08;

/** These four deliberately overhang the card edge, exactly as EA draws them. */
export const FC_PILLS = {
  altPosition: { x0: 0.913, x1: 1.064, y0: 0.2393, y1: 0.3037 },
  foot: { x0: 0.913, x1: 1.064, y0: 0.5399, y1: 0.606 },
  skillWeakFoot: { x0: 0.9, x1: 1.075, y0: 0.643, y1: 0.733 },
  playStyle: { x: -0.068, y: 0.5123, w: 0.129, h: 0.0889 },
} as const;

/**
 * The three right-hand pills are ours, not EA's: a real FC card shows no
 * alternate positions, skill moves or weak foot anywhere on it. futwiz draws
 * its own pills outside the card, and so do we — in Akwaan's plum on paper,
 * in the bleed margin, so the card itself stays exactly as EA draws it and
 * nobody mistakes our annotation for their design.
 */
export const FC_PILL_STYLE = {
  fill: '#4B4380',
  ink: '#FEFDFB',
  radiusOfHeight: 0.28,
  family: 'ArchivoCondensed',
  /** Font size as a fraction of the card's height. */
  size: 0.0334,
} as const;

/** Every slot a question may hide. D-113: a hidden slot is left empty. */
export const FC_MASKABLE = [
  'face',
  'name',
  'rating',
  'position',
  'altPositions',
  'foot',
  'skillWeakFoot',
  'playStyle',
  'clubBadge',
  'leagueLogo',
  'nationFlag',
  ...FC_STAT_ORDER,
] as const;
export type FcMaskSlot = (typeof FC_MASKABLE)[number];

/**
 * D-113 — the mask sets a question may draw from. Difficulty comes from the
 * set, not from the card type (D-103).
 */
export const FC_MASK_SETS = {
  'who-is-the-player': {
    easy: ['face', 'name'],
    medium: ['face', 'name', 'clubBadge'],
    hard: ['face', 'name', 'clubBadge', 'leagueLogo', 'nationFlag'],
  },
} as const;

export function isFcMaskSlot(value: unknown): value is FcMaskSlot {
  return (
    typeof value === 'string' &&
    (FC_MASKABLE as readonly string[]).includes(value)
  );
}

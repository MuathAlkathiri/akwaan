import {
  GOLD,
  INK,
  PUZZLE_FONT_FAMILY,
  W,
  round,
  shuffled,
} from './composed-kit';
import { seededRandom } from './composed-kit';
import { COMPOSED_ENTITY_PREFIX } from './content-identity.policy';
import { DrawnThing, bombNames, drawnThings, thingSvg } from './drawn-things';

/**
 * What the easier Puzzles families (owner, 2026-12-25) are drawn with: large
 * cards, big words, and drawn things measured by their ink.
 */
export const BLUE = '#2F6FE0';
export const GREEN = '#2FA866';
export const WHITE = '#FFFFFF';
export const SOFT = '#FFF3D6';

let index: ReadonlyMap<string, DrawnThing> | undefined;

/** One drawing by key. Unknown is a mistake in a list, so it throws. */
export function thing(key: string): DrawnThing {
  index ??= new Map(drawnThings().map((one) => [one.key, one]));
  const found = index.get(key);
  if (!found) throw new Error(`no drawing called "${key}"`);
  return found;
}

/** Names for the drawings `bomb-names.txt` leaves out, used only here. */
const MORE_NAMES: Record<string, readonly string[]> = {
  flamingo: ['فلامنغو', 'فلامنقو', 'فلامينغو', 'فلامنجو', 'فلامينقو'],
  koala: ['كوالا', 'كوال', 'دب كوالا'],
  deer: ['غزال', 'غزالة', 'أيل', 'ريم', 'ظبي'],
  goat: ['ماعز', 'عنز', 'عنزة', 'معزة', 'تيس', 'سخلة'],
  kangaroo: ['كنغر', 'كنقر', 'كنجر', 'كانغر', 'كنغرو'],
  gorilla: ['غوريلا', 'قوريلا', 'جوريلا'],
  hippo: ['فرس النهر', 'فرس نهر', 'سيد قشطة'],
  rhino: ['وحيد القرن', 'وحيد قرن', 'خرتيت', 'كركدن'],
  bee: ['نحلة', 'نحل'],
  crab: ['سرطان', 'سلطعون', 'كابوريا', 'قبقب', 'سرطان البحر'],
};

/** Every name a player may type for a drawing, the shown one first. */
export const namesOf = (key: string): string[] => [
  ...(MORE_NAMES[key] ?? bombNames().get(key) ?? [thing(key).ar]),
];

export const label = (
  value: string | number,
  x: number,
  y: number,
  size: number,
  fill = INK,
): string =>
  // Kufi sits high on its line: a third of the size down centres it.
  `<text x="${round(x)}" y="${round(y + size * 0.35)}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="${round(size)}" fill="${fill}">${value}</text>`;

export const card = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill = WHITE,
): string =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="24" fill="${fill}" stroke="${INK}" stroke-width="6"/>`;

/** The drawing with its ink `height` tall, standing on `bottom`. */
export function standing(
  key: string,
  cx: number,
  bottom: number,
  height: number,
): string {
  const { body, box } = thing(key);
  const [x, y, width, tall] = box;
  const scale = height / tall;
  const four = (value: number) => Math.round(value * 10_000) / 10_000;
  return `<g data-thing="${key}" data-height="${round(height)}" fill="none" transform="translate(${round(cx - (x + width / 2) * scale)} ${round(bottom - (y + tall) * scale)}) scale(${four(scale)})">${body}</g>`;
}

export const drawn = (key: string, cx: number, cy: number, size: number) =>
  `<g data-thing="${key}">${thingSvg(thing(key), cx, cy, size)}</g>`;

/** Drawings in a row of cards, right to left as the page is read. */
export function cardRow(keys: readonly string[], size = 230): string {
  const slot = 1080 / keys.length;
  const height = Math.min(400, slot + 60);
  return keys
    .map((key, at) => {
      const cx = W - 60 - slot * (at + 0.5);
      return (
        card(cx - slot / 2 + 12, 337 - height / 2, slot - 24, height) +
        drawn(key, cx, 337, Math.min(size, slot - 60))
      );
    })
    .join('');
}

/** Letters on tiles, right to left. An empty letter is an empty gold tile. */
export function letterTiles(letters: readonly string[], cy = 337): string {
  const gap = 18;
  const size = Math.min(
    190,
    (1090 - (letters.length - 1) * gap) / letters.length,
  );
  const right = (W + letters.length * (size + gap) - gap) / 2;
  return letters
    .map((letter, at) => {
      const x = right - at * (size + gap) - size;
      return (
        `<rect data-tile="${letter}" x="${round(x)}" y="${round(cy - size / 2)}" width="${round(size)}" height="${round(size)}" rx="24" fill="${letter ? WHITE : SOFT}" stroke="${INK}" stroke-width="6"/>` +
        label(letter, x + size / 2, cy - size * 0.04, size * 0.52)
      );
    })
    .join('');
}

export const goldPill = (
  value: string,
  x: number,
  y: number,
  width: number,
  height: number,
  size: number,
): string =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="20" fill="${GOLD}"/>` +
  label(value, x + width / 2, y + height / 2, size);

/** Where an item sits among the batch's items of its family and template. */
export interface DrawPlace {
  seed: string;
  ordinal: number;
  usedEntityIds?: readonly string[];
}

/** The id a stored item of a one-time list carries. */
export const onceEntityId = (familyKey: string, itemKey: string): string =>
  `${COMPOSED_ENTITY_PREFIX}${familyKey}:${itemKey}`;

/**
 * The next entry of a list for this place in the batch: the list is shuffled
 * once a job and walked, so a batch repeats nothing until the list runs out,
 * and what the library already holds comes last.
 */
export function nextOf<T>(
  items: readonly T[],
  /** The list's own name, so that two lists of a batch are not in step. */
  name: string,
  seed: string,
  place?: DrawPlace,
  entityOf?: (item: T) => string,
  /** Entries of one group (one answer) are spread as far apart as they go. */
  groupOf?: (item: T) => string,
): T {
  if (!items.length) throw new Error('nothing to draw from');
  const order = shuffled(items, seededRandom(`${place?.seed ?? seed}:${name}`));
  if (!place) return order[0];
  const used = new Set(place.usedEntityIds);
  const stale = (item: T) => Boolean(entityOf && used.has(entityOf(item)));
  const line = [
    ...inRounds(
      order.filter((item) => !stale(item)),
      groupOf,
    ),
    ...inRounds(order.filter(stale), groupOf),
  ];
  return line[place.ordinal % line.length];
}

/** Every group's first entry, then every group's second, and so on. */
function inRounds<T>(items: readonly T[], groupOf?: (item: T) => string): T[] {
  if (!groupOf) return [...items];
  const seen = new Map<string, number>();
  const rounds: T[][] = [];
  for (const item of items) {
    const round = seen.get(groupOf(item)) ?? 0;
    seen.set(groupOf(item), round + 1);
    (rounds[round] ??= []).push(item);
  }
  return rounds.flat();
}

/**
 * The same walk where several templates share one list: the job deals the
 * list out between them, so two templates of a batch never land on one entry.
 */
export function dealtOf<T>(
  items: readonly T[],
  hand: number,
  hands: number,
  name: string,
  seed: string,
  place?: DrawPlace,
  entityOf?: (item: T) => string,
): T {
  const deck = shuffled(items, seededRandom(`${place?.seed ?? seed}:${name}`));
  return nextOf(
    deck.filter((_, at) => at % hands === hand),
    `${name}:${hand}`,
    seed,
    place,
    entityOf,
  );
}

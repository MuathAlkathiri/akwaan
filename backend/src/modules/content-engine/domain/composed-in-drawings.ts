import type { ComposedBombItem } from './composed-bomb';
import { type BatchPlace, walk } from './composed-football';
import {
  GOLD,
  H,
  INK,
  PUZZLE_FONT_FAMILY,
  W,
  frame,
  round,
} from './composed-kit';
import { COMPOSED_ENTITY_PREFIX } from './content-identity.policy';
import { drawnThings, thingSvg } from './drawn-things';
import { DRAWN_TITLES } from './drawn-titles.data';

/**
 * «الفيلم بالرسمات» and «الأغنية بالرسمات» (owner, 2026-12-26): two or three
 * drawings that say a title, and the title is the answer.
 */
export const IN_DRAWINGS_FAMILIES = [
  'film-in-drawings',
  'song-in-drawings',
] as const;
export type InDrawingsFamily = (typeof IN_DRAWINGS_FAMILIES)[number];
export const IN_DRAWINGS_VARIANTS = ['drawings'] as const;

/** One title of the list, in the one Scope that asks it. */
export interface DrawnTitle {
  key: string;
  family: InDrawingsFamily;
  scope: string;
  title: string;
  accepted: readonly string[];
  /**
   * Read from the right: a drawn thing's key, one of `GLYPHS`, `=text` for a
   * number, or `big:`/`small:` before a glyph that shows its size.
   */
  drawings: readonly string[];
  level: 'easy' | 'medium' | 'hard';
}

export const isInDrawingsFamily = (
  familyKey: string | null | undefined,
): familyKey is InDrawingsFamily =>
  (IN_DRAWINGS_FAMILIES as readonly string[]).includes(familyKey ?? '');

const answerKeyOf = (card: DrawnTitle) => `${card.family}-${card.key}`;

/** The id a stored question carries (`composed-visual.service.ts`). */
export const drawnTitleEntityId = (card: DrawnTitle): string =>
  `${COMPOSED_ENTITY_PREFIX}bomb:${answerKeyOf(card)}`;

const titlesOf = (
  family: string,
  scopeKey?: string,
  used?: ReadonlySet<string>,
) =>
  DRAWN_TITLES.filter(
    (card) =>
      card.family === family &&
      card.scope === scopeKey &&
      !used?.has(drawnTitleEntityId(card)),
  );

/** How many titles of a Scope were never asked. */
export const drawnTitlesLeft = (
  family: string,
  scopeKey: string,
  used: ReadonlySet<string>,
): number => titlesOf(family, scopeKey, used).length;

/** The signs the drawn library does not hold, in a 100-wide box. */
const GLYPHS: Record<string, string> = {
  heart:
    '<path d="M50 88 C10 58 4 38 12 24 C22 8 42 12 50 30 C58 12 78 8 88 24 C96 38 90 58 50 88 Z" fill="#D8493F"/>',
  eye: `<path d="M4 50 Q50 6 96 50 Q50 94 4 50 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="50" r="20" fill="#7A4A22"/><circle cx="50" cy="50" r="10" fill="${INK}"/>`,
  'black-eye': `<path d="M4 50 Q50 6 96 50 Q50 94 4 50 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="50" r="21" fill="#000000"/><circle cx="43" cy="43" r="5" fill="#FFFFFF"/>`,
  star: `<path d="M50 5 L62 38 L97 38 L69 59 L79 93 L50 73 L21 93 L31 59 L3 38 L38 38 Z" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>`,
  lightning: `<path d="M60 4 L18 56 L46 56 L36 96 L82 40 L54 40 Z" fill="${GOLD}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
};

const SIZE = { big: 1.3, small: 0.42, plain: 1 } as const;

/** One drawing of the row, centred on its point. */
function drawingSvg(name: string, cx: number, cy: number, size: number) {
  if (name.startsWith('=')) {
    // As large as its box lets the whole number be.
    const font = Math.min(size, (size * 1.55) / (name.length - 1));
    return `<text x="${round(cx)}" y="${round(cy + font * 0.36)}" font-family="${PUZZLE_FONT_FAMILY}" font-size="${round(font)}" font-weight="700" text-anchor="middle" fill="${INK}">${name.slice(1)}</text>`;
  }
  const sized = /^(big|small):(.+)$/.exec(name);
  const key = sized ? sized[2] : name;
  const box = size * SIZE[(sized?.[1] ?? 'plain') as keyof typeof SIZE];
  if (GLYPHS[key])
    return `<g transform="translate(${round(cx - box / 2)} ${round(cy - box / 2)}) scale(${round(box) / 100})">${GLYPHS[key]}</g>`;
  const thing = drawnThings().find((entry) => entry.key === key);
  if (!thing) throw new Error(`drawn title: no drawing named «${key}»`);
  return thingSvg(thing, round(cx), round(cy), round(box));
}

const PROMPTS: Record<InDrawingsFamily, string> = {
  'film-in-drawings': 'وش الفيلم؟',
  'song-in-drawings': 'وش الأغنية؟',
};
/** سبيستون holds cartoon openings: the title is the cartoon's. */
const promptOf = (card: DrawnTitle) =>
  card.scope === 'spacetoon' ? 'شارة أي كرتون؟' : PROMPTS[card.family];

/**
 * One title of the Scope, or null where the Scope has none. The titles the
 * library does not hold are drawn first, each once, as the flags are.
 */
export function composeInDrawings(
  family: InDrawingsFamily,
  seed: string,
  scopeKey?: string,
  variantKey: string = IN_DRAWINGS_VARIANTS[0],
  place?: BatchPlace,
): ComposedBombItem | null {
  const all = titlesOf(family, scopeKey);
  if (!all.length) return null;
  const left = titlesOf(family, scopeKey, new Set(place?.usedEntityIds));
  const card = walk(
    place && place.ordinal < left.length ? left : all,
    place,
    `${seed}:${family}`,
  );
  const count = card.drawings.length;
  const size = count === 1 ? 420 : count === 2 ? 350 : 280;
  const step = size + 60;
  const body = card.drawings
    .map((name, index) =>
      drawingSvg(name, W / 2 + ((count - 1) / 2 - index) * step, H / 2, size),
    )
    .join('');
  return {
    familyKey: family,
    answerKey: answerKeyOf(card),
    variantKey,
    variant: `${variantKey}:${card.key}`,
    prompt: promptOf(card),
    acceptedAnswers: [...card.accepted],
    altText: 'رسمات تدل على اسم',
    concept: `${family}:${card.key}`,
    factualClaim: `الرسمات تدل على «${card.title}»`,
    svg: frame(body),
    difficulty: card.level,
  };
}

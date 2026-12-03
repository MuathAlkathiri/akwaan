export const FC_EDITIONS = ['fc26', 'fc27'] as const;
export const FC_RARITIES = ['gold-rare', 'icon'] as const;
export const FC_OUTFIELD_POSITIONS = [
  'ST',
  'CF',
  'LW',
  'RW',
  'CAM',
  'LM',
  'RM',
  'CM',
  'CDM',
  'LWB',
  'RWB',
  'LB',
  'RB',
  'CB',
] as const;
export const FC_STAT_KEYS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const;
export const FC_CARD_ERROR = {
  FIELD_MISSING: 'FC_CARD_FIELD_MISSING',
  RATING_OUT_OF_RANGE: 'FC_CARD_RATING_OUT_OF_RANGE',
  STATS_SHAPE_INVALID: 'FC_CARD_STATS_SHAPE_INVALID',
  POSITION_INVALID: 'FC_CARD_POSITION_INVALID',
  GOALKEEPER_OUT_OF_SCOPE: 'FC_CARD_GOALKEEPER_OUT_OF_SCOPE',
  PLAYSTYLES_BEFORE_FC24: 'FC_CARD_PLAYSTYLES_BEFORE_FC24',
  FRAME_UNRESOLVED: 'FC_CARD_FRAME_UNRESOLVED',
} as const;
export type FcCardProblem = (typeof FC_CARD_ERROR)[keyof typeof FC_CARD_ERROR];
export type FcEdition = (typeof FC_EDITIONS)[number];
export type FcRarity = (typeof FC_RARITIES)[number];
export type FcStatKey = (typeof FC_STAT_KEYS)[number];

export interface FcCardRecord {
  cardId: string;
  edition: FcEdition;
  rarity: FcRarity;
  frameFile: string;
  playerId: string;
  nationId: string;
  leagueId: string;
  clubId: string;
  name: string;
  /**
   * The player's full name, read from the card page (DATA.md). Optional
   * while Data collects it: `name` is the card's short label («Muller» is
   * Gerd Müller, and «Henry» labels two different FC27 cards).
   */
  fullName?: string;
  rating: number;
  position: string;
  altPositions: string[];
  stats: Record<FcStatKey, number>;
  playStyles: Array<{ key: string; plus: boolean }>;
  skillMoves: number;
  weakFoot: number;
  foot: 'L' | 'R';
  source: string;
  readAt: string;
}

const integerBetween = (value: unknown, min: number, max: number): boolean =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max;
const nonempty = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim();
const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

export function isFcEdition(value: unknown): value is FcEdition {
  return FC_EDITIONS.includes(value as FcEdition);
}
export function isFcRarity(value: unknown): value is FcRarity {
  return FC_RARITIES.includes(value as FcRarity);
}

/** A missing or unread field rejects the whole card. GK wins before stat checks. */
/**
 * An EA card face displays PlayStyle+ icons only, never ordinary PlayStyles,
 * and most base Gold cards carry none. So an EMPTY playStyles list is a fact
 * about the card, not a missing field, and must not be treated as a gap.
 * The field itself is still required: absent or malformed is FIELD_MISSING.
 */
export function fcCardProblems(value: unknown): FcCardProblem[] {
  const card = record(value);
  if (!card) return [FC_CARD_ERROR.FIELD_MISSING];
  if (card.position === 'GK') return [FC_CARD_ERROR.GOALKEEPER_OUT_OF_SCOPE];
  const problems = new Set<FcCardProblem>();
  const requiredStrings = [
    'cardId',
    'edition',
    'rarity',
    'frameFile',
    'playerId',
    'nationId',
    'leagueId',
    'clubId',
    'name',
    'position',
    'foot',
    'source',
    'readAt',
  ];
  if (
    requiredStrings.some((key) => !nonempty(card[key])) ||
    !Array.isArray(card.altPositions) ||
    !Array.isArray(card.playStyles) ||
    !record(card.stats) ||
    card.skillMoves === undefined ||
    card.weakFoot === undefined ||
    card.rating === undefined
  )
    problems.add(FC_CARD_ERROR.FIELD_MISSING);
  if (card.fullName !== undefined && !nonempty(card.fullName))
    problems.add(FC_CARD_ERROR.FIELD_MISSING);
  if (
    !integerBetween(card.rating, 1, 99) ||
    !integerBetween(card.skillMoves, 1, 5) ||
    !integerBetween(card.weakFoot, 1, 5)
  )
    problems.add(FC_CARD_ERROR.RATING_OUT_OF_RANGE);
  const stats = record(card.stats);
  if (
    !stats ||
    Object.keys(stats).length !== FC_STAT_KEYS.length ||
    FC_STAT_KEYS.some((key) => !integerBetween(stats[key], 1, 99))
  ) {
    problems.add(FC_CARD_ERROR.STATS_SHAPE_INVALID);
  }
  if (
    !FC_OUTFIELD_POSITIONS.includes(
      card.position as (typeof FC_OUTFIELD_POSITIONS)[number],
    ) ||
    !Array.isArray(card.altPositions) ||
    card.altPositions.some(
      (position) => !FC_OUTFIELD_POSITIONS.includes(position),
    ) ||
    (card.foot !== 'L' && card.foot !== 'R')
  ) {
    problems.add(FC_CARD_ERROR.POSITION_INVALID);
  }
  if (
    typeof card.edition === 'string' &&
    /^fc(?:0[0-9]|1[0-9]|2[0-3])$/.test(card.edition) &&
    Array.isArray(card.playStyles) &&
    card.playStyles.length > 0
  ) {
    problems.add(FC_CARD_ERROR.PLAYSTYLES_BEFORE_FC24);
  }
  if (
    !isFcEdition(card.edition) ||
    !isFcRarity(card.rarity) ||
    !nonempty(card.cardId) ||
    !/^fc\d{2}:\d+$/.test(card.cardId) ||
    !Array.isArray(card.playStyles) ||
    card.playStyles.some(
      (style) =>
        !record(style) ||
        !nonempty(style.key) ||
        typeof style.plus !== 'boolean',
    ) ||
    !/^https:\/\//.test(String(card.source ?? '')) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(String(card.readAt ?? ''))
  ) {
    problems.add(FC_CARD_ERROR.FIELD_MISSING);
  }
  if (
    !nonempty(card.frameFile) ||
    !isFcEdition(card.edition) ||
    !isFcRarity(card.rarity) ||
    !/^(fc26\/items\/(?:gold-rare|12)|fc27\/items\/(?:1_3|12))\.png$/.test(
      card.frameFile,
    )
  ) {
    problems.add(FC_CARD_ERROR.FRAME_UNRESOLVED);
  } else if (
    (card.rarity === 'icon') !== card.frameFile.endsWith('/12.png') ||
    !card.frameFile.startsWith(`${card.edition}/`)
  ) {
    problems.add(FC_CARD_ERROR.FRAME_UNRESOLVED);
  }
  return [...problems];
}

export function isFcCardRecord(value: unknown): value is FcCardRecord {
  return fcCardProblems(value).length === 0;
}

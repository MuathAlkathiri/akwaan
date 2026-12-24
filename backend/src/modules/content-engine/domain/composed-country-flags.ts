import type { ComposedBombItem } from './composed-bomb';
import { type BatchPlace, walk } from './composed-football';
import { W, H, frame } from './composed-kit';
import { COMPOSED_ENTITY_PREFIX } from './content-identity.policy';
import { COUNTRY_FLAG_CARDS } from './country-flag-cards.data';
import { wholeFlagSvg } from './country-flags';

/** One flag of the reviewed list, `content-sources/world/flags.json`. */
export interface CountryFlagCard {
  /** The country's code, and its file in `assets/flags/4x3`. */
  iso2: string;
  scope: string;
  name: string;
  accepted: readonly string[];
  level: 'easy' | 'medium' | 'hard';
  tags: readonly string[];
}

export const COUNTRY_FLAG_FAMILY = 'country-flag';

/** The one variant: the flag as it is, and its country is the answer. */
export const COUNTRY_FLAG_VARIANTS = ['whole-flag'] as const;

const answerKeyOf = (card: CountryFlagCard) => `flag-${card.iso2}`;

/** The id a stored flag question carries (`composed-visual.service.ts`). */
export const countryFlagEntityId = (card: CountryFlagCard): string =>
  `${COMPOSED_ENTITY_PREFIX}bomb:${answerKeyOf(card)}`;

const flagsOf = (scopeKey?: string, used?: ReadonlySet<string>) =>
  COUNTRY_FLAG_CARDS.filter(
    (card) => card.scope === scopeKey && !used?.has(countryFlagEntityId(card)),
  );

/** How many flags of a Scope were never asked. */
export const countryFlagsLeft = (
  scopeKey: string,
  used: ReadonlySet<string>,
): number => flagsOf(scopeKey, used).length;

/** The flag's box: as tall as the picture allows, in its middle. */
const WIDTH = 800;
const BOX = { x: (W - WIDTH) / 2, y: (H - (WIDTH * 3) / 4) / 2, width: WIDTH };

/**
 * «علم الدولة»: one whole flag with nothing written on it, and the answer is
 * its country. Declines in a Scope with no flags.
 *
 * The flags the library does not hold are drawn first, each once. Past the
 * last of them one comes again, and the duplicate check refuses it.
 */
export function composeCountryFlag(
  seed: string,
  scopeKey?: string,
  variantKey: string = COUNTRY_FLAG_VARIANTS[0],
  place?: BatchPlace,
): ComposedBombItem | null {
  const all = flagsOf(scopeKey);
  if (!all.length) return null;
  const left = flagsOf(scopeKey, new Set(place?.usedEntityIds));
  const card = walk(
    place && place.ordinal < left.length ? left : all,
    place,
    `${seed}:country-flag`,
  );
  const answerKey = answerKeyOf(card);
  const flag = wholeFlagSvg(card.iso2, BOX, answerKey);
  if (!flag) return null;
  return {
    familyKey: COUNTRY_FLAG_FAMILY,
    answerKey,
    variantKey,
    variant: `${variantKey}:${card.iso2}`,
    prompt: 'علم أي دولة؟',
    acceptedAnswers: [...card.accepted],
    altText: 'علم دولة',
    concept: `country-flag:${card.iso2}`,
    factualClaim: `هذا علم ${card.name}`,
    svg: frame(flag),
    drawTags: card.tags,
    difficulty: card.level,
  };
}

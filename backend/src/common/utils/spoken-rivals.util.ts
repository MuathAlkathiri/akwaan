import { COUNTRY_NAMES, CURRENCY_NAMES } from './country-answer-names.data';

/**
 * What else a spoken answer could be the name of (عالم الدول, 2026-12-25).
 *
 * A Bomb item is told apart from the other items of its run, but the mistake a
 * player makes over a flag is a country that is not in the run: Iceland for
 * Ireland, North Korea for South Korea. An item answered with a country, or
 * with a currency, is therefore told apart from all the others of its kind.
 */
export type SpokenRivals = 'country' | 'currency';

const NAMES: Record<SpokenRivals, readonly string[]> = {
  country: COUNTRY_NAMES,
  currency: CURRENCY_NAMES,
};

/** Only items whose bank tagged them: every other World is judged as before. */
export function spokenRivalsOf(
  acceptedAnswers: readonly string[],
  drawTags: readonly string[] | undefined,
): SpokenRivals | undefined {
  if (!drawTags?.length) return undefined;
  return (['country', 'currency'] as const).find((kind) =>
    NAMES[kind].includes(acceptedAnswers[0]),
  );
}

export const rivalNamesOf = (
  rivals: SpokenRivals | undefined,
): readonly string[] => (rivals ? NAMES[rivals] : []);

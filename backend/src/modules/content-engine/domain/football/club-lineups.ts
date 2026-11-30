/**
 * Club elevens, by nationality — the data «خمّن النادي من جنسيات لاعبيه» is
 * drawn from.
 *
 * A match, never a season. "Barcelona's 2010/11 eleven" has no single
 * authoritative answer because it changed every week, and an eleven picked
 * without one is a judgement dressed as a fact; a named match's starting
 * eleven is in its own report. That is the same reason MATCH_LINEUPS records
 * matches rather than squads.
 *
 * The family is the lineup itself with each player's nationality standing
 * where his name would be — Real Madrid's eleven becomes two Brazilians and a
 * Frenchman in their own positions. Owner, 2026-11-30, setting the rule: the
 * eleven need not be varied. Nine of one country and two of another is a fine
 * card; a club's foreigners are where the recognition lives, and eight Saudis
 * with three imports is exactly the shape a Saudi Scope has.
 *
 * The one thing that cannot be drawn is eleven of a single nationality: with
 * no contrast the picture carries nothing to read, and that is the whole of
 * what `clubLineupProblems` refuses on this count. An earlier version of this
 * file demanded five countries and a singleton — my invention, not the
 * mechanic's, and it would have thrown out most of the clubs the family
 * exists for.
 *
 * `countries` are ISO 3166-1 alpha-2, lowercase, as `assets/flags` names
 * them, with `gb-eng`, `gb-sct`, `gb-wls` and `gb-nir` for the home nations.
 * The order is the drawing's order: goalkeeper first, then each band out to
 * the attack, matching `bands`.
 *
 * The nationality is the one the player represented at international level,
 * or their stated one where they represented nobody — not their birthplace.
 * Djimi Traoré was born in France and played for Mali, and a card that flies
 * the wrong flag over him is wrong even though every other name is right.
 */

export interface ClubLineup {
  /** The answer, in Arabic. */
  club: string;
  /** Which Scope's catalogue this belongs to. */
  scopeKey: string;
  /** The match, in Arabic — shown on the card, and it names no club. */
  occasion: string;
  /** Flag codes, goalkeeper first, eleven of them. */
  countries: readonly string[];
  /** Band sizes, e.g. [1, 4, 3, 1, 2]. Must sum to eleven. */
  bands: readonly number[];
  /** Where the eleven and their nationalities were read. */
  source: string;
  /** The day it was read, ISO. */
  asOf: string;
}

export const CLUB_LINEUPS: readonly ClubLineup[] = [
  {
    club: 'ميلان',
    scopeKey: 'champions-league',
    occasion: 'نهائي دوري أبطال أوروبا',
    // Dida, Cafu, Stam, Nesta, Maldini, Gattuso, Pirlo, Seedorf, Kaká,
    // Shevchenko, Crespo.
    countries: [
      'br',
      'br',
      'nl',
      'it',
      'it',
      'it',
      'it',
      'nl',
      'br',
      'ua',
      'ar',
    ],
    bands: [1, 4, 3, 1, 2],
    source: 'https://en.wikipedia.org/wiki/2005_UEFA_Champions_League_final',
    asOf: '2026-11-30',
  },
];

/**
 * Why an eleven may not be drawn.
 *
 * Correct by construction, like every other composer here — but the bar is
 * the owner's, not a stricter one of mine: an eleven all of one nationality
 * has no contrast to read, and everything else is a card.
 */
export function clubLineupProblems(lineup: ClubLineup): string[] {
  const problems: string[] = [];
  const where = lineup.club;

  if (lineup.countries.length !== 11) {
    problems.push(`${where}: ${lineup.countries.length} countries, not eleven`);
  }
  const banded = lineup.bands.reduce((sum, band) => sum + band, 0);
  if (banded !== lineup.countries.length) {
    problems.push(
      `${where}: bands hold ${banded} of ${lineup.countries.length}`,
    );
  }
  if (lineup.bands.some((band) => band < 1)) {
    problems.push(`${where}: an empty band`);
  }

  const counts = new Map<string, number>();
  for (const country of lineup.countries) {
    counts.set(country, (counts.get(country) ?? 0) + 1);
  }
  if (counts.size < 2) {
    problems.push(
      `${where}: eleven of one nationality, so the flags say nothing the club does not`,
    );
  }

  for (const country of counts.keys()) {
    if (!/^[a-z]{2}(-[a-z]{3})?$/.test(country)) {
      problems.push(`${where}: "${country}" is not a flag code`);
    }
  }

  if (!lineup.source.startsWith('https://')) {
    problems.push(`${where}: no source`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lineup.asOf)) {
    problems.push(`${where}: no read date`);
  }
  return problems;
}

/** The elevens of one Scope that may actually be drawn. */
export const drawableClubLineups = (
  scopeKey: string | undefined,
): readonly ClubLineup[] =>
  CLUB_LINEUPS.filter(
    (lineup) =>
      lineup.scopeKey === scopeKey && clubLineupProblems(lineup).length === 0,
  );

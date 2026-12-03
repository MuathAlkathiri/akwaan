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
  {
    club: 'ليفربول',
    scopeKey: 'champions-league',
    occasion: 'نهائي دوري أبطال أوروبا 2022',
    countries: [
      'br',
      'gb-eng',
      'fr',
      'nl',
      'gb-sct',
      'gb-eng',
      'br',
      'es',
      'eg',
      'sn',
      'co',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_UEFA_Champions_League_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'ريال مدريد',
    scopeKey: 'champions-league',
    occasion: 'نهائي دوري أبطال أوروبا 2022',
    countries: [
      'be',
      'es',
      'br',
      'at',
      'fr',
      'hr',
      'br',
      'de',
      'uy',
      'fr',
      'br',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_UEFA_Champions_League_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'تشيلسي',
    scopeKey: 'champions-league',
    occasion: 'نهائي دوري أبطال أوروبا 2021',
    countries: [
      'sn',
      'es',
      'br',
      'de',
      'gb-eng',
      'gb-eng',
      'it',
      'fr',
      'de',
      'gb-eng',
      'de',
    ],
    bands: [1, 3, 4, 2, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2021_UEFA_Champions_League_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'بايرن ميونخ',
    scopeKey: 'champions-league',
    occasion: 'نهائي دوري أبطال أوروبا 2020',
    countries: [
      'de',
      'de',
      'de',
      'at',
      'ca',
      'es',
      'de',
      'de',
      'de',
      'fr',
      'pl',
    ],
    bands: [1, 4, 2, 3, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2020_UEFA_Champions_League_final&action=raw&section=14',
    asOf: '2026-12-01',
  },
  {
    club: 'برشلونة',
    scopeKey: 'champions-league',
    occasion: 'نهائي دوري أبطال أوروبا 2015',
    countries: [
      'de',
      'br',
      'es',
      'ar',
      'es',
      'hr',
      'es',
      'es',
      'ar',
      'uy',
      'br',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2015_UEFA_Champions_League_final&action=raw&section=16',
    asOf: '2026-12-01',
  },
  {
    club: 'إشبيلية',
    scopeKey: 'uefa-super-cup',
    occasion: 'كأس السوبر الأوروبي 2023',
    countries: [
      'ma',
      'es',
      'fr',
      'rs',
      'ar',
      'es',
      'hr',
      'ar',
      'es',
      'ar',
      'ma',
    ],
    bands: [1, 4, 2, 3, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_UEFA_Super_Cup&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'آينتراخت فرانكفورت',
    scopeKey: 'uefa-super-cup',
    occasion: 'كأس السوبر الأوروبي 2022',
    countries: [
      'de',
      'ml',
      'br',
      'fr',
      'de',
      'ch',
      'de',
      'de',
      'jp',
      'co',
      'dk',
    ],
    bands: [1, 3, 4, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_UEFA_Super_Cup&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'فياريال',
    scopeKey: 'uefa-super-cup',
    occasion: 'كأس السوبر الأوروبي 2021',
    countries: [
      'es',
      'ar',
      'es',
      'es',
      'es',
      'es',
      'fr',
      'es',
      'es',
      'es',
      'sn',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2021_UEFA_Super_Cup&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'أتلتيكو مدريد',
    scopeKey: 'uefa-super-cup',
    occasion: 'كأس السوبر الأوروبي 2018',
    countries: [
      'si',
      'es',
      'me',
      'uy',
      'fr',
      'fr',
      'es',
      'es',
      'es',
      'es',
      'fr',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=2018_UEFA_Super_Cup&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'فيورنتينا',
    scopeKey: 'serie-a',
    occasion: 'نهائي كأس إيطاليا 2023',
    countries: [
      'it',
      'br',
      'ar',
      'rs',
      'it',
      'ma',
      'it',
      'fr',
      'it',
      'ar',
      'br',
    ],
    bands: [1, 4, 2, 3, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_Coppa_Italia_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'إنتر',
    scopeKey: 'serie-a',
    occasion: 'نهائي كأس إيطاليا 2023',
    countries: [
      'si',
      'it',
      'it',
      'it',
      'hr',
      'it',
      'tr',
      'nl',
      'it',
      'ar',
      'ba',
    ],
    bands: [1, 3, 3, 2, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_Coppa_Italia_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'يوفنتوس',
    scopeKey: 'serie-a',
    occasion: 'نهائي كأس إيطاليا 2022',
    countries: [
      'it',
      'br',
      'nl',
      'it',
      'br',
      'co',
      'ch',
      'fr',
      'it',
      'ar',
      'rs',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_Coppa_Italia_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'أتالانتا',
    scopeKey: 'serie-a',
    occasion: 'نهائي كأس إيطاليا 2021',
    countries: [
      'it',
      'it',
      'ar',
      'ar',
      'nl',
      'ch',
      'nl',
      'de',
      'ua',
      'it',
      'co',
    ],
    bands: [1, 3, 4, 2, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2021_Coppa_Italia_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'نابولي',
    scopeKey: 'serie-a',
    occasion: 'نهائي كأس إيطاليا 2020',
    countries: [
      'it',
      'it',
      'rs',
      'sn',
      'pt',
      'es',
      'de',
      'pl',
      'es',
      'be',
      'it',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2020_Coppa_Italia_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'لاتسيو',
    scopeKey: 'serie-a',
    occasion: 'نهائي كأس إيطاليا 2019',
    countries: [
      'al',
      'br',
      'it',
      'ao',
      'me',
      'it',
      'br',
      'es',
      'ba',
      'it',
      'ar',
    ],
    bands: [1, 3, 5, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=2019_Coppa_Italia_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'ريال مدريد',
    scopeKey: 'la-liga',
    occasion: 'نهائي كأس ملك إسبانيا 2023',
    countries: [
      'be',
      'es',
      'br',
      'at',
      'fr',
      'fr',
      'uy',
      'de',
      'br',
      'fr',
      'br',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_Copa_del_Rey_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'أوساسونا',
    scopeKey: 'la-liga',
    occasion: 'نهائي كأس ملك إسبانيا 2023',
    countries: [
      'es',
      'es',
      'es',
      'es',
      'es',
      'es',
      'es',
      'es',
      'es',
      'hr',
      'ma',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_Copa_del_Rey_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'ريال بيتيس',
    scopeKey: 'la-liga',
    occasion: 'نهائي كأس ملك إسبانيا 2022',
    countries: [
      'cl',
      'es',
      'ar',
      'es',
      'es',
      'ar',
      'pt',
      'es',
      'fr',
      'es',
      'es',
    ],
    bands: [1, 4, 2, 3, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_Copa_del_Rey_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'فالنسيا',
    scopeKey: 'la-liga',
    occasion: 'نهائي كأس ملك إسبانيا 2022',
    countries: [
      'ge',
      'fr',
      'br',
      'py',
      'gp',
      'es',
      'es',
      'gn',
      'es',
      'pt',
      'es',
    ],
    bands: [1, 3, 4, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_Copa_del_Rey_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'إشبيلية',
    scopeKey: 'la-liga',
    occasion: 'نهائي كأس ملك إسبانيا 2018',
    countries: [
      'es',
      'es',
      'ar',
      'fr',
      'es',
      'fr',
      'ar',
      'es',
      'it',
      'ar',
      'co',
    ],
    bands: [1, 4, 2, 3, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2018_Copa_del_Rey_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'برشلونة',
    scopeKey: 'la-liga',
    occasion: 'نهائي كأس ملك إسبانيا 2018',
    countries: [
      'nl',
      'es',
      'es',
      'fr',
      'es',
      'br',
      'hr',
      'es',
      'es',
      'ar',
      'uy',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=2018_Copa_del_Rey_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'الهلال',
    scopeKey: 'saudi-league',
    occasion: 'نهائي كأس الملك 2023',
    countries: [
      'sa',
      'sa',
      'kr',
      'sa',
      'sa',
      'sa',
      'pe',
      'sa',
      'ml',
      'ar',
      'br',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_King_Cup_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'الوحدة',
    scopeKey: 'saudi-league',
    occasion: 'نهائي كأس الملك 2023',
    countries: [
      'ma',
      'sa',
      'sa',
      'cr',
      'sa',
      'sa',
      'ma',
      'sa',
      'sd',
      'fr',
      'br',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2023_King_Cup_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'النصر',
    scopeKey: 'saudi-league',
    occasion: 'نهائي كأس الملك 2024',
    countries: [
      'co',
      'sa',
      'sa',
      'sa',
      'br',
      'sa',
      'hr',
      'pt',
      'sa',
      'sn',
      'pt',
    ],
    bands: [1, 4, 3, 2, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2024_King_Cup_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'الفيحاء',
    scopeKey: 'saudi-league',
    occasion: 'نهائي كأس الملك 2022',
    countries: [
      'rs',
      'sa',
      'sa',
      'sa',
      'sa',
      'sa',
      'br',
      'sa',
      'sa',
      'mk',
      'gr',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_King_Cup_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'الاتحاد',
    scopeKey: 'saudi-league',
    occasion: 'نهائي كأس الملك 2019',
    countries: [
      'sa',
      'sa',
      'ma',
      'sa',
      'sa',
      'ma',
      'ci',
      'sa',
      'cl',
      'cv',
      'rs',
    ],
    bands: [1, 4, 2, 3, 1],
    source:
      'https://en.wikipedia.org/w/index.php?title=2019_King_Cup_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'التعاون',
    scopeKey: 'saudi-league',
    occasion: 'نهائي كأس الملك 2019',
    countries: [
      'br',
      'sa',
      'sa',
      'sa',
      'sa',
      'cv',
      'sa',
      'br',
      'br',
      'bi',
      'cm',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=2019_King_Cup_final&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'ليفربول',
    scopeKey: 'premier-league',
    occasion: 'مباراة ٤–٣ الشهيرة في الدوري الإنجليزي 1996',
    countries: [
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'ie',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'gb-eng',
    ],
    bands: [1, 3, 5, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=Liverpool_F.C._4%E2%80%933_Newcastle_United_F.C._(1996)&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'نيوكاسل',
    scopeKey: 'premier-league',
    occasion: 'مباراة ٤–٣ الشهيرة في الدوري الإنجليزي 1996',
    countries: [
      'cz',
      'gb-eng',
      'gb-eng',
      'be',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'fr',
      'gb-eng',
      'co',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=Liverpool_F.C._4%E2%80%933_Newcastle_United_F.C._(1996)&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'مانشستر يونايتد',
    scopeKey: 'premier-league',
    occasion: 'مباراة ٨–٢ في الدوري الإنجليزي 2011',
    countries: [
      'es',
      'gb-eng',
      'gb-eng',
      'gb-nir',
      'fr',
      'pt',
      'gb-eng',
      'br',
      'gb-eng',
      'gb-eng',
      'gb-eng',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=Manchester_United_F.C._8%E2%80%932_Arsenal_F.C.&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'أرسنال',
    scopeKey: 'premier-league',
    occasion: 'مباراة ٨–٢ في الدوري الإنجليزي 2011',
    countries: [
      'pl',
      'gb-eng',
      'ch',
      'fr',
      'sn',
      'gb-wls',
      'fr',
      'cz',
      'gb-eng',
      'nl',
      'ru',
    ],
    bands: [1, 4, 3, 3],
    source:
      'https://en.wikipedia.org/w/index.php?title=Manchester_United_F.C._8%E2%80%932_Arsenal_F.C.&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'مانشستر سيتي',
    scopeKey: 'premier-league',
    occasion: 'مباراة حسم الدوري الإنجليزي 2012',
    countries: [
      'gb-eng',
      'ar',
      'be',
      'gb-eng',
      'fr',
      'fr',
      'ci',
      'gb-eng',
      'es',
      'ar',
      'ar',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=Manchester_City_F.C._3%E2%80%932_Queens_Park_Rangers_F.C.&action=raw',
    asOf: '2026-12-01',
  },
  {
    club: 'كوينز بارك رينجرز',
    scopeKey: 'premier-league',
    occasion: 'مباراة حسم الدوري الإنجليزي 2012',
    countries: [
      'ie',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'ng',
      'gb-sct',
      'gb-eng',
      'gb-eng',
      'gb-eng',
      'fr',
      'gb-eng',
    ],
    bands: [1, 4, 4, 2],
    source:
      'https://en.wikipedia.org/w/index.php?title=Manchester_City_F.C._3%E2%80%932_Queens_Park_Rangers_F.C.&action=raw',
    asOf: '2026-12-01',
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

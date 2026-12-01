/**
 * Starting elevens of real World Cup matches, as the match report records them.
 *
 * The owner's reference (2026-11-30) is the lineup graphic every football fan
 * knows: eleven faces on a pitch, in their positions, under a title. The
 * question is which edition it is, so the card shows the round and never the
 * year, the opponent or the side's own name.
 *
 * Why a match and not a squad: eleven squad members drawn in a formation would
 * claim they lined up together, which a squad list does not record. Eleven who
 * actually started one match claim nothing — they did.
 *
 * `bands` is how the source itself classes the players, goalkeeper first and
 * the attack last, so the drawing follows the report rather than a television
 * graphic's idea of the shape. Order inside a band is presentational.
 */
export interface MatchLineup {
  /** The answer. */
  year: number;
  /** The same answer said the other way, in Arabic. */
  host: string;
  /** False for a co-hosted edition, whose host is then not an answer. */
  singleHost: boolean;
  /** Shown on the card: it narrows nothing on its own. */
  round: string;
  /** Never shown — either would give the edition away. */
  team: string;
  opponent: string;
  /** Players by band, goalkeeper first. Arabic, because the font draws Arabic. */
  bands: readonly (readonly string[])[];
  /**
   * The Latin spelling of each name in `bands`, keyed by the Arabic.
   *
   * Only the winner's squad is recorded in `world-cup-squads.ts`, so a side
   * that lost the final has no Latin spelling anywhere — six of France's 2006
   * eleven had none, and a face cannot be searched for by its Arabic name
   * alone. This fills that gap and nothing else: the Arabic in `bands` stays
   * the key everything is matched by, and a name the squad record already
   * carries need not be repeated here.
   */
  latin?: Readonly<Record<string, string>>;
  /** Where the eleven and their positions come from. */
  source: string;
}

export const MATCH_LINEUPS: readonly MatchLineup[] = [
  {
    year: 2002,
    host: 'كوريا واليابان',
    singleHost: false,
    round: 'النهائي',
    team: 'البرازيل',
    opponent: 'ألمانيا',
    bands: [
      ['ماركوس'],
      ['كافو', 'لوسيو', 'إدميلسون', 'روكي جونيور', 'روبرتو كارلوس'],
      ['جيلبرتو سيلفا', 'كليبرسون', 'رونالدينيو'],
      ['ريفالدو', 'رونالدو'],
    ],
    source:
      'https://www.11v11.com/matches/brazil-v-germany-30-june-2002-220514/',
  },
  {
    year: 1994,
    host: 'أمريكا',
    singleHost: true,
    round: 'النهائي',
    team: 'البرازيل',
    opponent: 'إيطاليا',
    bands: [
      ['تافاريل'],
      ['جورجينيو', 'ألدير', 'مارسيو سانتوس', 'برانكو'],
      ['دونغا', 'ماورو سيلفا', 'مازينيو', 'زينيو'],
      ['بيبيتو', 'روماريو'],
    ],
    source: 'https://www.11v11.com/matches/brazil-v-italy-17-july-1994-245173/',
  },
  {
    year: 2006,
    host: 'ألمانيا',
    singleHost: true,
    round: 'النهائي',
    team: 'فرنسا',
    opponent: 'إيطاليا',
    bands: [
      ['فابيان بارتيز'],
      ['ويليام غالاس', 'ليليان تورام', 'إريك أبيدال', 'ويلي ساغنول'],
      [
        'كلود ماكيليلي',
        'باتريك فييرا',
        'فرانك ريبيري',
        'زين الدين زيدان',
        'فلوران مالودا',
      ],
      ['تييري هنري'],
    ],
    // France lost this final, so no squad record carries these spellings.
    // The five who also played in 1998 are on the winner's record already.
    latin: {
      'ويليام غالاس': 'William Gallas',
      'إريك أبيدال': 'Éric Abidal',
      'ويلي ساغنول': 'Willy Sagnol',
      'كلود ماكيليلي': 'Claude Makélélé',
      'فرانك ريبيري': 'Franck Ribéry',
      'فلوران مالودا': 'Florent Malouda',
    },
    source: 'https://www.11v11.com/matches/italy-v-france-09-july-2006-274149/',
  },
];

/** Every player on the card, goalkeeper first. */
export const lineupNames = (lineup: MatchLineup): readonly string[] =>
  lineup.bands.flat();

/** The drawing's band sizes, e.g. [1, 4, 4, 2]. */
export const lineupShape = (lineup: MatchLineup): readonly number[] =>
  lineup.bands.map((band) => band.length);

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
  {
    year: 1970,
    host: 'المكسيك',
    singleHost: true,
    round: 'النهائي',
    team: 'البرازيل',
    opponent: 'إيطاليا',
    bands: [
      ['فيليكس'],
      ['كارلوس ألبرتو', 'بريتو', 'بياتسا', 'إفيرالدو'],
      ['كلودوالدو', 'جيرسون'],
      ['جارزينيو', 'ريفيلينو'],
      ['بيليه', 'توستاو'],
    ],
    latin: {
      فيليكس: 'Félix',
      'كارلوس ألبرتو': 'Carlos Alberto',
      بريتو: 'Brito',
      بياتسا: 'Piazza',
      إفيرالدو: 'Everaldo',
      كلودوالدو: 'Clodoaldo',
      جيرسون: 'Gérson',
      جارزينيو: 'Jairzinho',
      ريفيلينو: 'Rivellino',
      بيليه: 'Pelé',
      توستاو: 'Tostão',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1970_FIFA_World_Cup_final&action=raw&section=7',
  },
  {
    year: 1970,
    host: 'المكسيك',
    singleHost: true,
    round: 'النهائي',
    team: 'إيطاليا',
    opponent: 'البرازيل',
    bands: [
      ['إنريكو ألبرتوزي'],
      [
        'تارشيزيو بورغنيتش',
        'روبيرتو روزاتو',
        'بييرلويجي سيرا',
        'جاشينتو فاكيتي',
      ],
      ['ماريو بيرتيني', 'جانكارلو دي سيستي'],
      ['أنجلو دومنغيني', 'ساندرو ماتسولا'],
      ['روبيرتو بونينسينيا', 'جيجي ريفا'],
    ],
    latin: {
      'إنريكو ألبرتوزي': 'Enrico Albertosi',
      'تارشيزيو بورغنيتش': 'Tarcisio Burgnich',
      'روبيرتو روزاتو': 'Roberto Rosato',
      'بييرلويجي سيرا': 'Pierluigi Cera',
      'جاشينتو فاكيتي': 'Giacinto Facchetti',
      'ماريو بيرتيني': 'Mario Bertini',
      'جانكارلو دي سيستي': 'Giancarlo De Sisti',
      'أنجلو دومنغيني': 'Angelo Domenghini',
      'ساندرو ماتسولا': 'Sandro Mazzola',
      'روبيرتو بونينسينيا': 'Roberto Boninsegna',
      'جيجي ريفا': 'Gigi Riva',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1970_FIFA_World_Cup_final&action=raw&section=7',
  },
  {
    year: 1974,
    host: 'ألمانيا الغربية',
    singleHost: true,
    round: 'النهائي',
    team: 'هولندا',
    opponent: 'ألمانيا الغربية',
    bands: [
      ['يان يونغبلويد'],
      ['ويم سوربيير', 'ويم ريسبيرغن', 'أري هان', 'رود كرول'],
      ['ويم يانسن', 'يوهان نيسكينز', 'ويم فان هانيغيم'],
      ['جوني ريب', 'روب رينسينبرينك', 'يوهان كرويف'],
    ],
    latin: {
      'يان يونغبلويد': 'Jan Jongbloed',
      'ويم سوربيير': 'Wim Suurbier',
      'ويم ريسبيرغن': 'Wim Rijsbergen',
      'أري هان': 'Arie Haan',
      'رود كرول': 'Ruud Krol',
      'ويم يانسن': 'Wim Jansen',
      'يوهان نيسكينز': 'Johan Neeskens',
      'ويم فان هانيغيم': 'Willem van Hanegem',
      'جوني ريب': 'Johnny Rep',
      'روب رينسينبرينك': 'Rob Rensenbrink',
      'يوهان كرويف': 'Johan Cruyff',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1974_FIFA_World_Cup_final&action=raw&section=6',
  },
  {
    year: 1974,
    host: 'ألمانيا الغربية',
    singleHost: true,
    round: 'النهائي',
    team: 'ألمانيا الغربية',
    opponent: 'هولندا',
    bands: [
      ['سيب ماير'],
      ['فرانز بكنباور', 'بيرتي فوغتس', 'هانز جورج شوارزينبيك', 'بول برايتنر'],
      ['راينر بونهوف', 'فولفغانغ أوفيرات', 'أولي هونيس'],
      ['يورغن غرابوفسكي', 'بيرند هولسنباين', 'غيرد مولر'],
    ],
    latin: {
      'سيب ماير': 'Sepp Maier',
      'فرانز بكنباور': 'Franz Beckenbauer',
      'بيرتي فوغتس': 'Berti Vogts',
      'هانز جورج شوارزينبيك': 'Hans-Georg Schwarzenbeck',
      'بول برايتنر': 'Paul Breitner',
      'راينر بونهوف': 'Rainer Bonhof',
      'فولفغانغ أوفيرات': 'Wolfgang Overath',
      'أولي هونيس': 'Uli Hoeneß',
      'يورغن غرابوفسكي': 'Jürgen Grabowski',
      'بيرند هولسنباين': 'Bernd Hölzenbein',
      'غيرد مولر': 'Gerd Müller',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1974_FIFA_World_Cup_final&action=raw&section=6',
  },
  {
    year: 1978,
    host: 'الأرجنتين',
    singleHost: true,
    round: 'النهائي',
    team: 'الأرجنتين',
    opponent: 'هولندا',
    bands: [
      ['أوبالدو فيلول'],
      ['خورخي أولغين', 'لويس غالفان', 'دانييل باساريلا', 'ألبرتو تارانتيني'],
      ['أميريكو غاليغو', 'أوزفالدو أرديليس', 'ماريو كيمبس'],
      ['دانييل بيرتوني', 'أوسكار أورتيز', 'ليوبولدو لوكي'],
    ],
    latin: {
      'أوبالدو فيلول': 'Ubaldo Fillol',
      'خورخي أولغين': 'Jorge Olguín',
      'لويس غالفان': 'Luis Galván',
      'دانييل باساريلا': 'Daniel Passarella',
      'ألبرتو تارانتيني': 'Alberto Tarantini',
      'أميريكو غاليغو': 'Américo Gallego',
      'أوزفالدو أرديليس': 'Osvaldo Ardiles',
      'ماريو كيمبس': 'Mario Kempes',
      'دانييل بيرتوني': 'Daniel Bertoni',
      'أوسكار أورتيز': 'Oscar Ortiz',
      'ليوبولدو لوكي': 'Leopoldo Luque',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1978_FIFA_World_Cup_final&action=raw&section=7',
  },
  {
    year: 1978,
    host: 'الأرجنتين',
    singleHost: true,
    round: 'النهائي',
    team: 'هولندا',
    opponent: 'الأرجنتين',
    bands: [
      ['يان يونغبلويد'],
      ['رود كرول', 'ويم يانسن', 'إرني براندتس', 'يان بورتفليت'],
      ['يوهان نيسكينز', 'أري هان', 'ويلي كركوف'],
      ['ريني كركوف', 'جوني ريب', 'روب رينسينبرينك'],
    ],
    latin: {
      'يان يونغبلويد': 'Jan Jongbloed',
      'رود كرول': 'Ruud Krol',
      'ويم يانسن': 'Wim Jansen',
      'إرني براندتس': 'Ernie Brandts',
      'يان بورتفليت': 'Jan Poortvliet',
      'يوهان نيسكينز': 'Johan Neeskens',
      'أري هان': 'Arie Haan',
      'ويلي كركوف': 'Willy van de Kerkhof',
      'ريني كركوف': 'René van de Kerkhof',
      'جوني ريب': 'Johnny Rep',
      'روب رينسينبرينك': 'Rob Rensenbrink',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1978_FIFA_World_Cup_final&action=raw&section=7',
  },
  {
    year: 1982,
    host: 'إسبانيا',
    singleHost: true,
    round: 'النهائي',
    team: 'إيطاليا',
    opponent: 'ألمانيا الغربية',
    bands: [
      ['دينو زوف'],
      [
        'غايتانو شيريا',
        'جوزيبي بيرغومي',
        'كلاوديو جينتيلي',
        'فولفيو كولوفاتي',
        'أنتونيو كابريني',
      ],
      ['غابرييلي أوريالي', 'ماركو تارديلي'],
      ['برونو كونتي', 'فرانشيسكو غراتسياني', 'باولو روسي'],
    ],
    latin: {
      'دينو زوف': 'Dino Zoff',
      'غايتانو شيريا': 'Gaetano Scirea',
      'جوزيبي بيرغومي': 'Giuseppe Bergomi',
      'كلاوديو جينتيلي': 'Claudio Gentile',
      'فولفيو كولوفاتي': 'Fulvio Collovati',
      'أنتونيو كابريني': 'Antonio Cabrini',
      'غابرييلي أوريالي': 'Gabriele Oriali',
      'ماركو تارديلي': 'Marco Tardelli',
      'برونو كونتي': 'Bruno Conti',
      'فرانشيسكو غراتسياني': 'Francesco Graziani',
      'باولو روسي': 'Paolo Rossi',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1982_FIFA_World_Cup_final&action=raw&section=8',
  },
  {
    year: 1982,
    host: 'إسبانيا',
    singleHost: true,
    round: 'النهائي',
    team: 'ألمانيا الغربية',
    opponent: 'إيطاليا',
    bands: [
      ['هارالد شوماخر'],
      [
        'أولي شتيليكه',
        'مانفريد كالتز',
        'كارلهاينز فورستر',
        'بيرند فورستر',
        'هانز بيتر بريغل',
      ],
      ['فولفغانغ دريملر', 'بول برايتنر'],
      ['كارل هاينتس رومنيغه', 'بيير ليتبارسكي', 'كلاوس فيشر'],
    ],
    latin: {
      'هارالد شوماخر': 'Harald Schumacher',
      'أولي شتيليكه': 'Uli Stielike',
      'مانفريد كالتز': 'Manfred Kaltz',
      'كارلهاينز فورستر': 'Karlheinz Förster',
      'بيرند فورستر': 'Bernd Förster',
      'هانز بيتر بريغل': 'Hans-Peter Briegel',
      'فولفغانغ دريملر': 'Wolfgang Dremmler',
      'بول برايتنر': 'Paul Breitner',
      'كارل هاينتس رومنيغه': 'Karl-Heinz Rummenigge',
      'بيير ليتبارسكي': 'Pierre Littbarski',
      'كلاوس فيشر': 'Klaus Fischer',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1982_FIFA_World_Cup_final&action=raw&section=8',
  },
  {
    year: 1986,
    host: 'المكسيك',
    singleHost: true,
    round: 'النهائي',
    team: 'الأرجنتين',
    opponent: 'ألمانيا الغربية',
    bands: [
      ['نيري بومبيدو'],
      [
        'خوسيه لويس براون',
        'خوسيه لويس كوجوفو',
        'أوسكار روجيري',
        'ريكاردو جوستي',
        'خوليو أولرتيكوكييا',
      ],
      ['سيرخيو باتيستا', 'خورخي بوروتشاغا', 'هكتور انريكي'],
      ['دييغو مارادونا', 'خورخي فالدانو'],
    ],
    latin: {
      'نيري بومبيدو': 'Nery Pumpido',
      'خوسيه لويس براون': 'José Luis Brown',
      'خوسيه لويس كوجوفو': 'José Luis Cuciuffo',
      'أوسكار روجيري': 'Oscar Ruggeri',
      'ريكاردو جوستي': 'Ricardo Giusti',
      'خوليو أولرتيكوكييا': 'Julio Olarticoechea',
      'سيرخيو باتيستا': 'Sergio Batista',
      'خورخي بوروتشاغا': 'Jorge Burruchaga',
      'هكتور انريكي': 'Héctor Enrique',
      'دييغو مارادونا': 'Diego Maradona',
      'خورخي فالدانو': 'Jorge Valdano',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1986_FIFA_World_Cup_final&action=raw&section=8',
  },
  {
    year: 1986,
    host: 'المكسيك',
    singleHost: true,
    round: 'النهائي',
    team: 'ألمانيا الغربية',
    opponent: 'الأرجنتين',
    bands: [
      ['هارالد شوماخر'],
      [
        'ديتمار ياكوبس',
        'أندرياس بريمه',
        'كارلهاينز فورستر',
        'توماس برتولد',
        'هانز بيتر بريغل',
      ],
      ['نوربرت إيدر', 'لوثار ماتيوس', 'فيليكس ماغات'],
      ['كارل هاينتس رومنيغه', 'كلاوس ألوفس'],
    ],
    latin: {
      'هارالد شوماخر': 'Harald Schumacher',
      'ديتمار ياكوبس': 'Ditmar Jakobs',
      'أندرياس بريمه': 'Andreas Brehme',
      'كارلهاينز فورستر': 'Karlheinz Förster',
      'توماس برتولد': 'Thomas Berthold',
      'هانز بيتر بريغل': 'Hans-Peter Briegel',
      'نوربرت إيدر': 'Norbert Eder',
      'لوثار ماتيوس': 'Lothar Matthäus',
      'فيليكس ماغات': 'Felix Magath',
      'كارل هاينتس رومنيغه': 'Karl-Heinz Rummenigge',
      'كلاوس ألوفس': 'Klaus Allofs',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1986_FIFA_World_Cup_final&action=raw&section=8',
  },
  {
    year: 1990,
    host: 'إيطاليا',
    singleHost: true,
    round: 'النهائي',
    team: 'ألمانيا الغربية',
    opponent: 'الأرجنتين',
    bands: [
      ['بودو إيلغنر'],
      [
        'كلاوس أوغنتالر',
        'غيدو بوخفالد',
        'يورغن كولر',
        'توماس برتولد',
        'أندرياس بريمه',
      ],
      ['توماس هاسلر', 'لوثار ماتيوس', 'بيير ليتبارسكي'],
      ['رودي فولر', 'يورغن كلينسمان'],
    ],
    latin: {
      'بودو إيلغنر': 'Bodo Illgner',
      'كلاوس أوغنتالر': 'Klaus Augenthaler',
      'غيدو بوخفالد': 'Guido Buchwald',
      'يورغن كولر': 'Jürgen Kohler',
      'توماس برتولد': 'Thomas Berthold',
      'أندرياس بريمه': 'Andreas Brehme',
      'توماس هاسلر': 'Thomas Häßler',
      'لوثار ماتيوس': 'Lothar Matthäus',
      'بيير ليتبارسكي': 'Pierre Littbarski',
      'رودي فولر': 'Rudi Völler',
      'يورغن كلينسمان': 'Jürgen Klinsmann',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1990_FIFA_World_Cup_final&action=raw&section=4',
  },
  {
    year: 1990,
    host: 'إيطاليا',
    singleHost: true,
    round: 'النهائي',
    team: 'الأرجنتين',
    opponent: 'ألمانيا الغربية',
    bands: [
      ['سيرجيو غويكوتشيا'],
      [
        'خوان سيمون',
        'خوسيه سريزويلا',
        'أوسكار روجيري',
        'خوسيه بازوالدو',
        'روبيرتو سينسيني',
      ],
      ['نيستور لورينزو', 'خورخي بوروتشاغا', 'بيدرو تروليو'],
      ['دييغو مارادونا', 'غوستافو ديزوتي'],
    ],
    latin: {
      'سيرجيو غويكوتشيا': 'Sergio Goycochea',
      'خوان سيمون': 'Juan Simón',
      'خوسيه سريزويلا': 'José Serrizuela',
      'أوسكار روجيري': 'Oscar Ruggeri',
      'خوسيه بازوالدو': 'José Basualdo',
      'روبيرتو سينسيني': 'Roberto Sensini',
      'نيستور لورينزو': 'Néstor Lorenzo',
      'خورخي بوروتشاغا': 'Jorge Burruchaga',
      'بيدرو تروليو': 'Pedro Troglio',
      'دييغو مارادونا': 'Diego Maradona',
      'غوستافو ديزوتي': 'Gustavo Dezotti',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1990_FIFA_World_Cup_final&action=raw&section=4',
  },
  {
    year: 1994,
    host: 'أمريكا',
    singleHost: true,
    round: 'النهائي',
    team: 'إيطاليا',
    opponent: 'البرازيل',
    bands: [
      ['جيانلوكا باليوكا'],
      ['روبرتو موسي', 'فرانكو باريزي', 'باولو مالديني', 'أنتونيو بيناريفو'],
      ['نيكولا بيرتي', 'دينو باجو', 'ديميتريو ألبرتيني', 'روبرتو دونادوني'],
      ['روبرتو باجو', 'دانييلي مسارو'],
    ],
    latin: {
      'جيانلوكا باليوكا': 'Gianluca Pagliuca',
      'روبرتو موسي': 'Roberto Mussi',
      'فرانكو باريزي': 'Franco Baresi',
      'باولو مالديني': 'Paolo Maldini',
      'أنتونيو بيناريفو': 'Antonio Benarrivo',
      'نيكولا بيرتي': 'Nicola Berti',
      'دينو باجو': 'Dino Baggio',
      'ديميتريو ألبرتيني': 'Demetrio Albertini',
      'روبرتو دونادوني': 'Roberto Donadoni',
      'روبرتو باجو': 'Roberto Baggio',
      'دانييلي مسارو': 'Daniele Massaro',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1994_FIFA_World_Cup_final&action=raw&section=7',
  },
  {
    year: 1998,
    host: 'فرنسا',
    singleHost: true,
    round: 'النهائي',
    team: 'البرازيل',
    opponent: 'فرنسا',
    bands: [
      ['تافاريل'],
      ['كافو', 'جونيور بايانو', 'ألدير', 'روبرتو كارلوس'],
      ['دونغا', 'سيزار سامبايو', 'ليوناردو', 'ريفالدو'],
      ['بيبيتو', 'رونالدو'],
    ],
    latin: {
      تافاريل: 'Cláudio Taffarel',
      كافو: 'Cafu',
      'جونيور بايانو': 'Júnior Baiano',
      ألدير: 'Aldair',
      'روبرتو كارلوس': 'Roberto Carlos',
      دونغا: 'Dunga',
      'سيزار سامبايو': 'César Sampaio',
      ليوناردو: 'Leonardo',
      ريفالدو: 'Rivaldo',
      بيبيتو: 'Bebeto',
      رونالدو: 'Ronaldo',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1998_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 1998,
    host: 'فرنسا',
    singleHost: true,
    round: 'النهائي',
    team: 'فرنسا',
    opponent: 'البرازيل',
    bands: [
      ['فابيان بارتيز'],
      ['ليليان تورام', 'فرانك لوبوف', 'مارسيل ديسايي', 'بيكسنتي ليزارازو'],
      ['ديدييه ديشامب', 'كريستيان كاريمبو', 'إيمانويل بيتي', 'زين الدين زيدان'],
      ['يوري دجوركايف', 'ستيفان غيفارش'],
    ],
    latin: {
      'فابيان بارتيز': 'Fabien Barthez',
      'ليليان تورام': 'Lilian Thuram',
      'فرانك لوبوف': 'Frank Leboeuf',
      'مارسيل ديسايي': 'Marcel Desailly',
      'بيكسنتي ليزارازو': 'Bixente Lizarazu',
      'ديدييه ديشامب': 'Didier Deschamps',
      'كريستيان كاريمبو': 'Christian Karembeu',
      'إيمانويل بيتي': 'Emmanuel Petit',
      'زين الدين زيدان': 'Zinedine Zidane',
      'يوري دجوركايف': 'Youri Djorkaeff',
      'ستيفان غيفارش': "Stéphane Guivarc'h",
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=1998_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2002,
    host: 'كوريا واليابان',
    singleHost: false,
    round: 'النهائي',
    team: 'ألمانيا',
    opponent: 'البرازيل',
    bands: [
      ['أوليفر كان'],
      ['توماس لينكه', 'كارستن راميلو', 'كريستوف ميتسلدر'],
      [
        'تورشتن فرينغس',
        'ديتمار هامان',
        'ينز يريميز',
        'ماركو بوده',
        'بيرند شنايدر',
      ],
      ['ميروسلاف كلوزه', 'أوليفر نوفيل'],
    ],
    latin: {
      'أوليفر كان': 'Oliver Kahn',
      'توماس لينكه': 'Thomas Linke',
      'كارستن راميلو': 'Carsten Ramelow',
      'كريستوف ميتسلدر': 'Christoph Metzelder',
      'تورشتن فرينغس': 'Torsten Frings',
      'ديتمار هامان': 'Dietmar Hamann',
      'ينز يريميز': 'Jens Jeremies',
      'ماركو بوده': 'Marco Bode',
      'بيرند شنايدر': 'Bernd Schneider',
      'ميروسلاف كلوزه': 'Miroslav Klose',
      'أوليفر نوفيل': 'Oliver Neuville',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2002_FIFA_World_Cup_final&action=raw&section=9',
  },
  {
    year: 2006,
    host: 'ألمانيا',
    singleHost: true,
    round: 'النهائي',
    team: 'إيطاليا',
    opponent: 'فرنسا',
    bands: [
      ['جيانلويجي بوفون'],
      ['جيانلوكا زامبروتا', 'فابيو كانافارو', 'ماركو ماتيراتزي', 'فابيو غروسو'],
      [
        'ماورو كامورانيزي',
        'جينارو غاتوزو',
        'أندريا بيرلو',
        'سيموني بيروتا',
        'فرانشيسكو توتي',
      ],
      ['لوكا توني'],
    ],
    latin: {
      'جيانلويجي بوفون': 'Gianluigi Buffon',
      'جيانلوكا زامبروتا': 'Gianluca Zambrotta',
      'فابيو كانافارو': 'Fabio Cannavaro',
      'ماركو ماتيراتزي': 'Marco Materazzi',
      'فابيو غروسو': 'Fabio Grosso',
      'ماورو كامورانيزي': 'Mauro Camoranesi',
      'جينارو غاتوزو': 'Gennaro Gattuso',
      'أندريا بيرلو': 'Andrea Pirlo',
      'سيموني بيروتا': 'Simone Perrotta',
      'فرانشيسكو توتي': 'Francesco Totti',
      'لوكا توني': 'Luca Toni',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2006_FIFA_World_Cup_final&action=raw&section=13',
  },
  {
    year: 2010,
    host: 'جنوب أفريقيا',
    singleHost: true,
    round: 'النهائي',
    team: 'هولندا',
    opponent: 'إسبانيا',
    bands: [
      ['مارتن ستيكلنبورخ'],
      ['فان دير فيل', 'جون هيتينغا', 'يوريس ماتيسين', 'فان برونكهورست'],
      ['مارك فان بوميل', 'نايجل دي يونغ'],
      ['آريين روبن', 'ويسلي سنايدر', 'ديرك كويت'],
      ['روبين فان بيرسي'],
    ],
    latin: {
      'مارتن ستيكلنبورخ': 'Maarten Stekelenburg',
      'فان دير فيل': 'Gregory van der Wiel',
      'جون هيتينغا': 'John Heitinga',
      'يوريس ماتيسين': 'Joris Mathijsen',
      'فان برونكهورست': 'Giovanni van Bronckhorst',
      'مارك فان بوميل': 'Mark van Bommel',
      'نايجل دي يونغ': 'Nigel de Jong',
      'آريين روبن': 'Arjen Robben',
      'ويسلي سنايدر': 'Wesley Sneijder',
      'ديرك كويت': 'Dirk Kuyt',
      'روبين فان بيرسي': 'Robin van Persie',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2010_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2010,
    host: 'جنوب أفريقيا',
    singleHost: true,
    round: 'النهائي',
    team: 'إسبانيا',
    opponent: 'هولندا',
    bands: [
      ['إيكر كاسياس'],
      ['سيرجيو راموس', 'جيرارد بيكيه', 'كارلس بويول', 'خوان كابديفيلا'],
      ['سيرجيو بوسكيتس', 'تشابي ألونسو', 'تشافي'],
      ['أندريس إنييستا', 'بيدرو', 'دافيد فيا'],
    ],
    latin: {
      'إيكر كاسياس': 'Iker Casillas',
      'سيرجيو راموس': 'Sergio Ramos',
      'جيرارد بيكيه': 'Gerard Piqué',
      'كارلس بويول': 'Carles Puyol',
      'خوان كابديفيلا': 'Joan Capdevila',
      'سيرجيو بوسكيتس': 'Sergio Busquets',
      'تشابي ألونسو': 'Xabi Alonso',
      تشافي: 'Xavi',
      'أندريس إنييستا': 'Andrés Iniesta',
      بيدرو: 'Pedro',
      'دافيد فيا': 'David Villa',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2010_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2014,
    host: 'البرازيل',
    singleHost: true,
    round: 'النهائي',
    team: 'ألمانيا',
    opponent: 'الأرجنتين',
    bands: [
      ['مانويل نوير'],
      ['فيليب لام', 'جيروم بواتينغ', 'ماتس هوملز', 'بينيديكت هوفيديس'],
      ['كريستوف كرامر', 'باستيان شفاينشتايغر', 'توني كروس'],
      ['توماس مولر', 'ميروسلاف كلوزه', 'مسعود أوزيل'],
    ],
    latin: {
      'مانويل نوير': 'Manuel Neuer',
      'فيليب لام': 'Philipp Lahm',
      'جيروم بواتينغ': 'Jérôme Boateng',
      'ماتس هوملز': 'Mats Hummels',
      'بينيديكت هوفيديس': 'Benedikt Höwedes',
      'كريستوف كرامر': 'Christoph Kramer',
      'باستيان شفاينشتايغر': 'Bastian Schweinsteiger',
      'توني كروس': 'Toni Kroos',
      'توماس مولر': 'Thomas Müller',
      'ميروسلاف كلوزه': 'Miroslav Klose',
      'مسعود أوزيل': 'Mesut Özil',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2014_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2014,
    host: 'البرازيل',
    singleHost: true,
    round: 'النهائي',
    team: 'الأرجنتين',
    opponent: 'ألمانيا',
    bands: [
      ['سرخيو روميرو'],
      ['بابلو زاباليتا', 'مارتن ديميكيليس', 'إزيكييل غاراي', 'ماركوس روخو'],
      ['خافيير ماسكيرانو', 'لوكاس بيليا'],
      ['إنزو بيريز', 'ليونيل ميسي', 'إزيكييل لافيتزي'],
      ['غونزالو هيغواين'],
    ],
    latin: {
      'سرخيو روميرو': 'Sergio Romero',
      'بابلو زاباليتا': 'Pablo Zabaleta',
      'مارتن ديميكيليس': 'Martín Demichelis',
      'إزيكييل غاراي': 'Ezequiel Garay',
      'ماركوس روخو': 'Marcos Rojo',
      'خافيير ماسكيرانو': 'Javier Mascherano',
      'لوكاس بيليا': 'Lucas Biglia',
      'إنزو بيريز': 'Enzo Pérez',
      'ليونيل ميسي': 'Lionel Messi',
      'إزيكييل لافيتزي': 'Ezequiel Lavezzi',
      'غونزالو هيغواين': 'Gonzalo Higuaín',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2014_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2018,
    host: 'روسيا',
    singleHost: true,
    round: 'النهائي',
    team: 'فرنسا',
    opponent: 'كرواتيا',
    bands: [
      ['هوغو لوريس'],
      ['بنجامين بافار', 'رافاييل فاران', 'صامويل أومتيتي', 'لوكاس هرنانديز'],
      ['بول بوغبا', 'نغولو كانتي'],
      ['كيليان مبابي', 'أنطوان غريزمان', 'بليز ماتويدي'],
      ['أوليفييه جيرو'],
    ],
    latin: {
      'هوغو لوريس': 'Hugo Lloris',
      'بنجامين بافار': 'Benjamin Pavard',
      'رافاييل فاران': 'Raphaël Varane',
      'صامويل أومتيتي': 'Samuel Umtiti',
      'لوكاس هرنانديز': 'Lucas Hernandez',
      'بول بوغبا': 'Paul Pogba',
      'نغولو كانتي': "N'Golo Kanté",
      'كيليان مبابي': 'Kylian Mbappé',
      'أنطوان غريزمان': 'Antoine Griezmann',
      'بليز ماتويدي': 'Blaise Matuidi',
      'أوليفييه جيرو': 'Olivier Giroud',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2018_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2018,
    host: 'روسيا',
    singleHost: true,
    round: 'النهائي',
    team: 'كرواتيا',
    opponent: 'فرنسا',
    bands: [
      ['دانييل سوباشيتش'],
      ['شيمي فرساليكو', 'ديان لوفرين', 'دوماغوي فيدا', 'إيفان سترينيتش'],
      ['إيفان راكيتيتش', 'مارسيلو بروزوفيتش'],
      ['أنته ريبيتش', 'لوكا مودريتش', 'إيفان بيريشيتش'],
      ['ماريو ماندجوكيتش'],
    ],
    latin: {
      'دانييل سوباشيتش': 'Danijel Subašić',
      'شيمي فرساليكو': 'Šime Vrsaljko',
      'ديان لوفرين': 'Dejan Lovren',
      'دوماغوي فيدا': 'Domagoj Vida',
      'إيفان سترينيتش': 'Ivan Strinić',
      'إيفان راكيتيتش': 'Ivan Rakitić',
      'مارسيلو بروزوفيتش': 'Marcelo Brozović',
      'أنته ريبيتش': 'Ante Rebić',
      'لوكا مودريتش': 'Luka Modrić',
      'إيفان بيريشيتش': 'Ivan Perišić',
      'ماريو ماندجوكيتش': 'Mario Mandžukić',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2018_FIFA_World_Cup_final&action=raw&section=10',
  },
  {
    year: 2022,
    host: 'قطر',
    singleHost: true,
    round: 'النهائي',
    team: 'الأرجنتين',
    opponent: 'فرنسا',
    bands: [
      ['إيميليانو مارتينيز'],
      [
        'ناويل مولينا',
        'كريستيان روميرو',
        'نيكولاس أوتامندي',
        'نيكولاس تاليافيكو',
      ],
      ['إنزو فرنانديز', 'أليكسيس ماك أليستر', 'رودريغو دي بول'],
      ['ليونيل ميسي', 'خوليان ألفاريز', 'أنخل دي ماريا'],
    ],
    latin: {
      'إيميليانو مارتينيز': 'Emiliano Martínez',
      'ناويل مولينا': 'Nahuel Molina',
      'كريستيان روميرو': 'Cristian Romero',
      'نيكولاس أوتامندي': 'Nicolás Otamendi',
      'نيكولاس تاليافيكو': 'Nicolás Tagliafico',
      'إنزو فرنانديز': 'Enzo Fernández',
      'أليكسيس ماك أليستر': 'Alexis Mac Allister',
      'رودريغو دي بول': 'Rodrigo De Paul',
      'ليونيل ميسي': 'Lionel Messi',
      'خوليان ألفاريز': 'Julián Álvarez',
      'أنخل دي ماريا': 'Ángel Di María',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_FIFA_World_Cup_final&action=raw&section=13',
  },
  {
    year: 2022,
    host: 'قطر',
    singleHost: true,
    round: 'النهائي',
    team: 'فرنسا',
    opponent: 'الأرجنتين',
    bands: [
      ['هوغو لوريس'],
      ['جول كوندي', 'رافاييل فاران', 'دايوت أوباميكانو', 'تيو هرنانديز'],
      ['أوريلين تشواميني', 'أدريان رابيو'],
      ['عثمان ديمبيليه', 'أنطوان غريزمان', 'كيليان مبابي'],
      ['أوليفييه جيرو'],
    ],
    latin: {
      'هوغو لوريس': 'Hugo Lloris',
      'جول كوندي': 'Jules Koundé',
      'رافاييل فاران': 'Raphaël Varane',
      'دايوت أوباميكانو': 'Dayot Upamecano',
      'تيو هرنانديز': 'Théo Hernandez',
      'أوريلين تشواميني': 'Aurélien Tchouaméni',
      'أدريان رابيو': 'Adrien Rabiot',
      'عثمان ديمبيليه': 'Ousmane Dembélé',
      'أنطوان غريزمان': 'Antoine Griezmann',
      'كيليان مبابي': 'Kylian Mbappé',
      'أوليفييه جيرو': 'Olivier Giroud',
    },
    source:
      'https://en.wikipedia.org/w/index.php?title=2022_FIFA_World_Cup_final&action=raw&section=13',
  },
];

/**
 * The flag each side's badges carry, by the Arabic name the record uses.
 *
 * A national side's eleven all wear one flag, so it tells a reader nothing
 * the names do not — but it says at a glance whose lineup this is, and the
 * flags are already on disk, where a face is a picture somebody has to find
 * and check one at a time (owner, 2026-12-01).
 *
 * Kept here rather than on each lineup so a side is spelled once. A test
 * holds every side in the record to having one.
 */
export const TEAM_FLAG_CODES: Readonly<Record<string, string>> = {
  البرازيل: 'br',
  الأرجنتين: 'ar',
  إيطاليا: 'it',
  فرنسا: 'fr',
  هولندا: 'nl',
  إسبانيا: 'es',
  كرواتيا: 'hr',
  ألمانيا: 'de',
  // The federal flag, which West Germany flew unchanged.
  'ألمانيا الغربية': 'de',
};

/** Every player on the card, goalkeeper first. */
export const lineupNames = (lineup: MatchLineup): readonly string[] =>
  lineup.bands.flat();

/** The drawing's band sizes, e.g. [1, 4, 4, 2]. */
export const lineupShape = (lineup: MatchLineup): readonly number[] =>
  lineup.bands.map((band) => band.length);

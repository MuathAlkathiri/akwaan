/**
 * Measured quantities, ranked — the data a Top 5 card is made of.
 *
 * Top 5's contract demands five entries, five traps, an objective
 * `rankingBasis`, a source and an as-of date.
 *
 * A tie inside the five is allowed. Owner's decision, 2026-11-30: in
 * keep-or-give the player keeps or gives each name, so two names sharing
 * third place costs the card nothing — both are among the five, which is the
 * whole question. The engine rejected such tables until that day, and the
 * rule was mine, not the mechanic's: it threw out six of eight rankings we
 * held, and forty per cent of the 297-question pack, for a defect the player
 * cannot see.
 *
 * What a tie between the fifth and the sixth does break is the card itself: a
 * trap equal to the rank it is a trap for is a right answer dressed as a
 * wrong one, so that stays refused.
 *
 * Each table carries ten entries, not five: the first five are the ranks and
 * the next five are the traps, so a trap is a name that nearly made it rather
 * than a stranger.
 *
 * `rankingBasis` states the window out loud. "Premier League goals" is not
 * "English league goals" — Shearer scored 260 in the Premier League and 283 in
 * the English top flight — and a card that blurs the two is wrong even though
 * every number in it is right.
 */

export interface RankedEntry {
  /** As the picture and the answer say it. */
  label: string;
  /** The measured quantity. Strictly decreasing across the first five. */
  value: number;
}

export interface RankedTable {
  key: string;
  /** The catalogue family this table answers for, e.g. `top5-scorers`. */
  familyKey: string;
  scopeKey: string;
  /** The card's title. */
  title: string;
  /** What exactly is being ranked, including the window. */
  rankingBasis: string;
  /** «هدف», «مباراة», «متفرج», «مليون يورو». */
  unit: string;
  sourceLabel: string;
  source: string;
  /** The day the table was read, ISO. */
  asOf: string;
  /**
   * Which way the ranking runs. Omitted means `desc`, the common case: most
   * goals, most points. `asc` is for a question whose best is its smallest —
   * fewest goals conceded — where a descending table would be upside down.
   */
  direction?: 'asc' | 'desc';
  /** Ten, ordered best-first by `direction`. */
  entries: readonly RankedEntry[];
}

export const RANKED_TABLES: readonly RankedTable[] = [
  {
    key: 'pl-top-scorers',
    familyKey: 'top5-scorers',
    scopeKey: 'premier-league',
    title: 'أكثر الهدافين في تاريخ الدوري الإنجليزي الممتاز',
    rankingBasis:
      'أهداف الدوري الإنجليزي الممتاز وحده منذ تأسيسه موسم 1992-1993، لا أهداف الدرجة الأولى الإنجليزية قبله',
    unit: 'هدف',
    sourceLabel: 'ويكيبيديا — قائمة هدافي الدوري الإنجليزي الممتاز',
    source: 'https://en.wikipedia.org/wiki/List_of_Premier_League_top_scorers',
    asOf: '2026-09-23',
    entries: [
      { label: 'آلان شيرر', value: 260 },
      { label: 'هاري كين', value: 213 },
      { label: 'واين روني', value: 208 },
      { label: 'محمد صلاح', value: 193 },
      { label: 'آندي كول', value: 187 },
      { label: 'سيرجيو أغويرو', value: 184 },
      { label: 'فرانك لامبارد', value: 177 },
      { label: 'تييري هنري', value: 175 },
      { label: 'روبي فاولر', value: 163 },
      { label: 'جيرمين ديفو', value: 162 },
    ],
  },
  {
    key: 'pl-appearances',
    familyKey: 'top5-appearances',
    scopeKey: 'premier-league',
    title: 'أكثر اللاعبين مباريات في الدوري الإنجليزي الممتاز',
    rankingBasis:
      'مباريات الدوري الإنجليزي الممتاز وحده منذ موسم 1992-1993، لا مباريات الدوري الإنجليزي قبله ولا الكؤوس',
    unit: 'مباراة',
    sourceLabel: 'ويكيبيديا — أرقام وإحصاءات الدوري الإنجليزي الممتاز',
    source:
      'https://en.wikipedia.org/wiki/Premier_League_records_and_statistics',
    asOf: '2026-05-24',
    entries: [
      { label: 'جيمس ميلنر', value: 658 },
      { label: 'غاريث باري', value: 653 },
      { label: 'رايان غيغز', value: 632 },
      { label: 'فرانك لامبارد', value: 609 },
      { label: 'ديفيد جيمس', value: 572 },
      { label: 'غاري سبيد', value: 535 },
      { label: 'إميل هيسكي', value: 516 },
      { label: 'مارك شفارزر', value: 514 },
      { label: 'جيمي كاراغر', value: 508 },
      { label: 'فيل نيفيل', value: 505 },
    ],
  },
  {
    key: 'pl-stadium-size',
    familyKey: 'top5-stadium-size',
    scopeKey: 'premier-league',
    title: 'أكبر ملاعب أندية الدوري الإنجليزي',
    rankingBasis: 'السعة الحالية لملعب النادي كما يسجّلها المصدر',
    unit: 'متفرج',
    sourceLabel: 'ويكيبيديا — قائمة ملاعب كرة القدم في إنجلترا',
    source:
      'https://en.wikipedia.org/wiki/List_of_football_stadiums_in_England',
    asOf: '2026-11-30',
    entries: [
      { label: 'أولد ترافورد', value: 74244 },
      { label: 'ملعب توتنهام هوتسبير', value: 62850 },
      { label: 'أنفيلد', value: 61276 },
      { label: 'الاتحاد', value: 61038 },
      { label: 'الإمارات', value: 60704 },
      { label: 'هيل ديكنسون', value: 52769 },
      { label: 'سانت جيمس بارك', value: 52719 },
      { label: 'ستاديوم أوف لايت', value: 48095 },
      { label: 'فيلا بارك', value: 43205 },
      { label: 'ستامفورد بريدج', value: 40044 },
    ],
  },
  {
    key: 'pl-transfer-fees',
    familyKey: 'top5-transfer-fees',
    scopeKey: 'premier-league',
    title: 'أغلى الصفقات التي اشتراها نادٍ إنجليزي',
    rankingBasis:
      'قيمة الصفقة باليورو كما يسجّلها المصدر، للصفقات التي كان المشتري فيها ناديًا من الدوري الإنجليزي الممتاز',
    unit: 'مليون يورو',
    sourceLabel: 'ويكيبيديا — قائمة أغلى انتقالات كرة القدم',
    source:
      'https://en.wikipedia.org/wiki/List_of_most_expensive_association_football_transfers',
    asOf: '2026-11-30',
    entries: [
      { label: 'إنزو فرنانديز', value: 145.8 },
      { label: 'ألكسندر إيزاك', value: 144.5 },
      { label: 'مورغان روجرز', value: 137.3 },
      { label: 'إليوت أندرسون', value: 135.5 },
      { label: 'برادلي باركولا', value: 125 },
      { label: 'جاك غريليش', value: 117.7 },
      { label: 'فلوريان فيرتز', value: 117.5 },
      { label: 'ديكلان رايس', value: 116.5 },
      { label: 'مويسيس كايسيدو', value: 116.3 },
      { label: 'روميلو لوكاكو', value: 115 },
    ],
  },
  {
    key: 'sl-top-scorers',
    familyKey: 'top5-scorers',
    scopeKey: 'saudi-league',
    title: 'أكثر الهدافين في تاريخ الدوري السعودي',
    rankingBasis:
      'أهداف دوري المحترفين السعودي على مدى تاريخه كما يسجّلها المصدر',
    unit: 'هدف',
    sourceLabel: 'ويكيبيديا — دوري المحترفين السعودي',
    source: 'https://en.wikipedia.org/wiki/Saudi_Pro_League',
    asOf: '2026-11-30',
    entries: [
      { label: 'ماجد عبدالله', value: 189 },
      { label: 'ناصر الشمراني', value: 166 },
      { label: 'عمر السومة', value: 161 },
      { label: 'عبدالرزاق حمدالله', value: 158 },
      { label: 'فهد الحمدان', value: 120 },
      { label: 'ياسر القحطاني', value: 112 },
      { label: 'محمد السهلاوي', value: 111 },
      { label: 'كريستيانو رونالدو', value: 105 },
      { label: 'سامي الجابر', value: 101 },
      { label: 'حمزة إدريس', value: 96 },
    ],
  },
];

/** Ten entries, the first five strictly ordered: what Top 5's contract needs. */
export function rankedTableProblems(table: RankedTable): string[] {
  const problems: string[] = [];
  if (table.entries.length < 10) {
    problems.push(
      `${table.key}: needs ten entries, has ${table.entries.length}`,
    );
  }
  const values = table.entries.map((entry) => entry.value);
  const ascending = table.direction === 'asc';
  for (let i = 1; i < values.length; i += 1) {
    if (ascending ? values[i] < values[i - 1] : values[i] > values[i - 1]) {
      problems.push(
        `${table.key}: not in ${ascending ? 'ascending' : 'descending'} order at ${i}`,
      );
      break;
    }
  }
  // A tie inside the five is fine (see this file's head). A tie across the
  // boundary is not: the trap would be as correct as the rank it guards.
  if (values.length > 5 && values[4] === values[5]) {
    problems.push(`${table.key}: the fifth ties with the sixth`);
  }
  const labels = table.entries.map((entry) => entry.label);
  if (new Set(labels).size !== labels.length) {
    problems.push(`${table.key}: a label appears twice`);
  }
  return problems;
}

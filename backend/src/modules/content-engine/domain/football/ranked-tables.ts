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
  /**
   * The angle (variant) of the family this table answers. Pausing the angle in
   * the catalogue keeps the table from being drawn. Omitted when the family
   * has no angle for it, and then only the family's own status governs it.
   */
  variantKey?: string;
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
    variantKey: 'all-time',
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
    variantKey: 'all-time',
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
    variantKey: 'capacity',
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
    variantKey: 'all-time',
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
    variantKey: 'all-time',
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
  // ── world-cup (1930–2026, live Wikipedia as of 2026-12-15) ──────────────────
  {
    key: 'wc-finals-reached',
    familyKey: 'top5-winners',
    scopeKey: 'world-cup',
    variantKey: 'finals',
    title: 'أكثر المنتخبات وصولًا إلى نهائي كأس العالم',
    rankingBasis:
      'عدد مرات الوصول إلى نهائي كأس العالم للرجال (1930–2026، بما فيها مباراة حسم 1950)، لقبًا أو وصافة',
    unit: 'نهائي',
    sourceLabel: 'ويكيبيديا — قائمة نهائيات كأس العالم (النتائج حسب المنتخب)',
    source: 'https://en.wikipedia.org/wiki/List_of_FIFA_World_Cup_finals',
    asOf: '2026-12-15',
    entries: [
      { label: 'ألمانيا', value: 8 },
      { label: 'البرازيل', value: 7 },
      { label: 'الأرجنتين', value: 7 },
      { label: 'إيطاليا', value: 6 },
      { label: 'فرنسا', value: 4 },
      { label: 'هولندا', value: 3 },
      { label: 'أوروغواي', value: 2 },
      { label: 'إسبانيا', value: 2 },
      { label: 'تشيكوسلوفاكيا', value: 2 },
      { label: 'المجر', value: 2 },
    ],
  },
  {
    key: 'wc-team-wins',
    familyKey: 'top5-winners',
    scopeKey: 'world-cup',
    title: 'أكثر المنتخبات فوزًا بالمباريات في تاريخ كأس العالم',
    rankingBasis:
      'مجموع الانتصارات في نهائيات كأس العالم للرجال (1930–2026)، بدون التصفيات وباحتساب الأشواط الإضافية دون ركلات الترجيح',
    unit: 'انتصار',
    sourceLabel: 'ويكيبيديا — أرقام وإحصاءات كأس العالم (الجدول التاريخي للمنتخبات)',
    source:
      'https://en.wikipedia.org/wiki/FIFA_World_Cup_records_and_statistics',
    asOf: '2026-12-15',
    entries: [
      { label: 'البرازيل', value: 79 },
      { label: 'ألمانيا', value: 70 },
      { label: 'الأرجنتين', value: 54 },
      { label: 'إيطاليا', value: 45 },
      { label: 'فرنسا', value: 45 },
      { label: 'إنجلترا', value: 38 },
      { label: 'إسبانيا', value: 38 },
      { label: 'هولندا', value: 32 },
      { label: 'أوروغواي', value: 25 },
      { label: 'بلجيكا', value: 24 },
    ],
  },
  {
    key: 'wc-team-goals',
    familyKey: 'top5-scorers',
    scopeKey: 'world-cup',
    variantKey: 'all-time',
    title: 'أكثر المنتخبات تسجيلًا للأهداف في تاريخ كأس العالم',
    rankingBasis:
      'أهداف المنتخبات في نهائيات كأس العالم للرجال وحدها (1930–2026)، بدون التصفيات وبدون ركلات الترجيح',
    unit: 'هدف',
    sourceLabel: 'ويكيبيديا — أرقام وإحصاءات كأس العالم (الجدول التاريخي للمنتخبات)',
    source:
      'https://en.wikipedia.org/wiki/FIFA_World_Cup_records_and_statistics',
    asOf: '2026-12-15',
    entries: [
      { label: 'البرازيل', value: 247 },
      { label: 'ألمانيا', value: 243 },
      { label: 'الأرجنتين', value: 171 },
      { label: 'فرنسا', value: 156 },
      { label: 'إيطاليا', value: 128 },
      { label: 'إنجلترا', value: 124 },
      { label: 'إسبانيا', value: 122 },
      { label: 'هولندا', value: 107 },
      { label: 'أوروغواي', value: 92 },
      { label: 'السويد', value: 87 },
    ],
  },
  {
    key: 'wc-team-participations',
    familyKey: 'top5-appearances',
    scopeKey: 'world-cup',
    variantKey: 'teams',
    title: 'أكثر المنتخبات مشاركة في نهائيات كأس العالم',
    rankingBasis:
      'عدد نسخ نهائيات كأس العالم للرجال التي شارك فيها كل منتخب (1930–2026، إجمالي 23 نسخة)',
    unit: 'مشاركة',
    sourceLabel: 'ويكيبيديا — مشاركات المنتخبات في كأس العالم',
    source:
      'https://en.wikipedia.org/wiki/National_team_appearances_in_the_FIFA_World_Cup',
    asOf: '2026-12-15',
    entries: [
      { label: 'البرازيل', value: 23 },
      { label: 'ألمانيا', value: 21 },
      { label: 'الأرجنتين', value: 19 },
      { label: 'إيطاليا', value: 18 },
      { label: 'المكسيك', value: 18 },
      { label: 'إسبانيا', value: 17 },
      { label: 'إنجلترا', value: 17 },
      { label: 'فرنسا', value: 17 },
      { label: 'بلجيكا', value: 15 },
      { label: 'أوروغواي', value: 15 },
    ],
  },
  {
    key: 'wc-team-matches',
    familyKey: 'top5-appearances',
    scopeKey: 'world-cup',
    variantKey: 'teams',
    title: 'أكثر المنتخبات خوضًا للمباريات في تاريخ كأس العالم',
    rankingBasis:
      'مجموع المباريات التي خاضها كل منتخب في نهائيات كأس العالم للرجال وحدها (1930–2026)، بدون التصفيات',
    unit: 'مباراة',
    sourceLabel: 'ويكيبيديا — أرقام وإحصاءات كأس العالم (الجدول التاريخي للمنتخبات)',
    source:
      'https://en.wikipedia.org/wiki/FIFA_World_Cup_records_and_statistics',
    asOf: '2026-12-15',
    entries: [
      { label: 'البرازيل', value: 119 },
      { label: 'ألمانيا', value: 116 },
      { label: 'الأرجنتين', value: 96 },
      { label: 'إيطاليا', value: 83 },
      { label: 'إنجلترا', value: 82 },
      { label: 'فرنسا', value: 81 },
      { label: 'إسبانيا', value: 75 },
      { label: 'المكسيك', value: 65 },
      { label: 'أوروغواي', value: 62 },
      { label: 'هولندا', value: 59 },
    ],
  },
  // ── football-legends (men's official matches, live Wikipedia as of 2026-12-15)
  {
    key: 'legends-career-goals',
    familyKey: 'top5-scorers',
    scopeKey: 'football-legends',
    variantKey: 'all-time',
    title: 'أكثر اللاعبين تسجيلًا للأهداف الرسمية في التاريخ',
    rankingBasis:
      'الأهداف الرسمية في مسيرة كرة القدم للرجال (الأندية والمنتخب معًا) وفق تصنيف RSSSF حتى ديسمبر 2026',
    unit: 'هدف',
    sourceLabel: 'ويكيبيديا — قائمة اللاعبين أصحاب 500 هدف فأكثر (تصنيف RSSSF)',
    source:
      'https://en.wikipedia.org/wiki/List_of_footballers_with_500_or_more_goals',
    asOf: '2026-12-15',
    entries: [
      { label: 'كريستيانو رونالدو', value: 994 },
      { label: 'إرفين هيلمشن', value: 989 },
      { label: 'جوزيف بيكان', value: 950 },
      { label: 'ليونيل ميسي', value: 948 },
      { label: 'روني روك', value: 940 },
      { label: 'جيمي جونز', value: 840 },
      { label: 'فيرينتس بوشكاش', value: 802 },
      { label: 'فيرينتس دياك', value: 795 },
      { label: 'آبي لينسترا', value: 790 },
      { label: 'روماريو', value: 785 },
    ],
  },
  {
    key: 'legends-international-goals',
    familyKey: 'top5-scorers',
    scopeKey: 'football-legends',
    variantKey: 'national',
    title: 'أكثر الهدافين الدوليين في تاريخ كرة القدم',
    rankingBasis:
      'الأهداف الدولية الرسمية مع المنتخبات الأولى للرجال فقط حتى ديسمبر 2026',
    unit: 'هدف',
    sourceLabel: 'ويكيبيديا — قائمة اللاعبين أصحاب 50 هدفًا دوليًا فأكثر',
    source:
      'https://en.wikipedia.org/wiki/List_of_men%27s_footballers_with_50_or_more_international_goals',
    asOf: '2026-12-15',
    entries: [
      { label: 'كريستيانو رونالدو', value: 146 },
      { label: 'ليونيل ميسي', value: 126 },
      { label: 'علي دائي', value: 108 },
      { label: 'سونيل تشيتري', value: 95 },
      { label: 'روميلو لوكاكو', value: 94 },
      { label: 'هاري كين', value: 93 },
      { label: 'روبرت ليفاندوفسكي', value: 92 },
      { label: 'مختار دهاري', value: 89 },
      { label: 'علي مبخوت', value: 85 },
      { label: 'فيرينتس بوشكاش', value: 84 },
    ],
  },
  {
    key: 'legends-ballon-dor',
    familyKey: 'top5-ballon-dor',
    scopeKey: 'football-legends',
    variantKey: 'wins',
    title: 'أكثر اللاعبين فوزًا بالكرة الذهبية',
    rankingBasis:
      'جوائز الكرة الذهبية للرجال (Ballon d\'Or وFIFA Ballon d\'Or، من 1956 حتى 2026)',
    unit: 'لقب',
    sourceLabel: 'ويكيبيديا — الكرة الذهبية (الألقاب حسب اللاعب)',
    source: 'https://en.wikipedia.org/wiki/Ballon_d%27Or',
    asOf: '2026-12-15',
    entries: [
      { label: 'ليونيل ميسي', value: 8 },
      { label: 'كريستيانو رونالدو', value: 5 },
      { label: 'ميشيل بلاتيني', value: 3 },
      { label: 'يوهان كرويف', value: 3 },
      { label: 'ماركو فان باستن', value: 3 },
      { label: 'فرانز بيكنباور', value: 2 },
      { label: 'رونالدو الظاهرة', value: 2 },
      { label: 'ألفريدو دي ستيفانو', value: 2 },
      { label: 'كيفن كيغان', value: 2 },
      { label: 'كارل هاينز رومينيغه', value: 2 },
    ],
  },
  {
    key: 'legends-career-matches',
    familyKey: 'top5-appearances',
    scopeKey: 'football-legends',
    variantKey: 'career',
    title: 'أكثر اللاعبين خوضًا للمباريات الرسمية في التاريخ',
    rankingBasis:
      'المباريات الرسمية على مستوى الأندية والمنتخبات للرجال فقط حتى ديسمبر 2026',
    unit: 'مباراة',
    sourceLabel: 'ويكيبيديا — اللاعبون أصحاب 1,000 مباراة رسمية فأكثر',
    source:
      'https://en.wikipedia.org/wiki/List_of_men%27s_footballers_with_1,000_or_more_official_appearances',
    asOf: '2026-12-15',
    entries: [
      { label: 'فابيو', value: 1462 },
      { label: 'بيتر شيلتون', value: 1387 },
      { label: 'كريستيانو رونالدو', value: 1354 },
      { label: 'روجيريو سيني', value: 1226 },
      { label: 'ليونيل ميسي', value: 1224 },
      { label: 'لوكا مودريتش', value: 1192 },
      { label: 'تومي هاتشيسون', value: 1178 },
      { label: 'جواو موتينيو', value: 1169 },
      { label: 'جانلويجي بوفون', value: 1155 },
      { label: 'ياسوهيتو إندو', value: 1141 },
    ],
  },
  {
    key: 'legends-international-caps',
    familyKey: 'top5-appearances',
    scopeKey: 'football-legends',
    variantKey: 'national',
    title: 'أكثر اللاعبين خوضًا للمباريات الدولية في التاريخ',
    rankingBasis:
      'المباريات الدولية الرسمية المعتمدة من فيفا للمنتخبات الأولى للرجال حتى ديسمبر 2026',
    unit: 'مباراة',
    sourceLabel: 'ويكيبيديا — قائمة اللاعبين أصحاب 100 مباراة دولية فأكثر',
    source:
      'https://en.wikipedia.org/wiki/List_of_men%27s_footballers_with_100_or_more_international_caps',
    asOf: '2026-12-15',
    entries: [
      { label: 'كريستيانو رونالدو', value: 234 },
      { label: 'ليونيل ميسي', value: 208 },
      { label: 'لوكا مودريتش', value: 208 },
      { label: 'بدر المطوع', value: 202 },
      { label: 'سوه تشين آن', value: 195 },
      { label: 'حسن الهيدوس', value: 194 },
      { label: 'أحمد كانو', value: 193 },
      { label: 'أحمد حسن', value: 184 },
      { label: 'أندريس غواردادو', value: 182 },
      { label: 'ماينور فيغيروا', value: 181 },
    ],
  },
  {
    key: 'legends-transfer-fees',
    familyKey: 'top5-transfer-fees',
    scopeKey: 'football-legends',
    variantKey: 'all-time',
    title: 'أغلى صفقات الانتقال في تاريخ كرة القدم',
    rankingBasis:
      'أغلى انتقالات كرة القدم للرجال بالقيمة الأساسية المعلنة بالمليون يورو (بدون الإضافات غير المضمونة) حتى ديسمبر 2026',
    unit: 'مليون يورو',
    sourceLabel: 'ويكيبيديا — أغلى صفقات الانتقال في كرة القدم',
    source:
      'https://en.wikipedia.org/wiki/List_of_most_expensive_association_football_transfers',
    asOf: '2026-12-15',
    entries: [
      { label: 'نيمار إلى باريس سان جيرمان', value: 222 },
      { label: 'كيليان مبابي إلى باريس سان جيرمان', value: 180 },
      { label: 'إنزو فيرنانديز إلى مانشستر سيتي', value: 145.8 },
      { label: 'ألكسندر إيزاك إلى ليفربول', value: 144.5 },
      { label: 'مورغان روجرز إلى تشيلسي', value: 137.3 },
      { label: 'إليوت أندرسون إلى مانشستر سيتي', value: 135.5 },
      { label: 'جواو فيليكس إلى أتلتيكو مدريد', value: 126 },
      { label: 'يان ديوماندي إلى ريال مدريد', value: 125 },
      { label: 'برادلي باركولا إلى ليفربول', value: 125 },
      { label: 'إنزو فيرنانديز إلى تشيلسي', value: 121 },
    ],
  },
  {
    key: 'legends-total-trophies',
    familyKey: 'top5-trophies',
    scopeKey: 'football-legends',
    variantKey: 'all',
    title: 'أكثر اللاعبين تتويجًا بالألقاب الرسمية في التاريخ',
    rankingBasis:
      'مجموع البطولات الجماعية الرسمية للرجال (الأندية والمنتخب معًا) المعتمدة في قائمة ويكيبيديا الإسبانية حتى ديسمبر 2026',
    unit: 'لقب',
    sourceLabel: 'ويكيبيديا الإسبانية — اللاعبون الأكثر تتويجًا بالألقاب الرسمية',
    source:
      'https://es.wikipedia.org/wiki/Anexo:Futbolistas_con_m%C3%A1s_t%C3%ADtulos_oficiales',
    asOf: '2026-12-15',
    entries: [
      { label: 'ليونيل ميسي', value: 47 },
      { label: 'ماركينيوس', value: 44 },
      { label: 'داني ألفيش', value: 43 },
      { label: 'بدر المطوع', value: 41 },
      { label: 'فهد حمود', value: 41 },
      { label: 'حسام عاشور', value: 39 },
      { label: 'سيرجيو بوسكيتس', value: 38 },
      { label: 'أندريس إنييستا', value: 38 },
      { label: 'صالح الشيخ', value: 38 },
      { label: 'أنخيل دي ماريا', value: 38 },
    ],
  },
  {
    key: 'legends-ucl-titles',
    familyKey: 'top5-trophies',
    scopeKey: 'football-legends',
    variantKey: 'europe',
    title: 'أكثر اللاعبين تتويجًا بدوري أبطال أوروبا',
    rankingBasis:
      'ألقاب كأس أوروبا للأندية الأبطال ودوري أبطال أوروبا للرجال (1955–2026)، للاعبين فقط',
    unit: 'لقب',
    sourceLabel: 'ويكيبيديا — أرقام وإحصاءات دوري أبطال أوروبا (الأكثر تتويجًا)',
    source:
      'https://en.wikipedia.org/wiki/European_Cup_and_UEFA_Champions_League_records_and_statistics',
    asOf: '2026-12-15',
    entries: [
      { label: 'باكو خينتو', value: 6 },
      { label: 'توني كروس', value: 6 },
      { label: 'داني كارفاخال', value: 6 },
      { label: 'لوكا مودريتش', value: 6 },
      { label: 'ناتشو', value: 6 },
      { label: 'خوان ألونسو', value: 5 },
      { label: 'رافاييل ليسميس', value: 5 },
      { label: 'ماركيتوس', value: 5 },
      { label: 'هيكتور ريال', value: 5 },
      { label: 'ألفريدو دي ستيفانو', value: 5 },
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

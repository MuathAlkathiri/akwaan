/**
 * Canonical runtime and authoring aliases.
 *
 * Sourced directly from `ai/scripts/promote_approved_content.py` (lines 588-632)
 * to ensure that off-board authoring keys (e.g. "puzzles") resolve deterministically
 * to live production database entities (e.g. slug "world-1786388973542") across
 * preflight, generation, review, and promotion without database mutations.
 */

export const CANONICAL_WORLD_ALIASES: Record<string, readonly string[]> = {
  football: ['football', 'test', 'عالم كرة القدم', 'كرة قدم'],
  anime: ['anime', 'world-1785615381449', 'عالم الانمي', 'عالم الأنمي'],
  'video-games': [
    'video-games',
    'world-1785784447249',
    'عالم الالعاب الالكترونية',
    'عالم الألعاب الإلكترونية',
    'فيديو قيمز',
  ],
  puzzles: ['puzzles', 'world-1786388973542', 'عالم الالغاز', 'عالم الألغاز'],
  series: ['series', 'world-1786143410891', 'مسلسلات'],
  movies: ['movies', 'world-1787503885931', 'عالم الافلام', 'عالم الأفلام'],
  cars: ['cars', 'world-1787503872700', 'عالم السيارات'],
  'general-knowledge': [
    'general-knowledge',
    'world-1787503939420',
    'عالم المعلومات',
  ],
  // Music's runtime World carries its canonical slug (roadmap §25.6).
  music: ['music', 'الأغاني', 'عالم الأغاني', 'عالم الاغاني', 'اغاني'],
  // Food (owner, 2026-12-10). No runtime World exists yet; it is expected to be
  // created with the canonical slug, so the key and the Arabic name suffice.
  food: ['food', 'الأكل', 'الاكل', 'عالم الأكل', 'عالم الاكل'],
  // Animals (owner, 2026-12-11). No runtime World exists yet; it is expected
  // to be created with the canonical slug, like Food.
  animals: ['animals', 'الحيوانات', 'عالم الحيوانات'],
  // عالم الدول (owner, 2026-12-22). No runtime World exists yet; it is expected
  // to be created with the canonical slug, like Food.
  world: ['world', 'عالم الدول', 'الدول'],
  // كشكول (owner, 2026-12-27). No runtime World exists yet; it is expected to
  // be created with the canonical slug, like Food.
  kashkool: ['kashkool', 'كشكول', 'عالم كشكول'],
};

export const CANONICAL_SCOPE_ALIASES: Record<string, readonly string[]> = {
  'premier-league': [
    'premier-league',
    'scope-1785790447091',
    'الدوري الانجليزي',
    'الدوري الإنجليزي',
  ],
  'champions-league': [
    'champions-league',
    'scope-1785790471367',
    'ابطال اوروبا',
    'أبطال أوروبا',
    'دوري أبطال أوروبا',
  ],
  'world-cup': ['world-cup', 'scope-1785788790909', 'كأس العالم'],
  'saudi-league': ['saudi-league', 'scope-1785790461277', 'الدوري السعودي'],
  naruto: ['naruto', 'scope-1785795316988', 'ناروتو'],
  'one-piece': ['one-piece', 'scope-1785880972070', 'ون بيس'],
  'attack-on-titan': [
    'attack-on-titan',
    'scope-1785880979981',
    'هجوم العمالقة',
  ],
  bleach: ['bleach', 'scope-1785880986570', 'بليتش'],
  'call-of-duty': ['call-of-duty', 'scope-1785795334994', 'كول اوف ديوتي'],
  fifa: ['fifa', 'scope-1785881042167', 'فيفا'],
  gta: ['gta', 'قراند'],
  overwatch: ['overwatch', 'scope-1785881026837', 'اوفر ووتش'],
  // Cars — the six Scopes approved 2026-11-20 (roadmap §16.7). The runtime
  // records carry generated slugs, identical on staging and production.
  'american-cars': ['american-cars', 'scope-1788035599200', 'سيارات أمريكية'],
  'japanese-cars': ['japanese-cars', 'scope-1788035582286', 'سيارات يابانية'],
  'german-cars': ['german-cars', 'scope-1788035589713', 'سيارات ألمانية'],
  'korean-cars': ['korean-cars', 'scope-1794604104363', 'سيارات كورية'],
  'sports-cars': ['sports-cars', 'scope-1788035732770', 'سيارات رياضية'],
  'chinese-cars': ['chinese-cars', 'scope-1794604119861', 'سيارات صينية'],
  // Music — the four Scopes reconciled in Production 2026-09-03 (roadmap
  // §25.1, §25.6) keep their canonical slugs. egyptian-music supersedes the
  // retired pan-Arab arabic-music Scope.
  'saudi-music': ['saudi-music', 'أغاني سعودية', 'اغاني سعودية'],
  'gulf-music': ['gulf-music', 'أغاني خليجية', 'اغاني خليجية'],
  'egyptian-music': ['egyptian-music', 'أغاني مصرية', 'اغاني مصرية'],
  'international-music': [
    'international-music',
    'أغاني أجنبية',
    'اغاني اجنبية',
  ],
  'levantine-music': ['levantine-music', 'أغاني شامية', 'اغاني شامية'],
  'iraqi-music': ['iraqi-music', 'أغاني عراقية', 'اغاني عراقية'],
  sheilat: ['sheilat', 'شيلات', 'الشيلات'],
  // Player-facing name «أغاني مغربية» since 2026-12-14; the old name still
  // resolves, so a runtime Scope not yet renamed keeps matching.
  'maghreb-music': [
    'maghreb-music',
    'أغاني مغربية',
    'اغاني مغربية',
    'أغاني مغاربية',
    'اغاني مغاربية',
  ],
  'zaman-al-tayyibin': ['zaman-al-tayyibin', 'زمن الطيبين', 'زمن الطيّبين'],
  // Movies — the four production Scopes (live since 2026-12-11). Marvel and
  // Harry Potter were widened by the owner into «أبطال خارقين» and «فانتازيا
  // وسحر»; their old keys still resolve.
  superheroes: ['superheroes', 'marvel', 'أبطال خارقين', 'ابطال خارقين'],
  fantasy: ['fantasy', 'harry-potter', 'فانتازيا وسحر', 'فانتازيا و سحر'],
  'disney-pixar': ['disney-pixar', 'ديزني وبيكسار', 'ديزني و بيكسار'],
  'movies-mix': ['movies-mix', 'أفلام عالمية', 'افلام عالمية'],
  // Spacetoon — Arabic cartoon themes, Gate 1 (owner, 2026-12-11). No runtime
  // Scope exists yet; it is expected to be created with the canonical slug.
  spacetoon: ['spacetoon', 'سبيستون', 'سبيس تون'],
  // Food — Scope keys from the beta (owner, 2026-12-10); names from the
  // redesign (owner, 2026-12-18, docs/content/scopes/food/REDESIGN-2026-12-18.md).
  // The new name comes first after the key; the old name still resolves.
  // `arab-cuisine` is retired (every family paused) but stays until the owner
  // removes the runtime Scope. food-world-registration.spec.ts fails if this
  // block and the authoring manifest drift apart.
  'saudi-gulf-dishes': [
    'saudi-gulf-dishes',
    'سفرة البيت',
    'أكلات سعودية وخليجية',
  ],
  'restaurants-fast-food': [
    'restaurants-fast-food',
    'مطاعمنا',
    'مطاعم ووجبات سريعة',
  ],
  'world-dishes': ['world-dishes', 'أطباق عالمية', 'أكلات عالمية'],
  'sweets-coffee': ['sweets-coffee', 'حلا وقهوة', 'حلويات وقهوة'],
  'arab-cuisine': ['arab-cuisine', 'مطبخ عربي'],
  'snacks-baqala': ['snacks-baqala', 'البقالة', 'سناكات البقالة'],
  'wordplay-letters': [
    'wordplay-letters',
    'تلاعب بالكلمات',
    'حروف وكلمات',
    'لعب بالحروف',
  ],
  // Animals — updated display names (owner, 2026-12-20): برّية · بحرية · طيور · صحراوية
  // Previous display names kept as aliases for backward compatibility.
  // animals-world-registration.spec.ts fails if this block and the authoring
  // manifest drift apart.
  wild: ['wild', 'برّية', 'برية', 'حيوانات البر', 'البر'],
  marine: ['marine', 'بحرية', 'البحر'],
  birds: ['birds', 'طيور', 'الطيور'],
  desert: ['desert', 'صحراوية', 'البادية', 'الصحراء'],
  // عالم الدول — the eight regions (owner, 2026-12-22). The keys are the maps'
  // own; world-world-registration.spec.ts fails if they and the manifest drift.
  'arab-countries': ['arab-countries', 'الدول العربية'],
  'western-europe': ['western-europe', 'غرب أوروبا', 'غرب اوروبا'],
  'eastern-europe': ['eastern-europe', 'شرق أوروبا', 'شرق اوروبا'],
  'east-asia': ['east-asia', 'شرق آسيا', 'شرق اسيا'],
  'central-south-asia': [
    'central-south-asia',
    'وسط وجنوب آسيا',
    'وسط وجنوب اسيا',
  ],
  africa: ['africa', 'أفريقيا', 'افريقيا'],
  'north-america': ['north-america', 'أمريكا الشمالية', 'امريكا الشمالية'],
  'south-america': ['south-america', 'أمريكا الجنوبية', 'امريكا الجنوبية'],
  // كشكول — its seven Scopes (owner, 2026-12-27).
  // kashkool-world-registration.spec.ts fails if they and the manifest drift.
  brands: ['brands', 'ماركات'],
  tech: ['tech', 'تقنية', 'تقنيه'],
  inventions: ['inventions', 'اختراعات'],
  aviation: ['aviation', 'طيران'],
  'space-nature': ['space-nature', 'الكون والطبيعة', 'الكون والطبيعه'],
  trends: ['trends', 'ترندات'],
  ramadan: ['ramadan', 'رمضان'],
};

export const CANONICAL_CHALLENGE_TYPE_ALIASES: Record<
  string,
  readonly string[]
> = {
  marhala: ['marhala', 'المرحلة'],
  bomb: ['bomb', 'القنبلة'],
  combo: ['combo', 'الكومبو'],
  'read-your-opponent': ['read-your-opponent', 'اقرأ خصمك', 'اقرا خصمك'],
  closest: ['closest', 'مين اقرب', 'مين أقرب'],
  'moving-xo': [
    'moving-xo',
    'moving xo',
    'إكس أو',
    'اكس او',
    'إكس أو المتحرك',
    'اكس او المتحرك',
  ],
  'top-5': ['top-5', 'أفضل 5', 'افضل 5'],
  first_note: ['first_note', 'first-note', 'من أول نغمة', 'من اول نغمة'],
  'travel-call': ['travel-call', 'travel_call', 'رسالة من المسافر'],
  laqatha: ['laqatha', 'القطها'],
  'qassa-athar': [
    'qassa-athar',
    'qassa_athar',
    'خمّن المخفي',
    'خمن المخفي',
    'قصّ الأثر',
    'قص الأثر',
  ],
};

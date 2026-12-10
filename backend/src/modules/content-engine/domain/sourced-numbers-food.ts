import type {
  SourcedMetricSpec,
  SourcedNumberFamily,
  SourcedNumberRecord,
} from './sourced-numbers';

/**
 * Food «مين أقرب» numbers from Data's files (docs/content/scopes/food/DATA.md):
 * FAOSTAT food supply per person (`food-per-capita`) and The Economist's Big
 * Mac index (`big-mac-index`). The engine draws the record and fixes the
 * answer; the model only words the question, which always states the year or
 * the release (D-005).
 *
 * One reputable publisher is enough in Food (owner's standing rule): FAOSTAT
 * and The Economist are each the source of record for their number, so these
 * families take `single` records as well as `verified` ones. No second source
 * is invented.
 */

/** Accepted spellings of a number the question must state: Western digits. */
const stated = (value: number | string): string[] => [String(value)];

const KILO = ['كيلو', 'كجم', 'كغ', 'كيلوغرام', 'كيلوجرام', 'كيلوقرام'];
const RIYAL = ['ريال', 'SAR'];
const BIG_MAC = [
  'بيق ماك',
  'بق ماك',
  'بيغ ماك',
  'بيج ماك',
  'Big Mac',
  'بيگ ماك',
];

/**
 * Commodities a Gulf living room can picture, keyed by FAOSTAT's item name
 * (the part of `subject_en` before « — »). `ask` is how the question names it;
 * `mention` the spellings a model's own wording may use. Left out on
 * purpose: honey (under a kilo nearly everywhere), pulses, vegetable oils and
 * butter/ghee (abstract to estimate), and any pork item (never asked).
 */
interface FaoItem {
  ask: string;
  mention: string[];
  en: string;
}

const FAO_ITEMS: Record<string, FaoItem> = {
  'Rice and products': {
    ask: 'رز',
    mention: ['رز', 'أرز'],
    en: 'rice (and rice products)',
  },
  'Poultry meat': {
    ask: 'دجاج',
    mention: ['دجاج', 'دواجن'],
    en: 'poultry meat',
  },
  'Mutton and goat meat': {
    ask: 'لحم غنم وماعز',
    mention: ['غنم', 'ضأن', 'خروف', 'ماعز'],
    en: 'mutton and goat meat',
  },
  'Bovine meat': {
    ask: 'لحم بقر',
    mention: ['بقر', 'عجل'],
    en: 'beef (bovine meat)',
  },
  'Aquatic animals (fish and seafood)': {
    ask: 'سمك ومأكولات بحرية',
    mention: ['سمك', 'أسماك', 'مأكولات بحرية'],
    en: 'fish and seafood',
  },
  Dates: { ask: 'تمر', mention: ['تمر', 'تمور'], en: 'dates' },
  'Coffee and products': {
    ask: 'بن (قهوة)',
    // «بن» alone sits inside «لبنان» and «ابن».
    mention: ['قهوة'],
    en: 'coffee (beans and products)',
  },
  'Tea (including mate)': { ask: 'شاي', mention: ['شاي'], en: 'tea' },
  'Sugar and sweeteners': {
    ask: 'سكر ومحليات',
    mention: ['سكر'],
    en: 'sugar and sweeteners',
  },
  'Milk, excluding butter': {
    ask: 'حليب ومشتقاته',
    // «لبن» alone sits inside «لبنان».
    mention: ['حليب', 'ألبان'],
    en: 'milk and dairy products (milk equivalent, butter excluded)',
  },
  'Wheat and products': {
    ask: 'قمح ومنتجاته',
    mention: ['قمح', 'طحين', 'دقيق'],
    en: 'wheat and wheat products (flour, bread …)',
  },
  Bananas: { ask: 'موز', mention: ['موز'], en: 'bananas' },
  'Potatoes and products': {
    ask: 'بطاطس',
    mention: ['بطاطس', 'بطاطا'],
    en: 'potatoes',
  },
  'Tomatoes and products': {
    ask: 'طماطم',
    mention: ['طماطم', 'بندورة', 'طماط'],
    en: 'tomatoes',
  },
  Eggs: { ask: 'بيض', mention: ['بيض'], en: 'eggs' },
};

/**
 * Other names a player's question may use for a country; the Arabic name
 * itself comes from Data's `subject_ar`.
 */
const COUNTRY_ALIASES: Record<string, string[]> = {
  السعودية: ['المملكة'],
  الإمارات: ['امارات'],
  أمريكا: ['أميركا', 'الولايات المتحدة'],
  بريطانيا: ['المملكة المتحدة'],
  سوريا: ['سورية'],
  'كوريا الجنوبية': ['كوريا'],
};

/** Below five kilos a slider is a handful of positions (tea, bananas in Riyadh). */
const PER_CAPITA_MIN_KG = 5;

interface PerCapitaParts {
  item: FaoItem;
  itemEn: string;
  countryEn: string;
  country: string;
}

/** The commodity and the country of a FAOSTAT record, or null. */
function perCapitaParts(r: SourcedNumberRecord): PerCapitaParts | null {
  const [itemEn, countryEn] = r.subject_en.split(' — ');
  const item = FAO_ITEMS[itemEn];
  const country = (r.subject_ar ?? '').split(' — ')[1]?.trim();
  if (!item || !countryEn || !country) return null;
  return { item, itemEn, countryEn, country };
}

const countryMention = (country: string): string[] => [
  country,
  ...(COUNTRY_ALIASES[country] ?? []),
];

const part = (r: SourcedNumberRecord): PerCapitaParts => {
  const parts = perCapitaParts(r);
  if (!parts) throw new Error(`not a known FAOSTAT record: ${r.subject_en}`);
  return parts;
};

/**
 * The FAOSTAT records a question may ask: a known commodity, a country named
 * in Arabic by Data, the latest year of each, and at least five kilos.
 */
export function perCapitaQuestionRecords(
  records: readonly SourcedNumberRecord[],
): SourcedNumberRecord[] {
  const latest = new Map<string, SourcedNumberRecord>();
  for (const record of records) {
    if (record.metric !== 'per_capita_kg') continue;
    if (typeof record.year !== 'number' || !perCapitaParts(record)) continue;
    const held = latest.get(record.subject_en);
    if (!held || (held.year ?? 0) < record.year)
      latest.set(record.subject_en, record);
  }
  return [...latest.values()].filter(
    (record) => record.value >= PER_CAPITA_MIN_KG,
  );
}

const PER_CAPITA_KG: SourcedMetricSpec = {
  unit: 'كجم للفرد في السنة',
  template: (r) => {
    const p = part(r);
    return `كم كيلو ${p.item.ask} نصيب الفرد في ${p.country} بالسنة؟ (${r.year})`;
  },
  mustMention: (r) => {
    const p = part(r);
    return [
      p.item.mention,
      countryMention(p.country),
      ['نصيب'],
      KILO,
      stated(r.year ?? ''),
    ];
  },
  // The figure is food available for consumption, not what is eaten.
  mustNotMention: () => ['ياكل', 'ناكل', 'تاكل'],
  brief: (r) => {
    const p = part(r);
    return `the FAOSTAT food supply of ${p.item.en} per person in ${p.countryEn} in ${r.year}, in kilograms per person per year («نصيب الفرد»: food available for consumption, NOT what people actually eat — waste is not removed). The prompt asks «كم كيلو ${p.item.ask} نصيب الفرد في ${p.country} بالسنة؟», says «نصيب الفرد» (never «كم ياكل»), and states the year ${r.year} in Western digits`;
  },
  claim: (r) => {
    const p = part(r);
    return `FAOSTAT Food Balance Sheets, ${p.countryEn}, ${r.year}: food available for consumption of ${p.itemEn} = ${r.value} kg per person per year${typeof r.value_exact === 'number' ? ` (${r.value_exact} before rounding)` : ''}. A supply figure, not intake: waste is not removed.`;
  },
  strategy: (r) => {
    const p = part(r);
    return `Turn it into a weekly amount (a kilo a week is 52 a year) and place ${p.item.ask} in ${p.country} against what you know people there buy.`;
  },
};

const perCapitaFamily = (scopeKey: string): SourcedNumberFamily => ({
  scopeKey,
  familyKey: 'food-per-capita',
  datasetPath: `content-sources/food/${scopeKey}/numbers-per-capita.json`,
  mechanicKey: 'closest',
  defaultVariant: 'per-capita-kg',
  variants: { 'per-capita-kg': ['per_capita_kg'] },
  metrics: { per_capita_kg: PER_CAPITA_KG },
  acceptsSingleSource: true,
  prepare: perCapitaQuestionRecords,
  sliderStep: 1,
});

/**
 * Big Mac countries a Saudi player can place, keyed by the name The Economist
 * uses. Left out: the many smaller markets nobody here prices (Moldova,
 * Honduras, Azerbaijan …), the euro area (not a country), and Israel.
 */
const BIG_MAC_COUNTRIES: Record<string, { ar: string; mention: string[] }> = {
  'United Arab Emirates': { ar: 'الإمارات', mention: ['الإمارات', 'امارات'] },
  Kuwait: { ar: 'الكويت', mention: ['الكويت'] },
  Qatar: { ar: 'قطر', mention: ['قطر'] },
  Bahrain: { ar: 'البحرين', mention: ['البحرين'] },
  Oman: { ar: 'عُمان', mention: ['عمان'] },
  Egypt: { ar: 'مصر', mention: ['مصر'] },
  Jordan: { ar: 'الأردن', mention: ['الأردن'] },
  Lebanon: { ar: 'لبنان', mention: ['لبنان'] },
  'United States': {
    ar: 'أمريكا',
    mention: ['أمريكا', 'أميركا', 'الولايات المتحدة'],
  },
  Britain: { ar: 'بريطانيا', mention: ['بريطانيا', 'المملكة المتحدة'] },
  Switzerland: { ar: 'سويسرا', mention: ['سويسرا'] },
  Sweden: { ar: 'السويد', mention: ['السويد'] },
  Norway: { ar: 'النرويج', mention: ['النرويج'] },
  Turkey: { ar: 'تركيا', mention: ['تركيا'] },
  Japan: { ar: 'اليابان', mention: ['اليابان'] },
  China: { ar: 'الصين', mention: ['الصين'] },
  'South Korea': { ar: 'كوريا الجنوبية', mention: ['كوريا'] },
  India: { ar: 'الهند', mention: ['الهند'] },
  Pakistan: { ar: 'باكستان', mention: ['باكستان'] },
  Indonesia: { ar: 'إندونيسيا', mention: ['إندونيسيا', 'اندونيسيا'] },
  Malaysia: { ar: 'ماليزيا', mention: ['ماليزيا'] },
  Philippines: { ar: 'الفلبين', mention: ['الفلبين'] },
  Thailand: { ar: 'تايلاند', mention: ['تايلاند', 'تايلند'] },
  Singapore: { ar: 'سنغافورة', mention: ['سنغافورة'] },
  Australia: { ar: 'أستراليا', mention: ['أستراليا', 'استراليا'] },
  Canada: { ar: 'كندا', mention: ['كندا'] },
  Brazil: { ar: 'البرازيل', mention: ['البرازيل'] },
  Argentina: { ar: 'الأرجنتين', mention: ['الأرجنتين'] },
  Mexico: { ar: 'المكسيك', mention: ['المكسيك'] },
  'South Africa': {
    ar: 'جنوب أفريقيا',
    mention: ['جنوب أفريقيا', 'جنوب افريقيا'],
  },
};

const SAUDI = 'Saudi Arabia';

const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
const MONTHS_LEVANT = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

/** «Big Mac — Japan (2026-07-01)» → Japan. */
const bigMacCountry = (r: SourcedNumberRecord): string =>
  r.subject_en.replace(/^Big Mac — /, '').replace(/\s*\([^)]*\)\s*$/, '');

const releaseParts = (date: string) => {
  const [year, month] = date.split('-');
  const index = Number(month) - 1;
  return {
    year,
    month: MONTHS[index] ?? '',
    monthLevant: MONTHS_LEVANT[index],
  };
};

/**
 * The Big Mac records a question may ask: a known country's latest release,
 * with the Saudi price of that same release as the question's anchor. Saudi
 * Arabia itself is the anchor, never asked; a country priced exactly as we
 * are is left out, because the anchor would state its answer.
 */
export function bigMacQuestionRecords(
  records: readonly SourcedNumberRecord[],
): SourcedNumberRecord[] {
  const saudi = new Map<string, number>();
  const latest = new Map<string, SourcedNumberRecord>();
  for (const record of records) {
    if (record.metric !== 'local_price_sar' || !record.date) continue;
    const country = bigMacCountry(record);
    if (country === SAUDI) {
      saudi.set(record.date, record.value);
      continue;
    }
    if (!BIG_MAC_COUNTRIES[country]) continue;
    const held = latest.get(country);
    if (!held || (held.date ?? '') < record.date) latest.set(country, record);
  }
  const out: SourcedNumberRecord[] = [];
  for (const record of latest.values()) {
    const anchor = saudi.get(record.date!);
    if (anchor === undefined || anchor === record.value) continue;
    out.push({ ...record, anchor_value: anchor });
  }
  return out;
}

const bigMacPlace = (r: SourcedNumberRecord) => {
  const en = bigMacCountry(r);
  const country = BIG_MAC_COUNTRIES[en];
  if (!country || !r.date || typeof r.anchor_value !== 'number')
    throw new Error(`not a prepared Big Mac record: ${r.subject_en}`);
  return { en, ...country, anchor: r.anchor_value, ...releaseParts(r.date) };
};

const LOCAL_PRICE_SAR: SourcedMetricSpec = {
  unit: 'ريال',
  template: (r) => {
    const p = bigMacPlace(r);
    return `البيق ماك عندنا بـ${p.anchor} ريال. كم سعره في ${p.ar} بالريال؟ (${p.month} ${p.year})`;
  },
  mustMention: (r) => {
    const p = bigMacPlace(r);
    return [
      BIG_MAC,
      p.mention,
      RIYAL,
      stated(p.year),
      [p.month, ...(p.monthLevant ? [p.monthLevant] : [])],
      stated(p.anchor),
    ];
  },
  brief: (r) => {
    const p = bigMacPlace(r);
    return `the price of one Big Mac in ${p.en} in The Economist's Big Mac index of ${p.month} ${p.year}, converted to Saudi riyals. The prompt gives the Saudi price of the same release as the anchor («البيق ماك عندنا بـ${p.anchor} ريال»), asks the price in ${p.ar} in riyals, and states the release (${p.month} ${p.year}); those two numbers, ${p.anchor} and ${p.year}, are the only ones it writes`;
  },
  claim: (r) => {
    const p = bigMacPlace(r);
    return `The Economist's Big Mac index, release ${r.date}: a Big Mac in ${p.en} costs ${r.local_price ?? '?'} ${r.currency ?? ''}, ${typeof r.value_exact === 'number' ? `${r.value_exact} SAR` : `${r.value} SAR`} at the index's dollar price × ${r.usd_to_sar ?? 3.755} SAR/USD, ${r.value} SAR rounded. Saudi Arabia in the same release: ${p.anchor} SAR.`;
  },
  strategy: (r) => {
    const p = bigMacPlace(r);
    return `Start from our ${p.anchor} riyals and decide whether ${p.ar} is dearer or cheaper, then by how much.`;
  },
};

export const FOOD_SOURCED_NUMBER_FAMILIES: readonly SourcedNumberFamily[] = [
  perCapitaFamily('saudi-gulf-dishes'),
  perCapitaFamily('arab-cuisine'),
  perCapitaFamily('world-dishes'),
  {
    scopeKey: 'restaurants-fast-food',
    familyKey: 'big-mac-index',
    datasetPath:
      'content-sources/food/restaurants-fast-food/big-mac-index.json',
    mechanicKey: 'closest',
    defaultVariant: 'price-in-country',
    variants: { 'price-in-country': ['local_price_sar'] },
    metrics: { local_price_sar: LOCAL_PRICE_SAR },
    acceptsSingleSource: true,
    prepare: bigMacQuestionRecords,
    sliderStep: 1,
  },
];

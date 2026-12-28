import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { COUNTRY_FLAG_CARDS } from './country-flag-cards.data';

/**
 * Which country a page's words name, decided by code: «سويدية», "Swedish" and
 * "Sweden" are one answer, shown to players by one name. The names are the
 * reviewed flag cards'; a country on neither list is not recognised, so a fact
 * about it is not confirmed.
 */
interface CountryWords {
  name: string;
  words: readonly string[];
}

const DEMONYMS: Readonly<Record<string, readonly string[]>> = {
  sa: ['سعودي', 'Saudi'],
  ae: ['إماراتي', 'Emirati'],
  kw: ['كويتي', 'Kuwaiti'],
  qa: ['قطري', 'Qatari'],
  bh: ['بحريني', 'Bahraini'],
  eg: ['مصري', 'Egyptian'],
  lb: ['لبناني', 'Lebanese'],
  jo: ['أردني', 'Jordanian'],
  ma: ['مغربي', 'Moroccan'],
  gb: ['بريطاني', 'إنجليزي', 'British', 'English', 'Scottish', 'Anglo'],
  ch: ['سويسري', 'Swiss'],
  fr: ['فرنسي', 'French'],
  de: ['ألماني', 'German'],
  it: ['إيطالي', 'Italian'],
  es: ['إسباني', 'Spanish'],
  nl: ['هولندي', 'Dutch'],
  at: ['نمساوي', 'Austrian'],
  gr: ['يوناني', 'Greek'],
  pt: ['برتغالي', 'Portuguese'],
  be: ['بلجيكي', 'Belgian'],
  ie: ['أيرلندي', 'Irish'],
  fi: ['فنلندي', 'Finnish'],
  se: ['سويدي', 'Swedish'],
  no: ['نرويجي', 'Norwegian'],
  dk: ['دنماركي', 'Danish'],
  jp: ['ياباني', 'Japanese'],
  cn: ['صيني', 'Chinese'],
  kr: ['كوري', 'كوري جنوبي', 'South Korean', 'Korean'],
  th: ['تايلندي', 'Thai'],
  my: ['ماليزي', 'Malaysian'],
  id: ['إندونيسي', 'Indonesian'],
  sg: ['سنغافوري', 'Singaporean'],
  tr: ['تركي', 'Turkish'],
  in: ['هندي', 'Indian'],
  pk: ['باكستاني', 'Pakistani'],
  us: ['أمريكي', 'أميركي', 'American'],
  ca: ['كندي', 'Canadian'],
  mx: ['مكسيكي', 'Mexican'],
  ru: ['روسي', 'Russian'],
  pl: ['بولندي', 'Polish'],
  ua: ['أوكراني', 'Ukrainian'],
  za: ['جنوب أفريقي', 'South African'],
  br: ['برازيلي', 'Brazilian'],
  ar: ['أرجنتيني', 'Argentine'],
  au: ['أسترالي', 'Australian'],
  nz: ['نيوزيلندي', 'New Zealand'],
  tw: ['تايواني', 'Taiwanese'],
  cz: ['تشيكي', 'Czech'],
  hk: [],
};

/** Countries brands come from that the flag cards do not hold. */
const MORE: Readonly<Record<string, CountryWords>> = {
  sa: { name: 'السعودية', words: ['السعودية', 'Saudi Arabia', 'KSA'] },
  au: { name: 'أستراليا', words: ['أستراليا', 'Australia'] },
  nz: { name: 'نيوزيلندا', words: ['نيوزيلندا', 'New Zealand'] },
  tw: { name: 'تايوان', words: ['تايوان', 'Taiwan'] },
  cz: { name: 'التشيك', words: ['التشيك', 'جمهورية التشيك', 'Czechia'] },
  us: {
    name: 'أمريكا',
    words: [
      'أمريكا',
      'أميركا',
      'الولايات المتحدة',
      'United States',
      'USA',
      'U.S.',
    ],
  },
  gb: {
    name: 'بريطانيا',
    words: ['بريطانيا', 'المملكة المتحدة', 'United Kingdom', 'UK', 'Scotland'],
  },
  kr: { name: 'كوريا الجنوبية', words: ['كوريا', 'South Korea', 'Korea'] },
};

const COUNTRIES = new Map<string, CountryWords>();
for (const { iso2, name, accepted } of COUNTRY_FLAG_CARDS)
  COUNTRIES.set(iso2, { name, words: [name, ...accepted] });
for (const [iso2, more] of Object.entries(MORE))
  COUNTRIES.set(iso2, {
    name: COUNTRIES.get(iso2)?.name ?? more.name,
    words: [...(COUNTRIES.get(iso2)?.words ?? []), ...more.words],
  });

/** «السويدية», «سويديه» and «سويدي» as one word. */
const stem = (word: string): string =>
  /^[a-z.]+$/.test(word)
    ? word
    : word
        .replace(/^(?:وال|بال|لل|ال)(?=.{3})/u, '')
        .replace(/(?<=.{3}ي)ه$/u, '');

const stemmed = (text: string): string =>
  normalizeAnswer(text).split(' ').map(stem).join(' ');

/** Every word that names a country, the longest first: «جنوب أفريقيا» is one. */
const WORDS: readonly (readonly [string, string])[] = [...COUNTRIES.entries()]
  .flatMap(([iso2, { words }]) =>
    [...words, ...(DEMONYMS[iso2] ?? [])].map(
      (word) => [stemmed(word), iso2] as const,
    ),
  )
  .filter(([word]) => word.length > 1)
  .sort((a, b) => b[0].length - a[0].length);

export const countryName = (iso2: string): string | null =>
  COUNTRIES.get(iso2)?.name ?? null;

/** The countries a text names, each once. */
export function countriesIn(text: string): string[] {
  let rest = ` ${stemmed(text)} `;
  const found = new Set<string>();
  for (const [word, iso2] of WORDS) {
    if (!rest.includes(` ${word} `)) continue;
    found.add(iso2);
    rest = rest.split(` ${word} `).join('  ');
  }
  return [...found];
}

/** The one country a value names; null for none, and for more than one. */
export function countryOf(value: string): string | null {
  const found = countriesIn(value);
  return found.length === 1 ? found[0] : null;
}

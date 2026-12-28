import { countriesIn } from './country-names';
import { partsNaming } from './page-text';
import { namesAny } from './thing-names';

/**
 * The countries a page calls a brand's own: the nationality it gives it and
 * where it says it is based. Moncler began in France and is known as Italian,
 * so «من أي دولة؟» has two right answers and is not asked.
 */

/** Cities brands are based in, for pages that name no country beside them. */
const CITIES: Readonly<Record<string, string>> = {
  paris: 'fr',
  باريس: 'fr',
  london: 'gb',
  لندن: 'gb',
  milan: 'it',
  ميلانو: 'it',
  rome: 'it',
  روما: 'it',
  florence: 'it',
  'new york': 'us',
  نيويورك: 'us',
  'los angeles': 'us',
  oregon: 'us',
  california: 'us',
  geneva: 'ch',
  جنيف: 'ch',
  zurich: 'ch',
  berlin: 'de',
  برلين: 'de',
  munich: 'de',
  madrid: 'es',
  مدريد: 'es',
  barcelona: 'es',
  برشلونة: 'es',
  stockholm: 'se',
  ستوكهولم: 'se',
  copenhagen: 'dk',
  amsterdam: 'nl',
  أمستردام: 'nl',
  tokyo: 'jp',
  طوكيو: 'jp',
  seoul: 'kr',
  istanbul: 'tr',
  إسطنبول: 'tr',
  dubai: 'ae',
  دبي: 'ae',
  riyadh: 'sa',
  الرياض: 'sa',
  jeddah: 'sa',
  جدة: 'sa',
};
const placesIn = (text: string): string[] => {
  const named = countriesIn(text);
  // «Paris, Texas, U.S.»: a country beside the city is the page's own word.
  return named.length
    ? named
    : Object.entries(CITIES).flatMap(([city, iso2]) =>
        new RegExp(`(?:^|[^\\p{L}])${city}(?!\\p{L})`, 'iu').test(text)
          ? [iso2]
          : [],
      );
};

/** What follows is about its owner, not about it. */
const OWNER =
  /\b(?:own(?:ed|s|er)|subsidiar|part of|acqui|bought|parent|division of)|مملوك|تابع|تملك|يملك|استحوذ|اشتر/iu;
const ABOUT_IT =
  /^(?:it|its|the (?:company|brand|house|firm|label)|founded|established|الشركة|الماركة|العلامة|الدار|تأسست|مقر)(?!\p{L})/iu;
const CLAUSE_END =
  /[,.;:()«»،؛]|(?:^|\s)(?:that|which|who|founded|established|created|based|headquartered|known|speciali[sz]\S*|producing|selling|in|of|by|for|with|and|تأسست|أسس\S*|اسس\S*|التي|الذي|مقر\S*|متخصص\S*|في|من|على)(?=\s|$)/iu;
const BASE_END =
  /[.;()]|\b(?:and|with|which|since|for|by|where|while)\b|(?:^|\s)(?:و|حيث|منذ)(?=\s|$)/iu;
/** «Nike's European Headquarters»: one office of many. */
const REGIONAL =
  /europe|regional|asia|china|middle east|americas|أوروب|إقليمي|الإقليمي|الشرق الأوسط/iu;

const until = (text: string, end: RegExp): string => {
  const at = text.search(end);
  return at < 0 ? text : text.slice(0, at);
};

export function countriesCalled(
  page: { title: string; text: string },
  names: readonly string[],
  chars: number,
): Array<{ country: string; sentence: string }> {
  const found: Array<{ country: string; sentence: string }> = [];
  const sentences = partsNaming(page.text, names, chars)
    .split(/\n|(?<=[.!؟?])(?:\[\w+\])*\s+(?=[\p{Lu}\u0600-\u06ff"«])/u)
    .filter((one) => ABOUT_IT.test(one.trim()) || namesAny(one, names));
  for (const sentence of sentences) {
    const own = until(sentence, OWNER);
    const add = (countries: readonly string[]) =>
      countries.forEach((country) =>
        found.push({ country, sentence: sentence.trim().slice(0, 300) }),
      );
    const called =
      /\b(?:is|became|remains) (?:now )?an? (.+)/isu.exec(own)?.[1] ??
      /(?:^|\s)(?:هي|هو|تعد|تعتبر)\s+(.+)/su.exec(own)?.[1];
    if (called) add(countriesIn(until(called.slice(0, 90), CLAUSE_END)));
    const base =
      /^(.*?)(?:\b(?:headquartered|based) (?:in|near|at)|(?:مقره|مقرها|مقر الشركة|المقر)(?:\s+\S+){0,2}?\s+(?:في|ب))\s+(.+)/isu.exec(
        own,
      );
    if (base && !REGIONAL.test(base[1].slice(-40)))
      add(placesIn(until(base[2].slice(0, 80), BASE_END)));
  }
  return found;
}

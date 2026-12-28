import type { FoundPage, ReadPage, SubjectReading } from './fact-evidence';
import { isListTitle } from './saudi-evidence';
import { namesAny, saysItSpread } from './thing-names';

/**
 * The year a thing spread, when a page or a dated result ties its name to it.
 * The year it was made is another matter: an old song that comes back is new
 * as a trend only when something says so.
 */

/** The sentence tells when the thing was made, not when it spread. */
const MADE =
  /\b(?:releas|launch|publish(?!ed \d)|album|debut|record)|(?:^|[^\p{L}])(?:صدر|أصدر|اصدر|إصدار|اصدار|طرح|ألبوم|البوم|أطلق|اطلق|نزلت|نزل)/iu;

const yearsIn = (text: string): number[] => [
  ...new Set(
    [...text.matchAll(/(?<!\d)(?:19|20)\d\d(?!\d)/g)].map(([year]) =>
      Number(year),
    ),
  ),
];

/** The year an address is filed under: «/2026/08/23/». */
const yearOfAddress = (url: string): number | null => {
  const found = /\/(20\d\d)[/-]\d{1,2}(?:[/-]|$)/.exec(url);
  return found ? Number(found[1]) : null;
};

/** A headline that names it as a trend, dated this year and no other. */
function isDatedTo(
  year: number,
  { url, title, snippet }: FoundPage,
  names: readonly string[],
): boolean {
  if (!saysItSpread(title) || !namesAny(title, names)) return false;
  const own = new Set(names.flatMap(yearsIn));
  const written = yearsIn(`${title} ${snippet}`).filter((one) => !own.has(one));
  // An article of this year about a trend of another is not this year's.
  if (written.some((one) => one !== year)) return false;
  return written.length > 0 || yearOfAddress(url) === year;
}

export function provenTrendYear(input: {
  reading: Pick<SubjectReading, 'year' | 'month' | 'yearPage' | 'yearSentence'>;
  names: readonly string[];
  /** The pages the reader was shown, and which of them name this very thing. */
  pages: readonly ReadPage[];
  naming: ReadonlySet<number>;
  /** Results of sites that may be read; posts prove no year. */
  found: readonly FoundPage[];
  isOnPage: (sentence: string, page: ReadPage | undefined) => boolean;
}): { year: number; month: number | null } | null {
  const { reading, names, pages, naming } = input;
  const own = [...naming].map((at) => pages[at]);
  const lists = own
    .filter(({ title }) => isListTitle(title) && saysItSpread(title))
    .map(({ title }) => yearsIn(title))
    .filter((years) => years.length === 1)
    .flat();

  const { year, month, yearSentence } = reading;
  if (year === null)
    return new Set(lists).size === 1 ? { year: lists[0], month: null } : null;

  const page = naming.has(reading.yearPage)
    ? pages[reading.yearPage]
    : undefined;
  const said =
    page !== undefined &&
    input.isOnPage(yearSentence, page) &&
    yearsIn(yearSentence).includes(year) &&
    !MADE.test(yearSentence) &&
    saysItSpread(`${page.title} ${yearSentence}`) &&
    namesAny(`${page.title} ${yearSentence}`, names);
  if (said) return { year, month };
  const dated =
    lists.includes(year) ||
    [
      ...input.found,
      ...own.map(({ url, title }) => ({ url, title, snippet: '' })),
    ].some((row) => isDatedTo(year, row, names));
  return dated ? { year, month: null } : null;
}

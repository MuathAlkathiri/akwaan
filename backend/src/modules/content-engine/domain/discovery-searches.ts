import type { FactQuery, FactRecipe } from './fact-recipe';

const MONTHS = [
  ['يناير', 'January'],
  ['فبراير', 'February'],
  ['مارس', 'March'],
  ['أبريل', 'April'],
  ['مايو', 'May'],
  ['يونيو', 'June'],
  ['يوليو', 'July'],
  ['أغسطس', 'August'],
  ['سبتمبر', 'September'],
  ['أكتوبر', 'October'],
  ['نوفمبر', 'November'],
  ['ديسمبر', 'December'],
] as const;

export const fillQuery = (
  query: FactQuery,
  values: Record<string, string>,
): FactQuery => ({
  ...query,
  q: query.q
    .replace(/\{(\w+)\}/g, (_hole, name: string) => values[name] ?? '')
    .replace(/\s+/g, ' ')
    .trim(),
});

/**
 * The searches that find a recipe's subjects, in the order they are made: the
 * newest year first. This year and the last go month by month, back from the
 * month we are in, with one of the year's own searches after each month, so no
 * one kind of search takes the money; older years as years only.
 */
export function discoverySearches(
  recipe: FactRecipe,
  input: { year?: number; now: Date },
): FactQuery[] {
  const { discover, discoverMonthly = [] } = recipe.search!;
  if (recipe.oldestYear === undefined) return discover;
  const thisYear = input.now.getUTCFullYear();
  const searches: FactQuery[] = [];
  const oldest = input.year ?? recipe.oldestYear;
  for (let year = input.year ?? thisYear; year >= oldest; year -= 1) {
    const yearly = discover.map((query) =>
      fillQuery(query, { year: String(year) }),
    );
    if (
      discoverMonthly.length &&
      (year === thisYear || year === thisYear - 1)
    ) {
      const last = year === thisYear ? input.now.getUTCMonth() : 11;
      for (let month = last; month >= 0; month -= 1) {
        const [arabic, english] = MONTHS[month];
        searches.push(
          ...discoverMonthly.map((query) =>
            fillQuery(query, {
              year: String(year),
              month: query.language === 'ar' ? arabic : english,
            }),
          ),
          ...yearly.splice(0, 1),
        );
      }
    }
    searches.push(...yearly);
  }
  return searches;
}

import type { FoundPage, ReadPage } from './fact-evidence';
import type { FactRecipe } from './fact-recipe';
import { isListTitle } from './saudi-evidence';
import { siteOf } from './site-of';
import { isSameName, namesAny, saysItSpread } from './thing-names';

/**
 * Which of the things a round of searches named are read about, and in what
 * order. A reading costs more than a search, so the money goes first to what a
 * page itself calls a trend or several sites name.
 */

/** Subjects of one search, and of one form, read about in one round. */
export const PER_SEARCH = 5;
export const PER_FORM = 4;

export interface Candidate {
  arabic: string;
  english: string;
  /** What the reader took it for; it decides an order, and proves nothing. */
  kind: string;
  /** The searches that named it. */
  searches: string[];
  /** The sites that name it. */
  sites: string[];
  /** A page's own line says it spread. */
  ownLine: boolean;
  /** It stands in a list of trends. */
  inList: boolean;
}

export const namesOfCandidate = ({
  arabic,
  english,
}: Pick<Candidate, 'arabic' | 'english'>): string[] =>
  [arabic, english].filter(Boolean);

/** How the results and pages of a search name a thing. */
export function placeOf(
  names: readonly string[],
  results: readonly FoundPage[],
  pages: readonly ReadPage[],
): Pick<Candidate, 'sites' | 'ownLine' | 'inList'> {
  const shown = [
    ...results.map(({ url, title, snippet }) => ({
      url,
      title,
      text: snippet,
    })),
    ...pages,
  ];
  const sites = new Set<string>();
  let ownLine = false;
  let inList = false;
  for (const { url, title, text } of shown) {
    const lines = [title, ...text.split(/\n|(?<=[.!؟?])\s+/u)].filter((line) =>
      namesAny(line, names),
    );
    if (!lines.length) continue;
    sites.add(siteOf(url));
    ownLine ||= lines.some(saysItSpread);
    inList ||= isListTitle(title) && saysItSpread(title);
  }
  return { sites: [...sites], ownLine, inList };
}

/** Whether a thing is worth reading about at all. */
export function isWorthReading(
  { kind, sites, ownLine, inList }: Candidate,
  { leaveOut, mustSpread, ownLine: strict }: FactRecipe,
): boolean {
  if (leaveOut?.includes(kind)) return false;
  // A song is in every chart; only one a page calls a trend is a trend.
  if (strict?.includes(kind)) return ownLine;
  return !mustSpread || ownLine || inList || sites.length > 1;
}

/** One entry a thing, whatever search or spelling named it. */
export function merged(candidates: readonly Candidate[]): Candidate[] {
  const kept: Candidate[] = [];
  for (const one of candidates) {
    const same = kept.find((other) =>
      namesOfCandidate(other).some((name) =>
        namesOfCandidate(one).some((own) => isSameName(name, own)),
      ),
    );
    if (!same) {
      kept.push({ ...one });
      continue;
    }
    same.arabic ||= one.arabic;
    same.english ||= one.english;
    same.searches = [...new Set([...same.searches, ...one.searches])];
    same.sites = [...new Set([...same.sites, ...one.sites])];
    same.ownLine ||= one.ownLine;
    same.inList ||= one.inList;
  }
  return kept;
}

const rankOf = ({ ownLine, sites }: Candidate) =>
  (ownLine ? 2 : 0) + (sites.length > 1 ? 1 : 0);

/** The strongest first; `later` holds what the round's limits left out. */
export function pickSubjects(
  candidates: readonly Candidate[],
  limits = { search: PER_SEARCH, form: PER_FORM },
): { now: Candidate[]; later: Candidate[] } {
  const ranked = candidates
    .map((one, index) => ({ one, index }))
    .sort(
      (a, b) =>
        rankOf(b.one) - rankOf(a.one) ||
        b.one.sites.length - a.one.sites.length ||
        a.index - b.index,
    )
    .map(({ one }) => one);
  const bySearch = new Map<string, number>();
  const byForm = new Map<string, number>();
  const now: Candidate[] = [];
  const later: Candidate[] = [];
  for (const one of ranked) {
    // Counted on the search with the most room: several may name it.
    const search = [...one.searches].sort(
      (a, b) => (bySearch.get(a) ?? 0) - (bySearch.get(b) ?? 0),
    )[0];
    const used = bySearch.get(search) ?? 0;
    const alike = one.kind ? (byForm.get(one.kind) ?? 0) : 0;
    if (used >= limits.search || alike >= limits.form) {
      later.push(one);
      continue;
    }
    bySearch.set(search, used + 1);
    if (one.kind) byForm.set(one.kind, alike + 1);
    now.push(one);
  }
  return { now, later };
}

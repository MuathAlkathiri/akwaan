import type { FactSaudiEvidence } from './engine-facts';
import type { FoundPage, ReadPage } from './fact-evidence';
import type { FactRecipe, SaudiEvidenceKind } from './fact-recipe';
import { onSite, siteOf } from './site-of';
import { namesAny, saysItSpread } from './thing-names';

/** What shows that people in Saudi Arabia know a thing. */

const SAUDI_NEWS = [
  'spa.gov.sa',
  'sabq.org',
  'okaz.com.sa',
  'alriyadh.com',
  'al-jazirah.com',
  'alwatan.com.sa',
  'al-madina.com',
  'alyaum.com',
  'aleqt.com',
  'makkahnewspaper.com',
  'albiladdaily.com',
  'arabnews.com',
  'saudigazette.com.sa',
  'ajel.sa',
  'almowaten.net',
  'almarsd.com',
  'akhbaar24.com',
  'argaam.com',
  'alekhbariya.net',
  'thmanyah.com',
];
/** Saudi-owned, written for all Arabs: a page counts when it names Saudi Arabia. */
const PAN_ARAB_NEWS = [
  'alarabiya.net',
  'aawsat.com',
  'independentarabia.com',
  'sayidaty.net',
  'hiamag.com',
  'arrajol.com',
  'mbc.net',
];
/** Shops that sell in Saudi Arabia, beside every «.sa» site. */
const SAUDI_SHOPS = ['jarir.com', 'extra.com', 'noon.com', 'namshi.com'];

/** Guides to the branches of Saudi malls: a page counts for the shop it is of. */
const SAUDI_MALL_GUIDES = ['mallsruh.com', 'saudi-guide.com'];

/** «الرياض», and not «الرياضية»; «جدة», and not «جده» the grandfather. */
const SAUDI_PLACE =
  /(?:^|[^\p{L}])(?:و|ف)?(?:ب|ل|ك)?(?:ال|لل)?سعودي|(?:^|[^\p{L}])(?:و|ف)?(?:ال|بال|لل)رياض(?!\p{L})|(?:^|[^\p{L}])(?:و|ف)?(?:ب|ل)?جدة(?!\p{L})|#جده(?!\p{L})|\b(?:saudi|riyadh|jeddah|ksa\b)/iu;
/** «المملكة» alone is ours in our own press; «المملكة المتحدة» is not. */
const KINGDOM =
  /(?:^|[^\p{L}])(?:و|ف)?(?:ال|بال|لل)مملكة(?!\p{L}|\s+(?:المتحدة|المغربية|الأردنية|الاردنية|الهاشمية))/u;
const namesSaudi = (text: string) =>
  SAUDI_PLACE.test(text) || KINGDOM.test(text);

const LIST_WORDS =
  /(?:أكثر|اكثر|أشهر|اشهر|أبرز|ابرز|حصاد|قائم[ةه]|ترند|الأعلى|\btop\b|most|trend|year in search)/iu;
/** Sites that must use the name for it to be common in Arabic. */
const MANY_ARABIC_SITES = 5;

export const isListTitle = (title: string): boolean => LIST_WORDS.test(title);

/** The part of a world site made for Saudi Arabia: «sa.hm.com», «/sa-ar/». */
export function isSaudiSection(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    return (
      hostname
        .split('.')
        .slice(0, -2)
        .some((part) => /^(?:sa|ksa|saudi)$/.test(part)) ||
      pathname
        .toLowerCase()
        .split('/')
        .slice(1, 4)
        .some((part) =>
          /^(?:ksa|sa-ar|ar-sa|sa-en|en-sa|saudi(?:-(?:ar|en|arabia))?)$/.test(
            part,
          ),
        )
    );
  } catch {
    return false;
  }
}

function saudiKindOf(
  page: ReadPage,
  year: number | null,
  names: readonly string[],
): SaudiEvidenceKind | null {
  if (
    year !== null &&
    isListTitle(page.title) &&
    namesSaudi(page.title) &&
    page.title.includes(String(year))
  )
    return 'saudi-year-list';
  if (onSite(page.url, SAUDI_NEWS)) return 'saudi-news';
  if (onSite(page.url, PAN_ARAB_NEWS))
    return namesSaudi(`${page.title}\n${page.text}`) ? 'saudi-news' : null;
  if (/\.sa$/.test(siteOf(page.url))) return 'saudi-official';
  if (onSite(page.url, SAUDI_SHOPS))
    return /noon\.com|namshi\.com/.test(siteOf(page.url)) &&
      !/saudi/i.test(page.url)
      ? null
      : 'saudi-official';
  if (onSite(page.url, SAUDI_MALL_GUIDES))
    return namesAny(page.title, names) &&
      namesSaudi(`${page.title}\n${page.text}`)
      ? 'saudi-official'
      : null;
  return isSaudiSection(page.url) ? 'saudi-official' : null;
}

/** The line of a page that names the thing, cut short. */
function lineNaming(text: string, names: readonly string[]): string | null {
  const line = text
    .split(/\n|(?<=[.!؟?])\s+/u)
    .find((one) => namesAny(one, names));
  return line ? line.trim().slice(0, 240) : null;
}

export const SOCIAL_SITES = [
  'tiktok.com',
  'instagram.com',
  'x.com',
  'twitter.com',
  'facebook.com',
  'youtube.com',
  'snapchat.com',
  'threads.com',
  'threads.net',
];
/** First parts of an address that are a place on the site, not a person. */
const NOT_ACCOUNTS =
  /^(?:p|reels?|tv|stories|explore|popular|discover|tag|hashtag|search|watch|shorts|groups|share|story\.php|photo(?:\.php)?|photos|posts|videos|events|pages|fb-answers|spotlight|add|i|home|playlist|channel|results|music|embed|login)$/i;

/** Who posted a result, by its address or as the search shows it. */
export function accountOf(row: FoundPage): string | null {
  let parts: string[];
  try {
    parts = decodeURIComponent(new URL(row.url).pathname)
      .split('/')
      .filter(Boolean);
  } catch {
    return null;
  }
  const video = onSite(row.url, ['youtube.com']);
  const first = parts[0]?.startsWith('@')
    ? parts[0]
    : parts[0] === 'add' && onSite(row.url, ['snapchat.com'])
      ? parts[1]
      : !video && parts.length > 1 && !NOT_ACCOUNTS.test(parts[0] ?? '')
        ? parts[0]
        : // « - @name on December 26, 2026», «(@name)»: the search's own words.
          /(?: - |\()@([\w.]{2,30})(?:\)| on )/.exec(
            `${row.title} ${row.snippet}`,
          )?.[1];
  // One person on two sites is one person.
  const name = first?.replace(/^@/, '').replace(/[._-]/g, '').toLowerCase();
  return name || null;
}

const MIN_ACCOUNTS = 2;
const MAX_SHOWN = 3;
const SAUDI_ACCOUNT =
  /saudi|riyadh|jeddah|السعودي|(?:^|[._\-\d@])ksa(?=$|[._\-\d])/iu;

/**
 * Posts that name the thing as a trend, and Saudi Arabia, from two people or
 * more. That a search made from here returned them says nothing: the words must
 * be there. «مدرستي» in a post is a school site until the post calls it a trend.
 */
export function socialEvidence(
  names: readonly string[],
  results: readonly FoundPage[],
): FactSaudiEvidence[] {
  const byAccount = new Map<string, FactSaudiEvidence>();
  for (const row of results) {
    if (!onSite(row.url, SOCIAL_SITES)) continue;
    const account = accountOf(row);
    const text = `${row.title} ${row.snippet}`;
    if (!account || byAccount.has(account)) continue;
    if (!namesAny(text, names) || !saysItSpread(text)) continue;
    const handle = decodeURIComponent(new URL(row.url).pathname).split('/')[1];
    if (!SAUDI_PLACE.test(text) && !SAUDI_ACCOUNT.test(handle ?? '')) continue;
    byAccount.set(account, {
      kind: 'saudi-social',
      name: siteOf(row.url),
      url: row.url,
      quote: text.trim().slice(0, 240),
    });
  }
  return byAccount.size < MIN_ACCOUNTS
    ? []
    : [...byAccount.values()].slice(0, MAX_SHOWN);
}

/**
 * What shows the thing is known here, one kind a site: a page read whole that
 * names it, the number of Arabic sites a search from here found it on, and
 * what people here posted.
 */
export function saudiEvidence(input: {
  names: readonly string[];
  /** The names Arabic pages use. */
  arabicNames: readonly string[];
  year: number | null;
  pages: readonly ReadPage[];
  /** The results of the searches made from Saudi Arabia, in Arabic. */
  found: readonly FoundPage[];
  /** Results of sites that are never opened. */
  social: readonly FoundPage[];
  kinds: readonly SaudiEvidenceKind[];
}): FactSaudiEvidence[] {
  const evidence: FactSaudiEvidence[] = [];
  const sites = new Set<string>();
  for (const page of input.pages) {
    const kind = saudiKindOf(page, input.year, input.names);
    const site = siteOf(page.url);
    if (!kind || !input.kinds.includes(kind) || sites.has(site)) continue;
    const quote = lineNaming(`${page.title}\n${page.text}`, input.names);
    if (!quote) continue;
    sites.add(site);
    evidence.push({ kind, name: site, url: page.url, quote });
  }
  if (input.kinds.includes('arabic-pages') && input.arabicNames.length) {
    const naming = new Map<string, FoundPage>();
    for (const row of input.found) {
      const site = siteOf(row.url);
      if (
        site &&
        !sites.has(site) &&
        !naming.has(site) &&
        namesAny(`${row.title} ${row.snippet}`, input.arabicNames)
      )
        naming.set(site, row);
    }
    if (naming.size >= MANY_ARABIC_SITES) {
      const [[site, first]] = naming;
      evidence.push({
        kind: 'arabic-pages',
        name: site,
        url: first.url,
        quote: `${naming.size}: ${[...naming.keys()].join('، ')}`.slice(0, 240),
      });
    }
  }
  if (input.kinds.includes('saudi-social'))
    evidence.push(...socialEvidence(input.names, input.social));
  return evidence;
}

/** The pages that may show a thing is known here, those of Saudi sites first. */
export function saudiFirst<T extends { url: string }>(
  found: readonly T[],
): T[] {
  const place = ({ url }: T) =>
    /\.sa$/.test(siteOf(url)) ||
    onSite(url, [...SAUDI_NEWS, ...SAUDI_SHOPS, ...SAUDI_MALL_GUIDES]) ||
    isSaudiSection(url)
      ? 0
      : onSite(url, PAN_ARAB_NEWS)
        ? 1
        : 2;
  return [...found].sort((a, b) => place(a) - place(b));
}

/** How many kinds of Saudi evidence a fact of this year needs. */
export function kindsNeeded(
  known: NonNullable<FactRecipe['known']>,
  year: number | null,
  now: Date,
): number {
  if (!known.older) return known.atLeast;
  // A year nobody proved is held to the harder rule.
  const age = year === null ? Infinity : now.getUTCFullYear() - year;
  return age >= known.older.years ? known.older.atLeast : known.atLeast;
}

/** Whether the evidence is enough; posts add to other evidence, never alone. */
export function isKnownHere(
  evidence: readonly FactSaudiEvidence[],
  needed: number,
): boolean {
  const kinds = new Set(evidence.map(({ kind }) => kind));
  return (
    kinds.size >= needed && [...kinds].some((kind) => kind !== 'saudi-social')
  );
}

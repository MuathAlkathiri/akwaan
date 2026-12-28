import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { countriesIn, countryName, countryOf } from './country-names';
import {
  factName,
  type FactReason,
  type FactSaudiEvidence,
  type FactSource,
  type FactStatus,
} from './engine-facts';
import type { FactAsk, FactRecipe, SaudiEvidenceKind } from './fact-recipe';

/**
 * Whether a fact stands, decided by code from pages that were read whole. The
 * reader model only points at a sentence; nothing it says counts unless the
 * sentence is on the page, word for word, and holds the value.
 */

export interface ReadPage {
  url: string;
  title: string;
  text: string;
}

/** One search result, before its page is opened. */
export interface FoundPage {
  url: string;
  title: string;
  snippet: string;
}

export const SUBJECT_TOPICS = [
  'fine',
  'football',
  'news',
  'politics',
  'religion',
  'private-person',
  'adult',
] as const;
export type SubjectTopic = (typeof SUBJECT_TOPICS)[number];

/** What the reader says one page holds. `page` is its place in the list. */
export interface PageReading {
  page: number;
  /** Which of the recipe's asks it answers, by its place; -1 for none. */
  ask: number;
  /** About this very thing, and not another of the same name. */
  about: boolean;
  /** The sentence that gives the answer, and the answer in its words. */
  sentence: string;
  value: string;
  /** Which of the reader's answers it is; two pages may word one alike. */
  answer: number;
}

export interface SubjectReading {
  topic: SubjectTopic;
  form: string;
  /** A sentence of a page that says what kind of thing it is. */
  formPage: number;
  formSentence: string;
  /** Its names as the pages write them. */
  arabicName: string;
  englishName: string;
  year: number | null;
  month: number | null;
  pages: PageReading[];
}

export interface FactVerdict {
  status: FactStatus;
  reason: FactReason | null;
  name: string | null;
  variant: string | null;
  form: string | null;
  value: string | null;
  valueKey: string | null;
  year: number | null;
  month: number | null;
  sources: FactSource[];
  saudi: FactSaudiEvidence[];
}

const MIN_SENTENCE_WORDS = 3;
const MAX_SENTENCE_CHARS = 400;
const MAX_VALUE_WORDS = 7;
/** This many words in a row on two sites: one copied the other. */
const COPIED_WORDS = 9;
/** Sites that must use the name for it to be common in Arabic. */
const MANY_ARABIC_SITES = 5;

const wordsOf = (text: string): string[] =>
  factName(text).split(' ').filter(Boolean);

/** Whether the words of `part` stand in `whole` in a row, as whole words. */
export function holdsWords(whole: string, part: string): boolean {
  const wanted = factName(part);
  if (!wanted) return false;
  const text = ` ${factName(whole)} `;
  if (text.includes(` ${wanted} `)) return true;
  // «لعبة» finds «اللعبة», «واللعبة»: the attached letters are not the word.
  return new RegExp(
    `(?:^| )(?:و|ب|ل|ف|ك)?(?:ال|لل)?${wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} `,
    'u',
  ).test(text);
}

const SECOND_LEVEL = /^(?:com|co|net|org|gov|edu|ac|med|sch)$/;

/** The part of an address one owner holds: «news.example.com.sa» → «example.com.sa». */
export function siteOf(url: string): string {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
  const parts = host.split('.');
  const keep =
    parts.length > 2 &&
    parts[parts.length - 1].length === 2 &&
    SECOND_LEVEL.test(parts[parts.length - 2])
      ? 3
      : 2;
  return parts.slice(-keep).join('.');
}

const onSite = (url: string, sites: readonly string[]): boolean => {
  const site = siteOf(url);
  return sites.some((one) => site === one || siteOf(`https://${one}`) === site);
};

/** Sites whose pages may be read, those the recipe trusts first. */
export function readableFirst<T extends { url: string }>(
  found: readonly T[],
  sources: FactRecipe['sources'],
): T[] {
  const place = (url: string) => {
    const at = (sources?.first ?? []).findIndex((site) => onSite(url, [site]));
    return at < 0 ? Number.MAX_SAFE_INTEGER : at;
  };
  return found
    .filter(({ url }) => siteOf(url) && !onSite(url, sources?.refuse ?? []))
    .map((page, index) => ({ page, index }))
    .sort((a, b) => place(a.page.url) - place(b.page.url) || a.index - b.index)
    .map(({ page }) => page);
}

/** Whether two sentences are one text on two sites. */
function isCopied(a: string, b: string): boolean {
  const [left, right] = [wordsOf(a), wordsOf(b)];
  if (left.join(' ') === right.join(' '))
    // A short plain sentence is written alike by two people.
    return left.length >= COPIED_WORDS - 2;
  const text = ` ${right.join(' ')} `;
  for (let at = 0; at + COPIED_WORDS <= left.length; at += 1)
    if (text.includes(` ${left.slice(at, at + COPIED_WORDS).join(' ')} `))
      return true;
  return false;
}

/** The sources that do not depend on each other: one a site, no copies. */
export function independentSources(
  sources: readonly FactSource[],
): FactSource[] {
  const kept: FactSource[] = [];
  for (const source of sources)
    if (
      !kept.some(
        (one) =>
          siteOf(one.url) === siteOf(source.url) ||
          isCopied(one.quote, source.quote),
      )
    )
      kept.push(source);
  return kept;
}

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
const SAUDI_WORDS =
  /السعودي|المملكة|الرياض|جد[ةه](?!\p{L})|saudi|riyadh|jeddah/iu;
const LIST_WORDS =
  /(?:أكثر|اكثر|أشهر|اشهر|أبرز|ابرز|حصاد|قائم[ةه]|ترند|الأعلى|\btop\b|most|trend|year in search)/iu;

function saudiKindOf(
  page: ReadPage,
  year: number | null,
): SaudiEvidenceKind | null {
  const text = `${page.title}\n${page.text}`;
  if (
    year !== null &&
    LIST_WORDS.test(page.title) &&
    SAUDI_WORDS.test(page.title) &&
    page.title.includes(String(year))
  )
    return 'saudi-year-list';
  if (onSite(page.url, SAUDI_NEWS)) return 'saudi-news';
  if (onSite(page.url, PAN_ARAB_NEWS))
    return SAUDI_WORDS.test(text) ? 'saudi-news' : null;
  if (/\.sa$/.test(siteOf(page.url))) return 'saudi-official';
  if (onSite(page.url, SAUDI_SHOPS))
    return /noon\.com|namshi\.com/.test(siteOf(page.url)) &&
      !/saudi/i.test(page.url)
      ? null
      : 'saudi-official';
  return null;
}

/** The line of a page that names the thing, cut short. */
function lineNaming(text: string, names: readonly string[]): string | null {
  const line = text
    .split(/\n|(?<=[.!؟?])\s+/u)
    .find((one) => names.some((name) => holdsWords(one, name)));
  return line ? line.trim().slice(0, 240) : null;
}

/**
 * What shows the thing is known here, one kind a site: a page read whole that
 * names it, and the number of Arabic sites a search from here found it on.
 */
export function saudiEvidence(input: {
  names: readonly string[];
  arabicName: string | null;
  year: number | null;
  pages: readonly ReadPage[];
  /** The results of the searches made from Saudi Arabia, in Arabic. */
  found: readonly FoundPage[];
  kinds: readonly SaudiEvidenceKind[];
}): FactSaudiEvidence[] {
  const evidence: FactSaudiEvidence[] = [];
  const sites = new Set<string>();
  for (const page of input.pages) {
    const kind = saudiKindOf(page, input.year);
    const site = siteOf(page.url);
    if (!kind || !input.kinds.includes(kind) || sites.has(site)) continue;
    const quote = lineNaming(`${page.title}\n${page.text}`, input.names);
    if (!quote) continue;
    sites.add(site);
    evidence.push({ kind, name: site, url: page.url, quote });
  }
  if (input.kinds.includes('arabic-pages') && input.arabicName) {
    const naming = new Map<string, FoundPage>();
    for (const row of input.found) {
      const site = siteOf(row.url);
      if (
        site &&
        !sites.has(site) &&
        !naming.has(site) &&
        holdsWords(`${row.title} ${row.snippet}`, input.arabicName)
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
  return evidence;
}

/** The pages that may show a thing is known here, those of Saudi sites first. */
export function saudiFirst<T extends { url: string }>(
  found: readonly T[],
): T[] {
  const place = ({ url }: T) =>
    /\.sa$/.test(siteOf(url)) || onSite(url, [...SAUDI_NEWS, ...SAUDI_SHOPS])
      ? 0
      : onSite(url, PAN_ARAB_NEWS)
        ? 1
        : 2;
  return [...found].sort((a, b) => place(a) - place(b));
}

const kindsOf = (evidence: readonly FactSaudiEvidence[]): number =>
  new Set(evidence.map(({ kind }) => kind)).size;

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

/** Two wordings that can be one answer: equal, or in another alphabet. */
function canBeOne(a: string, b: string): boolean {
  const arabic = (text: string) => /\p{Script=Arabic}/u.test(text);
  if (arabic(a) !== arabic(b)) return true;
  const words = new Set(wordsOf(a));
  return wordsOf(b).some((word) => words.has(word));
}

const BANNED =
  /كأس العالم|دوري (?:روشن|أبطال)|مونديال|انتخابات|الحوثي|حماس|داعش|حزب الله|\b(?:world cup|premier league|champions league|election|hamas|hezbollah|isis)\b/iu;

/** Topics no question may touch, by code as well as by the reader. */
export const isBanned = (texts: readonly string[]): boolean =>
  texts.some((text) => mentionsIsrael(text) || BANNED.test(text));

/**
 * The verdict on one subject, which answers one question: the first ask of its
 * form, in the recipe's order, that its pages prove. `pages` are the pages the
 * reader was shown, in its order; what it says about any other is dropped.
 */
export function judgeFact(input: {
  recipe: FactRecipe;
  reading: SubjectReading;
  pages: readonly ReadPage[];
  found: readonly FoundPage[];
  now: Date;
}): FactVerdict {
  const { recipe, reading, pages } = input;
  const verdict: FactVerdict = {
    status: 'stopped',
    reason: null,
    name: null,
    variant: null,
    form: null,
    value: null,
    valueKey: null,
    year: null,
    month: null,
    sources: [],
    saudi: [],
  };
  const stop = (reason: FactReason): FactVerdict => ({ ...verdict, reason });

  if (
    reading.topic !== 'fine' ||
    isBanned([reading.arabicName, reading.englishName])
  )
    return stop('BANNED_TOPIC');

  const about = new Set(
    reading.pages.filter((row) => row.about).map((row) => row.page),
  );
  const read = pages.filter((_page, index) => about.has(index));
  // A name is shown as a page wrote it, never as the reader spelled it.
  const written = (name: string) =>
    name.trim() &&
    read.some((page) => holdsWords(`${page.title}\n${page.text}`, name))
      ? name.trim()
      : null;
  const arabic = written(reading.arabicName);
  const english = written(reading.englishName);
  const names = [arabic, english].filter((name): name is string => !!name);
  verdict.name = arabic ?? english;
  if (!verdict.name) return stop('NAME_NOT_FOUND');

  if (recipe.forms) {
    const page = pages[reading.formPage];
    const proved =
      recipe.forms.includes(reading.form) &&
      about.has(reading.formPage) &&
      isOnPage(reading.formSentence, page);
    if (!proved) return stop('FORM_UNCLEAR');
    verdict.form = reading.form;
  }
  const asks = [...recipe.asks.entries()].filter(
    ([, ask]) => !ask.forms || ask.forms.includes(verdict.form ?? ''),
  );
  if (!asks.length) return stop('FORM_UNCLEAR');

  const { year, month } = reading;
  if (
    year !== null &&
    read.some((page) => holdsWords(`${page.title}\n${page.text}`, String(year)))
  ) {
    verdict.year = year;
    verdict.month = month;
  }

  const found = asks.map(([place, ask]) =>
    judgeAsk({
      ...input,
      ask,
      rows: reading.pages.filter((row) => row.ask === place),
      read,
      names,
      arabic,
      base: { ...verdict, variant: ask.variant },
    }),
  );
  return (
    found.find(({ reason }) => reason === 'BANNED_TOPIC') ??
    found.find(({ status }) => status === 'confirmed') ??
    found.find(({ reason }) => reason !== 'NO_PROOF') ??
    found[0]
  );
}

/** What the pages prove about one ask. */
function judgeAsk(input: {
  recipe: FactRecipe;
  ask: FactAsk;
  rows: readonly PageReading[];
  pages: readonly ReadPage[];
  /** The pages about this very thing. */
  read: readonly ReadPage[];
  found: readonly FoundPage[];
  names: readonly string[];
  arabic: string | null;
  base: FactVerdict;
  now: Date;
}): FactVerdict {
  const { recipe, ask, pages, names, now } = input;
  const verdict = { ...input.base };
  const stop = (reason: FactReason): FactVerdict => ({ ...verdict, reason });

  const proofs = new Map<string, FactSource[]>();
  for (const row of input.rows) {
    const page = pages[row.page];
    if (!row.about || !page || !isOnPage(row.sentence, page)) continue;
    const value = row.value.trim();
    if (
      !holdsWords(row.sentence, value) ||
      wordsOf(value).length > MAX_VALUE_WORDS ||
      // The sentence, or the page's own title, must be about the thing.
      !names.some((name) => holdsWords(`${page.title} ${row.sentence}`, name))
    )
      continue;
    const key =
      ask.value === 'country'
        ? countryOf(value)
        : row.answer < 0
          ? null
          : // One wording is one answer, whatever number the reader gave it.
            ([...proofs].find(
              ([, [one]]) => factName(one.value!) === factName(value),
            )?.[0] ?? `answer-${row.answer}`);
    if (!key) continue;
    if (isBanned([row.sentence])) return stop('BANNED_TOPIC');
    proofs.set(key, [
      ...(proofs.get(key) ?? []),
      {
        name: siteOf(page.url),
        url: page.url,
        quote: row.sentence.trim(),
        value,
        readAt: now,
      },
    ]);
  }
  if (!proofs.size) return stop('NO_PROOF');

  const [[key, proof]] = [...proofs].sort((a, b) => b[1].length - a[1].length);
  verdict.sources = [...proofs.values()].flat();
  if (
    proofs.size > 1 ||
    // The reader called them one answer, and the words say otherwise.
    (ask.value !== 'country' &&
      proof.some((one) => !canBeOne(proof[0].value!, one.value!)))
  )
    return { ...verdict, status: 'disputed', reason: 'SOURCES_DISAGREE' };

  const sources = independentSources(proof);
  verdict.sources = sources;
  const shown =
    ask.value === 'country'
      ? countryName(key)
      : // The Arabic wording when a page has one.
        (sources.find((one) => /\p{Script=Arabic}/u.test(one.value ?? ''))
          ?.value ??
        sources[0].value ??
        null);
  if (!shown) return stop('NO_PROOF');
  if (ask.value === 'phrase' && !/\p{Script=Arabic}/u.test(shown))
    return stop('NO_ARABIC');
  verdict.value = shown;
  verdict.valueKey = ask.value === 'country' ? key : factName(shown);

  if (names.some((name) => namesAnswer(name, { value: shown, valueKey: key })))
    return stop('ANSWER_IN_NAME');

  verdict.saudi = saudiEvidence({
    names,
    arabicName: input.arabic,
    year: verdict.year,
    pages: input.read,
    found: input.found,
    kinds: recipe.known?.kinds ?? [],
  });
  if (
    recipe.known &&
    kindsOf(verdict.saudi) < kindsNeeded(recipe.known, verdict.year, now)
  )
    return stop('NOT_KNOWN_HERE');
  if (sources.length < (recipe.accept?.sources ?? 2))
    return { ...verdict, status: 'single-source', reason: 'ONE_SOURCE' };
  return { ...verdict, status: 'confirmed', reason: null };
}

/** The sentence stands on the page, word for word. */
export function isOnPage(
  sentence: string,
  page: ReadPage | undefined,
): boolean {
  const words = wordsOf(sentence);
  return (
    Boolean(page) &&
    words.length >= MIN_SENTENCE_WORDS &&
    sentence.length <= MAX_SENTENCE_CHARS &&
    ` ${factName(`${page!.title}\n${page!.text}`)} `.includes(
      ` ${words.join(' ')} `,
    )
  );
}

/** Whether a text names this answer, whatever its wording. */
export function namesAnswer(
  text: string,
  answer: { value: string; valueKey: string },
): boolean {
  return (
    holdsWords(text, answer.value) ||
    countriesIn(text).includes(answer.valueKey)
  );
}

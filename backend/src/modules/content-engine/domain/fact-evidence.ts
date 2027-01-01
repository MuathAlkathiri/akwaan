import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { countriesCalled } from './brand-home';
import { countriesIn, countryName, countryOf } from './country-names';
import {
  factName,
  type FactReason,
  type FactSaudiEvidence,
  type FactSource,
  type FactStatus,
} from './engine-facts';
import type { FactAsk, FactRecipe } from './fact-recipe';
import { PAGE_CHARS } from './page-text';
import { isKnownHere, kindsNeeded, saudiEvidence } from './saudi-evidence';
import { onSite, siteOf, sourceOf } from './site-of';
import {
  canBeOneThing,
  isAnotherThing,
  isArabicName,
  namesAny,
} from './thing-names';
import { provenTrendYear } from './trend-year';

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
  /**
   * What this page calls this very thing, also where it only names it in a
   * list; empty when it does not name it, or names another.
   */
  called: string;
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
  /** When it spread, and the sentence of a page that says so. */
  year: number | null;
  month: number | null;
  yearPage: number;
  yearSentence: string;
  /** When the thing itself was made or came out. */
  madeYear: number | null;
  pages: PageReading[];
}

export interface FactVerdict {
  status: FactStatus;
  reason: FactReason | null;
  name: string | null;
  /** Its other names, as the pages write them. */
  aliases: string[];
  variant: string | null;
  form: string | null;
  value: string | null;
  valueKey: string | null;
  year: number | null;
  month: number | null;
  madeYear: number | null;
  sources: FactSource[];
  saudi: FactSaudiEvidence[];
}

const MIN_SENTENCE_WORDS = 3;
const MAX_SENTENCE_CHARS = 400;
const MAX_VALUE_WORDS = 7;
/** This many words in a row on two sites: one copied the other. */
const COPIED_WORDS = 9;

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
          sourceOf(one.url) === sourceOf(source.url) ||
          isCopied(one.quote, source.quote),
      )
    )
      kept.push(source);
  return kept;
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

/** The names the pages give the subject, and the pages that name it. */
function namesOf(
  subject: readonly string[],
  reading: SubjectReading,
  pages: readonly ReadPage[],
) {
  const rows = reading.pages.filter(
    ({ page, about, called }) => pages[page] && (about || called),
  );
  const writes = ({ title, text }: ReadPage, name: string) =>
    holdsWords(`${title}\n${text}`, name);
  // A name that shares no word with ours is its name too when a page about it
  // writes the two in one line.
  const isTied = (name: string) =>
    !subject.some((own) => isAnotherThing(own, name)) &&
    rows.some(
      ({ page, about }) =>
        about &&
        `${pages[page].title}\n${pages[page].text}`
          .split('\n')
          .some(
            (line) =>
              holdsWords(line, name) &&
              subject.some((own) => holdsWords(line, own)),
          ),
    );
  const isIts = (name: string) => {
    const alike = subject.filter(
      (own) => isArabicName(own) === isArabicName(name),
    );
    return (
      (alike.length ? alike : subject).some((own) =>
        canBeOneThing(own, name),
      ) || isTied(name)
    );
  };
  // A name is shown as a page wrote it, never as the reader spelled it.
  const written = (name: string) =>
    name !== '' && rows.some(({ page }) => writes(pages[page], name));
  const names = [
    ...new Set(
      [
        reading.arabicName,
        reading.englishName,
        ...rows
          .filter(({ called, page }) => writes(pages[page], called))
          .map(({ called }) => called),
        ...subject,
      ]
        .map((name) => name.trim())
        .filter((name) => written(name) && isIts(name)),
    ),
  ];
  /** «تحدي الثلج والملح» on a page about it is not a word on «تحدي الثلج». */
  const naming = new Set(
    rows
      .filter(
        ({ page, called }) =>
          !subject.some((own) => called && isAnotherThing(own, called)) &&
          (names.some((name) => writes(pages[page], name)) ||
            namesAny(`${pages[page].title}\n${pages[page].text}`, names)),
      )
      .map(({ page }) => page),
  );
  return { names, naming };
}

/**
 * The verdict on one subject, which answers one question: the first ask of its
 * form, in the recipe's order, that its pages prove. `pages` are the pages the
 * reader was shown, in its order; what it says about any other is dropped.
 */
export function judgeFact(input: {
  recipe: FactRecipe;
  /** What the search called it. */
  subject: readonly string[];
  reading: SubjectReading;
  pages: readonly ReadPage[];
  /** Results of the searches made from here, of sites that may be read. */
  found: readonly FoundPage[];
  /** Every result about it of sites that may be read: one may give its year. */
  results?: readonly FoundPage[];
  /** Results of sites that are never opened: they show it is known here only. */
  social: readonly FoundPage[];
  now: Date;
}): FactVerdict {
  const { recipe, reading, pages } = input;
  const verdict: FactVerdict = {
    status: 'stopped',
    reason: null,
    name: null,
    aliases: [],
    variant: null,
    form: null,
    value: null,
    valueKey: null,
    year: null,
    month: null,
    madeYear: reading.madeYear,
    sources: [],
    saudi: [],
  };
  const stop = (reason: FactReason): FactVerdict => ({ ...verdict, reason });

  if (
    reading.topic !== 'fine' ||
    isBanned([...input.subject, reading.arabicName, reading.englishName])
  )
    return stop('BANNED_TOPIC');

  const { names, naming } = namesOf(input.subject, reading, pages);
  verdict.name = names.find(isArabicName) ?? names[0] ?? null;
  if (!verdict.name || !naming.size) return stop('NAME_NOT_FOUND');
  verdict.aliases = names.filter((name) => name !== verdict.name);
  if (isBanned(names)) return stop('BANNED_TOPIC');

  /** The page is about it, or this very sentence names it. */
  const speaksOfIt = (at: number, sentence: string) =>
    naming.has(at) &&
    (reading.pages.some(({ page, about }) => page === at && about) ||
      isNamedIn(sentence, names));

  if (recipe.forms) {
    const { form, formPage, formSentence } = reading;
    const words = recipe.formWords?.[form];
    const proved =
      recipe.forms.includes(form) &&
      speaksOfIt(formPage, formSentence) &&
      isOnPage(formSentence, pages[formPage]) &&
      (!words || words.some((word) => holdsWords(formSentence, word)));
    if (!proved) return stop('FORM_UNCLEAR');
    verdict.form = form;
  }
  const asks = [...recipe.asks.entries()].filter(
    ([, ask]) => !ask.forms || ask.forms.includes(verdict.form ?? ''),
  );
  if (!asks.length) return stop('FORM_UNCLEAR');

  const spread = provenTrendYear({
    reading,
    names,
    pages,
    naming,
    found: input.results ?? input.found,
    isOnPage,
  });
  verdict.year = spread?.year ?? null;
  verdict.month = spread?.month ?? null;

  const found = asks.map(([place, ask]) =>
    judgeAsk({
      ...input,
      ask,
      rows: reading.pages.filter(
        (row) => row.ask === place && speaksOfIt(row.page, row.sentence),
      ),
      about: pages.filter(
        (_page, at) =>
          naming.has(at) &&
          reading.pages.some(({ page, about }) => page === at && about),
      ),
      naming: pages.filter((_page, at) => naming.has(at)),
      names,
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

const isNamedIn = (text: string, names: readonly string[]): boolean =>
  names.some((name) => holdsWords(text, name)) || namesAny(text, names);

/** What the pages prove about one ask. */
function judgeAsk(input: {
  recipe: FactRecipe;
  ask: FactAsk;
  rows: readonly PageReading[];
  pages: readonly ReadPage[];
  /** The pages about this very thing, and those that name it at all. */
  about: readonly ReadPage[];
  naming: readonly ReadPage[];
  found: readonly FoundPage[];
  social: readonly FoundPage[];
  names: readonly string[];
  base: FactVerdict;
  now: Date;
}): FactVerdict {
  const { recipe, ask, pages, names, now } = input;
  const verdict = { ...input.base };
  const stop = (reason: FactReason): FactVerdict => ({ ...verdict, reason });

  const proofs = new Map<string, FactSource[]>();
  for (const row of input.rows) {
    const page = pages[row.page];
    if (!page || !isOnPage(row.sentence, page)) continue;
    const value = row.value.trim();
    if (
      !holdsWords(row.sentence, value) ||
      wordsOf(value).length > MAX_VALUE_WORDS ||
      // The sentence, or the page's own title, must be about the thing.
      !isNamedIn(`${page.title} ${row.sentence}`, names)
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

  // Begun in one country and known as another's: two answers are right.
  const other =
    ask.value === 'country' &&
    input.about
      .flatMap((page) =>
        countriesCalled(page, names, PAGE_CHARS).map((one) => ({
          ...one,
          url: page.url,
        })),
      )
      .find(({ country }) => country !== key);
  if (other) {
    verdict.sources.push({
      name: siteOf(other.url),
      url: other.url,
      quote: other.sentence,
      value: countryName(other.country) ?? other.country,
      readAt: now,
    });
    return { ...verdict, status: 'disputed', reason: 'SOURCES_DISAGREE' };
  }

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
    arabicNames: names.filter(isArabicName),
    year: verdict.year,
    pages: input.naming,
    found: input.found,
    social: input.social,
    kinds: recipe.known?.kinds ?? [],
  });
  if (
    recipe.known &&
    !isKnownHere(verdict.saudi, kindsNeeded(recipe.known, verdict.year, now))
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

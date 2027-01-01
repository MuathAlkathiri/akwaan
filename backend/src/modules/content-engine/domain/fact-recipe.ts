import { countryName, countryOf } from './country-names';

/**
 * How the engine finds a family's facts itself (`"factRecipe"` in the
 * catalog, design 2026-12-28). A family without one is generated exactly as
 * before. A new family of a kind that exists needs a recipe and no code.
 *
 * - `computed`: the code works the value out from a fixed dataset.
 * - `fixed`: a fact that does not change, proved by independent pages.
 * - `changing`: the same, with evidence that it is known here, a date, and
 *   another look after `recheckDays`.
 */
export const FACT_KINDS = ['computed', 'fixed', 'changing'] as const;
export type FactKind = (typeof FACT_KINDS)[number];

export const FACT_DATASETS = [
  'airport-distances',
  'airport-routes',
  'calling-codes',
  'planet-weights',
] as const;
export type FactDataset = (typeof FACT_DATASETS)[number];
/** Datasets whose answer is chosen among options; the others are numbers. */
const CHOICE_DATASETS: readonly unknown[] = ['airport-routes', 'calling-codes'];

/** What shows that players here know a thing; one page is one kind only. */
export const SAUDI_EVIDENCE_KINDS = [
  /** A Saudi news site wrote about it. */
  'saudi-news',
  /** A Saudi official site, or a shop that sells it here. */
  'saudi-official',
  /** A list of the year's trends in Saudi Arabia names it. */
  'saudi-year-list',
  /** Many Arabic sites use the same name, in a search made from here. */
  'arabic-pages',
  /**
   * Posts by two people or more, as the search shows them, that name it and
   * Saudi Arabia. Never opened, never enough alone, and no proof of a fact.
   */
  'saudi-social',
] as const;
export type SaudiEvidenceKind = (typeof SAUDI_EVIDENCE_KINDS)[number];

export interface FactQuery {
  /** May hold `{year}`; one about a subject, `{name}` and `{english}` too. */
  q: string;
  /** Google's country and language («sa», «ar»). */
  country?: string;
  language?: string;
}

/** One question a collected subject can answer. */
export interface FactAsk {
  /** The family's template it is written for. */
  variant: string;
  /** The forms of subject it is for; absent, every one. */
  forms?: string[];
  /** What the reader must look for, in English. */
  find?: string;
  /** `phrase`: words players must read, so one no Arabic page writes is not asked. */
  value: 'number' | 'country' | 'text' | 'phrase';
  /** Holds `{name}`, or `{from}` and `{to}`. */
  prompt: string;
  /** Why another subject's answer tempts: holds `{name}` or `{value}`. */
  reason?: string;
  /**
   * For a country: groups of countries believable as each other's wrong
   * option. An answer in no group takes the first.
   */
  near?: string[][];
  /** The reason of a wrong option no stored fact holds, with `{value}`. */
  nearReason?: string;
  unit?: string;
  /** The file keeps the template paused; stored facts open it. */
  opensWithFacts?: true;
}

export interface FactRecipe {
  kind: FactKind;
  /** The file keeps the family paused; stored facts open it. */
  opensWithFacts?: true;
  dataset?: FactDataset;
  /** What kind of thing is collected, in English. */
  subject?: string;
  /** What a subject may be. One that is none of them is stopped. */
  forms?: string[];
  /** Words the sentence that shows a form must hold, for a wide form. */
  formWords?: Record<string, string[]>;
  /** What a search names that is not a subject, in English. */
  leaveOut?: string[];
  /** Only things a page calls a trend, or that two sites name, are read about. */
  mustSpread?: true;
  /** Forms a page must itself call a trend: a chart names every song. */
  ownLine?: string[];
  search?: {
    /** Finds subjects. */
    discover: FactQuery[];
    /**
     * The same, month by month, for this year and the last. Holds `{month}`,
     * written in the search's own language, and `{year}`.
     */
    discoverMonthly?: FactQuery[];
    /** Proves one subject's fact. */
    confirm: FactQuery[];
    /** Finds whether it is known here. */
    known: FactQuery[];
  };
  /** Sites read first, in order, and sites never read. */
  sources?: { first: string[]; refuse: string[] };
  /** Walk the years back to this one, newest first. No year is closed. */
  oldestYear?: number;
  /** For a subject of one form, the first ask its pages prove is asked. */
  asks: FactAsk[];
  accept?: { sources: number; recheckDays?: number };
  known?: {
    kinds: SaudiEvidenceKind[];
    atLeast: number;
    /** From this many years ago on, `atLeast` is this instead. */
    older?: { years: number; atLeast: number };
  };
}

type Raw = Record<string, unknown>;

const record = (value: unknown): Raw | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Raw)
    : null;
const filled = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every(filled);
const whole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max;
const only = (value: Raw, keys: readonly string[]) =>
  Object.keys(value).every((key) => keys.includes(key));

const HOST = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/;
const LOCALE = /^[a-z]{2}$/;

function queryError(
  value: unknown,
  at: string,
  holes: readonly string[],
): string | null {
  if (!Array.isArray(value) || !value.length) return `${at} needs searches`;
  for (const entry of value) {
    const query = record(entry);
    if (
      !query ||
      !only(query, ['q', 'country', 'language']) ||
      !filled(query.q) ||
      [...query.q.matchAll(/\{(\w*)\}/g)].some(
        ([, hole]) => !holes.includes(hole),
      ) ||
      (query.country !== undefined && !LOCALE.test(String(query.country))) ||
      (query.language !== undefined && !LOCALE.test(String(query.language)))
    )
      return `${at} needs searches of {q, country?, language?}, with no hole but ${holes.join(', ')}`;
  }
  return null;
}

function askError(
  value: unknown,
  kind: FactKind,
  variantKeys: readonly string[],
  forms: readonly string[] | undefined,
  choice: boolean,
): string | null {
  const ask = record(value);
  if (
    !ask ||
    !only(ask, [
      'variant',
      'forms',
      'find',
      'value',
      'prompt',
      'reason',
      'near',
      'nearReason',
      'unit',
      'opensWithFacts',
    ])
  )
    return 'an ask has a field that is not known';
  if (!variantKeys.includes(String(ask.variant)))
    return 'an ask names a template the family does not have';
  if (
    ask.forms !== undefined &&
    !(strings(ask.forms) && ask.forms.every((form) => forms?.includes(form)))
  )
    return 'an ask names a form the recipe does not list';
  if (ask.opensWithFacts !== undefined && ask.opensWithFacts !== true)
    return 'opensWithFacts is true or absent';
  if (!filled(ask.prompt)) return 'an ask needs a prompt';
  if (
    (ask.near === undefined) !== (ask.nearReason === undefined) ||
    (ask.near !== undefined &&
      !(
        ask.value === 'country' &&
        filled(ask.nearReason) &&
        Array.isArray(ask.near) &&
        ask.near.length > 0 &&
        ask.near.every(
          (group) =>
            strings(group) &&
            group.length > 3 &&
            group.every((name) => countryName(countryOf(name) ?? '') === name),
        )
      ))
  )
    return 'near is groups of four countries or more, with nearReason, on a country ask';
  if (kind === 'computed' && choice)
    return ask.value === 'text' && ask.prompt.includes('{name}')
      ? null
      : 'a computed choice is a text about {name}';
  if (kind === 'computed')
    return ask.value === 'number' &&
      filled(ask.unit) &&
      ask.prompt.includes('{from}') &&
      ask.prompt.includes('{to}')
      ? null
      : 'a computed ask is a number with a unit, between {from} and {to}';
  return ['country', 'text', 'phrase'].includes(String(ask.value)) &&
    filled(ask.find) &&
    filled(ask.reason) &&
    ask.prompt.includes('{name}')
    ? null
    : 'an ask needs {name} in its prompt, what to find, and a reason';
}

/** The recipe as the catalog wrote it, or why it cannot be followed. */
export function parseFactRecipe(
  raw: unknown,
  family: { answerModes?: readonly string[]; variantKeys: readonly string[] },
): { recipe: FactRecipe } | { error: string } {
  const value = record(raw);
  if (
    !value ||
    !only(value, [
      'kind',
      'opensWithFacts',
      'dataset',
      'subject',
      'forms',
      'formWords',
      'leaveOut',
      'mustSpread',
      'ownLine',
      'search',
      'sources',
      'oldestYear',
      'asks',
      'accept',
      'known',
    ])
  )
    return { error: 'factRecipe has a field that is not known' };
  if (!FACT_KINDS.includes(value.kind as FactKind))
    return { error: `kind is one of ${FACT_KINDS.join(', ')}` };
  const kind = value.kind as FactKind;
  if (value.opensWithFacts !== undefined && value.opensWithFacts !== true)
    return { error: 'opensWithFacts is true or absent' };
  if (value.forms !== undefined && !strings(value.forms))
    return { error: 'forms is a list of words' };
  const formWords =
    value.formWords === undefined ? {} : record(value.formWords);
  if (
    !formWords ||
    !Object.entries(formWords).every(
      ([form, words]) =>
        (value.forms as string[] | undefined)?.includes(form) && strings(words),
    )
  )
    return { error: 'formWords holds words for forms the recipe lists' };
  if (value.leaveOut !== undefined && !strings(value.leaveOut))
    return { error: 'leaveOut is a list of words' };
  if (value.mustSpread !== undefined && value.mustSpread !== true)
    return { error: 'mustSpread is true or absent' };
  if (
    value.ownLine !== undefined &&
    !(
      strings(value.ownLine) &&
      value.ownLine.every((form) =>
        (value.forms as string[] | undefined)?.includes(form),
      )
    )
  )
    return { error: 'ownLine is a list of the recipe’s forms' };
  if (!Array.isArray(value.asks) || !value.asks.length)
    return { error: 'asks is empty' };
  const choice = kind !== 'computed' || CHOICE_DATASETS.includes(value.dataset);
  for (const ask of value.asks) {
    const error = askError(
      ask,
      kind,
      family.variantKeys,
      value.forms as string[] | undefined,
      choice,
    );
    if (error) return { error };
  }
  // A stored fact finds its ask again by its template and its form.
  const places = (value.asks as FactAsk[]).flatMap(({ variant, forms }) =>
    (forms ?? (value.forms as string[] | undefined) ?? ['']).map(
      (form) => `${variant}|${form}`,
    ),
  );
  if (new Set(places).size < places.length)
    return { error: 'two asks have one template for one form' };
  const mode = choice ? 'multiple_choice' : 'closest';
  if (family.answerModes?.length !== 1 || family.answerModes[0] !== mode)
    return { error: `a ${kind} recipe belongs on a ${mode} family` };
  if (kind === 'computed') {
    if (!FACT_DATASETS.includes(value.dataset as FactDataset))
      return { error: `dataset is one of ${FACT_DATASETS.join(', ')}` };
    return { recipe: value as unknown as FactRecipe };
  }
  if (!filled(value.subject)) return { error: 'subject is empty' };
  const search = record(value.search);
  if (
    !search ||
    !only(search, ['discover', 'discoverMonthly', 'confirm', 'known'])
  )
    return { error: 'search needs discover, confirm and known' };
  for (const part of ['discover', 'confirm', 'known']) {
    const error = queryError(
      search[part],
      `search.${part}`,
      part === 'discover' ? ['year'] : ['year', 'name', 'english'],
    );
    if (error) return { error };
  }
  if (search.discoverMonthly !== undefined) {
    const holes = ['year', 'month'];
    const error = queryError(
      search.discoverMonthly,
      'search.discoverMonthly',
      holes,
    );
    if (error) return { error };
    if (
      value.oldestYear === undefined ||
      !(search.discoverMonthly as FactQuery[]).every(({ q }) =>
        holes.every((hole) => q.includes(`{${hole}}`)),
      )
    )
      return {
        error:
          'search.discoverMonthly needs {month} and {year}, and oldestYear',
      };
  }
  const sources = record(value.sources);
  const hosts = (list: unknown) =>
    Array.isArray(list) && list.every((host) => HOST.test(String(host)));
  if (!sources || !hosts(sources.first) || !hosts(sources.refuse))
    return { error: 'sources needs first and refuse, lists of sites' };
  const byYear = (search.discover as FactQuery[]).some(({ q }) =>
    q.includes('{year}'),
  );
  if (
    byYear !== (value.oldestYear !== undefined) ||
    (byYear && !whole(value.oldestYear, 1950, 2100))
  )
    return { error: 'oldestYear is a year, given with {year} in a search' };
  const accept = record(value.accept);
  if (
    !accept ||
    !whole(accept.sources, 2, 5) ||
    (kind === 'changing') !== (accept.recheckDays !== undefined) ||
    (accept.recheckDays !== undefined && !whole(accept.recheckDays, 1, 366))
  )
    return {
      error:
        'accept needs at least 2 sources, and recheckDays on a changing fact',
    };
  const known = record(value.known);
  const older = known?.older === undefined ? undefined : record(known.older);
  const kinds = known?.kinds;
  if (
    !known ||
    !strings(kinds) ||
    !kinds.every((one) =>
      SAUDI_EVIDENCE_KINDS.includes(one as SaudiEvidenceKind),
    ) ||
    !whole(
      known.atLeast,
      // Posts never show it alone.
      kind === 'changing' || kinds.includes('saudi-social') ? 2 : 1,
      kinds.length,
    ) ||
    older === null ||
    (older &&
      (!whole(older.years, 1, 50) ||
        !whole(older.atLeast, known.atLeast, kinds.length)))
  )
    return {
      error:
        'known needs kinds of Saudi evidence and atLeast (2 or more on a changing fact)',
    };
  return { recipe: value as unknown as FactRecipe };
}

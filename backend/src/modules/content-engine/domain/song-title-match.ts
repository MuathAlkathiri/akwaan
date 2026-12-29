/**
 * Whether two titles are one song, across Arabic and Latin spellings, and
 * which titles are never taken. The rules of `ai/scripts/find_chart_songs.py`,
 * proven there on the Saudi chart; `song-title-match.spec.ts` holds the same
 * examples, so the two stay alike.
 */
const ARABIC = /[\u0600-\u06ff]/;

const VERSION =
  /\b(?:remix|mix|mashup|live|cover|karaoke|instrumental|acoustic|sped|slowed|slow|reverb|8d|dj)\b|ريمكس|رمكس|ميكس|مباشر|حفل|كاريوكي|موسيقى فقط|توزيع جديد|مسرع|بطي|جلس[ةه]|جلسات/i;
/** Session albums, which the store writes in Latin letters. */
const SESSION = /\b(?:jalsat|jalsa|jalsah|jalset|galasah|galsat)\b/i;
/** Religious, war and political songs, and the no-Israel rule. Whole words. */
const SUBJECT =
  /(?<![\u0600-\u06ff])(?:و|ال|يا ?)?(?:وطن|وطني|بلادي|عراق|العراق|حسين|الحسين|كربلاء|زينب|لطمي[ةه]|لطميات|جيش|الجيش|جندي|الجندي|حرب|الحرب|شهيد|الشهيد|شهداء|الشهداء|حشد|الحشد|داعش|رئيس|الرئيس|صدام|موصل|الموصل|بغداد|قدس|القدس|غز[ةه]|[إا]سرائيل|تل ?[أا]بيب|دعاء|مدد|رسول|الرسول|نبي|النبي|موال|مواويل)(?![\u0600-\u06ff])|\b(?:israel|tel aviv|iraq|watan|shaheed|hussein ya)\b/i;
const MAX_TITLE_WORDS = 6;

export type SongDropReason = 'version' | 'subject' | 'hard';

export function songDropReason(title: string): SongDropReason | null {
  if (VERSION.test(title) || SESSION.test(title)) return 'version';
  if (SUBJECT.test(title)) return 'subject';
  const words = title
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return words.length > MAX_TITLE_WORDS ? 'hard' : null;
}

const FOLDED: Readonly<Record<string, string>> = {
  أ: 'ا',
  إ: 'ا',
  آ: 'ا',
  ٱ: 'ا',
  ى: 'ي',
  ة: 'ه',
  ؤ: 'و',
  ئ: 'ي',
  گ: 'ك',
  ڤ: 'ف',
  چ: 'ج',
  پ: 'ب',
};

/** A title as spelling variants share it: folded letters, no marks. */
export function foldedTitle(text: string): string {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\s-\s(?:original|single)\b.*/g, ' ')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱىةؤئگڤچپ]/g, (letter) => FOLDED[letter])
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

const LATIN_SOUNDS = [
  ['sh', 'ش'],
  ['ch', 'ش'],
  ['kh', 'خ'],
  ['gh', 'غ'],
  ['th', 'ث'],
  ['dh', 'ذ'],
  ['ph', 'ف'],
] as const;
const zip = (keys: string, values: string): Record<string, string> =>
  Object.fromEntries([...keys].map((key, at) => [key, [...values][at]]));
/** One letter per sound both scripts write, however a label romanised it. */
const ARABIC_SOUNDS: Readonly<Record<string, string>> = {
  ...zip('بتجدرزسشفكلمنه', 'btjdrzs$fklmnh'),
  ...zip('ثطظضذصحخغقگچڤپ', 'dtdddshxgkk$fb'),
};
const LATIN_LETTERS: Readonly<Record<string, string>> = {
  ...ARABIC_SOUNDS,
  ...zip('bdfhjklmnrstz', 'bdfhjklmnrstz'),
  ...zip('gqcpv578', 'kkkbfxhg'),
  x: 'ks',
};
const once = (text: string): string => text.replace(/(.)\1+/gu, '$1');
const heard = (word: string, table: Readonly<Record<string, string>>) =>
  [...word].map((letter) => table[letter] ?? '').join('');

/** The consonants of one word, in either script; vowels are unreliable. */
function wordSounds(raw: string): string {
  let word = raw.toLowerCase();
  if (ARABIC.test(word)) {
    word = foldedTitle(word.replace(/^و?ال(?=..)/u, ''));
    return once(heard(word.replace(/(?<=.)[هح]$/u, ''), ARABIC_SOUNDS));
  }
  for (const [latin, arabic] of LATIN_SOUNDS)
    word = word.replaceAll(latin, arabic);
  word = word.replace(/[^a-z0-9\u0600-\u06ff]/g, '').replace(/(?<=.)h$/u, '');
  return once(heard(word, LATIN_LETTERS));
}

function titleSounds(raw: string): string {
  let title = raw.replace(
    /\([^)]*\)|\[[^\]]*\]|\s-\s(?:original|single)\b.*/gi,
    ' ',
  );
  if (!ARABIC.test(title))
    title = title
      .replace(/\b(?:al|el|il)[ -]+(?=\w)/gi, '')
      .replace(/\b(?:al|el)(?=[bcdfghjkmnpqrstvwxz]\w{2})/gi, '');
  return once(
    title.split(/\s+/).filter(Boolean).map(wordSounds).join(''),
  ).replaceAll('g', 'k');
}

/** Whether two titles of ONE singer are the same song, across scripts. */
export function sameSongTitle(one: string, other: string): boolean {
  const key = foldedTitle(one);
  if (key && key === foldedTitle(other)) return true;
  const arabic = [one, other].filter((title) => ARABIC.test(title)).length;
  if (arabic === 2) return false;
  const sounds = titleSounds(one);
  return (
    sounds === titleSounds(other) && sounds.length > (arabic === 1 ? 1 : 2)
  );
}

/** Letters two texts share in order, as Python's `SequenceMatcher` counts. */
function shared(a: string, b: string): number {
  let size = 0;
  let atA = 0;
  let atB = 0;
  for (let i = 0; i < a.length; i += 1)
    for (let j = 0; j < b.length; j += 1) {
      let run = 0;
      while (i + run < a.length && a[i + run] === b[j + run]) run += 1;
      if (run > size) [size, atA, atB] = [run, i, j];
    }
  return size
    ? size +
        shared(a.slice(0, atA), b.slice(0, atB)) +
        shared(a.slice(atA + size), b.slice(atB + size))
    : 0;
}

/** Loosely the same words: enough to trust that two fields agree. */
export function closeSongTitle(one: string, other: string): boolean {
  if (sameSongTitle(one, other)) return true;
  const [a, b] = [titleSounds(one), titleSounds(other)];
  return a.length + b.length > 0
    ? (2 * shared(a, b)) / (a.length + b.length) >= 0.6
    : false;
}

/** The Arabic of a title: all of it, or its half when it is in two scripts. */
export function arabicPart(raw: string | null | undefined): string | null {
  const title = (raw ?? '').replace(/\s*(?:\([^)]*\)|\[[^\]]*\])/g, '').trim();
  if (!ARABIC.test(title)) return null;
  return /[a-z]/i.test(title)
    ? (title.match(/[\u0600-\u06ff]+/g) ?? []).join(' ')
    : title;
}

/** The Arabic title and who gave it; null when nobody confirms one. */
export function confirmedArabicTitle(input: {
  chart: readonly string[];
  storeLatin: string;
  storeArabic: string | null | undefined;
}): { title: string; source: 'chart' | 'store' } | null {
  for (const title of input.chart.map(arabicPart))
    if (title) return { title, source: 'chart' };
  const store = arabicPart(input.storeArabic);
  return store &&
    (ARABIC.test(input.storeLatin) || closeSongTitle(input.storeLatin, store))
    ? { title: store, source: 'store' }
    : null;
}

/** Every name in a credit line, folded: «A & B feat. C» is three. */
export const creditedNames = (credit: string): string[] =>
  [credit, ...credit.split(/\s*(?:&|,|،|\bfeat\.?|\bft\.?)\s*/i)]
    .map(foldedTitle)
    .filter(Boolean);

export const creditsSeveral = (credit: string): boolean =>
  creditedNames(credit).length > 2;

/**
 * The earliest year known, confirmed only where the store and a second source
 * agree within a year. The store alone may be dating a reissue.
 */
export function agreedYear(
  storeYears: readonly (number | null | undefined)[],
  other: number | null,
): { earliest: number | null; confirmed: boolean } {
  const known = storeYears.filter((year): year is number => Boolean(year));
  const store = known.length ? Math.min(...known) : null;
  const all = [store, other].filter((year): year is number => year !== null);
  return {
    earliest: all.length ? Math.min(...all) : null,
    confirmed: store !== null && other !== null && Math.abs(store - other) <= 1,
  };
}

export interface ChartRow {
  artist: string;
  title: string;
  days: number;
  peak: number;
}

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};
const plain = (html: string): string =>
  html
    .replace(/&#x([\da-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&(\w+);/g, (whole, name: string) => ENTITIES[name] ?? whole)
    .trim();

/** The rows of kworb.net's page of one country's daily chart totals. */
export function parseChartRows(page: string): ChartRow[] {
  const rows: ChartRow[] = [];
  const cells =
    /<td class="text mp"><div>(.*?)<\/div><\/td>\s*<td>([\d,]+)<\/td>\s*<td>[^<]*<\/td>\s*<td>([\d,]+)<\/td>/gs;
  for (const [, cell, days, peak] of page.matchAll(cells)) {
    const artist = /\/artist\/[^"]*">(.*?)<\/a>/s.exec(cell)?.[1];
    const title = /\/track\/\w+\.html">(.*?)<\/a>/s.exec(cell)?.[1];
    if (artist && title)
      rows.push({
        artist: plain(artist),
        title: plain(title),
        days: Number(days.replaceAll(',', '')),
        peak: Number(peak.replaceAll(',', '')),
      });
  }
  return rows;
}

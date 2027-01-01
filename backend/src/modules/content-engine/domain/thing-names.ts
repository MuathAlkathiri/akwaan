import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

/**
 * Whether two wordings name one thing. Pages rarely agree on a trend's name:
 * a list writes «لوك الثمانينيات بالذكاء الاصطناعي» and a news site «ترند
 * الثمانينات». The words that only say what kind of thing it is are set aside,
 * and one long vowel more or less is a spelling, not another word. A word that
 * tells two things apart («تحدي الثلج», «تحدي الثلج والملح») is never dropped.
 */

const setOf = (words: string) => new Set(words.split(/\s+/));

/** Say only that it is a trend: dropped before a search too. */
const TREND_LABELS = setOf(
  'ترند تريند ترندات تريندات لوك صيحه trend trends trending viral look',
);
/** Say what kind of thing it is, or how it is made. */
const LABELS = setOf(
  `تحدي ستايل موضه لعبه دميه دمي اغنيه رقصه ميم ميمز فلتر صوره صور صورتك صورك
   مقطع صوت ظاهره هاشتاق وسم شخصيه ماركه شركه مؤسسه علامه دار
   ذكاء اصطناعي تطبيق
   challenge style toy toys doll dolls game games song songs dance meme filter photo photos picture
   pictures sound aesthetic brand company inc ltd ai`,
);
const JOINING = setOf(
  'في من علي مع عن الي هي هو و is are the a an of in on at with and to for',
);

const FOLD: Readonly<Record<string, string>> = {
  ڤ: 'ف',
  پ: 'ب',
  چ: 'ج',
  گ: 'ق',
  غ: 'ق',
  ک: 'ك',
  ی: 'ي',
};

/** The words of a text as they are compared, without the article. */
export const nameWords = (text: string): string[] =>
  normalizeAnswer(text)
    .replace(/[ڤپچگغکی]/g, (letter) => FOLD[letter])
    .split(' ')
    .map((word) =>
      word.replace(/^(?:وال|بال|لل|ال)(?=[\u0600-\u06ff]{3})/u, ''),
    )
    .filter(Boolean);

const LONG_VOWEL = /[اويه]/u;

/**
 * One word, or the same with one long vowel more inside it: «بلغاري»,
 * «بولغاري». A letter more at the end is a new word: «زلزال», «زلزالي».
 */
export function isSameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (
    long.length !== short.length + 1 ||
    short.length < 4 ||
    !/^[\u0600-\u06ff]+$/u.test(long)
  )
    return false;
  let at = 0;
  while (at < short.length && short[at] === long[at]) at += 1;
  return (
    at < short.length &&
    LONG_VOWEL.test(long[at]) &&
    short.slice(at) === long.slice(at + 1)
  );
}

const isLabel = (word: string) =>
  TREND_LABELS.has(word) || LABELS.has(word) || JOINING.has(word);

/** The words that tell a thing apart; empty for a name of labels alone. */
export const tellingWords = (name: string): string[] =>
  nameWords(name).filter((word) => !isLabel(word));

const DECADES: ReadonlyArray<readonly [RegExp, string]> = [
  [/عشرين/, '20'],
  [/ثلاثين/, '30'],
  [/[اأ]ربعين/, '40'],
  [/خمسين/, '50'],
  [/ستين/, '60'],
  [/سبعين/, '70'],
  [/ثمانين/, '80'],
  [/تسعين/, '90'],
];

/** The numbers of a name; «الثمانينيات», «1980s» and «the '80s» are one. */
const digitsOf = (name: string): string => {
  const plain = name.replace(/(?:\b\d\d)?(\d0)['’]?s\b/gi, '$1');
  const decades = nameWords(name)
    .filter((word) => /ين(?:ي)?ات$/u.test(word))
    .flatMap((word) => DECADES.filter(([decade]) => decade.test(word)))
    .map(([, number]) => number);
  return [...(normalizeAnswer(plain).match(/\d+/g) ?? []), ...decades]
    .sort()
    .join(' ');
};

export const isArabicName = (name: string): boolean =>
  /\p{Script=Arabic}/u.test(name);

const holdsAll = (whole: readonly string[], part: readonly string[]) =>
  part.every((word) => whole.some((one) => isSameWord(one, word)));

/**
 * Whether two names can be one thing's. One may say more than the other only
 * when what they share is two words or more. In two alphabets only their
 * numbers can be compared.
 */
export function canBeOneThing(a: string, b: string): boolean {
  if (digitsOf(a) !== digitsOf(b)) return false;
  if (isArabicName(a) !== isArabicName(b)) return true;
  const [left, right] = [tellingWords(a), tellingWords(b)];
  if (!left.length || !right.length)
    return nameWords(a).join(' ') === nameWords(b).join(' ');
  const [short, long] =
    left.length <= right.length ? [left, right] : [right, left];
  return holdsAll(long, short) && (short.length > 1 || holdsAll(short, long));
}

/** Two names of one alphabet that share a word and are still two things. */
export function isAnotherThing(a: string, b: string): boolean {
  if (isArabicName(a) !== isArabicName(b) || canBeOneThing(a, b)) return false;
  const others = tellingWords(b);
  return tellingWords(a).some((word) =>
    others.some((other) => isSameWord(word, other)),
  );
}

const withoutBrackets = (name: string): string =>
  name
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || name.trim();

/** A name as it is searched for: «لوك الثمانينيات» is asked as «الثمانينيات». */
export function searchName(name: string): string {
  const words = withoutBrackets(name).split(' ');
  const kept = words.filter((word) => !TREND_LABELS.has(nameWords(word)[0]));
  return (kept.length ? kept : words).join(' ');
}

/** One thing under two spellings; «تحدي الثلج» and «لعبة الثلج» are two. */
export function isSameName(a: string, b: string): boolean {
  const [left, right] = [a, b].map((name) => nameWords(searchName(name)));
  return (
    left.length > 0 &&
    left.length === right.length &&
    left.every((word, at) => isSameWord(word, right[at]))
  );
}

const SPREAD =
  /(?:^|[^\p{L}])(?:و|ف)?(?:ب|ل)?(?:ال|لل)?(?:ترند|تريند|صيح[ةه]|صيحات|تحدي|رائج|اجتاح|[يت]جتاح|انتشر|[يت]نتشر|انتشار|تصد[ّ]?ر|[يت]تصدر|هوس|جنون)|\b(?:trend|viral|craze|challenge|went wild|took over|swept|sweeping)/iu;

/** Whether a line speaks of something that spread. */
export const saysItSpread = (line: string): boolean => SPREAD.test(line);

const matches = (word: string, wanted: string) =>
  isSameWord(word, wanted) ||
  // «وأديداس», «بنايكي»: the attached letter is not the word.
  (wanted.length > 2 &&
    /^[وبلفك]/u.test(word) &&
    isSameWord(word.slice(1), wanted));

function inARow(
  text: readonly string[],
  wanted: readonly string[],
  skipLabels: boolean,
): boolean {
  if (!wanted.length) return false;
  for (let start = 0; start < text.length; start += 1) {
    if (!matches(text[start], wanted[0])) continue;
    let found = 1;
    for (let at = start + 1; found < wanted.length && at < text.length; at += 1)
      if (matches(text[at], wanted[found])) found += 1;
      else if (!skipLabels || !isLabel(text[at])) break;
    if (found === wanted.length) return true;
  }
  return false;
}

/**
 * Whether a text names the thing: its whole name, or its telling words in a
 * line that says it spread. «الثمانينات» alone is a decade, not the trend.
 */
export function namesThing(text: string, name: string): boolean {
  const wanted = nameWords(name);
  const telling = tellingWords(name);
  return text.split('\n').some((line) => {
    const words = nameWords(line);
    return (
      inARow(words, wanted, false) ||
      (telling.length > 0 && saysItSpread(line) && inARow(words, telling, true))
    );
  });
}

export const namesAny = (text: string, names: readonly string[]): boolean =>
  names.some((name) => namesThing(text, name));

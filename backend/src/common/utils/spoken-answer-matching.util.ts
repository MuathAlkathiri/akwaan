import { editDistance } from './answer-matching.util';
import { normalizeAnswer } from './answer-normalization.util';
import { COUNTRY_NAMES } from './country-answer-names.data';
import { GENERIC_NAME_WORDS } from './spoken-generic-words.data';

/**
 * Is what a player *said* one of an item's accepted answers?
 *
 * القنبلة is answered out loud, against a clock, in a loud room, and a speech
 * engine is not a typist. Playtests marked right answers wrong because the
 * engine and the author spelled the same thing differently, or because the
 * player wrapped the name in a word or two ("هذا ميسي"). The exact policy in
 * `answer-matching.util` is right for typing and stays untouched; this sits
 * beside it for speech only.
 *
 * Accepted, in order:
 *
 * 1. Equal after `normalizeAnswer` plus the spoken folds below — digits in any
 *    script, number words, hamza seats, and spacing inside compound names.
 * 2. The accepted answer said inside a sentence: its words appear, in order
 *    and together, anywhere in the last `MAX_HEARD_WORDS` words that were heard.
 * 3. A spelling difference: same word count, every word that differs is at least
 *    `FUZZY_FROM_LENGTH` letters long and one edit away. Short words and
 *    anything with a digit stay exact, because there one letter is another thing.
 * 4. The same name in the other script. A recogniser listening in Arabic writes
 *    «ناروتو» for an answer authored as "Naruto"; both are reduced to the
 *    consonants they sound like and compared there (see `soundSkeleton`).
 * 5. The name as a recogniser bends it: nearly the answer, anywhere in what was
 *    heard, by a distance in which vowels, endings and look-alike consonants
 *    cost half (see `closeInside`). The answer is known, so this is matching
 *    against a closed vocabulary, not dictation.
 *
 * 6. The whole reading is the name with its words the other way round, or a
 *    two-consonant name that also agrees in its glides («صب واي», "Subway").
 * 7. The whole reading is one word of a longer name that is only that name's
 *    («ميركوري» for «فريدي ميركوري», see `distinctiveWords`). When in doubt it
 *    is refused.
 *
 * Passes 3 to 7 are loose, and are refused when what was heard is another
 * answer in the same pool, or as near to one (`otherAnswers`).
 *
 * Before any of that, every word loses a leading ال (so «هذا الهلال» holds
 * «هلال» just as the authored «الهلال» does), and what was heard loses the
 * hesitations and lead-ins a player says around a name («اممم», «اوه»,
 * «هذا», «اعتقد انه»). A reading made only of those is not an answer.
 *
 * Server-side only. The matched answer must never reach a player before the
 * item resolves.
 */

const MAX_EXTRA_WORDS = 3;
/**
 * How much of a long reading is searched for the answer. A room talking over
 * the player makes one long sentence; the name is looked for anywhere in its
 * last words (owner, 2026-12-10: if the right answer is among what was heard,
 * it counts).
 */
const MAX_HEARD_WORDS = 16;

const words = (value: string) => value.split(' ').filter(Boolean);
const hasDigit = (value: string) => /\d/.test(value);
const FUZZY_FROM_LENGTH = 5;

const DIGITS: Record<string, string> = Object.fromEntries(
  [...'٠١٢٣٤٥٦٧٨٩']
    .map((digit, value) => [digit, String(value)])
    .concat([...'۰۱۲۳۴۵۶۷۸۹'].map((digit, value) => [digit, String(value)])),
);

/** Spoken numbers a recogniser writes as words. Already through `normalizeAnswer`. */
const NUMBER_WORDS: Record<string, string> = {
  صفر: '0',
  واحد: '1',
  واحده: '1',
  اثنين: '2',
  اثنان: '2',
  ثنين: '2',
  ثلاث: '3',
  ثلاثه: '3',
  اربع: '4',
  اربعه: '4',
  خمس: '5',
  خمسه: '5',
  ست: '6',
  سته: '6',
  سبع: '7',
  سبعه: '7',
  ثمان: '8',
  ثمانيه: '8',
  ثماني: '8',
  تسع: '9',
  تسعه: '9',
  عشر: '10',
  عشره: '10',
};

/**
 * Words a player says around a name that are never the name: hesitation,
 * surprise, pointing at the picture, and hedging. Already through
 * `normalizeSpokenAnswer`, so «إنه» is «انه» and «الله» is «له».
 *
 * Removed from what was heard only, never from an accepted answer, and only
 * as a second try: a reading is first compared as it was said.
 */
const FILLER_WORDS = new Set([
  // hesitation and surprise
  'ام',
  'امم',
  'اممم',
  'امممم',
  'مم',
  'ممم',
  'مممم',
  'اه',
  'ااه',
  'اااه',
  'اها',
  'اوه',
  'اووه',
  'او',
  'هم',
  'همم',
  'هممم',
  'ايه',
  'اي',
  'ايوه',
  'يي',
  'ييي',
  'واو',
  'اوو',
  // pointing at the picture
  'هذا',
  'هذي',
  'هذه',
  'هاذا',
  'ذا',
  'هو',
  'هي',
  'the',
  // hedging and lead-ins
  'اعتقد',
  'اظن',
  'احس',
  'يمكن',
  'اكيد',
  'انه',
  'انها',
  'انو',
  'ان',
  'والله',
  'وله',
  'يعني',
  'طيب',
  'خلاص',
  'يا',
  'شباب',
  'الجواب',
  'جواب',
  'الاجابه',
  'اجابه',
  'um',
  'uh',
  'umm',
  'uhm',
  'oh',
  'ah',
  'hmm',
  'its',
  'it',
  'is',
  'this',
]);

/** A leading ال on one word, as `normalizeAnswer` does for the first word only. */
function withoutArticle(word: string): string {
  return /^ال[\u0600-\u06ff]{2,}$/u.test(word) ? word.slice(2) : word;
}

export function normalizeSpokenAnswer(
  value: string,
  { keepArticles = false }: { keepArticles?: boolean } = {},
): string {
  const base = normalizeAnswer(
    value.replace(/[٠-٩۰-۹]/g, (digit) => DIGITS[digit] ?? digit),
  )
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    .replace(/ء/g, '');
  return base
    .split(' ')
    .filter(Boolean)
    .map((word) => (keepArticles ? word : withoutArticle(word)))
    .map((word) => NUMBER_WORDS[word] ?? word)
    .join(' ');
}

/** What was heard without the words around the name; empty when that was all. */
export function withoutFillers(said: string): string {
  return words(said)
    .filter((word) => !FILLER_WORDS.has(word))
    .join(' ');
}

/** True when a reading holds nothing but hesitation and lead-ins. */
export function isOnlyFiller(value: string): boolean {
  const said = normalizeSpokenAnswer(value);
  return Boolean(said) && !withoutFillers(said);
}

/*
 * Sound skeleton: the consonants a name is heard as, in one alphabet shared
 * by Arabic and Latin. Vowels — and the letters each script uses for them
 * (ا و ي ى ه ع ح ء, a e i o u y w h) — are dropped, letters that the other
 * script cannot tell apart are merged, and a doubled consonant is one.
 *
 * «بورش» and "Porsche" are both B R S; «ناروتو» and "Naruto" are N R T.
 *
 * Two sounds stand for more than one: Q (ق, which writes both K and G) and H
 * (the English th, heard as ت, ث, ذ or د); see `sameConsonant`. A word's last Z
 * is an S: "Beatles" is said, and written, «بيتلز».
 */
const LATIN_DIGRAPHS: Array<[RegExp, string]> = [
  [/sch/g, 'S'],
  [/sh/g, 'S'],
  [/ch/g, 'S'],
  [/kh/g, 'K'],
  [/gh/g, 'G'],
  [/ph/g, 'F'],
  [/th/g, 'H'],
  [/ck/g, 'K'],
  [/qu/g, 'K'],
  [/c(?=[eiy])/g, 'S'],
];

const SOUND_OF: Record<string, string> = {
  b: 'B',
  p: 'B',
  t: 'T',
  d: 'D',
  s: 'S',
  z: 'Z',
  c: 'K',
  k: 'K',
  q: 'K',
  g: 'G',
  j: 'G',
  f: 'F',
  v: 'F',
  l: 'L',
  m: 'M',
  n: 'N',
  r: 'R',
  x: 'KS',
  ب: 'B',
  پ: 'B',
  ت: 'T',
  ط: 'T',
  ث: 'T',
  د: 'D',
  ض: 'D',
  ذ: 'D',
  س: 'S',
  ص: 'S',
  ش: 'S',
  ز: 'Z',
  ظ: 'Z',
  ك: 'K',
  ق: 'Q',
  خ: 'K',
  ج: 'G',
  غ: 'G',
  گ: 'G',
  ف: 'F',
  ڤ: 'F',
  ل: 'L',
  م: 'M',
  ن: 'N',
  ر: 'R',
};

export function soundSkeleton(value: string): string {
  let text = value
    .toLowerCase()
    .replace(/[زz](?= |$)/gu, 's')
    .replace(/ /g, '');
  for (const [pattern, sound] of LATIN_DIGRAPHS) {
    text = text.replace(pattern, sound);
  }
  let skeleton = '';
  // A doubled consonant is one sound ("Ferrari"'s rr), but the same consonant
  // twice with a vowel between is two ("Kakashi" is K K S, «كاكاشي» too).
  let previous = '';
  for (const letter of text) {
    const sound = /[A-Z]/.test(letter) ? letter : SOUND_OF[letter];
    if (!sound) {
      previous = '';
      continue;
    }
    for (const part of sound) {
      if (part !== previous) skeleton += part;
      previous = part;
    }
  }
  return skeleton;
}

const SOUND_CHOICES: Record<string, string> = { Q: 'KG', H: 'TD' };

function sameConsonant(left: string, right: string): boolean {
  return (
    left === right ||
    Boolean(SOUND_CHOICES[left]?.includes(right)) ||
    Boolean(SOUND_CHOICES[right]?.includes(left))
  );
}

/** Do two skeletons agree, but for at most `differences` consonants? */
function sameSkeleton(left: string, right: string, differences = 0): boolean {
  if (Math.abs(left.length - right.length) > differences) return false;
  if (!left || !right) return left.length + right.length <= differences;
  if (sameConsonant(left[0], right[0])) {
    if (sameSkeleton(left.slice(1), right.slice(1), differences)) return true;
  }
  return (
    differences > 0 &&
    (sameSkeleton(left.slice(1), right.slice(1), differences - 1) ||
      sameSkeleton(left.slice(1), right, differences - 1) ||
      sameSkeleton(left, right.slice(1), differences - 1))
  );
}

const hasLatin = (value: string) => /[a-z]/.test(value);
const hasArabic = (value: string) => /[\u0600-\u06ff]/u.test(value);
/** Below this many consonants a skeleton names too many things to compare. */
const SKELETON_MIN = 3;
/** From this many, one consonant may differ. */
const SKELETON_FUZZY_FROM = 5;

// Only across scripts: within one script the spelling passes already decide,
// and a skeleton would only add guesses.
const crossesScripts = (said: string, answer: string) =>
  !hasDigit(said) &&
  !hasDigit(answer) &&
  ((hasLatin(answer) && hasArabic(said)) ||
    (hasArabic(answer) && hasLatin(said)));

function sameSound(said: string, answer: string): boolean {
  if (!crossesScripts(said, answer)) return false;
  const a = soundSkeleton(said);
  const b = soundSkeleton(answer);
  if (a.length < SKELETON_MIN || b.length < SKELETON_MIN) return false;
  const fuzzy = Math.min(a.length, b.length) >= SKELETON_FUZZY_FROM;
  return sameSkeleton(a, b, fuzzy ? 1 : 0);
}

/**
 * A name of two consonants, too few for `sameSound`: its glides must agree as
 * well, and make four sounds with them. «صب واي» and "Subway" are both S B W Y,
 * while «لوفي» (L W F Y) stays apart from "Luffy" (L F Y).
 */
function sameShortSound(said: string, answer: string): boolean {
  if (!crossesScripts(said, answer)) return false;
  if (soundSkeleton(said).length !== SKELETON_MIN - 1) return false;
  const shape = (value: string) =>
    [...value.toLowerCase()]
      .map((letter) =>
        'وw'.includes(letter)
          ? 'W'
          : 'يy'.includes(letter)
            ? 'Y'
            : soundSkeleton(letter),
      )
      .join('');
  const a = shape(said);
  return a.length >= 4 && sameSkeleton(a, shape(answer));
}

/** Any run of the heard words, short enough to be an answer, that sounds like it. */
function soundsInside(
  heard: string[],
  answer: string[],
  isAnother: (window: string) => boolean,
): boolean {
  if (!answer.length || !heard.length) return false;
  if (heard.length - answer.length > MAX_EXTRA_WORDS) return false;
  const target = answer.join(' ');
  for (
    let size = 1;
    size <= Math.min(heard.length, answer.length + 1);
    size += 1
  ) {
    for (let start = 0; start + size <= heard.length; start += 1) {
      const window = heard.slice(start, start + size);
      if (isAnother(window.join(''))) continue;
      if (sameSound(window.join(' '), target)) return true;
    }
  }
  return false;
}

/*
 * Closed-vocabulary closeness.
 *
 * The answer is known, so this is not dictation: the question is only whether
 * what the engine wrote could be this name. A recogniser listening in Arabic
 * bends a foreign name toward Arabic word shapes — «جيرايا» comes back as
 * «جيرية» — and what it bends is the vowels, the ending and a handful of
 * consonant pairs it cannot tell apart. Those cost half a difference; any other
 * letter costs a whole one, and the allowance grows with the length of the name.
 *
 * Some pairs are one sound in the room before they are two letters on the
 * page: Gulf speech says ض as ظ and ث as ت, and a recogniser drops the ع («عمر»
 * → «امر») and hears ح as ه. At full cost those turned every three-letter name
 * with one of them («ثور», «حمد», «حوت», «عمر», «ضبع») wrong on a single
 * slip; at half cost the slip fits a three-letter allowance, and a pool's other
 * answers still refuse any stretch of speech as near to them.
 */
const WEAK_LETTERS = new Set([...'اويهaeiouy']);
const SWAPPED_LETTERS = [
  'تط',
  'تث',
  'سصث',
  'دضذ',
  'زظذ',
  'ضظ',
  'حه',
  'عا',
  'كق',
  'قغج',
  'bp',
  'fv',
  'ckq',
  'sz',
  'gj',
].map((group) => new Set([...group]));

function letterCost(letter: string): number {
  return WEAK_LETTERS.has(letter) ? 0.5 : 1;
}

/** ق stands for both, so a foreign G comes back as ك; told in a long name only. */
const LONG_NAME = 9;
const isHardG = (letter: string) => letter === 'غ' || letter === 'ك';

function swapCost(left: string, right: string, longName: boolean): number {
  if (left === right) return 0;
  if (longName && isHardG(left) && isHardG(right)) return 0.5;
  if (WEAK_LETTERS.has(left) && WEAK_LETTERS.has(right)) return 0.5;
  return SWAPPED_LETTERS.some((group) => group.has(left) && group.has(right))
    ? 0.5
    : 1;
}

/** Weighted edit distance between two spellings without spaces. */
export function spokenDistance(left: string, right: string): number {
  const a = [...left];
  const b = [...right];
  const longName = Math.min(a.length, b.length) >= LONG_NAME;
  let previous = [0];
  for (let j = 1; j <= b.length; j += 1) {
    previous[j] = previous[j - 1] + letterCost(b[j - 1]);
  }
  for (let i = 1; i <= a.length; i += 1) {
    const row = [previous[0] + letterCost(a[i - 1])];
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(
        previous[j] + letterCost(a[i - 1]),
        row[j - 1] + letterCost(b[j - 1]),
        previous[j - 1] + swapCost(a[i - 1], b[j - 1], longName),
      );
    }
    previous = row;
  }
  return previous[b.length];
}

/** How far a reading may be from a name of this many letters. */
function allowance(letters: number): number {
  if (letters < 3) return 0;
  if (letters === 3) return 0.5;
  if (letters <= 5) return 1;
  if (letters <= 8) return 1.5;
  return 2;
}

const sameScript = (left: string, right: string) =>
  (hasArabic(left) &&
    hasArabic(right) &&
    !hasLatin(left) &&
    !hasLatin(right)) ||
  (hasLatin(left) && hasLatin(right) && !hasArabic(left) && !hasArabic(right));

/**
 * The answer, nearly, anywhere in what was heard — unless that stretch of
 * speech is as near or nearer to another answer in the same pool, in which
 * case it is that item's name being said and not this one's.
 */
function closeInside(
  heard: string[],
  answer: string[],
  others: readonly string[],
): boolean {
  const target = answer.join('');
  const letters = [...target].length;
  const limit = allowance(letters);
  if (!limit || hasDigit(target)) return false;
  for (
    let size = 1;
    size <= Math.min(heard.length, answer.length + 2);
    size += 1
  ) {
    for (let start = 0; start + size <= heard.length; start += 1) {
      const window = heard.slice(start, start + size).join('');
      if (hasDigit(window) || !sameScript(window, target)) continue;
      // Half-cost letters must not add up to half a name: «جير» is not
      // «جيرايا», however cheap each missing vowel is.
      if (Math.abs([...window].length - letters) > (letters >= 7 ? 2 : 1)) {
        continue;
      }
      const distance = spokenDistance(window, target);
      if (distance > limit) continue;
      if (others.some((other) => spokenDistance(window, other) <= distance)) {
        continue;
      }
      return true;
    }
  }
  return false;
}

/** The words of a name the other way round: two words, or one moved to an end. */
function otherOrders(answer: string[]): string[][] {
  if (answer.length < 2 || answer.length > 3) return [];
  if (answer.some(hasDigit)) return [];
  // Two people can share two first names in the two orders, so one of the
  // words must be long enough to be more than a common name.
  if (!answer.some((word) => [...word].length >= DISTINCTIVE_FROM)) return [];
  return answer
    .slice(1)
    .map((_word, index) => [
      ...answer.slice(index + 1),
      ...answer.slice(0, index + 1),
    ]);
}

/** Letters a word needs before it can stand for the longer name it is in. */
const DISTINCTIVE_FROM = 5;
const ROMAN_NUMERAL = /^[ivx]+$/;
/** Arabic beginnings and endings: «بالدنيا», «قالوا», «يناديني», «سعوديين». */
const ARABIC_SHAPE = /^(بال|وال)|(وا|ين|ني|ها|هم|كم)$/u;
const LONG_VOWELS = /[اوي]/gu;
const GENERIC = new Set(
  [...GENERIC_NAME_WORDS, ...COUNTRY_NAMES].map((word) =>
    normalizeSpokenAnswer(word).replace(/ /g, ''),
  ),
);
const GENERIC_ARABIC = [...GENERIC].filter((word) => hasArabic(word));
const GENERIC_LATIN = [...GENERIC].filter((word) => hasLatin(word));

/** Is this word one of the generic ones, in either script or nearly so? */
function isGeneric(word: string): boolean {
  if (GENERIC.has(word)) return true;
  return (hasArabic(word) ? GENERIC_ARABIC : GENERIC_LATIN).some(
    (generic) =>
      Math.abs(generic.length - word.length) <= 1 &&
      spokenDistance(word, generic) <= 1,
  );
}

/**
 * The words of an answer that name it on their own. A word counts when it is
 * long, is not a generic one, and is plainly a name: the item writes it in both
 * scripts, or only has English answers, or it has three long vowels, which is
 * how Arabic writes a foreign name («ميركوري», «سباغيتي») and rarely an ordinary
 * word. An answer with a number in it needs the number said.
 */
function distinctiveWords(
  answer: string[],
  accepted: string[][],
  /** Asked first: only a word that was heard is worth the rest. */
  isNear: (word: string) => boolean,
  /** Words written with ال, which a foreign name is not. */
  ordinary: ReadonlySet<string>,
): string[] {
  if (answer.length < 2) return [];
  if (answer.some((word) => hasDigit(word) || ROMAN_NUMERAL.test(word)))
    return [];
  return answer.filter((word) => {
    if ([...word].length < DISTINCTIVE_FROM || !isNear(word)) return false;
    // «وتميس» in «فول وتميس» is half of a pair, and «يونانيه» an adjective.
    if (/^و|(ات|يه)$/u.test(word)) return false;
    const inOtherScript = accepted.some((other) =>
      other.some((name) => sameSound(word, name) && !isGeneric(name)),
    );
    const isName = hasLatin(word)
      ? soundSkeleton(word).length > SKELETON_MIN &&
        (inOtherScript ||
          !accepted.some((other) => other.some((name) => hasArabic(name))))
      : inOtherScript ||
        (!ordinary.has(word) &&
          !ARABIC_SHAPE.test(word) &&
          (word.match(LONG_VOWELS) ?? []).length >= 3);
    return isName && !isGeneric(word);
  });
}

/** One word that is the other, nearly, in either script. */
function nearWord(left: string, right: string): boolean {
  if (hasDigit(left) || hasDigit(right)) return left === right;
  if (!sameScript(left, right)) {
    return (
      Math.min(soundSkeleton(left).length, soundSkeleton(right).length) >
        SKELETON_MIN && sameSound(left, right)
    );
  }
  const letters = Math.min([...left].length, [...right].length);
  return (
    Math.abs([...left].length - [...right].length) <= 1 &&
    spokenDistance(left, right) <= (letters >= 7 ? 1 : 0.5)
  );
}

/** The whole reading as one word of the answer that is only this answer's. */
function isDistinctiveWord(
  heard: string,
  answer: string[],
  accepted: string[][],
  otherWords: readonly string[],
  ordinary: ReadonlySet<string>,
): boolean {
  if ([...heard].length < DISTINCTIVE_FROM) return false;
  return distinctiveWords(
    answer,
    accepted,
    (word) => nearWord(heard, word),
    ordinary,
  ).some(
    (word) =>
      !isGeneric(heard) &&
      !otherWords.some(
        (other) => nearWord(heard, other) || nearWord(word, other),
      ),
  );
}

function containsInOrder(heard: string[], answer: string[]): boolean {
  if (!answer.length || heard.length < answer.length) return false;
  for (let start = 0; start + answer.length <= heard.length; start += 1) {
    if (answer.every((word, offset) => heard[start + offset] === word)) {
      return true;
    }
  }
  return false;
}

/** What was heard with each of these names, said whole, taken out. */
function withoutNames(heard: string[], names: string[][]): string[] {
  const taken = new Set<number>();
  for (const name of names)
    for (let start = 0; start + name.length <= heard.length; start += 1)
      if (name.every((word, offset) => heard[start + offset] === word))
        name.forEach((_word, offset) => taken.add(start + offset));
  return heard.filter((_word, index) => !taken.has(index));
}

function withinSpellingDifference(heard: string[], answer: string[]): boolean {
  if (heard.length !== answer.length) return false;
  let differs = 0;
  for (let index = 0; index < answer.length; index += 1) {
    const expected = answer[index];
    const said = heard[index];
    if (expected === said) continue;
    if (hasDigit(expected) || hasDigit(said)) return false;
    if ([...expected].length < FUZZY_FROM_LENGTH) return false;
    if (editDistance(expected, said, 1) > 1) return false;
    differs += 1;
  }
  return differs > 0;
}

/** The words of each name. A list is the same few hundred names every time. */
const NAME_WORDS = new WeakMap<readonly string[], string[][]>();
function wordsOfNames(names: readonly string[]): string[][] {
  const known = NAME_WORDS.get(names);
  if (known) return known;
  const read = names.map((name) => words(normalizeSpokenAnswer(name)));
  NAME_WORDS.set(names, read);
  return read;
}

/**
 * The first of `heard` that matches, and which accepted answer it matched.
 * `heard` is the recogniser's ranked readings, best first; a typed answer is a
 * list of one.
 */
export function matchSpokenAnswer(
  heard: readonly string[],
  acceptedAnswers: readonly string[],
  {
    otherAnswers = [],
    rivalNames = [],
  }: {
    /**
     * Accepted answers of the other items in the same pool. A loose match is
     * refused when what was heard is as near to one of these: near names in
     * one pool must never answer for each other.
     */
    otherAnswers?: readonly string[];
    /**
     * Every other name of the answer's kind (all countries, for a country).
     * They refuse a loose match as `otherAnswers` do, and one of several words
     * is that name and nothing else: «كوريا الشمالية» does not hold «كوريا».
     */
    rivalNames?: readonly string[];
  } = {},
): { heard: string; acceptedIndex: number } | undefined {
  // «ذا بيتلز» is "The Beatles", whose "the" `normalizeAnswer` already drops.
  const accepted = acceptedAnswers.map((answer) =>
    normalizeSpokenAnswer(answer).replace(/^ذا (?=\S{4})/u, ''),
  );
  // Spacing inside a compound name is compared with each ال kept where it
  // was: «عبد الله» and «عبدالله» are one name only before ال is folded.
  const compact = (value: string) =>
    normalizeSpokenAnswer(value, { keepArticles: true }).replace(/ /g, '');
  const acceptedCompact = acceptedAnswers.map(compact);
  const acceptedWords = accepted.map(words);
  const joined = (value: string) =>
    normalizeSpokenAnswer(value).replace(/ /g, '');
  const own = new Set(acceptedAnswers.map(joined));
  const rivals = wordsOfNames(rivalNames);
  // Another item's answer that this item also accepts blocks nothing.
  const others = [
    ...new Set([
      ...otherAnswers.map(joined),
      ...rivals.map((name) => name.join('')),
    ]),
  ].filter((other) => other && !own.has(other));
  const ordinary = new Set(
    acceptedAnswers
      .flatMap((answer) =>
        words(normalizeSpokenAnswer(` . ${answer}`, { keepArticles: true })),
      )
      .filter((word) => word !== withoutArticle(word))
      .map(withoutArticle),
  );
  const longRivals = rivals.filter(
    (name) =>
      name.length > 1 &&
      !own.has(name.join('')) &&
      !acceptedWords.some((answer) => containsInOrder(answer, name)),
  );
  const isAnother = (window: string) => others.includes(window);
  const passes: Array<
    (said: string, saidWords: string[], raw: string) => number
  > = [
    (said, _saidWords, raw) => {
      const exact = accepted.indexOf(said);
      if (exact !== -1) return exact;
      if (!said) return -1;
      const index = acceptedCompact.indexOf(said.replace(/ /g, ''));
      return index !== -1 ? index : acceptedCompact.indexOf(compact(raw));
    },
    (_said, saidWords) =>
      acceptedWords.findIndex((answer) => containsInOrder(saidWords, answer)),
    (_said, saidWords) =>
      isAnother(saidWords.join(''))
        ? -1
        : acceptedWords.findIndex((answer) =>
            withinSpellingDifference(saidWords, answer),
          ),
    (_said, saidWords) =>
      isAnother(saidWords.join(''))
        ? -1
        : acceptedWords.findIndex((answer) =>
            soundsInside(saidWords, answer, isAnother),
          ),
    (_said, saidWords) =>
      isAnother(saidWords.join(''))
        ? -1
        : acceptedWords.findIndex((answer) =>
            closeInside(saidWords, answer, others),
          ),
    (_said, saidWords) =>
      isAnother(saidWords.join(''))
        ? -1
        : acceptedWords.findIndex(
            (answer) =>
              sameShortSound(saidWords.join(''), answer.join('')) ||
              otherOrders(answer).some(
                (order) =>
                  saidWords.length === order.length &&
                  closeInside(saidWords, order, others),
              ),
          ),
    (_said, saidWords) =>
      // A country or a currency is told apart from all of its kind by whole
      // names only.
      rivals.length
        ? -1
        : acceptedWords.findIndex((answer) =>
            isDistinctiveWord(
              saidWords.join(''),
              answer,
              acceptedWords,
              wordsOfNames(otherAnswers)
                .filter((other) => !own.has(other.join('')))
                .flat(),
              ordinary,
            ),
          ),
  ];
  // Every reading as it was said, then the same reading without the words
  // around the name — so «اوه هذا الهلال» is also tried as «هلال», while an
  // answer that happens to contain one of those words still matches whole.
  const readings = heard
    .map((raw) => ({
      raw,
      said: withoutNames(
        words(normalizeSpokenAnswer(String(raw ?? ''))).slice(-MAX_HEARD_WORDS),
        longRivals,
      ).join(' '),
    }))
    .filter((reading) => reading.said);
  // Bare forms come after every reading as said, so an exact second reading
  // still beats the first reading with its lead-in removed.
  for (const reading of [...readings]) {
    const bare = withoutFillers(reading.said);
    if (bare && bare !== reading.said) {
      readings.push({ raw: reading.raw, said: bare });
    }
  }
  // Strictest pass first across every reading, so a looser match on the best
  // reading never beats an exact match on the second.
  for (const pass of passes) {
    for (const reading of readings) {
      const index = pass(reading.said, words(reading.said), reading.raw);
      if (index !== -1) return { heard: reading.raw, acceptedIndex: index };
    }
  }
  return undefined;
}

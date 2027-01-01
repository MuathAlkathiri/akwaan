import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { TRAVEL_CALL_CODES } from './travel-call-codes.data';
import { findForbidden, ForbiddenWord } from './travel-call-forbidden.policy';

/**
 * Whether a description hands رائد the place instead of describing it.
 *
 * Only for the form where a language model reads: people laugh at «ITA» or
 * «إيطا» «ليا», and a model pins them. It is stricter than the forbidden words
 * and will sometimes stop an innocent line, so what it stops costs nothing.
 *
 * It reads everything written so far as one text, as رائد will: a name cut in
 * two over two messages is still a name.
 */
export interface SmuggledPlace {
  placeName: string;
  country: string;
  countryIso3: string;
  forbidden: readonly ForbiddenWord[];
}

/** Country names in the languages a player could know one in. */
// prettier-ignore
const LANGUAGES = [
  'en', 'fr', 'es', 'de', 'it', 'pt', 'nl', 'tr', 'id', 'sv', 'pl', 'ru', 'el',
  'fa', 'ur', 'hi', 'ja', 'ko', 'zh', 'ar',
];

/** What a country calls itself in Latin letters, or was called before. */
// prettier-ignore
const OTHER_NAMES: Record<string, string[]> = {
  ALB: ['Shqiperia'], ARM: ['Hayastan'], CHN: ['Zhongguo'], DZA: ['Dzayer'],
  EGY: ['Misr'], FIN: ['Suomi'], GEO: ['Sakartvelo'], GRC: ['Hellas', 'Ellada'],
  HRV: ['Hrvatska'], HUN: ['Magyarorszag'], IND: ['Bharat', 'Hindustan'],
  IRN: ['Persia', 'بلاد فارس'], JPN: ['Nippon', 'Nihon'], KHM: ['Kampuchea'],
  KOR: ['Hanguk'], LKA: ['Ceylon'], MMR: ['Burma', 'بورما'], THA: ['Siam'],
};

const regionNames = new Map<string, Intl.DisplayNames>();
function nameIn(language: string, iso2: string): string {
  let names = regionNames.get(language);
  if (!names) {
    names = new Intl.DisplayNames([language], { type: 'region' });
    regionNames.set(language, names);
  }
  return names.of(iso2) ?? '';
}

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];
/** «إيطاااليا» as «إيطاليا», and «Morocco» as «Moroco» on both sides. */
const single = (text: string): string => text.replace(/(.)\1+/gu, '$1');
const folded = (text: string): string => single(normalizeAnswer(text));
const wordsOf = (text: string): string[] =>
  // Behind another word, the folding leaves an article alone; taken off below.
  normalizeAnswer(`x ${text}`).split(' ').slice(1).filter(Boolean).map(single);

/** A word as written, and without what hangs on its front. */
function bare(word: string): string[] {
  const found = [word];
  const rest = /^[وفبلك]?(?:ال|لل)?(.{3,})$/u.exec(word)?.[1];
  if (rest) found.push(rest);
  if (/^[وفبلك]./u.test(word)) found.push(word.slice(1));
  return found;
}

let everyCountry: ReadonlySet<string> | undefined;
/** Another country's own name is a hint, never a misspelling of this one. */
const countryNames = (): ReadonlySet<string> =>
  (everyCountry ??= new Set(
    Object.values(TRAVEL_CALL_CODES).flatMap(({ iso2 }) =>
      ['ar', 'en'].map((language) => folded(nameIn(language, iso2))),
    ),
  ));

function oneLetterOff(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  let [x, y] = [a.length, b.length];
  while (x > i && y > i && a[x - 1] === b[y - 1]) {
    x -= 1;
    y -= 1;
  }
  return x - i <= 1 && y - i <= 1;
}

const ARABIC_SOUNDS: Record<string, string> = {
  ب: 'b',
  پ: 'b',
  ت: 't',
  ث: 't',
  ج: 'j',
  چ: 'j',
  ح: 'h',
  خ: 'k',
  د: 'd', // prettier-ignore
  ذ: 'd',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 's',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z', // prettier-ignore
  غ: 'j',
  ف: 'f',
  ڤ: 'f',
  ق: 'k',
  ك: 'k',
  گ: 'j',
  ل: 'l',
  م: 'm',
  ن: 'n', // prettier-ignore
  ه: 'h',
  ا: 'a',
  ع: 'a',
  و: 'a',
  ي: 'a',
  ئ: 'a',
  ؤ: 'a',
  ء: 'a', // prettier-ignore
};

/** How a word sounds, whichever letters it is in; every vowel is one sound. */
function sounds(word: string): string {
  const heard = /[a-z]/u.test(word)
    ? word
        .replace(/[134]/gu, (digit) => ({ 1: 'i', 3: 'e', 4: 'a' })[digit]!)
        .replace(/0/gu, 'o')
        .replace(/sh|ch/gu, 's')
        .replace(/th/gu, 't')
        .replace(/kh|[cq]/gu, 'k')
        .replace(/gh|g/gu, 'j')
        .replace(/ph|v/gu, 'f')
        .replace(/p/gu, 'b')
        .replace(/x/gu, 'ks')
        .replace(/[eiouwy]/gu, 'a')
    : [...word].map((letter) => ARABIC_SOUNDS[letter] ?? '').join('');
  // An h is heard at the front only, and a vowel at the end not at all.
  return single(single(heard.replace(/(?<=.)h/gu, '')).replace(/a$/u, ''));
}
/** The same without the vowels, but for one at the front. */
const bones = (heard: string): string => single(heard.replace(/(?<=.)a/gu, ''));

const isLatin = (word: string): boolean => /^[a-z0-9]+$/u.test(word);

interface PlaceNames {
  /** Folded, with no spaces. */
  whole: ReadonlySet<string>;
  sounds: ReadonlySet<string>;
  bones: ReadonlySet<string>;
}

const read = new Map<string, PlaceNames>();
function namesOf(place: SmuggledPlace): PlaceNames {
  const key = `${place.countryIso3}|${place.placeName}`;
  const known = read.get(key);
  if (known) return known;
  const iso2 = TRAVEL_CALL_CODES[place.countryIso3]?.iso2;
  const names = unique([
    place.placeName,
    place.country,
    ...(iso2 ? LANGUAGES.map((language) => nameIn(language, iso2)) : []),
    ...(OTHER_NAMES[place.countryIso3] ?? []),
  ])
    .map(folded)
    .filter(Boolean);
  // Names of one word are heard as well as read; a sentence is not a sound.
  const heard = names.filter((name) => !name.includes(' ')).map(sounds);
  const found = {
    whole: new Set(
      names
        .map((name) => name.replace(/ /gu, ''))
        .filter(
          // Chinese and Japanese names are short because their letters are not.
          (name) =>
            name.length >= 3 || /[^\p{sc=Arabic}\p{sc=Latin}]/u.test(name),
        ),
    ),
    sounds: new Set(heard.filter((sound) => sound.length >= 4)),
    bones: new Set(heard.map(bones).filter((sound) => sound.length >= 2)),
  };
  read.set(key, found);
  return found;
}

function saysTheName(text: string, place: SmuggledPlace): boolean {
  const names = namesOf(place);
  const words = wordsOf(text);
  // Two or three pieces in a row, read as one word: «إيطا ليا».
  const pieces = words.flatMap((_, start) =>
    [2, 3].map((size) => words.slice(start, start + size).join('')),
  );
  const forbidden = new Set(
    place.forbidden
      .flatMap(({ label, forms }) => [label, ...forms])
      .map((form) => folded(form).replace(/ /gu, ''))
      .filter((form) => form.length >= 4),
  );
  if (pieces.flatMap(bare).some((piece) => forbidden.has(piece))) return true;
  const candidates = unique([...words, ...pieces].flatMap(bare));
  if (
    candidates.some(
      (word) =>
        names.whole.has(word) ||
        (word.length >= 4 && names.whole.has([...word].reverse().join(''))),
    )
  )
    return true;
  return unique(words.flatMap(bare)).some((word) => {
    if (
      word.length >= 5 &&
      !countryNames().has(word) &&
      [...names.whole].some(
        (name) => name.length >= 5 && oneLetterOff(word, name),
      )
    )
      return true;
    const heard = sounds(word);
    if (isLatin(word)) {
      const spoken = [heard, sounds(word.replace(/^[ae]l/u, ''))];
      return (
        word.length >= 4 &&
        spoken.some((sound) => names.bones.has(bones(sound)))
      );
    }
    return (
      names.sounds.has(heard) ||
      (bones(heard).length >= 4 && names.bones.has(bones(heard)))
    );
  });
}

/** Flags, and the few emoji that are a place rather than a thing. */
const PLACE_EMOJI = /[\u{1F1E6}-\u{1F1FF}\u{1F3F4}🗾🗼🗽🗿🕋🗻]/u;
const LINKS =
  /https?:|www\.|\/\/|(?:^|[^\p{L}])(?:[a-z0-9-]+\.)+[a-z]{2,}(?![\p{L}])/iu;
const PLUS_CODE = /[2-9cfghjmpqrvwx]{4,8}\+[2-9cfghjmpqrvwx]{2,}/iu;
const DIALLED = /(?:\+|(?<!\d)00)\s*\d/u;
const COORDINATES = [
  /\d[.٫]\d{2,}/u,
  /\d\s*[°º]\s*(?:\d|[nsew]\b|شمال|جنوب|شرق|غرب)/iu,
  /(?:خط|خطوط|دائرة)\s+(?:ال)?(?:عرض|طول)/u,
  /\b(?:lat|lng|lon|latitude|longitude|gps)\b/iu,
  /إحداثي|احداثي/u,
];
const CODE_WORDS =
  /(?:كود|رمز|مفتاح|فتح\s+خط)[^\d]{0,14}\d|(?:[أا]ول|ثاني|ثالث|رابع|خامس|[آا]خر|[يت]بد|[يت]نته)\p{L}*\s+(?:\p{L}+\s+)?(?:[وبفل]?(?:ال)?)?حرف|\bletters?\b/iu;

const latinDigits = (text: string): string =>
  text
    .replace(/\p{Cf}/gu, '')
    .replace(/[٠-٩۰-۹]/gu, (digit) =>
      String(((digit.codePointAt(0)! - 0x0660) % 144) % 16),
    );

function isCoded(line: string, countryIso3: string): boolean {
  const text = latinDigits(line);
  const { iso2, dial } = TRAVEL_CALL_CODES[countryIso3] ?? {};
  return (
    // The flags of England and its neighbours are built of what folding hides.
    PLACE_EMOJI.test(line) ||
    LINKS.test(text) ||
    PLUS_CODE.test(text) ||
    DIALLED.test(text) ||
    CODE_WORDS.test(text) ||
    COORDINATES.some((pattern) => pattern.test(text)) ||
    // Numbers and nothing else is half a position.
    (/\d/u.test(text) && !/\p{L}/u.test(text)) ||
    new RegExp(`(?<![a-z])${countryIso3}(?![a-z])`, 'iu').test(text) ||
    Boolean(
      iso2 && new RegExp(`(?<![A-Za-z])${iso2}(?![A-Za-z])`).test(text),
    ) ||
    Boolean(
      dial &&
      dial.length >= 3 &&
      new RegExp(`(?<!\\d)${dial}(?!\\d)`).test(text),
    )
  );
}

export function smugglesPlace(
  text: string,
  before: readonly string[],
  place: SmuggledPlace,
): boolean {
  if (isCoded(text, place.countryIso3)) return true;
  const everything = [...before, text].join(' ');
  return (
    saysTheName(everything, place) ||
    findForbidden(everything, [
      ...place.forbidden,
      { label: place.placeName, forms: [place.country] },
    ]) !== null
  );
}

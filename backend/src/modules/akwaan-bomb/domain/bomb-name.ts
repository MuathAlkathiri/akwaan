import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';

export const BOMB_NAME_MAX = 14;

export type ScreenedName =
  { ok: true; name: string } | { ok: false; reason: 'shape' | 'word' };

/** Refused wherever the letters stand: no ordinary name holds them. */
const ANYWHERE = [
  'شرموط',
  'شراميط',
  'قحبه',
  'قحاب',
  'منيوك',
  'متناك',
  'طيز',
  'زبر',
  'كسمك',
  'كسامك',
  'كساخت',
  'لوطي',
  'ديوث',
  'مخنث',
  'عاهر',
  'انتحاري',
  'داعش',
  'حزبالله',
  'بنسلمان',
  'رسولالله',
  'سكسي',
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'nigger',
  'nigga',
  'porn',
  'whore',
  'faggot',
  'sharmot',
  'sharmut',
  'gahba',
  'kosomak',
  'kosomk',
  'hitler',
];
/** Refused as a word of its own: inside a longer one they are innocent. */
const ALONE = [
  'كس',
  'زب',
  'نيك',
  'خول',
  'عرص',
  'سكس',
  'كلب',
  'حمار',
  'خنزير',
  'الله',
  'النبي',
  'الرسول',
  'الملك',
  'ass',
  'dick',
  'cock',
  'pussy',
  'sex',
  'kos',
  'kuss',
  'zeb',
  'nazi',
  'isis',
  'allah',
  'slut',
];
/** «عبد الله», «عبد الملك»: written apart, still a name. */
const SERVANT = 'عبد';

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '9': 'g',
};

/** One spelling for one word: hamza's seat, ة, ى and repeated letters. */
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[ٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىیي]/g, 'ي')
    .replace(/[کك]/g, 'ك')
    .replace(/(\p{L})\1+/gu, '$1');

const anywhere = ANYWHERE.map(fold);
const alone = new Set(ALONE.map(fold));

/**
 * A name a stranger typed, before anybody else reads it: letters of Arabic or
 * Latin, digits and spaces, and none of the words above however spelled.
 */
export function screenBombName(typed: string): ScreenedName {
  const name = typed
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/ +/g, ' ')
    .trim();
  if (
    !name ||
    [...name].length > BOMB_NAME_MAX ||
    !/^[\p{Script=Arabic}\p{Script=Latin}\p{Nd} ]+$/u.test(name) ||
    !/^[\p{L}\p{Nd} ]+$/u.test(name)
  ) {
    return { ok: false, reason: 'shape' };
  }
  const spellings = [
    name,
    name.replace(/\p{Nd}/gu, ''),
    name.replace(/\d/g, (digit) => LEET[digit] ?? ''),
  ];
  return spellings.some(refused)
    ? { ok: false, reason: 'word' }
    : { ok: true, name };
}

function refused(spelling: string): boolean {
  const bare = spelling.replace(/ /g, '');
  if (mentionsIsrael(spelling) || mentionsIsrael(bare)) return true;
  const joined = fold(bare);
  if (alone.has(joined) || anywhere.some((word) => joined.includes(word)))
    return true;
  const words = spelling.split(' ').filter(Boolean).map(fold);
  return words.some(
    (word, index) => alone.has(word) && words[index - 1] !== SERVANT,
  );
}

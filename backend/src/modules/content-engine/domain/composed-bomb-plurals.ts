import {
  GOLD,
  H,
  INK,
  PAPER,
  PUZZLE_FONT_FAMILY,
  W,
  frame,
  pick,
  seededRandom,
  shuffled,
} from './composed-kit';

export const PLURAL_BOMB_VARIANTS = ['to-plural', 'to-singular'] as const;

export interface PluralPair {
  key: string;
  singular: string;
  singularAccepted?: readonly string[];
  plural: string;
  pluralAccepted?: readonly string[];
}

/**
 * Reviewed Arabic singular ↔ broken/dictionary plural pairs for القنبلة.
 * Every pair has one unambiguous dictionary stem and accepts common valid forms.
 */
export const PLURAL_BOMB_PAIRS: readonly PluralPair[] = [
  { key: 'spider', singular: 'عنكبوت', plural: 'عناكب' },
  { key: 'nightingale', singular: 'عندليب', plural: 'عنادل' },
  { key: 'octopus', singular: 'أخطبوط', plural: 'أخاطب', pluralAccepted: ['أخاطب', 'أخطبوطات'] },
  { key: 'bucket', singular: 'دلو', plural: 'دلاء', pluralAccepted: ['دلاء', 'أدلاء'] },
  { key: 'emperor', singular: 'إمبراطور', plural: 'أباطرة' },
  { key: 'lantern', singular: 'قنديل', plural: 'قناديل' },
  { key: 'legend', singular: 'أسطورة', plural: 'أساطير' },
  { key: 'trench', singular: 'أخدود', plural: 'أخاديد' },
  { key: 'parchment', singular: 'قرطاس', plural: 'قراطيس' },
  { key: 'minaret', singular: 'مئذنة', plural: 'مآذن' },
  { key: 'hoopoe', singular: 'هدهد', plural: 'هداهد' },
  { key: 'crow', singular: 'غراب', plural: 'غربان' },
  { key: 'fox', singular: 'ثعلب', plural: 'ثعالب' },
  { key: 'frog', singular: 'ضفدع', plural: 'ضفادع' },
  { key: 'scorpion', singular: 'عقرب', plural: 'عقارب' },
  { key: 'squirrel', singular: 'سنجاب', plural: 'سناجب' },
  { key: 'bat', singular: 'خفاش', plural: 'خفافيش' },
  { key: 'crocodile', singular: 'تمساح', plural: 'تماسيح' },
  { key: 'sparrow', singular: 'عصفور', plural: 'عصافير' },
  { key: 'peacock', singular: 'طاووس', plural: 'طواويس' },
  { key: 'lamp', singular: 'مصباح', plural: 'مصابيح' },
  { key: 'key', singular: 'مفتاح', plural: 'مفاتيح' },
  { key: 'nail', singular: 'مسمار', plural: 'مسامير' },
  { key: 'saw', singular: 'منشار', plural: 'مناشير' },
  { key: 'volcano', singular: 'بركان', plural: 'براكين' },
  { key: 'hurricane', singular: 'إعصار', plural: 'أعاصير' },
  { key: 'earthquake', singular: 'زلزال', plural: 'زلازل' },
  { key: 'desert', singular: 'صحراء', plural: 'صحارى', pluralAccepted: ['صحارى', 'صحراوات'] },
  { key: 'valley', singular: 'وادي', singularAccepted: ['وادي', 'واد'], plural: 'أودية', pluralAccepted: ['أودية', 'وديان'] },
  { key: 'ship', singular: 'سفينة', plural: 'سفن' },
  { key: 'island', singular: 'جزيرة', plural: 'جزر' },
  { key: 'city', singular: 'مدينة', plural: 'مدن' },
  { key: 'road', singular: 'طريق', plural: 'طرق' },
  { key: 'friend', singular: 'صديق', plural: 'أصدقاء' },
  { key: 'doctor', singular: 'طبيب', plural: 'أطباء' },
  { key: 'poet', singular: 'شاعر', plural: 'شعراء' },
  { key: 'minister', singular: 'وزير', plural: 'وزراء' },
  { key: 'prince', singular: 'أمير', plural: 'أمراء' },
  { key: 'lion', singular: 'أسد', plural: 'أسود' },
  { key: 'tiger', singular: 'نمر', plural: 'نمور' },
  { key: 'wolf', singular: 'ذئب', plural: 'ذئاب' },
  { key: 'camel', singular: 'جمل', plural: 'جمال' },
  { key: 'gazelle', singular: 'غزال', plural: 'غزلان' },
  { key: 'orchard', singular: 'بستان', plural: 'بساتين' },
  { key: 'diwan', singular: 'ديوان', plural: 'دواوين' },
  { key: 'sultan', singular: 'سلطان', plural: 'سلاطين' },
  { key: 'cup', singular: 'فنجان', plural: 'فناجين' },
  { key: 'square', singular: 'ميدان', plural: 'ميادين' },
  { key: 'title', singular: 'عنوان', plural: 'عناوين' },
  { key: 'law', singular: 'قانون', plural: 'قوانين' },
  { key: 'scale', singular: 'مقياس', plural: 'مقاييس' },
  { key: 'appointment', singular: 'ميعاد', plural: 'مواعيد' },
  { key: 'season', singular: 'موسم', plural: 'مواسم' },
  { key: 'view', singular: 'منظر', plural: 'مناظر' },
  { key: 'theater', singular: 'مسرح', plural: 'مسارح' },
  { key: 'factory', singular: 'مصنع', plural: 'مصانع' },
  { key: 'seat', singular: 'مقعد', plural: 'مقاعد' },
  { key: 'ring', singular: 'خاتم', plural: 'خواتم' },
  { key: 'coast', singular: 'ساحل', plural: 'سواحل' },
  { key: 'street', singular: 'شارع', plural: 'شوارع' },
];

export interface ComposedPluralBomb {
  familyKey: 'plural-form';
  answerKey: string;
  variantKey: string;
  variant: string;
  prompt: string;
  acceptedAnswers: string[];
  altText: string;
  concept: string;
  factualClaim: string;
  svg: string;
}

/**
 * Draws a singular/plural Bomb card using the exact same framed white card +
 * Noto Kufi Arabic template as `mirrored-word` and `dotless-sentence`.
 */
export function composePluralBomb(
  seed: string,
  variantKey: string,
): ComposedPluralBomb {
  const random = seededRandom(`plural-form:${variantKey}:${seed}`);
  const match = /^(.*):(\d+)$/.exec(seed);
  const deck = shuffled(
    PLURAL_BOMB_PAIRS,
    seededRandom(`plural-deck:${match?.[1] ?? seed}`),
  );
  const pair = match
    ? deck[Number(match[2]) % deck.length]
    : pick(PLURAL_BOMB_PAIRS, random);

  const toPlural = variantKey === 'to-plural';
  const shownWord = toPlural ? pair.singular : pair.plural;
  const acceptedAnswers = toPlural
    ? [...(pair.pluralAccepted ?? [pair.plural])]
    : [...(pair.singularAccepted ?? [pair.singular])];
  const badge = toPlural ? 'هات الجمع' : 'هات المفرد';
  const size = [...shownWord].length > 6 ? 120 : 156;

  const svg = frame(
    `<rect x="150" y="150" width="900" height="375" rx="36" fill="#FFFFFF" stroke="${INK}" stroke-width="10"/>` +
      `<rect x="440" y="114" width="320" height="72" rx="36" fill="${GOLD}" stroke="${INK}" stroke-width="7"/>` +
      `<text x="${W / 2}" y="162" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="800" font-size="34" fill="${INK}">${badge}</text>` +
      `<text x="${W / 2}" y="${H / 2 + size * 0.38}" text-anchor="middle" font-family="${PUZZLE_FONT_FAMILY}" font-weight="700" font-size="${size}" fill="${INK}">${shownWord}</text>`,
  );

  return {
    familyKey: 'plural-form',
    answerKey: `plural-${variantKey}-${pair.key}`,
    variantKey,
    variant: `${variantKey}:${pair.key}`,
    prompt: toPlural
      ? 'وش جمع الكلمة اللي في البطاقة؟'
      : 'وش مفرد الكلمة اللي في البطاقة؟',
    acceptedAnswers,
    altText: `بطاقة مكتوب عليها كلمة ${shownWord} والمطلوب ${toPlural ? 'جمعها' : 'مفردها'}`,
    concept: toPlural
      ? 'Give the Arabic plural of the drawn singular word.'
      : 'Give the Arabic singular of the drawn plural word.',
    factualClaim: toPlural
      ? `The Arabic plural of «${pair.singular}» is «${pair.plural}».`
      : `The Arabic singular of «${pair.plural}» is «${pair.singular}».`,
    svg,
  };
}

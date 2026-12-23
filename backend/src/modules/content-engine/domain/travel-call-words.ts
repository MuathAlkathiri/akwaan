import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import type { ForbiddenWord } from '../../world-content/domain/travel-call-forbidden.policy';

/**
 * Spellings «رسالة من المسافر» supplies itself, so that a word is forbidden in
 * every way people write it however little the model listed. The game's match
 * is by whole words: a broken plural («أبراج») is another word until it is here.
 */

/**
 * «كبري» is not here: folded, it is the «الكبرى» of Venice's own canal.
 *
 * One idea per row, the first word being its label. A place whose name (or
 * `kind`) is one of these has it forbidden, and a giveaway of the model's that
 * is one of these gets the whole row.
 *
 * Wide landscapes («جزيرة», «بحيرة», «وادي») are left out on purpose: they
 * narrow nothing down, and something must be left to say.
 */
const WORD_FAMILIES: readonly (readonly string[])[] = [
  'برج، أبراج، برجين، برجان، برجا، بروج، ناطحة، ناطحات، tower، towers، skyscraper',
  'قلعة، قلاع، قلعتين، حصن، حصون، castle، castles، citadel، fortress',
  'قصر، قصور، قصرين، palace، palaces',
  'معبد، معابد، معبدين، temple، temples',
  'مسجد، مساجد، جامع، جوامع، mosque، mosques',
  'كنيسة، كنائس، كنايس، كاتدرائية، church، churches، cathedral، basilica',
  'منارة، منارات، مناير، مئذنة، مأذنة، مآذن، minaret، minarets',
  'جبل، جبال، جبلين، mountain، mountains',
  'نافورة، نوافير، نافورات، fountain، fountains',
  'ساحة، ساحات، ساحتين، ميدان، ميادين، square، plaza',
  'سوق، أسواق، سوقين، بازار، market، markets، souq، souk، bazaar',
  'جسر، جسور، جسرين، كوبري، كباري، bridge، bridges',
  'بوابة، بوابات، باب، أبواب، بيبان، gate، gates',
  'صخرة، صخرتين، صخور، صخر، rock، rocks',
  'فندق، فنادق، hotel، hotels',
  'ساعة، clock',
  'مدرج، مدرجات، مسرح، ملعب، ملاعب، stadium، arena، amphitheatre',
  'تمثال، تماثيل، تمثالين، statue، statues',
  'ورد، وردة، ورود، زهرة، زهور، أزهار، توليب، flower، flowers، tulip، tulips',
  'كرة، كرات، كرتين، كورة، كور، كورات، ball، balls، sphere، spheres',
  'خزان، خزانات، خزانين، tank، tanks',
].map((row) => row.split('، '));

/** The country beside its people, as they are said and written. */
const COUNTRY_WORDS: Readonly<Record<string, string>> = {
  ARE: 'إماراتي، إماراتية، إماراتيين، UAE، Emirates، Emirati',
  EGY: 'مصري، مصرية، مصريين، مصاروة، Egypt، Egyptian',
  JOR: 'أردني، أردنية، أردنيين، Jordan، Jordanian',
  SAU: 'سعودي، سعوديين، سعوديات، Saudi، Saudi Arabia، KSA',
  KWT: 'كويتي، كويتية، كويتيين، Kuwait، Kuwaiti',
  QAT: 'قطري، قطرية، قطريين، Qatar، Qatari',
  LBN: 'لبناني، لبنانية، لبنانيين، Lebanon، Lebanese',
  SYR: 'سورية، سوري، سوريين، Syria، Syrian',
  OMN: 'عماني، عمانية، عمانيين، Oman، Omani',
  MAR: 'مغربي، مغربية، مغاربة، مغربيات، Morocco، Moroccan',
  TUN: 'تونسي، تونسية، تونسيين، توانسة، Tunisia، Tunisian',
  IRQ: 'عراقي، عراقية، عراقيين، Iraq، Iraqi',
  YEM: 'يمني، يمنية، يمنيين، Yemen، Yemeni',
  JPN: 'ياباني، يابانية، يابانيين، Japan، Japanese',
  KOR: 'كوريا، كوري، كورية، كوريين، Korea، South Korea، Korean',
  CHN: 'صيني، صينية، صينيين، China، Chinese',
  VNM: 'فيتنامي، فيتنامية، فيتناميين، Vietnam، Vietnamese',
  KHM: 'كمبودي، كمبودية، كمبوديين، Cambodia، Cambodian',
  THA: 'تايلاند، تايلندي، تايلاندي، تايلندية، تايلنديين، Thailand، Thai',
  MYS: 'ماليزي، ماليزية، ماليزيين، Malaysia، Malaysian',
  SGP: 'سنغافوري، سنغافورية، سنغافوريين، Singapore، Singaporean',
  IDN: 'إندونيسي، إندونيسية، إندونيسيين، Indonesia، Indonesian',
  PHL: 'فلبيني، فلبينية، فلبينيين، Philippines، Filipino',
  GBR: 'بريطاني، بريطانية، بريطانيين، إنجلترا، إنجليزي، إنجليزية، إنجليز، اسكتلندا، اسكتلندي، Britain، British، UK، United Kingdom، England، English، Scotland، Scottish',
  FRA: 'فرنسي، فرنسية، فرنسيين، France، French',
  ITA: 'إيطالي، إيطالية، إيطاليين، طليان، Italy، Italian',
  ESP: 'إسباني، إسبانية، إسبان، إسبانيين، Spain، Spanish',
  DEU: 'ألماني، ألمانية، ألمان، ألمانيين، Germany، German',
  CHE: 'سويسري، سويسرية، سويسريين، Switzerland، Swiss',
  AUT: 'نمساوي، نمساوية، نمساويين، Austria، Austrian',
  NLD: 'هولندي، هولندية، هولنديين، Netherlands، Holland، Dutch',
  GRC: 'يوناني، يونانية، يونانيين، إغريق، إغريقي، Greece، Greek',
  NOR: 'نرويجي، نرويجية، نرويجيين، Norway، Norwegian',
};

/** The whole row a word belongs to, or null. */
export function wordFamilyOf(word: string): ForbiddenWord | null {
  const key = normalizeAnswer(word);
  const row = WORD_FAMILIES.find((family) =>
    family.some((form) => normalizeAnswer(form) === key),
  );
  return row ? { label: row[0], forms: [...row] } : null;
}

/** What sort of thing the place is, when naming that gives it away. */
export const placeKindOf = (place: {
  nameAr: string;
  kind?: string;
}): ForbiddenWord | null =>
  wordFamilyOf(place.kind ?? place.nameAr.trim().split(/[\s،]+/u)[0]);

export const countryWordsOf = (iso3: string): string[] =>
  COUNTRY_WORDS[iso3]?.split('، ') ?? [];

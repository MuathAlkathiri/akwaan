import { matchSpokenAnswer } from './spoken-answer-matching.util';

/**
 * English names and names of several words, as a recogniser listening in Arabic
 * writes them (owner, 2026-12-27: these were said right and refused).
 *
 * Each row: what was heard, the item's accepted answers, and the other answers
 * of its pool.
 */
type Row = [heard: string, accepted: string[], pool?: string[]];
const wins = ([heard, accepted, pool = []]: Row) =>
  matchSpokenAnswer([heard], accepted, { otherAnswers: pool }) !== undefined;

const SONGS = ['Hotel California', 'Shape of You', 'Someone Like You'];
const FOOD = ['كبسة', 'سوشي', 'بيتزا مارغريتا', 'رول التنين'];
const ANIMALS = ['ثعلب الصحراء', 'السلحفاة الخضراء', 'نجم البحر'];

const RIGHT: Row[] = [
  // ق is both G and K, and ذ and ث are both th.
  ['باد قاي', ['bad guy'], SONGS],
  ['باد جاي', ['bad guy'], SONGS],
  ['توقذر', ['together'], SONGS],
  ['توجيذر', ['together'], SONGS],
  ['توقيثر', ['together'], SONGS],
  ['قوقل', ['Google']],
  ['بيرقر كنق', ['Burger King'], ['Subway']],
  ['قودزيلا', ['Godzilla']],
  ['ثور راقناروك', ['Thor Ragnarok']],
  ['اسباكتي بلونيز', ['سباغيتي بولونيز'], FOOD],
  // A leading "the", and an S said as a Z at the end.
  ['ذا بيتلز', ['The Beatles']],
  ['البيتلز', ['The Beatles']],
  ['بيتلز', ['The Beatles']],
  ['بيتلز', ['ذا بيتلز']],
  ['سمبسونز', ['The Simpsons']],
  // Two consonants, and nothing else was said.
  ['صب واي', ['Subway'], ['Burger King']],
  ['صبواي', ['Subway'], ['Burger King']],
  ['هذا صب واي', ['Subway'], ['Burger King']],
  // The words the other way round.
  ['كاليفورنيا رول', ['رول كاليفورنيا'], FOOD],
  ['مارغريتا بيتزا', ['بيتزا مارغريتا'], ['سوشي']],
  // One word that is only this name's.
  ['ميركوري', ['فريدي ميركوري'], ['مايكل جاكسون']],
  ['ميركوري', ['Freddie Mercury'], ['Michael Jackson']],
  ['كاليفورنيا', ['Hotel California'], ['Shape of You']],
  ['اممم كاليفورنيا', ['Hotel California'], ['Shape of You']],
  ['سباقيتي', ['سباغيتي بولونيز'], FOOD],
  ['بولونيز', ['سباغيتي بولونيز', 'Spaghetti Bolognese'], FOOD],
  ['الرويشد', ['عبدالله الرويشد', 'Abdullah Al Ruwaished'], ['نوال']],
];

const WRONG: Row[] = [
  // The owner's own examples.
  ['ريال', ['ريال مدريد', 'Real Madrid'], ['برشلونة']],
  ['عبدالله', ['عبدالله الرويشد', 'Abdullah Al Ruwaished'], ['نوال']],
  ['عبد الله', ['عبدالله الرويشد', 'Abdullah Al Ruwaished'], ['نوال']],
  ['البحر', ['ثعلب البحر'], ANIMALS],
  ['القرن', ['وحيد القرن'], ANIMALS],
  ['نادي', ['نادي الهلال'], ['النصر']],
  // A city, a country or a club word is not the club.
  ['مدريد', ['ريال مدريد', 'Real Madrid'], ['برشلونة']],
  ['مانشستر', ['مانشستر يونايتد', 'Manchester United'], ['ليفربول']],
  ['يونايتد', ['مانشستر يونايتد', 'Manchester United'], ['ليفربول']],
  ['ميلان', ['انتر ميلان', 'Inter Milan'], ['يوفنتوس']],
  ['كوريا', ['كوريا الشمالية'], ['اليابان']],
  ['امريكا', ['كابتن امريكا', 'Captain America'], ['ثور']],
  // What kind of thing it is, not which one.
  ['سلحفاة', ['السلحفاة الخضراء', 'Green Sea Turtle'], ['نجم البحر']],
  ['الخضراء', ['السلحفاة الخضراء'], ['نجم البحر']],
  ['دولفين', ['دولفين ريسو', "Risso's Dolphin"], []],
  ['بيتزا', ['بيتزا مارغريتا', 'Pizza Margherita'], ['سوشي']],
  ['شاورما', ['شاورما دجاج', 'Chicken Shawarma'], ['سوشي']],
  ['كابتن', ['Captain America'], []],
  ['هوتيل', ['Hotel California'], []],
  // A first name many people carry.
  ['روبرتو', ['روبرتو كارلوس', 'Roberto Carlos'], ['زيدان']],
  ['ليوناردو', ['ليوناردو دي كابريو', 'Leonardo DiCaprio'], []],
  ['مايكل', ['مايكل جاكسون', 'Michael Jackson'], []],
  // The word is in another answer of the pool too.
  ['ميركوري', ['فريدي ميركوري'], ['ميركوري']],
  ['كاليفورنيا', ['Hotel California'], ['رول كاليفورنيا']],
  ['كاليفورنيا', ['Hotel California'], ['California Love']],
  ['جاكسون', ['مايكل جاكسون'], ['صامويل جاكسون']],
  // A number is part of the name.
  ['ريزدنت ايفل', ['Resident Evil 4']],
  ['ريزدنت', ['Resident Evil 4']],
  ['واحد اثنين', ['2-1']],
  ['بلايستيشن', ['PlayStation 2']],
  ['قراند', ['GTA III', 'Grand Theft Auto III']],
  // Near a word of the name, but another name.
  ['ديفين', ['Lamar Davis', 'لامار ديفيس'], []],
  ['تورينو', ['Massimo Torini', 'ماسيمو توريني'], ['Toreno', 'تورينو']],
  ['Manal', ['Eida Al Menhali', 'عيضة المنهالي'], []],
  ['سيف نبيل', ['Nabil Shuail', 'نبيل شعيل'], []],
  ['كينج رو', ['غينجي', 'Genji'], []],
  ['ستيف هاينز', ['فينيس شوت', 'Finesse Shot'], []],
  // The English answer only describes the Arabic one.
  ['mortar', ['مهباش', 'Coffee mortar'], []],
  ['serving', ['صينية', 'Serving tray'], []],
  // Said whole, it is another answer of the pool, however near it sounds.
  [
    'Liberty City Stories',
    ['Vice City Stories', 'فايس سيتي ستوريز'],
    ['Liberty City Stories'],
  ],
  // An ordinary Arabic word out of a title.
  ['قالوا', ['قالوا ترى'], []],
  ['بالدنيا', ['أكثر شخص بالدنيا'], []],
  ['يناديني', ['صوتك يناديني'], []],
  ['الثواني', ['أعد الثواني'], []],
  ['الصواريخ', ['مسدس الصواريخ', 'Rocket Pistol'], []],
  ['الكيميائي', ['قاذف اللهب الكيميائي', 'Chemical Flamethrower'], []],
  // Half of a pair, an adjective, a place or a kind.
  ['تميس', ['فول وتميس', 'Foul and tamees'], []],
  ['يونانية', ['سلطة يونانية', 'Greek salad'], []],
  ['رمضان', ['فانوس رمضان', 'Ramadan lantern'], []],
  ['اوروبا', ['دوري أبطال أوروبا', 'Champions League'], []],
  ['داون تاون', ['Downtown Los Santos', 'داونتاون لوس سانتوس'], []],
  ['قراند 3', ['Grand Theft Auto Advance', 'قراند ادفانس'], []],
  ['ديفيد', ['ديفيد بيكهام', 'David Beckham'], []],
  // One word inside a sentence about something else.
  ['ابي اروح كاليفورنيا بكره', ['Hotel California'], []],
  // The same words the other way round, when that is another answer.
  ['احمد محمد', ['محمد احمد'], []],
  ['نور علي', ['علي نور'], ['نور علي']],
  // Near sounds that are another name.
  ['باد بوي', ['bad guy'], []],
  ['سوبيا', ['Subway'], []],
  ['صوب', ['Subway'], []],
  ['ساب', ['Subway'], []],
  ['بيتزا', ['The Beatles'], []],
  ['بوتيل', ['The Beatles'], []],
  ['كاكا', ['Google'], []],
  ['لوفي', ['Luffy'], []],
];

describe('names said in English, or in several words', () => {
  it.each(RIGHT)('takes «%s» for %j', (...row) => {
    expect(wins(row)).toBe(true);
  });

  it.each(WRONG)('refuses «%s» for %j', (...row) => {
    expect(wins(row)).toBe(false);
  });

  it('never takes one word for a country or a currency', () => {
    expect(
      matchSpokenAnswer(['بابوا'], ['بابوا غينيا الجديدة'], {
        rivalNames: ['غينيا', 'غينيا بيساو'],
      }),
    ).toBeUndefined();
  });
});

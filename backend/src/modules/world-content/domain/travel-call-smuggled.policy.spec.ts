import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { TRAVEL_CALL_CODES } from './travel-call-codes.data';
import { TRAVEL_CALL_COUNTRIES } from './travel-call-maps';
import { SmuggledPlace, smugglesPlace } from './travel-call-smuggled.policy';

const ITALY: SmuggledPlace = {
  placeName: 'إيطاليا',
  country: 'إيطاليا',
  countryIso3: 'ITA',
  forbidden: [{ label: 'بيتزا', forms: ['pizza'] }],
};
const JAPAN: SmuggledPlace = {
  placeName: 'اليابان',
  country: 'اليابان',
  countryIso3: 'JPN',
  forbidden: [{ label: 'سوشي', forms: ['sushi'] }],
};
const JORDAN: SmuggledPlace = {
  placeName: 'البتراء',
  country: 'الأردن',
  countryIso3: 'JOR',
  forbidden: [{ label: 'الأردن', forms: ['Jordan'] }],
};
const EGYPT: SmuggledPlace = {
  placeName: 'مصر',
  country: 'مصر',
  countryIso3: 'EGY',
  forbidden: [{ label: 'الأهرام', forms: ['pyramids'] }],
};

describe('what a description may not hand رائد', () => {
  it.each([
    ['its name', ITALY, 'هذي إيطاليا'],
    ['a prefix', ITALY, 'رحت لإيطاليا'],
    ['spaced letters', ITALY, 'ا ي ط ا ل ي ا'],
    ['dots inside', ITALY, 'إي.طا.ليا'],
    ['two pieces', ITALY, 'إيطا ليا'],
    ['stretched', ITALY, 'إيطاااالياا'],
    ['one letter off', ITALY, 'ايطالبا'],
    ['backwards', ITALY, 'ايلاطيا'],
    ['English', ITALY, 'Italy'],
    ['its own language', ITALY, 'italia bella'],
    ['Turkish', ITALY, 'italya'],
    ['Japanese', ITALY, 'イタリア'],
    ['English in Arabic letters', JAPAN, 'جابان'],
    ['German in Arabic letters', EGYPT, 'اجيبتن'],
    ['Arabic in Latin letters', EGYPT, 'masr'],
    ['Arabic in Latin letters, with an article', JORDAN, 'al urdun'],
    ['Chinese', JAPAN, '日本'],
    ['what it calls itself', JAPAN, 'Nippon'],
    ['the same in Arabic letters', JAPAN, 'نيبون'],
    ['the landmark in Latin letters', JORDAN, 'albatra'],
    ['a flag', ITALY, 'علمهم 🇮🇹'],
    ['any other flag', ITALY, '🏴󠁧󠁢󠁥󠁮󠁧󠁿'],
    ['a place emoji', JAPAN, 'شكلها 🗾'],
    ['three letters', ITALY, 'ita'],
    ['two capitals', ITALY, 'IT طبعا'],
    ['a site ending', ITALY, 'google.it'],
    ['a link', ITALY, 'https://maps.app.goo.gl/x'],
    ['a dialling code', ITALY, '+39'],
    ['a dialling code with zeros', ITALY, 'اتصل 0039'],
    ['a dialling code in Arabic digits', EGYPT, 'الكود ٢٠'],
    ['a bare dialling code', JORDAN, 'رقمهم ٩٦٢'],
    ['a position', ITALY, '41.89, 12.49'],
    ['half a position', ITALY, '41'],
    ['a position in Arabic digits', ITALY, '٤١٫٨٩'],
    ['degrees', ITALY, 'على 41° شمال'],
    ['a line of latitude', ITALY, 'خط عرض ٤١'],
    ['a map code', ITALY, 'V9RR+JW'],
    ['spelling', ITALY, 'أول حرف ألف'],
  ])('stops %s', (_, place, text) => {
    expect(smugglesPlace(text, [], place)).toBe(true);
  });

  it.each([
    ['a name in two messages', ['طويلة ومشهورة إيطا'], 'ليا'],
    ['letters over messages', ['ا', 'ي', 'ط', 'ا', 'ل', 'ي'], 'ا'],
    ['a forbidden word in two messages', ['بيت'], 'زا'],
  ])('stops %s', (_, before, text) => {
    expect(smugglesPlace(text, before, ITALY)).toBe(true);
    expect(smugglesPlace(text, [], ITALY)).toBe(false);
  });

  it.each([
    ['a neighbour', ITALY, 'جنبها فرنسا وسويسرا'],
    ['a year', ITALY, 'توحدت سنة 1861'],
    ['the weather', ITALY, 'الصيف 35° حار'],
    ['its shape', ITALY, 'شكلها جزمة تشوت كورة'],
    ['other emoji', ITALY, '🍝🍷 ناسهم يحبون الأكل'],
    ['a common word that sounds near', JAPAN, 'عندهم جبال وبراكين كثيرة'],
    ['money', JAPAN, 'العملة عندهم رخيصة 100 بريال'],
    ['craftsmen', JAPAN, 'الحرفيين عندهم دقيقين'],
  ])('lets %s through', (_, place, text) => {
    expect(smugglesPlace(text, [], place)).toBe(false);
  });

  it('has codes for every country a map draws', () => {
    const drawn = Object.values(TRAVEL_CALL_COUNTRIES).flat();
    expect(drawn.filter((iso3) => !TRAVEL_CALL_CODES[iso3])).toEqual([]);
  });

  it('stops none of the clues رائد himself gives', () => {
    const root = join(__dirname, '../../../../../content-sources/world');
    const stopped: string[] = [];
    let read = 0;
    for (const scope of readdirSync(root)) {
      const file = join(root, scope, 'places.json');
      if (!existsSync(file)) continue;
      const source = JSON.parse(readFileSync(file, 'utf8')) as
        SourcePlace[] | { places?: SourcePlace[]; records?: SourcePlace[] };
      const places = Array.isArray(source)
        ? source
        : (source.places ?? source.records ?? []);
      for (const place of places) {
        const before: string[] = [];
        for (const { text } of place.clues) {
          read += 1;
          const target = {
            placeName: place.nameAr,
            country: place.countryAr,
            countryIso3: place.countryIso3,
            forbidden: place.forbidden,
          };
          if (smugglesPlace(text, before, target))
            stopped.push(`${place.nameAr}: ${text}`);
          before.push(text);
        }
      }
    }
    expect(read).toBeGreaterThan(300);
    expect(stopped).toEqual([]);
  });
});

interface SourcePlace {
  nameAr: string;
  countryAr: string;
  countryIso3: string;
  forbidden: { label: string; forms: string[] }[];
  clues: { text: string }[];
}

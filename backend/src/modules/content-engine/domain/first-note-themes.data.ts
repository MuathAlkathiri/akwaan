import type { FirstNoteThemeRegistry } from './first-note-themes';

/**
 * من أول نغمة theme lists, per Scope. Filled from the Data role's verified
 * list (2026-12-11, `ai/workbench/artifacts/spacetoon-2026-12-11/`); adding
 * a theme is a change to this file only. `validateFirstNoteThemeRegistry`
 * runs over it in the spec.
 *
 * «سبيستون»: the owner's list (S057–S086) minus the three channel songs
 * («يا طيبة», «أنا وأخي», «أنا وأختي», owner Gate 1) and «لا تبكي يا صغيري»,
 * a song of أبطال الديجيتال's third part rather than a cartoon (its answer
 * would be another theme's).
 *
 * Voices: only القناص and أنستازيا have two independent sources for the
 * singer (رشا رزق). Every other theme's voice is disputed or credited only
 * as "works" (composer or singer unknown) and stays out; its clue is the
 * genre. Years are kept only where the sources agree, and never shown.
 * Fame is the Data role's proposal, pending the owner.
 */

const AR_LIST = 'https://ar.wikipedia.org/wiki/قائمة_برامج_قناة_سبيستون';
const RASHA_RIZK_SOURCES = {
  aljazeera:
    'https://www.aljazeera.net/arts/2017/7/16/%D8%A8%D9%8A%D9%86-%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B5-%D9%88-%D8%A8%D9%88%D9%83%D9%8A%D9%85%D9%88%D9%86-%D9%85%D8%A7%D8%B0%D8%A7-%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%86',
};

export const FIRST_NOTE_THEME_REGISTRY: FirstNoteThemeRegistry = {
  spacetoon: {
    searchSuffixAr: 'سبيستون',
    themes: [
      // ICON
      {
        key: 'hunter-x-hunter',
        titleAr: 'القناص',
        alternates: ['هنتر', 'هانتر', 'هنتر × هنتر'],
        originalTitle: 'Hunter x Hunter',
        fame: 'icon',
        genreAr: 'كرتون أكشن',
        performer: {
          nameAr: 'رشا رزق',
          sources: [
            RASHA_RIZK_SOURCES.aljazeera,
            'https://ar.wikipedia.org/wiki/رشا_رزق',
          ],
        },
        originalYear: { year: 1999, source: AR_LIST },
        version: 'the 1999 series theme, not the later re-recording',
      },
      {
        key: 'romeo-blue-sky',
        titleAr: 'عهد الأصدقاء',
        alternates: ['روميو'],
        originalTitle: "Romeo's Blue Skies",
        fame: 'icon',
        genreAr: 'قصص إنسانية',
      },
      {
        key: 'dragon-ball',
        titleAr: 'دراغون بول',
        alternates: [
          'دراجون بول',
          'دراقون بول',
          'دراغون بول زد',
          'دراجون بول زد',
        ],
        originalTitle: 'Dragon Ball',
        fame: 'icon',
        genreAr: 'كرتون أكشن',
        originalYear: {
          year: 1986,
          source: 'https://en.wikipedia.org/wiki/Dragon_Ball_(TV_series)',
        },
        version:
          'the first Spacetoon-aired theme; Dragon Ball and Dragon Ball Z had different Arabic themes',
      },
      {
        key: 'detective-conan',
        titleAr: 'المحقق كونان',
        alternates: ['كونان', 'ديتكتيف كونان'],
        originalTitle: 'Detective Conan',
        fame: 'icon',
        genreAr: 'مطاردات وجريمة',
        originalYear: { year: 1996, source: AR_LIST },
        version: 'the theme of seasons 1–4, not the later rock version',
      },
      {
        key: 'digimon-adventure',
        titleAr: 'أبطال الديجيتال',
        alternates: ['ابطال الديجتال', 'ديجيمون'],
        originalTitle: 'Digimon Adventure',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1999, source: AR_LIST },
        version: 'part 1; parts 2–4 have other themes',
      },
      {
        key: 'remi',
        titleAr: 'دروب ريمي',
        alternates: ['ريمي'],
        originalTitle: 'Remi, Nobody’s Girl',
        fame: 'icon',
        genreAr: 'قصص إنسانية',
        originalYear: {
          year: 1996,
          source: 'https://ar.wikipedia.org/wiki/دروب_ريمي',
        },
        version: 'the opening theme, not the ending song «أمي»',
      },
      {
        key: 'lets-and-go',
        titleAr: 'سابق ولاحق',
        originalTitle: "Let's & Go",
        fame: 'icon',
        genreAr: 'كرتون رياضة',
        version: 'the first series, not «Max»',
      },
      {
        key: 'batman-tas',
        titleAr: 'باتمان',
        alternates: ['بات مان'],
        originalTitle: 'Batman: The Animated Series',
        fame: 'icon',
        genreAr: 'مطاردات وجريمة',
        originalYear: {
          year: 1992,
          source: 'https://en.wikipedia.org/wiki/Batman:_The_Animated_Series',
        },
      },
      {
        key: 'captain-majid',
        titleAr: 'الكابتن ماجد',
        alternates: ['كابتن ماجد', 'ماجد', 'كابتن تسوباسا'],
        originalTitle: 'Captain Tsubasa',
        fame: 'icon',
        genreAr: 'كرتون رياضة',
        version:
          'the first part Spacetoon aired; the parts have different themes',
      },
      {
        key: 'sinbad',
        titleAr: 'سندباد',
        originalTitle: 'Arabian Nights: Sinbad’s Adventures',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: {
          year: 1975,
          source:
            'https://en.wikipedia.org/wiki/Arabian_Nights:_Sinbad%27s_Adventures',
        },
        version: 'the Venus Centre dub of the 1975 series',
      },
      {
        key: 'mowgli',
        titleAr: 'ماوكلي',
        alternates: ['ماوغلي', 'ماوكلي فتى الأدغال'],
        originalTitle: 'The Jungle Book: Mowgli',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: {
          year: 1989,
          source: 'https://ar.wikipedia.org/wiki/ماوكلي_فتى_الأدغال',
        },
      },
      {
        key: 'slam-dunk',
        titleAr: 'سلام دانك',
        alternates: ['سلام دنك', 'سلامدانك'],
        originalTitle: 'Slam Dunk',
        fame: 'icon',
        genreAr: 'كرتون رياضة',
        originalYear: { year: 1993, source: AR_LIST },
      },
      {
        key: 'beyblade',
        titleAr: 'بي بليد',
        alternates: ['بيبليد', 'بايبليد', 'بي بلايد'],
        originalTitle: 'Beyblade',
        fame: 'icon',
        genreAr: 'كرتون رياضة',
        originalYear: { year: 2001, source: AR_LIST },
        version: 'the first season (2001)',
      },
      // KNOWN
      {
        key: 'thunder-hazeem',
        titleAr: 'هزيم الرعد',
        alternates: ['هزيم'],
        originalTitle: "Ginga Sengoku Gun'yuuden Rai",
        fame: 'known',
        genreAr: 'كرتون أكشن',
        originalYear: {
          year: 1994,
          source: 'https://ar.wikipedia.org/wiki/هزيم_الرعد',
        },
      },
      {
        key: 'anastasia',
        titleAr: 'أنستازيا',
        alternates: ['انستازيا', 'إنستازيا'],
        originalTitle: 'Anastasia',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        performer: {
          nameAr: 'رشا رزق',
          sources: [
            RASHA_RIZK_SOURCES.aljazeera,
            'https://ar.wikipedia.org/wiki/سبيستون',
          ],
        },
        originalYear: {
          year: 1997,
          source: 'https://en.wikipedia.org/wiki/Anastasia_(1997_film)',
        },
        version: 'the Arabic song of the 1997 film as Spacetoon aired it',
      },
      {
        key: 'secret-garden',
        titleAr: 'الحديقة السرية',
        originalTitle: 'The Secret Garden',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1991, source: AR_LIST },
      },
      {
        key: 'monster-rancher',
        titleAr: 'أدغال الديجيتال',
        alternates: ['ادغال الديجيتال'],
        originalTitle: 'Monster Rancher',
        fame: 'known',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1999, source: AR_LIST },
      },
      {
        key: 'blazing-teens',
        titleAr: 'بليزين تينز',
        alternates: [
          'بلازينج تينز',
          'بلازينغ تينز',
          'بليزينج تينز',
          'بليزن تينز',
        ],
        originalTitle: 'Blazing Teens',
        fame: 'known',
        genreAr: 'كرتون أكشن',
        originalYear: {
          year: 2006,
          source: 'https://en.wikipedia.org/wiki/Blazing_Teens',
        },
        version: 'season 1',
      },
      {
        key: 'police-academy',
        titleAr: 'أكاديمية الشرطة',
        alternates: ['اكاديمية الشرطة'],
        originalTitle: 'Police Academy',
        fame: 'known',
        genreAr: 'مطاردات وجريمة',
        originalYear: {
          year: 1988,
          source: 'https://en.wikipedia.org/wiki/Police_Academy_(TV_series)',
        },
      },
      {
        key: 'tiger-mask',
        titleAr: 'النمر المقنع',
        alternates: ['تايجر ماسك'],
        originalTitle: 'Tiger Mask',
        fame: 'known',
        genreAr: 'كرتون أكشن',
        version: 'the series Spacetoon aired (which Tiger Mask is unconfirmed)',
      },
      {
        key: 'sangokushi',
        titleAr: 'صقور الأرض',
        alternates: ['صقور الارض'],
        originalTitle: 'Sangokushi',
        fame: 'known',
        genreAr: 'كرتون أكشن',
        originalYear: {
          year: 1991,
          source: 'https://ar.wikipedia.org/wiki/صقور_الأرض',
        },
      },
      {
        key: 'gundam-wing',
        titleAr: 'أجنحة كاندام',
        alternates: ['كاندام', 'جاندام', 'أجنحة غاندام'],
        originalTitle: 'Gundam Wing',
        fame: 'known',
        genreAr: 'كرتون أكشن',
        originalYear: {
          year: 1995,
          source: 'https://ar.wikipedia.org/wiki/أجنحة_كاندام',
        },
      },
      {
        key: 'dai-quest',
        titleAr: 'داي الشجاع',
        alternates: ['داي'],
        originalTitle: 'Dragon Quest: The Adventure of Dai',
        fame: 'known',
        genreAr: 'كرتون أكشن',
        originalYear: {
          year: 1991,
          source: 'https://ar.wikipedia.org/wiki/داي_الشجاع',
        },
        version: 'the 1991 series, not the 2020 remake',
      },
      {
        key: 'babar',
        titleAr: 'بابار',
        alternates: ['بابار الفيل'],
        originalTitle: 'Babar',
        fame: 'known',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1989, source: AR_LIST },
        version: 'the 1989 series, not «بابار ومغامرات بادو»',
      },
      {
        key: 'trapp-family',
        titleAr: 'لحن الحياة',
        alternates: ['لحن الحياه'],
        originalTitle: 'The Trapp Family Story',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1991, source: AR_LIST },
      },
      {
        key: 'tiko-seven-seas',
        titleAr: 'أسرار المحيط',
        alternates: ['اسرار المحيط', 'تيكو'],
        originalTitle: 'Tico of the Seven Seas',
        fame: 'known',
        genreAr: 'كرتون مغامرات',
        originalYear: {
          year: 1994,
          source: 'https://ar.wikipedia.org/wiki/أسرار_المحيط',
        },
      },
    ],
  },
};

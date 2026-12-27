import type { FirstNoteThemeRegistry } from './first-note-themes';

/**
 * من أول نغمة theme lists, per Scope. Filled from the Data role's verified
 * list (2026-12-11, `ai/workbench/artifacts/spacetoon-2026-12-11/`); adding
 * a theme is a change to this file only. `validateFirstNoteThemeRegistry`
 * runs over it in the spec.
 *
 * «سبيستون»: the owner's list (S057–S086) minus «لا تبكي يا صغيري», a song of
 * أبطال الديجيتال's third part rather than a cartoon (its answer would be
 * another theme's), and the 24 themes and 13 channel songs added on
 * 2026-12-27. A channel song («يا طيبة») is asked by its own name, never as a
 * cartoon (`kind: 'channel-song'`). Each added entry names an upload of the
 * original Arabic recording; the reviewer still hears and picks it.
 *
 * Voices: القناص and أنستازيا (رشا رزق), جزيرة الكنز and جرندايزر (سامي كلارك)
 * have two independent sources for the singer. Every other theme's voice is disputed or credited only
 * as "works" (composer or singer unknown) and stays out; its clue is the
 * genre. Years are kept only where the sources agree, and never shown.
 * Fame is the Data role's proposal, pending the owner.
 */

const AR_LIST = 'https://ar.wikipedia.org/wiki/قائمة_برامج_قناة_سبيستون';
const RASHA_RIZK_SOURCES = {
  aljazeera:
    'https://www.aljazeera.net/arts/2017/7/16/%D8%A8%D9%8A%D9%86-%D8%A7%D9%84%D9%82%D9%86%D8%A7%D8%B5-%D9%88-%D8%A8%D9%88%D9%83%D9%8A%D9%85%D9%88%D9%86-%D9%85%D8%A7%D8%B0%D8%A7-%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%86',
};

const SAMI_CLARK_SOURCES = {
  'treasure-island': [
    'https://arabicshara.wixsite.com/shara/post/جزيرة-الكنز',
    'https://ar.wikipedia.org/wiki/%D8%AC%D8%B2%D9%8A%D8%B1%D8%A9_%D8%A7%D9%84%D9%83%D9%86%D8%B2_%28%D8%A3%D9%86%D9%85%D9%8A%29',
  ],
  grendizer: [
    'https://arabicshara.wixsite.com/shara/post/جراندايزر',
    'https://ar.wikipedia.org/wiki/%D8%AC%D8%B1%D9%8A%D9%86%D8%AF%D8%A7%D9%8A%D8%B2%D8%B1',
  ],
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
      // Themes added 2026-12-27 (owner: «شارات ناقصة»).
      {
        // YouTube ib47n3u7-NU (Lima issa), found and not yet listened to.
        key: 'future-boy-conan',
        titleAr: 'عدنان ولينا',
        alternates: ['عدنان', 'عدنان و لينا'],
        originalTitle: 'Future Boy Conan',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1978, source: AR_LIST },
        version: 'the old Arabic opening (86-87s), not the ending',
      },
      {
        // YouTube 3l0PBWCCjv8 (algeria forever), found and not yet listened to.
        key: 'little-princess-sara',
        titleAr: 'سالي',
        alternates: ['سالي الأميرة الصغيرة'],
        originalTitle: 'A Little Princess Sara',
        fame: 'icon',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1985, source: AR_LIST },
        version:
          'the 73s opening; not the 175s «enhanced» upload on Spacetoon Go (vdXCiJf566s)',
      },
      {
        // YouTube Np3a9SR2y-M (algeria forever), found and not yet listened to.
        key: 'hello-sandybell',
        titleAr: 'ساندي بل',
        alternates: ['ساندي بيل', 'ساندي'],
        originalTitle: 'Hello! Sandybell',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1981, source: AR_LIST },
        version: 'the opening, not the ending',
      },
      {
        // YouTube PsoY3Xa3Wz0 (Spacetoon), found and not yet listened to.
        key: 'hamtaro',
        titleAr: 'همتارو',
        originalTitle: 'Hamtaro',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 2000, source: AR_LIST },
        version:
          'the series opening (84-85s), not the film ending and not the Basma channel upload',
      },
      {
        // YouTube MCU3Bya2v9A (أغاني كارتون), found and not yet listened to.
        key: 'pokemon',
        titleAr: 'بوكيمون',
        alternates: ['البوكيمون'],
        originalTitle: 'Pokémon',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1997, source: AR_LIST },
        version:
          'the first Arabic opening, the short TV cut (about 61s), not the 200s full song or later seasons',
      },
      {
        // YouTube PnmIMtM9xjo (Spacetoon), found and not yet listened to.
        key: 'dodge-danpei',
        titleAr: 'الرمية الملتهبة',
        alternates: ['الرميه الملتهبه'],
        originalTitle: 'Honoo no Toukyuuji: Dodge Danpei',
        fame: 'icon',
        genreAr: 'كرتون رياضة',
        originalYear: { year: 1991, source: AR_LIST },
        version: 'the Spacetoon opening, not the dropped theme «سامي»',
      },
      {
        // YouTube _DEz0ng4m_c (QToon كيوتون), found and not yet listened to.
        key: 'treasure-island',
        titleAr: 'جزيرة الكنز',
        alternates: ['كنز الجزيرة'],
        originalTitle: 'Takarajima',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        performer: {
          nameAr: 'سامي كلارك',
          sources: SAMI_CLARK_SOURCES['treasure-island'],
        },
        originalYear: { year: 1978, source: AR_LIST },
        version: 'the old Arabic opening in its restored copy',
      },
      {
        // YouTube QX3V2jUbk5w (challengeryou1), found and not yet listened to.
        key: 'daddy-long-legs',
        titleAr: 'صاحب الظل الطويل',
        alternates: ['صاحب الظل', 'جودي آبوت', 'جودي'],
        originalTitle: 'My Daddy Long Legs',
        fame: 'icon',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1990, source: AR_LIST },
        version: 'the Arabic opening (about 87s)',
      },
      {
        // YouTube PCVXntb8WiE (Spacetoon), found and not yet listened to.
        key: 'one-piece',
        titleAr: 'ون بيس',
        alternates: ['وان بيس', 'ونبيس'],
        originalTitle: 'One Piece',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1999, source: AR_LIST },
        version:
          'the first Spacetoon opening (100s), not «أبحروا يا شباب» or the part 2 ending',
      },
      {
        // YouTube CguHely_d3o (SpacePower), found and not yet listened to.
        key: 'naruto',
        titleAr: 'ناروتو',
        originalTitle: 'Naruto',
        fame: 'icon',
        genreAr: 'كرتون أكشن',
        version: 'part 1 opening (47s)',
      },
      {
        // YouTube 7Xf9nKYyAM4 (Spacetoon), found and not yet listened to.
        key: 'chibi-maruko',
        titleAr: 'ماروكو الصغيرة',
        alternates: ['ماروكو'],
        originalTitle: 'Chibi Maruko-chan',
        fame: 'icon',
        genreAr: 'قصص إنسانية',
        version:
          'the official Spacetoon upload (105s); which part it belongs to is not stated',
      },
      {
        // YouTube laUzzxg-sIg (Spacetoon), found and not yet listened to.
        key: 'flone',
        titleAr: 'فلونة',
        alternates: ['مغامرات فلونة', 'فلونه'],
        originalTitle: 'Swiss Family Robinson: Flone of the Mysterious Island',
        fame: 'icon',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1981, source: AR_LIST },
        version:
          'the official Spacetoon upload (90s); a 77s fan cut also circulates',
      },
      {
        // YouTube oLk3S-NBWUs (Spacetoon), found and not yet listened to.
        key: 'nadia-blue-water',
        titleAr: 'الماسة الزرقاء',
        alternates: ['الماسه الزرقاء'],
        originalTitle: 'Nadia: The Secret of Blue Water',
        fame: 'known',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1990, source: AR_LIST },
        version: 'the original opening (89s), not the 2019 fan-made «new» ones',
      },
      {
        // YouTube S3ZuPbgiJac (Spacetoon), found and not yet listened to.
        key: 'blue-sand',
        titleAr: 'الطاقة الزرقاء',
        alternates: ['سر الرمل الأزرق'],
        originalTitle: 'Patapata Hikousen no Bouken (Le Secret du sable bleu)',
        fame: 'known',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 2002, source: AR_LIST },
        version: 'the Spacetoon opening',
      },
      {
        // YouTube 2QbKVD2DjTM (Spacetoon), found and not yet listened to.
        key: 'mary-bell',
        titleAr: 'مغامرات نغم',
        alternates: ['نغم'],
        originalTitle: 'Floral Magician Mary Bell',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1992, source: AR_LIST },
        version: 'the Arabic opening (111s), not the ending',
      },
      {
        // YouTube 4KIk8h9xNL8 (Spacetoon), found and not yet listened to.
        key: 'grendizer',
        titleAr: 'جرندايزر',
        alternates: ['غرندايزر', 'جريندايزر', 'قرندايزر'],
        originalTitle: 'UFO Robot Grendizer',
        fame: 'icon',
        genreAr: 'كرتون أكشن',
        performer: {
          nameAr: 'سامي كلارك',
          sources: SAMI_CLARK_SOURCES.grendizer,
        },
        version: "the upload on Spacetoon's channel (74s)",
      },
      {
        // YouTube S9xemtXziE8 (Spacetoon), found and not yet listened to.
        key: 'jos-boys',
        titleAr: 'جنى',
        alternates: ['نوار'],
        originalTitle: "Little Women II: Jo's Boys",
        fame: 'known',
        genreAr: 'قصص إنسانية',
        version:
          '«جنى» as Spacetoon aired it (85s), not the 133-140s «نوار» opening of the other dub',
      },
      {
        // YouTube WVB-NgP62Nk (Spacetoon), found and not yet listened to.
        key: 'tom-sawyer',
        titleAr: 'توم سوير',
        alternates: ['مغامرات توم سوير'],
        originalTitle: 'The Adventures of Tom Sawyer',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1980, source: AR_LIST },
        version: 'the official Spacetoon upload (91s)',
      },
      {
        // YouTube X1Hu_ms7BuE (Spacetoon), found and not yet listened to.
        key: 'eriko',
        titleAr: 'إيروكا',
        alternates: ['ايروكا'],
        originalTitle: 'Idol Densetsu Eriko',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 1989, source: AR_LIST },
        version: 'the opening (82s), not the in-episode songs',
      },
      {
        // YouTube _McjTc1Qp9s (Spacetoon), found and not yet listened to.
        key: 'emily',
        titleAr: 'إيميلي',
        alternates: ['ايميلي', 'ايملي'],
        originalTitle: 'Kaze no Shoujo Emily',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 2007, source: AR_LIST },
        version: 'the opening',
      },
      {
        // YouTube KhY_UZWyVMA (Spacetoon), found and not yet listened to.
        key: 'les-miserables-cosette',
        titleAr: 'البؤساء',
        alternates: ['كوزيت'],
        originalTitle: 'Les Misérables: Shoujo Cosette',
        fame: 'known',
        genreAr: 'قصص إنسانية',
        originalYear: { year: 2007, source: AR_LIST },
        version:
          'the opening of the 2007 anime (not «كنوز البؤساء» concert version)',
      },
      {
        // YouTube qQK-VtU8FiA (Spacetoon), found and not yet listened to.
        key: 'crush-gear',
        titleAr: 'كرش جير',
        alternates: ['كراش جير'],
        originalTitle: 'Crush Gear Turbo',
        fame: 'known',
        genreAr: 'كرتون رياضة',
        originalYear: { year: 2001, source: AR_LIST },
        version: 'the Spacetoon opening',
      },
      {
        // YouTube GKqvYQ59QDo (Spacetoon), found and not yet listened to.
        key: 'doraemon',
        titleAr: 'دورايمون',
        alternates: ['دوريمون', 'درايمون'],
        originalTitle: 'Doraemon',
        fame: 'icon',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 2005, source: AR_LIST },
        version: 'the Spacetoon «دورايمون» opening (90s), not the «عبقور» one',
      },
      {
        // YouTube ihXvzOR0NoI (Spacetoon), found and not yet listened to.
        key: 'pink-panther',
        titleAr: 'النمر الوردي',
        alternates: ['بينك بانثر', 'بينك بانتر'],
        originalTitle: 'The Pink Panther (1993)',
        fame: 'known',
        genreAr: 'كرتون مغامرات',
        originalYear: { year: 1993, source: AR_LIST },
        version:
          'the Venus Centre opening on Spacetoon (60s), not the Basma channel one',
      },
      // Songs of the channel (owner, 2026-12-27): the answer is the song's name.
      {
        // YouTube YoAU-tciuVs (Spacetoon), found and not yet listened to.
        key: 'ya-taiba',
        kind: 'channel-song',
        titleAr: 'يا طيبة',
        alternates: ['ياطيبة', 'يا طيبه', 'طيبة'],
        fame: 'icon',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube 2vEEa1IKV1M (Spacetoon), found and not yet listened to.
        key: 'man-yarif',
        kind: 'channel-song',
        titleAr: 'من يعرف كيف يكون',
        alternates: ['من يعرف', 'من يعرف كيف يكون ؟'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube 7t_Ht6v4GkQ (Spacetoon), found and not yet listened to.
        key: 'ana-wa-akhi',
        kind: 'channel-song',
        titleAr: 'أنا وأخي',
        alternates: ['انا واخي'],
        fame: 'icon',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube dB95J8Pa49c (Spacetoon), found and not yet listened to.
        key: 'ana-wa-ukhti',
        kind: 'channel-song',
        titleAr: 'أنا وأختي',
        alternates: ['انا واختي'],
        fame: 'icon',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube JX4fvH6GG2A (Spacetoon), found and not yet listened to.
        key: 'planet-action',
        kind: 'channel-song',
        titleAr: 'كوكب أكشن',
        alternates: ['أكشن', 'اكشن'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube cL8XUlMbQhE (Spacetoon), found and not yet listened to.
        key: 'planet-adventure',
        kind: 'channel-song',
        titleAr: 'كوكب مغامرات',
        alternates: ['مغامرات'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube 4SO1Nq2QSmo (Spacetoon), found and not yet listened to.
        key: 'planet-comedy',
        kind: 'channel-song',
        titleAr: 'كوكب كوميديا',
        alternates: ['كوميديا'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube qLIAfgfrT3s (Spacetoon), found and not yet listened to.
        key: 'planet-sport',
        kind: 'channel-song',
        titleAr: 'كوكب رياضة',
        alternates: ['رياضة', 'رياضه'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube rg7ln3q_NBE (Spacetoon), found and not yet listened to.
        key: 'planet-zumurruda',
        kind: 'channel-song',
        titleAr: 'كوكب زمردة',
        alternates: ['زمردة', 'زمرده'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube t4dPIuxNd_Y (Spacetoon), found and not yet listened to.
        key: 'planet-science',
        kind: 'channel-song',
        titleAr: 'كوكب علوم',
        alternates: ['علوم'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube D_VvcNBGy78 (Spacetoon), found and not yet listened to.
        key: 'planet-bonbon',
        kind: 'channel-song',
        titleAr: 'كوكب بون بون',
        alternates: ['بون بون', 'بونبون'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube _Y27AAE29rc (Spacetoon), found and not yet listened to.
        key: 'planet-abjad',
        kind: 'channel-song',
        titleAr: 'كوكب أبجد',
        alternates: ['أبجد', 'ابجد'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
      {
        // YouTube 3ZHBZVAeU3o (Spacetoon), found and not yet listened to.
        key: 'planet-history',
        kind: 'channel-song',
        titleAr: 'كوكب تاريخ',
        alternates: ['تاريخ'],
        fame: 'known',
        genreAr: 'أغنية من القناة',
      },
    ],
  },
};

import type { CoverSinger } from './song-covers';

/**
 * How a song got in (2026-12-31): the words of the cover were compared, on the
 * checker's own machine, with the words of the original singer's recording at
 * `source`, line by line, and had to agree far better than with other songs.
 * No words are kept. Left out: songs known by more than one famous singer,
 * medleys, second takes of one song, his own songs, and every song whose words
 * could not be matched. The clips were not listened to by a person.
 */

/** The start was chosen by a program that heard little voice over the music. */
const HEAR_THE_START = 'تأكد إن الغناء يبدأ من أول المقطع';

export const COVER_SINGERS: readonly CoverSinger[] = [
  {
    nameAr: 'عبدالله المانع',
    artistId: 1857603032,
    scopeKeys: ['saudi-music'],
    checkedOn: '2026-12-31',
    songs: [
      // رابح صقر
      {
        trackId: 1870717172,
        titleAr: 'أبرك الساعات',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=zroiCfDx1Xg',
        },
      },
      {
        trackId: 1870713206,
        titleAr: 'القلوب البيض',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة ألحان الموسيقار ناصر الصالح',
          url: 'https://www.youtube.com/watch?v=PzzzaFfwSBo',
        },
        startSeconds: 2.5,
      },
      {
        trackId: 1870715380,
        titleAr: 'أنا وحدي',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=UQ6OmAIlDQo',
        },
        startSeconds: 9.5,
      },
      {
        trackId: 1870715447,
        titleAr: 'أنت مؤلم',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة رابح صقر',
          url: 'https://www.youtube.com/watch?v=bsgWTI2hAKs',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1870712961,
        titleAr: 'تحب نفسك',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=hSNOz1lihns',
        },
      },
      {
        trackId: 1870712967,
        titleAr: 'تشكي وأنا أشكي',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة رابح صقر',
          url: 'https://www.youtube.com/watch?v=JIAv35Xxdww',
        },
        startSeconds: 1.5,
      },
      {
        trackId: 1870715971,
        titleAr: 'تصفحيني',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=-vdBw6nLDGw',
        },
        startSeconds: 1,
      },
      {
        trackId: 1870715392,
        titleAr: 'خلاص',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=DrHRd-ZZRpY',
        },
      },
      {
        trackId: 1870717278,
        titleAr: 'شفته البارح',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=9AglZuyv6bA',
        },
      },
      {
        trackId: 1870712894,
        titleAr: 'على كيفك',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=0wP8Dkim5sU',
        },
        startSeconds: 23,
        check: HEAR_THE_START,
      },
      {
        trackId: 1870712896,
        titleAr: 'عين الشمس',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة رابح صقر',
          url: 'https://www.youtube.com/watch?v=QXs_hPv7IDU',
        },
        startSeconds: 20.5,
      },
      {
        trackId: 1870713003,
        titleAr: 'غرام أطفال',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة رابح صقر',
          url: 'https://www.youtube.com/watch?v=GVezThwSfwc',
        },
        startSeconds: 1.5,
      },
      {
        trackId: 1870717622,
        titleAr: 'فاقد شعور',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=IJndh7to4L8',
        },
        startSeconds: 19,
      },
      {
        trackId: 1869207388,
        titleAr: 'كذا من ربي',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=vVQ0bTMN2Yw',
        },
        startSeconds: 20.5,
        check: HEAR_THE_START,
      },
      {
        trackId: 1869207397,
        titleAr: 'لا تصحي',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=gwdnD8K2cdw',
        },
        startSeconds: 5,
      },
      {
        trackId: 1869207399,
        titleAr: 'لا تمنن',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=uFnuIR1NMrw',
        },
        startSeconds: 1.5,
      },
      {
        trackId: 1870714144,
        titleAr: 'مساء الحب',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=-Wab3bTX1Ig',
        },
      },
      {
        trackId: 1870713201,
        titleAr: 'البشارة',
        original: 'رابح صقر',
        source: {
          name: 'يوتيوب، قناة رابح صقر',
          url: 'https://www.youtube.com/watch?v=wBwDsfWpDBU',
        },
        check: HEAR_THE_START,
      },
      // عبدالمجيد عبدالله
      {
        trackId: 1870717181,
        titleAr: 'أطيح واقف',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=FGbNPw5Xjv0',
        },
        startSeconds: 5,
        check: HEAR_THE_START,
      },
      {
        trackId: 1870715970,
        titleAr: 'أول حكايتنا',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=PPIDwhXrcI4',
        },
        startSeconds: 3.5,
      },
      {
        trackId: 1870713221,
        titleAr: 'المحبة في القلوب',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة نـغـم و طـرب NAGHM TARAB',
          url: 'https://www.youtube.com/watch?v=ryD71nrQxuc',
        },
        startSeconds: 4,
      },
      {
        trackId: 1870714915,
        titleAr: 'انتحل شخصيتك',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=CAem7pdTPGI',
        },
        startSeconds: 2.5,
      },
      {
        trackId: 1870715388,
        titleAr: 'تخيل',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=IjPne3gDQPM',
        },
        startSeconds: 2.5,
      },
      {
        trackId: 1870717896,
        titleAr: 'لا تعاتب',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=PzW08_ttKHc',
        },
      },
      {
        trackId: 1870715974,
        titleAr: 'لمحته',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=pHYriB_jJVQ',
        },
        startSeconds: 10,
      },
      {
        trackId: 1870716657,
        titleAr: 'ما بين بعينك',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=2Fx8-iHvyeo',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1871298357,
        titleAr: 'ما ريحوني',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'Apple Music، Abdul Majeed Abdullah',
          url: 'https://music.apple.com/sa/song/1792568268',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1869203386,
        titleAr: 'محتاج فرصة',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=zGDSo9gYS0s',
        },
        startSeconds: 4.5,
      },
      {
        trackId: 1870717903,
        titleAr: 'مع السلامة',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=2BU46dmIKl4',
        },
      },
      {
        trackId: 1870716670,
        titleAr: 'يا عديم الشوق',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة عبدالمجيد عبدالله',
          url: 'https://www.youtube.com/watch?v=_v6wkXZYNJk',
        },
        startSeconds: 2,
        check: HEAR_THE_START,
      },
      {
        trackId: 6789145523,
        titleAr: 'يا ما حاولت',
        original: 'عبدالمجيد عبدالله',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=iw7nILPSoTU',
        },
        check: HEAR_THE_START,
      },
      // راشد الماجد
      {
        trackId: 1870717191,
        titleAr: 'أغلى حبيبة',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=VlPvGVeVWzc',
        },
      },
      {
        trackId: 1870713203,
        titleAr: 'الحل الصعب',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Rashed AlMajid',
          url: 'https://www.youtube.com/watch?v=gHp9K2wYZ-k',
        },
        startSeconds: 15,
        check: HEAR_THE_START,
      },
      {
        trackId: 1870712990,
        titleAr: 'شيسوي',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Rashed AlMajid',
          url: 'https://www.youtube.com/watch?v=dg4ua5hbbRE',
        },
        startSeconds: 2,
      },
      {
        trackId: 1870717156,
        titleAr: 'صاحي لهم',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Rashed AlMajid',
          url: 'https://www.youtube.com/watch?v=V9iAadAhcaU',
        },
      },
      {
        trackId: 1870717634,
        titleAr: 'ما عاد في الأحلام',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Tunes Arabia',
          url: 'https://www.youtube.com/watch?v=zfcm9_gKZQs',
        },
        startSeconds: 3.5,
      },
      {
        trackId: 1870718066,
        titleAr: 'ولهان',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Rashed AlMajid',
          url: 'https://www.youtube.com/watch?v=01C6_7CfQx4',
        },
      },
      {
        trackId: 1870718067,
        titleAr: 'يا بعد هالدنيا',
        original: 'راشد الماجد',
        source: {
          name: 'يوتيوب، قناة Rashed AlMajid',
          url: 'https://www.youtube.com/watch?v=SkYw7_53BFU',
        },
        startSeconds: 7.5,
      },
      // نوال الكويتية
      {
        trackId: 1870712861,
        titleAr: 'إلا بزعل',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة نوال',
          url: 'https://www.youtube.com/watch?v=tNIDvjPpfNU',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1870715449,
        titleAr: 'بكره خير',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة نوال',
          url: 'https://www.youtube.com/watch?v=jqdBswCuqpQ',
        },
        startSeconds: 1.5,
      },
      {
        trackId: 1870715453,
        titleAr: 'تبغى الصدق',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=eemrSVzXLeU',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1870713075,
        titleAr: 'تفاصيل',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=wnl92N44fRk',
        },
        startSeconds: 3.5,
      },
      {
        trackId: 1870715972,
        titleAr: 'تكفون خلوه',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=oHqLU_DDj-s',
        },
      },
      {
        trackId: 1870714050,
        titleAr: 'لقيت روحي',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=UboxiJuyLW8',
        },
        startSeconds: 3,
        check: HEAR_THE_START,
      },
      {
        trackId: 1870921807,
        titleAr: 'مكانك مبين',
        original: 'نوال الكويتية',
        source: {
          name: 'يوتيوب، قناة نوال',
          url: 'https://www.youtube.com/watch?v=ojOuqNGNJWw',
        },
        startSeconds: 9,
        check: HEAR_THE_START,
      },
      // محمد عبده
      {
        trackId: 1870713006,
        titleAr: 'غريب الدار',
        original: 'محمد عبده',
        source: {
          name: 'Apple Music، Mohammad Abdu',
          url: 'https://music.apple.com/sa/song/1792580086',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1869207345,
        titleAr: 'قالوا نسيته',
        original: 'محمد عبده',
        source: {
          name: 'Apple Music، Mohammad Abdu',
          url: 'https://music.apple.com/sa/song/1792587398',
        },
        startSeconds: 9,
        check: HEAR_THE_START,
      },
      {
        trackId: 1871298355,
        titleAr: 'ما تمنيتك',
        original: 'محمد عبده',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=bci_-78aB0s',
        },
      },
      {
        trackId: 1871298553,
        titleAr: 'ما عاد بدري',
        original: 'محمد عبده',
        source: {
          name: 'Apple Music، Mohammad Abdu',
          url: 'https://music.apple.com/sa/song/1792580995',
        },
      },
      // أصالة
      {
        trackId: 1870713094,
        titleAr: 'ذاك الغبي',
        original: 'أصالة',
        source: {
          name: 'يوتيوب، قناة Assala Nasri',
          url: 'https://www.youtube.com/watch?v=vU55aEbkXV0',
        },
        startSeconds: 2.5,
      },
      {
        trackId: 1870714043,
        titleAr: 'سوي',
        original: 'أصالة',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=V5J4iL1zXSc',
        },
        startSeconds: 2,
      },
      {
        trackId: 1870712987,
        titleAr: 'شف عذر',
        original: 'أصالة',
        source: {
          name: 'يوتيوب، قناة Assala Nasri',
          url: 'https://www.youtube.com/watch?v=M5SprG8u6KQ',
        },
        startSeconds: 15.5,
      },
      // عبادي الجوهر
      {
        trackId: 1870715424,
        titleAr: 'المزهرية',
        original: 'عبادي الجوهر',
        source: {
          name: 'Apple Music، Abade Al Johar',
          url: 'https://music.apple.com/sa/song/1639374230',
        },
        startSeconds: 11.5,
      },
      {
        trackId: 1870712997,
        titleAr: 'عيونك آخر آمالي',
        original: 'عبادي الجوهر',
        source: {
          name: 'يوتيوب، قناة Abadi Aljohar',
          url: 'https://www.youtube.com/watch?v=h0T2iOZA-LI',
        },
        startSeconds: 15,
        check: HEAR_THE_START,
      },
      // عبدالله الرويشد
      {
        trackId: 1870717188,
        titleAr: 'أعتذر لي',
        original: 'عبدالله الرويشد',
        source: {
          name: 'يوتيوب، قناة عبدالله الرويشد',
          url: 'https://www.youtube.com/watch?v=mybj34e2rrA',
        },
        startSeconds: 1.5,
      },
      // أنغام
      {
        trackId: 1870714033,
        titleAr: 'تسلم يدينه',
        original: 'أنغام',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=U4LUlexiWIc',
        },
        startSeconds: 3.5,
        check: HEAR_THE_START,
      },
      // أحلام
      {
        trackId: 1870712962,
        titleAr: 'تحس فيني',
        original: 'أحلام',
        source: {
          name: 'يوتيوب، قناة Ahlam',
          url: 'https://www.youtube.com/watch?v=LSQhJ-hHCaA',
        },
        startSeconds: 2.5,
      },
      // ماجد المهندس
      {
        trackId: 1870712801,
        titleAr: 'على الذكرى',
        original: 'ماجد المهندس',
        source: {
          name: 'يوتيوب، قناة Majid Almohandis',
          url: 'https://www.youtube.com/watch?v=-CdN2OdH4e0',
        },
        check: HEAR_THE_START,
      },
      {
        trackId: 1871298350,
        titleAr: 'ليطمئن قلبي',
        original: 'ماجد المهندس',
        source: {
          name: 'يوتيوب، قناة Rotana',
          url: 'https://www.youtube.com/watch?v=KuZdBLvIRe0',
        },
        startSeconds: 5,
        check: HEAR_THE_START,
      },
    ],
  },
];

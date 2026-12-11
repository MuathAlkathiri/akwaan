import type { FirstNoteArtist } from './first-note-artists';
import type { FirstNoteSongRegistry } from './first-note-songs';

/**
 * Pinned من أول نغمة songs, per Scope. Filled from the Data role's verified
 * song list (`music-artists-2026-12-10/owner-songs.json`); adding a song is a
 * change to this file only. `validateFirstNoteSongRegistry` runs over it in
 * the spec.
 *
 * Every entry: the store track a person listened to (the singer's own
 * recording, not live, not «Belly Dance», not a cover), the Arabic title,
 * fame, and an original year only with a source outside the store.
 *
 * Fame (icon/known) is Engine's call from the owner's list, pending the
 * owner. Songs left out on 2026-12-10, and why: «أغراب» (not in the store
 * under Talal), «تأخرت», «سر حبي فيك غامض», «متى أنا أشوفك», «سافروا وما
 * ودعوا» (only under another singer), «موعود» (only 28-minute live parts),
 * «أنت عمري» (not Umm Kulthum's recording), «عيون القلب» (a 90-second clip),
 * «أنا بعشقك» (a 37-minute concert medley), «عيونك آخر آمالي» (a session
 * take titled «Eyounak» only), «أجر الصوت» (an oud-only re-recording).
 */

const ARTISTS = {
  talalMaddah: {
    name: 'Talal Maddah',
    nameAr: 'طلال مداح',
    itunesName: 'Talal Maddah',
    artistId: 514550666,
    // «زمان الصمت» and «وردك يا زارع الورد» sit under this second id.
    alsoCreditedAs: [{ artistId: 1589045407, itunesName: 'Talal Madaah' }],
  },
  mohammedAbdu: {
    name: 'Mohammed Abdu',
    nameAr: 'محمد عبده',
    itunesName: 'Mohammad Abdu',
    artistId: 276002954,
  },
  abadiAlJohar: {
    name: 'Abadi Al Johar',
    nameAr: 'عبادي الجوهر',
    itunesName: 'Abade Al Johar',
    artistId: 215842735,
  },
  abuBakrSalem: {
    name: 'Abu Bakr Salem',
    nameAr: 'أبو بكر سالم',
    itunesName: 'أبو بكر سالم',
    artistId: 1612108883,
  },
  khalidAbdulrahman: {
    name: 'Khalid Abdulrahman',
    nameAr: 'خالد عبدالرحمن',
    itunesName: 'Khaled Abdul Rahman',
    artistId: 283888648,
  },
  etab: {
    name: 'Etab',
    nameAr: 'عتاب',
    itunesName: 'Etaab',
    artistId: 514547559,
  },
  abdelHalimHafez: {
    name: 'Abdel Halim Hafez',
    nameAr: 'عبدالحليم حافظ',
    itunesName: 'Abdel Halim Hafez',
    artistId: 14599863,
  },
  mohammedAbdelWahab: {
    name: 'Mohammed Abdel Wahab',
    nameAr: 'محمد عبدالوهاب',
    itunesName: 'Mohamed Abdel Wahab',
    artistId: 312135726,
  },
  warda: {
    name: 'Warda Al Jazairia',
    nameAr: 'وردة الجزائرية',
    itunesName: 'Warda',
    artistId: 14746533,
  },
  nagat: {
    name: 'Nagat El Saghira',
    nameAr: 'نجاة الصغيرة',
    itunesName: 'Nagat',
    artistId: 14796492,
  },
} as const satisfies Record<string, FirstNoteArtist>;

export const FIRST_NOTE_SONG_REGISTRY: FirstNoteSongRegistry = {
  // «زمن الطيبين»: the owner's list (S087–S116) as Data found it in the store
  // (country=sa) on 2026-12-10, each track re-looked-up by Engine.
  'zaman-al-tayyibin': {
    // Owner default pending (2026-12-10): original release 1999 or earlier.
    maxOriginalYear: 1999,
    songs: [
      {
        // S088: album «Makader», store 1987, 20.6 min (long; Data flags it).
        key: 'talal-maddah/makader',
        artist: ARTISTS.talalMaddah,
        trackId: 841088461,
        titleAr: 'مقادير',
        titleStore: 'Makader',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S087: under the second id «Talal Madaah», store 1992, 7.8 min.
        key: 'talal-maddah/zaman-al-samt',
        artist: ARTISTS.talalMaddah,
        trackId: 1604612871,
        titleAr: 'زمان الصمت',
        titleStore: 'زمان الصمت',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S089: under the second id «Talal Madaah», store 1989, 6.5 min.
        key: 'talal-maddah/wardak-ya-zare-al-ward',
        artist: ARTISTS.talalMaddah,
        trackId: 1604791776,
        titleAr: 'وردك يا زارع الورد',
        titleStore: 'وردك يا زارع الورد',
        fame: 'known',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S091: album «Abou Shaar Thaar», store 1967, 9.6 min.
        key: 'mohammed-abdu/ashoufak-koul-yom',
        artist: ARTISTS.mohammedAbdu,
        trackId: 1792580096,
        titleAr: 'أشوفك كل يوم',
        titleStore: 'Ashoufak Koul Yooum Wa Arawah',
        alternates: ['أشوفك كل يوم وأروح'],
        fame: 'known',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S092: store 2004 (a reissue; no free source dates it), 13 min.
        key: 'mohammed-abdu/sawtak-yunadini',
        artist: ARTISTS.mohammedAbdu,
        trackId: 1678159361,
        titleAr: 'صوتك يناديني',
        titleStore: 'صوتك يناديني',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S093: store 1990, 12.9 min.
        key: 'mohammed-abdu/abaad',
        artist: ARTISTS.mohammedAbdu,
        trackId: 1246745212,
        titleAr: 'أبعاد',
        titleStore: 'Ebaad',
        alternates: ['ليلة ليلة'],
        fame: 'icon',
        countryAr: 'السعودية',
        originalYear: {
          year: 1976,
          source: 'ar.wikipedia.org «أبعاد (أغنية)»: أصدرت الأغنية سنة 1976',
        },
        singleSinger: true,
      },
      {
        // S094: store 1987, 19.8 min (long; Data flags it).
        key: 'mohammed-abdu/abtathir',
        artist: ARTISTS.mohammedAbdu,
        trackId: 1792581423,
        titleAr: 'أبعتذر',
        titleStore: 'Abateither',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S095: store 1994, 6.3 min.
        key: 'abadi-al-johar/galo-tara',
        artist: ARTISTS.abadiAlJohar,
        trackId: 1550778260,
        titleAr: 'قالوا ترى',
        titleStore: 'Galo Tara',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S097: album «Tal Al Skoot», store 1994, 6.2 min.
        key: 'abadi-al-johar/men-athabi',
        artist: ARTISTS.abadiAlJohar,
        trackId: 1691578299,
        titleAr: 'من عذابي',
        titleStore: 'Men Athaby',
        fame: 'known',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S101: single, store 2021 (a reissue), 8 min.
        key: 'abu-bakr-salem/ya-biladi-wasli',
        artist: ARTISTS.abuBakrSalem,
        trackId: 1827405440,
        titleAr: 'يا بلادي واصلي',
        titleStore: 'يابلادي واصلي',
        fame: 'known',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S104: album «أفراق», store 1990, 9.8 min.
        key: 'khalid-abdulrahman/taqwa-al-hajr',
        artist: ARTISTS.khalidAbdulrahman,
        trackId: 1593366846,
        titleAr: 'تقوى الهجر',
        titleStore: 'تقوى الهجر',
        fame: 'icon',
        countryAr: 'السعودية',
        singleSinger: true,
      },
      {
        // S105: store 1988, 6.6 min. Later covers exist: never asked as who-sang-it.
        key: 'etab/jani-al-asmar',
        artist: ARTISTS.etab,
        trackId: 1187121821,
        titleAr: 'جاني الأسمر',
        titleStore: 'Jani Alasmar',
        fame: 'known',
        countryAr: 'السعودية',
        singleSinger: false,
      },
      {
        // S106: a Fawzi Mahsoun song (ar.wikipedia), here as the store credits it: Abadi, «جلسة مسقط 2», 10.5 min. Never who-sang-it.
        key: 'abadi-al-johar/min-baad-mazh-wa-laab',
        artist: ARTISTS.abadiAlJohar,
        trackId: 1631887223,
        titleAr: 'من بعد مزح ولعب',
        titleStore: 'من بعد مزح ولعب',
        fame: 'known',
        countryAr: 'السعودية',
        singleSinger: false,
      },
      {
        // S108: film album «أبي فوق الشجرة», store 1996, 11.3 min.
        key: 'abdel-halim-hafez/gana-el-hawa',
        artist: ARTISTS.abdelHalimHafez,
        trackId: 842598470,
        titleAr: 'جانا الهوى',
        titleStore: 'Gana El Hawa',
        alternates: ['جانا الهوا'],
        fame: 'icon',
        countryAr: 'مصر',
        originalYear: {
          year: 1969,
          source:
            'ar.wikipedia.org «جانا الهوى (أغنية)»: قدّمها في فلم أبي فوق الشجرة عام 1969',
        },
        singleSinger: true,
      },
      {
        // S109: a concert recording («(Live)» album), store 1990, 10.6 min.
        key: 'abdel-halim-hafez/ala-hasab-wedad',
        artist: ARTISTS.abdelHalimHafez,
        trackId: 843560992,
        titleAr: 'على حسب وداد قلبي',
        titleStore: 'Ala Hasab Wedad',
        alternates: ['على حسب وداد'],
        fame: 'icon',
        countryAr: 'مصر',
        singleSinger: true,
      },
      {
        // S110: «The Best Of», store 1970 (a reissue), 13.7 min.
        key: 'abdel-halim-hafez/sawah',
        artist: ARTISTS.abdelHalimHafez,
        trackId: 1809348056,
        titleAr: 'سواح',
        titleStore: 'Sawah',
        fame: 'icon',
        countryAr: 'مصر',
        originalYear: {
          year: 1966,
          source: 'ar.wikipedia.org «سواح (أغنية)»: صدرت عام 1966',
        },
        singleSinger: true,
      },
      {
        // S112: store 1986, 13.4 min.
        key: 'warda/batwanes-beek',
        artist: ARTISTS.warda,
        trackId: 770067887,
        titleAr: 'بتونس بيك',
        titleStore: 'Batwanes Beek',
        fame: 'icon',
        countryAr: 'الجزائر',
        singleSinger: true,
      },
      {
        // S114: album «Akher Garhy Eih», store 1993, 6 min.
        key: 'nagat/ama-barawa',
        artist: ARTISTS.nagat,
        trackId: 1668187997,
        titleAr: 'أما براوة',
        titleStore: 'Ama Barawa',
        fame: 'known',
        countryAr: 'مصر',
        singleSinger: true,
      },
      {
        // S115: film album «ممنوع الحب», store 1996, 12 min.
        key: 'mohammed-abdel-wahab/ya-mesafer-wahdak',
        artist: ARTISTS.mohammedAbdelWahab,
        trackId: 848246409,
        titleAr: 'يا مسافر وحدك',
        titleStore: 'Ya Mesafer Wahdak',
        fame: 'icon',
        countryAr: 'مصر',
        originalYear: {
          year: 1942,
          source:
            'ar.wikipedia.org «ممنوع الحب (فلم)»: فيلم 1942، من أغانيه يا مسافر وحدك',
        },
        singleSinger: true,
      },
    ],
  },
};

import type { SongSourceSinger } from './song-sources';

/**
 * Singers checked for a Scope beyond the owner's artist registry
 * (`first-note-artists.data.ts`): the Iraqi list of 2026-12-26
 * (`ai/scripts/data/chart-singers/iraqi-music.json`), each with the store ids
 * its approved songs were found under. A singer confirmed in Admin lives in
 * the database instead.
 */
export const CHECKED_SINGERS: Readonly<
  Record<string, readonly SongSourceSinger[]>
> = {
  'iraqi-music': [
    {
      nameAr: 'أوس الصابر',
      nameLatin: 'Aws Al Saber',
      artistIds: [1528206081],
      names: ['Aws Al Saber'],
    },
    {
      nameAr: 'سيف عامر',
      nameLatin: 'Saif Amer',
      artistIds: [1458806897],
      names: ['Saif Amer'],
    },
    {
      nameAr: 'أصيل هميم',
      nameLatin: 'Aseel Hameem',
      artistIds: [1000638938],
      names: ['Aseel Hameem', 'Aseel Hamim', 'Aseel Hamim'],
    },
    {
      nameAr: 'محمود التركي',
      nameLatin: 'Mahmoud Al Turky',
      artistIds: [1466110721, 1681801035],
      names: ['Mahmoud Al Turky'],
    },
    {
      nameAr: 'محمد عبد الجبار',
      nameLatin: 'Mohamad Abdel Jabar',
      artistIds: [815516414, 945363010],
      names: [
        'Mohamad Abdel Jabar',
        'Mohamed Abdul Jabbar',
        'Muhammad Abdul Jabbar',
        'Mohammed Abdul Jaber',
      ],
    },
    {
      nameAr: 'رحمة رياض',
      nameLatin: 'Rahma Riad',
      artistIds: [930009495],
      names: ['Rahma Riad'],
    },
    {
      nameAr: 'علي حاتم',
      nameLatin: 'Ali Hatem',
      artistIds: [828995923],
      names: ['Ali Hatem'],
    },
    {
      nameAr: 'حسين غزال',
      nameLatin: 'Hussain Ghazal',
      artistIds: [482329095],
      names: ['Hussain Ghazal', 'Hussein Ghazal'],
    },
    {
      nameAr: 'علي صابر',
      nameLatin: 'Ali Saber',
      artistIds: [428690832, 828995916],
      names: ['Ali Saber'],
    },
    {
      nameAr: 'سيف نبيل',
      nameLatin: 'Saif Nabeel',
      artistIds: [1091953119],
      names: ['Saif Nabeel'],
    },
    {
      nameAr: 'رعد وميثاق',
      nameLatin: 'Raad And Methaq',
      artistIds: [557168012, 1089151616],
      names: ['Raad And Methaq', "Ra'ad & Methaq"],
    },
    {
      nameAr: 'صباح محمود',
      nameLatin: 'Sabah Mahmod',
      artistIds: [975466526],
      names: ['Sabah Mahmod'],
    },
    {
      nameAr: 'حسام الرسام',
      nameLatin: 'Husam Al Rassam',
      artistIds: [591024251],
      names: ['Husam Al Rassam', 'Hussam Alrassam'],
    },
    {
      nameAr: 'محمد السالم',
      nameLatin: 'Mohamed AlSalim',
      artistIds: [591024260],
      names: ['Mohamed AlSalim'],
    },
    {
      nameAr: 'نصرت البدر',
      nameLatin: 'Nasrat Al Bader',
      artistIds: [1473319917],
      names: [
        'Nasrat Al Bader',
        'Nasrat Al Badr',
        'Nasrat Albader',
        'Nussrat Al Bader',
      ],
    },
    {
      nameAr: 'جعفر الغزال',
      nameLatin: 'Jafar Al Ghazal',
      artistIds: [1091954007],
      names: ['Jafar Al Ghazal'],
    },
    {
      nameAr: 'لؤي عدنان',
      nameLatin: 'Louay Adnan',
      artistIds: [1143920920],
      names: ['Louay Adnan'],
    },
    {
      nameAr: 'حبيب علي',
      nameLatin: 'Habeeb Ali',
      artistIds: [972990517],
      names: ['Habeeb Ali', 'Habib Ali'],
    },
    {
      nameAr: 'تيسير السفير',
      nameLatin: 'Tayseer Al Safeer',
      artistIds: [835055104],
      names: ['Tayseer Al Safeer', 'Tyaseer Elsafer'],
    },
    {
      nameAr: 'حسن الرسام',
      nameLatin: 'Hassan El Rassam',
      artistIds: [1272820169],
      names: ['Hassan El Rassam'],
    },
    {
      nameAr: 'يوسف الصميدعي',
      nameLatin: 'Yousif Al Sumaidaie',
      artistIds: [1525125614],
      names: ['Yousif Al Sumaidaie'],
    },
    {
      nameAr: 'أحمد المصلاوي',
      nameLatin: 'Ahmed Al Maslawi',
      artistIds: [927863071, 1527469780],
      names: ['Ahmed Al Maslawi', 'Ahmed El Maslawy'],
    },
    {
      nameAr: 'بسام مهدي',
      nameLatin: 'Bassam Mahdi',
      artistIds: [1473178993],
      names: ['Bassam Mahdi'],
    },
    {
      nameAr: 'قاسم السلطان',
      nameLatin: 'Qassem Al Sultan',
      artistIds: [835055067, 1282509465],
      names: ['Qassem Al Sultan', 'Qasim Alsultan'],
    },
    {
      nameAr: 'إبراهيم البندكاري',
      nameLatin: 'Ibrahem Bandkare',
      artistIds: [1169971724, 1533087611],
      names: [
        'Ibrahem Bandkare',
        'Ibrahim Albandkary',
        'Ibrahim Al Bendekari',
        'ابراهيم بندكاري',
      ],
    },
    {
      nameAr: 'نور الزين',
      nameLatin: 'Nour Al Zain',
      artistIds: [1508965340],
      names: ['Nour Al Zain', 'Nour Elzein'],
    },
    {
      nameAr: 'خالد الحنين',
      nameLatin: 'Khaled AlHaneen',
      artistIds: [1191311905, 1353344760, 1353360291],
      names: ['Khaled AlHaneen', 'Khaled El Hanen', 'Khaled El Hanin'],
    },
    {
      nameAr: 'علي الفراتي',
      nameLatin: 'Ali Al Feraty',
      artistIds: [1418345232],
      names: ['Ali Al Feraty', 'Ali Al Fourati'],
    },
    {
      nameAr: 'أحمد السلطان',
      nameLatin: 'Ahmad Alsultan',
      artistIds: [980948934],
      names: ['Ahmad Alsultan'],
    },
    {
      nameAr: 'أحمد جواد',
      nameLatin: 'Ahmad Jawad',
      artistIds: [1480019859],
      names: ['Ahmad Jawad'],
    },
    {
      nameAr: 'أحمد شاكر',
      nameLatin: 'Ahmed Shaker',
      artistIds: [1140400160],
      names: ['Ahmed Shaker'],
    },
    {
      nameAr: 'عمار أحمد',
      nameLatin: 'Amar Ahmed',
      artistIds: [1283271797],
      names: ['Amar Ahmed'],
    },
    {
      nameAr: 'أسامة ناجي',
      nameLatin: 'Osama Naji',
      artistIds: [1473609220],
      names: ['Osama Naji'],
    },
    {
      nameAr: 'همام إبراهيم',
      nameLatin: 'Humam Ibrahim',
      artistIds: [1350228867],
      names: ['Humam Ibrahim'],
    },
    {
      nameAr: 'إيفان ناجي',
      nameLatin: 'Evan Naji',
      artistIds: [1091954014],
      names: ['Evan Naji'],
    },
    {
      nameAr: 'سيف خيون',
      nameLatin: 'Saif Khayoon',
      artistIds: [1814883880],
      names: ['Saif Khayoon'],
    },
    {
      nameAr: 'سيف جواد',
      nameLatin: 'Saif Jawad',
      artistIds: [1752219544],
      names: ['Saif Jawad'],
    },
    {
      nameAr: 'كرار صلاح',
      nameLatin: 'Karar Salah',
      artistIds: [1136636582],
      names: ['Karar Salah'],
    },
    {
      nameAr: 'دموع تحسين',
      nameLatin: 'Dumooa Tahseen',
      artistIds: [1484488599],
      names: ['Dumooa Tahseen'],
    },
    {
      nameAr: 'وسام المهندس',
      nameLatin: 'Wesam Almuhandes',
      artistIds: [945378792],
      names: ['Wesam Almuhandes', 'Wesam Almohandes'],
    },
    {
      nameAr: 'مصطفى السومري',
      nameLatin: 'Mustafa Al Sumary',
      artistIds: [1569938090],
      names: ['Mustafa Al Sumary', 'Mostafa Al Soumari'],
    },
    {
      nameAr: 'زين العراقي',
      nameLatin: 'Zain Al Iraqi',
      artistIds: [1136764850],
      names: ['Zain Al Iraqi'],
    },
    {
      nameAr: 'مهند محسن',
      nameLatin: 'Mohaned Mohsen',
      artistIds: [582470050],
      names: ['Mohaned Mohsen', 'Mohanad Mohsen'],
    },
    {
      nameAr: 'أسعد حسين',
      nameLatin: 'Asaad Hussain',
      artistIds: [1854753143],
      names: ['Asaad Hussain'],
    },
    {
      nameAr: 'بسام الأمير',
      nameLatin: 'Bassam Al Amir',
      artistIds: [1521437477],
      names: ['بسام الأمير', 'Bassam Al Amir'],
    },
    {
      nameAr: 'حيدر العابدي',
      nameLatin: 'Haider Al Abedi',
      artistIds: [1062501997],
      names: ['حيدر العابدي', 'Haider Al Abedi'],
    },
    {
      nameAr: 'قائد حلمي',
      nameLatin: 'Qaed Helmy',
      artistIds: [1189897421],
      names: ['Qaed Helmy', 'Kaeed Helmy'],
    },
    {
      nameAr: 'ماهر أحمد',
      nameLatin: 'Maher Ahmed',
      artistIds: [1041353733],
      names: ['Maher Ahmed', 'Maher Ahmad'],
    },
    {
      nameAr: 'إسراء الأصيل',
      nameLatin: 'Esraa El Aseel',
      artistIds: [1359060242],
      names: ['Esraa El Aseel'],
    },
  ],
};

import type { FirstNoteArtistTiers } from './first-note-artists';

/**
 * The owner's من أول نغمة artists (2026-12-08), each pinned to its store
 * artist id. Generated from the owner's lists; an artist the store does not
 * carry under one clear id is left out.
 *
 * 2026-12-10: Data's verified artists for iraqi, levantine, maghreb and
 * sheilat, and its additions to saudi, gulf and international, with Data's
 * proposed tiers; every id passed Engine's store check (artistTerm search,
 * country=sa, own tracks with previews). Ambiguous and not-found artists are
 * left out.
 */
export const FIRST_NOTE_ARTIST_REGISTRY: Readonly<
  Record<string, FirstNoteArtistTiers>
> = {
  'saudi-music': {
    trend: [
      {
        name: 'Ayed',
        nameAr: 'عايض',
        itunesName: 'Ayed',
        artistId: 1076825865,
      },
      {
        name: 'Dalia Mubarak',
        nameAr: 'داليا مبارك',
        itunesName: 'Dalia',
        artistId: 887954022,
      },
      {
        name: 'Zena Emad',
        nameAr: 'زينة عماد',
        itunesName: 'Zena Emad',
        artistId: 1549678319,
      },
      {
        name: 'Abdulaziz Al Maana',
        nameAr: 'عبدالعزيز المعنى',
        itunesName: 'Abdulaziz Elmuanna',
        artistId: 1140128227,
      },
      {
        name: 'Miteb Al Shaalan',
        nameAr: 'متعب الشعلان',
        itunesName: 'Meteb Alshalan',
        artistId: 1524202454,
      },
      {
        name: 'Sultan Al Murshid',
        nameAr: 'سلطان المرشد',
        itunesName: 'Sultan Al Murshed',
        artistId: 1613715397,
      },
      {
        name: 'Khadija Moath',
        nameAr: 'خديجة معاذ',
        itunesName: 'Khadejah Moaath',
        artistId: 1559426189,
      },
      {
        name: 'Mishaal Tamer',
        nameAr: 'مشعل تمر',
        itunesName: 'Mishaal Tamer',
        artistId: 911762627,
      },
      {
        name: 'Ibrahim Al Sultan',
        nameAr: 'إبراهيم السلطان',
        itunesName: 'Ibraheem Alsultan',
        artistId: 1059849083,
      },
    ],
    famous: [
      {
        name: 'Mohammed Abdu',
        nameAr: 'محمد عبده',
        itunesName: 'Mohammad Abdu',
        artistId: 276002954,
      },
      {
        name: 'Abdul Majeed Abdullah',
        nameAr: 'عبدالمجيد عبدالله',
        itunesName: 'Abdul Majeed Abdullah',
        artistId: 14603891,
      },
      {
        name: 'Rashed Al Majid',
        nameAr: 'راشد الماجد',
        itunesName: 'Rashed Al Majid',
        artistId: 590352158,
      },
      {
        name: 'Rabeh Saqer',
        nameAr: 'رابح صقر',
        itunesName: 'Rabeh Saqer',
        artistId: 292846250,
      },
      {
        name: 'Abadi Al Johar',
        nameAr: 'عبادي الجوهر',
        itunesName: 'Abade Al Johar',
        artistId: 215842735,
      },
      {
        name: 'Khalid Abdulrahman',
        nameAr: 'خالد عبدالرحمن',
        itunesName: 'Khaled Abdul Rahman',
        artistId: 283888648,
        alsoCreditedAs: [
          { artistId: 1825783412, itunesName: 'Khaled Abdelrahman' },
        ],
      },
      {
        name: 'Fouad Abdulwahed',
        nameAr: 'فؤاد عبدالواحد',
        itunesName: 'Fouad Abdulwahed',
        artistId: 504285667,
      },
    ],
    mid: [
      {
        name: 'Rashed Al Fares',
        nameAr: 'راشد الفارس',
        itunesName: 'Rashed Al Fares',
        artistId: 640167309,
      },
      {
        name: 'Aseel Abu Bakr',
        nameAr: 'أصيل أبو بكر',
        itunesName: 'Aseel Abou Bakr',
        artistId: 532990850,
      },
      {
        name: 'Ismail Mubarak',
        nameAr: 'إسماعيل مبارك',
        itunesName: 'Ismail Mubarak',
        artistId: 886126840,
      },
      {
        name: 'Jaber Al Kaser',
        nameAr: 'جابر الكاسر',
        itunesName: 'Jaber Al Kaser',
        artistId: 642501524,
      },
      {
        name: 'Jawad Al Ali',
        nameAr: 'جواد العلي',
        itunesName: 'Jawad Al Ali',
        artistId: 161707214,
      },
      {
        name: 'Abbas Ibrahim',
        nameAr: 'عباس إبراهيم',
        itunesName: 'Abass Ibrahim',
        artistId: 385555294,
      },
      {
        name: 'Waed',
        nameAr: 'وعد',
        itunesName: 'Waed',
        artistId: 945360694,
      },
      {
        name: 'Sultan Khalifa',
        nameAr: 'سلطان خليفة',
        itunesName: 'Sultan Khalifa',
        artistId: 1502897757,
      },
      {
        name: 'Majed Al Madani',
        nameAr: 'ماجد المدني',
        itunesName: 'Majid El Madani',
        artistId: 1599169693,
      },
    ],
    classic: [
      {
        name: 'Talal Maddah',
        nameAr: 'طلال مداح',
        itunesName: 'Talal Maddah',
        artistId: 514550666,
        alsoCreditedAs: [{ artistId: 1589045407, itunesName: 'Talal Madaah' }],
      },
      {
        name: 'Abu Bakr Salem',
        nameAr: 'أبو بكر سالم',
        itunesName: 'أبو بكر سالم',
        artistId: 1612108883,
      },
      {
        name: 'Ali Abdulkarim',
        nameAr: 'علي عبدالكريم',
        itunesName: 'Ali Abdulkarim',
        artistId: 514919134,
      },
      {
        name: 'Talal Salama',
        nameAr: 'طلال سلامة',
        itunesName: 'Talal Salama',
        artistId: 1599323188,
      },
      {
        name: 'Salama Al Abdullah',
        nameAr: 'سلامة العبدالله',
        itunesName: 'سلامة العبدالله',
        artistId: 1611744509,
      },
      // Data's id; the store also has 1485009207.
      {
        name: 'Etab',
        nameAr: 'عتاب',
        itunesName: 'Etaab',
        artistId: 514547559,
      },
    ],
  },
  'gulf-music': {
    trend: [
      {
        name: 'Bader Alshuaibi',
        nameAr: 'بدر الشعيبي',
        itunesName: 'Bader AlShuaibi',
        artistId: 943410043,
      },
      {
        name: 'Abdulaziz Louis',
        nameAr: 'عبدالعزيز الويس',
        itunesName: 'Abdulaziz Louis',
        artistId: 1492862314,
      },
      {
        name: 'Mutref Almutref',
        nameAr: 'مطرف المطرف',
        itunesName: 'Mutref Al Mutref',
        artistId: 954001582,
      },
      {
        name: 'Balqees',
        nameAr: 'بلقيس',
        itunesName: 'Balqees',
        artistId: 504167511,
      },
      {
        name: 'Haneen Hussain',
        nameAr: 'حنين حسين',
        itunesName: 'Haneen Hussain',
        artistId: 1575709305,
      },
      {
        name: 'Flipperachi',
        nameAr: 'فلبراتشي',
        itunesName: 'Flipperachi',
        artistId: 1503390813,
      },
      {
        name: 'Daffy',
        nameAr: 'دافي',
        itunesName: 'Daffy',
        artistId: 1459882707,
      },
      {
        name: 'Shamma Hamdan',
        nameAr: 'شما حمدان',
        itunesName: 'Shamma Hamdan',
        artistId: 1044036136,
      },
    ],
    famous: [
      {
        name: 'Hussain Al Jassmi',
        nameAr: 'حسين الجسمي',
        itunesName: 'Hussain Al Jassmi',
        artistId: 873870494,
      },
      {
        name: 'Nawal El Kuwaitia',
        nameAr: 'نوال الكويتية',
        itunesName: 'Nawal',
        artistId: 157725745,
      },
      {
        name: 'Abdallah Al Rowaished',
        nameAr: 'عبدالله الرويشد',
        itunesName: 'Abdullah Al Rwaished',
        artistId: 14604090,
      },
      {
        name: 'Nabeel Shuail',
        nameAr: 'نبيل شعيل',
        itunesName: 'Nabeel Shuiel',
        artistId: 14717596,
      },
      {
        name: 'Ahlam',
        nameAr: 'أحلام',
        itunesName: 'Ahlam',
        artistId: 60393337,
      },
      {
        name: 'Majid Al Mohandis',
        nameAr: 'ماجد المهندس',
        itunesName: 'Majed Al Mohandis',
        artistId: 161709311,
      },
      {
        name: 'Miami Band',
        nameAr: 'فرقة ميامي',
        itunesName: 'Miami Band',
        artistId: 161537405,
      },
      {
        name: 'Eida Al Menhali',
        nameAr: 'عيضة المنهالي',
        itunesName: 'Eidha Al-Menhali',
        artistId: 422566455,
      },
      // Data's id; the store also has 1792558623.
      {
        name: 'Waleed Al Shami',
        nameAr: 'وليد الشامي',
        itunesName: 'Waleed Al Shami',
        artistId: 421088092,
      },
    ],
    mid: [
      {
        name: 'Fahad Al Kubaisi',
        nameAr: 'فهد الكبيسي',
        itunesName: 'Fahad Al Kubaisi',
        artistId: 642501742,
      },
      {
        name: 'Hamoud Nasser',
        nameAr: 'حمود ناصر',
        itunesName: 'Hammoud Naser',
        artistId: 1007167605,
      },
      {
        name: 'Bashar Al Shatti',
        nameAr: 'بشار الشطي',
        itunesName: 'Bashar Al Shatti',
        artistId: 583222644,
      },
      {
        name: 'Fayez Al Saeed',
        nameAr: 'فايز السعيد',
        itunesName: 'Fayez Al Saeed',
        artistId: 164677773,
      },
      {
        name: 'Ali Bin Mohammed',
        nameAr: 'علي بن محمد',
        itunesName: 'Ali Bin Mohammed',
        artistId: 1792553303,
      },
      {
        name: 'Hind',
        nameAr: 'هند البحرينية',
        itunesName: 'Hind',
        artistId: 581359893,
      },
      {
        name: 'Salah Al Zadjali',
        nameAr: 'صلاح الزدجالي',
        itunesName: 'Salah Alzadjali',
        artistId: 733870197,
      },
      {
        name: 'Faisal Al Rashed',
        nameAr: 'فيصل الراشد',
        itunesName: 'Faisal Al Rashed',
        artistId: 1478557218,
      },
      {
        name: 'Khalid Al Mulla',
        nameAr: 'خالد الملا',
        itunesName: 'Khalid Al Mulla',
        artistId: 1006606933,
      },
    ],
    classic: [
      {
        name: 'Mehad Hamad',
        nameAr: 'ميحد حمد',
        itunesName: 'Mehad Hamad',
        artistId: 391502157,
      },
      {
        name: 'Abdulkarim Abdulqader',
        nameAr: 'عبدالكريم عبدالقادر',
        itunesName: 'Abdul Karim Abdul Kader',
        artistId: 445380128,
      },
      {
        name: 'Khalid Al Shaikh',
        nameAr: 'خالد الشيخ',
        itunesName: 'Khalid Al Shaikh',
        artistId: 14604512,
      },
      {
        name: 'Ali Bahar',
        nameAr: 'علي بحر / فرقة الإخوة',
        itunesName: 'Ali Bahar',
        artistId: 456303085,
      },
      {
        name: 'Rabab',
        nameAr: 'رباب',
        itunesName: 'Rabab',
        artistId: 161541563,
      },
    ],
  },
  'egyptian-music': {
    trend: [
      {
        name: 'Wegz',
        nameAr: 'ويجز',
        itunesName: 'Wegz',
        artistId: 1451910317,
      },
      {
        name: 'TUL8TE',
        nameAr: 'توليت',
        itunesName: 'TUL8TE',
        artistId: 1637337830,
      },
      {
        name: 'Tamer Ashour',
        nameAr: 'تامر عاشور',
        itunesName: 'Tamer Ashour',
        artistId: 196529633,
      },
      {
        name: 'Ahmed Saad',
        nameAr: 'أحمد سعد',
        itunesName: 'Ahmed Saad',
        artistId: 1453048807,
      },
      {
        name: 'Ramy Sabry',
        nameAr: 'رامي صبري',
        itunesName: 'Ramy Sabry',
        artistId: 303753612,
      },
      {
        name: 'Marwan Pablo',
        nameAr: 'مروان بابلو',
        itunesName: 'Marwan Pablo',
        artistId: 1474157282,
      },
      {
        name: 'Marwan Moussa',
        nameAr: 'مروان موسى',
        itunesName: 'Marwan Moussa',
        artistId: 1472015214,
      },
      {
        name: 'Afroto',
        nameAr: 'عفروتو',
        itunesName: 'Afroto',
        artistId: 1474733637,
      },
      {
        name: 'Ruby',
        nameAr: 'روبي',
        itunesName: 'Ruby',
        artistId: 1558482604,
      },
      {
        name: 'Mahmoud El Esseily',
        nameAr: 'محمود العسيلي',
        itunesName: 'Mahmoud El Esseily',
        artistId: 255521598,
      },
    ],
    famous: [
      {
        name: 'Amr Diab',
        nameAr: 'عمرو دياب',
        itunesName: 'Amr Diab',
        artistId: 15869915,
      },
      {
        name: 'Tamer Hosny',
        nameAr: 'تامر حسني',
        itunesName: 'Tamer Hosny',
        artistId: 516727548,
      },
      {
        name: 'Mohamed Hamaki',
        nameAr: 'محمد حماقي',
        itunesName: 'Mohamed Hamaki',
        artistId: 305708548,
      },
      {
        name: 'Sherine',
        nameAr: 'شيرين عبدالوهاب',
        itunesName: 'Sherine',
        artistId: 287410418,
      },
      {
        name: 'Angham',
        nameAr: 'أنغام',
        itunesName: 'Angham',
        artistId: 14604333,
      },
      {
        name: 'Mohamed Mounir',
        nameAr: 'محمد منير',
        itunesName: 'Mohamed Mounir',
        artistId: 44222902,
      },
      {
        name: 'Hamza Namira',
        nameAr: 'حمزة نمرة',
        itunesName: 'Hamza Namira',
        artistId: 303039412,
      },
    ],
    mid: [
      {
        name: 'Cairokee',
        nameAr: 'كايروكي',
        itunesName: 'Cairokee',
        artistId: 559870896,
      },
      {
        name: 'Bahaa Sultan',
        nameAr: 'بهاء سلطان',
        itunesName: 'Bahaa Sultan',
        artistId: 55232600,
      },
      {
        name: 'Mohamed Fouad',
        nameAr: 'محمد فؤاد',
        itunesName: 'Mohamed Fouad',
        artistId: 49469290,
      },
      {
        name: 'Mostafa Amar',
        nameAr: 'مصطفى قمر',
        itunesName: 'Mostafa Amar',
        artistId: 1475652005,
      },
      {
        name: 'Hisham Abbas',
        nameAr: 'هشام عباس',
        itunesName: 'Hesham Abbas',
        artistId: 322480591,
      },
      {
        name: 'Ehab Tawfik',
        nameAr: 'إيهاب توفيق',
        itunesName: 'Ihab Tawfiq',
        artistId: 267518167,
      },
      {
        name: 'Hakim',
        nameAr: 'حكيم',
        itunesName: 'Hakim',
        artistId: 3200780,
      },
      {
        name: 'Amal Maher',
        nameAr: 'آمال ماهر',
        itunesName: 'Amal Maher',
        artistId: 156278600,
      },
      {
        name: 'Ramy Gamal',
        nameAr: 'رامي جمال',
        itunesName: 'Ramy Gamal',
        artistId: 303769021,
      },
      {
        name: 'Medhat Saleh',
        nameAr: 'مدحت صالح',
        itunesName: 'Medhat Saleh',
        artistId: 48877166,
      },
      {
        name: 'Hany Shaker',
        nameAr: 'هاني شاكر',
        itunesName: 'Hany Shaker',
        artistId: 161703165,
      },
      {
        name: 'Massar Egbari',
        nameAr: 'مسار إجباري',
        itunesName: 'Massar Egbari',
        artistId: 639446181,
      },
      {
        name: 'Sharmoofers',
        nameAr: 'شارموفرز',
        itunesName: 'Sharmoofers',
        artistId: 1048564420,
      },
    ],
    classic: [
      {
        name: 'Umm Kulthum',
        nameAr: 'أم كلثوم',
        itunesName: 'Umm Kulthum',
        artistId: 81179580,
      },
      {
        name: 'Abdel Halim Hafez',
        nameAr: 'عبدالحليم حافظ',
        itunesName: 'Abdel Halim Hafez',
        artistId: 14599863,
      },
      {
        name: 'Mohammed Abdel Wahab',
        nameAr: 'محمد عبدالوهاب',
        itunesName: 'Mohamed Abdel Wahab',
        artistId: 312135726,
      },
      {
        name: 'Shadia',
        nameAr: 'شادية',
        itunesName: 'Shadia',
        artistId: 1477407065,
      },
      {
        name: 'Mohamed Fawzi',
        nameAr: 'محمد فوزي',
        itunesName: 'Mouhamed Fawzy',
        artistId: 194281440,
      },
      {
        name: 'Nagat El Saghira',
        nameAr: 'نجاة الصغيرة',
        itunesName: 'Nagat',
        artistId: 14796492,
      },
      {
        name: 'Fayza Ahmed',
        nameAr: 'فايزة أحمد',
        itunesName: 'Fayza Ahmed',
        artistId: 14599913,
      },
    ],
  },
  'international-music': {
    trend: [
      {
        name: 'Sabrina Carpenter',
        nameAr: 'سابرينا كاربنتر',
        itunesName: 'Sabrina Carpenter',
        artistId: 390647681,
      },
      {
        name: 'Billie Eilish',
        nameAr: 'بيلي أيليش',
        itunesName: 'Billie Eilish',
        artistId: 1065981054,
      },
      {
        name: 'The Weeknd',
        nameAr: 'ذا ويكند',
        itunesName: 'The Weeknd',
        artistId: 479756766,
      },
      {
        name: 'Taylor Swift',
        nameAr: 'تايلور سويفت',
        itunesName: 'Taylor Swift',
        artistId: 159260351,
      },
      {
        name: 'SZA',
        nameAr: 'إس زد إيه',
        itunesName: 'SZA',
        artistId: 605800394,
      },
      {
        name: 'Olivia Rodrigo',
        nameAr: 'أوليفيا رودريغو',
        itunesName: 'Olivia Rodrigo',
        artistId: 979458609,
      },
      {
        name: 'Benson Boone',
        nameAr: 'بينسون بون',
        itunesName: 'Benson Boone',
        artistId: 1587414058,
      },
      {
        name: 'Bruno Mars',
        nameAr: 'برونو مارس',
        itunesName: 'Bruno Mars',
        artistId: 278873078,
      },
      {
        name: 'Dua Lipa',
        nameAr: 'دوآ ليبا',
        itunesName: 'Dua Lipa',
        artistId: 1031397873,
      },
      {
        name: 'Kendrick Lamar',
        nameAr: 'كندريك لامار',
        itunesName: 'Kendrick Lamar',
        artistId: 368183298,
      },
      {
        name: 'Drake',
        nameAr: 'دريك',
        itunesName: 'Drake',
        artistId: 271256,
      },
      {
        name: 'Travis Scott',
        nameAr: 'ترافيس سكوت',
        itunesName: 'Travis Scott',
        artistId: 549236696,
      },
      {
        name: 'Bad Bunny',
        nameAr: 'باد باني',
        itunesName: 'Bad Bunny',
        artistId: 1126808565,
      },
      {
        name: 'BTS',
        nameAr: 'بي تي إس',
        itunesName: 'BTS',
        artistId: 883131348,
      },
      {
        name: 'BLACKPINK',
        nameAr: 'بلاكبينك',
        itunesName: 'BLACKPINK',
        artistId: 1141774019,
      },
      {
        name: 'sombr',
        nameAr: 'sombr',
        itunesName: 'sombr',
        artistId: 1589842503,
      },
      {
        name: 'Cigarettes After Sex',
        nameAr: 'Cigarettes After Sex',
        itunesName: 'Cigarettes After Sex',
        artistId: 1069739468,
      },
      {
        name: 'Khalid',
        nameAr: 'Khalid',
        itunesName: 'Khalid',
        artistId: 82842423,
      },
      {
        name: 'Tate McRae',
        nameAr: 'Tate McRae',
        itunesName: 'Tate McRae',
        artistId: 1446365464,
      },
    ],
    famous: [
      {
        name: 'Ed Sheeran',
        nameAr: 'إيد شيران',
        itunesName: 'Ed Sheeran',
        artistId: 183313439,
      },
      {
        name: 'Adele',
        nameAr: 'أديل',
        itunesName: 'Adele',
        artistId: 262836961,
      },
      {
        name: 'Rihanna',
        nameAr: 'ريهانا',
        itunesName: 'Rihanna',
        artistId: 63346553,
      },
      {
        name: 'Beyonce',
        nameAr: 'بيونسيه',
        itunesName: 'Beyoncé',
        artistId: 1419227,
      },
      {
        name: 'Justin Bieber',
        nameAr: 'جاستن بيبر',
        itunesName: 'Justin Bieber',
        artistId: 320569549,
      },
      {
        name: 'Eminem',
        nameAr: 'إيمينيم',
        itunesName: 'Eminem',
        artistId: 111051,
      },
      {
        name: 'Lady Gaga',
        nameAr: 'ليدي غاغا',
        itunesName: 'Lady Gaga',
        artistId: 277293880,
      },
      {
        name: 'Ariana Grande',
        nameAr: 'أريانا غراندي',
        itunesName: 'Ariana Grande',
        artistId: 412778295,
      },
      {
        name: 'Coldplay',
        nameAr: 'كولدبلاي',
        itunesName: 'Coldplay',
        artistId: 471744,
      },
      {
        name: 'Shakira',
        nameAr: 'شاكيرا',
        itunesName: 'Shakira',
        artistId: 889327,
      },
      {
        name: 'Katy Perry',
        nameAr: 'كاتي بيري',
        itunesName: 'Katy Perry',
        artistId: 64387566,
      },
      {
        name: 'Maroon 5',
        nameAr: 'مارون 5',
        itunesName: 'Maroon 5',
        artistId: 1798556,
      },
      {
        name: 'Imagine Dragons',
        nameAr: 'إماجن دراغونز',
        itunesName: 'Imagine Dragons',
        artistId: 358714030,
      },
      {
        name: 'Post Malone',
        nameAr: 'بوست مالون',
        itunesName: 'Post Malone',
        artistId: 966309175,
      },
      {
        name: 'Ravyn Lenae',
        nameAr: 'Ravyn Lenae',
        itunesName: 'Ravyn Lenae',
        artistId: 1044417443,
      },
      {
        name: 'HUNTR/X',
        nameAr: 'HUNTR/X',
        itunesName: 'HUNTR/X',
        artistId: 1478164763,
      },
      // Data's id; the store also has 1587899989.
      {
        name: 'ROSÉ',
        nameAr: 'ROSÉ',
        itunesName: 'ROSÉ',
        artistId: 1406242696,
      },
      {
        name: 'The Neighbourhood',
        nameAr: 'The Neighbourhood',
        itunesName: 'The Neighbourhood',
        artistId: 219350813,
      },
      {
        name: 'Conan Gray',
        nameAr: 'Conan Gray',
        itunesName: 'Conan Gray',
        artistId: 1168567308,
      },
      {
        name: 'Halsey',
        nameAr: 'Halsey',
        itunesName: 'Halsey',
        artistId: 324916925,
      },
      {
        name: 'Lorde',
        nameAr: 'Lorde',
        itunesName: 'Lorde',
        artistId: 602767352,
      },
      {
        name: 'd4vd',
        nameAr: 'd4vd',
        itunesName: 'd4vd',
        artistId: 1599361691,
      },
      {
        name: 'Joji',
        nameAr: 'Joji',
        itunesName: 'Joji',
        artistId: 1258279972,
      },
      {
        name: 'Beach House',
        nameAr: 'Beach House',
        itunesName: 'Beach House',
        artistId: 200823564,
      },
      {
        name: 'Men I Trust',
        nameAr: 'Men I Trust',
        itunesName: 'Men I Trust',
        artistId: 886240553,
      },
      {
        name: 'Troye Sivan',
        nameAr: 'Troye Sivan',
        itunesName: 'Troye Sivan',
        artistId: 396295677,
      },
    ],
    mid: [
      {
        name: 'Lana Del Rey',
        nameAr: 'لانا ديل راي',
        itunesName: 'Lana Del Rey',
        artistId: 464296584,
      },
      {
        name: 'Harry Styles',
        nameAr: 'هاري ستايلز',
        itunesName: 'Harry Styles',
        artistId: 471260289,
      },
      {
        name: 'Shawn Mendes',
        nameAr: 'شون مينديز',
        itunesName: 'Shawn Mendes',
        artistId: 890403665,
      },
      {
        name: 'Charlie Puth',
        nameAr: 'تشارلي بوث',
        itunesName: 'Charlie Puth',
        artistId: 336249253,
      },
      {
        name: 'OneRepublic',
        nameAr: 'وان ريبابليك',
        itunesName: 'OneRepublic',
        artistId: 260414340,
      },
      {
        name: 'Avicii',
        nameAr: 'أفيتشي',
        itunesName: 'Avicii',
        artistId: 298496035,
      },
      {
        name: 'Calvin Harris',
        nameAr: 'كالفن هاريس',
        itunesName: 'Calvin Harris',
        artistId: 201955086,
      },
      {
        name: 'Daft Punk',
        nameAr: 'دافت بانك',
        itunesName: 'Daft Punk',
        artistId: 5468295,
      },
      {
        name: 'Linkin Park',
        nameAr: 'لينكن بارك',
        itunesName: 'LINKIN PARK',
        artistId: 148662,
      },
      {
        name: 'Arctic Monkeys',
        nameAr: 'أركتيك مونكيز',
        itunesName: 'Arctic Monkeys',
        artistId: 62820413,
      },
      {
        name: 'Sia',
        nameAr: 'سيا',
        itunesName: 'Sia',
        artistId: 28721078,
      },
      {
        name: 'Sam Smith',
        nameAr: 'سام سميث',
        itunesName: 'Sam Smith',
        artistId: 156488786,
      },
      {
        name: 'ZAYN',
        nameAr: 'زين',
        itunesName: 'ZAYN',
        artistId: 973181994,
      },
      // Data's id; the store also has 1032095439.
      {
        name: 'Arash',
        nameAr: 'Arash',
        itunesName: 'Arash',
        artistId: 49315081,
      },
    ],
    classic: [
      {
        name: 'Michael Jackson',
        nameAr: 'مايكل جاكسون',
        itunesName: 'Michael Jackson',
        artistId: 32940,
      },
      {
        name: 'Queen',
        nameAr: 'كوين',
        itunesName: 'Queen',
        artistId: 3296287,
      },
      {
        name: 'The Beatles',
        nameAr: 'البيتلز',
        itunesName: 'The Beatles',
        artistId: 136975,
      },
      {
        name: 'Madonna',
        nameAr: 'مادونا',
        itunesName: 'Madonna',
        artistId: 20044,
      },
      {
        name: 'Elvis Presley',
        nameAr: 'إلفيس بريسلي',
        itunesName: 'Elvis Presley',
        artistId: 197443,
      },
      {
        name: 'Whitney Houston',
        nameAr: 'ويتني هيوستن',
        itunesName: 'Whitney Houston',
        artistId: 13952,
      },
      {
        name: 'Celine Dion',
        nameAr: 'سيلين ديون',
        itunesName: 'Céline Dion',
        artistId: 63729,
      },
      {
        name: '2Pac',
        nameAr: 'توباك',
        itunesName: '2Pac',
        artistId: 105998,
      },
      {
        name: 'Bob Marley',
        nameAr: 'بوب مارلي',
        itunesName: 'Bob Marley & The Wailers',
        artistId: 3174628,
      },
      {
        name: 'ABBA',
        nameAr: 'آبا',
        itunesName: 'ABBA',
        artistId: 372976,
      },
      {
        name: 'Nirvana',
        nameAr: 'نيرفانا',
        itunesName: 'Nirvana',
        artistId: 112018,
      },
      {
        name: 'Frank Sinatra',
        nameAr: 'فرانك سيناترا',
        itunesName: 'Frank Sinatra',
        artistId: 171366,
      },
    ],
  },
  'iraqi-music': {
    trend: [
      // Data's id; the store also has 1069320361, 1629060605.
      {
        name: 'Sabah Mahmoud',
        nameAr: 'صباح محمود',
        itunesName: 'Sabah Mahmod',
        artistId: 975466526,
      },
      // Data's id; the store also has 1472251427.
      {
        name: 'Ali Hatem',
        nameAr: 'علي حاتم',
        itunesName: 'علي حاتم',
        artistId: 828995923,
      },
      // Data's id; the store also has 1527836773.
      {
        name: 'Ahmed Sattar',
        nameAr: 'أحمد ستار',
        itunesName: 'Ahmed Sattar',
        artistId: 1472735164,
      },
      {
        name: 'Raad & Maitham',
        nameAr: 'رعد وميثاق',
        itunesName: 'Raad And Methaq',
        artistId: 1089151616,
      },
      {
        name: 'Ali Badr',
        nameAr: 'علي بدر',
        itunesName: 'علي بدر',
        artistId: 945357975,
      },
      // Data's id; the store also has 1678742855.
      {
        name: 'Rahma Riad',
        nameAr: 'رحمة رياض',
        itunesName: 'Rahma Riad',
        artistId: 930009495,
      },
    ],
    famous: [
      {
        name: 'Hussein Ghazal',
        nameAr: 'حسين غزال',
        itunesName: 'حسين غزال',
        artistId: 482329095,
      },
      // Data's id; the store also has 1798070406.
      {
        name: 'Aseel Hameem',
        nameAr: 'أصيل هميم',
        itunesName: 'اصيل هميم',
        artistId: 1000638938,
      },
      // Data's id; the store also has 890446339, 1503088158, 815516414.
      {
        name: 'Mohammed Abdul Jabbar',
        nameAr: 'محمد عبد الجبار',
        itunesName: 'محمد عبد الجبار',
        artistId: 945363010,
      },
      {
        name: 'Mahmoud Al Turki',
        nameAr: 'محمود التركي',
        itunesName: 'محمود التركي',
        artistId: 1466110721,
      },
      {
        name: 'Saif Nabeel',
        nameAr: 'سيف نبيل',
        itunesName: 'سيف نبيل',
        artistId: 1091953119,
      },
      // Data's id; the store also has 428690832, 1445466149.
      {
        name: 'Ali Saber',
        nameAr: 'علي صابر',
        itunesName: 'علي صابر',
        artistId: 828995916,
      },
      // Data's id; the store also has 1031545512.
      {
        name: 'Hussam Al Rassam',
        nameAr: 'حسام الرسام',
        itunesName: 'حسام الرسام',
        artistId: 591024251,
      },
      {
        name: 'Saif Amer',
        nameAr: 'سيف عامر',
        itunesName: 'سيف عامر',
        artistId: 1458806897,
      },
      {
        name: 'Hatem Al Iraqi',
        nameAr: 'حاتم العراقي',
        itunesName: 'حاتم العراقي',
        artistId: 733870003,
      },
    ],
    mid: [
      {
        name: 'Aws Al Saber',
        nameAr: 'أوس الصابر',
        itunesName: 'Aws Al Saber',
        artistId: 1528206081,
      },
      {
        name: 'Zaid Al Habeeb',
        nameAr: 'زيد الحبيب',
        itunesName: 'Zaid Al Habeeb',
        artistId: 1636309021,
      },
    ],
  },
  'levantine-music': {
    trend: [
      // Data's id; the store also has 1866891949.
      {
        name: 'Abu Ward',
        nameAr: 'أبو ورد',
        itunesName: 'ABU WARD',
        artistId: 1628830702,
      },
      // Data's id; the store also has 1404271393.
      {
        name: 'Bissan Ismail',
        nameAr: 'بيسان إسماعيل',
        itunesName: 'Bessan Ismail',
        artistId: 1483578743,
      },
      {
        name: 'Fouad Junaid',
        nameAr: 'فؤاد جنيد',
        itunesName: 'Fouad Jned',
        artistId: 1516141833,
      },
      // Data's id; the store also has 1677990238.
      {
        name: 'Al Shami',
        nameAr: 'الشامي',
        itunesName: 'AL SHAMI',
        artistId: 1561525029,
      },
      {
        name: 'Ziad Bourji',
        nameAr: 'زياد برجي',
        itunesName: 'Ziad Bourji',
        artistId: 739248971,
      },
      {
        name: 'Amjad Jomaa',
        nameAr: 'أمجد جمعة',
        itunesName: 'Amjad Jomaa',
        artistId: 1518046390,
      },
    ],
    famous: [
      // Data's id; the store also has 1570221380.
      {
        name: 'Nassif Zeytoun',
        nameAr: 'ناصيف زيتون',
        itunesName: 'ناصيف زيتون',
        artistId: 615269641,
      },
      {
        name: 'Nancy Ajram',
        nameAr: 'نانسي عجرم',
        itunesName: 'Nancy Ajram',
        artistId: 14826472,
      },
      {
        name: 'Wael Kfoury',
        nameAr: 'وائل كفوري',
        itunesName: 'Wael Kfoury',
        artistId: 14821667,
      },
      // Data's id; the store also has 1217529880, 1493830240.
      {
        name: 'Fadel Shaker',
        nameAr: 'فضل شاكر',
        itunesName: 'Fadel Chaker',
        artistId: 160709603,
      },
      {
        name: 'Melhem Zein',
        nameAr: 'ملحم زين',
        itunesName: 'Melhem Zein',
        artistId: 298726618,
      },
      {
        name: 'Wael Jassar',
        nameAr: 'وائل جسار',
        itunesName: 'وائل جسار',
        artistId: 92425927,
      },
      // Data's id; the store also has 1489175000, 1743207319.
      {
        name: 'Yara',
        nameAr: 'يارا',
        itunesName: 'Yara',
        artistId: 92434796,
      },
      {
        name: 'Joseph Attieh',
        nameAr: 'جوزيف عطية',
        itunesName: 'Joseph Attieh',
        artistId: 287622374,
      },
    ],
    classic: [
      // Data's id; the store also has 1654590232.
      {
        name: 'Mayada El Hennawy',
        nameAr: 'ميادة الحناوي',
        itunesName: 'Mayada El Henawy',
        artistId: 770026895,
      },
    ],
  },
  'maghreb-music': {
    famous: [
      {
        name: 'DYSTINCT',
        nameAr: 'DYSTINCT',
        itunesName: 'DYSTINCT',
        artistId: 1140248754,
      },
    ],
    classic: [
      {
        name: 'Warda Al Jazairia',
        nameAr: 'وردة الجزائرية',
        itunesName: 'Warda',
        artistId: 14746533,
      },
    ],
  },
  sheilat: {
    trend: [
      {
        name: 'Mansour Al Wayli',
        nameAr: 'منصور الوايلي',
        itunesName: 'منصور الوايلي',
        artistId: 1457013530,
      },
      // Data's id; the store also has 1723881795, 1603242864.
      {
        name: 'Abdullah Al Farwan',
        nameAr: 'عبدالله آل فروان',
        itunesName: 'عبدالله ال فروان',
        artistId: 1542510925,
      },
      {
        name: 'Hamza Al Azzi',
        nameAr: 'حمزة العزي',
        itunesName: 'حمزه العزي',
        artistId: 1459843489,
      },
      {
        name: 'Nader Al Sharari',
        nameAr: 'نادر الشراري',
        itunesName: 'Nadir Alsharari',
        artistId: 1592265381,
      },
      {
        name: 'Dhaham Al Obaiwi',
        nameAr: 'دحام العبيوي',
        itunesName: 'دحام العبيوي',
        artistId: 1526806728,
      },
      {
        name: 'Sultan Al Breiki',
        nameAr: 'سلطان البريكي',
        itunesName: 'سلطان البريكي',
        artistId: 1469336005,
      },
      {
        name: 'Bandar Bin Awair',
        nameAr: 'بندر بن عوير',
        itunesName: 'بندر بن عوير',
        artistId: 1171056089,
      },
    ],
    famous: [
      {
        name: 'Ghareeb Al Mukhles',
        nameAr: 'غريب آل مخلص',
        itunesName: 'غريب ال مخلص',
        artistId: 1456440871,
      },
      {
        name: 'Badr Al Azzi',
        nameAr: 'بدر العزي',
        itunesName: 'Badr Al Ezzy',
        artistId: 1456440932,
      },
      {
        name: 'Fahad Bin Fasla',
        nameAr: 'فهد بن فصلا',
        itunesName: 'فهد بن فصلا',
        artistId: 1434294405,
      },
      // Data's id; the store also has 1457013599.
      {
        name: 'Abdullah Al Mukhles',
        nameAr: 'عبدالله آل مخلص',
        itunesName: 'Abdullah Al Mukhles',
        artistId: 1582809675,
      },
      {
        name: 'Fallah Al Mesrdi',
        nameAr: 'فلاح المسردي',
        itunesName: 'Falah Almasradi',
        artistId: 1057000325,
      },
      // Data's id; the store also has 427789873, 1602686267.
      {
        name: 'Al Wasmi',
        nameAr: 'الوسمي',
        itunesName: 'الوسمي',
        artistId: 920338856,
      },
      {
        name: 'Mohammed Bin Ghurman',
        nameAr: 'محمد بن غرمان',
        itunesName: 'Mohammed Bin Grman Al Omari',
        artistId: 982829482,
      },
    ],
  },
};

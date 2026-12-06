/**
 * A tournament's matches: who met whom, in which round of which edition, and
 * how it ended.
 *
 * The fourth shape, and the one a knockout needs. A cup final is a single
 * match per edition; a tournament is a bracket, so a match has to say which
 * round it was and who went through — which is what lets a question ask who
 * knocked a side out rather than only who lifted the trophy.
 */

export interface TournamentMatch {
  /** As a question names it: «مونديال قطر 2022». */
  edition: string;
  /** «دور الـ16», «ربع النهائي», «النهائي». */
  round: string;
  home: string;
  away: string;
  /** The score when play ended. */
  score: string;
  /** Who went through. Absent for a match that eliminated nobody. */
  winner?: string;
  shootout?: string;
}

export interface TournamentRecord {
  scopeKey: string;
  name: string;
  source: string;
  matches: readonly TournamentMatch[];
  /** The side every question is asked about, where the Scope has one. */
  subject?: string;
}


/**
 * Read on 2026-11-29. Five tournaments whose brackets the source states in
 * full: 2006 to 2022. 1998 and earlier came back with scores missing, and
 * none of it is filled from memory.
 */
export const WORLD_CUP: TournamentRecord = {
  scopeKey: 'world-cup',
  name: 'كأس العالم',
  source: 'https://en.wikipedia.org/wiki/2022_FIFA_World_Cup_knockout_stage',
  matches: [
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'هولندا', away: 'أمريكا', score: '3-1', winner: 'هولندا' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'الأرجنتين', away: 'أستراليا', score: '2-1', winner: 'الأرجنتين' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'فرنسا', away: 'بولندا', score: '3-1', winner: 'فرنسا' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'إنجلترا', away: 'السنغال', score: '3-0', winner: 'إنجلترا' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'اليابان', away: 'كرواتيا', score: '1-1', winner: 'كرواتيا', shootout: '3-1' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'البرازيل', away: 'كوريا الجنوبية', score: '4-1', winner: 'البرازيل' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'المغرب', away: 'إسبانيا', score: '0-0', winner: 'المغرب', shootout: '3-0' },
    { edition: 'مونديال قطر 2022', round: 'دور الـ١٦', home: 'البرتغال', away: 'سويسرا', score: '6-1', winner: 'البرتغال' },
    { edition: 'مونديال قطر 2022', round: 'ربع النهائي', home: 'كرواتيا', away: 'البرازيل', score: '1-1', winner: 'كرواتيا', shootout: '4-2' },
    { edition: 'مونديال قطر 2022', round: 'ربع النهائي', home: 'هولندا', away: 'الأرجنتين', score: '2-2', winner: 'الأرجنتين', shootout: '4-3' },
    { edition: 'مونديال قطر 2022', round: 'ربع النهائي', home: 'المغرب', away: 'البرتغال', score: '1-0', winner: 'المغرب' },
    { edition: 'مونديال قطر 2022', round: 'ربع النهائي', home: 'إنجلترا', away: 'فرنسا', score: '1-2', winner: 'فرنسا' },
    { edition: 'مونديال قطر 2022', round: 'نصف النهائي', home: 'الأرجنتين', away: 'كرواتيا', score: '3-0', winner: 'الأرجنتين' },
    { edition: 'مونديال قطر 2022', round: 'نصف النهائي', home: 'فرنسا', away: 'المغرب', score: '2-0', winner: 'فرنسا' },
    { edition: 'مونديال قطر 2022', round: 'مباراة المركز الثالث', home: 'كرواتيا', away: 'المغرب', score: '2-1', winner: 'كرواتيا' },
    { edition: 'مونديال قطر 2022', round: 'النهائي', home: 'الأرجنتين', away: 'فرنسا', score: '3-3', winner: 'الأرجنتين', shootout: '4-2' },
    { edition: 'مونديال روسيا 2018', round: 'دور الـ١٦', home: 'فرنسا', away: 'الأرجنتين', score: '4-3', winner: 'فرنسا' },
    { edition: 'مونديال روسيا 2018', round: 'دور الـ١٦', home: 'الأوروغواي', away: 'البرتغال', score: '2-1', winner: 'الأوروغواي' },
    { edition: 'مونديال روسيا 2018', round: 'دور الـ١٦', home: 'البرازيل', away: 'المكسيك', score: '2-0', winner: 'البرازيل' },
    { edition: 'مونديال روسيا 2018', round: 'دور الـ١٦', home: 'بلجيكا', away: 'اليابان', score: '3-2', winner: 'بلجيكا' },
    { edition: 'مونديال روسيا 2018', round: 'دور الـ١٦', home: 'السويد', away: 'سويسرا', score: '1-0', winner: 'السويد' },
    { edition: 'مونديال روسيا 2018', round: 'دور الـ١٦', home: 'إنجلترا', away: 'كولومبيا', score: '1-1', winner: 'إنجلترا', shootout: '4-3' },
    { edition: 'مونديال روسيا 2018', round: 'ربع النهائي', home: 'الأوروغواي', away: 'فرنسا', score: '0-2', winner: 'فرنسا' },
    { edition: 'مونديال روسيا 2018', round: 'ربع النهائي', home: 'البرازيل', away: 'بلجيكا', score: '1-2', winner: 'بلجيكا' },
    { edition: 'مونديال روسيا 2018', round: 'ربع النهائي', home: 'السويد', away: 'إنجلترا', score: '0-2', winner: 'إنجلترا' },
    { edition: 'مونديال روسيا 2018', round: 'نصف النهائي', home: 'فرنسا', away: 'بلجيكا', score: '1-0', winner: 'فرنسا' },
    { edition: 'مونديال روسيا 2018', round: 'نصف النهائي', home: 'إنجلترا', away: 'كرواتيا', score: '1-2', winner: 'كرواتيا' },
    { edition: 'مونديال روسيا 2018', round: 'مباراة المركز الثالث', home: 'بلجيكا', away: 'إنجلترا', score: '2-0', winner: 'بلجيكا' },
    { edition: 'مونديال روسيا 2018', round: 'النهائي', home: 'فرنسا', away: 'كرواتيا', score: '4-2', winner: 'فرنسا' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'البرازيل', away: 'تشيلي', score: '1-1', winner: 'البرازيل', shootout: '3-2' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'كولومبيا', away: 'الأوروغواي', score: '2-0', winner: 'كولومبيا' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'هولندا', away: 'المكسيك', score: '2-1', winner: 'هولندا' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'كوستاريكا', away: 'اليونان', score: '1-1', winner: 'كوستاريكا', shootout: '5-3' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'فرنسا', away: 'نيجيريا', score: '2-0', winner: 'فرنسا' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'ألمانيا', away: 'الجزائر', score: '2-1', winner: 'ألمانيا' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'الأرجنتين', away: 'سويسرا', score: '1-0', winner: 'الأرجنتين' },
    { edition: 'مونديال البرازيل 2014', round: 'دور الـ١٦', home: 'بلجيكا', away: 'أمريكا', score: '2-1', winner: 'بلجيكا' },
    { edition: 'مونديال البرازيل 2014', round: 'ربع النهائي', home: 'البرازيل', away: 'كولومبيا', score: '2-1', winner: 'البرازيل' },
    { edition: 'مونديال البرازيل 2014', round: 'ربع النهائي', home: 'هولندا', away: 'كوستاريكا', score: '0-0', winner: 'هولندا', shootout: '4-3' },
    { edition: 'مونديال البرازيل 2014', round: 'ربع النهائي', home: 'فرنسا', away: 'ألمانيا', score: '0-1', winner: 'ألمانيا' },
    { edition: 'مونديال البرازيل 2014', round: 'ربع النهائي', home: 'الأرجنتين', away: 'بلجيكا', score: '1-0', winner: 'الأرجنتين' },
    { edition: 'مونديال البرازيل 2014', round: 'نصف النهائي', home: 'البرازيل', away: 'ألمانيا', score: '1-7', winner: 'ألمانيا' },
    { edition: 'مونديال البرازيل 2014', round: 'نصف النهائي', home: 'هولندا', away: 'الأرجنتين', score: '0-0', winner: 'الأرجنتين', shootout: '4-2' },
    { edition: 'مونديال البرازيل 2014', round: 'مباراة المركز الثالث', home: 'البرازيل', away: 'هولندا', score: '0-3', winner: 'هولندا' },
    { edition: 'مونديال البرازيل 2014', round: 'النهائي', home: 'ألمانيا', away: 'الأرجنتين', score: '1-0', winner: 'ألمانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'الأوروغواي', away: 'كوريا الجنوبية', score: '2-1', winner: 'الأوروغواي' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'أمريكا', away: 'غانا', score: '1-2', winner: 'غانا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'ألمانيا', away: 'إنجلترا', score: '4-1', winner: 'ألمانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'الأرجنتين', away: 'المكسيك', score: '3-1', winner: 'الأرجنتين' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'هولندا', away: 'سلوفاكيا', score: '2-1', winner: 'هولندا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'البرازيل', away: 'تشيلي', score: '3-0', winner: 'البرازيل' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'باراغواي', away: 'اليابان', score: '0-0', winner: 'باراغواي', shootout: '5-3' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'دور الـ١٦', home: 'إسبانيا', away: 'البرتغال', score: '1-0', winner: 'إسبانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'ربع النهائي', home: 'هولندا', away: 'البرازيل', score: '2-1', winner: 'هولندا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'ربع النهائي', home: 'الأوروغواي', away: 'غانا', score: '1-1', winner: 'الأوروغواي', shootout: '4-2' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'ربع النهائي', home: 'ألمانيا', away: 'الأرجنتين', score: '4-0', winner: 'ألمانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'ربع النهائي', home: 'إسبانيا', away: 'باراغواي', score: '1-0', winner: 'إسبانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'نصف النهائي', home: 'هولندا', away: 'الأوروغواي', score: '3-2', winner: 'هولندا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'نصف النهائي', home: 'إسبانيا', away: 'ألمانيا', score: '1-0', winner: 'إسبانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'مباراة المركز الثالث', home: 'ألمانيا', away: 'الأوروغواي', score: '3-2', winner: 'ألمانيا' },
    { edition: 'مونديال جنوب أفريقيا 2010', round: 'النهائي', home: 'إسبانيا', away: 'هولندا', score: '1-0', winner: 'إسبانيا' },
    { edition: 'مونديال ألمانيا 2006', round: 'دور الـ١٦', home: 'ألمانيا', away: 'السويد', score: '2-0', winner: 'ألمانيا' },
    { edition: 'مونديال ألمانيا 2006', round: 'دور الـ١٦', home: 'إنجلترا', away: 'الإكوادور', score: '1-0', winner: 'إنجلترا' },
    { edition: 'مونديال ألمانيا 2006', round: 'دور الـ١٦', home: 'البرتغال', away: 'هولندا', score: '1-0', winner: 'البرتغال' },
    { edition: 'مونديال ألمانيا 2006', round: 'دور الـ١٦', home: 'البرازيل', away: 'غانا', score: '3-0', winner: 'البرازيل' },
    { edition: 'مونديال ألمانيا 2006', round: 'دور الـ١٦', home: 'فرنسا', away: 'إسبانيا', score: '3-1', winner: 'فرنسا' },
    { edition: 'مونديال ألمانيا 2006', round: 'ربع النهائي', home: 'ألمانيا', away: 'الأرجنتين', score: '1-1', winner: 'ألمانيا', shootout: '4-2' },
    { edition: 'مونديال ألمانيا 2006', round: 'ربع النهائي', home: 'إنجلترا', away: 'البرتغال', score: '0-0', winner: 'البرتغال', shootout: '3-1' },
    { edition: 'مونديال ألمانيا 2006', round: 'ربع النهائي', home: 'إيطاليا', away: 'أوكرانيا', score: '3-0', winner: 'إيطاليا' },
    { edition: 'مونديال ألمانيا 2006', round: 'ربع النهائي', home: 'فرنسا', away: 'البرازيل', score: '1-0', winner: 'فرنسا' },
    { edition: 'مونديال ألمانيا 2006', round: 'نصف النهائي', home: 'ألمانيا', away: 'إيطاليا', score: '0-2', winner: 'إيطاليا' },
    { edition: 'مونديال ألمانيا 2006', round: 'نصف النهائي', home: 'البرتغال', away: 'فرنسا', score: '0-1', winner: 'فرنسا' },
    { edition: 'مونديال ألمانيا 2006', round: 'مباراة المركز الثالث', home: 'ألمانيا', away: 'البرتغال', score: '3-1', winner: 'ألمانيا' },
    { edition: 'مونديال ألمانيا 2006', round: 'النهائي', home: 'إيطاليا', away: 'فرنسا', score: '1-1', winner: 'إيطاليا', shootout: '5-3' },
  ],
};

/**
 * Read on 2026-11-29. Only matches whose score the source states: its 1998,
 * 2002 and 2006 World Cups are summarised in prose — goals conceded, points
 * earned — with no scorelines, so no question is built from them.
 */
export const SAUDI_NATIONAL_TEAM: TournamentRecord = {
  scopeKey: 'saudi-national-team',
  name: 'المنتخب السعودي',
  source: 'https://en.wikipedia.org/wiki/Saudi_Arabia_national_football_team',
  subject: 'السعودية',
  matches: [
    { edition: 'كأس آسيا 1984', round: 'النهائي', home: 'السعودية', away: 'الصين', score: '2-0', winner: 'السعودية' },
    { edition: 'كأس آسيا 1988', round: 'النهائي', home: 'السعودية', away: 'كوريا الجنوبية', score: '0-0', winner: 'السعودية', shootout: '4-3' },
    { edition: 'كأس آسيا 1992', round: 'النهائي', home: 'السعودية', away: 'اليابان', score: '0-1', winner: 'اليابان' },
    { edition: 'كأس آسيا 1996', round: 'النهائي', home: 'السعودية', away: 'الإمارات', score: '0-0', winner: 'السعودية', shootout: '4-2' },
    { edition: 'كأس آسيا 2000', round: 'النهائي', home: 'السعودية', away: 'اليابان', score: '0-1', winner: 'اليابان' },
    { edition: 'كأس آسيا 2007', round: 'النهائي', home: 'السعودية', away: 'العراق', score: '0-1', winner: 'العراق' },
    { edition: 'مونديال 1994', round: 'دور الـ16', home: 'السعودية', away: 'السويد', score: '1-3', winner: 'السويد' },
    { edition: 'مونديال 2018', round: 'دور المجموعات', home: 'السعودية', away: 'روسيا', score: '0-5', winner: 'روسيا' },
    { edition: 'مونديال 2018', round: 'دور المجموعات', home: 'السعودية', away: 'الأوروغواي', score: '0-1', winner: 'الأوروغواي' },
    { edition: 'مونديال 2018', round: 'دور المجموعات', home: 'السعودية', away: 'مصر', score: '2-1', winner: 'السعودية' },
    { edition: 'مونديال 2022', round: 'دور المجموعات', home: 'السعودية', away: 'الأرجنتين', score: '2-1', winner: 'السعودية' },
    { edition: 'مونديال 2022', round: 'دور المجموعات', home: 'السعودية', away: 'بولندا', score: '0-2', winner: 'بولندا' },
    { edition: 'مونديال 2022', round: 'دور المجموعات', home: 'السعودية', away: 'المكسيك', score: '1-2', winner: 'المكسيك' },
  ],
};

export const TOURNAMENT_RECORDS: readonly TournamentRecord[] = [
  WORLD_CUP,
  SAUDI_NATIONAL_TEAM,
];

export const tournamentForScope = (
  scopeKey: string | undefined,
): TournamentRecord | undefined =>
  TOURNAMENT_RECORDS.find((record) => record.scopeKey === scopeKey);

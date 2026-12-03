/**
 * An individual award, year by year: who took it and where he was playing.
 *
 * Its own shape rather than a league's, because an award belongs to a person
 * and a year, not to a table and a season — and a year it was not given is a
 * year with no answer, which a league never has.
 */

export interface AwardYear {
  year: number;
  player: string;
  club: string;
}

export interface AwardRecord {
  scopeKey: string;
  /** As a question names it: «الكرة الذهبية». */
  name: string;
  source: string;
  years: readonly AwardYear[];
}

const a = (year: number, player: string, club: string): AwardYear => ({
  year,
  player,
  club,
});

/**
 * Read on 2026-11-29. 2020 is absent: the award was not given that year, so
 * the year has no answer and is not asked.
 */
export const BALLON_DOR: AwardRecord = {
  scopeKey: 'football-legends',
  name: 'الكرة الذهبية',
  source: 'https://en.wikipedia.org/wiki/Ballon_d%27Or',
  years: [
    a(1990, 'لوثار ماتيوس', 'إنتر ميلان'),
    a(1991, 'بابان', 'مارسيليا'),
    a(1992, 'فان باستن', 'ميلان'),
    a(1993, 'روبرتو باجيو', 'يوفنتوس'),
    a(1994, 'ستويتشكوف', 'برشلونة'),
    a(1995, 'جورج وياه', 'ميلان'),
    a(1996, 'ماتياس زامر', 'بوروسيا دورتموند'),
    a(1997, 'رونالدو', 'إنتر ميلان'),
    a(1998, 'زين الدين زيدان', 'يوفنتوس'),
    a(1999, 'ريفالدو', 'برشلونة'),
    a(2000, 'لويس فيغو', 'ريال مدريد'),
    a(2001, 'مايكل أوين', 'ليفربول'),
    a(2002, 'رونالدو', 'ريال مدريد'),
    a(2003, 'نيدفيد', 'يوفنتوس'),
    a(2004, 'شيفتشينكو', 'ميلان'),
    a(2005, 'رونالدينيو', 'برشلونة'),
    a(2006, 'كانافارو', 'ريال مدريد'),
    a(2007, 'كاكا', 'ميلان'),
    a(2008, 'كريستيانو رونالدو', 'مانشستر يونايتد'),
    a(2009, 'ليونيل ميسي', 'برشلونة'),
    a(2010, 'ليونيل ميسي', 'برشلونة'),
    a(2011, 'ليونيل ميسي', 'برشلونة'),
    a(2012, 'ليونيل ميسي', 'برشلونة'),
    a(2013, 'كريستيانو رونالدو', 'ريال مدريد'),
    a(2014, 'كريستيانو رونالدو', 'ريال مدريد'),
    a(2015, 'ليونيل ميسي', 'برشلونة'),
    a(2016, 'كريستيانو رونالدو', 'ريال مدريد'),
    a(2017, 'كريستيانو رونالدو', 'ريال مدريد'),
    a(2018, 'لوكا مودريتش', 'ريال مدريد'),
    a(2019, 'ليونيل ميسي', 'برشلونة'),
    a(2021, 'ليونيل ميسي', 'باريس سان جيرمان'),
    a(2022, 'كريم بنزيما', 'ريال مدريد'),
    a(2023, 'ليونيل ميسي', 'إنتر ميامي'),
    a(2024, 'رودري', 'مانشستر سيتي'),
    a(2025, 'عثمان ديمبيلي', 'باريس سان جيرمان'),
  ],
};

export const AWARD_RECORDS: readonly AwardRecord[] = [BALLON_DOR];

export const awardForScope = (
  scopeKey: string | undefined,
): AwardRecord | undefined =>
  AWARD_RECORDS.find((award) => award.scopeKey === scopeKey);

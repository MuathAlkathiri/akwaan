/**
 * What a cup's finals recorded: who met whom, how it ended, and where.
 *
 * A league is a table and a cup is a match, so they need different rows even
 * though both end in a champion. Keeping them apart is what lets a cup
 * question ask about a ground or a shootout, which a league never has.
 */

export interface CupFinal {
  /** As a question names it: '2005' for the Champions League, '2014' for a Super Cup. */
  edition: string;
  winner: string;
  opponent: string;
  /** The score when play ended. Absent where the source states none. */
  score?: string;
  /** Present only where it went to penalties. */
  shootout?: string;
  venue?: string;
  city?: string;
  /** Where the cup changed its name, what it was called that year. */
  calledThen?: string;
}

export interface CupRecord {
  scopeKey: string;
  /** The default name a question uses: «أبطال أوروبا». */
  name: string;
  source: string;
  finals: readonly CupFinal[];
}


/**
 * Read on 2026-11-29. The Champions League name began in 1992-93; the three
 * finals before it were the European Cup, and `calledThen` carries that so a
 * 1991 final is not called by a name it never had.
 */
export const CHAMPIONS_LEAGUE: CupRecord = {
  scopeKey: 'champions-league',
  name: 'أبطال أوروبا',
  source: 'https://en.wikipedia.org/wiki/List_of_European_Cup_and_UEFA_Champions_League_finals',
  finals: [
    { edition: '1990', winner: 'ميلان', opponent: 'بنفيكا', score: '1-0', venue: 'براتر', city: 'فيينا', calledThen: 'كأس أوروبا' },
    { edition: '1991', winner: 'النجم الأحمر', opponent: 'مارسيليا', score: '0-0', shootout: '5-3', venue: 'سان نيكولا', city: 'باري', calledThen: 'كأس أوروبا' },
    { edition: '1992', winner: 'برشلونة', opponent: 'سامبدوريا', score: '1-0', venue: 'ويمبلي', city: 'لندن', calledThen: 'كأس أوروبا' },
    { edition: '1993', winner: 'مارسيليا', opponent: 'ميلان', score: '1-0', venue: 'الأولمبي', city: 'ميونخ' },
    { edition: '1994', winner: 'ميلان', opponent: 'برشلونة', score: '4-0', venue: 'الأولمبي', city: 'أثينا' },
    { edition: '1995', winner: 'أياكس', opponent: 'ميلان', score: '1-0', venue: 'إرنست هابل', city: 'فيينا' },
    { edition: '1996', winner: 'يوفنتوس', opponent: 'أياكس', score: '1-1', shootout: '4-2', venue: 'الأولمبيكو', city: 'روما' },
    { edition: '1997', winner: 'بوروسيا دورتموند', opponent: 'يوفنتوس', score: '3-1', venue: 'الأولمبي', city: 'ميونخ' },
    { edition: '1998', winner: 'ريال مدريد', opponent: 'يوفنتوس', score: '1-0', venue: 'أمستردام أرينا', city: 'أمستردام' },
    { edition: '1999', winner: 'مانشستر يونايتد', opponent: 'بايرن ميونخ', score: '2-1', venue: 'كامب نو', city: 'برشلونة' },
    { edition: '2000', winner: 'ريال مدريد', opponent: 'فالنسيا', score: '3-0', venue: 'ستاد دو فرانس', city: 'سان دوني' },
    { edition: '2001', winner: 'بايرن ميونخ', opponent: 'فالنسيا', score: '1-1', shootout: '5-4', venue: 'سان سيرو', city: 'ميلانو' },
    { edition: '2002', winner: 'ريال مدريد', opponent: 'باير ليفركوزن', score: '2-1', venue: 'هامبدن بارك', city: 'غلاسكو' },
    { edition: '2003', winner: 'ميلان', opponent: 'يوفنتوس', score: '0-0', shootout: '3-2', venue: 'أولد ترافورد', city: 'مانشستر' },
    { edition: '2004', winner: 'بورتو', opponent: 'موناكو', score: '3-0', venue: 'أرينا أوف شالكه', city: 'غيلسنكيرشن' },
    { edition: '2005', winner: 'ليفربول', opponent: 'ميلان', score: '3-3', shootout: '3-2', venue: 'أتاتورك الأولمبي', city: 'إسطنبول' },
    { edition: '2006', winner: 'برشلونة', opponent: 'أرسنال', score: '2-1', venue: 'ستاد دو فرانس', city: 'سان دوني' },
    { edition: '2007', winner: 'ميلان', opponent: 'ليفربول', score: '2-1', venue: 'الأولمبي', city: 'أثينا' },
    { edition: '2008', winner: 'مانشستر يونايتد', opponent: 'تشيلسي', score: '1-1', shootout: '6-5', venue: 'لوجنيكي', city: 'موسكو' },
    { edition: '2009', winner: 'برشلونة', opponent: 'مانشستر يونايتد', score: '2-0', venue: 'الأولمبيكو', city: 'روما' },
    { edition: '2010', winner: 'إنتر ميلان', opponent: 'بايرن ميونخ', score: '2-0', venue: 'سانتياغو برنابيو', city: 'مدريد' },
    { edition: '2011', winner: 'برشلونة', opponent: 'مانشستر يونايتد', score: '3-1', venue: 'ويمبلي', city: 'لندن' },
    { edition: '2012', winner: 'تشيلسي', opponent: 'بايرن ميونخ', score: '1-1', shootout: '4-3', venue: 'أليانز أرينا', city: 'ميونخ' },
    { edition: '2013', winner: 'بايرن ميونخ', opponent: 'بوروسيا دورتموند', score: '2-1', venue: 'ويمبلي', city: 'لندن' },
    { edition: '2014', winner: 'ريال مدريد', opponent: 'أتلتيكو مدريد', score: '4-1', venue: 'استاد النور', city: 'لشبونة' },
    { edition: '2015', winner: 'برشلونة', opponent: 'يوفنتوس', score: '3-1', venue: 'الأولمبي', city: 'برلين' },
    { edition: '2016', winner: 'ريال مدريد', opponent: 'أتلتيكو مدريد', score: '1-1', shootout: '5-3', venue: 'سان سيرو', city: 'ميلانو' },
    { edition: '2017', winner: 'ريال مدريد', opponent: 'يوفنتوس', score: '4-1', venue: 'الألفية', city: 'كارديف' },
    { edition: '2018', winner: 'ريال مدريد', opponent: 'ليفربول', score: '3-1', venue: 'أولمبيسكي', city: 'كييف' },
    { edition: '2019', winner: 'ليفربول', opponent: 'توتنهام', score: '2-0', venue: 'ميتروبوليتانو', city: 'مدريد' },
    { edition: '2020', winner: 'بايرن ميونخ', opponent: 'باريس سان جيرمان', score: '1-0', venue: 'استاد النور', city: 'لشبونة' },
    { edition: '2021', winner: 'تشيلسي', opponent: 'مانشستر سيتي', score: '1-0', venue: 'التنين', city: 'بورتو' },
    { edition: '2022', winner: 'ريال مدريد', opponent: 'ليفربول', score: '1-0', venue: 'ستاد دو فرانس', city: 'سان دوني' },
    { edition: '2023', winner: 'مانشستر سيتي', opponent: 'إنتر ميلان', score: '1-0', venue: 'أتاتورك الأولمبي', city: 'إسطنبول' },
    { edition: '2024', winner: 'ريال مدريد', opponent: 'بوروسيا دورتموند', score: '2-0', venue: 'ويمبلي', city: 'لندن' },
    { edition: '2025', winner: 'باريس سان جيرمان', opponent: 'إنتر ميلان', score: '5-0', venue: 'أليانز أرينا', city: 'ميونخ' },
    { edition: '2026', winner: 'باريس سان جيرمان', opponent: 'أرسنال', score: '1-1', shootout: '4-3', venue: 'بوشكاش أرينا', city: 'بودابست' },
  ],
};

/**
 * Read on 2026-11-29 from the match list, not the competition page: that page
 * states outright that its pairings were matched from a per-club table and
 * are inferred, and it carries scores for four years only.
 *
 * 1990-1997 were played over two legs. The list gives two scores without
 * saying which club was at home in which, so those years carry a winner and
 * an opponent and no score: an aggregate worked out from a guess is worse
 * than none.
 */
export const UEFA_SUPER_CUP: CupRecord = {
  scopeKey: 'uefa-super-cup',
  name: 'السوبر الأوروبي',
  source: 'https://en.wikipedia.org/wiki/List_of_UEFA_Super_Cup_matches',
  finals: [
    { edition: '1990', winner: 'ميلان', opponent: 'سامبدوريا' },
    { edition: '1991', winner: 'مانشستر يونايتد', opponent: 'النجم الأحمر', score: '1-0' },
    { edition: '1992', winner: 'برشلونة', opponent: 'فيردر بريمن' },
    { edition: '1993', winner: 'بارما', opponent: 'ميلان' },
    { edition: '1994', winner: 'ميلان', opponent: 'أرسنال' },
    { edition: '1995', winner: 'أياكس', opponent: 'سرقسطة' },
    { edition: '1996', winner: 'يوفنتوس', opponent: 'باريس سان جيرمان' },
    { edition: '1997', winner: 'برشلونة', opponent: 'بوروسيا دورتموند' },
    { edition: '1998', winner: 'تشيلسي', opponent: 'ريال مدريد', score: '1-0' },
    { edition: '1999', winner: 'لاتسيو', opponent: 'مانشستر يونايتد', score: '1-0' },
    { edition: '2000', winner: 'غلطة سراي', opponent: 'ريال مدريد', score: '2-1' },
    { edition: '2001', winner: 'ليفربول', opponent: 'بايرن ميونخ', score: '3-2' },
    { edition: '2002', winner: 'ريال مدريد', opponent: 'فينورد', score: '3-1' },
    { edition: '2003', winner: 'ميلان', opponent: 'بورتو', score: '1-0' },
    { edition: '2004', winner: 'فالنسيا', opponent: 'بورتو', score: '2-1' },
    { edition: '2005', winner: 'ليفربول', opponent: 'تسيسكا موسكو', score: '3-1' },
    { edition: '2006', winner: 'إشبيلية', opponent: 'برشلونة', score: '3-0' },
    { edition: '2007', winner: 'ميلان', opponent: 'إشبيلية', score: '3-1' },
    { edition: '2008', winner: 'زينيت', opponent: 'مانشستر يونايتد', score: '2-1' },
    { edition: '2009', winner: 'برشلونة', opponent: 'شاختار دونيتسك', score: '1-0' },
    { edition: '2010', winner: 'أتلتيكو مدريد', opponent: 'إنتر ميلان', score: '2-0' },
    { edition: '2011', winner: 'برشلونة', opponent: 'بورتو', score: '2-0' },
    { edition: '2012', winner: 'أتلتيكو مدريد', opponent: 'تشيلسي', score: '4-1' },
    { edition: '2013', winner: 'بايرن ميونخ', opponent: 'تشيلسي', score: '2-2', shootout: '5-4' },
    { edition: '2014', winner: 'ريال مدريد', opponent: 'إشبيلية', score: '2-0' },
    { edition: '2015', winner: 'برشلونة', opponent: 'إشبيلية', score: '5-4' },
    { edition: '2016', winner: 'ريال مدريد', opponent: 'إشبيلية', score: '3-2' },
    { edition: '2017', winner: 'ريال مدريد', opponent: 'مانشستر يونايتد', score: '2-1' },
    { edition: '2018', winner: 'أتلتيكو مدريد', opponent: 'ريال مدريد', score: '4-2' },
    { edition: '2019', winner: 'ليفربول', opponent: 'تشيلسي', score: '2-2', shootout: '5-4' },
    { edition: '2020', winner: 'بايرن ميونخ', opponent: 'إشبيلية', score: '2-1' },
    { edition: '2021', winner: 'تشيلسي', opponent: 'فياريال', score: '1-1', shootout: '6-5' },
    { edition: '2022', winner: 'ريال مدريد', opponent: 'آينتراخت فرانكفورت', score: '2-0' },
    { edition: '2023', winner: 'مانشستر سيتي', opponent: 'إشبيلية', score: '1-1', shootout: '5-4' },
    { edition: '2024', winner: 'ريال مدريد', opponent: 'أتلانتا', score: '2-0' },
    { edition: '2025', winner: 'باريس سان جيرمان', opponent: 'توتنهام', score: '2-2', shootout: '4-3' },
    { edition: '2026', winner: 'باريس سان جيرمان', opponent: 'أستون فيلا', score: '2-1' },
  ],
};

export const CUP_RECORDS: readonly CupRecord[] = [
  CHAMPIONS_LEAGUE,
  UEFA_SUPER_CUP,
];

export const cupForScope = (scopeKey: string | undefined): CupRecord | undefined =>
  CUP_RECORDS.find((cup) => cup.scopeKey === scopeKey);

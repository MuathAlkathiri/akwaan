/**
 * Final World Cup group tables, read from each tournament's Wikipedia article
 * on 2026-11-29 and reviewed by the owner.
 *
 * This is the one football material the engine may draw from on its own,
 * because a group table is small, closed and checkable: four rows, and the
 * drawing and its answer come from the same four rows, so a composed item is
 * correct by construction the way a puzzle is. Everything else about football
 * — a bracket, a scoreline, who scored — is imported from reviewed rows
 * instead (see `import-reviewed-questions`).
 *
 * The 2014 Group D table is absent on purpose: its source does not state
 * Costa Rica's final points, and a table with a guessed row is worse than no
 * table at all.
 */

export interface GroupStanding {
  team: string;
  points: number;
  /** Goal difference, as the table shows it. */
  difference: number;
}

export interface WorldCupGroup {
  year: number;
  /** The host, in Arabic, as the drawing names it. */
  host: string;
  letter: string;
  /** Four teams in finishing order. */
  table: readonly GroupStanding[];
}

const g = (
  team: string,
  points: number,
  difference: number,
): GroupStanding => ({ team, points, difference });

export const WORLD_CUP_GROUPS: readonly WorldCupGroup[] = [
  { year: 2022, host: 'قطر', letter: 'A', table: [g('هولندا', 7, 4), g('السنغال', 6, 1), g('الإكوادور', 4, 1), g('قطر', 0, -6)] },
  { year: 2022, host: 'قطر', letter: 'B', table: [g('إنجلترا', 7, 7), g('أمريكا', 5, 1), g('إيران', 3, -3), g('ويلز', 1, -5)] },
  { year: 2022, host: 'قطر', letter: 'C', table: [g('الأرجنتين', 6, 3), g('بولندا', 4, 0), g('المكسيك', 4, -1), g('السعودية', 3, -2)] },
  { year: 2022, host: 'قطر', letter: 'D', table: [g('فرنسا', 6, 3), g('أستراليا', 6, -1), g('تونس', 4, 0), g('الدنمارك', 1, -2)] },
  { year: 2022, host: 'قطر', letter: 'E', table: [g('اليابان', 6, 1), g('إسبانيا', 4, 6), g('ألمانيا', 4, 1), g('كوستاريكا', 3, -8)] },
  { year: 2022, host: 'قطر', letter: 'F', table: [g('المغرب', 7, 3), g('كرواتيا', 5, 3), g('بلجيكا', 4, -1), g('كندا', 0, -5)] },
  { year: 2022, host: 'قطر', letter: 'G', table: [g('البرازيل', 6, 2), g('سويسرا', 6, 1), g('الكاميرون', 4, 0), g('صربيا', 1, -3)] },
  { year: 2022, host: 'قطر', letter: 'H', table: [g('البرتغال', 6, 2), g('كوريا الجنوبية', 4, 0), g('الأوروغواي', 4, 0), g('غانا', 3, -2)] },

  { year: 2018, host: 'روسيا', letter: 'A', table: [g('الأوروغواي', 9, 5), g('روسيا', 6, 4), g('السعودية', 3, -5), g('مصر', 0, -4)] },
  { year: 2018, host: 'روسيا', letter: 'B', table: [g('إسبانيا', 5, 1), g('البرتغال', 5, 1), g('إيران', 4, 0), g('المغرب', 1, -2)] },
  { year: 2018, host: 'روسيا', letter: 'C', table: [g('فرنسا', 7, 2), g('الدنمارك', 5, 1), g('بيرو', 3, 0), g('أستراليا', 1, -3)] },
  { year: 2018, host: 'روسيا', letter: 'D', table: [g('كرواتيا', 9, 6), g('الأرجنتين', 4, -2), g('نيجيريا', 3, -1), g('آيسلندا', 1, -3)] },
  { year: 2018, host: 'روسيا', letter: 'E', table: [g('البرازيل', 7, 4), g('سويسرا', 5, 1), g('صربيا', 3, -2), g('كوستاريكا', 1, -3)] },
  { year: 2018, host: 'روسيا', letter: 'F', table: [g('السويد', 6, 3), g('المكسيك', 6, -1), g('كوريا الجنوبية', 3, 0), g('ألمانيا', 3, -2)] },
  { year: 2018, host: 'روسيا', letter: 'G', table: [g('بلجيكا', 9, 7), g('إنجلترا', 6, 5), g('تونس', 3, -3), g('بنما', 0, -9)] },
  { year: 2018, host: 'روسيا', letter: 'H', table: [g('كولومبيا', 6, 3), g('اليابان', 4, 0), g('السنغال', 4, 0), g('بولندا', 3, -3)] },

  { year: 2014, host: 'البرازيل', letter: 'A', table: [g('البرازيل', 7, 5), g('المكسيك', 7, 3), g('كرواتيا', 3, 0), g('الكاميرون', 0, -8)] },
  { year: 2014, host: 'البرازيل', letter: 'B', table: [g('هولندا', 9, 7), g('تشيلي', 6, 2), g('إسبانيا', 3, -3), g('أستراليا', 0, -6)] },
  { year: 2014, host: 'البرازيل', letter: 'C', table: [g('كولومبيا', 9, 7), g('اليونان', 4, -2), g('ساحل العاج', 3, -1), g('اليابان', 1, -4)] },
  { year: 2014, host: 'البرازيل', letter: 'E', table: [g('فرنسا', 7, 6), g('سويسرا', 6, 1), g('الإكوادور', 4, 0), g('هندوراس', 0, -7)] },
  { year: 2014, host: 'البرازيل', letter: 'F', table: [g('الأرجنتين', 9, 3), g('نيجيريا', 4, 0), g('البوسنة', 3, 0), g('إيران', 1, -3)] },
  { year: 2014, host: 'البرازيل', letter: 'G', table: [g('ألمانيا', 7, 5), g('أمريكا', 4, 0), g('البرتغال', 4, -3), g('غانا', 1, -2)] },
  { year: 2014, host: 'البرازيل', letter: 'H', table: [g('بلجيكا', 9, 3), g('الجزائر', 4, 1), g('روسيا', 2, -1), g('كوريا الجنوبية', 1, -3)] },

  { year: 2010, host: 'جنوب أفريقيا', letter: 'A', table: [g('الأوروغواي', 7, 4), g('المكسيك', 4, 1), g('جنوب أفريقيا', 4, -2), g('فرنسا', 1, -3)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'B', table: [g('الأرجنتين', 9, 6), g('كوريا الجنوبية', 4, -1), g('اليونان', 3, -3), g('نيجيريا', 1, -2)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'C', table: [g('أمريكا', 5, 1), g('إنجلترا', 5, 1), g('سلوفينيا', 4, 0), g('الجزائر', 1, -2)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'D', table: [g('ألمانيا', 6, 4), g('غانا', 4, 0), g('أستراليا', 4, -3), g('صربيا', 3, -1)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'E', table: [g('هولندا', 9, 4), g('اليابان', 6, 2), g('الدنمارك', 3, -3), g('الكاميرون', 0, -3)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'F', table: [g('باراغواي', 5, 2), g('سلوفاكيا', 4, -1), g('نيوزيلندا', 3, 0), g('إيطاليا', 2, -1)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'G', table: [g('البرازيل', 7, 3), g('البرتغال', 5, 7), g('ساحل العاج', 4, 1), g('كوريا الشمالية', 0, -11)] },
  { year: 2010, host: 'جنوب أفريقيا', letter: 'H', table: [g('إسبانيا', 6, 2), g('تشيلي', 6, 1), g('سويسرا', 4, 0), g('هندوراس', 1, -3)] },

  { year: 2006, host: 'ألمانيا', letter: 'A', table: [g('ألمانيا', 9, 6), g('الإكوادور', 6, 2), g('بولندا', 3, -2), g('كوستاريكا', 0, -6)] },
  { year: 2006, host: 'ألمانيا', letter: 'B', table: [g('إنجلترا', 7, 3), g('السويد', 5, 1), g('باراغواي', 3, 0), g('ترينيداد وتوباغو', 1, -4)] },
  { year: 2006, host: 'ألمانيا', letter: 'C', table: [g('الأرجنتين', 7, 7), g('هولندا', 7, 2), g('ساحل العاج', 3, -1), g('صربيا والجبل الأسود', 0, -8)] },
  { year: 2006, host: 'ألمانيا', letter: 'D', table: [g('البرتغال', 9, 4), g('المكسيك', 4, 1), g('أنغولا', 2, -1), g('إيران', 1, -4)] },
  { year: 2006, host: 'ألمانيا', letter: 'E', table: [g('إيطاليا', 7, 4), g('غانا', 6, 1), g('التشيك', 3, -1), g('أمريكا', 1, -4)] },
  { year: 2006, host: 'ألمانيا', letter: 'F', table: [g('البرازيل', 9, 6), g('أستراليا', 4, 0), g('كرواتيا', 2, -1), g('اليابان', 1, -5)] },
  { year: 2006, host: 'ألمانيا', letter: 'G', table: [g('سويسرا', 7, 4), g('فرنسا', 5, 2), g('كوريا الجنوبية', 4, -1), g('توغو', 0, -5)] },
  { year: 2006, host: 'ألمانيا', letter: 'H', table: [g('إسبانيا', 9, 7), g('أوكرانيا', 6, 1), g('تونس', 1, -3), g('السعودية', 1, -5)] },
];

/** Sides a room reacts to; used to tell an upset group from a quiet one. */
export const BIG_SIDES = new Set([
  'البرازيل', 'الأرجنتين', 'ألمانيا', 'فرنسا', 'إسبانيا',
  'إيطاليا', 'إنجلترا', 'البرتغال', 'هولندا',
]);

/** A group a big side failed to get out of. */
export const isUpsetGroup = (group: WorldCupGroup): boolean =>
  group.table.slice(2).some((row) => BIG_SIDES.has(row.team));

export const isHostGroup = (group: WorldCupGroup): boolean =>
  group.table.some((row) => row.team === group.host);

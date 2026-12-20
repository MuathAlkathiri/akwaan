/**
 * The 2026 Saudi Super Cup final, Al-Ahli against Al-Nassr, on Wednesday
 * 23 December at 19:00 in Riyadh. From Maghrib that evening (17:30, between
 * Maghrib in Riyadh and in Jeddah) until 06:00 the next morning, `/try`
 * offers their trial in the place of the football one.
 *
 * Riyadh keeps one offset all year (+03:00), so these are fixed instants.
 * The server reads its own clock for every visit, so a phone's clock never
 * decides it, and the page is never cached across the change.
 */
export const SUPER_CUP_2026 = {
  from: new Date("2026-12-23T17:30:00+03:00"),
  until: new Date("2026-12-24T06:00:00+03:00"),
} as const;

export const isSuperCupDay = (now: Date) =>
  now >= SUPER_CUP_2026.from && now < SUPER_CUP_2026.until;

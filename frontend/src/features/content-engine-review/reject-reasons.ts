/**
 * What «جودة ضعيفة» meant (owner, 2026-12-05). Three in four video-games
 * rejections carried that one code and no note, so nobody could tell a
 * missing picture from a boring question. One press records the detail in the
 * rejection's existing explanation; the reason code stays LOW_QUALITY.
 */
export const QUALITY_DETAILS = [
  "بدون صورة",
  "سهل ينحل",
  "غامض",
  "ممل",
  "الفكرة مكررة",
] as const;

export type QualityDetail = (typeof QUALITY_DETAILS)[number];

/** The body of a rejection, with the detail only when one was chosen. */
export function rejectionBody(
  expectedRevision: number,
  reasonCode: string,
  detail?: string | null,
): { expectedRevision: number; reasonCode: string; explanation?: string } {
  const explanation = reasonCode === "LOW_QUALITY" ? detail?.trim() : undefined;
  return { expectedRevision, reasonCode, ...(explanation ? { explanation } : {}) };
}

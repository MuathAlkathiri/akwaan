/**
 * A store-fed family the owner does not like stops by itself (design
 * 2026-12-28): five rejections among its first ten reviewed questions. A
 * question turned down for its picture says nothing about the family.
 */
export const FIRST_REVIEWED = 10;
export const REJECTIONS_TO_STOP = 5;

/** What the owner's screen writes for a missing picture (`reject-reasons.ts`). */
const NO_PICTURE = 'بدون صورة';

/** The review codes as the owner reads them (`CandidateRejectionDto`). */
const REASONS: Record<string, string> = {
  FACTUAL_ERROR: 'معلومة غلط',
  UNSUPPORTED_CLAIM: 'معلومة بدون دليل',
  MECHANIC_MISMATCH: 'ما يناسب التحدي',
  SCOPE_MISMATCH: 'ما يناسب السكوب',
  DUPLICATE: 'مكرر',
  LOW_QUALITY: 'جودة ضعيفة',
  UNSAFE_OR_INAPPROPRIATE: 'غير مناسب',
  OTHER: 'سبب ثاني',
};

export interface ReviewedQuestion {
  rejected: boolean;
  decidedAt: Date;
  question: string;
  reasonCode?: string;
  explanation?: string;
  note?: string;
}

export interface EarlyStop {
  /** Counted questions: ten, or fewer when the fifth rejection came sooner. */
  reviewed: number;
  rejections: Array<{ question: string; reason: string; note?: string }>;
}

const reasonOf = ({ reasonCode, explanation }: ReviewedQuestion): string =>
  explanation?.trim() || REASONS[reasonCode ?? ''] || REASONS.OTHER;

/** Why a family stopped, or null while it has not. */
export function earlyStopOf(
  reviews: readonly ReviewedQuestion[],
): EarlyStop | null {
  const first = reviews
    .filter(
      ({ rejected, explanation }) =>
        !(rejected && explanation?.trim() === NO_PICTURE),
    )
    .sort((a, b) => a.decidedAt.getTime() - b.decidedAt.getTime())
    .slice(0, FIRST_REVIEWED);
  const rejected = first.filter((review) => review.rejected);
  if (rejected.length < REJECTIONS_TO_STOP) return null;
  return {
    reviewed: first.length,
    rejections: rejected.map((review) => ({
      question: review.question,
      reason: reasonOf(review),
      ...(review.note?.trim() ? { note: review.note.trim() } : {}),
    })),
  };
}

/** One line for the family's card. */
export function earlyStopReason({ reviewed, rejections }: EarlyStop): string {
  const counts = new Map<string, number>();
  for (const { reason } of rejections)
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  const why = [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => `${reason} (${count})`)
    .join('، ');
  return `وقفت لحالها: انرفض ${rejections.length} من أول ${reviewed} أسئلة. الأسباب: ${why}.`;
}

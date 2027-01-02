import { asksWhichNever, factQuestionOf } from './fact-question';
import { SETTLED_BY_PICTURE_CHECK } from './picture-identity-claims';
import { isTypicalWeightClaim, statesNearWeight } from './typical-weight';

/** One thing the checks could not settle, in the owner's words. */
export interface CheckNote {
  text: string;
  /** Not accepted with the whole batch: the owner accepts it alone. */
  alone: boolean;
}

const NOT_CHECKED = [
  'RETRIEVAL_FAILED',
  'EVIDENCE_RETRIEVER_UNAVAILABLE',
  'CLAIM_LIMIT_REACHED',
];

/**
 * What the owner should know before accepting, beside the sources that
 * disagree (`search-contradiction.ts`). Until 2026-12-29 a question whose
 * facts nobody could prove looked as clean on the cards as a proven one.
 */
export function checkNotesOf(candidate: {
  draft?: unknown;
  factVerification?: unknown;
  qualityEvaluation?: unknown;
}): CheckNote[] {
  const notes: CheckNote[] = [];
  const payload = (
    candidate.draft as {
      answerPayload?: {
        correctOptionId?: unknown;
        options?: Array<{ id?: unknown; label?: { ar?: string } }>;
      };
    } | null
  )?.answerPayload;
  const alsoRight = (
    candidate.qualityEvaluation as { alsoCorrectOptionIds?: unknown } | null
  )?.alsoCorrectOptionIds;
  if (Array.isArray(alsoRight) && Array.isArray(payload?.options)) {
    for (const option of payload.options) {
      if (option.id === payload.correctOptionId) continue;
      if (!alsoRight.includes(option.id)) continue;
      notes.push({
        text: `ممكن فيه جواب ثاني صح: «${option.label?.ar ?? ''}»`,
        alone: true,
      });
    }
  }

  const fact = candidate.factVerification as {
    claims?: Array<{
      claim?: string;
      state?: string;
      reason?: string;
      critical?: boolean;
      evidence?: Array<{ relation?: string; excerpt?: string }>;
    }>;
  } | null;
  const claims = Array.isArray(fact?.claims) ? fact.claims : [];
  const { everyClaimShown, typicalWeightKg } = factQuestionOf(candidate.draft);
  for (const claim of claims) {
    if (claim.critical === false && claim.state === 'CONTRADICTED') {
      // Checked before 2027-01-02, when the clues of «خمّن المخفي» still counted
      // as side details and a weight inside a source's range as a wrong one.
      if (everyClaimShown) {
        const against = (claim.evidence ?? []).filter(
          (row) => row.relation === 'contradicts',
        );
        if (
          typicalWeightKg !== undefined &&
          isTypicalWeightClaim(claim.claim ?? '') &&
          against.length > 0 &&
          against.every((row) =>
            statesNearWeight(row.excerpt ?? '', typicalWeightKg),
          )
        )
          continue;
        notes.push({
          text: `معلومة تظهر للاعبين، والبحث يخالفها: ${claim.claim ?? ''}`,
          alone: true,
        });
        continue;
      }
      notes.push({
        text: `معلومة جانبية ما يعتمد عليها الجواب، والبحث يخالفها: ${claim.claim ?? ''}`,
        alone: false,
      });
    }
  }
  const open = claims.filter(
    (claim) =>
      claim.critical !== false &&
      (claim.state === 'UNSUPPORTED' || claim.state === 'UNRESOLVED') &&
      claim.reason !== SETTLED_BY_PICTURE_CHECK,
  );
  if (!open.length) return notes;
  const before = notes.length;
  const because = (reason: string) =>
    open.some((claim) => claim.reason === reason);
  if (asksWhichNever(factQuestionOf(candidate.draft).prompt)) {
    notes.push({
      text: 'ما فيه إثبات كامل: لازم كل خيار ثاني يكون صار فعلًا، والجواب ما صار أبدًا',
      alone: true,
    });
  }
  if (because('WRITER_DOUBTS_CLAIM')) {
    notes.push({
      text: 'اللي كتب السؤال ما كان متأكد من المعلومة',
      alone: true,
    });
  }
  if (because('ONLY_SOCIAL_SOURCES')) {
    notes.push({
      text: 'ما لقينا إلا منشورات من مواقع التواصل، وما تكفي لحالها',
      alone: true,
    });
  }
  if (notes.length > before) return notes;
  if (because('CHANGING_VALUE_WITHOUT_CURRENT_SOURCE')) {
    notes.push({
      text: 'معلومة تتغير، وما لقينا لها مصدر رسمي أو حديث',
      alone: true,
    });
  } else if (because('RETRIEVED_EVIDENCE_CONFLICTS')) {
    notes.push({ text: 'المصادر مختلفة على المعلومة', alone: true });
  } else if (open.every((claim) => NOT_CHECKED.includes(claim.reason ?? ''))) {
    notes.push({ text: 'ما قدرنا نفحص المعلومة', alone: false });
  } else {
    notes.push({ text: 'ما لقينا مصدر يثبت المعلومة', alone: false });
  }
  return notes;
}

import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

/**
 * The draft with each accepted answer once, as the matcher reads them.
 *
 * «الأسد» and «أسد» grade as one answer, so the second adds nothing for a
 * player, and the canonical policy refuses the item for it
 * (`DUPLICATE_ACCEPTED_ANSWER`). The first spelling and the order are kept.
 * Answers that normalize to nothing are left for the checks that refuse them.
 */
export function withDistinctAcceptedAnswers<T extends object>(draft: T): T {
  const payload = (draft as { answerPayload?: unknown }).answerPayload as
    { mode?: unknown; acceptedAnswers?: unknown } | null | undefined;
  if (payload?.mode !== 'match' || !Array.isArray(payload.acceptedAnswers))
    return draft;
  const answers = payload.acceptedAnswers as unknown[];
  const seen = new Set<string>();
  const distinct = answers.filter((answer) => {
    const key = typeof answer === 'string' ? normalizeAnswer(answer) : '';
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (distinct.length === answers.length) return draft;
  return {
    ...draft,
    answerPayload: { ...payload, acceptedAnswers: distinct },
  };
}

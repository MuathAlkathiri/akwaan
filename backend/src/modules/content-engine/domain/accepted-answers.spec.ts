import { withDistinctAcceptedAnswers } from './accepted-answers';

const match = (acceptedAnswers: unknown[]) => ({
  prompt: { ar: 'وش هذا الحيوان؟' },
  answerPayload: { mode: 'match', acceptedAnswers },
});
const distinct = (answers: unknown[]) =>
  withDistinctAcceptedAnswers(match(answers)).answerPayload.acceptedAnswers;

describe('withDistinctAcceptedAnswers', () => {
  it('drops a later answer that differs only by «ال», keeping the first spelling', () => {
    expect(distinct(['الأسد', 'أسد', 'Lion'])).toEqual(['الأسد', 'Lion']);
    expect(distinct(['أسد', 'الأسد', 'Lion'])).toEqual(['أسد', 'Lion']);
  });

  it('drops a later hamza variant', () => {
    expect(distinct(['أرنب', 'ارنب', 'إرنب'])).toEqual(['أرنب']);
    expect(distinct(['ذئب', 'ذيب'])).toEqual(['ذئب']);
  });

  it('keeps distinct aliases in their order', () => {
    const aliases = ['الأسد', 'ليث', 'Lion', 'ملك الغابة'];
    expect(distinct(aliases)).toEqual(aliases);
  });

  it('leaves blank and non-text answers for the checks that refuse them', () => {
    expect(distinct(['أسد', '؟', '!', 7, 7])).toEqual(['أسد', '؟', '!', 7, 7]);
  });

  it('returns a draft with nothing to drop as it was', () => {
    const closest = { answerPayload: { mode: 'closest', correctValue: 4 } };
    expect(withDistinctAcceptedAnswers(closest)).toBe(closest);
    const clean = match(['أسد', 'Lion']);
    expect(withDistinctAcceptedAnswers(clean)).toBe(clean);
  });

  it('does not change the draft it was given', () => {
    const stored = match(['الأسد', 'أسد']);
    withDistinctAcceptedAnswers(stored);
    expect(stored.answerPayload.acceptedAnswers).toEqual(['الأسد', 'أسد']);
  });
});

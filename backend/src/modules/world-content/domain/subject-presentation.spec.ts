import {
  answerSubjectKeys,
  subjectPresentationOf,
  withSubjectPresentation,
} from './subject-presentation';

describe('subject presentation (owner, animals/wild, 2026-12-11)', () => {
  const bombDraft = (mechanicPayload?: Record<string, unknown>) => ({
    prompt: { ar: 'وش هذا الحيوان؟' },
    answerPayload: { mode: 'match', acceptedAnswers: ['الأسد', 'Lion'] },
    ...(mechanicPayload ? { mechanicPayload } : {}),
  });

  it('writes the family presentation onto a match draft', () => {
    expect(withSubjectPresentation(bombDraft(), 'close-up')).toEqual({
      ...bombDraft(),
      mechanicPayload: { subjectPresentation: 'close-up' },
    });
  });

  it('replaces whatever the model wrote under that name', () => {
    expect(
      withSubjectPresentation(
        bombDraft({ subjectPresentation: 'full-photo', other: 1 }),
        'close-up',
      ).mechanicPayload,
    ).toEqual({ subjectPresentation: 'close-up', other: 1 });
    expect(
      withSubjectPresentation(
        bombDraft({ subjectPresentation: 'x' }),
        undefined,
      ),
    ).toEqual(bombDraft());
    expect(
      withSubjectPresentation(
        bombDraft({ subjectPresentation: 'x', other: 1 }),
        undefined,
      ).mechanicPayload,
    ).toEqual({ other: 1 });
  });

  it('leaves a draft of a family without one untouched, the same object', () => {
    const draft = bombDraft({ variant: 'kept' });
    expect(withSubjectPresentation(draft, undefined)).toBe(draft);
  });

  it('never marks a draft that is not a match item', () => {
    const closest = {
      prompt: { ar: 'كم شهر تحمل اللبوة؟' },
      answerPayload: { mode: 'closest', correctValue: 3.5 },
      mechanicPayload: { closestSlider: { mode: 'numeric-range' } },
    };
    expect(withSubjectPresentation(closest, 'close-up')).toBe(closest);
  });

  it('reads a presentation only when it is a non-empty string', () => {
    expect(subjectPresentationOf({ subjectPresentation: 'full-photo' })).toBe(
      'full-photo',
    );
    expect(
      subjectPresentationOf({ subjectPresentation: '  ' }),
    ).toBeUndefined();
    expect(subjectPresentationOf({ subjectPresentation: 3 })).toBeUndefined();
    expect(subjectPresentationOf(undefined)).toBeUndefined();
  });

  it('folds accepted answers into subject keys, as the answer check does', () => {
    expect(
      answerSubjectKeys({ acceptedAnswers: ['الأسد', 'أسد', 'Lion', ''] }),
    ).toEqual(answerSubjectKeys({ acceptedAnswers: ['اسد', 'lion'] }));
    expect(answerSubjectKeys({ mode: 'match' })).toEqual([]);
    expect(answerSubjectKeys(undefined)).toEqual([]);
  });
});

import {
  AnswerAutocompleteSpec,
  answerChoicesProjection,
  answerKeyLabel,
  judgeAnswerSubmission,
  readAnswerSubmission,
} from './answer-autocomplete';

const spec: AnswerAutocompleteSpec = {
  answerKey: 'b',
  choices: [
    { key: 'a', label: 'ألف', forms: ['ألف'] },
    { key: 'b', label: 'باء', forms: ['باء', 'Ba'] },
  ],
};
const neverJudge = () => {
  throw new Error('free-text judge must not run');
};

describe('answer autocomplete runtime', () => {
  it('reads exactly one of answer or answerKey, with allowed extras', () => {
    expect(readAnswerSubmission({ answer: ' x ' })).toEqual({
      kind: 'text',
      answer: ' x ',
    });
    expect(readAnswerSubmission({ answerKey: 'b', seq: 1 }, ['seq'])).toEqual({
      kind: 'key',
      answerKey: 'b',
    });
    for (const bad of [
      {},
      { answer: '' },
      { answerKey: '  ' },
      { answer: 'x', answerKey: 'b' },
      { answerKey: 'b', other: 1 },
      { answerKey: 7 },
    ]) {
      expect(() => readAnswerSubmission(bad as never)).toThrow(
        expect.objectContaining({ code: 'INVALID_ANSWER_SUBMISSION' }),
      );
    }
  });

  it('judges by key in autocomplete mode and never calls the text judge', () => {
    expect(
      judgeAnswerSubmission(spec, { kind: 'key', answerKey: 'b' }, neverJudge),
    ).toEqual({ correct: true, submittedLabel: 'باء' });
    expect(
      judgeAnswerSubmission(spec, { kind: 'key', answerKey: 'a' }, neverJudge),
    ).toEqual({ correct: false, submittedLabel: 'ألف' });
    expect(() =>
      judgeAnswerSubmission(spec, { kind: 'text', answer: 'باء' }, neverJudge),
    ).toThrow();
    expect(() =>
      judgeAnswerSubmission(spec, { kind: 'key', answerKey: 'z' }, neverJudge),
    ).toThrow();
  });

  it('defers to the plugin judge in free-text mode and refuses keys', () => {
    expect(
      judgeAnswerSubmission(
        undefined,
        { kind: 'text', answer: 'yes' },
        (answer) => answer === 'yes',
      ),
    ).toEqual({ correct: true, submittedLabel: 'yes' });
    expect(() =>
      judgeAnswerSubmission(
        undefined,
        { kind: 'key', answerKey: 'b' },
        () => true,
      ),
    ).toThrow();
  });

  it('projects choices without the key, and text mode for no spec', () => {
    const projected = answerChoicesProjection(spec);
    expect(projected).toEqual({
      answerInput: 'autocomplete',
      answerChoicesJson: JSON.stringify(spec.choices),
    });
    expect(JSON.stringify(projected)).not.toContain('answerKey');
    expect(answerChoicesProjection(undefined)).toEqual({ answerInput: 'text' });
    // A spec whose key is not among its choices is not trusted.
    expect(
      answerChoicesProjection({ answerKey: 'z', choices: spec.choices }),
    ).toEqual({ answerInput: 'text' });
  });

  it('labels the correct entry for the reveal', () => {
    expect(answerKeyLabel(spec)).toBe('باء');
    expect(answerKeyLabel(undefined)).toBeUndefined();
  });
});

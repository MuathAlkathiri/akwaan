import { GameplayCommandPayload } from './gameplay-mode.plugin';
import { LiveSessionDomainError } from './live-session.errors';

/**
 * Answer autocomplete at runtime — the generic half any gameplay plugin uses.
 *
 * The pool is built at launch (the World Content answer-autocomplete policy)
 * and stored on the planned question as `AnswerAutocompleteSpec`. From there a
 * plugin needs exactly three things, all here:
 *
 *  - `answerChoicesProjection(spec)` while the question is open: the choices
 *    only, so the correct key never reaches a client before resolution;
 *  - `readAnswerSubmission(payload, extraKeys)` to accept `{ answer }` or
 *    `{ answerKey }`;
 *  - `judgeAnswerSubmission(spec, submission, freeTextJudge)` which, in
 *    autocomplete mode, judges by key and refuses free text — and otherwise
 *    defers to the plugin's existing free-text judge unchanged.
 */

export interface AnswerChoice {
  key: string;
  label: string;
  forms: string[];
}

/** Server-only. `answerKey` must never be projected while the question is open. */
export interface AnswerAutocompleteSpec {
  answerKey: string;
  choices: AnswerChoice[];
}

export type AnswerSubmission =
  { kind: 'text'; answer: string } | { kind: 'key'; answerKey: string };

const MAX_SUBMITTED_KEY_LENGTH = 200;

export function isAnswerAutocompleteSpec(
  value: unknown,
): value is AnswerAutocompleteSpec {
  const spec = value as AnswerAutocompleteSpec | undefined;
  return (
    !!spec &&
    typeof spec.answerKey === 'string' &&
    !!spec.answerKey &&
    Array.isArray(spec.choices) &&
    spec.choices.some((choice) => choice?.key === spec.answerKey)
  );
}

/**
 * What every viewer may see of an autocomplete question: the input mode and
 * the choices. No field names, orders or marks the correct entry.
 */
export function answerChoicesProjection(
  spec: AnswerAutocompleteSpec | undefined,
):
  | { answerInput: 'autocomplete'; answerChoicesJson: string }
  | {
      answerInput: 'text';
    } {
  if (!isAnswerAutocompleteSpec(spec)) return { answerInput: 'text' };
  return {
    answerInput: 'autocomplete',
    answerChoicesJson: JSON.stringify(
      spec.choices.map(({ key, label, forms }) => ({ key, label, forms })),
    ),
  };
}

/**
 * Exactly one of `answer` (free text) or `answerKey` (a chosen suggestion),
 * plus any plugin-specific keys the caller allows (e.g. `assignmentSequence`).
 */
export function readAnswerSubmission(
  payload: GameplayCommandPayload,
  extraKeys: readonly string[] = [],
  errorCode = 'INVALID_ANSWER_SUBMISSION',
): AnswerSubmission {
  const allowed = new Set(['answer', 'answerKey', ...extraKeys]);
  const hasText = payload.answer !== undefined;
  const hasKey = payload.answerKey !== undefined;
  if (
    Object.keys(payload).some((key) => !allowed.has(key)) ||
    hasText === hasKey
  ) {
    throw new LiveSessionDomainError(errorCode, 'Submit one non-empty answer');
  }
  if (hasKey) {
    if (
      typeof payload.answerKey !== 'string' ||
      !payload.answerKey.trim() ||
      payload.answerKey.length > MAX_SUBMITTED_KEY_LENGTH
    ) {
      throw new LiveSessionDomainError(errorCode, 'Choose one suggestion');
    }
    return { kind: 'key', answerKey: payload.answerKey };
  }
  if (typeof payload.answer !== 'string' || !payload.answer.trim()) {
    throw new LiveSessionDomainError(errorCode, 'Submit one non-empty answer');
  }
  return { kind: 'text', answer: payload.answer };
}

/**
 * Judge one submission.
 *
 * Autocomplete question: only a key from the question's own choices is a
 * valid submission, and it is correct iff it is the answer key. Free text is
 * refused, as is a key the phone was never offered.
 * Free-text question: a key is refused and text goes to `freeTextJudge`, the
 * plugin's own unchanged rule.
 *
 * `submittedLabel` is what the reveal shows as the team's answer.
 */
export function judgeAnswerSubmission(
  spec: AnswerAutocompleteSpec | undefined,
  submission: AnswerSubmission,
  freeTextJudge: (answer: string) => boolean,
  errorCode = 'INVALID_ANSWER_SUBMISSION',
): { correct: boolean; submittedLabel: string } {
  if (isAnswerAutocompleteSpec(spec)) {
    if (submission.kind !== 'key') {
      throw new LiveSessionDomainError(
        errorCode,
        'This question takes one of its suggestions',
      );
    }
    const choice = spec.choices.find(
      (candidate) => candidate.key === submission.answerKey,
    );
    if (!choice) {
      throw new LiveSessionDomainError(errorCode, 'Unknown suggestion');
    }
    return {
      correct: choice.key === spec.answerKey,
      submittedLabel: choice.label,
    };
  }
  if (submission.kind !== 'text') {
    throw new LiveSessionDomainError(
      errorCode,
      'This question takes a typed answer',
    );
  }
  return {
    correct: freeTextJudge(submission.answer),
    submittedLabel: submission.answer,
  };
}

/** The correct entry's label, for a reveal after resolution only. */
export function answerKeyLabel(
  spec: AnswerAutocompleteSpec | undefined,
): string | undefined {
  if (!isAnswerAutocompleteSpec(spec)) return undefined;
  return spec.choices.find((choice) => choice.key === spec.answerKey)?.label;
}

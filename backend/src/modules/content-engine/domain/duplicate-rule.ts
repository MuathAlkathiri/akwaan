import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  BOMB_SLUG,
  COMBO_SLUG,
  EKSHIFNI_SLUG,
  ERASER_SLUG,
  FIRST_NOTE_SLUG,
  LAQATHA_SLUG,
  MARHALA_SLUG,
  MOVING_XO_SLUG,
  ODD_PIECE_SLUG,
  QASSA_ATHAR_SLUG,
  TOP5_SLUG,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import { arePinnedNamesakes } from './first-note-songs';
import type {
  ComparisonReasonCode,
  ContentIdentity,
  ContentIdentityComparison,
} from './content-identity.types';

/**
 * The owner's duplicate rule (docs/design/ENGINE-OWNER-FLOW.md §3, approved
 * 2026-12-16). `compareContentIdentities` says how alike two items are; this
 * says whether that makes the second one a repeat in the challenge it is for.
 *
 *  - two different challenges are never duplicates of each other;
 *  - a recognition challenge («مين هذا؟» over a picture or a sound) is spent
 *    by its answer: the same subject again is the same question;
 *  - a question challenge may ask for one answer many ways: only the same
 *    question meaning is a repeat.
 */

/** Challenges where the picture or sound IS the question. The one list. */
export const RECOGNITION_MECHANICS: readonly string[] = [
  BOMB_SLUG,
  FIRST_NOTE_SLUG,
  ODD_PIECE_SLUG,
  EKSHIFNI_SLUG,
  LAQATHA_SLUG,
  QASSA_ATHAR_SLUG,
  TRAVEL_CALL_SLUG,
  ERASER_SLUG,
];

/** Challenges that ask a written question: the same answer is allowed. */
export const QUESTION_MECHANICS: readonly string[] = [
  'read-your-opponent',
  MARHALA_SLUG,
  'closest',
  TOP5_SLUG,
  MOVING_XO_SLUG,
  COMBO_SLUG,
];

export const isRecognitionMechanic = (mechanicKey?: string | null): boolean =>
  RECOGNITION_MECHANICS.includes(mechanicKey ?? '');

export const isQuestionMechanic = (mechanicKey?: string | null): boolean =>
  QUESTION_MECHANICS.includes(mechanicKey ?? '');

/**
 * Whether a stored item belongs to another challenge. An item whose challenge
 * cannot be read is compared as before: silence is not proof of a difference.
 */
export function isOtherChallenge(
  mechanicKey: string | null | undefined,
  recordMechanics: readonly string[] | null | undefined,
): boolean {
  return Boolean(
    mechanicKey &&
    recordMechanics?.length &&
    !recordMechanics.includes(mechanicKey),
  );
}

/**
 * Distinctions the owner (or the engine's own drawing) already settled. The
 * answer alone does not undo them: a close-up and a full photo of one animal
 * are two questions, and two drawings are two puzzles.
 */
const SETTLED_DISTINCTIONS: ReadonlySet<ComparisonReasonCode> = new Set([
  'DISTINCT_SUBJECT_PRESENTATION',
  'DISTINCT_COMPOSED_DRAWING',
  'DISTINCT_OWNER_PICTURE',
  'DISTINCT_SONG_SOUND',
  'DISTINCT_SOURCED_RECORD',
  'DISTINCT_DISH_CARD_SET',
]);

/** The names an item's answer goes by. A bare number names no subject. */
function answerSubjects(identity: ContentIdentity): Set<string> {
  return new Set(
    [
      identity.semanticTarget.normalizedValue,
      ...(identity.semanticTarget.acceptedAnswers ?? []),
    ]
      .map((answer) => normalizeAnswer(answer ?? ''))
      .filter((answer) => /\p{L}/u.test(answer)),
  );
}

export function sameAnswerSubject(
  a: ContentIdentity,
  b: ContentIdentity,
): boolean {
  const left = answerSubjects(a);
  return [...answerSubjects(b)].some((answer) => left.has(answer));
}

/** Words every question carries, which say nothing about what it asks. */
const ASKING_WORDS = new Set(
  [
    'مين',
    'من',
    'ما',
    'ماذا',
    'وش',
    'ايش',
    'كم',
    'وين',
    'اين',
    'متى',
    'كيف',
    'هو',
    'هي',
    'هذا',
    'هذي',
    'هذه',
    'اللي',
    'الذي',
    'التي',
    'اسم',
    'في',
    'على',
    'عن',
    'الى',
    'مع',
    'كان',
    'كانت',
    'هل',
    'اي',
    'شو',
    'ليش',
  ].map(normalizeAnswer),
);

const meaningWords = (identity: ContentIdentity): Set<string> =>
  new Set(
    normalizeAnswer(identity.cognitiveTask.normalizedStemPrompt ?? '')
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length >= 2 && !ASKING_WORDS.has(word)),
  );

/**
 * Share of the longer question's words the two must share. Measured on the
 * longer one, so a question that adds a condition is not its shorter cousin.
 */
export const SAME_MEANING_RATIO = 0.75;

/**
 * The same question in other words, for two items with the same answer.
 * Deliberately strict: a question dropped here is never seen by the owner.
 */
export function sameQuestionMeaning(
  a: ContentIdentity,
  b: ContentIdentity,
): boolean {
  const left = meaningWords(a);
  const right = meaningWords(b);
  if (left.size < 2 || right.size < 2) return false;
  const shared = [...left].filter((word) => right.has(word)).length;
  return shared / Math.max(left.size, right.size) >= SAME_MEANING_RATIO;
}

/** The comparison, as the challenge both items are for reads it. */
export function applyDuplicateRule(
  mechanicKey: string | null | undefined,
  a: ContentIdentity,
  b: ContentIdentity,
  comparison: ContentIdentityComparison,
): ContentIdentityComparison {
  if (comparison.isCrossScope) return comparison;
  if (
    mechanicKey === FIRST_NOTE_SLUG &&
    arePinnedNamesakes(a.metadata?.entityId, b.metadata?.entityId)
  ) {
    return {
      ...comparison,
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_NAMESAKE_SONG',
      explanation: 'Two pinned songs share a title; their singers differ.',
    };
  }
  if (isRecognitionMechanic(mechanicKey)) {
    // A text card (D-140) is read, not recognised: its words are the question,
    // so two quotes of one character are two questions, and neither is the
    // picture of that character.
    const left = a.mechanicPayload.textCard;
    const right = b.mechanicPayload.textCard;
    if (left || right) {
      return left === right
        ? {
            ...comparison,
            result: 'DUPLICATE',
            reasonCode: 'SAME_TEXT_CARD',
            explanation: 'Both items show the same text card.',
          }
        : {
            ...comparison,
            result: 'DISTINCT',
            reasonCode: 'DISTINCT_TEXT_CARD',
            explanation:
              'The text on the card is the question, and it differs.',
          };
    }
  }
  if (
    comparison.result === 'DUPLICATE' ||
    comparison.result === 'INCONCLUSIVE'
  ) {
    return comparison;
  }
  if (isRecognitionMechanic(mechanicKey)) {
    if (SETTLED_DISTINCTIONS.has(comparison.reasonCode)) return comparison;
    return sameAnswerSubject(a, b)
      ? {
          ...comparison,
          result: 'DUPLICATE',
          reasonCode: 'SAME_ANSWER_SUBJECT',
          explanation:
            'Both items of this recognition challenge have the same answer subject.',
        }
      : comparison;
  }
  if (
    isQuestionMechanic(mechanicKey) &&
    comparison.result === 'POTENTIAL_OVERLAP' &&
    (comparison.dimensions.semanticTarget === 'MATCH' ||
      comparison.dimensions.semanticTarget === 'OVERLAP')
  ) {
    return sameQuestionMeaning(a, b)
      ? {
          ...comparison,
          result: 'DUPLICATE',
          reasonCode: 'SAME_QUESTION_MEANING',
          explanation: 'The same answer is asked for in nearly the same words.',
        }
      : {
          ...comparison,
          result: 'DISTINCT',
          reasonCode: 'SAME_ANSWER_DIFFERENT_QUESTION',
          explanation:
            'The same answer asked a different way, which this challenge allows.',
        };
  }
  return comparison;
}

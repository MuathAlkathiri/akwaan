import { isOtherChallenge, isRecognitionMechanic } from './duplicate-rule';
import { oddPieceLibrarySignature } from './odd-piece-prompt';

/** What the list needs of a stored item; the screen's records satisfy it. */
export interface AvoidListRecord {
  draft: Record<string, unknown>;
  mechanicKeys?: readonly string[];
  ownerRejected?: boolean;
  engineDropped?: boolean;
}

/**
 * What the generator is told not to write again, under the same rule that
 * would drop it afterwards (`duplicate-rule.ts`): never another challenge's
 * items. A recognition challenge is given the answers already used; a
 * question challenge the questions already asked.
 */
export function libraryAvoidList(
  mechanicKey: string,
  records: readonly AvoidListRecord[],
): string[] {
  const own = records.filter(
    (record) =>
      !record.engineDropped &&
      !isOtherChallenge(mechanicKey, record.mechanicKeys),
  );
  return isRecognitionMechanic(mechanicKey)
    ? // A question turned down over its picture may be asked again.
      own
        .filter((record) => !record.ownerRejected)
        .map((record) => answerSubjectOf(record.draft))
        .filter(Boolean)
    : own.map((record) => promptOf(record.draft)).filter(Boolean);
}

/** The line one candidate of this job adds, whether it stood or was dropped. */
export const avoidLineOf = (
  mechanicKey: string,
  draft: Record<string, unknown>,
): string =>
  isRecognitionMechanic(mechanicKey) ? answerSubjectOf(draft) : promptOf(draft);

function promptOf(draft: Record<string, unknown>): string {
  const prompt = (draft.prompt as { ar?: unknown } | undefined)?.ar;
  return typeof prompt === 'string' ? prompt.trim() : '';
}

/** A recognition item's subject, as one line the generator can read. */
function answerSubjectOf(draft: Record<string, unknown>): string {
  const payload = draft.answerPayload as
    { mode?: unknown; acceptedAnswers?: unknown } | undefined;
  if (payload?.mode === 'odd_piece')
    return oddPieceLibrarySignature(draft) ?? '';
  const mechanicPayload = draft.mechanicPayload as
    | {
        subjectPresentation?: unknown;
        bombTextCard?: { text?: unknown };
        placeName?: { ar?: unknown };
      }
    | undefined;
  // رسالة من المسافر asks every place in the same words.
  const place = mechanicPayload?.placeName?.ar;
  if (payload?.mode === 'travel_call')
    return typeof place === 'string' ? place.trim() : '';
  // A text card is spent by its text, not by who said it.
  const card = mechanicPayload?.bombTextCard?.text;
  if (typeof card === 'string' && card.trim()) return `«${card.trim()}»`;
  const answer = Array.isArray(payload?.acceptedAnswers)
    ? payload.acceptedAnswers.find(
        (value): value is string => typeof value === 'string' && !!value.trim(),
      )
    : undefined;
  if (!answer) return promptOf(draft);
  // Where the Scope separates them, a close-up uses up only the close-up.
  const shown = mechanicPayload?.subjectPresentation;
  return typeof shown === 'string' && shown
    ? `${answer.trim()} (${shown})`
    : answer.trim();
}

import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  ISRAEL_MENTION_CODE,
  ISRAEL_MENTION_REASON,
  mentionsIsrael,
} from './banned-mentions.policy';
import {
  ERASER_DIFFICULTIES,
  ERASER_GUESS_CHARACTERS,
  ERASER_WORD_CHARACTERS,
} from './world-content.constants';
import {
  EraserPayload,
  LocalizedText,
  WorldContentIssue,
} from './world-content.types';

/**
 * How two spellings of one word are compared: the game's own normalisation, and
 * «ال» on any word, so «نافذة طيارة» is «نافذة الطيارة».
 */
export function guessKey(value: string): string {
  return normalizeAnswer(value)
    .split(' ')
    .map((part) => part.replace(/^ال(?=[\u0600-\u06ff]{2})/u, ''))
    .join(' ');
}

/**
 * The one contract for a word of «رسمسح», shared by Admin, the import and the
 * launcher, so a word the Admin accepted cannot fail at launch.
 */
export function validateEraserPayload(
  payload: Partial<EraserPayload> | undefined,
  prompt?: Partial<LocalizedText>,
): WorldContentIssue[] {
  if (payload?.variant !== 'eraser') {
    return [
      {
        code: 'ERASER_PAYLOAD_REQUIRED',
        message: 'رسمسح needs its word in mechanicPayload',
      },
    ];
  }
  const issues: WorldContentIssue[] = [];
  const add = (code: string, message: string) => issues.push({ code, message });
  const word = typeof payload.word === 'string' ? payload.word.trim() : '';
  if (
    !/^[\u0621-\u0652\s]+$/u.test(word) ||
    !guessKey(word) ||
    [...word].length > ERASER_WORD_CHARACTERS
  )
    add(
      'ERASER_WORD_INVALID',
      `The word must be Arabic letters only, up to ${ERASER_WORD_CHARACTERS}`,
    );
  const accepted: unknown[] | null = Array.isArray(payload.accepted)
    ? payload.accepted
    : null;
  if (
    !accepted?.every(
      (form) =>
        typeof form === 'string' &&
        guessKey(form) &&
        [...form].length <= ERASER_GUESS_CHARACTERS,
    )
  )
    add(
      'ERASER_ACCEPTED_INVALID',
      `accepted must be a list of names a player could type, up to ${ERASER_GUESS_CHARACTERS} characters each`,
    );
  if (!ERASER_DIFFICULTIES.includes(payload.difficulty as never))
    add(
      'ERASER_DIFFICULTY_INVALID',
      `difficulty must be one of ${ERASER_DIFFICULTIES.join(', ')}`,
    );
  if (issues.length) return issues;
  const forms = [word, ...(accepted as string[])];
  if (forms.some(mentionsIsrael))
    add(ISRAEL_MENTION_CODE, ISRAEL_MENTION_REASON);
  // Everything but the payload is treated as public somewhere.
  const said = ` ${guessKey(prompt?.ar ?? '')} `;
  if (forms.some((form) => said.includes(` ${guessKey(form)} `)))
    add('ERASER_PROMPT_SAYS_WORD', 'The prompt must not say the word');
  return issues;
}

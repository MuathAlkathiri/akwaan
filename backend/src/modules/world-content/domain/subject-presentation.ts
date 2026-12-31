import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { ChallengeAnswerMode } from './world-content.constants';

/**
 * Two presentations of one subject (owner, animals/wild, 2026-12-11).
 *
 * In القنبلة the picture is the question (D-023): a close-up of a lion's eye
 * and a photograph of the whole lion are two questions with one answer, «وش
 * هذا الحيوان؟». The owner ruled them two questions on one condition — the
 * same animal never appears twice in one bomb.
 *
 * The ruling is opted into, never assumed. A Scope's catalog gives a picture
 * family a `subjectPresentation` (`close-up`, `full-photo`), the Content
 * Engine writes it onto every item of that family as
 * `mechanicPayload.subjectPresentation`, and only an item carrying one is
 * touched by either half of the rule:
 *
 * - the duplicate screen holds two items of the same Scope with different
 *   presentations to be different questions (`content-identity.policy.ts`);
 * - a bomb draw never takes two items that share an accepted answer when
 *   either of them carries a presentation (`BombChallengeLauncher`).
 *
 * Items without one — every other World and Scope — behave as before.
 */
export const SUBJECT_PRESENTATION_FIELD = 'subjectPresentation';

/**
 * A picture kept in its own colours and shown in black and white while it is
 * asked («وش لون شعره؟», owner 2026-12-31). The colours come back with the
 * answer.
 */
export const BLACK_AND_WHITE_PRESENTATION = 'black-and-white';

/** The declared presentation of an item's mechanic payload, if it has one. */
export function subjectPresentationOf(
  mechanicPayload: unknown,
): string | undefined {
  if (!mechanicPayload || typeof mechanicPayload !== 'object') return undefined;
  const value = (mechanicPayload as Record<string, unknown>)[
    SUBJECT_PRESENTATION_FIELD
  ];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/**
 * Bomb families whose picture is another question than the ordinary picture
 * of the same subject (owner, 2026-12-27: «اسمح فيه»): «عيون مين؟» may ask
 * for a character whose face is already in the library. Read by family key,
 * so the items published before this rule are known too.
 */
const FAMILY_PICTURE_KINDS: ReadonlyMap<unknown, string> = new Map([
  ['whose-eyes', 'eyes'],
  ['young-animal', 'young'],
  ['animal-skin', 'skin'],
  ['restaurant-logo', 'logo'],
  ['whose-shadow', 'shadow'],
  ['cut-in-half', 'cut-open'],
]);

const PICTURE_KINDS: ReadonlySet<string> = new Set(
  FAMILY_PICTURE_KINDS.values(),
);

/** The kind of picture a family always shows, when it is a kind of its own. */
export const familyPictureKind = (familyKey: unknown): string | undefined =>
  FAMILY_PICTURE_KINDS.get(familyKey);

/** How an item shows its subject: its family's own kind, or what it declares. */
export const pictureKindOf = (
  mechanicPayload: unknown,
  familyKey: unknown,
): string | undefined =>
  familyPictureKind(familyKey) ?? subjectPresentationOf(mechanicPayload);

/**
 * Two kinds of picture that make two questions of one subject: two declared
 * ones that differ, or a family's own kind beside anything else. A close-up
 * beside an item that declares nothing stays undecided, as it was.
 */
export const arePictureKindsDistinct = (a?: string, b?: string): boolean =>
  a !== b &&
  ((Boolean(a) && Boolean(b)) ||
    PICTURE_KINDS.has(a ?? '') ||
    PICTURE_KINDS.has(b ?? ''));

/**
 * The draft with its family's presentation written in, for a match-mode
 * draft of a family that declares one; otherwise the draft unchanged. The
 * engine writes this, never the model: a presentation the model put in its
 * own payload is replaced, or removed when the family declares none.
 */
export function withSubjectPresentation(
  draft: Record<string, unknown>,
  presentation: string | undefined,
): Record<string, unknown> {
  const payload =
    draft.mechanicPayload && typeof draft.mechanicPayload === 'object'
      ? (draft.mechanicPayload as Record<string, unknown>)
      : undefined;
  const mode = (draft.answerPayload as { mode?: unknown } | undefined)?.mode;
  const declared =
    presentation && mode === ChallengeAnswerMode.MATCH
      ? presentation
      : undefined;
  if (!declared) {
    if (!payload || !(SUBJECT_PRESENTATION_FIELD in payload)) return draft;
    const rest = { ...payload };
    delete rest[SUBJECT_PRESENTATION_FIELD];
    if (Object.keys(rest).length) return { ...draft, mechanicPayload: rest };
    const withoutPayload = { ...draft };
    delete withoutPayload.mechanicPayload;
    return withoutPayload;
  }
  return {
    ...draft,
    mechanicPayload: {
      ...(payload ?? {}),
      [SUBJECT_PRESENTATION_FIELD]: declared,
    },
  };
}

/**
 * What an item is about, for the bomb guard: its accepted answers, folded.
 * Two items share a subject when they share any one of them («الأسد» and
 * «Lion» on a close-up, «أسد» on the full photo).
 */
export function answerSubjectKeys(answerPayload: unknown): string[] {
  const answers = (answerPayload as { acceptedAnswers?: unknown } | undefined)
    ?.acceptedAnswers;
  if (!Array.isArray(answers)) return [];
  return [
    ...new Set(
      answers
        .filter((answer): answer is string => typeof answer === 'string')
        .map((answer) => normalizeAnswer(answer))
        .filter(Boolean),
    ),
  ];
}

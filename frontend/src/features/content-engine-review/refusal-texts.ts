/**
 * Why an accept did not publish, in the owner's words. The server answers with
 * a CODE and an English sentence; every page that accepts a question says it
 * from this one list.
 */

/** No answer from the server: the decision may or may not have been saved. */
export const NOT_SAVED = "ما انحفظ القرار. تأكد من النت وجرّب مرة ثانية.";

/** Decided or edited in another place after this page read it. */
export const MOVED_ON = "السؤال تغيّر من مكان ثاني.";

/**
 * A race the server names only in English. A rule has its own CODE and is never
 * one, whatever its message says.
 */
export const saysMovedOn = (message: string, code?: string): boolean =>
  !code?.includes("_") && /changed|reload|stale/i.test(message);

/** True of every refusal: said when no sentence below fits. */
const LAST_CHECK = "ما عدّى الفحص الأخير قبل النشر.";

const SENTENCES: ReadonlyArray<readonly [codes: RegExp, sentence: string]> = [
  [
    /^(DUPLICATE_HISTORICAL_|DUPLICATE_APPROVED_CANDIDATE$|HISTORICAL_DUPLICATE_OR_OVERLAP$)/,
    "فيه سؤال ثاني مثله.",
  ],
  [/^DUPLICATE_IN_BATCH$/, "فيه سؤال ثاني مثله في نفس الدفعة."],
  // «خمّن المخفي»: one animal is one question.
  [/^QASSA_ATHAR_ALREADY_IN_WORLD$/, "هذا الحيوان موجود عندنا من قبل."],
  [/^QASSA_ATHAR_DUPLICATE_IN_BATCH$/, "هذا الحيوان مكرر في نفس الدفعة."],
  [/^QASSA_ATHAR_TWIN$/, "فيه حيوان ثاني يطابقه في كل المعلومات."],
  [/^QASSA_ATHAR_(WORLD_)?CONFLICT$/, "معلوماته تتعارض مع حيوان ثاني عندنا."],
  [/^QASSA_ATHAR_SOURCE_MISSING$/, "فيه معلومة عن الحيوان بدون مصدر."],
  [/^QASSA_ATHAR_SCOPE_MISMATCH$/, "هذا الحيوان يتبع نطاق ثاني."],
  [/^QASSA_ATHAR_/, "معلومات الحيوان ناقصة أو فيها خطأ."],
  // Before the EVIDENCE line: OVERLAP_EVIDENCE_UNVERIFIABLE is about a repeat.
  [/^(POTENTIAL_)?OVERLAP_/, "يشبه سؤال ثاني."],
  [/^CONTRADICTED_CANNOT_BE_MARKED_SUPPORTED$/, "البحث يخالف الجواب. اختر «متناقض» وحط رابط المصدر."],
  [/^FACTUAL_OVERRIDE_EXPLANATION_INSUFFICIENT$/, "اكتب تفسير أطول."],
  [/^CLAIM_CORRECTED$/, "عدّل السؤال أول."],
  [/EVIDENCE/, "حط رابط المصدر وتوضيح قصير معه."],
  [/^MENTIONS_ISRAEL$/, "فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة."],
  [/^SCOPE_(BANS|BOMB)_/, "يخالف قاعدة حطيتها لهذا النطاق."],
  [/^CHALLENGE_TYPE_EXCLUDED_BY_SCOPE$/, "التحدي مقفل في هذا النطاق."],
  [
    /^(CONTENT_WORLD|CONTENT_SCOPE|COMPATIBLE_CHALLENGE_TYPE)_ARCHIVED$/,
    "العالم أو النطاق أو التحدي مؤرشف.",
  ],
  [/ANSWER_LEAK(AGE)?$|^FIRST_NOTE_CLUE_REVEALS_TITLE$/, "الجواب باين في السؤال."],
  [/^ANSWER_(KEY_NOT_IN_LIBRARY|KEY_AMBIGUOUS|KIND_MISMATCH)$/, "الجواب ما يطابق الإجابات البديلة."],
  [/^DUPLICATE_ACCEPTED_ANSWER$/, "فيه إجابة مقبولة مكررة."],
  [/^APPROVED_CONTENT_CHANGED$/, "السؤال تغيّر بعد ما قبلته."],
  [/^MEDIA_NOT_READY$/, "الصورة أو الصوت أو الحقوق مو جاهزة."],
  [/^MEDIA_REVISION_CONFLICT$/, "الصورة أو الصوت تغيّر من مكان ثاني."],
  [/^HISTORICAL_VERIFICATION_INCOMPLETE$/, "ما قدرنا نقارنه بكل الأسئلة القديمة."],
  // A fault and no rule: `error.name` of what broke, or a service that is down.
  [/Error$|^UNKNOWN_ERROR$|^MEDIA_REVIEW_SERVICE_UNAVAILABLE$/, "صار خطأ. جرّب مرة ثانية."],
];

const CODE = /[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+/g;

const sentenceOf = (code: string | undefined): string | undefined =>
  code ? SENTENCES.find(([codes]) => codes.test(code))?.[1] : undefined;

/**
 * One refusal in the owner's words: no codes and no English. Its own code
 * first; then an Arabic message as it is; then a code named inside the message.
 */
export function refusalText(message?: string, code?: string, otherwise = LAST_CHECK): string {
  const own = sentenceOf(code);
  if (own) return own;
  const plain = (message ?? "").replace(/\s*\([A-Z0-9_, ]+\)/g, "").trim();
  if (/^[^A-Za-z]*[\u0600-\u06FF]/.test(plain) && !plain.match(CODE)) return plain;
  const named = (message?.match(CODE) ?? []).map(sentenceOf).find(Boolean);
  return named ?? (saysMovedOn(message ?? "", code) ? MOVED_ON : otherwise);
}

import { describe, expect, it } from "vitest";
import { MOVED_ON, NOT_SAVED, refusalText } from "@/features/content-engine-review/refusal-texts";
import {
  messageOf,
  refusalOfError,
  refusalOfResult,
} from "@/features/content-engine-review/publish-candidate";

const SCREEN = "Fresh screening has blocking findings";
const GENERAL = "ما عدّى الفحص الأخير قبل النشر.";
const http = (status: number, data: unknown) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

describe("the owner's words for a refusal", () => {
  it.each([
    ["DUPLICATE_HISTORICAL_CONTENT", "فيه سؤال ثاني مثله."],
    ["DUPLICATE_HISTORICAL_DRAFT", "فيه سؤال ثاني مثله."],
    ["DUPLICATE_APPROVED_CANDIDATE", "فيه سؤال ثاني مثله."],
    ["HISTORICAL_DUPLICATE_OR_OVERLAP", "فيه سؤال ثاني مثله."],
    ["DUPLICATE_IN_BATCH", "فيه سؤال ثاني مثله في نفس الدفعة."],
    ["QASSA_ATHAR_ALREADY_IN_WORLD", "هذا الحيوان موجود عندنا من قبل."],
    ["QASSA_ATHAR_DUPLICATE_IN_BATCH", "هذا الحيوان مكرر في نفس الدفعة."],
    ["QASSA_ATHAR_TWIN", "فيه حيوان ثاني يطابقه في كل المعلومات."],
    ["QASSA_ATHAR_CONFLICT", "معلوماته تتعارض مع حيوان ثاني عندنا."],
    ["QASSA_ATHAR_WORLD_CONFLICT", "معلوماته تتعارض مع حيوان ثاني عندنا."],
    ["QASSA_ATHAR_SOURCE_MISSING", "فيه معلومة عن الحيوان بدون مصدر."],
    ["QASSA_ATHAR_SCOPE_MISMATCH", "هذا الحيوان يتبع نطاق ثاني."],
    ["QASSA_ATHAR_PAYLOAD_INVALID", "معلومات الحيوان ناقصة أو فيها خطأ."],
    ["QASSA_ATHAR_NAME_REQUIRED", "معلومات الحيوان ناقصة أو فيها خطأ."],
    ["QASSA_ATHAR_ACCEPTED_ANSWERS_INVALID", "معلومات الحيوان ناقصة أو فيها خطأ."],
    ["OVERLAP_ACKNOWLEDGMENT_REQUIRED", "يشبه سؤال ثاني."],
    ["OVERLAP_EVIDENCE_UNVERIFIABLE", "يشبه سؤال ثاني."],
    ["CONTRADICTED_CANNOT_BE_MARKED_SUPPORTED", "البحث يخالف الجواب. اختر «متناقض» وحط رابط المصدر."],
    ["FACTUAL_OVERRIDE_EXPLANATION_INSUFFICIENT", "اكتب تفسير أطول."],
    ["CLAIM_CORRECTED", "عدّل السؤال أول."],
    ["EVIDENCE_EXPLANATION_REQUIRED", "حط رابط المصدر وتوضيح قصير معه."],
    ["MENTIONS_ISRAEL", "فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة."],
    ["SCOPE_BANS_DEATH_OR_AGE", "يخالف قاعدة حطيتها لهذا النطاق."],
    ["SCOPE_BOMB_NAME_ONLY", "يخالف قاعدة حطيتها لهذا النطاق."],
    ["CHALLENGE_TYPE_EXCLUDED_BY_SCOPE", "التحدي مقفل في هذا النطاق."],
    ["CONTENT_WORLD_ARCHIVED", "العالم أو النطاق أو التحدي مؤرشف."],
    ["CONTENT_SCOPE_ARCHIVED", "العالم أو النطاق أو التحدي مؤرشف."],
    ["COMPATIBLE_CHALLENGE_TYPE_ARCHIVED", "العالم أو النطاق أو التحدي مؤرشف."],
    ["ANSWER_LEAKAGE", "الجواب باين في السؤال."],
    ["ODD_PIECE_ANSWER_LEAK", "الجواب باين في السؤال."],
    ["FIRST_NOTE_CLUE_REVEALS_TITLE", "الجواب باين في السؤال."],
    ["ANSWER_KEY_NOT_IN_LIBRARY", "الجواب ما يطابق الإجابات البديلة."],
    ["DUPLICATE_ACCEPTED_ANSWER", "فيه إجابة مقبولة مكررة."],
    ["APPROVED_CONTENT_CHANGED", "السؤال تغيّر بعد ما قبلته."],
    ["MEDIA_NOT_READY", "الصورة أو الصوت أو الحقوق مو جاهزة."],
    ["MEDIA_REVISION_CONFLICT", "الصورة أو الصوت تغيّر من مكان ثاني."],
    ["HISTORICAL_VERIFICATION_INCOMPLETE", "ما قدرنا نقارنه بكل الأسئلة القديمة."],
    ["MongoServerError", "صار خطأ. جرّب مرة ثانية."],
    ["MEDIA_REVIEW_SERVICE_UNAVAILABLE", "صار خطأ. جرّب مرة ثانية."],
  ])("%s", (code, sentence) => {
    expect(refusalText(SCREEN, code)).toBe(sentence);
  });

  it("says the general sentence for a rule without its own, and for a plain English refusal", () => {
    // SCOPE_WORLD_MISMATCH is the server's own fault and no ban of the owner's.
    for (const code of ["TOP5_RANKS_INVALID", "SCOPE_WORLD_MISMATCH", "SOME_NEW_RULE", "Conflict", undefined])
      expect(refusalText(SCREEN, code)).toBe(GENERAL);
  });

  it("keeps an Arabic message and drops the code beside it", () => {
    expect(refusalText("السؤال مكرر (DUPLICATE_ACCEPTED_ANSWER)", "X")).toBe("السؤال مكرر");
    expect(refusalText("ما فيه صورة مرفقة للسؤال.")).toBe("ما فيه صورة مرفقة للسؤال.");
  });

  it("never lets a code or its English through when they stand inside Arabic", () => {
    const line = (code: string) => `التوافق فيه موانع: ${code} (The prompt gives away the answer)؛ X_Y (z)`;
    expect(refusalText(line("ANSWER_LEAKAGE"))).toBe("الجواب باين في السؤال.");
    expect(refusalText(line("TOP5_RANKS_INVALID"))).toBe(GENERAL);
  });

  it("names a rule that has no code of its own by the one inside its English", () => {
    const message = "ACCEPTED_WITH_EVIDENCE requires at least one recorded evidence URL in the human assessment";
    expect(refusalText(message)).toBe("حط رابط المصدر وتوضيح قصير معه.");
    expect(refusalOfError(http(409, { statusCode: 409, error: "Conflict", message }))).toBe(
      "حط رابط المصدر وتوضيح قصير معه.",
    );
  });

  it("says that the question moved on when the server says so only in English", () => {
    for (const message of ["Automated findings changed; reload before reviewing", "Candidate approval or publication revision is stale"]) {
      expect(refusalOfError(http(409, { statusCode: 409, error: "Conflict", message }))).toBe(MOVED_ON);
      expect(refusalOfResult({ candidateId: "1", status: "failed", errorCode: "Conflict", errorMessage: message })).toBe(MOVED_ON);
    }
    // A rule keeps its own name, whatever its English says.
    expect(
      refusalOfResult({ candidateId: "1", status: "failed", errorCode: "APPROVED_CONTENT_CHANGED", errorMessage: "Canonical content changed since approval" }),
    ).toBe("السؤال تغيّر بعد ما قبلته.");
  });

  it("reads a list of messages, as every validation error sends", () => {
    expect(refusalOfError(http(400, { error: "Bad Request", message: ["expectedRevision must be an integer", "x"] }))).toBe(
      GENERAL,
    );
    expect(messageOf(http(400, { message: ["a", "b"] }))).toBe("a، b");
  });

  it("reads every shape a failed request comes in", () => {
    expect(refusalOfError(http(409, { code: "DUPLICATE_HISTORICAL_CONTENT", message: SCREEN }))).toBe(
      "فيه سؤال ثاني مثله.",
    );
    // The READY gate names its rules only inside `issues`.
    expect(
      refusalOfError(http(400, { message: "Not ready", issues: [{ code: "MENTIONS_ISRAEL", message: "x" }] })),
    ).toBe("فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة.");
    expect(refusalOfError(http(409, { message: "x", currentRevision: 4 }))).toBe(MOVED_ON);
    expect(refusalOfError(http(404, { message: "Not Found" }))).toBe(MOVED_ON);
    expect(refusalOfError(http(500, { statusCode: 500, message: "Internal server error" }))).toBe(
      "صار خطأ. جرّب مرة ثانية.",
    );
    expect(refusalOfError(http(409, { error: "Conflict", message: "Candidate is already rejected" }), "ما انحفظ الرفض.")).toBe(
      "ما انحفظ الرفض.",
    );
    expect(refusalOfError(new Error("Network Error"))).toBe(NOT_SAVED);
    expect(refusalOfError(new Error("تغيّر المرشح؛ راجع حالته قبل النشر."))).toBe(
      "تغيّر المرشح؛ راجع حالته قبل النشر.",
    );
    expect(refusalOfResult({ candidateId: "1", status: "failed", currentRevision: 3 })).toBe(MOVED_ON);
    expect(refusalOfResult(undefined)).toBe(GENERAL);
  });
});

import { AlertTriangle } from "lucide-react";

import { AdminMono } from "@/components/admin";

import type { EngineCreditNotice, EngineExplanation, EngineJobShortfall } from "./api";

/**
 * The engine reports why it cannot generate as a code such as
 * `PRICING_NOT_CONFIGURED` and an English reason meant for logs. The person in
 * front of the studio gets one Arabic sentence that says what is wrong and how
 * to fix it; the code and the raw reason stay in «تفاصيل تقنية».
 */
const BLOCKER_SENTENCES: Record<string, string> = {
  ENGINE_DISABLED: "المحرك متوقف في هذي البيئة — فعّله من إعدادات الخادم ثم حدّث الصفحة.",
  PROVIDER_NOT_CONFIGURED: "ما فيه مزوّد ذكاء اصطناعي محدد للمحرك — حدّده في إعدادات الخادم.",
  GENERATION_MODEL_NOT_CONFIGURED: "نموذج التوليد غير محدد — حدّده في إعدادات الخادم.",
  ENGINE_AI_PROVIDER_DISABLED: "المحرك غير مربوط بمزوّد ذكاء اصطناعي — اربطه في إعدادات الخادم وأعد تشغيله.",
  LIVE_PROVIDER_DISABLED: "التوليد الحي مقفل — فعّل المزوّد الحي في إعدادات الخادم.",
  PROVIDER_CREDENTIALS_MISSING: "مفتاح المزوّد ناقص — أضفه في إعدادات الخادم.",
  PROVIDER_CONFIG_INCOMPLETE: "إعدادات المزوّد ناقصة — كمّلها في إعدادات الخادم.",
  PRICING_NOT_CONFIGURED: "سعر النموذج غير معروف، فما نقدر نحسب التكلفة — أضف تسعيره في إعدادات الخادم.",
  PRICING_UNAVAILABLE: "سعر النموذج غير معروف، فما نقدر نحسب التكلفة — أضف تسعيره في إعدادات الخادم.",
  BATCH_CAP_EXCEEDED: "تكلفة الدفعة أعلى من سقف الدفعة الواحدة — قلّل العدد أو ارفع السقف.",
  MONTHLY_BUDGET_EXCEEDED: "ميزانية الشهر ما تكفي هذي الدفعة — قلّل العدد أو ارفع السقف الشهري.",
  WORLD_ARCHIVED: "العالم مؤرشف — أعد تفعيله من إدارة العوالم.",
  SCOPE_ARCHIVED: "النطاق مؤرشف — أعد تفعيله من إدارة العوالم.",
  SCOPE_WORLD_MISMATCH: "النطاق ما يتبع هذا العالم — اختر نطاقاً من نفس العالم.",
  CHALLENGE_TYPE_ARCHIVED: "المكانيكا مؤرشفة — أعد تفعيلها من صفحة المكانيكا.",
  CHALLENGE_TYPE_EXCLUDED_BY_SCOPE: "هذا النطاق مستثني هذي المكانيكا — اختر مكانيكا ثانية أو عدّل استثناءات النطاق.",
  ANSWER_MODE_INCOMPATIBLE: "نوع الإجابة في هذي المكانيكا ما يطابق اللي يولّده المحرك — اختر مكانيكا ثانية.",
  MECHANIC_NOT_AUTHORABLE: "المحرك ما يعرف يولّد هذي المكانيكا بعد — اختر مكانيكا ثانية.",
  MECHANIC_NOT_GENERATABLE: "المحرك ما يعرف يولّد هذي المكانيكا بعد — اختر مكانيكا ثانية.",
  GENERATOR_MECHANIC_UNSUPPORTED: "المحرك ما يعرف يولّد هذي المكانيكا بعد — اختر مكانيكا ثانية.",
  REQUIRED_MECHANIC_PROFILE_MISSING: "وصف المكانيكا ناقص في معرفة المحرك — يلزم إضافته قبل التوليد.",
  REQUIRED_SCOPE_PROFILE_MISSING: "وصف النطاق ناقص في معرفة المحرك — يلزم إضافته قبل التوليد.",
  REQUIRED_SCOPE_KNOWLEDGE_MISSING: "معرفة النطاق ناقصة في المحرك — يلزم إضافتها قبل التوليد.",
  REQUIRED_WORLD_PROFILE_MISSING: "وصف العالم ناقص في معرفة المحرك — يلزم إضافته قبل التوليد.",
  REQUIRED_GLOBAL_PROFILE_MISSING: "القواعد العامة ناقصة في معرفة المحرك — يلزم إضافتها قبل التوليد.",
  AUTHORING_MANIFEST_MISSING: "دليل التأليف ناقص في معرفة المحرك — يلزم إضافته قبل التوليد.",
  AUTHORING_RULE_CONFLICT: "الإرشادات أو الخيارات تتعارض مع قواعد التأليف — عدّلها وحاول مرة ثانية.",
  HISTORICAL_INVENTORY_INCOMPLETE: "المحرك ما قدر يقرأ الأسئلة الموجودة ليمنع التكرار — أعد المحاولة بعد شوي.",
  RYO_DIFFICULTY_TARGETS_INVALID: "توزيع صعوبات «اقرأ خصمك» غير صالح — راجعه في إعدادات المكانيكا.",
  DIFFICULTY_SELECTION_NOT_SUPPORTED: "هذي المكانيكا ما تدعم اختيار الصعوبة — شيل اختيار الصعوبة.",
  FAMILY_KEYS_NOT_IN_SCOPE: "فيه عائلة مختارة مو من هذا النطاق — شيلها من الخيارات.",
  SEARCH_CREDITS_EXHAUSTED: "رصيد خدمة البحث خلص، فالأسئلة بتطلع بدون تحقق ولا صور — اشحن الرصيد وابدأ دفعة جديدة.",
  BATCH_EXCEEDS_FAMILY_ROOM: "العدد أكبر من الأجوبة اللي باقية في عائلات هذي الخانة، فبتتكرّر الأسئلة — قلّل العدد.",
  BATCH_REPEATS_ONE_IDEA: "أفكار «مين أقرب» المختلفة في هذي الخانة أقل من العدد، فبتتكرّر نفس الفكرة — قلّل العدد أو أضف عوائل شكلها مختلف.",
  CANDIDATE_COUNT_EXCEEDS_CAPACITY: "العدد المطلوب أكبر من اللي تتحمله العائلات المختارة — قلّل العدد أو زِد العائلات.",
  JOB_NOT_RUNNABLE: "الدفعة ما تقدر تشتغل بحالتها الحالية — ابدأ دفعة جديدة.",
};

const GENERIC_BLOCKER = "المحرك ما يقدر يولّد هذي الدفعة الحين — السبب في «تفاصيل تقنية».";

export const ARABIC = /[؀-ۿ]/;

const SERVICE_NAMES: Record<EngineCreditNotice["service"], string> = {
  serper: "Serper",
  brave: "Brave",
  openrouter: "OpenRouter",
};

/** The spent search service, by the name the engine's own reason carries. */
function searchCreditsSentence(reason: string | null | undefined): string {
  const name = /serper/i.test(reason ?? "") ? "Serper" : /brave/i.test(reason ?? "") ? "Brave" : null;
  if (!name) return BLOCKER_SENTENCES.SEARCH_CREDITS_EXHAUSTED;
  return `رصيد ${name} خلص، فالأسئلة بتطلع بدون تحقق ولا صور — اشحن الرصيد من لوحة ${name} وابدأ دفعة جديدة.`;
}

/**
 * Which paid service ran out while a batch ran, and what to do about it; null
 * when none did. A balance that was only low is worth a line once the batch
 * lost questions, since cleaning their pictures may have needed it.
 */
export function creditNoticeSentence(
  notices: readonly EngineCreditNotice[] | null | undefined,
  lostQuestions: boolean,
): string | null {
  const spent = [...new Set((notices ?? []).filter(({ state }) => state === "spent").map(({ service }) => service))];
  if (spent.length) {
    const names = spent.map((service) => SERVICE_NAMES[service]);
    return `رصيد ${names.join(" و")} خلص أثناء الدفعة — اشحن الرصيد من لوحة ${names.join(" ولوحة ")} وابدأ دفعة جديدة.`;
  }
  const low = lostQuestions ? notices?.find(({ state }) => state === "low") : undefined;
  return low ? lowCreditSentence(low.service) : null;
}

/** Before or after a batch: the balance may not cover all it needs. */
export const lowCreditSentence = (service: EngineCreditNotice["service"]): string =>
  `رصيد ${SERVICE_NAMES[service]} قليل، فبعض الصور ممكن ما تتنظف من الكتابة وتنحذف أسئلتها — الأفضل تشحنه من لوحة ${SERVICE_NAMES[service]}.`;

/** One Arabic sentence for an engine blocker, never the raw code. */
export function engineBlockerSentence(
  code: string | null | undefined,
  reason?: string | null,
): string {
  if (code === "SEARCH_CREDITS_EXHAUSTED") return searchCreditsSentence(reason);
  if (code && BLOCKER_SENTENCES[code]) return BLOCKER_SENTENCES[code];
  if (reason && ARABIC.test(reason)) return reason;
  return GENERIC_BLOCKER;
}

/** The reason a batch that finished normally hands its candidates over with. */
const NORMAL_HANDOFF_REASON = "PHASE_1C_EVALUATION_COMPLETE";

/**
 * Why a batch stopped, for the reasons that only a running batch reports. They
 * reach the job as English log text, sometimes without a leading code.
 */
const RUN_PROBLEMS: Array<[RegExp, string]> = [
  [/^No configured pricing for /, BLOCKER_SENTENCES.PRICING_NOT_CONFIGURED],
  [/OpenRouter responded 402/, "رصيد OpenRouter خلص، فما نقدر نكتب الأسئلة — اشحن الرصيد من لوحة OpenRouter وابدأ دفعة جديدة."],
  [/JOB_PROVENANCE_INSUFFICIENT/, "الدفعة قديمة وبياناتها ناقصة — ابدأ دفعة جديدة بدلها."],
  [/attempt limit reached/i, "انقطعت الدفعة أكثر من مرة ووقفت — ابدأ دفعة جديدة."],
  [/^PLANNER_FAILURE/, "المحرك ما قدر يوزّع الدفعة على أنواع الأسئلة — قلّل العدد وحاول مرة ثانية."],
  [/OUTPUT_TOKENS_EXHAUSTED|finish_reason=length/i, "رد النموذج انقطع قبل ما يكتمل — قلّل العدد وحاول مرة ثانية."],
  [/ambiguous|REQUIRES_RECONCILIATION/i, "ما نعرف إذا المزوّد نفّذ الطلب، فوقفنا عشان ما ندفع مرتين — راجع سجل الدفعات قبل ما تعيد."],
  [/timed? ?out|timeout|ETIMEDOUT|ECONNRESET|socket hang up/i, "المزوّد تأخر أو انقطع الاتصال — ابدأ دفعة جديدة."],
  [/BOMB_PICTURES_EXHAUSTED|bomb-pictures\.json/i, "خلصت الصور الجاهزة في قائمة هذا النطاق — قلّل العدد أو أضف عناصر جديدة."],
  [/parse|schema|JSON/i, "رد النموذج ما جاء بالشكل المطلوب — ابدأ دفعة جديدة."],
  [/\b(429|5\d\d)\b|rate limit|provider/i, "المزوّد رجّع خطأ — انتظر شوي وابدأ دفعة جديدة."],
];

/**
 * One Arabic sentence for why a finished batch did not finish normally, or
 * null when it did. Never the raw code or the English log text.
 */
export function batchProblemSentence(job: {
  status: string;
  lastError?: string | null;
  awaitingReviewReason?: string | null;
}): string | null {
  const raw = (
    job.status === "failed"
      ? (job.lastError ?? "")
      : job.status === "awaiting_review"
        ? (job.awaitingReviewReason ?? "")
        : ""
  ).trim();
  if (job.status === "cancelled") return "الدفعة ملغاة.";
  if (job.status !== "failed" && (!raw || raw === NORMAL_HANDOFF_REASON)) return null;
  const code = /^([A-Z][A-Z0-9_]{3,})(?::|\s|$)/.exec(raw)?.[1];
  if (code === "SEARCH_CREDITS_EXHAUSTED") return searchCreditsSentence(raw);
  if (code && BLOCKER_SENTENCES[code]) return BLOCKER_SENTENCES[code];
  const known = RUN_PROBLEMS.find(([pattern]) => pattern.test(raw));
  if (known) return known[1];
  return ARABIC.test(raw) ? raw : "الدفعة وقفت لسبب تقني — ابدأ دفعة جديدة، والسبب في سجل الدفعات.";
}

/** What a batch loses questions to when this service's balance is spent. */
const SEARCH_LOSSES: EngineJobShortfall["reason"][] = ["missing_picture", "failed_check", "service_down"];
const EXPLAINS_LOSS: Record<EngineCreditNotice["service"], EngineJobShortfall["reason"][]> = {
  serper: SEARCH_LOSSES,
  brave: SEARCH_LOSSES,
  openrouter: ["missing_picture", "service_down", "generation"],
};

/** What most of a batch's questions were dropped for. */
export function shortfallWords(scopeName: string | null): Record<EngineJobShortfall["reason"], string> {
  const of = scopeName ? ` ${scopeName}` : "";
  return {
    missing_picture: `صور${of} ناقصة`,
    missing_audio: `أصوات${of} ناقصة`,
    duplicate: "الباقي مكرر",
    failed_check: "الباقي ما عدّى الفحص",
    service_down: "خدمة البحث ما ترد",
    generation: "النموذج ما كمّل الباقي",
    used_up: "خلصت الأغاني الحقيقية",
  };
}

/**
 * «ولّدنا 13 من 15 — صور الطيور ناقصة»: what a batch that ended short made, and
 * what most of the rest was dropped for. Null when it made all it was asked.
 */
export function shortfallSentence(
  shortfall: EngineJobShortfall | null | undefined,
  scopeName: string | null,
  notices?: readonly EngineCreditNotice[],
): string | null {
  if (!shortfall) return null;
  const spent = (notices ?? []).filter(
    ({ service, state }) => state === "spent" && EXPLAINS_LOSS[service].includes(shortfall.reason),
  );
  const dropped = shortfallWords(scopeName)[shortfall.reason];
  // Without the balance the batch would have found them: that is the reason.
  const reason = spent.length
    ? `رصيد ${spent.map(({ service }) => SERVICE_NAMES[service]).join(" و")} خلص`
    : dropped;
  const stop = shortfall.stoppedBy === "budget" ? "، والميزانية ما تكفي نعوّضها" : "";
  return `ولّدنا ${shortfall.produced} من ${shortfall.target} — ${reason}${stop}`;
}

/**
 * The engine's own explanation (inventory, job failures) already speaks Arabic:
 * its message, then its fix when it is a setup problem.
 */
export function explanationSentence(explanation: EngineExplanation): string {
  if (!explanation.message || !ARABIC.test(explanation.message))
    return engineBlockerSentence(explanation.code, explanation.raw);
  return explanation.fix ? `${explanation.message} ${explanation.fix}` : explanation.message;
}

/** The sentence, with the code and the raw reason folded under «تفاصيل تقنية». */
export function EngineBlocker({
  code: codeProp,
  reason: reasonProp,
  explanation,
  testId,
  tone = "coral",
  plain = false,
  children,
}: {
  code?: string | null;
  reason?: string | null;
  explanation?: EngineExplanation | null;
  testId?: string;
  tone?: "coral" | "gold";
  /** Just the sentence: the caller shows the code in its own technical block. */
  plain?: boolean;
  children?: React.ReactNode;
}) {
  const code = explanation?.code ?? codeProp;
  const reason = explanation?.raw ?? reasonProp;
  const sentence = explanation
    ? explanationSentence(explanation)
    : engineBlockerSentence(code, reason);
  const technical = [code, reason && reason !== sentence ? reason : null].filter(Boolean);
  return (
    <div
      role="alert"
      data-testid={testId}
      data-blocker-code={code ?? undefined}
      className={`rounded-xl border border-brand-navy p-4 text-small text-brand-navy shadow-sm ${
        tone === "gold" ? "bg-brand-gold-tint" : "bg-brand-coral-tint"
      }`}
    >
      <p className="flex items-start gap-2 font-semibold leading-prose">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{sentence}</span>
      </p>
      {children}
      {!plain && technical.length > 0 && (
        <details className="mt-2 text-caption">
          <summary className="cursor-pointer font-medium">تفاصيل تقنية</summary>
          <div className="mt-1.5 space-y-1">
            {technical.map((line) => (
              <AdminMono key={line} className="block whitespace-pre-wrap break-words">
                {line}
              </AdminMono>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

/**
 * The generate button's cost, as a suffix only when there is one:
 * «— 0.8 ر.س». A free batch carries no suffix at all.
 */
export function costSuffix(sar: number | null | undefined): string {
  if (typeof sar !== "number" || !Number.isFinite(sar) || sar <= 0) return "";
  const amount = sar.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: sar < 0.01 ? 3 : 2,
  });
  return ` — ${amount} ر.س`;
}

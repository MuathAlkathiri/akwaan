/**
 * What went wrong with a batch, said to the owner in Arabic.
 *
 * The engine writes its reasons in English for logs (`lastError`,
 * `awaitingReviewReason`, a readiness `blockedReason`). The inventory shows them
 * to the person who runs the engine, so each reason the engine owns is turned
 * into one Arabic sentence. A setup problem — something only a change of
 * configuration fixes — also carries a one-sentence Arabic fix.
 *
 * An unrecognised reason is not hidden: it keeps its code `UNKNOWN`, a generic
 * Arabic sentence, and the raw text for whoever has to look further.
 */
export interface EngineJobExplanation {
  /** Stable machine code, e.g. `PRICING_NOT_CONFIGURED`, or `UNKNOWN`. */
  code: string;
  /** One Arabic sentence: what happened. */
  message: string;
  /** One Arabic sentence: what to change. Set only for setup problems. */
  fix: string | null;
  /** The engine's own text, unchanged. */
  raw: string;
}

interface Rule {
  code: string;
  /** Matched against the raw text when the text does not lead with the code. */
  pattern?: RegExp;
  message: string;
  fix?: string;
}

/**
 * Setup problems: nothing the batch did, and retrying will not help until the
 * configuration changes.
 */
const SETUP_RULES: Rule[] = [
  {
    code: 'ENGINE_DISABLED',
    message: 'محرك المحتوى مطفأ في هذه البيئة.',
    fix: 'فعّل CONTENT_ENGINE_ENABLED في إعدادات الخادم ثم أعد المحاولة.',
  },
  {
    code: 'PROVIDER_NOT_CONFIGURED',
    message: 'ما فيه مزوّد نماذج محدد للمحرك.',
    fix: 'حدد ENGINE_PROVIDER_NAME في إعدادات الخادم (مثل openrouter).',
  },
  {
    code: 'GENERATION_MODEL_NOT_CONFIGURED',
    message: 'ما فيه نموذج توليد محدد للمحرك.',
    fix: 'حدد ENGINE_GENERATION_MODEL في إعدادات الخادم.',
  },
  {
    code: 'ENGINE_AI_PROVIDER_DISABLED',
    message: 'المحرك ما عنده مزوّد نماذج جاهز للاتصال.',
    fix: 'تأكد من تفعيل ENGINE_LIVE_PROVIDER_ENABLED ووجود مفتاح المزوّد في إعدادات الخادم.',
  },
  {
    code: 'LIVE_PROVIDER_DISABLED',
    message: 'الاتصال الفعلي بالمزوّد مقفول.',
    fix: 'فعّل ENGINE_LIVE_PROVIDER_ENABLED في إعدادات الخادم.',
  },
  {
    code: 'PROVIDER_CREDENTIALS_MISSING',
    message: 'مفتاح المزوّد غير موجود.',
    fix: 'أضف OPENROUTER_API_KEY في إعدادات الخادم.',
  },
  {
    code: 'PROVIDER_CONFIG_INCOMPLETE',
    message: 'إعدادات المزوّد أو النموذج أو التسعير ناقصة.',
    fix: 'راجع متغيرات ENGINE_* والتسعير في إعدادات الخادم.',
  },
  {
    code: 'PRICING_NOT_CONFIGURED',
    pattern: /^No configured pricing for /,
    message: 'سعر النموذج غير مُعرّف، فالمحرك يرفض الصرف بدون سعر معروف.',
    fix: 'أضف سعر النموذج المستخدم في إعدادات تسعير المحرك ثم أعد المحاولة.',
  },
  {
    code: 'MONTHLY_BUDGET_EXCEEDED',
    message: 'ميزانية الشهر ما تكفي لهذه الدفعة.',
    fix: 'انتظر بداية الشهر الجديد أو ارفع سقف الميزانية الشهرية بقرار منك.',
  },
  {
    code: 'BATCH_CAP_EXCEEDED',
    message: 'تكلفة الدفعة المتوقعة أعلى من سقف الدفعة الواحدة.',
    fix: 'اطلب عددًا أقل في الدفعة أو ارفع سقف الدفعة بقرار منك.',
  },
  {
    code: 'AUTHORING_RULE_CONFLICT',
    pattern: /^Structured rule conflict/i,
    message: 'قواعد التأليف لهذا النطاق متعارضة.',
    fix: 'يلزم تعديل ملفات قواعد العالم أو النطاق أو الميكانيكية لإزالة التعارض.',
  },
  {
    code: 'JOB_PROVENANCE_INSUFFICIENT',
    message: 'الدفعة قديمة وما تحمل مواصفات التوليد الكاملة، فما يمكن تشغيلها.',
    fix: 'ابدأ دفعة جديدة بدلها.',
  },
];

/** Problems of the run itself: a retry, or a new batch, may well succeed. */
const RUN_RULES: Rule[] = [
  {
    code: 'ATTEMPT_LIMIT_REACHED',
    pattern: /attempt limit reached/i,
    message: 'انقطعت الدفعة أكثر من مرة ووصلت حد المحاولات.',
  },
  {
    code: 'RUN_INTERRUPTED_ATTEMPTS_EXHAUSTED',
    message: 'انقطعت الدفعة أكثر من مرة ووصلت حد المحاولات.',
  },
  {
    code: 'PLANNER_FAILURE',
    message: 'ما قدر المحرك يوزّع الدفعة على العائلات المتاحة.',
  },
  {
    code: 'FAMILY_BANK_EXHAUSTED',
    message: 'خلصت أسئلة بنك العائلة.',
  },
  {
    code: 'SOURCED_NUMBERS_EXHAUSTED',
    message: 'خلصت الأرقام الموثقة لهذي العائلة.',
  },
  {
    code: 'SONG_LENGTH_CATALOG_EXHAUSTED',
    message: 'خلصت الأغاني اللي نقدر نسأل عن طولها.',
  },
  {
    code: 'BOMB_CLIP_SOURCES_EXHAUSTED',
    message:
      'خلصت المقاطع المعتمدة في «من أول نغمة» لهذا النطاق. اعتمد أغاني زيادة أول.',
  },
  {
    code: 'SONG_SOUND_SONGS_EXHAUSTED',
    message:
      'أغاني هذا النطاق ما تكفي لهذي الدفعة حتى بعد البحث. جرّب بعد شوي أو اطلب عدد أقل.',
  },
  {
    code: 'SONG_SOUND_STORE_INCOMPLETE',
    message:
      'متجر الأغاني ما عطانا صوت بعض أغاني هذا النطاق، والباقي ما يكفي الدفعة. جرّب بعد شوي.',
  },
  {
    code: 'FIRST_NOTE_SONGS_EXHAUSTED',
    message: 'خلصت الأغاني الحقيقية في هذا النطاق.',
  },
  {
    code: 'FIRST_NOTE_CATALOG_UNAVAILABLE',
    message: 'متجر الأغاني ما رد، فما قدرنا نجيب الأغاني.',
  },
  {
    code: 'FC_CARD_PLAN_UNAVAILABLE',
    message: 'ما لقينا بطاقات تكفي للدفعة.',
  },
  {
    code: 'SEARCH_CREDITS_EXHAUSTED',
    message: 'رصيد البحث خلص.',
  },
  {
    code: 'PROVIDER_OUTPUT_TOKENS_EXHAUSTED',
    pattern: /OUTPUT_TOKENS_EXHAUSTED|finish_reason=length/i,
    message: 'رد النموذج انقطع قبل أن يكتمل.',
  },
  {
    code: 'PROVIDER_OUTCOME_AMBIGUOUS',
    pattern: /ambiguous|REQUIRES_RECONCILIATION/i,
    message:
      'ما نعرف إن كان المزوّد نفّذ الطلب أو لا، فتوقف المحرك حتى لا يدفع مرتين.',
  },
  {
    code: 'BOMB_PICTURES_EXHAUSTED',
    pattern: /BOMB_PICTURES_EXHAUSTED|bomb-pictures\.json/i,
    message: 'خلصت الصور الجاهزة في قائمة هذا النطاق.',
    fix: 'قلّل عدد الأسئلة في الدفعة أو أضف عناصر جديدة للنطاق.',
  },
  {
    code: 'CANDIDATE_PARSE_FAILED',
    pattern: /parse|schema|JSON/i,
    message: 'رد النموذج ما جاء بالشكل المطلوب.',
  },
  {
    code: 'PROVIDER_TIMEOUT',
    pattern: /timed? ?out|timeout|ETIMEDOUT|ECONNRESET|socket hang up/i,
    message: 'المزوّد تأخر في الرد أو انقطع الاتصال.',
  },
  {
    code: 'PROVIDER_ERROR',
    pattern: /\b(429|5\d\d)\b|rate limit|provider/i,
    message: 'المزوّد رجّع خطأ.',
  },
];

const LEADING_CODE = /^([A-Z][A-Z0-9_]{3,})(?::|\s-|\s|$)/;

const build = (rule: Rule, raw: string): EngineJobExplanation => ({
  code: rule.code,
  message: rule.message,
  fix: rule.fix ?? null,
  raw,
});

/** Turns an engine reason into the owner's sentence. Null for no reason. */
export function explainEngineReason(
  raw: string | null | undefined,
): EngineJobExplanation | null {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return null;
  const rules = [...SETUP_RULES, ...RUN_RULES];
  const leading = LEADING_CODE.exec(text)?.[1];
  if (leading) {
    const byCode = rules.find((rule) => rule.code === leading);
    if (byCode) return build(byCode, text);
  }
  const byPattern = rules.find((rule) => rule.pattern?.test(text));
  if (byPattern) return build(byPattern, text);
  return {
    code: leading ?? 'UNKNOWN',
    message: 'تعثّرت الدفعة لسبب تقني.',
    fix: null,
    raw: text,
  };
}

/** True for a code whose fix is a configuration change, not a retry. */
export function isSetupProblem(code: string | null | undefined): boolean {
  return Boolean(code && SETUP_RULES.some((rule) => rule.code === code));
}

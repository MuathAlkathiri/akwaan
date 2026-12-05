import type { EngineJobStatus } from "./api";

export const TERMINAL_JOB_STATUSES = new Set([
  "awaiting_review",
  "completed",
  "failed",
  "cancelled",
]);

export const isTerminalJobStatus = (status: string | undefined | null): boolean =>
  Boolean(status && TERMINAL_JOB_STATUSES.has(status));

export const isJobRunnable = (job: EngineJobStatus | null | undefined): boolean => {
  if (!job) return false;
  if (job.status !== "queued") return false;
  if (job.cancellationRequested) return false;
  if (job.provenanceComplete === false) return false;
  return true;
};

export const cancellationFeedback = (recorded: boolean, jobId: string, status: string): string =>
  `${recorded ? "تم تسجيل طلب إلغاء" : "تعذر تسجيل طلب الإلغاء أو لم يعد متاحاً للدفعة"} (${jobId}) — الحالة الحالية: ${JOB_STATUS_LABELS[status]?.label ?? status}.`;

export const JOB_STATUS_LABELS: Record<
  string,
  { label: string; description: string; badgeClass: string }
> = {
  queued: {
    label: "في الانتظار",
    description: "الدفعة مسجلة وتنتظر أمر التشغيل المباشر لهذه الدفعة تحديداً.",
    badgeClass: "border-brand-gold bg-brand-gold-tint text-brand-bronze",
  },
  leased: {
    label: "قيد التشغيل",
    description: "الدفعة مؤجرة حالياً وتعمل مراحل التوليد والفحص.",
    badgeClass: "border-brand-mist bg-brand-lavender text-brand-plum",
  },
  awaiting_review: {
    label: "جاهزة للمراجعة",
    description: "اكتمل التوليد الآلي وتنتظر الدفعة قرار المراجع البشري.",
    badgeClass: "border-brand-navy bg-brand-mint text-brand-navy",
  },
  completed: {
    label: "مكتملة",
    description: "اكتملت الدفعة بنجاح.",
    badgeClass: "border-brand-navy bg-brand-mint text-brand-navy",
  },
  failed: {
    label: "فشلت",
    description: "توقفت الدفعة بسبب خطأ؛ راجع سبب الفشل أدناه.",
    badgeClass: "border-brand-navy bg-brand-coral text-brand-navy",
  },
  cancelled: {
    label: "ملغاة",
    description: "تم إلغاء الدفعة بطلب من المشرف.",
    badgeClass: "border-brand-mist bg-brand-lavender text-brand-slate",
  },
};

export const PIPELINE_STAGE_LABELS: Record<string, string> = {
  pending: "بانتظار البدء",
  context_resolved: "تمت قراءة السياق القانوني",
  generated: "تم توليد المرشحين",
  screened: "تم الفحص الحتمي",
  verified: "تم التحقق من الحقائق",
  compatibility_checked: "تم فحص التوافق",
  judged: "تم تحكيم الجودة",
  awaiting_review: "بانتظار المراجعة البشرية",
  provider_outcome_ambiguous: "نتيجة المزود غير حاسمة",
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  mixed: "مختلط (توزيع تجريبي متوازن)",
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب",
  relatively_difficult: "صعب نسبياً",
};

export const formatSarFromMicros = (
  micros: number | undefined | null,
): string => {
  if (typeof micros !== "number" || !Number.isFinite(micros)) {
    return "غير متاح";
  }
  return `${(micros / 1_000_000).toFixed(4)} ر.س (${micros.toLocaleString("en-US")} ميكرو)`;
};

export const totalCandidatesCount = (
  candidates: Record<string, number> | undefined | null,
): number => {
  if (!candidates) return 0;
  return Object.values(candidates).reduce(
    (sum, n) => sum + (typeof n === "number" ? n : 0),
    0,
  );
};

export interface ExtractedApiError {
  status?: number;
  code?: string;
  message: string;
  isTimeoutOrNetwork: boolean;
}

/** axios's own English wording («Request failed with status code 503»). */
const isTransportMessage = (message: string) =>
  /^(Request failed with status code|Network Error|timeout of)/i.test(message);

export const extractApiError = (
  err: unknown,
  fallback: string,
): ExtractedApiError => {
  const response = (
    err as {
      response?: {
        status?: number;
        data?: {
          code?: string;
          message?: string | string[];
          error?: { code?: string; message?: string };
        };
      };
      code?: string;
      message?: string;
    }
  )?.response;

  const status = response?.status;
  const data = response?.data;
  const code =
    data?.code ??
    data?.error?.code ??
    (typeof data?.message === "string" && data.message.includes(":")
      ? data.message.split(":")[0]?.trim()
      : undefined);

  const rawMessage = data?.message ?? data?.error?.message;
  const message = Array.isArray(rawMessage)
    ? rawMessage.join(" — ")
    : typeof rawMessage === "string" && rawMessage.trim().length > 0
      ? rawMessage
      : err instanceof Error && err.message && !isTransportMessage(err.message)
        ? err.message
        : fallback;

  const errCode = (err as { code?: string })?.code;
  const isTimeoutOrNetwork =
    !response ||
    errCode === "ECONNABORTED" ||
    errCode === "ETIMEDOUT" ||
    status === 502 ||
    status === 504 ||
    /timeout|network error/i.test(message);

  return {
    status,
    code,
    message,
    isTimeoutOrNetwork,
  };
};

export const CANDIDATE_PIPELINE_STATUS_LABELS: Record<
  string,
  { label: string; badgeClass: string }
> = {
  screened_reject: {
    label: "مرفوض آلياً",
    badgeClass: "border-brand-navy bg-brand-coral text-brand-navy font-medium",
  },
  awaiting_review: {
    label: "جاهز للمراجعة",
    badgeClass: "border-brand-navy bg-brand-mint text-brand-navy font-medium",
  },
  screened_pass: {
    label: "اجتاز الفحص",
    badgeClass: "border-brand-mist bg-brand-lavender text-brand-plum font-medium",
  },
  fact_blocked: {
    label: "تعثر الحقائق",
    badgeClass: "border-brand-gold bg-brand-gold-tint text-brand-bronze font-medium",
  },
  generated: {
    label: "تم التوليد",
    badgeClass: "border-brand-mist bg-brand-lavender text-brand-slate",
  },
  generation_failed: {
    label: "فشل التوليد",
    badgeClass: "border-brand-navy bg-brand-coral text-brand-navy",
  },
};

export const CANDIDATE_REVIEW_STATUS_LABELS: Record<
  string,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "بانتظار القرار البشري",
    badgeClass: "border-brand-gold bg-brand-gold-tint text-brand-bronze",
  },
  approved: {
    label: "معتمد بشرياً",
    badgeClass: "border-brand-navy bg-brand-mint text-brand-navy font-medium",
  },
  rejected: {
    label: "مرفوض بشرياً",
    badgeClass: "border-brand-navy bg-brand-coral text-brand-navy font-medium",
  },
};

export interface CandidateStatusPresentation {
  /** One reviewer-facing label for the candidate's combined state. */
  label: string;
  badgeClass: string;
  /** True while a human decision is still outstanding for this candidate. */
  needsDecision: boolean;
}

/**
 * The candidate's single status, merging the screening pipeline status and the
 * human review status. Precedence follows what the reviewer can still do: a
 * created draft, then a human decision, then a terminal pipeline outcome, then
 * the pipeline stage of a candidate still waiting for review.
 */
export function candidateStatusPresentation(candidate: {
  status: string;
  reviewStatus: string;
  publishedContentItemId?: string | null;
}): CandidateStatusPresentation {
  if (candidate.publishedContentItemId) {
    return {
      label: "أُنشئت المسودة",
      badgeClass: CANDIDATE_REVIEW_STATUS_LABELS.approved.badgeClass,
      needsDecision: false,
    };
  }
  if (candidate.reviewStatus === "approved") {
    return {
      label: "معتمد",
      badgeClass: CANDIDATE_REVIEW_STATUS_LABELS.approved.badgeClass,
      needsDecision: false,
    };
  }
  if (candidate.reviewStatus === "rejected") {
    return {
      label: "مرفوض",
      badgeClass: CANDIDATE_REVIEW_STATUS_LABELS.rejected.badgeClass,
      needsDecision: false,
    };
  }
  switch (candidate.status) {
    case "screened_reject":
      return {
        label: "مرفوض آلياً",
        badgeClass: CANDIDATE_PIPELINE_STATUS_LABELS.screened_reject.badgeClass,
        needsDecision: false,
      };
    case "generation_failed":
      return {
        label: "فشل التوليد",
        badgeClass: CANDIDATE_PIPELINE_STATUS_LABELS.generation_failed.badgeClass,
        needsDecision: false,
      };
    case "fact_blocked":
      return {
        label: "تعثّر التحقق من الحقائق",
        badgeClass: CANDIDATE_PIPELINE_STATUS_LABELS.fact_blocked.badgeClass,
        needsDecision: true,
      };
    case "generated":
      return {
        label: "قيد الفحص",
        badgeClass: CANDIDATE_PIPELINE_STATUS_LABELS.generated.badgeClass,
        needsDecision: true,
      };
    default:
      return {
        label: "بانتظار المراجعة",
        badgeClass: CANDIDATE_REVIEW_STATUS_LABELS.pending.badgeClass,
        needsDecision: true,
      };
  }
}

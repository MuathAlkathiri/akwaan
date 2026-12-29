"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { aliasKindLabel } from "@/features/answer-aliases/model";
import { InventoryPanel } from "./inventory-panel";
import { BatchSubmissionPanel } from "./batch-submission-panel";
import { JobsHistoryPanel } from "./jobs-history-panel";
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Lock,
  Pencil,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { showToast } from "@/components/ui/toast";
import { SectionCard } from "@/components/shared";
import { AdminMono, AdminPageHeader } from "@/components/admin";
import {
  ADMIN_TABS_LIST as STUDIO_TABS_LIST,
  ADMIN_TABS_TRIGGER as STUDIO_TABS_TRIGGER,
} from "@/features/world-management/components/shared/admin-tabs";
import { batchKeys, batchTitle, useEngineNames } from "./engine-names";
import { EntityFormDialog } from "@/features/world-management/components/shared/entity-form-dialog";
import { ContentItemForm } from "@/features/world-management/components/content-items/content-item-form";
import type { ContentItem } from "@/features/world-management/types";
import { closestUnitFor } from "@/features/live-game-session/closest-value";
import * as api from "./api";
import { DeduplicationPanel } from "./deduplication-panel";
import { CreativeSlotInspector } from "./creative-slot-inspector";
import { getMediaUrl } from "@/lib/api/media-url";
import { CandidateMediaPanel } from "./candidate-media-panel";
import { MediaLibraryPanel } from "./media-library-panel";
import { BatchQuickReview } from "./batch-quick-review";
import { isRevisionRace, NOT_REJECTED, refusalOfError, warningShown } from "./publish-candidate";
import { CheckNotes, SearchWarning } from "./search-warning";
import { BatchResults } from "./batch-results";
import { AutopilotPanel } from "./autopilot-panel";
import { MediaFetchServiceNotice, MediaFetchServicePanel } from "./media-fetch-service";
import { ProductionList } from "./production-list";
import { useProductionSubmitter } from "./production-submitter";
import { QUALITY_DETAILS, type RejectMarks, rejectionBody } from "./reject-reasons";

/** Recorded with a rights acknowledgment made as part of a one-click approval. */
const QUICK_RIGHTS_NOTE =
  "اعتماد سريع: شفت الصورة ومصدرها، وأقرّ باستخدامها مع بقاء حالة الحقوق كما هي.";
import {
  INCOMPLETE_HISTORICAL_CODES,
  INCONCLUSIVE_COMPARISON_CODES,
  POTENTIAL_OVERLAP_CODES,
  PROVEN_DUPLICATE_CODES,
  hasIncompleteHistoricalVerification,
  hasProvenDuplicate,
  overlapRequirementsFromFindings,
  overlapRequirementsFromServer,
  summarizeDeduplication,
  type OverlapRequirement,
} from "./deduplication-findings";
import type {
  FactualOverrideCode,
  FactualState,
  NotDuplicateStep,
  QualityRubric,
  ReviewCandidate,
} from "./types";
import {
  candidateStatusPresentation,
  DIFFICULTY_LABELS,
} from "./job-status-helpers";
import {
  CANDIDATE_URL_PARAM,
  adjacentCandidates,
  isShortcutBlockedTarget,
} from "./review-navigation";

export type StudioSurface = "inventory" | "generate" | "jobs" | "review" | "library";

const FACTUAL_STATE_LABEL = {
  SUPPORTED: "مدعوم",
  UNSUPPORTED: "غير مدعوم",
  CONTRADICTED: "متناقض",
  UNRESOLVED: "غير محسوم",
} as const;

/** The five quality scores, 1 to 5, named the way a reviewer reads them. */
export const QUALITY_SCORE_LABEL = {
  correctness: "صحة المعلومة",
  mechanicFit: "ملاءمة المكانيكا",
  clarity: "الوضوح",
  multiplayerFit: "ملاءمة اللعب الجماعي",
  originality: "الأصالة",
} as const;

const FILTER_SELECT =
  "h-10 w-full min-w-0 rounded-[10px] border-2 border-brand-navy bg-white px-3 text-small font-normal text-brand-navy";

const STUDIO_SURFACES: { key: StudioSurface; label: string }[] = [
  { key: "generate", label: "التوليد" },
  { key: "inventory", label: "المخزون" },
  { key: "review", label: "مراجعة المرشحين" },
  { key: "library", label: "مكتبة الصور" },
];

export const STUDIO_STORAGE_KEY = "akwaan.contentEngineStudio.state.v1";
const DEDUPLICATION_FINDING_CODES = new Set<string>([
  ...INCOMPLETE_HISTORICAL_CODES,
  ...INCONCLUSIVE_COMPARISON_CODES,
  ...POTENTIAL_OVERLAP_CODES,
  ...PROVEN_DUPLICATE_CODES,
]);

interface PersistedStudioState {
  surface: StudioSurface;
  activeJobId: string | null;
  filters: {
    jobId: string;
    worldKey: string;
    scopeKey: string;
    status: string;
  };
}

const readInitialStudioState = (): PersistedStudioState => {
  const fallback: PersistedStudioState = {
    surface: "generate",
    activeJobId: null,
    filters: {
      jobId: "",
      worldKey: "",
      scopeKey: "",
      status: "awaiting_review",
    },
  };

  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.sessionStorage?.getItem(STUDIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
      if (
        parsed.surface === "inventory" ||
        parsed.surface === "generate" ||
        parsed.surface === "jobs" ||
        parsed.surface === "review" ||
        parsed.surface === "library"
      ) {
        fallback.surface = parsed.surface;
      }
      if (typeof parsed.activeJobId === "string" && parsed.activeJobId) {
        fallback.activeJobId = parsed.activeJobId;
      }
      if (parsed.filters && typeof parsed.filters === "object") {
        fallback.filters = {
          jobId: parsed.filters.jobId ?? "",
          worldKey: parsed.filters.worldKey ?? "",
          scopeKey: parsed.filters.scopeKey ?? "",
          status: parsed.filters.status ?? "awaiting_review",
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const qSurface = params.get("surface");
    if (
      qSurface === "inventory" ||
      qSurface === "generate" ||
      qSurface === "jobs" ||
      qSurface === "review"
    ) {
      fallback.surface = qSurface;
    }
    const qJobId = params.get("jobId");
    if (qJobId) {
      fallback.activeJobId = qJobId;
      if (!fallback.filters.jobId) {
        fallback.filters.jobId = qJobId;
      }
    }
    const qWorld = params.get("worldKey");
    if (qWorld) fallback.filters.worldKey = qWorld;
    const qScope = params.get("scopeKey");
    if (qScope) fallback.filters.scopeKey = qScope;
    // A candidate link is a review link even when it names no surface.
    if (params.get(CANDIDATE_URL_PARAM) && !qSurface) {
      fallback.surface = "review";
    }
  } catch {
    // Ignore URL param errors
  }

  return fallback;
};

/** The candidate a direct link, refresh or history entry points at. */
const readCandidateFromUrl = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  try {
    return (
      new URLSearchParams(window.location.search).get(CANDIDATE_URL_PARAM) ??
      undefined
    );
  } catch {
    return undefined;
  }
};

const LARGE_LAYOUT_QUERY = "(min-width: 1024px)";

const DECISION_REQUIREMENTS_ID = "candidate-decision-requirements";

/**
 * In-memory record of approvals whose outcome is unknown, kept in the shared
 * QueryClient alongside sessionStorage. It survives the workspace remounting
 * within this app session; it does not survive a full page reload, where only
 * sessionStorage (when writable) and the server's revision checks remain.
 * Its own root key keeps it out of the review list's prefix invalidations.
 */
const UNKNOWN_APPROVALS_QUERY_KEY = ["content-engine-unknown-approvals"] as const;

function rememberUnknownApprovals(
  client: QueryClient,
  ids: ReadonlySet<string>,
) {
  // Never garbage-collected: forgetting an unknown outcome is the unsafe failure.
  client.setQueryDefaults(UNKNOWN_APPROVALS_QUERY_KEY, { gcTime: Infinity });
  client.setQueryData(UNKNOWN_APPROVALS_QUERY_KEY, [...ids]);
}

/**
 * One line telling the reviewer what the decision bar is waiting for. It reads
 * the same eligibility the buttons use; it never enables or disables anything.
 */
/**
 * How an approval blocker relates to the combined "save assessment and
 * approve" action. Server blockers arrive as text only, so they are matched by
 * their stable wording (server and client variants share these phrases).
 *
 * - `saved-by-action`: asks for an assessment to be saved for the current
 *   revision. The combined action does exactly that, so it is not a
 *   requirement; what the reviewer must still fill in is listed separately.
 * - `saved-assessment-content`: derived from the content of the assessment
 *   already saved. If the reviewer's inputs differ from it, the combined
 *   action replaces it and the server re-checks; if they are unchanged,
 *   saving again cannot help, so it remains a genuine blocker.
 * - `blocker`: anything else; the combined action cannot resolve it.
 */
export function classifyApprovalBlocker(
  message: string,
): "saved-by-action" | "saved-assessment-content" | "blocker" {
  if (
    message.includes("يجب حفظ التقييم البشري") ||
    message.includes("تم إبطال التقييم السابق") ||
    message.includes("لا يطابق رقم المراجعة الحالية؛ يلزم إعادة التقييم")
  ) {
    return "saved-by-action";
  }
  if (
    message.includes("الحالة المتناقضة تتطلب") ||
    message.includes("التحقق الآلي وجد تناقضًا")
  ) {
    return "saved-assessment-content";
  }
  return "blocker";
}

function DecisionBarSummary({
  candidate,
  requirements: pendingRequirements,
}: {
  candidate: ReviewCandidate;
  /** Exactly what keeps Approve disabled; computed once, shared with the button. */
  requirements: string[];
}) {
  let settled: string | null = null;
  if (candidate.publishedContentItemId) {
    settled = candidate.reviewDecision?.readyPublicationAuthorized === true
      ? "أُنشئ المحتوى القانوني؛ راجع حالة النشر أدناه."
      : "أُنشئت المسودة لهذا المرشح؛ لا قرار متبقٍ.";
  } else if (candidate.reviewStatus === "rejected") {
    settled = "رُفض هذا المرشح.";
  } else if (candidate.reviewStatus === "approved") {
    settled = "اعتُمد هذا المرشح؛ أنشئ المسودة عند استيفاء شروطها.";
  }

  const requirements = settled ? [] : pendingRequirements;

  const showRequirements = () => {
    const panel = document.getElementById(DECISION_REQUIREMENTS_ID);
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView?.({ block: "start" });
  };

  return (
    <div
      data-testid="decision-bar-summary"
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-caption"
    >
      {settled ? (
        <span className="font-medium text-foreground">{settled}</span>
      ) : requirements.length === 0 ? (
        <span className="font-semibold text-foreground">جاهز للاعتماد.</span>
      ) : (
        <>
          {/* One line while sticky; the full list is one click away. */}
          <span
            className="min-w-0 flex-1 text-foreground lg:truncate"
            title={requirements.join("\n")}
          >
            <span className="font-semibold">
              قبل الاعتماد ({requirements.length}):
            </span>{" "}
            {requirements[0]}
          </span>
          <button
            type="button"
            data-testid="button-show-decision-requirements"
            onClick={showRequirements}
            className="shrink-0 rounded font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            عرض كل المتطلبات
          </button>
        </>
      )}
    </div>
  );
}

const qualityDefaults: QualityRubric = {
  correctness: 0,
  mechanicFit: 0,
  clarity: 0,
  multiplayerFit: 0,
  originality: 0,
  explanation: "",
};

/** Player-facing band names, so a reviewer reads a phrase and not a slug. */
const CONFIDENCE_LABELS: Record<string, string> = {
  "near-certain": "شبه مؤكد — يعرفه الجميع على الأغلب",
  likely: "مرجّح — يعرفه أغلب الفرق",
  even: "متكافئ — نحو النصف",
  unlikely: "غير مرجّح — أغلب الفرق لا تعرفه",
  "near-impossible": "شبه مستحيل — لا يكاد أحد يعرفه",
};

const FACTUAL_OVERRIDE_LABELS: Record<FactualOverrideCode, string> = {
  ACCEPTED_WITH_EVIDENCE:
    "مقبول بدليل موثّق — يتطلب رابط دليل في التقييم البشري",
  CLAIM_NOT_ANSWER_CRITICAL:
    "الادعاء غير جوهري لصحة الإجابة",
  CLAIM_CORRECTED:
    "تم تصحيح الادعاء بتعديل المرشح — يتطلب تعديلاً مسجلاً",
};

const AUDIT_ACTION_LABELS: Record<string, string> = {
  edited: "تعديل المرشح",
  assessment_invalidated: "إبطال التقييم السابق",
  assessed: "تقييم بشري",
  approved: "اعتماد بشري للمرشح",
  rejected: "رفض المرشح",
  draft_created: "إنشاء مسودة قانونية",
  ready_published: "نشر المحتوى الجاهز",
  approval_carried_forward:
    "حفظ الاعتماد آلياً بعد إعادة تحقق دون تغيير",
};

/** The option's own label where it still exists, else its bare id. */
const optionLabel = (
  candidate: ReviewCandidate,
  optionId: string,
): string => {
  const options = (
    candidate.draft?.answerPayload as
      | { options?: Array<{ id?: string; label?: { ar?: string } }> }
      | undefined
  )?.options;
  const match = options?.find((option) => option.id === optionId);
  return match?.label?.ar ?? optionId;
};

const extractConflictDetails = (
  err: unknown,
  otherwise?: string,
): {
  message: string;
  isConflict: boolean;
  currentRevision?: number;
  code?: string;
  details?: Record<string, unknown>;
} => {
  const response = (
    err as {
      response?: {
        status?: number;
        data?: {
          currentRevision?: number;
          code?: string;
          details?: Record<string, unknown>;
        };
      };
    }
  )?.response;
  const code = typeof response?.data?.code === "string" ? response.data.code : undefined;
  const isConflict = isRevisionRace(err);
  return {
    message: refusalOfError(err, otherwise),
    isConflict,
    currentRevision: response?.data?.currentRevision,
    code,
    details:
      response?.data?.details && typeof response.data.details === "object"
        ? response.data.details
        : undefined,
  };
};

/**
 * Review-gate conflicts that are not revision races. They must never be shown
 * as "another reviewer changed this" and never retried automatically.
 */
const REVIEW_GATE_MESSAGES: Record<string, { approve: string; draft: string }> = {
  OVERLAP_ACKNOWLEDGMENT_REQUIRED: {
    approve:
      "تغيّرت أدلة التقاطع على الخادم أو لم يُقَرّ بها كلها. حُدّثت القائمة بالأدلة الحالية؛ راجع كل تقاطع وأقرّ به من جديد قبل الاعتماد.",
    draft:
      "تغيّرت أدلة التقاطع منذ الاعتماد، فلا يمكن إنشاء المسودة. أعد فحص التكرار ليعود المرشح إلى المراجعة البشرية، ثم قيّمه واعتمده من جديد.",
  },
  OVERLAP_ACKNOWLEDGMENT_STALE: {
    approve:
      "إقرار سابق لم يعد مطابقاً للأدلة الحالية على الخادم. حُدّثت القائمة؛ راجع الأدلة الحالية وأقرّ بها من جديد.",
    draft:
      "إقرار الاعتماد لم يعد مطابقاً للأدلة الحالية؛ أعد فحص التكرار ثم أعد المراجعة.",
  },
  OVERLAP_EVIDENCE_UNVERIFIABLE: {
    approve:
      "شبهة تقاطع محفوظة لا تحدد العنصر المرجعي، فلا يمكن الإقرار بها. أعد فحص التكرار لإعادة بناء الأدلة؛ إن تعذر ذلك يبقى الاعتماد محظوراً.",
    draft:
      "شبهة تقاطع غير قابلة للتحقق تمنع إنشاء المسودة. أعد فحص التكرار لإعادة بناء الأدلة.",
  },
  HISTORICAL_DUPLICATE_OR_OVERLAP: {
    approve: "تكرار مثبت مع محتوى قائم — لا يمكن الاعتماد. عدّل السؤال بالمحرر.",
    draft: "تكرار مثبت مع محتوى قائم — لا يمكن إنشاء المسودة.",
  },
  DUPLICATE_IN_BATCH: {
    approve: "مرشح آخر في الدفعة يكرر هذا المرشح — لا يمكن الاعتماد.",
    draft: "مرشح آخر في الدفعة يكرر هذا المرشح — لا يمكن إنشاء المسودة.",
  },
  HISTORICAL_VERIFICATION_INCOMPLETE: {
    approve: "سجل النطاق التاريخي غير مكتمل — لا يمكن الاعتماد حتى تنجح إعادة الفحص.",
    draft: "سجل النطاق التاريخي غير مكتمل — لا يمكن إنشاء المسودة.",
  },
  UNTRUSTED_CANDIDATE_APPROVAL: {
    approve: "بيانات الاعتماد غير موثوقة.",
    draft:
      "اعتماد غير موثوق — لا يمكن إنشاء المسودة؛ يلزم اعتماد بشري جديد.",
  },
};

export function ContentEngineReviewWorkspace() {
  const client = useQueryClient();
  const initial = useMemo(() => readInitialStudioState(), []);
  const [activeSurface, setActiveSurface] = useState<StudioSurface>(
    initial.surface,
  );
  const [activeJobId, setActiveJobId] = useState<string | null>(
    initial.activeJobId,
  );
  const [filters, setFilters] = useState(initial.filters);
  /** Batches started in this tab: the generator page keeps showing them. */
  const [startedJobIds, setStartedJobIds] = useState<string[]>(
    initial.activeJobId ? [initial.activeJobId] : [],
  );
  const pinStartedJob = useCallback(
    (jobId: string) =>
      setStartedJobIds((current) => (current.includes(jobId) ? current : [jobId, ...current])),
    [],
  );
  // A batch may be recorded while a detail page is open, so it only adds its
  // block to the results: the selection and the filters stay where they are.
  const productionSubmitter = useProductionSubmitter(pinStartedJob);
  // Held here because the cards unmount when a detail page opens.
  const rejectMarks = useState<RejectMarks>(() => new Map());
  /**
   * The detail page was opened from the generator page: the owner's view of it,
   * without the AI scores, compatibility and factual-override controls. The
   * full review workspace still has all of them.
   */
  const [ownerDetail, setOwnerDetail] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    readCandidateFromUrl,
  );
  /** The selection as of the latest render, for async callbacks. */
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  /** Set by a reviewer-initiated selection; consumed once the heading renders. */
  const focusDetailOnSelect = useRef(false);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  const decisionBarRef = useRef<HTMLDivElement>(null);
  const lastQueueIndex = useRef(-1);
  const [editOpen, setEditOpen] = useState(false);
  // «عدّل ثم اقبل»: the editor was opened on the way to approving, so a
  // successful save brings the reviewer straight to the decision. Saving
  // re-verifies the candidate, so it never approves on its own.
  const [approveAfterEdit, setApproveAfterEdit] = useState<string | null>(null);
  const [guideToApproval, setGuideToApproval] = useState<string | null>(null);
  const [editExplanation, setEditExplanation] = useState("");
  const [editClaimsText, setEditClaimsText] = useState("");
  const [editModalError, setEditModalError] = useState<string | null>(null);

  const [factualState, setFactualState] = useState<FactualState>("UNRESOLVED");
  const [factualExplanation, setFactualExplanation] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [quality, setQuality] = useState(qualityDefaults);

  const [decisionExplanation, setDecisionExplanation] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [detailedReview, setDetailedReview] = useState(false);
  const [publicationStage, setPublicationStage] = useState<"approval" | "draft" | "ready" | null>(null);
  const [rejectReasonOpen, setRejectReasonOpen] = useState(false);
  const [factualOverrideCode, setFactualOverrideCode] = useState<
    FactualOverrideCode | ""
  >("");
  const [overrideExplanation, setOverrideExplanation] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [revisionConflict, setRevisionConflict] = useState<{
    message: string;
    currentRevision?: number;
  } | null>(null);
  /** Fingerprints the reviewer explicitly acknowledged. Never pre-selected. */
  const [acknowledgedOverlaps, setAcknowledgedOverlaps] = useState<
    ReadonlySet<string>
  >(() => new Set());
  /** Current evidence as a 409 approval conflict reported it, per candidate revision. */
  const [serverOverlapEvidence, setServerOverlapEvidence] = useState<{
    candidateId: string;
    revision: number;
    requirements: OverlapRequirement[];
  } | null>(null);
  const lastActionKind = useRef<"approve" | "draft" | "other">("other");
  const decisionInFlight = useRef(false);
  const [storageBootstrap] = useState(() => {
    // The in-memory copy outlives this workspace (the QueryClient sits above
    // it), so an unknown outcome whose sessionStorage write failed is still
    // remembered after a remount, even if storage has since recovered.
    const remembered = client.getQueryData<string[]>(UNKNOWN_APPROVALS_QUERY_KEY) ?? [];
    if (typeof window === "undefined") return { available: true, ids: remembered };
    try {
      const raw = window.sessionStorage.getItem("akwaan.contentEngine.unknownApprovals") ?? "[]";
      const stored = JSON.parse(raw);
      if (!Array.isArray(stored) || stored.some((id) => typeof id !== "string")) throw new Error("Invalid verification state");
      window.sessionStorage.setItem("akwaan.contentEngine.unknownApprovals", raw);
      return { available: true, ids: [...new Set([...(stored as string[]), ...remembered])] };
    } catch { return { available: false, ids: remembered }; }
  });
  const [storageAvailable, setStorageAvailable] = useState(storageBootstrap.available);
  const [verifiedWithoutStorage, setVerifiedWithoutStorage] = useState<ReadonlySet<string>>(() => new Set());
  const [unknownApprovals, setUnknownApprovals] = useState<ReadonlySet<string>>(() => new Set(storageBootstrap.ids));
  const unknownApprovalsRef = useRef(unknownApprovals);
  const isReviewLocked = (id: string) => unknownApprovalsRef.current.has(id) || (!storageAvailable && !verifiedWithoutStorage.has(id));
  useEffect(() => {
    rememberUnknownApprovals(client, unknownApprovals);
    try { window.sessionStorage.setItem("akwaan.contentEngine.unknownApprovals", JSON.stringify([...unknownApprovals])); }
    catch { setStorageAvailable(false); }
  }, [client, unknownApprovals]);
  const [verifyingCandidates, setVerifyingCandidates] = useState<ReadonlySet<string>>(() => new Set());
  const verificationInFlight = useRef(new Set<string>());
  const savedRetry = useRef<{ candidateId: string; revision: number; payload: string } | null>(null);
  const hydratedCandidateId = useRef<string | null>(null);
  const assessmentBaseRevision = useRef<number | null>(null);
  const ownAssessmentRevision = useRef<{ candidateId: string; revision: number } | null>(null);
  const [assessmentStale, setAssessmentStale] = useState(false);
  const [assessmentReload, setAssessmentReload] = useState(0);

  // Decision input belongs to one candidate. Reset it in the same render that
  // changes the selection, so the next candidate never shows (or submits) the
  // previous one's note, reason, acknowledgments, errors or open editor.
  const [decisionStateFor, setDecisionStateFor] = useState(selectedId);
  if (decisionStateFor !== selectedId) {
    setDecisionStateFor(selectedId);
    setDecisionExplanation("");
    setRejectionReason("");
    setDetailedReview(false);
    setRejectReasonOpen(false);
    setAssessmentStale(false);
    setAcknowledgedOverlaps(new Set());
    setServerOverlapEvidence(null);
    setActionError(null);
    setRevisionConflict(null);
    setEditOpen(false);
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stateToPersist: PersistedStudioState = {
      surface: activeSurface,
      activeJobId,
      filters,
    };
    try {
      window.sessionStorage?.setItem(
        STUDIO_STORAGE_KEY,
        JSON.stringify(stateToPersist),
      );
    } catch {
      // Ignore storage write errors
    }
    try {
      const params = new URLSearchParams(window.location.search);
      params.set("surface", activeSurface);
      if (activeJobId) params.set("jobId", activeJobId);
      else params.delete("jobId");
      if (filters.worldKey) params.set("worldKey", filters.worldKey);
      else params.delete("worldKey");
      if (filters.scopeKey) params.set("scopeKey", filters.scopeKey);
      else params.delete("scopeKey");
      if (activeSurface === "review" && selectedId) {
        params.set(CANDIDATE_URL_PARAM, selectedId);
      } else {
        params.delete(CANDIDATE_URL_PARAM);
      }
      const nextQuery = params.toString();
      const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (nextUrl !== currentUrl) {
        window.history?.replaceState?.(null, "", nextUrl);
      }
    } catch {
      // Ignore history replace errors
    }
  }, [activeSurface, activeJobId, filters, selectedId]);

  /**
   * A reviewer's selection: one history entry per candidate, so Back and
   * Forward walk the candidates that were actually opened.
   */
  const selectCandidate = useCallback(
    (candidateId: string) => {
      focusDetailOnSelect.current = true;
      setSelectedId(candidateId);
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get(CANDIDATE_URL_PARAM) === candidateId) {
          // Already open: nothing changes, so focus it directly.
          focusDetailOnSelect.current = false;
          detailHeadingRef.current?.focus({ preventScroll: true });
          detailHeadingRef.current?.scrollIntoView?.({ block: "start" });
          return;
        }
        params.set("surface", "review");
        params.set(CANDIDATE_URL_PARAM, candidateId);
        window.history?.pushState?.(
          null,
          "",
          `${window.location.pathname}?${params.toString()}`,
        );
      } catch {
        // Ignore history push errors; selection still works.
      }
    },
    [],
  );

  // Back/Forward restore the candidate (and surface) the entry was made for.
  useEffect(() => {
    const onPopState = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const surface = params.get("surface");
        if (surface === "inventory" || surface === "generate" || surface === "jobs" || surface === "review" || surface === "library") {
          setActiveSurface(surface);
        }
        setSelectedId(params.get(CANDIDATE_URL_PARAM) ?? undefined);
      } catch {
        // Ignore malformed history entries.
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Move focus to the opened candidate, and bring its heading into view below
  // the sticky site header. Only for reviewer-initiated selections, never for a
  // page load, so arriving from a link does not steal focus.
  useEffect(() => {
    if (!focusDetailOnSelect.current || !selectedId) return;
    const frame = window.requestAnimationFrame(() => {
      const heading = detailHeadingRef.current;
      if (!heading) return;
      focusDetailOnSelect.current = false;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView?.({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedId]);

  const clearSelectionAndUrlParam = useCallback(() => {
    selectedIdRef.current = undefined;
    setSelectedId(undefined);
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has(CANDIDATE_URL_PARAM)) {
        params.delete(CANDIDATE_URL_PARAM);
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
        window.history?.replaceState?.(null, "", nextUrl);
      }
    } catch {
      // Ignore history replace errors
    }
  }, []);

  const handleCandidateHandoff = useCallback(
    (selection: {
      jobId: string;
      worldKey: string;
      scopeKey: string;
      mechanicKey?: string;
    }) => {
      clearSelectionAndUrlParam();
      setActiveJobId(selection.jobId);
      setFilters((current) => ({
        ...current,
        jobId: selection.jobId,
        worldKey: selection.worldKey || current.worldKey,
        scopeKey: selection.scopeKey || current.scopeKey,
      }));
      setActiveSurface("review");
    },
    [clearSelectionAndUrlParam],
  );

  const openDetailFromGenerator = (candidateId: string, jobId: string) => {
    // The whole batch in every state, so no filter can hide the card just pressed.
    setFilters({ jobId, worldKey: "", scopeKey: "", status: "" });
    setOwnerDetail(true);
    setActiveSurface("review");
    selectCandidate(candidateId);
  };
  useEffect(() => {
    if (activeSurface !== "review") setOwnerDetail(false);
  }, [activeSurface]);

  // A new surface starts at its top; the browser otherwise keeps the old
  // scroll offset and lands the reviewer on the footer.
  useEffect(() => {
    window.scrollTo?.({ top: 0 });
  }, [activeSurface]);

  const activeFilterJobId = filters.jobId.trim();
  const activeFilterJobIdRef = useRef(activeFilterJobId);
  activeFilterJobIdRef.current = activeFilterJobId;

  const list = useQuery({
    queryKey: ["content-engine-review", filters],
    queryFn: () =>
      api.listCandidates(
        Object.fromEntries(
          Object.entries(filters).map(([key, value]) => [
            key,
            value || undefined,
          ]),
        ),
      ),
  });
  const detail = useQuery({
    queryKey: ["content-engine-review-detail", selectedId],
    queryFn: () => api.getCandidate(selectedId!),
    enabled: Boolean(selectedId),
  });
  const rawCandidate =
    detail.data && detail.data.candidateId === selectedId
      ? detail.data
      : undefined;
  const isCandidateJobMismatch = Boolean(
    rawCandidate &&
      activeFilterJobId &&
      rawCandidate.jobId !== activeFilterJobId,
  );
  const candidate = isCandidateJobMismatch ? undefined : rawCandidate;
  const quickReview = candidate?.reviewEligibility?.quickReview;
  // «مو مكرر»: the only thing between this candidate and a one-click approval
  // is an overlap the reviewer can judge from the question shown beside it.
  const notDuplicateSteps =
    quickReview && !quickReview.eligible && !quickReview.eligibleWithMediaSteps && quickReview.eligibleWithNotDuplicate
      ? (quickReview.notDuplicateSteps ?? [])
      : [];
  const notDuplicateMode = notDuplicateSteps.length > 0;
  const quickEligible = Boolean(quickReview?.eligible || quickReview?.eligibleWithMediaSteps || notDuplicateMode);
  const quickMode = quickEligible && !detailedReview;
  const canonicalItem = useQuery({
    queryKey: ["content-engine-canonical-item", candidate?.publishedContentItemId],
    queryFn: () => api.getOverlapContentItem(candidate!.publishedContentItemId!),
    enabled: Boolean(candidate?.publishedContentItemId),
  });

  useEffect(() => {
    if (!isCandidateJobMismatch) return;
    clearSelectionAndUrlParam();
  }, [isCandidateJobMismatch, clearSelectionAndUrlParam]);

  const spending = useQuery({
    queryKey: ["content-engine-spending", candidate?.jobId],
    queryFn: () => api.getSpending(candidate!.jobId),
    enabled: Boolean(candidate?.jobId),
  });

  const queueRows = useMemo(() => list.data ?? [], [list.data]);
  const queueIds = useMemo(
    () => queueRows.map((row) => row.candidateId),
    [queueRows],
  );
  const adjacent = adjacentCandidates(
    queueIds,
    selectedId,
    lastQueueIndex.current,
  );
  useEffect(() => {
    if (adjacent.index >= 0) lastQueueIndex.current = adjacent.index;
  }, [adjacent.index]);
  const selectedRow =
    adjacent.index >= 0 ? queueRows[adjacent.index] : undefined;
  const reviewProgress = useMemo(() => {
    const decided = queueRows.filter(
      (row) => !candidateStatusPresentation(row).needsDecision,
    ).length;
    return { decided, total: queueRows.length };
  }, [queueRows]);
  const pendingDecisionCount = reviewProgress.total - reviewProgress.decided;
  const names = useEngineNames();
  const contextJobId = filters.jobId.trim() || activeJobId;
  const contextTitle = batchTitle(
    names,
    (list.data ?? []).find((row) => row.jobId === contextJobId)?.job,
  );

  // J / K walk the queue. Keystrokes typed into, or operating, a control
  // belong to that control, and an open dialog owns the keyboard.
  useEffect(() => {
    if (activeSurface !== "review" || editOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }
      if (isShortcutBlockedTarget(event.target)) return;
      // A / R press the decision bar's own buttons, so they obey exactly the
      // conditions the buttons do: nothing happens while one is disabled.
      if (event.code === "KeyA" || event.code === "KeyR") {
        const bar = decisionBarRef.current;
        const button = bar?.querySelector<HTMLButtonElement>(
          event.code === "KeyA"
            ? '[data-testid="button-approve-candidate"], [data-testid="button-quick-approve-candidate"]'
            : '[data-testid="button-reject-candidate"]',
        );
        if (!button || button.disabled) return;
        event.preventDefault();
        button.click();
        return;
      }
      // `code`, not `key`: the same physical keys on an Arabic layout.
      const target =
        event.code === "KeyJ"
          ? adjacent.nextId
          : event.code === "KeyK"
            ? adjacent.previousId
            : undefined;
      if (!target || isShortcutBlockedTarget(event.target)) return;
      event.preventDefault();
      selectCandidate(target);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeSurface,
    editOpen,
    adjacent.nextId,
    adjacent.previousId,
    selectCandidate,
  ]);

  // After «عدّل ثم اقبل» saves: land on the decision, on Approve when it is
  // ready, otherwise on what still keeps it disabled.
  useEffect(() => {
    if (!guideToApproval || editOpen || candidate?.candidateId !== guideToApproval) return;
    const frame = requestAnimationFrame(() => {
      const bar = decisionBarRef.current;
      if (!bar) return;
      bar.scrollIntoView?.({ block: "nearest" });
      const approve = bar.querySelector<HTMLButtonElement>(
        '[data-testid="button-approve-candidate"], [data-testid="button-quick-approve-candidate"]',
      );
      const requirements = bar.querySelector<HTMLButtonElement>(
        '[data-testid="button-show-decision-requirements"]',
      );
      (approve && !approve.disabled ? approve : (requirements ?? approve))?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [guideToApproval, editOpen, candidate?.candidateId, candidate?.reviewRevision]);
  useEffect(() => {
    if (guideToApproval && selectedId !== guideToApproval) setGuideToApproval(null);
  }, [guideToApproval, selectedId]);

  // Keep focused and scrolled-to content clear of the sticky site header and,
  // on large screens, the sticky decision bar.
  const hasDecisionBar = activeSurface === "review" && Boolean(candidate);
  useEffect(() => {
    if (activeSurface !== "review") return;
    const root = document.documentElement;
    const previousTop = root.style.scrollPaddingTop;
    const previousBottom = root.style.scrollPaddingBottom;
    root.style.scrollPaddingTop = "5.5rem";
    const media = window.matchMedia?.(LARGE_LAYOUT_QUERY);
    const bar = decisionBarRef.current;
    const apply = () => {
      root.style.scrollPaddingBottom =
        bar && media?.matches ? `${bar.offsetHeight + 24}px` : previousBottom;
    };
    apply();
    const observer =
      bar && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(apply)
        : undefined;
    if (bar) observer?.observe(bar);
    media?.addEventListener?.("change", apply);
    return () => {
      observer?.disconnect();
      media?.removeEventListener?.("change", apply);
      root.style.scrollPaddingTop = previousTop;
      root.style.scrollPaddingBottom = previousBottom;
    };
  }, [activeSurface, hasDecisionBar]);

  // Hydrate assessment and edit fields when the selected candidate or revision changes
  useEffect(() => {
    if (!candidate) return;
    const isNewCandidate = hydratedCandidateId.current !== candidate.candidateId;
    const ownSave = ownAssessmentRevision.current?.candidateId === candidate.candidateId && ownAssessmentRevision.current.revision === candidate.reviewRevision;
    // A new candidate or revision is new evidence: acknowledgments start empty.
    // The one exception is the revision this reviewer's own assessment save
    // produced: it changes no findings, so their acknowledgments still match
    // the evidence. The server re-validates every fingerprint at approval, and
    // a refreshed-evidence conflict prunes any that no longer match.
    if (isNewCandidate || !ownSave) setAcknowledgedOverlaps(new Set());
    setServerOverlapEvidence((previous) => previous?.candidateId === candidate.candidateId && previous.revision === candidate.reviewRevision ? previous : null);
    setEditClaimsText((candidate.factualClaims ?? []).join("\n"));
    setEditExplanation("");
    setEditModalError(null);
    const explicitlyReloaded = assessmentBaseRevision.current === null;
    const shouldHydrate = isNewCandidate || explicitlyReloaded;
    if (!shouldHydrate && assessmentBaseRevision.current !== candidate.reviewRevision && !ownSave) {
      setAssessmentStale(true);
    }
    if (shouldHydrate || ownSave) assessmentBaseRevision.current = candidate.reviewRevision;
    if (shouldHydrate) setAssessmentStale(false);
    hydratedCandidateId.current = candidate.candidateId;
    if (shouldHydrate && candidate.humanAssessment) {
      setFactualState(candidate.humanAssessment.factualState);
      setFactualExplanation(candidate.humanAssessment.factualExplanation ?? "");
      setEvidenceUrl(candidate.humanAssessment.evidence?.[0]?.url ?? "");
      setEvidenceTitle(candidate.humanAssessment.evidence?.[0]?.title ?? "");
      setEvidenceNote(candidate.humanAssessment.evidence?.[0]?.note ?? "");
      setQuality(candidate.humanAssessment.quality ?? qualityDefaults);
    } else if (shouldHydrate) {
      setFactualState("UNRESOLVED");
      setFactualExplanation("");
      setEvidenceUrl("");
      setEvidenceTitle("");
      setEvidenceNote("");
      setQuality(qualityDefaults);
    }
    if (shouldHydrate) {
      setFactualOverrideCode("");
      setOverrideExplanation("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate?.candidateId, candidate?.reviewRevision, assessmentReload]);

  /**
   * The candidate an action was started on. A reviewer can move to another
   * candidate before the server answers; the answer still belongs to this one.
   */
  type ActionTarget =
    | { candidateId: string; revision: number; jobId: string }
    | undefined;
  const actionTargetFor = (): ActionTarget =>
    candidate
      ? {
          candidateId: candidate.candidateId,
          revision: candidate.reviewRevision,
          jobId: candidate.jobId,
        }
      : undefined;
  /** True while the action's candidate is still the one on screen. */
  const isOnScreen = (target: ActionTarget) =>
    Boolean(
      target &&
        selectedIdRef.current === target.candidateId &&
        (!activeFilterJobIdRef.current ||
          target.jobId === activeFilterJobIdRef.current),
    );
  /** Prefix for a toast about a candidate the reviewer has already left. */
  const elsewhere = (target: ActionTarget) =>
    isOnScreen(target) ? "" : "المرشح السابق: ";

  const refresh = async (target: ActionTarget = actionTargetFor()) => {
    if (isOnScreen(target)) {
      setRevisionConflict(null);
      setActionError(null);
    }
    await client.invalidateQueries({ queryKey: ["content-engine-review"] });
    await client.invalidateQueries({ queryKey: ["content-engine-canonical-item"] });
    await client.invalidateQueries({
      queryKey: ["content-engine-review-detail", target?.candidateId ?? selectedIdRef.current],
    });
  };

  /** `shown` is what the page showed at the tap, never what a later answer carries. */
  const completePublication = async (approved: ReviewCandidate, shown: ReturnType<typeof warningShown>) => {
    let stage: "draft" | "ready" = "draft";
    try {
      setPublicationStage("draft");
      if (!approved.publishedContentItemId) await api.createCanonicalDraft(approved.candidateId, approved.reviewRevision, shown);
      const fresh = await api.getCandidate(approved.candidateId);
      if (fresh.reviewStatus !== "approved" || !fresh.publishedContentItemId || fresh.reviewDecision?.readyPublicationAuthorized !== true) throw new Error("تغيّر المرشح؛ راجع حالته قبل النشر.");
      stage = "ready";
      setPublicationStage("ready");
      const item = await api.publishCandidateReady(fresh.candidateId, fresh.reviewRevision, shown);
      if (item.id !== fresh.publishedContentItemId || item.status !== "ready" || item.readiness.blockers.length) throw new Error("تعذر تأكيد جاهزية المحتوى القانوني.");
      return item;
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      // Unknown: the buttons stay locked until the state is checked.
      const unknown = typeof status !== "number" || status === 408 || status === 429 || status >= 500;
      if (unknown) {
        unknownApprovalsRef.current = new Set(unknownApprovalsRef.current).add(approved.candidateId);
        rememberUnknownApprovals(client, unknownApprovalsRef.current);
        setUnknownApprovals(unknownApprovalsRef.current);
      }
      await client.invalidateQueries({ queryKey: ["content-engine-review"] });
      await client.invalidateQueries({ queryKey: ["content-engine-review-detail", approved.candidateId] });
      await client.invalidateQueries({ queryKey: ["content-engine-canonical-item"] });
      const failure = new Error(`${stage === "draft" ? "حُفظ الاعتماد وتعذر إنشاء المسودة" : "حُفظت المسودة وتعذر نشرها"}. ${unknown ? "تحقق من الحالة ثم أعد المحاولة." : refusalOfError(error)}`);
      Object.assign(failure, { publicationStageFailure: true });
      throw failure;
    } finally { setPublicationStage(null); }
  };

  const action = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onMutate: actionTargetFor,
    onSuccess: async (_data, _run, target) => {
      await refresh(target);
      showToast({ message: `${elsewhere(target)}${(_data as { status?: string } | null)?.status === "ready" ? "تم نشر المحتوى وهو جاهز." : "تم حفظ قرار المراجعة."}` });
    },
    onError: (err, _run, target) => {
      const parsed = extractConflictDetails(err, lastActionKind.current === "other" ? NOT_REJECTED : undefined);
      if (err && typeof err === "object" && "approvalOutcomeUnknown" in err) {
        if (isOnScreen(target)) setActionError(null);
        return;
      }
      if (err && typeof err === "object" && "assessmentWasSaved" in err) {
        parsed.message = `حُفظ التقييم، لكن لم يكتمل الاعتماد. ${parsed.message}`;
      }
      const kind = lastActionKind.current;
      const onScreen = isOnScreen(target);
      const gate = parsed.code ? REVIEW_GATE_MESSAGES[parsed.code] : undefined;
      if (gate && kind !== "other") {
        const gateMessage = kind === "draft" ? gate.draft : gate.approve;
        const message = err && typeof err === "object" && "assessmentWasSaved" in err
          ? `حُفظ التقييم، لكن لم يكتمل الاعتماد. ${gateMessage}` : gateMessage;
        if (
          onScreen &&
          target &&
          kind === "approve" &&
          (parsed.code === "OVERLAP_ACKNOWLEDGMENT_REQUIRED" ||
            parsed.code === "OVERLAP_ACKNOWLEDGMENT_STALE")
        ) {
          // Adopt the server's current evidence and drop any acknowledgment
          // that no longer matches it. Nothing is retried automatically.
          const requirements = overlapRequirementsFromServer(
            parsed.details?.overlaps,
          );
          const current = new Set(requirements.map((r) => r.fingerprint));
          setServerOverlapEvidence({
            candidateId: target.candidateId,
            revision: err && typeof err === "object" && "savedRevision" in err && typeof err.savedRevision === "number"
              ? err.savedRevision : target.revision,
            requirements,
          });
          setAcknowledgedOverlaps(
            (previous) => new Set([...previous].filter((fp) => current.has(fp))),
          );
        }
        if (onScreen) {
          setRevisionConflict(null);
          setActionError(message);
        }
        void client.invalidateQueries({ queryKey: ["content-engine-review"] });
        void client.invalidateQueries({
          queryKey: ["content-engine-review-detail", target?.candidateId],
        });
        showToast({ type: "error", message: `${elsewhere(target)}${message}` });
        return;
      }
      if (onScreen) {
        setActionError(parsed.message);
        if (parsed.isConflict) {
          setRevisionConflict({
            message: parsed.message,
            currentRevision: parsed.currentRevision,
          });
        }
      }
      // Read again after every refusal: a part of it may have been saved.
      if (target) {
        void client.invalidateQueries({ queryKey: ["content-engine-review-detail", target.candidateId] });
        void client.invalidateQueries({ queryKey: ["content-engine-review"] });
      }
      showToast({
        type: "error",
        message: `${elsewhere(target)}${
          parsed.message || "تعذر حفظ القرار. قد يكون المرشح تغيّر لدى مراجع آخر."
        }`,
      });
    },
  });

  const rescreenMutation = useMutation({
    mutationFn: async () => {
      if (!candidate) return;
      return api.rescreenCandidate(
        candidate.candidateId,
        candidate.reviewRevision,
      );
    },
    onMutate: actionTargetFor,
    onSuccess: async (_data, _variables, target) => {
      await refresh(target);
      showToast({
        message: `${elsewhere(target)}اكتملت إعادة فحص التكرار وتحديث النتائج بنجاح.`,
      });
    },
    onError: (err, _variables, target) => {
      const parsed = extractConflictDetails(err, "تعذر إعادة فحص التكرار.");
      if (isOnScreen(target)) {
        setActionError(parsed.message);
        if (parsed.isConflict) {
          setRevisionConflict({
            message: parsed.message,
            currentRevision: parsed.currentRevision,
          });
        }
      }
      showToast({
        type: "error",
        message: `${elsewhere(target)}${
          parsed.message ||
          "تعذر إعادة فحص التكرار. قد يكون المرشح قد تغيّر لدى مراجع آخر."
        }`,
      });
    },
  });

  const handleRescreen = async () => {
    if (!candidate || isReviewLocked(candidate.candidateId)) return;
    try {
      await rescreenMutation.mutateAsync();
    } catch {
      // Error handled by mutation onError callback
    }
  };

  const editable = useMemo(
    () => (candidate ? toEditableContentItem(candidate) : null),
    [candidate],
  );

  const overlapState = useMemo(() => {
    if (!candidate) return { required: [] as OverlapRequirement[], unverifiable: 0, refreshed: false };
    const fromFindings = overlapRequirementsFromFindings(candidate.findings);
    const server =
      serverOverlapEvidence &&
      serverOverlapEvidence.candidateId === candidate.candidateId &&
      serverOverlapEvidence.revision === candidate.reviewRevision
        ? serverOverlapEvidence.requirements
        : null;
    return {
      required: server ?? fromFindings.required,
      unverifiable: fromFindings.unverifiable.length,
      refreshed: Boolean(server),
    };
  }, [candidate, serverOverlapEvidence]);
  const unacknowledgedOverlaps = overlapState.required.filter(
    (r) => !acknowledgedOverlaps.has(r.fingerprint),
  ).length;
  const toggleOverlapAcknowledgment = (fingerprint: string, value: boolean) =>
    setAcknowledgedOverlaps((previous) => {
      const next = new Set(previous);
      if (value) next.add(fingerprint);
      else next.delete(fingerprint);
      return next;
    });

  const eligibility = useMemo(() => {
    if (!candidate) return null;
    const base = deriveCandidateEligibility(candidate);
    const overlapBlockers: string[] = [];
    if (candidate.reviewStatus !== "approved" && !candidate.publishedContentItemId) {
      if (overlapState.unverifiable > 0) {
        overlapBlockers.push(
          "توجد شبهة تقاطع غير قابلة للتحقق (بلا عنصر مرجعي)؛ أعد فحص التكرار — لا يمكن الإقرار بها.",
        );
      }
      if (unacknowledgedOverlaps > 0) {
        overlapBlockers.push(
          `يلزم الإقرار الصريح بكل شبهة تقاطع قبل الاعتماد (${unacknowledgedOverlaps} من ${overlapState.required.length} دون إقرار).`,
        );
      }
    }
    return {
      ...base,
      canApprove: base.canApprove && overlapBlockers.length === 0,
      approvalBlockers: [...base.approvalBlockers, ...overlapBlockers],
    };
  }, [candidate, overlapState, unacknowledgedOverlaps]);

  /**
   * Everything still standing between the reviewer and the combined
   * "save assessment and approve" action. One list drives the decision bar,
   * the requirements panel and the Approve button, so they cannot disagree.
   */
  const approvalRequirements: string[] = (() => {
    if (
      !candidate ||
      candidate.publishedContentItemId ||
      candidate.reviewStatus !== "pending"
    ) {
      return [];
    }
    const requirements: string[] = [];
    // State that must be resolved before any decision.
    if (isReviewLocked(candidate.candidateId)) {
      requirements.push("تحقق من نتيجة الاعتماد السابقة قبل اتخاذ قرار جديد.");
    }
    if (revisionConflict) {
      requirements.push("حمّل أحدث نسخة من المرشح لحل تعارض المراجعة.");
    }
    const ownSaveNow =
      ownAssessmentRevision.current?.candidateId === candidate.candidateId &&
      ownAssessmentRevision.current.revision === candidate.reviewRevision;
    if (
      assessmentStale ||
      (assessmentBaseRevision.current !== candidate.reviewRevision && !ownSaveNow)
    ) {
      requirements.push("تغيّرت نسخة المرشح؛ حمّل أحدث تقييم وراجعه قبل الاعتماد.");
    }
    // Server and screening blockers, minus what the combined action resolves.
    const saved = candidate.humanAssessment;
    const savedEvidence = saved?.evidence?.[0];
    const inputsDifferFromSaved =
      !saved ||
      saved.factualState !== factualState ||
      (savedEvidence?.url ?? "") !== evidenceUrl.trim() ||
      (savedEvidence?.title ?? "") !== evidenceTitle.trim() ||
      (savedEvidence?.note ?? "") !== evidenceNote.trim();
    for (const blocker of eligibility?.approvalBlockers ?? []) {
      const kind = classifyApprovalBlocker(blocker);
      if (kind === "saved-by-action") continue;
      if (kind === "saved-assessment-content" && inputsDifferFromSaved) continue;
      requirements.push(blocker);
    }
    // What the reviewer must still fill in for the assessment to be saved.
    if (!factualExplanation.trim()) {
      requirements.push("اكتب تفسير التحقق الواقعي.");
    }
    if (
      [quality.correctness, quality.mechanicFit, quality.clarity, quality.multiplayerFit, quality.originality].some(
        (score) => !Number.isInteger(score) || score < 1 || score > 5,
      )
    ) {
      requirements.push("أدخل درجات الجودة الخمس (من 1 إلى 5).");
    }
    if (!quality.explanation.trim()) {
      requirements.push("اكتب شرح معيار الجودة.");
    }
    if (factualState !== "SUPPORTED" && (!factualOverrideCode || !overrideExplanation.trim())) {
      requirements.push("اختر رمز تجاوز الحالة الواقعية واكتب تفسيره.");
    }
    if (!decisionExplanation.trim()) {
      requirements.push("اكتب تفسير القرار (مطلوب للاعتماد أو الرفض).");
    }
    // A hard screening block must never sit next to "ready".
    const hardBlocked =
      Boolean(candidate.targetResolutionError) ||
      Boolean(candidate.findings?.some((finding) => finding.severity === "blocking")) ||
      hasProvenDuplicate(candidate.findings) ||
      hasIncompleteHistoricalVerification(candidate.findings) ||
      Boolean(candidate.findings?.some((finding) => finding.code === "FAMILY_COMPLIANCE_MISMATCH")) ||
      overlapState.unverifiable > 0 ||
      unacknowledgedOverlaps > 0;
    if (hardBlocked && requirements.length === 0) {
      requirements.push("توجد مانعة اعتماد من نتائج الفحص؛ راجع تفاصيل المرشح.");
    }
    return requirements;
  })();

  const latestRevocation = useMemo(() => {
    const last = candidate?.reviewEvents?.at(-1);
    return candidate?.reviewStatus === "pending" && last?.details?.approvalRevoked
      ? (last.details.approvalRevoked as { reasons?: string[] })
      : null;
  }, [candidate]);

  const openEditDialog = (thenApprove = false) => {
    if (!candidate || isReviewLocked(candidate.candidateId)) return;
    setApproveAfterEdit(thenApprove ? candidate.candidateId : null);
    setGuideToApproval(null);
    setEditClaimsText((candidate.factualClaims ?? []).join("\n"));
    setEditExplanation("");
    setEditModalError(null);
    setEditOpen(true);
  };

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-6 overflow-x-clip px-4 py-8 sm:px-6 lg:px-10">
      {/* `clip`, not `hidden`: hidden makes <main> a scroll container, which
          silently disables the sticky queue and decision bar. */}
      <AdminPageHeader
        title="محرّك المحتوى"
        subtitle="ولّد دفعة، وراجع أسئلتها وانشرها من نفس الصفحة."
      />

      <nav
        aria-label="أقسام محرّك المحتوى"
        className="flex flex-wrap items-center justify-between gap-3"
        data-testid="studio-surface-nav"
      >
        <div className={`inline-flex flex-wrap ${STUDIO_TABS_LIST}`}>
          {STUDIO_SURFACES.map((surface) => (
            <button
              key={surface.key}
              type="button"
              data-testid={`surface-tab-${surface.key}`}
              aria-pressed={activeSurface === surface.key}
              data-state={activeSurface === surface.key ? "active" : "inactive"}
              onClick={() => setActiveSurface(surface.key)}
              className={STUDIO_TABS_TRIGGER}
            >
              {surface.label}
              {surface.key === "review" && pendingDecisionCount > 0 && (
                <>
                  {" · "}
                  <span className="akwaan-numeral">{pendingDecisionCount}</span>
                </>
              )}
            </button>
          ))}
        </div>

        {/* The batch history stays one quiet link away, for the rare case that
            needs it: a batch's own results are on the generator page. */}
        <button
          type="button"
          data-testid="surface-link-jobs"
          aria-pressed={activeSurface === "jobs"}
          onClick={() => setActiveSurface("jobs")}
          className={`text-caption font-semibold underline-offset-4 hover:underline ${activeSurface === "jobs" ? "text-brand-navy underline" : "text-brand-slate"}`}
        >
          سجل الدفعات
        </button>

        {activeSurface !== "generate" && (activeJobId || filters.jobId) && (
          <div
            className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-caption text-brand-slate"
            data-testid="studio-preserved-context"
          >
            <span>الدفعة المحددة:</span>
            {contextTitle && <span className="font-bold text-brand-navy">{contextTitle}</span>}
            <AdminMono className="break-all">{filters.jobId || activeJobId}</AdminMono>
          </div>
        )}
      </nav>

      {activeSurface === "library" && <MediaLibraryPanel />}

      {activeSurface === "inventory" && (
        <InventoryPanel
          onOpenReview={(selection) => {
            handleCandidateHandoff(selection);
            // Exactly what was pressed: a World-wide link clears an older Scope filter.
            setFilters((current) => ({
              ...current,
              jobId: "",
              worldKey: selection.worldKey,
              scopeKey: selection.scopeKey,
              status: "awaiting_review",
            }));
          }}
        />
      )}

      {activeSurface === "generate" && (
        <>
        <AutopilotPanel />
        <MediaFetchServicePanel />
        <ProductionList submitter={productionSubmitter} />
        <BatchSubmissionPanel
          initialJobId={activeJobId}
          onActiveJobIdChange={setActiveJobId}
          onJobSubmitted={(jobId) => {
            if (jobId !== filters.jobId.trim()) {
              clearSelectionAndUrlParam();
            }
            setActiveJobId(jobId);
            pinStartedJob(jobId);
            setFilters((current) => ({ ...current, jobId }));
          }}
          onBatchReady={handleCandidateHandoff}
          onOpenJobsSurface={(jobId) => {
            if (jobId) setActiveJobId(jobId);
            setActiveSurface("jobs");
          }}
        />
        <BatchResults
          startedJobIds={startedJobIds}
          marksState={rejectMarks}
          onOpenDetail={openDetailFromGenerator}
          onOpenJobs={(jobId) => {
            setActiveJobId(jobId);
            setActiveSurface("jobs");
          }}
        />
        </>
      )}

      {activeSurface === "jobs" && (
        <JobsHistoryPanel
          selectedJobId={activeJobId}
          onSelectJobId={setActiveJobId}
          onHandoffToReview={handleCandidateHandoff}
        />
      )}

      {activeSurface === "review" && <MediaFetchServiceNotice />}

      {activeSurface === "review" && ownerDetail && (
        <div
          data-testid="owner-detail-bar"
          className="flex flex-wrap items-center gap-3"
        >
          <Button type="button" variant="outline" onClick={() => setActiveSurface("generate")}>
            ارجع للدفعة
          </Button>
          <button
            type="button"
            className="text-caption font-semibold text-brand-slate underline underline-offset-4"
            onClick={() => setOwnerDetail(false)}
          >
            المراجعة الكاملة
          </button>
        </div>
      )}

      {activeSurface === "review" && !ownerDetail && (
        <BatchQuickReview
          candidates={list.data ?? []}
          marksState={rejectMarks}
          onChanged={() => client.invalidateQueries({ queryKey: ["content-engine-review"] })}
          onOpenDetail={selectCandidate}
        />
      )}

      {activeSurface === "review" && (
        <div
          data-testid="review-workspace-layout"
          className="grid items-start gap-6 xl:grid-cols-[minmax(19rem,24rem)_minmax(0,1fr)]"
        >
        {/* Queue first in the DOM: in RTL it sits at the start (right). */}
        <aside
          aria-label="قائمة المرشحين"
          data-testid="candidate-queue"
          className="min-w-0 xl:sticky xl:top-[5.5rem] xl:max-h-[calc(100dvh-6.5rem)] xl:overflow-y-auto xl:overscroll-contain xl:rounded-xl"
        >
        <SectionCard
          title="المرشحون"
          description="تصفية حسب الدفعة والعالم والنطاق والحالة"
        >
          <div
            data-testid="review-progress"
            className="space-y-1.5 rounded-lg bg-muted/40 p-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-caption">
              <span className="font-semibold text-foreground">
                تم البتّ في{" "}
                <span className="akwaan-numeral">{reviewProgress.decided}</span>{" "}
                من <span className="akwaan-numeral">{reviewProgress.total}</span>
              </span>
              <span className="text-muted-foreground">
                <span className="akwaan-numeral">
                  {reviewProgress.total - reviewProgress.decided}
                </span>{" "}
                بانتظار القرار
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="تقدّم المراجعة في القائمة الحالية"
              aria-valuemin={0}
              aria-valuemax={reviewProgress.total}
              aria-valuenow={reviewProgress.decided}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{
                  width: `${
                    reviewProgress.total
                      ? (reviewProgress.decided / reviewProgress.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-caption text-muted-foreground">
              للتنقل:{" "}
              <kbd className="rounded border bg-background px-1 font-sans">J</kbd>{" "}
              التالي ·{" "}
              <kbd className="rounded border bg-background px-1 font-sans">K</kbd>{" "}
              السابق
            </p>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1 text-caption font-bold text-brand-navy sm:col-span-2">
              الدفعة
              <Input
                aria-label="الدفعة"
                dir="ltr"
                placeholder="كل الدفعات — أو الصق معرّف دفعة"
                className="font-mono placeholder:font-sans"
                value={filters.jobId}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  if (nextValue.trim() !== filters.jobId.trim()) {
                    setActiveJobId(nextValue.trim() || null);
                    if (
                      selectedId &&
                      (!rawCandidate ||
                        (nextValue.trim() &&
                          rawCandidate.jobId !== nextValue.trim()))
                    ) {
                      clearSelectionAndUrlParam();
                    }
                  }
                  setFilters((current) => ({ ...current, jobId: nextValue }));
                }}
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-caption font-bold text-brand-navy">
              العالم
              <select
                aria-label="العالم"
                className={FILTER_SELECT}
                value={filters.worldKey}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    worldKey: event.target.value,
                    scopeKey: "",
                  }))
                }
              >
                <option value="">كل العوالم</option>
                {filters.worldKey && !names.world(filters.worldKey) && (
                  <option value={filters.worldKey}>{filters.worldKey}</option>
                )}
                {names.worlds.map((world) => (
                  <option key={world.key} value={world.key}>
                    {world.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-caption font-bold text-brand-navy">
              النطاق
              <select
                aria-label="النطاق"
                className={FILTER_SELECT}
                value={filters.scopeKey}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, scopeKey: event.target.value }))
                }
              >
                <option value="">كل النطاقات</option>
                {filters.scopeKey &&
                  !names.scopesOf(filters.worldKey).some((scope) => scope.key === filters.scopeKey) && (
                    <option value={filters.scopeKey}>
                      {names.scope(filters.scopeKey, filters.worldKey) ?? filters.scopeKey}
                    </option>
                  )}
                {names.scopesOf(filters.worldKey).map((scope) => (
                  <option key={scope.key} value={scope.key}>
                    {scope.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-caption font-bold text-brand-navy sm:col-span-2">
            الحالة
            <select
              aria-label="الحالة"
              className={FILTER_SELECT}
              value={filters.status}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
            >
              <option value="">كل الحالات</option>
              <option value="awaiting_review">
                جاهز للمراجعة البشرية
              </option>
              <option value="screened_reject">
                مرفوض في الفحص الحتمي
              </option>
              <option value="pending">بانتظار القرار البشري</option>
              <option value="approved">معتمد بشرياً</option>
              <option value="rejected">مرفوض بشرياً</option>
              <option value="fact_blocked">تدقيق الحقائق متعثر</option>
            </select>
            </label>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
            {queueRows.map((row) => {
              const isScreenedReject = row.status === "screened_reject";
              const rowStatus = candidateStatusPresentation(row);
              const blockingFinding = row.findings?.find(
                (f) => f.severity === "blocking",
              );
              const dedup = summarizeDeduplication(row.findings);

              return (
                <button
                  key={row.candidateId}
                  type="button"
                  data-testid={`candidate-row-${row.candidateId}`}
                  aria-current={selectedId === row.candidateId ? "true" : undefined}
                  onClick={() => selectCandidate(row.candidateId)}
                  className={`min-w-0 rounded-xl border p-4 text-right transition-colors ${
                    isScreenedReject
                      ? selectedId === row.candidateId
                        ? "border-brand-navy bg-brand-coral-tint ring-1 ring-brand-navy"
                        : "border-brand-navy bg-brand-coral-tint hover:bg-brand-coral-tint"
                      : selectedId === row.candidateId
                        ? "border-brand-navy bg-brand-lavender ring-1 ring-brand-navy"
                        : "border-brand-mist bg-white hover:bg-brand-lavender"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`font-semibold ${
                        isScreenedReject
                          ? "text-brand-navy opacity-90 line-through decoration-brand-navy"
                          : ""
                      }`}
                    >
                      {row.draft?.prompt?.ar ?? "مرشح بلا سؤال"}
                    </span>
                    <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
                      <span
                        data-testid={`candidate-status-badge-${row.candidateId}`}
                        className={`rounded-full border px-2 py-0.5 text-caption ${rowStatus.badgeClass}`}
                      >
                        {rowStatus.label}
                      </span>
                      {dedup.listBadge && (
                        <span
                          data-testid={`candidate-dedup-badge-${row.candidateId}`}
                          data-dedup-category={dedup.category}
                          className={`rounded-full border px-2 py-0.5 text-caption ${dedup.listBadge.className}`}
                        >
                          {dedup.listBadge.labelAr}
                        </span>
                      )}
                    </div>
                  </div>

                  {row.authoring?.assignedSlot && (
                    <div
                      data-testid={`candidate-creative-slot-row-${row.candidateId}`}
                      className="mt-2 flex flex-wrap items-center gap-1.5 text-caption"
                    >
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-caption text-slate-700">
                        #{row.authoring.assignedSlot.slotIndex + 1}
                      </span>
                      <span
                        data-testid={`candidate-slot-family-${row.candidateId}`}
                        className="font-medium text-slate-800"
                      >
                        {row.authoring.assignedSlot.familyNameAr ||
                          row.authoring.assignedSlot.familyKey}
                      </span>
                      <span
                        data-testid={`candidate-slot-mode-${row.candidateId}`}
                        className={`rounded-full px-2 py-0.2 border text-caption font-semibold ${
                          row.authoring.assignedSlot.mode === "exploration"
                            ? "border-brand-mist bg-brand-lavender text-brand-plum"
                            : "border-brand-mist bg-brand-lavender text-brand-plum"
                        }`}
                      >
                        {row.authoring.assignedSlot.mode === "exploration"
                          ? "استكشاف"
                          : "استغلال"}
                      </span>
                      {row.findings?.some(
                        (f) => f.code === "FAMILY_COMPLIANCE_MISMATCH",
                      ) ? (
                        <span
                          data-testid={`candidate-compliance-indicator-${row.candidateId}`}
                          className="rounded-full border border-brand-navy bg-brand-coral-tint px-2 py-0.2 text-caption font-bold text-brand-navy"
                        >
                          تعارض مع العائلة
                        </span>
                      ) : row.findings?.some(
                          (f) => f.code === "FAMILY_COMPLIANCE_UNVERIFIED",
                        ) ? (
                        <span
                          data-testid={`candidate-compliance-indicator-${row.candidateId}`}
                          className={`rounded-full border px-2 py-0.2 text-caption font-semibold ${
                            row.reviewDecision?.familyComplianceResolution
                              ?.resolvedByReviewer ||
                            row.authoring.familyCompliance?.resolvedByReviewerId
                              ? "border-brand-navy bg-brand-mint-tint text-brand-navy"
                              : "border-brand-gold bg-brand-gold-tint text-brand-bronze"
                          }`}
                        >
                          {row.reviewDecision?.familyComplianceResolution
                            ?.resolvedByReviewer ||
                          row.authoring.familyCompliance?.resolvedByReviewerId
                            ? "عائلة معتمدة يدويًا"
                            : "بانتظار التحقق"}
                        </span>
                      ) : (
                        <span
                          data-testid={`candidate-compliance-indicator-${row.candidateId}`}
                          className="rounded-full border border-brand-navy bg-brand-mint-tint px-2 py-0.2 text-caption font-medium text-brand-navy"
                        >
                          عائلة مطابقة
                        </span>
                      )}
                    </div>
                  )}

                  {isScreenedReject && (
                    <div
                      data-testid={`candidate-blocking-reason-${row.candidateId}`}
                      className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-brand-navy bg-brand-coral-tint p-2 text-caption text-brand-navy"
                    >
                      <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-brand-navy" />
                      <div>
                        <span className="font-semibold text-brand-navy">
                          سبب الرفض الآلي:{" "}
                        </span>
                        <span>
                          {blockingFinding
                            ? `${blockingFinding.code}: ${blockingFinding.message}`
                            : "مخالفة معايير الفحص الحتمي الآلي"}
                        </span>
                      </div>
                    </div>
                  )}

                  <p className="mt-2 text-caption text-brand-slate">
                    {batchTitle(names, row.job) ?? (
                      <AdminMono className="font-normal">{batchKeys(row.job)}</AdminMono>
                    )}
                    {names.world(row.job?.worldKey) && <> · {names.world(row.job?.worldKey)}</>}
                  </p>
                </button>
              );
            })}
            {list.isLoading && <p role="status">جارٍ تحميل المرشحين…</p>}
            {list.isError && <div role="alert" className="space-y-2 text-small text-foreground"><p>تعذر تحميل المرشحين. تحقق من الاتصال وأعد المحاولة.</p><Button type="button" variant="outline" onClick={() => void list.refetch()}>إعادة المحاولة</Button></div>}
            {!list.isLoading && !list.isError && !list.data?.length && (
              <p className="text-small text-muted-foreground">
                لا توجد مرشحات مطابقة.
              </p>
            )}
          </div>
        </SectionCard>
        </aside>

        <section
          aria-labelledby={selectedId ? "candidate-detail-heading" : undefined}
          aria-label={selectedId ? undefined : "تفاصيل المرشح"}
          data-testid="candidate-detail-column"
          className="min-w-0 space-y-6"
        >
          {!selectedId && (
            <div
              data-testid="candidate-detail-empty"
              className="hidden rounded-xl border border-dashed bg-card/60 p-8 text-center text-small text-muted-foreground xl:block"
            >
              اختر مرشحاً من القائمة لعرض تفاصيله، أو اضغط{" "}
              <kbd className="rounded border bg-background px-1 font-sans">J</kbd>{" "}
              لفتح أول مرشح.
            </div>
          )}

          {selectedId &&
            !isCandidateJobMismatch &&
            (!activeFilterJobId ||
              Boolean(candidate) ||
              Boolean(selectedRow) ||
              detail.isError) && (
            <div
              data-testid="candidate-detail-header"
              className="flex flex-col gap-4 rounded-2xl border-2 border-brand-navy bg-white p-5 xl:flex-row xl:items-start xl:justify-between"
            >
              <div className="flex min-w-0 flex-col-reverse gap-2.5">
                <h2
                  id="candidate-detail-heading"
                  ref={detailHeadingRef}
                  tabIndex={-1}
                  className="scroll-mt-24 rounded-md font-display text-h3 font-extrabold leading-heading text-brand-navy outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {(candidate?.candidateId === selectedId
                    ? candidate?.draft?.prompt?.ar
                    : selectedRow?.draft?.prompt?.ar) ?? "مرشح بلا سؤال"}
                </h2>
                {(() => {
                  const source =
                    candidate?.candidateId === selectedId ? candidate : selectedRow;
                  if (!source) return null;
                  const status = candidateStatusPresentation(source);
                  return (
                    <div className="flex flex-wrap items-center gap-2 text-caption text-brand-slate">
                      <span
                        data-testid="candidate-detail-status"
                        className={`rounded-full border px-2.5 py-0.5 text-caption ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                      <span>
                        {[names.world(source.job?.worldKey), batchTitle(names, source.job)]
                          .filter(Boolean)
                          .join(" · ") || (
                          <AdminMono className="font-normal">{batchKeys(source.job)}</AdminMono>
                        )}
                      </span>
                    </div>
                  );
                })()}
              </div>
              <nav
                aria-label="التنقل بين المرشحين"
                className="flex w-full shrink-0 items-center justify-between gap-2 xl:w-auto xl:justify-start xl:self-start"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="button-previous-candidate"
                  aria-keyshortcuts="K"
                  disabled={!adjacent.previousId}
                  onClick={() =>
                    adjacent.previousId && selectCandidate(adjacent.previousId)
                  }
                >
                  <ChevronRight aria-hidden="true" />
                  السابق
                </Button>
                <span
                  data-testid="candidate-position"
                  className="text-center text-caption text-muted-foreground sm:min-w-[5.5rem]"
                >
                  {adjacent.index >= 0 ? (
                    <>
                      المرشح{" "}
                      <span className="akwaan-numeral">{adjacent.index + 1}</span>{" "}
                      من <span className="akwaan-numeral">{queueIds.length}</span>
                    </>
                  ) : (
                    "خارج القائمة الحالية"
                  )}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="button-next-candidate"
                  aria-keyshortcuts="J"
                  disabled={!adjacent.nextId}
                  onClick={() =>
                    adjacent.nextId && selectCandidate(adjacent.nextId)
                  }
                >
                  التالي
                  <ChevronLeft aria-hidden="true" />
                </Button>
              </nav>
            </div>
          )}

          {selectedId && !candidate && detail.isLoading && (
            <p
              role="status"
              data-testid="candidate-detail-loading"
              className="rounded-xl border bg-card p-6 text-small text-muted-foreground"
            >
              جارٍ تحميل المرشح…
            </p>
          )}

          {selectedId && !candidate && detail.isError && (
            <div
              role="alert"
              data-testid="candidate-detail-error"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-navy bg-destructive-subtle p-4 text-small text-foreground"
            >
              <span>تعذّر تحميل هذا المرشح.</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void detail.refetch()}
              >
                إعادة المحاولة
              </Button>
            </div>
          )}

      {candidate && (
        <>
          {isReviewLocked(candidate.candidateId) && (
            <div role="alert" data-testid="approval-outcome-unknown" className="rounded-xl border border-brand-gold bg-brand-gold-tint p-4 text-small text-brand-bronze">
              <p>{unknownApprovals.has(candidate.candidateId) ? "تعذر التأكد من نتيجة العملية. قد يكون الاعتماد أو إنشاء المسودة قد اكتمل؛ تحقق من حالة المرشح قبل اتخاذ قرار آخر." : "تعذر حفظ حالة التحقق محلياً. يجب التحقق من أحدث حالة للمرشح قبل اتخاذ أي قرار."}</p>
              <Button type="button" variant="outline" className="mt-2 h-auto min-h-10 max-w-full whitespace-normal" disabled={verifyingCandidates.has(candidate.candidateId)} onClick={async () => {
                const id = candidate.candidateId;
                if (verificationInFlight.current.has(id)) return;
                verificationInFlight.current.add(id); setVerifyingCandidates(new Set(verificationInFlight.current));
                try {
                  const fresh = await api.getCandidate(id);
                  if (fresh.candidateId !== id) throw new Error("Unexpected candidate");
                  client.setQueryData(["content-engine-review-detail", id], fresh);
                  void client.invalidateQueries({ queryKey: ["content-engine-review"] });
                  setVerifiedWithoutStorage((previous) => new Set(previous).add(id));
                  unknownApprovalsRef.current = new Set([...unknownApprovalsRef.current].filter((item) => item !== id));
                  setUnknownApprovals(unknownApprovalsRef.current);
                  if (selectedIdRef.current === id) { setAcknowledgedOverlaps(new Set()); setServerOverlapEvidence(null); setActionError(null); }
                  showToast({ message: `${selectedIdRef.current === id ? "" : "المرشح السابق: "}${fresh.reviewStatus === "approved" ? "تم التحقق: المرشح معتمد." : "تم التحقق من الحالة الحالية. راجع النتائج قبل اتخاذ قرار."}` });
                } catch {
                  showToast({ type: "error", message: `${selectedIdRef.current === id ? "" : "المرشح السابق: "}تعذر التحقق من حالة الاعتماد. حاول التحقق مجدداً.` });
                } finally { verificationInFlight.current.delete(id); setVerifyingCandidates(new Set(verificationInFlight.current)); }
              }}>{verifyingCandidates.has(candidate.candidateId) ? "جارٍ التحقق…" : "التحقق من حالة الاعتماد"}</Button>
            </div>
          )}
          {assessmentStale && (
            <div role="alert" className="rounded-xl border border-brand-gold bg-brand-gold-tint p-4 text-small text-brand-bronze" data-testid="assessment-stale-conflict">
              <p>تغيّرت نسخة المرشح. لم تُحذف تعديلاتك، لكن يجب مراجعة النسخة الجديدة قبل الاعتماد.</p>
              <Button type="button" variant="outline" className="mt-2 h-auto min-h-10 max-w-full whitespace-normal break-words" onClick={() => { assessmentBaseRevision.current = null; ownAssessmentRevision.current = null; setRevisionConflict(null); setActionError(null); setAssessmentReload((v) => v + 1); requestAnimationFrame(() => detailHeadingRef.current?.focus()); }}>تحميل أحدث تقييم والتخلي عن التعديلات غير المحفوظة</Button>
            </div>
          )}
          {revisionConflict && (
            <div
              role="alert"
              data-testid="revision-conflict-banner"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-navy bg-brand-coral-tint p-4 text-small text-brand-navy shadow-sm"
            >
              <div className="space-y-1">
                <p className="font-semibold">
                  تعارض في رقم مراجعة المرشح
                </p>
                <p className="text-caption opacity-90 text-brand-navy">
                  {revisionConflict.message}
                  {typeof revisionConflict.currentRevision === "number"
                    ? ` (المراجعة الحالية على الخادم: ${revisionConflict.currentRevision}، المراجعة المعروضة: ${candidate.reviewRevision})`
                    : ""}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-auto min-h-10 max-w-full whitespace-normal break-words border-brand-navy bg-white text-brand-navy hover:bg-brand-coral-tint"
                data-testid="button-reload-conflicted-candidate"
                onClick={() => void refresh()}
              >
                <RefreshCw className="me-1.5 size-4" />
                إعادة تحميل أحدث نسخة للمرشح
              </Button>
            </div>
          )}

          <SectionCard
            title="الخيارات والإجابة"
            description={`المراجعة ${candidate.reviewRevision}`}
            actions={
              editable && !candidate.publishedContentItemId ? (
                <Button
                  variant="outline"
                  data-testid="button-open-candidate-editor"
                  className="h-auto min-h-10 max-w-[9rem] whitespace-normal break-words sm:max-w-none"
                  disabled={isReviewLocked(candidate.candidateId)}
                  onClick={() => openEditDialog()}
                >
                  <Pencil className="me-2 size-4" /> تعديل بالمحرر المعتمد
                </Button>
              ) : undefined
            }
          >
            {/* Mechanic-Specific Question & Answer Presentation */}
            <div
              data-testid="candidate-answer-presentation"
              className="space-y-3"
            >
              <div>
                {candidate.draft?.prompt?.en && (
                  <p className="mt-0.5 text-caption text-muted-foreground" dir="ltr">
                    {candidate.draft.prompt.en}
                  </p>
                )}
              </div>

              <MechanicAnswerSummary candidate={candidate} />

            </div>


            {candidate.status === "screened_reject" && (
              <div
                role="alert"
                data-testid="screened-reject-banner"
                className="flex items-start gap-3 rounded-xl border border-brand-navy bg-brand-coral-tint p-4 text-caption text-brand-navy shadow-sm"
              >
                <AlertTriangle className="size-5 text-brand-navy shrink-0 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  <p className="font-bold text-small text-brand-navy">
                    هذا المرشح مرفوض في الفحص الحتمي الآلي
                  </p>
                  <p className="text-brand-navy">
                    تم استبعاد هذا المرشح آلياً لعدم استيفائه معايير الفحص الحتمي.
                    لا يمكن اعتماد المرشح أو إنشاء مسودة منه دون تعديله لتصحيح أسباب الرفض.
                  </p>
                  {candidate.findings
                    ?.filter((f) => f.severity === "blocking")
                    .map((finding, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-brand-navy bg-white/90 p-2.5 text-brand-navy"
                      >
                        <span>{finding.message}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Creative Slot & Canonical Family Compliance Inspector */}
            <CreativeSlotInspector candidate={candidate} />

            {/* §30.22 media review; renders nothing outside the media contract */}
            <CandidateMediaPanel candidate={candidate} />

            {/* Deduplication & Content Identity Panel */}
            <DeduplicationPanel
              candidate={candidate}
              onRescreen={handleRescreen}
              isRescreening={rescreenMutation.isPending || isReviewLocked(candidate.candidateId)}
              overlapRequirements={
                candidate.reviewStatus === "approved" ? [] : overlapState.required
              }
              acknowledgedFingerprints={acknowledgedOverlaps}
              onToggleAcknowledgment={toggleOverlapAcknowledgment}
              acknowledgmentDisabled={action.isPending || isReviewLocked(candidate.candidateId)}
              overlapEvidenceRefreshed={overlapState.refreshed}
            />

            {candidate.publishedContentItemId && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-navy bg-brand-mint-tint p-4 text-caption text-brand-navy shadow-sm"
                data-testid="draft-created-feedback"
              >
                <div className="flex items-center gap-2.5">
                  <Check className="size-5 text-brand-navy shrink-0" />
                  <div>
                    <p className="font-bold text-brand-navy text-small">
                      {canonicalItem.data?.status === "ready" && !canonicalItem.data.readiness.blockers.length ? "تم نشر المحتوى وهو جاهز!" : "تم إنشاء مسودة المحتوى في قاعدة البيانات."}
                    </p>
                    <p className="text-caption text-brand-navy mt-0.5">
                      معرّف المحتوى: <span className="font-mono font-bold text-brand-navy">{candidate.publishedContentItemId}</span> · الحالة: <span className="font-semibold">{canonicalItem.data?.status === "ready" ? canonicalItem.data.readiness.blockers.length ? "جاهز — توجد موانع جاهزية" : "جاهز" : canonicalItem.data?.status === "draft" ? "مسودة" : "جارٍ التحقق"}</span>
                    </p>
                    {Boolean(canonicalItem.data?.readiness.blockers.length) && <ul className="mt-1 list-disc pe-4">{canonicalItem.data!.readiness.blockers.map((issue) => <li key={issue.code}>{issue.message}</li>)}</ul>}
                  </div>
                </div>
                <a
                  href={`/admin/content-items?search=${candidate.publishedContentItemId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-brand-navy bg-white px-3.5 py-1.5 font-semibold text-brand-navy shadow-sm hover:bg-brand-mint-tint transition"
                >
                  عرض المحتوى في إدارة المحتوى ↗
                </a>
              </div>
            )}

            {candidate.targetResolutionError && (
              <div
                role="alert"
                data-testid="candidate-target-error"
                className="flex items-start gap-2 rounded-xl border border-brand-navy bg-destructive-subtle p-3 text-caption text-foreground"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    تعذر التحقق من الهدف القانوني (العالم / النطاق / المكانيكا)
                  </p>
                  <p>{candidate.targetResolutionError}</p>
                </div>
              </div>
            )}

            {/* Stale vs Current Assessment Banner */}
            {eligibility?.assessmentStale && (
              <div
                role="alert"
                data-testid="stale-assessment-warning"
                className="space-y-1.5 rounded-xl border border-brand-gold bg-brand-gold-tint p-3.5 text-caption text-brand-bronze"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldAlert className="size-4 shrink-0 text-brand-bronze" />
                  <span>
                    تم إبطال التقييم السابق بعد تعديل جوهري — يلزم حفظ تقييم بشري جديد للمراجعة {candidate.reviewRevision}
                  </span>
                </div>
                {candidate.lastInvalidatedAssessments && (
                  <p className="text-caption opacity-90 text-brand-bronze">
                    ملخص التقييم المؤرشف قبل التعديل (المراجعة{" "}
                    {candidate.lastInvalidatedAssessments.previousRevision}):{" "}
                    الحالة البشرية السابقة:{" "}
                    <span className="font-mono font-semibold">
                      {candidate.lastInvalidatedAssessments.humanAssessment
                        ?.factualState ?? "غير مقيم"}
                    </span>
                    {candidate.lastInvalidatedAssessments.changedFields?.length
                      ? ` · الحقول المعدلة: ${candidate.lastInvalidatedAssessments.changedFields.join(", ")}`
                      : ""}
                    {candidate.lastInvalidatedAssessments.reason
                      ? ` · سبب التعديل: ${candidate.lastInvalidatedAssessments.reason}`
                      : ""}
                  </p>
                )}
              </div>
            )}

            {eligibility?.assessmentCurrent && candidate.humanAssessment && (
              <div
                data-testid="current-assessment-badge"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-navy bg-brand-mint-tint p-3.5 text-caption text-brand-navy"
              >
                <div className="flex items-center gap-2 font-medium">
                  <ShieldCheck className="size-4 shrink-0 text-brand-navy" />
                  <span>
                    التقييم البشري محدّث للنسخة الحالية (المراجعة{" "}
                    {candidate.humanAssessment.assessedRevision ??
                      candidate.reviewRevision}
                    ) — الحالة الواقعية:{" "}
                    <strong className="text-brand-navy font-bold">
                      {FACTUAL_STATE_LABEL[candidate.humanAssessment.factualState as keyof typeof FACTUAL_STATE_LABEL] ??
                        candidate.humanAssessment.factualState}
                    </strong>
                  </span>
                </div>
                <span className="text-brand-navy text-caption">
                  بواسطة {candidate.humanAssessment.reviewerEmail} · الأدلة المرفقة:{" "}
                  {candidate.humanAssessment.evidence?.length ?? 0}
                </span>
              </div>
            )}

            {/* Factual Claims List */}
            {(() => {
              const band = (
                candidate.draft?.mechanicPayload as
                  | { marhalaDifficulty?: string }
                  | undefined
              )?.marhalaDifficulty;
              if (!band) return null;
              return (
                <div
                  className="space-y-1 rounded-xl border p-3 text-small"
                  data-testid="candidate-marhala-difficulty"
                >
                  <p>بند الصعوبة: {DIFFICULTY_LABELS[band] ?? band}</p>
                  {candidate.authoring?.difficultyJustification && (
                    <p>التبرير: {candidate.authoring.difficultyJustification}</p>
                  )}
                </div>
              );
            })()}
            <div
              data-testid="candidate-factual-claims"
              className="space-y-1.5 rounded-xl border p-3"
            >
              <p className="text-caption font-semibold text-muted-foreground">
                الادعاءات الواقعية المستخرجة للمراجعة
              </p>
              {candidate.factualClaims?.length ? (
                <ul className="list-disc space-y-1 pe-5 text-small">
                  {candidate.factualClaims.map((claim, idx) => (
                    <li key={`${idx}-${claim}`}>{claim}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-caption text-muted-foreground">
                  لا توجد ادعاءات واقعية مسجلة لهذا المرشح.
                </p>
              )}
            </div>

            {/* The slider is the half of a Closest item a reviewer actually
                has to judge — whether the span came from the question's domain
                and whether the target is reachable on the grid. Showing only
                the answer payload hides it. */}
            {(candidate.authoring?.concept ||
              candidate.authoring?.playerReasoningStrategy) && (
              <div
                className="space-y-2 rounded-xl border border-dashed p-3"
                data-testid="candidate-authoring-rationale"
              >
                <p className="text-caption font-semibold text-muted-foreground">
                  مبرّر التأليف — هل يملك الفريق مدخلًا للتخمين؟
                </p>
                {candidate.authoring?.answerBasis && (
                  <p className="text-small">
                    <span className="text-muted-foreground">نوع السؤال: </span>
                    {candidate.authoring.answerBasis === "knowledge-anchored"
                      ? "معلومة رقمية — يُقدَّر من المألوف"
                      : "استنتاج — المعطيات في نص السؤال"}
                  </p>
                )}
                {candidate.authoring?.concept && (
                  <p className="text-small">
                    <span className="text-muted-foreground">الفكرة: </span>
                    {candidate.authoring.concept}
                  </p>
                )}
                {candidate.authoring?.estimatedConfidence && (
                  <p className="text-small">
                    <span className="text-muted-foreground">
                      تقدير صعوبة السؤال (فرضية تأليف، لا قياس):{" "}
                    </span>
                    {CONFIDENCE_LABELS[
                      candidate.authoring.estimatedConfidence.band
                    ] ?? candidate.authoring.estimatedConfidence.band}
                    {candidate.authoring.estimatedConfidence.why
                      ? ` — ${candidate.authoring.estimatedConfidence.why}`
                      : ""}
                  </p>
                )}
                {Boolean(candidate.authoring?.distractorRationale?.length) && (
                  <div
                    className="space-y-1"
                    data-testid="candidate-distractor-rationale"
                  >
                    <p className="text-caption text-muted-foreground">
                      مبرّر الخيارات الخاطئة — هل كلٌّ منها مُقنع فعلًا؟
                    </p>
                    <ul className="list-disc space-y-1 pe-5 text-small">
                      {candidate.authoring!.distractorRationale!.map(
                        (entry) => (
                          <li key={entry.optionId}>
                            <span className="text-muted-foreground">
                              {optionLabel(candidate, entry.optionId)}:{" "}
                            </span>
                            {entry.why}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
                {candidate.authoring?.playerReasoningStrategy && (
                  <p className="text-small">
                    <span className="text-muted-foreground">
                      {candidate.authoring?.answerBasis === "knowledge-anchored"
                        ? "مرجع التقدير: "
                        : "طريقة وصول اللاعب: "}
                    </span>
                    {candidate.authoring.playerReasoningStrategy}
                  </p>
                )}
              </div>
            )}

            {Boolean(
              (
                candidate.draft?.mechanicPayload as
                  | { closestSlider?: unknown }
                  | undefined
              )?.closestSlider,
            ) && (
              <div className="space-y-1">
                <p className="text-caption font-semibold text-muted-foreground">
                  شريط التقدير — تحقّق أن المدى من طبيعة السؤال وأن الهدف قابل للوصول
                </p>
                <pre
                  className="overflow-x-auto rounded-xl bg-muted p-3 text-caption"
                  dir="ltr"
                  data-testid="candidate-closest-slider"
                >
                  {JSON.stringify(
                    (
                      candidate.draft?.mechanicPayload as {
                        closestSlider?: unknown;
                      }
                    ).closestSlider,
                    null,
                    2,
                  )}
                </pre>
              </div>
            )}
            {candidate.findings.filter((finding) => !DEDUPLICATION_FINDING_CODES.has(finding.code)).map((finding, index) => (
              <p key={`${finding.code}-${index}`} className="rounded-lg border p-3 text-small">{finding.message}</p>
            ))}
            <details className="space-y-2 rounded-lg border p-3 text-small">
              <summary className="cursor-pointer font-medium">تفاصيل الفحص التقنية</summary>
              {candidate.findings.map((finding) => (
                <div
                  key={finding.code}
                  className="flex gap-2 rounded-lg border p-3 text-small"
                >
                  {finding.severity === "blocking" && (
                    <AlertTriangle className="size-4 shrink-0 text-foreground" />
                  )}
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <strong>{finding.code}</strong> — {finding.message}
                  </span>
                </div>
              ))}
            </details>
            <AutomatedAssessmentSummary candidate={candidate} hideQuality={ownerDetail} />
            <EvaluationBlock
              label="التحقق الآلي"
              value={candidate.factVerification}
            />
            {!ownerDetail && (
              <>
                <EvaluationBlock
                  label="تقييم الجودة الآلي"
                  value={candidate.qualityEvaluation}
                />
                <EvaluationBlock
                  label="التوافق"
                  value={candidate.compatibilityEvaluation}
                />
              </>
            )}
            {spending.data && (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-caption text-slate-700">
                تكلفة الدفعة: {(spending.data.spentSar ?? 0).toFixed(4)} ر.س · محجوز:{" "}
                {(spending.data.reservedSar ?? 0).toFixed(4)} ر.س
              </p>
            )}
            {/* Everything technical, folded: ids, pinned keys, the raw payload. */}
            <details
              data-testid="candidate-target-context"
              className="rounded-xl border border-brand-mist bg-brand-lavender p-3 text-caption"
            >
              <summary className="cursor-pointer font-bold text-brand-navy">تفاصيل تقنية</summary>
              <div className="mt-2 space-y-1.5">
                <div className="break-all">معرّف المرشح: <AdminMono className="font-normal">{candidate.candidateId}</AdminMono></div>
                <div className="break-all">معرّف الدفعة: <AdminMono className="font-normal">{candidate.jobId}</AdminMono></div>
                <div className="flex flex-wrap items-center gap-1">
                  <Lock className="size-3.5 text-brand-bronze" />
                  <span>الهدف المثبت:</span>
                  <AdminMono className="font-normal">
                    {batchKeys({
                      worldKey: candidate.job?.worldKey ?? candidate.canonicalTarget?.worldKey,
                      scopeKey: candidate.job?.scopeKey ?? candidate.canonicalTarget?.scopeKey,
                      mechanicKey: candidate.job?.mechanicKey ?? candidate.canonicalTarget?.mechanicKey,
                    }) || "—"}
                  </AdminMono>
                </div>
                <div>
                  حالة المسودة:{" "}
                  {candidate.publishedContentItemId ? (
                    <span className="font-semibold" data-testid="published-content-item-id">
                      {canonicalItem.data?.status === "ready" && !canonicalItem.data.readiness.blockers.length ? "جاهز" : canonicalItem.data?.status === "draft" ? "مسودة" : "قيد التحقق"}{" "}
                      <AdminMono className="font-normal">{candidate.publishedContentItemId}</AdminMono>
                    </span>
                  ) : (
                    <span>لم تُنشأ مسودة المحتوى بعد</span>
                  )}
                </div>
                <details className="rounded-lg bg-white p-2">
                  <summary className="cursor-pointer font-medium text-muted-foreground">
                    عرض حمولة الإجابة الخام
                  </summary>
                  <pre
                    className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-caption"
                    dir="ltr"
                  >
                    {JSON.stringify(candidate.draft?.answerPayload, null, 2)}
                  </pre>
                </details>
              </div>
            </details>
          </SectionCard>

          {quickEligible && <Button variant="outline" onClick={() => setDetailedReview((value) => !value)}>{quickMode ? "فتح المراجعة التفصيلية" : "العودة للمراجعة السريعة"}</Button>}
          {!quickMode && <SectionCard
            title="التقييم البشري"
            description="الروابط والتفسير محفوظة مع هوية المراجع والتوقيت، ويُشترط رابط دليل عند توثيق الادعاءات غير المدعومة آلياً"
          >
            <select
              aria-label="حالة التحقق الواقعي"
              className="h-10 w-full rounded-md border bg-background px-3 text-small"
              value={factualState}
              onChange={(event) =>
                setFactualState(event.target.value as FactualState)
              }
            >
              {(
                [
                  "SUPPORTED",
                  "UNSUPPORTED",
                  "CONTRADICTED",
                  "UNRESOLVED",
                ] as const
              ).map((state) => (
                <option key={state} value={state}>
                  {FACTUAL_STATE_LABEL[state]}
                </option>
              ))}
            </select>
            <div className="grid gap-2 sm:grid-cols-3">
              <Input
                placeholder="رابط الدليل (https://...)"
                value={evidenceUrl}
                onChange={(event) => setEvidenceUrl(event.target.value)}
              />
              <Input
                placeholder="عنوان المصدر (اختياري)"
                value={evidenceTitle}
                onChange={(event) => setEvidenceTitle(event.target.value)}
              />
              <Input
                placeholder="ملاحظة المصدر (اختياري)"
                value={evidenceNote}
                onChange={(event) => setEvidenceNote(event.target.value)}
              />
            </div>
            <Textarea
              placeholder="تفسير التحقق الواقعي (مطلوب)"
              value={factualExplanation}
              onChange={(event) => setFactualExplanation(event.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-5">
              {(
                [
                  "correctness",
                  "mechanicFit",
                  "clarity",
                  "multiplayerFit",
                  "originality",
                ] as const
              ).map((key) => (
                <label key={key} className="text-caption font-bold text-brand-navy">
                  {QUALITY_SCORE_LABEL[key]}
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={quality[key] || ""}
                    onChange={(event) =>
                      setQuality((current) => ({
                        ...current,
                        [key]: event.target.value === "" ? 0 : Number(event.target.value),
                      }))
                    }
                  />
                </label>
              ))}
            </div>
            <Textarea
              placeholder="شرح معيار الجودة (مطلوب)"
              value={quality.explanation}
              onChange={(event) =>
                setQuality((current) => ({
                  ...current,
                  explanation: event.target.value,
                }))
              }
            />
          </SectionCard>}

          <SectionCard
            title="القرار"
            description="الاعتماد ينشئ المحتوى وينشره بعد اجتياز فحوص الجاهزية، مع حماية رقم المراجعة"
          >
            {candidate.reviewStatus === "approved" &&
              candidate.reviewEvents?.at(-1)?.action ===
                "approval_carried_forward" && (
                <div
                  role="status"
                  data-testid="approval-carried-forward-banner"
                  className="rounded-xl border border-brand-mist bg-brand-lavender p-3 text-caption text-brand-plum"
                >
                  <p className="font-semibold">
                    الاعتماد البشري محفوظ بعد إعادة التحقق
                  </p>
                  <p className="mt-0.5 leading-prose">
                    أعادت إعادة فحص التكرار التحقق من أن المحتوى والهدف وأدلة التقاطع لم تتغير، فبقي
                    الاعتماد الأصلي سارياً عند رقم المراجعة الحالي. تُعاد مطابقة الأدلة مرة أخرى عند إنشاء المسودة.
                  </p>
                </div>
              )}

            {latestRevocation && (
              <div
                role="status"
                data-testid="approval-revoked-banner"
                className="rounded-xl border border-brand-navy bg-brand-coral-tint p-3 text-caption text-brand-navy"
              >
                <p className="font-semibold">
                  سُحب الاعتماد السابق بعد إعادة فحص التكرار
                </p>
                <p className="mt-0.5 leading-prose">
                  ظهرت أدلة جديدة أو متغيّرة لم يشملها الاعتماد السابق
                  {latestRevocation.reasons?.length
                    ? ` (${latestRevocation.reasons.join("، ")})`
                    : ""}
                  ؛ يلزم تقييم ومراجعة بشرية جديدة.
                </p>
              </div>
            )}

            {/* Approval Eligibility & Blockers Panel */}
            {!quickMode && eligibility && (() => {
              // Undecided: the same list that keeps Approve disabled.
              // Decided: the server's report, as before.
              const panelItems =
                candidate.reviewStatus === "pending" && !candidate.publishedContentItemId
                  ? approvalRequirements
                  : eligibility.approvalBlockers;
              return (
              <div
                id={DECISION_REQUIREMENTS_ID}
                tabIndex={-1}
                data-testid="approval-eligibility-panel"
                className={`scroll-mt-24 rounded-xl border p-3 text-caption outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  panelItems.length > 0
                    ? "border-brand-gold bg-brand-gold-tint text-brand-bronze"
                    : "border-brand-navy bg-brand-mint-tint text-brand-navy"
                }`}
              >
                {panelItems.length > 0 ? (
                  <div className="space-y-1">
                    <p className="font-semibold text-brand-bronze">
                      متطلبات/موانع الاعتماد قبل اتخاذ القرار:
                    </p>
                    <ul className="list-disc space-y-0.5 pe-5">
                      {panelItems.map((blocker, idx) => (
                        <li key={idx}>{blocker}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="font-semibold text-brand-navy">
                    المرشح مستوفٍ لشروط التقييم والتوافق وجاهز للاعتماد البشري.
                  </p>
                )}
              </div>
              );
            })()}

            {actionError && !revisionConflict && (
              <div
                role="alert"
                data-testid="review-action-error"
                className="rounded-xl border border-brand-navy bg-destructive-subtle p-3 text-caption text-foreground"
              >
                {actionError}
              </div>
            )}

            {!quickMode && <Textarea
              placeholder="تفسير القرار (مطلوب للاعتماد أو الرفض)"
              value={decisionExplanation}
              onChange={(event) => setDecisionExplanation(event.target.value)}
            />}

            {!quickMode && !ownerDetail && factualState !== "SUPPORTED" && (
                <div
                  data-testid="factual-override-section"
                  className="space-y-2 rounded-xl border border-brand-gold bg-brand-gold-tint p-3 text-slate-900"
                >
                  <p className="text-caption font-semibold text-brand-bronze">
                    قرار تجاوز استثنائي للحالة الواقعية ({factualState}) — لا يتم افتراض القبول بالدليل تلقائياً
                  </p>
                  <select
                    aria-label="factual override code"
                    data-testid="select-factual-override-code"
                    className="h-10 w-full rounded-md border bg-background px-3 text-small"
                    value={factualOverrideCode}
                    onChange={(event) =>
                      setFactualOverrideCode(
                        event.target.value as FactualOverrideCode | "",
                      )
                    }
                  >
                    <option value="">
                      -- اختر رمز الحل الصريح للتعارض أو عدم كفاية الدليل --
                    </option>
                    {(
                      (eligibility?.allowedFactualOverrideCodes?.length ? eligibility.allowedFactualOverrideCodes : [
                        "ACCEPTED_WITH_EVIDENCE",
                        "CLAIM_NOT_ANSWER_CRITICAL",
                        "CLAIM_CORRECTED",
                      ])
                    ).map((code) => (
                      <option key={code} value={code}>
                        {FACTUAL_OVERRIDE_LABELS[code as FactualOverrideCode]}
                      </option>
                    ))}
                  </select>
                  <Textarea
                    placeholder="تفسير حل التعارض أو عدم كفاية الدليل (مطلوب عند التجاوز)"
                    value={overrideExplanation}
                    onChange={(event) =>
                      setOverrideExplanation(event.target.value)
                    }
                  />
                </div>
              )}

            {candidate.findings?.some((f) => f.code === "FAMILY_COMPLIANCE_UNVERIFIED") &&
              !candidate.reviewDecision?.familyComplianceResolution?.resolvedByReviewer && (
                <div
                  data-testid="family-unverified-approval-notice"
                  className="rounded-lg border border-brand-gold bg-brand-gold-tint p-3 text-caption text-brand-bronze"
                >
                  <p className="font-semibold text-brand-bronze">
                    ملاحظة توثيق العائلة:
                  </p>
                  <p className="mt-0.5 text-brand-bronze text-caption leading-prose">
                    هذا المرشح يتبع عائلة تتطلب تقييمًا بشريًا. سيتم توثيق شرح القرار المكتوب أعلاه كإقرار رسمي لتوافق المرشح مع العائلة المخصصة.
                  </p>
                </div>
              )}

            {candidate.findings?.some((f) => f.code === "FAMILY_COMPLIANCE_MISMATCH") && (
              <div
                data-testid="family-mismatch-approval-blocker-notice"
                className="rounded-lg border border-brand-navy bg-brand-coral-tint p-3 text-caption text-brand-navy"
              >
                <p className="font-bold text-brand-navy">
                  ⛔ زر الاعتماد معطّل بسبب تعارض العائلة
                </p>
                <p className="mt-0.5 text-brand-navy text-caption leading-prose">
                  لا يمكن اعتماد هذا المرشح حتى يتم تعديل السؤال بالمحرر ليتوافق مع العائلة القانونية المخصصة.
                </p>
              </div>
            )}

            {candidate.reviewStatus === "approved" &&
              (eligibility?.draftBlockers?.length ?? 0) > 0 && (
                <div
                  role="status"
                  data-testid="draft-blockers-panel"
                  className="rounded-xl border border-brand-gold bg-brand-gold-tint p-3 text-caption text-brand-bronze"
                >
                  <p className="font-semibold">موانع إنشاء المسودة القانونية:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pe-5">
                    {eligibility!.draftBlockers!.map((blocker, idx) => (
                      <li key={idx}>{blocker}</li>
                    ))}
                  </ul>
                </div>
              )}
          </SectionCard>

          {/*
            Sticky on large screens so the decision stays reachable while the
            reviewer reads. It is in normal flow, so it never permanently hides
            content, and scroll-padding keeps focused fields clear of it. The
            controls, their conditions and their payloads are unchanged.
          */}
          <div
            ref={decisionBarRef}
            role="region"
            aria-label="إجراءات القرار"
            data-testid="decision-bar"
            className="z-10 space-y-2 rounded-2xl border-2 border-brand-navy bg-white p-3 md:sticky md:bottom-4 md:shadow-[0_-10px_24px_-14px_hsl(var(--brand-navy)/0.35)]"
          >
            {candidate.searchContradiction && candidate.reviewStatus !== "rejected" && (
              <SearchWarning sources={candidate.searchContradiction.sources} />
            )}
            {candidate.reviewStatus !== "rejected" && <CheckNotes notes={candidate.checkNotes} />}
            {quickMode && (candidate.reviewEligibility?.quickReview?.mediaSteps?.length ?? 0) > 0 && (
              <p className="text-caption text-muted-foreground" data-testid="quick-approve-media-note">
                الضغطة تعتمد السؤال والصورة مع بعض
                {candidate.reviewEligibility?.quickReview?.mediaSteps?.some((step) => step.acknowledgeRights)
                  ? "، وتسجّل إقرارك باستخدام الصورة وحقوقها غير مؤكدة."
                  : "."}
              </p>
            )}
            {quickMode && notDuplicateMode && (
              <NotDuplicateEvidence steps={notDuplicateSteps} />
            )}
            {!quickEligible && candidate.reviewStatus !== "approved" && (candidate.reviewEligibility?.quickReview?.reasons?.length ?? 0) > 0 && (
              <div className="rounded-md bg-muted p-2 text-caption" data-testid="quick-approve-unavailable">
                <p className="font-semibold">ليش ما فيه اعتماد بضغطة لهذا السؤال؟</p>
                <ul className="list-disc ps-4">
                  {candidate.reviewEligibility?.quickReview?.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}
            {guideToApproval === candidate.candidateId && (
              <p
                role="status"
                data-testid="edit-then-approve-note"
                className="rounded-lg border border-brand-navy bg-brand-mint-tint px-3 py-2 text-caption font-medium text-brand-navy"
              >
                انحفظ التعديل وانعاد التحقق. التقييم السابق ما يمشي على النسخة الجديدة، فكمّل اللي ناقص ثم اعتمد.
              </p>
            )}
            {!quickMode && <DecisionBarSummary
              candidate={candidate}
              requirements={approvalRequirements}
            />}
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className="order-1 me-auto hidden text-caption text-brand-slate md:block"
                  data-testid="decision-bar-keys"
                >
                  <kbd className="rounded border border-brand-mist bg-brand-lavender px-1 font-sans">J</kbd><kbd className="rounded border border-brand-mist bg-brand-lavender px-1 font-sans">K</kbd> تنقّل ·{" "}
                  <kbd className="rounded border border-brand-mist bg-brand-lavender px-1 font-sans">A</kbd> اعتماد ·{" "}
                  <kbd className="rounded border border-brand-mist bg-brand-lavender px-1 font-sans">R</kbd> رفض
                </p>
                {editable && !candidate.publishedContentItemId && (
                  <Button
                    type="button"
                    variant="outline"
                    className="order-3 border-2 border-brand-navy"
                    data-testid="button-edit-then-approve"
                    disabled={isReviewLocked(candidate.candidateId)}
                    onClick={() => openEditDialog(true)}
                  >
                    <Pencil className="me-2 size-4" /> عدّل ثم اقبل
                  </Button>
                )}
                {quickMode ? <Button aria-keyshortcuts="A" className="order-4 border-2 border-brand-navy bg-brand-gold text-brand-navy hover:bg-brand-gold/90" data-testid="button-quick-approve-candidate" disabled={action.isPending || isReviewLocked(candidate.candidateId) || Boolean(revisionConflict)} onClick={() => {
                  if (decisionInFlight.current || isReviewLocked(candidate.candidateId)) return;
                  decisionInFlight.current = true;
                  lastActionKind.current = "approve";
                  action.mutate(async () => {
                    try {
                      let approved: ReviewCandidate;
                      setPublicationStage("approval");
                      // One click also takes the media decisions the reviewer is
                      // making by approving: the image they are looking at, and
                      // its unknown rights. Each is its own recorded action.
                      let mediaRevision = candidate.mediaReviewRevision ?? 0;
                      for (const step of candidate.reviewEligibility?.quickReview?.mediaSteps ?? []) {
                        if (step.review) mediaRevision = (await api.reviewCandidateMedia(candidate.candidateId, step.slotKey, { expectedMediaReviewRevision: mediaRevision, status: "approved" })).mediaReviewRevision ?? mediaRevision + 1;
                        if (step.acknowledgeRights) mediaRevision = (await api.acknowledgeCandidateMediaRights(candidate.candidateId, step.slotKey, { expectedMediaReviewRevision: mediaRevision, note: QUICK_RIGHTS_NOTE })).mediaReviewRevision ?? mediaRevision + 1;
                      }
                      try {
                        approved = await api.approveCandidate(candidate.candidateId, {
                          expectedRevision: candidate.reviewRevision,
                          assessmentBasis: "HUMAN_DIRECT_REVIEW",
                          readyPublicationAuthorized: true,
                          ...warningShown(candidate),
                          // «مو مكرر»: exactly the fingerprints the server offered.
                          ...(notDuplicateMode
                            ? { overlapAcknowledgments: notDuplicateSteps.map((step) => ({ fingerprint: step.fingerprint })) }
                            : {}),
                        });
                      } catch (error) {
                        const status = (error as { response?: { status?: number } })?.response?.status;
                        if (typeof status !== "number" || status === 408 || status === 429 || status >= 500) {
                          unknownApprovalsRef.current = new Set(unknownApprovalsRef.current).add(candidate.candidateId);
                          rememberUnknownApprovals(client, unknownApprovalsRef.current);
                          setUnknownApprovals(unknownApprovalsRef.current);
                          const unknown = new Error("Approval outcome unknown"); Object.assign(unknown, { approvalOutcomeUnknown: true }); throw unknown;
                        }
                        throw error;
                      }
                      lastActionKind.current = "draft";
                      return await completePublication(approved, warningShown(candidate));
                    } finally { decisionInFlight.current = false; setPublicationStage(null); }
                  });
                }}><Check className="me-2 size-4" /> {action.isPending ? publicationStage === "ready" ? "جارٍ النشر…" : publicationStage === "draft" ? "جارٍ إنشاء المسودة…" : "جارٍ الاعتماد…" : notDuplicateMode ? "مو مكرر — اعتماد ونشر" : "اعتماد ونشر"}</Button> : <Button
                  aria-keyshortcuts="A"
                  data-testid="button-approve-candidate"
                  className="order-4 h-auto min-h-10 max-w-full whitespace-normal border-2 border-brand-navy bg-brand-gold text-brand-navy hover:bg-brand-gold/90"
                  disabled={
                    action.isPending || approvalRequirements.length > 0 ||
                    isReviewLocked(candidate.candidateId) ||
                    Boolean(revisionConflict) || assessmentStale ||
                    (assessmentBaseRevision.current !== candidate.reviewRevision && !(ownAssessmentRevision.current?.candidateId === candidate.candidateId && ownAssessmentRevision.current.revision === candidate.reviewRevision)) ||
                    candidate.reviewStatus === "rejected" ||
                    Boolean(candidate.publishedContentItemId) ||
                    !decisionExplanation.trim() ||
                    candidate.reviewStatus === "approved" ||
                    Boolean(candidate.targetResolutionError) ||
                    candidate.findings?.some((finding) => finding.severity === "blocking") ||
                    hasProvenDuplicate(candidate.findings) ||
                    hasIncompleteHistoricalVerification(candidate.findings) ||
                    candidate.findings?.some((finding) => finding.code === "FAMILY_COMPLIANCE_MISMATCH") ||
                    !factualExplanation.trim() || !quality.explanation.trim() ||
                    [quality.correctness, quality.mechanicFit, quality.clarity, quality.multiplayerFit, quality.originality].some((score) => !Number.isInteger(score) || score < 1 || score > 5) ||
                    overlapState.unverifiable > 0 ||
                    unacknowledgedOverlaps > 0 ||
                    (factualState !== "SUPPORTED" &&
                      (!factualOverrideCode || !overrideExplanation.trim()))
                  }
                  onClick={() => {
                    if (isReviewLocked(candidate.candidateId)) return;
                    lastActionKind.current = "approve";
                    // Exactly the server-provided fingerprints, all acknowledged.
                    const overlapAcknowledgments = overlapState.required
                      .filter((r) => acknowledgedOverlaps.has(r.fingerprint))
                      .map((r) => ({ fingerprint: r.fingerprint }));
                    if (decisionInFlight.current) return;
                    decisionInFlight.current = true;
                    action.mutate(async () => {
                      const assessmentPayload = {
                    factualState,
                    factualExplanation: factualExplanation.trim(),
                    evidence: [
                      ...(evidenceUrl.trim() ? [{
                        ...(candidate.humanAssessment?.evidence?.[0]?.claimIndex !== undefined ? { claimIndex: candidate.humanAssessment.evidence[0].claimIndex } : {}),
                        ...(candidate.humanAssessment?.evidence?.[0]?.claimText ? { claimText: candidate.humanAssessment.evidence[0].claimText } : {}),
                        url: evidenceUrl.trim(),
                        ...(evidenceTitle.trim() ? { title: evidenceTitle.trim() } : {}),
                        ...(evidenceNote.trim() ? { note: evidenceNote.trim() } : {}),
                      }] : []),
                      ...(candidate.humanAssessment?.evidence?.slice(1) ?? []).map(({ url, title, note, claimIndex, claimText }) => ({ url, ...(title !== undefined ? { title } : {}), ...(note !== undefined ? { note } : {}), ...(claimIndex !== undefined ? { claimIndex } : {}), ...(claimText !== undefined ? { claimText } : {}) })),
                    ],
                    quality: {
                      ...quality,
                      explanation: quality.explanation.trim(),
                    },
                  };
                      const payloadKey = JSON.stringify(assessmentPayload);
                      let saved: ReviewCandidate;
                      try {
                        const retry = savedRetry.current;
                        if (retry?.candidateId === candidate.candidateId && retry.payload === payloadKey && (retry.revision === candidate.reviewRevision || candidate.humanAssessment?.assessedRevision === candidate.reviewRevision)) {
                          saved = candidate;
                        } else {
                          saved = await api.assessCandidate(candidate.candidateId, { expectedRevision: candidate.reviewRevision, ...assessmentPayload });
                          savedRetry.current = { candidateId: candidate.candidateId, revision: saved.reviewRevision, payload: payloadKey };
                          ownAssessmentRevision.current = { candidateId: candidate.candidateId, revision: saved.reviewRevision };
                        }
                      } catch (error) { decisionInFlight.current = false; throw error; }
                      try { const approved = await api.approveCandidate(candidate.candidateId, {
                        expectedRevision: saved.reviewRevision,
                        explanation: decisionExplanation.trim(),
                        readyPublicationAuthorized: true,
                        ...warningShown(candidate),
                        ...(overlapAcknowledgments.length
                          ? { overlapAcknowledgments }
                          : {}),
                        ...(factualState ===
                        "SUPPORTED"
                          ? {}
                          : {
                              factualOverrideCode: factualOverrideCode || undefined,
                              factualOverrideExplanation:
                                overrideExplanation.trim(),
                            }),
                      }); savedRetry.current = null; ownAssessmentRevision.current = { candidateId: candidate.candidateId, revision: approved.reviewRevision }; return await completePublication(approved, warningShown(candidate)); } catch (error) {
                        if (error && typeof error === "object" && "publicationStageFailure" in error) throw error;
                        const status = (error as { response?: { status?: number } })?.response?.status;
                        const ambiguous = typeof status !== "number" || status === 408 || status === 429 || status >= 500;
                        if (ambiguous) {
                          unknownApprovalsRef.current = new Set(unknownApprovalsRef.current).add(candidate.candidateId);
                          // Recorded in memory now, before any render or storage write can fail.
                          rememberUnknownApprovals(client, unknownApprovalsRef.current);
                          setUnknownApprovals(unknownApprovalsRef.current);
                          setVerifiedWithoutStorage((previous) => { const next = new Set(previous); next.delete(candidate.candidateId); return next; });
                          const unknown = new Error("Approval outcome unknown");
                          Object.assign(unknown, { approvalOutcomeUnknown: true });
                          throw unknown;
                        }
                        client.setQueryData(["content-engine-review-detail", candidate.candidateId], saved);
                        await client.invalidateQueries({ queryKey: ["content-engine-review-detail", candidate.candidateId] });
                        if (error && typeof error === "object") Object.assign(error, { assessmentWasSaved: true, savedRevision: saved.reviewRevision });
                        throw error;
                      } finally { decisionInFlight.current = false; }
                    });
                  }}
                >
                  <Check className="me-2 size-4" /> {action.isPending ? publicationStage === "ready" ? "جارٍ النشر…" : publicationStage === "draft" ? "جارٍ إنشاء المسودة…" : "جارٍ الحفظ والاعتماد…" : "اعتماد ونشر"}
                </Button>}
                <Button
                  variant="destructive"
                  className="order-2"
                  aria-keyshortcuts="R"
                  data-testid="button-reject-candidate"
                  disabled={action.isPending || isReviewLocked(candidate.candidateId) || Boolean(candidate.publishedContentItemId) || candidate.reviewStatus === "rejected"}
                  onClick={() => setRejectReasonOpen((open) => !open)}
                >
                  <X className="me-2 size-4" /> رفض
                </Button>
                {rejectReasonOpen && (
                  <div className="order-6 flex w-full flex-wrap gap-2" aria-label="أسباب الرفض">
                    {[
                      ["DUPLICATE", "مكرر"],
                      ["LOW_QUALITY", "جودة السؤال سيئة أو غامض أو صعوبته غير مناسبة"],
                      ["FACTUAL_ERROR", "معلومة أو إجابة خاطئة"],
                      ["UNSUPPORTED_CLAIM", "معلومة غير مدعومة"],
                      ["MECHANIC_MISMATCH", "غير مناسب للمكانيكا"],
                      ["SCOPE_MISMATCH", "غير مناسب للعالم أو السكوب"],
                      ["UNSAFE_OR_INAPPROPRIATE", "محتوى غير مناسب"],
                      ["OTHER", "سبب آخر"],
                    ].map(([reason, label]) => (
                      <Button key={reason} variant="outline" disabled={action.isPending || isReviewLocked(candidate.candidateId)} onClick={() => {
                        setRejectionReason(reason);
                        // «جودة» asks what was wrong with it first; one more press rejects.
                        if (reason === "OTHER" || reason === "LOW_QUALITY") return;
                        if (decisionInFlight.current) return;
                        decisionInFlight.current = true;
                        lastActionKind.current = "other";
                        action.mutate(async () => { try { return await api.rejectCandidate(candidate.candidateId, { expectedRevision: candidate.reviewRevision, reasonCode: reason }); } finally { decisionInFlight.current = false; } });
                      }}>{label}</Button>
                    ))}
                    {rejectionReason === "LOW_QUALITY" && <div className="flex w-full flex-wrap items-center gap-2" data-testid="reject-quality-details" aria-label="وش فيها؟">
                      <span className="text-caption font-bold">وش فيها؟</span>
                      {[...QUALITY_DETAILS, null].map((detail) => (
                        <Button key={detail ?? "none"} variant={detail ? "destructive" : "outline"} size="sm" disabled={action.isPending || isReviewLocked(candidate.candidateId)} onClick={() => {
                          if (decisionInFlight.current) return;
                          decisionInFlight.current = true;
                          lastActionKind.current = "other";
                          action.mutate(async () => { try { return await api.rejectCandidate(candidate.candidateId, rejectionBody(candidate.reviewRevision, "LOW_QUALITY", detail)); } finally { decisionInFlight.current = false; } });
                        }}>{detail ?? "رفض بدون تحديد"}</Button>
                      ))}
                    </div>}
                    {rejectionReason === "OTHER" && <div className="flex w-full flex-wrap gap-2">
                      <Input aria-label="شرح سبب الرفض الآخر" placeholder="اشرح سبب الرفض" value={decisionExplanation} onChange={(event) => setDecisionExplanation(event.target.value)} />
                      <Button variant="destructive" disabled={!decisionExplanation.trim() || action.isPending || isReviewLocked(candidate.candidateId)} onClick={() => {
                        if (decisionInFlight.current) return;
                        decisionInFlight.current = true;
                        lastActionKind.current = "other";
                        action.mutate(async () => { try { return await api.rejectCandidate(candidate.candidateId, { expectedRevision: candidate.reviewRevision, reasonCode: "OTHER", explanation: decisionExplanation.trim() }); } finally { decisionInFlight.current = false; } });
                      }}>رفض بسبب آخر</Button>
                    </div>}
                  </div>
                )}
                <Button
                  variant="outline"
                  data-testid="button-create-canonical-draft"
                  className="order-5 h-auto min-h-10 max-w-full whitespace-normal"
                  disabled={
                    action.isPending || isReviewLocked(candidate.candidateId) ||
                    candidate.reviewStatus !== "approved" ||
                    Boolean(candidate.publishedContentItemId) ||
                    Boolean(eligibility && !eligibility.canCreateDraft)
                  }
                  onClick={() => {
                    if (isReviewLocked(candidate.candidateId)) return;
                    lastActionKind.current = "draft";
                    action.mutate(() => candidate.reviewDecision?.readyPublicationAuthorized === true
                      ? completePublication(candidate, warningShown(candidate))
                      : api.createCanonicalDraft(candidate.candidateId, candidate.reviewRevision, warningShown(candidate)));
                  }}
                >
                  <FilePlus2 className="me-2 size-4" /> {candidate.reviewStatus === "approved" ? "إعادة محاولة إنشاء المسودة" : "إنشاء مسودة المحتوى"}
                </Button>
                {candidate.reviewStatus === "approved" && candidate.publishedContentItemId && candidate.reviewDecision?.readyPublicationAuthorized === true && (canonicalItem.data?.status !== "ready" || canonicalItem.data.readiness.blockers.length > 0) && <Button variant="outline" className="order-5" data-testid="button-retry-ready" disabled={action.isPending || isReviewLocked(candidate.candidateId) || canonicalItem.isLoading} onClick={() => { if (decisionInFlight.current || isReviewLocked(candidate.candidateId)) return; decisionInFlight.current = true; action.mutate(async () => { try { return await completePublication(candidate, warningShown(candidate)); } finally { decisionInFlight.current = false; } }); }}>إعادة محاولة النشر</Button>}
              </div>
          </div>

          <SectionCard title="سجل التدقيق">
            {!candidate.reviewEvents.length && (
              <p className="text-caption text-muted-foreground">
                لا توجد أحداث مراجعة بشرية مسجلة بعد.
              </p>
            )}
            <div className="space-y-2" data-testid="candidate-audit-trail">
              {candidate.reviewEvents.map((event, index) => (
                <div
                  key={`${event.revision}-${event.action}-${index}`}
                  className="rounded-lg border bg-muted/20 p-2.5 text-caption"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {AUDIT_ACTION_LABELS[event.action] ?? event.action} (
                      <span className="font-mono">{event.action}</span>) · rev{" "}
                      {event.revision}
                    </span>
                    <span className="text-muted-foreground">
                      {event.actorEmail} ·{" "}
                      {new Date(event.occurredAt).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </div>
                  {(event.explanation || event.reasonCode) && (
                    <p className="mt-1 text-muted-foreground">
                      {event.reasonCode ? `[${event.reasonCode}] ` : ""}
                      {event.explanation}
                    </p>
                  )}
                  {event.action === "approval_carried_forward" && (
                    <p
                      data-testid={`audit-approval-carried-forward-${index}`}
                      className="mt-1 text-brand-plum"
                    >
                      {(() => {
                        const original = event.details?.originalApproval as
                          | { revision?: number; reviewerEmail?: string }
                          | undefined;
                        return `إجراء آلي وليس اعتماداً بشرياً جديداً. أُعيد فحص المحتوى والهدف وسجل النطاق وأدلة التقاطع فلم يتغير شيء، فبقي الاعتماد البشري الأصلي (rev ${original?.revision ?? "?"}${original?.reviewerEmail ? ` · ${original.reviewerEmail}` : ""}) سارياً.`;
                      })()}
                    </p>
                  )}
                  {Boolean(event.details?.approvalRevoked) && (
                    <p
                      data-testid={`audit-approval-revoked-${index}`}
                      className="mt-1 font-semibold text-brand-navy"
                    >
                      سُحب الاعتماد في هذه المراجعة
                    </p>
                  )}
                  {Array.isArray(event.details?.overlapAcknowledgments) &&
                    (event.details.overlapAcknowledgments as unknown[]).length > 0 && (
                      <p className="mt-1 text-brand-navy">
                        أقرّ المراجع بـ{" "}
                        {(event.details.overlapAcknowledgments as unknown[]).length}{" "}
                        شبهة تقاطع
                      </p>
                    )}
                </div>
              ))}
            </div>
          </SectionCard>

          <EntityFormDialog
            open={editOpen}
            onOpenChange={(open) => {
              setEditOpen(open);
              if (!open) setApproveAfterEdit(null);
            }}
            title="تعديل المرشح بالمحرر المعتمد"
          >
            {editable && candidate.canonicalTarget && (
              <div className="space-y-4">
                <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
                  <div>
                    <label
                      htmlFor="candidate-edit-explanation"
                      className="mb-1 block text-caption font-semibold"
                    >
                      سبب التعديل البشري (مطلوب للتدقيق)
                    </label>
                    <Input
                      id="candidate-edit-explanation"
                      data-testid="input-edit-explanation"
                      placeholder="اشرح سبب التعديل (مثال: تصحيح صياغة السؤال أو تعديل مدى المؤشر)"
                      value={editExplanation}
                      onChange={(event) => {
                        setEditExplanation(event.target.value);
                        if (editModalError) setEditModalError(null);
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="candidate-edit-claims"
                      className="mb-1 block text-caption font-semibold"
                    >
                      الادعاءات الواقعية (سطر لكل ادعاء — تعديلها يبطل التقييم السابق)
                    </label>
                    <Textarea
                      id="candidate-edit-claims"
                      data-testid="input-edit-factual-claims"
                      rows={2}
                      value={editClaimsText}
                      onChange={(event) =>
                        setEditClaimsText(event.target.value)
                      }
                    />
                  </div>
                  {editModalError && (
                    <p
                      role="alert"
                      data-testid="edit-modal-error"
                      className="text-caption font-medium text-foreground"
                    >
                      {editModalError}
                    </p>
                  )}
                </div>

                <ContentItemForm
                  key={`${candidate.candidateId}-${candidate.reviewRevision}`}
                  worldId={editable.worldId}
                  contentItem={editable}
                  lockedCandidateTarget={{
                    scopeId: candidate.canonicalTarget.scopeId,
                    scopeName: candidate.canonicalTarget.scopeName,
                    challengeTypeId: candidate.canonicalTarget.challengeTypeId,
                    challengeTypeName:
                      candidate.canonicalTarget.challengeTypeName,
                    challengeTypeSlug:
                      candidate.canonicalTarget.mechanicKey ??
                      candidate.job?.mechanicKey,
                    challengeAnswerMode:
                      candidate.canonicalTarget.challengeAnswerMode,
                  }}
                  submitLabel="حفظ المرشح وإعادة التحقق"
                  onSubmitOverride={async (draft) => {
                    if (isReviewLocked(candidate.candidateId)) throw new Error("يجب التحقق من حالة المرشح أولاً.");
                    const trimmedReason = editExplanation.trim();
                    if (!trimmedReason) {
                      setEditModalError(
                        "يجب كتابة سبب التعديل البشري قبل حفظ المرشح.",
                      );
                      throw new Error(
                        "يجب كتابة سبب التعديل البشري قبل حفظ المرشح.",
                      );
                    }
                    const claims = editClaimsText
                      .split("\n")
                      .map((line) => line.trim())
                      .filter(Boolean);
                    await api.editCandidate(candidate.candidateId, {
                      expectedRevision: candidate.reviewRevision,
                      draft,
                      factualClaims: claims,
                      explanation: trimmedReason,
                    });
                    await refresh();
                  }}
                  onSuccess={() => {
                    setEditOpen(false);
                    if (approveAfterEdit === candidate.candidateId) {
                      setGuideToApproval(candidate.candidateId);
                    }
                    setApproveAfterEdit(null);
                  }}
                />
              </div>
            )}
          </EntityFormDialog>
        </>
      )}
        </section>
        </div>
      )}
    </main>
  );
}

/**
 * The answer, and — when the engine drew the picture and no media contract
 * shows it — the picture above it. Every answer mode can carry one: a typed
 * «أول حرف» item is nothing without its row of drawings.
 */
function MechanicAnswerSummary({ candidate }: { candidate: ReviewCandidate }) {
  const mode = (candidate.draft?.answerPayload as { mode?: string } | undefined)
    ?.mode;
  const draftMedia = candidate.draft?.media as
    | { type?: string; assets?: Array<{ url?: string }> }
    | undefined;
  const pictureUrl =
    draftMedia?.type === "image"
      ? draftMedia.assets?.find((asset) => asset?.url?.trim())?.url
      : undefined;
  // مين أقرب shows its picture inside its own summary, and a governed picture
  // is shown by the media panel: neither is drawn a second time here.
  if (
    !pictureUrl ||
    mode === "closest" ||
    candidate.reviewEligibility?.mediaReadiness?.governed
  ) {
    return <MechanicAnswerBody candidate={candidate} />;
  }
  return (
    <div className="space-y-3">
      <figure
        className="overflow-hidden rounded-lg border bg-muted/20"
        data-testid="draft-picture"
      >
        {/* Backend-hosted upload; next/image cannot optimize arbitrary origins. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getMediaUrl(pictureUrl)}
          alt="صورة السؤال كما سيراها اللاعبون"
          className="mx-auto max-h-72 w-full object-contain"
        />
        <figcaption className="border-t px-3 py-1.5 text-caption text-muted-foreground">
          صورة السؤال — يراها اللاعبون على الشاشة المشتركة.
        </figcaption>
      </figure>
      <MechanicAnswerBody candidate={candidate} />
    </div>
  );
}

function MechanicAnswerBody({ candidate }: { candidate: ReviewCandidate }) {
  const answerPayload = candidate.draft?.answerPayload as
    | {
        mode?: string;
        options?: Array<{ id?: string; label?: { ar?: string; en?: string } }>;
        correctOptionId?: string;
        correctValue?: number;
        acceptedTolerance?: number;
        acceptedAnswers?: string[];
        keyWords?: string[];
      }
    | undefined;
  const mode = answerPayload?.mode;

  if (mode === "multiple_choice") {
    const options = answerPayload?.options ?? [];
    const correctId = answerPayload?.correctOptionId;
    return (
      <div className="space-y-2" data-testid="mc-options-summary">
        <p className="text-caption font-bold text-brand-slate">
          الخيارات (<span className="akwaan-numeral">{options.length}</span>)
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((opt, idx) => {
            const isCorrect = opt.id === correctId;
            return (
              <div
                key={opt.id ?? idx}
                data-correct={isCorrect || undefined}
                className={`flex items-center justify-between gap-2 rounded-[10px] px-3.5 py-2.5 text-body text-brand-navy ${
                  isCorrect
                    ? "border-2 border-brand-navy bg-brand-mint-tint font-bold"
                    : "border-2 border-brand-mist bg-white"
                }`}
              >
                <span>{opt.label?.ar ?? "—"}</span>
                {isCorrect && (
                  <span className="shrink-0 rounded-full bg-brand-mint px-2.5 py-0.5 text-caption font-bold text-brand-navy shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]">
                    الإجابة الصحيحة
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === "closest") {
    const slider = (
      candidate.draft?.mechanicPayload as
        | {
            closestSlider?: {
              mode?: string;
              min?: number;
              max?: number;
              step?: number;
              unit?: string;
              unitPlural?: string;
              displayFormat?: string;
              leftAnchor?: string;
              rightAnchor?: string;
              answerLabel?: string;
            };
          }
        | undefined
    )?.closestSlider;
    // A picture the engine drew itself sits on the draft, outside the media
    // contract, so the media panel above shows nothing for it. The reviewer
    // still has to see what the players will see.
    const draftMedia = candidate.draft?.media as
      | { type?: string; assets?: Array<{ url?: string }> }
      | undefined;
    const pictureUrl =
      draftMedia?.type === "image"
        ? draftMedia.assets?.find((asset) => asset?.url?.trim())?.url
        : undefined;
    return (
      <div className="space-y-3">
        {pictureUrl ? (
          <figure
            className="overflow-hidden rounded-lg border bg-muted/20"
            data-testid="closest-draft-picture"
          >
            {/* Backend-hosted upload; next/image cannot optimize arbitrary origins. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMediaUrl(pictureUrl)}
              alt="صورة السؤال كما سيراها اللاعبون"
              className="mx-auto max-h-72 w-full object-contain"
            />
            <figcaption className="border-t px-3 py-1.5 text-caption text-muted-foreground">
              صورة السؤال — يراها اللاعبون على الشاشة المشتركة.
            </figcaption>
          </figure>
        ) : null}
        <div
          className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-small sm:grid-cols-3"
          data-testid="closest-answer-summary"
        >
          <div>
            <span className="text-caption text-muted-foreground">القيمة الصحيحة: </span>
            <strong className="font-mono">
              {answerPayload?.correctValue ?? "—"}
              {slider?.unit ? ` ${closestUnitFor(Number(answerPayload?.correctValue), slider)}` : ""}
              {slider?.answerLabel ? ` (${slider.answerLabel})` : ""}
            </strong>
          </div>
          <div>
            <span className="text-caption text-muted-foreground">نطاق المؤشر: </span>
            <span className="font-mono">
              {slider ? `${slider.min} .. ${slider.max} (step ${slider.step})` : "—"}
            </span>
          </div>
          <div>
            <span className="text-caption text-muted-foreground">نمط المؤشر: </span>
            <span>
              {slider?.mode ?? "—"}
              {slider?.leftAnchor && slider?.rightAnchor
                ? ` (${slider.leftAnchor} ↔ ${slider.rightAnchor})`
                : ""}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // توب ٥ keeps its answer in mechanicPayload, not in options: the ranks are
  // the answer. Without this branch the card showed its title and nothing
  // else, so there was no way to review one at all.
  if (mode === "top_5") {
    const payload = candidate.draft?.mechanicPayload as
      | {
          title?: string;
          rankingBasis?: string;
          sourceLabel?: string;
          sourceUrl?: string;
          asOfDate?: string;
          entries?: Array<{ id?: string; label?: string; rank?: number | null }>;
        }
      | undefined;
    const entries = payload?.entries ?? [];
    const ranked = entries
      .filter((entry) => typeof entry.rank === "number")
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
    const traps = entries.filter((entry) => entry.rank === null);

    return (
      <div className="space-y-2.5" data-testid="top5-answer-summary">
        <p className="text-caption font-semibold text-muted-foreground">
          عشر بطاقات — {ranked.length} مرتّبة و{traps.length} فخ
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {ranked.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center gap-2 rounded-lg border border-brand-navy bg-brand-mint px-3 py-2 text-small font-semibold"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-mint font-mono text-caption">
                {entry.rank}
              </span>
              <span>{entry.label ?? "—"}</span>
            </div>
          ))}
          {traps.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-small"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-caption text-muted-foreground">
                فخ
              </span>
              <span>{entry.label ?? "—"}</span>
            </div>
          ))}
        </div>
        {/* A ranking with no source and no date is an opinion. A reviewer who
            cannot see both cannot judge the card. */}
        <div className="space-y-1 rounded-lg border bg-muted/40 px-3 py-2 text-caption text-muted-foreground">
          {payload?.rankingBasis && (
            <p>
              <span className="font-semibold">أساس الترتيب:</span>{" "}
              {payload.rankingBasis}
            </p>
          )}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold">المصدر:</span>
            {payload?.sourceUrl ? (
              <a
                href={payload.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {payload.sourceLabel ?? payload.sourceUrl}
              </a>
            ) : (
              <span className="text-destructive">بلا مصدر</span>
            )}
            {payload?.asOfDate && (
              <span className="font-mono">— قُرئ في {payload.asOfDate}</span>
            )}
          </p>
        </div>
      </div>
    );
  }

  if (mode === "match") {
    const accepted = answerPayload?.acceptedAnswers ?? [];
    // Answer autocomplete: the library name this answer is linked to, when the
    // generator named one. The screen holds a key the library lacks.
    const link = candidate.draft?.mechanicPayload as
      | { answerKey?: unknown; answerKind?: unknown }
      | undefined;
    const answerKey =
      typeof link?.answerKey === "string" ? link.answerKey : undefined;
    return (
      <div className="space-y-1" data-testid="match-answer-summary">
        <p className="text-caption font-semibold text-muted-foreground">
          الإجابات المقبولة ({accepted.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {accepted.map((ans, idx) => (
            <span
              key={`${idx}-${ans}`}
              className="rounded-md border bg-muted px-2.5 py-1 text-caption font-medium"
            >
              {ans}
            </span>
          ))}
        </div>
        {answerPayload?.keyWords?.length ? (
          <p className="text-caption text-muted-foreground">
            يكفي تكون فيه:{" "}
            <bdi className="font-bold">
              {answerPayload.keyWords
                .map((word) => word.split("|")[0])
                .join(" + ")}
            </bdi>
          </p>
        ) : null}
        {answerKey && (
          <p
            className="text-caption text-muted-foreground"
            data-testid="match-answer-library-key"
          >
            مربوطة بالإجابات البديلة: <bdi className="font-bold">{answerKey}</bdi>
            {typeof link?.answerKind === "string" && link.answerKind
              ? ` · ${aliasKindLabel(link.answerKind) ?? link.answerKind}`
              : ""}
          </p>
        )}
      </div>
    );
  }

  return null;
}

function deriveCandidateEligibility(candidate: ReviewCandidate) {
  const published = Boolean(candidate.publishedContentItemId);
  const hasBlockingFindings = candidate.findings?.some(
    (f) => f.severity === "blocking",
  );
  const hasIncompleteHistorical = hasIncompleteHistoricalVerification(
    candidate.findings,
  );
  const hasProvenDuplicates = hasProvenDuplicate(candidate.findings);
  const hasFamilyMismatch = candidate.findings?.some(
    (f) => f.code === "FAMILY_COMPLIANCE_MISMATCH",
  );

  if (candidate.reviewEligibility) {
    const extraBlockers: string[] = [];
    if (
      hasProvenDuplicates &&
      !candidate.reviewEligibility.approvalBlockers.some((b) =>
        b.includes("تكرار"),
      )
    ) {
      extraBlockers.push(
        "تم رصد تكرار مثبت مع محتوى سابق؛ لا يمكن الاعتماد ويجب تعديل السؤال بالمحرر.",
      );
    }
    if (
      hasIncompleteHistorical &&
      !candidate.reviewEligibility.approvalBlockers.some((b) =>
        b.includes("غير مكتمل"),
      )
    ) {
      extraBlockers.push(
        "التحقق التاريخي من عدم التكرار غير مكتمل؛ يلزم إعادة فحص المرشح بنجاح قبل الاعتماد.",
      );
    }
    if (
      hasFamilyMismatch &&
      !candidate.reviewEligibility.approvalBlockers.some((b) =>
        b.includes("العائلة"),
      )
    ) {
      extraBlockers.push(
        "المرشح يتعارض مع العائلة المحددة له؛ يلزم تعديل محتوى المرشح ليتطابق مع العائلة قبل الاعتماد.",
      );
    }

    const mergedBlockers = [
      ...candidate.reviewEligibility.approvalBlockers,
      ...extraBlockers,
    ];
    return {
      ...candidate.reviewEligibility,
      canApprove:
        candidate.reviewEligibility.canApprove && extraBlockers.length === 0,
      canCreateDraft:
        candidate.reviewEligibility.canCreateDraft &&
        !hasIncompleteHistorical &&
        !hasFamilyMismatch,
      approvalBlockers: mergedBlockers,
    };
  }
  const assessment = candidate.humanAssessment;
  const assessedRevision = assessment?.assessedRevision ?? candidate.reviewRevision;
  const assessmentCurrent =
    Boolean(assessment) && assessedRevision === candidate.reviewRevision;
  const assessmentStale =
    (Boolean(assessment) && !assessmentCurrent) ||
    (!assessment && Boolean(candidate.lastInvalidatedAssessments));
  const evidenceCount = assessment?.evidence?.length ?? 0;
  const hasEditEvent = (candidate.reviewEvents ?? []).some(
    (e) => e.action === "edited",
  );
  const factualState = assessment?.factualState ?? null;
  const requiresFactualOverride =
    Boolean(assessmentCurrent) &&
    factualState !== null &&
    factualState !== "SUPPORTED";

  const allowedFactualOverrideCodes: FactualOverrideCode[] = [];
  if (requiresFactualOverride) {
    if (factualState === "CONTRADICTED") {
      if (evidenceCount > 0) {
        allowedFactualOverrideCodes.push("ACCEPTED_WITH_EVIDENCE");
      }
    } else {
      if (evidenceCount > 0) {
        allowedFactualOverrideCodes.push("ACCEPTED_WITH_EVIDENCE");
      }
      allowedFactualOverrideCodes.push("CLAIM_NOT_ANSWER_CRITICAL");
      if (hasEditEvent) {
        allowedFactualOverrideCodes.push("CLAIM_CORRECTED");
      }
    }
  }

  const approvalBlockers: string[] = [];
  if (published) {
    approvalBlockers.push("تم إنشاء المسودة القانونية لهذا المرشح مسبقًا.");
  }
  if (candidate.targetResolutionError) {
    approvalBlockers.push(
      `تعذر التحقق من الهدف القانوني: ${candidate.targetResolutionError}`,
    );
  }
  if (hasProvenDuplicates) {
    approvalBlockers.push(
      "تم رصد تكرار مثبت مع محتوى سابق؛ لا يمكن الاعتماد ويجب تعديل السؤال بالمحرر.",
    );
  }
  if (hasIncompleteHistorical) {
    approvalBlockers.push(
      "التحقق التاريخي من عدم التكرار غير مكتمل؛ يلزم إعادة فحص المرشح بنجاح قبل الاعتماد.",
    );
  }
  if (hasFamilyMismatch) {
    approvalBlockers.push(
      "المرشح يتعارض مع العائلة المحددة له؛ يلزم تعديل محتوى المرشح ليتطابق مع العائلة قبل الاعتماد.",
    );
  }
  if (hasBlockingFindings && !hasProvenDuplicates) {
    approvalBlockers.push(
      "يحتوي المرشح على ملاحظات فحص آلي مانعة؛ يجب تعديله أولاً.",
    );
  }
  if (!assessmentCurrent) {
    approvalBlockers.push(
      assessmentStale
        ? "تم إبطال التقييم السابق بعد تعديل جوهري؛ يجب حفظ تقييم بشري جديد للنسخة الحالية."
        : "يجب حفظ التقييم البشري للنسخة الحالية قبل الاعتماد.",
    );
  } else if (factualState === "CONTRADICTED" && evidenceCount === 0) {
    approvalBlockers.push(
      "الحالة المتناقضة تتطلب إرفاق رابط دليل واحد على الأقل في التقييم البشري أو تعديل المرشح.",
    );
  }

  return {
    assessmentCurrent,
    assessmentStale,
    evidenceCount,
    requiresFactualOverride,
    allowedFactualOverrideCodes,
    canApprove:
      !published &&
      candidate.reviewStatus !== "approved" &&
      approvalBlockers.length === 0,
    canCreateDraft:
      !published &&
      candidate.reviewStatus === "approved" &&
      !candidate.targetResolutionError &&
      !hasBlockingFindings &&
      !hasIncompleteHistorical &&
      !hasFamilyMismatch,
    approvalBlockers,
  };
}

function EvaluationBlock({ label, value }: { label: string; value: unknown }) {
  return (
    <details className="rounded-lg border p-3">
      <summary className="cursor-pointer text-small font-semibold">
        {label}
      </summary>
      <pre className="mt-2 overflow-x-auto text-caption" dir="ltr">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}

function AutomatedAssessmentSummary({ candidate, hideQuality }: { candidate: ReviewCandidate; hideQuality: boolean }) {
  const fact = candidate.factVerification;
  const quality = candidate.qualityEvaluation;
  const claims = Array.isArray(fact?.claims) ? fact.claims : [];
  const supported = claims.filter((claim) =>
    claim && typeof claim === "object" && (claim as { state?: unknown }).state === "SUPPORTED",
  ).length;
  const stateLabels: Record<string, string> = {
    SUPPORTED: "مدعوم", UNSUPPORTED: "غير مدعوم", CONTRADICTED: "متناقض", UNRESOLVED: "غير محسوم",
  };
  const recommendationLabels: Record<string, string> = { PASS: "اجتاز", REVIEW: "يحتاج مراجعة", REJECT: "رفض" };
  const state = typeof fact?.state === "string" ? stateLabels[fact.state] ?? fact.state : "لم يتم التحقق آليًا — يتطلب حكمك البشري";
  const recommendation = typeof quality?.recommendation === "string" ? recommendationLabels[quality.recommendation] ?? quality.recommendation : "غير متاح";
  const scores = quality?.scores && typeof quality.scores === "object" && !Array.isArray(quality.scores)
    ? Object.entries(quality.scores).filter(([, value]) => typeof value === "number") : [];
  const scoreLabels: Record<string, string> = {
    mechanicNativeGameplay: "ملاءمة المكانيكا", nonTriviality: "عمق السؤال", unambiguity: "الوضوح",
    recognizabilityAndFairness: "الإنصاف", teamInteraction: "تفاعل الفريق", difficultyFit: "ملاءمة الصعوبة",
    answerLeakageSafety: "سلامة الإجابة", overallPlayability: "قابلية اللعب",
  };
  return <div data-testid="automated-assessment-summary" className="space-y-2 rounded-lg border p-3 text-small">
    <p className="font-semibold">ملخص التقييم الآلي</p>
    <p>التحقق من المعلومات: {state}{claims.length > 0 ? ` — ${supported} من ${claims.length} معلومات مدعومة` : ""}</p>
    <p className="text-caption text-muted-foreground">الحالة أعلاه نتيجة آلية مسجلة، ولا تثبت تحققًا مستقلاً؛ راجع المعلومات بحكمك البشري.</p>
    {claims.map((claim, index) => {
      if (!claim || typeof claim !== "object") return null;
      const item = claim as { claim?: unknown; evidence?: unknown };
      const evidence = Array.isArray(item.evidence) ? item.evidence : [];
      return <div key={index} className="space-y-1">
        {typeof item.claim === "string" && <p>{item.claim}</p>}
        {evidence.map((source, sourceIndex) => {
          if (!source || typeof source !== "object") return null;
          const entry = source as { url?: unknown; sourceName?: unknown };
          if (typeof entry.url !== "string" || !/^https?:\/\//i.test(entry.url)) return null;
          return <a key={sourceIndex} href={entry.url} target="_blank" rel="noopener noreferrer" className="block break-all underline">{typeof entry.sourceName === "string" ? entry.sourceName : entry.url}</a>;
        })}
      </div>;
    })}
    {!hideQuality && <p>توصية تقييم الجودة: {recommendation}</p>}
    {!hideQuality && scores.length > 0 && <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption">{scores.map(([key, value]) => <li key={key}>{scoreLabels[key] ?? key}: {String(value)}/5</li>)}</ul>}
    {candidate.reviewEligibility?.quickReview && !candidate.reviewEligibility.quickReview.eligible && <p className="text-muted-foreground">المراجعة التفصيلية مطلوبة: {candidate.reviewEligibility.quickReview.reasons.join(" ")}</p>}
  </div>;
}

export function toEditableContentItem(
  candidate: ReviewCandidate,
): ContentItem | null {
  const target = candidate.canonicalTarget;
  const draft = candidate.draft;
  if (!target || !draft?.prompt || !draft.answerPayload) return null;
  return {
    id: candidate.candidateId,
    worldId: target.worldId,
    scopeId: target.scopeId,
    prompt: draft.prompt,
    compatibleChallengeTypeIds: [target.challengeTypeId],
    answerPayload: draft.answerPayload,
    mechanicPayload: draft.mechanicPayload,
    media: draft.media,
    revealMedia: draft.revealMedia,
    isReusableAcrossSessions: draft.isReusableAcrossSessions ?? false,
    status: "draft",
    metadata: draft.metadata,
    readiness: { readiness: "limited", blockers: [], warnings: [] },
    compatibleFamilies: [],
    isSessionReuseExempt: false,
  };
}

/**
 * The overlapping question beside the decision: the reviewer sees what the
 * engine thinks this repeats, and «مو مكرر — اعتماد ونشر» says it does not.
 */
const OVERLAP_SOURCE_LABEL: Record<string, string> = {
  CANONICAL_READY: "سؤال منشور في اللعبة",
  CANONICAL_DRAFT: "مسودة سؤال",
  APPROVED_CANDIDATE: "مرشح معتمد",
  BATCH_CANDIDATE: "مرشح في نفس الدفعة",
};

function NotDuplicateEvidence({ steps }: { steps: NotDuplicateStep[] }) {
  return (
    <div
      className="rounded-xl border-2 border-brand-navy bg-brand-gold-tint p-3 text-small text-brand-navy"
      data-testid="not-duplicate-evidence"
    >
      <p className="font-bold">
        {steps.length === 1 ? "يشبه هذا السؤال:" : `يشبه ${steps.length} أسئلة:`}
      </p>
      <ul className="mt-2 space-y-2">
        {steps.map((step) => (
          <li key={step.fingerprint} className="rounded-lg border border-brand-navy bg-white p-2.5">
            <p className="text-caption font-semibold text-brand-slate">
              {OVERLAP_SOURCE_LABEL[step.reference.kind] ?? "سؤال موجود"}
            </p>
            <p className="font-semibold">{step.prompt}</p>
            {step.answer && <p className="mt-0.5 text-caption">الإجابة: {step.answer}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-caption">
        إذا كان سؤالك يسأل عن شي ثاني، اضغط «مو مكرر — اعتماد ونشر». وإذا كان نفسه، ارفضه.
      </p>
    </div>
  );
}

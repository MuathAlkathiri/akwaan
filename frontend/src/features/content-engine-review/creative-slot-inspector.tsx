"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  HelpCircle,
  Layers,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { ReviewCandidate } from "./types";

interface CreativeSlotInspectorProps {
  candidate: ReviewCandidate;
}

export function CreativeSlotInspector({ candidate }: CreativeSlotInspectorProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  const assignedSlot = candidate.authoring?.assignedSlot;
  const familyCompliance = candidate.authoring?.familyCompliance;
  const findings = candidate.findings ?? [];
  const reviewDecision = candidate.reviewDecision;

  // Case 1: Legacy V1 Candidate without assigned creative slot
  if (!assignedSlot) {
    return (
      <div
        data-testid="creative-slot-inspector"
        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-caption text-slate-700 shadow-sm transition-colors"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-slate-500 shrink-0" />
            <span className="font-semibold text-slate-800">
              العائلة الإبداعية وتوجيه التوليد
            </span>
            <span
              data-testid="creative-slot-legacy-badge"
              className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-caption font-medium text-slate-600"
            >
              مرشح V1 تقليدي (بدون تخصيص مسبق)
            </span>
          </div>
        </div>
        <p className="mt-1.5 text-slate-500 text-caption leading-prose">
          تم توليد هذا المرشح وفق بنية الإصدار السابق (V1) قبل اعتماد مخطط العائلات الإبداعية؛ لا توجد خانة توجيه مخصصة لهذا السؤال.
        </p>
      </div>
    );
  }

  // Determine compliance state
  const hasMismatchFinding = findings.some(
    (f) => f.code === "FAMILY_COMPLIANCE_MISMATCH",
  );
  // "No automatic rule for this family" also arrives as not-compliant with a
  // reason attached. It is not a mismatch — it is the ordinary state of most
  // families — and reading it as one put a red "approval blocked" box on
  // candidates the reviewer was free to approve.
  const isStructuralMismatch =
    hasMismatchFinding ||
    (familyCompliance &&
      !familyCompliance.isCompliant &&
      familyCompliance.verificationMethod !== "manual_review" &&
      familyCompliance.mismatchReason &&
      !familyCompliance.mismatchReason.includes("NO_ASSIGNED_FAMILY"));

  const hasUnverifiedFinding = findings.some(
    (f) => f.code === "FAMILY_COMPLIANCE_UNVERIFIED",
  );
  const isManuallyResolved = Boolean(
    reviewDecision?.familyComplianceResolution?.resolvedByReviewer ||
      familyCompliance?.resolvedByReviewerId,
  );
  const isUnverifiedPending = hasUnverifiedFinding && !isManuallyResolved;

  const isCompliant =
    !isStructuralMismatch &&
    !isUnverifiedPending &&
    (familyCompliance?.isCompliant ||
      familyCompliance?.verificationMethod === "rule_evaluated" ||
      !hasMismatchFinding);

  const getContainerStyles = () => {
    if (isStructuralMismatch) {
      return "border-brand-navy bg-brand-coral-tint";
    }
    if (isUnverifiedPending) {
      return "border-brand-gold bg-brand-gold-tint";
    }
    if (isManuallyResolved) {
      return "border-brand-navy bg-brand-mint-tint";
    }
    return "border-brand-navy bg-brand-mint-tint";
  };

  const getModeBadge = () => {
    if (assignedSlot.mode === "exploration") {
      return (
        <span
          data-testid="creative-slot-mode-badge"
          className="inline-flex items-center gap-1 rounded-full border border-brand-mist bg-brand-lavender px-2.5 py-0.5 text-caption font-semibold text-brand-plum"
        >
          <Compass className="size-3" />
          <span>استكشاف</span>
        </span>
      );
    }
    return (
      <span
        data-testid="creative-slot-mode-badge"
        className="inline-flex items-center gap-1 rounded-full border border-brand-mist bg-brand-lavender px-2.5 py-0.5 text-caption font-semibold text-brand-plum"
      >
        <Sparkles className="size-3" />
        <span>استغلال</span>
      </span>
    );
  };

  const getComplianceBadge = () => {
    if (isStructuralMismatch) {
      return (
        <span
          data-testid="creative-slot-compliance-badge"
          className="inline-flex items-center gap-1 rounded-full border border-brand-navy bg-brand-coral-tint px-2.5 py-0.5 text-caption font-bold text-brand-navy"
        >
          <ShieldAlert className="size-3" />
          <span>تعارض مع العائلة</span>
        </span>
      );
    }
    if (isManuallyResolved) {
      return (
        <span
          data-testid="creative-slot-compliance-badge"
          className="inline-flex items-center gap-1 rounded-full border border-brand-navy bg-brand-mint-tint px-2.5 py-0.5 text-caption font-bold text-brand-navy"
        >
          <CheckCircle2 className="size-3" />
          <span>معتمد بقرار بشري</span>
        </span>
      );
    }
    if (isUnverifiedPending) {
      return (
        <span
          data-testid="creative-slot-compliance-badge"
          className="inline-flex items-center gap-1 rounded-full border border-brand-gold bg-brand-gold-tint px-2.5 py-0.5 text-caption font-bold text-brand-bronze"
        >
          <AlertTriangle className="size-3" />
          <span>بانتظار التحقق البشري</span>
        </span>
      );
    }
    return (
      <span
        data-testid="creative-slot-compliance-badge"
        className="inline-flex items-center gap-1 rounded-full border border-brand-navy bg-brand-mint-tint px-2.5 py-0.5 text-caption font-semibold text-brand-navy"
      >
        <CheckCircle2 className="size-3" />
        <span>عائلة مطابقة</span>
      </span>
    );
  };

  return (
    <div
      data-testid="creative-slot-inspector"
      className={`rounded-xl border p-4 text-caption shadow-sm transition-colors ${getContainerStyles()}`}
    >
      {/* Top row: Slot title, slot index, mode chip, compliance badge */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="size-4 text-slate-700 shrink-0" />
          <span className="font-bold text-small text-foreground">
            العائلة الإبداعية وتوجيه التوليد
          </span>
          <span
            data-testid="creative-slot-number"
            className="rounded-md border border-slate-300 bg-white/90 px-2 py-0.5 font-mono text-caption font-bold text-slate-800 shadow-2xs"
          >
            الخانة #{assignedSlot.slotIndex + 1}
          </span>
          {getModeBadge()}
          {getComplianceBadge()}
        </div>

        <button
          type="button"
          onClick={() => setDetailsOpen((v) => !v)}
          className="inline-flex items-center gap-1 text-caption font-medium text-slate-600 hover:text-slate-900 transition self-end sm:self-auto"
        >
          <span>{detailsOpen ? "إخفاء التفاصيل" : "عرض تفاصيل الخانة"}</span>
          {detailsOpen ? (
            <ChevronUp className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </button>
      </div>

      {/* Primary Row: Assigned Family and Quick Cognitive Solve */}
      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-border/40 pt-3">
        <div>
          <span className="text-caption text-muted-foreground block">
            العائلة القانونية المخصصة:
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span
              data-testid="creative-slot-family-name"
              className="font-bold text-foreground text-small"
            >
              {assignedSlot.familyNameAr || assignedSlot.familyKey}
            </span>
            <span className="font-mono text-caption text-muted-foreground dir-ltr">
              ({assignedSlot.familyKey})
            </span>
          </div>
        </div>

        <div>
          <span className="text-caption text-muted-foreground block">
            المهمة الإدراكية المطلوبة:
          </span>
          <p
            data-testid="creative-slot-cognitive-task"
            className="font-medium text-foreground text-caption mt-0.5"
          >
            {assignedSlot.cognitiveTask || "غير محددة"}
          </p>
        </div>
      </div>

      {/* Compliance Status Alerts */}
      {isStructuralMismatch && (
        <div
          data-testid="creative-slot-mismatch-alert"
          className="mt-3 rounded-lg border border-brand-navy bg-brand-coral-tint p-3 text-brand-navy"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="size-4 text-brand-navy shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-caption text-brand-navy">
                تعارض مؤكد مع شروط العائلة:
              </p>
              <p className="text-caption text-brand-navy leading-prose">
                {familyCompliance?.mismatchReason ||
                  findings.find((f) => f.code === "FAMILY_COMPLIANCE_MISMATCH")
                    ?.message ||
                  "محتوى السؤال لا يتطابق مع متطلبات العائلة المخصصة."}
              </p>
              <p className="text-caption font-semibold text-brand-navy mt-1">
                ⛔ الاعتماد وإنشاء المسودة محظوران؛ يلزم تعديل محتوى السؤال ليتطابق مع العائلة قبل الاعتماد.
              </p>
            </div>
          </div>
        </div>
      )}

      {isUnverifiedPending && (
        <div
          data-testid="creative-slot-unverified-alert"
          className="mt-3 rounded-lg border border-brand-gold bg-brand-gold-tint p-3 text-brand-bronze"
        >
          <div className="flex items-start gap-2">
            <HelpCircle className="size-4 text-brand-bronze shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-caption text-brand-bronze">
                ما فيه فحص آلي لهذا النوع:
              </p>
              <p className="text-caption text-brand-bronze leading-prose">
                المحرك ما يقدر يتأكد لحاله إن السؤال من هذا النوع، فالحكم لك: لو شايفه يطابق النوع، اعتماده هو المراجعة.
              </p>
            </div>
          </div>
        </div>
      )}

      {isManuallyResolved && (
        <div
          data-testid="creative-slot-resolution-box"
          className="mt-3 rounded-lg border border-brand-navy bg-brand-mint-tint p-3 text-brand-navy"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="size-4 text-brand-navy shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-caption text-brand-navy">
                تم توثيق الامتثال بقرار بشري معتمد:
              </p>
              <p className="text-caption text-brand-navy leading-prose">
                شرح المراجع:{" "}
                <span className="font-medium text-brand-navy">
                  {reviewDecision?.familyComplianceResolution
                    ?.reviewerExplanation ||
                    reviewDecision?.explanation ||
                    "تم توثيق الامتثال والتوافق مع العائلة."}
                </span>
              </p>
              {reviewDecision?.familyComplianceResolution?.resolvedAt && (
                <p className="text-caption text-brand-navy">
                  تاريخ التوثيق:{" "}
                  {String(
                    reviewDecision.familyComplianceResolution.resolvedAt,
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {isCompliant && !isManuallyResolved && (
        <p className="mt-2 text-caption text-brand-navy font-medium">
          ✓ تم التحقق آليًا من تطابق السؤال مع قواعد العائلة القانونية المخصصة بنجاح.
        </p>
      )}

      {/* Expandable Technical Details */}
      {detailsOpen && (
        <div className="mt-3 border-t border-border/60 pt-3 space-y-2.5 text-caption">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <span className="text-muted-foreground">الزاوية الإبداعية:</span>
              <p
                data-testid="creative-slot-creative-angle"
                className="font-medium text-foreground mt-0.5"
              >
                {assignedSlot.creativeAngle || "—"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">ملاءمة المكانيكا:</span>
              <p
                data-testid="creative-slot-mechanic-fit"
                className="font-medium text-foreground mt-0.5"
              >
                {assignedSlot.mechanicFit || "—"}
              </p>
            </div>
          </div>

          <div>
            <span className="text-muted-foreground">سبب اختيار العائلة:</span>
            <p
              data-testid="creative-slot-selection-reason"
              className="font-medium text-foreground mt-0.5"
            >
              {assignedSlot.selectionReason || "—"}
            </p>
          </div>

          {assignedSlot.difficulty && (
            <div>
              <span className="text-muted-foreground">مستوى الصعوبة المخطط للخانة: </span>
              <span className="font-mono font-semibold text-foreground">
                {assignedSlot.difficulty}
              </span>
            </div>
          )}

          {familyCompliance && (
            <div className="rounded-md bg-white/70 p-2 border border-border/40 font-mono text-caption space-y-0.5">
              <div>طريقة التحقق: {familyCompliance.verificationMethod}</div>
              <div>حالة الامتثال: {familyCompliance.isCompliant ? "مطابق" : "غير مطابق"}</div>
              {familyCompliance.detectedFamilyKey && (
                <div>العائلة المكتشفة: {familyCompliance.detectedFamilyKey}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { ReactNode } from "react";
import { getMediaUrl } from "@/lib/api/media-url";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@/features/content-engine-review/api";
import {
  ContentEngineReviewWorkspace,
  QUALITY_SCORE_LABEL,
} from "@/features/content-engine-review/content-engine-review-workspace";
import type { ReviewCandidate, ScreenFinding } from "@/features/content-engine-review/types";

/**
 * Phase 1 review workspace: queue + detail layout, the selected candidate in
 * the URL, focus on selection, J/K and Previous/Next navigation, progress, the
 * consolidated status and the decision bar. Review actions are unchanged.
 */

const FP_A = `ovl1:${"a".repeat(64)}`;

function WithQueryClient({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const assessment = {
  factualState: "SUPPORTED" as const,
  factualExplanation: "موثق",
  evidence: [],
  quality: {
    correctness: 5,
    mechanicFit: 5,
    clarity: 5,
    multiplayerFit: 5,
    originality: 5,
    explanation: "جيد",
  },
  assessedRevision: 1,
  reviewerEmail: "reviewer@example.test",
  assessedAt: new Date().toISOString(),
};

const mockCandidate = (
  candidateId: string,
  prompt: string,
  overrides: Partial<ReviewCandidate> = {},
): ReviewCandidate => ({
  id: `id-${candidateId}`,
  candidateId,
  jobId: "job-100",
  status: "awaiting_review",
  reviewStatus: "pending",
  reviewRevision: 1,
  draft: {
    prompt: { ar: prompt },
    answerPayload: {
      mode: "multiple_choice",
      options: [
        { id: "a", label: { ar: "أ" } },
        { id: "b", label: { ar: "ب" } },
      ],
      correctOptionId: "a",
    },
  },
  authoring: { concept: "مفهوم" },
  factualClaims: ["ادعاء"],
  publishedContentItemId: null,
  findings: [],
  factVerification: { state: "SUPPORTED" },
  qualityEvaluation: null,
  compatibilityEvaluation: null,
  humanAssessment: assessment,
  reviewDecision: null,
  reviewEvents: [],
  canonicalTarget: {
    worldId: "w-1",
    worldKey: "football",
    scopeId: "s-1",
    scopeKey: "premier-league",
    challengeTypeId: "c-1",
    mechanicKey: "read-your-opponent",
  },
  job: {
    id: "job-100",
    mechanicKey: "read-your-opponent",
    worldKey: "football",
    scopeKey: "premier-league",
    status: "awaiting_review",
    specVersion: "generation-spec-v1",
  },
  ...overrides,
});

const QUEUE = [
  mockCandidate("cid-1", "السؤال الأول"),
  mockCandidate("cid-2", "السؤال الثاني"),
  mockCandidate("cid-3", "السؤال الثالث", { reviewStatus: "approved" }),
];

function renderWorkspace(candidates: ReviewCandidate[] = QUEUE) {
  vi.spyOn(api, "listCandidates").mockResolvedValue(candidates);
  const getCandidate = vi
    .spyOn(api, "getCandidate")
    .mockImplementation(
      async (id: string) => candidates.find((c) => c.candidateId === id) ?? candidates[0],
    );
  render(
    <WithQueryClient>
      <ContentEngineReviewWorkspace />
    </WithQueryClient>,
  );
  return { getCandidate };
}

const candidateParam = () =>
  new URLSearchParams(window.location.search).get("candidate");
const heading = () => screen.getByRole("heading", { level: 2, name: /السؤال/ });
const pressKey = (code: string, target: Element = document.body, init = {}) =>
  fireEvent.keyDown(target, { code, key: code.replace("Key", "").toLowerCase(), ...init });

async function openReview() {
  fireEvent.click(await screen.findByTestId("surface-tab-review"));
  await screen.findByTestId("candidate-row-cid-1");
}

describe("Content Engine Review — Phase 1 workspace layout", () => {
  it("shows the Marhala risk band and its authoring justification", async () => {
    const candidate = mockCandidate("cid-1", "من بطل قصة سان أندرياس؟", {
      draft: {
        prompt: { ar: "من بطل قصة سان أندرياس؟" },
        answerPayload: { mode: "match", acceptedAnswers: ["سي جي"] },
        mechanicPayload: { marhalaDifficulty: "hard" },
      },
      authoring: {
        concept: "بطل اللعبة",
        difficultyJustification: "يتطلب معرفة تفاصيل القصة.",
      },
    });
    renderWorkspace([candidate]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    expect(await screen.findByTestId("candidate-marhala-difficulty")).toHaveTextContent(
      "صعب",
    );
    expect(screen.getByTestId("candidate-marhala-difficulty")).toHaveTextContent(
      "يتطلب معرفة تفاصيل القصة.",
    );
  });

  it("with one click also approves the image and acknowledges its rights, in order, before approving", async () => {
    const candidate = mockCandidate("cid-1", "من هذا اللاعب؟", {
      humanAssessment: null, factVerification: null, mediaReviewRevision: 4,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: false, reasons: ["الوسائط أو حقوقها غير جاهزة."], eligibleWithMediaSteps: true, mediaSteps: [{ slotKey: "item-image", review: true, acknowledgeRights: true }] } },
    });
    renderWorkspace([candidate]);
    const order: string[] = [];
    const review = vi.spyOn(api, "reviewCandidateMedia").mockImplementation(async () => { order.push("review"); return { ...candidate, mediaReviewRevision: 5 }; });
    const acknowledge = vi.spyOn(api, "acknowledgeCandidateMediaRights").mockImplementation(async () => { order.push("acknowledge"); return { ...candidate, mediaReviewRevision: 6 }; });
    const approve = vi.spyOn(api, "approveCandidate").mockImplementation(async () => { order.push("approve"); return { ...candidate, reviewStatus: "approved", reviewRevision: 2 }; });
    vi.spyOn(api, "createCanonicalDraft").mockResolvedValue({ contentItemId: "draft-1", status: "draft", alreadyCreated: false });
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const button = await screen.findByTestId("button-quick-approve-candidate");
    expect(screen.getByTestId("quick-approve-media-note")).toHaveTextContent("وتسجّل إقرارك باستخدام الصورة");
    fireEvent.click(button);
    await waitFor(() => expect(approve).toHaveBeenCalled());
    expect(order).toEqual(["review", "acknowledge", "approve"]);
    expect(review).toHaveBeenCalledWith("cid-1", "item-image", { expectedMediaReviewRevision: 4, status: "approved" });
    expect(acknowledge).toHaveBeenCalledWith("cid-1", "item-image", { expectedMediaReviewRevision: 5, note: expect.stringContaining("اعتماد سريع") });
    expect(approve).toHaveBeenCalledWith("cid-1", { expectedRevision: 1, assessmentBasis: "HUMAN_DIRECT_REVIEW", readyPublicationAuthorized: true });
  });

  it("shows what the search found beside the accept button", async () => {
    renderWorkspace([
      mockCandidate("cid-1", "سؤال", {
        humanAssessment: null,
        searchContradiction: {
          sources: [{ name: "ESPN", url: "https://espn.test/a", excerpt: "in the 52nd minute" }],
        },
        reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [] } },
      }),
    ]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("button-quick-approve-candidate");
    expect(
      within(screen.getByTestId("decision-bar")).getByRole("region", {
        name: "البحث لقى كلام يخالف الجواب",
      }),
    ).toHaveTextContent("in the 52nd minute");
  });

  it("«مو مكرر» shows the overlapping question and approves with exactly the offered fingerprints", async () => {
    const step = {
      fingerprint: FP_A,
      code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT" as const,
      reasonCode: null,
      reference: { kind: "CANONICAL_READY" as const, id: "item-9" },
      prompt: "مين أول لاعب سجّل في النهائي؟",
      answer: "زيدان",
    };
    const candidate = mockCandidate("cid-1", "مين سجّل هدف الفوز في النهائي؟", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: false, reasons: ["يشبه سؤالاً موجوداً."], eligibleWithMediaSteps: false, mediaSteps: [], eligibleWithNotDuplicate: true, notDuplicateSteps: [step] } },
    });
    renderWorkspace([candidate]);
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue({ ...candidate, reviewStatus: "approved", reviewRevision: 2 });
    vi.spyOn(api, "createCanonicalDraft").mockResolvedValue({ contentItemId: "draft-1", status: "draft", alreadyCreated: false });
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const button = await screen.findByTestId("button-quick-approve-candidate");
    expect(button).toHaveTextContent("مو مكرر — اعتماد ونشر");
    const evidence = screen.getByTestId("not-duplicate-evidence");
    expect(evidence).toHaveTextContent("مين أول لاعب سجّل في النهائي؟");
    expect(evidence).toHaveTextContent("زيدان");
    expect(evidence).toHaveTextContent("سؤال منشور في اللعبة");
    expect(screen.queryByTestId("quick-approve-unavailable")).toBeNull();
    fireEvent.click(button);
    await waitFor(() => expect(approve).toHaveBeenCalled());
    expect(approve).toHaveBeenCalledWith("cid-1", {
      expectedRevision: 1,
      assessmentBasis: "HUMAN_DIRECT_REVIEW",
      readyPublicationAuthorized: true,
      overlapAcknowledgments: [{ fingerprint: FP_A }],
    });
  });

  it("offers no «مو مكرر» when the overlap is not the only blocker", async () => {
    const candidate = mockCandidate("cid-1", "سؤال", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: false, reasons: ["التحقق ناقص."], eligibleWithNotDuplicate: false, notDuplicateSteps: [] } },
    });
    renderWorkspace([candidate]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("quick-approve-unavailable");
    expect(screen.queryByTestId("not-duplicate-evidence")).toBeNull();
    expect(screen.queryByTestId("button-quick-approve-candidate")).toBeNull();
  });

  it("does not approve the question when a media step fails", async () => {
    const candidate = mockCandidate("cid-1", "من هذا اللاعب؟", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: false, reasons: [], eligibleWithMediaSteps: true, mediaSteps: [{ slotKey: "item-image", review: true, acknowledgeRights: false }] } },
    });
    renderWorkspace([candidate]);
    vi.spyOn(api, "reviewCandidateMedia").mockRejectedValue(Object.assign(new Error("conflict"), { response: { status: 409, data: { code: "MEDIA_REVISION_CONFLICT", message: "conflict" } } }));
    const approve = vi.spyOn(api, "approveCandidate");
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    await waitFor(() => expect(api.reviewCandidateMedia).toHaveBeenCalled());
    expect(approve).not.toHaveBeenCalled();
  });

  it("approves and publishes an eligible human review with one click", async () => {
    const candidate = mockCandidate("cid-1", "السؤال الأول", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [] } },
    });
    renderWorkspace([candidate]);
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue({ ...candidate, reviewStatus: "approved", reviewRevision: 2 });
    const linked = { ...candidate, reviewStatus: "approved" as const, reviewRevision: 3, publishedContentItemId: "draft-1", reviewDecision: { readyPublicationAuthorized: true } };
    const draft = vi.spyOn(api, "createCanonicalDraft").mockImplementation(async () => { vi.mocked(api.getCandidate).mockResolvedValue(linked); return { contentItemId: "draft-1", status: "draft", alreadyCreated: false }; });
    const publish = vi.spyOn(api, "publishCandidateReady").mockResolvedValue({ id: "draft-1", status: "ready", readiness: { readiness: "ready", blockers: [], warnings: [] } } as never);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const button = await screen.findByTestId("button-quick-approve-candidate");
    expect(screen.queryByLabelText("factual state")).toBeNull();
    expect(screen.getByTestId("automated-assessment-summary")).toHaveTextContent("يتطلب حكمك البشري");
    fireEvent.click(button);
    await waitFor(() => expect(draft).toHaveBeenCalledWith("cid-1", 2, {}));
    await waitFor(() => expect(publish).toHaveBeenCalledWith("cid-1", 3, {}));
    expect(approve).toHaveBeenCalledWith("cid-1", { expectedRevision: 1, assessmentBasis: "HUMAN_DIRECT_REVIEW", readyPublicationAuthorized: true });
    expect(api.assessCandidate).not.toHaveBeenCalled();
  });

  it("keeps approval and exposes draft retry after a known creation failure", async () => {
    const eligibility = { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [] } };
    const pending = mockCandidate("cid-1", "السؤال الأول", { humanAssessment: null, factVerification: null, reviewEligibility: eligibility });
    const approved = { ...pending, reviewStatus: "approved" as const, reviewRevision: 2, reviewEligibility: { ...eligibility, canCreateDraft: true, quickReview: { eligible: false, reasons: [] } } };
    let current = pending;
    renderWorkspace([pending]);
    vi.mocked(api.getCandidate).mockImplementation(async () => current);
    vi.spyOn(api, "approveCandidate").mockImplementation(async () => { current = approved; return approved; });
    const draft = vi.spyOn(api, "createCanonicalDraft").mockRejectedValueOnce({ response: { status: 400 } }).mockResolvedValueOnce({ contentItemId: "draft-1", status: "draft", alreadyCreated: false });
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    await waitFor(() => expect(screen.getByText("إعادة محاولة إنشاء المسودة")).toBeEnabled());
    fireEvent.click(screen.getByText("إعادة محاولة إنشاء المسودة"));
    await waitFor(() => expect(draft).toHaveBeenCalledTimes(2));
  });

  it("locks an unknown approval outcome until the candidate is reconciled", async () => {
    const candidate = mockCandidate("cid-1", "السؤال الأول", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [] } },
    });
    renderWorkspace([candidate]);
    vi.spyOn(api, "approveCandidate").mockRejectedValue(new Error("network timeout"));
    const draft = vi.spyOn(api, "createCanonicalDraft");
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    await screen.findByTestId("approval-outcome-unknown");
    expect(draft).not.toHaveBeenCalled();
    expect(screen.getByTestId("button-quick-approve-candidate")).toBeDisabled();
    expect(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" })).toBeEnabled();
  });

  it("requires reconciliation after an unknown draft outcome", async () => {
    const candidate = mockCandidate("cid-1", "السؤال الأول", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [] } },
    });
    renderWorkspace([candidate]);
    vi.spyOn(api, "approveCandidate").mockResolvedValue({ ...candidate, reviewStatus: "approved", reviewRevision: 2 });
    const draft = vi.spyOn(api, "createCanonicalDraft").mockRejectedValue(new Error("timeout"));
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    await screen.findByTestId("approval-outcome-unknown");
    expect(draft).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" })).toBeEnabled();
  });

  it("summarizes actual automated evidence and leaves missing quality scores absent", async () => {
    const candidate = mockCandidate("cid-1", "السؤال الأول", {
      factVerification: { state: "UNSUPPORTED", claims: [{ claim: "ادعاء", state: "UNSUPPORTED", evidence: [{ url: "https://example.test/source", sourceName: "مصدر" }] }] },
      qualityEvaluation: null,
    });
    renderWorkspace([candidate]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const summary = await screen.findByTestId("automated-assessment-summary");
    expect(summary).toHaveTextContent("غير مدعوم");
    expect(summary).toHaveTextContent("0 من 1");
    expect(within(summary).getByRole("link", { name: "مصدر" })).toHaveAttribute("href", "https://example.test/source");
    expect(summary).toHaveTextContent("توصية تقييم الجودة: غير متاح");
    expect(summary).not.toHaveTextContent("/5");
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(api, "assessCandidate").mockImplementation(async (id) => ({ ...QUEUE.find((c) => c.candidateId === id)!, reviewRevision: 2 }));
    window.sessionStorage?.clear();
    window.history.replaceState(null, "", "/admin/content-engine");
    vi.spyOn(api, "getOverlapContentItem").mockRejectedValue(new Error("unavailable"));
    vi.spyOn(api, "getSpending").mockResolvedValue({
      jobId: "job-100",
      spentMicros: 0,
      spentSar: 0,
      reservedMicros: 0,
      reservedSar: 0,
      stages: [],
    });
    vi.spyOn(api, "getAuthoringOptions").mockResolvedValue({
      specVersion: 1,
      limits: { minTargetCount: 1, maxTargetCount: 10, maxBatchGuidanceLength: 1000 },
      engine: {
        engineEnabled: true,
        provider: "fake",
        generationModel: "fake-gen",
        qualityModel: "fake-judge",
        providerConfigured: true,
        generationModelConfigured: true,
        qualityModelConfigured: true,
        liveProviderEnabled: false,
        providerReady: true,
        pricingConfigured: true,
        submissionReady: true,
        blockedCode: null,
        blockedReason: null,
      },
      worlds: [],
      scopes: [],
      mechanics: [],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lays out the queue and the detail as separate regions, with an empty detail prompt", async () => {
    renderWorkspace();
    await openReview();
    const layout = screen.getByTestId("review-workspace-layout");
    expect(within(layout).getByRole("complementary", { name: "قائمة المرشحين" })).toBeInTheDocument();
    expect(screen.getByTestId("candidate-detail-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("decision-bar")).toBeNull();
  });

  it("selecting a candidate puts it in the URL, marks the row current and focuses its heading", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-2"));

    expect(candidateParam()).toBe("cid-2");
    expect(screen.getByTestId("candidate-row-cid-2")).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("candidate-row-cid-1")).not.toHaveAttribute("aria-current");
    await waitFor(() => expect(document.activeElement).toBe(heading()));
    expect(heading()).toHaveTextContent("السؤال الثاني");
    await screen.findByTestId("decision-bar");
    expect(screen.getByTestId("candidate-detail-header")).toHaveTextContent("السؤال الثاني");
    expect(screen.getByTestId("candidate-answer-presentation")).not.toHaveTextContent("السؤال الثاني");
  });

  it("restores the selection from a direct link without stealing focus", async () => {
    window.history.replaceState(null, "", "/admin/content-engine?candidate=cid-2");
    const { getCandidate } = renderWorkspace();

    // A candidate link opens the review surface even without `surface=review`.
    await screen.findByTestId("candidate-row-cid-2");
    await waitFor(() => expect(getCandidate).toHaveBeenCalledWith("cid-2"));
    expect(await screen.findByTestId("decision-bar")).toBeInTheDocument();
    expect(heading()).toHaveTextContent("السؤال الثاني");
    expect(screen.getByTestId("candidate-row-cid-2")).toHaveAttribute("aria-current", "true");
    expect(document.activeElement).toBe(document.body);
    expect(new URLSearchParams(window.location.search).get("surface")).toBe("review");
  });

  it("walks Back and Forward through the candidates that were opened", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(screen.getByTestId("candidate-row-cid-2"));
    expect(candidateParam()).toBe("cid-2");

    window.history.back();
    await waitFor(() => expect(candidateParam()).toBe("cid-1"));
    await waitFor(() =>
      expect(screen.getByTestId("candidate-row-cid-1")).toHaveAttribute("aria-current", "true"),
    );
    expect(heading()).toHaveTextContent("السؤال الأول");

    window.history.forward();
    await waitFor(() =>
      expect(screen.getByTestId("candidate-row-cid-2")).toHaveAttribute("aria-current", "true"),
    );
  });

  it("navigates with Previous/Next and shows the position", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));

    expect(screen.getByTestId("candidate-position")).toHaveTextContent("المرشح 1 من 3");
    expect(screen.getByTestId("button-previous-candidate")).toBeDisabled();

    fireEvent.click(screen.getByTestId("button-next-candidate"));
    expect(candidateParam()).toBe("cid-2");
    expect(screen.getByTestId("candidate-position")).toHaveTextContent("المرشح 2 من 3");

    fireEvent.click(screen.getByTestId("button-next-candidate"));
    expect(screen.getByTestId("candidate-position")).toHaveTextContent("المرشح 3 من 3");
    expect(screen.getByTestId("button-next-candidate")).toBeDisabled();

    fireEvent.click(screen.getByTestId("button-previous-candidate"));
    expect(candidateParam()).toBe("cid-2");
    await waitFor(() => expect(document.activeElement).toBe(heading()));
  });

  it("moves with J and K, and J opens the first candidate when none is selected", async () => {
    renderWorkspace();
    await openReview();

    pressKey("KeyJ");
    expect(candidateParam()).toBe("cid-1");
    pressKey("KeyJ");
    expect(candidateParam()).toBe("cid-2");
    pressKey("KeyK");
    expect(candidateParam()).toBe("cid-1");
    // Already at the start: K does nothing.
    pressKey("KeyK");
    expect(candidateParam()).toBe("cid-1");
  });

  it("ignores J/K while typing, operating a control, with modifiers, or on key repeat", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");

    pressKey("KeyJ", screen.getByPlaceholderText(/تفسير القرار/));
    pressKey("KeyJ", screen.getByTestId("button-reject-candidate"));
    pressKey("KeyJ", screen.getByTestId("button-next-candidate"));
    pressKey("KeyJ", document.body, { ctrlKey: true });
    pressKey("KeyJ", document.body, { metaKey: true });
    pressKey("KeyJ", document.body, { repeat: true });
    expect(candidateParam()).toBe("cid-1");

    pressKey("KeyJ");
    expect(candidateParam()).toBe("cid-2");
  });

  it("shows review progress for the current queue", async () => {
    renderWorkspace();
    await openReview();
    const progress = screen.getByTestId("review-progress");
    expect(progress).toHaveTextContent("تم البتّ في 1 من 3");
    expect(progress).toHaveTextContent("2 بانتظار القرار");
    const bar = within(progress).getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
  });

  it("shows one status per candidate in the queue and in the detail heading", async () => {
    renderWorkspace();
    await openReview();
    expect(screen.getByTestId("candidate-status-badge-cid-1")).toHaveTextContent("بانتظار المراجعة");
    expect(screen.getByTestId("candidate-status-badge-cid-3")).toHaveTextContent("معتمد");
    expect(screen.queryByTestId("candidate-pipeline-badge-cid-1")).toBeNull();
    expect(screen.queryByTestId("candidate-review-badge-cid-1")).toBeNull();

    fireEvent.click(screen.getByTestId("candidate-row-cid-3"));
    expect(await screen.findByTestId("candidate-detail-status")).toHaveTextContent("معتمد");
  });

  it("keeps every decision control in the decision bar and says what approval is waiting for", async () => {
    renderWorkspace([
      mockCandidate("cid-1", "السؤال الأول", {
        findings: [
          {
            code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT",
            severity: "warning",
            message: "Potential overlap with CANONICAL_READY item item-a: same",
            fingerprint: FP_A,
            evidence: {
              candidateContentHash: "c".repeat(64),
              reasonCode: "SAME_TARGET_DIFFERENT_TASK",
              reference: { kind: "CANONICAL_READY", id: "item-a", contentHash: "r".repeat(64) },
            },
          } satisfies ScreenFinding,
        ],
      }),
    ]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const bar = await screen.findByTestId("decision-bar");

    for (const id of [
      "button-approve-candidate",
      "button-reject-candidate",
      "button-create-canonical-draft",
    ]) {
      expect(within(bar).getByTestId(id)).toBeInTheDocument();
      expect(screen.getAllByTestId(id)).toHaveLength(1);
    }
    expect(within(bar).queryByLabelText("أسباب الرفض")).not.toBeInTheDocument();

    const summary = within(bar).getByTestId("decision-bar-summary");
    expect(summary).toHaveTextContent("قبل الاعتماد (2)");
    expect(within(bar).getByTestId("button-approve-candidate")).toBeDisabled();

    // "Show all requirements" moves focus to the full requirements panel.
    fireEvent.click(within(bar).getByTestId("button-show-decision-requirements"));
    expect(document.activeElement).toBe(screen.getByTestId("approval-eligibility-panel"));

    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), {
      target: { value: "راجعت التقاطع" },
    });
    expect(summary).toHaveTextContent("قبل الاعتماد (1)");
    fireEvent.click(screen.getByTestId("overlap-ack-checkbox-item-a"));
    expect(summary).toHaveTextContent("جاهز للاعتماد.");
    expect(within(bar).getByTestId("button-approve-candidate")).toBeEnabled();
  });

  it("approves from the decision bar with exactly the same payload as before", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(QUEUE[0]);

    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), {
      target: { value: "سؤال سليم" },
    });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));

    await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
    expect(approve.mock.calls[0]).toEqual([
      "cid-1",
      { expectedRevision: 2, explanation: "سؤال سليم", readyPublicationAuthorized: true },
    ]);
  });

  it("states the settled outcome instead of requirements for a decided candidate", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-3"));
    const bar = await screen.findByTestId("decision-bar");
    expect(within(bar).getByTestId("decision-bar-summary")).toHaveTextContent("اعتُمد هذا المرشح");
  });

  describe("safety: candidate-scoped state never crosses selections", () => {
    const explanation = () =>
      screen.getByPlaceholderText(/تفسير القرار/) as HTMLTextAreaElement;
    const conflict = (code: string, details: Record<string, unknown> = {}) => ({
      response: { status: 409, data: { code, message: "conflict", details } },
    });

    it("starts every candidate with an empty decision note and the unselected rejection reason", async () => {
      renderWorkspace();
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      await screen.findByTestId("decision-bar");
      fireEvent.change(explanation(), { target: { value: "ملاحظة عن الأول" } });
      fireEvent.click(screen.getByTestId("button-reject-candidate"));
      fireEvent.click(screen.getByRole("button", { name: "سبب آخر" }));

      pressKey("KeyJ");
      await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
      await screen.findByTestId("decision-bar");
      expect(explanation().value).toBe("");
      expect(screen.queryByLabelText("أسباب الرفض")).toBeNull();
    });

    it("approves the candidate on screen with its own note after navigating", async () => {
      renderWorkspace();
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      await screen.findByTestId("decision-bar");
      fireEvent.change(explanation(), { target: { value: "ملاحظة عن الأول" } });
      pressKey("KeyJ");
      await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
      await screen.findByTestId("decision-bar");

      const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(QUEUE[1]);
      expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
      fireEvent.change(explanation(), { target: { value: "ملاحظة عن الثاني" } });
      fireEvent.click(screen.getByTestId("button-approve-candidate"));
      await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
      expect(approve.mock.calls[0]).toEqual([
        "cid-2",
        { expectedRevision: 2, explanation: "ملاحظة عن الثاني", readyPublicationAuthorized: true },
      ]);
    });

    it("keeps a late failure for the previous candidate off the newly selected one", async () => {
      renderWorkspace();
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      await screen.findByTestId("decision-bar");
      let fail!: (reason: unknown) => void;
      vi.spyOn(api, "approveCandidate").mockImplementation(
        () => new Promise((_resolve, reject) => (fail = reject)),
      );
      fireEvent.change(explanation(), { target: { value: "سليم" } });
      fireEvent.click(screen.getByTestId("button-approve-candidate"));

      await waitFor(() => expect(fail).toBeTypeOf("function"));
      // The reviewer moves on before the server answers.
      pressKey("KeyJ");
      await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
      await screen.findByTestId("decision-bar");

      fail(conflict("REVISION_CONFLICT"));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByTestId("revision-conflict-banner")).toBeNull();
      expect(screen.queryByTestId("review-action-error")).toBeNull();
    });

    it("never attaches another candidate's refreshed overlap evidence", async () => {
      const withOverlap = (id: string, prompt: string, fpChar: string) =>
        mockCandidate(id, prompt, {
          findings: [
            {
              code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT",
              severity: "warning",
              message: `Potential overlap with CANONICAL_READY item ref-${id}: same`,
              fingerprint: `ovl1:${fpChar.repeat(64)}`,
              evidence: {
                candidateContentHash: "c".repeat(64),
                reasonCode: "SAME_TARGET_DIFFERENT_TASK",
                reference: { kind: "CANONICAL_READY", id: `ref-${id}`, contentHash: "r".repeat(64) },
              },
            },
          ],
        });
      renderWorkspace([
        withOverlap("cid-1", "السؤال الأول", "a"),
        withOverlap("cid-2", "السؤال الثاني", "b"),
      ]);
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      await screen.findByTestId("decision-bar");
      let fail!: (reason: unknown) => void;
      vi.spyOn(api, "approveCandidate").mockImplementation(
        () => new Promise((_resolve, reject) => (fail = reject)),
      );
      fireEvent.change(explanation(), { target: { value: "سليم" } });
      fireEvent.click(screen.getByTestId("overlap-ack-checkbox-ref-cid-1"));
      fireEvent.click(screen.getByTestId("button-approve-candidate"));
      await waitFor(() => expect(fail).toBeTypeOf("function"));

      pressKey("KeyJ");
      await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
      await screen.findByTestId("overlap-requirement-ref-cid-2");

      fail(
        conflict("OVERLAP_ACKNOWLEDGMENT_REQUIRED", {
          overlaps: [
            {
              fingerprint: `ovl1:${"e".repeat(64)}`,
              code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT",
              reference: { kind: "CANONICAL_READY", id: "ref-from-cid-1" },
            },
          ],
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
      // cid-2 still shows its own evidence only, with nothing refreshed onto it.
      expect(screen.queryByTestId("overlap-requirement-ref-from-cid-1")).toBeNull();
      expect(screen.getByTestId("overlap-requirement-ref-cid-2")).toBeInTheDocument();
      expect(screen.queryByTestId("overlap-evidence-refreshed")).toBeNull();
      expect(screen.queryByTestId("review-action-error")).toBeNull();
    });

    it("never lets a slow response for a previous candidate replace the current one", async () => {
      vi.spyOn(api, "listCandidates").mockResolvedValue(QUEUE);
      let releaseFirst!: () => void;
      vi.spyOn(api, "getCandidate").mockImplementation((id: string) => {
        const found = QUEUE.find((c) => c.candidateId === id)!;
        if (id !== "cid-1") return Promise.resolve(found);
        return new Promise((resolve) => (releaseFirst = () => resolve(found)));
      });
      render(
        <WithQueryClient>
          <ContentEngineReviewWorkspace />
        </WithQueryClient>,
      );
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1")); // slow
      fireEvent.click(screen.getByTestId("candidate-row-cid-2")); // fast
      await screen.findByTestId("decision-bar");
      releaseFirst();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(candidateParam()).toBe("cid-2");
      expect(heading()).toHaveTextContent("السؤال الثاني");
      const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(QUEUE[1]);
      fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), {
        target: { value: "سليم" },
      });
      fireEvent.click(screen.getByTestId("button-approve-candidate"));
      await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
      expect(approve.mock.calls[0][0]).toBe("cid-2");
    });

    it("handles a linked candidate that does not exist", async () => {
      window.history.replaceState(null, "", "/admin/content-engine?candidate=does-not-exist");
      vi.spyOn(api, "listCandidates").mockResolvedValue(QUEUE);
      vi.spyOn(api, "getCandidate").mockImplementation(async (id: string) => {
        const found = QUEUE.find((c) => c.candidateId === id);
        if (!found) throw Object.assign(new Error("Not found"), { response: { status: 404 } });
        return found;
      });
      render(
        <WithQueryClient>
          <ContentEngineReviewWorkspace />
        </WithQueryClient>,
      );
      expect(await screen.findByTestId("candidate-detail-error")).toBeInTheDocument();
      expect(screen.queryByTestId("decision-bar")).toBeNull();
      expect(screen.getByTestId("candidate-position")).toHaveTextContent("خارج القائمة الحالية");

      // The queue still works: J opens its first candidate.
      await screen.findByTestId("candidate-row-cid-1");
      pressKey("KeyJ");
      expect(candidateParam()).toBe("cid-1");
      expect(await screen.findByTestId("decision-bar")).toBeInTheDocument();
    });

    it("shows a linked candidate that the current filter excludes, outside the queue", async () => {
      const hidden = mockCandidate("cid-hidden", "سؤال خارج التصفية");
      window.history.replaceState(null, "", "/admin/content-engine?candidate=cid-hidden");
      vi.spyOn(api, "listCandidates").mockResolvedValue(QUEUE);
      vi.spyOn(api, "getCandidate").mockImplementation(
        async (id: string) => [...QUEUE, hidden].find((c) => c.candidateId === id)!,
      );
      render(
        <WithQueryClient>
          <ContentEngineReviewWorkspace />
        </WithQueryClient>,
      );
      await screen.findByTestId("decision-bar");
      expect(
        screen.getByRole("heading", { level: 2, name: "سؤال خارج التصفية" }),
      ).toBeInTheDocument();
      expect(screen.getByTestId("candidate-position")).toHaveTextContent("خارج القائمة الحالية");
      expect(screen.getByTestId("button-previous-candidate")).toBeDisabled();
      fireEvent.click(screen.getByTestId("button-next-candidate"));
      expect(candidateParam()).toBe("cid-1");
    });

    it("closes the candidate editor when Back changes the selection", async () => {
      renderWorkspace();
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      fireEvent.click(screen.getByTestId("candidate-row-cid-2"));
      await screen.findByTestId("decision-bar");
      fireEvent.click(await screen.findByTestId("button-open-candidate-editor"));
      expect(await screen.findByRole("dialog")).toBeInTheDocument();

      window.history.back();
      await waitFor(() => expect(candidateParam()).toBe("cid-1"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  });

  it("writes a مين أقرب answer as the game will: the plural, and a line's answer in words", async () => {
    renderWorkspace([
      mockCandidate("cid-1", "كم دولة آخر اسمها «ستان»؟", {
        draft: {
          prompt: { ar: "كم دولة آخر اسمها «ستان»؟" },
          answerPayload: { mode: "closest", correctValue: 7 },
          mechanicPayload: { closestSlider: { mode: "numeric-range", min: 0, max: 40, step: 1, unit: "دولة", unitPlural: "دول" } },
        } as never,
      }),
      mockCandidate("cid-2", "وين تجي كوريا الجنوبية بالمساحة؟", {
        draft: {
          prompt: { ar: "وين تجي كوريا الجنوبية بالمساحة؟" },
          answerPayload: { mode: "closest", correctValue: 28 },
          mechanicPayload: { closestSlider: { mode: "between-anchors", min: 0, max: 100, step: 1, leftAnchor: "الكويت", rightAnchor: "عُمان", answerLabel: "عُمان قد كوريا الجنوبية 3 مرات" } },
        } as never,
      }),
    ]);
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    expect(await screen.findByTestId("closest-answer-summary")).toHaveTextContent(/7 دول(?!ة)/);
    fireEvent.click(screen.getByTestId("candidate-row-cid-2"));
    await waitFor(() =>
      expect(screen.getByTestId("closest-answer-summary")).toHaveTextContent("عُمان قد كوريا الجنوبية 3 مرات"),
    );
  });

  it("shows a مين أقرب question's own picture, and nothing when it has none", async () => {
    const closestDraft = (media?: unknown) => ({
      prompt: { ar: "كم نسبة شحن هذا الجوال؟" },
      answerPayload: { mode: "closest", correctValue: 27 },
      mechanicPayload: { closestSlider: { mode: "between-anchors", min: 0, max: 100, step: 1, leftAnchor: "فاضية", rightAnchor: "مليانة" } },
      ...(media ? { media } : {}),
    });
    renderWorkspace([
      mockCandidate("cid-1", "كم نسبة شحن هذا الجوال؟", { draft: closestDraft({ type: "image", assets: [{ url: "https://cdn.example/engine-battery.png" }] }) as never }),
      mockCandidate("cid-2", "كم مرة ينكتب الرقم 7؟", { draft: closestDraft() as never }),
    ]);
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const figure = await screen.findByTestId("closest-draft-picture");
    expect(figure.querySelector("img")?.getAttribute("src")).toBe("https://cdn.example/engine-battery.png");
    fireEvent.click(screen.getByTestId("candidate-row-cid-2"));
    await waitFor(() => {
      expect(screen.getByTestId("closest-answer-summary")).toBeTruthy();
      expect(screen.queryByTestId("closest-draft-picture")).toBeNull();
    });
  });

  it("loads a stored picture from the backend, where relative upload paths live", async () => {
    renderWorkspace([
      mockCandidate("cid-1", "كم نسبة شحن هذا الجوال؟", {
        draft: {
          prompt: { ar: "كم نسبة شحن هذا الجوال؟" },
          answerPayload: { mode: "closest", correctValue: 71 },
          mechanicPayload: { closestSlider: { mode: "between-anchors", min: 0, max: 100, step: 1, leftAnchor: "فاضية", rightAnchor: "مليانة" } },
          media: { type: "image", assets: [{ url: "/uploads/world-content/content-items/engine-abc.png" }] },
        } as never,
      }),
    ]);
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const src = (await screen.findByTestId("closest-draft-picture")).querySelector("img")?.getAttribute("src") ?? "";
    expect(src).toMatch(/^https?:\/\/[^/]+\/uploads\/world-content\/content-items\/engine-abc\.png$/);
    expect(src).toBe(getMediaUrl("/uploads/world-content/content-items/engine-abc.png"));
  });

  it("shows the drawn picture of a typed or chosen item that no media contract governs", async () => {
    const picture = { type: "image", assets: [{ url: "https://cdn.example/engine-letters.png" }] };
    renderWorkspace([
      mockCandidate("cid-1", "خذ آخر حرف من اسم كل رسمة، بالترتيب من اليمين. وش الكلمة؟", {
        draft: { prompt: { ar: "خذ آخر حرف" }, answerPayload: { mode: "match", acceptedAnswers: ["ذهب"] }, media: picture } as never,
      }),
      mockCandidate("cid-2", "وش عكس الكرم؟", {
        draft: { prompt: { ar: "وش عكس الكرم؟" }, answerPayload: { mode: "match", acceptedAnswers: ["البخل"] } } as never,
      }),
    ]);
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const figure = await screen.findByTestId("draft-picture");
    expect(figure.querySelector("img")?.getAttribute("src")).toBe("https://cdn.example/engine-letters.png");
    expect(screen.getByTestId("match-answer-summary")).toBeTruthy();
    fireEvent.click(screen.getByTestId("candidate-row-cid-2"));
    await waitFor(() => {
      expect(screen.getByTestId("match-answer-summary")).toBeTruthy();
      expect(screen.queryByTestId("draft-picture")).toBeNull();
    });
  });

  it("shows the answer-library key a Combo candidate is linked to", async () => {
    renderWorkspace([
      mockCandidate("cid-1", "من قتل عشيرة أوتشيها؟", {
        draft: {
          prompt: { ar: "من قتل عشيرة أوتشيها؟" },
          answerPayload: { mode: "match", acceptedAnswers: ["إيتاتشي"] },
          mechanicPayload: { comboStage: 2, answerKey: "ايتاتشي", answerKind: "character" },
        } as never,
      }),
      mockCandidate("cid-2", "وش عكس الكرم؟", {
        draft: { prompt: { ar: "وش عكس الكرم؟" }, answerPayload: { mode: "match", acceptedAnswers: ["البخل"] } } as never,
      }),
    ]);
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const link = await screen.findByTestId("match-answer-library-key");
    expect(link.textContent).toContain("ايتاتشي");
    expect(link.textContent).toContain("شخصية");
    fireEvent.click(screen.getByTestId("candidate-row-cid-2"));
    await waitFor(() => expect(screen.queryByTestId("match-answer-library-key")).toBeNull());
  });

  /**
   * توب ٥ keeps its answer in `mechanicPayload`, so until 2026-11-30 the
   * review body fell past every branch and returned null: a reviewer saw the
   * title and nothing else, and could not judge a single card.
   */
  it("shows a Top 5 card's ranks, traps and source", async () => {
    const payload = {
      variant: "keep-or-give",
      title: "أكثر الهدافين في تاريخ الدوري الإنجليزي الممتاز",
      rankingBasis: "أهداف الدوري الإنجليزي الممتاز وحده منذ موسم 1992-1993",
      sourceLabel: "ويكيبيديا — قائمة هدافي الدوري الإنجليزي الممتاز",
      sourceUrl: "https://en.wikipedia.org/wiki/List_of_Premier_League_top_scorers",
      asOfDate: "2026-09-23",
      entries: [
        { id: "t1", label: "تييري هنري", rank: null },
        { id: "r2", label: "هاري كين", rank: 2 },
        { id: "r1", label: "آلان شيرر", rank: 1 },
        { id: "t2", label: "سيرجيو أغويرو", rank: null },
        { id: "r3", label: "واين روني", rank: 3 },
        { id: "t3", label: "فرانك لامبارد", rank: null },
        { id: "r4", label: "محمد صلاح", rank: 4 },
        { id: "t4", label: "روبي فاولر", rank: null },
        { id: "r5", label: "آندي كول", rank: 5 },
        { id: "t5", label: "جيرمين ديفو", rank: null },
      ],
    };
    renderWorkspace([
      mockCandidate("cid-1", payload.title, {
        draft: {
          prompt: { ar: payload.title },
          answerPayload: { mode: "top_5" },
          mechanicPayload: payload,
        } as never,
      }),
    ]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const body = await screen.findByTestId("top5-answer-summary");

    // Every one of the ten is on screen, whatever order they were handed out
    // in: a reviewer judges the whole card, not the five that count.
    for (const entry of payload.entries) {
      expect(body.textContent).toContain(entry.label);
    }
    expect(body.textContent).toContain("5 مرتّبة");
    expect(body.textContent).toContain("5 فخ");

    // A ranking with no source is an opinion, so both the source and the day
    // it was read have to be visible without opening anything.
    const link = body.querySelector("a");
    expect(link?.getAttribute("href")).toBe(payload.sourceUrl);
    expect(body.textContent).toContain(payload.asOfDate);
    expect(body.textContent).toContain(payload.rankingBasis);
  });

  it("says so when a Top 5 card carries no source", async () => {
    renderWorkspace([
      mockCandidate("cid-1", "ترتيب بلا مصدر", {
        draft: {
          prompt: { ar: "ترتيب بلا مصدر" },
          answerPayload: { mode: "top_5" },
          mechanicPayload: {
            variant: "keep-or-give",
            title: "ترتيب بلا مصدر",
            entries: [{ id: "r1", label: "أول", rank: 1 }],
          },
        } as never,
      }),
    ]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const body = await screen.findByTestId("top5-answer-summary");
    expect(body.textContent).toContain("بلا مصدر");
    expect(body.querySelector("a")).toBeNull();
  });

  it("blocks approval when duplicate screening is blocking", async () => {
    renderWorkspace([mockCandidate("cid-1", "السؤال الأول", { findings: [{ code: "PROVEN_DUPLICATE_IN_SCOPE", severity: "blocking", message: "duplicate" }] })]);
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "سليم" } });
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
  });

  it("keeps candidate B unchanged when assessment for A completes late", async () => {
    renderWorkspace(); await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    let finish!: (candidate: ReviewCandidate) => void;
    vi.mocked(api.assessCandidate).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(QUEUE[0]);
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار الأول" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(finish).toBeTypeOf("function"));
    pressKey("KeyJ"); await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
    await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار الثاني" } });
    finish({ ...QUEUE[0], reviewRevision: 2 });
    await waitFor(() => expect(approve).toHaveBeenCalledWith("cid-1", { expectedRevision: 2, explanation: "قرار الأول", readyPublicationAuthorized: true }));
    expect(screen.getByPlaceholderText(/تفسير القرار/)).toHaveValue("قرار الثاني");
    expect(screen.queryByLabelText("أسباب الرفض")).toBeNull();
  });

  it("distinguishes a failed list from an empty list and permits retry", async () => {
    const list = vi.spyOn(api, "listCandidates").mockRejectedValueOnce(new Error("offline")).mockResolvedValue([]);
    render(<WithQueryClient><ContentEngineReviewWorkspace /></WithQueryClient>);
    fireEvent.click(await screen.findByTestId("surface-tab-review"));
    expect(await screen.findByText(/تعذر تحميل المرشحين/)).toBeVisible();
    expect(screen.queryByText("لا توجد مرشحات مطابقة.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
    expect(await screen.findByText("لا توجد مرشحات مطابقة.")).toBeVisible();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("requires explicit scores for new assessments", async () => {
    renderWorkspace([mockCandidate("cid-1", "السؤال الأول", { humanAssessment: null })]);
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    const scores = screen.getAllByRole("spinbutton");
    expect(scores).toHaveLength(5);
    scores.forEach((score) => expect(score).toHaveValue(null));
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
  });

  it("does not approve if assessment saving fails", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    vi.mocked(api.assessCandidate).mockRejectedValueOnce(new Error("assessment failed"));
    const approve = vi.spyOn(api, "approveCandidate");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "سليم" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(api.assessCandidate).toHaveBeenCalledOnce());
    expect(approve).not.toHaveBeenCalled();
  });

  it("saves the assessment before approval and submits only once", async () => {
    renderWorkspace(); await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    let release!: (value: ReviewCandidate) => void;
    vi.mocked(api.assessCandidate).mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(QUEUE[0]);
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "سليم" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(api.assessCandidate).toHaveBeenCalledTimes(1));
    expect(approve).not.toHaveBeenCalled();
    release({ ...QUEUE[0], reviewRevision: 2 });
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
    expect(approve).toHaveBeenCalledWith("cid-1", { expectedRevision: 2, explanation: "سليم", readyPublicationAuthorized: true });
  });

  it("reports an approval failure after saving the assessment", async () => {
    renderWorkspace(); await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    vi.spyOn(api, "approveCandidate").mockRejectedValueOnce({ response: { status: 400, data: { message: "approval failed" } } });
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "سليم" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(api.assessCandidate).toHaveBeenCalledOnce());
    expect(await screen.findByText(/حُفظ التقييم، لكن لم يكتمل الاعتماد/)).toBeVisible();
    expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull();
  });

  it.each([false, true])("retries a saved assessment with edited=%s and the correct revision", async (edited) => {
    let server = { ...QUEUE[0] };
    renderWorkspace();
    vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async (_id, payload) => {
      server = { ...server, reviewRevision: server.reviewRevision + 1, humanAssessment: { ...assessment, factualExplanation: payload.factualExplanation, quality: payload.quality, assessedRevision: server.reviewRevision + 1 } };
      return server;
    });
    const approve = vi.spyOn(api, "approveCandidate").mockRejectedValueOnce({ response: { status: 400, data: { message: "temporary failure" } } }).mockImplementationOnce(async () => { server = { ...server, reviewStatus: "approved" }; return server; });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    expect(await screen.findByText(/حُفظ التقييم، لكن لم يكتمل الاعتماد/)).toBeVisible();
    expect(server.reviewStatus).toBe("pending"); expect(server.reviewRevision).toBe(2);
    await waitFor(() => expect(screen.getByTestId("button-approve-candidate")).toBeEnabled());
    if (edited) fireEvent.change(screen.getByPlaceholderText(/تفسير التحقق الواقعي/), { target: { value: "موثق مجدداً" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(2));
    expect(api.assessCandidate).toHaveBeenCalledTimes(edited ? 2 : 1);
    if (edited) expect(vi.mocked(api.assessCandidate).mock.calls[1][1]).toMatchObject({ expectedRevision: 2, factualExplanation: "موثق مجدداً" });
    expect(approve).toHaveBeenNthCalledWith(2, "cid-1", { expectedRevision: edited ? 3 : 2, explanation: "قرار", readyPublicationAuthorized: true });
    await waitFor(() => expect(server.reviewStatus).toBe("approved"));
  });

  it("leaves the assessment saved and candidate pending when retry also fails", async () => {
    let server = { ...QUEUE[0] };
    renderWorkspace(); vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async () => { server = { ...server, reviewRevision: 2, humanAssessment: { ...assessment, assessedRevision: 2 } }; return server; });
    const approve = vi.spyOn(api, "approveCandidate").mockRejectedValue({ response: { status: 400, data: { message: "temporary failure" } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await screen.findByText(/حُفظ التقييم، لكن لم يكتمل الاعتماد/);
    await waitFor(() => expect(screen.getByTestId("button-approve-candidate")).toBeEnabled());
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(2));
    expect(api.assessCandidate).toHaveBeenCalledTimes(1);
    expect(approve).toHaveBeenNthCalledWith(2, "cid-1", { expectedRevision: 2, explanation: "قرار", readyPublicationAuthorized: true });
    expect(server.reviewStatus).toBe("pending"); expect(server.reviewRevision).toBe(2);
    expect(await screen.findByText(/حُفظ التقييم، لكن لم يكتمل الاعتماد/)).toBeVisible();
  });

  it("refreshes revision conflicts and requires explicit review before retry", async () => {
    let server = { ...QUEUE[0] };
    renderWorkspace(); vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async () => { server = { ...server, reviewRevision: 2, humanAssessment: { ...assessment, assessedRevision: 2 } }; return server; });
    const approve = vi.spyOn(api, "approveCandidate").mockImplementationOnce(async () => { server = { ...server, reviewRevision: 3 }; throw { response: { status: 409, data: { code: "REVISION_CONFLICT", message: "revision conflict", details: { currentRevision: 3 } } } }; });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    expect(await screen.findByTestId("revision-conflict-banner")).toBeVisible();
    await waitFor(() => expect(vi.mocked(api.getCandidate).mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(approve).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    expect(server.reviewStatus).toBe("pending");
  });

  const oneTap = (over: Partial<ReviewCandidate> = {}) =>
    mockCandidate("cid-1", "السؤال الأول", {
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [], eligibleWithMediaSteps: false, mediaSteps: [] } },
      ...over,
    });

  it("names the rule that refused, and calls it no revision conflict", async () => {
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockRejectedValue({ response: { status: 409, data: { code: "DUPLICATE_HISTORICAL_CONTENT", message: "Fresh screening has blocking findings", details: { findingCodes: ["DUPLICATE_HISTORICAL_CONTENT"] } } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    expect(await screen.findByTestId("review-action-error")).toHaveTextContent(/^فيه سؤال ثاني مثله\.$/);
    expect(screen.queryByTestId("revision-conflict-banner")).toBeNull();
    await waitFor(() => expect(screen.getByTestId("button-quick-approve-candidate")).toBeEnabled());
  });

  it("names the rule that stopped the publication after the approval was saved", async () => {
    const approved = oneTap({ reviewStatus: "approved", reviewRevision: 2 });
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockResolvedValue(approved);
    vi.spyOn(api, "createCanonicalDraft").mockRejectedValue({ response: { status: 400, data: { message: "x", issues: [{ code: "MENTIONS_ISRAEL", message: "y" }] } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    expect(await screen.findByTestId("review-action-error")).toHaveTextContent(
      "حُفظ الاعتماد وتعذر إنشاء المسودة. فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة.",
    );
  });

  it("names a rule that refuses without a code, and locks nothing", async () => {
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockRejectedValue({ response: { status: 409, data: { statusCode: 409, error: "Conflict", message: "ACCEPTED_WITH_EVIDENCE requires at least one recorded evidence URL in the human assessment" } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    expect(await screen.findByTestId("review-action-error")).toHaveTextContent(/^حط رابط المصدر وتوضيح قصير معه\.$/);
    expect(screen.queryByTestId("revision-conflict-banner")).toBeNull();
    await waitFor(() => expect(screen.getByTestId("button-quick-approve-candidate")).toBeEnabled());
  });

  it("still calls a question that moved on by its name", async () => {
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockRejectedValue({ response: { status: 409, data: { statusCode: 409, error: "Conflict", message: "Candidate changed; reload before reviewing" } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    expect(await screen.findByTestId("revision-conflict-banner")).toHaveTextContent("السؤال تغيّر من مكان ثاني.");
  });

  it("says the question moved on when that stopped the draft after the approval", async () => {
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockResolvedValue(oneTap({ reviewStatus: "approved", reviewRevision: 2 }));
    vi.spyOn(api, "createCanonicalDraft").mockRejectedValue({ response: { status: 409, data: { statusCode: 409, error: "Conflict", message: "Candidate changed before draft creation" } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    expect(await screen.findByTestId("review-action-error")).toHaveTextContent(
      "حُفظ الاعتماد وتعذر إنشاء المسودة. السؤال تغيّر من مكان ثاني.",
    );
  });

  it.each([500, 429])("sends the owner to check the state when the answer leaves it unknown (%s)", async (status) => {
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockResolvedValue(oneTap({ reviewStatus: "approved", reviewRevision: 2 }));
    vi.spyOn(api, "createCanonicalDraft").mockRejectedValue({ response: { status, data: { statusCode: status, message: "x" } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    // Every button is locked until the state is checked, so it never says «جرّب مرة ثانية».
    expect(await screen.findByTestId("review-action-error")).toHaveTextContent(
      "حُفظ الاعتماد وتعذر إنشاء المسودة. تحقق من الحالة ثم أعد المحاولة.",
    );
  });

  it("reads the question again after any refusal, not only after a race", async () => {
    renderWorkspace([oneTap()]);
    vi.spyOn(api, "approveCandidate").mockRejectedValue({ response: { status: 400, data: { code: "MENTIONS_ISRAEL", message: "x" } } });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const button = await screen.findByTestId("button-quick-approve-candidate");
    const reads = vi.mocked(api.getCandidate).mock.calls.length;
    fireEvent.click(button);
    await screen.findByTestId("review-action-error");
    await waitFor(() => expect(vi.mocked(api.getCandidate).mock.calls.length).toBeGreaterThan(reads));
  });

  it("requires acknowledgment of newly returned overlap evidence before retry", async () => {
    let server = { ...QUEUE[0], findings: [{ code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT", severity: "warning" as const, message: "old", fingerprint: FP_A, evidence: { candidateContentHash: "c".repeat(64), reasonCode: "UNCERTAIN_FACTUAL_RELATIONSHIP", reference: { kind: "CANONICAL_READY", id: "old-ref", contentHash: "r".repeat(64) } } }] };
    renderWorkspace(); vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async () => { server = { ...server, reviewRevision: 2, humanAssessment: { ...assessment, assessedRevision: 2 } }; return server; });
    const fingerprint = `ovl1:${"e".repeat(64)}`;
    const approve = vi.spyOn(api, "approveCandidate").mockRejectedValueOnce({ response: { status: 409, data: { code: "OVERLAP_ACKNOWLEDGMENT_REQUIRED", message: "new overlap", details: { overlaps: [{ fingerprint, code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT", reference: { kind: "CANONICAL_READY", id: "new-ref" } }] } } } }).mockResolvedValueOnce({ ...QUEUE[0], reviewStatus: "approved", reviewRevision: 3 });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("overlap-ack-checkbox-old-ref"));
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    expect(await screen.findByTestId("overlap-requirement-new-ref")).toBeInTheDocument();
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    const checkbox = screen.getByTestId("overlap-ack-checkbox-new-ref");
    expect(checkbox).toHaveAttribute("aria-checked", "false");
    fireEvent.click(checkbox); fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(2));
    expect(approve).toHaveBeenNthCalledWith(1, "cid-1", { expectedRevision: 2, explanation: "قرار", readyPublicationAuthorized: true, overlapAcknowledgments: [{ fingerprint: FP_A }] });
    expect(approve).toHaveBeenNthCalledWith(2, "cid-1", { expectedRevision: 2, explanation: "قرار", readyPublicationAuthorized: true, overlapAcknowledgments: [{ fingerprint }] });
    expect(api.assessCandidate).toHaveBeenCalledTimes(1);
  });

  it.each([false, true])("preserves all evidence and claim associations when edited=%s", async (edited) => {
    const evidence = [{ url: "https://one.example/test", title: "one", note: "first", claimIndex: 1, claimText: "claim two" }, { url: "https://two.example/test", title: "two", claimIndex: 0, claimText: "claim one" }];
    const item = mockCandidate("cid-1", "السؤال الأول", { factualClaims: ["claim one", "claim two"], humanAssessment: { ...assessment, evidence } });
    renderWorkspace([item]); vi.mocked(api.assessCandidate).mockResolvedValue({ ...item, reviewRevision: 2 });
    vi.spyOn(api, "approveCandidate").mockResolvedValue({ ...item, reviewStatus: "approved", reviewRevision: 3 });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    if (edited) {
      fireEvent.change(screen.getByPlaceholderText(/شرح معيار الجودة/), { target: { value: "جودة جديدة" } });
      fireEvent.change(screen.getByPlaceholderText(/رابط الدليل/), { target: { value: "https://edited.example/test" } });
    }
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(api.assessCandidate).toHaveBeenCalledOnce());
    expect(vi.mocked(api.assessCandidate).mock.calls[0][1].evidence).toEqual(edited ? [{ ...evidence[0], url: "https://edited.example/test" }, evidence[1]] : evidence);
  });

  it("preserves unsaved edits and blocks approval on a newer same-candidate revision until explicitly reloaded", async () => {
    let server = { ...QUEUE[0] };
    renderWorkspace(); vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async () => { server = { ...server, reviewRevision: 2, humanAssessment: { ...assessment, assessedRevision: 2, factualExplanation: "تقييم مراجع آخر" } }; throw { response: { status: 409, data: { message: "Candidate changed; reload before reviewing", currentRevision: 2 } } }; });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير التحقق الواقعي/), { target: { value: "تعديل غير محفوظ" } });
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    expect(await screen.findByTestId("assessment-stale-conflict")).toBeVisible();
    expect(screen.getByPlaceholderText(/تفسير التحقق الواقعي/)).toHaveValue("تعديل غير محفوظ");
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /تحميل أحدث تقييم والتخلي/ }));
    await waitFor(() => expect(screen.getByPlaceholderText(/تفسير التحقق الواقعي/)).toHaveValue("تقييم مراجع آخر"));
  });

  it("preserves multi-claim evidence through conflict, refreshed overlap and explicit retry", async () => {
    const evidence = [{ url: "https://one.example/source", title: "first", claimIndex: 1, claimText: "claim two" }, { url: "https://two.example/source", note: "second", claimIndex: 0, claimText: "claim one" }];
    const finding = (id: string, fingerprint: string): ScreenFinding => ({ code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT", severity: "warning", message: "overlap", fingerprint, evidence: { candidateContentHash: "c".repeat(64), reasonCode: "UNCERTAIN_FACTUAL_RELATIONSHIP", reference: { kind: "CANONICAL_READY", id, contentHash: "r".repeat(64) } } });
    const nextFingerprint = `ovl1:${"e".repeat(64)}`;
    let server = mockCandidate("cid-1", "السؤال الأول", { factualClaims: ["claim one", "claim two"], humanAssessment: { ...assessment, evidence }, findings: [finding("old-ref", FP_A)] });
    renderWorkspace([server]); vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async (_id, payload) => {
      server = { ...server, reviewRevision: server.reviewRevision + 1, humanAssessment: { ...assessment, evidence: payload.evidence, quality: payload.quality, factualExplanation: payload.factualExplanation, assessedRevision: server.reviewRevision + 1 } }; return server;
    });
    let rejectPending!: (error: unknown) => void;
    const approve = vi.spyOn(api, "approveCandidate").mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectPending = reject; })).mockImplementationOnce(async () => { server = { ...server, reviewRevision: 4, reviewStatus: "approved" }; return server; });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("overlap-ack-checkbox-old-ref"));
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByPlaceholderText(/تفسير التحقق الواقعي/), { target: { value: "تعديل غير محفوظ" } });
    server = { ...server, reviewRevision: 3, humanAssessment: { ...server.humanAssessment!, assessedRevision: 3 }, findings: [finding("new-ref", nextFingerprint)] };
    rejectPending({ response: { status: 409, data: { message: "Candidate changed; reload before reviewing", currentRevision: 3 } } });
    expect(await screen.findByTestId("assessment-stale-conflict")).toBeVisible();
    expect(screen.getByPlaceholderText(/تفسير التحقق الواقعي/)).toHaveValue("تعديل غير محفوظ");
    expect(server.humanAssessment!.evidence).toEqual(evidence);
    expect(approve).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /تحميل أحدث تقييم والتخلي/ }));
    await waitFor(() => expect(screen.getByPlaceholderText(/تفسير التحقق الواقعي/)).toHaveValue(assessment.factualExplanation));
    expect(await screen.findByTestId("overlap-requirement-new-ref")).toBeVisible();
    expect(screen.getByTestId("overlap-ack-checkbox-new-ref")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    fireEvent.click(screen.getByTestId("overlap-ack-checkbox-new-ref"));
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.assessCandidate)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api.assessCandidate).mock.calls[0][1].evidence).toEqual(evidence);
    expect(approve).toHaveBeenNthCalledWith(2, "cid-1", { expectedRevision: 3, explanation: "قرار", readyPublicationAuthorized: true, overlapAcknowledgments: [{ fingerprint: nextFingerprint }] });
    expect(server.humanAssessment!.evidence).toEqual(evidence); expect(server.reviewStatus).toBe("approved");
  });

  it.each(["approved", "pending", "unavailable"] as const)("reconciles an unknown approval result: %s", async (outcome) => {
    const evidence = [{ url: "https://one.example/test", claimIndex: 1, claimText: "claim two" }, { url: "https://two.example/test", claimIndex: 0, claimText: "claim one" }];
    let server = mockCandidate("cid-1", "السؤال الأول", { factualClaims: ["claim one", "claim two"], humanAssessment: { ...assessment, evidence } });
    let failRead = false;
    renderWorkspace([server]); vi.mocked(api.getCandidate).mockImplementation(async () => { if (failRead) throw new Error("offline"); return server; });
    vi.mocked(api.assessCandidate).mockImplementation(async (_id, data) => { server = { ...server, reviewRevision: 2, humanAssessment: { ...assessment, evidence: data.evidence, assessedRevision: 2 } }; return server; });
    const approve = vi.spyOn(api, "approveCandidate").mockImplementation(async () => { if (outcome === "approved") server = { ...server, reviewRevision: 3, reviewStatus: "approved" }; if (outcome === "unavailable") failRead = true; throw new Error("connection lost"); });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    expect(await screen.findByTestId("approval-outcome-unknown")).toBeVisible();
    expect(screen.queryByText(/حُفظ التقييم، لكن لم يكتمل الاعتماد/)).toBeNull();
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    expect(screen.getByTestId("button-reject-candidate")).toBeDisabled();
    expect(server.humanAssessment!.evidence).toEqual(evidence);
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    if (outcome === "unavailable") {
      await waitFor(() => expect(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" })).toBeEnabled());
      expect(screen.getByTestId("approval-outcome-unknown")).toBeVisible();
      expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    } else {
      await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
      expect(server.reviewStatus).toBe(outcome);
    }
    expect(approve).toHaveBeenCalledTimes(1);
  });

  it("shows fresh overlap evidence after verifying an unknown pending result", async () => {
    let server = { ...QUEUE[0] };
    renderWorkspace(); vi.mocked(api.getCandidate).mockImplementation(async () => server);
    vi.mocked(api.assessCandidate).mockImplementation(async () => { server = { ...server, reviewRevision: 2, humanAssessment: { ...assessment, assessedRevision: 2 } }; return server; });
    const fingerprint = `ovl1:${"f".repeat(64)}`;
    const approve = vi.spyOn(api, "approveCandidate").mockImplementation(async () => { server = { ...server, findings: [{ code: "POTENTIAL_OVERLAP_HISTORICAL_CONTENT", severity: "warning", message: "overlap", fingerprint, evidence: { candidateContentHash: "c".repeat(64), reasonCode: "UNCERTAIN_FACTUAL_RELATIONSHIP", reference: { kind: "CANONICAL_READY", id: "new-ref", contentHash: "r".repeat(64) } } }] }; throw new Error("connection lost"); });
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate")); await screen.findByTestId("approval-outcome-unknown");
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await screen.findByTestId("overlap-requirement-new-ref");
    expect(screen.getByTestId("overlap-ack-checkbox-new-ref")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled(); expect(approve).toHaveBeenCalledTimes(1);
  });

  it("keeps verification of A from changing candidate B", async () => {
    renderWorkspace(); let release!: (candidate: ReviewCandidate) => void; let verify = false;
    vi.mocked(api.getCandidate).mockImplementation(async (id) => id === "cid-1" && verify ? new Promise((resolve) => { release = resolve; }) : QUEUE.find(c => c.candidateId === id)!);
    vi.spyOn(api, "approveCandidate").mockRejectedValueOnce(new Error("connection lost"));
    await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate")); await screen.findByTestId("approval-outcome-unknown");
    verify = true; fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(release).toBeTypeOf("function")); pressKey("KeyJ");
    await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني")); await screen.findByTestId("decision-bar");
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار ب" } });
    release({ ...QUEUE[0], reviewStatus: "approved", reviewRevision: 3 });
    await waitFor(() => expect(screen.getByPlaceholderText(/تفسير القرار/)).toHaveValue("قرار ب"));
    expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull();
    expect(heading()).toHaveTextContent("السؤال الثاني");
  });

  it.each(["approved", "pending"] as const)("requires a network verification after remount when storage throws: %s", async (outcome) => {
    const nativeGet = Storage.prototype.getItem;
    const nativeSet = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key) { if (key === "akwaan.contentEngine.unknownApprovals") throw new Error("storage unavailable"); return nativeGet.call(this, key); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) { if (key === "akwaan.contentEngine.unknownApprovals") throw new Error("storage unavailable"); return nativeSet.call(this, key, value); });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } } });
    client.setQueryData(["content-engine-review-detail", "cid-1"], QUEUE[0]);
    vi.spyOn(api, "listCandidates").mockResolvedValue(QUEUE);
    const get = vi.spyOn(api, "getCandidate").mockResolvedValueOnce(QUEUE[0]);
    vi.spyOn(api, "approveCandidate").mockRejectedValueOnce(new Error("response lost"));
    window.history.replaceState(null, "", "/admin/content-engine?surface=review&candidate=cid-1");
    const view = render(<QueryClientProvider client={client}><ContentEngineReviewWorkspace /></QueryClientProvider>);
    await screen.findByTestId("approval-outcome-unknown");
    expect(get).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await screen.findByTestId("approval-outcome-unknown");
    view.unmount();
    get.mockRejectedValueOnce(new Error("offline"));
    render(<QueryClientProvider client={client}><ContentEngineReviewWorkspace /></QueryClientProvider>);
    await screen.findByTestId("approval-outcome-unknown");
    expect(get).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    expect(screen.getByTestId("button-reject-candidate")).toBeDisabled();
    expect(screen.getByTestId("button-create-canonical-draft")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId("approval-outcome-unknown")).toBeVisible();
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    get.mockResolvedValueOnce({ ...QUEUE[0], reviewRevision: 2, reviewStatus: outcome });
    fireEvent.click(await screen.findByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
    expect(get).toHaveBeenCalledTimes(3);
    expect(api.approveCandidate).toHaveBeenCalledTimes(1);
    if (outcome === "approved") expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
  });

  it("keeps storage-fallback verification candidate-specific", async () => {
    const nativeGet = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key) { if (key === "akwaan.contentEngine.unknownApprovals") throw new Error("storage unavailable"); return nativeGet.call(this, key); });
    renderWorkspace(); await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("approval-outcome-unknown");
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
    pressKey("KeyJ"); await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
    expect(await screen.findByTestId("approval-outcome-unknown")).toBeVisible();
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
    pressKey("KeyK"); await waitFor(() => expect(heading()).toHaveTextContent("السؤال الأول"));
    await screen.findByTestId("decision-bar");
    expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull();
  });

  it("allows B to verify while A verification remains pending", async () => {
    const nativeGet = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key) { if (key === "akwaan.contentEngine.unknownApprovals") throw new Error("storage unavailable"); return nativeGet.call(this, key); });
    renderWorkspace(); await openReview(); fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("approval-outcome-unknown");
    let release!: (candidate: ReviewCandidate) => void;
    vi.mocked(api.getCandidate).mockImplementation((id) => id === "cid-1" ? new Promise((resolve) => { release = resolve; }) : Promise.resolve(QUEUE[1]));
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(release).toBeTypeOf("function"));
    pressKey("KeyJ"); await waitFor(() => expect(heading()).toHaveTextContent("السؤال الثاني"));
    await screen.findByTestId("approval-outcome-unknown");
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
    expect(vi.mocked(api.getCandidate)).toHaveBeenCalledWith("cid-2");
    release(QUEUE[0]);
  });

  it("rejects on selecting a standard reason without a confirmation", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(QUEUE[0]);
    fireEvent.click(screen.getByTestId("button-reject-candidate"));
    fireEvent.click(screen.getByRole("button", { name: "معلومة أو إجابة خاطئة" }));
    await waitFor(() => expect(reject).toHaveBeenCalledWith("cid-1", { expectedRevision: 1, reasonCode: "FACTUAL_ERROR" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks what was wrong before a quality rejection, and records it in the explanation", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(QUEUE[0]);
    fireEvent.click(screen.getByTestId("button-reject-candidate"));
    fireEvent.click(screen.getByRole("button", { name: "جودة السؤال سيئة أو غامض أو صعوبته غير مناسبة" }));
    expect(reject).not.toHaveBeenCalled();
    const details = screen.getByTestId("reject-quality-details");
    expect(within(details).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "بدون صورة", "سهل ينحل", "غامض", "ممل", "الفكرة مكررة", "رفض بدون تحديد",
    ]);
    fireEvent.click(within(details).getByRole("button", { name: "بدون صورة" }));
    await waitFor(() =>
      expect(reject).toHaveBeenCalledWith("cid-1", { expectedRevision: 1, reasonCode: "LOW_QUALITY", explanation: "بدون صورة" }),
    );
  });

  it("still rejects for quality in two presses when no detail fits", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(QUEUE[0]);
    fireEvent.click(screen.getByTestId("button-reject-candidate"));
    fireEvent.click(screen.getByRole("button", { name: "جودة السؤال سيئة أو غامض أو صعوبته غير مناسبة" }));
    fireEvent.click(screen.getByRole("button", { name: "رفض بدون تحديد" }));
    await waitFor(() => expect(reject).toHaveBeenCalledWith("cid-1", { expectedRevision: 1, reasonCode: "LOW_QUALITY" }));
  });

  it("requires an explanation for another rejection reason", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(QUEUE[0]);
    fireEvent.click(screen.getByTestId("button-reject-candidate"));
    fireEvent.click(screen.getByRole("button", { name: "سبب آخر" }));
    expect(screen.getByRole("button", { name: "رفض بسبب آخر" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("شرح سبب الرفض الآخر"), { target: { value: "تفصيل السبب" } });
    fireEvent.click(screen.getByRole("button", { name: "رفض بسبب آخر" }));
    await waitFor(() => expect(reject).toHaveBeenCalledWith("cid-1", { expectedRevision: 1, reasonCode: "OTHER", explanation: "تفصيل السبب" }));
  });

  it("puts the generator first among the tabs and keeps the batch history a quiet link", async () => {
    vi.spyOn(api, "listJobs").mockResolvedValue({ items: [], nextCursor: null });
    renderWorkspace();
    await openReview();
    const tabs = screen.getByTestId("studio-surface-nav");
    expect(within(tabs).getAllByTestId(/^surface-tab-/)[0]).toHaveTextContent("التوليد");
    expect(within(tabs).queryByTestId("surface-tab-jobs")).toBeNull();
    expect(within(tabs).getByTestId("surface-tab-inventory")).toHaveTextContent("المخزون");
    fireEvent.click(screen.getByTestId("surface-tab-generate"));
    expect(screen.getByTestId("surface-tab-generate")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("surface-link-jobs"));
    expect(await screen.findByTestId("jobs-history-panel")).toBeInTheDocument();
  });

  it("removes the candidate from the URL when leaving the review surface", async () => {
    vi.spyOn(api, "listJobs").mockResolvedValue({ items: [], nextCursor: null });
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    expect(candidateParam()).toBe("cid-1");
    fireEvent.click(screen.getByTestId("surface-link-jobs"));
    await waitFor(() => expect(candidateParam()).toBeNull());
    fireEvent.click(screen.getByTestId("surface-tab-review"));
    await waitFor(() => expect(candidateParam()).toBe("cid-1"));
  });

  describe("decision bar and Approve agree (assessment-first approval)", () => {
    const NEEDS_SAVE = "يجب حفظ التقييم البشري (الحقائق والجودة) للنسخة الحالية قبل الاعتماد.";
    const COMPATIBILITY = "يوجد تعارض في التوافق مع المحتوى القانوني.";
    const AUTO_CONTRADICTED =
      "التحقق الآلي وجد تناقضًا مع المصادر؛ لا يمكن اعتماد المرشح كـ SUPPORTED مباشرة.";
    const eligibilityWith = (approvalBlockers: string[]) => ({
      assessmentCurrent: false,
      assessmentStale: false,
      evidenceCount: 0,
      requiresFactualOverride: false,
      allowedFactualOverrideCodes: [],
      canApprove: approvalBlockers.length === 0,
      canCreateDraft: false,
      approvalBlockers,
      draftBlockers: [],
    });
    const summary = () => screen.getByTestId("decision-bar-summary").textContent ?? "";
    const approveEnabled = () =>
      !(screen.getByTestId("button-approve-candidate") as HTMLButtonElement).disabled;
    /** The invariant under test: Approve is enabled exactly when the bar says ready. */
    const expectAgreement = () =>
      expect(approveEnabled()).toBe(summary().includes("جاهز للاعتماد."));
    const fillAssessment = () => {
      fireEvent.change(screen.getByLabelText("حالة التحقق الواقعي"), { target: { value: "SUPPORTED" } });
      fireEvent.change(screen.getByPlaceholderText("تفسير التحقق الواقعي (مطلوب)"), { target: { value: "موثق" } });
      for (const label of Object.values(QUALITY_SCORE_LABEL)) {
        fireEvent.change(screen.getByLabelText(label), { target: { value: "4" } });
      }
      fireEvent.change(screen.getByPlaceholderText("شرح معيار الجودة (مطلوب)"), { target: { value: "جيد" } });
      fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    };
    async function open(candidate: ReviewCandidate) {
      renderWorkspace([candidate]);
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      await screen.findByTestId("decision-bar");
    }

    it("does not ask to save an assessment the combined action saves, and lists what is still missing", async () => {
      await open(
        mockCandidate("cid-1", "السؤال الأول", {
          humanAssessment: null,
          reviewEligibility: eligibilityWith([NEEDS_SAVE]),
        } as never),
      );
      // Before filling in: concrete reviewer requirements, never the save message.
      expect(summary()).not.toContain("يجب حفظ التقييم");
      expect(approveEnabled()).toBe(false);
      fireEvent.click(screen.getByTestId("button-show-decision-requirements"));
      const panel = screen.getByTestId("approval-eligibility-panel");
      expect(panel.textContent).toContain("أدخل درجات الجودة الخمس (من 1 إلى 5).");
      expect(panel.textContent).toContain("اكتب تفسير التحقق الواقعي.");
      expect(panel.textContent).not.toContain("يجب حفظ التقييم");
      expectAgreement();

      fillAssessment();
      expect(summary()).toContain("جاهز للاعتماد.");
      expect(approveEnabled()).toBe(true);
      expectAgreement();
    });

    it("keeps a genuine server blocker visible and Approve disabled even with a complete assessment", async () => {
      await open(
        mockCandidate("cid-1", "السؤال الأول", {
          humanAssessment: null,
          reviewEligibility: eligibilityWith([NEEDS_SAVE, COMPATIBILITY]),
        } as never),
      );
      fillAssessment();
      expect(summary()).toContain(COMPATIBILITY);
      expect(summary()).not.toContain("يجب حفظ التقييم");
      expect(approveEnabled()).toBe(false);
      expectAgreement();
    });

    it("treats a blocker about the saved assessment as blocking until the reviewer changes that assessment", async () => {
      await open(
        mockCandidate("cid-1", "السؤال الأول", {
          reviewEligibility: eligibilityWith([AUTO_CONTRADICTED]),
        } as never),
      );
      fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
      // Unchanged inputs: saving again cannot help, so it blocks.
      expect(summary()).toContain("التحقق الآلي وجد تناقضًا");
      expect(approveEnabled()).toBe(false);
      expectAgreement();

      // The reviewer changes the assessment: the combined action will replace
      // it and the server re-checks, so Approve must be reachable (no deadlock).
      fireEvent.change(screen.getByLabelText("حالة التحقق الواقعي"), { target: { value: "UNSUPPORTED" } });
      fireEvent.change(screen.getByLabelText("factual override code"), {
        target: { value: "CLAIM_NOT_ANSWER_CRITICAL" },
      });
      fireEvent.change(screen.getByPlaceholderText(/تفسير حل التعارض/), {
        target: { value: "المعلومة ليست جوهرية للإجابة" },
      });
      expect(summary()).not.toContain("التحقق الآلي وجد تناقضًا");
      expect(summary()).toContain("جاهز للاعتماد.");
      expect(approveEnabled()).toBe(true);
      expectAgreement();
    });

    it("names a stale same-candidate revision in the bar while Approve is blocked by it", async () => {
      renderWorkspace([mockCandidate("cid-1", "السؤال الأول")]);
      await openReview();
      fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
      await screen.findByTestId("decision-bar");
      fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
      expect(summary()).toContain("جاهز للاعتماد.");
      // Another reviewer moves the candidate on; a rescreen refetch brings it in.
      vi.mocked(api.getCandidate).mockResolvedValue(mockCandidate("cid-1", "السؤال الأول", { reviewRevision: 2 }));
      vi.spyOn(api, "rescreenCandidate").mockResolvedValue(mockCandidate("cid-1", "السؤال الأول", { reviewRevision: 2 }));
      fireEvent.click(screen.getByTestId("button-rescreen-candidate"));
      await screen.findByTestId("assessment-stale-conflict");
      expect(summary()).toContain("تغيّرت نسخة المرشح");
      expect(approveEnabled()).toBe(false);
      expectAgreement();
    });
  });

  it.each([
    ["a cache that keeps idle entries", Infinity],
    ["a cache that collects idle entries immediately", 0],
  ] as const)("keeps an unknown approval locked after remount when only writing its marker failed, with %s", async (_label, gcTime) => {
    const KEY = "akwaan.contentEngine.unknownApprovals";
    const nativeSet = Storage.prototype.setItem;
    let failWrites = false;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key === KEY && failWrites) throw new Error("quota exceeded");
      return nativeSet.call(this, key, value);
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime } } });
    // The candidate itself stays cached and fresh in both cases.
    client.setQueryDefaults(["content-engine-review-detail"], { staleTime: Infinity, gcTime: Infinity });
    client.setQueryData(["content-engine-review-detail", "cid-1"], QUEUE[0]);
    vi.spyOn(api, "listCandidates").mockResolvedValue(QUEUE);
    const get = vi.spyOn(api, "getCandidate").mockResolvedValue(QUEUE[0]);
    const approve = vi.spyOn(api, "approveCandidate").mockRejectedValueOnce(new Error("response lost"));
    window.history.replaceState(null, "", "/admin/content-engine?surface=review&candidate=cid-1");
    const view = render(<QueryClientProvider client={client}><ContentEngineReviewWorkspace /></QueryClientProvider>);
    await screen.findByTestId("decision-bar");
    expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull();

    // 1-2. The approval result is ambiguous and the marker cannot be written.
    failWrites = true;
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await screen.findByTestId("approval-outcome-unknown");

    // 3-5. The reviewer leaves, storage recovers, the workspace remounts with
    // the same fresh cache. sessionStorage never received the marker.
    view.unmount();
    failWrites = false;
    await new Promise((resolve) => setTimeout(resolve, 30)); // let garbage collection run
    expect(JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]")).not.toContain("cid-1");
    render(<QueryClientProvider client={client}><ContentEngineReviewWorkspace /></QueryClientProvider>);

    // The unknown outcome must not silently disappear.
    expect(await screen.findByTestId("approval-outcome-unknown")).toBeVisible();
    expect(screen.getByTestId("button-approve-candidate")).toBeDisabled();
    expect(screen.getByTestId("button-reject-candidate")).toBeDisabled();
    expect(get).not.toHaveBeenCalled(); // the cached copy cannot unlock it

    // Only an authoritative read does, and the recovered storage is repaired.
    get.mockResolvedValueOnce({ ...QUEUE[0], reviewRevision: 2 });
    fireEvent.click(screen.getByRole("button", { name: "التحقق من حالة الاعتماد" }));
    await waitFor(() => expect(screen.queryByTestId("approval-outcome-unknown")).toBeNull());
    expect(get).toHaveBeenCalledTimes(1);
    expect(approve).toHaveBeenCalledTimes(1);
    expect(JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]")).not.toContain("cid-1");
  });
});

describe("Content Engine Review — candidate detail in the admin layout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("leads with the question, then the options with the right one labelled", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");

    expect(screen.getByRole("heading", { level: 2, name: "السؤال الأول" })).toBeInTheDocument();
    const options = screen.getByTestId("mc-options-summary");
    const correct = options.querySelector("[data-correct]");
    expect(correct).toHaveTextContent("أ");
    expect(correct).toHaveTextContent("الإجابة الصحيحة");
    expect(options.querySelectorAll("[data-correct]")).toHaveLength(1);
    // Raw option ids no longer show: the reviewer reads labels, not «[a]».
    expect(options.textContent).not.toContain("[a]");
  });

  it("folds the ids, pinned keys and raw payload into one «تفاصيل تقنية»", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("decision-bar");

    const technical = screen.getByTestId("candidate-target-context");
    expect(technical.tagName).toBe("DETAILS");
    expect(technical).not.toHaveAttribute("open");
    expect(technical).toHaveTextContent("cid-1");
    expect(technical).toHaveTextContent("football / premier-league · read-your-opponent");
    expect(technical).toHaveTextContent("عرض حمولة الإجابة الخام");
  });

  it("keeps reject, edit and approve together in the decision bar", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const bar = await screen.findByTestId("decision-bar");

    expect(within(bar).getByTestId("button-reject-candidate")).toBeInTheDocument();
    expect(within(bar).getByTestId("button-approve-candidate").className).toContain("bg-brand-gold");
    expect(within(bar).getByTestId("decision-bar-keys")).toHaveTextContent("A اعتماد");
    expect(within(bar).getByTestId("button-edit-then-approve")).toHaveTextContent("عدّل ثم اقبل");
  });

  it("«عدّل ثم اقبل» saves through the editor, then lands on the decision without approving", async () => {
    renderWorkspace();
    const edit = vi.spyOn(api, "editCandidate").mockResolvedValue(QUEUE[0]);
    const approve = vi.spyOn(api, "approveCandidate");
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const bar = await screen.findByTestId("decision-bar");
    fireEvent.click(within(bar).getByTestId("button-edit-then-approve"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByTestId("input-edit-explanation"), {
      target: { value: "تصحيح الصياغة" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "حفظ المرشح وإعادة التحقق" }));

    await waitFor(() => expect(edit).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByTestId("edit-then-approve-note")).toHaveTextContent("انحفظ التعديل");
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId("button-show-decision-requirements")),
    );
    expect(approve).not.toHaveBeenCalled();
  });

  it("closing the editor unsaved leaves no «then approve» behind", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    fireEvent.click(await screen.findByTestId("button-edit-then-approve"));
    await screen.findByRole("dialog");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape", code: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByTestId("edit-then-approve-note")).toBeNull();
  });
});

describe("Content Engine Review — A and R shortcuts", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("A approves through the button when it is enabled", async () => {
    const candidate = mockCandidate("cid-1", "السؤال الأول", {
      humanAssessment: null, factVerification: null,
      reviewEligibility: { assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], quickReview: { eligible: true, reasons: [] } },
    } as never);
    renderWorkspace([candidate]);
    const approve = vi.spyOn(api, "approveCandidate").mockRejectedValue(
      Object.assign(new Error("conflict"), { response: { status: 409, data: { message: "conflict" } } }),
    );
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    await screen.findByTestId("button-quick-approve-candidate");
    pressKey("KeyA");
    await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
  });

  it("A does nothing while Approve is disabled, and R opens the rejection reasons", async () => {
    renderWorkspace();
    const approve = vi.spyOn(api, "approveCandidate");
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const bar = await screen.findByTestId("decision-bar");
    expect(within(bar).getByTestId("button-approve-candidate")).toBeDisabled();
    pressKey("KeyA");
    expect(approve).not.toHaveBeenCalled();

    expect(bar.querySelector('[aria-label="أسباب الرفض"]')).toBeNull();
    pressKey("KeyR");
    expect(bar.querySelector('[aria-label="أسباب الرفض"]')).not.toBeNull();
  });

  it("leaves R to a field the reviewer is typing in", async () => {
    renderWorkspace();
    await openReview();
    fireEvent.click(screen.getByTestId("candidate-row-cid-1"));
    const bar = await screen.findByTestId("decision-bar");
    const field = screen.getByPlaceholderText(/تفسير القرار/);
    pressKey("KeyR", field);
    expect(bar.querySelector('[aria-label="أسباب الرفض"]')).toBeNull();
  });
});

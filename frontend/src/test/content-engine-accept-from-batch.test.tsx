import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "@/features/content-engine-review/api";
import { ContentEngineReviewWorkspace } from "@/features/content-engine-review/content-engine-review-workspace";

const JOB = "671000000000000000000001";
const WARNING = "البحث لقى كلام يخالف الجواب";
const against = {
  status: "fact_blocked",
  searchContradiction: { sources: [{ name: "ESPN", url: "https://espn.test/a", excerpt: "no" }] },
};

const job = (over: Record<string, unknown> = {}) =>
  ({
    jobId: JOB, worldKey: "animals", scopeKey: "birds", mechanicKey: "read-your-opponent", targetCount: 3,
    status: "awaiting_review", pipelineStage: "awaiting_review", attempts: 1, cancellationRequested: false,
    awaitingReviewReason: "PHASE_1C_EVALUATION_COMPLETE", lastError: null,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    candidates: { awaiting_review: 3 }, spentMicros: 0, spentSar: 0, outstandingReservedMicros: 0, providerCalls: 1,
    ...over,
  }) as never;

/** What the server's present() sends, with the parts these pages read. */
const row = (id: string, over: Record<string, unknown> = {}) =>
  ({
    id, candidateId: id, jobId: JOB, status: "awaiting_review", reviewStatus: "pending", reviewRevision: 2,
    publishedContentItemId: null, mediaPlan: [], findings: [], searchContradiction: null, publishFailure: null,
    authoring: null, factualClaims: [], reviewEvents: [], factVerification: null, qualityEvaluation: null,
    compatibilityEvaluation: null, humanAssessment: null, reviewDecision: null,
    canonicalTarget: { worldId: "w", worldKey: "animals", scopeId: "s", scopeKey: "birds", challengeTypeId: "c", mechanicKey: "read-your-opponent" },
    job: { id: JOB, mechanicKey: "read-your-opponent", worldKey: "animals", scopeKey: "birds", status: "awaiting_review", specVersion: null },
    reviewEligibility: {
      assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false,
      allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: false, approvalBlockers: [], draftBlockers: [],
      quickReview: { eligible: true, reasons: [] },
    },
    draft: {
      prompt: { ar: `سؤال ${id}` },
      answerPayload: { mode: "multiple_choice", options: [{ id: "a", label: { ar: "أ" } }, { id: "b", label: { ar: "ب" } }], correctOptionId: "a" },
    },
    ...over,
  }) as never;

const options = {
  specVersion: 1, limits: { minTargetCount: 1, maxTargetCount: 50, maxBatchGuidanceLength: 1000 },
  engine: { submissionReady: true, blockedCode: null, blockedReason: null },
  worlds: [{ worldKey: "animals", name: "الحيوانات", eligible: true, scopes: [{ scopeKey: "birds", worldKey: "animals", name: "الطيور", eligible: true, mechanics: [{ mechanicKey: "read-your-opponent", eligible: true, boardSlotKeys: [] }] }] }],
  scopes: [], mechanics: [{ mechanicKey: "read-your-opponent", name: "اقرأ خصمك", aliases: [] }],
} as never;

/** A tiny server the pages read and decide against. */
function serve(rows: Record<string, unknown>[], jobs: unknown[] = [job()]) {
  const server = { rows };
  vi.spyOn(api, "getAuthoringOptions").mockResolvedValue(options);
  vi.spyOn(api, "listScopeFamilies").mockResolvedValue({ families: [] } as never);
  vi.spyOn(api, "preflightJob").mockRejectedValue(new Error("offline"));
  vi.spyOn(api, "getJobStatus").mockResolvedValue(jobs[0] as never);
  vi.spyOn(api, "getSpending").mockRejectedValue(new Error("offline"));
  vi.spyOn(api, "listJobs").mockResolvedValue({ items: jobs, nextCursor: null } as never);
  const list = vi.spyOn(api, "listCandidates").mockImplementation(async (params) =>
    server.rows.filter((r) => {
      if (!params.status) return true;
      return ["pending", "approved", "rejected"].includes(params.status) ? r.reviewStatus === params.status : r.status === params.status;
    }) as never,
  );
  const detail = vi.spyOn(api, "getCandidate").mockImplementation(async (id) => server.rows.find((r) => r.candidateId === id) as never);
  vi.spyOn(api, "getOverlapContentItem").mockResolvedValue({ id: "item-1", status: "draft", readiness: { readiness: "limited", blockers: [], warnings: [] } } as never);
  const change = (id: string, over: Record<string, unknown>) => {
    server.rows = server.rows.map((r) => (r.candidateId === id ? { ...r, ...over } : r));
  };
  return { server, list, detail, change };
}

/** Accepting on the question's page: approve, then a draft, then publish. */
function acceptOnServer(change: (id: string, over: Record<string, unknown>) => void) {
  const approve = vi.spyOn(api, "approveCandidate").mockImplementation(async (id) => {
    change(id, { reviewStatus: "approved", reviewRevision: 3, reviewDecision: { decision: "approved", readyPublicationAuthorized: true, revision: 3 } });
    return (await api.getCandidate(id)) as never;
  });
  const draft = vi.spyOn(api, "createCanonicalDraft").mockImplementation(async (id) => {
    change(id, { publishedContentItemId: "item-1", reviewRevision: 4 });
    return { contentItemId: "item-1", status: "draft", alreadyCreated: false } as never;
  });
  const ready = vi.spyOn(api, "publishCandidateReady").mockResolvedValue({ id: "item-1", status: "ready", readiness: { blockers: [], warnings: [] } } as never);
  return { approve, draft, ready };
}

const show = (url: string) => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.history.replaceState(null, "", url);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 5 * 60_000, refetchOnWindowFocus: false } } });
  return render(<QueryClientProvider client={client}><ContentEngineReviewWorkspace /></QueryClientProvider>);
};

const mark = (id: string) => {
  const card = screen.getByTestId(`batch-card-${id}`);
  fireEvent.click(within(card).getByRole("button", { name: "رفض" }));
  fireEvent.click(within(within(card).getByRole("group", { name: "سبب الرفض" })).getAllByRole("button")[0]);
};
const publishAll = () => screen.getByTestId("button-approve-batch");
const statusFilter = () =>
  screen.getAllByRole("combobox").find((select) => within(select).queryByText("كل الحالات")) as HTMLSelectElement;

afterEach(() => {
  vi.restoreAllMocks();
});
const openAndAccept = async () => {
  const card = screen.getByTestId("batch-card-against");
  fireEvent.click(within(card).getByRole("button", { name: "افتحه واقبله" }));
  const bar = await screen.findByTestId("decision-bar");
  expect(within(bar).getByRole("region", { name: WARNING })).toBeInTheDocument();
  await waitFor(() => expect(document.activeElement?.textContent).toContain("سؤال against"));
  const accept = within(bar).getByTestId("button-quick-approve-candidate");
  expect(accept).toBeEnabled();
  expect(accept).toHaveTextContent("اعتماد ونشر");
  fireEvent.click(accept);
};

describe("accepting a contradicted question from its batch", () => {
  it("generator page: opens that question, accepts it, and comes back with the marks", async () => {
    const { change } = serve([row("bad"), row("good"), row("against", against)]);
    const { approve, ready } = acceptOnServer(change);
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({ results: [], approvedCount: 0, failedCount: 0 });
    show("/admin/content-engine");
    await screen.findByTestId("batch-card-bad");
    mark("bad");
    expect(publishAll()).toHaveTextContent("انشر 1 وارفض 1");
    await openAndAccept();
    await waitFor(() => expect(ready).toHaveBeenCalled());
    expect(approve.mock.calls[0][0]).toBe("against");
    fireEvent.click(await screen.findByText("ارجع للدفعة"));
    await screen.findByTestId("batch-card-bad");
    expect(publishAll()).toHaveTextContent("انشر 1 وارفض 1");
    await waitFor(() => expect(screen.queryByTestId("batch-card-against")).toBeNull());
    fireEvent.click(publishAll());
    await waitFor(() => expect(bulk).toHaveBeenCalled());
    expect(bulk.mock.calls[0][0].map((item) => item.candidateId)).toEqual(["good"]);
  });

  it("Review page: the same button opens and focuses the question, and the marks stay", async () => {
    const { change } = serve([row("bad"), row("good"), row("against", against)]);
    const { ready } = acceptOnServer(change);
    show("/admin/content-engine?surface=review");
    await waitFor(() => expect(statusFilter()).toBeTruthy());
    fireEvent.change(statusFilter(), { target: { value: "" } });
    await screen.findByTestId("batch-card-against");
    mark("bad");
    await openAndAccept();
    await waitFor(() => expect(ready).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId("batch-card-against")).toBeNull());
    expect(publishAll()).toHaveTextContent("انشر 1 وارفض 1");
  });

  it("«انشر الكل» over two chunks: every refused card says its own reason, the rest is published, the mark stays", async () => {
    const ids = Array.from({ length: 55 }, (_, index) => `q${index + 1}`);
    serve([...ids.map((id) => row(id)), row("bad")], [job({ targetCount: 56, candidates: { awaiting_review: 56 } })]);
    const why: Record<string, [string, string]> = {
      q2: ["DUPLICATE_HISTORICAL_CONTENT", "فيه سؤال ثاني مثله."],
      q53: ["MENTIONS_ISRAEL", "فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة."],
    };
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockImplementation(async (items) => ({
      results: items.map(({ candidateId }) =>
        why[candidateId]
          ? { candidateId, status: "failed" as const, errorCode: why[candidateId][0], errorMessage: "Fresh screening has blocking findings" }
          : { candidateId, status: "approved" as const },
      ),
      approvedCount: items.filter((item) => !why[item.candidateId]).length,
      failedCount: items.filter((item) => why[item.candidateId]).length,
    }));
    // The rejection itself is refused, so its mark must stay.
    const reject = vi.spyOn(api, "rejectCandidate").mockRejectedValue(new Error("offline"));
    show("/admin/content-engine");
    await screen.findByTestId("batch-card-bad");
    mark("bad");
    expect(publishAll()).toHaveTextContent("انشر 55 وارفض 1");
    fireEvent.click(publishAll());
    await waitFor(() => expect(reject).toHaveBeenCalled());
    expect(bulk.mock.calls.map(([items]) => items.length)).toEqual([50, 5]);
    expect(bulk.mock.calls.flatMap(([items]) => items.map((item) => item.candidateId))).toEqual(ids);
    for (const [id, [, words]] of Object.entries(why))
      expect(await within(screen.getByTestId(`batch-card-${id}`)).findByText(`فشل: ${words}`)).toBeInTheDocument();
    expect(within(screen.getByTestId("batch-card-q1")).getByText("تم الاعتماد والنشر")).toBeInTheDocument();
    expect(within(screen.getByTestId("batch-card-q55")).getByText("تم الاعتماد والنشر")).toBeInTheDocument();
    await waitFor(() => expect(publishAll()).toHaveTextContent("وارفض 1"));
  });
});

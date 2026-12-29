import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@/features/content-engine-review/api";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import { batchPhase } from "@/features/content-engine-review/batch-results";
import { BatchSubmissionPanel } from "@/features/content-engine-review/batch-submission-panel";
import { ContentEngineReviewWorkspace } from "@/features/content-engine-review/content-engine-review-workspace";
import {
  batchProblemSentence,
  creditNoticeSentence,
  engineBlockerSentence,
  shortfallSentence,
} from "@/features/content-engine-review/engine-blockers";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * The owner's flow, Phase A (2026-12-16): a finished batch is reviewed on the
 * page that started it, whatever review state its candidates are in.
 */
const JOB = "671000000000000000000001";

const job = (over: Partial<api.EngineJobStatus> = {}): api.EngineJobStatus => ({
  jobId: JOB,
  worldKey: "animals",
  scopeKey: "birds",
  mechanicKey: "bomb",
  targetCount: 15,
  status: "awaiting_review",
  pipelineStage: "awaiting_review",
  attempts: 1,
  cancellationRequested: false,
  awaitingReviewReason: "PHASE_1C_EVALUATION_COMPLETE",
  lastError: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  candidates: { awaiting_review: 2 },
  spentMicros: 0,
  spentSar: 0,
  outstandingReservedMicros: 0,
  providerCalls: 1,
  ...over,
});

const candidate = (id: string, over: Partial<ReviewCandidate> = {}): ReviewCandidate =>
  ({
    id,
    candidateId: id,
    jobId: JOB,
    status: "awaiting_review",
    reviewStatus: "pending",
    reviewRevision: 2,
    publishedContentItemId: null,
    mediaPlan: [],
    findings: [],
    reviewEligibility: {
      approvalBlockers: [],
      allowedFactualOverrideCodes: [],
      quickReview: { eligible: true, reasons: [] },
    },
    draft: {
      prompt: { ar: `سؤال ${id}` },
      answerPayload: {
        mode: "multiple_choice",
        options: [{ id: "a", label: { ar: "جواب" } }],
        correctOptionId: "a",
      },
    },
    ...over,
  }) as unknown as ReviewCandidate;

const options = {
  specVersion: 1,
  limits: { minTargetCount: 1, maxTargetCount: 50, maxBatchGuidanceLength: 1000 },
  engine: { submissionReady: true, blockedCode: null, blockedReason: null },
  worlds: [
    {
      worldKey: "animals",
      name: "الحيوانات",
      eligible: true,
      scopes: [
        {
          scopeKey: "birds",
          worldKey: "animals",
          name: "الطيور",
          eligible: true,
          mechanics: [{ mechanicKey: "bomb", eligible: true, boardSlotKeys: [] }],
        },
      ],
    },
  ],
  scopes: [],
  mechanics: [{ mechanicKey: "bomb", name: "القنبلة", aliases: [] }],
} as unknown as api.EngineAuthoringOptions;

const newClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

function openPage(jobs: api.EngineJobStatus[], candidates: ReviewCandidate[] = []) {
  const listJobs = vi.spyOn(api, "listJobs").mockResolvedValue({ items: jobs, nextCursor: null });
  const listCandidates = vi
    .spyOn(api, "listCandidates")
    .mockImplementation(async (params) => (params.jobId ? candidates : []));
  render(
    <QueryClientProvider client={newClient()}>
      <ContentEngineReviewWorkspace />
    </QueryClientProvider>,
  );
  return { listJobs, listCandidates };
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/admin/content-engine");
  vi.restoreAllMocks();
  vi.spyOn(api, "getAuthoringOptions").mockResolvedValue(options);
  vi.spyOn(api, "listScopeFamilies").mockResolvedValue({ families: [] } as never);
  vi.spyOn(api, "preflightJob").mockRejectedValue(new Error("offline"));
  vi.spyOn(api, "getJobStatus").mockResolvedValue(job());
  vi.spyOn(api, "getSpending").mockRejectedValue(new Error("offline"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("pictures the library saved a search for", () => {
  const withPicture = (id: string, provider: string, acquisition = "retrieve", mimetype = "image/jpeg") =>
    candidate(id, {
      mediaPlan: [
        {
          slotKey: "item-image",
          purpose: "gameplay",
          required: true,
          status: "resolved",
          asset: { url: `/uploads/${id}.jpg`, mimetype },
          provenance: { acquisition, provider },
        },
      ],
    } as Partial<ReviewCandidate>);

  it("counts them beside the batch, leaving out drawings and sounds", async () => {
    openPage(
      [job()],
      [
        withPicture("a", "media-library", "upload"),
        withPicture("b", "media-library", "upload"),
        withPicture("c", "brave-search"),
        withPicture("d", "akwaan-composer", "generate"),
        withPicture("e", "itunes-preview", "retrieve", "audio/mpeg"),
      ],
    );
    expect(await screen.findByTestId("batch-block-library")).toHaveTextContent(
      "صور من المكتبة: 2 من 3 (بدون بحث)",
    );
  });

  it("says nothing for a batch with no such picture", async () => {
    openPage([job()], [candidate("a")]);
    await screen.findByText("سؤال a");
    expect(screen.queryByTestId("batch-block-library")).not.toBeInTheDocument();
  });
});

describe("a batch waiting for its turn", () => {
  const old = new Date(Date.now() - 60 * 60_000).toISOString();

  it("shows «بالدور» with its place, however long it waits, and can be cancelled", async () => {
    const waiting = job({ status: "queued", pipelineStage: "pending", queuePosition: 2, candidates: {}, updatedAt: old });
    openPage([waiting]);
    const block = await screen.findByTestId(`batch-block-${JOB}`);
    expect(within(block).getByTestId("batch-block-state")).toHaveTextContent("بالدور (2)");
    expect(block).toHaveTextContent("تقدر تقفل الصفحة");
    const cancel = vi.spyOn(api, "cancelJob").mockResolvedValue(true);
    fireEvent.click(within(block).getByRole("button", { name: "ألغها" }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(JOB));
  });

  it("still calls a quiet batch with no turn stalled", () => {
    expect(batchPhase(job({ status: "queued", queuePosition: null, createdAt: old, updatedAt: old }))).toBe("stalled");
  });
});

describe("a finished batch on the generator page", () => {
  it("opens on the generator and shows the batch's cards with no status filter", async () => {
    const { listCandidates } = openPage([job()], [candidate("c1"), candidate("c2")]);
    const block = await screen.findByTestId(`batch-block-${JOB}`);
    expect(screen.getByTestId("surface-tab-generate")).toHaveAttribute("aria-pressed", "true");
    expect(within(block).getByTestId("batch-card-c1")).toBeInTheDocument();
    expect(within(block).getByTestId("batch-card-c2")).toBeInTheDocument();
    await waitFor(() => expect(block).toHaveTextContent("الحيوانات · الطيور · القنبلة · 15 أسئلة"));
    expect(listCandidates).toHaveBeenCalledWith({ jobId: JOB });
    expect(screen.queryByLabelText("الحالة")).toBeNull();
  });

  it("puts every pending state in one block, and the engine's own rejects in the count only", async () => {
    openPage(
      [job()],
      [
        candidate("human"),
        candidate("checks", {
          status: "generated",
          reviewEligibility: { quickReview: { eligible: false, reasons: ["x"] } } as never,
        }),
        candidate("facts", {
          status: "fact_blocked",
          reviewEligibility: { quickReview: { eligible: false, reasons: ["تعارض"] } } as never,
        }),
        candidate("dropped", { status: "screened_reject" }),
      ],
    );
    const block = await screen.findByTestId(`batch-block-${JOB}`);
    expect(within(block).getByTestId("batch-card-human")).toBeInTheDocument();
    expect(within(block).getByTestId("batch-card-facts")).toBeInTheDocument();
    const checks = within(block).getByTestId("batch-card-checks");
    expect(within(checks).getByTestId("batch-card-checking")).toHaveTextContent("يفحص…");
    expect(within(checks).getByRole("button", { name: /رفض/ })).toBeDisabled();
    expect(within(block).queryByTestId("batch-card-dropped")).toBeNull();
    expect(within(block).getByTestId("batch-block-decided")).toHaveTextContent("1 استبعدها المحرك");
  });

  it("does not call a candidate «يفحص…» forever once its batch is long over", async () => {
    const old = new Date(Date.now() - 60 * 60_000).toISOString();
    openPage(
      [job({ createdAt: old, updatedAt: old })],
      [candidate("stuck", {
        status: "generated",
        reviewEligibility: { quickReview: { eligible: false, reasons: ["ما كمل الفحص"] } } as never,
      })],
    );
    const card = await screen.findByTestId("batch-card-stuck");
    expect(within(card).queryByTestId("batch-card-checking")).toBeNull();
    expect(card).toHaveTextContent("ما كمل الفحص");
  });

  it("folds itself once everything is decided, and stays on the page", async () => {
    let rows = [candidate("c1")];
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockImplementation(async () => {
      rows = [candidate("c1", { reviewStatus: "approved", publishedContentItemId: "item-1" })];
      return { results: [{ candidateId: "c1", status: "approved" }], approvedCount: 1, failedCount: 0 };
    });
    vi.spyOn(api, "listJobs").mockResolvedValue({ items: [job()], nextCursor: null });
    vi.spyOn(api, "listCandidates").mockImplementation(async (params) => (params.jobId ? rows : []));
    render(
      <QueryClientProvider client={newClient()}>
        <ContentEngineReviewWorkspace />
      </QueryClientProvider>,
    );
    const block = await screen.findByTestId(`batch-block-${JOB}`);
    expect(block).toHaveAttribute("open");
    fireEvent.click(within(block).getByTestId("button-approve-batch"));
    await waitFor(() =>
      expect(within(block).getByTestId("batch-block-state")).toHaveTextContent("تم: 1 منشور · 0 مرفوض"),
    );
    expect(block).not.toHaveAttribute("open");
    expect(block).toBeInTheDocument();
  });

  it("leaves out a recent batch that was already decided, and any batch older than a day", async () => {
    const { listCandidates } = openPage(
      [
        job(),
        job({ jobId: "old", createdAt: new Date(Date.now() - 25 * 60 * 60_000).toISOString() }),
      ],
      [candidate("c1", { reviewStatus: "rejected" })],
    );
    await waitFor(() => expect(listCandidates).toHaveBeenCalledWith({ jobId: JOB }));
    expect(listCandidates).not.toHaveBeenCalledWith({ jobId: "old" });
    expect(screen.queryByTestId(/^batch-block-/)).toBeNull();
  });

  it("says why a batch stopped in one plain line, never the code", async () => {
    openPage([
      job({
        candidates: {},
        awaitingReviewReason: "SEARCH_CREDITS_EXHAUSTED",
        status: "leased",
        pipelineStage: "generated",
      }),
    ]);
    expect(await screen.findByTestId("batch-block-state")).toHaveTextContent("نفحص الأسئلة… 0 من 15");
    expect(batchProblemSentence(job())).toBeNull();
    const spent = batchProblemSentence(job({ awaitingReviewReason: "SEARCH_CREDITS_EXHAUSTED" }));
    expect(spent).toContain("اشحن الرصيد");
    for (const lastError of ["attempt limit reached after lease expiry", "Something odd in English", null]) {
      const line = batchProblemSentence(job({ status: "failed", lastError }));
      expect(line).toBeTruthy();
      expect(line).not.toMatch(/[A-Z]{3,}|attempt|odd/);
    }
  });

  it("says honestly how many it made and what was missing", async () => {
    const shortfall = { target: 15, produced: 13, reason: "missing_picture", stoppedBy: null } as const;
    openPage([job({ shortfall })], [candidate("c1")]);
    const line = await screen.findByTestId("batch-block-shortfall");
    await waitFor(() => expect(line).toHaveTextContent("ولّدنا 13 من 15 — صور الطيور ناقصة"));
    expect(shortfallSentence({ ...shortfall, reason: "duplicate", stoppedBy: "budget" }, "الطيور")).toBe(
      "ولّدنا 13 من 15 — الباقي مكرر، والميزانية ما تكفي نعوّضها",
    );
    expect(shortfallSentence({ ...shortfall, reason: "missing_audio" }, null)).toBe("ولّدنا 13 من 15 — أصوات ناقصة");
    expect(
      shortfallSentence({ target: 10, produced: 4, reason: "used_up", stoppedBy: "used_up" }, "أغاني عراقية"),
    ).toBe("ولّدنا 4 من 10 — خلصت الأغاني الحقيقية");
    expect(shortfallSentence(null, "الطيور")).toBeNull();
  });

  it("names the service that ran out and asks for a top-up, not «صور ناقصة»", async () => {
    const shortfall = { target: 20, produced: 1, reason: "missing_picture", stoppedBy: "service_down" } as const;
    openPage(
      [job({ shortfall, creditNotices: [{ service: "serper", state: "spent" }] })],
      [candidate("c1")],
    );
    const line = await screen.findByTestId("batch-block-shortfall");
    expect(line).toHaveTextContent("ولّدنا 1 من 20 — رصيد Serper خلص");
    expect(line).not.toHaveTextContent("ناقصة");
    expect(screen.getByTestId("batch-block-credit")).toHaveTextContent("اشحن الرصيد من لوحة Serper");
    // Repeats are repeats, whatever ran out beside them.
    expect(
      shortfallSentence({ ...shortfall, reason: "duplicate", stoppedBy: null }, null, [
        { service: "serper", state: "spent" },
      ]),
    ).toBe("ولّدنا 1 من 20 — الباقي مكرر");
  });

  it("says what else the batch met, such as a site that did not answer", async () => {
    openPage([job({ notes: ["متجر أبل ما رد علينا"] })], [candidate("c1")]);
    expect(await screen.findByTestId("batch-block-note")).toHaveTextContent("متجر أبل ما رد علينا");
  });

  it("says a balance ran out even when the batch is not short", async () => {
    openPage([job({ creditNotices: [{ service: "openrouter", state: "spent" }] })], [candidate("c1")]);
    expect(await screen.findByTestId("batch-block-credit")).toHaveTextContent("اشحن الرصيد من لوحة OpenRouter");
  });

  it("speaks of a low balance only when the batch lost questions", () => {
    const low = [{ service: "openrouter", state: "low" }] as const;
    expect(creditNoticeSentence(low, false)).toBeNull();
    expect(creditNoticeSentence(low, true)).toContain("رصيد OpenRouter قليل");
    // Spent is worse than low: one line, not two.
    expect(creditNoticeSentence([...low, { service: "openrouter", state: "spent" }], true)).not.toContain("قليل");
    expect(creditNoticeSentence(undefined, true)).toBeNull();
  });

  it("names the real search service when a batch is refused for its balance", () => {
    const refused = (reason: string) => batchProblemSentence(job({ awaitingReviewReason: reason }));
    expect(refused("SEARCH_CREDITS_EXHAUSTED: serper")).toContain("Serper");
    expect(refused("SEARCH_CREDITS_EXHAUSTED: serper")).not.toContain("Brave");
    expect(refused("SEARCH_CREDITS_EXHAUSTED: brave")).toContain("Brave");
    expect(refused("SEARCH_CREDITS_EXHAUSTED")).not.toMatch(/Brave|Serper/);
    expect(
      engineBlockerSentence("SEARCH_CREDITS_EXHAUSTED", "SEARCH_CREDITS_EXHAUSTED: Serper balance is spent"),
    ).toContain("Serper");
    expect(
      batchProblemSentence(job({ status: "failed", lastError: "OpenRouter responded 402: Insufficient credits" })),
    ).toContain("اشحن الرصيد من لوحة OpenRouter");
  });

  it("shows what the batch cost, from the ledger", async () => {
    openPage([job({ spentSar: 1.7512 })], [candidate("c1")]);
    expect(await screen.findByTestId("batch-block-cost")).toHaveTextContent("1.75 ر.س");
  });

  it("says nothing of a shortfall for a batch that made all it was asked", async () => {
    openPage([job({ shortfall: null })], [candidate("c1")]);
    await screen.findByTestId("batch-card-c1");
    expect(screen.queryByTestId("batch-block-shortfall")).toBeNull();
  });

  it("hides AI scores, compatibility and overrides in a detail opened from here, not in the full review", async () => {
    const full = candidate("c1", {
      qualityEvaluation: { recommendation: "PASS", scores: { unambiguity: 4 } },
      compatibilityEvaluation: { ok: true },
      factualClaims: [],
      reviewEvents: [],
      authoring: {},
      reviewEligibility: {
        approvalBlockers: [],
        allowedFactualOverrideCodes: [],
        quickReview: { eligible: false, reasons: ["مراجعة"] },
      } as never,
    });
    vi.spyOn(api, "getCandidate").mockResolvedValue(full);
    openPage([job()], [full]);
    fireEvent.click(within(await screen.findByTestId("batch-card-c1")).getByText("تفاصيل"));
    const summary = await screen.findByTestId("automated-assessment-summary");
    expect(summary).not.toHaveTextContent("توصية تقييم الجودة");
    expect(screen.queryByText("التوافق")).toBeNull();
    expect(screen.queryByTestId("factual-override-section")).toBeNull();

    fireEvent.click(screen.getByText("المراجعة الكاملة"));
    expect(screen.getByTestId("automated-assessment-summary")).toHaveTextContent("توصية تقييم الجودة");
    expect(screen.getByText("التوافق")).toBeInTheDocument();
    expect(screen.getByTestId("factual-override-section")).toBeInTheDocument();
  });

  it("keeps a rejection mark through «تفاصيل» and back", async () => {
    const row = candidate("c1", { factualClaims: [], reviewEvents: [], authoring: {} });
    vi.spyOn(api, "getCandidate").mockResolvedValue(row);
    openPage([job()], [row]);
    const card = await screen.findByTestId("batch-card-c1");
    fireEvent.click(card);
    fireEvent.click(within(card).getByRole("button", { name: "مكرر" }));
    fireEvent.click(within(card).getByText("تفاصيل"));
    fireEvent.click(await screen.findByText("ارجع للدفعة"));
    const again = await screen.findByTestId("batch-card-c1");
    expect(within(again).getByRole("button", { name: "مكرر" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("polling", () => {
  it("polls while a batch runs and stops when none does", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const running = job({ status: "leased", pipelineStage: "context_resolved", candidates: { generated: 9 } });
    const { listJobs } = openPage([running], [candidate("c1")]);
    expect(await screen.findByTestId("batch-block-state")).toHaveTextContent("نولّد… 9 من 15");
    const before = listJobs.mock.calls.length;
    await vi.advanceTimersByTimeAsync(2_600);
    expect(listJobs.mock.calls.length).toBeGreaterThan(before);

    listJobs.mockResolvedValue({ items: [job()], nextCursor: null });
    await vi.advanceTimersByTimeAsync(2_600);
    await screen.findByTestId("batch-card-c1");
    const settled = listJobs.mock.calls.length;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(listJobs.mock.calls.length).toBe(settled);
  });

  it("treats a batch with no progress for a quarter hour as stalled, not running", () => {
    const old = new Date(Date.now() - 16 * 60_000).toISOString();
    expect(batchPhase(job({ status: "leased", createdAt: old, updatedAt: old }))).toBe("stalled");
    expect(batchPhase(job({ status: "leased", createdAt: old }))).toBe("running");
  });
});

describe("the five rejection reasons", () => {
  const show = (rows: ReviewCandidate[]) =>
    render(<BatchQuickReview candidates={rows} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);

  it("records each reason's code and explanation, and publishes only the unmarked card", async () => {
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue({} as never);
    const approve = vi
      .spyOn(api, "bulkApproveAndPublishCandidates")
      .mockResolvedValue({ results: [], approvedCount: 0, failedCount: 0 });
    show(["keep", "r1", "r2", "r3", "r4", "r5"].map((id) => candidate(id)));
    const tap = (id: string, label: string) => {
      const card = screen.getByTestId(`batch-card-${id}`);
      fireEvent.click(card);
      const chips = within(card).getByRole("group", { name: "سبب الرفض" });
      expect(within(chips).getAllByRole("button").map((chip) => chip.textContent)).toEqual([
        "مكرر",
        "ممل",
        "غامض",
        "سهل",
        "معلومة غلط",
      ]);
      fireEvent.click(within(chips).getByRole("button", { name: label }));
    };
    tap("r1", "مكرر");
    tap("r2", "ممل");
    tap("r3", "غامض");
    tap("r4", "سهل");
    tap("r5", "معلومة غلط");
    fireEvent.click(screen.getByTestId("button-approve-batch"));
    await waitFor(() => expect(reject).toHaveBeenCalledTimes(5));
    expect(reject.mock.calls).toEqual([
      ["r1", { expectedRevision: 2, reasonCode: "DUPLICATE" }],
      ["r2", { expectedRevision: 2, reasonCode: "LOW_QUALITY", explanation: "ممل" }],
      ["r3", { expectedRevision: 2, reasonCode: "LOW_QUALITY", explanation: "غامض" }],
      ["r4", { expectedRevision: 2, reasonCode: "LOW_QUALITY", explanation: "سهل" }],
      ["r5", { expectedRevision: 2, reasonCode: "FACTUAL_ERROR" }],
    ]);
    expect(approve).toHaveBeenCalledTimes(1);
    expect(approve.mock.calls[0][0].map((item) => item.candidateId)).toEqual(["keep"]);
  });

  it("takes the mark off when the card is tapped again", () => {
    show([candidate("c1")]);
    const card = screen.getByTestId("batch-card-c1");
    fireEvent.click(card);
    fireEvent.click(within(card).getByRole("button", { name: "ممل" }));
    expect(screen.getByTestId("button-approve-batch")).toHaveTextContent("انشر 0 وارفض 1");
    fireEvent.click(card);
    expect(screen.getByTestId("button-approve-batch")).toHaveTextContent("انشر الكل (1)");
    expect(within(card).queryByRole("group", { name: "سبب الرفض" })).toBeNull();
  });

  it("keeps the mark when the rejection fails, so the next press cannot publish the card", async () => {
    vi.spyOn(api, "rejectCandidate").mockRejectedValue(new Error("offline"));
    const approve = vi.spyOn(api, "bulkApproveAndPublishCandidates");
    show([candidate("c1")]);
    const card = screen.getByTestId("batch-card-c1");
    fireEvent.click(card);
    fireEvent.click(within(card).getByRole("button", { name: "مكرر" }));
    fireEvent.click(screen.getByTestId("button-approve-batch"));
    expect(await within(card).findByText("فشل: ما انحفظ القرار. تأكد من النت وجرّب مرة ثانية.")).toBeInTheDocument();
    expect(screen.getByTestId("button-approve-batch")).toHaveTextContent("انشر 0 وارفض 1");
    expect(approve).not.toHaveBeenCalled();
  });
});

describe("why a card did not go through", () => {
  const show = (rows: ReviewCandidate[]) =>
    render(<BatchQuickReview candidates={rows} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);

  it("says a refused accept in the owner's words", async () => {
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [
        { candidateId: "c1", status: "failed", errorCode: "DUPLICATE_HISTORICAL_CONTENT", errorMessage: "Fresh screening has blocking findings" },
        { candidateId: "c2", status: "failed", errorCode: "TOP5_RANKS_INVALID", errorMessage: "Fresh screening has blocking findings" },
      ],
      approvedCount: 0,
      failedCount: 2,
    });
    show([candidate("c1"), candidate("c2")]);
    fireEvent.click(screen.getByTestId("button-approve-batch"));
    expect(await screen.findByText("فشل: فيه سؤال ثاني مثله.")).toBeInTheDocument();
    expect(screen.getByText("فشل: ما عدّى الفحص الأخير قبل النشر.")).toBeInTheDocument();
    expect(screen.queryByText(/Fresh|TOP5/)).toBeNull();
  });

  it("says a refused rejection as one, whatever the server's English", async () => {
    vi.spyOn(api, "rejectCandidate").mockRejectedValue({
      response: { status: 409, data: { message: "Candidate already created a canonical draft", error: "Conflict" } },
    });
    show([candidate("c1")]);
    const card = screen.getByTestId("batch-card-c1");
    fireEvent.click(card);
    fireEvent.click(within(card).getByRole("button", { name: "ممل" }));
    fireEvent.click(screen.getByTestId("button-approve-batch"));
    expect(await within(card).findByText("فشل: ما انحفظ الرفض.")).toBeInTheDocument();
  });
});

describe("the clean generator form", () => {
  const openForm = () =>
    render(
      <QueryClientProvider client={newClient()}>
        <BatchSubmissionPanel />
      </QueryClientProvider>,
    );

  it("keeps five fields out and every technical one in a single closed disclosure", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue({
      resolvable: true,
      pricingConfigured: true,
      liveProviderEnabled: true,
      engineEnabled: true,
      planDigest: "d",
      totalEstimatedSar: 0.3,
      budget: { periodKey: "2026-12", capMicros: 1, spentMicros: 0, reservedMicros: 0, availableMicros: 1 },
    });
    openForm();
    const results = await screen.findByTestId("preflight-results");
    const technical = screen.getByTestId("technical-details");
    expect(technical).not.toHaveAttribute("open");
    expect(technical).toContainElement(results);
    expect(technical).toContainElement(screen.getByTestId("family-picker"));
    const panel = screen.getByTestId("batch-submission-panel");
    expect(panel.querySelectorAll("details")).toHaveLength(1);
    for (const id of ["select-world", "select-scope", "select-mechanic", "input-target-count", "textarea-batch-guidance", "button-submit-job"])
      expect(technical).not.toContainElement(screen.getByTestId(id));
    const visible = panel.cloneNode(true) as HTMLElement;
    visible.querySelector("details")?.remove();
    expect(visible.textContent).not.toMatch(/القانوني|المحاسبي|المزود|نموذج|استكشاف/);
  });

  it("shows one plain line for a blocker and keeps its code in the disclosure", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue({
      resolvable: true,
      submissionReady: false,
      pricingConfigured: true,
      liveProviderEnabled: true,
      engineEnabled: true,
      blockedCode: "MONTHLY_BUDGET_EXCEEDED",
      blockedReason: "MONTHLY_BUDGET_EXCEEDED: cap reached",
      budget: { periodKey: "2026-12", capMicros: 1, spentMicros: 1, reservedMicros: 0, availableMicros: 0 },
    });
    openForm();
    const line = await screen.findByTestId("preflight-blocking-diagnostic");
    expect(line).toHaveTextContent("ميزانية الشهر ما تكفي هذي الدفعة");
    expect(line).not.toHaveTextContent("MONTHLY_BUDGET_EXCEEDED");
    expect(screen.getByTestId("blocker-technical")).toHaveTextContent("MONTHLY_BUDGET_EXCEEDED");
    expect(screen.getByTestId("button-submit-job")).toBeDisabled();
  });
});

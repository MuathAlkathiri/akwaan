import { ReactNode } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/content-engine-review/api";
import { fillRow, rowIntent } from "@/features/content-engine-review/inventory-fill";
import { InventoryPanel, rowProgress } from "@/features/content-engine-review/inventory-panel";
import { budgetUsage, worldNeed } from "@/features/content-engine-review/engine-overview";

const playersLeftState = vi.hoisted(() => ({ data: undefined as unknown }));
vi.mock("@/features/dashboard/players-left", async (original) => ({
  ...(await original<typeof import("@/features/dashboard/players-left")>()),
  usePlayersLeft: () => ({ isPending: false, isError: false, data: playersLeftState.data }),
}));

const worldSummary = (patch: Partial<api.EngineWorldSummary> = {}): api.EngineWorldSummary => ({
  worldKey: "anime",
  worldId: "w-anime",
  worldName: "عالم الأنمي",
  cells: 10,
  emptyCells: 2,
  belowTarget: 5,
  fullCells: 3,
  unreadableCells: 0,
  shortfall: 240,
  approvedTotal: 360,
  awaitingReview: 4,
  runningJobs: 1,
  stalledJobs: 0,
  unreadableScopes: 0,
  ...patch,
});

const target = { worldKey: "anime", scopeKey: "aot", mechanicKey: "ryo" };

const preflight = (overrides: Partial<api.EnginePreflight> = {}) =>
  ({
    resolvable: true,
    submissionReady: true,
    pricingConfigured: true,
    withinBatchCap: true,
    withinMonthlyBudget: true,
    planDigest: "plan-1",
    totalEstimatedSar: 0.8,
    ...overrides,
  }) as api.EnginePreflight;

const httpError = (status: number, code?: string) =>
  Object.assign(new Error(`status ${status}`), {
    response: { status, data: { code, message: code ?? "x" } },
  });

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("«عبّي 20»", () => {
  it("prices the batch, submits the priced plan with one intent, runs it and spends the intent", async () => {
    const pre = vi.spyOn(api, "preflightJob").mockResolvedValue(preflight());
    const submit = vi.spyOn(api, "submitJob").mockResolvedValue({ jobId: "job-1", created: true, contextHash: "c" });
    const run = vi.spyOn(api, "runJob").mockResolvedValue({ jobId: "job-1", alreadyRunning: false });
    const intent = rowIntent(target);

    const outcome = await fillRow(target, 20, { batchGuidance: "  ركّز  " });

    expect(outcome).toEqual({ kind: "started", jobId: "job-1", alreadyRunning: false });
    const sent = pre.mock.calls[0][0];
    expect(sent).toMatchObject({ ...target, targetCount: 20, batchIntentId: intent, batchGuidance: "ركّز" });
    expect(submit).toHaveBeenCalledWith({ ...sent, planDigest: "plan-1" });
    expect(run).toHaveBeenCalledWith("job-1");
    expect(rowIntent(target)).not.toBe(intent);
  });

  it("submits nothing when the preflight would not allow it, and says why in Arabic", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(
      preflight({ submissionReady: false, pricingConfigured: false, blockedCode: "PRICING_NOT_CONFIGURED", blockedReason: "PRICING_NOT_CONFIGURED: no rate" }),
    );
    const submit = vi.spyOn(api, "submitJob");
    const intent = rowIntent(target);

    const outcome = await fillRow(target, 20, {});

    expect(submit).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ kind: "blocked", code: "PRICING_NOT_CONFIGURED" });
    expect(outcome.kind === "blocked" && outcome.sentence).toContain("سعر النموذج غير معروف");
    expect(rowIntent(target)).toBe(intent);
  });

  it("over the batch cap is a blocker even without a code", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight({ withinBatchCap: false }));
    const submit = vi.spyOn(api, "submitJob");
    const outcome = await fillRow(target, 20, {});
    expect(submit).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ kind: "blocked", code: "BATCH_CAP_EXCEEDED" });
  });

  it("keeps the intent when the submit outcome is unknown, so a retry is the same batch", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight());
    const submit = vi.spyOn(api, "submitJob").mockRejectedValueOnce(httpError(502));
    const first = await fillRow(target, 20, {});
    expect(first.kind).toBe("unknown");

    submit.mockResolvedValueOnce({ jobId: "job-1", created: false, contextHash: "c" });
    vi.spyOn(api, "getJobStatus").mockResolvedValue({ jobId: "job-1", status: "queued", cancellationRequested: false } as api.EngineJobStatus);
    vi.spyOn(api, "runJob").mockResolvedValue({ jobId: "job-1", alreadyRunning: true });
    await fillRow(target, 20, {});
    expect(submit.mock.calls[0][0].batchIntentId).toBe(submit.mock.calls[1][0].batchIntentId);
  });

  it("prices again once when the plan drifts between preflight and submit", async () => {
    const pre = vi.spyOn(api, "preflightJob").mockResolvedValueOnce(preflight()).mockResolvedValueOnce(preflight({ planDigest: "plan-2" }));
    const submit = vi
      .spyOn(api, "submitJob")
      .mockRejectedValueOnce(httpError(409, "PREFLIGHT_PLAN_DRIFT"))
      .mockResolvedValueOnce({ jobId: "job-2", created: true, contextHash: "c" });
    vi.spyOn(api, "runJob").mockResolvedValue({ jobId: "job-2", alreadyRunning: false });
    const outcome = await fillRow(target, 20, {});
    expect(pre).toHaveBeenCalledTimes(2);
    expect(submit.mock.calls[1][0].planDigest).toBe("plan-2");
    expect(outcome).toMatchObject({ kind: "started", jobId: "job-2" });
  });

  it("does not run a matching batch that already finished", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight());
    vi.spyOn(api, "submitJob").mockResolvedValue({ jobId: "job-old", created: false, contextHash: "c" });
    vi.spyOn(api, "getJobStatus").mockResolvedValue({ jobId: "job-old", status: "completed", cancellationRequested: false } as api.EngineJobStatus);
    const run = vi.spyOn(api, "runJob");
    expect(await fillRow(target, 20, {})).toEqual({ kind: "existing", jobId: "job-old" });
    expect(run).not.toHaveBeenCalled();
  });
});

const job = (overrides: Partial<NonNullable<api.EngineInventoryRow["latestJob"]>> = {}) => ({
  jobId: "job-1",
  status: "leased" as const,
  phase: "running" as const,
  generated: 7,
  targetCount: 20,
  stalled: false,
  resumable: false,
  lastError: null,
  createdAt: null,
  lastProgressAt: null,
  ...overrides,
});

const row = (overrides: Partial<api.EngineInventoryRow> = {}): api.EngineInventoryRow => ({
  worldKey: "anime",
  scopeKey: "aot",
  scopeName: "هجوم العمالقة",
  mechanicKey: "ryo",
  mechanicName: "اقرأ خصمك",
  approved: 3,
  unreadableReason: null,
  awaitingReview: 0,
  latestJob: null,
  ...overrides,
});

describe("inventory row progress", () => {
  it("speaks the row's state the way the owner reads it", () => {
    expect(rowProgress(row({ latestJob: job() }))?.text).toBe("جارٍ التوليد… 7 من 20");
    expect(rowProgress(row({ latestJob: job({ phase: "stalled", stalled: true }) }))?.text).toBe("توقف التوليد عند 7 من 20");
    const failed = rowProgress(
      row({ latestJob: job({ phase: "failed", status: "failed", lastError: { code: "PROVIDER_TIMEOUT", message: "المزوّد ما رد في الوقت.", fix: null, raw: "timeout" } }) }),
    );
    expect(failed).toEqual({ tone: "failed", text: "فشل التوليد — المزوّد ما رد في الوقت." });
    expect(rowProgress(row({ latestJob: job({ phase: "done", status: "completed" }) }))).toBeNull();
  });
});

/** The table shows counts; a cell's fill controls open when it is pressed. */
async function openCell(id = "anime/aot/ryo") {
  fireEvent.click(await screen.findByTestId(`inventory-cell-${id}`));
  return screen.findByTestId(`inventory-row-${id}`);
}

let acceptanceData: api.EngineAcceptance | null = null;

function renderPanel(inventory: api.EngineInventory, onOpenReview = vi.fn()) {
  const acceptance = acceptanceData;
  acceptanceData = null;
  vi.spyOn(api, "getAcceptance").mockImplementation(() =>
    acceptance ? Promise.resolve(acceptance) : Promise.reject(new Error("not deployed")),
  );
  vi.spyOn(api, "getAuthoringOptions").mockResolvedValue({
    limits: { minTargetCount: 1, maxTargetCount: 25, maxBatchGuidanceLength: 1000 },
    worlds: [
      { worldKey: "football", name: "عالم كرة القدم", eligible: true, scopes: [] },
      { worldKey: "anime", name: "عالم الأنمي", eligible: true, scopes: [] },
      { worldKey: "retired", name: "عالم قديم", eligible: false, scopes: [] },
    ],
    scopes: [],
    mechanics: [],
  } as unknown as api.EngineAuthoringOptions);
  vi.spyOn(api, "getInventory").mockResolvedValue(inventory);
  vi.spyOn(api, "getEngineBudget").mockResolvedValue({
    periodKey: "2026-12",
    capMicros: 25_000_000,
    spentMicros: 21_000_000,
    reservedMicros: 1_000_000,
  });
  vi.spyOn(api, "getInventorySummary").mockResolvedValue({
    generatedAt: "2026-12-05T00:00:00Z",
    target: 60,
    worlds: [
      worldSummary(),
      worldSummary({ worldKey: "football", worldId: "w-fb", worldName: "عالم كرة القدم", emptyCells: 0, belowTarget: 0, fullCells: 8, shortfall: 0, runningJobs: 0, awaitingReview: 0 }),
    ],
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const Wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  render(<InventoryPanel onOpenReview={onOpenReview} />, { wrapper: Wrapper });
  return onOpenReview;
}

const inventory = (rows: api.EngineInventoryRow[], overrides: Partial<api.EngineInventory> = {}): api.EngineInventory => ({
  worldKey: null,
  generatedAt: "2026-12-05T00:00:00Z",
  stallThresholdMinutes: 15,
  engine: { submissionReady: true, problem: null },
  limits: { minTargetCount: 1, maxTargetCount: 40 },
  rows,
  unreadable: [],
  ...overrides,
});

describe("engine overview", () => {
  it("says what a World still needs, and what the month has cost", () => {
    expect(worldNeed(worldSummary())).toEqual({ label: "ينقصه 240 سؤال", tone: "failed" });
    expect(worldNeed(worldSummary({ emptyCells: 0 })).tone).toBe("pending");
    expect(worldNeed(worldSummary({ shortfall: 0 })).label).toBe("كافي");
    expect(worldNeed(worldSummary({ cells: 3, unreadableCells: 3 })).label).toBe("تعذّر العد");
    expect(worldNeed(worldSummary({ cells: 0 })).label).toBe("ما فيه خانات");
    expect(budgetUsage({ periodKey: "x", capMicros: 10, spentMicros: 6, reservedMicros: 2 })).toBeCloseTo(0.8);
    expect(budgetUsage({ periodKey: "x", capMicros: 0, spentMicros: 6, reservedMicros: 0 })).toBe(0);
  });

  it("lists every World poorest first with its players, and opens one on a press", async () => {
    playersLeftState.data = { threshold: 30, worlds: [{ worldId: "w-anime", players: 9, runningLow: 2, outOfQuestions: 1, lowestRemaining: 0, totalReady: 300 }] };
    renderPanel(inventory([row()], { worldId: "w-anime" }));
    const budget = await screen.findByTestId("engine-budget");
    expect(budget).toHaveTextContent("صرف الشهر: 21 ر.س من 25 ر.س");
    expect(budget).toHaveTextContent("1 ر.س محجوز لدفعات شغّالة · باقي 3 ر.س");
    const anime = await screen.findByTestId("engine-world-anime");
    expect(anime).toHaveTextContent("ينقصه 240 سؤال");
    expect(anime).toHaveTextContent("2 فاضية · 5 ناقصة · 3 كافية");
    expect(anime).toHaveTextContent("2 لاعب قرب يخلّصه · 1 خلّصه");
    expect(screen.getByTestId("engine-world-football")).toHaveTextContent("كافي");
    expect(await screen.findByTestId("inventory-players-left")).toHaveTextContent("2 لاعب قرب يخلّصه · 1 خلّصه");
    fireEvent.click(screen.getByTestId("engine-world-football"));
    await waitFor(() => expect(api.getInventory).toHaveBeenCalledWith({ worldKey: "football" }));
    playersLeftState.data = undefined;
  });
});

describe("inventory screen", () => {
  it("shows each row's names, its approved count and one fill action", async () => {
    renderPanel(inventory([row(), row({ mechanicKey: "closest", mechanicName: null, scopeName: null, approved: null, unreadableReason: "TARGET_AMBIGUOUS" })]));
    const first = await openCell();
    expect(first).toHaveTextContent("هجوم العمالقة · اقرأ خصمك");
    expect(first).toHaveTextContent("عالم الأنمي");
    expect(within(first).getByTestId("inventory-approved")).toHaveTextContent("3");
    expect(within(first).getByTestId("inventory-fill")).toHaveTextContent("عبّي 20");
    expect(within(first).getByTestId("inventory-fill")).not.toHaveTextContent("ر.س");

    const unread = await openCell("anime/aot/closest");
    expect(unread).toHaveTextContent("⚠️ بلا اسم معروض · ⚠️ بلا اسم معروض");
    expect(within(unread).getByTestId("inventory-approved")).toHaveTextContent("تعذّر العد");
    expect(within(unread).getByTestId("inventory-approved")).not.toHaveTextContent("0");
  });

  it("says how the cell's batches ended over the last 90 days, and the World's beside the World", async () => {
    const stats = (approved: number, rejected: number): api.EngineAcceptanceStats => ({
      jobs: 3, generated: 60, generationFailed: 2, screenedOut: 10, reachedReview: 48, approved, rejected, pending: 0,
      spentMicros: 4_000_000, acceptanceRate: approved / (approved + rejected), approvedPer20: Math.round((approved / 60) * 200) / 10, microsPerApproved: Math.round(4_000_000 / approved),
    });
    acceptanceData = {
      days: 90, since: "2026-09-05T00:00:00Z", minDecisions: 10, overall: stats(30, 18),
      worlds: [{ worldKey: "anime", ...stats(30, 18) }],
      cells: [{ worldKey: "anime", scopeKey: "aot", mechanicKey: "ryo", ...stats(30, 18) }],
    };
    renderPanel(inventory([row({ approved: 12 })]));
    const r = await openCell();
    const line = await within(r).findByTestId("inventory-acceptance");
    expect(line).toHaveTextContent("آخر 90 يوم: تقبل \u206663%\u2069 · من كل 20 تطلع 10 · السؤال المعتمد 0.13 ر.س");
    expect(line).toHaveTextContent("من 60 تولّد: 30 اعتمدته · 18 رفضته · 10 طاح في الفحص · 2 ما تولّد");
    expect(await screen.findByTestId("engine-world-acceptance")).toHaveTextContent("تقبل");
  });

  it("puts a family whose facts were rejected in front of the owner, and no other", async () => {
    const none: api.EngineAcceptanceStats = {
      jobs: 0, generated: 0, generationFailed: 0, screenedOut: 0, reachedReview: 0, approved: 0, rejected: 0, pending: 0,
      spentMicros: 0, acceptanceRate: null, approvedPer20: null, microsPerApproved: null,
    };
    const family = (familyKey: string, familyName: string, wrongFacts: number): api.EngineFamilyAcceptance => ({
      worldKey: "anime", scopeKey: "aot", mechanicKey: "ryo", familyKey, familyName, approved: 4, rejected: 5, wrongFacts, acceptanceRate: null,
    });
    acceptanceData = {
      days: 90, since: "2026-09-05T00:00:00Z", minDecisions: 10, overall: none, worlds: [], cells: [],
      families: [family("ranks", "الرتب", 3), family("quotes", "العبارات", 0)],
    };
    renderPanel(inventory([row({ approved: 12 })]));
    const list = await screen.findByTestId("engine-families-to-fix");
    expect(list).toHaveTextContent("الرتب");
    expect(list).toHaveTextContent("رفضت 3 بسبب «معلومة غلط»");
    expect(list).not.toHaveTextContent("العبارات");
  });

  it("shows nothing about acceptance while the engine cannot answer", async () => {
    renderPanel(inventory([row({ approved: 12 })]));
    const r = await openCell();
    expect(within(r).queryByTestId("inventory-acceptance")).toBeNull();
  });

  it("shows an empty row as 0, in Western digits like every count", async () => {
    renderPanel(inventory([row({ approved: 0 })]));
    const r = await openCell();
    expect(within(r).getByTestId("inventory-approved")).toHaveTextContent(/^0معتمد$/);
  });

  it("loads one World at a time: the first by name, then the one last chosen", async () => {
    renderPanel(inventory([row()]));
    await screen.findByTestId("inventory-cell-anime/aot/ryo");
    expect(api.getInventory).toHaveBeenCalledWith({ worldKey: "anime" });
    const select = screen.getByLabelText("العالم") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(["anime", "football"]);
    expect(select).not.toHaveTextContent("كل العوالم");
    fireEvent.change(select, { target: { value: "football" } });
    await waitFor(() => expect(api.getInventory).toHaveBeenCalledWith({ worldKey: "football" }));
    expect(window.localStorage.getItem("akwaan.inventory.worldKey")).toBe("football");
  });

  it("changes the row in place while a fill runs, and disables a second fill", async () => {
    renderPanel(inventory([row({ latestJob: job() })]));
    const r = await openCell();
    expect(within(r).getByTestId("inventory-progress")).toHaveTextContent("جارٍ التوليد… 7 من 20");
    expect(within(r).getByTestId("inventory-fill")).toBeDisabled();
  });

  it("says why a fill failed in Arabic and offers a retry", async () => {
    renderPanel(
      inventory([
        row({ latestJob: job({ phase: "failed", status: "failed", lastError: { code: "PROVIDER_TIMEOUT", message: "المزوّد ما رد في الوقت.", fix: "أعد المحاولة بعد دقائق.", raw: "Provider timed out" } }) }),
      ]),
    );
    const r = await openCell();
    const failure = within(r).getByTestId("inventory-failure");
    expect(failure).toHaveTextContent("المزوّد ما رد في الوقت. أعد المحاولة بعد دقائق.");
    expect(failure).toHaveAttribute("data-blocker-code", "PROVIDER_TIMEOUT");
    expect(within(r).getByTestId("inventory-fill")).toHaveTextContent("أعد المحاولة");
    expect(within(r).getByTestId("inventory-fill")).toBeEnabled();
  });

  it("resumes a stalled batch that can pick up again", async () => {
    const run = vi.spyOn(api, "runJob").mockResolvedValue({ jobId: "job-1", alreadyRunning: false });
    renderPanel(inventory([row({ latestJob: job({ phase: "stalled", stalled: true, status: "queued", resumable: true }) })]));
    fireEvent.click(within(await openCell()).getByTestId("inventory-resume"));
    await waitFor(() => expect(run).toHaveBeenCalledWith("job-1"));
  });

  it("opens review on what waits for a decision", async () => {
    const onOpenReview = renderPanel(inventory([row({ awaitingReview: 12 })]));
    const open = within(await openCell()).getByTestId("inventory-open-review");
    expect(open).toHaveTextContent("12 ينتظرون قرارك");
    fireEvent.click(open);
    expect(onOpenReview).toHaveBeenCalledWith({ worldKey: "anime", scopeKey: "aot", jobId: "" });
  });

  it("puts the cost on the button once priced, only when above zero", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight({ totalEstimatedSar: 0.8 }));
    renderPanel(inventory([row()]));
    const fill = within(await openCell()).getByTestId("inventory-fill");
    fireEvent.focus(fill);
    await waitFor(() => expect(fill).toHaveTextContent("عبّي 20 — 0.8 ر.س"));
  });

  it("explains an engine that cannot generate, and blocks every fill", async () => {
    renderPanel(
      inventory([row()], {
        engine: { submissionReady: false, problem: { code: "PRICING_NOT_CONFIGURED", message: "سعر النموذج غير معروف.", fix: "أضف تسعيره في إعدادات الخادم.", raw: "PRICING_NOT_CONFIGURED: x" } },
      }),
    );
    expect(await screen.findByTestId("inventory-engine-problem")).toHaveTextContent("سعر النموذج غير معروف. أضف تسعيره في إعدادات الخادم.");
    expect(within(await openCell()).getByTestId("inventory-fill")).toBeDisabled();
  });
});

describe("inventory table", () => {
  const opts = {
    mechanics: [
      { mechanicKey: "ryo", category: "standard", boundWorldKey: null },
      { mechanicKey: "closest", category: "standard", boundWorldKey: null },
      { mechanicKey: "combo", category: "signature", boundWorldKey: "anime" },
    ],
  } as unknown as api.EngineAuthoringOptions;

  it("lays a World out as Scopes by challenges, shared challenges first and thinnest Scope first", async () => {
    const { buildInventoryMatrix } = await import("@/features/content-engine-review/inventory-matrix");
    const model = buildInventoryMatrix(
      [
        row({ mechanicKey: "combo", mechanicName: "الكومبو", approved: 5 }),
        row({ mechanicKey: "closest", mechanicName: "مين أقرب", approved: 9, awaitingReview: 4 }),
        row({ approved: 0, latestJob: job() }),
        row({ scopeKey: "op", scopeName: "ون بيس", approved: 0 }),
        row({ scopeKey: "bl", scopeName: "بليتش", approved: null, unreadableReason: "x" }),
      ],
      opts,
    );
    expect(model.columns.map((c) => [c.mechanicKey, c.signature])).toEqual([
      ["ryo", false],
      ["closest", false],
      ["combo", true],
    ]);
    expect(model.scopes.map((s) => [s.scopeKey, s.total])).toEqual([
      ["op", 0],
      ["aot", 14],
      ["bl", null],
    ]);
    expect(model.scopes[0].cells.has("closest")).toBe(false);
    expect(model.summary).toEqual({ empty: 2, short: 2, awaitingReview: 4, running: 1, failed: 0, stalled: 0 });
  });

  it("shows each cell's count and state, a dash where the engine cannot generate, and the World's summary", async () => {
    const onOpenReview = renderPanel(
      inventory([
        row({ approved: 0, latestJob: job({ phase: "failed", status: "failed" }) }),
        row({ mechanicKey: "closest", mechanicName: "مين أقرب", approved: 12, awaitingReview: 20 }),
        row({ scopeKey: "op", scopeName: "ون بيس", approved: 3, latestJob: job() }),
      ]),
    );
    const empty = await screen.findByTestId("inventory-cell-anime/aot/ryo");
    expect(empty).toHaveTextContent(/^0/);
    expect(empty).toHaveTextContent("فشل");
    expect(screen.getByTestId("inventory-cell-anime/aot/closest")).toHaveTextContent("12");
    expect(screen.getByTestId("inventory-cell-anime/aot/closest")).toHaveTextContent("20 للمراجعة");
    expect(screen.getByTestId("inventory-cell-anime/op/ryo")).toHaveTextContent("يولّد 7/20");
    expect(screen.queryByTestId("inventory-cell-anime/op/closest")).toBeNull();
    expect(screen.getByTestId("inventory-matrix")).toHaveTextContent("—");
    expect(screen.queryByTestId("inventory-row-anime/aot/ryo")).toBeNull();

    const summary = screen.getByTestId("inventory-summary");
    expect(summary).toHaveTextContent("1 خانة فاضية");
    expect(summary).toHaveTextContent("1 يولّد الحين");
    expect(summary).toHaveTextContent("1 فشل");
    expect(summary).toHaveTextContent("2 خانة تحت 60");
    expect(screen.getByTestId("inventory-cell-anime/aot/closest")).toHaveTextContent("ناقص · الهدف 60");
    fireEvent.click(within(summary).getByTestId("inventory-summary-review"));
    expect(onOpenReview).toHaveBeenCalledWith({ worldKey: "anime", scopeKey: "", jobId: "" });
  });

  it("measures a cell against the target of 60, not just against zero", async () => {
    const { cellLevel, CELL_TARGET } = await import("@/features/content-engine-review/inventory-matrix");
    expect(CELL_TARGET).toBe(60);
    expect([null, 0, 1, 59, 60, 200].map(cellLevel)).toEqual(["unknown", "empty", "short", "short", "enough", "enough"]);
  });

  it("opens one cell at a time and closes it on a second press", async () => {
    renderPanel(inventory([row(), row({ mechanicKey: "closest", mechanicName: "مين أقرب" })]));
    await openCell();
    fireEvent.click(screen.getByTestId("inventory-cell-anime/aot/closest"));
    expect(await screen.findByTestId("inventory-row-anime/aot/closest")).toBeInTheDocument();
    expect(screen.queryByTestId("inventory-row-anime/aot/ryo")).toBeNull();
    fireEvent.click(screen.getByTestId("inventory-cell-anime/aot/closest"));
    expect(screen.queryByTestId("inventory-row-anime/aot/closest")).toBeNull();
  });

  it("on a phone shows a tab per challenge with that challenge's Scopes", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    renderPanel(inventory([row(), row({ mechanicKey: "closest", mechanicName: "مين أقرب", approved: 8 })]));
    expect(await screen.findByTestId("inventory-row-anime/aot/ryo")).toBeInTheDocument();
    expect(screen.queryByTestId("inventory-matrix")).toBeNull();
    fireEvent.click(screen.getByTestId("inventory-tab-closest"));
    expect(await screen.findByTestId("inventory-row-anime/aot/closest")).toBeInTheDocument();
    expect(screen.queryByTestId("inventory-row-anime/aot/ryo")).toBeNull();
    vi.unstubAllGlobals();
  });
});

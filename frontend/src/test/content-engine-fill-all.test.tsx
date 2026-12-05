import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/content-engine-review/api";
import {
  FILL_ALL_LIMITS,
  cancelFillAllRest,
  fillAllCells,
  fillAllProgress,
  jobState,
  planFillAll,
  readFillAllRun,
  startFillAll,
  stepFillAll,
  type FillAllCell,
  type FillAllRun,
} from "@/features/content-engine-review/inventory-fill-all";
import { FillAllControl } from "@/features/content-engine-review/inventory-fill-all-panel";

const limits = { minTargetCount: 1, maxTargetCount: 50 };

const row = (scopeKey: string, approved: number | null, patch: Partial<api.EngineInventoryRow> = {}): api.EngineInventoryRow => ({
  worldKey: "football",
  scopeKey,
  scopeName: `نطاق ${scopeKey}`,
  mechanicKey: "ryo",
  mechanicName: "ريو",
  approved,
  unreadableReason: null,
  awaitingReview: 0,
  latestJob: null,
  ...patch,
});

const cell = (scopeKey: string, count = 20): FillAllCell => ({
  target: { worldKey: "football", scopeKey, mechanicKey: "ryo" },
  count,
  scopeName: scopeKey,
  mechanicName: "ريو",
  have: 0,
});

const preflight = (sar: number, overrides: Partial<api.EnginePreflight> = {}) =>
  ({
    resolvable: true,
    submissionReady: true,
    pricingConfigured: true,
    withinBatchCap: true,
    withinMonthlyBudget: true,
    planDigest: "plan",
    totalEstimatedSar: sar,
    ...overrides,
  }) as api.EnginePreflight;

const status = (status: string, cancellationRequested = false) =>
  ({ status, cancellationRequested }) as api.EngineJobStatus;

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("which cells a press fills", () => {
  it("takes the thinnest first, 20 at most, and never past 60 once review is counted", () => {
    const cells = fillAllCells(
      [
        row("a", 50),
        row("b", 0),
        row("c", 30, { awaitingReview: 25 }),
        row("d", 60),
        row("e", 10),
      ],
      limits,
    );
    expect(cells.map((c) => [c.target.scopeKey, c.count])).toEqual([
      ["b", 20],
      ["e", 20],
      ["a", 10],
      ["c", 5],
    ]);
  });

  it("leaves alone a cell that is generating now or could not be counted", () => {
    const cells = fillAllCells(
      [
        row("a", 0, { latestJob: { phase: "running" } as api.EngineInventoryRow["latestJob"] }),
        row("b", null),
        row("c", 0),
      ],
      limits,
    );
    expect(cells.map((c) => c.target.scopeKey)).toEqual(["c"]);
  });

  it("stops at 200 questions, trimming the last cell to what is left", () => {
    const rows = Array.from({ length: 15 }, (_, i) => row(`s${String(i).padStart(2, "0")}`, 0));
    rows.push(row("z", 55));
    const cells = fillAllCells(rows, limits);
    expect(cells.reduce((sum, c) => sum + c.count, 0)).toBe(FILL_ALL_LIMITS.maxQuestions);
    expect(cells).toHaveLength(10);

    const trimmed = fillAllCells([...Array.from({ length: 9 }, (_, i) => row(`t${i}`, 0)), row("u", 45), row("v", 50)], limits);
    expect(trimmed.map((c) => c.count).slice(-2)).toEqual([15, 5]);
    expect(trimmed.reduce((sum, c) => sum + c.count, 0)).toBe(200);
  });

  it("respects the engine's own batch limits", () => {
    expect(fillAllCells([row("a", 0)], { minTargetCount: 5, maxTargetCount: 12 })[0].count).toBe(12);
    expect(fillAllCells([row("a", 57)], { minTargetCount: 5, maxTargetCount: 50 })).toEqual([]);
  });
});

describe("pricing a press", () => {
  it("keeps cells in order until the next one would pass 25 riyals", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight(9));
    const plan = await planFillAll("football", [cell("a"), cell("b"), cell("c"), cell("d")], 100);
    expect(plan.cells.map((c) => c.target.scopeKey)).toEqual(["a", "b"]);
    expect(plan.sar).toBe(18);
    expect(plan.questions).toBe(40);
    expect(plan.stoppedBy).toBe("budget");
  });

  it("stops at what the month has left when that is under 25 riyals", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight(4));
    const plan = await planFillAll("football", [cell("a"), cell("b"), cell("c")], 9);
    expect(plan.cells).toHaveLength(2);
  });

  it("sets aside a cell the engine refuses, with the reason in Arabic", async () => {
    vi.spyOn(api, "preflightJob")
      .mockResolvedValueOnce(preflight(2, { pricingConfigured: false }))
      .mockResolvedValueOnce(preflight(2));
    const plan = await planFillAll("football", [cell("a"), cell("b")], 100);
    expect(plan.cells.map((c) => c.target.scopeKey)).toEqual(["b"]);
    expect(plan.skipped).toHaveLength(1);
    expect(plan.skipped[0].sentence).not.toMatch(/[A-Z_]{6,}/);
  });

  it("fills a cell with the questions its families can still take, not with repeats", async () => {
    const roomy = preflight(1);
    const spy = vi
      .spyOn(api, "preflightJob")
      .mockResolvedValueOnce(
        preflight(2, {
          submissionReady: false,
          planDigest: undefined,
          blockedCode: "BATCH_EXCEEDS_FAMILY_ROOM",
          maxTargetCount: 10,
        }),
      )
      .mockResolvedValueOnce(roomy);
    const plan = await planFillAll("football", [cell("a", 20)], 100);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[1][0]).toMatchObject({ targetCount: 10 });
    expect(plan.cells.map((c) => c.count)).toEqual([10]);
    expect(plan.questions).toBe(10);
  });

  it("says why when a cell's families have no answers left", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(
      preflight(2, {
        submissionReady: false,
        planDigest: undefined,
        blockedCode: "BATCH_EXCEEDS_FAMILY_ROOM",
        maxTargetCount: 0,
      }),
    );
    const plan = await planFillAll("football", [cell("a", 20)], 100);
    expect(plan.cells).toHaveLength(0);
    expect(plan.skipped[0].sentence).toContain("بتتكرّر");
  });

  it("says when nothing was short", async () => {
    expect((await planFillAll("football", [], 100)).stoppedBy).toBe("nothing-short");
  });
});

describe("starting a press", () => {
  it("records every batch up front with its priced plan and keeps the run in the browser", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight(1));
    const submit = vi
      .spyOn(api, "submitJob")
      .mockResolvedValueOnce({ jobId: "j1", created: true, contextHash: "c" })
      .mockResolvedValueOnce({ jobId: "j2", created: true, contextHash: "c" });
    const run = vi.spyOn(api, "runJob");
    const plan = await planFillAll("football", [cell("a"), cell("b")], 100);

    const started = await startFillAll(plan);

    expect(submit).toHaveBeenCalledTimes(2);
    expect(submit.mock.calls[0][0]).toMatchObject({ scopeKey: "a", targetCount: 20, planDigest: "plan" });
    expect(run).not.toHaveBeenCalled();
    expect(started.jobs.map((j) => j.jobId)).toEqual(["j1", "j2"]);
    expect(readFillAllRun()?.jobs).toHaveLength(2);
  });

  it("prices a moved plan once more, and lists a cell that still will not record", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight(1, { planDigest: "fresh" }));
    const conflict = Object.assign(new Error("x"), { response: { status: 409, data: { code: "PREFLIGHT_PLAN_DRIFT" } } });
    const submit = vi
      .spyOn(api, "submitJob")
      .mockRejectedValueOnce(conflict)
      .mockResolvedValueOnce({ jobId: "j1", created: true, contextHash: "c" })
      .mockRejectedValueOnce(Object.assign(new Error("x"), { response: { status: 400, data: { code: "BATCH_CAP_EXCEEDED" } } }));
    const plan = await planFillAll("football", [cell("a"), cell("b")], 100);

    const started = await startFillAll(plan);

    expect(submit.mock.calls[1][0].planDigest).toBe("fresh");
    expect(started.jobs.map((j) => j.jobId)).toEqual(["j1"]);
    expect(started.notStarted).toHaveLength(1);
  });
});

const runOf = (...ids: string[]): FillAllRun => ({
  worldKey: "football",
  startedAt: "2026-12-04T10:00:00Z",
  jobs: ids.map((jobId) => ({ jobId, target: cell(jobId).target, count: 20, scopeName: jobId, mechanicName: "ريو" })),
  notStarted: [],
});

describe("running a press one batch at a time", () => {
  it("reads job states the way the owner reads them", () => {
    expect(jobState(status("queued"))).toBe("waiting");
    expect(jobState(status("leased"))).toBe("running");
    expect(jobState(status("awaiting_review"))).toBe("done");
    expect(jobState(status("completed"))).toBe("done");
    expect(jobState(status("failed"))).toBe("failed");
    expect(jobState(status("queued", true))).toBe("cancelled");
    expect(jobState(null)).toBe("unknown");
    expect(fillAllProgress(["done", "failed", "waiting"])).toMatchObject({ finished: 2, total: 3, current: 2 });
    expect(fillAllProgress(["done", "cancelled"]).current).toBeNull();
  });

  it("starts the first waiting batch without waiting for it, and nothing while one runs", async () => {
    const statuses: Record<string, string> = { j1: "awaiting_review", j2: "queued", j3: "queued" };
    vi.spyOn(api, "getJobStatus").mockImplementation(async (id) => status(statuses[id]));
    const run = vi.spyOn(api, "runJob").mockReturnValue(new Promise(() => undefined));
    const memory = { lastStart: new Map<string, number>() };

    const first = await stepFillAll(runOf("j1", "j2", "j3"), memory, 0);
    expect(first).toMatchObject({ finished: 1, current: 1 });
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith("j2");

    statuses.j2 = "leased";
    await stepFillAll(runOf("j1", "j2", "j3"), memory, 5_000);
    expect(run).toHaveBeenCalledTimes(1);

    statuses.j2 = "failed";
    await stepFillAll(runOf("j1", "j2", "j3"), memory, 10_000);
    expect(run).toHaveBeenLastCalledWith("j3");
  });

  it("asks again later, not at once, when the engine was busy with another batch", async () => {
    vi.spyOn(api, "getJobStatus").mockResolvedValue(status("queued"));
    const run = vi.spyOn(api, "runJob").mockResolvedValue({ jobId: "j1", alreadyRunning: true });
    const memory = { lastStart: new Map<string, number>() };
    await stepFillAll(runOf("j1"), memory, 0);
    await stepFillAll(runOf("j1"), memory, 10_000);
    expect(run).toHaveBeenCalledTimes(1);
    await stepFillAll(runOf("j1"), memory, 31_000);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("nudges a batch that has run past its lease, in case its worker died", async () => {
    vi.spyOn(api, "getJobStatus").mockResolvedValue(status("leased"));
    const run = vi.spyOn(api, "runJob").mockResolvedValue({ jobId: "j1", alreadyRunning: true });
    const memory = { lastStart: new Map<string, number>() };
    await stepFillAll(runOf("j1"), memory, 0);
    await stepFillAll(runOf("j1"), memory, 60_000);
    expect(run).not.toHaveBeenCalled();
    await stepFillAll(runOf("j1"), memory, 6 * 60_000);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("«الغِ الباقي» cancels only what has not started and forgets the run", async () => {
    const statuses: Record<string, string> = { j1: "awaiting_review", j2: "leased", j3: "queued" };
    vi.spyOn(api, "getJobStatus").mockImplementation(async (id) => status(statuses[id]));
    const cancel = vi.spyOn(api, "cancelJob").mockResolvedValue(true);
    window.localStorage.setItem("akwaan.inventory.fillAll", JSON.stringify(runOf("j1", "j2", "j3")));

    expect(await cancelFillAllRest(runOf("j1", "j2", "j3"))).toBe(1);
    expect(cancel).toHaveBeenCalledWith("j3");
    expect(readFillAllRun()).toBeNull();
  });
});

describe("«عبّي كل الناقص» on the inventory", () => {
  const renderControl = (patch: Partial<Parameters<typeof FillAllControl>[0]> = {}) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const onOpenReview = vi.fn();
    render(
      <QueryClientProvider client={client}>
        <FillAllControl
          worldKey="football"
          worldName="كرة القدم"
          nameOfWorld={() => "كرة القدم"}
          rows={[row("a", 0), row("b", 10)]}
          limits={limits}
          engineReady
          awaitingReview={0}
          onOpenReview={onOpenReview}
          {...patch}
        />
      </QueryClientProvider>,
    );
    return { onOpenReview };
  };

  it("says what a press will do and costs before anything is recorded", async () => {
    vi.spyOn(api, "getEngineBudget").mockResolvedValue({ periodKey: "2026-12", capMicros: 100e6, spentMicros: 36e6, reservedMicros: 0 });
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight(4.5));
    vi.spyOn(api, "getAcceptance").mockResolvedValue({
      days: 90, since: "2026-09-05T00:00:00Z", minDecisions: 10,
      overall: {} as api.EngineAcceptanceStats,
      worlds: [{ worldKey: "football", approvedPer20: 9 } as api.EngineAcceptance["worlds"][number]],
      cells: [],
    });
    const submit = vi.spyOn(api, "submitJob");
    renderControl();

    fireEvent.click(screen.getByTestId("fill-all-button"));
    const confirm = await screen.findByTestId("fill-all-confirm");
    expect(within(confirm).getByText("بنعبّي خانتين في «كرة القدم»: 40 سؤال، حوالي 9 ر.س. تتوقع حوالي 18 معتمد.")).toBeTruthy();
    expect(within(confirm).getByText(/باقي لك هالشهر 64 ر.س/)).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();

    fireEvent.click(within(confirm).getByText("لا"));
    expect(screen.getByTestId("fill-all-button")).toBeTruthy();
  });

  it("is closed while 200 questions wait for review, and points to them", () => {
    const { onOpenReview } = renderControl({ awaitingReview: 200 });
    expect((screen.getByTestId("fill-all-button") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/عندك 200 سؤال ينتظر قرارك/)).toBeTruthy();
    fireEvent.click(screen.getByText("راجعها"));
    expect(onOpenReview).toHaveBeenCalled();
  });

  it("offers «كمّل» for a press left from a closed page, without running anything until asked", async () => {
    window.localStorage.setItem("akwaan.inventory.fillAll", JSON.stringify(runOf("j1", "j2", "j3")));
    const statuses: Record<string, string> = { j1: "awaiting_review", j2: "queued", j3: "queued" };
    vi.spyOn(api, "getJobStatus").mockImplementation(async (id) => status(statuses[id]));
    const run = vi.spyOn(api, "runJob").mockReturnValue(new Promise(() => undefined));
    renderControl();

    expect(await screen.findByText("باقي خانتين من آخر تعبئة لـ«كرة القدم»")).toBeTruthy();
    expect(run).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("fill-all-resume"));
    await waitFor(() => expect(run).toHaveBeenCalledWith("j2"));
  });
});

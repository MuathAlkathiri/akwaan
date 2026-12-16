import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/content-engine-review/api";
import { batchIntent, submitProductionBatch } from "@/features/content-engine-review/production-batch";
import { ProductionList } from "@/features/content-engine-review/production-list";
import { matchCount, planTop } from "@/features/content-engine-review/production-plan";
import { useProductionQueue } from "@/features/content-engine-review/production-queue";

const SETTINGS = "akwaan.production.settings";
const target = { worldKey: "animals", scopeKey: "birds", mechanicKey: "bomb" };
const batch = { target, count: 12 };
const limits = { minTargetCount: 1, maxTargetCount: 25 };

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

const row = (overrides: Partial<api.EngineInventoryRow> = {}): api.EngineInventoryRow => ({
  ...target,
  scopeName: "الطيور",
  mechanicName: "القنبلة",
  ready: 1,
  unreadableReason: null,
  need: 13,
  shortfall: 12,
  matchesLeft: 2,
  paused: false,
  awaitingReview: 0,
  latestJob: null,
  ...overrides,
});

const status = (jobId: string, value: string) =>
  ({ jobId, status: value, cancellationRequested: false }) as api.EngineJobStatus;

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("one batch of the production list", () => {
  it("submits the plan it priced, under one intent, and spends the intent", async () => {
    const pre = vi.spyOn(api, "preflightJob").mockResolvedValue(preflight());
    const submit = vi.spyOn(api, "submitJob").mockResolvedValue({ jobId: "job-1", created: true, contextHash: "c" });
    const intent = batchIntent(batch);

    expect(await submitProductionBatch(batch)).toEqual({ kind: "submitted", jobId: "job-1" });
    expect(pre).toHaveBeenCalledWith({ ...target, targetCount: 12, batchIntentId: intent });
    expect(submit).toHaveBeenCalledWith({ ...target, targetCount: 12, batchIntentId: intent, planDigest: "plan-1" });
    expect(batchIntent(batch)).not.toBe(intent);
  });

  it("submits nothing the preflight would not allow, and says why in Arabic", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(
      preflight({ submissionReady: false, pricingConfigured: false, blockedCode: "PRICING_NOT_CONFIGURED" }),
    );
    const submit = vi.spyOn(api, "submitJob");
    const outcome = await submitProductionBatch(batch);
    expect(outcome.kind === "blocked" && outcome.sentence).toContain("سعر النموذج غير معروف");
    expect(submit).not.toHaveBeenCalled();
  });

  it("keeps the intent when the outcome is unknown, so a retry is the same batch", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight());
    const submit = vi.spyOn(api, "submitJob").mockRejectedValueOnce(httpError(502));
    expect((await submitProductionBatch(batch)).kind).toBe("unknown");
    submit.mockResolvedValueOnce({ jobId: "job-1", created: false, contextHash: "c" });
    await submitProductionBatch(batch);
    expect(submit.mock.calls[0][0].batchIntentId).toBe(submit.mock.calls[1][0].batchIntentId);
  });

  it("prices again once when the plan moves between preflight and submit", async () => {
    vi.spyOn(api, "preflightJob")
      .mockResolvedValueOnce(preflight())
      .mockResolvedValueOnce(preflight({ planDigest: "plan-2" }));
    const submit = vi
      .spyOn(api, "submitJob")
      .mockRejectedValueOnce(httpError(409, "PREFLIGHT_PLAN_DRIFT"))
      .mockResolvedValueOnce({ jobId: "job-2", created: true, contextHash: "c" });
    expect(await submitProductionBatch(batch)).toEqual({ kind: "submitted", jobId: "job-2" });
    expect(submit.mock.calls[1][0].planDigest).toBe("plan-2");
  });

  it("asks for what the families still hold when that is less than the shortfall", async () => {
    vi.spyOn(api, "preflightJob")
      .mockResolvedValueOnce(preflight({ submissionReady: false, blockedCode: "BATCH_EXCEEDS_FAMILY_ROOM", maxTargetCount: 4 }))
      .mockResolvedValueOnce(preflight());
    const submit = vi.spyOn(api, "submitJob").mockResolvedValue({ jobId: "job-1", created: true, contextHash: "c" });
    await submitProductionBatch(batch);
    expect(submit.mock.calls[0][0].targetCount).toBe(4);
  });
});

describe("«ولّد الأهم»", () => {
  const cell = (scopeKey: string, shortfall: number, patch: Partial<api.EngineInventoryRow> = {}) =>
    row({ scopeKey, shortfall, ...patch });
  const counts = (rows: api.EngineInventoryRow[], budget = 40, busy: string[] = []) =>
    planTop(rows, limits, budget, (key) => busy.includes(key)).map((b) => [b.row.scopeKey, b.count]);

  it("stops at the budget, one batch per cell, trimming the last one", () => {
    expect(counts([cell("a", 12), cell("b", 60), cell("c", 20), cell("d", 5)])).toEqual([["a", 12], ["b", 25], ["c", 3]]);
  });

  it("leaves out cells already covered: running, queued here, or waiting for a decision", () => {
    const running = { latestJob: { phase: "running" } as api.EngineInventoryRow["latestJob"] };
    expect(
      counts([cell("a", 10, running), cell("b", 10), cell("c", 10, { awaitingReview: 10 }), cell("d", 10)], 40, ["animals/b/bomb"]),
    ).toEqual([["d", 10]]);
  });
});

describe("match counts", () => {
  it("reads as Arabic says them", () => {
    expect([1, 2, 3, 10, 11].map(matchCount)).toEqual(["مباراة وحدة", "مباراتين", "3 مباريات", "10 مباريات", "11 مباراة"]);
  });
});

function Harness({ onSubmitted }: { onSubmitted: (jobId: string) => void }) {
  return <ProductionList queue={useProductionQueue(onSubmitted)} />;
}

function renderList(rows: api.EngineInventoryRow[]) {
  vi.spyOn(api, "getAuthoringOptions").mockResolvedValue({
    limits: { minTargetCount: 1, maxTargetCount: 25, maxBatchGuidanceLength: 1000 },
    worlds: [
      { worldKey: "animals", name: "الحيوانات", eligible: true, scopes: [] },
      { worldKey: "anime", name: "الأنمي", eligible: true, scopes: [] },
    ],
    scopes: [],
    mechanics: [
      { mechanicKey: "bomb", supportsDifficultySelection: false },
      { mechanicKey: "xo", supportsDifficultySelection: true, defaultDifficulty: "medium" },
    ],
  } as unknown as api.EngineAuthoringOptions);
  vi.spyOn(api, "getInventory").mockResolvedValue({
    worldKey: null,
    generatedAt: "2026-12-16T00:00:00Z",
    targetMatches: 5,
    stallThresholdMinutes: 15,
    engine: { submissionReady: true, problem: null },
    limits,
    rows,
    unreadable: [],
  });
  const onSubmitted = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const view = render(
    <QueryClientProvider client={client}>
      <Harness onSubmitted={onSubmitted} />
    </QueryClientProvider>,
  );
  return { onSubmitted, ...view };
}

const lineIds = () => screen.getAllByTestId(/^production-line-/).map((line) => line.dataset.testid?.slice(16));
const generate = (id: string) => within(screen.getByTestId(`production-line-${id}`)).getByRole("button");

/** A server that records each batch and finishes it when told to. */
function fakeEngine() {
  vi.spyOn(api, "preflightJob").mockResolvedValue(preflight());
  const finish = new Map<string, () => void>();
  const done = new Set<string>();
  let next = 0;
  const submit = vi
    .spyOn(api, "submitJob")
    .mockImplementation(async () => ({ jobId: `job-${(next += 1)}`, created: true, contextHash: "c" }));
  const run = vi.spyOn(api, "runJob").mockImplementation(
    (jobId) =>
      new Promise((resolve) => {
        finish.set(jobId, () => {
          done.add(jobId);
          resolve({ jobId, alreadyRunning: false });
        });
      }),
  );
  vi.spyOn(api, "getJobStatus").mockImplementation(async (jobId) => status(jobId, done.has(jobId) ? "completed" : "leased"));
  return { submit, run, finish: (jobId: string) => act(async () => finish.get(jobId)!()) };
}

describe("production list", () => {
  it("keeps the server's order, puts paused cells last without a button, and folds the complete ones", async () => {
    renderList([
      row({ scopeKey: "sea", scopeName: "البحر", matchesLeft: 0, shortfall: 30 }),
      row({ scopeKey: "cats", scopeName: "القطط", matchesLeft: 0, shortfall: 9, paused: true }),
      row(),
      row({ scopeKey: "dogs", scopeName: "الكلاب", shortfall: 0, matchesLeft: 5 }),
      row({ scopeKey: "lost", ready: null, need: null, shortfall: 0, matchesLeft: null }),
    ]);
    const birds = await screen.findByTestId("production-line-animals/birds/bomb");
    await waitFor(() => expect(birds).toHaveTextContent("الحيوانات · الطيور · القنبلة — يكفي مباراتين، ينقصه 12"));
    expect(lineIds()).toEqual(["animals/sea/bomb", "animals/birds/bomb", "animals/cats/bomb"]);
    const paused = screen.getByTestId("production-line-animals/cats/bomb");
    expect(paused).toHaveTextContent("موقوف");
    expect(within(paused).queryByRole("button")).toBeNull();
    const complete = screen.getByTestId("production-complete");
    expect(complete).toHaveTextContent("كل شي مكتمل (1)");
    expect(complete).not.toHaveAttribute("open");
    expect(screen.queryByText(/عبّي/)).toBeNull();
  });

  it("«ولّد» asks for the shortfall within one batch, with the challenge's own difficulty", async () => {
    const engine = fakeEngine();
    const { onSubmitted } = renderList([row({ mechanicKey: "xo", shortfall: 29 })]);
    await screen.findByTestId("production-line-animals/birds/xo");
    await waitFor(() => expect(generate("animals/birds/xo")).toBeEnabled());
    fireEvent.click(generate("animals/birds/xo"));
    await waitFor(() => expect(onSubmitted).toHaveBeenCalledWith("job-1"));
    expect(engine.submit).toHaveBeenCalledWith(
      expect.objectContaining({ worldKey: "animals", scopeKey: "birds", mechanicKey: "xo", targetCount: 25, difficulty: "medium", planDigest: "plan-1" }),
    );
    expect(engine.run).toHaveBeenCalledWith("job-1");
    expect(generate("animals/birds/xo")).toBeDisabled();
    await engine.finish("job-1");
    await waitFor(() => expect(generate("animals/birds/xo")).toBeEnabled());
  });

  it("«ولّد الأهم» starts about 40 questions, one batch at a time, one per cell", async () => {
    const engine = fakeEngine();
    renderList(["a", "b", "c", "d"].map((scopeKey) => row({ scopeKey, shortfall: 18 })));
    const top = await screen.findByTestId("production-top");
    await waitFor(() => expect(top).toBeEnabled());
    expect(top).toHaveTextContent("ولّد الأهم (40 سؤال)");
    fireEvent.click(top);

    await waitFor(() => expect(engine.run).toHaveBeenCalledWith("job-1"));
    expect(engine.submit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("production-waiting")).toHaveTextContent("باقي في الدور: 2");
    await engine.finish("job-1");
    await waitFor(() => expect(engine.run).toHaveBeenCalledWith("job-2"));
    await engine.finish("job-2");
    await waitFor(() => expect(engine.run).toHaveBeenCalledWith("job-3"));
    await engine.finish("job-3");
    await waitFor(() => expect(screen.queryByTestId("production-waiting")).toBeNull());
    expect(engine.submit.mock.calls.map(([sent]) => [sent.scopeKey, sent.targetCount])).toEqual([["a", 18], ["b", 18], ["c", 4]]);
  });

  it("drops the presses that have not started when asked to", async () => {
    const engine = fakeEngine();
    renderList(["a", "b"].map((scopeKey) => row({ scopeKey })));
    const top = await screen.findByTestId("production-top");
    await waitFor(() => expect(top).toBeEnabled());
    fireEvent.click(top);
    await waitFor(() => expect(engine.run).toHaveBeenCalledTimes(1));
    fireEvent.click(within(screen.getByTestId("production-waiting")).getByRole("button"));
    await engine.finish("job-1");
    await waitFor(() => expect(generate("animals/a/bomb")).toBeEnabled());
    expect(engine.submit).toHaveBeenCalledTimes(1);
  });

  it("says on the line why its batch did not start", async () => {
    vi.spyOn(api, "preflightJob").mockResolvedValue(preflight({ withinBatchCap: false }));
    const submit = vi.spyOn(api, "submitJob");
    renderList([row()]);
    await screen.findByTestId("production-line-animals/birds/bomb");
    await waitFor(() => expect(generate("animals/birds/bomb")).toBeEnabled());
    fireEvent.click(generate("animals/birds/bomb"));
    expect(await screen.findByRole("alert")).not.toBeEmptyDOMElement();
    expect(submit).not.toHaveBeenCalled();
    expect(generate("animals/birds/bomb")).toBeEnabled();
  });

  it("remembers the World and the target across visits", async () => {
    const rows = [row(), row({ worldKey: "anime", scopeKey: "aot" })];
    const first = renderList(rows);
    await screen.findByTestId("production-line-anime/aot/bomb");
    fireEvent.change(screen.getByLabelText("عالم قائمة الإنتاج"), { target: { value: "anime" } });
    expect(lineIds()).toEqual(["anime/aot/bomb"]);
    fireEvent.change(screen.getByLabelText("كم مباراة يكفي المخزون لكل حساب؟"), { target: { value: "8" } });
    await waitFor(() => expect(api.getInventory).toHaveBeenCalledWith({ matches: 8 }));
    expect(JSON.parse(window.localStorage.getItem(SETTINGS)!)).toEqual({ worldKey: "anime", matches: 8, topBudget: 40 });
    first.unmount();
    vi.restoreAllMocks();

    renderList(rows);
    await screen.findByTestId("production-line-anime/aot/bomb");
    expect(lineIds()).toEqual(["anime/aot/bomb"]);
    expect(api.getInventory).toHaveBeenCalledTimes(1);
    expect(api.getInventory).toHaveBeenCalledWith({ matches: 8 });
  });

  it("shows ten lines first and the rest on request", async () => {
    renderList(Array.from({ length: 13 }, (_, index) => row({ scopeKey: `s${index}` })));
    fireEvent.click(await screen.findByTestId("production-show-all"));
    expect(lineIds()).toHaveLength(13);
  });
});

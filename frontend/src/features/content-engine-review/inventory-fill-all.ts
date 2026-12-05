import {
  cancelJob,
  getJobStatus,
  preflightJob,
  runJob,
  submitJob,
  type EngineInventoryRow,
  type EngineJobStatus,
} from "./api";
import { engineBlockerSentence } from "./engine-blockers";
import { fillRequest, preflightBlocker, rowIntent, spendRowIntent, type FillTarget } from "./inventory-fill";
import { CELL_TARGET } from "./inventory-matrix";
import { extractApiError } from "./job-status-helpers";

/**
 * «عبّي كل الناقص» (owner, 2026-12-04): one press stops at whichever comes
 * first of 200 questions, 20 a cell and 25 riyals, and is refused while 200
 * questions already wait for review: review, not the engine, sets the pace.
 */
export const FILL_ALL_LIMITS = {
  maxQuestions: 200,
  perCell: 20,
  maxSar: 25,
  reviewBacklog: 200,
} as const;

export interface FillAllCell {
  target: FillTarget;
  count: number;
  scopeName: string | null;
  mechanicName: string | null;
  /** Approved plus waiting for review, before this fill. */
  have: number;
}

export interface PricedCell extends FillAllCell {
  sar: number;
  planDigest: string;
  batchIntentId: string;
}

export interface SkippedCell extends FillAllCell {
  sentence: string;
}

export interface FillAllPlan {
  worldKey: string;
  cells: PricedCell[];
  skipped: SkippedCell[];
  questions: number;
  sar: number;
  /** What the month had left when the plan was priced. */
  availableSar: number;
  /** Why nothing could be planned, when nothing could. */
  stoppedBy: "nothing-short" | "budget" | "blocked" | null;
}

/**
 * The cells a press would fill, thinnest first, each to at most 20 and never
 * past the target once what is waiting for review is counted, until 200
 * questions are planned. A cell that is generating now, or that could not be
 * counted, is left alone.
 */
export function fillAllCells(
  rows: EngineInventoryRow[],
  limits: { minTargetCount: number; maxTargetCount: number },
  cellTarget = CELL_TARGET,
): FillAllCell[] {
  const perCell = Math.min(FILL_ALL_LIMITS.perCell, limits.maxTargetCount);
  const short = rows
    .filter((row) => row.approved !== null && row.latestJob?.phase !== "running")
    .map((row) => ({ row, have: (row.approved ?? 0) + row.awaitingReview }))
    .filter(({ have }) => have < cellTarget)
    .sort(
      (a, b) =>
        a.have - b.have ||
        (a.row.scopeName ?? a.row.scopeKey).localeCompare(b.row.scopeName ?? b.row.scopeKey, "ar") ||
        a.row.mechanicKey.localeCompare(b.row.mechanicKey),
    );

  const cells: FillAllCell[] = [];
  let left: number = FILL_ALL_LIMITS.maxQuestions;
  for (const { row, have } of short) {
    const count = Math.min(perCell, cellTarget - have, left);
    if (count < limits.minTargetCount) continue;
    cells.push({
      target: { worldKey: row.worldKey, scopeKey: row.scopeKey, mechanicKey: row.mechanicKey },
      count,
      scopeName: row.scopeName,
      mechanicName: row.mechanicName,
      have,
    });
    left -= count;
    if (left < limits.minTargetCount) break;
  }
  return cells;
}

/**
 * Prices the cells one by one with the same preflight a single fill uses and
 * keeps them in order until the next one would pass 25 riyals or what the
 * month has left. A cell the engine refuses is set aside with its reason.
 */
export async function planFillAll(
  worldKey: string,
  cells: FillAllCell[],
  availableSar: number,
): Promise<FillAllPlan> {
  const ceiling = Math.min(FILL_ALL_LIMITS.maxSar, availableSar);
  const planned: PricedCell[] = [];
  const skipped: SkippedCell[] = [];
  let sar = 0;
  let stoppedBy: FillAllPlan["stoppedBy"] = cells.length ? null : "nothing-short";

  for (let cell of cells) {
    const batchIntentId = rowIntent(cell.target);
    try {
      let preflight = await preflightJob(fillRequest(cell.target, cell.count, {}, batchIntentId));
      // The families have fewer answers left than the cell is short of: fill
      // it with the questions that fit rather than with repeats, or not at all.
      const fits = preflight.maxTargetCount ?? 0;
      if (preflight.blockedCode === "BATCH_EXCEEDS_FAMILY_ROOM" && fits >= 1 && fits < cell.count) {
        cell = { ...cell, count: fits };
        preflight = await preflightJob(fillRequest(cell.target, cell.count, {}, batchIntentId));
      }
      const blocker = preflightBlocker(preflight);
      if (blocker) {
        skipped.push({ ...cell, sentence: engineBlockerSentence(blocker.code, blocker.raw) });
        continue;
      }
      const cost = preflight.totalEstimatedSar ?? preflight.estimatedSar ?? 0;
      if (sar + cost > ceiling) {
        stoppedBy = "budget";
        break;
      }
      sar += cost;
      planned.push({ ...cell, sar: cost, planDigest: preflight.planDigest!, batchIntentId });
    } catch (error) {
      const extracted = extractApiError(error, "تعذر حساب تكلفة الخانة");
      skipped.push({ ...cell, sentence: engineBlockerSentence(extracted.code, extracted.message) });
    }
  }

  if (!planned.length && stoppedBy === null) stoppedBy = "blocked";
  return {
    worldKey,
    cells: planned,
    skipped,
    questions: planned.reduce((sum, cell) => sum + cell.count, 0),
    sar,
    availableSar,
    stoppedBy,
  };
}

/** A press in progress, kept in the browser so a closed page can carry on. */
export interface FillAllRun {
  worldKey: string;
  startedAt: string;
  jobs: Array<{
    jobId: string;
    target: FillTarget;
    count: number;
    scopeName: string | null;
    mechanicName: string | null;
  }>;
  /** Cells the engine would not record at submit, with why. */
  notStarted: Array<{ target: FillTarget; sentence: string }>;
}

const RUN_KEY = "akwaan.inventory.fillAll";

export function readFillAllRun(): FillAllRun | null {
  try {
    const raw = window.localStorage?.getItem(RUN_KEY);
    if (!raw) return null;
    const run = JSON.parse(raw) as FillAllRun;
    return Array.isArray(run?.jobs) ? run : null;
  } catch {
    return null;
  }
}

export function saveFillAllRun(run: FillAllRun | null): void {
  try {
    if (run) window.localStorage?.setItem(RUN_KEY, JSON.stringify(run));
    else window.localStorage?.removeItem(RUN_KEY);
  } catch {
    // Not kept: the press still runs while the page is open.
  }
}

/**
 * Records every planned batch up front, so a closed page loses nothing: the
 * jobs wait on the server, queued and unpaid, until they are run or cancelled.
 * A plan that moved since it was priced is priced once more.
 */
export async function startFillAll(plan: FillAllPlan): Promise<FillAllRun> {
  const run: FillAllRun = { worldKey: plan.worldKey, startedAt: new Date().toISOString(), jobs: [], notStarted: [] };
  for (const cell of plan.cells) {
    let request = { ...fillRequest(cell.target, cell.count, {}, cell.batchIntentId), planDigest: cell.planDigest };
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const submitted = await submitJob(request);
        spendRowIntent(cell.target);
        run.jobs.push({
          jobId: submitted.jobId,
          target: cell.target,
          count: cell.count,
          scopeName: cell.scopeName,
          mechanicName: cell.mechanicName,
        });
        break;
      } catch (error) {
        const extracted = extractApiError(error, "تعذر تسجيل الدفعة");
        const drift = extracted.status === 409 || extracted.code === "PREFLIGHT_PLAN_DRIFT";
        if (drift && attempt === 0) {
          try {
            const again = await preflightJob(fillRequest(cell.target, cell.count, {}, cell.batchIntentId));
            if (!preflightBlocker(again) && again.planDigest) {
              request = { ...request, planDigest: again.planDigest };
              continue;
            }
          } catch {
            // Falls through to «ما انسجلت».
          }
        }
        run.notStarted.push({ target: cell.target, sentence: engineBlockerSentence(extracted.code, extracted.message) });
        break;
      }
    }
    saveFillAllRun(run);
  }
  saveFillAllRun(run);
  return run;
}

/** The engine's lease on a running batch (DEFAULT_LEASE_MS). */
const LEASE_MS = 5 * 60_000;

const FINISHED = new Set(["awaiting_review", "completed", "failed", "cancelled"]);

export type FillAllJobState = "waiting" | "running" | "done" | "failed" | "cancelled" | "unknown";

export function jobState(status: Pick<EngineJobStatus, "status" | "cancellationRequested"> | null): FillAllJobState {
  if (!status) return "unknown";
  if (status.status === "cancelled") return "cancelled";
  if (status.status === "failed") return "failed";
  if (FINISHED.has(status.status)) return "done";
  if (status.cancellationRequested) return "cancelled";
  return status.status === "leased" ? "running" : "waiting";
}

export interface FillAllProgress {
  states: FillAllJobState[];
  finished: number;
  total: number;
  /** Index of the batch running or next to run; null when all are finished. */
  current: number | null;
}

export function fillAllProgress(states: FillAllJobState[]): FillAllProgress {
  const isFinished = (state: FillAllJobState) => state === "done" || state === "failed" || state === "cancelled";
  const current = states.findIndex((state) => !isFinished(state));
  return {
    states,
    finished: states.filter(isFinished).length,
    total: states.length,
    current: current === -1 ? null : current,
  };
}

/** Where a press stands, read only: what a reopened page shows before «كمّل». */
export async function readFillAllProgress(run: FillAllRun): Promise<FillAllProgress> {
  const statuses = await Promise.all(run.jobs.map((job) => getJobStatus(job.jobId).catch(() => null)));
  return fillAllProgress(statuses.map(jobState));
}

/**
 * One step of the press, called every few seconds while the page is open.
 * The engine runs one batch at a time per admin, and a run request answers
 * only when its batch ends, so it is sent without waiting: the step reads
 * where every batch stands and starts the first one still waiting, unless one
 * is already running. A start that the engine turned away («شغّالة») is tried
 * again on a later step, not at once.
 */
export async function stepFillAll(
  run: FillAllRun,
  memory: { lastStart: Map<string, number> },
  now = Date.now(),
  retryMs = 30_000,
): Promise<FillAllProgress> {
  const statuses = await Promise.all(
    run.jobs.map((job) => getJobStatus(job.jobId).catch(() => null)),
  );
  const states = statuses.map(jobState);
  const progress = fillAllProgress(states);
  if (progress.current === null) return progress;

  // A running batch is left alone until its lease could have run out; asking
  // again then either hears «شغّالة» or picks up a batch whose worker died.
  const runningIndex = states.indexOf("running");
  const index = runningIndex === -1 ? progress.current : runningIndex;
  if (states[index] !== "waiting" && states[index] !== "running") return progress;
  const next = run.jobs[index];
  const wait = states[index] === "running" ? LEASE_MS : retryMs;
  const last = memory.lastStart.get(next.jobId);
  if (states[index] === "running" && last === undefined) {
    memory.lastStart.set(next.jobId, now);
    return progress;
  }
  if (last !== undefined && now - last < wait) return progress;
  memory.lastStart.set(next.jobId, now);
  // Not awaited: the answer comes when the batch ends; the next step sees it.
  void runJob(next.jobId).catch(() => undefined);
  return progress;
}

/** «الغِ الباقي»: cancels every batch that has not started; finished ones stay. */
export async function cancelFillAllRest(run: FillAllRun): Promise<number> {
  const statuses = await Promise.all(run.jobs.map((job) => getJobStatus(job.jobId).catch(() => null)));
  let cancelled = 0;
  for (const [index, status] of statuses.entries()) {
    if (jobState(status) !== "waiting") continue;
    try {
      await cancelJob(run.jobs[index].jobId);
      cancelled += 1;
    } catch {
      // Left queued; it never runs on its own.
    }
  }
  saveFillAllRun(null);
  return cancelled;
}

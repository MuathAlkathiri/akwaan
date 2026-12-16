import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { getJobStatus, runJob } from "./api";
import { batchPhase } from "./batch-results";
import { engineBlockerSentence } from "./engine-blockers";
import { extractApiError } from "./job-status-helpers";
import { submitProductionBatch, targetKey, type ProductionBatch } from "./production-batch";

const POLL_MS = 5_000;
/** How long a recorded batch waits before the engine is asked to run it again. */
const RERUN_MS = 30_000;

export type LineState = { kind: "waiting" } | { kind: "starting" } | { kind: "running" } | { kind: "error"; sentence: string };

export interface ProductionQueue {
  /** By `targetKey`; a line with no entry is idle. */
  states: ReadonlyMap<string, LineState>;
  add: (batches: ProductionBatch[]) => void;
  /** Drops the presses that have not started; nothing was recorded for them. */
  clearWaiting: () => void;
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Runs one recorded batch and answers when it is over, with the engine's
 * refusal if it would not run. The run request itself answers only when the
 * batch ends and may be cut off long before, so the batch's own status
 * decides. A batch that went quiet is let go: its block below says so.
 */
async function runToEnd(jobId: string, isStopped: () => boolean): Promise<string | null> {
  let refusal: string | null = null;
  let asked: Promise<void> | null = null;
  let askedAt = 0;
  const ask = () => {
    askedAt = Date.now();
    asked = runJob(jobId).then(
      () => undefined,
      (error: unknown) => {
        const { status, code, message } = extractApiError(error, "تعذر تشغيل الدفعة");
        if (status && status >= 400 && status < 500) refusal = engineBlockerSentence(code, message);
      },
    );
  };
  ask();
  while (!isStopped()) {
    await (asked ? Promise.race([asked, sleep(POLL_MS)]) : sleep(POLL_MS));
    const job = await getJobStatus(jobId).catch(() => null);
    if (job && batchPhase(job) !== "running") return null;
    if (refusal) return refusal;
    // Answered, or still open, with the batch not over: from here only the
    // clock paces the loop.
    asked = null;
    // Another batch of this admin was running, so the engine left it queued.
    if (job?.status === "queued" && Date.now() - askedAt >= RERUN_MS) ask();
  }
  return null;
}

/**
 * The production list's presses, one batch at a time. The engine runs a single
 * batch per admin and leaves a second one queued with nobody to run it, so a
 * press waits here, unrecorded and unpaid, until the one before it is over.
 * Held by the workspace, so moving between its tabs does not lose the line.
 */
export function useProductionQueue(onSubmitted: (jobId: string) => void): ProductionQueue {
  const client = useQueryClient();
  const [states, setStates] = useState<ReadonlyMap<string, LineState>>(() => new Map());
  const waiting = useRef<ProductionBatch[]>([]);
  const claimed = useRef(new Set<string>());
  const working = useRef(false);
  const stopped = useRef(false);
  const submittedRef = useRef(onSubmitted);
  useEffect(() => {
    submittedRef.current = onSubmitted;
  }, [onSubmitted]);
  useEffect(() => {
    stopped.current = false;
    return () => {
      stopped.current = true;
    };
  }, []);

  const mark = useCallback((key: string, state: LineState | null) => {
    if (stopped.current) return;
    setStates((current) => {
      const next = new Map(current);
      if (state) next.set(key, state);
      else next.delete(key);
      return next;
    });
  }, []);

  const work = useCallback(async () => {
    if (working.current) return;
    working.current = true;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["content-engine-inventory"] });
      void client.invalidateQueries({ queryKey: ["content-engine-jobs"] });
    };
    while (waiting.current.length && !stopped.current) {
      const batch = waiting.current.shift()!;
      const key = targetKey(batch.target);
      mark(key, { kind: "starting" });
      const outcome = await submitProductionBatch(batch);
      let problem = outcome.kind === "submitted" ? null : outcome.sentence;
      if (outcome.kind === "submitted" && !stopped.current) {
        submittedRef.current(outcome.jobId);
        mark(key, { kind: "running" });
        refresh();
        problem = await runToEnd(outcome.jobId, () => stopped.current);
      }
      claimed.current.delete(key);
      mark(key, problem ? { kind: "error", sentence: problem } : null);
      refresh();
    }
    working.current = false;
  }, [client, mark]);

  const add = useCallback(
    (batches: ProductionBatch[]) => {
      for (const batch of batches) {
        const key = targetKey(batch.target);
        if (claimed.current.has(key)) continue;
        claimed.current.add(key);
        waiting.current.push(batch);
        mark(key, { kind: "waiting" });
      }
      void work();
    },
    [mark, work],
  );

  const clearWaiting = useCallback(() => {
    for (const batch of waiting.current.splice(0)) {
      const key = targetKey(batch.target);
      claimed.current.delete(key);
      mark(key, null);
    }
  }, [mark]);

  return { states, add, clearWaiting };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { submitProductionBatch, targetKey, type ProductionBatch } from "./production-batch";

export type LineState = { kind: "starting" } | { kind: "error"; sentence: string };

export interface ProductionSubmitter {
  /** By `targetKey`; a line with no entry is idle here: its latest batch says the rest. */
  states: ReadonlyMap<string, LineState>;
  submit: (batches: ProductionBatch[]) => void;
}

/**
 * Sends the production list's presses to the server, which runs them one after
 * another: once a batch is recorded the page can be closed. Held by the
 * workspace, so moving between its tabs does not cut a list of them short.
 */
export function useProductionSubmitter(onSubmitted: (jobId: string) => void): ProductionSubmitter {
  const client = useQueryClient();
  const [states, setStates] = useState<ReadonlyMap<string, LineState>>(() => new Map());
  const sending = useRef(new Set<string>());
  const submittedRef = useRef(onSubmitted);
  useEffect(() => {
    submittedRef.current = onSubmitted;
  }, [onSubmitted]);

  const mark = useCallback((keys: string[], state: LineState | null) => {
    setStates((current) => {
      const next = new Map(current);
      for (const key of keys) {
        if (state) next.set(key, state);
        else next.delete(key);
      }
      return next;
    });
  }, []);

  const submit = useCallback(
    (batches: ProductionBatch[]) => {
      const fresh = batches.filter((batch) => !sending.current.has(targetKey(batch.target)));
      const keys = fresh.map((batch) => targetKey(batch.target));
      keys.forEach((key) => sending.current.add(key));
      mark(keys, { kind: "starting" });
      void (async () => {
        const recorded: string[] = [];
        // In the list's order, so the server's queue has the same one.
        for (const batch of fresh) {
          const key = targetKey(batch.target);
          const outcome = await submitProductionBatch(batch);
          if (outcome.kind === "submitted") {
            recorded.push(key);
            submittedRef.current(outcome.jobId);
            void client.invalidateQueries({ queryKey: ["content-engine-jobs"] });
          } else {
            sending.current.delete(key);
            mark([key], { kind: "error", sentence: outcome.sentence });
          }
        }
        // The line stays «يبدأ…» until the recounted inventory shows its batch.
        await client.invalidateQueries({ queryKey: ["content-engine-inventory"] });
        recorded.forEach((key) => sending.current.delete(key));
        mark(recorded, null);
      })();
    },
    [client, mark],
  );

  return { states, submit };
}

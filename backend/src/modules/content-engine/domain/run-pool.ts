import type { ConfigService } from '@nestjs/config';

/** Questions of one batch judged, or looking for media, at a time. 1 is one by one. */
export const ENGINE_CANDIDATE_CONCURRENCY = 'ENGINE_CANDIDATE_CONCURRENCY';
export const DEFAULT_CANDIDATE_CONCURRENCY = 4;
const MAX_CANDIDATE_CONCURRENCY = 10;

export function candidateConcurrency(
  config: Pick<ConfigService, 'get'> | undefined,
): number {
  const asked = Number(config?.get<string>(ENGINE_CANDIDATE_CONCURRENCY));
  return Number.isInteger(asked) && asked > 0
    ? Math.min(asked, MAX_CANDIDATE_CONCURRENCY)
    : DEFAULT_CANDIDATE_CONCURRENCY;
}

/**
 * Runs the tasks in order, at most `limit` at a time. After a failure no new
 * task starts; the ones running are waited for, so none is still writing when
 * the caller sees the error.
 */
export async function runPool(
  tasks: ReadonlyArray<() => Promise<void>>,
  limit: number,
): Promise<void> {
  const failures: unknown[] = [];
  let next = 0;
  const worker = async () => {
    while (next < tasks.length && failures.length === 0) {
      const task = tasks[next++];
      try {
        await task();
      } catch (error) {
        failures.push(error);
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, worker),
  );
  if (failures.length) throw failures[0];
}

/** At most `limit` calls run together, whoever makes them; the rest queue. */
export function runTogether(
  limit: number,
): <T>(call: () => Promise<T>) => Promise<T> {
  let running = 0;
  const waiting: Array<() => void> = [];
  return async (call) => {
    // A caller let in by one that left takes its place: `running` stays.
    if (running >= limit) await new Promise<void>((go) => waiting.push(go));
    else running += 1;
    try {
      return await call();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running -= 1;
    }
  };
}

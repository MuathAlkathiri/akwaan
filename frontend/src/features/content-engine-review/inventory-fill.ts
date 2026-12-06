import {
  createBatchIntentId,
  getJobStatus,
  preflightJob,
  runJob,
  submitJob,
  type EngineJobRequest,
  type EnginePreflight,
} from "./api";
import { engineBlockerSentence } from "./engine-blockers";
import { extractApiError, isJobRunnable } from "./job-status-helpers";

/** «عبّي ٢٠»: the inventory's one action fills a row with twenty questions. */
export const FILL_COUNT = 20;

export interface FillTarget {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
}

export interface FillChoices {
  batchGuidance?: string;
  difficulty?: string;
  familyKeys?: string[];
}

export type FillOutcome =
  | { kind: "started"; jobId: string; alreadyRunning: boolean }
  | { kind: "existing"; jobId: string }
  | { kind: "blocked"; sentence: string; code: string | null; raw: string | null }
  | { kind: "unknown"; sentence: string };

const INTENT_PREFIX = "akwaan.inventoryFill.";

const rowKey = (target: FillTarget) =>
  `${target.worldKey}/${target.scopeKey}/${target.mechanicKey}`;

/**
 * One fill is one batch intent. It is kept until the server has recorded a
 * job for it, so a retry after a timeout or a reload is the same batch and
 * never a second paid one; once a job exists, the next fill is a new intent.
 */
export function rowIntent(target: FillTarget): string {
  const key = INTENT_PREFIX + rowKey(target);
  try {
    const stored = window.sessionStorage?.getItem(key);
    if (stored) return stored;
    const minted = createBatchIntentId();
    window.sessionStorage?.setItem(key, minted);
    return minted;
  } catch {
    return createBatchIntentId();
  }
}

export function spendRowIntent(target: FillTarget): void {
  try {
    window.sessionStorage?.removeItem(INTENT_PREFIX + rowKey(target));
  } catch {
    // Nothing to spend.
  }
}

export function fillRequest(
  target: FillTarget,
  count: number,
  choices: FillChoices,
  batchIntentId: string,
): EngineJobRequest {
  const guidance = choices.batchGuidance?.trim();
  return {
    worldKey: target.worldKey,
    scopeKey: target.scopeKey,
    mechanicKey: target.mechanicKey,
    targetCount: count,
    batchIntentId,
    ...(choices.difficulty ? { difficulty: choices.difficulty } : {}),
    ...(guidance ? { batchGuidance: guidance } : {}),
    ...(choices.familyKeys?.length ? { familyKeys: [...choices.familyKeys].sort() } : {}),
  };
}

/** Why a preflight would not let this batch start, or null when it would. */
export function preflightBlocker(
  preflight: EnginePreflight,
): { code: string | null; raw: string | null } | null {
  const ready =
    preflight.resolvable &&
    preflight.submissionReady !== false &&
    preflight.pricingConfigured &&
    preflight.withinBatchCap !== false &&
    preflight.withinMonthlyBudget !== false &&
    Boolean(preflight.planDigest);
  if (ready) return null;
  const code =
    preflight.blockedCode ??
    preflight.diagnostic?.code ??
    (preflight.withinBatchCap === false
      ? "BATCH_CAP_EXCEEDED"
      : preflight.withinMonthlyBudget === false
        ? "MONTHLY_BUDGET_EXCEEDED"
        : !preflight.pricingConfigured
          ? "PRICING_NOT_CONFIGURED"
          : null);
  return { code, raw: preflight.blockedReason ?? preflight.diagnostic?.message ?? null };
}

/**
 * Preflight, submit with the plan the preflight priced, then run. The same
 * calls and the same gates as the batch form; nothing is submitted that the
 * preflight would not have allowed.
 */
export async function fillRow(
  target: FillTarget,
  count: number,
  choices: FillChoices,
): Promise<FillOutcome> {
  const intent = rowIntent(target);
  const request = fillRequest(target, count, choices, intent);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let preflight: EnginePreflight;
    try {
      preflight = await preflightJob(request);
    } catch (error) {
      const extracted = extractApiError(error, "تعذر حساب تكلفة الدفعة");
      return {
        kind: "blocked",
        sentence: engineBlockerSentence(extracted.code, extracted.message),
        code: extracted.code ?? null,
        raw: extracted.message,
      };
    }
    const blocker = preflightBlocker(preflight);
    if (blocker) {
      return { kind: "blocked", sentence: engineBlockerSentence(blocker.code, blocker.raw), ...blocker };
    }

    let jobId: string | null = null;
    try {
      const submitted = await submitJob({ ...request, planDigest: preflight.planDigest! });
      jobId = submitted.jobId;
      spendRowIntent(target);
      if (!submitted.created) {
        const existing = await getJobStatus(jobId);
        if (!isJobRunnable(existing)) return { kind: "existing", jobId };
      }
      const run = await runJob(jobId);
      return { kind: "started", jobId, alreadyRunning: run.alreadyRunning };
    } catch (error) {
      const extracted = extractApiError(error, "تعذر بدء الدفعة");
      const unknown = extracted.isTimeoutOrNetwork || !extracted.status || extracted.status >= 500;
      if (!jobId && !unknown && (extracted.status === 409 || extracted.code === "PREFLIGHT_PLAN_DRIFT") && attempt === 0) {
        continue; // The plan moved between preflight and submit: price it again.
      }
      if (unknown) {
        return {
          kind: "unknown",
          sentence: jobId
            ? "انسجلت الدفعة، بس ما تأكدنا إنها اشتغلت — حدّث الصفحة قبل ما تعيد المحاولة."
            : "ما تأكدنا إن الدفعة انسجلت — حدّث الصفحة قبل ما تعيد المحاولة.",
        };
      }
      return {
        kind: "blocked",
        sentence: engineBlockerSentence(extracted.code, extracted.message),
        code: extracted.code ?? null,
        raw: extracted.message,
      };
    }
  }
  return {
    kind: "blocked",
    sentence: "تغيّرت خطة الدفعة مرتين وهي تبدأ — أعد المحاولة.",
    code: "PREFLIGHT_PLAN_DRIFT",
    raw: null,
  };
}

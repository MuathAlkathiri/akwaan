import {
  createBatchIntentId,
  preflightJob,
  submitJob,
  type EngineJobRequest,
  type EnginePreflight,
} from "./api";
import { engineBlockerSentence } from "./engine-blockers";
import { extractApiError } from "./job-status-helpers";

export interface BatchTarget {
  worldKey: string;
  scopeKey: string;
  mechanicKey: string;
}

export interface ProductionBatch {
  target: BatchTarget;
  count: number;
  /** The challenge's own default, sent exactly as the form sends it. */
  difficulty?: string;
}

export type SubmitOutcome =
  | { kind: "submitted"; jobId: string }
  | { kind: "blocked"; sentence: string }
  | { kind: "unknown"; sentence: string };

export const targetKey = (target: BatchTarget) =>
  `${target.worldKey}/${target.scopeKey}/${target.mechanicKey}`;

const intentKey = ({ target, count, difficulty }: ProductionBatch) =>
  `akwaan.production.intent.${targetKey(target)}/${count}/${difficulty ?? ""}`;

/**
 * One press is one batch intent. It is kept until the server has recorded a
 * job for it, so a retry after a timeout or a reload is the same batch and
 * never a second paid one; once a job exists, the next press is a new intent.
 */
export function batchIntent(batch: ProductionBatch): string {
  try {
    const stored = window.sessionStorage?.getItem(intentKey(batch));
    if (stored) return stored;
    const minted = createBatchIntentId();
    window.sessionStorage?.setItem(intentKey(batch), minted);
    return minted;
  } catch {
    return createBatchIntentId();
  }
}

function spendIntent(batch: ProductionBatch): void {
  try {
    window.sessionStorage?.removeItem(intentKey(batch));
  } catch {
    // Nothing to spend.
  }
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

/** Refusals that say how many questions do fit. */
const TOO_BIG_CODES: ReadonlySet<string> = new Set(["BATCH_EXCEEDS_FAMILY_ROOM", "BATCH_REPEATS_ONE_IDEA"]);

/**
 * Preflight, then submit with the plan the preflight priced: the same calls
 * and the same gates as the batch form. Nothing is submitted that the
 * preflight would not have allowed. Running it is the queue's.
 */
export async function submitProductionBatch(batch: ProductionBatch): Promise<SubmitOutcome> {
  let request: EngineJobRequest = {
    ...batch.target,
    targetCount: batch.count,
    batchIntentId: batchIntent(batch),
    ...(batch.difficulty ? { difficulty: batch.difficulty } : {}),
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let preflight: EnginePreflight;
    try {
      preflight = await preflightJob(request);
      // The families have fewer answers, or fewer different ideas, than the
      // cell is short of: ask for what fits rather than for repeats.
      const fits = preflight.maxTargetCount ?? 0;
      if (TOO_BIG_CODES.has(preflight.blockedCode ?? "") && fits >= 1 && fits < request.targetCount) {
        request = { ...request, targetCount: fits };
        preflight = await preflightJob(request);
      }
    } catch (error) {
      const extracted = extractApiError(error, "تعذر حساب تكلفة الدفعة");
      return { kind: "blocked", sentence: engineBlockerSentence(extracted.code, extracted.message) };
    }
    const blocker = preflightBlocker(preflight);
    if (blocker) return { kind: "blocked", sentence: engineBlockerSentence(blocker.code, blocker.raw) };

    try {
      const submitted = await submitJob({ ...request, planDigest: preflight.planDigest! });
      spendIntent(batch);
      return { kind: "submitted", jobId: submitted.jobId };
    } catch (error) {
      const extracted = extractApiError(error, "تعذر بدء الدفعة");
      if (extracted.isTimeoutOrNetwork || !extracted.status || extracted.status >= 500)
        return { kind: "unknown", sentence: "ما تأكدنا إن الدفعة انسجلت — حدّث الصفحة قبل ما تعيد المحاولة." };
      const drifted = extracted.status === 409 || extracted.code === "PREFLIGHT_PLAN_DRIFT";
      if (drifted && attempt === 0) continue; // The plan moved between preflight and submit: price it again.
      return { kind: "blocked", sentence: engineBlockerSentence(extracted.code, extracted.message) };
    }
  }
  return { kind: "blocked", sentence: "تغيّرت خطة الدفعة مرتين وهي تبدأ — أعد المحاولة." };
}

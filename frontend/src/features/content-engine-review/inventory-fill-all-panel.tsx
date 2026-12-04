import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";

import { AdminButton } from "@/components/admin";
import { sarFromMicros } from "@/features/dashboard/overview";

import { getEngineBudget, type EngineInventoryRow } from "./api";
import { expectedApproved, useAcceptance } from "./acceptance";
import { MISSING_DISPLAY_NAME } from "./engine-names";
import {
  FILL_ALL_LIMITS,
  cancelFillAllRest,
  fillAllCells,
  planFillAll,
  readFillAllProgress,
  readFillAllRun,
  saveFillAllRun,
  startFillAll,
  stepFillAll,
  type FillAllPlan,
  type FillAllProgress,
  type FillAllRun,
} from "./inventory-fill-all";
import { CELL_TARGET } from "./inventory-matrix";

const sar = (value: number) => sarFromMicros(Math.round(value * 1_000_000));
const cellName = (cell: { scopeName: string | null; mechanicName: string | null }) =>
  `${cell.scopeName ?? MISSING_DISPLAY_NAME} · ${cell.mechanicName ?? MISSING_DISPLAY_NAME}`;
const cells = (n: number) => (n === 1 ? "خانة وحدة" : n === 2 ? "خانتين" : `${n} خانات`);

const STEP_MS = 5000;

/** The confirmation line: what a press will do and roughly what it costs. */
export function planSentence(plan: FillAllPlan, worldName: string): string {
  return `بنعبّي ${cells(plan.cells.length)} في «${worldName}»: ${plan.questions} سؤال، حوالي ${sar(plan.sar)}.`;
}

/** Why the plan stopped where it did, when it did not fill everything short. */
export function planStopSentence(plan: FillAllPlan): string | null {
  if (plan.stoppedBy === "budget")
    return plan.availableSar < FILL_ALL_LIMITS.maxSar
      ? `وقفنا عند الباقي من ميزانية الشهر (${sar(plan.availableSar)}).`
      : `وقفنا عند ${sar(FILL_ALL_LIMITS.maxSar)} للضغطة الوحدة. اضغط مرة ثانية بعد ما تراجع.`;
  return null;
}

type Mode =
  | { kind: "idle" }
  | { kind: "pricing" }
  | { kind: "confirm"; plan: FillAllPlan }
  | { kind: "starting" }
  | { kind: "nothing"; sentence: string };

/**
 * «عبّي كل الناقص»: plans the World's short cells, says what it will cost,
 * records every batch, then runs them one at a time while the page is open.
 * A press survives a closed page: its batches wait queued, unpaid, for «كمّل».
 */
export function FillAllControl({
  worldKey,
  worldName,
  nameOfWorld,
  rows,
  limits,
  engineReady,
  awaitingReview,
  onOpenReview,
}: {
  worldKey: string;
  worldName: string;
  nameOfWorld: (worldKey: string) => string | null;
  rows: EngineInventoryRow[];
  limits: { minTargetCount: number; maxTargetCount: number };
  engineReady: boolean;
  awaitingReview: number;
  onOpenReview: () => void;
}) {
  const queryClient = useQueryClient();
  const acceptance = useAcceptance();
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const [run, setRun] = useState<FillAllRun | null>(readFillAllRun);
  // A press found on load waits for «كمّل»; one started here runs at once.
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState<FillAllProgress | null>(null);
  const memory = useRef({ lastStart: new Map<string, number>() });
  const finishedRef = useRef(-1);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["content-engine-inventory"] });
    void queryClient.invalidateQueries({ queryKey: ["content-engine-inventory-summary"] });
    void queryClient.invalidateQueries({ queryKey: ["content-engine-budget"] });
  };

  useEffect(() => {
    if (!run || active) return;
    let stopped = false;
    readFillAllProgress(run)
      .then((read) => !stopped && setProgress(read))
      .catch(() => undefined);
    return () => {
      stopped = true;
    };
  }, [run, active]);

  useEffect(() => {
    if (!run || !active) return;
    let stopped = false;
    const tick = async () => {
      try {
        const next = await stepFillAll(run, memory.current);
        if (stopped) return;
        setProgress(next);
        if (next.finished !== finishedRef.current) {
          finishedRef.current = next.finished;
          refresh();
        }
        if (next.current === null) setActive(false);
      } catch {
        // The next tick reads again.
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), STEP_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, active]);

  const short = fillAllCells(rows, limits);
  const backlogFull = awaitingReview >= FILL_ALL_LIMITS.reviewBacklog;

  const price = async () => {
    setMode({ kind: "pricing" });
    if (!short.length) {
      setMode({ kind: "nothing", sentence: `كل الخانات فيها ${CELL_TARGET} أو أكثر، مع اللي ينتظر المراجعة.` });
      return;
    }
    let availableSar: number = FILL_ALL_LIMITS.maxSar;
    try {
      const budget = await queryClient.fetchQuery({ queryKey: ["content-engine-budget"], queryFn: getEngineBudget });
      availableSar = Math.max(0, budget.capMicros - budget.spentMicros - budget.reservedMicros) / 1_000_000;
    } catch {
      // Each batch's own preflight still refuses what the month cannot pay.
    }
    const plan = await planFillAll(worldKey, short, availableSar);
    if (!plan.cells.length) {
      setMode({
        kind: "nothing",
        sentence:
          plan.stoppedBy === "budget"
            ? `ميزانية الشهر ما تكفي ولا خانة (باقي ${sar(availableSar)}).`
            : (plan.skipped[0]?.sentence ?? "المحرك ما قبل ولا خانة."),
      });
      return;
    }
    setMode({ kind: "confirm", plan });
  };

  const start = async (plan: FillAllPlan) => {
    setMode({ kind: "starting" });
    const started = await startFillAll(plan);
    memory.current = { lastStart: new Map() };
    finishedRef.current = -1;
    setProgress(null);
    setMode({ kind: "idle" });
    if (!started.jobs.length) {
      saveFillAllRun(null);
      setMode({ kind: "nothing", sentence: started.notStarted[0]?.sentence ?? "ما انسجلت ولا دفعة." });
      return;
    }
    setRun(started);
    setActive(true);
    refresh();
  };

  const cancelRest = async () => {
    if (!run) return;
    setActive(false);
    await cancelFillAllRest(run);
    setRun(null);
    setProgress(null);
    refresh();
  };

  const forget = () => {
    saveFillAllRun(null);
    setRun(null);
    setProgress(null);
  };

  if (run) {
    const runWorld = nameOfWorld(run.worldKey) ?? MISSING_DISPLAY_NAME;
    const done = progress?.current === null && progress.total > 0;
    const failed = progress?.states.filter((state) => state === "failed").length ?? 0;
    const current = progress?.current != null ? run.jobs[progress.current] : null;
    const finished = progress?.finished ?? 0;
    return (
      <div className="space-y-2 rounded-xl border-2 border-brand-navy bg-white p-4 text-brand-navy" data-testid="fill-all-run" role="status">
        {done ? (
          <>
            <p className="font-bold">
              خلصت تعبئة «{runWorld}»: {cells(run.jobs.length)}
              {failed > 0 ? `، ${failed} منها فشلت` : ""}.
            </p>
            <div className="flex flex-wrap gap-2">
              <AdminButton size="sm" variant="primary" onClick={() => { forget(); onOpenReview(); }}>
                راجع الأسئلة
                <ArrowLeft className="size-4" aria-hidden />
              </AdminButton>
              <AdminButton size="sm" onClick={forget}>
                تم
              </AdminButton>
            </div>
          </>
        ) : (
          <>
            <p className="font-bold">
              {active
                ? `تعبئة «${runWorld}»: خلصت ${finished} من ${run.jobs.length}`
                : `باقي ${cells(run.jobs.length - finished)} من آخر تعبئة لـ«${runWorld}»`}
            </p>
            {active && current && <p className="text-small">الحين: {cellName(current)}</p>}
            {active && (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-brand-wash" aria-hidden>
                  <div
                    className="h-full rounded-full bg-brand-purple"
                    style={{ width: `${Math.round((finished / Math.max(1, run.jobs.length)) * 100)}%` }}
                  />
                </div>
                <p className="text-caption text-brand-slate">
                  الدفعات تشتغل وحدة ورا الثانية. لو قفلت الصفحة، اللي شغّالة تكمّل والباقي ينتظرك بدون صرف.
                </p>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {!active && (
                <AdminButton size="sm" variant="primary" data-testid="fill-all-resume" onClick={() => setActive(true)}>
                  كمّل
                </AdminButton>
              )}
              <AdminButton size="sm" data-testid="fill-all-cancel" onClick={() => void cancelRest()}>
                الغِ الباقي
              </AdminButton>
            </div>
          </>
        )}
        {run.notStarted.length > 0 && (
          <p className="text-caption text-brand-bronze">
            {cells(run.notStarted.length)} ما انسجلت: {run.notStarted[0].sentence}
          </p>
        )}
      </div>
    );
  }

  if (mode.kind === "confirm") {
    const { plan } = mode;
    const expected = expectedApproved(plan.cells, acceptance.data);
    const stop = planStopSentence(plan);
    return (
      <div className="space-y-3 rounded-xl border-2 border-brand-navy bg-white p-4 text-brand-navy" data-testid="fill-all-confirm">
        <p className="text-body font-bold">
          {planSentence(plan, worldName)}
          {expected !== null && ` تتوقع حوالي ${expected} معتمد.`}
        </p>
        <p className="text-small text-brand-slate">
          باقي لك هالشهر {sar(plan.availableSar)}.{stop ? ` ${stop}` : ""}
        </p>
        <details className="text-small">
          <summary className="cursor-pointer font-bold">الخانات</summary>
          <ul className="mt-2 space-y-1">
            {plan.cells.map((cell) => (
              <li key={`${cell.target.scopeKey}/${cell.target.mechanicKey}`} className="flex justify-between gap-3">
                <span>{cellName(cell)}</span>
                <span className="font-semibold">
                  {cell.count} سؤال · {sar(cell.sar)}
                </span>
              </li>
            ))}
          </ul>
        </details>
        {plan.skipped.length > 0 && (
          <details className="text-small">
            <summary className="cursor-pointer font-bold text-brand-bronze">
              {cells(plan.skipped.length)} ما تقدر تتعبّى الحين
            </summary>
            <ul className="mt-2 space-y-1">
              {plan.skipped.map((cell) => (
                <li key={`${cell.target.scopeKey}/${cell.target.mechanicKey}`}>
                  <span className="font-semibold">{cellName(cell)}:</span> {cell.sentence}
                </li>
              ))}
            </ul>
          </details>
        )}
        <div className="flex flex-wrap gap-2">
          <AdminButton size="sm" variant="primary" data-testid="fill-all-start" onClick={() => void start(plan)}>
            ابدأ
          </AdminButton>
          <AdminButton size="sm" onClick={() => setMode({ kind: "idle" })}>
            لا
          </AdminButton>
        </div>
      </div>
    );
  }

  const disabledReason = !engineReady
    ? "المحرك مو جاهز يولّد الحين."
    : backlogFull
      ? `عندك ${awaitingReview} سؤال ينتظر قرارك. راجعها قبل ما تعبّي أكثر.`
      : null;

  return (
    <div className="flex flex-wrap items-center gap-3" data-testid="fill-all">
      <AdminButton
        size="sm"
        variant="primary"
        data-testid="fill-all-button"
        disabled={Boolean(disabledReason) || mode.kind === "pricing" || mode.kind === "starting"}
        onClick={() => void price()}
      >
        {mode.kind === "pricing" ? "جارٍ حساب التكلفة…" : mode.kind === "starting" ? "جارٍ تسجيل الدفعات…" : "عبّي كل الناقص"}
      </AdminButton>
      {disabledReason ? (
        <p className="text-small font-semibold text-brand-bronze" data-testid="fill-all-blocked">
          {disabledReason}
          {backlogFull && (
            <button type="button" className="ms-2 underline" onClick={onOpenReview}>
              راجعها
            </button>
          )}
        </p>
      ) : mode.kind === "nothing" ? (
        <p className="text-small text-brand-slate" data-testid="fill-all-nothing">
          {mode.sentence}
        </p>
      ) : (
        <p className="text-caption text-brand-slate">
          حتى {FILL_ALL_LIMITS.maxQuestions} سؤال، {FILL_ALL_LIMITS.perCell} لكل خانة، و{sar(FILL_ALL_LIMITS.maxSar)} بالكثير. تشوف التكلفة قبل ما تبدأ.
        </p>
      )}
    </div>
  );
}

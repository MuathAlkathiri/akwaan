import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { AdminButton, AdminMono, AdminStatusChip } from "@/components/admin";

import {
  getAuthoringOptions,
  getInventory,
  listScopeFamilies,
  preflightJob,
  runJob,
  type EngineAuthoringOptions,
  type EngineInventory,
  type EngineInventoryRow,
} from "./api";
import { EngineBlocker, costSuffix, explanationSentence } from "./engine-blockers";
import { MISSING_DISPLAY_NAME, buildEngineNames } from "./engine-names";
import {
  FILL_COUNT,
  fillRequest,
  fillRow,
  preflightBlocker,
  rowIntent,
  type FillChoices,
  type FillTarget,
} from "./inventory-fill";
import { acceptanceLine, lossLine, useAcceptance } from "./acceptance";
import { EngineOverview } from "./engine-overview";
import { FillAllControl } from "./inventory-fill-all-panel";
import { InventoryMatrix, InventorySummary, buildInventoryMatrix } from "./inventory-matrix";
import { playersLeftLabel, usePlayersLeft } from "@/features/dashboard/players-left";
import { DIFFICULTY_LABELS, extractApiError } from "./job-status-helpers";

const ar = (value: number) => value.toLocaleString("en-US");

const rowId = (row: { worldKey: string; scopeKey: string; mechanicKey: string }) =>
  `${row.worldKey}/${row.scopeKey}/${row.mechanicKey}`;

const WORLD_STORAGE_KEY = "akwaan.inventory.worldKey";

const readRememberedWorld = (): string => {
  try {
    return window.localStorage?.getItem(WORLD_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
};

const FIELD =
  "w-full min-w-0 rounded-[10px] border-2 border-brand-navy bg-white px-3 py-2 text-small text-brand-navy";

/** What the row says about its latest batch, in one line. */
export function rowProgress(
  row: EngineInventoryRow,
): { tone: "running" | "stalled" | "failed"; text: string } | null {
  const job = row.latestJob;
  if (!job) return null;
  if (job.phase === "running")
    return { tone: "running", text: `جارٍ التوليد… ${ar(job.generated)} من ${ar(job.targetCount)}` };
  if (job.phase === "stalled")
    return { tone: "stalled", text: `توقف التوليد عند ${ar(job.generated)} من ${ar(job.targetCount)}` };
  if (job.phase === "failed")
    return {
      tone: "failed",
      text: `فشل التوليد — ${job.lastError ? explanationSentence(job.lastError) : "سبب غير معروف."}`,
    };
  return null;
}

/**
 * The inventory: one row per Scope and mechanic, thinnest first, each with a
 * single action. Batches are the engine's business; the row shows only what
 * the owner acts on — how many are approved, a fill in progress, what waits
 * for a decision, and why a fill failed.
 */
export function InventoryPanel({
  onOpenReview,
}: {
  onOpenReview: (selection: { worldKey: string; scopeKey: string; jobId: string }) => void;
}) {
  const options = useQuery<EngineAuthoringOptions>({
    queryKey: ["content-engine-options"],
    queryFn: getAuthoringOptions,
    staleTime: 5 * 60_000,
  });
  const names = useMemo(() => buildEngineNames(options.data), [options.data]);
  // One World at a time: counting every Scope of every World in one request
  // is slow on a small server and starves the rest of the page.
  const worlds = useMemo(
    () =>
      (options.data?.worlds ?? [])
        .filter((world) => world.eligible)
        .map((world) => ({ key: world.worldKey, name: names.world(world.worldKey) ?? MISSING_DISPLAY_NAME }))
        .sort(
          (a, b) =>
            Number(a.name === MISSING_DISPLAY_NAME) - Number(b.name === MISSING_DISPLAY_NAME) ||
            a.name.localeCompare(b.name, "ar"),
        ),
    [options.data, names],
  );
  const [chosenWorld, setChosenWorld] = useState(readRememberedWorld);
  const worldKey = worlds.some((world) => world.key === chosenWorld) ? chosenWorld : (worlds[0]?.key ?? "");
  const chooseWorld = (key: string) => {
    setChosenWorld(key);
    try {
      window.localStorage?.setItem(WORLD_STORAGE_KEY, key);
    } catch {
      // Not remembered; the choice still applies.
    }
  };
  const inventory = useQuery<EngineInventory>({
    queryKey: ["content-engine-inventory", worldKey],
    queryFn: () => getInventory({ worldKey }),
    enabled: Boolean(worldKey),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    // Only a fill in progress moves on its own; an idle list waits for «تحديث».
    refetchInterval: (query) =>
      query.state.data?.rows.some((row) => row.latestJob?.phase === "running") ? 8000 : false,
  });

  const data = inventory.data;
  const matrix = useMemo(() => (data ? buildInventoryMatrix(data.rows, options.data) : null), [data, options.data]);
  const count = data ? Math.max(data.limits.minTargetCount, Math.min(FILL_COUNT, data.limits.maxTargetCount)) : FILL_COUNT;

  return (
    <section className="space-y-4" data-testid="inventory-panel" aria-labelledby="inventory-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="inventory-heading" className="font-display text-h3 font-black text-brand-navy">
            المخزون
          </h2>
          <p className="text-small text-brand-slate">
            كم سؤال معتمد عندك لكل نطاق وتحدي. اضغط أي خانة عشان تعبّيها.
          </p>
        </div>
        <div className="flex items-end gap-2">
          <label className="flex min-w-[12rem] flex-col gap-1 text-caption font-bold text-brand-navy">
            العالم
            <select
              aria-label="العالم"
              className={`${FIELD} h-10 py-0`}
              value={worldKey}
              disabled={!worlds.length}
              onChange={(event) => chooseWorld(event.target.value)}
            >
              {!worlds.length && <option value="">{options.isLoading ? "جارٍ التحميل…" : "لا توجد عوالم"}</option>}
              {worlds.map((world) => (
                <option key={world.key} value={world.key}>
                  {world.name}
                </option>
              ))}
            </select>
          </label>
          <AdminButton
            size="sm"
            aria-label="تحديث المخزون"
            onClick={() => void inventory.refetch()}
            disabled={inventory.isFetching}
          >
            <RefreshCw className={`size-4 ${inventory.isFetching ? "animate-spin" : ""}`} aria-hidden />
            تحديث
          </AdminButton>
        </div>
      </div>

      <EngineOverview worldKey={worldKey} onChooseWorld={chooseWorld} />

      {(options.isLoading || inventory.isLoading) && (
        <div className="space-y-2" data-testid="inventory-loading">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border-2 border-brand-mist bg-brand-wash" />
          ))}
        </div>
      )}

      {inventory.isError && (
        <EngineBlocker
          testId="inventory-error"
          code={extractApiError(inventory.error, "").code ?? null}
          reason={extractApiError(inventory.error, "تعذر تحميل المخزون — حدّث الصفحة.").message}
        />
      )}

      {data && !data.engine.submissionReady && (
        <EngineBlocker
          testId="inventory-engine-problem"
          tone="gold"
          explanation={data.engine.problem}
          code={data.engine.problem ? undefined : "PROVIDER_CONFIG_INCOMPLETE"}
        />
      )}

      {options.isSuccess && !worlds.length && (
        <p className="rounded-xl border-2 border-brand-navy bg-white p-6 text-center text-small text-brand-slate" data-testid="inventory-no-worlds">
          ما فيه عالم يقدر المحرك يولّد له الحين.
        </p>
      )}

      {data && data.rows.length === 0 && (
        <p className="rounded-xl border-2 border-brand-navy bg-white p-6 text-center text-small text-brand-slate" data-testid="inventory-empty">
          ما فيه نطاق ومكانيكا يقدر المحرك يولّد لهم في هذا العالم.
        </p>
      )}

      {data && matrix && data.rows.length > 0 && (
        <>
          <InventorySummary
            summary={matrix.summary}
            onOpenReview={() => onOpenReview({ worldKey, scopeKey: "", jobId: "" })}
          />
          <FillAllControl
            worldKey={worldKey}
            worldName={names.world(worldKey) ?? MISSING_DISPLAY_NAME}
            nameOfWorld={(key) => names.world(key)}
            rows={data.rows}
            limits={data.limits}
            engineReady={data.engine.submissionReady}
            awaitingReview={matrix.summary.awaitingReview}
            onOpenReview={() => onOpenReview({ worldKey, scopeKey: "", jobId: "" })}
          />
          <WorldPlayersLeft worldId={data.worldId ?? null} />
          <InventoryMatrix
            model={matrix}
            renderDetail={(row) => (
              <InventoryRow
                key={rowId(row)}
                row={row}
                count={count}
                engineReady={data.engine.submissionReady}
                worldName={names.world(row.worldKey)}
                options={options.data}
                guidanceLimit={options.data?.limits.maxBatchGuidanceLength ?? 1000}
                onOpenReview={onOpenReview}
              />
            )}
          />
        </>
      )}

      {data && data.unreadable.length > 0 && (
        <details className="rounded-xl border-2 border-brand-navy bg-white p-4 text-small text-brand-navy" data-testid="inventory-unreadable">
          <summary className="cursor-pointer font-bold">
            {ar(data.unreadable.length)} {data.unreadable.length === 1 ? "نطاق" : "نطاقات"} ما قدرنا نعدّ أسئلتها
          </summary>
          <ul className="mt-2 space-y-1 text-caption">
            {data.unreadable.map((item) => (
              <li key={`${item.worldKey}/${item.scopeKey}`}>
                <span className="font-bold">{names.scope(item.scopeKey, item.worldKey) ?? MISSING_DISPLAY_NAME}</span>{" "}
                <AdminMono className="font-normal">{item.reason}</AdminMono>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

type RowState =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "error"; sentence: string; code: string | null; raw: string | null };

function InventoryRow({
  row,
  count,
  engineReady,
  worldName,
  options,
  guidanceLimit,
  onOpenReview,
}: {
  row: EngineInventoryRow;
  count: number;
  engineReady: boolean;
  worldName: string | null;
  options: EngineAuthoringOptions | undefined;
  guidanceLimit: number;
  onOpenReview: (selection: { worldKey: string; scopeKey: string; jobId: string }) => void;
}) {
  const queryClient = useQueryClient();
  const target: FillTarget = { worldKey: row.worldKey, scopeKey: row.scopeKey, mechanicKey: row.mechanicKey };
  const [state, setState] = useState<RowState>({ kind: "idle" });
  const [choices, setChoices] = useState<FillChoices>({});
  const [choicesOpen, setChoicesOpen] = useState(false);
  const [cost, setCost] = useState<{ key: string; sar: number } | null>(null);

  const scopeMechanic = useMemo(() => {
    const scope =
      options?.worlds.find((w) => w.worldKey === row.worldKey)?.scopes.find((s) => s.scopeKey === row.scopeKey) ??
      options?.scopes.find((s) => s.worldKey === row.worldKey && s.scopeKey === row.scopeKey);
    return scope?.mechanics.find((m) => m.mechanicKey === row.mechanicKey) ?? null;
  }, [options, row.worldKey, row.scopeKey, row.mechanicKey]);
  const difficulty = choices.difficulty ?? scopeMechanic?.defaultDifficulty ?? undefined;
  const effective: FillChoices = { ...choices, difficulty: scopeMechanic?.supportsDifficultySelection ? difficulty : undefined };
  const choicesKey = JSON.stringify([count, effective]);

  const families = useQuery({
    queryKey: ["content-engine-families", row.worldKey, row.scopeKey, row.mechanicKey],
    queryFn: () => listScopeFamilies(target),
    enabled: choicesOpen,
    staleTime: 5 * 60_000,
  });

  const acceptance = useAcceptance();
  const cellStats = acceptance.data?.cells.find(
    (c) => c.worldKey === row.worldKey && c.scopeKey === row.scopeKey && c.mechanicKey === row.mechanicKey,
  );
  const kept = acceptanceLine(cellStats);
  const lost = lossLine(cellStats);
  const job = row.latestJob;
  const running = job?.phase === "running";
  const progress = rowProgress(row);
  const scopeName = row.scopeName ?? MISSING_DISPLAY_NAME;
  const mechanicName = row.mechanicName ?? MISSING_DISPLAY_NAME;
  const busy = state.kind === "busy";

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["content-engine-inventory"] });
    void queryClient.invalidateQueries({ queryKey: ["content-engine-jobs"] });
  };

  // The cost is read before the click, so the button can say it.
  const priceIt = async () => {
    if (!engineReady || running || busy || cost?.key === choicesKey) return;
    try {
      const preflight = await preflightJob(fillRequest(target, count, effective, rowIntent(target)));
      if (!preflightBlocker(preflight) && typeof preflight.totalEstimatedSar === "number")
        setCost({ key: choicesKey, sar: preflight.totalEstimatedSar });
    } catch {
      // The click prices it again and says why if it cannot.
    }
  };

  const fill = async () => {
    if (busy) return;
    setState({ kind: "busy" });
    const outcome = await fillRow(target, count, effective);
    if (outcome.kind === "blocked") setState({ kind: "error", sentence: outcome.sentence, code: outcome.code, raw: outcome.raw });
    else if (outcome.kind === "unknown") setState({ kind: "error", sentence: outcome.sentence, code: null, raw: null });
    else setState({ kind: "idle" });
    refresh();
  };

  const resume = async () => {
    if (!job || busy) return;
    setState({ kind: "busy" });
    try {
      await runJob(job.jobId);
      setState({ kind: "idle" });
    } catch (error) {
      const extracted = extractApiError(error, "تعذر إكمال الدفعة — حدّث الصفحة وحاول مرة ثانية.");
      setState({ kind: "error", sentence: extracted.message, code: extracted.code ?? null, raw: null });
    }
    refresh();
  };

  const fillLabel = busy
    ? "جارٍ البدء…"
    : `${progress?.tone === "failed" ? "أعد المحاولة" : `عبّي ${ar(count)}`}${cost?.key === choicesKey ? costSuffix(cost.sar) : ""}`;

  return (
    <li
      className="rounded-xl border-2 border-brand-navy bg-white p-4"
      data-testid={`inventory-row-${rowId(row)}`}
      data-phase={job?.phase ?? "none"}
    >
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-[13rem] flex-1">
          <p className="text-body font-bold text-brand-navy">
            {scopeName} · {mechanicName}
          </p>
          <p className="text-caption text-brand-slate">{worldName ?? MISSING_DISPLAY_NAME}</p>
          {kept && (
            <div className="mt-1.5 text-caption" data-testid="inventory-acceptance">
              <p className="font-semibold text-brand-navy">
                آخر {acceptance.data?.days} يوم: {kept}
              </p>
              {lost && <p className="text-brand-slate">{lost}</p>}
            </div>
          )}
        </div>

        <div className="text-center" data-testid="inventory-approved">
          {row.approved === null ? (
            <AdminStatusChip tone="pending" title={row.unreadableReason ?? undefined}>
              تعذّر العد
            </AdminStatusChip>
          ) : (
            <>
              <p className="font-display text-h2 font-black leading-none text-brand-navy">
                {ar(row.approved)}
              </p>
              <p className="mt-1 text-caption text-brand-slate">معتمد</p>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {row.awaitingReview > 0 && (
            <AdminButton
              size="sm"
              data-testid="inventory-open-review"
              onClick={() =>
                onOpenReview({
                  worldKey: row.worldKey,
                  scopeKey: row.scopeKey,
                  jobId: "",
                })
              }
            >
              {ar(row.awaitingReview)} ينتظرون قرارك
              <ArrowLeft className="size-4" aria-hidden />
            </AdminButton>
          )}
          {job?.phase === "stalled" && job.resumable && (
            <AdminButton size="sm" data-testid="inventory-resume" disabled={busy} onClick={() => void resume()}>
              كمّل التوليد
            </AdminButton>
          )}
          <AdminButton
            size="sm"
            variant="primary"
            data-testid="inventory-fill"
            disabled={!engineReady || running || busy}
            onPointerEnter={() => void priceIt()}
            onFocus={() => void priceIt()}
            onClick={() => void fill()}
          >
            {fillLabel}
          </AdminButton>
        </div>
      </div>

      {progress && (
        <div className="mt-3" data-testid="inventory-progress">
          {progress.tone === "failed" ? (
            <EngineBlocker
              testId="inventory-failure"
              explanation={job?.lastError ?? null}
              code={job?.lastError ? undefined : "UNKNOWN"}
            />
          ) : (
            <div className="space-y-1.5">
              <p className={`text-small font-semibold ${progress.tone === "stalled" ? "text-brand-bronze" : "text-brand-navy"}`} role="status">
                {progress.text}
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-brand-wash" aria-hidden>
                <div
                  className={`h-full rounded-full ${progress.tone === "stalled" ? "bg-brand-gold" : "bg-brand-purple"}`}
                  style={{ width: `${Math.min(100, Math.round(((job?.generated ?? 0) / Math.max(1, job?.targetCount ?? 1)) * 100))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {state.kind === "error" && (
        <div className="mt-3">
          <EngineBlocker testId="inventory-fill-error" code={state.code} reason={state.raw ?? state.sentence} />
        </div>
      )}

      <details
        className="mt-3 text-small text-brand-navy"
        data-testid="inventory-choices"
        onToggle={(event) => setChoicesOpen((event.target as HTMLDetailsElement).open)}
      >
        <summary className="cursor-pointer text-caption font-bold text-brand-slate">خيارات</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-caption font-bold md:col-span-2">
            توجيه للدفعة (اختياري)
            <textarea
              className={FIELD}
              rows={2}
              maxLength={guidanceLimit}
              value={choices.batchGuidance ?? ""}
              placeholder="مثلاً: ركّز على المواسم الأولى"
              onChange={(event) => {
                setCost(null);
                setChoices((current) => ({ ...current, batchGuidance: event.target.value }));
              }}
            />
          </label>
          {scopeMechanic?.supportsDifficultySelection && (
            <label className="flex flex-col gap-1 text-caption font-bold">
              الصعوبة
              <select
                className={`${FIELD} h-10 py-0`}
                value={difficulty ?? ""}
                onChange={(event) => {
                  setCost(null);
                  setChoices((current) => ({ ...current, difficulty: event.target.value }));
                }}
              >
                {scopeMechanic.supportedDifficulties.map((value) => (
                  <option key={value} value={value}>
                    {DIFFICULTY_LABELS[value] ?? value}
                  </option>
                ))}
              </select>
            </label>
          )}
          <fieldset className="md:col-span-2">
            <legend className="text-caption font-bold">العائلات (بلا اختيار: المحرك يوزّع بنفسه)</legend>
            {families.isLoading && <p className="text-caption text-brand-slate">جارٍ التحميل…</p>}
            <div className="mt-1 flex flex-wrap gap-2">
              {families.data?.families.map((family) => {
                const checked = choices.familyKeys?.includes(family.familyKey) ?? false;
                return (
                  <label
                    key={family.familyKey}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-brand-navy px-3 py-1 text-caption ${checked ? "bg-brand-lavender" : "bg-white"}`}
                  >
                    <input
                      type="checkbox"
                      className="accent-brand-navy"
                      checked={checked}
                      onChange={() => {
                        setCost(null);
                        setChoices((current) => {
                          const keys = new Set(current.familyKeys ?? []);
                          if (keys.has(family.familyKey)) keys.delete(family.familyKey);
                          else keys.add(family.familyKey);
                          return { ...current, familyKeys: [...keys] };
                        });
                      }}
                    />
                    {family.name}
                    {family.free && <span className="text-brand-slate">· مجانية</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
      </details>
    </li>
  );
}

/** Under the World's summary: its players who are close to having seen it all. */
function WorldPlayersLeft({ worldId }: { worldId: string | null }) {
  const playersLeft = usePlayersLeft();
  const label = worldId
    ? playersLeftLabel(playersLeft.data?.worlds.find((row) => row.worldId === worldId))
    : null;
  if (!label) return null;
  return (
    <p className="text-small font-semibold text-brand-bronze" data-testid="inventory-players-left">
      لاعبين هالعالم: {label}. ولّد له قبل ما تتكرر عليهم الأسئلة.
    </p>
  );
}

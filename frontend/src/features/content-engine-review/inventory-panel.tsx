import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { AdminButton, AdminMono, AdminStatusChip } from "@/components/admin";

import {
  getAuthoringOptions,
  getInventory,
  runJob,
  type EngineAuthoringOptions,
  type EngineInventory,
  type EngineInventoryRow,
} from "./api";
import { EngineBlocker, explanationSentence } from "./engine-blockers";
import { MISSING_DISPLAY_NAME, buildEngineNames } from "./engine-names";
import { acceptanceLine, lossLine, useAcceptance } from "./acceptance";
import { EngineOverview } from "./engine-overview";
import { matchesLeftLabel, readProductionSettings } from "./production-plan";
import { InventoryMatrix, InventorySummary, buildInventoryMatrix } from "./inventory-matrix";
import { playersLeftLabel, usePlayersLeft } from "@/features/dashboard/players-left";
import { extractApiError } from "./job-status-helpers";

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
 * The inventory, read only: what each Scope holds for each challenge on the
 * World's board, what it still needs, and what its last batch did. Generating
 * starts from the production list on the generator page.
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
  const [{ matches }] = useState(readProductionSettings);
  const inventory = useQuery<EngineInventory>({
    queryKey: ["content-engine-inventory", worldKey, matches],
    queryFn: () => getInventory({ worldKey, matches }),
    enabled: Boolean(worldKey),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    // Only a batch in progress moves on its own; an idle list waits for «تحديث».
    refetchInterval: (query) =>
      query.state.data?.rows.some((row) => row.latestJob?.phase === "running") ? 8000 : false,
  });

  const data = inventory.data;
  const matrix = useMemo(() => (data ? buildInventoryMatrix(data.rows, options.data) : null), [data, options.data]);

  return (
    <section className="space-y-4" data-testid="inventory-panel" aria-labelledby="inventory-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="inventory-heading" className="font-display text-h3 font-black text-brand-navy">
            المخزون
          </h2>
          <p className="text-small text-brand-slate">
            كم سؤال جاهز عندك لكل نطاق وتحدي، وكم ينقصه. التوليد من قائمة الإنتاج في «التوليد».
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
          <WorldPlayersLeft worldId={data.worldId ?? null} />
          <InventoryMatrix
            model={matrix}
            renderDetail={(row) => (
              <InventoryRow
                key={rowId(row)}
                row={row}
                worldName={names.world(row.worldKey)}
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
  worldName,
  onOpenReview,
}: {
  row: EngineInventoryRow;
  worldName: string | null;
  onOpenReview: (selection: { worldKey: string; scopeKey: string; jobId: string }) => void;
}) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<RowState>({ kind: "idle" });

  const acceptance = useAcceptance();
  const cellStats = acceptance.data?.cells.find(
    (c) => c.worldKey === row.worldKey && c.scopeKey === row.scopeKey && c.mechanicKey === row.mechanicKey,
  );
  const kept = acceptanceLine(cellStats);
  const lost = lossLine(cellStats);
  const job = row.latestJob;
  const progress = rowProgress(row);
  const scopeName = row.scopeName ?? MISSING_DISPLAY_NAME;
  const mechanicName = row.mechanicName ?? MISSING_DISPLAY_NAME;
  const busy = state.kind === "busy";

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["content-engine-inventory"] });
    void queryClient.invalidateQueries({ queryKey: ["content-engine-jobs"] });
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

        <div className="text-center" data-testid="inventory-ready">
          {row.ready === null ? (
            <AdminStatusChip tone="pending" title={row.unreadableReason ?? undefined}>
              تعذّر العد
            </AdminStatusChip>
          ) : (
            <>
              <p className="font-display text-h2 font-black leading-none text-brand-navy">
                {ar(row.ready)}
              </p>
              <p className="mt-1 text-caption text-brand-slate">جاهز{row.need !== null && ` من ${ar(row.need)}`}</p>
              {row.matchesLeft !== null && (
                <p className="text-caption text-brand-slate">{matchesLeftLabel(row.matchesLeft)}</p>
              )}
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
          <EngineBlocker testId="inventory-resume-error" code={state.code} reason={state.raw ?? state.sentence} />
        </div>
      )}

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

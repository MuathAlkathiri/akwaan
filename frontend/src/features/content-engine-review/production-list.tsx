"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { AdminButton, AdminStatusChip } from "@/components/admin";

import { getAuthoringOptions, getInventory, type EngineAuthoringOptions, type EngineInventoryRow } from "./api";
import { EngineBlocker } from "./engine-blockers";
import { MISSING_DISPLAY_NAME, buildEngineNames, type EngineNames } from "./engine-names";
import { extractApiError } from "./job-status-helpers";
import { targetKey, type ProductionBatch } from "./production-batch";
import {
  SETTING_LIMITS,
  buildProductionPlan,
  lineCount,
  matchesLeftLabel,
  planTop,
  readProductionSettings,
  saveProductionSettings,
  validSetting,
  type ProductionSettings,
} from "./production-plan";
import type { LineState, ProductionQueue } from "./production-queue";

/** Lines shown before «اعرض الباقي». */
const FIRST_LINES = 10;

const FIELD = "h-10 rounded-[10px] border-2 border-brand-navy bg-white px-3 text-small font-normal text-brand-navy";

const cellTitle = (row: EngineInventoryRow, names: EngineNames) =>
  [
    names.world(row.worldKey) ?? MISSING_DISPLAY_NAME,
    row.scopeName ?? MISSING_DISPLAY_NAME,
    row.mechanicName ?? MISSING_DISPLAY_NAME,
  ].join(" · ");

/**
 * What to generate next, across every World: each line is one challenge in one
 * Scope that cannot serve the target Matches yet, most urgent first, with one
 * button. Its batches appear in the results below, like the form's.
 */
export function ProductionList({ queue }: { queue: ProductionQueue }) {
  const [settings, setSettings] = useState<ProductionSettings>(readProductionSettings);
  const [showAll, setShowAll] = useState(false);
  const options = useQuery<EngineAuthoringOptions>({
    queryKey: ["content-engine-options"],
    queryFn: getAuthoringOptions,
    staleTime: 5 * 60_000,
  });
  const names = useMemo(() => buildEngineNames(options.data), [options.data]);
  const inventory = useQuery({
    queryKey: ["content-engine-inventory", "production", settings.matches],
    queryFn: () => getInventory({ matches: settings.matches }),
    staleTime: 30_000,
    refetchInterval: (query) =>
      query.state.data?.rows.some((row) => row.latestJob?.phase === "running") ? 20_000 : false,
  });
  const data = inventory.data;

  const change = (patch: Partial<ProductionSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveProductionSettings(next);
  };

  const worlds = useMemo(() => {
    const keys = [...new Set(data?.rows.map((row) => row.worldKey))];
    return keys
      .map((key) => ({ key, name: names.world(key) ?? MISSING_DISPLAY_NAME }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));
  }, [data, names]);
  // A remembered World that has left the engine holds the list to nothing.
  const worldKey = worlds.some((world) => world.key === settings.worldKey) ? settings.worldKey : "";
  const plan = useMemo(() => buildProductionPlan(data?.rows ?? [], worldKey), [data, worldKey]);

  const batchFor = (row: EngineInventoryRow, count: number): ProductionBatch => {
    const mechanic = options.data?.mechanics.find((m) => m.mechanicKey === row.mechanicKey);
    return {
      target: { worldKey: row.worldKey, scopeKey: row.scopeKey, mechanicKey: row.mechanicKey },
      count,
      ...(mechanic?.supportsDifficultySelection && mechanic.defaultDifficulty
        ? { difficulty: mechanic.defaultDifficulty }
        : {}),
    };
  };

  const ready = Boolean(data?.engine.submissionReady && options.data);
  const top = data ? planTop(plan.short, data.limits, settings.topBudget, (key) => queue.states.has(key)) : [];
  const topCount = top.reduce((sum, batch) => sum + batch.count, 0);
  const waiting = [...queue.states.values()].filter((state) => state.kind === "waiting").length;

  const lines = [...plan.short, ...plan.paused];
  const shown = showAll ? lines : lines.slice(0, FIRST_LINES);

  return (
    <section
      className="mb-8 space-y-4 rounded-2xl border-2 border-brand-navy bg-white p-4 text-brand-navy sm:p-6"
      data-testid="production-list"
      aria-labelledby="production-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="production-heading" className="font-display text-h3 font-black">
          قائمة الإنتاج
        </h2>
        <div className="flex flex-wrap items-end gap-2">
          <select
            aria-label="عالم قائمة الإنتاج"
            className={FIELD}
            value={worldKey}
            onChange={(event) => change({ worldKey: event.target.value })}
          >
            <option value="">كل العوالم</option>
            {worlds.map((world) => (
              <option key={world.key} value={world.key}>
                {world.name}
              </option>
            ))}
          </select>
          <AdminButton
            variant="primary"
            data-testid="production-top"
            disabled={!ready || !top.length}
            onClick={() => queue.add(top.map(({ row, count }) => batchFor(row, count)))}
          >
            ولّد الأهم{topCount > 0 && ` (${topCount} سؤال)`}
          </AdminButton>
        </div>
      </div>

      {inventory.isPending && <div className="h-24 animate-pulse rounded-xl bg-brand-wash" data-testid="production-loading" />}
      {inventory.isError && (
        <EngineBlocker
          testId="production-error"
          code={extractApiError(inventory.error, "").code ?? null}
          reason={extractApiError(inventory.error, "ما قدرنا نحسب وش ينقص. حدّث الصفحة.").message}
        />
      )}
      {data && !data.engine.submissionReady && (
        <EngineBlocker
          testId="production-engine-problem"
          tone="gold"
          explanation={data.engine.problem}
          code={data.engine.problem ? undefined : "PROVIDER_CONFIG_INCOMPLETE"}
        />
      )}

      {waiting > 0 && (
        <p className="flex flex-wrap items-center gap-3 text-small" role="status" data-testid="production-waiting">
          الدفعات تشتغل وحدة ورا الثانية، وخلّ الصفحة مفتوحة. باقي في الدور: {waiting}
          <AdminButton size="sm" onClick={queue.clearWaiting}>
            ألغِ اللي في الدور
          </AdminButton>
        </p>
      )}

      {lines.length > 0 && (
        <ul className="divide-y divide-brand-mist border-y border-brand-mist">
          {shown.map((row) => (
            <ProductionLine
              key={targetKey(row)}
              row={row}
              title={cellTitle(row, names)}
              state={queue.states.get(targetKey(row))}
              disabled={!ready}
              onGenerate={() => data && queue.add([batchFor(row, lineCount(row, data.limits))])}
            />
          ))}
        </ul>
      )}
      {lines.length > shown.length && (
        <AdminButton size="sm" data-testid="production-show-all" onClick={() => setShowAll(true)}>
          اعرض الباقي ({lines.length - shown.length})
        </AdminButton>
      )}

      {plan.complete.length > 0 && (
        <details className="text-small" data-testid="production-complete">
          <summary className="cursor-pointer font-bold">كل شي مكتمل ({plan.complete.length})</summary>
          <ul className="mt-2 space-y-1 text-brand-slate">
            {plan.complete.map((row) => (
              <li key={targetKey(row)}>
                {cellTitle(row, names)} — {matchesLeftLabel(row.matchesLeft ?? 0)}
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className="text-small" data-testid="production-customise">
        <summary className="cursor-pointer font-bold">تخصيص</summary>
        <div className="mt-3 flex flex-wrap gap-4">
          <SettingField
            label="كم مباراة يكفي المخزون لكل حساب؟"
            setting="matches"
            value={settings.matches}
            onChange={(matches) => change({ matches })}
          />
          <SettingField
            label="كم سؤال تقريبًا في «ولّد الأهم»؟"
            setting="topBudget"
            value={settings.topBudget}
            onChange={(topBudget) => change({ topBudget })}
          />
        </div>
      </details>
    </section>
  );
}

function ProductionLine({
  row,
  title,
  state,
  disabled,
  onGenerate,
}: {
  row: EngineInventoryRow;
  title: string;
  state: LineState | undefined;
  disabled: boolean;
  onGenerate: () => void;
}) {
  const running = state?.kind === "running" || row.latestJob?.phase === "running";
  const label =
    state?.kind === "waiting" ? "في الدور" : state?.kind === "starting" ? "يبدأ…" : running ? "يولّد…" : "ولّد";
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3" data-testid={`production-line-${targetKey(row)}`}>
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-body">
          <span className="font-bold">{title}</span> — {matchesLeftLabel(row.matchesLeft ?? 0)}، ينقصه {row.shortfall}
        </p>
        {row.awaitingReview > 0 && <p className="text-caption text-brand-slate">{row.awaitingReview} بانتظار قرارك</p>}
        {state?.kind === "error" && (
          <p role="alert" className="text-small font-semibold text-brand-bronze">
            {state.sentence}
          </p>
        )}
      </div>
      {row.paused ? (
        <AdminStatusChip tone="neutral">موقوف</AdminStatusChip>
      ) : (
        <AdminButton
          size="sm"
          aria-label={`${label}: ${title}`}
          disabled={disabled || label !== "ولّد"}
          onClick={onGenerate}
        >
          {label}
        </AdminButton>
      )}
    </li>
  );
}

/** Applies a number as soon as it is valid; anything else is left for the typist. */
function SettingField({
  label,
  setting,
  value,
  onChange,
}: {
  label: string;
  setting: keyof typeof SETTING_LIMITS;
  value: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(String(value));
  return (
    <label className="flex flex-col gap-1 text-caption font-bold">
      {label}
      <input
        type="number"
        min={1}
        max={SETTING_LIMITS[setting]}
        className={`${FIELD} w-28`}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          const next = Number(event.target.value);
          if (validSetting(setting, next)) onChange(next);
        }}
        onBlur={() => setText(String(value))}
      />
    </label>
  );
}

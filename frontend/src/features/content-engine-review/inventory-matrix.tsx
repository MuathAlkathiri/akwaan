import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";

import { AdminStatusChip } from "@/components/admin";

import type { EngineAuthoringOptions, EngineInventoryRow } from "./api";
import { MISSING_DISPLAY_NAME } from "./engine-names";

const ar = (value: number) => value.toLocaleString("ar-SA");

export const cellId = (row: { worldKey: string; scopeKey: string; mechanicKey: string }) =>
  `${row.worldKey}/${row.scopeKey}/${row.mechanicKey}`;

/**
 * Approved questions a cell should hold: three «عبّي ٢٠» batches (owner,
 * 2026-12-04). Below it a cell is «ناقص», not merely non-empty.
 */
export const CELL_TARGET = 60;

export type CellLevel = "unknown" | "empty" | "short" | "enough";

export function cellLevel(approved: number | null): CellLevel {
  if (approved === null) return "unknown";
  if (approved === 0) return "empty";
  return approved < CELL_TARGET ? "short" : "enough";
}

export interface MatrixColumn {
  mechanicKey: string;
  name: string;
  /** The World's own challenge, as opposed to the three every World shares. */
  signature: boolean;
}

export interface MatrixScope {
  scopeKey: string;
  name: string;
  cells: Map<string, EngineInventoryRow>;
  /** Approved across the Scope's challenges; null when none could be counted. */
  total: number | null;
}

export interface InventoryMatrixModel {
  columns: MatrixColumn[];
  scopes: MatrixScope[];
  summary: { empty: number; short: number; awaitingReview: number; running: number; failed: number; stalled: number };
}

/**
 * One World's inventory as a table: a row per Scope, a column per challenge.
 * Shared challenges come first in the engine's own order, the World's own
 * challenge last. Scopes are thinnest first; ones that could not be counted
 * go last rather than pretending to be empty.
 */
export function buildInventoryMatrix(
  rows: EngineInventoryRow[],
  options: EngineAuthoringOptions | undefined,
): InventoryMatrixModel {
  const catalog = options?.mechanics ?? [];
  const order = new Map(catalog.map((mechanic, index) => [mechanic.mechanicKey, index]));
  const isSignature = (key: string) => {
    const mechanic = catalog.find((m) => m.mechanicKey === key);
    return Boolean(mechanic && (mechanic.category === "signature" || mechanic.boundWorldKey));
  };

  const columns = new Map<string, MatrixColumn>();
  const scopes = new Map<string, MatrixScope>();
  const summary = { empty: 0, short: 0, awaitingReview: 0, running: 0, failed: 0, stalled: 0 };

  for (const row of rows) {
    if (!columns.has(row.mechanicKey))
      columns.set(row.mechanicKey, {
        mechanicKey: row.mechanicKey,
        name: row.mechanicName ?? MISSING_DISPLAY_NAME,
        signature: isSignature(row.mechanicKey),
      });
    const scope = scopes.get(row.scopeKey) ?? {
      scopeKey: row.scopeKey,
      name: row.scopeName ?? MISSING_DISPLAY_NAME,
      cells: new Map<string, EngineInventoryRow>(),
      total: null,
    };
    scope.cells.set(row.mechanicKey, row);
    if (row.approved !== null) scope.total = (scope.total ?? 0) + row.approved;
    scopes.set(row.scopeKey, scope);

    if (row.approved === 0) summary.empty += 1;
    if (cellLevel(row.approved) === "short") summary.short += 1;
    summary.awaitingReview += row.awaitingReview;
    if (row.latestJob?.phase === "running") summary.running += 1;
    if (row.latestJob?.phase === "failed") summary.failed += 1;
    if (row.latestJob?.phase === "stalled") summary.stalled += 1;
  }

  return {
    columns: [...columns.values()].sort(
      (a, b) =>
        Number(a.signature) - Number(b.signature) ||
        (order.get(a.mechanicKey) ?? 999) - (order.get(b.mechanicKey) ?? 999),
    ),
    scopes: [...scopes.values()].sort((a, b) => {
      if (a.total === null || b.total === null) {
        if (a.total !== b.total) return a.total === null ? 1 : -1;
      } else if (a.total !== b.total) return a.total - b.total;
      return a.name.localeCompare(b.name, "ar");
    }),
    summary,
  };
}

function useIsNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.("(max-width: 767px)");
    if (!query) return;
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return narrow;
}

/** What one cell says at a glance: the count, and anything that needs a look. */
function CellFace({ row }: { row: EngineInventoryRow }) {
  const job = row.latestJob;
  return (
    <>
      <span className="font-display text-h3 font-black leading-none">
        {row.approved === null ? "؟" : row.approved === 0 ? "صفر" : ar(row.approved)}
      </span>
      {row.approved === null && <span className="text-caption font-bold text-brand-bronze">تعذّر العد</span>}
      {cellLevel(row.approved) === "short" && (
        <span className="text-caption font-bold text-brand-bronze">ناقص · الهدف {ar(CELL_TARGET)}</span>
      )}
      {job?.phase === "running" && (
        <AdminStatusChip tone="neutral">
          يولّد {ar(job.generated)}/{ar(job.targetCount)}
        </AdminStatusChip>
      )}
      {job?.phase === "stalled" && <AdminStatusChip tone="pending">متوقف</AdminStatusChip>}
      {job?.phase === "failed" && <AdminStatusChip tone="failed">فشل</AdminStatusChip>}
      {row.awaitingReview > 0 && <AdminStatusChip tone="pending">{ar(row.awaitingReview)} للمراجعة</AdminStatusChip>}
    </>
  );
}

const cellClass = (row: EngineInventoryRow, selected: boolean) =>
  `flex min-h-[4.25rem] w-full flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-brand-navy px-2 py-2 text-brand-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple ${
    selected
      ? "bg-brand-lavender"
      : {
          empty: "bg-brand-coral-tint hover:bg-brand-lavender",
          short: "bg-brand-gold-tint hover:bg-brand-lavender",
          unknown: "bg-brand-wash hover:bg-brand-lavender",
          enough: "bg-white hover:bg-brand-lavender",
        }[cellLevel(row.approved)]
  }`;

export function InventoryMatrix({
  model,
  renderDetail,
}: {
  model: InventoryMatrixModel;
  /** The fill controls for one cell: the same row the list used to show. */
  renderDetail: (row: EngineInventoryRow) => ReactNode;
}) {
  const narrow = useIsNarrow();
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<string | null>(null);
  const activeTab = model.columns.some((c) => c.mechanicKey === tab) ? tab : (model.columns[0]?.mechanicKey ?? null);

  // A cell that needs attention opens itself only when the reader asks; the
  // selection is dropped when its cell leaves (another World was chosen).
  const selectedRow = useMemo(() => {
    for (const scope of model.scopes) for (const row of scope.cells.values()) if (cellId(row) === selected) return row;
    return null;
  }, [model, selected]);

  if (narrow) {
    return (
      <div className="space-y-3" data-testid="inventory-tabs">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="التحديات">
          {model.columns.map((column) => (
            <button
              key={column.mechanicKey}
              type="button"
              role="tab"
              aria-selected={activeTab === column.mechanicKey}
              data-testid={`inventory-tab-${column.mechanicKey}`}
              onClick={() => setTab(column.mechanicKey)}
              className={`min-h-11 rounded-[10px] border-2 border-brand-navy px-3 text-small font-bold text-brand-navy ${activeTab === column.mechanicKey ? "bg-brand-lavender" : "bg-white"}`}
            >
              {column.name}
            </button>
          ))}
        </div>
        <ul className="space-y-3">
          {model.scopes.map((scope) => {
            const row = activeTab ? scope.cells.get(activeTab) : undefined;
            return row ? <Fragment key={scope.scopeKey}>{renderDetail(row)}</Fragment> : null;
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border-2 border-brand-navy bg-white" data-testid="inventory-matrix">
      <table className="w-full min-w-[40rem] border-separate border-spacing-0 text-brand-navy">
        <thead>
          <tr>
            <th scope="col" className="border-b-2 border-brand-navy p-3 text-start text-small font-bold">
              النطاق
            </th>
            {model.columns.map((column) => (
              <th key={column.mechanicKey} scope="col" className="border-b-2 border-brand-navy p-3 text-center text-small font-bold">
                {column.name}
                {column.signature && <span className="block text-caption font-semibold text-brand-slate">تحدي العالم</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.scopes.map((scope) => {
            const open = selectedRow && selectedRow.scopeKey === scope.scopeKey ? selectedRow : null;
            return (
              <Fragment key={scope.scopeKey}>
                <tr>
                  <th scope="row" className="border-b border-brand-mist p-3 text-start text-body font-bold">
                    {scope.name}
                  </th>
                  {model.columns.map((column) => {
                    const row = scope.cells.get(column.mechanicKey);
                    return (
                      <td key={column.mechanicKey} className="border-b border-brand-mist p-2 text-center align-middle">
                        {row ? (
                          <button
                            type="button"
                            data-testid={`inventory-cell-${cellId(row)}`}
                            data-phase={row.latestJob?.phase ?? "none"}
                            aria-expanded={selected === cellId(row)}
                            aria-label={`${scope.name} · ${column.name}`}
                            onClick={() => setSelected((current) => (current === cellId(row) ? null : cellId(row)))}
                            className={cellClass(row, selected === cellId(row))}
                          >
                            <CellFace row={row} />
                          </button>
                        ) : (
                          <span className="text-brand-slate" title="المحرك ما يولّد هذا التحدي لهذا النطاق">
                            —
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                {open && (
                  <tr>
                    <td colSpan={model.columns.length + 1} className="border-b-2 border-brand-navy bg-brand-wash p-3">
                      <ul>{renderDetail(open)}</ul>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The World at a glance, above the table. */
export function InventorySummary({
  summary,
  onOpenReview,
}: {
  summary: InventoryMatrixModel["summary"];
  onOpenReview: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-small" data-testid="inventory-summary">
      {summary.empty > 0 ? (
        <AdminStatusChip tone="failed">{ar(summary.empty)} خانة فاضية</AdminStatusChip>
      ) : (
        <AdminStatusChip tone="ready">ما فيه خانة فاضية</AdminStatusChip>
      )}
      {summary.short > 0 && (
        <AdminStatusChip tone="pending">
          {ar(summary.short)} خانة تحت {ar(CELL_TARGET)}
        </AdminStatusChip>
      )}
      {summary.running > 0 && <AdminStatusChip tone="neutral">{ar(summary.running)} يولّد الحين</AdminStatusChip>}
      {summary.stalled > 0 && <AdminStatusChip tone="pending">{ar(summary.stalled)} متوقف</AdminStatusChip>}
      {summary.failed > 0 && <AdminStatusChip tone="failed">{ar(summary.failed)} فشل</AdminStatusChip>}
      {summary.awaitingReview > 0 && (
        <button
          type="button"
          data-testid="inventory-summary-review"
          onClick={onOpenReview}
          className="min-h-6 rounded-full border-2 border-brand-navy bg-brand-gold px-3 text-caption font-bold text-brand-navy hover:bg-brand-gold/85"
        >
          {ar(summary.awaitingReview)} ينتظرون قرارك ←
        </button>
      )}
    </div>
  );
}

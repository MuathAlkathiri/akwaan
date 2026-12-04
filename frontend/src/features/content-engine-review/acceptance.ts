import { useQuery } from "@tanstack/react-query";

import { percentLabel, sarFromMicros } from "@/features/dashboard/overview";

import { getAcceptance, type EngineAcceptance, type EngineAcceptanceStats } from "./api";

/** The window the owner judges the engine by (owner, 2026-12-04). */
export const ACCEPTANCE_DAYS = 90;

/** Every World and cell at once: the page reads it in three places. */
export const useAcceptance = () =>
  useQuery<EngineAcceptance>({
    queryKey: ["content-engine-acceptance", ACCEPTANCE_DAYS],
    queryFn: () => getAcceptance({ days: ACCEPTANCE_DAYS }),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

const per20 = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

/**
 * «تقبل 68% · من كل 20 تطلع 11 · السؤال المعتمد 0.18 ر.س», or that there is
 * too little to judge. Null when the engine made nothing here in the window.
 */
export function acceptanceLine(stats: EngineAcceptanceStats | undefined): string | null {
  if (!stats || stats.generated === 0) return null;
  if (stats.acceptanceRate === null) return "قليل عشان نحكم على نسبة القبول";
  const parts = [`تقبل ${percentLabel(Math.round(stats.acceptanceRate * 100))}`];
  if (stats.approvedPer20 !== null) parts.push(`من كل 20 تطلع ${per20(stats.approvedPer20)}`);
  if (stats.microsPerApproved !== null) parts.push(`السؤال المعتمد ${sarFromMicros(stats.microsPerApproved)}`);
  return parts.join(" · ");
}

/** Where the rest went: «من 120 تولّد: 30 طاح في الفحص · 12 رفضته · …». */
export function lossLine(stats: EngineAcceptanceStats | undefined): string | null {
  if (!stats || stats.generated === 0) return null;
  const parts = [
    stats.approved > 0 && `${stats.approved} اعتمدته`,
    stats.rejected > 0 && `${stats.rejected} رفضته`,
    stats.screenedOut > 0 && `${stats.screenedOut} طاح في الفحص`,
    stats.generationFailed > 0 && `${stats.generationFailed} ما تولّد`,
    stats.pending > 0 && `${stats.pending} ينتظر قرارك`,
  ].filter(Boolean);
  return `من ${stats.generated} تولّد: ${parts.join(" · ")}`;
}

/**
 * Approved questions a fill is likely to end with: each cell at its own rate,
 * or its World's when the cell has too few decisions. Null when neither has
 * enough to say, so no guess is shown at all.
 */
export function expectedApproved(
  cells: Array<{ target: { worldKey: string; scopeKey: string; mechanicKey: string }; count: number }>,
  acceptance: EngineAcceptance | undefined,
): number | null {
  if (!acceptance || !cells.length) return null;
  let total = 0;
  for (const cell of cells) {
    const { worldKey, scopeKey, mechanicKey } = cell.target;
    const own = acceptance.cells.find(
      (c) => c.worldKey === worldKey && c.scopeKey === scopeKey && c.mechanicKey === mechanicKey,
    )?.approvedPer20;
    const rate = own ?? acceptance.worlds.find((w) => w.worldKey === worldKey)?.approvedPer20 ?? null;
    if (rate === null) return null;
    total += (cell.count * rate) / 20;
  }
  return Math.round(total);
}

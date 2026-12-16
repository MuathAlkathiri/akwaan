"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { AdminStatusChip } from "@/components/admin";
import { percentLabel, sarFromMicros } from "@/features/dashboard/overview";
import { playersLeftLabel, usePlayersLeft } from "@/features/dashboard/players-left";
import { cn } from "@/lib/utils";

import { getEngineBudget, getInventorySummary, type EngineBudget, type EngineFamilyAcceptance, type EngineWorldSummary } from "./api";
import { acceptanceLine, useAcceptance } from "./acceptance";
import { MISSING_DISPLAY_NAME, useEngineNames } from "./engine-names";
import { matchCount, matchesLeftLabel, readProductionSettings } from "./production-plan";

/** Share of the month's cap spent or held, 0..1+. */
export const budgetUsage = (budget: EngineBudget) =>
  budget.capMicros > 0 ? (budget.spentMicros + budget.reservedMicros) / budget.capMicros : 0;

/** «ينقصه 120 سؤال», «كافي», or that nothing could be counted. */
export function worldNeed(world: EngineWorldSummary): { label: string; tone: "failed" | "pending" | "ready" | "neutral" } {
  if (world.cells === 0) return { label: "ما فيه خانات", tone: "neutral" };
  if (world.cells === world.unreadableCells) return { label: "تعذّر العد", tone: "neutral" };
  if (world.shortfall === 0) return { label: "كافي", tone: "ready" };
  return { label: `ينقصه ${world.shortfall} سؤال`, tone: world.emptyCells > 0 ? "failed" : "pending" };
}

/**
 * Above the one-World table: what the month has cost, and every World side by
 * side, poorest first, so the owner picks where to generate next.
 */
export function EngineOverview({
  worldKey,
  onChooseWorld,
}: {
  worldKey: string;
  onChooseWorld: (worldKey: string) => void;
}) {
  const budget = useQuery({ queryKey: ["content-engine-budget"], queryFn: getEngineBudget, staleTime: 60_000 });
  const [{ matches }] = useState(readProductionSettings);
  const summary = useQuery({
    queryKey: ["content-engine-inventory-summary", matches],
    queryFn: () => getInventorySummary(matches),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const playersLeft = usePlayersLeft();
  const acceptance = useAcceptance();
  const leftFor = (worldId: string | null) =>
    worldId ? playersLeft.data?.worlds.find((row) => row.worldId === worldId) : undefined;

  return (
    <div className="space-y-4" data-testid="engine-overview">
      <BudgetBar budget={budget.data} pending={budget.isPending} failed={budget.isError} />
      <FamiliesToFix families={acceptance.data?.families} />

      <details className="rounded-xl border-2 border-brand-navy bg-white" open data-testid="engine-worlds">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-small font-bold [&::-webkit-details-marker]:hidden">
          <span>كل العوالم · الهدف {matchCount(matches)} لكل حساب</span>
          <span className="text-caption font-semibold text-brand-slate">الأفقر أول</span>
        </summary>
        {summary.isPending ? (
          <p className="px-4 pb-4 text-small text-brand-slate">جاري العد…</p>
        ) : summary.isError ? (
          <p className="px-4 pb-4 text-small text-brand-slate">ما قدرنا نعد كل العوالم. الجدول تحت لعالم واحد يشتغل.</p>
        ) : (
          <ul className="divide-y divide-brand-mist border-t border-brand-mist">
            {summary.data.worlds.map((world) => {
              const need = worldNeed(world);
              const short = playersLeftLabel(leftFor(world.worldId));
              const kept = acceptanceLine(acceptance.data?.worlds.find((row) => row.worldKey === world.worldKey));
              const selected = world.worldKey === worldKey;
              return (
                <li key={world.worldKey}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    data-testid={`engine-world-${world.worldKey}`}
                    onClick={() => onChooseWorld(world.worldKey)}
                    className={cn(
                      "flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-start hover:bg-brand-lavender focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-purple",
                      selected && "bg-brand-lavender",
                    )}
                  >
                    <span className="min-w-[8rem] flex-1 font-bold">{world.worldName ?? MISSING_DISPLAY_NAME}</span>
                    <AdminStatusChip tone={need.tone}>{need.label}</AdminStatusChip>
                    <span className="text-caption text-brand-slate">
                      {world.matchesLeft !== null && `${matchesLeftLabel(world.matchesLeft)} · `}
                      {world.emptyCells} فاضية · {world.belowTarget} ناقصة · {world.fullCells} كافية
                    </span>
                    {world.runningJobs > 0 && <AdminStatusChip tone="neutral">{world.runningJobs} يولّد</AdminStatusChip>}
                    {world.awaitingReview > 0 && (
                      <AdminStatusChip tone="pending">{world.awaitingReview} للمراجعة</AdminStatusChip>
                    )}
                    {kept && (
                      <span className="basis-full text-caption text-brand-slate" data-testid="engine-world-acceptance">
                        {kept}
                      </span>
                    )}
                    {short && (
                      <span className="basis-full text-caption font-semibold text-brand-bronze" data-testid="engine-world-players-left">
                        {short}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </details>
    </div>
  );
}

const FAMILIES_TO_FIX_SHOWN = 5;

/**
 * Families the owner rejected questions of as «معلومة غلط». A wrong fact is
 * fixed in the family's own data, not by asking the model again, so it is put
 * in front of the owner instead of into the prompt.
 */
function FamiliesToFix({ families }: { families?: EngineFamilyAcceptance[] }) {
  const names = useEngineNames();
  const wrong = (families ?? []).filter((family) => family.wrongFacts > 0);
  if (!wrong.length) return null;
  return (
    <div className="rounded-xl border-2 border-brand-navy bg-brand-gold-tint px-4 py-3" data-testid="engine-families-to-fix">
      <p className="text-small font-bold">عائلات معلوماتها تحتاج تصليح</p>
      <ul className="mt-1 space-y-0.5 text-small">
        {wrong.slice(0, FAMILIES_TO_FIX_SHOWN).map((family) => (
          <li key={`${family.worldKey}/${family.scopeKey}/${family.mechanicKey}/${family.familyKey}`}>
            {[
              family.familyName ?? MISSING_DISPLAY_NAME,
              names.scope(family.scopeKey, family.worldKey),
              names.mechanic(family.mechanicKey),
              `رفضت ${family.wrongFacts} بسبب «معلومة غلط»`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BudgetBar({ budget, pending, failed }: { budget?: EngineBudget; pending: boolean; failed: boolean }) {
  if (failed) return <p className="text-small text-brand-slate">صرف الشهر ما وصل.</p>;
  if (pending || !budget) return <div className="h-14 animate-pulse rounded-xl bg-brand-wash" />;
  const usage = budgetUsage(budget);
  const spent = budget.capMicros > 0 ? Math.min(budget.spentMicros / budget.capMicros, 1) : 0;
  const held = budget.capMicros > 0 ? Math.min(budget.reservedMicros / budget.capMicros, 1 - spent) : 0;
  const left = Math.max(budget.capMicros - budget.spentMicros - budget.reservedMicros, 0);
  return (
    <div className="flex flex-col gap-1.5" data-testid="engine-budget">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-small">
        <span className="font-bold">
          صرف الشهر: {sarFromMicros(budget.spentMicros)} من {sarFromMicros(budget.capMicros)} · {percentLabel(Math.round(usage * 100))}
        </span>
        <span className="text-caption text-brand-slate">
          {budget.reservedMicros > 0 ? `${sarFromMicros(budget.reservedMicros)} محجوز لدفعات شغّالة · ` : ""}
          باقي {sarFromMicros(left)}
        </span>
      </div>
      <div
        className="flex h-3 overflow-hidden rounded-full border-2 border-brand-navy bg-white"
        role="img"
        aria-label={`صرفت ${percentLabel(Math.round(usage * 100))} من سقف الشهر`}
      >
        <div className={usage >= 0.8 ? "bg-brand-coral" : "bg-brand-navy"} style={{ width: `${spent * 100}%` }} />
        <div className="bg-brand-dash" style={{ width: `${held * 100}%` }} />
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";

import { AdminPageHeader } from "@/components/admin";
import { MatchesAdminScreen } from "@/features/entitlements/admin/matches-admin-screen";
import { cn } from "@/lib/utils";

import type { MatchFilter } from "./api";
import { MatchesList } from "./matches-list";

type Tab = "list" | "balance";

const TABS: Array<{ value: Tab; label: string }> = [
  { value: "list", label: "المباريات" },
  { value: "balance", label: "الرصيد والحملة" },
];

/**
 * One page for Matches: the list of what was played first, then the tools that
 * give Matches away (grants, the weekly allowance, gift codes).
 */
export function MatchesPage({ initialFilter, initialTab = "list" }: { initialFilter?: MatchFilter; initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="المباريات والحملة"
        subtitle="كل مباراة انلعبت ومين صاحبها، وأدوات الرصيد: أضف مباريات لحساب، والعدد المجاني الأسبوعي، وأكواد الهدايا."
      />
      <div role="tablist" aria-label="أقسام المباريات" className="flex gap-2 border-b-2 border-brand-navy">
        {TABS.map((item) => {
          const selected = item.value === tab;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              id={`matches-tab-${item.value}`}
              aria-selected={selected}
              aria-controls={`matches-panel-${item.value}`}
              onClick={() => setTab(item.value)}
              className={cn(
                "-mb-[2px] min-h-11 rounded-t-[10px] border-2 border-b-0 px-4 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple",
                selected ? "border-brand-navy bg-brand-gold" : "border-transparent text-brand-slate hover:text-brand-navy",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`matches-panel-${tab}`} aria-labelledby={`matches-tab-${tab}`}>
        {tab === "list" ? <MatchesList initialFilter={initialFilter} /> : <MatchesAdminScreen withHeader={false} />}
      </div>
    </div>
  );
}

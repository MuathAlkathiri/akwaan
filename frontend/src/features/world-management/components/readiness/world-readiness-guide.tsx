"use client";

import { BookOpen, ClipboardList, Crosshair, Layers3 } from "lucide-react";

import { AdminButton } from "@/components/admin";
import { cn } from "@/lib/utils";
import type { World } from "../../types";
import {
  presentWorldReadiness,
  type ReadinessSection,
} from "../../utils/world-readiness.presenter";

const SECTION_META: Record<
  ReadinessSection,
  { title: string; icon: typeof ClipboardList }
> = {
  board: { title: "لوحة التحديات", icon: ClipboardList },
  content: { title: "المحتوى", icon: BookOpen },
  scopes: { title: "النطاقات", icon: Layers3 },
  challenges: { title: "التحديات", icon: Crosshair },
};

export function WorldReadinessGuide({
  world,
  onNavigate,
}: {
  world: World;
  onNavigate?: (target: "board" | "content" | "scopes" | "mechanics") => void;
}) {
  const view = presentWorldReadiness(world);
  const sections = (["board", "content", "scopes"] as ReadinessSection[])
    .map((section) => ({
      section,
      items: view.items.filter((item) => item.section === section),
    }))
    .filter(({ items }) => items.length);

  return (
    <section className="space-y-4" aria-label="جاهزية العالم">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-base font-bold">
            جاهزية العالم{" "}
            <span className="font-normal text-brand-slate">
              {view.complete} من {view.total} متطلبات
            </span>
          </h3>
          <span className="akwaan-numeral text-[22px] font-bold">{view.percent}%</span>
        </div>
        <div
          className="mt-2 h-2.5 overflow-hidden rounded-full border-2 border-brand-navy bg-white"
          role="progressbar"
          aria-valuenow={view.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-brand-mint transition-[width] duration-500"
            style={{ width: `${view.percent}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {view.health.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-brand-dash bg-brand-canvas px-3.5 py-3"
            >
              <p className="text-[13px] text-brand-slate">{item.label}</p>
              <p className="akwaan-numeral text-xl font-bold">
                {item.value} / {item.total}
              </p>
            </div>
          ))}
        </div>
      </div>

      {sections.map(({ section, items }) => {
        const Icon = SECTION_META[section].icon;
        return (
          <div key={section} className="rounded-xl border-2 border-brand-mist p-4">
            <h3 className="mb-3 flex items-center gap-2 font-bold">
              <Icon className="size-4 text-brand-purple" aria-hidden />
              {SECTION_META[section].title}
            </h3>
            <div className="divide-y divide-brand-mist">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center",
                    item.complete && "animate-in fade-in duration-500",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span
                      aria-label={item.complete ? "مكتمل" : "ناقص"}
                      className={cn(
                        "mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-brand-navy shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]",
                        item.complete ? "bg-brand-mint" : "bg-brand-coral",
                      )}
                    >
                      {item.complete ? "✓" : "!"}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">
                        {item.complete ? `${item.title} — تم` : item.title}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-5 text-brand-slate">
                        {item.explanation}
                      </p>
                    </div>
                  </div>
                  {!item.complete &&
                    item.actionLabel &&
                    item.actionTarget &&
                    onNavigate && (
                      <AdminButton
                        size="sm"
                        className="self-start sm:self-center"
                        onClick={() => onNavigate(item.actionTarget!)}
                      >
                        {item.actionLabel}
                      </AdminButton>
                    )}
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {view.unknownProblems > 0 && (
        <div className="rounded-xl bg-brand-gold-tint p-3 text-sm text-brand-bronze">
          توجد ملاحظات إضافية تحتاج إلى مراجعة. افتح الأقسام أعلاه واتبع
          الإرشادات الظاهرة بجانب الحقول.
        </div>
      )}
    </section>
  );
}

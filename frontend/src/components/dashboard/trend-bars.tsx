"use client";

import { useState } from "react";

import { trendDayLabel } from "@/features/dashboard/overview";
import { cn } from "@/lib/utils";

/**
 * One measure over the last 14 days as thin bars on a baseline. One series,
 * one hue, one axis: the title names it, so there is no legend. Today's value
 * and the peak are the only printed numbers; every bar answers on hover and
 * the whole series is in the table under «عرض كجدول».
 */
export function TrendBars({
  title,
  days,
  format,
  testId,
}: {
  title: string;
  days: Array<{ date: string; value: number }>;
  format: (value: number) => string;
  testId?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(0, ...days.map((day) => day.value));
  const today = days[days.length - 1];
  const shown = hover === null ? null : days[hover];

  return (
    <figure className="flex min-w-0 flex-col gap-2" data-testid={testId}>
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-bold">{title}</span>
        <span className="text-caption text-brand-slate" aria-live="polite">
          {shown
            ? `${trendDayLabel(shown.date)}: ${format(shown.value)}`
            : today
              ? `اليوم: ${format(today.value)}`
              : ""}
        </span>
      </figcaption>
      {/* Right to left like the page: the oldest day sits at the start. */}
      <div
        className="relative flex h-24 items-end gap-[2px] border-b-2 border-brand-navy"
        role="img"
        aria-label={`${title} لآخر ${days.length} يوم. الأعلى ${format(max)}.`}
        onMouseLeave={() => setHover(null)}
      >
        {days.map((day, index) => {
          const height = max > 0 ? Math.max((day.value / max) * 100, day.value > 0 ? 4 : 0) : 0;
          const isToday = index === days.length - 1;
          return (
            <div
              key={day.date}
              // The hit target is the whole column, wider and taller than the bar.
              className="flex h-full min-w-0 flex-1 cursor-default items-end"
              onMouseEnter={() => setHover(index)}
              title={`${trendDayLabel(day.date)}: ${format(day.value)}`}
              data-value={day.value}
            >
              <div
                className={cn(
                  "w-full rounded-t-[4px]",
                  isToday ? "bg-brand-navy" : "bg-brand-purple",
                  hover === index && "opacity-80",
                )}
                style={{ height: `${height}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-caption text-brand-slate">
        <span>{days[0] && trendDayLabel(days[0].date)}</span>
        <span>اليوم</span>
      </div>
      <details className="text-caption">
        <summary className="cursor-pointer select-none text-brand-slate">عرض كجدول</summary>
        <table className="mt-2 w-full text-start">
          <tbody>
            {days.map((day) => (
              <tr key={day.date} className="border-b border-brand-mist last:border-b-0">
                <th scope="row" className="py-1 text-start font-normal">
                  {trendDayLabel(day.date)}
                </th>
                <td className="py-1 text-end font-semibold">{format(day.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

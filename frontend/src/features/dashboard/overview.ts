import { useQuery } from "@tanstack/react-query";

import type { AdminStatusTone } from "@/components/admin";
import apiClient from "@/lib/api/client";

/** The server's `GET /admin/overview`, as it answers. Admin accounts are left out. */
export interface SalesFigures {
  count: number;
  halalas: number;
  discounted: number;
}

export interface AdminOverview {
  generatedAt: string;
  timezone: "Asia/Riyadh";
  excludesAdminAccounts: true;
  thresholds: { stuckMatchMinutes: number; unfinishedPurchaseMinutes: number };
  sales: { today: SalesFigures; last7: SalesFigures; previous7: SalesFigures; unfinished7: number };
  matches: {
    startedToday: number;
    completedToday: number;
    cancelledToday: number;
    activeNow: number;
    stuck: number;
    oldestStuckMinutes: number | null;
    refundedToday: number;
  };
  players: { total: number; newToday: number; new7: number; playedLast7: number };
  feedback: { defectsToday: number; defects7: number; questionsReported7: number };
  engine: {
    periodKey: string;
    capMicros: number;
    spentMicros: number;
    reservedMicros: number;
    failedJobs7: number;
    awaitingReviewJobs: number;
  } | null;
  trend: Array<{ date: string; salesHalalas: number; salesCount: number; matchesStarted: number; newPlayers: number }>;
}

export const useAdminOverview = () =>
  useQuery({
    queryKey: ["admin", "overview"],
    queryFn: async () =>
      (await apiClient.get<{ data: AdminOverview }>("/admin/overview")).data.data,
    // The server holds a reading for a minute; asking more often buys nothing.
    refetchInterval: 60_000,
  });

const riyals = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** 250050 halalas → «2,500.5 ر.س». Western digits, like every number in the admin. */
export const sarLabel = (halalas: number) => `${riyals.format(halalas / 100)} ر.س`;

/** Engine micros are millionths of a riyal. */
export const sarFromMicros = (micros: number) => `${riyals.format(micros / 1_000_000)} ر.س`;

/**
 * «+20% عن الأسبوع اللي قبل». No percentage from a zero week: «أول مبيعات» says
 * more than «+∞%».
 */
export function weekChange(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? "ولا شي الأسبوع اللي قبل بعد" : "الأسبوع اللي قبل كان صفر";
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return "نفس الأسبوع اللي قبل";
  return `${percentLabel(change, true)} عن الأسبوع اللي قبل`;
}

/** «ساعتين و20 دقيقة» is fussy; the hour is what matters for a stalled Match. */
export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? "ساعة" : hours === 2 ? "ساعتين" : `${hours} ساعات`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "يوم" : days === 2 ? "يومين" : `${days} أيام`;
}

/**
 * «86%» kept left-to-right inside Arabic text; without the isolate the sign
 * jumps to the other side and reads «%86».
 */
export const percentLabel = (value: number, signed = false) =>
  `\u2066${signed && value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}%\u2069`;

export interface OverviewAttention {
  key: string;
  chip: { label: string; tone: AdminStatusTone };
  title: string;
  detail: string;
  href: string | null;
  action: string | null;
}

/** The share of the month's engine cap already spent or held, 0..1+. */
export const engineUsage = (engine: NonNullable<AdminOverview["engine"]>) =>
  engine.capMicros > 0 ? (engine.spentMicros + engine.reservedMicros) / engine.capMicros : 0;

/**
 * What in the day's figures needs the owner, worst first. Unfinished checkouts
 * are left out on purpose: most are players who closed the payment page, and
 * an alert for each would teach the owner to ignore the list.
 */
export function overviewAttention(overview: AdminOverview): OverviewAttention[] {
  const items: OverviewAttention[] = [];
  const { matches, feedback, engine } = overview;
  if (matches.stuck > 0) {
    items.push({
      key: "stuck",
      chip: { label: "! مباريات علّقت", tone: "failed" },
      title: `${matches.stuck} مباراة شغّالة وما تحركت`,
      detail:
        matches.oldestStuckMinutes === null
          ? `أكثر من ${durationLabel(overview.thresholds.stuckMatchMinutes)} بدون حركة`
          : `أقدمها واقفة من ${durationLabel(matches.oldestStuckMinutes)}`,
      // No Matches screen yet: the item says so rather than linking nowhere.
      href: null,
      action: null,
    });
  }
  if (engine && engine.failedJobs7 > 0) {
    items.push({
      key: "engine-failed",
      chip: { label: "! دفعات فشلت", tone: "failed" },
      title: `${engine.failedJobs7} دفعة توليد فشلت آخر 7 أيام`,
      detail: "شوف السبب في سجل الدفعات",
      href: "/admin/content-engine",
      action: "افتح المحرك",
    });
  }
  if (engine && engineUsage(engine) >= 0.8) {
    items.push({
      key: "engine-budget",
      chip: { label: "! ميزانية المحرك", tone: "pending" },
      title: `صرفت ${percentLabel(Math.round(engineUsage(engine) * 100))} من سقف الشهر`,
      detail: `${sarFromMicros(engine.spentMicros + engine.reservedMicros)} من ${sarFromMicros(engine.capMicros)}`,
      href: "/admin/content-engine",
      action: "افتح المحرك",
    });
  }
  if (feedback.defectsToday > 0) {
    items.push({
      key: "defects",
      chip: { label: "! بلاغات", tone: "pending" },
      title: `${feedback.defectsToday} بلاغ «فيه غلط» اليوم`,
      detail: `${feedback.questionsReported7} سؤال انبلّغ عنه آخر 7 أيام`,
      href: "/admin/player-feedback",
      action: "راجعها",
    });
  }
  return items;
}

/** «4 ديس», for the trend's axis and tooltips. Gregorian on purpose. */
const dayFormat = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
export function trendDayLabel(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? date : dayFormat.format(parsed);
}

import { SITE_URL } from "@/lib/site";

import type { TrialCountSource, TrialStatsQuery, TrialTotals } from "./api";

export type TrialPeriod = "today" | "7" | "30" | "all";

export const PERIOD_OPTIONS: Array<{ value: TrialPeriod; label: string }> = [
  { value: "today", label: "اليوم" },
  { value: "7", label: "7 أيام" },
  { value: "30", label: "30 يوم" },
  { value: "all", label: "الكل" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
// `en-CA` writes a date as YYYY-MM-DD, the way the server keeps days.
const riyadhDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The period in Riyadh days, today included. */
export function periodRange(
  period: TrialPeriod,
  now: Date,
): Pick<TrialStatsQuery, "from" | "to"> {
  if (period === "all") return {};
  const days = period === "today" ? 1 : Number(period);
  return {
    from: riyadhDay.format(new Date(now.getTime() - (days - 1) * DAY_MS)),
    to: riyadhDay.format(now),
  };
}

const PACK_LABEL: Record<string, string> = {
  "games-1": "الألعاب",
  "football-1": "كرة القدم",
  "ahli-nassr-1": "الأهلي والنصر",
};

export const packLabel = (id: string) => PACK_LABEL[id] ?? id;

/** The packs the page knows by name, then any other the server has counted. */
export const packOptions = (counted: string[]) => [
  ...new Set([...Object.keys(PACK_LABEL), ...counted]),
];

export const SOURCE_LABEL: Record<TrialCountSource, string> = {
  x: "تويتر (X)",
  snap: "سناب",
  tiktok: "تيك توك",
  instagram: "انستقرام",
  whatsapp: "واتساب",
  friends: "من صديق",
  home: "زر الصفحة الرئيسية",
  other: "غير معروف",
};

/** The sources a post can carry; `friends` and `home` are written by the site itself. */
export const TRIAL_LINKS = (
  ["x", "snap", "tiktok", "instagram", "whatsapp"] as const
).map((source) => ({
  source,
  url: `${SITE_URL}/try?from=${source}`,
}));

const number = new Intl.NumberFormat("en-US");
export const countLabel = (value: number) => number.format(value);

const dayMonth = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** «20 ديسمبر», from the server's `YYYY-MM-DD`. */
export const dayMonthLabel = (day: string) =>
  dayMonth.format(new Date(`${day}T00:00:00Z`));

/** A whole percentage, or null where there is nothing to measure against. */
export function shareOf(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

export interface FunnelStep {
  key: string;
  label: string;
  count: number;
  share: number | null;
  /** What `share` is a percentage of. */
  of: string | null;
  /** The bar, 0 to 100 of the widest step. */
  width: number;
}

/**
 * Opened, started, then each challenge. Starting is measured against opening,
 * the challenges against starting: a replay starts again without opening.
 */
export function funnelSteps(totals: TrialTotals): FunnelStep[] {
  const steps = [
    { key: "open", label: "فتحوا الرابط", count: totals.open },
    { key: "start", label: "بدأوا اللعب", count: totals.start },
    { key: "1", label: "خلّصوا التحدي الأول", count: totals["finish-1"] },
    { key: "2", label: "خلّصوا التحدي الثاني", count: totals["finish-2"] },
    { key: "3", label: "خلّصوا التحدي الثالث", count: totals["finish-3"] },
  ];
  const widest = Math.max(...steps.map((step) => step.count), 0);
  return steps.map((step, index) => ({
    ...step,
    share:
      index === 0
        ? null
        : shareOf(step.count, index === 1 ? totals.open : totals.start),
    of: index === 0 ? null : index === 1 ? "من اللي فتحوا" : "من اللي بدأوا",
    width: widest > 0 ? (step.count / widest) * 100 : 0,
  }));
}

/** How games ended, out of those whose outcome was counted at all. */
export function outcomeShares(totals: TrialTotals) {
  const counted = totals["player-won"] + totals["opponent-won"] + totals.draw;
  return {
    counted,
    player: shareOf(totals["player-won"], counted),
    opponent: shareOf(totals["opponent-won"], counted),
    draw: shareOf(totals.draw, counted),
  };
}

export const isEmpty = (totals: TrialTotals) =>
  Object.values(totals).every((count) => count === 0);

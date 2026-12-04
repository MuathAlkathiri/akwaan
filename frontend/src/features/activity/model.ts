import type { AdminStatusTone } from "@/components/admin";

import type { ActivityAccount, AdminMatch, MatchFilter, PurchaseState } from "./api";

export const PURCHASE_STATE: Record<PurchaseState, { label: string; tone: AdminStatusTone }> = {
  paid: { label: "مدفوع", tone: "ready" },
  pending: { label: "يدفع الحين", tone: "neutral" },
  unfinished: { label: "ما اكتمل", tone: "pending" },
};

const MATCH_STATUS: Record<string, { label: string; tone: AdminStatusTone }> = {
  active: { label: "شغّالة", tone: "active" },
  completed: { label: "خلصت", tone: "ready" },
  cancelled: { label: "انلغت", tone: "neutral" },
};

export function matchStatus(match: AdminMatch): { label: string; tone: AdminStatusTone } {
  if (match.stuck) return { label: "! علّقت", tone: "failed" };
  return MATCH_STATUS[match.status] ?? { label: "حالة غير معروفة", tone: "neutral" };
}

const STAGE: Record<string, string> = {
  board: "على اللوحة",
  preflight: "يجهّزون التحدي",
  challenge: "في تحدي",
  challenge_result: "نتيجة التحدي",
  match_complete: "انتهت",
};

/** Where a Match is standing, in words. An unknown stage is said as such. */
export const stageLabel = (stage: string) => STAGE[stage] ?? "مرحلة غير معروفة";

/** «معاذ», else the email, else the phone, else that the account is not found. */
export function accountLabel(account: ActivityAccount | null): string {
  if (!account) return "بدون حساب";
  return account.fullName?.trim() || account.email || account.phone || "حساب غير موجود";
}

/** The second line under the name: how to reach the account. */
export function accountContact(account: ActivityAccount | null): string | null {
  if (!account) return null;
  const name = account.fullName?.trim();
  const contact = account.email || account.phone;
  return name && contact ? contact : null;
}

/**
 * «الصقور: 2 · النمور: 1». The colon keeps a team called «فريق 1» from
 * reading as a score. Western digits; the team names stay as typed.
 */
export function scoreLine(match: AdminMatch): string {
  if (match.teams.length === 0) return "—";
  return match.teams.map((team) => `${team.name}: ${team.score}`).join(" · ");
}

// Gregorian on purpose, as on the discount codes screen.
const dateTime = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Riyadh",
});

const dateOnly = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  dateStyle: "medium",
  timeZone: "Asia/Riyadh",
});

/** The day alone, for a headline figure where the minute is noise. */
export function dayLabel(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : dateOnly.format(date);
}

export function whenLabel(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}

const riyals = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const sarLabel = (halalas: number) => `${riyals.format(halalas / 100)} ر.س`;

/** What the visible rows add up to: paid ones only. */
export function paidTotal(rows: Array<{ state: PurchaseState; amountHalalas: number }>) {
  const paid = rows.filter((row) => row.state === "paid");
  return { count: paid.length, halalas: paid.reduce((sum, row) => sum + row.amountHalalas, 0) };
}

export const MATCH_FILTER_OPTIONS: Array<{ value: MatchFilter; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "active", label: "شغّالة" },
  { value: "stuck", label: "علّقت" },
  { value: "completed", label: "خلصت" },
  { value: "cancelled", label: "انلغت" },
];

/** A `?filter=` from a link, if it names one of the filters; else the default. */
export const matchFilterFrom = (value: string | undefined): MatchFilter =>
  MATCH_FILTER_OPTIONS.find((option) => option.value === value)?.value ?? "all";

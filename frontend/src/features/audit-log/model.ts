import type { AdminStatusTone } from "@/components/admin";

import type { AuditActor, AuditArea, AuditRow } from "./api";

export const AREA_OPTIONS: Array<{ value: AuditArea | "all"; label: string }> =
  [
    { value: "all", label: "الكل" },
    { value: "content", label: "المحتوى" },
    { value: "engine", label: "المحرك" },
    { value: "sales", label: "المبيعات والأكواد" },
    { value: "accounts", label: "الحسابات" },
  ];

/** «معاذ», else the email, else that the admin is not named. */
export const actorName = (actor: AuditActor) =>
  actor.name.trim() || actor.email || "أدمن غير معروف";

/** What the admin did, after their name. An action not yet named says so. */
export const actionLabel = (row: AuditRow) =>
  row.label ?? "سوّى عملية ما لها اسم بعد";

const FAILURES: Record<number, string> = {
  400: "الطلب ما كان صحيح",
  401: "انتهت الجلسة",
  403: "ما عنده صلاحية",
  404: "الشي مو موجود",
  409: "تعارض مع تعديل ثاني",
  410: "هالطريقة ما عادت تشتغل",
  413: "الملف كبير",
  422: "البيانات ما انقبلت",
  429: "طلبات كثيرة ورا بعض",
};

/** Why a write failed, in words. */
export function failureLabel(status: number | null): string {
  if (status === null) return "فشلت";
  if (status >= 500) return "خطأ في الخادم";
  return FAILURES[status] ?? "فشلت";
}

export function outcomeChip(row: AuditRow): {
  label: string;
  tone: AdminStatusTone;
} {
  return row.outcome === "ok"
    ? { label: "نجحت", tone: "ready" }
    : { label: `! ${failureLabel(row.status)}`, tone: "failed" };
}

const COUNT_WORDS: Array<[key: string, noun: string]> = [
  ["scopesDeleted", "نطاق"],
  ["configurationsDeleted", "تحدي"],
  ["contentItemsDeleted", "سؤال"],
  ["tutorialsDeleted", "شرح"],
  ["contentItemsDetached", "سؤال انفصل"],
];

/** «راح معه: 3 نطاق · 340 سؤال», or null when nothing went with it. */
export function deletionSummary(counts: Record<string, number>): string | null {
  const parts = COUNT_WORDS.filter(([key]) => (counts[key] ?? 0) > 0).map(
    ([key, noun]) => `${counts[key]} ${noun}`,
  );
  const known = new Set(COUNT_WORDS.map(([key]) => key));
  const other = Object.entries(counts)
    .filter(([key]) => !known.has(key))
    .reduce(
      (sum, [, value]) => sum + (typeof value === "number" ? value : 0),
      0,
    );
  if (other > 0) parts.push(`${other} سجل ثاني`);
  return parts.length ? `راح معه: ${parts.join(" · ")}` : null;
}

/**
 * What the action touched, in words: the deleted thing's name, the World by
 * name when it is in the URL. Ids stay under «تفاصيل تقنية».
 */
export function targetLabel(
  row: AuditRow,
  worldName: (id: string) => string | undefined,
): string | null {
  if (row.deletion) return row.deletion.entity.name || null;
  const worldId = row.params.worldId;
  if (worldId) {
    const name = worldName(worldId);
    return name ? `في ${name}` : "في عالم محذوف";
  }
  if (row.params.code) return `الكود ${row.params.code}`;
  return null;
}

/** The account the action was on, for a link to its profile. */
export const accountTarget = (row: AuditRow): string | null =>
  row.params.accountId ?? row.params.userId ?? null;

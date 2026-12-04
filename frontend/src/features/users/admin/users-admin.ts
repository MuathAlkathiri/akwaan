import type { User } from "@/types";

/**
 * The users list and the balance drawer, as plain functions so the screen
 * stays a layout and the arithmetic can be tested on its own.
 *
 * The list endpoint returns name, email, role and signup date — nothing about
 * Matches. Balance lives in the token ledger, one account at a time, so it is
 * read when the drawer opens rather than for every row.
 */

export const ROLE_LABEL: Record<string, string> = {
  admin: "أدمن",
  user: "لاعب",
};

export const roleLabel = (role: string) => ROLE_LABEL[role] ?? "لاعب";

const DAY = 24 * 60 * 60 * 1000;

const signedUpWithin = (user: User, now: Date, days: number) => {
  if (!user.createdAt) return false;
  const at = new Date(user.createdAt).getTime();
  return Number.isFinite(at) && now.getTime() - at <= days * DAY;
};

/** «19 مستخدم · 3 سجّلوا هذا الأسبوع». */
export function usersSummary(users: User[], now: Date) {
  const total = users.length;
  const head = total === 1 ? "مستخدم واحد" : `${total} مستخدم`;
  const recent = users.filter((user) => signedUpWithin(user, now, 7)).length;
  return `${head} · ${recent} سجّلوا آخر 7 أيام`;
}

/** Name or email, any case, any part. */
export function filterUsers(users: User[], query: string) {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return users;
  return users.filter(
    (user) =>
      user.fullName.toLowerCase().includes(wanted) ||
      user.email.toLowerCase().includes(wanted),
  );
}

/** Newest first: the person who just wrote in is usually the one you want. */
export function sortNewestFirst(users: User[]) {
  return [...users].sort((a, b) => {
    const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bt - at;
  });
}

export interface Page<Row> {
  rows: Row[];
  page: number;
  pageCount: number;
  /** «1 إلى 20 من 45», or nothing when the list is empty. */
  label: string | null;
}

export function paginate<Row>(list: Row[], page: number, size: number): Page<Row> {
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * size;
  const rows = list.slice(start, start + size);
  return {
    rows,
    page: current,
    pageCount,
    label:
      list.length === 0
        ? null
        : `${start + 1} إلى ${start + rows.length} من ${list.length}`,
  };
}

const dateFormat = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  dateStyle: "long",
  timeZone: "Asia/Riyadh",
});

export function signupDate(user: User) {
  if (!user.createdAt) return "—";
  const at = new Date(user.createdAt);
  return Number.isNaN(at.getTime()) ? "—" : dateFormat.format(at);
}

/* ---------------------------------------------------------------- drawer */

export type BalanceReason = "fix" | "gift" | "trial" | "other";

export const BALANCE_REASONS: Array<{ value: BalanceReason; label: string }> = [
  { value: "fix", label: "تعويض عن خلل" },
  { value: "gift", label: "هدية" },
  { value: "trial", label: "تجربة" },
  { value: "other", label: "سبب ثاني" },
];

export interface BalanceDraft {
  amount: string;
  reason: BalanceReason;
  note: string;
}

export const EMPTY_BALANCE_DRAFT: BalanceDraft = {
  amount: "",
  reason: "fix",
  note: "",
};

/** The server accepts 1 to 500 whole Matches in one grant. */
export const MAX_GRANT = 500;

const parseAmount = (amount: string) => {
  if (!/^\d+$/.test(amount.trim())) return null;
  const count = Number(amount);
  return count >= 1 && count <= MAX_GRANT ? count : null;
};

/** What the balance will read once this is saved, or null until it makes sense. */
export function balanceAfter(current: number | undefined, amount: string) {
  const count = parseAmount(amount);
  if (current === undefined || count === null) return null;
  return current + count;
}

export const matchesLabel = (count: number) =>
  count === 1 ? "مباراة وحدة" : `${count} مباراة`;

export function isBalanceDraftValid(draft: BalanceDraft) {
  if (parseAmount(draft.amount) === null) return false;
  // «سبب ثاني» says nothing by itself; the ledger needs the words.
  if (draft.reason === "other" && !draft.note.trim()) return false;
  return true;
}

export const isBalanceDraftDirty = (draft: BalanceDraft) =>
  draft.amount !== EMPTY_BALANCE_DRAFT.amount ||
  draft.reason !== EMPTY_BALANCE_DRAFT.reason ||
  draft.note !== EMPTY_BALANCE_DRAFT.note;

/**
 * The grant endpoint takes one free-text note, which the ledger keeps beside
 * the operator's id. The reason goes first so the ledger reads the same way
 * the drawer did: «تعويض عن خلل — المباراة علّقت».
 */
export function toGrantNote(draft: BalanceDraft) {
  const note = draft.note.trim();
  if (draft.reason === "other") return note.slice(0, 280);
  const reason = BALANCE_REASONS.find((item) => item.value === draft.reason)!.label;
  return (note ? `${reason} — ${note}` : reason).slice(0, 280);
}

/* ------------------------------------------------------------- movements */

/** Why a balance moved, in the words of the person reading the list. */
export const MOVEMENT_REASON: Record<string, string> = {
  "admin.grant": "إضافة يدوية",
  "gift-code": "كود هدية",
  purchase: "شراء",
  "match.start": "بدء مباراة",
  "match.refund": "إرجاع مباراة",
  "campaign.launch-month": "حملة الإطلاق (قديم)",
};

export interface LedgerMovement {
  delta: number;
  reason: string;
  reference?: string;
  balanceAfter: number;
  at?: string;
}

/**
 * One ledger line in words. A hand grant's reference is «<operator id>: note»;
 * the id is replaced by «أنت» when it is the person reading, and by «أدمن»
 * otherwise, so no raw id reaches the screen.
 */
export function describeMovement(movement: LedgerMovement, viewerId?: string) {
  const reason = MOVEMENT_REASON[movement.reason] ?? "حركة ثانية";
  const delta = movement.delta > 0 ? `+${movement.delta}` : String(movement.delta);
  let by: string | undefined;
  let note = movement.reference;
  if (movement.reason === "admin.grant" && movement.reference) {
    const match = /^([a-f0-9]{24}):\s?(.*)$/i.exec(movement.reference);
    if (match) {
      by = viewerId && match[1] === viewerId ? "أنت" : "أدمن";
      note = match[2] || undefined;
    }
  }
  // Other references (a payment id, a code) are technical: keep them out.
  if (movement.reason !== "admin.grant" && movement.reason !== "gift-code") {
    note = undefined;
  }
  return { delta, reason, by, note, balanceAfter: movement.balanceAfter, at: movement.at };
}

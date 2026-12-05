/**
 * The users list and the balance drawer, as plain functions so the screen
 * stays a layout and the arithmetic can be tested on its own.
 *
 * The list comes a page at a time from `GET /admin/users`, with balance,
 * Matches, purchases and last activity beside each account (owner,
 * 2026-12-05). The drawer still reads the ledger itself, for the movements.
 */

export const ROLE_LABEL: Record<string, string> = {
  admin: "أدمن",
  user: "لاعب",
};

export const roleLabel = (role: string) => ROLE_LABEL[role] ?? "لاعب";

/* ------------------------------------------------------------ list columns */

/** «ما لعب», «مباراة واحدة», «12 مباراة»: Matches played to the end. */
export function playedLabel(completed: number) {
  if (completed <= 0) return "ما لعب";
  return completed === 1 ? "مباراة واحدة" : `${completed} مباراة`;
}

const riyals = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** «ما دفع», or how many times and how much: «2 · 30 ر.س». */
export function paidLabel(paid: number, halalas: number) {
  if (paid <= 0) return "ما دفع";
  return `${paid} · ${riyals.format(halalas / 100)} ر.س`;
}

const relative = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
const shortDate = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  day: "numeric",
  month: "long",
  timeZone: "Asia/Riyadh",
});
const DAY = 24 * 60 * 60 * 1000;

/**
 * «اليوم», «أمس», «قبل 3 أيام» within a week; the date after that, since
 * «قبل 40 يوم» makes the reader do arithmetic.
 */
export function lastActiveLabel(iso: string | null, now: Date = new Date()) {
  if (!iso) return "—";
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "—";
  const riyadhDay = (d: Date) => Math.floor((d.getTime() + 3 * 60 * 60 * 1000) / DAY);
  const days = riyadhDay(now) - riyadhDay(at);
  if (days <= 0) return "اليوم";
  if (days < 7) return relative.format(-days, "day");
  return shortDate.format(at);
}

/** The phone's one line under the name: «رصيد 3 · 12 مباراة · دفع 30 ر.س · آخر نشاط أمس». */
export function userFiguresLine(
  row: {
    balance: number;
    matches: { completed: number };
    purchases: { paid: number; paidHalalas: number };
    lastActiveAt: string | null;
  },
  now: Date = new Date(),
) {
  return [
    `رصيد ${row.balance}`,
    playedLabel(row.matches.completed),
    row.purchases.paid > 0
      ? `دفع ${riyals.format(row.purchases.paidHalalas / 100)}\u00A0ر.س`
      : paidLabel(0, 0),
    `آخر نشاط ${lastActiveLabel(row.lastActiveAt, now)}`,
  ].join(" · ");
}

const dateFormat = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  dateStyle: "long",
  timeZone: "Asia/Riyadh",
});

export function signupDate(user: { createdAt?: string | null }) {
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

import type { AdminStatusTone } from "@/components/admin";
import type { AdminDiscountCode } from "./discount-codes.api";

/**
 * What a code is actually doing right now.
 *
 * A code can be switched on and still be useless — expired, or out of
 * redemptions. A list that showed only the on/off switch would let someone
 * hand an influencer a code they can see is "active" and that refuses every
 * player who types it. The order below matches the server's, so the badge and
 * the refusal a player gets can never disagree.
 */
export type CodeStatus = "off" | "expired" | "used-up" | "live";

export function codeStatus(code: AdminDiscountCode, now: Date): CodeStatus {
  if (!code.active) return "off";
  if (code.expiresAt && new Date(code.expiresAt).getTime() <= now.getTime()) {
    return "expired";
  }
  if (
    code.maxRedemptions !== null &&
    code.redeemedCount >= code.maxRedemptions
  ) {
    return "used-up";
  }
  return "live";
}

export const STATUS_LABEL: Record<CodeStatus, string> = {
  live: "شغّال",
  off: "موقوف",
  expired: "منتهي",
  "used-up": "خلص",
};

/** What the code takes off, in words. */
export function discountLabel(code: AdminDiscountCode): string {
  if (code.percentOff !== undefined) return `${code.percentOff}%`;
  if (code.amountOffHalalas !== undefined) {
    const riyals = code.amountOffHalalas / 100;
    return `${Number.isInteger(riyals) ? riyals : riyals.toFixed(2)} ريال`;
  }
  return "—";
}

/**
 * The chip each status wears. Only a code that works wears mint; anything that
 * refuses players wears coral, except one an admin switched off on purpose,
 * which is a neutral lavender — nothing is wrong with it.
 */
export const STATUS_TONE: Record<CodeStatus, AdminStatusTone> = {
  live: "ready",
  off: "neutral",
  expired: "failed",
  "used-up": "failed",
};

/** How much of the allocation is gone. */
export function usageLabel(code: AdminDiscountCode): string {
  return code.maxRedemptions === null
    ? `${code.redeemedCount} · بلا حدود`
    : `${code.redeemedCount} من ${code.maxRedemptions}`;
}

/**
 * Which packs a code applies to, by their shop names. An empty list means every
 * pack. An id the catalogue does not know (yet) falls back to the id itself
 * rather than vanishing from the row.
 */
export function packsLabel(
  code: AdminDiscountCode,
  packs: ReadonlyArray<{ id: string; label: string }> | undefined,
): string {
  if (code.packIds.length === 0) return "كل الباقات";
  return code.packIds
    .map((id) => packs?.find((pack) => pack.id === id)?.label ?? id)
    .join(" · ");
}

/** The grey line under the page title: "4 أكواد · 2 شغّالة · 56 استخدام". */
export function codesSummary(
  codes: readonly AdminDiscountCode[],
  now: Date,
): string {
  const live = codes.filter((code) => codeStatus(code, now) === "live").length;
  const used = codes.reduce((sum, code) => sum + code.redeemedCount, 0);
  const count = codes.length === 1 ? "كود واحد" : `${codes.length} أكواد`;
  return `${count} · ${live} شغّالة · ${used} استخدام`;
}

export type StatusFilter = CodeStatus | "all";

/** Search by code or note, case-insensitive; then narrow by status. */
export function filterCodes(
  codes: readonly AdminDiscountCode[],
  query: string,
  status: StatusFilter,
  now: Date,
): AdminDiscountCode[] {
  const needle = query.trim().toLowerCase();
  return codes.filter((code) => {
    if (status !== "all" && codeStatus(code, now) !== status) return false;
    if (!needle) return true;
    return (
      code.code.toLowerCase().includes(needle) ||
      (code.note ?? "").toLowerCase().includes(needle)
    );
  });
}

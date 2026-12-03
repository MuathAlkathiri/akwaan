import type { CreateDiscountCodeInput } from "./discount-codes.api";

export type DiscountKind = "percent" | "amount";

export interface DiscountCodeDraft {
  code: string;
  kind: DiscountKind;
  /** Percent, or riyals, as typed. */
  value: string;
  maxRedemptions: string;
  /** `yyyy-mm-dd` from the date field, or empty. */
  expiresAt: string;
  /** Empty means every pack. */
  packIds: string[];
  note: string;
}

export const EMPTY_DRAFT: DiscountCodeDraft = {
  code: "",
  kind: "percent",
  value: "",
  maxRedemptions: "",
  expiresAt: "",
  packIds: [],
  note: "",
};

export function isDraftDirty(draft: DiscountCodeDraft): boolean {
  return (
    draft.code !== "" ||
    draft.kind !== EMPTY_DRAFT.kind ||
    draft.value !== "" ||
    draft.maxRedemptions !== "" ||
    draft.expiresAt !== "" ||
    draft.packIds.length > 0 ||
    draft.note !== ""
  );
}

/** The server refuses both and neither; the form cannot send either case. */
export function isDraftValid(draft: DiscountCodeDraft): boolean {
  const amount = Number(draft.value);
  return (
    draft.code.trim().length >= 3 &&
    draft.value.trim() !== "" &&
    Number.isFinite(amount) &&
    amount >= 1 &&
    (draft.kind === "percent" ? amount <= 100 : true)
  );
}

/** What the server is sent. Unchanged from the form this drawer replaced. */
export function toCreateInput(draft: DiscountCodeDraft): CreateDiscountCodeInput {
  const amount = Number(draft.value);
  return {
    code: draft.code.trim(),
    ...(draft.kind === "percent"
      ? { percentOff: Math.round(amount) }
      : { amountOffHalalas: Math.round(amount * 100) }),
    ...(draft.packIds.length ? { packIds: draft.packIds } : {}),
    ...(draft.maxRedemptions
      ? { maxRedemptions: Number(draft.maxRedemptions) }
      : {}),
    // A date with no time means the end of that day in Riyadh, which is what
    // someone typing "31 December" means by it.
    ...(draft.expiresAt
      ? {
          expiresAt: new Date(`${draft.expiresAt}T23:59:59+03:00`).toISOString(),
        }
      : {}),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
  };
}

/** Mirrors the server's `MIN_CHARGE_HALALAS`: below one riyal it refuses. */
const MIN_CHARGE_HALALAS = 100;

const riyals = (halalas: number) => {
  const value = halalas / 100;
  return Number.isInteger(value) ? `${value}` : value.toFixed(2);
};

/**
 * A worked example of the discount on one pack, for the admin to sanity-check
 * what they typed ("20" meaning 20%, not 20 riyals).
 *
 * The arithmetic follows the server's `quoteWithCode` — rounding the discount
 * down, capping it at the price, refusing a total under the minimum charge —
 * so the example never promises a price the checkout would not give. It is an
 * illustration only; the server remains the one place a charge is worked out.
 */
export function discountExample(
  pack: { label: string; priceHalalas: number } | undefined,
  kind: DiscountKind,
  value: string,
): string | null {
  const amount = Number(value);
  if (!pack || value.trim() === "" || !Number.isFinite(amount) || amount < 1) {
    return null;
  }
  if (kind === "percent" && amount > 100) return null;

  const discount = Math.min(
    pack.priceHalalas,
    kind === "percent"
      ? Math.floor((pack.priceHalalas * Math.round(amount)) / 100)
      : Math.round(amount * 100),
  );
  const total = pack.priceHalalas - discount;

  if (total < MIN_CHARGE_HALALAS) {
    return `مثال: ${pack.label} ما تنباع بهالكود، لأن السعر بعد الخصم أقل من ريال.`;
  }
  return `مثال: ${pack.label} تصير ${riyals(total)} ريال بدل ${riyals(pack.priceHalalas)}.`;
}

/**
 * A fresh code to start from. No 0/O or 1/I, so it survives being read aloud
 * in a video or typed off a screenshot.
 */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCode(random: () => number = Math.random): string {
  let suffix = "";
  for (let index = 0; index < 4; index += 1) {
    suffix += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  }
  return `AKWAAN-${suffix}`;
}

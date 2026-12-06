import { describe, expect, it } from "vitest";
import {
  codesSummary,
  filterCodes,
  packsLabel,
  STATUS_TONE,
} from "./code-status";
import {
  discountExample,
  EMPTY_DRAFT,
  generateCode,
  isDraftDirty,
  isDraftValid,
  toCreateInput,
} from "./discount-code-form";
import type { AdminDiscountCode } from "./discount-codes.api";

const NOW = new Date("2026-12-05T10:00:00.000Z");
const ONE = { id: "one", label: "مباراة وحدة", priceHalalas: 1200 };
const PACKS = [ONE, { id: "three", label: "3 مباريات", priceHalalas: 2500 }];

const code = (over: Partial<AdminDiscountCode> = {}): AdminDiscountCode => ({
  code: "AKWAAN20",
  percentOff: 20,
  packIds: [],
  maxRedemptions: null,
  redeemedCount: 0,
  active: true,
  ...over,
});

describe("the worked price example", () => {
  it("takes a percentage off, rounding the discount down like the server", () => {
    // 20% of 12.00 is 2.40 → 9.60.
    expect(discountExample(ONE, "percent", "20")).toBe(
      "مثال: مباراة وحدة تصير 9.60 ريال بدل 12.",
    );
    // 7% of 1200 halalas is 84 → 11.16.
    expect(discountExample(ONE, "percent", "7")).toBe(
      "مثال: مباراة وحدة تصير 11.16 ريال بدل 12.",
    );
  });

  it("takes a fixed amount off in riyals", () => {
    expect(discountExample(ONE, "amount", "5")).toBe(
      "مثال: مباراة وحدة تصير 7 ريال بدل 12.",
    );
  });

  it("warns when the checkout would refuse the total, as the server does", () => {
    expect(discountExample(ONE, "percent", "100")).toContain("ما تنباع");
    expect(discountExample(ONE, "amount", "11.5")).toContain("ما تنباع");
    expect(discountExample(ONE, "amount", "11")).toBe(
      "مثال: مباراة وحدة تصير 1 ريال بدل 12.",
    );
  });

  it("says nothing until there is a sensible value", () => {
    expect(discountExample(ONE, "percent", "")).toBeNull();
    expect(discountExample(ONE, "percent", "abc")).toBeNull();
    expect(discountExample(ONE, "percent", "150")).toBeNull();
    expect(discountExample(undefined, "percent", "20")).toBeNull();
  });
});

describe("what the drawer sends", () => {
  it("sends the same payload the old form sent", () => {
    expect(
      toCreateInput({
        ...EMPTY_DRAFT,
        code: " TIKTOK15 ",
        value: "15",
        packIds: ["three"],
        maxRedemptions: "40",
        expiresAt: "2026-12-31",
        note: "  حملة تيك توك ",
      }),
    ).toEqual({
      code: "TIKTOK15",
      percentOff: 15,
      packIds: ["three"],
      maxRedemptions: 40,
      expiresAt: "2026-12-31T20:59:59.000Z",
      note: "حملة تيك توك",
    });
  });

  it("sends an amount in halalas and leaves «كل الباقات» as no list at all", () => {
    expect(
      toCreateInput({ ...EMPTY_DRAFT, code: "FRIENDS5", kind: "amount", value: "5.5" }),
    ).toEqual({ code: "FRIENDS5", amountOffHalalas: 550 });
  });

  it("refuses what the server would refuse", () => {
    expect(isDraftValid({ ...EMPTY_DRAFT, code: "AB", value: "10" })).toBe(false);
    expect(isDraftValid({ ...EMPTY_DRAFT, code: "ABC", value: "" })).toBe(false);
    expect(isDraftValid({ ...EMPTY_DRAFT, code: "ABC", value: "101" })).toBe(false);
    expect(isDraftValid({ ...EMPTY_DRAFT, code: "ABC", kind: "amount", value: "150" })).toBe(true);
    expect(isDraftValid({ ...EMPTY_DRAFT, code: "ABC", value: "100" })).toBe(true);
  });

  it("knows when closing would lose something", () => {
    expect(isDraftDirty(EMPTY_DRAFT)).toBe(false);
    expect(isDraftDirty({ ...EMPTY_DRAFT, note: "x" })).toBe(true);
    expect(isDraftDirty({ ...EMPTY_DRAFT, kind: "amount" })).toBe(true);
  });

  it("generates a code the server accepts, without look-alike characters", () => {
    for (const value of [0, 0.25, 0.5, 0.999]) {
      const generated = generateCode(() => value);
      expect(generated).toMatch(/^[A-Za-z0-9_-]{3,32}$/);
      expect(generated).toMatch(/^AKWAAN-[A-HJ-NP-Z2-9]{4}$/);
    }
  });
});

describe("how the list reads", () => {
  it("names packs by their shop label, and says «كل الباقات» for none", () => {
    expect(packsLabel(code(), PACKS)).toBe("كل الباقات");
    expect(packsLabel(code({ packIds: ["one", "three"] }), PACKS)).toBe(
      "مباراة وحدة · 3 مباريات",
    );
    expect(packsLabel(code({ packIds: ["ten"] }), PACKS)).toBe("ten");
  });

  it("only a working code wears mint; a refusing one wears coral", () => {
    expect(STATUS_TONE).toEqual({
      live: "ready",
      off: "neutral",
      expired: "failed",
      "used-up": "failed",
    });
  });

  it("summarises the list in one line", () => {
    expect(
      codesSummary(
        [
          code({ redeemedCount: 12 }),
          code({ code: "OFF", active: false, redeemedCount: 3 }),
          code({ code: "GONE", maxRedemptions: 40, redeemedCount: 40 }),
        ],
        NOW,
      ),
    ).toBe("3 أكواد · 1 شغّالة · 55 استخدام");
    expect(codesSummary([code()], NOW)).toBe("كود واحد · 1 شغّالة · 0 استخدام");
  });

  it("searches code and note, ignoring case, then narrows by status", () => {
    const list = [
      code({ code: "AKWAAN20", note: "حملة الإطلاق" }),
      code({ code: "TEST100", active: false, note: "للتجربة" }),
    ];
    expect(filterCodes(list, "akw", "all", NOW).map((c) => c.code)).toEqual(["AKWAAN20"]);
    expect(filterCodes(list, "تجربة", "all", NOW).map((c) => c.code)).toEqual(["TEST100"]);
    expect(filterCodes(list, "", "off", NOW).map((c) => c.code)).toEqual(["TEST100"]);
    expect(filterCodes(list, "", "all", NOW)).toHaveLength(2);
  });
});

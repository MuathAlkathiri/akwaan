import { describe, expect, it } from "vitest";

import type { User } from "@/types";

import {
  balanceAfter,
  describeMovement,
  EMPTY_BALANCE_DRAFT,
  isBalanceDraftDirty,
  isBalanceDraftValid,
  lastActiveLabel,
  matchesLabel,
  paidLabel,
  playedLabel,
  roleLabel,
  signupDate,
  toGrantNote,
  userFiguresLine,
} from "./users-admin";

const NOW = new Date("2026-12-04T12:00:00.000Z");
const ADMIN_ID = "64b0c0ffee0000000000abcd";

const user = (over: Partial<User> = {}): User => ({
  id: "u1",
  fullName: "لاعب أكوان",
  email: "player1@example.com",
  role: "user",
  freeGamesUsed: 0,
  subscriptionStatus: "none",
  createdAt: "2026-11-20T09:00:00.000Z",
  ...over,
});

describe("the users list", () => {
  it("names roles in Arabic and never shows the raw value", () => {
    expect(roleLabel("admin")).toBe("أدمن");
    expect(roleLabel("user")).toBe("لاعب");
    expect(roleLabel("something-new")).toBe("لاعب");
  });

  it("says Matches and purchases in words, zero included", () => {
    expect(playedLabel(0)).toBe("ما لعب");
    expect(playedLabel(1)).toBe("مباراة واحدة");
    expect(playedLabel(12)).toBe("12 مباراة");
    expect(paidLabel(0, 0)).toBe("ما دفع");
    expect(paidLabel(2, 3000)).toBe("2 · 30 ر.س");
    expect(paidLabel(1, 1250)).toBe("1 · 12.5 ر.س");
  });

  it("says last activity relative to Riyadh's day within a week, then the date", () => {
    // NOW is 15:00 in Riyadh on 4 December.
    expect(lastActiveLabel("2026-12-04T06:00:00.000Z", NOW)).toBe("اليوم");
    // 23:30 on 3 December in Riyadh, though it is the 3rd in UTC as well.
    expect(lastActiveLabel("2026-12-03T20:30:00.000Z", NOW)).toBe("أمس");
    // 00:30 on 4 December in Riyadh, still the 3rd in UTC: today.
    expect(lastActiveLabel("2026-12-03T21:30:00.000Z", NOW)).toBe("اليوم");
    expect(lastActiveLabel("2026-12-01T09:00:00.000Z", NOW)).toBe("قبل 3 أيام");
    expect(lastActiveLabel("2026-11-20T09:00:00.000Z", NOW)).toBe("20 نوفمبر");
    expect(lastActiveLabel(null, NOW)).toBe("—");
  });

  it("folds the four figures into one line for a phone", () => {
    expect(
      userFiguresLine(
        {
          balance: 3,
          matches: { completed: 12 },
          purchases: { paid: 2, paidHalalas: 3000 },
          lastActiveAt: "2026-12-03T10:00:00.000Z",
        },
        NOW,
      ),
    ).toBe("رصيد 3 · 12 مباراة · دفع 30\u00A0ر.س · آخر نشاط أمس");
    expect(
      userFiguresLine(
        {
          balance: 0,
          matches: { completed: 0 },
          purchases: { paid: 0, paidHalalas: 0 },
          lastActiveAt: null,
        },
        NOW,
      ),
    ).toBe("رصيد 0 · ما لعب · ما دفع · آخر نشاط —");
  });

  it("writes the signup date in Gregorian Arabic", () => {
    expect(signupDate(user())).toBe("20 نوفمبر 2026");
    expect(signupDate(user({ createdAt: undefined }))).toBe("—");
  });
});

describe("the balance drawer", () => {
  it("shows the balance after saving only once the amount makes sense", () => {
    expect(balanceAfter(0, "2")).toBe(2);
    expect(balanceAfter(3, "500")).toBe(503);
    expect(balanceAfter(3, "")).toBeNull();
    expect(balanceAfter(3, "0")).toBeNull();
    expect(balanceAfter(3, "501")).toBeNull();
    expect(balanceAfter(3, "1.5")).toBeNull();
    expect(balanceAfter(undefined, "2")).toBeNull();
  });

  it("counts Matches the way the shop does", () => {
    expect(matchesLabel(1)).toBe("مباراة وحدة");
    expect(matchesLabel(0)).toBe("0 مباراة");
    expect(matchesLabel(14)).toBe("14 مباراة");
  });

  it("asks for words when the reason is «سبب ثاني»", () => {
    expect(isBalanceDraftValid({ ...EMPTY_BALANCE_DRAFT, amount: "2" })).toBe(true);
    expect(
      isBalanceDraftValid({ ...EMPTY_BALANCE_DRAFT, amount: "2", reason: "other" }),
    ).toBe(false);
    expect(
      isBalanceDraftValid({
        ...EMPTY_BALANCE_DRAFT,
        amount: "2",
        reason: "other",
        note: "طلب خاص",
      }),
    ).toBe(true);
    expect(isBalanceDraftValid({ ...EMPTY_BALANCE_DRAFT, amount: "0" })).toBe(false);
  });

  it("sends the reason, then the note, as the grant's one note", () => {
    expect(toGrantNote({ ...EMPTY_BALANCE_DRAFT, amount: "2" })).toBe("تعويض عن خلل");
    expect(
      toGrantNote({ amount: "2", reason: "gift", note: "  فاز في المسابقة " }),
    ).toBe("هدية — فاز في المسابقة");
    expect(toGrantNote({ amount: "2", reason: "other", note: " طلب خاص " })).toBe(
      "طلب خاص",
    );
    expect(toGrantNote({ amount: "1", reason: "trial", note: "x".repeat(400) })).toHaveLength(
      280,
    );
  });

  it("knows when closing would lose something", () => {
    expect(isBalanceDraftDirty(EMPTY_BALANCE_DRAFT)).toBe(false);
    expect(isBalanceDraftDirty({ ...EMPTY_BALANCE_DRAFT, amount: "1" })).toBe(true);
    expect(isBalanceDraftDirty({ ...EMPTY_BALANCE_DRAFT, reason: "gift" })).toBe(true);
  });
});

describe("ledger lines", () => {
  it("shows a hand grant as «أنت» for the reader and «أدمن» for anyone else", () => {
    const grant = {
      delta: 2,
      reason: "admin.grant",
      reference: `${ADMIN_ID}: هدية — فاز`,
      balanceAfter: 2,
    };
    expect(describeMovement(grant, ADMIN_ID)).toEqual({
      delta: "+2",
      reason: "إضافة يدوية",
      by: "أنت",
      note: "هدية — فاز",
      balanceAfter: 2,
    });
    expect(describeMovement(grant, "someone-else").by).toBe("أدمن");
  });

  it("keeps technical references and unknown reasons off the screen", () => {
    expect(
      describeMovement({
        delta: -1,
        reason: "match.start",
        reference: "match_8f2c",
        balanceAfter: 1,
      }),
    ).toMatchObject({ delta: "-1", reason: "بدء مباراة", note: undefined });
    expect(
      describeMovement({ delta: 3, reason: "purchase", reference: "pay_123", balanceAfter: 4 })
        .note,
    ).toBeUndefined();
    expect(describeMovement({ delta: 1, reason: "new.thing", balanceAfter: 1 }).reason).toBe(
      "حركة ثانية",
    );
  });
});

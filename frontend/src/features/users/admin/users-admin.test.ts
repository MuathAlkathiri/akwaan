import { describe, expect, it } from "vitest";

import type { User } from "@/types";

import {
  balanceAfter,
  describeMovement,
  EMPTY_BALANCE_DRAFT,
  filterUsers,
  isBalanceDraftDirty,
  isBalanceDraftValid,
  matchesLabel,
  paginate,
  roleLabel,
  signupDate,
  sortNewestFirst,
  toGrantNote,
  usersSummary,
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

  it("summarises the list with what the data can actually say", () => {
    expect(
      usersSummary(
        [
          user(),
          user({ id: "u2", createdAt: "2026-12-02T09:00:00.000Z" }),
          user({ id: "u3", createdAt: undefined }),
        ],
        NOW,
      ),
    ).toBe("3 مستخدم · 1 سجّلوا آخر 7 أيام");
    expect(usersSummary([user()], NOW)).toBe("مستخدم واحد · 0 سجّلوا آخر 7 أيام");
  });

  it("searches name and email, ignoring case", () => {
    const list = [
      user(),
      user({ id: "u2", fullName: "سارة", email: "Sara@Example.com" }),
    ];
    expect(filterUsers(list, "sara").map((u) => u.id)).toEqual(["u2"]);
    expect(filterUsers(list, "سار").map((u) => u.id)).toEqual(["u2"]);
    expect(filterUsers(list, "  ")).toHaveLength(2);
  });

  it("puts the newest signup first, and undated accounts last", () => {
    const list = [
      user({ id: "old", createdAt: "2026-10-01T00:00:00.000Z" }),
      user({ id: "none", createdAt: undefined }),
      user({ id: "new", createdAt: "2026-12-01T00:00:00.000Z" }),
    ];
    expect(sortNewestFirst(list).map((u) => u.id)).toEqual(["new", "old", "none"]);
  });

  it("pages the list and says where you are in it", () => {
    const list = Array.from({ length: 45 }, (_, index) => index);
    expect(paginate(list, 1, 20)).toMatchObject({
      page: 1,
      pageCount: 3,
      label: "1 إلى 20 من 45",
    });
    const last = paginate(list, 3, 20);
    expect(last.rows).toEqual([40, 41, 42, 43, 44]);
    expect(last.label).toBe("41 إلى 45 من 45");
    // A search that shrinks the list never leaves you on an empty page.
    expect(paginate(list.slice(0, 5), 3, 20).page).toBe(1);
    expect(paginate([], 1, 20)).toMatchObject({ pageCount: 1, label: null });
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

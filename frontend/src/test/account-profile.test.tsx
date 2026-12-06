import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  profile: undefined as unknown,
  ledger: undefined as unknown,
  lists: [] as Array<{ kind: string; accountId?: string }>,
}));

const emptyPage = {
  isPending: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: vi.fn(),
  refetch: vi.fn(),
  data: { pages: [{ items: [], nextBefore: null }] },
};

vi.mock("@/features/activity/api", () => ({
  useAccountProfile: () => state.profile,
  usePurchases: (_f: string, _a: boolean, accountId?: string) => {
    state.lists.push({ kind: "purchases", accountId });
    return emptyPage;
  },
  useAdminMatches: (_f: string, _a: boolean, accountId?: string) => {
    state.lists.push({ kind: "matches", accountId });
    return emptyPage;
  },
}));
vi.mock("@/features/entitlements/admin/matches-admin.api", () => ({
  accountLedgerKey: (id: string) => ["admin", "token-account", id],
  useAccountLedger: () => state.ledger,
  useGrantMatches: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, isError: false }),
}));
vi.mock("@/features/auth", () => ({ useOptionalAuth: () => ({ user: { id: "64b0c0ffee0000000000abcd" } }) }));
vi.mock("@/features/payments/api/shop", () => ({ useShopCatalogue: () => ({ data: { packs: [] } }) }));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({ useWorlds: () => ({ data: [] }) }));
vi.mock("@/features/dashboard/overview", async (original) => ({
  ...(await original<typeof import("@/features/dashboard/overview")>()),
  useAdminOverview: () => ({ isPending: true }),
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

import { AccountProfileScreen } from "@/features/activity/account-profile-screen";

describe("AccountProfileScreen", () => {
  beforeEach(() => {
    state.lists = [];
    state.profile = {
      isPending: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        account: {
          accountId: "u1",
          fullName: "سارة",
          email: "sara@example.test",
          phone: null,
          isAdmin: false,
          createdAt: "2026-11-01T09:00:00Z",
        },
        purchases: { paid: 2, paidHalalas: 4500, lastPaidAt: "2026-12-03T09:00:00Z" },
        matches: { total: 5, completed: 3, active: 1, lastStartedAt: "2026-12-04T09:00:00Z" },
      },
    };
    state.ledger = {
      isPending: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        balance: 3,
        movements: [
          { delta: 3, reason: "purchase", balanceAfter: 3, at: "2026-12-03T09:00:00Z", reference: "pay_1" },
          { delta: 1, reason: "admin.grant", balanceAfter: 1, reference: "64b0c0ffee0000000000abcd: المباراة علّقت" },
        ],
      },
    };
  });

  it("sums up the account: balance, what it paid and what it played", () => {
    render(<AccountProfileScreen accountId="u1" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("سارة");
    const summary = screen.getByTestId("account-summary");
    expect(within(summary).getByText("3 مباراة")).toBeTruthy();
    expect(within(summary).getByText("45 ر.س")).toBeTruthy();
    expect(within(summary).getByText("2 طلب مدفوع")).toBeTruthy();
    expect(within(summary).getByText("خلصت 3 · شغّالة 1")).toBeTruthy();
  });

  it("lists every balance change in words, never the payment id", () => {
    render(<AccountProfileScreen accountId="u1" />);
    const ledger = screen.getByTestId("account-ledger");
    expect(within(ledger).getByText("شراء")).toBeTruthy();
    expect(within(ledger).getByText("· أنت")).toBeTruthy();
    expect(within(ledger).getByText("· المباراة علّقت")).toBeTruthy();
    expect(ledger.textContent).not.toContain("pay_1");
  });

  it("asks for this account's purchases and Matches only", () => {
    render(<AccountProfileScreen accountId="u1" />);
    expect(state.lists).toEqual(
      expect.arrayContaining([
        { kind: "purchases", accountId: "u1" },
        { kind: "matches", accountId: "u1" },
      ]),
    );
    expect(screen.queryByTestId("include-admins")).toBeNull();
  });

  it("opens the add-Matches drawer for this account", () => {
    render(<AccountProfileScreen accountId="u1" />);
    fireEvent.click(screen.getByRole("button", { name: "أضف مباريات" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("says plainly when the account does not exist", () => {
    state.profile = { isPending: false, isError: true, error: { response: { status: 404 } }, refetch: vi.fn() };
    render(<AccountProfileScreen accountId="nope" />);
    expect(screen.getByText("ما فيه حساب بهالرابط. يمكن انحذف.")).toBeTruthy();
  });
});

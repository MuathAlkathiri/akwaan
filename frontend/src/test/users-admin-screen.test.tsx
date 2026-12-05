import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminUserRow } from "@/features/activity/api";

const ADMIN_ID = "64b0c0ffee0000000000abcd";

const api = vi.hoisted(() => ({
  users: {
    isPending: false,
    isError: false,
    data: { pages: [{ items: [] as AdminUserRow[], nextCursor: null as string | null }] } as
      | { pages: Array<{ items: AdminUserRow[]; nextCursor: string | null }> }
      | undefined,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
    refetch: vi.fn(),
  },
  searched: vi.fn(),
  ledger: {
    isPending: false,
    isError: false,
    data: undefined as { balance: number; movements: unknown[] } | undefined,
    refetch: vi.fn(),
  },
  grant: vi.fn(),
  ledgerFor: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("@/features/auth", () => ({
  useOptionalAuth: () => ({ user: { id: ADMIN_ID } }),
}));
vi.mock("@/features/activity/api", () => ({
  adminUsersKey: ["admin", "users"],
  useAdminUsers: (query: string) => {
    api.searched(query);
    return api.users;
  },
}));
vi.mock("@/features/dashboard/overview", () => ({
  useAdminOverview: () => ({ data: { players: { total: 19, new7: 3 } } }),
}));
vi.mock("@/features/entitlements/admin/matches-admin.api", () => ({
  accountLedgerKey: (id: string) => ["admin", "token-account", id],
  useAccountLedger: (id?: string) => {
    api.ledgerFor(id);
    return api.ledger;
  },
  useGrantMatches: () => ({
    mutate: api.grant,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

import { UserAdminScreen } from "@/features/users/components/user-admin-screen";

const user = (index: number, over: Partial<AdminUserRow> = {}): AdminUserRow => ({
  account: {
    accountId: `user-${index}`,
    fullName: `لاعب ${index}`,
    email: `player${index}@example.com`,
    phone: null,
    isAdmin: false,
    createdAt: new Date(Date.UTC(2026, 10, index)).toISOString(),
  },
  balance: 0,
  matches: { completed: 0, lastStartedAt: null },
  purchases: { paid: 0, paidHalalas: 0 },
  lastActiveAt: new Date(Date.UTC(2026, 10, index)).toISOString(),
  ...over,
});

const listOf = (rows: AdminUserRow[], nextCursor: string | null = null) => ({
  pages: [{ items: rows, nextCursor }],
});

describe("users admin screen", () => {
  beforeEach(() => {
    api.users = {
      isPending: false,
      isError: false,
      data: listOf([]),
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    };
    api.searched.mockReset();
    api.ledger = { isPending: false, isError: false, data: undefined, refetch: vi.fn() };
    api.grant.mockReset();
    api.ledgerFor.mockReset();
  });

  it("shows no subscription and no raw values, only Arabic", () => {
    const admin = user(1);
    admin.account.isAdmin = true;
    api.users.data = listOf([admin]);
    render(<UserAdminScreen />);
    expect(screen.queryByText(/active|none|expired|User ID|subscription/i)).toBeNull();
    expect(screen.queryByText("الاشتراك")).toBeNull();
    expect(screen.getByText("أدمن")).toHaveAttribute("data-tone", "active");
    expect(screen.getByText("1 نوفمبر 2026")).toBeInTheDocument();
    expect(screen.getByText("19 لاعب · 3 سجّلوا آخر 7 أيام")).toBeInTheDocument();
  });

  it("puts balance, Matches, purchases and last activity beside each account", () => {
    api.users.data = listOf([
      user(2, {
        balance: 3,
        matches: { completed: 12, lastStartedAt: null },
        purchases: { paid: 2, paidHalalas: 3000 },
      }),
      user(1),
    ]);
    render(<UserAdminScreen />);
    const rows = screen.getAllByRole("row");
    expect(within(rows[0]).getByText("الرصيد")).toBeInTheDocument();
    expect(within(rows[0]).getByText("آخر نشاط")).toBeInTheDocument();
    expect(within(rows[1]).getByText("12 مباراة")).toBeInTheDocument();
    expect(within(rows[1]).getByText("2 · 30 ر.س")).toBeInTheDocument();
    expect(within(rows[2]).getByText("ما لعب")).toBeInTheDocument();
    expect(within(rows[2]).getByText("ما دفع")).toBeInTheDocument();
    expect(within(rows[1]).getByTestId("user-figures-line")).toHaveTextContent(
      "رصيد 3 · 12 مباراة · دفع 30 ر.س",
    );
    expect(
      within(rows[1]).getByRole("link", { name: "لاعب 2" }),
    ).toHaveAttribute("href", "/admin/accounts/user-2");
  });

  it("asks the server for older accounts and for a search", () => {
    vi.useFakeTimers();
    try {
      api.users.data = listOf([user(1)], "cursor-1");
      api.users.hasNextPage = true;
      render(<UserAdminScreen />);
      fireEvent.click(screen.getByRole("button", { name: "اعرض أقدم" }));
      expect(api.users.fetchNextPage).toHaveBeenCalledTimes(1);

      expect(api.searched).toHaveBeenLastCalledWith("");
      fireEvent.change(
        screen.getByRole("searchbox", { name: "ابحث بالاسم أو البريد أو الجوال" }),
        { target: { value: "  player7@ " } },
      );
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(api.searched).toHaveBeenLastCalledWith("player7@");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the coral banner with a retry when the list fails", () => {
    api.users = {
      isPending: false,
      isError: true,
      data: undefined,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    };
    render(<UserAdminScreen />);
    fireEvent.click(screen.getByRole("button", { name: "حاول مرة ثانية" }));
    expect(api.users.refetch).toHaveBeenCalledTimes(1);
  });

  it("adds Matches from the drawer with the reason as the ledger note", () => {
    api.users.data = listOf([user(1)]);
    api.ledger.data = {
      balance: 0,
      movements: [
        { delta: 1, reason: "admin.grant", reference: `${ADMIN_ID}: هدية`, balanceAfter: 1 },
        { delta: -1, reason: "match.start", reference: "match_1", balanceAfter: 0 },
      ],
    };
    render(<UserAdminScreen />);
    fireEvent.click(screen.getByRole("button", { name: "تعديل رصيد لاعب 1" }));

    const drawer = screen.getByRole("dialog", { name: "تعديل الرصيد" });
    expect(api.ledgerFor).toHaveBeenLastCalledWith("user-1");
    expect(within(drawer).getByTestId("current-balance")).toHaveTextContent("0 مباراة");
    expect(within(drawer).getByRole("button", { name: "خصم مباريات" })).toBeDisabled();
    // The ledger names the reader, never an id.
    expect(within(drawer).getByText("· أنت")).toBeInTheDocument();
    expect(within(drawer).queryByText(/match_1/)).toBeNull();

    const save = within(drawer).getByRole("button", { name: "حفظ الرصيد" });
    expect(save).toBeDisabled();
    fireEvent.change(within(drawer).getByLabelText("العدد"), { target: { value: "2" } });
    expect(within(drawer).getByText("الرصيد بعد الحفظ: 2 مباراة")).toBeInTheDocument();

    fireEvent.change(within(drawer).getByLabelText("ليش التعديل؟"), {
      target: { value: "gift" },
    });
    fireEvent.change(within(drawer).getByLabelText("ملاحظة (اختياري)"), {
      target: { value: "فاز في المسابقة" },
    });
    fireEvent.click(save);
    expect(api.grant).toHaveBeenCalledWith(
      {
        accountId: "user-1",
        amount: 2,
        note: "هدية — فاز في المسابقة",
        idempotencyKey: expect.any(String),
      },
      expect.any(Object),
    );
  });

  it("will not save «سبب ثاني» without a note", () => {
    api.users.data = listOf([user(1)]);
    api.ledger.data = { balance: 3, movements: [] };
    render(<UserAdminScreen />);
    fireEvent.click(screen.getByRole("button", { name: "تعديل رصيد لاعب 1" }));
    const drawer = screen.getByRole("dialog");

    fireEvent.change(within(drawer).getByLabelText("العدد"), { target: { value: "1" } });
    fireEvent.change(within(drawer).getByLabelText("ليش التعديل؟"), {
      target: { value: "other" },
    });
    expect(within(drawer).getByRole("button", { name: "حفظ الرصيد" })).toBeDisabled();
    fireEvent.change(within(drawer).getByLabelText("ملاحظة"), { target: { value: "طلب" } });
    expect(within(drawer).getByRole("button", { name: "حفظ الرصيد" })).toBeEnabled();
  });
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { User } from "@/types";

const ADMIN_ID = "64b0c0ffee0000000000abcd";

const api = vi.hoisted(() => ({
  users: {
    isPending: false,
    isError: false,
    data: [] as User[] | undefined,
    refetch: vi.fn(),
  },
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
vi.mock("@/features/users/hooks/use-users", () => ({ useUsers: () => api.users }));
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

const user = (index: number, over: Partial<User> = {}): User => ({
  id: `user-${index}`,
  fullName: `لاعب ${index}`,
  email: `player${index}@example.com`,
  role: "user",
  freeGamesUsed: 0,
  subscriptionStatus: "none",
  createdAt: new Date(Date.UTC(2026, 10, index)).toISOString(),
  ...over,
});

describe("users admin screen", () => {
  beforeEach(() => {
    api.users = { isPending: false, isError: false, data: [], refetch: vi.fn() };
    api.ledger = { isPending: false, isError: false, data: undefined, refetch: vi.fn() };
    api.grant.mockReset();
    api.ledgerFor.mockReset();
  });

  it("shows no subscription and no raw values, only Arabic", () => {
    api.users.data = [user(1, { role: "admin", subscriptionStatus: "active" })];
    render(<UserAdminScreen />);
    expect(screen.queryByText(/active|none|expired|User ID|subscription/i)).toBeNull();
    expect(screen.queryByText("الاشتراك")).toBeNull();
    expect(screen.getByText("أدمن")).toHaveAttribute("data-tone", "active");
    expect(screen.getByText("1 نوفمبر 2026")).toBeInTheDocument();
  });

  it("pages twenty at a time, newest first, and searches by email", () => {
    api.users.data = Array.from({ length: 25 }, (_, index) => user(index + 1));
    render(<UserAdminScreen />);

    expect(screen.getByText("1 إلى 20 من 25")).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("لاعب 25")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "السابق" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByText("21 إلى 25 من 25")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "ابحث بالاسم أو البريد" }), {
      target: { value: "PLAYER7@" },
    });
    expect(screen.getByText("1 إلى 1 من 1")).toBeInTheDocument();
    expect(screen.getByText("لاعب 7")).toBeInTheDocument();
  });

  it("shows the coral banner with a retry when the list fails", () => {
    api.users = { isPending: false, isError: true, data: undefined, refetch: vi.fn() };
    render(<UserAdminScreen />);
    fireEvent.click(screen.getByRole("button", { name: "حاول مرة ثانية" }));
    expect(api.users.refetch).toHaveBeenCalledTimes(1);
  });

  it("adds Matches from the drawer with the reason as the ledger note", () => {
    api.users.data = [user(1)];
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
    api.users.data = [user(1)];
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

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const setActive = vi.fn();

vi.mock("@/features/auth", () => ({ useOptionalAuth: () => undefined }));
vi.mock("@/features/entitlements/admin/matches-admin.api", () => ({
  useLookupAccount: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useGrantMatches: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useCampaignSettings: () => ({
    isPending: false,
    isError: false,
    data: { open: true, salesOpen: false, weeklyFreeMatches: 3 },
  }),
  useSetWeeklyLimit: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useCreateGiftCode: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useSetGiftCodeActive: () => ({ mutate: setActive, isPending: false }),
  useGiftCodes: () => ({
    isPending: false,
    isError: false,
    data: [
      { code: "FEEDBACK", tokens: 2, maxRedemptions: 50, redemptionCount: 17, active: true },
      { code: "LAUNCH", tokens: 3, maxRedemptions: 20, redemptionCount: 20, active: true },
      { code: "OLD", tokens: 1, maxRedemptions: 10, redemptionCount: 2, active: false },
    ],
  }),
}));

import { MatchesAdminScreen } from "@/features/entitlements/admin/matches-admin-screen";

describe("matches admin screen", () => {
  it("shows gift codes with the agreed status tones, as before but in chips", () => {
    render(<MatchesAdminScreen />);
    const table = within(screen.getByTestId("admin-gift-codes")).getByRole("table");
    const rows = within(table).getAllByRole("row");

    expect(within(rows[1]).getByText("شغال")).toHaveAttribute("data-tone", "ready");
    expect(within(rows[1]).getAllByRole("cell")[2]).toHaveTextContent("17 من 50");
    expect(within(rows[2]).getByText("خلص")).toHaveAttribute("data-tone", "failed");
    expect(within(rows[3]).getByText("موقوف")).toHaveAttribute("data-tone", "neutral");

    fireEvent.click(within(rows[3]).getByRole("button", { name: "شغّل OLD" }));
    expect(setActive).toHaveBeenCalledWith({ code: "OLD", active: true });
  });

  it("states the campaign in Arabic chips", () => {
    render(<MatchesAdminScreen />);
    const card = screen.getByTestId("admin-weekly-limit");
    expect(within(card).getByText("شغالة")).toHaveAttribute("data-tone", "active");
    expect(within(card).getByText("مقفل")).toHaveAttribute("data-tone", "neutral");
    expect(within(card).getByLabelText("العدد لكل حساب")).toHaveValue(3);
  });
});

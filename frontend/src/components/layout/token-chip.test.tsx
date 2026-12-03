import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TokenChip } from "./token-chip";

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ isAdmin: false, isAuthenticated: true, user: { email: "p@example.com" } }),
}));
vi.mock("@/lib/api/client", () => ({
  default: {
    get: async (url: string) =>
      url === "/payments/packs"
        ? { data: { packs: [], selling: false, inviteOnly: true } }
        : { data: { balance: 0 } },
    post: async () => ({ data: {} }),
  },
}));

describe("TokenChip in the closed beta", () => {
  it("opens the panel with the code field, phones included", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TokenChip />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /زد مبارياتك/ }));
    expect(await screen.findByTestId("gift-code-form")).toBeInTheDocument();
  });
});

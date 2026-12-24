import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  trackEvent: vi.fn(),
}));
vi.mock("@/lib/api/client", () => ({
  default: { get: mocks.get, post: mocks.post },
}));
vi.mock("@/lib/analytics", () => ({ trackEvent: mocks.trackEvent }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    isAdmin: false,
    isAuthenticated: true,
    user: { id: "u1", email: "p@example.com" },
  }),
}));

import { GiftCodeForm } from "@/features/entitlements/components/gift-code-form";
import { LaunchAllowance } from "@/features/entitlements/components/launch-allowance";
import { BuyPanel } from "@/features/payments/components/buy-panel";

const QUOTE = {
  packId: "one",
  listPriceHalalas: 1200,
  discountHalalas: 0,
  totalHalalas: 1200,
};
const PACK = {
  id: "one",
  tokens: 1,
  label: "مباراة وحدة",
  priceHalalas: 1200,
  priceRiyals: 12,
};

/** Every place a player can type a gift code, and how they send it there. */
const FIELDS = [
  {
    name: "the home strip",
    page: <LaunchAllowance />,
    open: async () =>
      fireEvent.click(await screen.findByTestId("launch-allowance-code")),
    field: "الكود",
    send: "فعّل",
  },
  {
    name: "the gift code form",
    page: <GiftCodeForm />,
    field: "عندك كود؟",
    send: "فعّل",
  },
  {
    name: "the buy panel's one field while selling",
    page: <BuyPanel onClose={() => undefined} />,
    field: "كود خصم أو هدية",
    send: "تطبيق",
  },
];

const redeemAnswers = (answer: () => unknown) =>
  mocks.post.mockImplementation(async (url: string, body: { code?: string }) =>
    url === "/tokens/redeem"
      ? answer()
      : { data: body.code ? { ...QUOTE, refused: "unknown" } : QUOTE },
  );

describe.each(FIELDS)("counting a code redeemed in $name", (place) => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.get.mockImplementation(async (url: string) => ({
      data:
        url === "/tokens/me"
          ? {
              balance: 0,
              campaign: { open: true },
              weekly: { limit: 0, used: 0, remaining: 0 },
            }
          : { packs: [PACK], selling: true },
    }));
  });

  const redeem = async () => {
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        {place.page}
      </QueryClientProvider>,
    );
    await place.open?.();
    fireEvent.change(await screen.findByLabelText(place.field), {
      target: { value: "PRIZE" },
    });
    // The buy panel's button stays disabled while the first price loads.
    const send = screen.getByRole("button", { name: place.send });
    await waitFor(() => expect(send).toBeEnabled());
    fireEvent.click(send);
  };

  it("sends one event, with no code or account in it", async () => {
    redeemAnswers(() => ({ data: { tokens: 2, balance: 2 } }));
    await redeem();
    await screen.findByText(/انضافت مباراتين لرصيدك/);
    expect(mocks.trackEvent.mock.calls).toEqual([["gift_code_redeemed"]]);
  });

  it("sends nothing for a refused code", async () => {
    redeemAnswers(() => {
      throw Object.assign(new Error("409"), {
        isAxiosError: true,
        response: { status: 409, data: { message: "الكود خلص" } },
      });
    });
    await redeem();
    expect(await screen.findByRole("alert")).toHaveTextContent("الكود خلص");
    expect(mocks.trackEvent).not.toHaveBeenCalled();
  });
});

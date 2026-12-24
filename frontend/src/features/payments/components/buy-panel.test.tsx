import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BuyPanel } from "./buy-panel";

const get = vi.fn();
const post = vi.fn();
vi.mock("@/lib/api/client", () => ({
  default: {
    get: (...args: unknown[]) => get(...args),
    post: (...args: unknown[]) => post(...args),
  },
}));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ user: { email: "p@example.com" } }),
}));

const PACKS = [
  { id: "one", tokens: 1, label: "مباراة وحدة", priceHalalas: 1200, priceRiyals: 12 },
  { id: "three", tokens: 3, label: "3 مباريات", priceHalalas: 2500, priceRiyals: 25 },
  { id: "six", tokens: 6, label: "6 مباريات", priceHalalas: 4500, priceRiyals: 45 },
];

const quote = (code?: string, extra: Record<string, unknown> = {}) => ({
  packId: "six",
  listPriceHalalas: 4500,
  discountHalalas: 0,
  totalHalalas: 4500,
  ...(code ? { code } : {}),
  ...extra,
});

function renderPanel(catalogue: Record<string, unknown>) {
  get.mockResolvedValue({ data: { packs: PACKS, ...catalogue } });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <BuyPanel onClose={() => undefined} />
    </QueryClientProvider>,
  );
}

async function submitCode(code: string) {
  const field = await screen.findByLabelText("كود خصم أو هدية");
  fireEvent.change(field, { target: { value: code } });
  // The button stays disabled while the first price loads, and ignores a press.
  const apply = screen.getByRole("button", { name: "تطبيق" });
  await waitFor(() => expect(apply).toBeEnabled());
  fireEvent.click(apply);
}

const giftUnknown = Object.assign(new Error("404"), {
  isAxiosError: true,
  response: {
    status: 404,
    data: { code: "GIFT_CODE_UNKNOWN", message: "ما لقينا الكود." },
  },
});

describe("BuyPanel while selling: one field for every code", () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it("applies a discount code without touching the balance", async () => {
    post.mockImplementation(async (url: string, body: { code?: string }) => {
      if (url === "/payments/quote")
        return {
          data: body.code
            ? quote(body.code, { discountHalalas: 900, totalHalalas: 3600 })
            : quote(),
        };
      throw new Error(`unexpected ${url}`);
    });
    renderPanel({ selling: true });
    await submitCode("AKWAAN20");

    expect(await screen.findByText(/وفّرت/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalledWith("/tokens/redeem", expect.anything());
  });

  it("redeems a gift or campaign code typed into the same field", async () => {
    post.mockImplementation(async (url: string, body: { code?: string }) => {
      if (url === "/payments/quote")
        return { data: body.code ? quote(body.code, { refused: "unknown" }) : quote() };
      if (url === "/tokens/redeem") return { data: { tokens: 2, balance: 2 } };
      throw new Error(`unexpected ${url}`);
    });
    renderPanel({ selling: true });
    await submitCode("BETA2");

    expect(await screen.findByText(/انضافت .* لرصيدك/)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/tokens/redeem", { code: "BETA2" });
    expect(screen.queryByText(/ما لقينا الكود ذا/)).not.toBeInTheDocument();
  });

  it("says the code was not found when it is neither kind", async () => {
    post.mockImplementation(async (url: string, body: { code?: string }) => {
      if (url === "/payments/quote")
        return { data: body.code ? quote(body.code, { refused: "unknown" }) : quote() };
      if (url === "/tokens/redeem") throw giftUnknown;
      throw new Error(`unexpected ${url}`);
    });
    renderPanel({ selling: true });
    await submitCode("NOPE");

    expect(await screen.findByText(/ما لقينا الكود ذا/)).toBeInTheDocument();
  });

  it("does not add a second code field", async () => {
    post.mockResolvedValue({ data: quote() });
    renderPanel({ selling: true });
    await screen.findByLabelText("كود خصم أو هدية");
    expect(screen.queryByTestId("gift-code-form")).not.toBeInTheDocument();
  });
});

describe("BuyPanel while not selling", () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it("keeps the code field and the invitation copy in the beta", async () => {
    renderPanel({ selling: false, inviteOnly: true });
    expect(await screen.findByText(/التجربة الحالية بالدعوة/)).toBeInTheDocument();
    expect(screen.getByTestId("gift-code-form")).toBeInTheDocument();
  });

  it("says the week's number as the server has it", async () => {
    renderPanel({ selling: false, weeklyFreeMatches: 5 });
    expect(
      await screen.findByText(/5 مباريات كل\s+أسبوع لكل حساب/),
    ).toBeInTheDocument();
  });

  it("says nothing about a week when the weekly number is zero", async () => {
    renderPanel({ selling: false, weeklyFreeMatches: 0 });
    expect(
      await screen.findByText(/أول مباراة لكل حساب مجانية/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/أسبوع|أول شهر/)).not.toBeInTheDocument();
  });

  it("shows the agreed prices", async () => {
    renderPanel({ selling: false });
    await waitFor(() => expect(screen.getByText("12 ريال")).toBeInTheDocument());
    expect(screen.getByText("25 ريال")).toBeInTheDocument();
    expect(screen.getByText("45 ريال")).toBeInTheDocument();
  });
});

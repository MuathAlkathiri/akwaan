import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FaqPage, { metadata } from "@/app/faq/page";
import { shopCatalogueQueryKey } from "@/features/payments/api/shop";

const get = vi.fn();
vi.mock("@/lib/api/client", () => ({
  default: { get: (...args: unknown[]) => get(...args) },
}));

// Deliberately not the real prices: a figure typed into the page cannot pass.
const PACKS = [
  { id: "five", tokens: 5, label: "5 مباريات", priceHalalas: 7150, priceRiyals: 71.5 },
  { id: "one", tokens: 1, label: "مباراة وحدة", priceHalalas: 1700, priceRiyals: 17 },
];

function renderFaq() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const { container } = render(
    <QueryClientProvider client={client}>
      <FaqPage />
    </QueryClientProvider>,
  );
  return { client, container };
}

const structuredData = (container: HTMLElement) =>
  container.querySelector('script[type="application/ld+json"]')!.innerHTML;

const answer = () =>
  screen.getByText("كم تكلفة أكوان؟").closest("details")!.querySelector("p")!
    .textContent;

describe("FAQ prices", () => {
  beforeEach(() => {
    get.mockReset();
  });

  it("says the prices the server sends, smallest pack first", async () => {
    get.mockResolvedValue({ data: { packs: PACKS, selling: false } });
    renderFaq();
    await waitFor(() =>
      expect(answer()).toContain(
        "ولما ينفتح الشراء: مباراة وحدة بـ17 ريال، و5 مباريات بـ71.5 ريال، بدون اشتراك",
      ),
    );
    expect(get).toHaveBeenCalledWith("/payments/packs");
  });

  it("stops saying buying is yet to open once it is open", async () => {
    get.mockResolvedValue({ data: { packs: PACKS, selling: true } });
    renderFaq();
    await waitFor(() => expect(answer()).toContain("والأسعار: مباراة وحدة"));
    expect(answer()).not.toContain("ولما ينفتح الشراء");
  });

  it("points at the shop, with no figures, when the prices fail", async () => {
    get.mockImplementation(async () => {
      throw new Error("offline");
    });
    const { client } = renderFaq();
    await waitFor(() =>
      expect(client.getQueryState(shopCatalogueQueryKey)?.status).toBe("error"),
    );
    expect(answer()).toContain("أسعار الباقات كلها في صفحة «الأسعار»");
    expect(answer()).not.toMatch(/\d|ريال/);
  });

  it("keeps figures out of the metadata and the structured data", async () => {
    get.mockResolvedValue({ data: { packs: PACKS, selling: false } });
    const { container } = renderFaq();
    await waitFor(() => expect(answer()).toContain("17 ريال"));
    expect(structuredData(container)).not.toContain("ريال");
    expect(JSON.stringify(metadata)).not.toContain("ريال");
  });
});

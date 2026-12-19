import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hasCosmicBackground, isTrialPath, Layout } from "@/components/layout";

let pathname = "/try";
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  notFound: () => notFound(),
}));
vi.mock("@/components/layout/header", () => ({
  Header: () => <header>site header</header>,
}));
vi.mock("@/components/layout/footer", () => ({
  Footer: () => <footer>site footer</footer>,
}));
vi.mock("@/features/solo-trial/trial-page", () => ({
  TrialPage: ({ pack }: { pack: { id: string } }) => <p>trial {pack.id}</p>,
}));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});

describe("the /try routes", () => {
  it("knows its own paths only", () => {
    expect(isTrialPath("/try")).toBe(true);
    expect(isTrialPath("/try/games-1")).toBe(true);
    expect(isTrialPath("/tryout")).toBe(false);
  });

  it.each(["/try", "/try/games-1"])("%s stands alone on the screen", (path) => {
    pathname = path;
    render(<Layout>the trial</Layout>);
    expect(screen.getByText("the trial")).toBeVisible();
    expect(screen.queryByText("site header")).toBeNull();
    expect(screen.queryByText("site footer")).toBeNull();
    expect(hasCosmicBackground(path)).toBe(false);
  });

  it("opens a pack by its id and 404s on any other", async () => {
    const { default: Page } = await import("@/app/try/[packId]/page");
    render(await Page({ params: Promise.resolve({ packId: "games-1" }) }));
    expect(screen.getByText("trial games-1")).toBeVisible();
    await expect(
      Page({ params: Promise.resolve({ packId: "nope" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("gives a shared pack link the trial's own preview picture", async () => {
    const { generateMetadata } = await import("@/app/try/[packId]/page");
    const metadata = await generateMetadata({
      params: Promise.resolve({ packId: "games-1" }),
    });
    for (const preview of [metadata.openGraph, metadata.twitter])
      expect(preview?.images).toEqual([
        expect.objectContaining({ url: "/try/opengraph-image.png" }),
      ]);
  });

  it("is in the sitemap", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    expect(sitemap().map((entry) => entry.url)).toContain(
      "https://playakwaan.com/try",
    );
  });
});

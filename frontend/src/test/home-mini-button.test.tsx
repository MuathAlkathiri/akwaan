import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { miniOpenForFirstHtml } from "@/features/worlds/api/server-catalog";
import { WorldsHome } from "@/features/worlds/components/worlds-home";
import { createQueryClient } from "@/providers/query-client";

const mocks = vi.hoisted(() => ({ status: vi.fn() }));

vi.mock("@/features/mini-match/mini-match.api", () => ({
  getMiniMatchStatus: mocks.status,
}));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

/**
 * «العب ضد خويك» on the home page. Whether it stands there is settled in the
 * first HTML, so it never arrives late and moves the hero.
 */
const home = (miniOpen?: boolean) => (
  <QueryClientProvider client={createQueryClient()}>
    <WorldsHome firstWorlds={[]} miniOpen={miniOpen} />
  </QueryClientProvider>
);
const button = () => screen.queryByRole("link", { name: "العب ضد خويك" });

beforeEach(() => {
  mocks.status.mockReset();
  mocks.status.mockResolvedValue({ enabled: true, worldSlugs: [] });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("«العب ضد خويك» in the hero", () => {
  it("is in the first HTML when the mini game is open", () => {
    expect(renderToString(home(true))).toContain("العب ضد خويك");
    expect(renderToString(home(false))).not.toContain("العب ضد خويك");
  });

  it("goes to /mini, second to «العب الحين»", () => {
    render(home(true));
    expect(button()).toHaveAttribute("href", "/mini");
    expect(button()).not.toHaveAttribute("data-tone", "gold");
    expect(
      screen.getByTestId("hero-play-now").compareDocumentPosition(button()!),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("stays while the server is slow, and when it fails to answer", async () => {
    mocks.status.mockReturnValue(new Promise(() => undefined));
    const slow = render(home(true));
    expect(button()).toBeInTheDocument();
    slow.unmount();
    mocks.status.mockRejectedValue(new Error("down"));
    render(home(true));
    await waitFor(() => expect(mocks.status).toHaveBeenCalledTimes(2));
    expect(button()).toBeInTheDocument();
  });

  it("goes when the game was closed after the page was made", async () => {
    mocks.status.mockResolvedValue({ enabled: false, worldSlugs: [] });
    render(home(true));
    await waitFor(() => expect(button()).toBeNull());
  });

  it("never appears late", () => {
    render(home());
    expect(button()).toBeNull();
    expect(mocks.status).not.toHaveBeenCalled();
  });
});

describe("reading the mini game's switch on the server", () => {
  const answer = (body: unknown, status = 200) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(body), { status })),
    );

  it("is open only when the API says so", async () => {
    answer({ enabled: true, worldSlugs: ["test"] });
    expect(await miniOpenForFirstHtml()).toBe(true);
    answer({ enabled: false, worldSlugs: [] });
    expect(await miniOpenForFirstHtml()).toBe(false);
    answer({ enabled: true }, 503);
    expect(await miniOpenForFirstHtml()).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("refused")));
    expect(await miniOpenForFirstHtml()).toBe(false);
  });
});

import { QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { worldsForFirstHtml } from "@/features/worlds/api/server-catalog";
import { WorldsHome } from "@/features/worlds/components/worlds-home";
import type { PlayableWorld } from "@/features/worlds/types";
import { createQueryClient } from "@/providers/query-client";

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

/**
 * A search engine reads the HTML the server sends. It used to hold a loading
 * line where the Worlds are, so Google never learned one World's name.
 */
const world = (
  name: string,
  availability: PlayableWorld["availability"],
): PlayableWorld => ({
  id: name,
  name,
  slug: name,
  sortOrder: 0,
  scopeCount: 4,
  challengeConfigurationCount: 4,
  availability,
});
const WORLDS = [
  world("عالم الانمي", "available"),
  world("عالم الأكل", "available"),
  world("عالم السيارات", "upcoming"),
];

const html = (client = createQueryClient(), firstWorlds?: PlayableWorld[]) =>
  renderToString(
    <QueryClientProvider client={client}>
      <WorldsHome firstWorlds={firstWorlds} />
    </QueryClientProvider>,
  );

const answer = (body: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the home page's first HTML", () => {
  it("names the open Worlds", () => {
    const page = html(undefined, WORLDS);
    expect(page).toContain("عالم الانمي");
    expect(page).toContain("عالم الأكل");
    expect(page).not.toContain("نحمّل العوالم");
  });

  it("keeps the loading line when the server had no Worlds", () => {
    expect(html()).toContain("نحمّل العوالم");
  });

  it("does not repeat an earlier list from the server's shared cache", () => {
    // The server keeps one query client for all its renders.
    const client = createQueryClient();
    html(client, WORLDS.slice(0, 1));
    expect(html(client, WORLDS)).toContain("عالم الأكل");
  });
});

describe("reading the Worlds on the server", () => {
  it("gives what the API answers", async () => {
    answer({ statusCode: 200, data: WORLDS });
    expect(await worldsForFirstHtml()).toEqual(WORLDS);
  });

  it("gives nothing, and never throws, when the API fails", async () => {
    answer({ message: "down" }, 503);
    expect(await worldsForFirstHtml()).toBeUndefined();
    answer({ data: null });
    expect(await worldsForFirstHtml()).toBeUndefined();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("refused")));
    expect(await worldsForFirstHtml()).toBeUndefined();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** The share picture is drawn inside a tap: it must not wait on the network. */

const server = vi.hoisted(() => ({ loads: 0, broken: false }));
vi.mock("next/navigation", () => ({
  useSearchParams: () =>
    new URLSearchParams("screen=complete&surface=phone&variant=reveal&as=p-a1"),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
}));
vi.mock("react-dom/server", async (original) => {
  server.loads += 1;
  if (server.broken) throw new Error("the file did not arrive");
  return await original();
});

let drawn: string[] = [];
beforeEach(() => {
  vi.resetModules();
  drawn = [];
  server.loads = 0;
  server.broken = false;
  vi.stubGlobal(
    "Image",
    class {
      onload?: () => void;
      url = "";
      set src(value: string) {
        this.url = decodeURIComponent(value);
        queueMicrotask(() => this.onload?.());
      }
    },
  );
  const context = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => {
      if (key in target) return target[key];
      if (key === "measureText") return () => ({ width: 10 });
      if (key === "createRadialGradient") return () => ({ addColorStop() {} });
      if (key === "drawImage") {
        return (image: { url: string }) => drawn.push(image.url);
      }
      return () => undefined;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) =>
    done(new Blob(["x"])),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const result = {
  tie: false,
  headline: "المباراة لأسود الشمال!",
  teams: [
    { name: "أسود الشمال", score: 6, slot: "1" as const, isWinner: true },
    { name: "صقور الرياض", score: 5, slot: "2" as const, isWinner: false },
  ],
  worlds: [],
  siteLabel: "playakwaan.com",
};

describe("the share picture", () => {
  it("still shows both characters when their drawing code does not arrive", async () => {
    server.broken = true;
    const { MONSTER, ROBOT, renderMatchResultCardPng } = await import(
      "@/features/live-game-session/match/result-card-image"
    );
    expect(await renderMatchResultCardPng(result)).not.toBeNull();
    expect(drawn.some((url) => url.includes(ROBOT))).toBe(true);
    expect(drawn.some((url) => url.includes(MONSTER))).toBe(true);
  });

  it("is made ready while the phone waits, before any tap", async () => {
    const { HostScreensBench } = await import("@/app/dev/host-screens/bench");
    render(
      <QueryClientProvider client={new QueryClient()}>
        <HostScreensBench />
      </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(server.loads).toBe(1));
  });
});

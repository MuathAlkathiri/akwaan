import { readFileSync } from "node:fs";
import path from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import shell from "@/features/live-game-session/match/components/match-shell.module.css";

/**
 * Which page a Match screen stands on: the charcoal one, lit by its World, when
 * the screen inside is a converted one, and today's light page otherwise. The
 * choice is made by the shell's real stylesheet, on the real host screen.
 */
const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
  useParams: () => ({}),
}));
import { HostScreensBench } from "@/app/dev/host-screens/bench";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchShell } from "@/features/live-game-session/match/components/match-shell";

const realNow = Date.now;
let sheet: HTMLStyleElement;
beforeEach(() => {
  sheet = document.createElement("style");
  sheet.textContent = readFileSync(
    path.resolve(
      __dirname,
      "../features/live-game-session/match/components/match-shell.module.css",
    ),
    "utf8",
  )
    .replace(/:global\(([^()]*)\)/g, "$1")
    .replace(/\.(page|backdrop|region)\b/g, (_, name) => `.${shell[name]}`);
  document.head.append(sheet);
});
afterEach(() => {
  cleanup();
  sheet.remove();
  Date.now = realNow;
});

function open(query: string) {
  nav.query = query;
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <HostScreensBench />
    </QueryClientProvider>,
  );
}

function darkPage() {
  const page = screen.queryByTestId("look-page-backdrop");
  return page !== null && getComputedStyle(page).display !== "none";
}

const RYO = "mechanic=read-your-opponent";

describe("the page a Match screen stands on", () => {
  it.each([
    ...["count", "question", "confront", "reveal-call", "reveal", "after-right"].map(
      (variant) => `screen=challenge&${RYO}&variant=${variant}`,
    ),
    `screen=result&${RYO}`,
    `screen=result&${RYO}&variant=tie`,
    "screen=result&mechanic=bomb",
    "screen=challenge&mechanic=bomb",
    "screen=challenge&mechanic=closest",
    "screen=challenge&mechanic=first-note",
    "screen=challenge&mechanic=marhala",
    "screen=challenge&mechanic=laqatha",
    "screen=challenge&mechanic=moving-xo",
    "screen=challenge&mechanic=combo",
    "screen=challenge&mechanic=top-5",
  ])("is charcoal around a converted screen: %s", (query) => {
    open(query);
    expect(darkPage()).toBe(true);
    // The screen has no card of its own on it.
    const stage = screen
      .getByTestId("fit-stage")
      .querySelector("[data-look-stage]")!;
    expect(parseFloat(getComputedStyle(stage).borderRadius)).toBe(0);
    expect(getComputedStyle(stage).backgroundImage).toBe("none");
  });

  it.each([
    "screen=board",
    "screen=challenge&mechanic=rakkibha",
    "screen=waiting",
  ])("stays light around the others: %s", (query) => {
    open(query);
    expect(screen.getByTestId("fit-stage").querySelector("[data-look-stage]")).toBeNull();
    expect(darkPage()).toBe(false);
  });

  // The row under the two sides shows them (owner, 2026-12-25).
  it("names the Match's Worlds once in the waiting room, not in its header", () => {
    open("screen=waiting");
    const header = screen.getByTestId("match-header");
    expect(screen.getByTestId("room-scopes")).toHaveTextContent("كرة القدم");
    expect(header).not.toHaveTextContent("كرة القدم");
    expect(
      within(header).getByTestId("room-second-screen"),
    ).toBeInTheDocument();
  });

  it("lights the whole page in the World's colour", () => {
    open(`screen=challenge&${RYO}&variant=question`);
    const stage = screen
      .getByTestId("fit-stage")
      .querySelector<HTMLElement>("[data-look-stage]")!;
    expect(screen.getByTestId("look-page-backdrop")).toHaveAttribute(
      "data-glow",
      stage.style.getPropertyValue("--look-glow"),
    );
  });
});

/** The shell alone, around whatever stands in the gap between two phases. */
function gap(modeKey: string, preparing: "initial" | "recurring") {
  const snapshot = {
    sessionId: "s",
    status: "active",
    revision: 3,
    teams: [],
    participants: [],
    gameplay: { mode: { key: modeKey } },
    match: {
      revision: 2,
      stage: { key: "challenge" },
      availableActions: [],
      standings: [],
      scoring: { matchTotals: [] },
      unified: { board: { positions: [] } },
    },
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider
        value={{ snapshot, resync: vi.fn() } as never}
      >
        <MatchShell actor="controller">
          <p data-testid="challenge-preparing" data-preparing={preparing} />
        </MatchShell>
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );
}

describe("the gap between two phases never flashes the other page", () => {
  it.each(["initial", "recurring"] as const)(
    "«اقرأ خصمك» stays charcoal, %s wait",
    (preparing) => {
      gap("read-your-opponent", preparing);
      expect(darkPage()).toBe(true);
    },
  );

  it.each(["bomb", "closest"])(
    "%s stays charcoal between two questions",
    (key) => {
      gap(key, "recurring");
      expect(darkPage()).toBe(true);
    },
  );

  it("any challenge stays charcoal between its lobby and its count", () => {
    gap("rakkibha", "initial");
    expect(darkPage()).toBe(true);
  });

  it("a challenge played on the light page waits on it too", () => {
    gap("rakkibha", "recurring");
    expect(darkPage()).toBe(false);
  });
});

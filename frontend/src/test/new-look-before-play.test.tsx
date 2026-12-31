import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";
import { buildJoinInvite } from "@/lib/share";
import { PLAYER_CHARACTER_KEYS } from "@/features/live-game-session/components/player-characters";
import { JoinWait } from "@/features/live-game-session/match/components/lobby-phone";
import { MatchHostScreen } from "@/features/live-game-session/match/components/match-host-screen";
import { MatchShell } from "@/features/live-game-session/match/components/match-shell";
import { UnifiedBoard } from "@/features/live-game-session/match/components/unified-board";
import { LAPTOP_BOARD_QUERY } from "@/features/live-game-session/match/components/use-laptop-board";
import type { UnifiedBoardPosition } from "@/features/live-game-session/match/types";
import {
  PHONE_NAME_PX,
  phoneOrbit,
  topOffset,
} from "@/features/worlds/components/scope-orbit";

/** The room before the match and the board, in the new look (Task 4). */

const api = vi.hoisted(() => ({
  getJoinAccess: vi.fn(),
  createJoinAccess: vi.fn(),
}));
vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({
    data: [
      { id: "world-0", slug: "music", name: "عالم الأغاني" },
      { id: "world-1", slug: "animals", name: "عالم الحيوانات" },
      { id: "world-2", slug: "music", name: "عالم الأغاني" },
    ],
  }),
}));

const NAMES = ["ريم", "سعد", "نورة", "فهد", "لولوة بنت عبدالعزيز الطويلة", "خالد"];
const person = (teamId: string, name: string, index: number) => ({
  id: `${teamId}-${index}`,
  displayName: name,
  teamId,
  avatarKey: "robot",
  role: "team-player",
  ready: false,
  connected: true,
  presence: "connected",
});

function wrap(node: React.ReactNode, snapshot: unknown, error?: unknown) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LiveSessionContext.Provider
        value={{ snapshot, error, connection: "connected", command: vi.fn() } as never}
      >
        {node}
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
}

const room = (first: number, second: number) => ({
  sessionId: "s1",
  revision: 1,
  status: "waiting",
  availableActions: ["begin"],
  teams: [
    { id: "team-a", name: "الفريق الأول", active: true },
    { id: "team-b", name: "الفريق الثاني", active: true },
  ],
  participants: [
    ...NAMES.slice(0, first).map((name, i) => person("team-a", name, i)),
    ...NAMES.slice(0, second).map((name, i) => person("team-b", name, i)),
  ],
});

const SLOTS = ["slot_1", "slot_2", "slot_3", "slot_4"] as const;
const scored = (a: number, b: number): Partial<UnifiedBoardPosition> => ({
  status: "completed",
  scoreSummary: [
    { teamId: "team-a", signedTotal: a, displayTotal: a },
    { teamId: "team-b", signedTotal: b, displayTotal: b },
  ],
});
function board(overrides: Record<string, Partial<UnifiedBoardPosition>> = {}) {
  const positions = [0, 1, 2].flatMap((occurrenceIndex) =>
    SLOTS.map((slotKey) => ({
      positionKey: `${occurrenceIndex}#${slotKey}`,
      occurrenceIndex,
      worldId: `world-${occurrenceIndex}`,
      slotKey,
      challengeKey: "bomb",
      challengeName: "القنبلة",
      launchability: "launchable",
      status: "available",
      ...overrides[`${occurrenceIndex}#${slotKey}`],
    })),
  );
  const teams = [
    { teamId: "team-a", name: "ألفا", signedTotal: 0, displayTotal: 0 },
    { teamId: "team-b", name: "بيتا", signedTotal: 0, displayTotal: 0 },
  ];
  return {
    ...room(1, 1),
    status: "active",
    match: {
      id: "m1",
      revision: 1,
      stage: { key: "board" },
      availableActions: ["match:launch-challenge", "match:switch-turn"],
      standings: teams,
      scoring: { matchTotals: teams },
      unified: {
        selectingTeamId: "team-a",
        occurrences: [0, 1, 2].map((occurrenceIndex) => ({
          occurrenceIndex,
          worldId: `world-${occurrenceIndex}`,
          worldName: `عالم ${occurrenceIndex}`,
          selectedScopes: [],
        })),
        board: { positions, totalPositionCount: 12, completedPositionCount: 0 },
      },
    },
  };
}

const JOIN = {
  joinCode: "YQ6WBTN",
  enabled: true,
  assignmentPolicy: "explicit",
  createdAt: "2026-01-01T00:00:00.000Z",
  expiresAt: "2099-01-01T02:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  api.getJoinAccess.mockResolvedValue(JOIN);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const screenIs = (laptop: boolean) =>
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    matches: laptop && media === LAPTOP_BOARD_QUERY,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));

describe("seats grow with the team", () => {
  it.each([
    [1, 6],
    [3, 1],
    [6, 3],
  ])("%i against %i: everyone by name, and no seat for anyone else", (a, b) => {
    render(wrap(<WaitingRoom />, room(a, b)));
    for (const [team, count] of [
      ["team-a", a],
      ["team-b", b],
    ] as const) {
      const side = screen.getByTestId(`waiting-room-side-${team}`);
      const seats = within(side).getAllByTestId("waiting-room-player");
      expect(seats).toHaveLength(count);
      seats.forEach((seat, index) =>
        expect(seat).toHaveTextContent(NAMES[index]!),
      );
      // Nothing in the list but the players: no box that hints at a number.
      expect(within(side).getAllByRole("listitem", { hidden: true })).toHaveLength(
        count,
      );
      expect(side).not.toHaveTextContent(/مكان فاضي|فاضي/);
    }
  });

  it("gives each team its own QR, and the room one written code", async () => {
    const snapshot = room(1, 6);
    render(wrap(<WaitingRoom />, snapshot));
    await waitFor(() =>
      expect(screen.getByTestId("waiting-room-code")).toHaveTextContent(
        "YQ6WBTN",
      ),
    );
    expect(screen.getAllByTestId("waiting-room-code")).toHaveLength(1);
    for (const team of snapshot.teams) {
      const side = screen.getByTestId(`waiting-room-side-${team.id}`);
      // A full side keeps its code too: its players may scan again.
      const qr = within(side).getByTestId("waiting-room-team-qr");
      expect(qr).toHaveAttribute(
        "data-join-url",
        buildJoinInvite("YQ6WBTN", team.id).url,
      );
      expect(
        within(qr).getByRole("button", { name: `كبّر رمز ${team.name}` }),
      ).toBeInTheDocument();
    }
    // The host's phone keeps the link that asks for a team.
    expect(screen.getByTestId("waiting-room-qr")).toHaveAttribute(
      "data-join-url",
      buildJoinInvite("YQ6WBTN").url,
    );
  });
});

describe("a colour on the board means finished", () => {
  const finish = (key: string) =>
    screen
      .getByTestId(`unified-position-${key}`)
      .querySelector<HTMLElement>("[data-testid=position-disc]")!;

  it.each([
    ["laptop", true],
    ["television", false],
  ])("on the %s", (_name, laptop) => {
    screenIs(laptop);
    render(
      wrap(
        <UnifiedBoard actor="controller" />,
        board({
          "0#slot_1": scored(0, 2),
          "0#slot_2": scored(3, 1),
          "0#slot_3": scored(1, 1),
          "1#slot_1": { contentSpent: true },
          "1#slot_2": { status: "unavailable", unavailableReason: "content_short" },
          "1#slot_3": { pausedAt: "2026-01-01", status: "in_progress" } as never,
        }),
      ),
    );
    expect(finish("0#slot_1").className).toContain("bg-team-2-base");
    expect(finish("0#slot_1").className).not.toContain("team-1-base");
    expect(finish("0#slot_2").className).toContain("bg-team-1-base");
    // A draw belongs to both.
    expect(finish("0#slot_3").className).toContain("--team-1-base");
    expect(finish("0#slot_3").className).toContain("--team-2-base");
    for (const key of ["0#slot_4", "1#slot_1", "1#slot_2", "1#slot_3"]) {
      expect(finish(key).className, key).not.toMatch(/team-[12]/);
      expect(finish(key).className, key).not.toMatch(/bg-\[[^\]]*gold/);
      // The tick is the mark of a finished one, too.
      expect(finish(key).querySelector(".lucide-check"), key).toBeNull();
    }
    expect(finish("0#slot_1").querySelector(".lucide-check")).not.toBeNull();
  });

  it("lights the page with one World, never a panel each", () => {
    screenIs(false);
    render(
      wrap(
        <MatchShell actor="controller">
          <UnifiedBoard actor="controller" />
        </MatchShell>,
        board(),
      ),
    );
    expect(screen.queryByTestId("board-world-panels")).toBeNull();
    const lit = screen
      .getAllByTestId("board-glow")
      .filter((glow) => glow.dataset.lit === "true");
    expect(lit).toHaveLength(1);
    expect(lit[0]).toHaveAttribute("data-glow", "#14496B");
  });

  it("keeps a small QR for whoever comes late, and only for the host", async () => {
    screenIs(false);
    const { unmount } = render(
      wrap(<MatchShell actor="controller">{null}</MatchShell>, board()),
    );
    expect(await screen.findByTestId("board-late-join")).toBeInTheDocument();
    expect(api.createJoinAccess).not.toHaveBeenCalled();
    unmount();
    api.getJoinAccess.mockClear();
    render(
      wrap(<MatchShell actor="shared-screen">{null}</MatchShell>, board()),
    );
    expect(screen.queryByTestId("board-late-join")).toBeNull();
    expect(api.getJoinAccess).not.toHaveBeenCalled();
  });
});

describe("the charcoal page", () => {
  it.each([
    ["the room", room(1, 1)],
    ["the board", board()],
  ])("is under %s, header included", (_name, snapshot) => {
    screenIs(false);
    render(wrap(<MatchShell actor="controller">{null}</MatchShell>, snapshot));
    expect(screen.getByTestId("match-shell")).toHaveAttribute("data-look-page");
    expect(screen.getByTestId("match-header").className).toContain(
      "bg-transparent",
    );
  });
});

describe("the Scopes on a phone", () => {
  const boxes = (count: number, width: number, height?: number) => {
    const orbit = phoneOrbit(count, width, height);
    const shown = Math.min(count, count > 12 ? 8 : 12);
    // A turning window rests half a step off, like the big ring.
    const rest = count > 12 ? 0.5 : 0;
    return {
      orbit,
      points: Array.from({ length: shown }, (_, i) =>
        orbit.place(((i + rest) * 360) / shown),
      ),
    };
  };

  it("names stay readable at 360px, with 4 to 12 Scopes and past them", () => {
    for (const count of [4, 5, 6, 7, 8, 9, 10, 11, 12, 20]) {
      // The setup page's column, then the home's layer with a short box.
      for (const [width, height] of [
        [328, undefined],
        [336, 330],
        [336, 520],
      ] as const) {
        const { orbit } = boxes(count, width, height);
        expect(orbit.scale * PHONE_NAME_PX, `${count} in ${height}`).toBeGreaterThanOrEqual(13);
        expect(orbit.width * orbit.scale).toBeLessThanOrEqual(width + 0.5);
        if (height) expect(orbit.height * orbit.scale).toBeLessThanOrEqual(height + 0.5);
      }
    }
  });

  it("no capsule touches another, nor the World, nor leaves the screen", () => {
    for (const count of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20]) {
      for (const [width, height] of [
        [328, undefined],
        [336, 330],
        [366, 520],
        [812, 180],
      ] as const) {
        const { orbit, points } = boxes(count, width, height);
        const { capsuleWidth: w, capsuleHeight: h, disc } = orbit;
        const at = `${count} at ${width}×${height}`;
        points.forEach((a, i) => {
          expect(Math.abs(a.x) + w / 2, at).toBeLessThanOrEqual(orbit.width / 2);
          expect(Math.abs(a.y) + h / 2, at).toBeLessThanOrEqual(orbit.height / 2);
          const nx = Math.max(Math.abs(a.x) - w / 2, 0);
          const ny = Math.max(Math.abs(a.y) - h / 2, 0);
          expect(Math.hypot(nx, ny), at).toBeGreaterThan(disc / 2);
          for (const b of points.slice(i + 1)) {
            expect(
              Math.max(Math.abs(a.x - b.x) - w, Math.abs(a.y - b.y) - h),
              at,
            ).toBeGreaterThanOrEqual(4);
          }
        });
      }
    }
  });
});

describe("before the room is known", () => {
  it.each([
    ["while it loads", undefined],
    ["when it cannot be opened", { code: "SESSION_NOT_FOUND", message: "x" }],
  ])("the host's page is charcoal %s", (_, error) => {
    render(wrap(<MatchHostScreen />, undefined, error));
    expect(screen.getByTestId("match-shell")).toHaveAttribute("data-look-page");
    expect(screen.getByTestId("match-header").className).toContain(
      "bg-transparent",
    );
  });
});

describe("small and narrow screens", () => {
  const css = (path: string) =>
    readFileSync(
      resolve(process.cwd(), "src/features/live-game-session", path),
      "utf8",
    );

  it("a turning phone orbit comes to rest in its places after a focus", () => {
    for (const count of [13, 16, 20])
      for (let index = 0; index < count; index += 1) {
        // `+ 0`: a rest at -0 is a rest at 0.
        expect((topOffset(index, count, 90, true) % 45) + 0).toBe(0);
        expect(Math.abs(topOffset(index, count, 90, false) % 45)).toBe(22.5);
      }
  });

  it("lets a very short sideways phone reach every button", () => {
    for (const path of [
      "match/components/next-pick-phone.module.css",
      "components/join-screens.module.css",
    ])
      expect(css(path), path).toMatch(/max-height: 500px[\s\S]*overflow-y: auto/);
  });

  it("keeps the dark page where the browser has no :has()", () => {
    const rules = css("match/components/match-shell.module.css")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("}");
    for (const rule of rules) {
      const selector = rule.split("{").at(-2) ?? "";
      if (selector.includes(":has(")) {
        expect(selector).not.toContain("[data-look-page]");
      }
    }
  });

  it("gives the name being typed the whole line", () => {
    render(wrap(<WaitingRoom />, room(3, 2)));
    fireEvent.click(screen.getByTestId("team-name-edit-team-a"));
    expect(screen.getByTestId("team-name-input-team-a")).toBeInTheDocument();
    const side = screen.getByTestId("waiting-room-side-team-a");
    expect(within(side).queryByTestId("waiting-room-count")).toBeNull();
  });

  it("opens an edge player's options towards the middle on a phone", () => {
    render(wrap(<WaitingRoom />, room(3, 0)));
    const menu = (name: string) => {
      fireEvent.click(screen.getByRole("button", { name: `خيارات ${name}` }));
      return screen.getByTestId("waiting-room-player-options").className;
    };
    expect(menu(NAMES[0])).toContain("max-md:right-0");
    expect(menu(NAMES[1])).not.toMatch(/max-md:(left|right)-0/);
    expect(menu(NAMES[2])).toContain("max-md:left-0");
  });

  it("takes the board's QR away once its code has run out", async () => {
    screenIs(false);
    api.getJoinAccess.mockResolvedValueOnce({
      ...JOIN,
      expiresAt: "2020-01-01T00:00:00.000Z",
    });
    render(wrap(<MatchShell actor="controller">{null}</MatchShell>, board()));
    await waitFor(() => expect(api.getJoinAccess).toHaveBeenCalled());
    await act(async () => {});
    const corner = screen.getByTestId("board-late-join");
    expect(within(corner).queryByTestId("qr-enlarge-trigger")).toBeNull();
    // Whoever is far away is still let in from here.
    expect(within(corner).getByTestId("far-friend")).toBeInTheDocument();
  });
});

describe("after the review", () => {
  it("sits the captain's crown on the head of every character", () => {
    const heights = new Set<string>();
    for (const key of PLAYER_CHARACTER_KEYS) {
      const snapshot = room(1, 1);
      snapshot.participants[0].avatarKey = key;
      (snapshot.teams[0] as { captainParticipantId?: string }).captainParticipantId =
        snapshot.participants[0].id;
      const { unmount } = render(wrap(<WaitingRoom />, snapshot));
      const crown = screen.getByTestId("waiting-room-captain-badge");
      const body = document.querySelector(`[data-character="${key}"]`);
      // The same drawing board as the character's, so it follows every size.
      expect(crown.getAttribute("viewBox")).toBe(body?.getAttribute("viewBox"));
      expect(crown.dataset.perch, key).toBeTruthy();
      heights.add(crown.dataset.perch ?? "");
      unmount();
    }
    expect(heights.size).toBeGreaterThan(6);
  });

  it("makes the start gold as soon as the host can start", () => {
    const start = () => screen.getByRole("button", { name: "ابدأ المباراة" });
    const { unmount } = render(wrap(<WaitingRoom />, room(1, 1)));
    expect(start()).toBeEnabled();
    expect(start().className).toContain("--look-gold");
    unmount();
    render(
      wrap(<WaitingRoom />, { ...room(1, 1), availableActions: [] }),
    );
    expect(start()).toBeDisabled();
    expect(start().className).not.toContain("bg-[var(--look-gold)]");
  });

  it("waits for the match on a dark phone, lit by the player's team", () => {
    const snapshot = { ...room(2, 1), match: undefined };
    render(wrap(<JoinWait participantId="team-b-0" />, snapshot));
    const page = screen.getByTestId("join-wait").closest("[data-look-stage]");
    expect(page).not.toBeNull();
    expect((page as HTMLElement).style.getPropertyValue("--look-glow")).toContain(
      "--team-2",
    );
  });

  it.each(["first-note", "marhala", "laqatha"])(
    "keeps the page dark from the board into %s",
    (key) => {
      const snapshot = board() as unknown as Record<string, unknown> & {
        match: Record<string, unknown>;
      };
      render(
        wrap(<MatchShell actor="controller">{null}</MatchShell>, {
          ...snapshot,
          match: { ...snapshot.match, stage: { key: "challenge" } },
          gameplay: { mode: { key } },
        }),
      );
      expect(screen.getByTestId("match-shell")).toHaveAttribute(
        "data-look-page",
      );
    },
  );
});

describe("the one dark ground", () => {
  const read = (file: string) =>
    readFileSync(resolve(process.cwd(), "src/features", file), "utf8");
  const SETUP = "match-setup/components";
  const MATCH = "live-game-session/match/components";

  it("paints nothing darker around the setup, the room and the board", () => {
    expect(read(`${SETUP}/match-setup.module.css`)).toContain(
      "100vmax var(--look-ground)",
    );
    const shell = read(`${MATCH}/match-shell.module.css`);
    expect(shell).not.toContain("--look-page");
    expect(shell.match(/background: var\(--look-ground\)/g)).toHaveLength(2);
  });

  // `--look-surface-2` is the ground's own colour: a card in it cannot be seen.
  it.each([
    `${SETUP}/occurrence-world-step.tsx`,
    `${SETUP}/setup-section.tsx`,
    `${MATCH}/scope-accordion.tsx`,
    `${MATCH}/next-pick-phone.tsx`,
  ])("lifts the cards of %s off it", (file) => {
    expect(read(file)).not.toContain("--look-surface-2");
  });
});

describe("the list of converted screens", () => {
  it("names every screen this wave owns", () => {
    const list = JSON.parse(
      readFileSync(
        resolve(process.cwd(), "src/test/look-converted/before-play.json"),
        "utf8",
      ),
    ) as string[];
    for (const file of [
      "waiting-room.tsx",
      "join-screens.tsx",
      "unified-board.tsx",
      "world-orbit.tsx",
      "laptop-orbit.tsx",
      "next-pick-phone.tsx",
      "scope-orbit.tsx",
      "match-shell.tsx",
      "occurrence-scopes-step.tsx",
    ]) {
      expect(list.some((path) => path.endsWith(`/${file}`)), file).toBe(true);
    }
  });
});

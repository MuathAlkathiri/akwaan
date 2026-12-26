import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The end of the Match is heard: on the room's screens, through the router
 * that really draws it, and never on a phone. The sounds are read where they
 * leave the hook, so a screen on the wrong surface fails here.
 */

const nav = vi.hoisted(() => ({ play: vi.fn(), locked: false }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useParams: () => ({}),
}));
vi.mock(
  "@/features/live-game-session/match/components/countdown-sound",
  async (original) => ({
    ...(await original<object>()),
    useCountdownSoundEnabled: () => true,
    useAudioLocked: () => nav.locked,
  }),
);
import { matchEndBench } from "@/app/dev/host-screens/fixtures/match-end";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { PlaySound } from "@/features/live-game-session/match/components/stage/play-sound";
import { MatchStageRouter } from "@/features/live-game-session/match/match-stage-router";
import {
  resultTimeline,
  titlesTimeline,
} from "@/features/live-game-session/match/match-end";
import type { MatchActor } from "@/features/live-game-session/match/types";

const T = resultTimeline(3);
const ENTERED = Date.parse("2026-12-25T18:00:00.000Z");
const TEAMS = [
  { id: "team-a", name: "أسود الشمال", active: true },
  { id: "team-b", name: "صقور الرياض", active: true },
];

function snapshot(winner: "team-a" | null, titles: unknown = null) {
  const standings = TEAMS.map((team) => ({
    teamId: team.id,
    name: team.name,
    displayTotal: winner === team.id ? 6 : 5,
    signedTotal: winner === team.id ? 6 : 5,
  }));
  return {
    sessionId: "s-end",
    status: "completed",
    revision: 3,
    serverTimestamp: new Date(ENTERED).toISOString(),
    teams: TEAMS,
    participants: [
      { id: "p-a1", displayName: "نورة", teamId: "team-a", role: "player" },
    ],
    availableActions: [],
    match: {
      revision: 9,
      stage: {
        key: "match_complete",
        enteredAt: new Date(ENTERED).toISOString(),
      },
      availableActions: [],
      result: { winnerTeamId: winner, tie: winner === null },
      standings,
      scoring: { matchTotals: standings },
      titles,
      unified: {
        occurrences: [0, 1, 2].map((occurrenceIndex) => ({
          occurrenceIndex,
          worldId: `w-${occurrenceIndex}`,
          worldName: `عالم ${occurrenceIndex}`,
          selectedScopeIds: [],
          selectedScopes: [],
        })),
        board: {
          totalPositionCount: 12,
          completedPositionCount: 12,
          positions: [],
        },
      },
    },
  };
}

function open(actor: MatchActor, snap: ReturnType<typeof snapshot>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false } },
  });
  const tree = (elapsed: number) => (
    <QueryClientProvider client={client}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot: snap,
            snapshotReceivedAtMs: ENTERED,
            connection: "connected",
          } as never
        }
      >
        <LiveSessionClockContext.Provider value={ENTERED + elapsed}>
          <MatchStageRouter
            actor={actor}
            {...(actor === "participant" ? { participantId: "p-a1" } : {})}
          />
        </LiveSessionClockContext.Provider>
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
  const view = render(tree(0));
  // The clock ticks four times a second, as it does in a real Match.
  return {
    until: (ms: number) => {
      for (let at = 250; at <= ms; at += 250) view.rerender(tree(at));
    },
    jump: (ms: number) => view.rerender(tree(ms)),
  };
}
const heard = () => nav.play.mock.calls.map(([name]) => name as string);

beforeEach(() => {
  window.sessionStorage.clear();
  nav.locked = false;
  nav.play.mockReset().mockReturnValue(true);
  vi.spyOn(PlaySound, "on").mockReturnValue(true);
  vi.spyOn(PlaySound, "play").mockImplementation(nav.play);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the end of the Match on the room's screens", () => {
  it.each(["controller", "shared-screen"] as const)(
    "sounds the Worlds, the drums, the fanfare and the crowd on %s",
    (actor) => {
      open(actor, snapshot("team-a")).until(T.doneAt + 1000);
      expect(heard()).toEqual([
        "bid",
        "bid",
        "bid",
        "roll",
        "fanfare",
        "cheer",
      ]);
    },
  );

  it("sounds each title and the best player's fanfare after them", () => {
    const titles = matchEndBench("titles", "صقور الرياض").titles!;
    const beats = titlesTimeline(titles.awarded.length);
    open("controller", snapshot("team-a", titles)).until(
      T.titlesAt + beats.mvpAt + 1000,
    );
    const names = heard();
    expect(names.filter((name) => name === "title")).toHaveLength(
      titles.awarded.length,
    );
    expect(names.filter((name) => name === "fanfare")).toHaveLength(2);
    expect(names.slice(-2)).toEqual(["fanfare", "clap"]);
  });

  it("ends a draw lightly: no fanfare, no crowd", () => {
    open("controller", snapshot(null)).until(T.doneAt + 1000);
    expect(heard()).toEqual(["bid", "bid", "bid", "roll", "draw", "clap"]);
  });

  it("replays nothing to a screen that came back after it", () => {
    open("controller", snapshot("team-a")).jump(T.doneAt + 5000);
    expect(heard()).toEqual([]);
  });

  it("asks for a tap when a reload locked the sound, and not otherwise", () => {
    nav.locked = true;
    open("controller", snapshot("team-a"));
    expect(screen.getByTestId("reveal-audio-locked")).toBeInTheDocument();
    cleanup();
    nav.locked = false;
    open("controller", snapshot("team-a"));
    expect(screen.queryByTestId("reveal-audio-locked")).toBeNull();
  });
});

describe("the end of the Match on a phone", () => {
  it("makes no sound at all", () => {
    nav.locked = true;
    open("participant", snapshot("team-a")).until(T.doneAt + 1000);
    expect(heard()).toEqual([]);
    expect(screen.queryByTestId("reveal-audio-locked")).toBeNull();
  });
});

describe("the lobby on the room's screen", () => {
  it("pops for a player who walks in", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const room = (count: number) => ({
      ...snapshot(null),
      status: "waiting",
      participants: ["p-1", "p-2"].slice(0, count).map((id) => ({
        id,
        displayName: id,
        teamId: "team-a",
        role: "player",
        connected: true,
      })),
    });
    const tree = (count: number) => (
      <QueryClientProvider client={client}>
        <LiveSessionContext.Provider
          value={{ snapshot: room(count), connection: "connected" } as never}
        >
          <MatchStageRouter actor="controller" />
        </LiveSessionContext.Provider>
      </QueryClientProvider>
    );
    const view = render(tree(1));
    expect(heard()).toEqual([]);
    view.rerender(tree(2));
    expect(heard()).toEqual(["pop"]);
  });
});

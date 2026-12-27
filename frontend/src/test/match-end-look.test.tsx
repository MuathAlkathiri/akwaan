import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The end of the Match in the new look, on the real host screen and the real
 * phone screen, at any moment of the server's clock.
 */
const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
  useParams: () => ({}),
}));
import { matchEndBench } from "@/app/dev/host-screens/fixtures/match-end";
import { HostScreensBench } from "@/app/dev/host-screens/bench";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchEndPhone } from "@/features/live-game-session/match/components/match-end-phone";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { UnifiedMatchComplete } from "@/features/live-game-session/match/components/unified-match-complete";
import { resultTimeline, titlesTimeline } from "@/features/live-game-session/match/match-end";
import type { MatchTitles } from "@/features/live-game-session/match/types";
import { textRuns } from "@/features/live-game-session/match/result-card-image";

/** Every fixture has three Worlds. */
const T = resultTimeline(3);
const ENTERED = Date.parse("2026-12-25T18:00:00.000Z");

function snapshot({
  winner = "team-a",
  totals = [6, 5],
  titles = matchEndBench("titles", "صقور الرياض").titles,
}: {
  winner?: "team-a" | "team-b" | null;
  totals?: [number, number];
  titles?: MatchTitles | null;
} = {}) {
  const taken = matchEndBench(winner ? "win" : "tie", "").winners;
  const standings = [
    { teamId: "team-a", name: "أسود الشمال", displayTotal: totals[0], signedTotal: totals[0] },
    { teamId: "team-b", name: "صقور الرياض", displayTotal: totals[1], signedTotal: totals[1] },
  ];
  return {
    sessionId: "s-end",
    status: "completed",
    revision: 3,
    serverTimestamp: new Date(ENTERED).toISOString(),
    teams: standings.map((team) => ({ id: team.teamId, name: team.name, active: true })),
    participants: [],
    match: {
      revision: 9,
      stage: { key: "match_complete", enteredAt: new Date(ENTERED).toISOString() },
      availableActions: [],
      result: { winnerTeamId: winner, tie: winner === null },
      standings,
      scoring: { matchTotals: standings },
      titles,
      unified: {
        occurrences: [0, 1, 2].map((occurrenceIndex) => ({
          occurrenceIndex,
          worldId: `w-${occurrenceIndex}`,
          worldName: ["كرة القدم", "الأنمي", "الأفلام"][occurrenceIndex],
        })),
        board: {
          totalPositionCount: 12,
          completedPositionCount: 12,
          positions: taken.map((team, index) => ({
            positionKey: `p-${index}`,
            occurrenceIndex: Math.floor(index / 4),
            challengeName: "القنبلة",
            status: "completed",
            scoreSummary: [
              { teamId: "team-a", displayTotal: team === "team-b" ? 0 : 1, signedTotal: team === "team-b" ? 0 : 1 },
              { teamId: "team-b", displayTotal: team === "team-a" ? 0 : 1, signedTotal: team === "team-a" ? 0 : 1 },
            ],
          })),
        },
      },
    },
  };
}

type Snap = ReturnType<typeof snapshot>;
function at(ms: number, what: React.ReactNode, snap: Snap = snapshot()) {
  const tree = (elapsed: number) => (
    <QueryClientProvider client={client}>
      <LiveSessionContext.Provider
        value={{ snapshot: snap, snapshotReceivedAtMs: ENTERED } as never}
      >
        <LiveSessionClockContext.Provider value={ENTERED + elapsed}>
          {what}
        </LiveSessionClockContext.Provider>
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false } },
  });
  const view = render(tree(ms));
  return { ...view, go: (elapsed: number) => view.rerender(tree(elapsed)) };
}
const tv = <UnifiedMatchComplete actor="controller" />;
const phone = (participantId: string, teamId = "team-a") => (
  <MatchEndPhone participantId={participantId} teamId={teamId} />
);
function openBench(query: string) {
  nav.query = query;
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <HostScreensBench />
    </QueryClientProvider>,
  );
}

beforeEach(() => window.sessionStorage.clear());
afterEach(cleanup);

describe("nobody learns the winner early", () => {
  const phones = ["p-a1", "p-b1"] as const;

  it.each([0, T.worldAt(2), T.rollAt, T.crownAt - 1])(
    "says nothing on the phones at %i ms, either side the same",
    (ms) => {
      const pages = phones.map((id) => {
        const { container } = at(ms, phone(id, id === "p-a1" ? "team-a" : "team-b"));
        const page = screen.getByTestId("participant-waiting");
        expect(page).not.toHaveAttribute("data-match-outcome");
        expect(screen.queryByTestId("match-end-totals")).toBeNull();
        expect(screen.queryByTestId("match-end-crown")).toBeNull();
        expect(screen.queryByTestId("match-share")).toBeNull();
        expect(container.textContent).not.toMatch(/\d|كفو|راحت|تعادل/);
        const poses = [...container.querySelectorAll("[data-pose]")].map((el) =>
          el.getAttribute("data-pose"),
        );
        const text = container.textContent;
        cleanup();
        return { poses, text };
      });
      expect(pages[0]).toEqual(pages[1]);
    },
  );

  it.each(["reveal", "roll"])(
    "leaves the numbers out of the big screen's score bar: %s",
    (variant) => {
      openBench(`screen=complete&variant=${variant}`);
      const bar = screen.getByTestId("match-score-hud");
      expect(bar).toHaveTextContent("أسود الشمال");
      expect(bar.outerHTML.replace(/class="[^"]*"/g, "")).not.toMatch(/>\s*\d+\s*</);
    },
  );

  it("puts the score back in the bar at the crown", () => {
    openBench("screen=complete&variant=win");
    expect(screen.getByTestId("match-score-hud")).toHaveTextContent(/6.*5/);
  });

  it.each([0, T.worldAt(1), T.rollAt, T.crownAt - 1])(
    "names no winner anywhere on the big screen at %i ms",
    (ms) => {
      // The points were adjusted by hand: the Worlds alone would say 6 : 5.
      const { container } = at(ms, tv, snapshot({ totals: [19, 17] }));
      expect(document.body.innerHTML).not.toMatch(/المباراة لأسود|تعادل/);
      expect(document.body.innerHTML).not.toMatch(/data-winner="true"/);
      expect(screen.queryByTestId("match-end-crown")).toBeNull();
      expect(screen.queryByTestId("match-end-confetti")).toBeNull();
      for (const slot of ["1", "2"]) {
        expect(screen.getByTestId(`match-end-podium-${slot}`)).not.toHaveTextContent(/1[79]/);
      }
      const poses = [...container.querySelectorAll("[data-testid^=match-end-podium] [data-pose]")];
      expect(new Set(poses.map((el) => el.getAttribute("data-pose")))).toEqual(new Set(["stand"]));
    },
  );

  it("draws a World only once it has landed", () => {
    const view = at(T.worldAt(1) - 1, tv);
    expect(screen.getAllByTestId(/^complete-occurrence-/)).toHaveLength(1);
    expect(view.container).not.toHaveTextContent("الأنمي");
    view.go(T.worldAt(1));
    expect(screen.getAllByTestId(/^complete-occurrence-/)).toHaveLength(2);
    // The podiums climb with it: 3 + 1 and 1 + 3.
    expect(screen.getByTestId("match-end-podium-1")).toHaveTextContent("4");
  });
});

describe("a phone opened late shows the result at once", () => {
  it.each([
    ["team-a", "team-a", "win", "كفو! المباراة لكم"],
    ["team-b", "team-a", "lose", "راحت عليكم بنقطة!"],
    ["team-a", null, "tie", "تعادل!"],
  ] as const)("%s when %s took it: %s", (teamId, winner, outcome, words) => {
    at(T.crownAt, phone("nobody", teamId), snapshot({ winner, totals: winner ? [6, 5] : [5, 5] }));
    const page = screen.getByTestId("participant-waiting");
    expect(page).toHaveAttribute("data-match-outcome", outcome);
    expect(page).toHaveTextContent(words);
    expect(screen.getByTestId("match-end-totals")).toHaveTextContent("5");
    expect(screen.getByTestId("match-share")).toBeEnabled();
  });

  it("so does a big screen: no beat is played again", () => {
    at(T.titlesAt - 1, tv);
    expect(screen.getByTestId("match-end-title")).toHaveTextContent("المباراة لأسود الشمال!");
    expect(screen.getByTestId("match-end-podium-1")).toHaveAttribute("data-winner", "true");
    expect(screen.getAllByTestId("match-end-crown")).toHaveLength(1);
    expect(screen.queryByTestId("match-end-confetti")).toBeNull();
  });
});

describe("the ending is a celebration", () => {
  const mascot = (slot: "1" | "2") =>
    screen
      .getByTestId(`match-end-podium-${slot}`)
      .querySelector("[data-pose]")!;

  it("rains for as long as the crowd cheers, then stops", () => {
    const view = at(T.crownAt, tv);
    const pieces = () =>
      screen.getByTestId("match-end-confetti").childElementCount +
      screen.getByTestId("match-end-confetti-back").childElementCount;
    expect(pieces()).toBeGreaterThan(150);
    view.go(T.crownAt + 10_000);
    expect(pieces()).toBeGreaterThan(150);
    view.go(T.crownAt + 12_000);
    expect(screen.queryByTestId("match-end-confetti")).toBeNull();
    expect(mascot("1")).toHaveAttribute("data-pose", "cheer");
    expect(mascot("2")).toHaveAttribute("data-pose", "sad");
  });

  it("gives a draw a lighter one, for both sides", () => {
    at(T.crownAt, tv, snapshot({ winner: null, totals: [5, 5] }));
    const front = screen.getByTestId("match-end-confetti");
    expect(front).toHaveAttribute("data-draw", "true");
    expect(
      front.childElementCount +
        screen.getByTestId("match-end-confetti-back").childElementCount,
    ).toBeLessThan(40);
    expect(screen.queryByTestId("match-end-crown")).toBeNull();
    for (const slot of ["1", "2"] as const) {
      expect(mascot(slot)).toHaveAttribute("data-pose", "cheer");
    }
  });
});

describe("titles follow the server", () => {
  const titles = snapshot().match.titles!;
  const beats = titlesTimeline(titles.awarded.length);

  it("gives a phone the very title the server gave it, when the screen does", () => {
    // p-a4 holds the first title, p-a3 the last.
    const last = titles.awarded.length - 1;
    expect(titles.awarded[last]!.holder).toMatchObject({ participantId: "p-a3" });
    const view = at(T.titlesAt + beats.titleAt(last) - 1, phone("p-a3"));
    expect(screen.queryByTestId("match-end-phone-title")).toBeNull();
    view.go(T.titlesAt + beats.titleAt(last));
    const page = screen.getByTestId("match-end-phone-title");
    expect(page).toHaveAttribute("data-title", titles.awarded[last]!.key);
    expect(page).toHaveTextContent(titles.awarded[last]!.titleAr);
    expect(page).toHaveTextContent(titles.awarded[last]!.statAr);
  });

  it("keeps the MVP's phone quiet until the MVP's own beat", () => {
    const view = at(T.titlesAt + beats.mvpAt - 1, phone("p-a2"));
    expect(screen.queryByTestId("match-end-phone-title")).toBeNull();
    view.go(T.titlesAt + beats.mvpAt);
    expect(screen.getByTestId("match-end-phone-title")).toHaveAttribute("data-title", "mvp");
  });

  it("leaves a player with no title on the result", () => {
    at(Number.MAX_SAFE_INTEGER / 1e6, phone("nobody"));
    expect(screen.getByTestId("participant-waiting")).toHaveAttribute("data-match-outcome", "win");
  });

  it("names nobody on the big screen before their beat", () => {
    const view = at(T.titlesAt, tv);
    expect(screen.getByTestId("match-end-titles")).toBeInTheDocument();
    for (const title of titles.awarded) {
      expect(document.body.innerHTML).not.toContain(title.titleAr);
    }
    expect(document.body.innerHTML).not.toContain(titles.mvp!.holder.name);
    view.go(T.titlesAt + beats.titleAt(0));
    expect(screen.getByTestId(`match-title-${titles.awarded[0]!.key}`)).toHaveTextContent("فهد");
    view.go(T.titlesAt + beats.mvpRollAt);
    expect(view.container).toHaveTextContent("ومين نجم المباراة؟");
    expect(document.body.innerHTML).not.toContain(titles.mvp!.holder.name);
    view.go(T.titlesAt + beats.mvpAt);
    expect(screen.getByTestId("match-title-mvp")).toHaveTextContent("سارة");
    expect(view.container).toHaveTextContent("نجم المباراة سارة!");
  });

  it("goes straight to the MVP when the list is empty", () => {
    const none = snapshot({ titles: { awarded: [], mvp: titles.mvp } });
    const view = at(T.titlesAt, tv, none);
    const quick = titlesTimeline(0);
    expect(screen.queryAllByTestId(/^match-title-/)).toHaveLength(0);
    view.go(T.titlesAt + quick.mvpAt);
    expect(screen.getAllByTestId(/^match-title-/)).toHaveLength(1);
    expect(screen.getByTestId("match-title-mvp")).toHaveTextContent("سارة");
  });

  it("has no titles step at all when the server sent none", () => {
    at(T.titlesAt + 60_000, tv, snapshot({ titles: null }));
    expect(screen.queryByTestId("match-end-titles")).toBeNull();
    expect(screen.queryByTestId("match-end-titles-next")).toBeNull();
    expect(screen.getByTestId("match-complete-new-match")).toHaveAttribute("href", "/#worlds");
  });

  it("speaks to a whole team that holds the MVP in the plural", () => {
    const team = { kind: "team", teamId: "team-a", name: "أسود الشمال" } as const;
    const snap = snapshot({ titles: { awarded: [], mvp: { ...titles.mvp!, holder: team } } });
    const view = at(T.titlesAt + titlesTimeline(0).mvpAt, tv, snap);
    expect(view.container).toHaveTextContent("نجوم المباراة أسود الشمال!");
  });

  it("stays on the titles when the screen is reloaded after «ألقابكم»", () => {
    const first = at(T.crownAt + 1000, tv);
    act(() => fireEvent.click(screen.getByTestId("match-end-titles-next")));
    expect(screen.getByTestId("match-end-titles")).toBeInTheDocument();
    first.unmount();
    at(T.crownAt + 3000, tv);
    expect(screen.getByTestId("match-end-titles")).toBeInTheDocument();
    expect(screen.getByTestId(`match-title-${titles.awarded[0]!.key}`)).toBeInTheDocument();
  });
});

describe("the bar at the top of a player's phone", () => {
  /** The whole phone: the bar and the page under it. */
  const whole = (participantId: string, teamId = "team-a") => (
    <MobileGameplayShell participantId={participantId} turnAlert={false}>
      {phone(participantId, teamId)}
    </MobileGameplayShell>
  );
  const joined = (options?: Parameters<typeof snapshot>[0]) => ({
    ...snapshot(options),
    participants: [
      { id: "p-a1", teamId: "team-a", displayName: "محمد" },
      { id: "p-b1", teamId: "team-b", displayName: "خالد" },
    ] as never[],
  });

  it.each([0, T.worldAt(2), T.rollAt, T.crownAt - 1])(
    "carries the team and no score at %i ms, on either side",
    (ms) => {
      for (const [id, team, name] of [
        ["p-a1", "team-a", "أسود الشمال"],
        ["p-b1", "team-b", "صقور الرياض"],
      ] as const) {
        at(ms, whole(id, team), joined());
        const shell = screen.getByTestId("mobile-gameplay-shell");
        expect(screen.getByTestId("phone-frame-header")).toHaveTextContent(name);
        expect(screen.queryByTestId("phone-frame-score")).toBeNull();
        expect(shell.textContent).not.toMatch(/\d/);
        cleanup();
      }
    },
  );

  it("brings the score at the crown, with the page's own result", () => {
    const view = at(T.crownAt - 1, whole("p-b1", "team-b"), joined());
    expect(screen.queryByTestId("phone-frame-score")).toBeNull();
    expect(screen.queryByTestId("match-end-totals")).toBeNull();
    view.go(T.crownAt);
    // Own team first.
    expect(screen.getByTestId("phone-frame-score")).toHaveTextContent("5 : 6");
    expect(screen.getByTestId("match-end-totals")).toBeInTheDocument();
  });

  it("has the score at once on a phone reloaded after the crown", () => {
    at(T.crownAt + 60_000, whole("p-a1"), joined());
    expect(screen.getByTestId("phone-frame-score")).toHaveTextContent("6 : 5");
  });

  it("has the score at once when the Match carries no end time", () => {
    const snap = joined();
    snap.match.stage.enteredAt = "";
    at(0, whole("p-a1"), snap);
    expect(screen.getByTestId("phone-frame-score")).toHaveTextContent("6 : 5");
  });
});

describe("the page it stands on", () => {
  it.each(["reveal", "win", "titles"])("is charcoal from end to end: %s", (variant) => {
    openBench(`screen=complete&variant=${variant}`);
    expect(screen.getByTestId("match-shell")).toHaveAttribute("data-look-page");
    expect(screen.getByTestId("board-backdrop").querySelector("[data-look-stage]")).not.toBeNull();
  });
});

describe("the share picture's lines", () => {
  it("draws a number apart from the Arabic words beside it", () => {
    expect(textRuns("14 جواب صح في المباراة")).toEqual([
      "14",
      " جواب صح في المباراة",
    ]);
    expect(textRuns("أغنية من 3 ثواني")).toEqual(["أغنية من ", "3", " ثواني"]);
  });

  it("leaves plain, numeric and Latin lines whole", () => {
    for (const line of ["صقور الرياض", "6", "MVP", "فريق FC 26"]) {
      expect(textRuns(line)).toEqual([line]);
    }
  });
});

describe("one title, and long Latin names", () => {
  it("keeps a single card no wider than a card", () => {
    openBench("screen=complete&variant=one");
    const wall = screen.getByTestId("match-end-titles").querySelector("ul")!;
    expect(wall.style.maxWidth).toBe("620px");
  });

  it("cuts a long name at its end, whichever way it is written", () => {
    openBench("screen=complete&variant=one");
    const name = screen.getByText("Abdulrahman Alshammari Junior");
    expect(name.tagName).toBe("BDI");
    expect(name.className).toContain("truncate");
  });
});

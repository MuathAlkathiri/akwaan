import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";
import { miniSnapshot } from "./mini-match-fixture";

/** A mini match between its challenges: results, the pick, a friend gone, the end. */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: undefined }),
  usePlayableScopes: () => ({ data: undefined }),
}));

const finish = vi.fn(async () => undefined);
const end = vi.fn(async () => undefined);
beforeEach(() => {
  vi.clearAllMocks();
});

const tree = (who: "p1" | "p2", snapshot: LiveSessionSnapshot) => (
  <QueryClientProvider client={new QueryClient()}>
    <LiveSessionContext.Provider
      value={
        {
          snapshot,
          connection: "connected",
          snapshotReceivedAtMs: Date.now(),
          command: vi.fn(),
          pickNextChallenge: vi.fn(),
          startPickedChallenge: vi.fn(),
          resync: vi.fn(),
          miniMatch: { begin: vi.fn(), changeScopes: vi.fn(), finish, end },
        } as never
      }
    >
      <LiveSessionClockContext.Provider value={Date.now()}>
        <ParticipantMatchView participantId={who} />
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>
  </QueryClientProvider>
);
const mount = (who: "p1" | "p2", snapshot: LiveSessionSnapshot) =>
  render(tree(who, snapshot));

/** A TV, or a side spoken to as a group. */
const NO_TV =
  /الشاشة|عيونكم|شوفوا|فريق|التحدي لكم|لهم|جاوبوا|احتفظوا|دسّوها|قروهم|جوالاتكم|اختاروا/;

const picker = { participantId: "p1", teamId: "t1", isCaptain: true };
const RESULTS = {
  bomb: {
    items: [
      {
        teamId: "t2",
        prompt: "وين يلعب؟",
        submittedAnswer: null,
        correctAnswer: "أنفيلد",
        outcome: "timeout",
      },
    ],
    remainingMsByTeam: { t1: 12_000, t2: 0 },
    endedBy: "clock-expired",
  },
  closest: {
    items: [
      {
        itemIndex: 0,
        correctValue: 40,
        answers: { t1: 38, t2: null },
        distances: { t1: 2, t2: null },
        winnerTeamId: "t1",
        tie: false,
      },
    ],
    mechanicTotals: { t1: 1, t2: 0 },
  },
  "read-your-opponent": {
    items: [
      {
        itemIndex: 0,
        answeringTeamId: "t1",
        opposingTeamId: "t2",
        selectedAnswer: "ياسر",
        correctAnswer: "سالم",
        correct: false,
        answerSubmitted: true,
        decision: "steal",
        decisionSubmitted: true,
        pointsByTeam: { t1: 1, t2: 0 },
      },
    ],
    mechanicTotals: { t1: 1, t2: 0 },
  },
  "top-5": {
    title: "أكثر الهدافين",
    entries: [
      { id: "e1", label: "ماجد", rank: 1, valueLabel: "71 هدف" },
      { id: "e2", label: "ياسر", rank: null },
    ],
    ownership: [
      { entryId: "e1", ownerTeamId: "t1", actingTeamId: "t1", turn: 0 },
      { entryId: "e2", ownerTeamId: "t2", actingTeamId: "t1", turn: 1 },
    ],
    top5Counts: { t1: 1, t2: 0 },
    trapCounts: { t1: 0, t2: 1 },
    revealOrder: ["e1", "e2"],
    winnerTeamId: "t1",
  },
} as const;

const resultOf = (
  challengeKey: keyof typeof RESULTS,
  over: Record<string, unknown> = {},
  screens: "phones" | "tv" = "phones",
) =>
  miniSnapshot({
    stage: "challenge_result",
    screens,
    match: {
      availableActions: ["match:pick-challenge"],
      challengeResult: {
        id: `result-${challengeKey}`,
        challengeKey,
        worldId: "w1",
        winnerTeamId: "t1",
        tie: false,
        matchPoints: [{ teamId: "t1", points: 1 }],
        details: RESULTS[challengeKey],
      },
      scoring: {
        matchTotals: [
          { teamId: "t1", signedTotal: 1, displayTotal: 1 },
          { teamId: "t2", signedTotal: 0, displayTotal: 0 },
        ],
      },
      unified: { picker },
      ...over,
    },
  });

describe("a challenge's result on two phones", () => {
  it.each([
    ["bomb", "أنفيلد"],
    ["closest", "40"],
    ["read-your-opponent", "سالم"],
  ] as const)("shows %s with its answers to both players", (key, answer) => {
    const first = mount("p1", resultOf(key));
    let page = screen.getByTestId("phone-result");
    expect(page).toHaveTextContent("التحدي لك!");
    expect(page).toHaveTextContent(answer);
    expect(page).not.toHaveTextContent(NO_TV);
    first.unmount();
    mount("p2", resultOf(key));
    page = screen.getByTestId("phone-result");
    expect(page).toHaveTextContent("التحدي لـنورة!");
    expect(page).toHaveTextContent(answer);
    expect(page).not.toHaveTextContent(NO_TV);
  });

  it("says a number of مين أقرب before its unit", () => {
    const [item] = RESULTS.closest.items;
    const slider = { mode: "numeric-range", min: 0, max: 90, unit: "سنة" };
    const snapshot = resultOf("closest");
    snapshot.match!.challengeResult!.details = {
      ...RESULTS.closest,
      items: [{ ...item, slider }],
    } as never;
    mount("p1", snapshot);
    const page = screen.getByTestId("phone-result");
    expect(page).toHaveTextContent("40 سنة");
    // A numeral is written left to right, so a unit inside it is read first.
    for (const numeral of page.querySelectorAll(".akwaan-numeral")) {
      expect(numeral.textContent).not.toMatch(/[\u0600-\u06ff]/);
    }
  });

  it("turns أفضل 5's cards over, then says where the five were", () => {
    vi.useFakeTimers();
    try {
      mount("p2", resultOf("top-5"));
      const reveal = screen.getByTestId("top5-result-reveal");
      expect(reveal).toHaveTextContent("أكثر الهدافين");
      act(() => void vi.advanceTimersByTime(2_450));
      expect(screen.getByTestId("top5-reveal-card")).toHaveTextContent("ماجد");
      expect(screen.getByTestId("top5-reveal-sentence")).toHaveTextContent(
        "عند نورة، وطلعت صح!",
      );
      act(() => void vi.advanceTimersByTime(2_450));
      expect(screen.getByTestId("top5-reveal-sentence")).toHaveTextContent(
        "من نورة إلى فهد، وطلعت فخ!",
      );
      act(() => void vi.advanceTimersByTime(2_450));
      const page = screen.getByTestId("phone-result");
      expect(page).toHaveTextContent("أفضل 5 طلعت عند مين؟");
      expect(page).toHaveTextContent("ماجد");
      expect(page).not.toHaveTextContent(NO_TV);
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes on to the pick when this player is done reading", () => {
    mount("p1", resultOf("bomb"));
    expect(screen.queryByTestId("next-pick-phone")).toBeNull();
    fireEvent.click(screen.getByTestId("challenge-result-continue"));
    const pick = screen.getByTestId("next-pick-phone");
    expect(pick).toHaveTextContent("دورك، اختر التحدي");
    expect(screen.getByTestId("phone-frame-score")).toHaveTextContent("1 : 0");
  });

  it("tells the other player whose pick it is", () => {
    mount("p2", resultOf("bomb", { availableActions: [] }));
    fireEvent.click(screen.getByTestId("challenge-result-continue"));
    const wait = screen.getByTestId("next-pick-wait");
    expect(wait).toHaveTextContent("اختيار التحدي الجاي عند نورة");
    expect(wait).not.toHaveTextContent(NO_TV);
  });

  it("goes from the last result to the end, for both", async () => {
    mount(
      "p2",
      resultOf("bomb", { status: "completed", availableActions: [] }),
    );
    const next = screen.getByTestId("challenge-result-continue");
    expect(next).toHaveTextContent("النتيجة");
    fireEvent.click(next);
    await waitFor(() => expect(finish).toHaveBeenCalledTimes(1));
  });

  it("leaves the phones of a Match with a TV as they were", () => {
    mount("p1", resultOf("bomb", {}, "tv"));
    expect(screen.queryByTestId("phone-result")).toBeNull();
    expect(screen.getByTestId("next-pick-phone")).toHaveTextContent(
      "اختاروا التحدي الجاي",
    );
  });
});

describe("the friend is gone", () => {
  const gone = (seconds: number, stage = "board", paused = true) => {
    const snapshot = miniSnapshot({
      stage,
      match: { unified: { picker } },
    });
    const friend = snapshot.participants[1]!;
    Object.assign(friend, {
      connected: false,
      presence: "temporarily-disconnected",
      lastSeenAt: new Date(Date.now() - seconds * 1000).toISOString(),
    });
    if (paused) {
      snapshot.match!.unified.board.positions[0]!.pausedAt =
        new Date().toISOString();
    }
    return snapshot;
  };

  it("waits by name, and offers the way out only after two minutes", () => {
    const first = mount("p1", gone(20));
    expect(screen.getByTestId("mini-away")).toHaveTextContent("ننتظر فهد");
    expect(screen.queryByTestId("mini-away-end")).toBeNull();
    first.unmount();
    mount("p1", gone(125));
    fireEvent.click(screen.getByTestId("mini-away-end"));
    expect(end).toHaveBeenCalledTimes(1);
  });

  it("covers the pick too, but not a blink of the connection", () => {
    const first = mount("p1", gone(20, "board", false));
    expect(screen.getByTestId("mini-away")).toBeInTheDocument();
    first.unmount();
    mount("p1", gone(4, "board", false));
    expect(screen.queryByTestId("mini-away")).toBeNull();
  });

  it("ends on a page with a way to the game", () => {
    mount("p1", miniSnapshot({ status: "cancelled" }));
    expect(screen.getByTestId("mini-ended")).toHaveTextContent(
      "انتهت المباراة",
    );
    expect(
      screen.getByRole("link", { name: "العب أكوان مع أصحابك" }),
    ).toHaveAttribute("href", "/");
  });
});

describe("the end on two phones", () => {
  const over = (msAgo: number, screens: "phones" | "tv" = "phones") =>
    miniSnapshot({
      status: "finished",
      stage: "match_complete",
      screens,
      match: {
        status: "completed",
        stage: {
          key: "match_complete",
          enteredAt: new Date(Date.now() - msAgo).toISOString(),
        },
        result: { winnerTeamId: "t1", tie: false },
        standings: [
          { teamId: "t1", signedTotal: 3, displayTotal: 3 },
          { teamId: "t2", signedTotal: 1, displayTotal: 1 },
        ],
      },
    });

  it("holds the drum roll without a screen to look at", () => {
    mount("p1", over(500));
    expect(screen.getByTestId("participant-waiting")).not.toHaveTextContent(
      NO_TV,
    );
  });

  it.each([
    ["p1", "كفو! الفوز لك"],
    ["p2", "راحت عليك هالمرة!"],
  ] as const)("tells %s alone, with the way to the game", (who, title) => {
    mount(who, over(9_000));
    const page = screen.getByTestId("participant-waiting");
    expect(page).toHaveTextContent(title);
    expect(page).not.toHaveTextContent(/لكم|عليكم|أخذتوا|ردوها|شاركوا|خلوا/);
    expect(
      screen.getByRole("link", { name: "العب أكوان مع أصحابك" }),
    ).toHaveAttribute("href", "/");
  });

  it("leaves a room with a TV as it was", () => {
    mount("p1", over(9_000, "tv"));
    const page = screen.getByTestId("participant-waiting");
    expect(page).toHaveTextContent("كفو! المباراة لكم");
    expect(screen.getByTestId("match-end-stay-for-next")).toBeInTheDocument();
  });
});

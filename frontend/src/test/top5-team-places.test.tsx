import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { Top5Panel } from "@/features/live-game-session/components/top5-panel";
import { top5PlacesLeft } from "@/features/live-game-session/components/top5-view-model";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { Top5ResultReveal } from "@/features/live-game-session/match/components/top5-result-reveal";
import {
  CHALLENGE_CARD_CAPTIONS,
  challengeCardCopy,
} from "@/features/live-game-session/match/challenge-card.presentation";
import { SAMPLE_TOP5_TUTORIAL_SCENARIO } from "@/features/challenge-explainer/top5-demo-scenario";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";

/**
 * «أفضل 5»: each team has five places (owner, 2026-12-20). Both screens show
 * them, and once one team is full the rest go to the other team by themselves.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const A = "team-alpha";
const B = "team-beta";
const TEAMS = [
  { id: A, name: "أسود الشمال", active: true },
  { id: B, name: "صقور الرياض", active: true },
];
const NOW = "2026-01-01T00:00:10.000Z";
const NOW_MS = Date.parse(NOW);
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

/** The log after `owners.length` cards, the teams deciding in turn. */
const owned = (owners: string[]) =>
  owners.map((ownerTeamId, index) => {
    const actingTeamId = index % 2 === 0 ? A : B;
    return {
      turn: index + 1,
      entryId: `e-${index + 1}`,
      label: `اسم ${index + 1}`,
      actingTeamId,
      ownerTeamId,
      action: actingTeamId === ownerTeamId ? "keep" : "give",
      resolutionReason: "submitted",
    };
  });

const runtimeWith = (input: {
  owners?: string[];
  placingFrom?: string;
  teamPlaces?: number | null;
  actions?: string[];
}) => {
  const owners = input.owners ?? [A, B, B];
  const placing = input.placingFrom !== undefined;
  const turn = owners.length;
  const activeTeamId = placing ? B : turn % 2 === 0 ? A : B;
  return {
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "top-5", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions: input.actions ?? [],
    modeState: {
      title: "أكثر 5 لاعبين تسجيلًا",
      phase: placing ? "placing" : "deciding",
      teamPlaces: input.teamPlaces === undefined ? 5 : input.teamPlaces,
      placingTeamId: placing ? B : null,
      placingFrom: input.placingFrom ?? null,
      deadlineAt: placing ? null : at(20_000),
      ownershipJson: JSON.stringify(owned(owners)),
    },
    activeRound: {
      id: "round-1",
      sequence: turn + 1,
      status: "active",
      modeState: {
        phase: placing ? "placing" : "deciding",
        cardNumber: turn + 1,
        cardCount: 10,
        activeTeamId,
        activeParticipantId: placing ? null : activeTeamId === A ? "p-1" : "p-2",
        assignmentSequence: 4,
        currentCardJson: JSON.stringify({ id: "e-x", label: "ألان شيرر" }),
      },
    },
  } as unknown as GameplayRuntimeSnapshot;
};

const context = () =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: NOW,
      teams: TEAMS,
      participants: [
        { id: "p-1", displayName: "معاذ", teamId: A, role: "player" },
        { id: "p-2", displayName: "سالم", teamId: B, role: "player" },
      ],
      availableActions: [],
    },
    connection: "connected",
    snapshotReceivedAtMs: NOW_MS,
    gameplayCommand: vi.fn(),
    resync: vi.fn(),
  }) as never;

const renderOn = (surface: "tv" | "p-1" | "p-2", runtime: GameplayRuntimeSnapshot) =>
  render(
    <LiveSessionContext.Provider value={context()}>
      <LiveSessionClockContext.Provider value={NOW_MS}>
        {surface === "tv" ? (
          <Top5Panel runtime={runtime} />
        ) : (
          <MobileGameplayShell participantId={surface}>
            <Top5Panel runtime={runtime} />
          </MobileGameplayShell>
        )}
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>,
  );

/** A five cards, B two: A has just filled up. */
const A_FULL = [A, A, A, B, A, B, A];

describe("five places on the room's screen", () => {
  it("shows every place from the first card", () => {
    renderOn("tv", runtimeWith({ owners: [] }));
    for (const name of ["أسود الشمال", "صقور الرياض"]) {
      const list = screen.getByLabelText(`بطاقات ${name}`);
      expect(within(list).getAllByTestId("top5-place")).toHaveLength(5);
      expect(list.querySelectorAll("[data-filled='true']")).toHaveLength(0);
    }
  });

  it("fills the places with the names as they go", () => {
    renderOn("tv", runtimeWith({ owners: [A, B, B] }));
    const b = screen.getByLabelText("بطاقات صقور الرياض");
    expect(within(b).getAllByTestId("top5-place")).toHaveLength(5);
    expect(b.querySelectorAll("[data-filled='true']")).toHaveLength(2);
    expect(b).toHaveTextContent("اسم 2");
    expect(b).toHaveTextContent("اسم 3");
  });

  it("keeps the old drawing for a challenge that runs without the rule", () => {
    renderOn("tv", runtimeWith({ owners: [A, B, B], teamPlaces: null }));
    expect(screen.queryByTestId("top5-place")).toBeNull();
    expect(screen.getByLabelText("بطاقات صقور الرياض")).toHaveTextContent("اسم 2");
  });

  it("says first that a team is full, before the next name comes up", () => {
    renderOn("tv", runtimeWith({ owners: A_FULL, placingFrom: at(1_500) }));
    const panel = screen.getByTestId("top5-panel");
    expect(panel).toHaveAttribute("data-moment", "full");
    expect(screen.getByTestId("top5-full")).toHaveTextContent(
      "امتلأت أماكن أسود الشمال!",
    );
    expect(screen.queryByTestId("top5-current-card")).toBeNull();
  });

  it("then shows each name and who it goes to, with no question and no clock", () => {
    renderOn("tv", runtimeWith({ owners: A_FULL, placingFrom: at(-500) }));
    expect(screen.getByTestId("top5-panel")).toHaveAttribute(
      "data-moment",
      "placing",
    );
    expect(screen.getByTestId("top5-current-card")).toHaveTextContent("ألان شيرر");
    expect(screen.getByTestId("top5-placing-line")).toHaveTextContent(
      "يروح عند صقور الرياض",
    );
    expect(screen.getByTestId("top5-panel")).not.toHaveTextContent(
      "يحتفظون فيها، ولا يدسّونها؟",
    );
    expect(screen.queryByTestId("ring-timer")).toBeNull();
  });
});

describe("five places on the phones", () => {
  it("tells the deciding player how many places each team has left", () => {
    renderOn(
      "p-2",
      runtimeWith({ owners: [A, B, B], actions: ["mode:decide-card"] }),
    );
    expect(screen.getByTestId("top5-places-own")).toHaveTextContent(
      "باقي لكم 3 أماكن",
    );
    expect(screen.getByTestId("top5-places-other")).toHaveTextContent(
      "باقي لهم 4 أماكن",
    );
  });

  it("says nothing of places in a challenge without the rule", () => {
    renderOn(
      "p-2",
      runtimeWith({ teamPlaces: null, actions: ["mode:decide-card"] }),
    );
    expect(screen.queryByTestId("top5-places-own")).toBeNull();
    expect(screen.getByTestId("top5-keep")).toBeInTheDocument();
  });

  it("shows the waiting team its five places", () => {
    renderOn("p-1", runtimeWith({ owners: [A, B, B] }));
    const own = screen.getByTestId("top5-own-cards");
    expect(within(own).getAllByTestId("top5-place")).toHaveLength(5);
    expect(own).toHaveTextContent("اسم 1");
  });

  it("tells the full team it is full, and offers nothing to press", () => {
    renderOn("p-1", runtimeWith({ owners: A_FULL, placingFrom: at(-500) }));
    expect(screen.getByTestId("top5-placing")).toHaveTextContent(
      "امتلأت أماكنكم",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("tells the other team the rest come to it", () => {
    // Even if an old payload still offered the decision.
    renderOn(
      "p-2",
      runtimeWith({
        owners: A_FULL,
        placingFrom: at(-500),
        actions: ["mode:decide-card"],
      }),
    );
    expect(screen.getByTestId("top5-placing")).toHaveTextContent(
      "الباقي يجيكم",
    );
    expect(screen.queryByTestId("top5-keep")).toBeNull();
  });
});

describe("the number of places, in words", () => {
  it.each([
    [5, "5 أماكن"],
    [3, "3 أماكن"],
    [2, "مكانين"],
    [1, "مكان واحد"],
  ])("%i", (left, words) => {
    expect(top5PlacesLeft(left)).toBe(words);
  });
});

describe("the rule before and after the challenge", () => {
  it("is in the explanation, seen and read aloud", () => {
    expect(Object.values(CHALLENGE_CARD_CAPTIONS["top-5"]!).join(" ")).toContain(
      "5 أماكن",
    );
    expect(challengeCardCopy("top-5")!.heads).toContain("5 أماكن");
  });

  it("holds in the sample the explainer plays", () => {
    const { ownership, top5Counts } = SAMPLE_TOP5_TUTORIAL_SCENARIO.outcome;
    for (const team of ["team-a", "team-b"]) {
      expect(ownership.filter((o) => o.ownerTeam === team)).toHaveLength(5);
    }
    expect(top5Counts["team-a"]).toBeGreaterThan(top5Counts["team-b"]);
  });

  it("does not say a team kept a name that came by itself", async () => {
    vi.useFakeTimers();
    const result = {
      id: "r",
      challengeKey: "top-5",
      winnerTeamId: B,
      tie: false,
      details: {
        entries: [{ id: "x", label: "اسم", rank: 1 }],
        ownership: [
          {
            entryId: "x",
            turn: 10,
            ownerTeamId: B,
            actingTeamId: B,
            action: "keep",
            resolutionReason: "auto-placed",
          },
        ],
        top5Counts: { [A]: 0, [B]: 1 },
        trapCounts: {},
        revealOrder: ["x"],
        winnerTeamId: B,
      },
    } as unknown as MatchChallengeResult;
    render(
      <Top5ResultReveal
        result={result}
        snapshot={{ teams: TEAMS } as unknown as LiveSessionSnapshot}
        stepMs={1000}
        sound={false}
      />,
    );
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    const sentence = screen.getByTestId("top5-reveal-sentence");
    vi.useRealTimers();
    expect(sentence).toHaveTextContent("راحت عند صقور الرياض لحالها وطلعت صح!");
    expect(sentence).not.toHaveTextContent("احتفظوا");
  });
});

import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchStageRouter } from "@/features/live-game-session/match/match-stage-router";
import { MatchShell } from "@/features/live-game-session/match/components/match-shell";
import {
  TOP5_REVEAL_STEP_MS,
  Top5ResultReveal,
} from "@/features/live-game-session/match/components/top5-result-reveal";
import type {
  LiveSessionMatchSnapshot,
  MatchActor,
  MatchChallengeResult,
} from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * The challenge result as a real Match stage.
 *
 * Three things are load-bearing. The result screen is what the server's stage
 * says, not a frontend interlude — so a refresh mid-reveal comes back to the
 * reveal. Nothing on it is computed here: the winner, the points, and the
 * ownership reveal order all arrive from the record. And a phone gets one
 * combined result/waiting screen on the page it already joined on.
 */

const mocks = vi.hoisted(() => ({
  resync: vi.fn(),
  continueFromChallengeResult: vi.fn().mockResolvedValue({}),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/features/match-setup", () => ({
  prepareUnifiedChallenge: vi.fn(),
  launchUnifiedChallenge: vi.fn(),
  cancelUnifiedPreflight: vi.fn(),
  continueFromChallengeResult: mocks.continueFromChallengeResult,
  occurrenceLabel: (index: number) =>
    ["العالم الأول", "العالم الثاني", "العالم الثالث"][index],
}));

const TEAM_A = "team-a";
const TEAM_B = "team-b";

/** Five ranked and five traps, exactly as the server records them. */
const ENTRIES = [
  ...[1, 2, 3, 4, 5].map((rank) => ({
    id: `real-${rank}`,
    label: `حقيقي ${rank}`,
    rank,
  })),
  ...[1, 2, 3, 4, 5].map((index) => ({
    id: `trap-${index}`,
    label: `فخ ${index}`,
    rank: null,
  })),
];

/**
 * Team A ends with three of the real five and two outsiders; team B the rest.
 * Listed in deal order. A card is "given" when the team that decided is not the
 * team that holds it.
 */
const OWNERSHIP = [
  { entryId: "trap-3", ownerTeamId: TEAM_A, actingTeamId: TEAM_A },
  { entryId: "real-2", ownerTeamId: TEAM_B, actingTeamId: TEAM_A },
  { entryId: "trap-5", ownerTeamId: TEAM_B, actingTeamId: TEAM_B },
  { entryId: "real-4", ownerTeamId: TEAM_B, actingTeamId: TEAM_B },
  { entryId: "real-1", ownerTeamId: TEAM_A, actingTeamId: TEAM_A },
  { entryId: "trap-1", ownerTeamId: TEAM_A, actingTeamId: TEAM_B },
  { entryId: "real-5", ownerTeamId: TEAM_A, actingTeamId: TEAM_A },
  { entryId: "trap-2", ownerTeamId: TEAM_B, actingTeamId: TEAM_B },
  { entryId: "real-3", ownerTeamId: TEAM_A, actingTeamId: TEAM_A },
  { entryId: "trap-4", ownerTeamId: TEAM_B, actingTeamId: TEAM_A },
].map((record, turn) => ({ ...record, turn }));

/** The server still mints one; the screen reveals in deal order instead. */
const REVEAL_ORDER = [...ENTRIES].reverse().map((entry) => entry.id);

function top5Result(
  overrides: Partial<MatchChallengeResult> = {},
): MatchChallengeResult {
  return {
    id: "result-1",
    positionKey: "0#slot_1",
    occurrenceIndex: 0,
    slotKey: "slot_1",
    worldId: "world-1",
    worldName: "كرة القدم",
    challengeTypeId: "type-top5",
    challengeKey: "top-5",
    challengeName: "أفضل 5",
    selectedScopeIds: ["s0", "s1", "s2", "s3"],
    winnerTeamId: TEAM_A,
    tie: false,
    // The Match point, not the mechanic's 3-2. Those live in `details`.
    matchPoints: [
      { teamId: TEAM_A, points: 1 },
      { teamId: TEAM_B, points: 0 },
    ],
    details: {
      title: "أفضل 5 هدافين",
      entries: ENTRIES,
      ownership: OWNERSHIP,
      top5Counts: { [TEAM_A]: 3, [TEAM_B]: 2 },
      trapCounts: { [TEAM_A]: 2, [TEAM_B]: 3 },
      revealOrder: REVEAL_ORDER,
      winnerTeamId: TEAM_A,
    },
    startedAt: "2026-08-07T10:00:00.000Z",
    completedAt: "2026-08-07T10:05:00.000Z",
    ...overrides,
  };
}

function ryoResult(): MatchChallengeResult {
  return {
    ...top5Result(),
    id: "result-ryo",
    challengeKey: "read-your-opponent",
    challengeName: "اقرأ خصمك",
    winnerTeamId: TEAM_B,
    tie: false,
    // One Match point to the winner, however the payoff matrix swung.
    matchPoints: [
      { teamId: TEAM_A, points: 0 },
      { teamId: TEAM_B, points: 1 },
    ],
    details: {
      itemsPlayed: 3,
      // The challenge's own signed totals — what the three items add up to.
      mechanicTotals: { [TEAM_A]: 1, [TEAM_B]: 2 },
      tie: false,
      items: [0, 1, 2].map((index) => ({
        itemIndex: index,
        prompt: `سؤال ${index + 1}`,
        answeringTeamId: index % 2 === 0 ? TEAM_A : TEAM_B,
        answererParticipantId: index % 2 === 0 ? "p-a1" : "p-b1",
        selectedAnswer: "أ",
        correctAnswer: "أ",
        correct: index !== 1,
        opposingTeamId: index % 2 === 0 ? TEAM_B : TEAM_A,
        deciderParticipantId: index % 2 === 0 ? "p-b1" : "p-a1",
        decision: index === 1 ? "steal" : "trust",
        mechanicPoints: [
          { teamId: index % 2 === 0 ? TEAM_A : TEAM_B, points: 1 },
        ],
      })),
    },
  };
}

function match(
  overrides: {
    stage?: string;
    challengeResult?: MatchChallengeResult;
    challengeHistory?: MatchChallengeResult[];
    completedPositionCount?: number;
    matchTotals?: Array<{
      teamId: string;
      signedTotal: number;
      displayTotal: number;
    }>;
  } = {},
): LiveSessionMatchSnapshot {
  return {
    id: "match-1",
    revision: 12,
    status: "active",
    stage: {
      key: overrides.stage ?? "challenge_result",
      enteredAt: "2026-08-07T10:05:00.000Z",
      minimumDisplayDurationMs: 0,
      audioCue: null,
      animationCue: null,
    },
    unified: {
      occurrences: [],
      board: {
        positions: [],
        totalPositionCount: 12,
        completedPositionCount: overrides.completedPositionCount ?? 1,
      },
      selectingTeamId: TEAM_A,
    },
    scoring: {
      matchTotals: overrides.matchTotals ?? [
        { teamId: TEAM_A, signedTotal: 1, displayTotal: 1 },
        { teamId: TEAM_B, signedTotal: 0, displayTotal: 0 },
      ],
      worldSubtotals: [],
    },
    standings: (
      overrides.matchTotals ?? [
        { teamId: TEAM_A, signedTotal: 1, displayTotal: 1 },
        { teamId: TEAM_B, signedTotal: 0, displayTotal: 0 },
      ]
    ).map((score) => ({
      ...score,
      name: score.teamId === TEAM_A ? "صقور الرياض" : "نجوم جدة",
    })),
    ...(overrides.challengeResult
      ? { challengeResult: overrides.challengeResult }
      : {}),
    challengeHistory: overrides.challengeHistory ?? [],
    availableActions: ["match:continue-from-result", "match:cancel"],
  } as LiveSessionMatchSnapshot;
}

function snapshotOf(value: LiveSessionMatchSnapshot): LiveSessionSnapshot {
  return {
    sessionId: "session-1",
    mode: { key: "core-timed-turns", version: 1 },
    status: "active",
    revision: 4,
    serverTimestamp: "2026-08-07T10:05:00.000Z",
    round: { number: 1 },
    teams: [
      { id: TEAM_A, name: "أسود الشمال", active: true },
      { id: TEAM_B, name: "صقور الرياض", active: true },
    ],
    participants: [
      {
        id: "p-a1",
        displayName: "أحمد",
        role: "team-player",
        teamId: TEAM_A,
        ready: true,
        connected: true,
      },
      {
        id: "p-b1",
        displayName: "خالد",
        role: "team-player",
        teamId: TEAM_B,
        ready: true,
        connected: true,
      },
    ],
    availableActions: [],
    match: value,
  } as unknown as LiveSessionSnapshot;
}

function renderRouter(
  value: LiveSessionMatchSnapshot,
  options: { actor?: MatchActor; participantId?: string } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <LiveSessionContext.Provider
        value={{
          snapshot: snapshotOf(value),
          connection: "connected",
          command: vi.fn(),
          gameplayCommand: vi.fn(),
          resync: mocks.resync,
        }}
      >
        <MatchStageRouter
          actor={options.actor ?? "controller"}
          {...(options.participantId
            ? { participantId: options.participantId }
            : {})}
        />
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );
}

/** The Match shell around the stage, for the header scoreboard. */
function renderShell(value: LiveSessionMatchSnapshot) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <LiveSessionContext.Provider
        value={{
          snapshot: snapshotOf(value),
          connection: "connected",
          command: vi.fn(),
          gameplayCommand: vi.fn(),
          resync: mocks.resync,
        }}
      >
        <MatchShell actor="controller">
          <MatchStageRouter actor="controller" />
        </MatchShell>
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("challenge result is an authoritative Match stage", () => {
  it("renders the result rather than the board when the server says so", () => {
    renderRouter(match({ challengeResult: top5Result() }));
    expect(screen.getByTestId("unified-challenge-result")).toBeTruthy();
    expect(screen.queryByTestId("unified-board")).toBeNull();
  });

  it("restores the same result after a refresh", () => {
    // A refresh is just another snapshot; nothing about the reveal was local.
    const { unmount } = renderRouter(match({ challengeResult: top5Result() }));
    unmount();
    renderRouter(match({ challengeResult: top5Result() }));
    expect(screen.getByTestId("top5-result-reveal")).toBeTruthy();
  });

  it("reports a stage that claims a result the server did not send", () => {
    // Falling back to the board here would show the host a Match state the
    // server does not believe in.
    renderRouter(match({ challengeResult: undefined }));
    expect(screen.getByTestId("challenge-result-missing")).toBeTruthy();
    expect(screen.queryByTestId("unified-board")).toBeNull();
  });

  it("moves on only through the host's explicit continue command", async () => {
    renderRouter(match({ challengeResult: top5Result() }));
    const button = screen.getByTestId("challenge-result-continue");
    // أفضل 5 draws its own canvas, and names the way on for where it goes.
    expect(button.textContent).toContain("التحدي الجاي");
    await userEvent.click(button);
    expect(mocks.continueFromChallengeResult).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        expectedMatchRevision: 12,
      }),
    );
  });

  it("keeps the host's way on inside أفضل 5's own canvas, once, before and after the reveal", async () => {
    vi.useFakeTimers();
    try {
      renderRouter(match({ challengeResult: top5Result() }));
      // Mid-reveal: the host can still leave, as before.
      expect(screen.queryByTestId("top5-winner")).toBeNull();
      expect(screen.getAllByTestId("challenge-result-continue")).toHaveLength(1);
      // Ten cards, then one more step to the result.
      for (let step = 0; step < 11; step += 1) {
        await act(async () => {
          vi.advanceTimersByTime(TOP5_REVEAL_STEP_MS);
        });
      }
      expect(screen.getByTestId("top5-winner")).toHaveTextContent(
        "كفو يا أسود الشمال!",
      );
      expect(
        within(screen.getByTestId("top5-result-reveal")).getByTestId(
          "challenge-result-continue",
        ),
      ).toHaveTextContent("التحدي الجاي");
      expect(screen.getAllByTestId("challenge-result-continue")).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("offers to end the Match instead when the last position is done", () => {
    renderRouter(
      match({ challengeResult: top5Result(), completedPositionCount: 12 }),
    );
    expect(
      screen.getByTestId("challenge-result-continue").textContent,
    ).toContain("إنهاء المباراة");
  });

  it("gives a non-host screen no way to advance the Match", () => {
    renderRouter(match({ challengeResult: top5Result() }), {
      actor: "shared-screen",
    });
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
  });
});

describe("Top 5 reveal", () => {
  const result = top5Result();
  const snapshot = snapshotOf(match({ challengeResult: result }));
  const count = (teamId: string) =>
    screen.getByTestId(`top5-live-count-${teamId}`).dataset.count;

  it("starts with every card face down, no points and no winner", () => {
    render(<Top5ResultReveal result={result} snapshot={snapshot} />);
    for (const entry of ENTRIES) {
      expect(
        screen.getByTestId(`top5-field-${entry.id}`).dataset.revealed,
      ).toBe("false");
    }
    expect(screen.queryByTestId("top5-winner")).toBeNull();
    expect(count(TEAM_A)).toBe("0");
    expect(count(TEAM_B)).toBe("0");
  });

  it("puts each team's cards in its own column, in the order they were dealt", () => {
    render(<Top5ResultReveal result={result} snapshot={snapshot} />);
    const column = screen.getByTestId(`top5-team-column-${TEAM_A}`);
    expect(
      within(column)
        .getAllByTestId(/^top5-field-/)
        .map((node) => node.getAttribute("data-testid")),
    ).toEqual([
      "top5-field-trap-3",
      "top5-field-real-1",
      "top5-field-trap-1",
      "top5-field-real-5",
      "top5-field-real-3",
    ]);
  });

  it("marks each card slipped in by the other team", () => {
    render(<Top5ResultReveal result={result} snapshot={snapshot} />);
    const kept = screen.getByTestId("top5-field-trap-3");
    expect(within(kept).queryByTestId("top5-slipped-tag")).toBeNull();
    // Team A decided, team B holds it: team A slipped it to them.
    const given = screen.getByTestId("top5-field-real-2");
    expect(given.dataset.given).toBe("true");
    expect(within(given).getByTestId("top5-slipped-tag")).toHaveTextContent(
      "مدسوسة",
    );
  });

  it("turns the cards one at a time in deal order and pays only the top 5", async () => {
    vi.useFakeTimers();
    try {
      render(
        <Top5ResultReveal result={result} snapshot={snapshot} stepMs={10} />,
      );
      // Card 1 is an outsider: it turns over and pays nothing.
      await act(async () => {
        vi.advanceTimersByTime(10);
      });
      const first = screen.getByTestId("top5-field-trap-3");
      expect(first.dataset.revealed).toBe("true");
      expect(first.dataset.inTop5).toBe("false");
      expect(screen.getByTestId("top5-reveal-verdict")).toHaveTextContent(
        "برا أفضل 5!",
      );
      expect(count(TEAM_A)).toBe("0");
      // Nothing dealt later has been turned.
      expect(screen.getByTestId("top5-field-real-2").dataset.revealed).toBe(
        "false",
      );

      // Card 2 is in the top 5 and team B holds it: +1 to team B.
      await act(async () => {
        vi.advanceTimersByTime(10);
      });
      const second = screen.getByTestId("top5-field-real-2");
      expect(second.dataset.inTop5).toBe("true");
      expect(screen.getByTestId("top5-reveal-verdict")).toHaveTextContent(
        "من أفضل 5، المركز 2",
      );
      expect(count(TEAM_B)).toBe("1");
      expect(screen.queryByTestId("top5-winner")).toBeNull();

      for (let step = 0; step < 8; step += 1) {
        await act(async () => {
          vi.advanceTimersByTime(10);
        });
      }
      expect(count(TEAM_A)).toBe("3");
      expect(count(TEAM_B)).toBe("2");
      expect(screen.queryByTestId("top5-winner")).toBeNull();
      // One more step: the result.
      await act(async () => {
        vi.advanceTimersByTime(10);
      });
      const winner = screen.getByTestId("top5-winner");
      expect(winner.textContent).toContain("أسود الشمال");
      expect(winner.textContent).toContain("التحدي لكم، ومعه نقطة في المباراة");
      expect(screen.getByTestId("top5-podium-count-1")).toHaveTextContent("3");
      expect(screen.getByTestId("top5-podium-count-2")).toHaveTextContent("2");
    } finally {
      vi.useRealTimers();
    }
  });

  it("says so rather than guessing when the record is unreadable", () => {
    render(
      <Top5ResultReveal
        result={{ ...result, details: { nonsense: true } }}
        snapshot={snapshot}
      />,
    );
    expect(screen.getByTestId("top5-result-unreadable")).toBeTruthy();
  });
});

describe("the Match scoreboard counts challenge wins, not mechanic points", () => {
  it("reads 1-0 after one challenge that finished 3-2 inside itself", () => {
    // The server has already normalised this: one completed challenge, one
    // Match point. The shell simply shows what the Match ledger says, while the
    // result below it still shows the mechanic's own 3-2.
    renderShell(
      match({
        challengeResult: top5Result(),
        matchTotals: [
          { teamId: TEAM_A, signedTotal: 1, displayTotal: 1 },
          { teamId: TEAM_B, signedTotal: 0, displayTotal: 0 },
        ],
      }),
    );
    // The compact header HUD is now the one Match scoreboard; it shows the Match
    // ledger (1-0), while the result panel below still shows the mechanic's 3-2.
    const scores = screen
      .getByTestId("match-score-hud")
      .querySelectorAll(".akwaan-numeral");
    expect([...scores].map((node) => node.textContent)).toEqual(["1", "0"]);
  });

  it("shows the RYO challenge totals and its single Match point separately", () => {
    renderRouter(match({ challengeResult: ryoResult() }));
    // The mechanic's own totals on each team's podium, plain like the
    // reference: no plus sign.
    expect(screen.getByTestId("ryo-mechanic-total-1").textContent).toBe("1");
    expect(screen.getByTestId("ryo-mechanic-total-2").textContent).toBe("2");
    // And the one Match point, stated as its own line.
    expect(screen.getByTestId("ryo-match-point").textContent).toBe(
      "التحدي لكم، ومعه نقطة في المباراة",
    );
  });

  it("states a tied challenge as awarding no Match point", () => {
    const tied = {
      ...ryoResult(),
      winnerTeamId: null,
      tie: true,
      matchPoints: [
        { teamId: TEAM_A, points: 0 },
        { teamId: TEAM_B, points: 0 },
      ],
    };
    renderRouter(match({ challengeResult: tied }));
    expect(screen.getByTestId("ryo-result-recap").dataset.outcome).toBe("tie");
    expect(screen.getByTestId("ryo-result-winner").textContent).toContain(
      "تعادل!",
    );
    expect(screen.getByTestId("ryo-match-point").textContent).toBe(
      "محد قدر على الثاني، وما فيه نقطة هالمرة",
    );
  });
});

describe("RYO result recap", () => {
  it("lists every question with its answer, both teams' parts and the points", () => {
    renderRouter(match({ challengeResult: ryoResult() }));
    const recap = screen.getByTestId("ryo-result-recap");
    expect(within(recap).getAllByTestId(/^ryo-result-item-\d$/)).toHaveLength(3);
    const first = screen.getByTestId("ryo-result-item-0");
    expect(first.textContent).toContain("جاوبوا صح");
    expect(first.textContent).toContain("لا، ما بيطلع صح");
    expect(screen.getByTestId("ryo-result-points-0").textContent).toContain(
      "+1",
    );
    const second = screen.getByTestId("ryo-result-item-1");
    expect(second.textContent).toContain("إيه، بيطلع صح");
    expect(second.textContent).toContain("جاوبوا غلط");
    expect(screen.getByTestId("ryo-result-winner").textContent).toContain(
      "كفو يا صقور الرياض!",
    );
  });

  it("shows every point a question moved, «محد» only when none did, and «ما جاوبوا» / «ما قرروا»", () => {
    const base = ryoResult();
    const items = (base.details.items as Array<Record<string, unknown>>).map(
      (item, index) =>
        index === 0
          ? {
              ...item,
              answerSubmitted: false,
              decisionSubmitted: false,
              selectedAnswer: null,
              correct: false,
              pointsByTeam: { [TEAM_A]: 0, [TEAM_B]: 0 },
            }
          : index === 1
            ? { ...item, pointsByTeam: { [TEAM_A]: -1, [TEAM_B]: 1 } }
            : item,
    );
    renderRouter(
      match({
        challengeResult: { ...base, details: { ...base.details, items } },
      }),
    );
    expect(screen.getByTestId("ryo-result-answer-0").textContent).toContain(
      "ما جاوبوا",
    );
    expect(screen.getByTestId("ryo-result-read-0").textContent).toContain(
      "ما قرروا",
    );
    expect(screen.getByTestId("ryo-result-points-0").textContent).toBe("محد");
    const both = screen.getByTestId("ryo-result-points-1");
    expect(both.textContent).not.toContain("محد");
    expect(
      [...both.querySelectorAll("[data-delta]")].map((chip) =>
        chip.getAttribute("data-delta"),
      ),
    ).toEqual(["-1", "1"]);
  });

  it("keeps a saved result's own points, and names what each read was", () => {
    const base = ryoResult();
    const [first, , third] = base.details.items as Array<
      Record<string, unknown>
    >;
    const items = [
      // Right and read, saved when that paid both teams.
      {
        ...first,
        decision: "steal",
        pointsByTeam: { [TEAM_A]: 1, [TEAM_B]: 1 },
      },
      // Wrong and believed, saved when that paid nobody.
      {
        ...third,
        itemIndex: 1,
        correct: false,
        decision: "steal",
        pointsByTeam: { [TEAM_A]: 0, [TEAM_B]: 0 },
      },
      // The same question now: the point is the answering team's.
      {
        ...third,
        correct: false,
        decision: "steal",
        pointsByTeam: { [TEAM_A]: 1, [TEAM_B]: 0 },
      },
    ];
    renderRouter(
      match({
        challengeResult: { ...base, details: { ...base.details, items } },
      }),
    );
    const points = (index: number) =>
      screen.getByTestId(`ryo-result-points-${index}`);
    expect(points(0).querySelectorAll("[data-delta]")).toHaveLength(2);
    expect(points(1).textContent).toBe("محد");
    expect(points(2).querySelectorAll("[data-delta]")).toHaveLength(1);
    expect(screen.getByTestId("ryo-result-read-0")).toHaveTextContent(
      /قروهم: إيه/,
    );
    expect(screen.getByTestId("ryo-result-read-2")).toHaveTextContent(
      /ما قروهم: إيه/,
    );
    expect(screen.getByTestId("ryo-result-answer-2")).toHaveTextContent(
      "جاوبوا غلط",
    );
  });

  it("raises the winner's podium above the other's, and both alike on a tie", () => {
    const height = (slot: "1" | "2") =>
      (
        screen.getByTestId(`ryo-podium-${slot}`).lastElementChild as HTMLElement
      ).style.minHeight;
    const { unmount } = renderRouter(match({ challengeResult: ryoResult() }));
    expect(screen.getByTestId("ryo-podium-2").dataset.winner).toBe("true");
    expect(height("2")).toBe("236px");
    expect(height("1")).toBe("158px");
    unmount();
    renderRouter(
      match({
        challengeResult: { ...ryoResult(), winnerTeamId: null, tie: true },
      }),
    );
    expect(height("1")).toBe("190px");
    expect(height("2")).toBe("190px");
  });

  it("draws its own canvas with «التحدي الجاي», and «إنهاء المباراة» at the end", () => {
    const { unmount } = renderRouter(match({ challengeResult: ryoResult() }));
    expect(screen.queryByTestId("challenge-result-header")).toBeNull();
    expect(screen.getByTestId("challenge-result-continue")).toHaveTextContent(
      "التحدي الجاي",
    );
    expect(screen.queryByText("قائد الفريق الثاني يختار")).toBeNull();
    unmount();
    renderRouter(
      match({ challengeResult: ryoResult(), completedPositionCount: 12 }),
    );
    expect(screen.getByTestId("challenge-result-continue")).toHaveTextContent(
      "إنهاء المباراة",
    );
  });
});

describe("Moving XO result recap", () => {
  it("preserves the authoritative no-winner exhaustion result", () => {
    renderRouter(
      match({
        challengeResult: top5Result({
          challengeKey: "moving-xo",
          challengeName: "Moving XO",
          winnerTeamId: null,
          tie: true,
          matchPoints: [
            { teamId: TEAM_A, points: 0 },
            { teamId: TEAM_B, points: 0 },
          ],
          details: { endedBy: "content-exhausted" },
        }),
      }),
    );
    expect(screen.getByTestId("moving-xo-result-recap")).toHaveTextContent(
      "انتهت الألغاز المتاحة لهذا التحدي، وتنتهي الجولة بدون فائز.",
    );
  });

  it("names the winner and how many each team answered right", () => {
    renderRouter(
      match({
        challengeResult: top5Result({
          challengeKey: "moving-xo",
          challengeName: "Moving XO",
          winnerTeamId: TEAM_A,
          tie: false,
          matchPoints: [
            { teamId: TEAM_A, points: 1 },
            { teamId: TEAM_B, points: 0 },
          ],
          details: {
            endedBy: "win",
            correctByTeam: { [TEAM_A]: 5, [TEAM_B]: 4 },
          },
        }),
      }),
    );
    const recap = screen.getByTestId("moving-xo-result-recap");
    expect(recap).toHaveAttribute("data-outcome", "win");
    expect(recap).toHaveTextContent("كفو يا");
    expect(recap).toHaveTextContent("كمّلوا 3 على خط");
    expect(recap).toHaveTextContent("جاوبوا 5 صح");
    expect(recap).toHaveTextContent("جاوبوا 4 صح");
  });
});

describe("خمّن المخفي result recap", () => {
  const rounds = [
    {
      roundIndex: 0,
      outcome: "won",
      animalId: "camel",
      nameAr: "الجمل",
      winnerTeamId: TEAM_A,
      points: 3,
      guessesUsed: 2,
    },
    {
      roundIndex: 1,
      outcome: "exhausted",
      animalId: "shark",
      nameAr: "القرش",
      winnerTeamId: null,
      points: 0,
      guessesUsed: 8,
    },
  ];

  it("shows each round's animal and who found it", () => {
    renderRouter(
      match({
        challengeResult: top5Result({
          challengeKey: "qassa-athar",
          challengeName: "خمّن المخفي",
          winnerTeamId: TEAM_A,
          tie: false,
          matchPoints: [
            { teamId: TEAM_A, points: 1 },
            { teamId: TEAM_B, points: 0 },
          ],
          details: { tie: false, totals: { [TEAM_A]: 3, [TEAM_B]: 0 }, rounds },
        }),
      }),
    );
    expect(screen.getByTestId("qassa-athar-result-round-0")).toHaveTextContent(
      "الجمل",
    );
    expect(screen.getByTestId("qassa-athar-result-round-0")).toHaveTextContent(
      "من التخمين 2",
    );
    expect(screen.getByTestId("qassa-athar-result-round-1")).toHaveTextContent(
      "محد عرفه",
    );
  });
});

describe("phone lifecycle across a challenge result", () => {
  it("shows one combined result and waiting screen, and no board", () => {
    renderRouter(match({ challengeResult: top5Result() }), {
      actor: "participant",
      participantId: "p-a1",
    });
    const waiting = screen.getByTestId("participant-waiting");
    expect(waiting.dataset.showingResult).toBe("true");
    expect(waiting.textContent).toContain("انتهى التحدي");
    expect(waiting.textContent).toContain("أسود الشمال");
    expect(waiting.textContent).toContain("بانتظار التحدي الجاي");
    // No board, no result page of its own, and nothing to press.
    expect(screen.queryByTestId("unified-board")).toBeNull();
    expect(screen.queryByTestId("unified-challenge-result")).toBeNull();
    expect(screen.queryByTestId("challenge-result-continue")).toBeNull();
  });

  it("stays on the same waiting screen when the Match returns to its board", () => {
    renderRouter(match({ stage: "board" }), {
      actor: "participant",
      participantId: "p-a1",
    });
    const waiting = screen.getByTestId("participant-waiting");
    expect(waiting.dataset.showingResult).toBe("false");
    expect(waiting.textContent).toContain("ما فيه تحدي يحتاج الجوال");
  });

  it("says the Match is over when it is", () => {
    renderRouter(match({ stage: "match_complete" }), {
      actor: "participant",
      participantId: "p-a1",
    });
    expect(
      screen.getByTestId("participant-waiting").dataset.matchComplete,
    ).toBe("true");
  });
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SAMPLE_TOP5_TUTORIAL_SCENARIO,
  top5DemoRound,
} from "@/features/challenge-explainer";
import { Top5Panel } from "@/features/live-game-session/components/top5-panel";
import {
  readTop5Traps,
  top5PlantButton,
} from "@/features/live-game-session/components/top5-traps-view-model";
import { copyStandsUp } from "@/features/live-game-session/far/far-view";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import {
  CHALLENGE_CARD_CAPTIONS,
  challengeCardCopy,
} from "@/features/live-game-session/match/challenge-card.presentation";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  Top5TrapsResult,
  parseTop5TrapsDetails,
} from "@/features/live-game-session/match/components/top5-traps-result";
import {
  actingPlayerOf,
  phoneCanAct,
} from "@/features/live-game-session/match/phone-turn";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

/** «ازرعوا الفخ» on the room's screen, on every phone, and at the end. */

const NOW = Date.parse("2026-01-01T00:00:10.000Z");
const at = (ms: number) => new Date(NOW + ms).toISOString();
const A = "team-alpha";
const B = "team-beta";
const TEAMS = [
  { id: A, name: "أسود الشمال", active: true },
  { id: B, name: "صقور الرياض", active: true },
];
const OLD_WORDS = /تحتفظ|احتفظ|دسّ|تدسّ|أماكن|بطاقة|بطاقات/;

type State = Record<string, unknown>;
const names = (over: Record<string, State> = {}) =>
  JSON.stringify(
    Array.from({ length: 10 }, (_, index) => ({
      id: `c${index + 1}`,
      label: `اسم ${index + 1}`,
      ...over[`c${index + 1}`],
    })),
  );
const state = (phase: string, over: State = {}): State => ({
  rules: "traps",
  phase,
  topicIndex: 0,
  topicCount: 2,
  title: "أكثر 5 هدافين",
  entriesJson: names(),
  turnTeamId: A,
  pickerParticipantId: null,
  plantedTeamIdsJson: "[]",
  scoresJson: JSON.stringify({ [A]: 0, [B]: 0 }),
  remaining: 5,
  deadlineAt: at(18_000),
  ...over,
});
const own = (traps: string[], over: State = {}): State => ({
  ownTrapsJson: JSON.stringify(traps),
  planterParticipantId: "p-a",
  isAssignedActor: true,
  ...over,
});
const caught = {
  entriesJson: names({ c6: { kind: "trap", teamId: B } }),
  lastOpeningJson: JSON.stringify({
    entryId: "c6",
    teamId: B,
    kind: "trap",
    points: 2,
    pointsTeamId: A,
  }),
  scoresJson: JSON.stringify({ [A]: 2, [B]: 0 }),
};

const command = vi.fn();
const tree = (
  modeState: State,
  phone?: string,
  { alone = false, now = NOW }: { alone?: boolean; now?: number } = {},
) => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot: {
          sessionId: "s",
          revision: 1,
          serverTimestamp: at(0),
          teams: TEAMS,
          ...(alone ? { screens: "phones" } : {}),
          participants: [
            { id: "p-a", displayName: "نورة", teamId: A, role: "player" },
            { id: "p-a2", displayName: "سارة", teamId: A, role: "player" },
            { id: "p-b", displayName: "فهد", teamId: B, role: "player" },
          ],
          availableActions: [],
        },
        connection: "connected",
        snapshotReceivedAtMs: NOW,
        gameplayCommand: command,
        resync: vi.fn(),
      } as never
    }
  >
    <LiveSessionClockContext.Provider value={now}>
      {(() => {
        const panel = (
          <Top5Panel
            runtime={
              {
                runtimeId: "r",
                sessionId: "s",
                mode: { key: "top-5", version: 2 },
                status: "round-active",
                revision: 1,
                availableActions: [],
                modeState,
                activeRound: { id: "round", status: "active", modeState },
              } as never
            }
          />
        );
        return phone ? (
          <MobileGameplayShell participantId={phone}>
            {panel}
          </MobileGameplayShell>
        ) : (
          panel
        );
      })()}
    </LiveSessionClockContext.Provider>
  </LiveSessionContext.Provider>
);
const press = (label: string) =>
  fireEvent.click(
    screen.getByRole("button", { name: new RegExp(`^${label}(?!\\d)`) }),
  );

afterEach(() => {
  command.mockReset();
  vi.useRealTimers();
});

describe("planting", () => {
  it("counts the button down and sends each choice, then plants", () => {
    const view = render(tree(state("planting", own([])), "p-a"));
    const button = () => screen.getByTestId("top5-plant-button");
    expect(button()).toBeDisabled();
    expect(button()).toHaveTextContent("باقي 3 أفخاخ");
    press("اسم 6");
    expect(button()).toHaveTextContent("باقي فخّين");
    expect(command).toHaveBeenLastCalledWith("gameplay-command", {
      roundId: "round",
      commandType: "set-top5-traps",
      payload: { topicIndex: 0, trapIds: "c6" },
    });
    // The next choices wait for that one to land, then go together.
    press("اسم 7");
    press("اسم 8");
    expect(button()).toHaveTextContent("ازرعوهم");
    expect(command).toHaveBeenCalledTimes(1);
    view.rerender(tree(state("planting", own(["c6"])), "p-a"));
    expect(command).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({
        payload: { topicIndex: 0, trapIds: "c6,c7,c8" },
      }),
    );
    // A fourth is not taken; the three stay.
    press("اسم 9");
    expect(button()).toHaveTextContent("ازرعوهم");
    fireEvent.click(button());
    fireEvent.click(button());
    const planted = command.mock.calls.filter(
      ([, body]) => body.commandType === "plant-top5-traps",
    );
    expect(planted).toHaveLength(1);
    expect(planted[0]![1].payload).toEqual({
      topicIndex: 0,
      trapIds: "c6,c7,c8",
    });
  });

  it("opens again after a refresh with what the server kept", () => {
    render(tree(state("planting", own(["c2", "c4"])), "p-a"));
    expect(screen.getByTestId("top5-plant-button")).toHaveTextContent(
      "باقي فخ واحد",
    );
    expect(screen.getAllByText("هنا الفخ")).toHaveLength(2);
    expect(command).not.toHaveBeenCalled();
  });

  it("shows a teammate the same traps, with nothing to press", () => {
    render(
      tree(state("planting", own(["c2"], { isAssignedActor: false })), "p-a2"),
    );
    expect(screen.getByText("هنا الفخ")).toBeInTheDocument();
    expect(screen.getByTestId("top5-who")).toHaveTextContent(
      "الاختيار عند نورة",
    );
    expect(screen.queryByTestId("top5-plant-button")).toBeNull();
    expect(
      within(screen.getByTestId("top5-names")).queryAllByRole("button"),
    ).toHaveLength(0);
  });

  it("waits for the other side once its own are down", () => {
    render(
      tree(
        state("planting", {
          ...own(["c2", "c4", "c6"]),
          plantedTeamIdsJson: JSON.stringify([A]),
        }),
        "p-a",
      ),
    );
    expect(screen.getByTestId("top5-planted")).toHaveTextContent("صقور الرياض");
    expect(screen.queryByText("فخّكم")).toBeNull();
    fireEvent.click(screen.getByTestId("top5-show-traps"));
    expect(screen.getAllByText("فخّكم")).toHaveLength(3);
  });

  it.each([
    [0, "باقي 3 أفخاخ"],
    [1, "باقي فخّين"],
    [2, "باقي فخ واحد"],
    [3, "ازرعوهم"],
  ])("%i chosen: %s", (count, words) => {
    expect(top5PlantButton(count)).toBe(words);
  });
});

describe("a turn", () => {
  const turn = (over: State = {}) =>
    state("picking", { pickerParticipantId: "p-a", ...over });

  it("opens one name with one press, and only one", () => {
    render(tree(turn(own(["c6"])), "p-a"));
    expect(screen.getByText("مين من الخمسة؟")).toBeInTheDocument();
    press("اسم 3");
    press("اسم 4");
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round",
      commandType: "pick-top5-name",
      payload: { topicIndex: 0, entryId: "c3" },
    });
  });

  it("keeps its own traps hidden until they are asked for", () => {
    render(tree(turn(own(["c6"])), "p-a"));
    expect(screen.queryByText("فخّكم")).toBeNull();
    fireEvent.click(screen.getByTestId("top5-show-traps"));
    expect(screen.getByText("فخّكم")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("top5-show-traps"));
    expect(screen.queryByText("فخّكم")).toBeNull();
  });

  it("tells the other side whose turn it is, with nothing to press", () => {
    render(tree(turn(own(["c7"], { isAssignedActor: false })), "p-b"));
    const page = screen.getByTestId("top5-turn");
    expect(page).toHaveAttribute("data-own", "false");
    expect(page).toHaveTextContent("دورهم");
    expect(page).toHaveTextContent("الاختيار عند نورة");
    expect(
      within(screen.getByTestId("top5-names")).queryAllByRole("button"),
    ).toHaveLength(0);
  });

  it("lets a teammate choose once the holder has been away a while", () => {
    const away = turn({
      ...own(["c6"], { isAssignedActor: false }),
      pickerStandInAt: at(-100),
    });
    render(tree(away, "p-a2"));
    press("اسم 3");
    expect(command).toHaveBeenCalledTimes(1);
  });

  it("does not open a name that is open already", () => {
    render(
      tree(
        turn({
          ...own([]),
          entriesJson: names({
            c1: { kind: "real", teamId: B, rank: 1, valueLabel: "90 هدف" },
          }),
        }),
        "p-a",
      ),
    );
    expect(screen.queryByRole("button", { name: /^اسم 1 *الأول/ })).toBeNull();
    expect(screen.getByTestId("top5-names")).toHaveTextContent("90 هدف");
  });
});

describe("what a name was", () => {
  it.each([
    ["p-b", "caught"],
    ["p-a", "catch"],
  ])("%s sees the trap as %s", (who, result) => {
    render(
      tree(state("reveal", { ...caught, turnTeamId: B, ...own([]) }), who),
    );
    const page = screen.getByTestId("top5-trapped");
    expect(page).toHaveAttribute("data-result", result);
    expect(page).toHaveTextContent("أسود الشمال صاد صقور الرياض!");
    expect(page).toHaveTextContent("نقطتين");
  });

  it("the room's screen says it over the names", () => {
    render(tree(state("reveal", { ...caught, turnTeamId: B })));
    const call = screen.getByTestId("top5-trap-call");
    expect(call).toHaveTextContent("فخ!");
    expect(call).toHaveTextContent("أسود الشمال صاد صقور الرياض!");
    expect(screen.getByTestId("top5-score-1")).toHaveTextContent("2");
  });

  it("a plain miss is called wrong, with no trap in it", () => {
    render(
      tree(
        state("reveal", {
          entriesJson: names({ c9: { kind: "wrong", teamId: A } }),
          lastOpeningJson: JSON.stringify({
            entryId: "c9",
            teamId: A,
            kind: "wrong",
            points: 0,
            pointsTeamId: null,
          }),
        }),
      ),
    );
    const call = screen.getByTestId("top5-wrong-call");
    expect(call).toHaveTextContent("غلط!");
    expect(call).toHaveTextContent("بس ما عليه فخ");
    expect(within(call).queryByTestId("top5-trap")).toBeNull();
  });
});

describe("the room's screen", () => {
  it("shows ten names, whose turn it is and how many are left", () => {
    render(
      tree(state("picking", { remaining: 3, pickerParticipantId: "p-a" })),
    );
    expect(screen.getAllByTestId("top5-name")).toHaveLength(10);
    expect(screen.getByTestId("top5-team-1")).toHaveAttribute(
      "data-on",
      "true",
    );
    expect(screen.getByTestId("top5-team-2")).toHaveAttribute(
      "data-on",
      "false",
    );
    expect(screen.getByTestId("top5-line")).toHaveTextContent(
      "باقي 3 من الخمسة",
    );
  });

  it("says only that a team has planted, and draws no trap", () => {
    render(
      tree(state("planting", { plantedTeamIdsJson: JSON.stringify([B]) })),
    );
    expect(screen.getByTestId("top5-team-2")).toHaveTextContent(
      "الأفخاخ جاهزة",
    );
    expect(screen.queryByTestId("top5-trap")).toBeNull();
  });

  it("shows both teams' traps on the names when the topic is over", () => {
    render(
      tree(
        state("topic-end", {
          remaining: 0,
          lastTopic: false,
          scoresJson: JSON.stringify({ [A]: 5, [B]: 2 }),
          topicResultJson: JSON.stringify({
            traps: { [A]: ["c6", "c7"], [B]: ["c7", "c1"] },
            scores: { [A]: 5, [B]: 2 },
            entries: JSON.parse(names({ c1: { rank: 1 } })),
          }),
        }),
      ),
    );
    expect(screen.getAllByRole("img", { name: "فخ أسود الشمال" })).toHaveLength(
      2,
    );
    expect(screen.getAllByRole("img", { name: "فخ صقور الرياض" })).toHaveLength(
      2,
    );
    expect(screen.getByTestId("top5-line")).toHaveTextContent("أسود الشمال");
  });

  // Safari gives an `<svg>` with no width of its own all the room there is, and
  // the trap covered the names on a real iPhone. Chromium hid it.
  it("gives every trap on the phone's end screen a width of its own", () => {
    render(
      tree(
        state("topic-end", {
          remaining: 0,
          lastTopic: true,
          scoresJson: JSON.stringify({ [A]: 5, [B]: 2 }),
          topicResultJson: JSON.stringify({
            traps: { [A]: ["c6", "c7"], [B]: ["c7", "c1"] },
            scores: { [A]: 5, [B]: 2 },
            entries: JSON.parse(names({ c1: { rank: 1 } })),
          }),
        }),
        "p-a",
      ),
    );
    const traps = screen.getAllByTestId("top5-trap");
    expect(traps.length).toBeGreaterThan(0);
    for (const trap of traps) {
      expect(Number(trap.getAttribute("width"))).toBeGreaterThan(0);
    }
  });
});

describe("two phones and no TV", () => {
  it("shows the points of the challenge and speaks to one player", () => {
    const view = render(
      tree(
        state("picking", { pickerParticipantId: "p-a", ...own([]) }),
        "p-a",
        {
          alone: true,
        },
      ),
    );
    expect(screen.getByTestId("top5-phone-scores")).toBeInTheDocument();
    view.unmount();
    render(
      tree(state("reveal", { ...caught, turnTeamId: B, ...own([]) }), "p-b", {
        alone: true,
      }),
    );
    expect(screen.getByTestId("top5-trapped")).toHaveTextContent("طحتوا في فخ");
  });
});

describe("the record at the end", () => {
  const result = (details: State) =>
    ({
      id: "r",
      challengeKey: "top-5",
      winnerTeamId: A,
      tie: false,
      matchPoints: [{ teamId: A, points: 1 }],
      details,
    }) as unknown as MatchChallengeResult;
  const details: State = {
    rules: "traps",
    topics: [
      { title: "الأول", scores: { [A]: 5, [B]: 4 } },
      { title: "الثاني", scores: { [A]: 6, [B]: 3 } },
    ],
    totals: { [A]: 11, [B]: 7 },
    decidedBy: "points",
  };

  it("lists each topic and its points", () => {
    vi.useFakeTimers();
    render(
      <Top5TrapsResult
        result={result(details)}
        details={parseTop5TrapsDetails(details)!}
        snapshot={
          { teams: TEAMS, participants: [] } as unknown as LiveSessionSnapshot
        }
        sound={false}
      />,
    );
    act(() => void vi.advanceTimersByTime(20_000));
    const topics = screen.getAllByTestId("top5-result-topic");
    expect(topics).toHaveLength(2);
    expect(topics[1]).toHaveTextContent("الثاني");
    expect(
      within(topics[1]!).getByLabelText("أسود الشمال: 6"),
    ).toBeInTheDocument();
  });

  it("leaves a record of the earlier rules to its own screen", () => {
    expect(parseTop5TrapsDetails({ ownership: [] })).toBeUndefined();
    expect(parseTop5TrapsDetails(undefined)).toBeUndefined();
    expect(parseTop5TrapsDetails({ rules: "traps" })).toEqual({
      topics: [],
      totals: {},
      byLastTopic: false,
    });
  });
});

describe("what is said before the challenge", () => {
  it("teaches the traps and nothing of the earlier rules", () => {
    const words = [
      ...Object.values(CHALLENGE_CARD_CAPTIONS["top-5"]!),
      ...Object.values(challengeCardCopy("top-5")!),
    ].join(" ");
    expect(words).toContain("3 أفخاخ");
    expect(words).not.toMatch(OLD_WORDS);
  });

  it.each(["team-a", "team-b"] as const)(
    "the lesson's round: %s starts, catches the other and wins",
    (startingTeam) => {
      const round = top5DemoRound({
        ...SAMPLE_TOP5_TUTORIAL_SCENARIO,
        startingTeam,
      });
      expect(round.opened.slice(0, 2).map((one) => one.kind)).toEqual([
        "real",
        "trap",
      ]);
      expect(round.opened.filter((one) => one.kind === "real")).toHaveLength(5);
      expect(round.scores[startingTeam]).toBeGreaterThan(
        round.scores[round.second],
      );
    },
  );
});

it("reads a state with parts missing without failing", () => {
  expect(() =>
    readTop5Traps({ rules: "traps", phase: "picking" }),
  ).not.toThrow();
  expect(() =>
    readTop5Traps({ phase: "planting", entriesJson: "not json" }),
  ).not.toThrow();
});

describe("whose phone is called, and what a far phone shows", () => {
  const gameplay = (modeState: State) =>
    ({
      mode: { key: "top-5", version: 2 },
      status: "round-active",
      availableActions: ["mode:pick-top5-name", "mode:set-top5-traps"],
      modeState,
      activeRound: { id: "round", status: "active", modeState: {} },
    }) as never;

  it("calls the phone that holds the action, not its teammate", () => {
    expect(phoneCanAct(gameplay(state("picking", own([]))))).toBe(true);
    expect(
      phoneCanAct(
        gameplay(state("picking", own([], { isAssignedActor: false }))),
      ),
    ).toBe(false);
    expect(actingPlayerOf(gameplay(state("planting")))).toBeUndefined();
    expect(
      actingPlayerOf(gameplay(state("picking", { pickerParticipantId: "p-a" })))
        ?.participantId,
    ).toBe("p-a");
  });

  it.each([
    ["planting", {}, false],
    ["planting", { plantedTeamIdsJson: JSON.stringify([A]) }, false],
    ["picking", { turnTeamId: A }, false],
    ["picking", { turnTeamId: B }, false],
    ["suspense", {}, true],
    ["reveal", {}, true],
    ["topic-end", {}, true],
  ] as const)(
    "in %s %j the copy of the TV stands up: %s",
    (phase, over, up) => {
      const snapshot = {
        status: "active",
        match: { stage: { key: "challenge" } },
        participants: [{ id: "p-a", teamId: A }],
        gameplay: gameplay(state(phase, over)),
      } as unknown as LiveSessionSnapshot;
      expect(copyStandsUp(snapshot, { participantId: "p-a" })).toBe(up);
    },
  );
});

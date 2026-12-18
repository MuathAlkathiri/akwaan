import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MarhalaResultRecap } from "@/features/live-game-session/match/components/marhala-result-recap";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";

/**
 * How a "المرحلة" race is recorded once it is over.
 *
 * Two endings that must not look alike. A finish is a win on the board. Running out
 * of unseen questions is neither a loss nor a tie: nobody reached the end, no
 * reward was given, and the room deserves to be told that in words rather than
 * shown a scoreless draw and left to guess.
 */

const snapshot = {
  sessionId: "session-1",
  teams: [
    { id: "team-alpha", name: "ألفا" },
    { id: "team-beta", name: "بيتا" },
  ],
} as unknown as LiveSessionSnapshot;

const result = (
  overrides: Partial<MatchChallengeResult> = {},
): MatchChallengeResult =>
  ({
    id: "result-1",
    positionKey: "0:slot_4",
    occurrenceIndex: 0,
    slotKey: "slot_4",
    worldId: "world-video-games",
    worldName: "فيديو قيمز",
    challengeTypeId: "ct-marhala",
    challengeKey: "marhala",
    challengeName: "المرحلة",
    selectedScopeIds: [],
    winnerTeamId: "team-alpha",
    matchPoints: [
      { teamId: "team-alpha", points: 1 },
      { teamId: "team-beta", points: 0 },
    ],
    tie: false,
    double: { consumedTeamIds: [], appliedTeamId: null },
    details: {
      endedBy: "finish",
      positions: { "team-alpha": 21, "team-beta": 9 },
      turnsPlayed: 7,
    },
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:05:00.000Z",
    ...overrides,
  }) as unknown as MatchChallengeResult;

describe("a race that was won", () => {
  it("names the winning team", () => {
    render(<MarhalaResultRecap result={result()} snapshot={snapshot} />);
    const recap = screen.getByTestId("marhala-result-recap");
    expect(recap).toHaveAttribute("data-outcome", "win");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "كفو يا ألفا!",
    );
  });

  it("stands both teams on the podium at their stations", () => {
    render(<MarhalaResultRecap result={result()} snapshot={snapshot} />);
    expect(screen.getByTestId("marhala-station-1")).toHaveTextContent("21");
    expect(screen.getByTestId("marhala-station-2")).toHaveTextContent("9");
  });

  it("reads the winner's station as the finish rather than as a number", () => {
    render(<MarhalaResultRecap result={result()} snapshot={snapshot} />);
    expect(screen.getByTestId("marhala-result-team-1")).toHaveTextContent(
      "وصلوا النهاية",
    );
    expect(screen.getByTestId("marhala-result-team-2")).toHaveTextContent(
      "وقفوا عند 9",
    );
  });

  it("keeps the Match reward separate from board progress", () => {
    render(<MarhalaResultRecap result={result()} snapshot={snapshot} />);
    expect(screen.getByTestId("marhala-result-recap")).toHaveTextContent(
      "التحدي لكم، ومعه نقطة في المباراة",
    );
  });
});

describe("a race that ran out of questions", () => {
  const exhausted = () =>
    result({
      winnerTeamId: null,
      matchPoints: [
        { teamId: "team-alpha", points: 0 },
        { teamId: "team-beta", points: 0 },
      ],
      details: {
        endedBy: "content-exhausted",
        positions: { "team-alpha": 7, "team-beta": 5 },
        turnsPlayed: 4,
      },
    } as Partial<MatchChallengeResult>);

  it("says the questions ran out, and that nobody got a point", () => {
    render(<MarhalaResultRecap result={exhausted()} snapshot={snapshot} />);
    const recap = screen.getByTestId("marhala-result-recap");
    expect(recap).toHaveAttribute("data-outcome", "exhausted");
    expect(recap).toHaveTextContent("خلصت الأسئلة!");
    expect(recap).toHaveTextContent("محد وصل النهاية، وما فيه نقطة هالمرة");
    expect(recap).not.toHaveTextContent("كفو");
  });

  it("still shows where both teams stopped", () => {
    render(<MarhalaResultRecap result={exhausted()} snapshot={snapshot} />);
    expect(screen.getByTestId("marhala-result-team-1")).toHaveTextContent(
      "وقفوا عند 7",
    );
    expect(screen.getByTestId("marhala-result-team-2")).toHaveTextContent(
      "وقفوا عند 5",
    );
  });

  it("never looks like an error and never leaks a technical label", () => {
    render(<MarhalaResultRecap result={exhausted()} snapshot={snapshot} />);
    const text = screen.getByTestId("marhala-result-recap").textContent ?? "";
    for (const leak of [
      "content-exhausted",
      "endedBy",
      "winnerTeamId",
      "challenge.win",
      "MATCH_CONTENT_EXHAUSTED_FOR_ACCOUNT",
      "null",
    ]) {
      expect(text).not.toContain(leak);
    }
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("a result whose details never arrived", () => {
  it("falls back to the start station rather than rendering nothing", () => {
    render(
      <MarhalaResultRecap
        result={result({ details: {} } as Partial<MatchChallengeResult>)}
        snapshot={snapshot}
      />,
    );
    expect(screen.getByTestId("marhala-result-recap")).toHaveAttribute(
      "data-outcome",
      "win",
    );
    expect(screen.getByTestId("marhala-station-1")).toHaveTextContent("1");
  });
});

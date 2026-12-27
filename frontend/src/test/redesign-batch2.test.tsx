import { act, fireEvent, render, screen } from "@testing-library/react";
import { personPhrase } from "@/features/live-game-session/match/person-phrases";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import {
  CHALLENGE_COUNT_MS,
  challengeCountWindow,
} from "@/features/live-game-session/match/components/stage/challenge-count";
import {
  closestAnswerLabel,
  closestMarkers,
  closestTieOf,
  navigatorName,
  type ClosestRevealResult,
} from "@/features/live-game-session/components/closest-view-model";
import {
  canPickHere,
  canStartHere,
  isPickable,
  readPicker,
  startBlockedLine,
} from "@/features/live-game-session/match/next-pick";
import { NextPickPhone } from "@/features/live-game-session/match/components/next-pick-phone";
import { usePhonePickerStart } from "@/features/live-game-session/match/components/next-pick-stage";
import type { UnifiedBoardPosition } from "@/features/live-game-session/match/types";

/**
 * Redesign batch 2: the count before a first question (Bomb, مين أقرب),
 * مين أقرب's reveal copy, and picking/starting the next challenge from a phone.
 */

const NOW = Date.parse("2026-12-18T18:00:00.000Z");
const iso = (ms: number) => new Date(NOW + ms).toISOString();

describe("the shared count before a first question", () => {
  it("is the empty disc before the count, then 3·2·1, then gone", () => {
    const visibleFrom = iso(CHALLENGE_COUNT_MS + 600);
    const before = challengeCountWindow({ visibleFrom, serverNowMs: NOW });
    expect(before?.before).toBe(true);
    expect(before?.step).toBeUndefined();

    const during = challengeCountWindow({
      visibleFrom,
      serverNowMs: NOW + 600 + 700,
    });
    expect(during?.before).toBe(false);
    expect(during?.step).toBe(1);

    expect(
      challengeCountWindow({
        visibleFrom,
        serverNowMs: NOW + CHALLENGE_COUNT_MS + 600,
      }),
    ).toBeUndefined();
  });

  it("has no count without a visibleFrom (later questions)", () => {
    expect(
      challengeCountWindow({ visibleFrom: null, serverNowMs: NOW }),
    ).toBeUndefined();
    expect(
      challengeCountWindow({ visibleFrom: undefined, serverNowMs: NOW }),
    ).toBeUndefined();
    expect(
      challengeCountWindow({ visibleFrom: "nonsense", serverNowMs: NOW }),
    ).toBeUndefined();
  });
});

const result = (over: Partial<ClosestRevealResult> = {}): ClosestRevealResult =>
  ({
    winnerTeamId: "team-b",
    tie: false,
    decidedBy: "distance",
    answers: { "team-a": 30, "team-b": 22 },
    distances: { "team-a": 7, "team-b": 1 },
    correctValue: 23,
    ...over,
  }) as ClosestRevealResult;
const names = (id: string) => (id === "team-a" ? "أسود الشمال" : "صقور الرياض");

describe("مين أقرب reveal copy", () => {
  it("says who was faster only when equal distance was decided by the first answer", () => {
    expect(closestTieOf(result({ decidedBy: "first-answer" }), names)).toBe(
      "نفس المسافة، بس صقور الرياض أسرع!",
    );
    expect(closestTieOf(result(), names)).toBeUndefined();
  });

  it("keeps a voice-mimic tie a tie", () => {
    expect(
      closestTieOf(
        result({ tie: true, winnerTeamId: null, decidedBy: "first-answer" }),
        names,
      ),
    ).toBeUndefined();
  });

  it("shows the answer's name only when the server sends one", () => {
    expect(closestAnswerLabel(result({ answerLabel: "22 فبراير" }))).toBe(
      "22 فبراير",
    );
    expect(closestAnswerLabel(result())).toBeUndefined();
    expect(closestAnswerLabel(result({ answerLabel: "   " }))).toBeUndefined();
    expect(closestAnswerLabel(undefined)).toBeUndefined();
  });

  it("never places another team's pointer before the reveal", () => {
    expect(
      closestMarkers({
        result: undefined,
        teamIds: ["team-a", "team-b"],
        min: 0,
        max: 100,
      }),
    ).toEqual([]);
    expect(
      closestMarkers({
        result: null,
        teamIds: ["team-a", "team-b"],
        min: 0,
        max: 100,
      }),
    ).toEqual([]);
    const markers = closestMarkers({
      result: result(),
      teamIds: ["team-a", "team-b"],
      min: 0,
      max: 100,
    });
    expect(markers.map((marker) => [marker.teamId, marker.winner])).toEqual([
      ["team-a", false],
      ["team-b", true],
    ]);
  });

  it("names who moves on: the captain by role, anyone else by name", () => {
    const captain = {
      teamId: "team-a",
      participantId: "p-a1",
      isCaptain: true,
    };
    const player = {
      teamId: "team-a",
      participantId: "p-a2",
      isCaptain: false,
    };
    expect(
      navigatorName(captain, { teamName: "أسود الشمال", displayName: "محمد" }),
    ).toBe("محمد");
    // «قائد» only where this screen does not have the captain's name.
    expect(
      navigatorName(captain, { teamName: "أسود الشمال", displayName: undefined }),
    ).toBe("قائد أسود الشمال");
    expect(
      navigatorName(player, { teamName: "أسود الشمال", displayName: "سارة" }),
    ).toBe("سارة");
    expect(personPhrase("moving", "سارة")).toBe("الانتقال عند سارة");
  });
});

describe("picking the next challenge from a phone", () => {
  it("names the picker the same way on the TV and on the other phones", () => {
    expect(personPhrase("pick", "نورة")).toBe("اختيار التحدي الجاي عند نورة");
  });

  it("reads the server's picker and actions, never its own rule", () => {
    expect(readPicker(undefined)).toBeUndefined();
    expect(readPicker({ unified: { picker: null } } as never)).toBeNull();
    expect(
      readPicker({
        unified: {
          picker: { participantId: "p-b1", teamId: "team-b", isCaptain: true },
        },
      } as never),
    ).toEqual({ participantId: "p-b1", teamId: "team-b", isCaptain: true });
    expect(canPickHere({ availableActions: ["match:pick-challenge"] })).toBe(
      true,
    );
    expect(canPickHere({ availableActions: [] })).toBe(false);
    expect(canStartHere({ availableActions: ["match:start-challenge"] })).toBe(
      true,
    );
  });

  it("explains a start held back by a team with nobody connected", () => {
    expect(
      startBlockedLine([
        { code: "TEAM_NEEDS_MORE_PLAYERS", teamName: "صقور الرياض" },
      ]),
    ).toBe("ننتظر لاعب من صقور الرياض");
    expect(startBlockedLine([])).toBeUndefined();
  });

  const position = (
    key: string,
    over: Partial<UnifiedBoardPosition> = {},
  ): UnifiedBoardPosition =>
    ({
      positionKey: key,
      occurrenceIndex: 0,
      worldId: "w",
      worldName: "الألغاز",
      slotKey: `slot_${key}`,
      challengeTypeId: "t",
      challengeKey: "bomb",
      challengeName: `تحدي ${key}`,
      requiresPhones: true,
      launchability: "launchable",
      status: "available",
      ...over,
    }) as UnifiedBoardPosition;

  it("draws played and unavailable challenges dotted and unpressable", () => {
    const positions = [
      position("1"),
      position("2", { status: "completed" }),
      position("3", { contentSpent: true }),
      position("4", {
        status: "unavailable",
        unavailableReason: "content_short",
      }),
    ];
    expect(positions.map(isPickable)).toEqual([true, false, false, false]);
    const onPick = vi.fn();
    render(
      <NextPickPhone
        groups={[{ occurrenceIndex: 0, worldName: "الألغاز", positions }]}
        onPick={onPick}
      />,
    );
    expect(screen.getByRole("heading", { name: "اختاروا التحدي الجاي" })).toBeInTheDocument();
    const buttons = screen.getAllByTestId("next-pick-option");
    expect(
      buttons.map((button) => (button as HTMLButtonElement).disabled),
    ).toEqual([false, true, true, true]);
    fireEvent.click(buttons[1]!);
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(buttons[0]!);
    expect(onPick).toHaveBeenCalledWith(expect.anything(), "1");
  });

  it("locks every card while one pick is on its way", () => {
    render(
      <NextPickPhone
        groups={[
          {
            occurrenceIndex: 0,
            worldName: "الألغاز",
            positions: [position("1"), position("2")],
          },
        ]}
        pendingKey="1"
        onPick={vi.fn()}
      />,
    );
    for (const button of screen.getAllByTestId("next-pick-option")) {
      expect(button).toBeDisabled();
    }
  });
});

function StartHost({ participantId }: { participantId: string }) {
  return <>{usePhonePickerStart(participantId)}</>;
}

function startSnapshot(input: { ready: boolean; actions: string[] }) {
  return {
    sessionId: "s",
    teams: [
      { id: "team-a", name: "أسود الشمال" },
      { id: "team-b", name: "صقور الرياض" },
    ],
    participants: [],
    match: {
      revision: 9,
      stage: { key: "preflight" },
      availableActions: input.actions,
      unified: {
        picker: { participantId: "p-a2", teamId: "team-a", isCaptain: false },
        preflight: {
          challengeName: "القنبلة",
          worldName: "الألغاز",
          readyToLaunch: input.ready,
          blockingReasons: input.ready
            ? []
            : [
                {
                  code: "TEAM_NEEDS_MORE_PLAYERS",
                  teamId: "team-b",
                  teamName: "صقور الرياض",
                },
              ],
        },
      },
    },
  };
}

function renderStart(
  snapshot: ReturnType<typeof startSnapshot>,
  startPickedChallenge: (input: { commandId: string }) => Promise<void>,
  participantId = "p-a2",
) {
  return render(
    <LiveSessionContext.Provider
      value={{ snapshot, startPickedChallenge, resync: vi.fn() } as never}
    >
      <StartHost participantId={participantId} />
    </LiveSessionContext.Provider>,
  );
}

describe("«ابدأ التحدي» on the picker's phone", () => {
  it("is on when the server gives the picker the start", () => {
    renderStart(
      startSnapshot({ ready: true, actions: ["match:start-challenge"] }),
      vi.fn(),
    );
    expect(screen.getByTestId("picker-start")).toBeEnabled();
    expect(screen.getByTestId("picker-start")).toHaveTextContent("ابدأ التحدي");
  });

  it("is off, with the reason, while a team has nobody connected", () => {
    renderStart(startSnapshot({ ready: false, actions: [] }), vi.fn());
    expect(screen.getByTestId("picker-start")).toBeDisabled();
    expect(screen.getByTestId("picker-start-blocked")).toHaveTextContent(
      "ننتظر لاعب من صقور الرياض",
    );
  });

  it("is not on any other phone", () => {
    renderStart(startSnapshot({ ready: true, actions: [] }), vi.fn(), "p-b1");
    expect(screen.queryByTestId("picker-start")).toBeNull();
  });

  it("drops a refusal's line once the room has moved on", async () => {
    const refusal = Object.assign(new Error("not ready"), {
      code: "MATCH_CHALLENGE_NOT_READY",
    });
    const start = vi.fn(() => Promise.reject(refusal));
    const ready = startSnapshot({
      ready: true,
      actions: ["match:start-challenge"],
    });
    const view = renderStart(ready, start);
    await act(async () => {
      fireEvent.click(screen.getByTestId("picker-start"));
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // The team that dropped is back: a fresh snapshot (here a new revision
    // with the same readiness, then a change) — the old line must not stay.
    const blocked = startSnapshot({ ready: false, actions: [] });
    view.rerender(
      <LiveSessionContext.Provider
        value={
          {
            snapshot: blocked,
            startPickedChallenge: start,
            resync: vi.fn(),
          } as never
        }
      >
        <StartHost participantId="p-a2" />
      </LiveSessionContext.Provider>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByTestId("picker-start-blocked")).toBeInTheDocument();

    view.rerender(
      <LiveSessionContext.Provider
        value={
          {
            snapshot: ready,
            startPickedChallenge: start,
            resync: vi.fn(),
          } as never
        }
      >
        <StartHost participantId="p-a2" />
      </LiveSessionContext.Provider>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByTestId("picker-start-blocked")).toBeNull();
    expect(screen.getByTestId("picker-start")).toBeEnabled();
  });

  it("starts once however fast it is tapped", async () => {
    let release: () => void = () => undefined;
    const start = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    renderStart(
      startSnapshot({ ready: true, actions: ["match:start-challenge"] }),
      start,
    );
    const button = screen.getByTestId("picker-start");
    act(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    });
    fireEvent.click(button);
    expect(start).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    await act(async () => release());
    expect(button).toBeEnabled();
  });
});

describe("القنبلة final boom hold (contract v5)", () => {
  it("is the boom for the whole hold, with the answer", async () => {
    const { bombMomentOf } =
      await import("@/features/live-game-session/components/bomb-view-model");
    const moment = bombMomentOf({
      counting: false,
      roundPhase: "boom",
      endedBy: undefined,
      loserTeamId: undefined,
      lastOutcome: {
        itemIndex: 4,
        teamId: "team-b",
        outcome: "timeout",
        correctAnswer: "طوكيو",
        resolvedAt: "2026-12-18T12:00:00.000Z",
      },
      // The boom wins over a closed question still on screen.
      beat: {
        until: "2026-12-18T12:00:01.000Z",
        itemIndex: 3,
        teamId: "team-b",
        prompt: "سؤال",
        mediaType: "none",
        mediaUrl: "",
        altText: "",
      },
      activeTeamId: "team-b",
      seconds: 0,
    });
    expect(moment).toEqual({
      kind: "boom",
      loserTeamId: "team-b",
      answer: "طوكيو",
    });
  });
});

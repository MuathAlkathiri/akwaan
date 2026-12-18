import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";

/**
 * «اقرأ خصمك»'s room sounds: each one once, for something this screen saw —
 * and none of the shared countdown's or reveal's old cues on top of them.
 */

const mocks = vi.hoisted(() => ({
  nowMs: Date.parse("2026-01-01T00:00:10.000Z"),
  play: vi.fn(),
  oldCue: vi.fn(),
  snapshot: {
    sessionId: "session-1",
    revision: 4,
    serverTimestamp: "2026-01-01T00:00:10.000Z",
    teams: [
      { id: "team-a", name: "أسود الشمال" },
      { id: "team-b", name: "صقور الرياض" },
    ],
    participants: [],
    availableActions: [],
  } as unknown as LiveSessionSnapshot,
}));

vi.mock("@/features/live-game-session/hooks/live-session-clock-context", () => ({
  useLiveSessionClock: () => mocks.nowMs,
}));

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: mocks.snapshot,
    // The snapshot arrived when the test's clock began.
    snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10.000Z"),
    gameplayCommand: vi.fn(),
    connection: "connected",
    presentationReadySocket: vi.fn(),
  }),
}));

vi.mock(
  "@/features/live-game-session/match/components/stage/play-sound",
  async (original) => ({
    ...(await original<object>()),
    usePlaySound: () => mocks.play,
  }),
);

vi.mock(
  "@/features/live-game-session/match/components/countdown-sound",
  async (original) => ({
    ...(await original<object>()),
    playCountdownCue: mocks.oldCue,
  }),
);

import { RyoGameplayPanel } from "@/features/live-game-session/components/ryo-gameplay-panel";

const ITEM_JSON = JSON.stringify({
  id: "item-1",
  prompt: { ar: "من رفع كأس العالم 2022؟" },
  answerMode: "multiple_choice",
  options: [
    { id: "a", label: { ar: "الأرجنتين" } },
    { id: "b", label: { ar: "البرازيل" } },
  ],
});

function runtime({
  submissions = [] as string[],
  outcome,
  visibleFrom = "2026-01-01T00:00:10.000Z",
  deadlineAt = "2026-01-01T00:01:10.000Z",
  revision = 7,
}: {
  submissions?: string[];
  outcome?: Record<string, unknown>;
  visibleFrom?: string;
  deadlineAt?: string;
  revision?: number;
} = {}): GameplayRuntimeSnapshot {
  return {
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision,
    mode: { key: "read-your-opponent", version: 1, stateSchemaVersion: 1 },
    modeState: {
      currentItemIndex: 0,
      ...(outcome ? { phase: "between_items" } : {}),
    },
    activeRound: {
      id: "round-1",
      status: "active",
      modeState: {
        answeringTeamId: "team-a",
        opposingTeamId: "team-b",
        phase: outcome ? "resolved" : "collecting",
      },
      interaction: {
        id: "interaction-1",
        status: outcome ? "resolved" : "open",
        prompt: {
          payload: { itemJson: ITEM_JSON, actorRole: "spectator" },
          visibleFrom,
          deadlineAt,
        },
        submissions: submissions.map((kind, index) => ({
          id: `s-${index}`,
          status: "accepted",
          payload: { kind },
        })),
        ...(outcome
          ? {
              outcome: {
                payload: {
                  itemIndex: 0,
                  answeringTeamId: "team-a",
                  opposingTeamId: "team-b",
                  correctAnswer: "الأرجنتين",
                  selectedAnswer: "البرازيل",
                  decision: "trust",
                  ...outcome,
                },
              },
            }
          : {}),
      },
    },
    availableActions: [],
    completedRounds: [],
    transitions: [],
  } as unknown as GameplayRuntimeSnapshot;
}

const calls = (name: string) =>
  mocks.play.mock.calls.filter(([sound]) => sound === name);

beforeEach(() => {
  mocks.play.mockReset();
  mocks.oldCue.mockReset();
  mocks.nowMs = Date.parse("2026-01-01T00:00:10.000Z");
});

describe("اقرأ خصمك's room sounds", () => {
  it("sounds a fresh question once, and each team's lock once", () => {
    const view = render(<RyoGameplayPanel runtime={runtime()} />);
    expect(calls("question")).toHaveLength(1);
    view.rerender(<RyoGameplayPanel runtime={runtime({ revision: 8 })} />);
    expect(calls("question")).toHaveLength(1);

    view.rerender(
      <RyoGameplayPanel runtime={runtime({ submissions: ["answer"], revision: 9 })} />,
    );
    view.rerender(
      <RyoGameplayPanel runtime={runtime({ submissions: ["answer"], revision: 10 })} />,
    );
    expect(calls("lock")).toHaveLength(1);
    view.rerender(
      <RyoGameplayPanel
        runtime={runtime({ submissions: ["answer", "decision"], revision: 11 })}
      />,
    );
    expect(calls("lock")).toHaveLength(2);
  });

  it("does not replay a question's arrival or its locks on a screen that joins late", () => {
    mocks.nowMs = Date.parse("2026-01-01T00:00:30.000Z");
    render(
      <RyoGameplayPanel runtime={runtime({ submissions: ["answer"] })} />,
    );
    expect(calls("question")).toHaveLength(0);
    expect(calls("lock")).toHaveLength(0);
  });

  it("ticks once a second in the last ten, and sounds time up at zero", () => {
    vi.useFakeTimers({ now: Date.parse("2026-01-01T00:00:10.000Z") });
    try {
      const at = (iso: string) => {
        mocks.nowMs = Date.parse(iso);
        view.rerender(<RyoGameplayPanel runtime={runtime()} />);
      };
      const view = render(<RyoGameplayPanel runtime={runtime()} />);
      at("2026-01-01T00:00:59.500Z"); // 11 s left
      expect(calls("tick")).toHaveLength(0);
      at("2026-01-01T00:01:00.500Z"); // 10
      at("2026-01-01T00:01:01.500Z"); // 9
      expect(calls("tick")).toHaveLength(2);
      at("2026-01-01T00:01:07.500Z"); // 3: two ticks
      vi.advanceTimersByTime(600);
      expect(calls("tick")).toHaveLength(4);
      at("2026-01-01T00:01:10.000Z"); // 0
      expect(calls("timeup")).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sounds the verdict once at the reveal of a question it watched", () => {
    const view = render(<RyoGameplayPanel runtime={runtime()} />);
    view.rerender(
      <RyoGameplayPanel runtime={runtime({ outcome: { correct: false }, revision: 8 })} />,
    );
    view.rerender(
      <RyoGameplayPanel runtime={runtime({ outcome: { correct: false }, revision: 9 })} />,
    );
    expect(calls("wrong")).toHaveLength(1);
    expect(calls("right")).toHaveLength(0);
  });

  it("keeps the shared countdown and reveal cues silent", () => {
    const view = render(<RyoGameplayPanel runtime={runtime()} />);
    mocks.nowMs = Date.parse("2026-01-01T00:01:07.500Z");
    view.rerender(<RyoGameplayPanel runtime={runtime({ revision: 8 })} />);
    view.rerender(
      <RyoGameplayPanel runtime={runtime({ outcome: { correct: true }, revision: 9 })} />,
    );
    expect(mocks.oldCue).not.toHaveBeenCalled();
  });

  it("counts «3، 2، 1، يلا!» with one sound per face", () => {
    vi.useFakeTimers({ now: Date.parse("2026-01-01T00:00:10.000Z") });
    try {
      render(
        <RyoGameplayPanel
          runtime={runtime({ visibleFrom: "2026-01-01T00:00:12.650Z" })}
        />,
      );
      expect(calls("count")).toEqual([["count", 0]]);
      for (let beat = 0; beat < 3; beat += 1) {
        act(() => {
          vi.advanceTimersByTime(700);
        });
      }
      expect(calls("count").map(([, step]) => step)).toEqual([0, 1, 2, 3]);
      // No question sound under the count.
      expect(calls("question")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

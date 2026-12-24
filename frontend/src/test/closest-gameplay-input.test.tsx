import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

const mocks = vi.hoisted(() => ({ gameplayCommand: vi.fn() }));

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    connection: "connected",
    gameplayCommand: mocks.gameplayCommand,
    snapshot: {
      teams: [{ id: "team-1", name: "صقور الرياض" }],
      participants: [{ id: "player-1", displayName: "معاذ" }],
    },
  }),
}));

vi.mock("@/features/live-game-session/hooks/use-interaction-deadline", () => ({
  useInteractionDeadline: () => undefined,
}));

import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";

/** The holder's phone: the pointer lives there (redesign batch 2). */
const onPhone = (rt: GameplayRuntimeSnapshot) => (
  <MobileGameplayShell participantId="player-1" turnAlert={false}>
    <ClosestGameplayPanel runtime={rt} />
  </MobileGameplayShell>
);

const runtime = {
  runtimeId: "runtime-1",
  sessionId: "session-1",
  status: "round-active",
  revision: 1,
  mode: { key: "closest", version: 1, stateSchemaVersion: 1 },
  modeState: {
    currentItemJson: JSON.stringify({
      id: "item-1",
      prompt: "السؤال",
      slider: { mode: "numeric-range", min: 1990, max: 2020, step: 1 },
    }),
    teamIdsJson: JSON.stringify(["team-1"]),
    submissionStatusJson: JSON.stringify({ "team-1": false }),
    assignedParticipantIdsJson: JSON.stringify({ "team-1": "player-1" }),
    currentItemIndex: 0,
    phase: "answering",
    actorTeamId: "team-1",
    isAssignedActor: true,
  },
  activeRound: {
    id: "round-1",
    sequence: 1,
    status: "active",
    modeState: {},
    transitionRevision: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  completedRounds: [],
  transitions: [],
  availableActions: ["mode:submit-estimate"],
  serverTimestamp: "2026-01-01T00:00:00.000Z",
} satisfies GameplayRuntimeSnapshot;

describe("Closest estimate input", () => {
  beforeEach(() => mocks.gameplayCommand.mockReset());

  it("sends the pointer's value with the mechanic's exact command", () => {
    render(onPhone(runtime));

    fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
      target: { value: "2007" },
    });
    fireEvent.click(screen.getByTestId("closest-submit"));

    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-estimate",
      payload: { value: 2007 },
    });
  });

  it("counts with the plural from 3 to 10 and the singular past it", () => {
    render(
      onPhone({
        ...runtime,
        modeState: {
          ...runtime.modeState,
          currentItemJson: JSON.stringify({
            id: "item-1",
            prompt: "كم دولة آخر اسمها «ستان»؟",
            slider: {
              mode: "numeric-range",
              min: 0,
              max: 40,
              step: 1,
              unit: "دولة",
              unitPlural: "دول",
            },
          }),
        },
      }),
    );
    const slide = (value: string) =>
      fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
        target: { value },
      });

    // The unit stands beside the number, in its own smaller size.
    const written = () => screen.getByTestId("closest-value").parentElement;
    slide("7");
    expect(written()).toHaveTextContent(/^7\s*دول$/);
    slide("11");
    expect(written()).toHaveTextContent(/^11\s*دولة$/);
  });

  it("does not carry a choice into another item with the same question number", () => {
    const view = render(onPhone(runtime));
    fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
      target: { value: "2008" },
    });
    expect(screen.getByTestId("closest-value")).not.toHaveTextContent("؟");

    view.rerender(
      onPhone({
        ...runtime,
        runtimeId: "runtime-2",
        activeRound: { ...runtime.activeRound, id: "round-2" },
        modeState: {
          ...runtime.modeState,
          currentItemJson: JSON.stringify({
            id: "item-2",
            prompt: "سؤال جديد",
            slider: { mode: "numeric-range", min: 1990, max: 2020, step: 1 },
          }),
        },
      }),
    );

    expect(screen.getByTestId("closest-value")).toHaveTextContent("؟");
    expect(screen.getByTestId("closest-submit")).toBeDisabled();
  });
});

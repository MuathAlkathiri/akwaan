import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * Closest question media: the live gameplay panel must render an image or
 * play audio for the current item's server-projected safe media, reusing the
 * same canonical renderer RYO does — without inferring the media type from
 * the URL — while the numeric estimate flow stays untouched.
 */

const mocks = vi.hoisted(() => ({ gameplayCommand: vi.fn() }));

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    connection: "connected",
    gameplayCommand: mocks.gameplayCommand,
    snapshot: {
      // The room's مين أقرب is drawn between two teams.
      teams: [
        { id: "team-1", name: "صقور الرياض", active: true },
        { id: "team-2", name: "نسور جدة", active: true },
      ],
      participants: [{ id: "player-1", displayName: "معاذ" }],
    },
  }),
}));

vi.mock("@/features/live-game-session/hooks/use-interaction-deadline", () => ({
  useInteractionDeadline: () => undefined,
}));

import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";

const runtimeWithItem = (item: Record<string, unknown>) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision: 1,
    mode: { key: "closest", version: 1, stateSchemaVersion: 1 },
    modeState: {
      currentItemJson: JSON.stringify({ id: "item-1", prompt: "السؤال", ...item }),
      teamIdsJson: JSON.stringify(["team-1", "team-2"]),
      submissionStatusJson: JSON.stringify({ "team-1": false, "team-2": false }),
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
  }) satisfies GameplayRuntimeSnapshot;

describe("مين أقرب — question media", () => {
  beforeEach(() => mocks.gameplayCommand.mockReset());

  it("renders no media for a text-only question", () => {
    render(<ClosestGameplayPanel runtime={runtimeWithItem({ media: null })} />);
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("audio")).toBeNull();
    expect(screen.getByText("السؤال")).toBeTruthy();
  });

  it("renders the image for an image question at the expected src", () => {
    render(
      <ClosestGameplayPanel
        runtime={runtimeWithItem({
          media: { type: "image", url: "https://cdn/closest.webp", altText: "صورة" },
        })}
      />,
    );
    const img = document.querySelector("img");
    expect(img?.getAttribute("src")).toBe("https://cdn/closest.webp");
    expect(img?.getAttribute("alt")).toBe("صورة");
    expect(document.querySelector("audio")).toBeNull();
  });

  it("renders the canonical audio player for an audio question, no image", () => {
    render(
      <ClosestGameplayPanel
        runtime={runtimeWithItem({
          media: { type: "audio", url: "https://cdn/closest.mp3" },
        })}
      />,
    );
    expect(screen.getByTestId("marhala-question-audio")).toBeTruthy();
    expect(document.querySelector("audio")?.getAttribute("src")).toBe(
      "https://cdn/closest.mp3",
    );
    expect(document.querySelector("img")).toBeNull();
  });

  it("puts the whole card in the asked one's place on the TV's reveal", async () => {
    const width = vi
      .spyOn(HTMLImageElement.prototype, "naturalWidth", "get")
      .mockReturnValue(800);
    Object.defineProperty(HTMLImageElement.prototype, "decode", {
      configurable: true,
      value: () => Promise.resolve(),
    });
    try {
      const runtime = runtimeWithItem({
        media: { type: "image", url: "https://cdn/card.webp" },
        revealMedia: { type: "image", url: "https://cdn/whole.webp" },
        slider: { mode: "numeric-range", min: 75, max: 99, step: 1 },
      });
      Object.assign(runtime.modeState, {
        phase: "revealed",
        revealedResultJson: JSON.stringify({
          correctValue: 91,
          answers: { "team-1": 90, "team-2": 80 },
          distances: { "team-1": 1, "team-2": 11 },
          winnerTeamId: "team-1",
          tie: false,
        }),
      });
      render(<ClosestGameplayPanel runtime={runtime} />);
      const shown = () =>
        screen.getByTestId("closest-question-image").getAttribute("src");
      expect(shown()).toBe("https://cdn/card.webp");
      await waitFor(() => expect(shown()).toBe("https://cdn/whole.webp"));
    } finally {
      width.mockRestore();
      delete (HTMLImageElement.prototype as { decode?: unknown }).decode;
    }
  });

  it("leaves the holder's pointer unaffected by media presence", () => {
    // Redesign batch 2: the answer is the pointer on the holder's phone
    // («المؤشر» with −/+ and «ثبّت»), never a free-text box.
    render(
      <MobileGameplayShell participantId="player-1" turnAlert={false}>
        <ClosestGameplayPanel
          runtime={runtimeWithItem({
            media: { type: "image", url: "https://cdn/closest.webp" },
            slider: { mode: "numeric-range", min: 0, max: 100, step: 1 },
          })}
        />
      </MobileGameplayShell>,
    );
    expect(screen.getByTestId("closest-estimate-slider")).toBeTruthy();
    expect(screen.getByTestId("closest-submit")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

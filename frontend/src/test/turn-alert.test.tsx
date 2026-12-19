import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { resetCountdownSoundForTests } from "@/features/live-game-session/match/components/countdown-sound";
import { resetTurnAlertForTests } from "@/features/live-game-session/match/components/turn-alert";
import {
  actingPlayerOf,
  phoneCanAct,
} from "@/features/live-game-session/match/phone-turn";
import { ChallengeContextStrip } from "@/features/live-game-session/match/components/challenge-context-strip";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";

/** «دورك»: one flash, one tone and one vibration when the turn reaches a phone. */

const oscillators = vi.fn();

class FakeAudioContext {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  createOscillator() {
    oscillators();
    return {
      type: "sine",
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }
  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
  }
}

const gameplay = (
  key: string,
  modeState: Record<string, unknown>,
  over: Record<string, unknown> = {},
) =>
  ({
    runtimeId: "r-1",
    mode: { key, version: 1, stateSchemaVersion: 1 },
    availableActions: ["mode:anything"],
    modeState,
    ...over,
  }) as unknown as GameplayRuntimeSnapshot;

/** A Bomb turn: the one mechanic whose action list alone says whose it is. */
const bomb = (mine: boolean) =>
  gameplay(
    "bomb",
    {},
    { availableActions: mine ? ["mode:submit-answer"] : [] },
  );

const snapshotOf = (
  runtime: GameplayRuntimeSnapshot | undefined,
  revision = 1,
): LiveSessionSnapshot =>
  ({
    sessionId: "session-1",
    revision,
    teams: [
      { id: "team-alpha", name: "أسود الشمال", active: true },
      { id: "team-beta", name: "صقور الرياض", active: true },
    ],
    participants: [
      {
        id: "p-1",
        displayName: "أحمد",
        teamId: "team-alpha",
        avatarKey: "robot",
      },
    ],
    match: {
      stage: { key: "challenge" },
      unified: { board: { positions: [] } },
    },
    gameplay: runtime,
  }) as unknown as LiveSessionSnapshot;

const tree = (snapshot?: LiveSessionSnapshot) => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot,
        connection: "connected",
        command: vi.fn(),
        gameplayCommand: vi.fn(),
      } as never
    }
  >
    <MobileGameplayShell participantId="p-1">
      <p>اللعبة</p>
    </MobileGameplayShell>
  </LiveSessionContext.Provider>
);

const vibrate = vi.fn(() => true);

beforeEach(() => {
  window.localStorage.clear();
  resetTurnAlertForTests();
  resetCountdownSoundForTests();
  oscillators.mockClear();
  vibrate.mockClear();
  vi.stubGlobal("AudioContext", FakeAudioContext);
  Object.defineProperty(navigator, "vibrate", {
    configurable: true,
    value: vibrate,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "vibrate");
});

describe("the cue", () => {
  it("fires once when waiting becomes action, and not again in the same turn", () => {
    const view = render(tree(snapshotOf(bomb(false))));
    fireEvent.pointerUp(window);
    expect(screen.queryByTestId("mobile-turn-flash")).toBeNull();

    view.rerender(tree(snapshotOf(bomb(true), 2)));
    const flash = screen.getByTestId("mobile-turn-flash");
    expect(flash.className).toContain("akwaan-turn-flash");
    expect(flash.className).toContain("bg-team-1-base");
    expect(oscillators).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledTimes(1);

    view.rerender(tree(snapshotOf(bomb(true), 3)));
    expect(screen.getByTestId("mobile-turn-flash")).toBe(flash);
    expect(oscillators).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("fires again for the next turn", () => {
    const view = render(tree(snapshotOf(bomb(false))));
    view.rerender(tree(snapshotOf(bomb(true), 2)));
    view.rerender(tree(snapshotOf(bomb(false), 3)));
    view.rerender(tree(snapshotOf(bomb(true), 4)));
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it("stays quiet when the page opens in the middle of a turn", () => {
    const view = render(tree(undefined));
    view.rerender(tree(snapshotOf(bomb(true))));
    expect(vibrate).not.toHaveBeenCalled();
    expect(screen.queryByTestId("mobile-turn-flash")).toBeNull();
  });

  it("does not throw where the phone has no vibration", () => {
    Reflect.deleteProperty(navigator, "vibrate");
    const view = render(tree(snapshotOf(bomb(false))));
    expect(() => view.rerender(tree(snapshotOf(bomb(true), 2)))).not.toThrow();
    expect(screen.getByTestId("mobile-turn-flash")).toBeInTheDocument();
  });

  it("keeps the game mounted under the flash", () => {
    const view = render(tree(snapshotOf(bomb(false))));
    const game = screen.getByText("اللعبة");
    view.rerender(tree(snapshotOf(bomb(true), 2)));
    expect(screen.getByText("اللعبة")).toBe(game);
  });
});

describe("«تنبيه دوري»", () => {
  it("is on until turned off, then neither sounds nor vibrates, and is remembered", () => {
    const view = render(tree(snapshotOf(bomb(false))));
    const toggle = screen.getByRole("switch", { name: "تنبيه دوري" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    fireEvent.pointerUp(window);
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(window.localStorage.getItem("akwaan.turnAlert")).toBe("off");

    view.rerender(tree(snapshotOf(bomb(true), 2)));
    expect(oscillators).not.toHaveBeenCalled();
    expect(vibrate).not.toHaveBeenCalled();
    // The flash disturbs nobody else, so it is not part of the switch.
    expect(screen.getByTestId("mobile-turn-flash")).toBeInTheDocument();
  });
});

describe("whose turn it is, where every phone is offered the action", () => {
  const json = JSON.stringify;
  it.each([
    ["closest", { isAssignedActor: true, actorTeamId: "a" }, true],
    ["closest", { isAssignedActor: false, actorTeamId: "a" }, false],
    [
      "closest",
      {
        isAssignedActor: true,
        actorTeamId: "a",
        submissionStatusJson: json({ a: true }),
      },
      false,
    ],
    [
      "closest",
      { isAssignedActor: true, actorTeamId: "a", voiceTurnTeamId: "b" },
      false,
    ],
    ["one-clue", { isAssignedActor: true }, true],
    ["one-clue", { isAssignedActor: true, ownAnswerLocked: true }, false],
    [
      "combo",
      { phase: "question", isActiveTeam: true, isAssignedActor: true },
      true,
    ],
    [
      "combo",
      { phase: "question", isActiveTeam: true, isAssignedActor: false },
      false,
    ],
    [
      "combo",
      { phase: "question", isActiveTeam: false, canArmComboBreak: true },
      true,
    ],
    ["laqatha", { phase: "revealing", canClaim: true }, true],
    ["laqatha", { phase: "revealing", canClaim: false }, false],
    [
      "first-note",
      { phase: "auction", canBid: true, isAssignedActor: true },
      true,
    ],
    [
      "first-note",
      { phase: "auction", canBid: true, isAssignedActor: false },
      false,
    ],
    [
      "marhala",
      { phase: "question", isActiveTeam: true, isAssignedActor: true },
      true,
    ],
    [
      "marhala",
      { phase: "question", isActiveTeam: false, isAssignedActor: false },
      false,
    ],
    ["moving-xo", { phase: "answering", isAssignedActor: true }, true],
    ["moving-xo", { phase: "answering", isAssignedActor: false }, false],
    ["rakkibha", { myTeamFinished: true }, false],
    ["rakkibha", {}, true],
    ["a-mechanic-from-next-year", {}, true],
    ["bomb", { awaitingPresentation: true }, false],
  ])("%s %j → %s", (key, state, expected) => {
    expect(phoneCanAct(gameplay(key, state))).toBe(expected);
  });

  it("does not call replaying the clip in «اقرأ خصمك» a turn", () => {
    expect(
      phoneCanAct(
        gameplay(
          "read-your-opponent",
          {},
          { availableActions: ["mode:request-ryo-replay"] },
        ),
      ),
    ).toBe(false);
  });
});

describe("the television names who is acting", () => {
  const strip = (runtime: GameplayRuntimeSnapshot) =>
    render(
      <LiveSessionContext.Provider
        value={{ snapshot: snapshotOf(runtime) } as never}
      >
        <ChallengeContextStrip title="الكومبو" />
      </LiveSessionContext.Provider>,
    );

  it("says the name and where the answer happens", () => {
    strip(
      gameplay("combo", { phase: "question", assignedParticipantId: "p-1" }),
    );
    const line = screen.getByTestId("acting-player");
    expect(line.textContent?.replace(/ /g, " ")).toBe(
      "الدور على أحمد، من الجوال",
    );
    expect(line.querySelector("[data-character]")).not.toBeNull();
  });

  it("says whose decision it is when the player is choosing, not answering", () => {
    strip(
      gameplay("combo", { phase: "decision", assignedParticipantId: "p-1" }),
    );
    expect(screen.getByTestId("acting-player")).toHaveTextContent(
      "القرار عند أحمد، من الجوال",
    );
  });

  it("names nobody where the shared screen is not told", () => {
    expect(
      actingPlayerOf(gameplay("ekshifni", { phase: "playing" })),
    ).toBeUndefined();
    strip(gameplay("ekshifni", { phase: "playing" }));
    expect(screen.queryByTestId("acting-player")).toBeNull();
  });
});

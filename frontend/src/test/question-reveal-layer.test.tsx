import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MatchGameplayRenderer } from "@/features/live-game-session/match/match-stage-router";
import {
  REVEAL_ADAPTERS,
  type RevealAdapter,
} from "@/features/live-game-session/match/reveal/read-reveal-moment";
import { revealKey } from "@/features/live-game-session/match/reveal/reveal-moment";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * The reveal layer decides one thing: is the beat still open by the session
 * clock. A stub adapter stands in for a mechanic so the layer is tested without
 * any mechanic's own state.
 */

const cue = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock(
  "@/features/live-game-session/match/components/countdown-sound",
  async (original) => ({
    ...(await original<object>()),
    playCountdownCue: cue.play,
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/matches/session-1",
}));

const clock = vi.hoisted(() => ({ now: 0 }));
vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => clock.now }),
);

vi.mock(
  "@/features/live-game-session/components/closest-gameplay-panel",
  async () => {
    const { WatchOnly: Locked } =
      await import("@/features/live-game-session/components/watch-only");
    return {
      ClosestGameplayPanel: () => (
        <Locked holderName="سارة">
          <p>اللوحة</p>
        </Locked>
      ),
    };
  },
);

// Bomb's own panel needs a full bomb runtime; the layer test only needs the
// stage it sits on.
vi.mock("@/features/live-game-session/components/bomb-gameplay-panel", () => ({
  BombGameplayPanel: () => <p>القنبلة</p>,
}));

const RESOLVED_AT = "2026-01-01T00:00:10.000Z";
const T0 = Date.parse(RESOLVED_AT);
const STUB_KEY = "stub-reveal-mode";

const stub: RevealAdapter = (state) =>
  state.resolvedAt
    ? {
        key: revealKey(STUB_KEY, 1, String(state.resolvedAt)),
        resolvedAt: String(state.resolvedAt),
        verdict: "correct",
        correctAnswer: "الرياض",
      }
    : undefined;

const snapshot = (
  modeKey: string,
  modeState: Record<string, unknown>,
  status = "round-active",
) =>
  ({
    sessionId: "session-1",
    revision: 4,
    serverTimestamp: RESOLVED_AT,
    teams: [{ id: "team-alpha", name: "أسود الشمال", active: true }],
    participants: [],
    availableActions: [],
    gameplay: {
      runtimeId: "runtime-1",
      sessionId: "session-1",
      revision: 4,
      mode: { key: modeKey, version: 1, stateSchemaVersion: 1 },
      status,
      availableActions: [],
      // The moment sits on the live state; a completed snapshot also keeps it on
      // the round, which is why the layer reads both.
      activeRound:
        status === "completed"
          ? { id: "round-1", sequence: 1, status: "completed", modeState }
          : undefined,
      modeState: status === "completed" ? {} : modeState,
      transitions: [],
    },
  }) as unknown as LiveSessionSnapshot;

const tree = (
  snap: LiveSessionSnapshot,
  actor: "shared-screen" | "participant",
) => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot: snap,
        connection: "connected",
        connectionEpoch: 1,
        presentationReady: vi.fn().mockResolvedValue(undefined),
        presentationReadySocket: vi.fn().mockResolvedValue(undefined),
        gameplayCommand: vi.fn().mockResolvedValue(undefined),
        resync: vi.fn(),
        sessionId: "session-1",
      } as never
    }
  >
    <MatchGameplayRenderer actor={actor} />
  </LiveSessionContext.Provider>
);

describe("QuestionRevealLayer", () => {
  beforeEach(() => {
    REVEAL_ADAPTERS[STUB_KEY] = stub;
    REVEAL_ADAPTERS.closest = stub;
    cue.play.mockClear();
  });
  afterEach(() => {
    delete REVEAL_ADAPTERS[STUB_KEY];
    delete REVEAL_ADAPTERS.closest;
  });

  it("shows for the beat and hides after it", () => {
    clock.now = T0 + 1_000;
    const snap = snapshot(STUB_KEY, { resolvedAt: RESOLVED_AT });
    const { rerender } = render(tree(snap, "shared-screen"));
    expect(screen.getByTestId("question-reveal")).toBeTruthy();

    clock.now = T0 + 3_100;
    rerender(tree(snap, "shared-screen"));
    expect(screen.queryByTestId("question-reveal")).toBeNull();
  });

  it("a mount at +2 s shows silently", () => {
    clock.now = T0 + 2_000;
    render(
      tree(snapshot(STUB_KEY, { resolvedAt: RESOLVED_AT }), "shared-screen"),
    );
    expect(screen.getByTestId("question-reveal")).toBeTruthy();
    expect(cue.play).not.toHaveBeenCalled();
  });

  it("a reveal still shows when the snapshot is already completed", () => {
    clock.now = T0 + 1_000;
    render(
      tree(
        snapshot(STUB_KEY, { resolvedAt: RESOLVED_AT }, "completed"),
        "shared-screen",
      ),
    );
    expect(screen.getByTestId("question-reveal")).toBeTruthy();
  });

  it("a teammate under WatchOnly sees the reveal", () => {
    clock.now = T0 + 1_000;
    const { container } = render(
      tree(snapshot("closest", { resolvedAt: RESOLVED_AT }), "participant"),
    );
    expect(container.querySelector("[data-watch-only]")).not.toBeNull();
    const card = screen.getByTestId("question-reveal");
    expect(card.closest("[data-watch-only]")).toBeNull();
  });

  it("bomb renders the flash banner, not the centred card, and hides after 1.2 s", () => {
    // The real bomb adapter, reading what the plugin projects: the room's
    // screen gets a banner over the live question, never the paused card.
    const snap = snapshot("bomb", {
      phase: "ready",
      lastOutcomeJson: JSON.stringify({
        itemIndex: 0,
        teamId: "team-alpha",
        outcome: "correct",
        correctAnswer: "ميسي",
        resolvedAt: RESOLVED_AT,
      }),
    });
    clock.now = T0 + 1_000;
    const { rerender } = render(tree(snap, "shared-screen"));
    const flash = screen.getByTestId("question-reveal-flash");
    expect(flash).toContainElement(screen.getByTestId("question-reveal"));
    expect(screen.getByTestId("question-reveal-answer")).toHaveTextContent(
      "ميسي",
    );
    expect(screen.getByText("القنبلة")).toBeTruthy();

    clock.now = T0 + 1_300;
    rerender(tree(snap, "shared-screen"));
    expect(screen.queryByTestId("question-reveal")).toBeNull();
    expect(screen.queryByTestId("question-reveal-flash")).toBeNull();
  });

  it("a bomb wrong attempt shows no card anywhere and only sounds on the stage", () => {
    // Spec §6b: the mic re-listens, so misses are frequent; the phone keeps its
    // own message and the room's screen only hears it.
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", {
      value: vibrate,
      configurable: true,
    });
    const snap = snapshot("bomb", {
      phase: "ready",
      lastOutcomeJson: JSON.stringify({
        itemIndex: 0,
        teamId: "team-alpha",
        outcome: "wrong",
        resolvedAt: RESOLVED_AT,
      }),
    });
    clock.now = T0 + 300;
    const stage = render(tree(snap, "shared-screen"));
    expect(screen.queryByTestId("question-reveal")).toBeNull();
    expect(screen.queryByTestId("question-reveal-flash")).toBeNull();
    expect(cue.play).toHaveBeenCalledTimes(1);
    expect(cue.play).toHaveBeenCalledWith("answer-wrong");
    stage.unmount();

    render(tree(snap, "participant"));
    expect(screen.queryByTestId("question-reveal")).toBeNull();
    expect(vibrate).not.toHaveBeenCalled();
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("leaves the mechanic a direct child of the stage, with no box interposed", () => {
    clock.now = T0 + 1_000;
    const { container } = render(
      tree(snapshot("closest", { resolvedAt: RESOLVED_AT }), "participant"),
    );
    // The stage parent centres the mechanic and spaces its siblings, so a
    // wrapper around it would change the layout of every panel.
    const panel = container.querySelector("[data-watch-only]");
    expect(panel?.parentElement).toBe(container);
  });
});

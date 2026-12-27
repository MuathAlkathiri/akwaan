import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import { CountdownSurfaceProvider } from "@/features/live-game-session/match/components/countdown-presentation";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  BOMB_CLIP_GIVE_UP_MS,
  BOMB_CLIP_MAX_MS,
  BOMB_CLIP_TAP_GIVE_UP_MS,
} from "@/features/live-game-session/hooks/use-bomb-clip";

const NOW = Date.parse("2026-12-27T12:00:00.000Z");
const iso = (ms: number) => new Date(NOW + ms).toISOString();

const mocks = vi.hoisted(() => ({
  gameplayCommand: vi.fn(),
  voice: vi.fn(),
  listening: { value: false },
}));

const team = (id: string, name: string, running: boolean) => ({
  id,
  name,
  active: true,
  clock: {
    allocatedMs: 45_000,
    consumedMs: 0,
    remainingMs: 45_000,
    running,
    expired: false,
  },
});

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    connection: "connected",
    gameplayCommand: mocks.gameplayCommand,
    snapshot: {
      status: "active",
      serverTimestamp: new Date(
        Date.parse("2026-12-27T12:00:00.000Z"),
      ).toISOString(),
      teams: [team("a", "الأخضر", true), team("b", "الأحمر", false)],
      participants: [{ id: "p-1", displayName: "سارة", teamId: "a" }],
    },
    snapshotReceivedAtMs: Date.parse("2026-12-27T12:00:00.000Z"),
  }),
}));
vi.mock("@/features/live-game-session/hooks/live-session-clock-context", () => ({
  useLiveSessionClock: () => Date.now(),
}));
vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  useBombVoiceInput: (input: unknown) => {
    mocks.voice(input);
    return {
      state: "idle",
      listening: mocks.listening.value,
      start: vi.fn(),
      stop: vi.fn(),
    };
  },
}));

const refused = () =>
  Promise.reject(Object.assign(new Error("tap"), { name: "NotAllowedError" }));
const play = vi.fn<[], Promise<void>>();
const pause = vi.fn();
/** Plays aloud, as opposed to the silent try before it. */
let loud = 0;

function runtime(
  state: Record<string, unknown>,
  index = 1,
): GameplayRuntimeSnapshot {
  return {
    status: "round-active",
    revision: 1,
    modeState: { phase: "ready", ...state },
    activeTeamId: "a",
    availableActions: [
      "mode:submit-answer",
      "mode:skip",
      "mode:report-bomb-clip",
    ],
    transitions: [],
    prompt: "وش اسم الأغنية؟",
    currentItem: {
      id: `q:${index}`,
      index,
      totalItems: 10,
      media: { type: "audio", url: `https://cdn.test/clip-${index}.mp3` },
    },
    activeRound: {
      id: "round-1",
      activeTeamId: "a",
      modeState: { phase: "presenting", itemIndex: index },
    },
  } as unknown as GameplayRuntimeSnapshot;
}

const waiting = (clipHold: "loading" | "blocked", ms = 6_000) =>
  runtime({ clipHold, itemVisibleFrom: iso(ms) });
const open = () => runtime({ clipHold: null, itemVisibleFrom: iso(0) });

const tv = (value: GameplayRuntimeSnapshot) => (
  <CountdownSurfaceProvider surface="stage">
    <BombGameplayPanel runtime={value} />
  </CountdownSurfaceProvider>
);
const reports = () =>
  mocks.gameplayCommand.mock.calls
    .map(([, options]) => options)
    .filter((options) => options.commandType === "report-bomb-clip")
    .map((options) => options.payload);
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.clearAllMocks();
  loud = 0;
  play.mockImplementation(() => Promise.resolve());
  const media = window.HTMLMediaElement.prototype;
  media.load = vi.fn();
  media.pause = pause;
  media.play = function (this: HTMLMediaElement) {
    return play().then(() => {
      if (this.volume > 0) loud += 1;
    });
  };
});
afterEach(() => {
  vi.useRealTimers();
});

describe("القنبلة's sound question on the room's screen", () => {
  it("says the clip is ready, and plays it only once the server opens it", async () => {
    const view = render(tv(waiting("loading")));
    await pass(0);
    expect(reports()).toEqual([{ itemIndex: 1, state: "ready" }]);
    expect(loud).toBe(0);

    view.rerender(tv(open()));
    await pass(0);
    expect(loud).toBe(1);
    expect(screen.getByTestId("bomb-clip")).toHaveAttribute(
      "data-playing",
      "true",
    );
    // By itself, and once.
    view.rerender(tv(open()));
    await pass(0);
    expect(loud).toBe(1);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stops at three seconds, whatever the file holds", async () => {
    render(tv(open()));
    await pass(0);
    await pass(BOMB_CLIP_MAX_MS - 100);
    expect(screen.getByTestId("bomb-clip")).toHaveAttribute(
      "data-playing",
      "true",
    );
    pause.mockClear();
    await pass(100);
    expect(pause).toHaveBeenCalled();
    expect(screen.getByTestId("bomb-clip")).toHaveAttribute(
      "data-playing",
      "false",
    );
  });

  it("asks for one tap when the browser refuses, and says when it came", async () => {
    play.mockImplementation(refused);
    render(tv(waiting("loading")));
    await pass(0);
    expect(reports()).toEqual([{ itemIndex: 1, state: "blocked" }]);

    play.mockImplementation(() => Promise.resolve());
    const button = screen.getByRole("button", { name: "شغّل الصوت" });
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    await pass(0);
    expect(reports()).toEqual([
      { itemIndex: 1, state: "blocked" },
      { itemIndex: 1, state: "ready" },
    ]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("gives the clip up when nobody taps", async () => {
    play.mockImplementation(refused);
    render(tv(waiting("blocked", 15_000)));
    await pass(0);
    await pass(BOMB_CLIP_TAP_GIVE_UP_MS);
    expect(reports().at(-1)).toEqual({ itemIndex: 1, state: "failed" });
  });

  it("gives up on a clip that breaks, and on one that never arrives", async () => {
    play.mockImplementation(() => Promise.reject(new Error("gone")));
    const broken = render(tv(waiting("loading")));
    await pass(0);
    expect(reports()).toEqual([{ itemIndex: 1, state: "failed" }]);
    broken.unmount();

    mocks.gameplayCommand.mockClear();
    play.mockImplementation(() => new Promise(() => undefined));
    render(tv(waiting("loading")));
    await pass(BOMB_CLIP_GIVE_UP_MS - 100);
    expect(reports()).toEqual([]);
    await pass(100);
    expect(reports()).toEqual([{ itemIndex: 1, state: "failed" }]);
  });

  it("makes the next clip ready behind the last answer, and keeps it quiet", async () => {
    render(
      tv(
        runtime({
          clipHold: "loading",
          itemVisibleFrom: iso(6_700),
          beatJson: JSON.stringify({
            until: iso(700),
            itemIndex: 0,
            teamId: "a",
            prompt: "وش اسم الأغنية؟",
            mediaType: "none",
            mediaUrl: "",
            altText: "",
          }),
        }),
      ),
    );
    await pass(0);
    expect(reports()).toEqual([{ itemIndex: 1, state: "ready" }]);
    expect(loud).toBe(0);
  });
});

describe("القنبلة's sound question on the holder's phone", () => {
  const phone = (value: GameplayRuntimeSnapshot) =>
    render(
      <MobileGameplayShell participantId="p-1" turnAlert={false}>
        <BombGameplayPanel runtime={value} />
      </MobileGameplayShell>,
    );

  it("never plays the clip nor speaks for it", async () => {
    phone(open());
    await pass(0);
    expect(play).not.toHaveBeenCalled();
    expect(reports()).toEqual([]);
  });

  it("takes no answer, skip or voice until the clip can be heard", async () => {
    phone(waiting("loading"));
    await pass(0);
    expect(screen.getByTestId("bomb-phone-clip-wait")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("الجواب هنا")).toBeDisabled();
    expect(screen.getByTestId("bomb-phone-skip")).toBeDisabled();
    expect(mocks.voice.mock.lastCall?.[0]).toMatchObject({ holding: true });
  });

  it("never says it is listening while the voice is held for the clip", async () => {
    mocks.listening.value = true;
    const { unmount } = phone(waiting("loading"));
    await pass(0);
    expect(screen.queryByTestId("answer-listening")).toBeNull();
    unmount();
    phone(open());
    await pass(0);
    expect(screen.getByTestId("answer-listening")).toBeInTheDocument();
    mocks.listening.value = false;
  });

  it("takes them all while the clip is still playing", async () => {
    phone(open());
    await pass(0);
    expect(screen.queryByTestId("bomb-phone-clip-wait")).toBeNull();
    expect(screen.getByPlaceholderText("الجواب هنا")).toBeEnabled();
    expect(mocks.voice.mock.lastCall?.[0]).toMatchObject({ holding: false });
  });
});

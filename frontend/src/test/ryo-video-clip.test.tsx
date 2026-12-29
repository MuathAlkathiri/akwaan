import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";

/**
 * «اقرأ خصمك» with a video clip: the clip on the shared screen, then the
 * question, then the clock — and a clip that will not play never holds a match.
 *
 * The order is worked out from the server's `visibleFrom` alone, so every test
 * here only moves the clock and looks at which screen is up.
 */
const T0 = Date.parse("2026-01-01T00:00:00.000Z");
const DURATION = 8_000;
const TAIL = 800;
const CLIP = "/uploads/clips/clip.mp4";

const mocks = vi.hoisted(() => ({
  now: 0,
  phone: false,
  gameplayCommand: vi.fn(),
  presentationReadySocket: vi.fn(),
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => mocks.now }),
);
vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-01-01T00:00:00.000Z",
      teams: [
        { id: "team-a", name: "أسود الشمال" },
        { id: "team-b", name: "صقور الرياض" },
      ],
      participants: [],
      availableActions: [],
    } as unknown as LiveSessionSnapshot,
    snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:00.000Z"),
    gameplayCommand: mocks.gameplayCommand,
    connection: "connected",
    presentationReadySocket: mocks.presentationReadySocket,
    connectionEpoch: 1,
  }),
}));
vi.mock(
  "@/features/live-game-session/match/components/mobile-gameplay-shell",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/features/live-game-session/match/components/mobile-gameplay-shell")
    >()),
    useMobileSurface: () => mocks.phone,
  }),
);

import { RyoGameplayPanel } from "@/features/live-game-session/components/ryo-gameplay-panel";
import {
  RYO_CLIP_TAIL_MS,
  RYO_COUNTDOWN_MS,
} from "@/features/live-game-session/components/ryo-view-model";

/** The clip starts here in every test, unless a test says otherwise. */
const CLIP_START = T0 + 10_000;
const OPENS = CLIP_START + DURATION + TAIL;

const runtime = (
  over: {
    itemIndex?: number;
    replay?: number;
    revision?: number;
    media?: unknown;
    status?: string;
    visibleFrom?: number;
  } = {},
) => {
  const itemIndex = over.itemIndex ?? 1;
  const opens = over.visibleFrom ?? OPENS;
  return {
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision: over.revision ?? 7,
    mode: { key: "read-your-opponent", version: 1, stateSchemaVersion: 1 },
    modeState: { currentItemIndex: itemIndex, audioReplayCooldownSeconds: 2 },
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      modeState: {
        answeringTeamId: "team-a",
        opposingTeamId: "team-b",
        phase: "collecting",
        itemIndex,
        ...(over.replay !== undefined
          ? {
              audioReplaySequence: over.replay,
              audioReplayItemIndex: itemIndex,
              audioReplayAt: "2026-01-01T00:00:00.000Z",
            }
          : {}),
      },
      transitionRevision: 1,
      createdAt: new Date(T0).toISOString(),
      interaction: {
        id: `interaction-${itemIndex}`,
        revision: 3,
        status: over.status ?? "open",
        prompt: {
          id: "p-1",
          type: "ryo.item",
          schemaVersion: 1,
          payload: {
            itemJson: JSON.stringify({
              id: `item-${itemIndex}`,
              prompt: { ar: "وش اسم الترند؟" },
              answerMode: "multiple_choice",
              options: [
                { id: "o1", label: { ar: "أ" } },
                { id: "o2", label: { ar: "ب" } },
              ],
              media: over.media ?? {
                type: "video",
                ...(mocks.phone ? {} : { url: CLIP }),
                durationMs: DURATION,
              },
            }),
            actorRole: mocks.phone ? "answering" : "spectator",
            isAssignedActor: mocks.phone,
          },
          visibleFrom: new Date(opens).toISOString(),
          deadlineAt: new Date(opens + 60_000).toISOString(),
          metadata: {},
        },
        submissions: [],
      },
    },
    availableActions: ["submission:create", "mode:request-ryo-replay"],
  } as unknown as GameplayRuntimeSnapshot;
};

const held = (over: Record<string, unknown> = {}) =>
  ({
    ...runtime(),
    modeState: { awaitingPresentation: true },
    presentationSurface: {
      running: true,
      required: true,
      capability: "shared",
      generation: 2,
      preloadVideoUrl: CLIP,
      ...over,
    },
  }) as unknown as GameplayRuntimeSnapshot;

let plays: Array<{ at: number; volume: number; element: HTMLMediaElement }> =
  [];
let playResult: () => Promise<void>;

beforeEach(() => {
  mocks.phone = false;
  mocks.now = T0;
  mocks.gameplayCommand.mockReset();
  mocks.presentationReadySocket.mockReset().mockResolvedValue(undefined);
  plays = [];
  playResult = () => Promise.resolve();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    plays.push({ at: this.currentTime, volume: this.volume, element: this });
    return playResult();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const video = () => document.querySelector("video");
const refused = () =>
  Promise.reject(Object.assign(new Error("no"), { name: "NotAllowedError" }));

/** Renders at one instant and moves the room's clock from there. */
function open(first = runtime(), at = CLIP_START) {
  mocks.now = at;
  const view = render(<RyoGameplayPanel runtime={first} />);
  return {
    ...view,
    async show(next: GameplayRuntimeSnapshot, now: number) {
      mocks.now = now;
      await act(async () => {
        view.rerender(<RyoGameplayPanel runtime={next} />);
      });
    },
  };
}

describe("the shared screen: clip, then question, then clock", () => {
  it("agrees with the server on how long past its end a clip has the screen", () => {
    // Twinned with RYO_CLIP_TAIL_MS in the backend's ryo-gameplay.plugin.ts.
    expect(RYO_CLIP_TAIL_MS).toBe(TAIL);
  });

  it("plays the clip alone, with its sound, and shows no question", async () => {
    open();
    await act(async () => {});
    expect(screen.getByTestId("ryo-tv-clip")).toContainElement(video());
    expect(video()!.src).toContain("clip.mp4");
    expect(plays).toHaveLength(1);
    expect(plays[0]).toMatchObject({ at: 0, volume: 1 });
    expect(video()!.muted).toBe(false);
    expect(screen.queryByTestId("ryo-tv-question")).toBeNull();
    expect(document.body.textContent).not.toContain("وش اسم الترند");
  });

  it("waits for the clip's own start before playing", async () => {
    const view = open(runtime(), CLIP_START - 500);
    expect(plays).toHaveLength(0);
    await view.show(runtime(), CLIP_START);
    expect(plays).toHaveLength(1);
  });

  it("opens the question and its options when the clip has run", async () => {
    const view = open();
    const element = video();
    await view.show(runtime(), OPENS);
    expect(screen.queryByTestId("ryo-tv-clip")).toBeNull();
    expect(screen.getByTestId("ryo-tv-options").children).toHaveLength(2);
    expect(document.body.textContent).toContain("60");
    // The same element: it is buffered, and the browser already let it sound.
    expect(video()).toBe(element);
    expect(plays).toHaveLength(1);
  });

  it("never goes back to the clip once the question is up", async () => {
    const view = open();
    await view.show(runtime(), OPENS);
    await view.show(runtime({ revision: 8 }), OPENS - 5);
    expect(screen.getByTestId("ryo-tv-question")).toBeTruthy();
    expect(plays).toHaveLength(1);
  });

  it("counts down first, then the clip, on the first question", async () => {
    const first = runtime({ itemIndex: 0 });
    const view = open(first, CLIP_START - RYO_COUNTDOWN_MS + 10);
    expect(screen.getByTestId("ryo-tv-count")).toBeTruthy();
    expect(plays).toHaveLength(0);
    await view.show(first, CLIP_START);
    expect(screen.getByTestId("ryo-tv-clip")).toBeTruthy();
    expect(plays).toHaveLength(1);
    await view.show(first, OPENS);
    expect(screen.getByTestId("ryo-tv-question")).toBeTruthy();
  });

  it("joins the clip where it is when the screen reloads in the middle", async () => {
    open(runtime(), CLIP_START + 4_000);
    await act(async () => {});
    expect(plays[0]!.at).toBe(4);
  });
});

describe("replay", () => {
  it("replays once per request, beside the question", async () => {
    const view = open(runtime(), OPENS);
    const before = plays.length;
    video()!.currentTime = 8;
    // The very first request counts: nothing has been replayed yet.
    await view.show(runtime({ replay: 1, revision: 8 }), OPENS + 1_000);
    expect(plays).toHaveLength(before + 1);
    expect(plays.at(-1)!.at).toBe(0);
    expect(screen.getByTestId("ryo-tv-question")).toContainElement(video());
    await view.show(runtime({ replay: 1, revision: 9 }), OPENS + 2_000);
    expect(plays).toHaveLength(before + 1);
  });

  it("does not play an old request again after a reload", async () => {
    open(runtime({ replay: 3 }), OPENS + 5_000);
    await act(async () => {});
    expect(plays).toHaveLength(0);
  });

  it("asks the server from the host's screen", async () => {
    open(runtime(), OPENS + 5_000);
    fireEvent.click(screen.getByTestId("ryo-replay-button"));
    expect(mocks.gameplayCommand).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "request-ryo-replay" }),
    );
  });

  it("falls silent when the window closes", async () => {
    const view = open(runtime(), OPENS + 1_000);
    await act(async () => {});
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    pause.mockClear();
    await view.show(runtime(), OPENS + 61_000);
    expect(pause).toHaveBeenCalled();
  });
});

describe("a clip that will not play", () => {
  it("offers a press when the browser blocks sound, and still opens on time", async () => {
    playResult = refused;
    const view = open();
    await act(async () => {});
    playResult = () => Promise.resolve();
    mocks.now = CLIP_START + 3_000;
    await act(async () => {
      fireEvent.click(screen.getByTestId("ryo-clip-play"));
    });
    expect(plays).toHaveLength(2);
    expect(screen.queryByTestId("ryo-clip-play")).toBeNull();
    await view.show(runtime(), OPENS);
    expect(screen.getByTestId("ryo-tv-question")).toBeTruthy();
  });

  it("says so when the clip breaks, and still opens on time", async () => {
    const view = open();
    act(() => void video()!.dispatchEvent(new Event("error")));
    expect(screen.getByTestId("ryo-clip-failed").textContent).toBe(
      "تعذّر تحميل المقطع",
    );
    await view.show(runtime(), OPENS);
    expect(screen.getByTestId("ryo-tv-options")).toBeTruthy();
  });
});

describe("the barrier before the clip", () => {
  const outcomes = () =>
    mocks.presentationReadySocket.mock.calls.map(
      ([input]) => (input as { presentationOutcome: string }).presentationOutcome,
    );
  const canPlay = () =>
    act(async () => {
      video()!.dispatchEvent(new Event("canplaythrough"));
    });

  it("is ready only once the clip can be heard, and probes it once", async () => {
    render(<RyoGameplayPanel runtime={held()} />);
    expect(video()!.src).toContain("clip.mp4");
    expect(outcomes()).toEqual([]);
    await canPlay();
    // Rewinding after the probe makes a browser announce it all over again.
    await canPlay();
    expect(outcomes()).toEqual(["ready"]);
    expect(plays).toHaveLength(1);
    expect(plays[0]!.volume).toBe(0);
  });

  it("keeps the element it buffered for the clip itself", async () => {
    const view = open(held(), CLIP_START);
    const element = video();
    await canPlay();
    await view.show(runtime(), CLIP_START);
    expect(video()).toBe(element);
    expect(plays.at(-1)).toMatchObject({ at: 0, volume: 1 });
  });

  it("reports autoplay-blocked", async () => {
    playResult = refused;
    render(<RyoGameplayPanel runtime={held()} />);
    await canPlay();
    expect(outcomes()).toEqual(["autoplay-blocked"]);
  });

  it("reports media-unavailable for a broken clip and for a slow one", async () => {
    const broken = render(<RyoGameplayPanel runtime={held()} />);
    await act(async () => {
      video()!.dispatchEvent(new Event("error"));
    });
    expect(outcomes()).toEqual(["media-unavailable"]);
    broken.unmount();

    vi.useFakeTimers();
    mocks.presentationReadySocket.mockClear();
    render(<RyoGameplayPanel runtime={held()} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8_100);
    });
    expect(outcomes()).toEqual(["media-unavailable"]);
  });

  it("stays ready while the phones are slow to arrive", async () => {
    vi.useFakeTimers();
    render(<RyoGameplayPanel runtime={held()} />);
    await canPlay();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });
    expect(outcomes()).toEqual(["ready"]);
  });

  it("loads the clip again when the host retries", async () => {
    render(
      <RyoGameplayPanel
        runtime={held({
          failure: { reason: "media-unavailable", canRetry: true },
        })}
      />,
    );
    await act(async () => {
      video()!.dispatchEvent(new Event("error"));
    });
    const load = vi.mocked(HTMLMediaElement.prototype.load);
    load.mockClear();
    mocks.presentationReadySocket.mockClear();
    expect(document.body.textContent).toContain("تعذّر تحميل المقطع");
    expect(document.body.textContent).not.toContain("الصوتي");
    await act(async () => {
      fireEvent.click(screen.getByTestId("ryo-presentation-recover"));
    });
    expect(load).toHaveBeenCalled();
    expect(outcomes()).toContain("retry");
    expect(outcomes()).not.toContain("media-unavailable");
  });
});

describe("the phone", () => {
  beforeEach(() => {
    mocks.phone = true;
  });

  it("points at the screen while the clip plays, with no clip and no question", () => {
    open();
    expect(screen.getByTestId("ryo-phone-clip")).toBeTruthy();
    expect(video()).toBeNull();
    expect(document.body.textContent).not.toContain("وش اسم الترند");
  });

  it("then shows the question with the replay control, still with no clip", async () => {
    const view = open();
    await view.show(runtime(), OPENS);
    expect(screen.queryByTestId("ryo-phone-clip")).toBeNull();
    expect(screen.getByTestId("ryo-phone-replay")).toBeTruthy();
    expect(video()).toBeNull();
  });
});

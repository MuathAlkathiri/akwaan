import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { resetCountdownSoundForTests } from "@/features/live-game-session/match/components/countdown-sound";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  resetPhoneSoundForTests,
  setMicHeld,
} from "@/features/live-game-session/match/components/stage/phone-sound";
import {
  PlaySound,
  resetPlaySoundForTests,
  usePlaySound,
} from "@/features/live-game-session/match/components/stage/play-sound";
import { resetTurnAlertForTests } from "@/features/live-game-session/match/components/turn-alert";
import { resultTimeline } from "@/features/live-game-session/match/match-end";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * A game on two phones has no TV to sound it, so each phone sounds what its own
 * screen shows. Phones in a Match with a TV stay as silent as they were.
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: undefined }),
  usePlayableScopes: () => ({ data: undefined }),
}));

const NOW = Date.parse("2026-12-30T18:00:00.000Z");
const played: string[] = [];
const names = () => played.splice(0);
let tones = 0;

/** Only the turn cue makes its tone on this context; the set is spied on. */
class ToneContext {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  createOscillator() {
    tones += 1;
    const frequency = {
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
    };
    return { frequency, connect() {}, start() {}, stop() {} };
  }
  createGain() {
    const gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    return { gain, connect() {} };
  }
}

const spies = () => ({
  on: vi.spyOn(PlaySound, "on").mockReturnValue(true),
  hush: vi.spyOn(PlaySound, "hush").mockReturnValue(undefined),
  wake: vi.spyOn(PlaySound, "wake").mockResolvedValue(true),
});
let sound: ReturnType<typeof spies>;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  resetPhoneSoundForTests();
  resetPlaySoundForTests();
  resetCountdownSoundForTests();
  resetTurnAlertForTests();
  window.localStorage.clear();
  played.length = 0;
  tones = 0;
  (window as unknown as { AudioContext: unknown }).AudioContext = ToneContext;
  vi.spyOn(PlaySound, "play").mockImplementation((name) => {
    played.push(name);
    return true;
  });
  sound = spies();
});
afterEach(() => {
  vi.useRealTimers();
  delete (window as unknown as { AudioContext?: unknown }).AudioContext;
});

const session = (snapshot: LiveSessionSnapshot) =>
  ({
    snapshot,
    connection: "connected",
    snapshotReceivedAtMs: Date.now(),
    command: vi.fn(),
    gameplayCommand: vi.fn(),
    resync: vi.fn(),
    miniMatch: { finish: vi.fn(), end: vi.fn() },
  }) as never;

let speaker: ReturnType<typeof usePlaySound>;
function Speaker() {
  speaker = usePlaySound();
  return null;
}
const shell = (
  screens: "phones" | "tv" = "phones",
  children: React.ReactNode = <Speaker />,
  over: Partial<LiveSessionSnapshot> = {},
) => (
  <LiveSessionContext.Provider
    value={session({
      ...miniSnapshot({ screens, stage: over.gameplay ? "challenge" : "board" }),
      ...over,
    })}
  >
    <MobileGameplayShell participantId="p1">{children}</MobileGameplayShell>
  </LiveSessionContext.Provider>
);

describe("which phone sounds", () => {
  it("sounds on a phone that is its game's screen, never beside a TV", () => {
    const alone = render(shell());
    speaker("right");
    expect(names()).toEqual(["right"]);
    alone.unmount();
    render(shell("tv"));
    speaker("right");
    expect(names()).toEqual([]);
    expect(screen.queryByTestId("game-sound-switch")).toBeNull();
  });

  it("is unlocked by the end of a touch, and by every later one", () => {
    render(shell());
    fireEvent.pointerDown(document.body);
    expect(sound.on).not.toHaveBeenCalled();
    fireEvent.pointerUp(document.body);
    fireEvent.pointerUp(document.body);
    expect(sound.on).toHaveBeenCalledTimes(2);
  });

  it("comes back with the page, after a call or the background", () => {
    render(shell());
    fireEvent(document, new Event("visibilitychange"));
    fireEvent(window, new Event("pageshow"));
    expect(sound.wake).toHaveBeenCalledTimes(2);
  });

  it("never unlocks a phone beside a TV", () => {
    render(shell("tv"));
    fireEvent.pointerUp(document.body);
    fireEvent(document, new Event("visibilitychange"));
    expect(sound.on).not.toHaveBeenCalled();
    expect(sound.wake).not.toHaveBeenCalled();
  });
});

describe("the mute button", () => {
  it("silences this phone, cuts what is sounding, and is remembered", () => {
    const first = render(shell());
    const mute = screen.getByRole("switch", { name: "أصوات اللعبة" });
    expect(mute).toBeChecked();
    fireEvent.click(mute);
    expect(mute).not.toBeChecked();
    expect(sound.hush).toHaveBeenCalledTimes(1);
    speaker("boom");
    expect(names()).toEqual([]);
    // The page is opened again on the same phone.
    first.unmount();
    resetPhoneSoundForTests();
    render(shell());
    const again = screen.getByRole("switch", { name: "أصوات اللعبة" });
    expect(again).not.toBeChecked();
    fireEvent.click(again);
    speaker("boom");
    expect(names()).toEqual(["boom"]);
  });

  it("leaves «تنبيه دوري» its own switch", () => {
    render(shell());
    fireEvent.click(screen.getByRole("switch", { name: "أصوات اللعبة" }));
    expect(screen.getByRole("switch", { name: "تنبيه دوري" })).toBeChecked();
  });
});

describe("the microphone", () => {
  it("silences the phone while it listens, and cuts what is sounding", async () => {
    render(shell());
    const holder = {};
    act(() => setMicHeld(holder, true));
    expect(sound.hush).toHaveBeenCalledTimes(1);
    for (const name of ["tick", "right", "wrong", "skip"] as const) {
      speaker(name);
    }
    expect(names()).toEqual([]);
    await act(async () => setMicHeld(holder, false));
    // Brought back, and nothing late is played.
    expect(sound.wake).toHaveBeenCalledTimes(1);
    expect(names()).toEqual([]);
    speaker("tick");
    expect(names()).toEqual(["tick"]);
  });

  it("holds the boom until the mic is let go, but not for long", async () => {
    render(shell());
    const holder = {};
    act(() => setMicHeld(holder, true));
    speaker("boom");
    await act(async () => {
      vi.advanceTimersByTime(1_500);
      setMicHeld(holder, false);
    });
    expect(names()).toEqual(["boom"]);
    act(() => setMicHeld(holder, true));
    speaker("boom");
    await act(async () => {
      vi.advanceTimersByTime(4_000);
      setMicHeld(holder, false);
    });
    expect(names()).toEqual([]);
  });

  it("does not wake a muted phone's sound", async () => {
    render(shell());
    fireEvent.click(screen.getByRole("switch", { name: "أصوات اللعبة" }));
    const holder = {};
    act(() => setMicHeld(holder, true));
    speaker("boom");
    await act(async () => setMicHeld(holder, false));
    expect(names()).toEqual([]);
  });
});

/** مين أقرب, on the phone of نورة. */
const closest = () =>
  ({
    runtimeId: "r1",
    sessionId: "s1",
    mode: { key: "closest", version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: ["mode:submit-estimate"],
    completedRounds: [],
    transitions: [],
    serverTimestamp: new Date().toISOString(),
    modeState: {
      currentItemJson: JSON.stringify({
        id: "i1",
        prompt: "كم هدف؟",
        slider: { mode: "numeric-range", min: 0, max: 100, step: 1 },
      }),
      teamIdsJson: JSON.stringify(["t1", "t2"]),
      submissionStatusJson: JSON.stringify({ t1: false, t2: false }),
      assignedParticipantIdsJson: JSON.stringify({ t1: "p1", t2: "p2" }),
      currentItemIndex: 0,
      phase: "answering",
      actorTeamId: "t1",
      isAssignedActor: true,
    },
    activeRound: { id: "round", sequence: 1, status: "active", modeState: {} },
  }) as unknown as GameplayRuntimeSnapshot;

describe("a question reaching a phone", () => {
  it("is heard once, not as the question and the turn together", () => {
    const board = shell("phones", null);
    const view = render(board);
    fireEvent.pointerUp(document.body);
    const runtime = closest();
    const question = (screens: "phones" | "tv") =>
      shell(screens, <ClosestGameplayPanel runtime={runtime} />, {
        gameplay: runtime,
      } as never);
    view.rerender(question("phones"));
    expect(names()).toEqual(["question"]);
    expect(tones).toBe(0);
    // The same question in a later snapshot is not a new one.
    vi.advanceTimersByTime(2_000);
    view.rerender(question("phones"));
    expect(names()).toEqual([]);
    expect(tones).toBe(0);
  });

  it("keeps the turn's own tone on a phone beside a TV", () => {
    const view = render(shell("tv", null));
    fireEvent.pointerUp(document.body);
    const runtime = closest();
    view.rerender(
      shell("tv", <ClosestGameplayPanel runtime={runtime} />, {
        gameplay: runtime,
      } as never),
    );
    expect(tones).toBe(1);
    expect(names()).toEqual([]);
  });
});

/** The whole participant view, at a stage that began `agoMs` ago. */
const view = (snapshot: LiveSessionSnapshot, agoMs: number) => {
  (snapshot.match!.stage as { enteredAt?: string }).enteredAt = new Date(
    Date.now() - agoMs,
  ).toISOString();
  return (
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider value={session(snapshot)}>
        <LiveSessionClockContext.Provider value={Date.now()}>
          <ParticipantMatchView participantId="p2" />
        </LiveSessionClockContext.Provider>
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
};

const resultOf = (
  id: string,
  challengeKey: string,
  details: unknown,
  screens: "phones" | "tv" = "phones",
) =>
  miniSnapshot({
    stage: "challenge_result",
    screens,
    match: {
      unified: {
        picker: { participantId: "p1", teamId: "t1", displayName: "نورة" },
      },
      challengeResult: {
        id,
        challengeKey,
        tie: false,
        winnerTeamId: "t1",
        details,
      },
    },
  });
const BOMB = { kind: "bomb-recap", items: [] };
const TOP5 = {
  title: "أكثر الهدافين",
  entries: [
    { id: "a", label: "ماجد", rank: 1 },
    { id: "b", label: "سامي", rank: null },
  ],
  ownership: [
    { entryId: "a", ownerTeamId: "t1", actingTeamId: "t1", turn: 0 },
    { entryId: "b", ownerTeamId: "t2", actingTeamId: "t1", turn: 1 },
  ],
  revealOrder: ["a", "b"],
  top5Counts: { t1: 1, t2: 0 },
  trapCounts: { t1: 0, t2: 1 },
  winnerTeamId: "t1",
};

describe("a challenge's result", () => {
  it("is cheered once as it arrives, and never again on this page", () => {
    const first = render(view(resultOf("res-1", "bomb", BOMB), 200));
    expect(names()).toEqual(["win"]);
    first.unmount();
    render(view(resultOf("res-1", "bomb", BOMB), 400));
    expect(names()).toEqual([]);
  });

  it("is silent after a reload or a late return, and beside a TV", () => {
    const late = render(view(resultOf("res-2", "bomb", BOMB), 9_000));
    late.unmount();
    render(view(resultOf("res-3", "bomb", BOMB, "tv"), 200));
    expect(names()).toEqual([]);
  });

  const turnAll = () => {
    for (let i = 0; i < 6; i += 1) act(() => vi.advanceTimersByTime(2_450));
  };

  it("sounds أفضل 5 card by card, then the win", () => {
    render(view(resultOf("res-4", "top-5", TOP5), 200));
    turnAll();
    expect(names()).toEqual(["right", "wrong", "win"]);
  });

  it("turns أفضل 5's cards silently for a page reloaded in the middle", () => {
    render(view(resultOf("res-5", "top-5", TOP5), 9_000));
    turnAll();
    expect(names()).toEqual([]);
  });
});

describe("the end of the game", () => {
  const end = (screens: "phones" | "tv" = "phones", tie = false) =>
    miniSnapshot({
      stage: "match_complete",
      screens,
      match: {
        status: "completed",
        result: tie ? { tie: true } : { tie: false, winnerTeamId: "t1" },
      },
    });
  const { rollAt, crownAt } = resultTimeline(1);
  const play = (snapshot: () => LiveSessionSnapshot, from: number) => {
    const page = render(view(snapshot(), from));
    for (const at of [rollAt, crownAt, crownAt + 500, crownAt + 900]) {
      if (at + 50 >= from) page.rerender(view(snapshot(), at + 50));
    }
    return names();
  };

  it("sounds the roll, the crown and the crowd, each once", () => {
    expect(play(() => end(), 0)).toEqual(["roll", "fanfare", "cheer"]);
  });

  it("ends a draw with its own sounds", () => {
    expect(play(() => end("phones", true), 0)).toEqual(["roll", "draw", "clap"]);
  });

  it("is silent when opened after the crown, and beside a TV", () => {
    expect(play(() => end(), crownAt + 20_000)).toEqual([]);
    expect(play(() => end("tv"), 0)).toEqual([]);
  });
});

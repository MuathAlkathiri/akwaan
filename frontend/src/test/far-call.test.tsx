import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import {
  forgetFarSeatForTests,
  rememberFarSeat,
} from "@/features/live-game-session/far/far-seat";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { dropMic } from "@/features/live-game-session/voice/call-mic";
import {
  setCopyPlays,
  watchQuiet,
} from "@/features/live-game-session/voice/call-quiet";
import type { CallState } from "@/features/live-game-session/voice/voice-call";
import type {
  FarCallState,
  VoiceChannel,
  VoiceReply,
} from "@/features/live-game-session/voice/voice-channel";
import { miniSnapshot } from "./mini-match-fixture";

/** The call of a match with a TV and its far friend, over a line that is drawn. */

const said = vi.hoisted(() => ({ toast: vi.fn(), lines: [] as unknown[] }));
vi.mock("sonner", () => ({ toast: said.toast }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/",
}));
const listens = vi.hoisted(() => ({ enabled: [] as boolean[] }));
vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  useBombVoiceInput: ({ enabled }: { enabled: boolean }) => {
    listens.enabled.push(enabled);
    return {
      state: "idle",
      listening: false,
      stalled: false,
      transcript: "",
      muted: false,
      start: vi.fn(),
      stop: vi.fn(),
      toggleMute: vi.fn(),
      micStatus: () => undefined,
    };
  },
}));
interface Line {
  become: (state: CallState) => void;
  closed: boolean;
  spoke: unknown;
}
vi.mock("@/features/live-game-session/voice/voice-call", () => ({
  RelayedCall: class {
    closed = false;
    spoke: unknown;
    constructor(
      channel: VoiceChannel,
      _me: string,
      readonly become: (state: CallState) => void,
    ) {
      said.lines.push(this);
      void channel.join().then((answer) => {
        if (this.closed) return;
        become(answer.ok ? "on" : "off");
      });
    }
    setMic() {}
    speak(to: unknown) {
      this.spoke = to;
    }
    hush() {}
    wake() {}
    restart() {}
    levels = async () => ({});
    close() {
      this.closed = true;
    }
  },
}));
const line = () => said.lines.at(-1) as Line;

const TOKEN = `view_${"c".repeat(32)}`;
type Asked = VoiceReply<FarCallState & { far: boolean }>;

function server(answer: Asked, join: VoiceReply = { ok: true }) {
  let tell: (call: FarCallState) => void = () => {};
  const channel = {
    join: vi.fn(async () => join),
    publish: vi.fn(),
    hear: vi.fn(),
    answer: vi.fn(),
    leave: vi.fn(),
    listen: () => () => undefined,
    room: vi.fn(async () => answer),
    listenRoom: (listener: (call: FarCallState) => void) => {
      tell = listener;
      return () => undefined;
    },
  };
  return { channel, tell: (call: FarCallState) => act(() => tell(call)) };
}

const holding = {
  runtimeId: "r1",
  sessionId: "s1",
  mode: { key: "bomb", version: 1, stateSchemaVersion: 1 },
  status: "round-active",
  revision: 4,
  activeTeamId: "t1",
  availableActions: ["mode:submit-answer", "mode:skip"],
  completedRounds: [],
  transitions: [],
  serverTimestamp: new Date().toISOString(),
  prompt: "مين هذا اللاعب؟",
  currentItem: { id: "i1", index: 1, totalItems: 10 },
  modeState: {},
  activeRound: {
    id: "round",
    sequence: 1,
    status: "active",
    activeTeamId: "t1",
    activeParticipantId: "p1",
    modeState: { phase: "presenting", itemIndex: 1, itemCount: 10 },
  },
};

function page(channel: object, over: object = {}, epoch = 1) {
  const snapshot = miniSnapshot({ screens: "tv", ...over });
  return (
    <LiveSessionContext.Provider
      value={
        {
          snapshot,
          snapshotReceivedAtMs: Date.now(),
          connection: "connected",
          connectionEpoch: epoch,
          voice: channel,
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId="p1">
        {snapshot.gameplay && (
          <BombGameplayPanel runtime={snapshot.gameplay as never} />
        )}
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
}
const settle = () => act(() => vi.advanceTimersByTimeAsync(50));
const farSeat = () =>
  rememberFarSeat({ sessionId: "s1", token: TOKEN, way: "screen" });
const enter = async () => {
  fireEvent.click(screen.getByTestId("far-call-enter"));
  await settle();
};

const getUserMedia = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  said.lines.length = 0;
  said.toast.mockClear();
  listens.enabled.length = 0;
  window.sessionStorage.clear();
  forgetFarSeatForTests();
  getUserMedia.mockReset().mockImplementation(async () => {
    const track = { enabled: true, readyState: "live", stop: vi.fn() };
    return { getAudioTracks: () => [track] };
  });
  vi.stubGlobal("navigator", {
    ...navigator,
    userAgent: navigator.userAgent,
    vendor: "",
    mediaDevices: { getUserMedia },
    permissions: { query: async () => ({ state: "granted" }) },
  });
});
afterEach(() => {
  // The room leaves its microphone for a next game: close it first.
  cleanup();
  dropMic();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a phone in the room", () => {
  it.each([
    ["the call is switched off", { ok: false, code: "VOICE_OFF" }],
    ["no far friend plays", { ok: true, open: false, far: false }],
  ] as [string, Asked][])("shows nothing while %s", async (_, answer) => {
    const { channel } = server(answer);
    render(page(channel));
    await settle();
    expect(screen.queryByTestId("far-call")).toBeNull();
    expect(channel.join).not.toHaveBeenCalled();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("is offered the call when a far friend comes, and is never put in it", async () => {
    const { channel, tell } = server({ ok: true, open: false, far: false });
    render(page(channel));
    await settle();
    tell({ open: true });
    await settle();
    expect(screen.getByTestId("far-call")).toHaveTextContent("معكم واحد بعيد");
    expect(screen.getByTestId("far-call-enter")).toHaveTextContent(
      "خل جوالي للمكالمة",
    );
    expect(channel.join).not.toHaveBeenCalled();
    expect(getUserMedia).not.toHaveBeenCalled();
    await enter();
    expect(channel.join).toHaveBeenCalledWith({ take: true });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("voice-mute")).toHaveTextContent("اكتم");
    expect(screen.queryByTestId("voice-to")).toBeNull();
    expect(line().spoke).toBe("all");
  });

  it("says whose phone it is, and leaves when another takes it", async () => {
    const { channel, tell } = server({
      ok: true,
      open: true,
      far: false,
      phone: "p2",
    });
    render(page(channel));
    await settle();
    expect(screen.getByTestId("far-call")).toHaveTextContent(
      "المكالمة على جوال فهد",
    );
    await enter();
    tell({ open: true, phone: "p1" });
    tell({ open: true, phone: "p2" });
    act(() => line().become("off"));
    await settle();
    expect(said.toast).toHaveBeenCalledWith("المكالمة على جوال فهد");
    expect(screen.getByTestId("far-call-enter")).toBeInTheDocument();
    expect(screen.queryByTestId("voice-mute")).toBeNull();
    // It can be taken back, with a microphone once more.
    await enter();
    expect(screen.getByTestId("voice-mute")).toBeInTheDocument();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("comes back after a lost network without taking the place again", async () => {
    const { channel } = server({ ok: true, open: true, far: false });
    const { rerender } = render(page(channel));
    await settle();
    await enter();
    rerender(page(channel, {}, 2));
    await settle();
    expect(channel.join.mock.calls).toEqual([
      [{ take: true }],
      [{ take: false }],
    ]);
    cleanup();
    render(page(channel));
    await settle();
    expect(channel.join).toHaveBeenLastCalledWith({ take: false });
  });

  it("hangs up", async () => {
    const { channel } = server({ ok: true, open: true, far: false });
    render(page(channel));
    await settle();
    await enter();
    fireEvent.click(screen.getByTestId("far-call-leave"));
    await settle();
    expect(line().closed).toBe(true);
    expect(screen.getByTestId("far-call-enter")).toBeInTheDocument();
  });

  it("answers the bomb by voice as before, in the call or out of it", async () => {
    const { channel } = server({ ok: true, open: true, far: false });
    render(page(channel, { stage: "challenge", gameplay: holding }));
    await settle();
    expect(screen.getByTestId("bomb-phone-voice")).toBeInTheDocument();
    await enter();
    expect(screen.getByTestId("bomb-phone-voice")).toBeInTheDocument();
    expect(listens.enabled.at(-1)).toBe(true);
  });
});

describe("the far friend's phone", () => {
  it("shows its link, and goes in with a press", async () => {
    farSeat();
    const { channel, tell } = server({ ok: true, open: true, far: true });
    render(page(channel));
    await settle();
    expect(channel.room).toHaveBeenCalledWith(TOKEN);
    expect(screen.getByTestId("far-call-enter")).toHaveTextContent(
      "ادخل المكالمة",
    );
    await enter();
    expect(screen.getByTestId("far-call")).toHaveTextContent(
      "ننتظر جوال من الغرفة",
    );
    tell({ open: true, phone: "p2" });
    expect(screen.getByTestId("far-call")).toHaveTextContent("أنت في المكالمة");
  });

  it("is not taken for the room's phone when its link is off", async () => {
    farSeat();
    const { channel } = server({ ok: true, open: true, far: false });
    render(page(channel));
    await settle();
    expect(screen.queryByTestId("far-call")).toBeNull();
  });

  it("types in the bomb while it is in the call, and only then", async () => {
    farSeat();
    const { channel } = server({ ok: true, open: true, far: true });
    render(page(channel, { stage: "challenge", gameplay: holding }));
    await settle();
    expect(screen.getByTestId("bomb-phone-voice")).toBeInTheDocument();
    expect(listens.enabled.at(-1)).toBe(true);
    await enter();
    expect(screen.queryByTestId("bomb-phone-voice")).toBeNull();
    expect(listens.enabled.at(-1)).toBe(false);
    expect(screen.getByTestId("bomb-phone-answer")).toBeEnabled();
    fireEvent.click(screen.getByTestId("far-call-leave"));
    await settle();
    expect(screen.getByTestId("bomb-phone-voice")).toBeInTheDocument();
  });

  it("is quiet while the TV's copy plays a clip", () => {
    const heard: boolean[] = [];
    const stop = watchQuiet((quiet) => heard.push(quiet));
    setCopyPlays(true);
    setCopyPlays(true);
    setCopyPlays(false);
    stop();
    setCopyPlays(true);
    expect(heard).toEqual([true, false]);
    setCopyPlays(false);
  });
});

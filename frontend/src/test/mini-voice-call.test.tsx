import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import { BombTypedPhone } from "@/features/live-game-session/components/bomb-typed-phone";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  resetPhoneSoundForTests,
  setMicHeld,
} from "@/features/live-game-session/match/components/stage/phone-sound";
import {
  askMicForCall,
  dropMic,
} from "@/features/live-game-session/voice/call-mic";
import { CLIP_STUCK_MS } from "@/features/live-game-session/voice/call-quiet";
import { MIC_SETTLE_MS } from "@/features/live-game-session/voice/use-voice-call";
import { savesSilence } from "@/features/live-game-session/voice/voice-call";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import type {
  HeardVoices,
  VoiceChannel,
  VoiceNotice,
  VoiceReply,
} from "@/features/live-game-session/voice/voice-channel";
import { miniSnapshot } from "./mini-match-fixture";

/** The call of a game on phones, over a relay and a microphone that are drawn. */

class FakeTrack {
  enabled = true;
  muted = false;
  readyState: "live" | "ended" = "live";
  onmute?: () => void;
  onunmute?: () => void;
  onended?: () => void;
  copies: FakeTrack[] = [];
  clone() {
    const copy = new FakeTrack();
    this.copies.push(copy);
    return copy;
  }
  stop() {
    this.readyState = "ended";
  }
}

/** Every line made, the last one being the one in use. */
let lines: FakeLine[] = [];
class FakeLine {
  connectionState = "new";
  signalingState = "stable";
  localDescription: { sdp: string } | null = null;
  ontrack?: (event: unknown) => void;
  onconnectionstatechange?: () => void;
  sent: {
    sender: { track: FakeTrack; replaceTrack: (t: FakeTrack) => Promise<void> };
    mid: string;
  }[] = [];
  level = 0;
  closed = false;
  constructor() {
    lines.push(this);
  }
  addTransceiver(track: FakeTrack) {
    const sender = {
      track,
      replaceTrack: async (next: FakeTrack) => {
        sender.track = next;
      },
    };
    const made = { sender, mid: String(this.sent.length) };
    this.sent.push(made);
    return made;
  }
  async createOffer() {
    return { type: "offer", sdp: "v=0 offer" };
  }
  async createAnswer() {
    return { type: "answer", sdp: "v=0 answer" };
  }
  async setLocalDescription(one: { sdp: string }) {
    this.localDescription = one;
  }
  async setRemoteDescription({ type }: { type: string }) {
    if (type === "offer") {
      this.ontrack?.({ track: new FakeTrack(), transceiver: { mid: "7" } });
    }
    this.become("connected");
  }
  become(state: string) {
    this.connectionState = state;
    this.onconnectionstatechange?.();
  }
  async getStats() {
    return [{ type: "inbound-rtp", mid: "7", audioLevel: this.level }];
  }
  close() {
    this.closed = true;
  }
}
const line = () => lines.at(-1)!;
/** What leaves this phone now: for everybody, for its side, or nothing. */
const speaking = () => {
  const [all, team] = line().sent.map(
    ({ sender: { track } }) => track.enabled && track.readyState === "live",
  );
  return all && team ? "both" : all ? "all" : team ? "team" : "nobody";
};

function wire(over: Partial<Record<"join" | "publish", () => unknown>> = {}) {
  const listeners = new Set<(notice: VoiceNotice) => void>();
  const heard: HeardVoices = {
    sdp: "v=0",
    voices: [{ mid: "7", from: "p2" }],
    more: false,
  };
  const channel = {
    join: vi.fn(async () => (over.join?.() ?? { ok: true }) as VoiceReply),
    publish: vi.fn(
      async () =>
        (over.publish?.() ?? { ok: true, sdp: "v=0" }) as VoiceReply<{
          sdp: string;
        }>,
    ),
    hear: vi.fn(async () => ({ ok: true as const, ...heard })),
    answer: vi.fn(async () => ({ ok: true as const })),
    leave: vi.fn(),
    listen: (listener: (notice: VoiceNotice) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  } satisfies VoiceChannel;
  const tell = (notice: VoiceNotice) =>
    listeners.forEach((listener) => listener(notice));
  return { channel, tell, heard };
}

const TEAMS = { mates: [["t1", "سارة"]] as const };
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

function phone(
  channel: VoiceChannel,
  over: Parameters<typeof miniSnapshot>[0] = {},
  epoch = 1,
  children: React.ReactNode = null,
) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot: miniSnapshot(over),
            connection: "connected",
            connectionEpoch: epoch,
            voice: channel,
            command: vi.fn(),
            gameplayCommand: vi.fn(),
          } as never
        }
      >
        <MobileGameplayShell participantId="p1">{children}</MobileGameplayShell>
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
}

const mute = () => screen.getByTestId("voice-mute");
/** The bomb with this phone («t1») or with the other side. */
const bomb = (team: "t1" | "t2", itemIndex = 1) =>
  ({
    runtimeId: "r1",
    mode: { key: "bomb", version: 1 },
    status: "round-active",
    revision: itemIndex,
    availableActions: team === "t1" ? ["mode:submit-answer", "mode:skip"] : [],
    transitions: [],
    activeTeamId: team,
    prompt: `سؤال ${itemIndex}`,
    currentItem: { id: `i${itemIndex}`, index: itemIndex, totalItems: 10 },
    modeState: {},
    activeRound: {
      id: "round",
      activeTeamId: team,
      activeParticipantId: team === "t1" ? "p1" : "p2",
      modeState: { phase: "presenting", itemIndex },
    },
  }) as unknown as GameplayRuntimeSnapshot;
const hushed = () =>
  [...document.querySelectorAll("audio")].map(({ muted }) => muted);

describe("the call of a game on phones", () => {
  let mics: FakeTrack[] = [];
  const getUserMedia = vi.fn();
  const permission = { state: "granted" };

  beforeEach(() => {
    vi.useFakeTimers();
    lines = [];
    mics = [];
    permission.state = "granted";
    window.sessionStorage.clear();
    resetPhoneSoundForTests();
    vi.stubGlobal("RTCPeerConnection", FakeLine);
    vi.stubGlobal(
      "MediaStream",
      class {
        constructor(readonly tracks: unknown[]) {}
      },
    );
    getUserMedia.mockReset().mockImplementation(async () => {
      const track = new FakeTrack();
      mics.push(track);
      return { getAudioTracks: () => [track], getTracks: () => [track] };
    });
    vi.stubGlobal("navigator", {
      ...navigator,
      userAgent: navigator.userAgent,
      vendor: "",
      mediaDevices: { getUserMedia },
      permissions: { query: async () => permission },
    });
    Object.defineProperty(HTMLMediaElement.prototype, "srcObject", {
      configurable: true,
      writable: true,
      value: null,
    });
    // A player that starts and stops as a browser's does.
    const on = new WeakSet<HTMLMediaElement>();
    vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockImplementation(
      function (this: HTMLMediaElement) {
        return !on.has(this);
      },
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(
      async function (this: HTMLMediaElement) {
        on.add(this);
      },
    );
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      on.delete(this);
      this.dispatchEvent(new Event("pause"));
    });
  });
  afterEach(() => {
    // The room leaves its microphone for a next game: close it first.
    cleanup();
    dropMic();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function inCall(over: Parameters<typeof miniSnapshot>[0] = TEAMS) {
    const wired = wire();
    const view = render(phone(wired.channel, over));
    await wait(50);
    return { ...wired, ...view, over };
  }

  it("is not there while it is switched off, and asks for nothing", async () => {
    const { channel } = wire({
      join: () => ({ ok: false, code: "VOICE_OFF" }),
    });
    render(phone(channel, TEAMS));
    await wait(60_000);
    expect(channel.join).toHaveBeenCalledTimes(1);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(lines).toHaveLength(0);
    expect(screen.queryByTestId("voice-mute")).toBeNull();
    expect(screen.queryByTestId("voice-allow")).toBeNull();
    expect(screen.queryByTestId("chat-strip")).toBeNull();
  });

  it("is never tried in a Match with a TV", async () => {
    const { channel } = wire();
    render(phone(channel, { screens: "tv" }));
    await wait(5_000);
    expect(channel.join).not.toHaveBeenCalled();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("opens by itself, with what the tap that joined opened", async () => {
    askMicForCall();
    permission.state = "prompt";
    const { channel } = await inCall();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(channel.publish).toHaveBeenCalledWith(
      expect.objectContaining({ mids: { all: "0", team: "1" } }),
    );
    expect(mute()).toHaveTextContent("اكتم");
    expect(speaking()).toBe("all");
    expect(hushed()).toEqual([false]);
  });

  it("hears with no microphone, and takes one when it is allowed", async () => {
    permission.state = "prompt";
    const { channel } = await inCall();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(channel.publish).not.toHaveBeenCalled();
    expect(hushed()).toEqual([false]);
    getUserMedia.mockRejectedValueOnce(new DOMException("", "NotAllowedError"));
    fireEvent.click(screen.getByTestId("voice-allow"));
    await wait(50);
    expect(screen.getByTestId("voice-allow")).toHaveTextContent("شغّل المايك");
    fireEvent.click(screen.getByTestId("voice-allow"));
    await wait(50);
    expect(channel.publish).toHaveBeenCalledTimes(1);
    expect(speaking()).toBe("all");
  });

  it("says so when only the browser's settings can allow it", async () => {
    permission.state = "denied";
    await inCall();
    expect(screen.getByTestId("voice-allow")).toHaveTextContent("المايك مقفول");
  });

  it("mutes the player and nobody else, and remembers it", async () => {
    const { unmount } = await inCall();
    fireEvent.click(mute());
    expect(speaking()).toBe("nobody");
    expect(hushed()).toEqual([false]);
    expect(mute()).toHaveAttribute("aria-pressed", "true");
    unmount();
    await inCall();
    expect(speaking()).toBe("nobody");
    fireEvent.click(mute());
    expect(speaking()).toBe("all");
  });

  it("speaks to one side or to everybody, in the chat's own words", async () => {
    await inCall();
    const to = screen.getByTestId("voice-to");
    expect(to).toHaveTextContent("الكل");
    fireEvent.click(to);
    expect(to).toHaveTextContent("فريقي بس");
    expect(speaking()).toBe("team");
    fireEvent.click(to);
    expect(speaking()).toBe("all");
  });

  it("offers no side to speak to between two players", async () => {
    await inCall({});
    expect(screen.queryByTestId("voice-to")).toBeNull();
  });

  it("does not turn «فريقي بس» into everybody when the mate leaves", async () => {
    const { channel, rerender } = await inCall();
    fireEvent.click(screen.getByTestId("voice-to"));
    rerender(phone(channel, {}));
    await wait(50);
    expect(speaking()).toBe("team");
    expect(screen.getByTestId("voice-to")).toHaveTextContent("فريقي بس");
  });

  it("rings whoever is talking", async () => {
    await inCall();
    const ringed = () => document.querySelectorAll("[class*=talking]").length;
    expect(ringed()).toBe(0);
    line().level = 0.4;
    await wait(900);
    expect(ringed()).toBe(1);
    line().level = 0;
    await wait(1_300);
    expect(ringed()).toBe(0);
  });

  it("is apart from the game's own sounds", async () => {
    await inCall();
    fireEvent.click(screen.getByTestId("game-sound-switch"));
    expect(speaking()).toBe("all");
    expect(hushed()).toEqual([false]);
  });

  describe("silent both ways", () => {
    it("while the phone listens or records, and back after", async () => {
      await inCall();
      const holder = {};
      act(() => setMicHeld(holder, true));
      expect(speaking()).toBe("nobody");
      expect(hushed()).toEqual([true]);
      act(() => setMicHeld(holder, false));
      expect(speaking()).toBe("all");
      expect(hushed()).toEqual([false]);
      await wait(MIC_SETTLE_MS + 50);
      // It lived through it: nothing is opened again.
      expect(getUserMedia).toHaveBeenCalledTimes(1);
    });

    it("stays muted after it for a player who was", async () => {
      await inCall();
      fireEvent.click(mute());
      const holder = {};
      act(() => setMicHeld(holder, true));
      act(() => setMicHeld(holder, false));
      expect(speaking()).toBe("nobody");
      expect(hushed()).toEqual([false]);
    });

    it.each([
      ["ended", (track: FakeTrack) => track.stop()],
      ["silent", (track: FakeTrack) => void (track.muted = true)],
    ])("opens a microphone that came back %s again", async (_, kill) => {
      await inCall();
      const holder = {};
      act(() => setMicHeld(holder, true));
      kill(mics[0]!);
      act(() => setMicHeld(holder, false));
      await wait(MIC_SETTLE_MS + 100);
      expect(getUserMedia).toHaveBeenCalledTimes(2);
      expect(line().sent[0]!.sender.track).toBe(mics[1]);
      expect(speaking()).toBe("all");
    });

    it("is not missed when a clip begins right after the listening", async () => {
      await inCall();
      const holder = {};
      act(() => setMicHeld(holder, true));
      mics[0]!.stop();
      act(() => setMicHeld(holder, false));
      const clip = new Audio();
      await act(async () => void clip.play());
      await wait(MIC_SETTLE_MS + 100);
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      act(() => clip.pause());
      await wait(MIC_SETTLE_MS + 100);
      expect(getUserMedia).toHaveBeenCalledTimes(2);
      expect(speaking()).toBe("all");
    });

    it("keeps trying when the phone is still busy, then asks the player", async () => {
      await inCall();
      getUserMedia.mockRejectedValue(new DOMException("", "NotReadableError"));
      const holder = {};
      act(() => setMicHeld(holder, true));
      mics[0]!.stop();
      act(() => setMicHeld(holder, false));
      await wait(60_000);
      expect(getUserMedia.mock.calls.length).toBeGreaterThan(2);
      expect(screen.getByTestId("voice-allow")).toBeInTheDocument();
      expect(hushed()).toEqual([false]);
    });

    it.each([
      ["stops", (clip: HTMLAudioElement) => clip.pause()],
      [
        "fails",
        (clip: HTMLAudioElement) => {
          Object.defineProperty(clip, "error", { value: {} });
          clip.dispatchEvent(new Event("error"));
        },
      ],
      [
        "is turned down",
        (clip: HTMLAudioElement) => {
          clip.volume = 0;
          clip.dispatchEvent(new Event("volumechange"));
        },
      ],
    ])("while a clip plays, until it %s", async (_, end) => {
      await inCall();
      // As the game's own clips: never in the page.
      const clip = new Audio();
      await act(async () => void clip.play());
      expect(speaking()).toBe("nobody");
      expect(hushed()).toEqual([true]);
      act(() => end(clip));
      expect(speaking()).toBe("all");
      expect(hushed()).toEqual([false]);
    });

    it("does not wait for a clip that stands still", async () => {
      await inCall();
      const clip = new Audio();
      await act(async () => void clip.play());
      await wait(CLIP_STUCK_MS - 1_000);
      expect(speaking()).toBe("nobody");
      await wait(1_600);
      expect(speaking()).toBe("all");
    });

    it("waits for the last of them when two overlap", async () => {
      await inCall();
      const clip = new Audio();
      const holder = {};
      await act(async () => void clip.play());
      act(() => setMicHeld(holder, true));
      act(() => clip.pause());
      expect(speaking()).toBe("nobody");
      act(() => setMicHeld(holder, false));
      expect(speaking()).toBe("all");
    });
  });

  describe("comes back", () => {
    it("after the line is lost", async () => {
      const { channel } = await inCall();
      act(() => line().become("failed"));
      expect(mute()).toHaveTextContent("يتصل");
      await wait(1_500);
      expect(lines).toHaveLength(2);
      expect(lines[0]!.closed).toBe(true);
      expect(channel.publish).toHaveBeenCalledTimes(2);
      expect(speaking()).toBe("all");
      expect(mute()).toHaveTextContent("اكتم");
    });

    it("with the same choices after the phone's connection is new", async () => {
      const { channel, rerender } = await inCall();
      fireEvent.click(screen.getByTestId("voice-to"));
      rerender(phone(channel, TEAMS, 2));
      await wait(50);
      expect(lines).toHaveLength(2);
      expect(speaking()).toBe("team");
      expect(getUserMedia).toHaveBeenCalledTimes(1);
    });

    it("when the server closed this phone's line", async () => {
      const { tell } = await inCall();
      act(() => tell("again"));
      await wait(50);
      expect(lines).toHaveLength(2);
      expect(speaking()).toBe("all");
    });

    it("when the relay could not be reached at first", async () => {
      let tries = 0;
      const { channel } = wire({
        publish: () =>
          (tries += 1) < 3 ? { ok: false, code: "VOICE_FAILED" } : undefined,
      });
      render(phone(channel, TEAMS));
      await wait(50);
      await wait(6_000);
      await wait(50);
      expect(tries).toBe(3);
      expect(mute()).toHaveTextContent("اكتم");
    });

    it("after the phone was locked, with a microphone that lives", async () => {
      await inCall();
      const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
      mics[0]!.stop();
      await wait(40_000);
      hidden.mockReturnValue(false);
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
      await wait(MIC_SETTLE_MS + 200);
      expect(getUserMedia).toHaveBeenCalledTimes(2);
      expect(line()).not.toBe(lines[0]);
      expect(speaking()).toBe("all");
    });
  });

  it("asks once for the voices, however many changes came", async () => {
    const { channel, tell } = await inCall();
    channel.hear.mockClear();
    act(() => {
      tell("changed");
      tell("changed");
      tell("changed");
    });
    await wait(50);
    expect(channel.hear).toHaveBeenCalledTimes(1);
  });

  it.each(["over", "elsewhere"] as const)(
    "lets the microphone go when it is told «%s»",
    async (notice) => {
      const { tell } = await inCall();
      act(() => tell(notice));
      await wait(60_000);
      expect(mics[0]!.readyState).toBe("ended");
      expect(line().closed).toBe(true);
      expect(lines).toHaveLength(1);
      expect(screen.queryByTestId("voice-mute")).toBeNull();
    },
  );

  it("keeps the microphone for the next game, and no longer", async () => {
    const first = await inCall();
    first.unmount();
    expect(first.channel.leave).toHaveBeenCalled();
    permission.state = "prompt";
    const next = await inCall();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(speaking()).toBe("all");
    next.unmount();
    await wait(10_000);
    expect(mics[0]!.readyState).toBe("ended");
    expect(document.querySelectorAll("audio")).toHaveLength(0);
  });

  describe("with the bomb in hand", () => {
    const engines: object[] = [];
    beforeEach(() => {
      engines.length = 0;
      vi.stubGlobal(
        "SpeechRecognition",
        class {
          onend?: () => void;
          constructor() {
            engines.push(this);
          }
          start() {}
          stop() {}
          abort() {
            this.onend?.();
          }
        },
      );
    });
    const holding = (
      channel: VoiceChannel,
      { team = "t1" as "t1" | "t2", item = 1, epoch = 1 } = {},
    ) =>
      phone(
        channel,
        {},
        epoch,
        <BombGameplayPanel runtime={bomb(team, item)} />,
      );
    const answerMic = () => screen.queryByTestId("bomb-phone-voice");

    it("is typed only, turn after turn, and never takes the call's microphone", async () => {
      const { channel } = wire();
      const { rerender } = render(holding(channel));
      await wait(50);
      for (const [item, team] of (
        ["t1", "t2", "t1", "t2", "t1"] as const
      ).entries()) {
        rerender(holding(channel, { team, item: item + 1 }));
        await wait(2_000);
        expect(answerMic()).toBeNull();
        expect(speaking()).toBe("all");
        expect(hushed()).toEqual([false]);
      }
      expect(engines).toHaveLength(0);
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      expect(screen.getAllByTestId("voice-mute").length).toBeGreaterThan(0);
      expect(screen.getByTestId("bomb-phone-answer")).toBeInTheDocument();
    });

    it("stays typed only while the line drops and comes back", async () => {
      const { channel, tell } = wire();
      const { rerender } = render(holding(channel));
      await wait(50);
      const seen: boolean[] = [];
      const look = () => seen.push(answerMic() !== null);
      const watching = new MutationObserver(look);
      watching.observe(document.body, { childList: true, subtree: true });
      act(() => line().become("disconnected"));
      look();
      act(() => line().become("failed"));
      await wait(1_500);
      // The phone's own connection is new, and the server asks it to wait.
      channel.join.mockResolvedValueOnce({ ok: false, code: "NO_ANSWER" });
      channel.join.mockResolvedValueOnce({
        ok: false,
        code: "VOICE_NOT_SEATED",
      });
      rerender(holding(channel, { epoch: 2 }));
      await wait(4_000);
      act(() => tell("again"));
      await wait(100);
      watching.disconnect();
      expect(screen.getAllByTestId("voice-mute")[0]).toHaveTextContent("اكتم");
      expect(seen).not.toContain(true);
      expect(engines).toHaveLength(0);
    });

    it("gives the answer microphone back when the call is over", async () => {
      const { channel, tell } = wire();
      render(holding(channel));
      await wait(50);
      act(() => tell("over"));
      await wait(50);
      expect(answerMic()).toBeInTheDocument();
      fireEvent.click(answerMic()!);
      expect(engines).toHaveLength(1);
    });

    it("lets go of the answer microphone when the call comes late", async () => {
      const { channel } = wire();
      let answer = (_: VoiceReply) => {};
      channel.join.mockImplementationOnce(
        () => new Promise<VoiceReply>((resolve) => (answer = resolve)),
      );
      render(holding(channel));
      await wait(50);
      fireEvent.click(answerMic()!);
      expect(engines).toHaveLength(1);
      answer({ ok: true });
      await wait(3_000);
      expect(answerMic()).toBeNull();
      expect(engines).toHaveLength(1);
      expect(speaking()).toBe("all");
    });

    it("keeps its answer microphone where the call is switched off", async () => {
      const { channel } = wire({
        join: () => ({ ok: false, code: "VOICE_OFF" }),
      });
      render(holding(channel));
      await wait(3_000);
      expect(answerMic()).toHaveTextContent("قلها بصوتك");
      fireEvent.click(answerMic()!);
      expect(engines).toHaveLength(1);
    });
  });

  it("has its mute beside the bomb's own buttons, and leaves the field its focus", async () => {
    const { channel } = wire();
    render(
      phone(
        channel,
        TEAMS,
        1,
        <BombTypedPhone
          seconds={30}
          share={0.5}
          hurry={false}
          still={false}
          prompt="مين هذا؟"
          inputRef={{ current: null }}
          answer=""
          onAnswer={vi.fn()}
          holder={{
            onSubmit: vi.fn(),
            canSend: true,
            onSkip: vi.fn(),
            canSkip: true,
            mic: "off",
            onMic: vi.fn(),
          }}
        />,
      ),
    );
    await wait(50);
    const own = screen
      .getByTestId("bomb-phone-controls")
      .querySelector("[data-testid=voice-mute]")!;
    // `fireEvent` answers false when the press was kept from the field.
    expect(fireEvent.mouseDown(own)).toBe(false);
    fireEvent.click(own);
    expect(speaking()).toBe("nobody");
  });
});

describe("what a silent line sends", () => {
  it("is asked to be next to nothing", () => {
    expect(
      savesSilence(
        "a=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\na=rtpmap:0 PCMU/8000\r\n",
      ),
    ).toBe(
      "a=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1;usedtx=1\r\na=rtpmap:0 PCMU/8000\r\n",
    );
  });
});

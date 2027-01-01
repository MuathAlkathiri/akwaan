import { io, type Socket } from "socket.io-client";
import { runtimeConfig } from "@/config/runtime-config";

/**
 * A call between a few phones, whatever carries it. The page knows only this,
 * so another carrier (Cloudflare Realtime) can take `PeerCall`'s place.
 */
export interface VoiceCall {
  /** Takes a place in the room, or opens a new one. Resolves to its code. */
  join(room?: string): Promise<{ room: string } | { refused: "FULL" | "FAILED" }>;
  /** What the others hear from now on; nothing at all with `null`. */
  setMic(track: MediaStreamTrack | null): Promise<void>;
  /** How loud each side is now, 0 to 1; absent when it is not known. */
  levels(): Promise<CallLevels>;
  close(): void;
}

export interface CallLevels {
  me?: number;
  phones: Record<string, number>;
}

export interface CallPhone {
  id: string;
  /** 1 to 4, the same on every phone. */
  number: number;
  state: "connecting" | "connected" | "failed";
  sound: MediaStream | null;
  /** How they reached each other, e.g. «srflx-host udp». Never an address. */
  route?: string;
  /** From the first greeting to the first connection. */
  tookMs?: number;
}

export interface CallView {
  /** `off`: the test is switched off. `down`: the room cannot be reached now. */
  link: "connecting" | "ready" | "off" | "down";
  me?: number;
  phones: CallPhone[];
}

/** No TURN server stands behind this test: some networks never connect. */
const ICE_SERVERS = [{ urls: "stun:stun.cloudflare.com:3478" }];
const CONNECT_LIMIT_MS = 20_000;
const RESTARTS = 3;
const ACK_MS = 8_000;

interface Seat {
  id: string;
  number: number;
}

interface Peer extends CallPhone {
  pc: RTCPeerConnection;
  /** The one who came later calls, and calls again when the line breaks. */
  caller: boolean;
  restarts: number;
  startedAt: number;
  limit: number;
  /** Greetings are handled one at a time, in the order they came. */
  work: Promise<void>;
}

/** Phone to phone. Our server only carries the greetings. */
export class PeerCall implements VoiceCall {
  private readonly socket: Socket;
  private readonly peers = new Map<string, Peer>();
  private readonly phone = crypto.randomUUID();
  private mic: MediaStreamTrack | null = null;
  private room?: string;
  private me?: number;
  private link: CallView["link"] = "connecting";

  constructor(private readonly onChange: (view: CallView) => void) {
    this.socket = io(`${runtimeConfig.apiBaseUrl}/voice-test`, {
      transports: ["websocket"],
    });
    this.socket.on("connect", () => {
      this.link = "ready";
      // Back after a break: the same room, with a new place in it.
      if (this.room) void this.enter(this.room);
      this.tell();
    });
    this.socket.on("connect_error", ({ message }) => {
      this.link = message === "VOICE_TEST_OFF" ? "off" : "down";
      this.tell();
    });
    this.socket.on("disconnect", () => {
      this.link = "down";
      this.tell();
    });
    this.socket.on("joined", (seat: Seat) => this.meet(seat, false));
    this.socket.on("left", (id: string) => this.drop(id));
    this.socket.on(
      "signal",
      (greeting: { from: string; kind: string; value: string }) => {
        const peer = this.peers.get(greeting.from);
        if (peer) this.queue(peer, () => this.hear(peer, greeting));
      },
    );
  }

  join(room?: string) {
    return this.enter(room);
  }

  async setMic(track: MediaStreamTrack | null): Promise<void> {
    this.mic = track;
    await Promise.all(
      [...this.peers.values()].map(({ pc }) =>
        pc.getTransceivers()[0]?.sender.replaceTrack(track).catch(() => {}),
      ),
    );
  }

  async levels(): Promise<CallLevels> {
    const levels: CallLevels = { phones: {} };
    for (const peer of this.peers.values()) {
      if (peer.state !== "connected") continue;
      const stats = await peer.pc.getStats();
      stats.forEach((stat) => {
        if (typeof stat.audioLevel !== "number") return;
        if (stat.type === "inbound-rtp") levels.phones[peer.id] = stat.audioLevel;
        if (stat.type === "media-source") levels.me = stat.audioLevel;
      });
    }
    return levels;
  }

  close(): void {
    for (const id of [...this.peers.keys()]) this.drop(id);
    this.socket.removeAllListeners();
    this.socket.disconnect();
  }

  private async enter(
    room?: string,
  ): Promise<{ room: string } | { refused: "FULL" | "FAILED" }> {
    type Answer =
      | { ok: true; room: string; you: Seat; others: Seat[] }
      | { ok: false; code: string };
    let answer: Answer;
    try {
      answer = (await this.socket
        .timeout(ACK_MS)
        .emitWithAck("join", { phone: this.phone, ...(room ? { room } : {}) })) as Answer;
    } catch {
      return { refused: "FAILED" };
    }
    if (!answer.ok) {
      return { refused: answer.code === "FULL" ? "FULL" : "FAILED" };
    }
    for (const id of [...this.peers.keys()]) this.drop(id);
    this.room = answer.room;
    this.me = answer.you.number;
    for (const seat of answer.others) this.meet(seat, true);
    this.tell();
    return { room: answer.room };
  }

  private meet({ id, number }: Seat, caller: boolean): void {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const peer: Peer = {
      id,
      number,
      pc,
      caller,
      state: "connecting",
      sound: null,
      restarts: 0,
      startedAt: Date.now(),
      work: Promise.resolve(),
      limit: window.setTimeout(() => {
        if (peer.state === "connecting") this.become(peer, "failed");
      }, CONNECT_LIMIT_MS),
    };
    this.peers.set(id, peer);
    pc.ontrack = ({ track }) => {
      peer.sound = new MediaStream([track]);
      this.tell();
    };
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.greet(peer, "candidate", candidate.toJSON());
    };
    pc.onconnectionstatechange = () => this.follow(peer);
    if (caller) {
      // Both ways from the start, so a phone with no microphone still hears.
      pc.addTransceiver("audio", { direction: "sendrecv" });
      this.queue(peer, () => this.call(peer));
    }
    this.tell();
  }

  private follow(peer: Peer): void {
    const { connectionState } = peer.pc;
    if (connectionState === "connected") {
      peer.tookMs ??= Date.now() - peer.startedAt;
      void routeOf(peer.pc).then((route) => {
        if (route) peer.route = route;
        this.become(peer, "connected");
      });
    } else if (connectionState === "failed") {
      const again = peer.tookMs !== undefined && peer.restarts < RESTARTS;
      this.become(peer, again ? "connecting" : "failed");
      if (again && peer.caller) {
        peer.restarts += 1;
        this.queue(peer, () => this.call(peer, true));
      }
    } else if (connectionState === "disconnected") {
      this.become(peer, "connecting");
    }
  }

  private async call(peer: Peer, iceRestart = false): Promise<void> {
    await peer.pc.getTransceivers()[0]?.sender.replaceTrack(this.mic);
    await peer.pc.setLocalDescription(await peer.pc.createOffer({ iceRestart }));
    this.greet(peer, "description", peer.pc.localDescription);
  }

  private async hear(
    peer: Peer,
    { kind, value }: { kind: string; value: string },
  ): Promise<void> {
    const said: unknown = JSON.parse(value);
    if (kind === "candidate") {
      await peer.pc.addIceCandidate(said as RTCIceCandidateInit);
      return;
    }
    const description = said as RTCSessionDescriptionInit;
    await peer.pc.setRemoteDescription(description);
    if (description.type !== "offer") return;
    const line = peer.pc.getTransceivers()[0];
    if (!line) return;
    line.direction = "sendrecv";
    await line.sender.replaceTrack(this.mic);
    await peer.pc.setLocalDescription(await peer.pc.createAnswer());
    this.greet(peer, "description", peer.pc.localDescription);
  }

  private greet(peer: Peer, kind: "description" | "candidate", value: unknown) {
    this.socket.emit("signal", {
      to: peer.id,
      kind,
      value: JSON.stringify(value),
    });
  }

  private queue(peer: Peer, work: () => Promise<void>): void {
    // A greeting that fails leaves the line as it is; the limit reports it.
    peer.work = peer.work.then(work).catch(() => {});
  }

  private become(peer: Peer, state: CallPhone["state"]): void {
    if (this.peers.get(peer.id) !== peer) return;
    peer.state = state;
    this.tell();
  }

  private drop(id: string): void {
    const peer = this.peers.get(id);
    if (!peer) return;
    window.clearTimeout(peer.limit);
    this.peers.delete(id);
    peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    this.tell();
  }

  private tell(): void {
    this.onChange({
      link: this.link,
      ...(this.me ? { me: this.me } : {}),
      phones: [...this.peers.values()]
        .map(({ id, number, state, sound, route, tookMs }) => ({
          id,
          number,
          state,
          sound,
          ...(route ? { route } : {}),
          ...(tookMs !== undefined ? { tookMs } : {}),
        }))
        .sort((a, b) => a.number - b.number),
    });
  }
}

/** The kinds of the two ends that met, and the protocol; no address. */
async function routeOf(pc: RTCPeerConnection): Promise<string | undefined> {
  const stats = await pc.getStats().catch(() => undefined);
  if (!stats) return undefined;
  const all = new Map<string, Record<string, unknown>>();
  stats.forEach((stat, id) => all.set(id, stat as Record<string, unknown>));
  const pairs = [...all.values()].filter(({ type }) => type === "candidate-pair");
  const pair =
    pairs.find(({ nominated, state }) => nominated && state === "succeeded") ??
    pairs.find(({ state }) => state === "succeeded");
  const mine = all.get(String(pair?.localCandidateId));
  const theirs = all.get(String(pair?.remoteCandidateId));
  return mine && theirs
    ? `${mine.candidateType}-${theirs.candidateType} ${mine.protocol}`
    : undefined;
}

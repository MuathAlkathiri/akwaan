import { markCallSound } from "./call-quiet";
import type {
  HeardVoices,
  VoiceChannel,
  VoiceNotice,
  VoiceReply,
  VoiceTo,
} from "./voice-channel";

/** `off`: there is no call here, and nothing is shown of one. */
export type CallState = "trying" | "connecting" | "on" | "off";

/**
 * A call between the phones of a room, whatever carries it. The game knows only
 * this.
 */
export interface VoiceCall {
  /** The microphone others may hear; what was there before is let go. */
  setMic(track: MediaStreamTrack | null): void;
  /** Who hears it now; nobody with `null`. It never leaves the phone then. */
  speak(to: VoiceTo | null): void;
  /** Nothing of the call is heard here. */
  hush(quiet: boolean): void;
  /** How loud each player is now, 0 to 1. */
  levels(): Promise<Record<string, number>>;
  /** Plays what the browser held back; call it from a tap. */
  wake(): void;
  /** A new line, for one that may be dead without saying so. */
  restart(): void;
  close(): void;
}

const ICE_SERVERS = [{ urls: "stun:stun.cloudflare.com:3478" }];
/** Until this socket is subscribed, the server refuses. */
const SEAT_AGAIN_MS = 600;
const CONNECT_LIMIT_MS = 15_000;
/** A line often comes back by itself within this. */
const LOST_MS = 5_000;
const MORE_MS = 1_500;
const SLOWEST_MS = 20_000;

/** Answers that no second try changes. */
const ENDS = new Set(["VOICE_OFF", "VOICE_OVER", "VOICE_TAKEN"]);

/** One line to the relay: made, used and thrown away whole. */
interface Line {
  /** Made once the server has given this phone its place. */
  pc?: RTCPeerConnection;
  /** One thing at a time: each of them changes the whole line. */
  work: Promise<void>;
  senders?: Record<VoiceTo, RTCRtpSender>;
  sounds: Map<string, HTMLAudioElement>;
  from: Map<string, string>;
  hearing: boolean;
  more?: number;
  limit?: number;
}

/**
 * The call through a relay (Cloudflare Realtime). This phone has one line, to
 * the relay alone: no other phone's address ever reaches it. What to put on the
 * line is asked of our server, which alone may speak to the relay.
 *
 * The voice goes out on two places, `all` and `team`, and only one of them
 * carries it at a time; the other is silence. So who hears a word is settled
 * the moment it is said, and a rival's phone is never given `team` at all.
 */
export class RelayedCall implements VoiceCall {
  private line?: Line;
  private mics?: Record<VoiceTo, MediaStreamTrack>;
  private to: VoiceTo | null = null;
  private quiet = false;
  private state: CallState = "trying";
  private failures = 0;
  private again?: number;
  private closed = false;
  private readonly unlisten: () => void;

  constructor(
    private readonly channel: VoiceChannel,
    private readonly me: string,
    private readonly onState: (state: CallState) => void,
  ) {
    this.unlisten = channel.listen((notice) => this.told(notice));
    void this.begin();
  }

  setMic(track: MediaStreamTrack | null): void {
    const had = this.mics;
    this.mics = track ? { all: track, team: track.clone() } : undefined;
    this.route();
    had?.team.stop();
    if (had && had.all !== track) had.all.stop();
    const { line } = this;
    if (!line || !this.mics) return;
    const { mics } = this;
    // Without a microphone for a while the relay forgets this voice, so a line
    // that had one and lost it is made again.
    if (line.senders && !had) {
      this.restart();
    } else if (line.senders) {
      const { all, team } = line.senders;
      void Promise.all([
        all.replaceTrack(mics.all),
        team.replaceTrack(mics.team),
      ]).catch(() => this.failed(line));
    } else if (line.pc) {
      const { pc } = line;
      this.queue(line, () => this.publish(line, pc));
    }
  }

  speak(to: VoiceTo | null): void {
    this.to = to;
    this.route();
  }

  hush(quiet: boolean): void {
    this.quiet = quiet;
    this.line?.sounds.forEach((sound) => {
      sound.muted = quiet;
    });
    // An iPhone may stop a sound that is unmuted with no tap.
    if (!quiet) this.wake();
  }

  async levels(): Promise<Record<string, number>> {
    const { line } = this;
    const levels: Record<string, number> = {};
    if (!line) return levels;
    const note = (who: string | undefined, level: unknown) => {
      if (who && typeof level === "number") {
        levels[who] = Math.max(levels[who] ?? 0, level);
      }
    };
    const stats = await line.pc?.getStats().catch(() => undefined);
    stats?.forEach((stat) => {
      if (stat.type === "inbound-rtp") {
        note(line.from.get(String(stat.mid)), stat.audioLevel);
      } else if (stat.type === "media-source" && this.to) {
        note(this.me, stat.audioLevel);
      }
    });
    return levels;
  }

  wake(): void {
    this.line?.sounds.forEach((sound) => {
      if (sound.paused) void sound.play().catch(() => {});
    });
  }

  restart(): void {
    this.failures = 0;
    this.beginIn(0);
  }

  /** The microphone is the caller's: it may have another room to go to. */
  close(): void {
    this.closed = true;
    window.clearTimeout(this.again);
    this.unlisten();
    this.drop();
    this.mics?.team.stop();
    this.mics = undefined;
    this.channel.leave();
  }

  // ── inside ──────────────────────────────────────────────────────────────

  private route(): void {
    if (!this.mics) return;
    this.mics.all.enabled = this.to === "all";
    this.mics.team.enabled = this.to === "team";
  }

  private told(notice: VoiceNotice): void {
    if (notice === "changed") {
      if (this.line) this.hearSoon(this.line);
    } else if (notice === "again") {
      this.restart();
    } else {
      this.end();
    }
  }

  private end(): void {
    window.clearTimeout(this.again);
    this.drop();
    this.become("off");
  }

  private become(state: CallState): void {
    if (this.closed || state === this.state) return;
    this.state = state;
    this.onState(state);
  }

  private drop(): void {
    const { line } = this;
    this.line = undefined;
    if (!line) return;
    window.clearTimeout(line.more);
    window.clearTimeout(line.limit);
    if (line.pc) {
      line.pc.onconnectionstatechange = null;
      line.pc.ontrack = null;
      line.pc.close();
    }
    line.sounds.forEach(silence);
  }

  private beginIn(ms: number): void {
    if (this.closed) return;
    this.drop();
    if (this.state !== "trying") this.become("connecting");
    window.clearTimeout(this.again);
    this.again = window.setTimeout(() => void this.begin(), ms);
  }

  private failed(line: Line): void {
    if (this.line !== line) return;
    const wait = Math.min(SLOWEST_MS, 1_000 * 2 ** this.failures);
    this.failures += 1;
    this.beginIn(wait * (0.75 + Math.random() / 4));
  }

  private async begin(): Promise<void> {
    const line: Line = {
      work: Promise.resolve(),
      sounds: new Map(),
      from: new Map(),
      hearing: false,
    };
    this.line = line;
    const joined = await this.channel.join();
    if (this.line !== line) return;
    if (!joined.ok) {
      if (ENDS.has(joined.code)) {
        this.end();
      } else if (joined.code === "VOICE_NOT_SEATED") {
        this.beginIn(SEAT_AGAIN_MS);
      } else {
        // There is a call, and it cannot be reached now.
        if (joined.code !== "NO_ANSWER") this.become("connecting");
        this.failed(line);
      }
      return;
    }
    this.become("connecting");
    const pc = new RTCPeerConnection({
      iceServers: ICE_SERVERS,
      bundlePolicy: "max-bundle",
    });
    line.pc = pc;
    pc.ontrack = ({ track, transceiver }) =>
      this.play(line, transceiver.mid ?? track.id, track);
    pc.onconnectionstatechange = () => this.follow(line, pc);
    line.limit = window.setTimeout(() => this.failed(line), CONNECT_LIMIT_MS);
    if (this.mics) this.queue(line, () => this.publish(line, pc));
    this.hearSoon(line);
  }

  private follow(line: Line, pc: RTCPeerConnection): void {
    if (this.line !== line) return;
    const { connectionState } = pc;
    if (connectionState === "connected") {
      window.clearTimeout(line.limit);
      this.failures = 0;
      this.become("on");
    } else if (connectionState === "failed") {
      this.failed(line);
    } else if (connectionState === "disconnected") {
      this.become("connecting");
      window.clearTimeout(line.limit);
      line.limit = window.setTimeout(() => this.failed(line), LOST_MS);
    }
  }

  private queue(line: Line, work: () => Promise<void>): void {
    line.work = line.work.then(async () => {
      if (this.line !== line) return;
      try {
        await work();
      } catch {
        this.failed(line);
      }
    });
  }

  private async publish(line: Line, pc: RTCPeerConnection): Promise<void> {
    const { mics } = this;
    if (!mics || line.senders) return;
    const all = pc.addTransceiver(mics.all, { direction: "sendonly" });
    const team = pc.addTransceiver(mics.team, { direction: "sendonly" });
    line.senders = { all: all.sender, team: team.sender };
    await pc.setLocalDescription(await pc.createOffer());
    const reply = await this.channel.publish({
      sdp: pc.localDescription!.sdp,
      mids: { all: all.mid!, team: team.mid! },
    });
    if (this.line !== line) return;
    await pc.setRemoteDescription({
      type: "answer",
      sdp: savesSilence(sdpOf(reply)),
    });
    // Another microphone may have come while this was on its way.
    const now = this.mics;
    if (now && now !== mics) {
      await all.sender.replaceTrack(now.all);
      await team.sender.replaceTrack(now.team);
    }
  }

  /** Once for however many changes came while it waited. */
  private hearSoon(line: Line): void {
    if (line.hearing) return;
    line.hearing = true;
    window.clearTimeout(line.more);
    this.queue(line, async () => {
      line.hearing = false;
      await this.hear(line);
    });
  }

  private async hear(line: Line): Promise<void> {
    const reply = await this.channel.hear();
    if (this.line !== line) return;
    if (!reply.ok && reply.code === "VOICE_TOO_MANY") {
      line.more = window.setTimeout(() => this.hearSoon(line), MORE_MS * 2);
      return;
    }
    if (!reply.ok) throw new Error(reply.code);
    const { sdp, voices, more } = reply as HeardVoices;
    line.from = new Map(voices.map(({ mid, from }) => [mid, from]));
    line.sounds.forEach((sound, mid) => {
      if (line.from.has(mid)) return;
      silence(sound);
      line.sounds.delete(mid);
    });
    const { pc } = line;
    if (sdp && pc) {
      await pc.setRemoteDescription({ type: "offer", sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      const answered = await this.channel.answer(pc.localDescription!.sdp);
      if (!answered.ok) throw new Error(answered.code);
    } else if (!line.senders && !voices.length && this.line === line) {
      // Nobody to hear and nothing to say: the line has nothing to connect.
      window.clearTimeout(line.limit);
      this.failures = 0;
      this.become("on");
    }
    if (more && this.line === line) {
      line.more = window.setTimeout(() => this.hearSoon(line), MORE_MS);
    }
  }

  private play(line: Line, mid: string, track: MediaStreamTrack): void {
    if (this.line !== line) return;
    const before = line.sounds.get(mid);
    if (before) silence(before);
    const sound = document.createElement("audio");
    markCallSound(sound);
    sound.autoplay = true;
    sound.hidden = true;
    sound.muted = this.quiet;
    sound.srcObject = new MediaStream([track]);
    document.body.append(sound);
    line.sounds.set(mid, sound);
    // Refused before any tap: the next one plays it (`wake`).
    void sound.play().catch(() => {});
  }
}

function silence(sound: HTMLAudioElement): void {
  sound.pause();
  sound.srcObject = null;
  sound.remove();
}

function sdpOf(reply: VoiceReply<{ sdp: string }>): string {
  if (!reply.ok) throw new Error(reply.code);
  return reply.sdp;
}

/**
 * Almost nothing is sent while nobody speaks. Each phone holds a silent place
 * at all times, and most of a call is listening.
 */
export function savesSilence(sdp: string): string {
  const types = [...sdp.matchAll(/^a=rtpmap:(\d+) opus\//gim)].map(
    ([, type]) => type,
  );
  return types.reduce(
    (text, type) =>
      text.replace(
        new RegExp(`^(a=fmtp:${type} (?!.*usedtx).*?)(\\r?)$`, "gm"),
        "$1;usedtx=1$2",
      ),
    sdp,
  );
}

import type { DrawingOp } from "./eraser-canvas";
import { DrawingSync, type AppliedOp, type DrawingReplay } from "./eraser-sync";

/** The live drawing's own messages, on the session's socket. */
export interface DrawingChannel {
  /** False when there is no connection: nothing was sent. */
  send(event: string, ...args: unknown[]): boolean;
  listen(listener: (event: string, args: unknown[]) => void): () => void;
}

/** What every screen may know of the rival's eraser. Times are the round's. */
export interface RivalState {
  left: number;
  guardUsed: boolean;
  swipe: number | null;
  guardUntil: number | null;
  restUntil: number | null;
}

/** What changed since the last frame. */
export interface DrawingChange {
  applied: AppliedOp[];
  /** The whole picture was read again: nothing in it is news. */
  replayed?: boolean;
}

const JOIN_AGAIN_MS = 600;
/** The server takes 80 at once and 40 a second after; this stays under both. */
const BURST = 50;
const PACE_MS = 30;

/**
 * One screen's connection to one round's drawing: it joins, keeps up, and comes
 * back after a lost connection without losing a line on either side.
 */
export class DrawingClient {
  readonly sync = new DrawingSync();
  rival: RivalState | null = null;
  /** The block under the rival's eraser. */
  rubber: number | null = null;
  onChange?: (change: DrawingChange) => void;
  private joined = false;
  private sent = 0;
  private swipe = -1;
  private unlisten?: () => void;
  private joinTimer?: ReturnType<typeof setInterval>;
  private paceTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly channel: DrawingChannel,
    private readonly sessionId: string,
    /** The round this screen is showing; the server's room begins with it. */
    private readonly round: string,
  ) {}

  start(): void {
    this.unlisten = this.channel.listen((event, args) =>
      this.hear(event, args),
    );
    this.join();
  }

  stop(): void {
    this.unlisten?.();
    this.unlisten = undefined;
    clearInterval(this.joinTimer);
    clearInterval(this.paceTimer);
  }

  /** A new connection knows nothing of the old one's room. */
  reconnected(): void {
    this.join();
  }

  draw(op: DrawingOp): void {
    this.sync.paint(op);
    // Behind a queue it waits its turn, or the lines would arrive out of order.
    if (this.paceTimer === undefined) this.sendNext();
  }

  nextSwipe(): number {
    this.swipe = Math.max(this.swipe, this.rival?.swipe ?? -1) + 1;
    return this.swipe;
  }

  erase(swipe: number, blocks: number[]): void {
    if (this.joined) this.channel.send("draw:op", ["e", swipe, blocks]);
  }

  lift(swipe: number): void {
    if (this.joined) this.channel.send("draw:lift", swipe);
  }

  /** The server takes back the swipe it has, whichever is named. */
  guard(): void {
    if (this.joined)
      this.channel.send("draw:op", ["b", this.rival?.swipe ?? 0]);
  }

  at(block: number | null): void {
    if (this.joined) this.channel.send("draw:at", block);
  }

  /** Once a frame: what arrived is drawn, and a stall is caught up smoothly. */
  frame(atOnce = false): void {
    if (this.sync.lost()) {
      this.sync.refuse();
      this.join();
      return;
    }
    const applied = atOnce ? this.sync.drain() : this.sync.drainSmoothly();
    if (applied?.length) this.onChange?.({ applied });
  }

  private join(): void {
    this.joined = false;
    clearInterval(this.joinTimer);
    clearInterval(this.paceTimer);
    this.paceTimer = undefined;
    const ask = () =>
      this.channel.send("draw:join", {
        sessionId: this.sessionId,
        ...this.sync.joining(),
      });
    ask();
    // Until this session is subscribed, the server refuses.
    this.joinTimer = setInterval(ask, JOIN_AGAIN_MS);
  }

  private hear(event: string, args: unknown[]): void {
    if (event === "draw:replay") {
      const replay = args[0] as DrawingReplay & { state: RivalState };
      if (this.joined || !replay.room.startsWith(`${this.round}:`)) return;
      clearInterval(this.joinTimer);
      this.joined = true;
      this.sync.replay(replay);
      this.rival = replay.state;
      this.rubber = null;
      this.sent = 0;
      this.onChange?.({ applied: [], replayed: true });
      this.flush();
      return;
    }
    // Answers to what was sent before this screen joined say nothing new.
    if (!this.joined) return;
    if (event === "draw:op") {
      this.sync.receive(args[0] as number, args[1] as DrawingOp);
    } else if (event === "draw:ack") {
      this.sync.acknowledge(args[0] as number);
      this.sent = Math.max(0, this.sent - 1);
    } else if (event === "draw:refused") {
      this.sync.refuse();
      this.join();
      this.onChange?.({ applied: [], replayed: true });
    } else if (event === "draw:state") {
      this.rival = args[0] as RivalState;
      this.onChange?.({ applied: [] });
    } else if (event === "draw:at") {
      this.rubber = args[0] as number | null;
      this.onChange?.({ applied: [] });
    }
  }

  /** After a lost connection: a burst the server takes, then its own pace. */
  private flush(): void {
    clearInterval(this.paceTimer);
    this.paceTimer = undefined;
    while (this.sent < BURST && this.sendNext());
    if (this.sent >= this.sync.unsent().length) return;
    this.paceTimer = setInterval(() => {
      if (this.sent < this.sync.unsent().length && this.sendNext()) return;
      clearInterval(this.paceTimer);
      this.paceTimer = undefined;
    }, PACE_MS);
  }

  private sendNext(): boolean {
    const op = this.sync.unsent()[this.sent];
    if (!this.joined || !op || !this.channel.send("draw:op", op)) return false;
    this.sent += 1;
    return true;
  }
}

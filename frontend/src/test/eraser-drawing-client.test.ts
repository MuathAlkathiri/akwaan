import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DrawingOp } from "@/features/live-game-session/eraser/eraser-canvas";
import {
  DrawingClient,
  type DrawingChannel,
} from "@/features/live-game-session/eraser/eraser-client";

const ROOM = "run-1:0:0";
const STATE = {
  left: 20,
  guardUsed: false,
  swipe: null,
  guardUntil: null,
  restUntil: null,
};
const pen = (id: number, x = 10): DrawingOp => ["p", id, 0, 0, [x, 10, x, 90]];

function table() {
  const sent: unknown[][] = [];
  let online = true;
  let listener: ((event: string, args: unknown[]) => void) | undefined;
  const channel: DrawingChannel = {
    send: (event, ...args) => {
      if (!online) return false;
      sent.push([event, ...args]);
      return true;
    },
    listen: (next) => {
      listener = next;
      return () => {
        listener = undefined;
      };
    },
  };
  const client = new DrawingClient(channel, "session-1", ROOM);
  return {
    client,
    sent,
    say: (event: string, ...args: unknown[]) => listener?.(event, args),
    offline: (off: boolean) => {
      online = !off;
    },
    of: (event: string) => sent.filter(([name]) => name === event),
    listening: () => Boolean(listener),
    replay(ops: DrawingOp[] = [], after = 0, room = `${ROOM}:abc`) {
      listener?.("draw:replay", [{ room, after, ops, state: STATE }]);
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("DrawingClient", () => {
  it("keeps asking to join until the server answers", () => {
    const t = table();
    t.client.start();
    // The session is not subscribed yet, so the first is refused.
    t.say("draw:refused");
    vi.advanceTimersByTime(1500);
    expect(t.of("draw:join").length).toBeGreaterThan(1);
    expect(t.of("draw:join")[0]).toEqual([
      "draw:join",
      { sessionId: "session-1" },
    ]);
    t.replay();
    const asked = t.of("draw:join").length;
    vi.advanceTimersByTime(5000);
    expect(t.of("draw:join")).toHaveLength(asked);
    expect(t.client.rival).toEqual(STATE);
  });

  it("does not take another round's drawing for this one", () => {
    const t = table();
    t.client.start();
    t.replay([pen(1)], 0, "run-1:0:1:zzz");
    expect(t.client.sync.log).toEqual([]);
    vi.advanceTimersByTime(700);
    t.replay([pen(2)]);
    expect(t.client.sync.log).toEqual([pen(2)]);
  });

  it("paints at once, sends, and settles on the server's answer", () => {
    const t = table();
    t.client.start();
    t.replay();
    t.client.draw(pen(1));
    expect(t.of("draw:op")).toEqual([["draw:op", pen(1)]]);
    expect(t.client.sync.grid[10 * 256 + 10]).toBe(0);
    t.say("draw:ack", 1);
    t.client.frame();
    expect(t.client.sync.log).toEqual([pen(1)]);
  });

  it("keeps drawing through a lost connection, then sends the rest slowly", () => {
    const t = table();
    t.client.start();
    t.replay();
    t.offline(true);
    for (let id = 1; id <= 100; id += 1) t.client.draw(pen(id));
    expect(t.of("draw:op")).toHaveLength(0);
    t.offline(false);
    t.client.reconnected();
    expect(t.of("draw:join").at(-1)).toEqual([
      "draw:join",
      { sessionId: "session-1", room: `${ROOM}:abc`, after: 0 },
    ]);
    t.replay();
    // The server lets a burst through and refuses a flood.
    expect(t.of("draw:op").length).toBeLessThanOrEqual(60);
    vi.advanceTimersByTime(4000);
    expect(t.of("draw:op").map(([, op]) => op)).toEqual(
      Array.from({ length: 100 }, (_unused, index) => pen(index + 1)),
    );
  });

  it("never sends faster than the server takes, however fast it answers", () => {
    const t = table();
    t.client.start();
    t.replay();
    t.offline(true);
    for (let id = 1; id <= 150; id += 1) t.client.draw(pen(id));
    t.offline(false);
    t.client.reconnected();
    t.replay();
    let acked = 0;
    for (let ms = 0; ms < 1000; ms += 40) {
      while (acked < t.of("draw:op").length) t.say("draw:ack", (acked += 1));
      t.client.frame();
      t.client.draw(pen(1000 + ms));
      vi.advanceTimersByTime(40);
    }
    expect(t.of("draw:op").length).toBeLessThan(80 + 40);
  });

  it("goes back to the server's picture when it refuses", () => {
    const t = table();
    t.client.start();
    t.replay([pen(1)]);
    t.client.draw(pen(2, 60));
    t.say("draw:refused");
    expect(t.of("draw:join").at(-1)).toEqual([
      "draw:join",
      { sessionId: "session-1" },
    ]);
    // Two more were on their way; their refusals say nothing new.
    t.say("draw:refused");
    t.replay([pen(1)]);
    expect(t.client.sync.unsent()).toEqual([]);
    expect(t.client.sync.grid[10 * 256 + 60]).toBe(-1);
  });

  it("tells a screen what the rival did, once", () => {
    const t = table();
    const seen: string[] = [];
    t.client.onChange = ({ applied }) =>
      seen.push(...applied.map(({ op }) => op[0]));
    t.client.start();
    t.replay([pen(1)]);
    t.say("draw:op", 2, ["e", 3, [32 + 1]]);
    t.say("draw:state", { ...STATE, left: 19, swipe: 3 });
    t.client.frame();
    t.client.frame();
    expect(seen).toEqual(["e"]);
    expect(t.client.rival?.left).toBe(19);
    t.say("draw:at", 40);
    expect(t.client.rubber).toBe(40);
    t.say("draw:at", null);
    expect(t.client.rubber).toBeNull();
  });

  it("gives the eraser a new number for every swipe, after a reload too", () => {
    const t = table();
    t.client.start();
    t.say("draw:replay", {
      room: `${ROOM}:abc`,
      after: 0,
      ops: [],
      state: { ...STATE, swipe: 6 },
    });
    expect(t.client.nextSwipe()).toBe(7);
    expect(t.client.nextSwipe()).toBe(8);
    t.client.erase(8, [1, 2]);
    t.client.lift(8);
    t.client.guard();
    expect(t.sent.slice(-3)).toEqual([
      ["draw:op", ["e", 8, [1, 2]]],
      ["draw:lift", 8],
      ["draw:op", ["b", 6]],
    ]);
  });

  it("stops listening and asking when its round is over", () => {
    const t = table();
    t.client.start();
    t.client.stop();
    const asked = t.sent.length;
    vi.advanceTimersByTime(3000);
    expect(t.sent).toHaveLength(asked);
    expect(t.listening()).toBe(false);
  });
});

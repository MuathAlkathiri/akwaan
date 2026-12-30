import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const socketHarness = vi.hoisted(() => {
  type Handler = (...args: unknown[]) => void;
  const handlers = new Map<string, Handler>();
  const managerHandlers = new Map<string, Handler>();
  const socket = {
    connected: true,
    on: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
    io: { on: vi.fn() },
  };
  socket.on.mockImplementation((event: string, handler: Handler) => {
    handlers.set(event, handler);
    return socket;
  });
  socket.io.on.mockImplementation((event: string, handler: Handler) => {
    managerHandlers.set(event, handler);
  });
  return { handlers, managerHandlers, socket, io: vi.fn(() => socket) };
});

vi.mock("socket.io-client", () => ({ io: socketHarness.io }));

import { LiveSessionSocket } from "./realtime/live-session-socket";
import type { LiveSessionSnapshot } from "./model";

describe("Match socket synchronization", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    socketHarness.handlers.clear();
    socketHarness.managerHandlers.clear();
    socketHarness.io.mockImplementation(() => socketHarness.socket);
    socketHarness.socket.on.mockImplementation(
      (event: string, handler: (...args: unknown[]) => void) => {
        socketHarness.handlers.set(event, handler);
        return socketHarness.socket;
      },
    );
    socketHarness.socket.io.on.mockImplementation(
      (event: string, handler: (...args: unknown[]) => void) => {
        socketHarness.managerHandlers.set(event, handler);
      },
    );
    socketHarness.socket.emit.mockClear();
    socketHarness.socket.on.mockClear();
    socketHarness.socket.disconnect.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ignores an older Match event and coalesces authoritative resync requests", () => {
    const client = new LiveSessionSocket();
    const onResyncing = vi.fn();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
      onResyncing,
      shouldRecoverMatch: (event) => event.matchRevision > 5,
    });
    socketHarness.handlers.get("connect")?.();
    const changed = socketHarness.handlers.get("live-session:match-changed")!;
    changed({ matchId: "match-1", matchRevision: 4 });
    expect(
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ),
    ).toHaveLength(0);
    changed({ matchId: "match-1", matchRevision: 6 });
    changed({ matchId: "match-1", matchRevision: 7 });
    expect(
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ),
    ).toHaveLength(1);
    expect(onResyncing).toHaveBeenCalledTimes(1);
  });

  it("keeps resyncing after a snapshot request the server answered with an error", () => {
    // The real iPhone Safari stall. A snapshot request that produces no
    // `live-session:snapshot` reply — the server's `respond()` emits
    // `live-session:error` and returns on any failure — used to latch the
    // in-flight guard forever: every later announcement was converted into
    // "one is owed" and dropped, because the owed flag is only drained inside
    // the snapshot handler that never ran again. The phone then sat on
    // "نجهّز التحدي…" through every following question until it was reloaded.
    const client = new LiveSessionSocket();
    const onSnapshot = vi.fn();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot,
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    const requests = () =>
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ).length;

    // Q1 → Q2: the runtime advances and the phone asks for the new snapshot.
    socketHarness.handlers.get("live-session:runtime-changed")?.({
      runtimeRevision: 8,
    });
    expect(requests()).toBe(1);

    // The server fails that request and says so instead of sending a snapshot.
    socketHarness.handlers.get("live-session:error")?.({
      code: "LIVE_SESSION_ERROR",
      message: "snapshot failed",
    });

    // Q2 → Q3, on the same live socket. The phone must ask again.
    socketHarness.handlers.get("live-session:runtime-changed")?.({
      runtimeRevision: 9,
    });
    expect(requests()).toBe(2);

    // And the reply is adopted, so the phone is no longer stale.
    socketHarness.handlers.get("live-session:snapshot")?.({
      sessionId: "session-1",
      revision: 4,
      gameplay: { revision: 9 },
    });
    expect(onSnapshot).toHaveBeenCalledTimes(1);
  });

  it("honours a revision announced while a request was already in flight", () => {
    // The reply in flight was composed before that change existed, so adopting
    // it and stopping would leave the phone one generation behind with nothing
    // left to wake it.
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    const requests = () =>
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ).length;

    socketHarness.handlers.get("live-session:runtime-changed")?.({
      runtimeRevision: 8,
    });
    expect(requests()).toBe(1);

    // Q3 is announced before the Q2 reply lands.
    socketHarness.handlers.get("live-session:runtime-changed")?.({
      runtimeRevision: 9,
    });
    expect(requests()).toBe(1);

    // The stale reply arrives; the owed request must go out with it.
    socketHarness.handlers.get("live-session:snapshot")?.({
      sessionId: "session-1",
      revision: 4,
      gameplay: { revision: 8 },
    });
    expect(requests()).toBe(2);
  });

  it("does not wedge when a snapshot request is never answered at all", () => {
    // Same latch, reached without an error event: a request that simply never
    // comes back (a dropped frame on a backgrounded phone) must not silence
    // every future recovery either.
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    const requests = () =>
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ).length;

    socketHarness.handlers.get("live-session:runtime-changed")?.({
      runtimeRevision: 8,
    });
    expect(requests()).toBe(1);

    // No reply. After the bounded wait the channel is usable again.
    vi.advanceTimersByTime(6_000);
    socketHarness.handlers.get("live-session:runtime-changed")?.({
      runtimeRevision: 9,
    });
    expect(requests()).toBe(2);
  });

  it("resyncs when a phone's presence changes, which is what a preflight waits on", () => {
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    socketHarness.socket.emit.mockClear();

    socketHarness.handlers.get("live-session:participant-presence-changed")?.({
      participantId: "participant-1",
      presence: "connected",
    });

    // Readiness and the Start button are computed from presence, so ignoring
    // this event leaves the host on a stale "not ready" until it reloads.
    expect(
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ),
    ).toHaveLength(1);
  });

  it("resends a submission the server refused as stale, once newer state arrives", async () => {
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    socketHarness.socket.emit.mockClear();

    // Two players answering at once: whoever lands second carries the revision
    // from before the first one applied, and the server refuses it.
    client.command(
      "live-session:interaction-submit",
      {
        sessionId: "session-1",
        commandId: "command-1",
        clientTimestamp: "2026-08-07T00:00:00.000Z",
        expectedRuntimeRevision: 6,
      },
      () => ({ expectedRuntimeRevision: 7 }),
    );

    const [, , ack] = socketHarness.socket.emit.mock.calls.at(-1)!;
    (ack as (value: unknown) => void)({
      code: "STALE_RUNTIME_REVISION",
      message:
        "Expected gameplay runtime revision 6, but current revision is 7",
    });
    await vi.advanceTimersByTimeAsync(500);
    // Nothing is resent against the state the server just called stale…
    expect(
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:interaction-submit",
      ),
    ).toHaveLength(1);
    // …only once the newer state is in hand (2026-11-16, Bomb audit F3).
    socketHarness.handlers.get("live-session:snapshot")?.({
      sessionId: "session-1",
      revision: 3,
      gameplay: { revision: 7 },
    });
    await vi.advanceTimersByTimeAsync(10);

    const resent = socketHarness.socket.emit.mock.calls.filter(
      ([event]) => event === "live-session:interaction-submit",
    );
    expect(resent).toHaveLength(2);
    // Same command id, so a submission that did land is refused as a duplicate.
    expect(resent[1][1]).toMatchObject({
      commandId: "command-1",
      expectedRuntimeRevision: 7,
    });
    // And it asked the server for the truth before resending.
    expect(
      socketHarness.socket.emit.mock.calls.some(
        ([event]) => event === "live-session:request-snapshot",
      ),
    ).toBe(true);
  });

  it("retries a Fair-Start acknowledgement after a concurrent surface wins the revision", () => {
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    socketHarness.socket.emit.mockClear();
    const fresh = vi.fn(() => ({
      expectedSessionRevision: 4,
      expectedRuntimeRevision: 8,
      presentationGeneration: 2,
    }));
    client.presentationReady(
      {
        sessionId: "session-1",
        expectedSessionRevision: 4,
        expectedRuntimeRevision: 7,
        commandId: "presentation-1",
        presentationGeneration: 2,
      },
      fresh,
    );
    const [, , ack] = socketHarness.socket.emit.mock.calls.at(-1)!;
    (ack as (value: unknown) => void)({
      code: "STALE_RUNTIME_REVISION",
      message:
        "Expected gameplay runtime revision 7, but current revision is 8",
    });
    vi.advanceTimersByTime(250);
    const retried = socketHarness.socket.emit.mock.calls.filter(
      ([event]) => event === "live-session:presentation-ready",
    );
    expect(retried).toHaveLength(2);
    expect(retried[1][1]).toMatchObject({
      expectedSessionRevision: 4,
      expectedRuntimeRevision: 8,
      presentationGeneration: 2,
    });
    expect(fresh).toHaveBeenCalledTimes(1);
  });

  const connected = () => {
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    socketHarness.socket.emit.mockClear();
    return client;
  };
  const reply = (value: unknown) => {
    const call = socketHarness.socket.emit.mock.calls
      .filter(([event]) => event === "live-session:presentation-ready")
      .at(-1)!;
    (call[2] as (value: unknown) => void)(value);
  };
  const READY = {
    sessionId: "session-1",
    expectedSessionRevision: 4,
    expectedRuntimeRevision: 7,
    commandId: "presentation-1",
  };

  it("calls an acknowledgement given only once the server took it", async () => {
    const client = connected();
    const given = vi.fn();
    void client
      .presentationReady(READY, () => ({ expectedRuntimeRevision: 8 }))
      .then(given);
    await vi.advanceTimersByTimeAsync(0);
    expect(given).not.toHaveBeenCalled();
    reply({ code: "STALE_RUNTIME_REVISION", message: "stale" });
    await vi.advanceTimersByTimeAsync(250);
    expect(given).not.toHaveBeenCalled();
    reply({ ok: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(given).toHaveBeenCalledTimes(1);
  });

  it("says an acknowledgement was not given when it is refused or never answered", async () => {
    const client = connected();
    const refused = vi.fn();
    client.presentationReady(READY).catch(refused);
    reply({ code: "PRESENTATION_SURFACE_INVALID", message: "no" });
    await vi.advanceTimersByTimeAsync(0);
    expect(refused).toHaveBeenCalledTimes(1);

    const unanswered = vi.fn();
    client.presentationReady(READY).catch(unanswered);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(unanswered).toHaveBeenCalledTimes(1);
  });

  it("does not resend a command the server refused on its merits", () => {
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot: vi.fn(),
      onConnection: vi.fn(),
      onError: vi.fn(),
    });
    socketHarness.handlers.get("connect")?.();
    socketHarness.socket.emit.mockClear();
    const retry = vi.fn(() => ({ expectedRuntimeRevision: 7 }));

    client.command(
      "live-session:interaction-submit",
      {
        sessionId: "session-1",
        commandId: "command-2",
        clientTimestamp: "2026-08-07T00:00:00.000Z",
      },
      retry,
    );
    const [, , ack] = socketHarness.socket.emit.mock.calls.at(-1)!;
    (ack as (value: unknown) => void)({ code: "RYO_WRONG_SIDE" });
    vi.advanceTimersByTime(500);

    expect(retry).not.toHaveBeenCalled();
    expect(
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:interaction-submit",
      ),
    ).toHaveLength(1);
  });

  describe("a tracked command always reaches an outcome", () => {
    const connected = () => {
      const client = new LiveSessionSocket();
      client.connect({
        sessionId: "session-1",
        token: "token",
        onSnapshot: vi.fn(),
        onConnection: vi.fn(),
        onError: vi.fn(),
      });
      socketHarness.handlers.get("connect")?.();
      socketHarness.socket.emit.mockClear();
      return client;
    };
    const sends = () =>
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:gameplay-command",
      );
    const ackLast = (value: unknown) => {
      const [, , ack] = sends().at(-1)!;
      (ack as (value: unknown) => void)(value);
    };
    const track = (
      client: LiveSessionSocket,
      retry: (
        latest?: LiveSessionSnapshot,
      ) => Record<string, unknown> | undefined = () => ({
        expectedRuntimeRevision: 8,
      }),
    ) => {
      const onOutcome = vi.fn();
      client.command(
        "live-session:gameplay-command",
        {
          sessionId: "session-1",
          commandId: "answer-1",
          clientTimestamp: "2026-11-15T00:00:00.000Z",
          expectedRuntimeRevision: 7,
        },
        retry,
        onOutcome,
      );
      return onOutcome;
    };
    const STALE = {
      code: "STALE_RUNTIME_REVISION",
      message: "Expected gameplay runtime revision 7, but current revision is 8",
    };

    it("reports the server's acceptance with the revision it answered at", () => {
      const onOutcome = track(connected());
      ackLast({ ok: true, sessionId: "session-1", revision: 3, runtimeRevision: 8 });
      expect(onOutcome).toHaveBeenCalledWith({
        status: "accepted",
        runtimeRevision: 8,
      });
    });

    it("reports a refusal on the merits as final, and sends nothing more", () => {
      const onOutcome = track(connected());
      ackLast({ code: "SESSION_FORBIDDEN", message: "not yours" });
      vi.advanceTimersByTime(20_000);
      expect(onOutcome).toHaveBeenCalledTimes(1);
      expect(onOutcome).toHaveBeenCalledWith({
        status: "rejected",
        code: "SESSION_FORBIDDEN",
        message: "not yours",
      });
      expect(sends()).toHaveLength(1);
    });

    // Superseded 2026-11-16 (Bomb audit F1/F3): silence is first checked with
    // a liveness probe instead of being resent into, and a stale refusal is
    // retried only against newer state — and is a refusal, never "unknown".
    const heartbeats = () =>
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:participant-heartbeat",
      );
    const answerProbe = () => {
      const [, , ack] = heartbeats().at(-1)!;
      (ack as (value: unknown) => void)({ serverTimestamp: "x" });
    };
    const deliver = (runtimeRevision: number) =>
      socketHarness.handlers.get("live-session:snapshot")?.({
        sessionId: "session-1",
        revision: 3,
        gameplay: { revision: runtimeRevision },
      });

    it("does not resend into silence: it probes, replaces a dead connection, and gives up as unknown if none comes", async () => {
      const onOutcome = track(connected());
      await vi.advanceTimersByTimeAsync(4_000 + 2_500);
      expect(heartbeats()).toHaveLength(1);
      expect(socketHarness.socket.disconnect).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(20_000);
      // One send only — nothing was pushed through the dead connection again.
      expect(sends()).toHaveLength(1);
      expect(onOutcome).toHaveBeenCalledTimes(1);
      expect(onOutcome).toHaveBeenCalledWith({ status: "unknown" });
    });

    it("recovers when the connection is alive and the resend is answered", async () => {
      const onOutcome = track(connected());
      await vi.advanceTimersByTimeAsync(4_000);
      answerProbe();
      await vi.advanceTimersByTimeAsync(0);
      deliver(8);
      await vi.advanceTimersByTimeAsync(0);
      expect(sends()).toHaveLength(2);
      expect((sends()[1][1] as { commandId: string }).commandId).toBe("answer-1");
      ackLast({ ok: true, sessionId: "session-1", revision: 3, runtimeRevision: 8 });
      await vi.advanceTimersByTimeAsync(20_000);
      expect(onOutcome).toHaveBeenCalledTimes(1);
      expect(onOutcome).toHaveBeenCalledWith({
        status: "accepted",
        runtimeRevision: 8,
      });
      expect(sends()).toHaveLength(2);
      expect(socketHarness.socket.disconnect).not.toHaveBeenCalled();
    });

    it("survives a stale refusal of its own resend, and stays bounded", async () => {
      const onOutcome = track(connected(), (latest) => ({
        expectedRuntimeRevision: latest?.gameplay?.revision,
      }));
      ackLast(STALE);
      deliver(8);
      await vi.advanceTimersByTimeAsync(0);
      ackLast(STALE);
      deliver(9);
      await vi.advanceTimersByTimeAsync(0);
      expect(sends()).toHaveLength(3);
      expect((sends()[2][1] as { expectedRuntimeRevision: number }).expectedRuntimeRevision).toBe(9);
      ackLast({ ok: true, sessionId: "session-1", revision: 3, runtimeRevision: 9 });
      expect(onOutcome).toHaveBeenCalledWith({
        status: "accepted",
        runtimeRevision: 9,
      });
    });

    it("reports repeated stale refusals as a refusal, never as 'no reply'", async () => {
      const onOutcome = track(connected(), (latest) => ({
        expectedRuntimeRevision: latest?.gameplay?.revision,
      }));
      ackLast(STALE);
      deliver(8);
      await vi.advanceTimersByTimeAsync(0);
      ackLast(STALE);
      deliver(9);
      await vi.advanceTimersByTimeAsync(0);
      ackLast(STALE);
      await vi.advanceTimersByTimeAsync(20_000);
      expect(sends()).toHaveLength(3);
      expect(onOutcome).toHaveBeenCalledTimes(1);
      expect(onOutcome).toHaveBeenCalledWith(
        expect.objectContaining({ status: "rejected", code: STALE.code }),
      );
    });

    it("does not resend once the caller says its command no longer applies", async () => {
      const onOutcome = track(connected(), () => undefined);
      ackLast(STALE);
      deliver(8);
      await vi.advanceTimersByTimeAsync(20_000);
      expect(sends()).toHaveLength(1);
      expect(onOutcome).toHaveBeenCalledWith({ status: "superseded" });
    });

    it("ignores an answer to a send that already timed out", async () => {
      const onOutcome = track(connected());
      const [, , firstAck] = sends()[0];
      await vi.advanceTimersByTimeAsync(4_000);
      answerProbe();
      await vi.advanceTimersByTimeAsync(0);
      deliver(8);
      await vi.advanceTimersByTimeAsync(0);
      // The first send's late answer arrives after its resend went out.
      (firstAck as (value: unknown) => void)(STALE);
      await vi.advanceTimersByTimeAsync(250);
      expect(sends()).toHaveLength(2);
      ackLast({ ok: true, sessionId: "session-1", revision: 3, runtimeRevision: 8 });
      expect(onOutcome).toHaveBeenCalledTimes(1);
      expect(onOutcome).toHaveBeenCalledWith({
        status: "accepted",
        runtimeRevision: 8,
      });
    });
  });

  it("adopts a snapshot, then requests another authoritative snapshot on reconnect", () => {
    const onSnapshot = vi.fn();
    const client = new LiveSessionSocket();
    client.connect({
      sessionId: "session-1",
      token: "token",
      onSnapshot,
      onConnection: vi.fn(),
      onError: vi.fn(),
      shouldRecoverMatch: () => true,
    });
    const connect = socketHarness.handlers.get("connect")!;
    connect();
    socketHarness.handlers.get("live-session:match-changed")?.({
      matchId: "match-1",
      matchRevision: 2,
    });
    socketHarness.handlers.get("live-session:snapshot")?.({
      sessionId: "session-1",
    });
    expect(onSnapshot).toHaveBeenCalledWith({ sessionId: "session-1" });
    connect();
    expect(
      socketHarness.socket.emit.mock.calls.filter(
        ([event]) => event === "live-session:request-snapshot",
      ),
    ).toHaveLength(2);
  });
});

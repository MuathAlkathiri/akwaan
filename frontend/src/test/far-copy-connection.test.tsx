import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Server, type Socket } from "socket.io";

/**
 * A far friend's copy on a real Socket.IO connection: how it signs in, the only
 * messages it sends, and what it shows when the room closes it.
 */
const server = vi.hoisted(() => ({ url: "" }));
vi.mock("@/config/runtime-config", () => ({
  runtimeConfig: {
    get apiBaseUrl() {
      return server.url;
    },
  },
}));
const api = vi.hoisted(() => ({ resolveViewerLink: vi.fn() }));
vi.mock("@/features/live-game-session/far/viewer-link-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/far/viewer-link-api")
  >()),
  ...api,
}));
// The stages have tests of their own; this one reads what the session gives them.
let session: LiveSessionContextValue;
vi.mock("@/features/live-game-session/match/components/match-shell", () => ({
  MatchShell: ({ actor }: { actor: string }) => {
    session = useLiveSession();
    return <p data-testid="copy">{`${actor} ${session.snapshot?.revision}`}</p>;
  },
}));
import { FarScreen } from "@/features/live-game-session/far/far-screen";
import {
  useLiveSession,
  type LiveSessionContextValue,
} from "@/features/live-game-session/hooks/live-session-context";
import { authStorage } from "@/features/auth/storage/auth-storage";

const TOKEN = `view_${"a".repeat(32)}`;

describe("the copy's connection", () => {
  let http: HttpServer;
  let io: Server;
  let sockets: Socket[];
  let received: string[];
  let answer: { ok: true } | { code: string };

  beforeEach(async () => {
    sockets = [];
    received = [];
    answer = { ok: true };
    window.sessionStorage.clear();
    authStorage.setToken("the-host-is-signed-in-here");
    api.resolveViewerLink.mockResolvedValue({
      sessionId: "s1",
      joinCode: "YQ6WBTN",
    });
    http = createServer();
    io = new Server(http, { transports: ["websocket"] });
    const rooms = io.of("/live-game-sessions");
    rooms.use((socket, next) =>
      socket.handshake.auth.token === TOKEN
        ? next()
        : next(new Error("Unauthorized")),
    );
    rooms.on("connection", (socket) => {
      sockets.push(socket);
      socket.onAny((event: string) => received.push(event));
      socket.on("live-session:view", (_body, ack: (a: unknown) => void) => {
        if ("ok" in answer) {
          socket.emit("live-session:snapshot", {
            sessionId: "s1",
            revision: 5,
          });
        }
        ack(answer);
      });
    });
    await new Promise<void>((done) => http.listen(0, "127.0.0.1", done));
    server.url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    cleanup();
    authStorage.clear();
    io.close();
    await new Promise((done) => http.close(done));
  });

  const open = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <FarScreen token={TOKEN} />
      </QueryClientProvider>,
    );

  it("signs in with the link alone, even in the host's own browser", async () => {
    open();
    expect(await screen.findByText("shared-screen 5")).toBeInTheDocument();
    expect(sockets[0].handshake.auth).toEqual({
      token: TOKEN,
      copyId: expect.stringMatching(/^[\w-]{8,64}$/),
    });
  });

  it("sends nothing that acts, whatever the page asks of it", async () => {
    open();
    await screen.findByText("shared-screen 5");
    act(() => {
      session.command("begin");
      session.gameplayCommand("gameplay-command", { commandType: "x" });
      session.drawing?.send("draw:op", ["b", 1]);
      session.drawing?.send("draw:join", { sessionId: "s1" });
      session.resync?.();
    });
    await waitFor(() => expect(received).toHaveLength(3));
    expect([...received].sort()).toEqual([
      "draw:join",
      "live-session:request-snapshot",
      "live-session:view",
    ]);
    // Nothing here can say «ready», so no question ever waits for this screen.
    expect(session.presentationReady).toBeUndefined();
    expect(session.presentationReadySocket).toBeUndefined();
    expect(session.bombProbe).toBeUndefined();
    expect(session.ryoChoice).toBeUndefined();
    expect(session.setMatchDouble).toBeDefined();
    expect(session.watchOnly).toBe(true);
  });

  it("reads the Match again the moment a question starts", async () => {
    open();
    await screen.findByText("shared-screen 5");
    sockets[0].emit("live-session:presentation-activated", {
      runtimeId: "r1",
      runtimeRevision: 6,
      sessionRevision: 5,
    });
    await waitFor(() =>
      expect(received).toContain("live-session:request-snapshot"),
    );
  });

  it("takes its own place back after a reload", async () => {
    open();
    await screen.findByText("shared-screen 5");
    cleanup();
    open();
    await screen.findByText("shared-screen 5");
    expect(sockets).toHaveLength(2);
    expect(sockets[1].handshake.auth.copyId).toBe(
      sockets[0].handshake.auth.copyId,
    );
  });

  it.each([
    ["off", "الرابط ما عاد يشتغل"],
    ["replaced", "الشاشة انفتحت في صفحة ثانية"],
  ])("says why it was closed: %s", async (reason, title) => {
    open();
    await screen.findByText("shared-screen 5");
    act(() => {
      sockets[0].emit("live-session:viewer-closed", { reason });
      sockets[0].disconnect();
    });
    expect(
      await screen.findByRole("heading", { name: title }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("copy")).toBeNull();
  });

  it.each([
    ["VIEWER_LIMIT", "فيه 3 شاشات مفتوحة"],
    ["VIEWER_MATCH_OVER", "خلصت هذه المباراة"],
    ["VIEWER_LINK_UNAVAILABLE", "الرابط ما عاد يشتغل"],
  ])("says why it did not open: %s", async (code, title) => {
    answer = { code };
    open();
    expect(
      await screen.findByRole("heading", { name: title }),
    ).toBeInTheDocument();
  });

  it("does not open a dead link", async () => {
    api.resolveViewerLink.mockRejectedValue({ response: { status: 410 } });
    open();
    expect(
      await screen.findByRole("heading", { name: "خلصت هذه المباراة" }),
    ).toBeInTheDocument();
    expect(sockets).toHaveLength(0);
  });
});

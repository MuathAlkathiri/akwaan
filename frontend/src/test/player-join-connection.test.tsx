import { act, fireEvent, render, screen } from "@testing-library/react";
import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerJoinPage } from "@/features/live-game-session/components/player-join-page";
import { participantCredentialStorage } from "@/features/live-game-session/storage/participant-credential-storage";
import apiClient from "@/lib/api/client";
import { createQueryClient } from "@/providers/query-client";

/**
 * A friend abroad opened a good link, their network could not reach the
 * server, and the page said the code was wrong. Only the server can say that.
 *
 * The answers are given under axios, so the page reads real failures.
 */
const CODE = "YQ6WBTN";
const ROOM = {
  available: true,
  mode: { key: "core-timed-turns", version: 1 },
  status: "waiting",
  assignmentPolicy: "host-assigned",
  teams: [],
  takenAvatarKeys: [],
  playerCount: 0,
  expiresAt: "2027-01-01T01:00:00.000Z",
};

type Answer = (config: InternalAxiosRequestConfig) => Promise<never> | object;
const noAnswer: Answer = (config) =>
  Promise.reject(new AxiosError("Network Error", "ERR_NETWORK", config));
const status =
  (code: number, data: unknown = {}): Answer =>
  (config) =>
    Promise.reject(
      new AxiosError("refused", "ERR_BAD_RESPONSE", config, undefined, {
        status: code,
        statusText: "",
        headers: {},
        config,
        data,
      }),
    );
const open: Answer = (config) => ({
  status: 200,
  statusText: "OK",
  headers: {},
  config,
  data: ROOM,
});

const server = vi.fn<[InternalAxiosRequestConfig], unknown>();
const reads = () =>
  server.mock.calls.filter(
    ([config]) => config.url === `/live-game-session-join/${CODE}`,
  );
const returns = () =>
  server.mock.calls.filter(([config]) => config.url?.endsWith("/reconnect"));

const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
const badCode = () => screen.queryByTestId("join-code");
const badConnection = () => screen.queryByTestId("join-connection");
const again = () => screen.getByRole("button", { name: "جرّب مرة ثانية" });

function mount() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <PlayerJoinPage joinCode={CODE} />
    </QueryClientProvider>,
  );
}

describe("a join link that did not open", () => {
  const adapter = apiClient.defaults.adapter;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    participantCredentialStorage.remove(CODE);
    server.mockReset();
    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) =>
      server(config)) as never;
  });
  afterEach(() => {
    apiClient.defaults.adapter = adapter;
    participantCredentialStorage.remove(CODE);
    onlineManager.setOnline(true);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    ["JOIN_ACCESS_UNAVAILABLE", 404],
    ["JOIN_ACCESS_NOT_FOUND", 404],
    ["JOIN_ACCESS_EXPIRED", 410],
    ["JOIN_ACCESS_REVOKED", 410],
    ["SESSION_NOT_JOINABLE", 409],
    ["SESSION_EXPIRED", 410],
    ["SESSION_NOT_FOUND", 404],
  ])("blames the code at once for %s", async (code, http) => {
    server.mockImplementation(status(http, { code }));
    mount();
    await wait(50);
    expect(badCode()).toBeInTheDocument();
    await wait(60_000);
    expect(reads()).toHaveLength(1);
  });

  it.each([
    ["no answer", noAnswer],
    ["a server error", status(503)],
    ["too many reads", status(429, { code: "JOIN_RATE_EXCEEDED" })],
    ["a 404 that is not the server's own", status(404, "<html>")],
  ])("never blames the code for %s", async (_name, answer) => {
    server.mockImplementation(answer);
    mount();
    await wait(50);
    // Still trying: the loading state, and nothing is blamed yet.
    expect(badCode()).toBeNull();
    expect(badConnection()).toBeNull();
    await wait(10_000);
    expect(reads()).toHaveLength(4);
    expect(badCode()).toBeNull();
    expect(
      screen.getByRole("heading", { name: "تأكد من اتصالك وجرّب مرة ثانية" }),
    ).toBeInTheDocument();
    // It stops there: the rest is the player's tap.
    await wait(60_000);
    expect(reads()).toHaveLength(4);
  });

  it("waits longer before each new try", async () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    server.mockImplementation(noAnswer);
    mount();
    await wait(50);
    for (const [ms, tries] of [
      [1_000, 2],
      [1_000, 2],
      [1_000, 3],
      [3_000, 3],
      [1_000, 4],
    ]) {
      await wait(ms);
      expect(reads()).toHaveLength(tries);
    }
  });

  it("gives each try a time limit", async () => {
    server.mockImplementation(open);
    mount();
    await wait(50);
    expect(reads()[0][0].timeout).toBe(6_000);
  });

  it("opens the room when a later try is answered", async () => {
    server.mockImplementationOnce(status(502)).mockImplementation(open);
    mount();
    await wait(1_100);
    expect(screen.getByLabelText("اسمك")).toBeInTheDocument();
    expect(badConnection()).toBeNull();
  });

  it("says so on a phone that knows it is offline", async () => {
    onlineManager.setOnline(false);
    server.mockImplementation(noAnswer);
    mount();
    await wait(50);
    expect(badCode()).toBeNull();
    await wait(10_000);
    expect(badConnection()).toBeInTheDocument();
  });

  it("tries the same code again on the button", async () => {
    server.mockImplementation(noAnswer);
    mount();
    await wait(10_000);
    server.mockImplementation(open);
    fireEvent.click(again());
    await wait(50);
    expect(reads()).toHaveLength(5);
    expect(screen.getByLabelText("اسمك")).toBeInTheDocument();
  });

  it("still blames the code when the button finds it refused", async () => {
    server.mockImplementation(noAnswer);
    mount();
    await wait(10_000);
    server.mockImplementation(status(410, { code: "JOIN_ACCESS_EXPIRED" }));
    fireEvent.click(again());
    await wait(50);
    expect(badCode()).toBeInTheDocument();
  });

  it("takes a seated player back to their seat on the button", async () => {
    participantCredentialStorage.set(CODE, {
      credential: "mine",
      participantId: "p1",
      sessionId: "s1",
    } as never);
    server.mockImplementation(noAnswer);
    mount();
    await wait(40_000);
    const before = returns().length;
    fireEvent.click(again());
    await wait(50);
    expect(returns()).toHaveLength(before + 1);
  });

  it("does not pile tries on a room already open", async () => {
    server.mockImplementation(open);
    mount();
    await wait(50);
    server.mockImplementation(noAnswer);
    await wait(2_000);
    const before = reads().length;
    await wait(9_000);
    expect(reads()).toHaveLength(before);
    expect(screen.getByLabelText("اسمك")).toBeInTheDocument();
  });
});

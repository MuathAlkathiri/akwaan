import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ChatChannel,
  ChatListener,
  ChatMessage,
  ChatSent,
} from "@/features/live-game-session/chat/chat-channel";
import { CHAT_SHOWN_MS } from "@/features/live-game-session/chat/use-room-chat";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  QuestionFrame,
  QuestionPrompt,
  QuestionStage,
} from "@/features/live-game-session/match/components/stage/question-frame";
import { miniSnapshot } from "./mini-match-fixture";

/** The chat of a game on phones: the strip under the score, and its sheet. */
const TEAMS = { mates: [["t1", "سارة"]] as const };

function wire(answer: () => ChatSent = () => ({ ok: true })) {
  const listeners = new Set<ChatListener>();
  const channel = {
    join: vi.fn(),
    send: vi.fn(async () => answer()),
    listen: (listener: ChatListener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  } satisfies ChatChannel;
  const hear = (event: string, payload?: unknown) =>
    act(() => listeners.forEach((listener) => listener(event, payload)));
  let next = 0;
  const message = (
    from: string,
    text: string,
    to: ChatMessage["to"] = "all",
  ): ChatMessage => ({ id: `m${next++}`, from, name: from, to, text });
  return { channel, hear, message };
}

function phone(
  channel: ChatChannel,
  over: Parameters<typeof miniSnapshot>[0] = {},
  me = "p1",
  epoch = 1,
) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot: miniSnapshot(over),
            connection: "connected",
            connectionEpoch: epoch,
            chat: channel,
            command: vi.fn(),
            gameplayCommand: vi.fn(),
          } as never
        }
      >
        <MobileGameplayShell participantId={me}>
          <QuestionFrame>
            <QuestionStage>
              <QuestionPrompt>كم هدف سجّل؟</QuestionPrompt>
            </QuestionStage>
          </QuestionFrame>
        </MobileGameplayShell>
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
}

const open = () => fireEvent.click(screen.getByTestId("chat-open"));
const said = () =>
  screen.queryAllByTestId("chat-message").map((one) => one.textContent);

describe("the chat of a game on phones", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is not there until the server opens it, and asks until it answers", () => {
    const { channel, hear } = wire();
    render(phone(channel));
    expect(screen.queryByTestId("chat-strip")).toBeNull();
    hear("chat:refused");
    act(() => vi.advanceTimersByTime(1_300));
    expect(channel.join).toHaveBeenCalledTimes(3);
    hear("chat:recent", []);
    expect(screen.getAllByTestId("chat-strip")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(5_000));
    expect(channel.join).toHaveBeenCalledTimes(3);
  });

  it("stays away, and stops asking, when it is switched off", () => {
    const { channel, hear } = wire();
    render(phone(channel));
    hear("chat:off");
    act(() => vi.advanceTimersByTime(5_000));
    expect(channel.join).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("chat-strip")).toBeNull();
  });

  it("is never asked for in a room with a TV, or while alone in one", () => {
    const tv = wire();
    render(phone(tv.channel, { screens: "tv" }));
    expect(tv.channel.join).not.toHaveBeenCalled();
    const alone = wire();
    render(phone(alone.channel, { friend: false }));
    alone.hear("chat:recent", []);
    expect(screen.queryByTestId("chat-strip")).toBeNull();
  });

  it("shows a new message in the strip for a moment, then the faces and a number", () => {
    const { channel, hear, message } = wire();
    render(phone(channel));
    hear("chat:recent", []);
    const strip = screen.getByTestId("chat-strip");
    expect(within(strip).getAllByTestId("player-avatar")).toHaveLength(2);
    hear("chat:message", message("p2", "هذي سهلة"));
    expect(within(strip).getByTestId("chat-latest")).toHaveTextContent(
      "هذي سهلة",
    );
    expect(screen.getByTestId("chat-unread")).toHaveTextContent("1");
    act(() => vi.advanceTimersByTime(CHAT_SHOWN_MS));
    expect(screen.queryByTestId("chat-latest")).toBeNull();
    expect(within(strip).getAllByTestId("player-avatar")).toHaveLength(2);
    open();
    expect(screen.queryByTestId("chat-unread")).toBeNull();
    expect(said()).toEqual(["فهدهذي سهلة"]);
  });

  it("has no teams to choose between for two players", async () => {
    const { channel, hear } = wire();
    render(phone(channel));
    hear("chat:recent", []);
    open();
    expect(screen.queryByText("فريقي بس")).toBeNull();
    await act(async () => fireEvent.click(screen.getByText("كفو")));
    expect(channel.send).toHaveBeenCalledWith({ to: "all", text: "كفو" });
  });

  it("speaks to the team alone, and keeps the two talks apart", async () => {
    const { channel, hear, message } = wire();
    render(phone(channel, TEAMS));
    hear("chat:recent", [
      message("p2", "للكل"),
      message("p3", "للفريق", "team"),
    ]);
    // What was said before this phone came in is not news.
    expect(screen.queryByTestId("chat-unread")).toBeNull();
    open();
    expect(said()).toEqual(["فهدللكل"]);
    fireEvent.click(screen.getByTestId("chat-to-team"));
    expect(said()).toEqual(["سارةللفريق"]);
    fireEvent.change(screen.getByTestId("chat-input"), {
      target: { value: "أحس ميسي" },
    });
    await act(async () => fireEvent.click(screen.getByTestId("chat-send")));
    expect(channel.send).toHaveBeenCalledWith({ to: "team", text: "أحس ميسي" });
    expect(screen.getByTestId("chat-input")).toHaveValue("");
    // Said to everybody while the team's talk is open: a number on its tab.
    hear("chat:message", message("p2", "يلا"));
    expect(
      within(screen.getByTestId("chat-to-all")).getByTestId("chat-unread"),
    ).toHaveTextContent("1");
  });

  it("opens where the message it was opened for is", () => {
    const { channel, hear, message } = wire();
    render(phone(channel, TEAMS));
    hear("chat:recent", []);
    hear("chat:message", message("p3", "سر", "team"));
    open();
    expect(screen.getByTestId("chat-to-team")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(said()).toEqual(["سارةسر"]);
  });

  it("draws markup as words", () => {
    const { channel, hear, message } = wire();
    render(phone(channel));
    hear("chat:recent", []);
    hear("chat:message", message("p2", '<img src=x onerror="alert(1)">'));
    expect(screen.getByTestId("chat-latest").querySelector("img[src=x]")).toBe(
      null,
    );
    open();
    expect(said()[0]).toContain("<img src=x");
  });

  it.each([
    ["CHAT_TOO_FAST", "ما انرسلت، جرّب بعد شوي"],
    ["CHAT_TEXT", "ما انرسلت"],
    ["NO_ANSWER", "ما انرسلت"],
  ])("keeps what was written when it did not go (%s)", async (code, words) => {
    const { channel, hear } = wire(() => ({ ok: false, code }));
    render(phone(channel));
    hear("chat:recent", []);
    open();
    fireEvent.change(screen.getByTestId("chat-input"), {
      target: { value: "هلا" },
    });
    await act(async () => fireEvent.click(screen.getByTestId("chat-send")));
    expect(screen.getByRole("alert")).toHaveTextContent(words);
    expect(screen.getByTestId("chat-input")).toHaveValue("هلا");
  });

  it("asks again on a new connection, and counts what was missed", () => {
    const { channel, hear, message } = wire();
    const { rerender } = render(phone(channel));
    const first = message("p2", "أول");
    hear("chat:recent", [first]);
    rerender(phone(channel, {}, "p1", 2));
    expect(channel.join).toHaveBeenCalledTimes(2);
    hear("chat:recent", [first, message("p2", "ثاني"), message("p1", "مني")]);
    expect(screen.getByTestId("chat-unread")).toHaveTextContent("1");
    expect(screen.queryByTestId("chat-latest")).toBeNull();
  });

  it("puts a side's talk away when its player changes sides", () => {
    const { channel, hear, message } = wire();
    const snapshot = { mates: [["t1", "سارة"], ["t2", "معاذ"]] as const };
    const { rerender } = render(phone(channel, snapshot, "p3"));
    hear("chat:recent", [
      message("p2", "للكل"),
      message("p1", "سر الأزرق", "team"),
    ]);
    open();
    const moved = { mates: [["t2", "سارة"], ["t2", "معاذ"]] as const };
    rerender(phone(channel, moved, "p3"));
    expect(channel.join).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByTestId("chat-to-team"));
    expect(said()).toEqual([]);
  });

  it("closes with «ارجع للعبة», Escape, or a press outside it", () => {
    const { channel, hear } = wire();
    render(phone(channel));
    hear("chat:recent", []);
    for (const close of [
      () => fireEvent.click(screen.getByText("ارجع للعبة")),
      () => fireEvent.keyDown(window, { key: "Escape" }),
      () => fireEvent.click(screen.getByTestId("chat-layer")),
    ]) {
      open();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      close();
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("takes what the keyboard leaves, and leaves the question's frame alone", () => {
    const { channel, hear } = wire();
    render(phone(channel));
    hear("chat:recent", []);
    open();
    const visible = Object.assign(new EventTarget(), {
      height: 300,
      offsetTop: 0,
      scale: 1,
    });
    vi.stubGlobal("visualViewport", visible);
    act(() => screen.getByTestId("chat-input").focus());
    expect(screen.getByTestId("chat-layer")).toHaveStyle({ height: "300px" });
    expect(document.querySelector("[data-question-frame]")).not.toHaveAttribute(
      "data-keyboard",
    );
    vi.unstubAllGlobals();
  });
});

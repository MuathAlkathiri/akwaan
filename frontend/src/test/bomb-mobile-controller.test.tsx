import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * القنبلة, split across surfaces.
 *
 * Bomb authorises per *participant*, not per team: the runtime names one
 * `activeParticipantId` and the server only puts `mode:submit-answer` in that
 * phone's `availableActions`. So "may this phone act" is never computed here —
 * and the sharpest assertions below are about the phones that may not, which
 * must not even hold the clock.
 */

/** Captures the callbacks the panel hands the voice hook, so a test can fire a
 *  final transcript exactly the way real speech recognition would. */
const voiceMock = vi.hoisted(() => ({
  onAnswer: undefined as
    ((value: string, alternatives: string[]) => void) | undefined,
  onSkip: undefined as ((heard: string) => void) | undefined,
  onReading: undefined as ((reading: string) => void) | undefined,
  state: "idle" as string,
  listening: false,
  stalled: false,
}));

vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  VOICE_MESSAGES: {
    idle: "",
    listening: "أستمع…",
    processing: "جارٍ المعالجة…",
    recognized: "تم",
    unsupported: "غير مدعوم",
    denied: "مرفوض",
    error: "خطأ",
  },
  useBombVoiceInput: (input: {
    onAnswer: (value: string, alternatives: string[]) => void;
    onSkip: (heard: string) => void;
    onReading?: (reading: string) => void;
  }) => {
    voiceMock.onAnswer = input.onAnswer;
    voiceMock.onSkip = input.onSkip;
    voiceMock.onReading = input.onReading;
    return {
      state: voiceMock.state as "idle",
      listening: voiceMock.listening,
      stalled: voiceMock.stalled,
      transcript: "",
      muted: false,
      start: vi.fn(),
      stop: vi.fn(),
      toggleMute: vi.fn(),
      micStatus: () => ({
        state: "error",
        eng: "ios",
        engines: 3,
        errors: ["audio-capture"],
      }),
    };
  },
}));

// The real mirror of the server's penalty, not a number typed here.
import { BOMB_SKIP_PENALTY_SECONDS } from "@/features/live-game-session/bomb-rules";
import { SCENES } from "@/features/live-game-session/match/components/challenge-motion-scenes";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const team = (
  id: string,
  name: string,
  remainingMs: number,
  over: Record<string, unknown> = {},
) => ({
  id,
  name,
  active: true,
  // The authoritative TeamClock the session persists; the phone only reads it.
  clock: { remainingMs, running: false, startedAt: null, ...over },
});
const PROMPT = "وش اسم عاصمة اليابان؟";
const IMAGE = "/uploads/question-assets/tokyo.jpg";
const ACTOR_ACTIONS = ["mode:submit-answer", "mode:skip"];

const runtimeOf = (
  over: Record<string, unknown> = {},
  actions: string[] = ACTOR_ACTIONS,
  modeState: Record<string, unknown> = {},
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "bomb", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeTeamId: "team-alpha",
    prompt: PROMPT,
    currentItem: { index: 1, totalItems: 10 },
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      activeParticipantId: "p-1",
      modeState: {
        phase: "presenting",
        itemIndex: 1,
        itemCount: 10,
        ...modeState,
      },
    },
    ...over,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (
  gameplayCommand = vi.fn(),
  clockOver: Record<string, unknown> = {},
  over: Record<string, unknown> = {},
) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      status: "active",
      serverTimestamp: "2026-01-01T00:00:10.000Z",
      teams: [
        team("team-alpha", "أسود الشمال", 18_000, clockOver),
        team("team-beta", "صقور الرياض", 30_000),
      ],
      participants: [
        {
          id: "p-1",
          displayName: "مُعاذ",
          teamId: "team-alpha",
          role: "player",
        },
        {
          id: "p-2",
          displayName: "سالم",
          teamId: "team-alpha",
          role: "player",
        },
        { id: "p-3", displayName: "خالد", teamId: "team-beta", role: "player" },
      ],
      availableActions: [],
    },
    snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10.000Z"),
    connection: "connected",
    gameplayCommand,
    resync: vi.fn(),
    ...over,
  }) as never;

const phoneTree = (
  runtime: GameplayRuntimeSnapshot,
  cmd: ReturnType<typeof vi.fn>,
  clockOver: Record<string, unknown> = {},
  over: Record<string, unknown> = {},
) => (
  <LiveSessionContext.Provider value={context(cmd, clockOver, over)}>
    <MobileGameplayShell participantId="p-1">
      <BombGameplayPanel runtime={runtime} />
    </MobileGameplayShell>
  </LiveSessionContext.Provider>
);

const renderPhone = (
  runtime = runtimeOf(),
  cmd = vi.fn(),
  clockOver: Record<string, unknown> = {},
) => {
  const view = render(phoneTree(runtime, cmd, clockOver));
  return { ...view, cmd };
};

/** The shared screen: no phone shell, and the router strips its actions. */
const renderHost = (runtime = runtimeOf({}, []), cmd = vi.fn()) => {
  render(
    <LiveSessionContext.Provider value={context(cmd)}>
      <BombGameplayPanel runtime={runtime} />
    </LiveSessionContext.Provider>,
  );
  return { cmd };
};

const withImage = (actions = ACTOR_ACTIONS) =>
  runtimeOf(
    {
      currentItem: {
        index: 1,
        totalItems: 10,
        media: { type: "image", url: IMAGE, altText: "طوكيو" },
      },
    },
    actions,
    { mediaType: "image", mediaUrl: IMAGE },
  );

describe("the acting phone", () => {
  it("gets the concise question text near the keyboard", () => {
    renderPhone();
    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(PROMPT);
  });

  it("shows the holder the question's picture above its wording", () => {
    // The approved phone carries the picture: the holder answers from the
    // phone in their hand, not by looking up at the wall.
    renderPhone(withImage());
    expect(screen.getByTestId("bomb-phone-image")).toHaveAttribute(
      "src",
      expect.stringContaining("tokyo.jpg"),
    );
    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(PROMPT);
  });

  it("never renders a historical audio player", () => {
    renderPhone(
      runtimeOf({}, ACTOR_ACTIONS, {
        mediaType: "audio",
        mediaUrl: "/uploads/question-assets/clip.mp3",
      }),
    );
    expect(document.querySelector("audio")).toBeNull();
  });

  it("shows the compact authoritative clock", () => {
    renderPhone();
    expect(screen.getByTestId("bomb-phone-clock")).toHaveTextContent("18");
  });

  it("marks the clock urgent at low time without changing any rule", () => {
    renderPhone(runtimeOf(), vi.fn(), { remainingMs: 4_000 });
    expect(screen.getByTestId("bomb-phone-clock")).toHaveAttribute(
      "data-urgency",
      "critical",
    );
  });

  it("puts typing first and the microphone beside it", () => {
    renderPhone();
    const answer = screen.getByTestId("bomb-phone-answer");
    const mic = screen.getByTestId("bomb-phone-voice");
    expect(answer.className).toContain("h-[clamp(48px,8.2dvh,64px)]");
    // Secondary: a round button the height of the field, never the centrepiece.
    expect(mic.className).toContain("size-[clamp(48px,8.2dvh,64px)]");
    expect(mic.className).not.toContain("size-20");
  });

  it("submits with the mechanic's exact command", () => {
    const { cmd } = renderPhone();
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value: "  طوكيو  " },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "submit-answer",
        payload: {
          answer: "طوكيو",
          itemIndex: 1,
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
  });

  it("tells the server what the mic was doing when an answer is typed", () => {
    const { cmd } = renderPhone();
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value: "طوكيو" },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    expect(JSON.parse(cmd.mock.calls[0][1].payload.clientJson)).toEqual({
      src: "typed",
      state: "error",
      eng: "ios",
      engines: 3,
      errors: ["audio-capture"],
    });
  });

  it("skips with the canonical command and never subtracts time itself", () => {
    const { cmd } = renderPhone();
    fireEvent.click(screen.getByTestId("bomb-phone-skip"));
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "skip",
        payload: {
          itemIndex: 1,
          via: "button",
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
    // The clock is untouched by the client: only the server takes the 3 seconds.
    expect(screen.getByTestId("bomb-phone-clock")).toHaveTextContent("18");
  });

  it("names the cost the server takes for a skip: 3 seconds", () => {
    renderPhone();
    expect(BOMB_SKIP_PENALTY_SECONDS).toBe(3);
    expect(screen.getByTestId("bomb-phone-skip")).toHaveTextContent(
      "تخطي السؤال، يروح منك 3 ثواني",
    );
  });

  it("shows the same cost in the challenge card's picture", () => {
    const { container } = render(<>{SCENES.bomb?.stages.answer}</>);
    expect(container.querySelector('[data-a="bomb-minus"]')).toHaveTextContent(
      "−3",
    );
  });

  it("holds a spoken skip until the try before it is judged, then sends it", async () => {
    vi.useFakeTimers();
    try {
      const cmd = vi.fn();
      const { rerender } = render(phoneTree(runtimeOf({ revision: 4 }), cmd));
      act(() => voiceMock.onAnswer?.("أوساكا", []));
      await act(async () => voiceMock.onSkip?.("تخطي"));
      expect(cmd).toHaveBeenCalledTimes(1);

      const delivery = cmd.mock.calls[0]?.[2] as {
        onOutcome: (outcome: {
          status: string;
          runtimeRevision?: number;
        }) => void;
      };
      act(() => delivery.onOutcome({ status: "accepted", runtimeRevision: 5 }));
      rerender(
        phoneTree(
          runtimeOf({
            revision: 5,
            transitions: [
              {
                type: "bomb-answer-incorrect",
                revision: 5,
                roundId: "round-1",
              },
            ],
          }),
          cmd,
        ),
      );
      act(() => void vi.advanceTimersByTime(0));
      expect(cmd).toHaveBeenCalledTimes(2);
      expect(cmd.mock.calls[1]?.[1]).toMatchObject({
        commandType: "skip",
        payload: { itemIndex: 1, via: "voice" },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("drops a waiting spoken skip when the try before it was right", async () => {
    vi.useFakeTimers();
    try {
      const cmd = vi.fn();
      const { rerender } = render(phoneTree(runtimeOf(), cmd));
      act(() => voiceMock.onAnswer?.("طوكيو", []));
      await act(async () => voiceMock.onSkip?.("تخطي"));
      rerender(
        phoneTree(
          runtimeOf(
            { revision: 5, currentItem: { index: 2, totalItems: 12 } },
            ACTOR_ACTIONS,
            { itemIndex: 2 },
          ),
          cmd,
        ),
      );
      act(() => void vi.advanceTimersByTime(50));
      expect(cmd).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("lets one answer window produce exactly one command, however it arrives", () => {
    const { cmd } = renderPhone();
    const input = screen.getByTestId("bomb-phone-answer");
    fireEvent.change(input, { target: { value: "طوكيو" } });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    // A second tap, an Enter, and a skip all land in the same window.
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    fireEvent.submit(screen.getByTestId("bomb-phone-controls"));
    fireEvent.click(screen.getByTestId("bomb-phone-skip"));
    expect(cmd).toHaveBeenCalledTimes(1);
  });

  it("lets voice and typing share one window, not one each", () => {
    // The real risk: a final transcript arrives in the same window as a tap.
    // Both paths call `submitAnswer`, so the guard has to hold across them.
    const { cmd } = renderPhone();
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value: "طوكيو" },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    expect(cmd).toHaveBeenCalledTimes(1);
    // Speech recognition finalises just afterwards.
    voiceMock.onAnswer?.("طوكيو", []);
    voiceMock.onAnswer?.("طوكيو", []);
    expect(cmd).toHaveBeenCalledTimes(1);
  });

  it("routes a voice answer through the same command as typing", () => {
    const { cmd } = renderPhone();
    voiceMock.onAnswer?.("  طوكيو  ", []);
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "submit-answer",
        payload: {
          answer: "طوكيو",
          itemIndex: 1,
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
  });

  it("routes a voice skip through the canonical skip command", async () => {
    const { cmd } = renderPhone();
    await act(async () => voiceMock.onSkip?.("تخطي"));
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "skip",
        payload: {
          itemIndex: 1,
          via: "voice",
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
  });

  it("releases the guard when the server advances the item", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value: "طوكيو" },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    rerender(
      phoneTree(
        runtimeOf(
          { currentItem: { index: 2, totalItems: 10 } },
          ACTOR_ACTIONS,
          {
            itemIndex: 2,
          },
        ),
        cmd,
      ),
    );
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value: "أوساكا" },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    expect(cmd).toHaveBeenCalledTimes(2);
  });
});

/**
 * The reported fault: a player types an answer, it does not go, and the clock
 * runs their team out. The phone's one-command-per-window lock was released
 * only when the item, the turn, the phase or the owner moved. A wrong answer
 * moves none of them — the server answers it with the same item, the same
 * team and a `bomb-answer-incorrect` transition — so after one wrong answer
 * the field, the send button, the microphone and skip all stayed disabled
 * until the clock expired.
 *
 * The lock now opens on the answer to *this* command, carried by the
 * connection: accepted (and judged wrong, or moved on), refused, or no answer
 * at all after the connection's bounded, same-id resends.
 */
describe("the answer lock opens on this command's own outcome", () => {
  type Delivery = {
    onOutcome: (outcome: Record<string, unknown>) => void;
    canResend: (latest: unknown) => boolean;
  };
  const deliveryOf = (cmd: ReturnType<typeof vi.fn>, call = -1) =>
    cmd.mock.calls.at(call)![2] as Delivery;

  /** What the server sends back after judging a submission wrong. */
  const afterWrongAnswer = (revision = 5) =>
    runtimeOf({
      revision,
      transitions: [
        { revision, type: "bomb-answer-incorrect", roundId: "round-1" },
      ],
    });

  const send = (value: string) => {
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
  };
  const answerField = () => screen.getByTestId("bomb-phone-answer");
  const notice = () => screen.queryByTestId("bomb-phone-answer-notice");

  it("lets the player answer again after a wrong answer", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    send("أوساكا");
    act(() =>
      deliveryOf(cmd).onOutcome({ status: "accepted", runtimeRevision: 5 }),
    );
    rerender(phoneTree(afterWrongAnswer(), cmd));

    expect(answerField()).not.toBeDisabled();
    expect(screen.getByTestId("bomb-phone-skip")).not.toBeDisabled();
    expect(notice()).toHaveTextContent("غلط");
    send("طوكيو");
    expect(cmd).toHaveBeenCalledTimes(2);
    expect(cmd).toHaveBeenLastCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "submit-answer",
        payload: {
          answer: "طوكيو",
          itemIndex: 1,
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
  });

  it("sends a spoken try that came in while the last one was judged, once it was wrong", async () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    voiceMock.onAnswer?.("الهلال", []);
    // The player is already saying the next name.
    voiceMock.onAnswer?.("الاتحاد", []);
    expect(cmd).toHaveBeenCalledTimes(1);
    act(() =>
      deliveryOf(cmd).onOutcome({ status: "accepted", runtimeRevision: 5 }),
    );
    rerender(phoneTree(afterWrongAnswer(), cmd));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(cmd).toHaveBeenCalledTimes(2);
    expect(cmd).toHaveBeenLastCalledWith(
      "gameplay-command",
      expect.objectContaining({
        payload: {
          answer: "الاتحاد",
          itemIndex: 1,
          clientJson: expect.any(String),
        },
      }),
      expect.anything(),
    );
  });

  it("drops a queued spoken try when the question moves on", async () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    voiceMock.onAnswer?.("الهلال", []);
    voiceMock.onAnswer?.("الاتحاد", []);
    act(() =>
      deliveryOf(cmd).onOutcome({ status: "accepted", runtimeRevision: 5 }),
    );
    rerender(
      phoneTree(
        runtimeOf(
          { revision: 5, currentItem: { index: 2, totalItems: 10 } },
          ACTOR_ACTIONS,
          { itemIndex: 2 },
        ),
        cmd,
      ),
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(cmd).toHaveBeenCalledTimes(1);
  });

  it("does not queue a second tap of the same typed answer", async () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    send("أوساكا");
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    act(() =>
      deliveryOf(cmd).onOutcome({ status: "accepted", runtimeRevision: 5 }),
    );
    rerender(phoneTree(afterWrongAnswer(), cmd));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(cmd).toHaveBeenCalledTimes(1);
  });

  it("waits for the state the server answered with before reading its verdict", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    send("أوساكا");
    act(() =>
      deliveryOf(cmd).onOutcome({ status: "accepted", runtimeRevision: 5 }),
    );
    // The acknowledgement can overtake the snapshot it describes.
    expect(answerField()).toBeDisabled();
    rerender(phoneTree(afterWrongAnswer(), cmd));
    expect(answerField()).not.toBeDisabled();
  });

  it("holds the lock while the command has no answer, whatever else the session reports", () => {
    // An older command's wrong answer can reach the phone after a newer one
    // left — the phone's state lagged when it sent. That is not a verdict on
    // the newer one, and opening on it would let a third answer race it.
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf({ revision: 4 }), cmd);
    send("طوكيو");
    rerender(phoneTree(afterWrongAnswer(5), cmd));
    expect(answerField()).toBeDisabled();
    expect(notice()).toBeNull();
    send("أوساكا");
    expect(cmd).toHaveBeenCalledTimes(1);
  });

  it("does not open on a reconnect alone, while the command's outcome is still coming", () => {
    // A reconnect is not an answer: the command may have landed and its
    // acknowledgement may simply be late. The connection resends it under the
    // same id and reports what became of it.
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    send("طوكيو");
    rerender(phoneTree(runtimeOf(), cmd, {}, { connectionEpoch: 2 }));
    expect(answerField()).toBeDisabled();
  });

  it("ignores an outcome for a send the phone has already moved past", () => {
    const cmd = vi.fn();
    renderPhone(runtimeOf(), cmd);
    send("أوساكا");
    const first = deliveryOf(cmd);
    act(() => first.onOutcome({ status: "unknown" }));
    send("طوكيو");
    // The first send's late answer cannot open the second one.
    act(() => first.onOutcome({ status: "rejected", code: "X" }));
    expect(answerField()).toBeDisabled();
    expect(cmd).toHaveBeenCalledTimes(2);
  });

  it("gives the answer back when the server refuses it", () => {
    const cmd = vi.fn();
    renderPhone(runtimeOf(), cmd);
    send("طوكيو");
    act(() =>
      deliveryOf(cmd).onOutcome({
        status: "rejected",
        code: "BOMB_ROUND_COMPLETE",
      }),
    );
    expect(answerField()).not.toBeDisabled();
    expect(answerField()).toHaveValue("طوكيو");
    expect(notice()).toHaveTextContent("ما انقبلت");
  });

  it("gives the answer back, and says so honestly, when no answer ever came", () => {
    const cmd = vi.fn();
    renderPhone(runtimeOf(), cmd);
    send("طوكيو");
    act(() => deliveryOf(cmd).onOutcome({ status: "unknown" }));
    expect(answerField()).not.toBeDisabled();
    expect(answerField()).toHaveValue("طوكيو");
    // Not "wrong", not "sent": the phone does not know, and says that.
    expect(notice()).toHaveTextContent("ما وصلنا رد");
  });

  it("keeps the answer when it could not leave the phone at all", () => {
    // The socket refuses to send while it is not connected, and says so by
    // throwing. That used to escape with the lock already shut.
    const cmd = vi.fn();
    cmd.mockImplementation(() => {
      throw new Error("Live session connection is not available");
    });
    renderPhone(runtimeOf(), cmd);
    send("طوكيو");
    expect(answerField()).not.toBeDisabled();
    expect(answerField()).toHaveValue("طوكيو");
    expect(notice()).toHaveTextContent("ما انرسلت");
  });

  it("clears a handed-back answer when the question moves on", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    send("طوكيو");
    act(() => deliveryOf(cmd).onOutcome({ status: "unknown" }));
    expect(answerField()).toHaveValue("طوكيو");
    rerender(
      phoneTree(
        runtimeOf(
          { currentItem: { index: 2, totalItems: 10 } },
          ACTOR_ACTIONS,
          {
            itemIndex: 2,
          },
        ),
        cmd,
      ),
    );
    expect(answerField()).toHaveValue("");
    expect(notice()).toBeNull();
  });

  describe("an automatic resend goes only to the question it was made for", () => {
    const latest = (runtime: GameplayRuntimeSnapshot, status = "active") => ({
      status,
      gameplay: runtime,
    });
    const sentDelivery = () => {
      const cmd = vi.fn();
      renderPhone(runtimeOf(), cmd);
      send("طوكيو");
      return deliveryOf(cmd);
    };

    it("allows it while the same question is still this phone's to answer", () => {
      expect(sentDelivery().canResend(latest(runtimeOf({ revision: 9 })))).toBe(
        true,
      );
    });

    it("refuses it once the item has changed", () => {
      expect(
        sentDelivery().canResend(
          latest(
            runtimeOf(
              { currentItem: { index: 2, totalItems: 10 } },
              ACTOR_ACTIONS,
              { itemIndex: 2 },
            ),
          ),
        ),
      ).toBe(false);
    });

    it("refuses it once the turn has passed or the phone lost the bomb", () => {
      const delivery = sentDelivery();
      expect(
        delivery.canResend(latest(runtimeOf({ activeTeamId: "team-beta" }))),
      ).toBe(false);
      expect(delivery.canResend(latest(runtimeOf({}, [])))).toBe(false);
    });

    it("refuses it once the clock has ended the question", () => {
      const delivery = sentDelivery();
      expect(
        delivery.canResend(
          latest(runtimeOf({}, ACTOR_ACTIONS, { phase: "completed" })),
        ),
      ).toBe(false);
      expect(delivery.canResend(latest(runtimeOf(), "finished"))).toBe(false);
    });
  });
});

describe("voice says what it knows, and no more", () => {
  afterEach(() => {
    voiceMock.state = "idle";
    voiceMock.listening = false;
    voiceMock.stalled = false;
  });

  it.each(["idle", "listening", "no-speech", "error"])(
    "shows the same calm mic while an engine is «%s»",
    (state) => {
      voiceMock.state = state;
      voiceMock.listening = true;
      renderPhone();
      expect(screen.getByTestId("answer-listening")).toBeInTheDocument();
      expect(screen.queryByTestId("bomb-phone-voice-state")).toBeNull();
      expect(screen.getByTestId("bomb-phone-voice")).toHaveAttribute(
        "data-mic",
        "listening",
      );
    },
  );

  it.each(["idle", "listening", "error"])(
    "asks for a tap once the mic gave up, whatever its engine is («%s»)",
    (state) => {
      voiceMock.state = state;
      voiceMock.stalled = true;
      renderPhone();
      expect(screen.queryByTestId("answer-listening")).toBeNull();
      expect(screen.getByTestId("bomb-phone-voice-state")).toHaveTextContent(
        "المايك وقف — اضغط عشان يرجع",
      );
      expect(screen.getByTestId("bomb-phone-voice")).toBeEnabled();
      expect(screen.getByTestId("bomb-phone-answer")).toBeEnabled();
    },
  );

  it("says how the mic was when the holder only taps «تخطي»", () => {
    const { cmd } = renderPhone();
    fireEvent.click(screen.getByTestId("bomb-phone-skip"));
    expect(JSON.parse(cmd.mock.calls[0]![1].payload.clientJson)).toEqual({
      src: "button",
      state: "error",
      eng: "ios",
      engines: 3,
      errors: ["audio-capture"],
    });
  });

  it("never says an answer was sent before the server has answered", () => {
    voiceMock.state = "recognized";
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    expect(screen.getByTestId("bomb-phone-voice-state")).toHaveTextContent(
      "تعرّفت على إجابتك",
    );
    expect(screen.getByTestId("bomb-phone-voice-state")).not.toHaveTextContent(
      "إرسال",
    );

    act(() => voiceMock.onAnswer?.("أوساكا", []));
    // Sending is an attempt, said as one.
    expect(screen.getByTestId("bomb-phone-voice-state")).toHaveTextContent(
      "جارٍ الإرسال",
    );

    act(() =>
      (
        cmd.mock.calls.at(-1)![2] as {
          onOutcome: (o: Record<string, unknown>) => void;
        }
      ).onOutcome({ status: "accepted", runtimeRevision: 5 }),
    );
    rerender(
      phoneTree(
        runtimeOf({
          revision: 5,
          transitions: [
            { revision: 5, type: "bomb-answer-incorrect", roundId: "round-1" },
          ],
        }),
        cmd,
      ),
    );
    // The verdict is the server's, in the answer notice, not the voice line.
    expect(screen.getByTestId("bomb-phone-voice-state")).not.toHaveTextContent(
      "جارٍ الإرسال",
    );
    expect(screen.getByTestId("bomb-phone-answer-notice")).toHaveTextContent(
      "غلط",
    );
  });
});

describe("every other phone waits, and waits empty", () => {
  /** A teammate on the active team who is not the active participant. */
  const peer = () => runtimeOf({}, []);

  it("sends an active-team peer to the television and nothing else", () => {
    renderPhone(peer());
    // Redesign batch 2: every other phone shows the bomb and whose it is.
    const waiting = screen.getByTestId("bomb-phone-wait");
    expect(waiting).toHaveTextContent("القنبلة عند");
    expect(screen.queryByTestId("bomb-phone-answer")).toBeNull();
    expect(screen.queryByTestId("bomb-phone-voice")).toBeNull();
    expect(screen.queryByTestId("bomb-phone-skip")).toBeNull();
  });

  it("never gives a waiting phone the room's clock or its sound switch", () => {
    render(phoneTree(peer(), vi.fn()));
    expect(screen.queryByTestId("bomb-stage-clock")).toBeNull();
    expect(screen.queryByTestId("countdown-sound-toggle")).toBeNull();
    expect(screen.queryByTestId("challenge-countdown")).toBeNull();
  });

  it("never puts the exact clock in an active-team peer's DOM", () => {
    renderPhone(peer());
    expect(screen.queryByTestId("bomb-phone-clock")).toBeNull();
    expect(document.body.textContent).not.toContain("0:18");
  });

  it("never puts the question in a waiting phone's DOM", () => {
    renderPhone(peer());
    expect(document.body.textContent).not.toContain(PROMPT);
  });

  it("never puts the image in a waiting phone's DOM", () => {
    renderPhone(withImage([]));
    expect(document.querySelector("img")).toBeNull();
    expect(document.body.innerHTML).not.toContain("tokyo.jpg");
  });

  it("tells the opponent it is not their turn, with no clock", () => {
    // No active participant projected to this phone at all.
    renderPhone(
      runtimeOf(
        {
          activeRound: {
            id: "round-1",
            sequence: 1,
            status: "active",
            modeState: { phase: "presenting", itemIndex: 1, itemCount: 10 },
          },
        },
        [],
      ),
    );
    expect(screen.getByTestId("bomb-phone-wait")).toHaveTextContent(
      "القنبلة عند",
    );
    expect(screen.queryByTestId("bomb-phone-clock")).toBeNull();
  });
});

describe("ownership follows the server, never a team comparison", () => {
  it("hands the controller over on reassignment, with no remount and no clock reset", () => {
    const cmd = vi.fn();
    // p-1 is acting; the shell is mounted for p-1's phone.
    const { rerender } = renderPhone(runtimeOf(), cmd);
    const shellNode = screen.getByTestId("mobile-shell-main");
    expect(screen.getByTestId("bomb-phone-answer")).toBeInTheDocument();
    expect(screen.getByTestId("bomb-phone-clock")).toHaveTextContent("18");

    // p-1 drops; the runtime reassigns the owner to p-2, so this phone's
    // actions disappear from `availableActions`.
    rerender(
      phoneTree(
        runtimeOf(
          {
            activeRound: {
              id: "round-1",
              sequence: 1,
              status: "active",
              activeParticipantId: "p-2",
              modeState: { phase: "presenting", itemIndex: 1, itemCount: 10 },
            },
          },
          [],
        ),
        cmd,
      ),
    );
    // Old owner: no action, no clock, no question.
    expect(screen.queryByTestId("bomb-phone-answer")).toBeNull();
    expect(screen.queryByTestId("bomb-phone-clock")).toBeNull();
    expect(document.body.textContent).not.toContain(PROMPT);
    expect(screen.getByTestId("bomb-phone-wait")).toHaveTextContent(
      "القنبلة عند",
    );
    // Nothing under the shell remounted.
    expect(screen.getByTestId("mobile-shell-main")).toBe(shellNode);
  });

  it("gives the new owner the controller with the clock continuing, not restarting", () => {
    // The same runtime as p-2's phone sees it: it now holds the actions, and
    // the clock still reads what the team had left — never a fresh 30 seconds.
    renderPhone(
      runtimeOf({
        activeRound: {
          id: "round-1",
          sequence: 1,
          status: "active",
          activeParticipantId: "p-2",
          modeState: { phase: "presenting", itemIndex: 1, itemCount: 10 },
        },
      }),
    );
    expect(screen.getByTestId("bomb-phone-answer")).toBeInTheDocument();
    expect(screen.getByTestId("bomb-phone-skip")).toBeInTheDocument();
    const clock = screen.getByTestId("bomb-phone-clock");
    expect(clock).toHaveTextContent("18");
    expect(clock).not.toHaveTextContent("30");
  });

  it("hands off to the other team on a correct answer without remounting", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(runtimeOf(), cmd);
    const shellNode = screen.getByTestId("mobile-shell-main");
    rerender(
      phoneTree(
        runtimeOf(
          {
            activeTeamId: "team-beta",
            activeRound: {
              id: "round-1",
              sequence: 1,
              status: "active",
              activeParticipantId: "p-3",
              modeState: { phase: "presenting", itemIndex: 2, itemCount: 10 },
            },
          },
          [],
        ),
        cmd,
      ),
    );
    expect(screen.getByTestId("bomb-phone-wait")).toBeInTheDocument();
    expect(screen.queryByTestId("bomb-phone-clock")).toBeNull();
    expect(screen.getByTestId("mobile-shell-main")).toBe(shellNode);
  });
});

describe("the shared screen keeps the room's Bomb", () => {
  it("keeps the question, the image and the dramatic clock", () => {
    renderHost(withImage([]));
    expect(screen.getByTestId("play-title")).toHaveTextContent(PROMPT);
    expect(document.querySelector("img")).not.toBeNull();
    expect(screen.getAllByTestId("bomb-dial")[0]).toHaveTextContent("18");
  });

  it("gains no phone controls and no compact frame", () => {
    renderHost();
    expect(screen.queryByTestId("bomb-phone-answer")).toBeNull();
    expect(screen.queryByTestId("bomb-phone-voice")).toBeNull();
    expect(screen.queryByTestId("bomb-phone-skip")).toBeNull();
    expect(screen.queryByTestId("mobile-action-area")).toBeNull();
    // The room has its own layout: both players at the sides, each with
    // their team's clock.
    expect(screen.queryByTestId("challenge-frame")).toBeNull();
    expect(screen.getAllByTestId(/^play-field-team-/)).toHaveLength(2);
  });

  it("keeps the historical audio item playing on the room's screen", () => {
    renderHost(
      runtimeOf({}, [], {
        mediaType: "audio",
        mediaUrl: "/uploads/question-assets/clip.mp3",
      }),
    );
    expect(document.querySelector("audio")).not.toBeNull();
  });
});

/**
 * Bomb audit F2 (2026-11-16): the phone's own clock never decides the turn is
 * over. A phone a minute or more fast used to read the running clock as spent,
 * hide the answer box and show «انتهى وقتكم» while the server still had time.
 */
describe("a phone whose clock is wrong", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["61 s fast", 61_000],
    ["an hour fast", 3_600_000],
    ["61 s slow", -61_000],
  ])(
    "keeps the holder's answer box while the server has time (%s)",
    (_l, skew) => {
      const stamped = Date.parse("2026-01-01T00:00:10.000Z");
      // The phone received the snapshot at its own (wrong) time, and it is now.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(stamped + skew);
      render(
        phoneTree(
          runtimeOf(),
          vi.fn(),
          {
            running: true,
            startedAt: "2026-01-01T00:00:05.000Z",
            allocatedMs: 30_000,
            consumedMs: 0,
            remainingMs: 25_000,
          },
          { snapshotReceivedAtMs: stamped + skew },
        ),
      );
      expect(screen.queryByText("انتهى وقتكم. جارٍ حساب النتيجة…")).toBeNull();
      expect(screen.getByTestId("bomb-phone-answer")).toBeEnabled();
    },
  );
});

/**
 * What a spoken answer puts on the wire.
 *
 * The phone never learns which answers are accepted — it sends what it heard
 * and the server judges. So the engine's runners-up have to travel with the
 * answer, or the second-best reading of a correct word is simply lost.
 */
describe("a spoken answer carries the engine's other guesses", () => {
  it("sends them beside the answer", () => {
    const { cmd } = renderPhone();

    act(() => voiceMock.onAnswer?.("طوكيو", ["دوكيو", "طوكيو"]));

    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "submit-answer",
        payload: {
          answer: "طوكيو",
          itemIndex: 1,
          // The repeat of the answer itself is dropped: it is not a guess.
          alternativesJson: JSON.stringify(["دوكيو"]),
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
  });

  it("sends nothing extra for a typed answer", () => {
    const { cmd } = renderPhone();
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value: "طوكيو" },
    });
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));

    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "submit-answer",
        payload: {
          answer: "طوكيو",
          itemIndex: 1,
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );
  });
});

/**
 * A reading still being spoken is offered to the server (2026-12-10).
 *
 * The phone never learns what is accepted, so it cannot decide a reading is
 * the answer: it asks. Asking is not answering — it is a different message,
 * carries no revision, and a miss shows the player nothing.
 */
describe("a reading still being spoken is offered to the server", () => {
  const renderProbing = (runtime = runtimeOf()) => {
    const cmd = vi.fn();
    const bombProbe = vi.fn();
    render(phoneTree(runtime, cmd, {}, { bombProbe }));
    return { cmd, bombProbe };
  };

  it("asks about the picture on screen, without sending an answer", () => {
    const { cmd, bombProbe } = renderProbing();

    act(() => voiceMock.onReading?.("هذا جيرايا"));

    expect(bombProbe).toHaveBeenCalledWith({
      roundId: "round-1",
      itemIndex: 1,
      heard: "هذا جيرايا",
      clientJson: expect.any(String),
    });
    expect(cmd).not.toHaveBeenCalled();
    // Nothing is shown for a reading: no "غلط", no sending state.
    expect(screen.queryByText(/غلط/)).toBeNull();
  });

  it("does not ask for a phone that may not answer", () => {
    const { bombProbe } = renderProbing(runtimeOf({}, []));

    act(() => voiceMock.onReading?.("جيرايا"));

    expect(bombProbe).not.toHaveBeenCalled();
  });

  it("still sends the finished sentence as the attempt it is", () => {
    const { cmd, bombProbe } = renderProbing();

    act(() => voiceMock.onReading?.("جيرية"));
    act(() => voiceMock.onAnswer?.("جيرية", []));

    expect(bombProbe).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "submit-answer" }),
      expect.anything(),
    );
  });
});

describe("typing while the mic hears the room", () => {
  const type = (value: string) =>
    fireEvent.change(screen.getByTestId("bomb-phone-answer"), {
      target: { value },
    });

  it("keeps the field open and what is in it when a spoken try goes out", () => {
    const { cmd } = renderPhone();
    type("طوك");

    act(() => voiceMock.onAnswer?.("كلام المجلس", []));

    expect(cmd).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("bomb-phone-answer")).toBeEnabled();
    expect(screen.getByTestId("bomb-phone-answer")).toHaveValue("طوك");
  });

  it("still closes and empties the field for the typed answer itself", () => {
    renderPhone();
    type("طوكيو");
    fireEvent.click(screen.getByTestId("bomb-phone-submit"));
    expect(screen.getByTestId("bomb-phone-answer")).toBeDisabled();
    expect(screen.getByTestId("bomb-phone-answer")).toHaveValue("");
  });
});

describe("a spoken skip is judged before it skips", () => {
  const say = async (heard: string, verdict: boolean | Promise<boolean>) => {
    const cmd = vi.fn();
    const bombProbe = vi.fn(() => Promise.resolve(verdict));
    const view = render(phoneTree(runtimeOf(), cmd, {}, { bombProbe }));
    await act(async () => void voiceMock.onSkip?.(heard));
    return { cmd, bombProbe, ...view };
  };

  it("skips when the server says it is not the answer", async () => {
    const { cmd, bombProbe } = await say("باص", false);
    expect(bombProbe).toHaveBeenCalledWith(
      expect.objectContaining({ heard: "باص", itemIndex: 1 }),
    );
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        commandType: "skip",
        payload: expect.objectContaining({ itemIndex: 1, via: "voice" }),
      }),
      expect.anything(),
    );
  });

  it("does not skip when the word is the answer", async () => {
    const { cmd } = await say("باص", true);
    expect(cmd).not.toHaveBeenCalled();
  });

  it("does not skip the next question while the verdict is on its way", async () => {
    let answer: (matched: boolean) => void = () => {};
    const { cmd, bombProbe, rerender } = await say(
      "سكب",
      new Promise<boolean>((resolve) => (answer = resolve)),
    );
    rerender(
      phoneTree(
        runtimeOf({ currentItem: { index: 2, totalItems: 10 } }),
        cmd,
        {},
        { bombProbe },
      ),
    );
    await act(async () => answer(false));
    expect(cmd).not.toHaveBeenCalled();
  });

  it("keeps a skip waiting for a verdict when the room talks over it", async () => {
    vi.useFakeTimers();
    const cmd = vi.fn();
    const bombProbe = vi.fn(() => Promise.resolve(false));
    const { rerender } = render(phoneTree(runtimeOf(), cmd, {}, { bombProbe }));
    act(() => voiceMock.onAnswer?.("أوساكا", []));
    await act(async () => voiceMock.onSkip?.("سكب"));
    act(() => voiceMock.onAnswer?.("كلام المجلس", []));
    const delivery = cmd.mock.calls[0]?.[2] as {
      onOutcome: (outcome: { status: string; runtimeRevision?: number }) => void;
    };
    act(() => delivery.onOutcome({ status: "accepted", runtimeRevision: 5 }));
    rerender(
      phoneTree(
        runtimeOf({
          revision: 5,
          transitions: [
            { type: "bomb-answer-incorrect", revision: 5, roundId: "round-1" },
          ],
        }),
        cmd,
        {},
        { bombProbe },
      ),
    );
    act(() => void vi.advanceTimersByTime(1));
    vi.useRealTimers();
    expect(cmd).toHaveBeenCalledTimes(2);
    expect(cmd.mock.calls[1]?.[1]).toMatchObject({ commandType: "skip" });
  });
});

describe("itemIndex on submit-answer and skip, and heard text on wrong spoken answers", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("includes itemIndex in skip payload and shows no notice on BOMB_ITEM_MOVED_ON", () => {
    const { cmd } = renderPhone();
    fireEvent.click(screen.getByTestId("bomb-phone-skip"));

    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      {
        roundId: "round-1",
        commandType: "skip",
        payload: {
          itemIndex: 1,
          via: "button",
          clientJson: expect.any(String),
        },
      },
      expect.anything(),
    );

    const delivery = cmd.mock.calls[0]?.[2] as {
      onOutcome: (outcome: { status: string; code?: string }) => void;
    };
    act(() =>
      delivery.onOutcome({ status: "rejected", code: "BOMB_ITEM_MOVED_ON" }),
    );
    expect(screen.queryByTestId("bomb-phone-answer-notice")).toBeNull();
  });

  it("shows no notice when submit-answer is rejected with BOMB_ITEM_MOVED_ON", () => {
    const { cmd } = renderPhone();
    act(() => voiceMock.onAnswer?.("طوكيو", []));

    const delivery = cmd.mock.calls[0]?.[2] as {
      onOutcome: (outcome: { status: string; code?: string }) => void;
    };
    act(() =>
      delivery.onOutcome({ status: "rejected", code: "BOMB_ITEM_MOVED_ON" }),
    );
    expect(screen.queryByTestId("bomb-phone-answer-notice")).toBeNull();
  });

  it("shows stripped heard text for 2.5s on a wrong spoken answer, survives interims, and then clears", () => {
    vi.useFakeTimers();
    const cmd = vi.fn();
    const bombProbe = vi.fn();
    const { rerender } = render(
      phoneTree(runtimeOf({ revision: 4 }), cmd, {}, { bombProbe }),
    );

    act(() => voiceMock.onAnswer?.("\u200Fأوساكا", []));
    const delivery = cmd.mock.calls[0]?.[2] as {
      onOutcome: (outcome: { status: string; runtimeRevision?: number }) => void;
    };
    act(() => delivery.onOutcome({ status: "accepted", runtimeRevision: 5 }));

    rerender(
      phoneTree(
        runtimeOf({
          revision: 5,
          transitions: [
            {
              type: "bomb-answer-incorrect",
              revision: 5,
              roundId: "round-1",
            },
          ],
        }),
        cmd,
        {},
        { bombProbe },
      ),
    );

    expect(screen.getByTestId("bomb-phone-missed-answer")).toHaveTextContent(
      "«أوساكا»",
    );

    // New interim readings do not clear the missed text prematurely.
    act(() => voiceMock.onReading?.("كيوتو"));
    expect(screen.getByTestId("bomb-phone-missed-answer")).toHaveTextContent(
      "«أوساكا»",
    );

    // Clears after ~2.5s.
    act(() => void vi.advanceTimersByTime(2_500));
    expect(screen.queryByTestId("bomb-phone-answer-notice")).toBeNull();
  });
});

describe("the final boom hold on a phone (contract v5)", () => {
  /** The server's hold, as v5 sends it: phase `boom`, `boomUntil`, `boom: true`. */
  const boomHold = () =>
    runtimeOf(
      {
        modeState: {
          lastOutcomeJson: JSON.stringify({
            itemIndex: 1,
            teamId: "team-alpha",
            outcome: "timeout",
            correctAnswer: "طوكيو",
            resolvedAt: "2026-01-01T00:00:09.500Z",
            boom: true,
          }),
        },
      },
      [],
      {
        phase: "boom",
        endedBy: "clock-expired",
        boomUntil: "2026-01-01T00:00:13.000Z",
      },
    );

  it("shows the burst, who it went off on, and the answer", () => {
    renderPhone(boomHold(), vi.fn(), { remainingMs: 0, expired: true });
    const boom = screen.getByTestId("bomb-phone-boom");
    expect(within(boom).getByTestId("bomb-boom")).toHaveTextContent("بوووم!");
    expect(screen.getByTestId("bomb-phone-boom-title")).toHaveTextContent(
      "أسود الشمال",
    );
    expect(within(boom).getByTestId("answer-chip")).toHaveTextContent("طوكيو");
    // Nothing to answer with during the hold, and no dial at zero.
    expect(screen.queryByTestId("bomb-phone-answer")).toBeNull();
    expect(screen.queryByTestId("bomb-dial")).toBeNull();
  });

  it("plays no sound on a phone", () => {
    const created = vi.fn();
    (window as unknown as { AudioContext: unknown }).AudioContext = class {
      constructor() {
        created();
      }
    };
    try {
      renderPhone(boomHold(), vi.fn(), { remainingMs: 0, expired: true });
      expect(created).not.toHaveBeenCalled();
    } finally {
      delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    }
  });
});

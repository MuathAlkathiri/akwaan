import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import { BOMB_PICTURE_GRACE_MS } from "@/features/live-game-session/hooks/use-bomb-beat";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * The answer beat on the screens: the closed question stays with its answer in
 * the box, then the new picture, its text and an empty box appear together at
 * the server's instant.
 */
const voice = vi.hoisted(() => ({
  calls: [] as Array<{
    enabled: boolean;
    holding?: boolean;
    lifecycleKey: string;
  }>,
}));
vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  useBombVoiceInput: (input: {
    enabled: boolean;
    holding?: boolean;
    lifecycleKey: string;
  }) => {
    voice.calls.push({
      enabled: input.enabled,
      holding: input.holding,
      lifecycleKey: input.lifecycleKey,
    });
    return {
      state: "idle",
      listening: false,
      stalled: false,
      transcript: "",
      muted: false,
      start: vi.fn(),
      stop: vi.fn(),
      toggleMute: vi.fn(),
      micStatus: () => undefined,
    };
  },
}));
const sounds = vi.hoisted(() => ({ closed: [] as unknown[] }));
vi.mock(
  "@/features/live-game-session/components/use-bomb-tv-sounds",
  () => ({
    useBombTvSounds: (input: { closed: unknown }) => {
      sounds.closed.push(input.closed);
      return { onCountStep: () => undefined };
    },
  }),
);
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const T0 = Date.parse("2026-01-01T00:00:10.000Z");
const iso = (offset: number) => new Date(T0 + offset).toISOString();
const BEAT_MS = 700;
const OLD = "وش اسم هذا الملعب؟";
const NEW = "مين هذا اللاعب؟";
const OLD_URL = "https://media.test/old.webp";
const NEW_URL = "https://media.test/new.webp";
const ACTIONS = ["mode:submit-answer", "mode:skip"];

type Outcome = "correct" | "skipped";

/** The room's state on a question, as the server sends it. */
function runtimeOn(
  index: number,
  input: {
    prompt: string;
    url: string;
    team?: string;
    holder?: string;
    actions?: string[];
    modeState?: Record<string, unknown>;
    phase?: string;
    currentItem?: null;
    upcoming?: string[];
    scope?: string;
  },
) {
  const teamId = input.team ?? "team-a";
  return {
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "bomb", version: 1 },
    status: "round-active",
    revision: 4 + index,
    availableActions: input.actions ?? [],
    activeTeamId: teamId,
    prompt: input.prompt,
    scope: { name: input.scope ?? `نطاق ${index}` },
    ...(input.currentItem === null
      ? {}
      : {
          currentItem: {
            id: `item-${index}`,
            index,
            totalItems: 10,
            media: { type: "image", url: input.url, altText: "صورة" },
          },
        }),
    ...(input.upcoming
      ? { upcomingMedia: input.upcoming.map((url) => ({ type: "image", url })) }
      : {}),
    modeState: input.modeState ?? {},
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      activeTeamId: teamId,
      activeParticipantId: input.holder ?? "p-a",
      modeState: {
        phase: input.phase ?? "presenting",
        itemIndex: index,
        itemCount: 10,
        mediaType: "image",
        mediaUrl: input.url,
      },
    },
  } as unknown as GameplayRuntimeSnapshot;
}

const beatState = (outcome: Outcome) => ({
  lastOutcomeJson: JSON.stringify({
    itemIndex: 1,
    teamId: "team-a",
    outcome,
    correctAnswer: "أنفيلد",
    resolvedAt: iso(0),
  }),
  beatJson: JSON.stringify({
    until: iso(BEAT_MS),
    itemIndex: 1,
    teamId: "team-a",
    prompt: OLD,
    mediaType: "image",
    mediaUrl: OLD_URL,
    altText: "ملعب",
  }),
  itemVisibleFrom: iso(BEAT_MS),
  holderSetupJson: JSON.stringify({
    teams: [
      { teamId: "team-a", holderParticipantId: "p-a" },
      { teamId: "team-b", holderParticipantId: "p-b" },
    ],
  }),
});

const before = (actions: string[] = []) =>
  runtimeOn(1, { prompt: OLD, url: OLD_URL, actions, upcoming: [NEW_URL] });
/** What the server sends the instant it takes the answer or the skip. */
const inBeat = (outcome: Outcome, actions: string[] = []) =>
  runtimeOn(2, {
    prompt: NEW,
    url: NEW_URL,
    actions,
    modeState: beatState(outcome),
    ...(outcome === "correct" ? { team: "team-b", holder: "p-b" } : {}),
  });

const session = (over: Record<string, unknown> = {}) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      status: "active",
      serverTimestamp: iso(0),
      teams: [
        ["team-a", "أسود الشمال", 18_000],
        ["team-b", "صقور الرياض", 30_000],
      ].map(([id, name, remainingMs]) => ({
        id,
        name,
        active: true,
        clock: {
          remainingMs,
          allocatedMs: 45_000,
          consumedMs: 0,
          running: false,
          startedAt: null,
        },
      })),
      participants: [
        { id: "p-a", displayName: "سارة", teamId: "team-a", role: "player" },
        { id: "p-b", displayName: "خالد", teamId: "team-b", role: "player" },
      ],
      availableActions: [],
    },
    snapshotReceivedAtMs: T0,
    connection: "connected",
    gameplayCommand: vi.fn(),
    resync: vi.fn(),
    ...over,
  }) as never;

const tv = (runtime: GameplayRuntimeSnapshot, value = session()) => (
  <LiveSessionContext.Provider value={value}>
    <BombGameplayPanel runtime={runtime} />
  </LiveSessionContext.Provider>
);
const phone = (
  runtime: GameplayRuntimeSnapshot,
  participantId: string,
  value = session(),
) => (
  <LiveSessionContext.Provider value={value}>
    <MobileGameplayShell participantId={participantId}>
      <BombGameplayPanel runtime={runtime} />
    </MobileGameplayShell>
  </LiveSessionContext.Provider>
);

/** Addresses whose picture is decoded; the rest never arrive. */
let decoded: Set<string>;
let asked: string[];
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  decoded = new Set([OLD_URL, NEW_URL]);
  asked = [];
  voice.calls = [];
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value(this: HTMLImageElement) {
      asked.push(this.src);
      return decoded.has(this.src)
        ? Promise.resolve()
        : new Promise<void>(() => {});
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  delete (HTMLImageElement.prototype as { decode?: unknown }).decode;
});

const shownPicture = () =>
  screen.getByTestId("play-field").querySelector("img[data-bomb-picture]");
const pass = async (ms: number) =>
  act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

describe("a picture asked in black and white", () => {
  const grey = (runtime: GameplayRuntimeSnapshot) => {
    Object.assign(runtime.activeRound!.modeState, { pictureGrey: true });
    return runtime;
  };

  it("is grey on the big screen until the answer is out", async () => {
    const view = render(tv(grey(before())));
    await pass(0);
    expect(shownPicture()).toHaveClass("grayscale");
    // The next question is grey too; the closed one is not.
    view.rerender(tv(grey(inBeat("correct"))));
    await pass(1);
    expect(shownPicture()).toHaveAttribute("src", OLD_URL);
    expect(shownPicture()).not.toHaveClass("grayscale");
  });

  it("is grey on the holder's phone, with the blurred copy behind it", async () => {
    render(phone(grey(before(ACTIONS)), "p-a"));
    await pass(0);
    expect(screen.getByTestId("question-picture")).toHaveClass("grayscale");
  });

  it("leaves every other picture in its colours", async () => {
    render(phone(before(ACTIONS), "p-a"));
    await pass(0);
    expect(screen.getByTestId("question-picture")).not.toHaveClass("grayscale");
  });
});

describe.each<[Outcome]>([["correct"], ["skipped"]])(
  "the big screen after a %s question",
  (outcome) => {
    it("keeps the old picture and text with the answer in the box, then changes all of it at once", async () => {
      const view = render(tv(before()));
      await pass(0);
      expect(screen.getByTestId("bomb-answer-box")).toBeEmptyDOMElement();

      view.rerender(tv(inBeat(outcome)));
      await pass(BEAT_MS - 1);
      expect(screen.getByTestId("play-title")).toHaveTextContent(OLD);
      expect(shownPicture()).toHaveAttribute("src", OLD_URL);
      expect(screen.getByTestId("play-scope")).toHaveTextContent("نطاق 1");
      const box = screen.getByTestId("bomb-answer-box");
      expect(box).toHaveTextContent("أنفيلد");
      expect(box).toHaveAttribute(
        "data-answer",
        outcome === "correct" ? "right" : "skipped",
      );
      expect(document.body.textContent).not.toContain(NEW);

      await pass(1);
      expect(screen.getByTestId("play-title")).toHaveTextContent(NEW);
      expect(shownPicture()).toHaveAttribute("src", NEW_URL);
      expect(screen.getByTestId("play-scope")).toHaveTextContent("نطاق 2");
      expect(screen.getByTestId("bomb-answer-box")).toBeEmptyDOMElement();
      expect(document.body.textContent).not.toContain("أنفيلد");
      expect(document.body.textContent).not.toContain(OLD);
      expect(screen.queryByTestId("bomb-flight")).toBeNull();
    });
  },
);

describe("the big screen in the beat", () => {
  it("flies the bomb only after a right answer, behind the picture", () => {
    const view = render(tv(inBeat("correct")));
    expect(screen.getByTestId("bomb-flight")).toHaveClass("-z-[1]");
    view.unmount();
    render(tv(inBeat("skipped")));
    expect(screen.queryByTestId("bomb-flight")).toBeNull();
  });

  it("joins the beat after a reload, on the old question", () => {
    vi.setSystemTime(T0 + 300);
    render(
      tv(
        inBeat("correct"),
        session({ snapshotReceivedAtMs: T0 + 300 }),
      ),
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(OLD);
    expect(shownPicture()).toHaveAttribute("src", OLD_URL);
  });

  it("lands on the new question when it loads after the beat", () => {
    vi.setSystemTime(T0 + 5_000);
    render(tv(inBeat("correct")));
    expect(screen.getByTestId("play-title")).toHaveTextContent(NEW);
  });

  it("asks for the next pictures before they are due", async () => {
    render(tv(before()));
    await pass(0);
    expect(asked).toContain(NEW_URL);
  });

  it("shows the very picture it decoded, never a second request for it", async () => {
    const width = vi
      .spyOn(HTMLImageElement.prototype, "naturalWidth", "get")
      .mockReturnValue(800);
    const made: HTMLImageElement[] = [];
    const RealImage = window.Image;
    vi.stubGlobal(
      "Image",
      function () {
        const image = new RealImage();
        made.push(image);
        return image;
      },
    );
    try {
      const view = render(tv(before()));
      await pass(0);
      view.rerender(tv(inBeat("correct")));
      await pass(BEAT_MS);
      expect(shownPicture()).toBe(made.find((image) => image.src === NEW_URL));
      expect(shownPicture()).toHaveAttribute("alt", "صورة");
      expect(screen.getByTestId("play-field").querySelectorAll("img")).toHaveLength(1);
    } finally {
      width.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("waits a moment for a picture that is late, then goes on without it", async () => {
    decoded.delete(NEW_URL);
    const view = render(tv(before()));
    view.rerender(tv(inBeat("correct")));
    await pass(BEAT_MS + BOMB_PICTURE_GRACE_MS - 1);
    expect(screen.getByTestId("play-title")).toHaveTextContent(OLD);
    await pass(1);
    expect(screen.getByTestId("play-title")).toHaveTextContent(NEW);
    expect(shownPicture()).toHaveAttribute("src", NEW_URL);
    expect(document.body.textContent).not.toContain("نحمّل الصورة");
  });

  it("changes question at once with a server that has no beat", () => {
    const view = render(tv(before()));
    view.rerender(tv(runtimeOn(2, { prompt: NEW, url: NEW_URL })));
    expect(screen.getByTestId("play-title")).toHaveTextContent(NEW);
  });

  it("holds the last question's answer until the server ends it, without a flight", async () => {
    const state = beatState("correct");
    render(
      tv(
        runtimeOn(1, {
          prompt: OLD,
          url: OLD_URL,
          phase: "last-beat",
          currentItem: null,
          modeState: { ...state, itemVisibleFrom: null },
        }),
      ),
    );
    await pass(BEAT_MS + 2_000);
    expect(screen.getByTestId("play-title")).toHaveTextContent(OLD);
    expect(screen.getByTestId("bomb-answer-box")).toHaveTextContent("أنفيلد");
    expect(screen.queryByTestId("bomb-flight")).toBeNull();
  });
});

describe("a picture asked with something taken off it", () => {
  const WHOLE_URL = "https://media.test/whole.webp";
  /** The server tells the whole one with the answer. */
  const whole = (runtime: GameplayRuntimeSnapshot, over = {}) => {
    const state = runtime.modeState as Record<string, unknown>;
    state.lastOutcomeJson = JSON.stringify({
      ...JSON.parse(String(state.lastOutcomeJson)),
      revealUrl: WHOLE_URL,
      ...over,
    });
    return runtime;
  };
  let width: { mockRestore: () => void };
  beforeEach(() => {
    decoded.add(WHOLE_URL);
    width = vi
      .spyOn(HTMLImageElement.prototype, "naturalWidth", "get")
      .mockReturnValue(800);
  });
  afterEach(() => width.mockRestore());

  it.each<[Outcome]>([["correct"], ["skipped"]])(
    "is whole on the big screen after a %s question, then the next one is as asked",
    async (outcome) => {
      const view = render(tv(before()));
      await pass(0);
      expect(asked).not.toContain(WHOLE_URL);
      view.rerender(tv(whole(inBeat(outcome))));
      // Until it is here the asked one stays: never an empty place.
      expect(shownPicture()).toHaveAttribute("src", OLD_URL);
      await pass(1);
      expect(shownPicture()).toHaveAttribute("src", WHOLE_URL);
      expect(screen.getByTestId("play-title")).toHaveTextContent(OLD);
      await pass(BEAT_MS);
      expect(shownPicture()).toHaveAttribute("src", NEW_URL);
    },
  );

  it("keeps the asked one when the whole one is late", async () => {
    decoded.delete(WHOLE_URL);
    const view = render(tv(before()));
    await pass(0);
    view.rerender(tv(whole(inBeat("correct"))));
    await pass(BEAT_MS - 1);
    expect(shownPicture()).toHaveAttribute("src", OLD_URL);
    // And it holds nobody: the next question is on time.
    await pass(1);
    expect(shownPicture()).toHaveAttribute("src", NEW_URL);
  });

  it("is whole under the boom", async () => {
    const boom = whole(
      runtimeOn(1, {
        prompt: OLD,
        url: OLD_URL,
        phase: "boom",
        modeState: { lastOutcomeJson: beatState("correct").lastOutcomeJson },
      }),
      { outcome: "timeout", boom: true },
    );
    render(tv(boom));
    await pass(1);
    expect(shownPicture()).toHaveAttribute("src", WHOLE_URL);
  });

  it("is whole on the phone that held it, and loaded by no other", async () => {
    const view = render(phone(before(ACTIONS), "p-a"));
    await pass(0);
    view.rerender(phone(whole(inBeat("correct")), "p-a"));
    await pass(1);
    expect(screen.getByTestId("bomb-phone-image")).toHaveAttribute(
      "src",
      WHOLE_URL,
    );
    view.unmount();

    // The same phone, opened again inside the beat.
    const again = render(phone(whole(inBeat("correct")), "p-a"));
    await pass(1);
    expect(screen.getByTestId("bomb-phone-image")).toHaveAttribute(
      "src",
      WHOLE_URL,
    );
    again.unmount();

    asked = [];
    render(phone(whole(inBeat("correct")), "p-b"));
    await pass(1);
    expect(asked).not.toContain(WHOLE_URL);
  });
});

describe("the phones in the beat", () => {
  it("shows the skipping holder the answer, takes nothing, then opens the new question", async () => {
    const gameplayCommand = vi.fn();
    const value = session({ gameplayCommand });
    const view = render(phone(before(ACTIONS), "p-a", value));
    const field = screen.getByTestId("bomb-phone-answer");
    view.rerender(phone(inBeat("skipped", ACTIONS), "p-a", value));

    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(OLD);
    expect(screen.getByTestId("bomb-phone-image")).toHaveAttribute(
      "src",
      OLD_URL,
    );
    // The same field, never closed: closing it would drop the keyboard.
    expect(screen.getByTestId("bomb-phone-answer")).toBe(field);
    expect(field).toHaveValue("أنفيلد");
    expect(field).toBeEnabled();
    fireEvent.change(field, { target: { value: "شي ثاني" } });
    fireEvent.submit(screen.getByTestId("bomb-phone-controls"));
    fireEvent.click(screen.getByTestId("bomb-phone-skip"));
    expect(gameplayCommand).not.toHaveBeenCalled();
    expect(screen.getByTestId("bomb-phone-skip")).toBeDisabled();

    await pass(BEAT_MS);
    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(NEW);
    expect(screen.getByTestId("bomb-phone-image")).toHaveAttribute(
      "src",
      NEW_URL,
    );
    expect(screen.getByTestId("bomb-phone-answer")).toBe(field);
    expect(field).toHaveValue("");
  });

  it("keeps the answering holder on the old question, then hands over", async () => {
    const view = render(phone(before(ACTIONS), "p-a"));
    view.rerender(phone(inBeat("correct"), "p-a"));
    expect(screen.getByTestId("bomb-phone-answer")).toHaveValue("أنفيلد");
    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(OLD);
    await pass(BEAT_MS);
    expect(screen.queryByTestId("bomb-phone")).toBeNull();
    expect(screen.getByTestId("bomb-phone-wait")).toBeInTheDocument();
  });

  it("gives the receiver the question only when the beat ends", async () => {
    const view = render(phone(before(), "p-b"));
    view.rerender(phone(inBeat("correct", ACTIONS), "p-b"));
    expect(screen.queryByTestId("bomb-phone")).toBeNull();
    expect(document.body.textContent).not.toContain(NEW);
    expect(document.body.textContent).not.toContain("أنفيلد");
    await pass(BEAT_MS);
    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(NEW);
    expect(screen.getByTestId("bomb-phone-answer")).toBeEnabled();
  });

  it("holds the mic through the beat and moves it to the new question once", async () => {
    const view = render(phone(before(ACTIONS), "p-a"));
    const oldKey = voice.calls.at(-1)!.lifecycleKey;
    view.rerender(phone(inBeat("skipped", ACTIONS), "p-a"));
    // Still on, still the old question's, and nothing heard counts.
    expect(voice.calls.at(-1)).toEqual({
      enabled: true,
      holding: true,
      lifecycleKey: oldKey,
    });
    await pass(BEAT_MS);
    expect(voice.calls.at(-1)).toMatchObject({ enabled: true, holding: false });
    const keys = voice.calls.map((call) => call.lifecycleKey);
    expect(keys.filter((key, i) => i > 0 && key !== keys[i - 1])).toHaveLength(
      1,
    );
  });
});

describe("the skip lock on a new question", () => {
  const LOCK_MS = 500;
  const locked = (actions = ACTIONS) => {
    const runtime = inBeat("skipped", actions);
    return {
      ...runtime,
      modeState: { ...runtime.modeState, skipOpensAt: iso(BEAT_MS + LOCK_MS) },
    } as GameplayRuntimeSnapshot;
  };

  it("keeps the button off for half a second, and the answer open", async () => {
    const gameplayCommand = vi.fn();
    const value = session({ gameplayCommand });
    const view = render(phone(before(ACTIONS), "p-a", value));
    view.rerender(phone(locked(), "p-a", value));
    await pass(BEAT_MS);
    const skip = screen.getByTestId("bomb-phone-skip");
    expect(screen.getByTestId("bomb-phone-prompt")).toHaveTextContent(NEW);
    expect(skip).toBeDisabled();
    expect(screen.getByTestId("bomb-phone-answer")).toBeEnabled();
    fireEvent.click(skip);
    expect(gameplayCommand).not.toHaveBeenCalled();

    await pass(LOCK_MS - 1);
    expect(skip).toBeDisabled();
    await pass(1);
    expect(skip).toBeEnabled();
    fireEvent.click(skip);
    expect(gameplayCommand).toHaveBeenCalledTimes(1);
  });

  it("is open at once with a server that has no lock", async () => {
    render(phone(before(ACTIONS), "p-a"));
    expect(screen.getByTestId("bomb-phone-skip")).toBeEnabled();
  });
});

describe("what the room's sounds are told", () => {
  it.each([
    ["correct", true],
    ["skipped", false],
  ] as const)("%s: from the frame its answer shows, until the beat ends", (outcome, right) => {
    const view = render(tv(before()));
    expect(sounds.closed.at(-1)).toBeUndefined();
    view.rerender(tv(inBeat(outcome)));
    expect(screen.getByTestId("answer-chip")).toHaveTextContent("أنفيلد");
    expect(sounds.closed.at(-1)).toEqual({ at: iso(0), right });
    act(() => {
      vi.advanceTimersByTime(BEAT_MS + BOMB_PICTURE_GRACE_MS + 50);
    });
    expect(sounds.closed.at(-1)).toBeUndefined();
  });
});

describe("the bomb goes off on a question that had only just appeared", () => {
  const boom = () =>
    runtimeOn(2, {
      prompt: NEW,
      url: NEW_URL,
      phase: "boom",
      modeState: {
        lastOutcomeJson: JSON.stringify({
          itemIndex: 2,
          teamId: "team-a",
          outcome: "timeout",
          boom: true,
          resolvedAt: iso(0),
        }),
        boomUntil: iso(3_000),
      },
    });

  it("the TV draws the boom on it, with no answer in the box", () => {
    const view = render(
      tv(runtimeOn(2, { prompt: NEW, url: NEW_URL })),
    );
    view.rerender(tv(boom()));
    expect(screen.getByTestId("bomb-boom")).toHaveTextContent("بوووم!");
    expect(screen.getByTestId("bomb-answer-box")).toHaveTextContent(/^$/);
    expect(view.container).not.toHaveTextContent("undefined");
  });

  it("the phone draws it too, and names no answer", () => {
    const view = render(phone(boom(), "p-a"));
    expect(screen.getByTestId("bomb-phone-boom")).toHaveTextContent("بوووم!");
    expect(view.container).not.toHaveTextContent(/الجواب|undefined/);
  });
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EraserGameplayPanel } from "@/features/live-game-session/components/eraser-gameplay-panel";
import type { DrawingOp } from "@/features/live-game-session/eraser/eraser-canvas";
import type { RivalState } from "@/features/live-game-session/eraser/eraser-client";
import { SHAPE_DRAWINGS } from "@/features/live-game-session/eraser/eraser-shapes";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { EraserResultRecap } from "@/features/live-game-session/match/components/eraser-result-recap";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { phoneCanAct } from "@/features/live-game-session/match/phone-turn";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * «رسمسح» on every device in the room. The server decides who may know the
 * word; these check that each screen draws only what it was handed, and sends
 * only what its player may do.
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const A = "team-alpha";
const B = "team-beta";
const NOW = "2027-02-01T18:00:00.000Z";
const at = (seconds: number) =>
  new Date(Date.parse(NOW) + seconds * 1000).toISOString();
// A word the tray really has a drawing of.
const WORD = SHAPE_DRAWINGS[0]!.names[0]!;

type State = Record<string, unknown>;
const drawing = (over: State = {}): State => ({
  phase: "drawing",
  form: "player",
  roundIndex: 1,
  roundCount: 4,
  attempt: 0,
  restarted: false,
  teamIdsJson: JSON.stringify([A, B]),
  drawTeamId: A,
  eraseTeamId: B,
  drawerId: "p-1",
  eraserId: "p-3",
  endsAt: at(50),
  roundSeconds: 60,
  lettersJson: "[]",
  guessesJson: "[]",
  totalsJson: "{}",
  resultsJson: "[]",
  ...over,
});
const AS = {
  drawer: {
    id: "p-1",
    state: {
      actorTeamId: A,
      role: "drawer",
      holdsGuard: true,
      word: WORD,
      acceptedJson: JSON.stringify([WORD]),
    },
  },
  guesser: {
    id: "p-2",
    state: { actorTeamId: A, role: "guesser", holdsGuard: false },
  },
  eraser: { id: "p-3", state: { actorTeamId: B, role: "eraser", word: WORD } },
  watcher: {
    id: "p-4",
    state: { actorTeamId: B, role: "watcher", holdsGuard: false },
  },
} as const;
const choosing = (over: State = {}) =>
  drawing({ phase: "choosing", choosingUntil: at(12), endsAt: null, ...over });
const reveal = (over: State = {}, round: State = {}) =>
  drawing({
    phase: "revealed",
    endsAt: at(8),
    revealJson: JSON.stringify({
      roundIndex: 1,
      form: "player",
      drawTeamId: A,
      eraseTeamId: B,
      drawerId: "p-1",
      eraserId: "p-3",
      word: WORD,
      guessedBy: "p-2",
      elapsedMs: 24_000,
      points: { [A]: 3 },
      ...round,
    }),
    ...over,
  });

const runtimeOf = (modeState: State, availableActions: string[] = []) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "eraser", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions,
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    navigator: { teamId: B, participantId: "p-3", isCaptain: false },
    scope: { name: "طيران" },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const RIVAL: RivalState = {
  left: 20,
  guardUsed: false,
  swipe: null,
  guardUntil: null,
  restUntil: null,
};

/** The drawing's own messages: a server that says only what a test tells it. */
function channel() {
  let hear: ((event: string, args: unknown[]) => void) | undefined;
  const sent: [string, ...unknown[]][] = [];
  return {
    sent,
    ops: () => sent.flatMap(([event, op]) => (event === "draw:op" ? [op] : [])),
    say: (event: string, ...args: unknown[]) => act(() => hear?.(event, args)),
    join: (rival: Partial<RivalState> = {}, ops: DrawingOp[] = []) =>
      act(() =>
        hear?.("draw:replay", [
          {
            room: "runtime-1:1:0:x",
            after: 0,
            ops,
            state: { ...RIVAL, ...rival },
          },
        ]),
      ),
    drawing: {
      send: (event: string, ...args: unknown[]) => {
        sent.push([event, ...args]);
        return true;
      },
      listen: (listener: typeof hear) => {
        hear = listener;
        return () => {
          hear = undefined;
        };
      },
    },
  };
}

const context = (
  gameplayCommand: ReturnType<typeof vi.fn>,
  live: ReturnType<typeof channel>,
) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: NOW,
      teams: [
        { id: A, name: "الأزرق", active: true },
        { id: B, name: "الأحمر", active: true },
      ],
      participants: [
        { id: "p-1", displayName: "خالد", teamId: A, role: "player" },
        { id: "p-2", displayName: "سارة", teamId: A, role: "player" },
        { id: "p-3", displayName: "نورة", teamId: B, role: "player" },
        { id: "p-4", displayName: "فهد", teamId: B, role: "player" },
      ],
      availableActions: [],
    },
    connection: "connected",
    connectionEpoch: 1,
    drawing: live.drawing,
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const show = (
  who: keyof typeof AS | "tv",
  modeState: State,
  actions: string[] = [],
) => {
  const send = vi.fn();
  const live = channel();
  const value = context(send, live);
  const tree = (state: State) => {
    const own = who === "tv" ? state : { ...AS[who].state, ...state };
    const panel = (
      <EraserGameplayPanel
        runtime={runtimeOf(own, actions)}
        actor={who === "tv" ? "shared-screen" : "participant"}
      />
    );
    return (
      <LiveSessionContext.Provider value={value}>
        {who === "tv" ? (
          panel
        ) : (
          <MobileGameplayShell participantId={AS[who].id}>
            {panel}
          </MobileGameplayShell>
        )}
      </LiveSessionContext.Provider>
    );
  };
  const view = render(tree(modeState));
  return { send, live, show: (state: State) => view.rerender(tree(state)) };
};
const commands = (send: ReturnType<typeof vi.fn>) =>
  send.mock.calls.map(
    ([, body]) => body as { commandType: string; payload: object },
  );

/** The page is 256 wide in tests, so a pixel is a cell. */
const finger = (
  type: "pointerdown" | "pointermove" | "pointerup",
  x: number,
  y: number,
) => {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
  Object.defineProperty(event, "pointerId", { value: 1 });
  fireEvent(screen.getByTestId("eraser-board"), event);
};

beforeEach(() => {
  vi.useFakeTimers({
    now: Date.parse(NOW),
    toFake: [
      "Date",
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "performance",
      "requestAnimationFrame",
      "cancelAnimationFrame",
    ],
  });
  vi.spyOn(
    HTMLCanvasElement.prototype,
    "getBoundingClientRect",
  ).mockReturnValue({
    left: 0,
    top: 0,
    width: 256,
    height: 256,
    right: 256,
    bottom: 256,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("who can read the word", () => {
  it.each(["guesser", "watcher", "tv"] as const)(
    "is nowhere on the %s's screen while it is drawn",
    (who) => {
      const { live } = show(who, drawing());
      live.join();
      expect(document.body.innerHTML).not.toContain(WORD);
    },
  );
  it.each(["drawer", "eraser"] as const)("is the %s's title", (who) => {
    show(who, drawing());
    expect(screen.getByRole("heading", { name: WORD })).toBeInTheDocument();
  });
  it("never offers the drawer a shape of the answer to trace", () => {
    show("drawer", drawing());
    fireEvent.click(screen.getByRole("button", { name: "أشكال" }));
    const names = within(screen.getByTestId("eraser-tray"))
      .getAllByRole("button")
      .map((one) => one.getAttribute("aria-label"));
    expect(names.length).toBeGreaterThan(50);
    expect(names).not.toContain(WORD);
  });
  it("is told to everybody at the reveal", () => {
    show("watcher", reveal());
    expect(screen.getByRole("heading", { name: WORD })).toBeInTheDocument();
    expect(screen.getByTestId("eraser-phone-points")).toHaveTextContent(
      "بدون نقاط",
    );
  });
});

describe("the shared question frame", () => {
  it.each([
    ["choose", "drawer", choosing({ offerJson: '["بيت","شجرة"]' })],
    ["wait", "eraser", choosing()],
    ["draw", "drawer", drawing()],
    ["guess", "guesser", drawing()],
    ["erase", "eraser", drawing()],
    ["watch", "watcher", drawing()],
    ["reveal", "watcher", reveal()],
  ] as const)(
    "holds «%s», with one heading and no line icon",
    (_, who, state) => {
      show(who, state);
      const frame = document.querySelector("[data-question-frame]")!;
      expect(frame).not.toBeNull();
      expect(
        within(frame as HTMLElement).getAllByRole("heading", { level: 1 }),
      ).toHaveLength(1);
      expect(frame.querySelector("svg.lucide")).toBeNull();
    },
  );
  it("keeps the timer off the page a finger works on", () => {
    show("drawer", drawing());
    const timer = screen.getByRole("timer");
    expect(timer.closest('[data-testid="question-sheet"]')).toBeNull();
  });
  it("says under «صدّ!» what it does, until it is spent", () => {
    const { live } = show("drawer", drawing());
    live.join();
    const guard = screen.getByRole("button", { name: "صدّ!" });
    expect(guard).toHaveAccessibleDescription("يرجّع اللي انمسح، مرة وحدة");
    live.say("draw:state", { ...RIVAL, guardUsed: true });
    expect(screen.getByTestId("eraser-guard")).toHaveTextContent(/^راحت$/);
  });
  it("keeps the keyboard up when «خمّنوا» is pressed", () => {
    show("guesser", drawing());
    fireEvent.change(screen.getByTestId("eraser-guess"), {
      target: { value: "قطة" },
    });
    expect(fireEvent.mouseDown(screen.getByTestId("eraser-guess-send"))).toBe(
      false,
    );
  });
});

describe("the drawer", () => {
  it("chooses one of two words, once", () => {
    const { send } = show(
      "drawer",
      choosing({ word: undefined, offerJson: JSON.stringify(["بيت", "شجرة"]) }),
    );
    fireEvent.click(screen.getByRole("button", { name: "شجرة" }));
    fireEvent.click(screen.getByRole("button", { name: "بيت" }));
    expect(commands(send)).toEqual([
      {
        roundId: "round-1",
        commandType: "pick-eraser-word",
        payload: { roundIndex: 1, index: 1 },
      },
    ]);
  });

  it("sends a line while the finger is still moving", () => {
    const { live } = show("drawer", drawing());
    live.join();
    finger("pointerdown", 20, 20);
    finger("pointermove", 60, 20);
    act(() => void vi.advanceTimersByTime(50));
    expect(live.ops().length).toBeGreaterThan(0);
    expect((live.ops()[0] as DrawingOp)[0]).toBe("p");
    finger("pointerup", 60, 20);
  });

  it("ends a line where the finger left, so a shape closes", () => {
    const { live } = show("drawer", drawing());
    live.join();
    finger("pointerdown", 20, 20);
    finger("pointermove", 120, 60);
    finger("pointerup", 120, 60);
    const last = live.ops().at(-1) as [
      string,
      number,
      number,
      number,
      number[],
    ];
    expect(last[4].slice(-2)).toEqual([120, 60]);
  });

  it("can press «صدّ!» only while the server's window is open, and once a tap", () => {
    const { live } = show("drawer", drawing());
    live.join();
    const guard = () => screen.getByTestId("eraser-guard");
    expect(guard()).toBeDisabled();
    // Ten seconds into the round, a swipe that can be stopped until 12.
    live.say("draw:state", {
      ...RIVAL,
      left: 17,
      swipe: 0,
      guardUntil: 12_000,
    });
    expect(guard()).toBeEnabled();
    fireEvent.pointerDown(guard());
    fireEvent.click(guard());
    expect(live.ops()).toEqual([["b", 0]]);
    live.say("draw:state", { ...RIVAL, guardUsed: true });
    expect(guard()).toBeDisabled();
  });
});

describe("the rival's eraser", () => {
  it("says where the finger went, and lifts it", () => {
    const { live } = show("eraser", drawing());
    live.join();
    finger("pointerdown", 4, 4);
    finger("pointermove", 20, 4);
    act(() => void vi.advanceTimersByTime(80));
    finger("pointerup", 20, 4);
    expect(live.ops()).toEqual([["e", 0, [0, 1, 2]]]);
    expect(live.sent).toContainEqual(["draw:lift", 0]);
  });
  it("sends nothing while it rests, or once it is spent", () => {
    const { live } = show("eraser", drawing());
    live.join({ left: 12, swipe: 0, restUntil: 13_000 });
    finger("pointerdown", 4, 4);
    finger("pointerup", 4, 4);
    expect(screen.getByText("الممحاة ترتاح 3")).toBeInTheDocument();
    live.say("draw:state", { ...RIVAL, left: 0 });
    finger("pointerdown", 4, 4);
    finger("pointerup", 4, 4);
    expect(live.ops()).toEqual([]);
    expect(screen.getByText("خلصت الممحاة")).toBeInTheDocument();
  });
  it("counts what is left from the server's number", () => {
    const { live } = show("eraser", drawing());
    live.join({ left: 7 });
    expect(screen.getByTestId("eraser-budget")).toHaveTextContent("7");
  });
});

describe("the guesser", () => {
  it("sends a guess and clears the field for the next one", () => {
    const { send } = show("guesser", drawing());
    const field = screen.getByTestId("eraser-guess");
    fireEvent.change(field, { target: { value: " قطة " } });
    fireEvent.submit(field.closest("form")!);
    expect(commands(send)).toEqual([
      {
        roundId: "round-1",
        commandType: "guess-eraser-word",
        payload: { roundIndex: 1, text: "قطة" },
      },
    ]);
    expect(field).toHaveValue("");
    fireEvent.submit(field.closest("form")!);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("is told its own wrong guess, never a team mate's as its own", () => {
    show(
      "guesser",
      drawing({
        guessesJson: JSON.stringify([
          { by: "p-2", text: "سمكة" },
          { by: "p-9", text: "حوت" },
        ]),
      }),
    );
    expect(screen.getByText("«سمكة» مو هي")).toBeInTheDocument();
  });
  it("holds «صدّ!» only when it plays alone", () => {
    const { show: next } = show("guesser", drawing());
    expect(screen.queryByTestId("eraser-guard")).toBeNull();
    next(drawing({ form: "character", drawerId: null, holdsGuard: true }));
    expect(screen.getByTestId("eraser-guard")).toBeInTheDocument();
  });
  it("cannot draw or erase", () => {
    const { live } = show("guesser", drawing());
    live.join();
    finger("pointerdown", 4, 4);
    finger("pointermove", 90, 90);
    finger("pointerup", 90, 90);
    act(() => void vi.advanceTimersByTime(100));
    expect(live.ops()).toEqual([]);
  });
});

describe("the room's screen", () => {
  it("shows the clock, the guesses and what the eraser has left", () => {
    const { live } = show(
      "tv",
      drawing({ guessesJson: JSON.stringify([{ by: "p-2", text: "سمكة" }]) }),
    );
    live.join({ left: 13 });
    expect(screen.getByText("الحين بـ3 نقاط")).toBeInTheDocument();
    expect(screen.getByTestId("eraser-tv-guesses")).toHaveTextContent("سمكة");
    expect(screen.getByTestId("eraser-tv-guard")).toHaveTextContent(
      "معهم صدّة",
    );
    live.say("draw:state", { ...RIVAL, guardUsed: true });
    expect(screen.getByTestId("eraser-tv-guard")).toHaveTextContent(
      "استخدموا الصدّة",
    );
  });
  it("shows only the letters it was sent", () => {
    show(
      "tv",
      drawing({
        endsAt: at(4),
        lettersJson: JSON.stringify(["ق", null, null]),
      }),
    );
    expect(screen.getByTestId("eraser-letters")).toHaveTextContent(/^ق$/);
  });
  it.each([
    [36, "الحين بـ3 نقاط"],
    [16, "الحين بنقطتين"],
    [14, "الحين بنقطة"],
  ])(
    "says what a guess pays with %s s left, as the server does",
    (left, says) => {
      show("tv", drawing({ endsAt: at(left) }));
      expect(screen.getByText(says)).toBeInTheDocument();
    },
  );
  it("says a restarted round plainly", () => {
    show("tv", choosing({ restarted: true, attempt: 1 }));
    expect(
      screen.getByRole("heading", { name: "نعيد الجولة" }),
    ).toBeInTheDocument();
  });
  it("says why an interrupted round paid nothing", () => {
    show(
      "tv",
      reveal(
        {},
        {
          word: null,
          guessedBy: null,
          elapsedMs: null,
          points: {},
          noPoints: "interrupted",
        },
      ),
    );
    expect(
      screen.getByText("انقطع الاتصال، والجولة بدون نقاط"),
    ).toBeInTheDocument();
  });
});

describe("the round's end", () => {
  it("moves on only from the device that may", () => {
    const { send } = show(
      "eraser",
      reveal({ role: undefined, word: undefined }),
      ["mode:advance-eraser"],
    );
    fireEvent.click(screen.getByTestId("eraser-phone-next"));
    expect(commands(send)[0]!.commandType).toBe("advance-eraser");
  });
  it("tells the others who does", () => {
    show("guesser", reveal({ role: undefined }));
    expect(screen.queryByTestId("eraser-phone-next")).toBeNull();
    expect(screen.getByText(/نورة/)).toBeInTheDocument();
  });
});

describe("the challenge's result", () => {
  it("ends on the words, each team's points and the winner", () => {
    render(
      <EraserResultRecap
        sound={false}
        snapshot={
          {
            teams: [
              { id: A, name: "الأزرق" },
              { id: B, name: "الأحمر" },
            ],
          } as never
        }
        result={
          {
            id: "result-1",
            winnerTeamId: A,
            tie: false,
            details: {
              mechanicTotals: { [A]: 3, [B]: 1 },
              rounds: [
                { word: "بيت", points: { [A]: 3 } },
                { word: null, points: {}, noPoints: "interrupted" },
              ],
            },
          } as never
        }
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "كفو يا الأزرق",
    );
    expect(screen.getByTestId("eraser-result-word-0")).toHaveTextContent(
      "بيت+30",
    );
    expect(screen.getByTestId("eraser-result-word-1")).toHaveTextContent(
      "ما اكتملت00",
    );
  });
});

describe("whose turn a phone says it is", () => {
  // The server hands every player's phone the commands of the phase.
  const can = (state: State) =>
    phoneCanAct(runtimeOf(state, ["mode:guess-eraser-word"]));
  it("is everybody with something to do, and nobody else", () => {
    expect(can(drawing(AS.drawer.state))).toBe(true);
    expect(can(drawing(AS.eraser.state))).toBe(true);
    expect(can(drawing(AS.guesser.state))).toBe(true);
    expect(can(drawing(AS.watcher.state))).toBe(false);
    expect(can(choosing(AS.guesser.state))).toBe(false);
    expect(
      can(choosing({ ...AS.drawer.state, offerJson: '["بيت","شجرة"]' })),
    ).toBe(true);
  });
});

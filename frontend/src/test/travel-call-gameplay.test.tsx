import { readFileSync } from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TravelCallGameplayPanel } from "@/features/live-game-session/components/travel-call-gameplay-panel";
import { forgetTravelCallMaps } from "@/features/live-game-session/components/travel-call-map";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { TravelCallResultRecap } from "@/features/live-game-session/match/components/travel-call-result-recap";
import { phoneCanAct } from "@/features/live-game-session/match/phone-turn";
import { readTravelCallView } from "@/features/live-game-session/match/travel-call.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * «رسالة من المسافر», in the form where رائد sends the messages: the map
 * holder's phone, a teammate's, and the room's screen. The server decides what
 * each may know; these check that each screen draws what it was handed.
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const A = "team-alpha";
const B = "team-beta";
const NOW = "2026-12-22T18:00:00.000Z";
const at = (seconds: number) =>
  new Date(Date.parse(NOW) + seconds * 1000).toISOString();
const CLUES = [
  "أنا في مدينة ميناء طلعت منها أشهر فرقة",
  "قدامي كراسي حمراء والجمهور يغني",
  "ملعب صلاح",
];
const PARIS = { lat: 48.8566, lng: 2.3522 };

const playing = (over: Record<string, unknown> = {}) => {
  const clueIndex = Number(over.clueIndex ?? 0);
  return {
    phase: "playing",
    form: "character",
    roundIndex: 1,
    roundCount: 3,
    mapKey: "western-europe",
    teamIdsJson: JSON.stringify([A, B]),
    visibleFrom: null,
    // Three seconds into the message that is up.
    endsAt: at(36 - clueIndex * 12 - 3),
    clueIndex,
    clueCount: 3,
    cluesJson: JSON.stringify(CLUES.slice(0, clueIndex + 1)),
    rolesJson: JSON.stringify({
      [A]: { travellerId: null, holderId: "p-1" },
      [B]: { travellerId: null, holderId: "p-3" },
    }),
    teamStatusJson: JSON.stringify({
      [A]: { locked: false },
      [B]: { locked: false },
    }),
    totalsJson: JSON.stringify({ [A]: 0, [B]: 0 }),
    resultsJson: "[]",
    ...over,
  };
};
const holder = (over: Record<string, unknown> = {}) =>
  playing({ actorTeamId: A, isMapHolder: true, ownPinJson: "null", ...over });

const round = (over: { a?: object; b?: object } = {}) => ({
  roundIndex: 1,
  form: "character",
  contentItemId: "item-2",
  placeName: "ملعب أنفيلد",
  country: "إنجلترا",
  mapKey: "western-europe",
  lat: 53.4308,
  lng: -2.9608,
  teams: [
    {
      teamId: A,
      travellerId: null,
      holderId: "p-1",
      pin: { lat: 53.15, lng: -1.95 },
      // The server measures in fractions; nobody should read them.
      km: 74.0858,
      basePoints: 3,
      penalty: 0,
      points: 3,
      lockedAtClue: 0,
      messages: [],
      lastBlocked: null,
      ...over.a,
    },
    {
      teamId: B,
      travellerId: null,
      holderId: "p-3",
      pin: null,
      km: null,
      basePoints: 0,
      penalty: 0,
      points: 0,
      lockedAtClue: null,
      messages: [],
      lastBlocked: null,
      ...over.b,
    },
  ],
  resolvedAt: NOW,
  media: { type: "image", url: "https://cdn.test/anfield.webp", altText: "" },
});
const revealed = (over: Record<string, unknown> = {}) =>
  playing({
    phase: "revealed",
    endsAt: null,
    clueIndex: 2,
    revealJson: JSON.stringify(round()),
    totalsJson: JSON.stringify({ [A]: 3, [B]: 0 }),
    ...over,
  });

const PLAY = ["mode:place-travel-call-pin", "mode:lock-travel-call-pin"];
const NEXT = ["mode:advance-travel-call"];
const runtimeOf = (
  modeState: Record<string, unknown>,
  availableActions: string[] = [],
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "travel-call", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions,
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    navigator: { teamId: B, participantId: "p-3", isCaptain: false },
    scope: { name: "غرب أوروبا" },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (
  gameplayCommand: ReturnType<typeof vi.fn>,
  connection = "connected",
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
      ],
      availableActions: [],
    },
    connection,
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const phone = async (
  modeState: Record<string, unknown>,
  actions: string[] = PLAY,
  participantId = "p-1",
) => {
  const send = vi.fn();
  const tree = (state: Record<string, unknown>, connection?: string) => (
    <LiveSessionContext.Provider value={context(send, connection)}>
      <MobileGameplayShell participantId={participantId}>
        <TravelCallGameplayPanel
          runtime={runtimeOf(state, actions)}
          actor="participant"
        />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
  const view = render(tree(modeState));
  await act(async () => undefined);
  return {
    send,
    show: (state: Record<string, unknown>, connection?: string) =>
      view.rerender(tree(state, connection)),
  };
};
const tv = async (
  modeState: Record<string, unknown>,
  actions: string[] = [],
) => {
  const send = vi.fn();
  render(
    <LiveSessionContext.Provider value={context(send)}>
      <TravelCallGameplayPanel
        runtime={runtimeOf(modeState, actions)}
        actor="shared-screen"
      />
    </LiveSessionContext.Provider>,
  );
  await act(async () => undefined);
  return { send };
};
const commands = (send: ReturnType<typeof vi.fn>) =>
  send.mock.calls.map(
    ([, body]) => body as { commandType: string; payload: object },
  );

beforeEach(() => {
  forgetTravelCallMaps();
  const file = JSON.parse(
    readFileSync(
      path.resolve(
        __dirname,
        "../../public/maps/travel-call/western-europe.json",
      ),
      "utf8",
    ),
  ) as object;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => file })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the map holder's phone", () => {
  it.each([
    [0, "ثبّت المكان الحين بـ3 نقاط"],
    [1, "ثبّت المكان الحين بنقطتين"],
    [2, "ثبّت المكان الحين بنقطة"],
  ])(
    "shows the messages so far and what locking pays, at message %i",
    async (clueIndex, label) => {
      await phone(holder({ clueIndex, ownPinJson: JSON.stringify(PARIS) }));
      expect(
        screen.getByRole("heading", { name: "وين رائد بالضبط؟" }),
      ).toBeInTheDocument();
      const list = screen.getByRole("list", { name: "رسائل رائد" });
      expect(
        within(list)
          .getAllByRole("listitem")
          .map((row) => row.textContent),
      ).toEqual(CLUES.slice(0, clueIndex + 1));
      expect(screen.getByTestId("travel-call-map")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: label })).toBeEnabled();
    },
  );

  it("counts to the next message, and says when there is no other", async () => {
    const { show } = await phone(holder());
    expect(screen.getByText("الرسالة الجاية بعد 9 ثواني")).toBeInTheDocument();
    show(holder({ clueIndex: 2 }));
    expect(screen.getByText("هذي آخر رسالة")).toBeInTheDocument();
  });

  it("cannot lock before there is a pin", async () => {
    await phone(holder());
    expect(screen.getByTestId("travel-call-lock")).toBeDisabled();
  });

  it("sends the moved pin, and locks exactly the place on the screen", async () => {
    const { send } = await phone(holder({ ownPinJson: JSON.stringify(PARIS) }));
    const map = screen.getByTestId("travel-call-map-surface");
    fireEvent.keyDown(map, { key: "ArrowLeft" });
    fireEvent.keyDown(map, { key: "Enter" });
    fireEvent.click(screen.getByTestId("travel-call-lock"));
    fireEvent.click(screen.getByTestId("travel-call-lock"));
    const [placed, locked, ...rest] = commands(send);
    expect(rest).toEqual([]);
    expect(placed!.commandType).toBe("place-travel-call-pin");
    expect(Object.keys(placed!.payload).sort()).toEqual([
      "lat",
      "lng",
      "roundIndex",
    ]);
    expect((placed!.payload as { lng: number }).lng).toBeLessThan(PARIS.lng);
    expect(locked).toMatchObject({
      commandType: "lock-travel-call-pin",
      payload: placed!.payload,
    });
  });

  it("keeps the pin after locking, with no button", async () => {
    await phone(
      holder({
        ownPinJson: JSON.stringify(PARIS),
        teamStatusJson: JSON.stringify({
          [A]: { locked: true },
          [B]: { locked: false },
        }),
      }),
    );
    expect(screen.getByTestId("travel-call-pin-1")).toBeInTheDocument();
    expect(screen.getByText("ثبّتوا المكان")).toBeInTheDocument();
    expect(screen.queryByTestId("travel-call-lock")).toBeNull();
    expect(screen.getByTestId("travel-call-map-surface")).toHaveAttribute(
      "role",
      "img",
    );
  });
});

describe("a pin the server has not got", () => {
  type Delivery = {
    canResend: (latest: unknown) => boolean;
    onOutcome: (outcome: { status: string; code?: string }) => void;
  };
  const movePin = () => {
    const map = screen.getByTestId("travel-call-map-surface");
    fireEvent.keyDown(map, { key: "ArrowLeft" });
    fireEvent.keyDown(map, { key: "Enter" });
  };
  const delivery = (send: ReturnType<typeof vi.fn>, call: number) =>
    send.mock.calls[call]![2] as Delivery;

  it("is sent once the connection is back", async () => {
    const state = holder({ ownPinJson: JSON.stringify(PARIS) });
    const { send, show } = await phone(state);
    show(state, "reconnecting");
    movePin();
    expect(commands(send)).toEqual([]);
    show(state, "connected");
    expect(commands(send)).toHaveLength(1);
    expect(commands(send)[0]!.commandType).toBe("place-travel-call-pin");
    show(state, "connected");
    expect(commands(send)).toHaveLength(1);
  });

  it("is sent again after silence or a stale refusal, never after a real one", async () => {
    vi.useFakeTimers();
    try {
      const { send } = await phone(
        holder({ ownPinJson: JSON.stringify(PARIS) }),
      );
      movePin();
      act(() => delivery(send, 0).onOutcome({ status: "unknown" }));
      act(() => void vi.advanceTimersByTime(1000));
      expect(commands(send)).toHaveLength(2);
      expect(commands(send)[1]).toEqual(commands(send)[0]);
      act(() =>
        delivery(send, 1).onOutcome({
          status: "rejected",
          code: "STALE_RUNTIME_REVISION",
        }),
      );
      act(() => void vi.advanceTimersByTime(1000));
      expect(commands(send)).toHaveLength(3);
      act(() =>
        delivery(send, 2).onOutcome({
          status: "rejected",
          code: "TRAVEL_CALL_ALREADY_LOCKED",
        }),
      );
      act(() => void vi.advanceTimersByTime(5000));
      expect(commands(send)).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("gives way to the server's pin once it has been received", async () => {
    const { send, show } = await phone(
      holder({ ownPinJson: JSON.stringify(PARIS) }),
    );
    movePin();
    const mine = commands(send)[0]!.payload as { lat: number; lng: number };
    act(() =>
      delivery(send, 0).onOutcome({
        status: "accepted",
        runtimeRevision: 4,
      } as never),
    );
    // Away for a while: a teammate held the map and moved the pin.
    const theirs = { lat: 41.9, lng: 12.5 };
    expect(mine.lat).not.toBe(theirs.lat);
    show(holder({ ownPinJson: JSON.stringify(theirs) }));
    fireEvent.click(screen.getByTestId("travel-call-lock"));
    expect(commands(send).pop()!.payload).toEqual({ roundIndex: 1, ...theirs });
  });

  it("does not chase a lock into the reveal or the next round", async () => {
    const { send } = await phone(holder({ ownPinJson: JSON.stringify(PARIS) }));
    fireEvent.click(screen.getByTestId("travel-call-lock"));
    const { canResend } = delivery(send, 0);
    const latest = (state: Record<string, unknown>) => ({
      gameplay: runtimeOf(state),
    });
    expect(canResend(latest(holder()))).toBe(true);
    expect(canResend(latest(revealed()))).toBe(false);
    expect(canResend(latest(holder({ roundIndex: 2 })))).toBe(false);
  });

  it("gives the lock back when the connection drops under the finger", async () => {
    const { send } = await phone(holder({ ownPinJson: JSON.stringify(PARIS) }));
    send.mockImplementationOnce(() => {
      throw new Error("Live session connection is not available");
    });
    fireEvent.click(screen.getByTestId("travel-call-lock"));
    expect(screen.getByTestId("travel-call-lock")).toBeEnabled();
  });
});

describe("a lock the server has not got", () => {
  type Outcome = { status: string; code?: string };
  const STALE = { status: "rejected", code: "STALE_RUNTIME_REVISION" };
  const pinned = (over: Record<string, unknown> = {}) =>
    holder({ ownPinJson: JSON.stringify(PARIS), ...over });
  const button = () => screen.getByTestId("travel-call-lock");
  const answer = (send: ReturnType<typeof vi.fn>, outcome: Outcome) =>
    act(() =>
      (
        send.mock.lastCall![2] as { onOutcome: (outcome: Outcome) => void }
      ).onOutcome(outcome),
    );
  const pass = (ms = 1000) => act(() => void vi.advanceTimersByTime(ms));
  const pressed = async () => {
    const shown = await phone(pinned());
    fireEvent.click(button());
    return shown;
  };
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it.each([STALE, { status: "unknown" }])(
    "is sent again by itself, as the same press, after %o",
    async (outcome) => {
      const { send, show } = await pressed();
      answer(send, outcome);
      // The button stays down, so a second press starts no second chain.
      expect(button()).toBeDisabled();
      fireEvent.click(button());
      expect(commands(send)).toHaveLength(1);
      // A pin the server held from before is not what was pressed.
      show(pinned({ ownPinJson: JSON.stringify({ lat: 41.9, lng: 12.5 }) }));
      pass();
      expect(commands(send)).toHaveLength(2);
      const [first, second] = commands(send) as { commandId?: string }[];
      expect(first!.commandId).toEqual(expect.any(String));
      expect(second).toEqual(first);
      answer(send, { status: "accepted" });
      pass(10_000);
      expect(commands(send)).toHaveLength(2);
    },
  );

  it("reads «already locked» as the lock having landed", async () => {
    const { send } = await pressed();
    answer(send, STALE);
    pass();
    answer(send, { status: "rejected", code: "TRAVEL_CALL_ALREADY_LOCKED" });
    pass(10_000);
    expect(commands(send)).toHaveLength(2);
    expect(button()).toBeDisabled();
  });

  it.each([
    ["the next round", pinned({ roundIndex: 2 })],
    ["the reveal", revealed()],
    ["another holder", pinned({ isMapHolder: false })],
    [
      "the lock itself",
      pinned({ teamStatusJson: JSON.stringify({ [A]: { locked: true } }) }),
    ],
  ])("is not sent again after %s", async (_, state) => {
    const { send, show } = await pressed();
    answer(send, STALE);
    show(state);
    pass(10_000);
    expect(commands(send)).toHaveLength(1);
    const { canResend } = send.mock.calls[0]![2] as {
      canResend: (latest: unknown) => boolean;
    };
    expect(canResend({ gameplay: runtimeOf(state) })).toBe(false);
  });

  it("does not come back when the map does", async () => {
    const { send, show } = await pressed();
    answer(send, STALE);
    show(pinned({ isMapHolder: false }));
    show(pinned());
    expect(button()).toBeEnabled();
    pass(10_000);
    expect(commands(send)).toHaveLength(1);
  });

  it("gives the button back when it gives up, and when it is really refused", async () => {
    const { send } = await pressed();
    for (
      let chain = 0;
      chain < 20 && button().matches(":disabled");
      chain += 1
    ) {
      answer(send, STALE);
      pass();
    }
    const tries = commands(send).length;
    expect(tries).toBeGreaterThan(2);
    expect(tries).toBeLessThan(10);
    expect(button()).toBeEnabled();
    fireEvent.click(button());
    expect(commands(send)).toHaveLength(tries + 1);
    answer(send, { status: "rejected", code: "TRAVEL_CALL_NOT_MAP_HOLDER" });
    expect(button()).toBeEnabled();
    pass(10_000);
    expect(commands(send)).toHaveLength(tries + 1);
  });
});

describe("a teammate's phone", () => {
  it("shows the same map and pin, read-only, and who holds it", async () => {
    await phone(
      playing({
        actorTeamId: A,
        isMapHolder: false,
        ownPinJson: JSON.stringify(PARIS),
      }),
      [],
      "p-2",
    );
    expect(screen.getByTestId("travel-call-pin-1")).toBeInTheDocument();
    expect(screen.getByTestId("travel-call-map-surface")).toHaveAttribute(
      "role",
      "img",
    );
    expect(screen.getByText("الدبوس عند خالد")).toBeInTheDocument();
    expect(screen.queryByTestId("travel-call-lock")).toBeNull();
  });
});

describe("the room's screen", () => {
  it("shows the messages, the clock and who locked, and no pin", async () => {
    await tv(
      playing({
        clueIndex: 1,
        teamStatusJson: JSON.stringify({
          [A]: { locked: true },
          [B]: { locked: false },
        }),
      }),
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "وين رائد بالضبط؟",
    );
    expect(screen.getByText(CLUES[0]!)).toBeInTheDocument();
    expect(screen.getByText(CLUES[1]!)).toBeInTheDocument();
    expect(screen.getByText("الرسالة الثالثة")).toBeInTheDocument();
    // To the end of the round, not to the next message.
    expect(screen.getByRole("timer")).toHaveAttribute(
      "aria-label",
      "باقي 21 ثانية",
    );
    expect(screen.getByTestId("play-field-team-1")).toHaveTextContent(
      "ثبّتوا المكان",
    );
    expect(screen.getByTestId("play-field-team-2")).toHaveTextContent(
      "يدوّرون على الخريطة",
    );
    expect(screen.queryByTestId(/^travel-call-pin/)).toBeNull();
  });

  it("reveals the photo, the place, both teams' distance and points", async () => {
    await tv(
      revealed({
        revealJson: JSON.stringify(
          round({
            b: {
              pin: { lat: 51.5, lng: -0.12 },
              km: 1288.0234,
              lockedAtClue: 2,
            },
          }),
        ),
      }),
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent("ملعب أنفيلد");
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent("إنجلترا");
    expect(screen.getByRole("img", { name: "ملعب أنفيلد" })).toHaveAttribute(
      "src",
      "https://cdn.test/anfield.webp",
    );
    expect(screen.getByTestId("travel-call-answer")).toBeInTheDocument();
    expect(screen.getByTestId("travel-call-pin-1")).toHaveTextContent("74 كم");
    expect(screen.getByTestId("travel-call-pin-2")).toHaveTextContent(
      "1,288 كم",
    );
    expect(screen.getByTestId("play-field-team-1")).toHaveTextContent("+3");
    expect(screen.getByTestId("play-field-team-2")).toHaveTextContent("0");
  });

  it("says a team put no pin", async () => {
    await tv(revealed());
    expect(screen.getByTestId("play-field-team-2")).toHaveTextContent(
      "ما حطّوا الدبوس",
    );
    expect(screen.queryByTestId("travel-call-pin-2")).toBeNull();
  });
});

describe("the reveal on phones", () => {
  it("tells the team its points and distance, and names who moves the room on", async () => {
    await phone(revealed({ actorTeamId: A, isMapHolder: true }), []);
    expect(screen.getByText("ملعب أنفيلد")).toBeInTheDocument();
    expect(screen.getByTestId("travel-call-phone-points")).toHaveTextContent(
      "3 نقاط",
    );
    expect(screen.getByText("بعيدين 74 كم بس")).toBeInTheDocument();
    expect(screen.getByText("الانتقال عند نورة")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "الجولة 3" })).toBeNull();
  });

  it("gives the button to the phone that moves the room on", async () => {
    const { send } = await phone(
      revealed({ actorTeamId: B, isMapHolder: true }),
      NEXT,
      "p-3",
    );
    expect(screen.getByText("ما حطّيتوا الدبوس")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "الجولة 3" }));
    expect(commands(send)).toEqual([
      expect.objectContaining({
        commandType: "advance-travel-call",
        payload: {},
      }),
    ]);
  });

  it("goes to the result after the last round", async () => {
    await phone(
      revealed({
        roundIndex: 2,
        actorTeamId: B,
        revealJson: JSON.stringify({ ...round(), roundIndex: 2 }),
      }),
      NEXT,
      "p-3",
    );
    expect(
      screen.getByRole("button", { name: "شوفوا النتيجة" }),
    ).toBeInTheDocument();
  });
});

describe("around the challenge", () => {
  it("opens the first round behind the count", async () => {
    await phone(
      playing({
        phase: "gathering",
        roundIndex: 0,
        endsAt: null,
        visibleFrom: at(1.7),
        cluesJson: "[]",
      }),
      [],
    );
    expect(screen.getByTestId("travel-call-phone-count")).toHaveTextContent(
      "رسالة من المسافر",
    );
  });

  it("calls only the map holder's phone, until the lock", () => {
    const needs = (state: Record<string, unknown>) =>
      phoneCanAct(runtimeOf(state, PLAY));
    expect(needs(holder())).toBe(true);
    expect(needs(holder({ isMapHolder: false }))).toBe(false);
    expect(
      needs(
        holder({ teamStatusJson: JSON.stringify({ [A]: { locked: true } }) }),
      ),
    ).toBe(false);
  });

  it("reads a broken state as an empty one", () => {
    expect(readTravelCallView({ cluesJson: "{", rolesJson: "" })).toMatchObject(
      {
        phase: "preparing",
        clues: [],
        roles: {},
        ownPin: undefined,
      },
    );
  });

  it("ends on the places, each team's points and the winner", () => {
    render(
      <TravelCallResultRecap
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
            details: { mechanicTotals: { [A]: 3, [B]: 0 }, rounds: [round()] },
          } as never
        }
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "كفو يا الأزرق",
    );
    const place = screen.getByTestId("travel-call-result-place-0");
    expect(place).toHaveTextContent("ملعب أنفيلد");
    expect(
      within(place).getByTestId("travel-call-result-chip-0-1"),
    ).toHaveTextContent("+3");
    expect(screen.getByTestId("travel-call-total-1")).toHaveTextContent("3");
  });
});

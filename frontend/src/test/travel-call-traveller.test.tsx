import { readFileSync } from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TravelCallGameplayPanel } from "@/features/live-game-session/components/travel-call-gameplay-panel";
import { forgetTravelCallMaps } from "@/features/live-game-session/components/travel-call-map";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { matchErrorIsHandledInPlace } from "@/features/live-game-session/match/errors/match-errors";
import { phoneCanAct } from "@/features/live-game-session/match/phone-turn";
import {
  travelCallMessagesLeftLine,
  travelCallScoreLine,
} from "@/features/live-game-session/match/travel-call.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * «رسالة من المسافر» with a real traveller: the phone that writes, the phones
 * that read, and the room's screen that only counts. What each may know is the
 * server's to decide; these check what each screen does with it.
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
const PHOTO = "https://cdn.test/anfield.webp";
const WORDS = ["أنفيلد", "ليفربول", "إنجلترا"];

const base = (over: Record<string, unknown> = {}) => ({
  phase: "playing",
  form: "traveller",
  roundIndex: 1,
  roundCount: 3,
  mapKey: "western-europe",
  teamIdsJson: JSON.stringify([A, B]),
  visibleFrom: null,
  endsAt: at(31),
  clueIndex: 0,
  clueCount: 3,
  cluesJson: "[]",
  rolesJson: JSON.stringify({
    [A]: { travellerId: "p-2", holderId: "p-1" },
    [B]: { travellerId: "p-3", holderId: "p-4" },
  }),
  teamStatusJson: JSON.stringify({
    [A]: { locked: false },
    [B]: { locked: false },
  }),
  totalsJson: JSON.stringify({ [A]: 0, [B]: 0 }),
  resultsJson: "[]",
  ...over,
});
type Blocked = { text: string; word: string; costsPoint: boolean };
const traveller = (
  over: Record<string, unknown> & {
    left?: number;
    blocked?: Blocked;
    messages?: string[];
  } = {},
) => {
  const { left, blocked, messages = [], ...rest } = over;
  return base({
    actorTeamId: A,
    isMapHolder: false,
    isTraveller: true,
    ownPinJson: "null",
    messagesJson: JSON.stringify(messages),
    travellerJson: JSON.stringify({
      media: { type: "image", url: PHOTO, altText: "" },
      forbidden: WORDS,
      messagesLeft: left ?? 5 - messages.length,
      blocked: blocked ?? null,
    }),
    ...rest,
  });
};
const BLOCKED: Blocked = {
  text: "ملعب ليفربول",
  word: "ليفربول",
  costsPoint: true,
};
const WRITE = ["mode:send-travel-call-message", "mode:ready-travel-call-photo"];

const runtimeOf = (
  modeState: Record<string, unknown>,
  availableActions: string[] = [],
  revision = 4,
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "travel-call", version: 1 },
    status: "round-active",
    revision,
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
        { id: "p-3", displayName: "فهد", teamId: B, role: "player" },
        { id: "p-4", displayName: "نورة", teamId: B, role: "player" },
      ],
      availableActions: [],
    },
    connection,
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const phone = async (
  modeState: Record<string, unknown>,
  { actions = WRITE, participantId = "p-2" } = {},
) => {
  const send = vi.fn();
  const tree = (
    state: Record<string, unknown>,
    { revision, connection }: { revision?: number; connection?: string } = {},
  ) => (
    <LiveSessionContext.Provider value={context(send, connection)}>
      <MobileGameplayShell participantId={participantId}>
        <TravelCallGameplayPanel
          runtime={runtimeOf(state, actions, revision)}
          actor="participant"
        />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
  const view = render(tree(modeState));
  await act(async () => undefined);
  return {
    send,
    show: (
      state: Record<string, unknown>,
      how?: { revision?: number; connection?: string },
    ) => view.rerender(tree(state, how)),
    unmount: view.unmount,
  };
};
const tv = async (modeState: Record<string, unknown>) => {
  render(
    <LiveSessionContext.Provider value={context(vi.fn())}>
      <TravelCallGameplayPanel
        runtime={runtimeOf(modeState)}
        actor="shared-screen"
      />
    </LiveSessionContext.Provider>,
  );
  await act(async () => undefined);
};
type Delivery = {
  canResend: (latest: unknown) => boolean;
  onOutcome: (outcome: Record<string, unknown>) => void;
};
const commands = (send: ReturnType<typeof vi.fn>, type?: string) =>
  send.mock.calls
    .map(([, body, delivery]) => ({
      ...(body as { commandType: string; payload: Record<string, unknown> }),
      delivery: delivery as Delivery,
    }))
    .filter((command) => !type || command.commandType === type);
const sent = (send: ReturnType<typeof vi.fn>) =>
  commands(send, "send-travel-call-message");

const ids = (send: ReturnType<typeof vi.fn>) =>
  send.mock.calls
    .map(([, body]) => body as { commandType: string; commandId?: string })
    .filter((body) => body.commandType === "send-travel-call-message")
    .map((body) => body.commandId);

const box = () => screen.getByRole<HTMLInputElement>("textbox");
const write = (text: string) => {
  fireEvent.change(box(), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "أرسل" }));
};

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
  vi.useRealTimers();
});

describe("the traveller's phone", () => {
  it("shows the photo, the forbidden words and the box, and no map", async () => {
    await phone(traveller());
    expect(screen.getByRole("img", { name: "صورة المكان" })).toHaveAttribute(
      "src",
      PHOTO,
    );
    expect(screen.getByText("لا تكتب")).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "كلمات ممنوعة" }))
        .getAllByRole("listitem")
        .map((word) => word.textContent),
    ).toEqual(WORDS);
    expect(box()).toHaveAccessibleName("رسالتك لفريقك");
    expect(screen.getByText("باقي لك 5 رسائل")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveAttribute(
      "aria-label",
      "باقي 31 ثانية",
    );
    expect(screen.queryByTestId("travel-call-map")).toBeNull();
    expect(screen.queryByTestId("travel-call-map-surface")).toBeNull();
  });

  it("sends one tidy line, for this round", async () => {
    const { send } = await phone(traveller());
    write("  ملعب   كبير ");
    // A second press while the first is on its way is not a second message.
    fireEvent.click(screen.getByRole("button", { name: "أرسل" }));
    expect(sent(send)).toHaveLength(1);
    expect(sent(send)[0]).toMatchObject({
      payload: { roundIndex: 1, text: "ملعب كبير" },
    });
  });

  it("holds no more than 60 characters, an emoji being one", async () => {
    await phone(traveller());
    fireEvent.change(box(), { target: { value: "🗼".repeat(70) } });
    expect([...box().value]).toHaveLength(60);
    fireEvent.change(box(), { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "أرسل" })).toBeDisabled();
  });

  it("empties the box only when the server took the message", async () => {
    const { send, show } = await phone(traveller());
    write("ملعب كبير");
    expect(box()).toHaveValue("ملعب كبير");
    act(() =>
      sent(send)[0]!.delivery.onOutcome({
        status: "accepted",
        runtimeRevision: 5,
      }),
    );
    // Accepted, but this screen has not seen whether it got through.
    expect(box()).toHaveValue("ملعب كبير");
    show(traveller({ messages: ["ملعب كبير"] }), { revision: 5 });
    expect(box()).toHaveValue("");
    expect(screen.getByText("ملعب كبير")).toBeInTheDocument();
    expect(screen.getByText("باقي لك 4 رسائل")).toBeInTheDocument();
  });

  it("keeps a blocked message in the box, and says which word and what it cost", async () => {
    const { send, show } = await phone(traveller());
    write(BLOCKED.text);
    act(() =>
      sent(send)[0]!.delivery.onOutcome({
        status: "accepted",
        runtimeRevision: 5,
      }),
    );
    show(traveller({ blocked: BLOCKED }), { revision: 5 });
    expect(box()).toHaveValue(BLOCKED.text);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("«ليفربول» ممنوعة، راحت عليكم نقطة");
    expect(alert).toHaveTextContent("رسالتك ما وصلت. غيّرها وأرسلها");
    expect(within(alert).getByTestId("travel-call-cross")).toBeInTheDocument();
    const [other, hit] = within(
      screen.getByRole("list", { name: "كلمات ممنوعة" }),
    ).getAllByRole("listitem");
    expect(hit).toHaveAttribute("data-hit", "true");
    expect(within(hit!).getByTestId("travel-call-cross")).toBeInTheDocument();
    expect(other).toHaveAttribute("data-hit", "false");
    expect(within(other!).queryByTestId("travel-call-cross")).toBeNull();
    // None of the five was used, and it can be sent again once changed.
    expect(screen.getByText("باقي لك 5 رسائل")).toBeInTheDocument();
    write("ملعب مشهور");
    expect(sent(send)).toHaveLength(2);
  });

  it("does not say a point was lost when there was none left to lose", async () => {
    await phone(traveller({ blocked: { ...BLOCKED, costsPoint: false } }));
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("«ليفربول» ممنوعة، ورسالتك ما وصلت");
    expect(alert).not.toHaveTextContent("نقطة");
  });

  it("keeps the text through a dropped connection, and sends nothing into it", async () => {
    const { send, show } = await phone(traveller());
    fireEvent.change(box(), { target: { value: "ملعب كبير" } });
    show(traveller(), { connection: "reconnecting" });
    expect(box()).toHaveValue("ملعب كبير");
    expect(screen.getByRole("button", { name: "أرسل" })).toBeDisabled();
    show(traveller(), { connection: "connected" });
    fireEvent.click(screen.getByRole("button", { name: "أرسل" }));
    expect(sent(send)).toHaveLength(1);
  });

  it("gives the box back when nothing answered, and knows the message if it did land", async () => {
    const { send, show } = await phone(traveller());
    write("ملعب كبير");
    act(() => sent(send)[0]!.delivery.onOutcome({ status: "unknown" }));
    expect(box()).toHaveValue("ملعب كبير");
    expect(screen.getByText("ما وصلت، أرسلها مرة ثانية")).toBeInTheDocument();
    show(traveller({ messages: ["ملعب كبير"] }), { revision: 6 });
    expect(box()).toHaveValue("");
    expect(screen.queryByText("ما وصلت، أرسلها مرة ثانية")).toBeNull();
  });

  it("sends a message again by itself when others kept moving first", async () => {
    vi.useFakeTimers();
    const { send } = await phone(traveller());
    write("ملعب كبير");
    act(() =>
      sent(send)[0]!.delivery.onOutcome({
        status: "rejected",
        code: "STALE_RUNTIME_REVISION",
      }),
    );
    act(() => void vi.advanceTimersByTime(1000));
    expect(sent(send)).toHaveLength(2);
    expect(sent(send)[1]!.payload).toEqual(sent(send)[0]!.payload);
    expect(ids(send)[0]).toEqual(expect.any(String));
    expect(ids(send)[1]).toBe(ids(send)[0]);
  });

  it("is the same message when it is pressed again after silence", async () => {
    const { send } = await phone(traveller());
    write("ملعب كبير");
    act(() => sent(send)[0]!.delivery.onOutcome({ status: "unknown" }));
    fireEvent.click(screen.getByRole("button", { name: "أرسل" }));
    act(() => sent(send)[1]!.delivery.onOutcome({ status: "unknown" }));
    write("ملعب صغير");
    const [first, again, other] = ids(send);
    expect(again).toBe(first);
    expect(other).not.toBe(first);
  });

  it("does not chase a message into another round", async () => {
    const { send } = await phone(traveller());
    write("ملعب كبير");
    const { canResend } = sent(send)[0]!.delivery;
    expect(canResend({ gameplay: runtimeOf(traveller()) })).toBe(true);
    expect(
      canResend({ gameplay: runtimeOf(traveller({ roundIndex: 2 })) }),
    ).toBe(false);
  });

  it("starts the next round with an empty box", async () => {
    const { show } = await phone(traveller());
    fireEvent.change(box(), { target: { value: "ملعب كبير" } });
    show(traveller({ roundIndex: 2 }));
    expect(box()).toHaveValue("");
  });

  it("comes back from a reload with the photo, the messages and the same clock", async () => {
    const state = traveller({
      messages: ["ملعب كبير", "كراسيه حمراء"],
      blocked: BLOCKED,
      endsAt: at(12),
    });
    const { send } = await phone(state);
    fireEvent.load(screen.getByRole("img", { name: "صورة المكان" }));
    expect(screen.getByText("ملعب كبير")).toBeInTheDocument();
    expect(screen.getByText("كراسيه حمراء")).toBeInTheDocument();
    expect(screen.getByText("باقي لك 3 رسائل")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveAttribute(
      "aria-label",
      "باقي 12 ثانية",
    );
    // The one that was stopped is back in the box to be changed.
    expect(box()).toHaveValue(BLOCKED.text);
    expect(commands(send)).toEqual([]);
  });

  it("keeps the box under the finger when the keyboard opens", async () => {
    const seen = Object.assign(new EventTarget(), {
      height: 640,
      offsetTop: 0,
    });
    vi.stubGlobal("visualViewport", seen);
    vi.stubGlobal("innerHeight", 640);
    await phone(traveller());
    const before = box();
    act(() => before.focus());
    seen.height = 350;
    seen.offsetTop = 40;
    act(() => void seen.dispatchEvent(new Event("resize")));
    expect(screen.getByTestId("travel-call-traveller-phone")).toHaveStyle({
      height: "350px",
      top: "40px",
    });
    expect(box()).toBe(before);
    expect(before).toHaveFocus();
  });

  it("closes the box after the fifth, and after the team locked", async () => {
    const { show } = await phone(traveller({ left: 0 }));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("خلصت رسائلك")).toBeInTheDocument();
    show(
      traveller({
        blocked: BLOCKED,
        teamStatusJson: JSON.stringify({ [A]: { locked: true } }),
      }),
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("ثبّتوا المكان")).toBeInTheDocument();
  });
});

describe("the traveller's photo", () => {
  const loading = (over = {}) =>
    traveller({ phase: "briefing", endsAt: null, ...over });
  const ready = (send: ReturnType<typeof vi.fn>) =>
    commands(send, "ready-travel-call-photo");
  const photo = () => screen.getByRole("img", { name: "صورة المكان" });

  it("tells the server once when it is on the screen", async () => {
    const { send, show } = await phone(loading());
    expect(ready(send)).toEqual([]);
    fireEvent.load(photo());
    fireEvent.load(photo());
    show(loading());
    expect(ready(send)).toHaveLength(1);
    expect(ready(send)[0]!.payload).toEqual({ roundIndex: 1 });
    // The words are there to read; sending waits for the clock.
    expect(screen.getByText("ليفربول")).toBeInTheDocument();
    fireEvent.change(box(), { target: { value: "ملعب" } });
    expect(screen.getByRole("button", { name: "أرسل" })).toBeDisabled();
    show(traveller());
    expect(box()).toHaveValue("ملعب");
    expect(screen.getByRole("button", { name: "أرسل" })).toBeEnabled();
  });

  it("waits for the connection to say so", async () => {
    const { send, show } = await phone(loading());
    show(loading(), { connection: "reconnecting" });
    fireEvent.load(photo());
    expect(ready(send)).toEqual([]);
    show(loading(), { connection: "connected" });
    expect(ready(send)).toHaveLength(1);
  });

  it("says when it did not open, tries again, and then is ready", async () => {
    const { send } = await phone(loading());
    fireEvent.error(photo());
    expect(screen.getByText("ليفربول")).toBeInTheDocument();
    expect(ready(send)).toEqual([]);
    fireEvent.click(
      screen.getByRole("button", { name: "الصورة ما فتحت، حاول مرة ثانية" }),
    );
    fireEvent.load(photo());
    expect(ready(send)).toHaveLength(1);
  });
});

describe("a photo that hangs", () => {
  const RETRY = "الصورة ما فتحت، حاول مرة ثانية";
  const photo = () => screen.getByRole("img", { name: "صورة المكان" });
  const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

  it("offers another try while it is still on its way, and takes it late", async () => {
    vi.useFakeTimers();
    await phone(traveller());
    pass(2_000);
    expect(screen.queryByRole("button", { name: RETRY })).toBeNull();
    pass(5_000);
    fireEvent.click(screen.getByRole("button", { name: RETRY }));
    // The new try has its own time.
    expect(screen.queryByRole("button", { name: RETRY })).toBeNull();
    pass(7_000);
    expect(screen.getByRole("button", { name: RETRY })).toBeEnabled();
    fireEvent.load(photo());
    expect(screen.queryByRole("button", { name: RETRY })).toBeNull();
    pass(20_000);
    expect(screen.queryByRole("button", { name: RETRY })).toBeNull();
  });
});

describe("the phones that read", () => {
  const holder = (over: Record<string, unknown> = {}) =>
    base({
      actorTeamId: A,
      isMapHolder: true,
      isTraveller: false,
      ownPinJson: JSON.stringify({ lat: 48.8, lng: 2.3 }),
      messagesJson: JSON.stringify(["ملعب كبير"]),
      ...over,
    });
  const PIN = ["mode:place-travel-call-pin", "mode:lock-travel-call-pin"];

  it("give the map holder the messages, the map and a plain lock", async () => {
    await phone(holder(), { actions: PIN, participantId: "p-1" });
    expect(
      screen.getByRole("heading", { name: "وين سارة بالضبط؟" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "رسائل سارة" })).getByText(
        "ملعب كبير",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("travel-call-map")).toBeInTheDocument();
    const lock = screen.getByRole("button", { name: "ثبّت المكان" });
    expect(lock).toBeEnabled();
    expect(screen.queryByText(/نقط|نقاط/)).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("show no map to a player who has seen the photo", async () => {
    await phone(
      holder({ isMapHolder: false, hasSeenPhoto: true, ownPinJson: "null" }),
      { actions: [] },
    );
    expect(screen.queryByTestId("travel-call-map")).toBeNull();
    expect(
      screen.getByText("شفت الصورة، والباقي على فريقك"),
    ).toBeInTheDocument();
  });

  it("say so while nothing has been written", async () => {
    await phone(holder({ messagesJson: "[]" }), {
      actions: PIN,
      participantId: "p-1",
    });
    expect(screen.getByText("ننتظر أول رسالة")).toBeInTheDocument();
  });

  it("give a teammate the same, to read", async () => {
    await phone(holder({ isMapHolder: false }), { actions: [] });
    expect(screen.getByText("الدبوس عند خالد")).toBeInTheDocument();
    expect(screen.queryByTestId("travel-call-lock")).toBeNull();
  });

  it("draw a message the same for either team", async () => {
    const first = await phone(holder(), {
      actions: PIN,
      participantId: "p-1",
    });
    const blue = screen.getByText("ملعب كبير").closest("li")!.className;
    first.unmount();
    await phone(holder({ actorTeamId: B }), {
      actions: PIN,
      participantId: "p-4",
    });
    const red = screen.getByText("ملعب كبير").closest("li")!.className;
    expect(red).toBe(blue);
    expect(red).toContain("--look-lavender-soft");
  });
});

describe("the room's screen", () => {
  const counts = (a: number, b: number) => JSON.stringify({ [A]: a, [B]: b });

  it("counts each traveller's messages and shows none of them", async () => {
    await tv(
      base({
        messageCountsJson: counts(3, 1),
        messagesJson: JSON.stringify(["ملعب كبير"]),
        teamStatusJson: JSON.stringify({
          [A]: { locked: false },
          [B]: { locked: true },
        }),
      }),
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "وين المسافر بالضبط؟",
    );
    const first = screen.getByTestId("play-field-team-1");
    expect(first).toHaveTextContent("الكتابة عند سارة");
    expect(
      within(first).getByRole("img", { name: "3 من 5 رسائل" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("play-field-team-2")).toHaveTextContent(
      "ثبّتوا المكان",
    );
    expect(screen.queryByText("ملعب كبير")).toBeNull();
    expect(screen.queryByTestId(/^travel-call-pin/)).toBeNull();
    expect(screen.getByRole("timer")).toBeInTheDocument();
  });

  it("is not empty while a photo loads or a player is awaited", async () => {
    await tv(base({ phase: "briefing", endsAt: null }));
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "وين المسافر بالضبط؟",
    );
    expect(screen.queryByRole("timer")).toBeNull();
  });

  it("says who it waits for", async () => {
    await tv(base({ phase: "gathering", endsAt: null }));
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "ننتظر لاعب يرجع",
    );
  });

  const team = (teamId: string, over: Record<string, unknown>) => ({
    teamId,
    travellerId: teamId === A ? "p-2" : "p-3",
    holderId: teamId === A ? "p-1" : "p-4",
    pin: { lat: 51.5, lng: -0.12 },
    km: 288.02,
    basePoints: 2,
    penalty: 0,
    points: 2,
    lockedAtClue: null,
    messages: [],
    lastBlocked: null,
    ...over,
  });
  const revealed = (
    a: Record<string, unknown>,
    b: Record<string, unknown>,
    over = {},
  ) =>
    base({
      phase: "revealed",
      endsAt: null,
      revealJson: JSON.stringify({
        roundIndex: 1,
        form: "traveller",
        contentItemId: "item-2",
        placeName: "ملعب أنفيلد",
        country: "إنجلترا",
        mapKey: "western-europe",
        lat: 53.4308,
        lng: -2.9608,
        teams: [team(A, a), team(B, b)],
        resolvedAt: NOW,
        media: { type: "image", url: PHOTO, altText: "" },
      }),
      ...over,
    });

  it("reveals both teams' messages, and the last blocked one struck through", async () => {
    await tv(
      revealed(
        { messages: ["ملعب كبير", "كراسيه حمراء"] },
        {
          messages: ["صلاح لعب هنا"],
          penalty: 1,
          points: 1,
          lastBlocked: { text: "ملعب ليفربول", word: "ليفربول" },
        },
      ),
    );
    const [first, second] = [1, 2].map((slot) =>
      screen.getByTestId(`travel-call-story-${slot}`),
    );
    expect(first).toHaveTextContent("ملعب كبير");
    expect(first).toHaveTextContent("كراسيه حمراء");
    expect(first).toHaveTextContent("رسائل سارة");
    expect(first).toHaveTextContent("نقطتين");
    expect(within(first!).queryByTestId("travel-call-cross")).toBeNull();
    expect(second).toHaveTextContent("صلاح لعب هنا");
    expect(second).toHaveTextContent(
      "بعيدين 288 كم ولهم نقطتين، وراحت وحدة بكلمة ممنوعة",
    );
    const blocked = within(second!).getByText("ملعب ليفربول");
    expect(blocked.tagName).toBe("S");
    expect(
      within(second!).getByTestId("travel-call-cross"),
    ).toBeInTheDocument();
    const bubble = (text: string) =>
      screen.getByText(text).closest("li")!.className;
    expect(bubble("ملعب كبير")).toBe(bubble("صلاح لعب هنا"));
  });

  it("tells the phone of a team that lost a point so", async () => {
    await phone(revealed({ penalty: 1, points: 1 }, {}, { actorTeamId: A }), {
      actions: [],
    });
    expect(
      screen.getByText("بعيدين 288 كم ولكم نقطتين، وراحت وحدة بكلمة ممنوعة"),
    ).toBeInTheDocument();
  });
});

describe("around the traveller", () => {
  it("calls the traveller's phone while there is something to write", () => {
    const needs = (state: Record<string, unknown>) =>
      phoneCanAct(runtimeOf(state, WRITE));
    expect(needs(traveller())).toBe(true);
    expect(needs(traveller({ left: 0 }))).toBe(false);
    expect(needs(traveller({ phase: "briefing" }))).toBe(false);
    expect(
      needs(
        traveller({
          teamStatusJson: JSON.stringify({ [A]: { locked: true } }),
        }),
      ),
    ).toBe(false);
  });

  it("answers its own refusals, without the room's banner", () => {
    for (const code of [
      "TRAVEL_CALL_NO_MESSAGES_LEFT",
      "TRAVEL_CALL_NOT_TRAVELLER",
    ])
      expect(matchErrorIsHandledInPlace(code)).toBe(true);
  });

  it.each([
    [5, "باقي لك 5 رسائل"],
    [2, "باقي لك رسالتين"],
    [1, "باقي لك رسالة وحدة"],
    [0, "خلصت رسائلك"],
  ])("counts %i messages in words", (left, line) => {
    expect(travelCallMessagesLeftLine(left)).toBe(line);
  });

  it.each([
    [3, 0, "بعيدين 74 كم بس"],
    [0, 0, "بعيدين 74 كم"],
    [3, 1, "بعيدين 74 كم ولهم 3 نقاط، وراحت وحدة بكلمة ممنوعة"],
    [3, 2, "بعيدين 74 كم ولهم 3 نقاط، وراحت ثنتين بكلمات ممنوعة"],
    [3, 3, "بعيدين 74 كم ولهم 3 نقاط، وراحت كلها بكلمات ممنوعة"],
    [1, 1, "بعيدين 74 كم ولهم نقطة، وراحت بكلمة ممنوعة"],
    [2, 2, "بعيدين 74 كم ولهم نقطتين، وراحت كلها بكلمات ممنوعة"],
  ])("says %i points less %i honestly", (basePoints, penalty, line) => {
    expect(
      travelCallScoreLine(
        {
          km: 74.08,
          basePoints,
          penalty,
          points: basePoints - penalty,
        } as never,
        "لهم",
        "landmark",
      ),
    ).toBe(line);
  });
});

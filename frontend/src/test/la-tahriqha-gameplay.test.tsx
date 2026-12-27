import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LaTahriqhaGameplayPanel } from "@/features/live-game-session/components/la-tahriqha-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * "لا تحرقها" on the three surfaces it actually has.
 *
 * The captain's phone is the only one that may move a card; a teammate's phone
 * shows the same dish and the same live set and is read-only; the shared screen
 * shows the dish, the pressure and the reveal. What these tests check is that
 * the client honours the projection it was given — it never reconstructs a
 * correctness it was not sent, never shows the opponent's cards, and never
 * decides for itself who may act.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const A = "team-alpha";
const B = "team-beta";
const TEAMS = [
  { id: A, name: "أسود الشمال", active: true },
  { id: B, name: "صقور الرياض", active: true },
];

const CARDS = [
  { localId: "c1", label: "أرز" },
  { localId: "x1", label: "معكرونة" },
  { localId: "c2", label: "دجاج" },
  { localId: "c3", label: "بصل" },
  { localId: "x2", label: "جبن" },
  { localId: "c4", label: "طماطم" },
  { localId: "x3", label: "زيتون" },
  { localId: "c5", label: "بهار الكبسة" },
];

const DISH = {
  id: "item-1",
  dishName: "كبسة دجاج",
  dishNote: "الطريقة النجدية",
  media: null,
  ingredients: CARDS,
};

const ACTIONS = [
  "mode:select-la-tahriqha-ingredient",
  "mode:deselect-la-tahriqha-ingredient",
  "mode:lock-la-tahriqha-dish",
];

const baseState = (over: Record<string, unknown> = {}) => ({
  phase: "selecting",
  currentDishIndex: 0,
  dishCount: 3,
  minSelection: 3,
  maxSelection: 5,
  dishSeconds: 30,
  currentDishJson: JSON.stringify(DISH),
  deadlineAt: "2026-09-17T18:00:30.000Z",
  teamIdsJson: JSON.stringify([A, B]),
  teamStatusJson: JSON.stringify({
    [A]: { locked: false, committedCount: null },
    [B]: { locked: false, committedCount: null },
  }),
  captainParticipantIdsJson: JSON.stringify({ [A]: "p-1", [B]: "p-3" }),
  totalsJson: JSON.stringify({ [A]: 0, [B]: 0 }),
  resultsJson: "[]",
  ...over,
});

/** The captain's own phone: their team, their captaincy, their live set. */
const captainState = (over: Record<string, unknown> = {}) =>
  baseState({
    actorTeamId: A,
    isDishCaptain: true,
    ownSelectedJson: "[]",
    ...over,
  });

/** Typed: a pantry, the dish's name only, its five hidden. */
const PANTRY = [
  { key: "rice", label: "رز", forms: ["رز", "أرز"] },
  { key: "tomato", label: "طماطم", forms: ["طماطم", "بندورة"] },
  { key: "cardamom", label: "هيل", forms: ["هيل"] },
  { key: "onion", label: "بصل", forms: ["بصل"] },
  { key: "loomi", label: "لومي", forms: ["لومي"] },
  { key: "chicken", label: "دجاج", forms: ["دجاج"] },
  { key: "salt", label: "ملح", forms: ["ملح"] },
  { key: "olive", label: "زيتون", forms: ["زيتون"] },
  { key: "cinnamon", label: "قرفة", forms: ["قرفة"] },
  { key: "clove", label: "قرنفل", forms: ["قرنفل"] },
];
const CORE = ["rice", "tomato", "cardamom", "onion", "loomi"];
const labelOf = (key: string) => PANTRY.find((e) => e.key === key)!.label;

const typedState = (over: Record<string, unknown> = {}) =>
  baseState({
    inputMode: "typed",
    dishSeconds: 60,
    slotCount: 5,
    currentDishJson: JSON.stringify({ id: "item-1", dishName: "كبسة دجاج" }),
    pantryChoicesJson: JSON.stringify(PANTRY),
    stapleKeysJson: JSON.stringify(["salt"]),
    ...over,
  });

const typedCaptain = (over: Record<string, unknown> = {}) =>
  typedState({
    actorTeamId: A,
    isDishCaptain: true,
    ownSelectedJson: "[]",
    ...over,
  });

const typedTeam = (teamId: string, selected: string[], captain: string) => {
  const correctIds = selected.filter((k) => CORE.includes(k));
  const wrongIds = selected.filter((k) => !CORE.includes(k));
  const burned = selected.length >= 3 && wrongIds.length > 0;
  const perfect = !burned && correctIds.length === 5;
  return {
    teamId,
    selected,
    correctIds,
    wrongIds,
    points: burned ? 0 : perfect ? 7 : selected.length < 3 ? 0 : correctIds.length,
    burned,
    perfect,
    understaffed: selected.length < 3,
    lockReason: "manual",
    captainParticipantId: captain,
    selectedLabels: Object.fromEntries(selected.map((k) => [k, labelOf(k)])),
  };
};

const typedRevealed = (a: string[], b: string[], over: Record<string, unknown> = {}) =>
  typedState({
    phase: "revealed",
    currentDishJson: JSON.stringify({
      id: "item-1",
      dishName: "كبسة دجاج",
      media: { type: "image", url: "/uploads/kabsa.webp" },
      ingredients: CORE.map((key) => ({ key, label: labelOf(key) })),
    }),
    teamStatusJson: JSON.stringify({
      [A]: { locked: true, committedCount: a.length },
      [B]: { locked: true, committedCount: b.length },
    }),
    revealJson: JSON.stringify({
      dishIndex: 0,
      contentItemId: "item-1",
      dishName: "كبسة دجاج",
      correctIngredientIds: CORE,
      correctLabels: Object.fromEntries(CORE.map((k) => [k, labelOf(k)])),
      teams: [typedTeam(A, a, "p-1"), typedTeam(B, b, "p-3")],
      totalsAfter: { [A]: 0, [B]: 0 },
      resolutionReason: "both-locked",
      resolvedAt: "2026-09-17T18:00:05.000Z",
    }),
    ...over,
  });

const runtimeOf = (
  modeState: Record<string, unknown>,
  actions: string[] = ACTIONS,
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "la-tahriqha", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (gameplayCommand: ReturnType<typeof vi.fn> = vi.fn()) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-09-17T18:00:10.000Z",
      teams: TEAMS,
      participants: [
        { id: "p-1", displayName: "مُعاذ", teamId: A, role: "player" },
        { id: "p-2", displayName: "سارة", teamId: A, role: "player" },
        { id: "p-3", displayName: "خالد", teamId: B, role: "player" },
      ],
      availableActions: [],
    },
    connection: "connected",
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const renderPhone = (
  modeState: Record<string, unknown> = captainState(),
  actions?: string[],
  cmd = vi.fn(),
) => {
  render(
    <LiveSessionContext.Provider value={context(cmd)}>
      <MobileGameplayShell participantId="p-1">
        <LaTahriqhaGameplayPanel runtime={runtimeOf(modeState, actions)} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  return { cmd };
};

const renderScreen = (
  modeState: Record<string, unknown> = baseState(),
  cmd = vi.fn(),
  actions: string[] = [],
) => {
  render(
    <LiveSessionContext.Provider value={context(cmd)}>
      <LaTahriqhaGameplayPanel
        runtime={runtimeOf(modeState, actions)}
        actor="shared-screen"
      />
    </LiveSessionContext.Provider>,
  );
  return { cmd };
};


const commandsOf = (cmd: ReturnType<typeof vi.fn>) =>
  cmd.mock.calls.map((call) => ({
    commandType: (call[1] as { commandType: string }).commandType,
    payload: (call[1] as { payload: Record<string, unknown> }).payload,
  }));

describe("cards: the shared screen", () => {
  it("shows the dish and all eight cards without saying which belong", () => {
    renderScreen();
    expect(screen.getByTestId("la-tahriqha-tv-cards")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-dish-name")).toHaveTextContent(
      "كبسة دجاج",
    );
    for (const card of CARDS) {
      const node = screen.getByTestId(`la-tahriqha-card-${card.localId}`);
      expect(node).toHaveTextContent(card.label);
      expect(node).not.toHaveAttribute("data-state");
    }
    expect(screen.getByTestId("la-tahriqha-legend")).toHaveTextContent("7 نقاط");
  });

  it("names both dish captains at work, and a locked team by its count only", () => {
    renderScreen(
      baseState({
        teamStatusJson: JSON.stringify({
          [A]: { locked: true, committedCount: 4 },
          [B]: { locked: false, committedCount: null },
        }),
      }),
    );
    expect(screen.getByText("ثبّتوا 4 مكونات")).toBeInTheDocument();
    expect(screen.getByText("الاختيار عند خالد")).toBeInTheDocument();
  });

  it("never draws a dish photo before the reveal", () => {
    renderScreen(
      baseState({
        currentDishJson: JSON.stringify({
          ...DISH,
          media: { type: "image", url: "/uploads/leak.webp" },
        }),
      }),
    );
    expect(screen.queryByTestId("la-tahriqha-dish-picture")).toBeNull();
    expect(document.body.innerHTML).not.toContain("leak.webp");
  });

  it("shows no dish at all while it waits for its Fair-Start", () => {
    renderScreen(baseState({ phase: "preparing", deadlineAt: null }));
    expect(screen.queryByTestId("la-tahriqha-cards")).toBeNull();
  });
});

describe("cards: the captain's phone", () => {
  it("sends one select command for a tapped card", () => {
    const { cmd } = renderPhone();
    fireEvent.click(screen.getByTestId("la-tahriqha-card-c1"));
    expect(commandsOf(cmd)).toEqual([
      {
        commandType: "select-la-tahriqha-ingredient",
        payload: { ingredientId: "c1" },
      },
    ]);
  });

  it("sends a deselect for a card that is already in the dish", () => {
    const { cmd } = renderPhone(
      captainState({ ownSelectedJson: JSON.stringify(["c1"]) }),
    );
    fireEvent.click(screen.getByTestId("la-tahriqha-card-c1"));
    expect(commandsOf(cmd)[0]?.commandType).toBe(
      "deselect-la-tahriqha-ingredient",
    );
  });

  it("holds the lock shut below three and opens it at three", () => {
    renderPhone(captainState({ ownSelectedJson: JSON.stringify(["c1", "c2"]) }));
    expect(screen.getByTestId("la-tahriqha-phone-lock")).toBeDisabled();
  });

  it("locks at three, and says what the set would pay", () => {
    const { cmd } = renderPhone(
      captainState({ ownSelectedJson: JSON.stringify(["c1", "c2", "c3"]) }),
    );
    expect(screen.getByTestId("la-tahriqha-phone-stakes")).toHaveTextContent(
      "لو كلها صح تاخذون 3 نقاط",
    );
    fireEvent.click(screen.getByTestId("la-tahriqha-phone-lock"));
    expect(commandsOf(cmd)).toEqual([
      { commandType: "lock-la-tahriqha-dish", payload: {} },
    ]);
  });

  it("refuses a sixth card at the surface rather than sending it", () => {
    renderPhone(
      captainState({
        ownSelectedJson: JSON.stringify(["c1", "c2", "c3", "c4", "c5"]),
      }),
    );
    expect(screen.getByTestId("la-tahriqha-card-x1")).toBeDisabled();
  });

  it("a teammate sees the same set without a single button", () => {
    renderPhone(
      baseState({
        actorTeamId: A,
        isDishCaptain: false,
        ownSelectedJson: JSON.stringify(["c1", "c2"]),
      }),
      [],
    );
    expect(screen.getByTestId("la-tahriqha-phone-mate")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-card-c1")).toHaveAttribute(
      "data-chosen",
      "true",
    );
    expect(screen.queryByRole("button", { name: /ثبّتوا/ })).toBeNull();
    expect(screen.getByTestId("la-tahriqha-phone-decider")).toHaveTextContent(
      "القرار عند مُعاذ",
    );
  });

  it("goes quiet once the team has locked", () => {
    renderPhone(
      captainState({
        ownSelectedJson: JSON.stringify(["c1", "c2", "c3"]),
        teamStatusJson: JSON.stringify({
          [A]: { locked: true, committedCount: 3 },
          [B]: { locked: false, committedCount: null },
        }),
      }),
    );
    expect(screen.getByTestId("la-tahriqha-phone-wait")).toHaveTextContent(
      "ثبّتوا طبقكم",
    );
    expect(screen.getByTestId("la-tahriqha-phone-wait")).toHaveTextContent(
      "باقي صقور الرياض يختارون",
    );
  });
});

describe("typed: the shared screen", () => {
  it("shows the dish's name, the question and the five slots a team fills", () => {
    renderScreen(typedState());
    expect(screen.getByTestId("la-tahriqha-tv-pick")).toBeInTheDocument();
    expect(screen.getByText("اكتبوا من 3 إلى 5 مكونات في الطبق")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-cover")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-hidden-slots")).toHaveAttribute(
      "data-count",
      "5",
    );
    expect(screen.getByText("الكتابة عند مُعاذ")).toBeInTheDocument();
  });

  it("draws five slots however many ingredients the dish has", () => {
    renderScreen(typedState({ slotCount: 22 }));
    expect(
      screen.getByTestId("la-tahriqha-hidden-slots").querySelectorAll("li"),
    ).toHaveLength(5);
  });

  it("a long dish: every ingredient on a chip, what was written first", () => {
    const more = Array.from({ length: 27 }, (_unused, index) => `more-${index}`);
    const base: Record<string, unknown> = typedRevealed(
      ["rice", "tomato", "loomi"],
      ["rice", "tomato"],
    );
    const reveal = JSON.parse(String(base.revealJson));
    renderScreen({
      ...base,
      revealJson: JSON.stringify({
        ...reveal,
        correctIngredientIds: [...more, ...CORE],
        correctLabels: {
          ...reveal.correctLabels,
          ...Object.fromEntries(more.map((key) => [key, `مكون ${key}`])),
        },
      }),
    });
    const slots = screen.getByTestId("la-tahriqha-reveal-slots");
    expect(slots).toHaveAttribute("data-layout", "chips");
    expect(slots.querySelectorAll("li")).toHaveLength(32);
    for (const index of [0, 1, 2]) {
      expect(screen.getByTestId(`la-tahriqha-slot-${index}`)).toHaveAttribute(
        "data-written",
        "true",
      );
    }
    expect(screen.getByTestId("la-tahriqha-slot-3")).toHaveAttribute(
      "data-written",
      "false",
    );
  });

  it("burns the team that wrote an outsider and names it", () => {
    renderScreen(
      typedRevealed(["rice", "tomato", "cardamom", "onion"], ["rice", "tomato", "olive"]),
    );
    expect(screen.getByTestId("la-tahriqha-tv-burn")).toHaveTextContent(
      "انحرق طبق صقور الرياض!",
    );
    expect(screen.getByTestId("la-tahriqha-tv-burn")).toHaveTextContent(
      "«زيتون» مو من مكونات الطبق",
    );
    // The drawn plate, even when an old server still sends the dish's photo.
    const picture = screen.getByTestId("la-tahriqha-dish-picture");
    expect(picture.querySelector("svg")).not.toBeNull();
    expect(picture.querySelector("img")).toBeNull();
    expect(document.body.innerHTML).not.toContain("kabsa.webp");
    // One drawing for every dish, so the name is written in the frame.
    expect(picture).toHaveAccessibleName("طبق كبسة دجاج");
    expect(
      within(picture).getByTestId("la-tahriqha-dish-picture-name"),
    ).toHaveTextContent("كبسة دجاج");
    expect(screen.getByTestId("la-tahriqha-slot-4")).toHaveAttribute(
      "data-written",
      "false",
    );
    expect(screen.getByTestId("la-tahriqha-slot-4")).toHaveTextContent(
      "محد كتبه",
    );
    expect(screen.getByTestId("la-tahriqha-outside")).toHaveTextContent("زيتون");
    expect(screen.getByText("4 صح")).toBeInTheDocument();
    expect(screen.getByText("كتبوا «زيتون»")).toBeInTheDocument();
  });

  it("crowns a full dish", () => {
    renderScreen(typedRevealed(CORE, ["rice", "tomato"]));
    expect(screen.getByTestId("la-tahriqha-tv-full")).toHaveTextContent(
      "أسود الشمال جابوا الطبق كامل!",
    );
    expect(screen.getByTestId("la-tahriqha-tv-full")).toHaveTextContent(
      "5 من 5، و7 نقاط",
    );
    expect(screen.getByTestId("la-tahriqha-dish-picture")).toHaveTextContent(
      "كبسة دجاج",
    );
    expect(screen.getByText("كتبوا 2 بس")).toBeInTheDocument();
  });

  it("offers the way on only where the server granted it", () => {
    const { cmd } = renderScreen(
      typedRevealed(CORE, ["rice", "tomato"]),
      vi.fn(),
      ["mode:advance-la-tahriqha"],
    );
    fireEvent.click(screen.getByRole("button", { name: /الطبق 2/ }));
    expect(commandsOf(cmd)).toEqual([
      { commandType: "advance-la-tahriqha", payload: {} },
    ]);
  });
});

describe("typed: the captain's phone", () => {
  it("suggests from the pantry as the captain types, and sends the key", () => {
    const { cmd } = renderPhone(typedCaptain());
    const input = screen.getByTestId("la-tahriqha-phone-input");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "قر" } });
    expect(screen.getByTestId("la-tahriqha-suggestion-cinnamon")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-suggestion-clove")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("la-tahriqha-suggestion-clove"));
    expect(commandsOf(cmd)).toEqual([
      {
        commandType: "select-la-tahriqha-ingredient",
        payload: { ingredientKey: "clove" },
      },
    ]);
  });

  it("refuses a staple on the phone with the server's own words", () => {
    const { cmd } = renderPhone(typedCaptain());
    const input = screen.getByTestId("la-tahriqha-phone-input");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "مل" } });
    fireEvent.click(screen.getByTestId("la-tahriqha-suggestion-salt"));
    expect(cmd).not.toHaveBeenCalled();
    expect(screen.getByTestId("la-tahriqha-phone-refusal")).toHaveTextContent(
      "هذا يدخل في أطباق كثيرة، اختر غيره",
    );
  });

  it("shows the server's refusal for an ingredient like one already chosen", () => {
    const cmd = vi.fn(
      (
        _action: string,
        _payload: unknown,
        delivery?: { onOutcome?: (o: unknown) => void },
      ) =>
        delivery?.onOutcome?.({
          status: "rejected",
          code: "LA_TAHRIQHA_INGREDIENT_NEAR_SAME",
          message: "اخترتوا مثله، اختر غيره",
        }),
    );
    renderPhone(typedCaptain(), undefined, cmd);
    const input = screen.getByTestId("la-tahriqha-phone-input");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "دج" } });
    fireEvent.click(screen.getByTestId("la-tahriqha-suggestion-chicken"));
    expect(screen.getByTestId("la-tahriqha-phone-refusal")).toHaveTextContent(
      "اخترتوا مثله، اختر غيره",
    );
  });

  it("shows the server's refusal for a real but non-essential ingredient", () => {
    const cmd = vi.fn(
      (
        _action: string,
        _payload: unknown,
        delivery?: { onOutcome?: (o: unknown) => void },
      ) =>
        delivery?.onOutcome?.({
          status: "rejected",
          code: "LA_TAHRIQHA_INGREDIENT_NOT_ESSENTIAL",
        }),
    );
    renderPhone(typedCaptain(), undefined, cmd);
    const input = screen.getByTestId("la-tahriqha-phone-input");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "دج" } });
    fireEvent.click(screen.getByTestId("la-tahriqha-suggestion-chicken"));
    expect(screen.getByTestId("la-tahriqha-phone-refusal")).toHaveTextContent(
      "هذا مو أساسي في الطبق، اختر غيره",
    );
  });

  it("shows the server's refusal for a word already in the dish's name", () => {
    const cmd = vi.fn(
      (
        _action: string,
        _payload: unknown,
        delivery?: { onOutcome?: (o: unknown) => void },
      ) =>
        delivery?.onOutcome?.({
          status: "rejected",
          code: "LA_TAHRIQHA_INGREDIENT_IN_DISH_NAME",
          message: "مذكور في اسم الطبق، اختر غيره",
        }),
    );
    renderPhone(typedCaptain(), undefined, cmd);
    const input = screen.getByTestId("la-tahriqha-phone-input");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "دج" } });
    fireEvent.click(screen.getByTestId("la-tahriqha-suggestion-chicken"));
    const refusal = screen.getByTestId("la-tahriqha-phone-refusal");
    expect(refusal).toHaveTextContent("دجاج");
    expect(refusal).toHaveTextContent("مذكور في اسم الطبق، اختر غيره");
  });

  it("with the keyboard down: the chosen big, «ضيف الخامس», and the lock", () => {
    const { cmd } = renderPhone(
      typedCaptain({
        ownSelectedJson: JSON.stringify(["rice", "tomato", "cardamom", "olive"]),
      }),
    );
    expect(screen.getByTestId("la-tahriqha-phone-ready")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-phone-add")).toHaveTextContent(
      "ضيف الخامس",
    );
    expect(screen.getByTestId("la-tahriqha-phone-stakes")).toHaveTextContent(
      "لو كلها صح تاخذون 4 نقاط",
    );
    fireEvent.click(screen.getByRole("button", { name: "شيل زيتون" }));
    fireEvent.click(screen.getByTestId("la-tahriqha-phone-lock"));
    expect(commandsOf(cmd)[0]).toEqual({
      commandType: "deselect-la-tahriqha-ingredient",
      payload: { ingredientKey: "olive" },
    });
  });

  it("a teammate sees the chosen without a button", () => {
    renderPhone(
      typedState({
        actorTeamId: A,
        isDishCaptain: false,
        ownSelectedJson: JSON.stringify(["rice", "tomato", "cardamom"]),
      }),
      [],
    );
    expect(screen.getByTestId("la-tahriqha-phone-mate")).toHaveTextContent("هيل");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("a burnt dish says which pick burnt it", () => {
    renderPhone(
      typedRevealed(["rice", "tomato", "cardamom", "olive"], ["rice", "tomato", "onion"], {
        actorTeamId: A,
      }),
      [],
    );
    const burn = screen.getByTestId("la-tahriqha-phone-burn");
    expect(burn).toHaveTextContent("انحرق طبقكم!");
    expect(burn).toHaveTextContent("«زيتون» مو من مكونات الطبق");
    expect(burn).toHaveTextContent("3 صح، بس الغلطة تحرق الطبق كله");
  });
});

describe("the challenge recap", () => {
  it("lists every dish with each team's chip: points, a full dish in gold, a burn", async () => {
    const { LaTahriqhaResultRecap } = await import(
      "@/features/live-game-session/match/components/la-tahriqha-result-recap"
    );
    render(
      <LaTahriqhaResultRecap
        sound={false}
        snapshot={{ teams: TEAMS } as never}
        result={
          {
            id: "r-1",
            winnerTeamId: A,
            tie: false,
            details: {
              mechanicTotals: { [A]: 11, [B]: 3 },
              dishes: [
                {
                  dishName: "كبسة دجاج",
                  teams: [
                    { teamId: A, points: 4, burned: false, perfect: false },
                    { teamId: B, points: 0, burned: true, perfect: false },
                  ],
                },
                {
                  dishName: "منسف",
                  teams: [
                    { teamId: A, points: 7, burned: false, perfect: true },
                    { teamId: B, points: 3, burned: false, perfect: false },
                  ],
                },
              ],
            },
          } as never
        }
      />,
    );
    expect(screen.getByText("كيف طلعت الأطباق؟")).toBeInTheDocument();
    expect(screen.getByTestId("la-tahriqha-result-chip-0-2")).toHaveAttribute(
      "data-outcome",
      "burned",
    );
    expect(screen.getByTestId("la-tahriqha-result-chip-0-2")).toHaveTextContent("انحرق");
    expect(screen.getByTestId("la-tahriqha-result-chip-1-1")).toHaveAttribute(
      "data-outcome",
      "perfect",
    );
    expect(screen.getByTestId("la-tahriqha-total-1")).toHaveTextContent("11");
  });
});

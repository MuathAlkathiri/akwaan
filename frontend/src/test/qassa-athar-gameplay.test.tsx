import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QassaAtharGameplayPanel } from "@/features/live-game-session/components/qassa-athar-gameplay-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  normalizeArabicSearch,
  type QassaAtharColumnView,
  qassaAtharChips,
  qassaAtharClueText,
  qassaAtharLegsLabel,
  qassaAtharTableDensity,
  readQassaAtharView,
  searchQassaAtharAnimals,
} from "@/features/live-game-session/match/qassa-athar.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * «خمّن المخفي» on the surfaces it has: the shared screen, the phone of the
 * player the decision sits with, a teammate's phone and the waiting team's.
 *
 * The client is handed rows that are already judged and is never handed the
 * hidden animal before the round ends. These tests check that it draws what it
 * was sent, that only the deciding phone can send a guess, and that an animal
 * already guessed cannot be sent again.
 *
 * The animals are layout placeholders, not content.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const A = "team-alpha";
const B = "team-beta";

const guess = (
  guessNumber: number,
  animalId: string,
  nameAr: string,
  correct = false,
) => ({
  kind: "guess",
  guessNumber,
  teamId: guessNumber % 2 ? A : B,
  animalId,
  nameAr,
  correct,
  cells: [
    { column: "class", value: "mammal", labelAr: "ثدييات", verdict: "match" },
    {
      column: "diet",
      value: "carnivore",
      labelAr: "ياكل لحم",
      verdict: "mismatch",
    },
    {
      column: "habitat",
      value: "savanna",
      labelAr: "سهول أفريقيا",
      verdict: "mismatch",
    },
    {
      column: "weightKg",
      value: 190,
      labelAr: "190 كجم",
      verdict: "higher",
    },
    { column: "legs", value: 8, labelAr: "8", verdict: "lower" },
  ],
});

const COLUMNS: QassaAtharColumnView[] = [
  { key: "class", labelAr: "الفئة", kind: "categorical" },
  { key: "diet", labelAr: "الأكل", kind: "categorical" },
  { key: "habitat", labelAr: "البيئة", kind: "categorical" },
  { key: "weightKg", labelAr: "الوزن", kind: "numeric" },
  { key: "legs", labelAr: "الأرجل", kind: "numeric" },
];

const ANIMALS = [
  { id: "lion", nameAr: "الأسد" },
  { id: "eagle", nameAr: "النسر" },
  { id: "camel", nameAr: "الجمل" },
  { id: "giraffe", nameAr: "الزرافة" },
];

const CLUES = [
  { column: "class", kind: "confirmed", value: "mammal", labelAr: "ثدييات" },
  { column: "habitat", kind: "excluded", value: "savanna", labelAr: "سهول أفريقيا" },
  {
    column: "weightKg",
    kind: "above",
    value: 190,
    labelAr: "190 كجم",
    animalId: "lion",
    animalNameAr: "الأسد",
  },
];

/** Guess 3 of 8: team A to play, two rows on the table. */
const baseState = (over: Record<string, unknown> = {}) => ({
  phase: "awaiting_guess",
  roundIndex: 0,
  roundCount: 3,
  guessNumber: 3,
  maxGuesses: 8,
  pointsNow: 3,
  maxPoints: 3,
  activeTeamId: A,
  deadlineAt: "2026-12-11T18:00:40.000Z",
  teamIdsJson: JSON.stringify([A, B]),
  columnsJson: JSON.stringify(COLUMNS),
  rowsJson: JSON.stringify([
    guess(1, "lion", "الأسد"),
    { kind: "timeout", guessNumber: 2, teamId: B },
  ]),
  cluesJson: JSON.stringify(CLUES),
  animalsJson: JSON.stringify(ANIMALS),
  assignedParticipantId: "p-1",
  totalsJson: JSON.stringify({ [A]: 0, [B]: 0 }),
  ...over,
});

const deciderState = (over: Record<string, unknown> = {}) =>
  baseState({
    actorTeamId: A,
    isAssignedActor: true,
    ownAssignmentSequence: 7,
    ...over,
  });

const wonState = (over: Record<string, unknown> = {}) =>
  baseState({
    phase: "won",
    deadlineAt: null,
    rowsJson: JSON.stringify([
      guess(1, "lion", "الأسد"),
      { kind: "timeout", guessNumber: 2, teamId: B },
      guess(3, "camel", "الجمل", true),
    ]),
    revealJson: JSON.stringify({
      roundIndex: 0,
      outcome: "won",
      animalId: "camel",
      nameAr: "الجمل",
      winnerTeamId: A,
      points: 3,
      guessesUsed: 3,
    }),
    totalsJson: JSON.stringify({ [A]: 3, [B]: 0 }),
    ...over,
  });

const SUBMIT = "mode:submit-qassa-athar-guess";
const ADVANCE = "mode:advance-qassa-athar";

const runtimeOf = (modeState: Record<string, unknown>, actions: string[]) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "qassa-athar", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (gameplayCommand = vi.fn()) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-12-11T18:00:10.000Z",
      teams: [
        { id: A, name: "أسود الشمال", active: true },
        { id: B, name: "صقور الرياض", active: true },
      ],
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
  modeState: Record<string, unknown>,
  participantId = "p-1",
  actions: string[] = [SUBMIT],
) => {
  const cmd = vi.fn();
  render(
    <LiveSessionContext.Provider value={context(cmd)}>
      <MobileGameplayShell participantId={participantId}>
        <QassaAtharGameplayPanel runtime={runtimeOf(modeState, actions)} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  return { cmd };
};

const renderScreen = (
  modeState: Record<string, unknown> = baseState(),
  actions: string[] = [],
) => {
  const cmd = vi.fn();
  render(
    <LiveSessionContext.Provider value={context(cmd)}>
      <QassaAtharGameplayPanel runtime={runtimeOf(modeState, actions)} />
    </LiveSessionContext.Provider>,
  );
  return { cmd };
};

describe("the خمّن المخفي table on the shared screen", () => {
  it("draws each guess with what each cell means, in words as well as colour", () => {
    renderScreen();
    expect(screen.getByTestId("qassa-athar-row-1")).toHaveTextContent("الأسد");
    const weight = screen.getByTestId("qassa-athar-cell-1-weightKg");
    expect(weight).toHaveTextContent("أثقل من 190 كجم");
    expect(weight).toHaveAttribute("data-tone", "hint");
    const legs = screen.getByTestId("qassa-athar-cell-1-legs");
    expect(legs).toHaveTextContent("أقل من 8");
    expect(legs).toHaveAttribute("data-verdict", "lower");
    // Red is for a miss only; the diet cell drops «ياكل».
    const diet = screen.getByTestId("qassa-athar-cell-1-diet");
    expect(diet).toHaveAttribute("data-tone", "miss");
    expect(diet).toHaveTextContent("لحم");
    expect(diet).not.toHaveTextContent("ياكل");
    expect(screen.getByTestId("qassa-athar-cell-1-class")).toHaveAttribute(
      "data-tone",
      "match",
    );
  });

  it("never cuts a value: a column holds its widest value", () => {
    renderScreen();
    const table = screen.getByTestId("qassa-athar-table");
    expect(table.style.gridTemplateColumns).toContain("minmax(max-content");
  });

  it("always draws the eight slots, grouped by their points", () => {
    renderScreen();
    // Row 1 is a guess, 2 a timeout, 3 the turn; 4 to 8 wait empty.
    for (const slot of [4, 5, 6, 7, 8]) {
      expect(screen.getByTestId(`qassa-athar-empty-${slot}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("qassa-athar-group-3")).toHaveAttribute(
      "data-state",
      "current",
    );
    expect(screen.getByTestId("qassa-athar-group-2")).toHaveAttribute(
      "data-state",
      "future",
    );
  });

  it("draws whatever columns the server declares, a sixth one included", () => {
    const columns = [
      ...COLUMNS,
      { key: "speed", labelAr: "السرعة", kind: "ordinal" },
    ];
    const wide = guess(1, "lion", "الأسد");
    renderScreen(
      baseState({
        columnsJson: JSON.stringify(columns),
        rowsJson: JSON.stringify([
          {
            ...wide,
            cells: [
              ...wide.cells,
              {
                column: "speed",
                value: "fast",
                labelAr: "سريع",
                verdict: "lower",
              },
            ],
          },
        ]),
      }),
    );
    const headers = screen
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toEqual([
      "التخمين",
      "الفئة",
      "الأكل",
      "البيئة",
      "الوزن",
      "الأرجل",
      "السرعة",
    ]);
    const speed = screen.getByTestId("qassa-athar-cell-1-speed");
    expect(speed).toHaveTextContent("أقل من سريع");
    expect(speed).toHaveTextContent("السرعة المخفي أقل");
  });

  it("keeps a timed-out turn as a row, so the guess number still counts", () => {
    renderScreen();
    const row = screen.getByTestId("qassa-athar-row-2");
    expect(row).toHaveAttribute("data-kind", "timeout");
    expect(row).toHaveTextContent("صقور الرياض");
    expect(row).toHaveTextContent("خلص وقتهم");
  });

  it("shows whose turn it is and never names the hidden animal mid-round", () => {
    renderScreen();
    expect(screen.getByTestId("qassa-athar-turn-row")).toHaveTextContent(
      "أسود الشمال يختارون...",
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "وش الحيوان المخفي؟",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "الجولة 1 من 3، التخمين 3 من 8",
    );
    expect(screen.getByText("القرار عند مُعاذ")).toBeInTheDocument();
    expect(screen.queryByText("الجمل")).not.toBeInTheDocument();
  });

  it("offers no way to guess from the shared screen", () => {
    renderScreen(baseState(), [SUBMIT]);
    expect(screen.queryByTestId("qassa-athar-search")).not.toBeInTheDocument();
    expect(screen.queryByTestId("qassa-athar-submit")).not.toBeInTheDocument();
  });

  it("headlines a guess that just landed while its row turns over", () => {
    renderScreen(
      baseState({
        rowsJson: JSON.stringify([guess(1, "lion", "الأسد")]),
        guessNumber: 2,
        activeTeamId: B,
        // The turn's clock started a second ago.
        deadlineAt: "2026-12-11T18:01:09.000Z",
      }),
    );
    expect(screen.getByTestId("qassa-athar-tv-guess")).toBeInTheDocument();
    expect(screen.getByTestId("play-title")).toHaveTextContent("خمّنوا الأسد!");
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "باقي الأكل، البيئة، الوزن والأرجل",
    );
    expect(screen.getByText("مو هي")).toBeInTheDocument();
    expect(screen.getByText("جاهم الدور")).toBeInTheDocument();
  });

  it("reveals the animal and the winner once the round is won", () => {
    renderScreen(wonState());
    expect(screen.getByTestId("play-title")).toHaveTextContent("الجمل!");
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "أسود الشمال عرفوه من التخمين 3، ولهم 3 نقاط",
    );
    expect(screen.getByTestId("qassa-athar-row-3")).toHaveAttribute(
      "data-correct",
      "true",
    );
    expect(screen.getByText("عرفوه!")).toBeInTheDocument();
  });

  it("moves to the next round only when the server allows it", () => {
    const { cmd } = renderScreen(wonState(), [ADVANCE]);
    const next = screen.getByTestId("navigator-next");
    expect(next).toHaveTextContent("الجولة 2");
    fireEvent.click(next);
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ commandType: "advance-qassa-athar" }),
    );
  });

  it("draws the way on still when the action is not available", () => {
    renderScreen(wonState());
    expect(screen.getByTestId("navigator-next").tagName).not.toBe("BUTTON");
  });

  it("says nobody found it, and what the animal was, when the eight guesses run out", () => {
    renderScreen(
      baseState({
        phase: "exhausted",
        deadlineAt: null,
        guessNumber: 8,
        revealJson: JSON.stringify({
          roundIndex: 0,
          outcome: "exhausted",
          animalId: "camel",
          nameAr: "الجمل",
          winnerTeamId: null,
          points: 0,
          guessesUsed: 8,
          answerCells: [
            { column: "class", value: "mammal", labelAr: "ثدييات", verdict: "match" },
            { column: "diet", value: "herbivore", labelAr: "ياكل نبات", verdict: "match" },
            { column: "habitat", value: "desert", labelAr: "صحراء", verdict: "match" },
            { column: "weightKg", value: 600, labelAr: "600 كجم", verdict: "match" },
            { column: "legs", value: 4, labelAr: "4", verdict: "match" },
          ],
        }),
      }),
    );
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "محد عرفه! الجمل",
    );
    expect(screen.getByTestId("play-subtitle")).toHaveTextContent(
      "ثدييات، ياكل نبات، صحراء، 600 كجم، 4 أرجل",
    );
    expect(screen.getAllByText("ما عرفوه")).toHaveLength(2);
  });
});

describe("the phone the decision sits with", () => {
  it("sums up what is known so far, as chips", () => {
    renderPhone(deciderState());
    const chips = screen.getByTestId("qassa-athar-chips");
    expect(chips).toHaveTextContent("ثدييات");
    expect(chips).toHaveTextContent("سهول أفريقيا");
    expect(chips).toHaveTextContent("أثقل من 190 كجم");
  });

  it("sends the chosen animal with the assignment it was given", () => {
    const { cmd } = renderPhone(deciderState());
    fireEvent.click(screen.getByTestId("qassa-athar-animal-camel"));
    expect(screen.getByTestId("qassa-athar-submit")).toHaveTextContent(
      "خمّنوا الجمل",
    );
    fireEvent.click(screen.getByTestId("qassa-athar-submit"));
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        roundId: "round-1",
        commandType: "submit-qassa-athar-guess",
        payload: { animalId: "camel", assignmentSequence: 7 },
      }),
    );
  });

  it("does not send a second guess on a second tap", () => {
    const { cmd } = renderPhone(deciderState());
    fireEvent.click(screen.getByTestId("qassa-athar-animal-camel"));
    fireEvent.click(screen.getByTestId("qassa-athar-submit"));
    fireEvent.click(screen.getByTestId("qassa-athar-submit"));
    expect(cmd).toHaveBeenCalledTimes(1);
  });

  it("sends nothing until an animal is chosen", () => {
    const { cmd } = renderPhone(deciderState());
    expect(screen.getByTestId("qassa-athar-submit")).toBeDisabled();
    expect(screen.getByTestId("qassa-athar-submit")).toHaveTextContent(
      "اختاروا حيوان",
    );
    fireEvent.click(screen.getByTestId("qassa-athar-submit"));
    expect(cmd).not.toHaveBeenCalled();
  });

  it("marks an animal already guessed and will not pick it", () => {
    renderPhone(deciderState());
    const lion = screen.getByTestId("qassa-athar-animal-lion");
    expect(lion).toBeDisabled();
    expect(lion).toHaveTextContent("اتخمّن قبل");
  });

  it("narrows the list as the name is typed, with or without «ال»", () => {
    renderPhone(deciderState());
    fireEvent.change(screen.getByTestId("qassa-athar-search"), {
      target: { value: "جمل" },
    });
    expect(screen.getByTestId("qassa-athar-animal-camel")).toBeInTheDocument();
    expect(
      screen.queryByTestId("qassa-athar-animal-eagle"),
    ).not.toBeInTheDocument();
  });

  it("cannot guess when the server has not offered the action", () => {
    renderPhone(deciderState(), "p-1", []);
    expect(screen.queryByTestId("qassa-athar-submit")).not.toBeInTheDocument();
  });
});

describe("the other phones", () => {
  it("shows a teammate the list without buttons, and who decides", () => {
    renderPhone(baseState({ actorTeamId: A, isAssignedActor: false }), "p-2");
    expect(screen.getByTestId("qassa-athar-decider")).toHaveTextContent(
      "القرار عند مُعاذ",
    );
    expect(screen.queryByTestId("qassa-athar-submit")).not.toBeInTheDocument();
    expect(screen.getByTestId("qassa-athar-animal-camel")).toBeDisabled();
  });

  it("tells the waiting team whose turn it is", () => {
    renderPhone(baseState({ actorTeamId: B, isAssignedActor: false }), "p-3");
    expect(screen.getByTestId("qassa-athar-phone-wait")).toHaveTextContent(
      "الدور على أسود الشمال",
    );
    expect(screen.getByTestId("qassa-athar-phone-wait")).toHaveTextContent(
      "فكروا في تخمينكم الجاي",
    );
    expect(screen.queryByTestId("qassa-athar-search")).not.toBeInTheDocument();
  });

  it("shows the reveal on the phone too", () => {
    renderPhone(wonState({ actorTeamId: B, isAssignedActor: false }), "p-3");
    expect(screen.getByTestId("ryo-phone-after")).toHaveTextContent("الجمل!");
  });
});

describe("reading the projected state", () => {
  it("survives a state with nothing in it", () => {
    const view = readQassaAtharView({});
    expect(view.rows).toEqual([]);
    expect(view.clues).toEqual([]);
    expect(view.animals).toEqual([]);
    expect(view.reveal).toBeUndefined();
  });

  it("survives malformed JSON without throwing", () => {
    const view = readQassaAtharView({ rowsJson: "{", cluesJson: "nope" });
    expect(view.rows).toEqual([]);
    expect(view.clues).toEqual([]);
  });
});

describe("the helpers", () => {
  it("words each kind of clue", () => {
    expect(qassaAtharClueText(CLUES[0] as never, COLUMNS)).toBe("ثدييات");
    expect(qassaAtharClueText(CLUES[1] as never, COLUMNS)).toBe("مو سهول أفريقيا");
    // A diet label is a verb phrase: it is negated with «ما», not «مو».
    for (const [value, labelAr] of [
      ["carnivore", "ياكل لحم"],
      ["herbivore", "ياكل نبات"],
      ["omnivore", "ياكل لحم ونبات"],
    ]) {
      expect(
        qassaAtharClueText(
          { column: "diet", kind: "excluded", value, labelAr } as never,
          COLUMNS,
        ),
      ).toBe(`ما ${labelAr}`);
    }
    expect(
      qassaAtharClueText(
        {
          column: "class",
          kind: "excluded",
          value: "invertebrate",
          labelAr: "بدون عظم",
        } as never,
        COLUMNS,
      ),
    ).toBe("له عظم");
    // Any other class ruled out keeps «مو».
    expect(
      qassaAtharClueText(
        {
          column: "class",
          kind: "excluded",
          value: "bird",
          labelAr: "طيور",
        } as never,
        COLUMNS,
      ),
    ).toBe("مو طيور");
    expect(
      qassaAtharClueText(
        {
          column: "diet",
          kind: "confirmed",
          value: "herbivore",
          labelAr: "ياكل نبات",
        } as never,
        COLUMNS,
      ),
    ).toBe("ياكل نبات");
    expect(qassaAtharClueText(CLUES[2] as never, COLUMNS)).toBe(
      "الوزن أكثر من الأسد",
    );
    // A confirmed number is named by its column: «4» alone says nothing.
    expect(
      qassaAtharClueText(
        { column: "legs", kind: "confirmed", value: 4, labelAr: "4" },
        COLUMNS,
      ),
    ).toBe("الأرجل: 4");
    expect(
      qassaAtharClueText(
        {
          column: "legs",
          kind: "below",
          value: 8,
          labelAr: "8",
          animalId: "spider",
          animalNameAr: "العنكبوت",
        },
        COLUMNS,
      ),
    ).toBe("الأرجل أقل من العنكبوت");
  });

  it("treats hamza, taa marbuta and diacritics as the same letters", () => {
    expect(normalizeArabicSearch("الأَسَد")).toBe(
      normalizeArabicSearch("الاسد"),
    );
    expect(normalizeArabicSearch("زرافة")).toBe(normalizeArabicSearch("زرافه"));
  });

  it("finds an animal typed without «ال», names that start with it first", () => {
    expect(searchQassaAtharAnimals(ANIMALS, "زراف").map((a) => a.id)).toEqual([
      "giraffe",
    ]);
    expect(searchQassaAtharAnimals(ANIMALS, "")).toHaveLength(ANIMALS.length);
    expect(searchQassaAtharAnimals(ANIMALS, "س").map((a) => a.id)).toEqual([
      "lion",
      "eagle",
    ]);
  });

  it("finds an animal by another name it goes by, after names that start with it", () => {
    const animals = [
      { id: "zebra", nameAr: "الحمار الوحشي", aliasesAr: ["الزيبرا"] },
      { id: "zarzur", nameAr: "الزرزور" },
      { id: "walrus", nameAr: "الفظ" },
    ];
    expect(searchQassaAtharAnimals(animals, "زيبرا").map((a) => a.id)).toEqual([
      "zebra",
    ]);
    expect(searchQassaAtharAnimals(animals, "الز").map((a) => a.id)).toEqual([
      "zarzur",
      "zebra",
    ]);
    expect(searchQassaAtharAnimals(animals, "وحش").map((a) => a.id)).toEqual([
      "zebra",
    ]);
  });

  it("tightens the table as rows fill, so eight fit without scrolling", () => {
    expect(qassaAtharTableDensity(4)).toBe("roomy");
    expect(qassaAtharTableDensity(6)).toBe("snug");
    expect(qassaAtharTableDensity(8)).toBe("tight");
  });
});

describe("the batch-5 wording", () => {
  it("merges two weight bounds into one chip, and words legs", () => {
    const chips = qassaAtharChips([
      { column: "legs", kind: "confirmed", value: 4, labelAr: "4" },
      { column: "diet", kind: "excluded", value: "carnivore", labelAr: "ياكل لحم" },
      { column: "weightKg", kind: "above", value: 199, labelAr: "199 كجم", animalId: "lion", animalNameAr: "الأسد" },
      { column: "weightKg", kind: "below", value: 4000, labelAr: "4 طن", animalId: "elephant", animalNameAr: "الفيل" },
    ] as never);
    expect(chips.map((chip) => [chip.tone, chip.text])).toEqual([
      ["match", "4 أرجل"],
      ["miss", "لحم"],
      ["hint", "بين 199 كجم و4 طن"],
    ]);
    expect(qassaAtharLegsLabel(2)).toBe("رجلين");
    expect(qassaAtharLegsLabel(0)).toBe("بدون أرجل");
  });
});

import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Illustrative only — layout review, not verified content. */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const COLUMNS = [
  { key: "class", labelAr: "الفئة", kind: "categorical" },
  { key: "diet", labelAr: "الأكل", kind: "categorical" },
  { key: "habitat", labelAr: "البيئة", kind: "categorical" },
  { key: "weightKg", labelAr: "الوزن", kind: "numeric" },
  { key: "legs", labelAr: "الأرجل", kind: "numeric" },
];

type Verdict = "match" | "mismatch" | "higher" | "lower";
const cell = (
  column: string,
  value: string | number,
  labelAr: string,
  verdict: Verdict,
) => ({ column, value, labelAr, verdict });

const MAMMAL = cell("class", "mammal", "ثدييات", "match");
const HERB = cell("diet", "herbivore", "ياكل نبات", "match");
const SAVANNA = cell("habitat", "savanna", "سهول أفريقيا", "match");
const FOUR = cell("legs", 4, "4", "match");

const row = (
  guessNumber: number,
  teamId: string,
  animalId: string,
  nameAr: string,
  cells: ReturnType<typeof cell>[],
  correct = false,
) => ({ kind: "guess", guessNumber, teamId, animalId, nameAr, cells, correct });

const ROWS = [
  row(1, "team-a", "lion", "الأسد", [
    MAMMAL,
    cell("diet", "carnivore", "ياكل لحم", "mismatch"),
    SAVANNA,
    cell("weightKg", 199, "199 كجم", "higher"),
    FOUR,
  ]),
  row(2, "team-b", "ostrich", "النعامة", [
    cell("class", "bird", "طيور", "mismatch"),
    cell("diet", "omnivore", "ياكل لحم ونبات", "mismatch"),
    SAVANNA,
    cell("weightKg", 110, "110 كجم", "higher"),
    cell("legs", 2, "2", "higher"),
  ]),
  row(3, "team-a", "elephant", "الفيل", [
    MAMMAL,
    HERB,
    SAVANNA,
    cell("weightKg", 4000, "4 طن", "lower"),
    FOUR,
  ]),
  row(4, "team-b", "giraffe", "الزرافة", [
    MAMMAL,
    HERB,
    SAVANNA,
    cell("weightKg", 1200, "1.2 طن", "higher"),
    FOUR,
  ]),
];
const RHINO = row(
  5,
  "team-a",
  "rhino",
  "وحيد القرن",
  [MAMMAL, HERB, SAVANNA, cell("weightKg", 2300, "2.3 طن", "match"), FOUR],
  true,
);
const NONE_ROWS = [
  ...ROWS,
  row(5, "team-a", "zebra", "الحمار الوحشي", [
    MAMMAL,
    HERB,
    SAVANNA,
    cell("weightKg", 300, "300 كجم", "higher"),
    FOUR,
  ]),
  { kind: "timeout", guessNumber: 6, teamId: "team-b" },
  row(7, "team-a", "crocodile", "التمساح", [
    cell("class", "reptile", "زواحف", "mismatch"),
    cell("diet", "carnivore", "ياكل لحم", "mismatch"),
    cell("habitat", "freshwater", "أنهار وبحيرات", "mismatch"),
    cell("weightKg", 400, "400 كجم", "higher"),
    FOUR,
  ]),
  row(8, "team-b", "camel", "الجمل", [
    MAMMAL,
    HERB,
    cell("habitat", "desert", "صحراء", "mismatch"),
    cell("weightKg", 500, "500 كجم", "higher"),
    FOUR,
  ]),
];

/** What the table has told everyone after guesses 1–3. */
const CLUES_3 = [
  { column: "class", kind: "confirmed", value: "mammal", labelAr: "ثدييات" },
  { column: "diet", kind: "confirmed", value: "herbivore", labelAr: "ياكل نبات" },
  { column: "habitat", kind: "confirmed", value: "savanna", labelAr: "سهول أفريقيا" },
  { column: "legs", kind: "confirmed", value: 4, labelAr: "4" },
  {
    column: "weightKg",
    kind: "above",
    value: 199,
    labelAr: "199 كجم",
    animalId: "lion",
    animalNameAr: "الأسد",
  },
  {
    column: "weightKg",
    kind: "below",
    value: 4000,
    labelAr: "4 طن",
    animalId: "elephant",
    animalNameAr: "الفيل",
  },
];

const ANIMALS = [
  ["lion", "الأسد"],
  ["ostrich", "النعامة"],
  ["elephant", "الفيل"],
  ["giraffe", "الزرافة"],
  ["zebra", "الحمار الوحشي"],
  ["rhino", "وحيد القرن"],
  ["camel", "الجمل"],
  ["crocodile", "التمساح"],
  ["gorilla", "الغوريلا"],
  ["kangaroo", "الكنغر"],
  ["polar-bear", "الدب القطبي"],
  ["penguin", "البطريق"],
  ["octopus", "الأخطبوط"],
  ["wolf", "الذيب"],
  ["tiger", "النمر"],
  ["hyena", "الضبع"],
].map(([id, nameAr]) => ({ id, nameAr }));

const round = {
  id: "round-qassa-athar",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

const base = (rows: unknown[], over: ModeState = {}): ModeState => ({
  phase: "awaiting_guess",
  roundIndex: 0,
  roundCount: 3,
  guessNumber: rows.length + 1,
  maxGuesses: 8,
  pointsNow: rows.length < 3 ? 3 : rows.length < 6 ? 2 : 1,
  maxPoints: 3,
  activeTeamId: rows.length % 2 ? "team-b" : "team-a",
  deadlineAt: at(38_000),
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  columnsJson: JSON.stringify(COLUMNS),
  rowsJson: JSON.stringify(rows),
  cluesJson: JSON.stringify(rows.length >= 3 ? CLUES_3 : []),
  animalsJson: JSON.stringify(ANIMALS),
  totalsJson: JSON.stringify({ "team-a": 0, "team-b": 0 }),
  assignedParticipantId: rows.length % 2 ? "p-b1" : "p-a1",
  ...over,
});

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "الحيوانات" },
    activeRound: round,
    modeState,
    ...extra,
  }) as BenchRuntime;

/** Guess 4: team-b (Khaled) chooses after three rows. */
const table = (over: ModeState = {}) => base(ROWS.slice(0, 3), over);
/** The giraffe just landed: its row turns over, the turn passes to team-a. */
const guess = (over: ModeState = {}) =>
  base(ROWS, { deadlineAt: at(58_500), ...over });
/** Rhino found on guess 5: two points to team-a. */
const won = (over: ModeState = {}) =>
  base([...ROWS, RHINO], {
    phase: "won",
    guessNumber: 5,
    roundIndex: 0,
    deadlineAt: at(14_000),
    totalsJson: JSON.stringify({ "team-a": 2, "team-b": 0 }),
    revealJson: JSON.stringify({
      roundIndex: 0,
      outcome: "won",
      animalId: "rhino",
      nameAr: "وحيد القرن",
      winnerTeamId: "team-a",
      points: 2,
      guessesUsed: 5,
    }),
    ...over,
  });
/** Eight slots spent (one ran out of time) and nobody found the rhino. */
const none = (over: ModeState = {}) =>
  base(NONE_ROWS, {
    phase: "exhausted",
    guessNumber: 8,
    roundIndex: 0,
    deadlineAt: at(14_000),
    revealJson: JSON.stringify({
      roundIndex: 0,
      outcome: "exhausted",
      animalId: "rhino",
      nameAr: "وحيد القرن",
      winnerTeamId: null,
      points: 0,
      guessesUsed: 8,
      answerCells: [
        MAMMAL,
        HERB,
        SAVANNA,
        cell("weightKg", 2300, "2.3 طن", "match"),
        FOUR,
      ],
    }),
    ...over,
  });
/** The 3-2-1 count before the first table: «2» showing. */
const counting = (over: ModeState = {}) =>
  base([], {
    visibleFrom: at(1_700),
    deadlineAt: at(61_700),
    ...over,
  });

const NAVIGATOR = { teamId: "team-a", participantId: "p-a2", isCaptain: false };
const navigated = {
  availableActions: ["mode:advance-qassa-athar"],
  navigator: NAVIGATOR,
} as Partial<BenchRuntime>;

/** The deciding phone: its own turn, its own sequence. */
const decider = (modeState: ModeState) =>
  state(
    {
      ...modeState,
      actorTeamId: "team-b",
      isAssignedActor: true,
      ownAssignmentSequence: 4,
    },
    { availableActions: ["mode:submit-qassa-athar-guess"] },
  );

export const qassaAthar: MechanicBenchFixture = {
  modeKey: "qassa-athar",
  challengeKey: "qassa-athar",
  challengeName: "خمّن المخفي",
  requiresPhones: true,
  challenge: {
    table: state(table()),
    count: state(counting()),
    "count-before": state(counting({ visibleFrom: at(3_250) })),
    first: state(base([])),
    guess: state(guess()),
    // Guess 8: the last slot, worth one point.
    last: state(base(NONE_ROWS.slice(0, 7))),
    won: state(won(), navigated),
    none: state(none(), navigated),
  },
  phone: {
    count: {
      participantId: "p-a1",
      runtime: state(
        { ...counting(), actorTeamId: "team-a", isAssignedActor: true },
        { availableActions: ["mode:submit-qassa-athar-guess"] },
      ),
    },
    search: { participantId: "p-b1", runtime: decider(table()) },
    // Pick and type are the same screen after a tap or a few letters; the
    // headless check taps «وحيد القرن» or types «وح» here.
    pick: { participantId: "p-b1", runtime: decider(table()) },
    first: {
      participantId: "p-b1",
      runtime: decider(base([], { activeTeamId: "team-b", assignedParticipantId: "p-b1" })),
    },
    // Noura, Khaled's teammate: she reads the list, he decides.
    teammate: {
      participantId: "p-b2",
      runtime: state({ ...table(), actorTeamId: "team-b", isAssignedActor: false }),
    },
    wait: {
      participantId: "p-a1",
      runtime: state({ ...table(), actorTeamId: "team-a", isAssignedActor: false }),
    },
    // Khaled's giraffe just landed: on his phone, and on the next to guess.
    "guess-own": {
      participantId: "p-b1",
      runtime: state({ ...guess(), actorTeamId: "team-b", isAssignedActor: false }),
    },
    "guess-other": {
      participantId: "p-a1",
      runtime: state(
        { ...guess(), actorTeamId: "team-a", isAssignedActor: true, ownAssignmentSequence: 5 },
        { availableActions: ["mode:submit-qassa-athar-guess"] },
      ),
    },
    // Seven guesses on the table, one of them out of time.
    "wait-last": {
      participantId: "p-a1",
      runtime: state({
        ...base(NONE_ROWS.slice(0, 7), { deadlineAt: at(38_000) }),
        actorTeamId: "team-a",
        isAssignedActor: false,
      }),
    },
    "won-navigator": {
      participantId: "p-a2",
      runtime: state({ ...won(), actorTeamId: "team-a" }, navigated),
    },
    "won-other": {
      participantId: "p-b1",
      runtime: state({ ...won(), actorTeamId: "team-b" }, {
        navigator: NAVIGATOR,
      } as Partial<BenchRuntime>),
    },
    none: {
      participantId: "p-b1",
      runtime: state({ ...none(), actorTeamId: "team-b" }, {
        navigator: NAVIGATOR,
      } as Partial<BenchRuntime>),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      totals: { "team-a": 5, "team-b": 0 },
      rounds: [
        { roundIndex: 0, nameAr: "وحيد القرن", winnerTeamId: "team-a", points: 2, guessesUsed: 5, outcome: "won" },
        { roundIndex: 1, nameAr: "الأخطبوط", winnerTeamId: null, points: 0, guessesUsed: 8, outcome: "exhausted" },
        { roundIndex: 2, nameAr: "الجمل", winnerTeamId: "team-a", points: 3, guessesUsed: 3, outcome: "won" },
      ],
    },
  },
  resultVariants: {
    // Two each, and one nobody found.
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        totals: { "team-a": 2, "team-b": 2 },
        rounds: [
          { roundIndex: 0, nameAr: "وحيد القرن", winnerTeamId: "team-a", points: 2, guessesUsed: 5, outcome: "won" },
          { roundIndex: 1, nameAr: "الأخطبوط", winnerTeamId: null, points: 0, guessesUsed: 8, outcome: "exhausted" },
          { roundIndex: 2, nameAr: "الجمل", winnerTeamId: "team-b", points: 2, guessesUsed: 4, outcome: "won" },
        ],
      },
    },
  },
};

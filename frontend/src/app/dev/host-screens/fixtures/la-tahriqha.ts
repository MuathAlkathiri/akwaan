import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Illustrative only — layout review, not verified content. */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const round = {
  id: "round-bench-lat",
  sequence: 1,
  status: "active",
  createdAt: at(-60_000),
  updatedAt: at(-1_000),
};

// ── Typed: «كبسة دجاج», five hidden ingredients, the pantry ────────────────

const PANTRY = [
  { key: "rice", label: "رز", forms: ["رز", "أرز", "ارز"] },
  { key: "tomato", label: "طماطم", forms: ["طماطم", "بندورة", "طماطة"] },
  { key: "cardamom", label: "هيل", forms: ["هيل", "حبهان"] },
  { key: "onion", label: "بصل", forms: ["بصل"] },
  { key: "loomi", label: "لومي", forms: ["لومي", "ليمون أسود", "نومي"] },
  { key: "chicken", label: "دجاج", forms: ["دجاج", "فراخ"] },
  { key: "salt", label: "ملح", forms: ["ملح"] },
  { key: "olive", label: "زيتون", forms: ["زيتون"] },
  { key: "cinnamon", label: "قرفة", forms: ["قرفة", "دارسين"] },
  { key: "clove", label: "قرنفل", forms: ["قرنفل", "مسمار"] },
  { key: "zucchini", label: "قرع", forms: ["قرع", "كوسا"] },
  { key: "garlic", label: "ثوم", forms: ["ثوم"] },
  { key: "carrot", label: "جزر", forms: ["جزر"] },
  { key: "raisins", label: "زبيب", forms: ["زبيب"] },
];
const label = (key: string) =>
  PANTRY.find((entry) => entry.key === key)?.label ?? key;
const CORE = ["rice", "tomato", "cardamom", "onion", "loomi"];

const KABSA = { id: "dish-kabsa", dishName: "كبسة دجاج" };
const KABSA_REVEALED = {
  ...KABSA,
  dishNote: "طبق الجزيرة الأول",
  nameKeys: ["chicken"],
  ingredients: CORE.map((key) => ({ key, label: label(key) })),
};

const typed = (over: ModeState = {}): ModeState => ({
  inputMode: "typed",
  phase: "selecting",
  currentDishIndex: 0,
  dishCount: 3,
  minSelection: 3,
  maxSelection: 5,
  dishSeconds: 60,
  slotCount: 5,
  currentDishJson: JSON.stringify(KABSA),
  pantryChoicesJson: JSON.stringify(PANTRY),
  stapleKeysJson: JSON.stringify(["salt", "water", "oil"]),
  deadlineAt: at(42_000),
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  teamStatusJson: JSON.stringify({
    "team-a": { locked: true, committedCount: 4 },
    "team-b": { locked: false, committedCount: null },
  }),
  captainParticipantIdsJson: JSON.stringify({ "team-a": "p-a1", "team-b": "p-b2" }),
  totalsJson: JSON.stringify({ "team-a": 0, "team-b": 0 }),
  resultsJson: "[]",
  ...over,
});

const teamResult = (
  teamId: string,
  selected: string[],
  captainParticipantId: string,
) => {
  const correctIds = selected.filter((key) => CORE.includes(key));
  const wrongIds = selected.filter((key) => !CORE.includes(key));
  const understaffed = selected.length < 3;
  const burned = !understaffed && wrongIds.length > 0;
  const perfect = !burned && !understaffed && correctIds.length === 5;
  return {
    teamId,
    selected,
    correctIds,
    wrongIds,
    points: burned || understaffed ? 0 : perfect ? 7 : correctIds.length,
    burned,
    perfect,
    understaffed,
    lockReason: "manual",
    captainParticipantId,
    selectedLabels: Object.fromEntries(selected.map((key) => [key, label(key)])),
  };
};

/** Both teams locked: the picture, the slots and who wrote each. */
const typedReveal = (a: string[], b: string[], dishIndex = 1): ModeState => {
  const teams = [teamResult("team-a", a, "p-a1"), teamResult("team-b", b, "p-b2")];
  const totalsAfter = {
    "team-a": teams[0]!.points,
    "team-b": teams[1]!.points,
  };
  return typed({
    phase: "revealed",
    currentDishIndex: dishIndex,
    currentDishJson: JSON.stringify(KABSA_REVEALED),
    deadlineAt: at(14_000),
    teamStatusJson: JSON.stringify({
      "team-a": { locked: true, committedCount: a.length },
      "team-b": { locked: true, committedCount: b.length },
    }),
    totalsJson: JSON.stringify(totalsAfter),
    revealJson: JSON.stringify({
      dishIndex,
      contentItemId: KABSA.id,
      dishName: KABSA.dishName,
      correctIngredientIds: CORE,
      correctLabels: Object.fromEntries(CORE.map((key) => [key, label(key)])),
      teams,
      totalsAfter,
      resolutionReason: "both-locked",
      resolvedAt: at(-6_000),
    }),
  });
};

const BURN_A = ["rice", "tomato", "cardamom", "onion"];
const BURN_B = ["rice", "tomato", "cardamom", "olive"];
const FULL_A = [...CORE];
const FULL_B = ["rice", "tomato"];

/** The longest dish in the data: every true ingredient of a chicken biryani. */
const BIRYANI = [
  "كركم",
  "رز",
  "قرفة",
  "هيل",
  "كزبرة",
  "ورق غار",
  "زبادي",
  "زنجبيل",
  "شطة",
  "قرنفل",
  "جرام ماسالا",
  "نعناع",
  "كمون",
  "زعفران",
  "فلفل حار",
  "ليمون",
  "طماطم",
  "زبيب",
  "كزبرة ناشفة",
  "بابريكا",
  "جوزة الطيب",
  "حليب",
  "يانسون نجمي",
  "لوز",
  "جوز هند",
  "كاجو",
  "كاري",
  "مرق",
  "بطاطس",
  "ورق كاري",
  "صلصة طماطم",
  "لبن",
  "مكسرات",
];

/** A long dish revealed: `size` true ingredients, one team burnt or both safe. */
const longReveal = (size: number, burnt: boolean): ModeState => {
  const core = BIRYANI.slice(0, size);
  const result = (teamId: string, selected: string[], captainId: string) => {
    const correctIds = selected.filter((key) => core.includes(key));
    const wrongIds = selected.filter((key) => !core.includes(key));
    const perfect = !wrongIds.length && correctIds.length === 5;
    return {
      teamId,
      selected,
      correctIds,
      wrongIds,
      points: wrongIds.length ? 0 : perfect ? 7 : correctIds.length,
      burned: wrongIds.length > 0,
      perfect,
      understaffed: false,
      lockReason: "manual",
      captainParticipantId: captainId,
      selectedLabels: Object.fromEntries(selected.map((key) => [key, key])),
    };
  };
  const teams = [
    result("team-a", core.slice(0, 5), "p-a1"),
    result(
      "team-b",
      burnt ? [...core.slice(3, 6), "صلصة صويا"] : core.slice(3, 7),
      "p-b2",
    ),
  ];
  const totalsAfter = {
    "team-a": teams[0]!.points,
    "team-b": teams[1]!.points,
  };
  return typed({
    phase: "revealed",
    currentDishIndex: 1,
    slotCount: size,
    currentDishJson: JSON.stringify({
      id: "dish-biryani",
      dishName: "برياني دجاج",
      nameKeys: [],
      ingredients: core.map((key) => ({ key, label: key })),
    }),
    deadlineAt: at(14_000),
    totalsJson: JSON.stringify(totalsAfter),
    revealJson: JSON.stringify({
      dishIndex: 1,
      contentItemId: "dish-biryani",
      dishName: "برياني دجاج",
      correctIngredientIds: core,
      correctLabels: Object.fromEntries(core.map((key) => [key, key])),
      teams,
      totalsAfter,
      resolutionReason: "both-locked",
      resolvedAt: at(-6_000),
    }),
  });
};

const NAVIGATOR = { teamId: "team-b", participantId: "p-b2", isCaptain: false };
const navigated = {
  availableActions: ["mode:advance-la-tahriqha"],
  navigator: NAVIGATOR,
} as Partial<BenchRuntime>;
const notNavigator = { navigator: NAVIGATOR } as Partial<BenchRuntime>;

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "المطبخ العربي" },
    activeRound: round,
    modeState,
    ...extra,
  }) as BenchRuntime;

/** The deciding phone of the team still writing: Noura, team-b's قائد الطبق. */
const captain = (over: ModeState = {}) =>
  state(
    typed({
      actorTeamId: "team-b",
      isDishCaptain: true,
      ownSelectedJson: JSON.stringify(["rice", "tomato"]),
      deadlineAt: at(52_000),
      ...over,
    }),
    {
      availableActions: [
        "mode:select-la-tahriqha-ingredient",
        "mode:deselect-la-tahriqha-ingredient",
        "mode:lock-la-tahriqha-dish",
      ],
    },
  );

/** The 3-2-1 count before the first dish: «2» showing. */
const counting = (over: ModeState = {}) =>
  typed({
    visibleFrom: at(1_700),
    deadlineAt: at(61_700),
    teamStatusJson: JSON.stringify({
      "team-a": { locked: false, committedCount: null },
      "team-b": { locked: false, committedCount: null },
    }),
    ...over,
  });

// ── Cards: «المنسف», eight cards, unchanged play ───────────────────────────

/** Eight cards, some of them long names, five right and three wrong. */
const CARDS = [
  { localId: "c1", label: "أرز بسمتي طويل الحبة" },
  { localId: "x1", label: "معكرونة" },
  { localId: "c2", label: "لحم غنم" },
  { localId: "c3", label: "بصل مقلي" },
  { localId: "x2", label: "جبنة موتزاريلا مبشورة" },
  { localId: "c4", label: "لبن رائب" },
  { localId: "x3", label: "زيتون أسود" },
  { localId: "c5", label: "جميد كركي" },
];

const MANSAF = {
  id: "dish-mansaf",
  dishName: "المنسف الأردني بالجميد واللحم البلدي",
  dishNote: "الطبق الوطني الأردني، يقدّم في المناسبات والأعراس",
  ingredients: CARDS,
};

const cards = (over: ModeState = {}): ModeState => ({
  phase: "selecting",
  currentDishIndex: 1,
  dishCount: 3,
  minSelection: 3,
  maxSelection: 5,
  dishSeconds: 30,
  currentDishJson: JSON.stringify(MANSAF),
  deadlineAt: at(24_000),
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  teamStatusJson: JSON.stringify({
    "team-a": { locked: true, committedCount: 4 },
    "team-b": { locked: false, committedCount: null },
  }),
  captainParticipantIdsJson: JSON.stringify({ "team-a": "p-a1", "team-b": "p-b2" }),
  totalsJson: JSON.stringify({ "team-a": 4, "team-b": 0 }),
  resultsJson: "[]",
  ...over,
});

const cardsRevealed = cards({
  phase: "revealed",
  deadlineAt: at(14_000),
  teamStatusJson: JSON.stringify({
    "team-a": { locked: true, committedCount: 4 },
    "team-b": { locked: true, committedCount: 5 },
  }),
  totalsJson: JSON.stringify({ "team-a": 8, "team-b": 0 }),
  revealJson: JSON.stringify({
    dishIndex: 1,
    contentItemId: "dish-mansaf",
    dishName: MANSAF.dishName,
    correctIngredientIds: ["c1", "c2", "c3", "c4", "c5"],
    teams: [
      {
        teamId: "team-a",
        selected: ["c1", "c2", "c4", "c5"],
        correctIds: ["c1", "c2", "c4", "c5"],
        wrongIds: [],
        points: 4,
        burned: false,
        perfect: false,
        understaffed: false,
        lockReason: "manual",
        captainParticipantId: "p-a1",
      },
      {
        teamId: "team-b",
        selected: ["c1", "c2", "c3", "x2", "c5"],
        correctIds: ["c1", "c2", "c3", "c5"],
        wrongIds: ["x2"],
        points: 0,
        burned: true,
        perfect: false,
        understaffed: false,
        lockReason: "deadline",
        captainParticipantId: "p-b2",
      },
    ],
    totalsAfter: { "team-a": 8, "team-b": 0 },
    resolutionReason: "deadline",
    resolvedAt: at(-2_000),
  }),
});

const cardsCaptain = state(
  cards({
    actorTeamId: "team-b",
    isDishCaptain: true,
    ownSelectedJson: JSON.stringify(["c1", "c2", "x2"]),
  }),
  {
    availableActions: [
      "mode:select-la-tahriqha-ingredient",
      "mode:deselect-la-tahriqha-ingredient",
      "mode:lock-la-tahriqha-dish",
    ],
  },
);

export const laTahriqha: MechanicBenchFixture = {
  modeKey: "la-tahriqha",
  challengeKey: "la-tahriqha",
  challengeName: "لا تحرقها",
  requiresPhones: true,
  challenge: {
    // Typed: the dish under its lid, one team locked, the other writing.
    pick: state(typed()),
    count: state(counting()),
    "count-before": state(counting({ visibleFrom: at(3_250) })),
    // One wrong pick: the second team's dish burns.
    burn: state(typedReveal(BURN_A, BURN_B), navigated),
    // All five: the first team brings the whole dish.
    full: state(typedReveal(FULL_A, FULL_B), navigated),
    // Long dishes: the reveal on chips, at 11, 20 and the longest, 33.
    "long-11": state(longReveal(11, true), navigated),
    "long-20": state(longReveal(20, true), navigated),
    "long-33": state(longReveal(33, true), navigated),
    "long-33-safe": state(longReveal(33, false), navigated),
    // Cards (production today): the same frame, the eight cards.
    cards: state(cards()),
    "cards-revealed": state(cardsRevealed, navigated),
  },
  phone: {
    count: {
      participantId: "p-b2",
      runtime: state(
        counting({
          actorTeamId: "team-b",
          isDishCaptain: true,
          ownSelectedJson: "[]",
        }),
      ),
    },
    // Typing «قر»: the chosen on top, three suggestions under the box. The
    // headless check types into the box; the empty variant opens on it.
    pick: { participantId: "p-b2", runtime: captain() },
    // Nothing chosen yet: the box, open.
    empty: {
      participantId: "p-b2",
      runtime: captain({ ownSelectedJson: "[]" }),
    },
    // «ملح» picked: refused on the phone, the server's own words in gold.
    basic: { participantId: "p-b2", runtime: captain({ deadlineAt: at(47_000) }) },
    // «دجاج» picked: the server refuses it (`&refuse=…IN_DISH_NAME`).
    name: { participantId: "p-b2", runtime: captain({ deadlineAt: at(47_000) }) },
    // Four chosen, the keyboard down: «ضيف الخامس» and «ثبّتوا الطبق».
    ready: {
      participantId: "p-b2",
      runtime: captain({
        deadlineAt: at(22_000),
        ownSelectedJson: JSON.stringify(["rice", "tomato", "cardamom", "olive"]),
      }),
    },
    // Khaled, Noura's teammate: the same four, no buttons.
    mate: {
      participantId: "p-b1",
      runtime: state(
        typed({
          actorTeamId: "team-b",
          isDishCaptain: false,
          deadlineAt: at(22_000),
          ownSelectedJson: JSON.stringify(["rice", "tomato", "cardamom", "olive"]),
        }),
      ),
    },
    // Mohammed's team locked four; the other team still writing.
    wait: {
      participantId: "p-a1",
      runtime: state(
        typed({
          actorTeamId: "team-a",
          isDishCaptain: true,
          ownSelectedJson: JSON.stringify(["rice", "tomato", "cardamom", "onion"]),
        }),
      ),
    },
    burn: {
      participantId: "p-b1",
      runtime: state({ ...typedReveal(BURN_A, BURN_B), actorTeamId: "team-b" }, notNavigator),
    },
    "burn-navigator": {
      participantId: "p-b2",
      runtime: state({ ...typedReveal(BURN_A, BURN_B), actorTeamId: "team-b" }, navigated),
    },
    score: {
      participantId: "p-a1",
      runtime: state({ ...typedReveal(BURN_A, BURN_B), actorTeamId: "team-a" }, notNavigator),
    },
    full: {
      participantId: "p-a2",
      runtime: state({ ...typedReveal(FULL_A, FULL_B), actorTeamId: "team-a" }, notNavigator),
    },
    cards: { participantId: "p-b2", runtime: cardsCaptain },
    "cards-mate": {
      participantId: "p-b1",
      runtime: state(
        cards({
          actorTeamId: "team-b",
          isDishCaptain: false,
          ownSelectedJson: JSON.stringify(["c1", "c2", "x2"]),
        }),
      ),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 14, "team-b": 7 },
      burns: 1,
      perfectDishes: 1,
      dishes: [
        {
          dishName: "فلافل",
          teams: [
            { teamId: "team-a", points: 3, burned: false, perfect: false },
            { teamId: "team-b", points: 4, burned: false, perfect: false },
          ],
        },
        {
          dishName: "كبسة دجاج",
          teams: [
            { teamId: "team-a", points: 4, burned: false, perfect: false },
            { teamId: "team-b", points: 0, burned: true, perfect: false },
          ],
        },
        {
          dishName: "منسف",
          teams: [
            { teamId: "team-a", points: 7, burned: false, perfect: true },
            { teamId: "team-b", points: 3, burned: false, perfect: false },
          ],
        },
      ],
    },
  },
  resultVariants: {
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        mechanicTotals: { "team-a": 7, "team-b": 7 },
        dishes: [
          {
            dishName: "المنسف الأردني بالجميد واللحم البلدي",
            teams: [
              { teamId: "team-a", points: 7, burned: false, perfect: true },
              { teamId: "team-b", points: 3, burned: false, perfect: false },
            ],
          },
          {
            dishName: "كبسة دجاج",
            teams: [
              { teamId: "team-a", points: 0, burned: true, perfect: false },
              { teamId: "team-b", points: 4, burned: false, perfect: false },
            ],
          },
          {
            dishName: "ملوخية",
            teams: [
              { teamId: "team-a", points: 0, burned: true, perfect: false },
              { teamId: "team-b", points: 0, burned: true, perfect: false },
            ],
          },
        ],
      },
    },
  },
};

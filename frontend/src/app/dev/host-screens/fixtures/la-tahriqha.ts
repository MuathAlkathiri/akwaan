import type { MechanicBenchFixture } from "./types";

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

const DISH = {
  id: "dish-mansaf",
  dishName: "المنسف الأردني بالجميد واللحم البلدي",
  dishNote: "الطبق الوطني الأردني، يقدّم في المناسبات والأعراس",
  media: null,
  ingredients: CARDS,
};

const base = (over: Record<string, string | number | boolean | null> = {}) => ({
  phase: "selecting",
  currentDishIndex: 1,
  dishCount: 3,
  minSelection: 3,
  maxSelection: 5,
  dishSeconds: 30,
  currentDishJson: JSON.stringify(DISH),
  deadlineAt: "2026-12-15T18:00:24.000Z",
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

export const laTahriqha: MechanicBenchFixture = {
  modeKey: "la-tahriqha",
  challengeKey: "la-tahriqha",
  challengeName: "لا تحرقها",
  requiresPhones: true,
  challenge: {
    // The dish on the table, one team locked, the other still choosing.
    selecting: {
      status: "round-active",
      scope: { name: "المطبخ العربي" },
      modeState: base(),
    },
    // Both teams locked: the right cards, who burned and who cooked it full.
    revealed: {
      status: "round-active",
      modeState: base({
        phase: "revealed",
        teamStatusJson: JSON.stringify({
          "team-a": { locked: true, committedCount: 4 },
          "team-b": { locked: true, committedCount: 5 },
        }),
        totalsJson: JSON.stringify({ "team-a": 8, "team-b": 0 }),
        revealJson: JSON.stringify({
          dishIndex: 1,
          contentItemId: "dish-mansaf",
          dishName: DISH.dishName,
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
          resolvedAt: "2026-12-15T17:59:58.000Z",
        }),
      }),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 11, "team-b": 7 },
      burns: 2,
      perfectDishes: 1,
      dishes: [
        {
          dishName: "كبسة دجاج على الطريقة النجدية",
          teams: [
            { teamId: "team-a", points: 4, burned: false, perfect: false },
            { teamId: "team-b", points: 7, burned: false, perfect: true },
          ],
        },
        {
          dishName: "المنسف الأردني بالجميد واللحم البلدي",
          teams: [
            { teamId: "team-a", points: 4, burned: false, perfect: false },
            { teamId: "team-b", points: 0, burned: true, perfect: false },
          ],
        },
        {
          dishName: "الملوخية المصرية بالأرانب",
          teams: [
            { teamId: "team-a", points: 3, burned: false, perfect: false },
            { teamId: "team-b", points: 0, burned: true, perfect: false },
          ],
        },
      ],
    },
  },
};

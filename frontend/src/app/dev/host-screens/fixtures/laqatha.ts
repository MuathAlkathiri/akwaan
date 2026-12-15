import type { MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

const text = (order: number, ar: string) => ({
  order,
  value: 6 - order,
  modality: "text",
  text: { ar },
});
const CLUES = [
  text(1, "فيلم عن رجل يفقد ذاكرته القصيرة كل بضع دقائق، ويكتب الحقائق المهمة على جسده حتى لا ينساها"),
  {
    order: 2,
    value: 4,
    modality: "image",
    text: { ar: "لقطة من مشهد البداية" },
    // Served from `public/tutorial-media` by the bench's screenshot script.
    media: {
      type: "image",
      assets: [{ url: "/tutorial-media/bomb/cars/ford-mustang.jpg", altText: "لقطة من الفيلم" }],
    },
  },
  text(3, "القصة تُروى بالمقلوب: كل مشهد ينتهي حيث بدأ المشهد الذي قبله، والأبيض والأسود يمشي للأمام"),
  text(4, "من إخراج كريستوفر نولان، وصدر عام ألفين قبل ثلاثيته الشهيرة عن باتمان"),
  text(5, "اسمه بالعربي يعني «تذكار»"),
];

const base = (count: number, over: ModeState = {}): ModeState => ({
  phase: "revealing",
  currentQuestionIndex: 1,
  questionCount: 3,
  revealedClueCount: count,
  currentReward: 6 - count,
  cluesJson: JSON.stringify(CLUES.slice(0, count)),
  claimOwnerTeamId: null,
  failedTeamIdsJson: "[]",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  deadlineAt: "2026-12-15T18:00:08.000Z",
  ...over,
});

export const laqatha: MechanicBenchFixture = {
  modeKey: "laqatha",
  challengeKey: "laqatha",
  challengeName: "القطها",
  requiresPhones: true,
  challenge: {
    revealing: { status: "round-active", modeState: base(3) },
    // Densest: all five clues up while one team holds the answer.
    claiming: {
      status: "round-active",
      modeState: base(5, {
        phase: "claiming",
        claimOwnerTeamId: "team-b",
        failedTeamIdsJson: JSON.stringify(["team-a"]),
      }),
    },
    resolved: {
      status: "round-active",
      availableActions: ["mode:advance-laqatha"],
      modeState: base(4, {
        phase: "resolved",
        deadlineAt: null,
        revealJson: JSON.stringify({
          title: "ميمنتو (Memento)",
          winnerTeamId: "team-b",
          solvedAtClue: 4,
          points: { "team-a": 0, "team-b": 2 },
          failedTeamIds: ["team-a"],
          clues: CLUES.slice(0, 4),
          answers: { "team-a": "إنسبشن", "team-b": "ميمنتو" },
        }),
      }),
    },
  },
  result: {
    winnerTeamId: "team-b",
    details: {
      mechanicTotals: { "team-a": 3, "team-b": 6 },
      items: [
        { title: "العرّاب (The Godfather)", winnerTeamId: "team-a", solvedAtClue: 3 },
        { title: "ميمنتو (Memento)", winnerTeamId: "team-b", solvedAtClue: 4 },
        { title: "سيد الخواتم: عودة الملك", winnerTeamId: "team-b", solvedAtClue: 2 },
      ],
    },
  },
};

import type { MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const PROMPT = "من هو اللاعب المقصود؟";
const CLUES = [
  { order: 1, value: 5, text: "وُلد في مدينة صغيرة على الساحل الشرقي وبدأ مسيرته حارساً للمرمى قبل أن يتحوّل إلى الهجوم" },
  { order: 2, value: 4, text: "لعب في ثلاثة أندية سعودية مختلفة وحقق لقب الدوري مع كل واحد منها على الأقل مرة واحدة" },
  { order: 3, value: 3, text: "سجّل هدفاً شهيراً من منتصف الملعب في ديربي العاصمة ما زال يُعاد في البرامج الرياضية حتى اليوم" },
  { order: 4, value: 2, text: "شارك مع المنتخب في نسختين من كأس العالم وكان قائد الفريق في إحداهما" },
  { order: 5, value: 1, text: "اعتزل في عام 2015 وأصبح محللاً رياضياً معروفاً على شاشة قناة رياضية كبرى" },
];

const item = (count: number) =>
  JSON.stringify({ id: "one-clue-item-2", prompt: PROMPT, clues: CLUES.slice(0, count) });

const base = {
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  assignedParticipantIdsJson: JSON.stringify({ "team-a": "p-a2", "team-b": "p-b1" }),
  currentItemIndex: 1,
};

const round = {
  id: "round-one-clue",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:30.000Z",
};

export const oneClue: MechanicBenchFixture = {
  modeKey: "one-clue",
  challengeKey: "one-clue",
  challengeName: "بدليل واحد",
  requiresPhones: true,
  challenge: {
    // Two clues out, the clock running, nobody locked yet.
    "clue-2": {
      status: "round-active",
      scope: { name: "الدوري السعودي" },
      modeState: {
        ...base,
        currentItemJson: item(2),
        currentClueValue: 4,
        submissionStatusJson: JSON.stringify({ "team-a": false, "team-b": false }),
        eliminatedTeamIdsJson: JSON.stringify([]),
        phase: "clue",
        deadlineAt: "2026-12-15T18:00:06.000Z",
      },
      activeRound: round,
    },
    // All five clues out — the densest state — one team out, one locked.
    "clue-5": {
      status: "round-active",
      scope: { name: "الدوري السعودي" },
      modeState: {
        ...base,
        currentItemJson: item(5),
        currentClueValue: 1,
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": false }),
        eliminatedTeamIdsJson: JSON.stringify(["team-b"]),
        phase: "clue",
        deadlineAt: "2026-12-15T18:00:06.000Z",
      },
      activeRound: round,
    },
    reveal: {
      status: "round-active",
      scope: { name: "الدوري السعودي" },
      availableActions: ["mode:advance-one-clue-item"],
      modeState: {
        ...base,
        currentItemJson: item(5),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
        eliminatedTeamIdsJson: JSON.stringify(["team-b"]),
        phase: "revealed",
        revealedResultJson: JSON.stringify({
          correctAnswer: "محمد نور عبدالرحمن الشلهوب",
          clueNumber: 4,
          answers: { "team-a": "محمد الشلهوب", "team-b": "ياسر القحطاني" },
          statuses: { "team-a": "correct", "team-b": "wrong" },
          points: { "team-a": 2, "team-b": 0 },
        }),
      },
      activeRound: round,
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 6, "team-b": 3 },
      items: [
        { correctAnswer: "سامي الجابر", clueNumber: 2, points: { "team-a": 4, "team-b": 0 } },
        { correctAnswer: "محمد نور عبدالرحمن الشلهوب", clueNumber: 4, points: { "team-a": 2, "team-b": 0 } },
        { correctAnswer: "نادي الاتفاق في موسم 1982–1983", clueNumber: 3, points: { "team-a": 0, "team-b": 3 } },
      ],
    },
  },
};

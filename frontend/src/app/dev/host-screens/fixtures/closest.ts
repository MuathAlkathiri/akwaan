import type { MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const PROMPT =
  "كم عدد المتفرجين الذين حضروا المباراة الافتتاحية لكأس العالم 2022 في استاد البيت بالخور بين قطر والإكوادور؟";

const ITEM = {
  id: "closest-item-2",
  prompt: PROMPT,
  slider: { mode: "numeric-range", min: 40000, max: 80000, step: 100, unit: "متفرج" },
};

const VOICE_ITEM = {
  id: "closest-item-3",
  prompt: "قلّد صوت المعلّق وهو يصرخ بعد هدف الفوز في الدقيقة الأخيرة",
  slider: {
    mode: "voice-mimic",
    min: 0,
    max: 100,
    clipKind: "speech",
    maxRecordSeconds: 8,
    targetTranscript: "يا سلااام يا سلااام… هدف قاتل في الدقيقة التسعين!",
  },
};

const base = {
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  assignedParticipantIdsJson: JSON.stringify({ "team-a": "p-a1", "team-b": "p-b2" }),
  currentItemIndex: 1,
};

const round = {
  id: "round-closest",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

const items = [
  {
    itemIndex: 0,
    correctValue: 1987,
    answers: { "team-a": 1990, "team-b": 1979 },
    distances: { "team-a": 3, "team-b": 8 },
    winnerTeamId: "team-a",
    tie: false,
  },
  {
    itemIndex: 1,
    correctValue: 67372,
    answers: { "team-a": 61500, "team-b": 68800 },
    distances: { "team-a": 5872, "team-b": 1428 },
    winnerTeamId: "team-b",
    tie: false,
  },
  {
    itemIndex: 2,
    correctValue: 100,
    sliderMode: "voice-mimic",
    answers: { "team-a": 78, "team-b": 64 },
    distances: { "team-a": 22, "team-b": 36 },
    winnerTeamId: "team-a",
    tie: false,
    voiceComments: {
      "team-a": "النبرة قريبة جداً والحماس واضح، بس المدّ في «سلااام» كان أقصر من الأصل.",
      "team-b": "الكلمات صحيحة لكن الصوت هادئ أكثر من اللازم، المعلّق كان يصرخ بأعلى صوته.",
    },
  },
];

export const closest: MechanicBenchFixture = {
  modeKey: "closest",
  challengeKey: "closest",
  challengeName: "مين أقرب",
  requiresPhones: true,
  challenge: {
    // Question 2 with a running clock; one team has locked its estimate.
    question: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        ...base,
        currentItemJson: JSON.stringify(ITEM),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": false }),
        phase: "answering",
        deadlineAt: "2026-12-15T18:00:25.000Z",
      },
      activeRound: round,
    },
    // The same question revealed: both estimates against the true value.
    reveal: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        ...base,
        currentItemJson: JSON.stringify(ITEM),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
        phase: "revealed",
        revealedResultJson: JSON.stringify(items[1]),
      },
      activeRound: round,
    },
    // «تقليد الصوت» revealed, with both judge comments — the longest text.
    "voice-reveal": {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        ...base,
        currentItemIndex: 2,
        currentItemJson: JSON.stringify(VOICE_ITEM),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
        phase: "revealed",
        revealedResultJson: JSON.stringify(items[2]),
      },
      activeRound: round,
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      items,
      mechanicTotals: { "team-a": 2, "team-b": 1 },
    },
  },
};

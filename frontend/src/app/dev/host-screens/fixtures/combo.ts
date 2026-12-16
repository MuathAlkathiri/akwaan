import type { MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const PROMPT =
  "ما اسم النادي الذي فاز بأول نسخة من دوري أبطال آسيا بنظامها الجديد بعد إعادة تسميتها في موسم 2002–2003؟";

const base = {
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  chargesJson: JSON.stringify({ "team-a": "available", "team-b": "spent" }),
  runIndex: 0,
  questionsPerRun: 4,
  activeTeamId: "team-a",
  assignedParticipantId: "p-a1",
  isActiveTeam: false,
  isAssignedActor: false,
  questionPrompt: JSON.stringify(PROMPT),
};

const round = {
  id: "round-combo",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:00.000Z",
};

const resolved = (questionIndex: number, correct: boolean, earned: number) =>
  JSON.stringify({
    questionIndex,
    teamId: "team-a",
    submittedAnswer: correct ? "العين" : "الهلال",
    correctAnswer: "نادي العين الإماراتي",
    correct,
    resolvedBy: "answer",
    earned,
    // Long enough ago that the reveal hold is over, on any clock.
    resolvedAt: "2026-12-15T12:00:00.000Z",
  });

export const combo: MechanicBenchFixture = {
  modeKey: "combo",
  challengeKey: "combo",
  challengeName: "الكومبو",
  requiresPhones: true,
  challenge: {
    // Question 3 of the first run, two points at stake, clock running.
    question: {
      status: "round-active",
      scope: { name: "دوري أبطال آسيا" },
      modeState: {
        ...base,
        phase: "question",
        questionNumber: 3,
        questionStage: 3,
        unbankedPoints: 2,
        deadlineAt: "2026-12-15T18:00:24.000Z",
      },
      activeRound: round,
    },
    // Answered right: the team weighs cashing out against going on.
    decision: {
      status: "round-active",
      scope: { name: "دوري أبطال آسيا" },
      modeState: {
        ...base,
        phase: "decision",
        questionNumber: 3,
        questionStage: 3,
        unbankedPoints: 3,
        lastQuestionRevealJson: resolved(2, true, 1),
      },
      activeRound: round,
    },
    // The opponent's armed break surfaced and the team survived it.
    "break-reveal": {
      status: "round-active",
      scope: { name: "دوري أبطال آسيا" },
      modeState: {
        ...base,
        phase: "break-reveal",
        questionNumber: 4,
        questionStage: 4,
        unbankedPoints: 3,
        forcedQuestion: true,
        comboBreakRevealedByTeamId: "team-b",
        lastQuestionRevealJson: resolved(2, true, 1),
      },
      activeRound: round,
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      points: { "team-a": 4, "team-b": 0 },
      tie: false,
      runs: [
        { teamId: "team-a", bankedPoints: 4, questionsAnswered: 4, endedBy: "final-question", brokenByTeamId: null },
        { teamId: "team-b", bankedPoints: 0, questionsAnswered: 3, endedBy: "combo-break", brokenByTeamId: "team-a" },
      ],
    },
  },
};

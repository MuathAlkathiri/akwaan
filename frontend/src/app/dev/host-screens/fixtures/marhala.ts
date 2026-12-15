import type { MechanicBenchFixture } from "./types";

/** The shared-screen projection: no actor, so no team of its own. */
const shared = (over: Record<string, string | number | boolean | null> = {}) => ({
  phase: "difficulty-choice",
  activeTeamId: "team-a",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  positionsJson: JSON.stringify({ "team-a": 9, "team-b": 5 }),
  turnNumber: 7,
  availableDifficultiesJson: JSON.stringify(["easy", "medium", "hard"]),
  movementRangesJson: JSON.stringify({
    easy: { min: 1, max: 2 },
    medium: { min: 2, max: 4 },
    hard: { min: 4, max: 6 },
  }),
  actorTeamId: null,
  isActiveTeam: false,
  assignedParticipantId: "p-a2",
  isAssignedActor: false,
  ...over,
});

const PROMPT =
  "في أي سنة فاز المنتخب السعودي على الأرجنتين في افتتاح مشواره بكأس العالم في قطر؟";

export const marhala: MechanicBenchFixture = {
  modeKey: "marhala",
  challengeKey: "marhala",
  challengeName: "المرحلة",
  requiresPhones: true,
  challenge: {
    // The question on the board, four long choices and a running clock.
    question: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: shared({
        phase: "question",
        selectedDifficulty: "hard",
        possibleLandingsJson: JSON.stringify([13, 14, 15]),
        deadlineAt: "2026-12-15T18:00:27.000Z",
        questionPrompt: JSON.stringify({ ar: PROMPT }),
        questionOptionsJson: JSON.stringify([
          { id: "opt-a", label: { ar: "سنة ألفين واثنين وعشرين في دور المجموعات" } },
          { id: "opt-b", label: { ar: "سنة ألفين وثمانية عشر في روسيا" } },
          { id: "opt-c", label: { ar: "سنة ألف وتسعمئة وأربعة وتسعين في أمريكا" } },
          { id: "opt-d", label: { ar: "سنة ألفين وستة في ألمانيا" } },
        ]),
      }),
    },
    "difficulty-choice": {
      status: "round-active",
      modeState: shared(),
    },
    // The turn just resolved: a right answer that moved the token.
    reveal: {
      status: "round-active",
      modeState: shared({
        activeTeamId: "team-b",
        assignedParticipantId: "p-b1",
        turnNumber: 8,
        positionsJson: JSON.stringify({ "team-a": 13, "team-b": 5 }),
        lastTurnJson: JSON.stringify({
          turnNumber: 7,
          teamId: "team-a",
          difficulty: "hard",
          correct: true,
          resolvedBy: "answer",
          submittedOptionId: "opt-a",
          correctOptionId: "opt-a",
          correctAnswer: "سنة ألفين واثنين وعشرين في دور المجموعات",
          movement: 4,
          baseLanding: 13,
          tile: "normal",
          finalLanding: 13,
          resolvedAt: "2026-12-15T17:59:58.000Z",
        }),
      }),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      endedBy: "finish",
      positions: { "team-a": 16, "team-b": 11 },
      turnsPlayed: 14,
    },
  },
};

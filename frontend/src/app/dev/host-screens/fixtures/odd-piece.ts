import type { MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Served from `public/tutorial-media` through the API origin by the bench's screenshot script. */
const picture = (url: string) => ({
  width: 960,
  height: 639,
  orientation: "landscape",
  media: { type: "image", assets: [{ url }] },
});
const MODIFIED = picture("/tutorial-media/odd-piece-v2/mustang-modified.png");
const ORIGINAL = picture("/tutorial-media/odd-piece-v2/mustang-original.jpg");

const base = (over: ModeState = {}): ModeState => ({
  phase: "open",
  currentPuzzleIndex: 1,
  puzzleCount: 3,
  prompt: "وين القطعة الدخيلة على هذي السيارة؟",
  modifiedImageJson: JSON.stringify(MODIFIED),
  canClaim: false,
  canSelect: false,
  attemptUsed: false,
  deadlineAt: "2026-12-15T18:00:30.000Z",
  attemptsJson: "[]",
  ...over,
});

export const oddPiece: MechanicBenchFixture = {
  modeKey: "odd-piece",
  challengeKey: "odd-piece",
  challengeName: "القطعة الدخيلة",
  requiresPhones: true,
  challenge: {
    open: { status: "round-active", modeState: base() },
    // Densest: one team already missed, the other holds the tap.
    answering: {
      status: "round-active",
      modeState: base({
        phase: "answering",
        answerOwnerTeamId: "team-b",
        deadlineAt: "2026-12-15T18:00:05.000Z",
        attemptsJson: JSON.stringify([
          { teamId: "team-a", correct: false, outcome: "wrong" },
        ]),
      }),
    },
    revealed: {
      status: "round-active",
      availableActions: ["mode:advance-odd-piece-hotspot"],
      modeState: base({
        phase: "revealed",
        deadlineAt: null,
        attemptsJson: JSON.stringify([
          { teamId: "team-a", correct: false, outcome: "wrong" },
          { teamId: "team-b", correct: true, outcome: "correct" },
        ]),
        revealJson: JSON.stringify({
          originalImage: ORIGINAL,
          targetVehicleLabel: "Ford Mustang GT 2024",
          intruderVehicleLabel: "Mercedes-AMG GT 63 S E Performance",
          intruderPartLabel: "المصباح الأمامي مع إطار الشبك الجانبي",
          hotspot: {
            polygon: [
              { x: 0.18, y: 0.42 },
              { x: 0.32, y: 0.42 },
              { x: 0.32, y: 0.56 },
              { x: 0.18, y: 0.56 },
            ],
            tolerance: 0.01,
          },
        }),
        resultJson: JSON.stringify({
          winnerTeamId: "team-b",
          tie: false,
          points: { "team-a": 0, "team-b": 1 },
        }),
      }),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      points: { "team-a": 2, "team-b": 1 },
      puzzles: [
        { puzzleIndex: 0, winnerTeamId: "team-a" },
        { puzzleIndex: 1, winnerTeamId: "team-b" },
        { puzzleIndex: 2, winnerTeamId: "team-a" },
      ],
    },
  },
};

import type { MechanicBenchFixture } from "./types";

/** Served by the dev server itself, so `getMediaUrl` leaves it alone. */
const MEDIA = "http://localhost:3477/tutorial-media/bomb";

type Cells = Array<"team-a" | "team-b" | null>;
const board = (cells: Cells, markOrder: Record<string, number[]>) => ({
  cells,
  markOrder,
});

/** Three marks each, so the next move slides the oldest one. */
const FULL = board(
  ["team-a", "team-b", null, null, "team-a", "team-b", "team-b", "team-a", null],
  { "team-a": [0, 4, 7], "team-b": [1, 5, 6] },
);
const MID = board(
  ["team-a", "team-b", null, null, "team-a", "team-b", "team-b", null, null],
  { "team-a": [0, 4], "team-b": [1, 5, 6] },
);
const WON = board(
  ["team-b", "team-a", null, "team-b", "team-a", null, null, "team-a", "team-b"],
  { "team-a": [1, 4, 7], "team-b": [0, 3, 8] },
);

/**
 * Moving XO's runtime projects nested objects (`board`, `question`) straight
 * into `modeState`, so the flat contract type is bypassed here on purpose.
 */
const state = (value: Record<string, unknown>) =>
  value as unknown as Record<string, string | number | boolean | null>;

const base = {
  activeTeamId: "team-b",
  successfulMoveCount: 5,
  decisivePhase: false,
  pendingMove: false,
  questionsPresented: 6,
  assignedParticipantId: "p-b2",
  isAssignedActor: false,
};

export const movingXo: MechanicBenchFixture = {
  modeKey: "moving-xo",
  challengeKey: "moving-xo",
  challengeName: "إكس أو المتحرك",
  requiresPhones: true,
  challenge: {
    // A picture question with four long choices; team-b's oldest mark is
    // about to move.
    answering: {
      status: "round-active",
      scope: { name: "دوري أبطال أوروبا" },
      modeState: state({
        ...base,
        phase: "answering",
        board: MID,
        deadlineAt: "2026-12-15T18:00:22.000Z",
        question: {
          contentItemId: "xo-item-6",
          scopeId: "scope-0-2",
          answerMode: "multiple_choice",
          prompt: { ar: "هذا الملعب هو بيت أي نادٍ إنجليزي عريق في دوري أبطال أوروبا؟" },
          media: {
            type: "image",
            assets: [{ url: `${MEDIA}/football/anfield.jpg`, altText: "ملعب كرة قدم" }],
          },
          options: [
            { id: "a", label: { ar: "ليفربول" } },
            { id: "b", label: { ar: "مانشستر يونايتد" } },
            { id: "c", label: { ar: "توتنهام هوتسبير" } },
            { id: "d", label: { ar: "نيوكاسل يونايتد" } },
          ],
        },
      }),
    },
    // Text-only question, the longest prompt shape.
    "answering-text": {
      status: "round-active",
      scope: { name: "أساطير الكرة" },
      modeState: state({
        ...base,
        phase: "answering",
        board: MID,
        deadlineAt: "2026-12-15T18:00:22.000Z",
        question: {
          contentItemId: "xo-item-7",
          scopeId: "scope-0-3",
          answerMode: "match",
          prompt: {
            ar: "مين اللاعب اللي فاز بالكرة الذهبية ثلاث مرات متتالية في الثمانينات مع يوفنتوس الإيطالي؟",
          },
          media: { type: "none", assets: [] },
          options: [],
        },
      }),
    },
    placement: {
      status: "round-active",
      modeState: state({
        ...base,
        activeTeamId: "team-a",
        assignedParticipantId: "p-a1",
        phase: "placement",
        board: FULL,
        deadlineAt: "2026-12-15T18:00:10.000Z",
      }),
    },
    won: {
      status: "round-active",
      modeState: state({
        ...base,
        activeTeamId: "team-a",
        phase: "completed",
        outcome: "win",
        winningTeamId: "team-a",
        board: WON,
      }),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      endedBy: "win",
      board: WON,
    },
  },
};

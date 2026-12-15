import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import type { MechanicBenchFixture } from "./types";

type ActiveRound = NonNullable<GameplayRuntimeSnapshot["activeRound"]>;

/** Illustrative only — layout review, not verified content. */
const ITEM = {
  id: "ryo-item-2",
  prompt:
    "في نهائي كأس العالم 2022 بين الأرجنتين وفرنسا، كم هدفاً سجّل كيليان مبابي خلال الوقت الأصلي والإضافي معاً قبل ركلات الترجيح؟",
  answerMode: "multiple_choice",
  options: [
    { id: "o1", label: "هدف واحد" },
    { id: "o2", label: "هدفان" },
    { id: "o3", label: "ثلاثة أهداف" },
    { id: "o4", label: "أربعة أهداف" },
  ],
};

const round = (
  interaction: Record<string, unknown>,
  phase: string,
): ActiveRound =>
  ({
  id: "round-ryo",
  sequence: 1,
  status: "active" as const,
  modeState: { phase, answeringTeamId: "team-a", opposingTeamId: "team-b" },
  transitionRevision: 3,
  createdAt: "2026-12-15T17:59:50.000Z",
  startedAt: "2026-12-15T17:59:50.000Z",
  interaction: {
    id: "interaction-ryo-2",
    revision: 3,
    prompt: {
      id: "prompt-ryo-2",
      type: "ryo.item",
      schemaVersion: 1,
      payload: {
        itemJson: JSON.stringify(ITEM),
        actorRole: "spectator",
        isAssignedActor: false,
        answererParticipantId: "p-a2",
        deciderParticipantId: "p-b1",
      },
      visibleFrom: "2026-12-15T17:59:50.000Z",
      deadlineAt: "2026-12-15T18:00:08.000Z",
      metadata: {},
    },
    submissions: [],
    ...interaction,
  },
  }) as unknown as ActiveRound;

const OUTCOME = {
  correct: false,
  selectedAnswer: "هدفان",
  correctAnswer: "ثلاثة أهداف",
  decision: "trust",
  readMatchedOutcome: true,
  itemIndex: 1,
  answeringTeamId: "team-a",
  opposingTeamId: "team-b",
};

export const readYourOpponent: MechanicBenchFixture = {
  modeKey: "read-your-opponent",
  challengeKey: "read-your-opponent",
  challengeName: "اقرأ خصمك",
  requiresPhones: true,
  challenge: {
    // Question 2 with a running blind window; the answering side has locked.
    question: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: { phase: "collecting", currentItemIndex: 1 },
      activeRound: round(
        {
          status: "open",
          submissions: [
            {
              id: "s-1",
              status: "accepted",
              payload: { kind: "answer" },
              receivedAt: "2026-12-15T17:59:56.000Z",
            },
          ],
        },
        "collecting",
      ),
    },
    // The held reveal, every beat landed.
    reveal: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        phase: "between_items",
        currentItemIndex: 1,
        revealEndsAt: "2026-12-15T18:00:06.000Z",
        resultsJson: JSON.stringify([
          {
            itemScoreEventsJson: JSON.stringify([
              { teamId: "team-b", delta: 1, createdAt: "2026-12-15T12:00:00.000Z" },
            ]),
          },
        ]),
      },
      availableActions: ["mode:advance-ryo-item"],
      activeRound: round(
        { status: "resolved", outcome: { type: "ryo.outcome", schemaVersion: 1, payload: OUTCOME, completionReason: "all-submitted" } },
        "between_items",
      ),
    },
  },
  result: {
    winnerTeamId: "team-b",
    details: {
      itemsPlayed: 3,
      mechanicTotals: { "team-a": 0, "team-b": 2 },
      items: [
        {
          itemIndex: 0,
          prompt: "من هو الهدّاف التاريخي لمنتخب الأرجنتين في جميع البطولات الرسمية والودية حتى نهاية 2024؟",
          answeringTeamId: "team-b",
          answererParticipantId: "p-b2",
          selectedAnswer: "ليونيل ميسي",
          correctAnswer: "ليونيل ميسي",
          correct: true,
          opposingTeamId: "team-a",
          deciderParticipantId: "p-a1",
          decision: "steal",
          mechanicPoints: [{ teamId: "team-a", points: 1 }],
        },
        {
          itemIndex: 1,
          prompt: ITEM.prompt,
          answeringTeamId: "team-a",
          answererParticipantId: "p-a2",
          selectedAnswer: "هدفان",
          correctAnswer: "ثلاثة أهداف",
          correct: false,
          opposingTeamId: "team-b",
          deciderParticipantId: "p-b1",
          decision: "trust",
          mechanicPoints: [{ teamId: "team-b", points: 1 }],
        },
        {
          itemIndex: 2,
          prompt: "كم عدد المنتخبات العربية التي تأهلت إلى دور الـ16 في مونديال قطر 2022؟",
          answeringTeamId: "team-b",
          answererParticipantId: "p-b1",
          selectedAnswer: "منتخب واحد",
          correctAnswer: "منتخب واحد",
          correct: true,
          opposingTeamId: "team-a",
          deciderParticipantId: "p-a2",
          decision: "trust",
          mechanicPoints: [
            { teamId: "team-a", points: -1 },
            { teamId: "team-b", points: 1 },
          ],
        },
      ],
    },
  },
};

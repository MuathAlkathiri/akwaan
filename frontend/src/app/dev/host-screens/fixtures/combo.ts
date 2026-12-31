import type { BenchRuntime, MechanicBenchFixture, PhoneBenchState } from "./types";

/** Illustrative only — layout review, not verified content. */
const PROMPT = "مين القمر العلوي الثاني اللي جليده قتل كاناي أخت شينوبو؟";
const LONG_PROMPT =
  "ما اسم النادي الذي فاز بأول نسخة من دوري أبطال آسيا بنظامها الجديد بعد إعادة تسميتها في موسم 2002–2003؟";
const PICTURE_PROMPT = "وش اسم هذا الملعب؟";
const PICTURE = JSON.stringify({
  type: "image",
  url: "http://localhost:3138/tutorial-media/bomb/football/anfield.jpg",
  altText: "صورة ملعب",
});
const CHOICES = JSON.stringify(
  [
    ["itachi", "إيتاتشي"],
    ["doma", "دوما"],
    ["akaza", "أكازا"],
    ["sanemi", "سانيمي"],
    ["san-siro", "سان سيرو"],
    ["st-james", "سانت جيمس بارك"],
    ["bernabeu", "سانتياغو برنابيو"],
  ].map(([key, label]) => ({ key, label, forms: [label] })),
);

const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const base = {
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  chargesJson: JSON.stringify({ "team-a": "available", "team-b": "available" }),
  runIndex: 0,
  questionsPerRun: 4,
  activeTeamId: "team-a",
  assignedParticipantId: "p-a1",
  isActiveTeam: false,
  isAssignedActor: false,
  questionPrompt: JSON.stringify(PROMPT),
  answerInput: "autocomplete",
  answerChoicesJson: CHOICES,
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
    submittedAnswer: correct ? "دوما" : "أكازا",
    correctAnswer: "دوما",
    correct,
    resolvedBy: "answer",
    earned,
    // Long enough ago that the reveal hold is over, on any clock.
    resolvedAt: "2026-12-15T12:00:00.000Z",
  });

/** Resolved this moment, so its beat is still on. */
const beat = (correct: boolean) => ({
  lastQuestionRevealJson: JSON.stringify({
    ...JSON.parse(resolved(2, correct, correct ? 1 : 0)),
    resolvedAt: at(0),
  }),
});

const NAVIGATOR = { teamId: "team-b", participantId: "p-b1", isCaptain: true };

function state(
  extra: Record<string, unknown>,
  options: { availableActions?: string[]; navigator?: unknown; scope?: string } = {},
): BenchRuntime {
  return {
    status: "round-active",
    scope: { name: options.scope ?? "قاتل الشياطين" },
    modeState: { ...base, ...extra },
    activeRound: round,
    ...(options.availableActions ? { availableActions: options.availableActions } : {}),
    ...(options.navigator !== undefined ? { navigator: options.navigator } : {}),
  } as BenchRuntime;
}

/** Question 3 of the first run, two points at stake, 42 seconds left. */
const question = (extra: Record<string, unknown> = {}) =>
  ({
    phase: "question",
    questionNumber: 3,
    questionStage: 3,
    unbankedPoints: 2,
    deadlineAt: at(42_000),
    ...extra,
  });
const picture = {
  questionPrompt: JSON.stringify(PICTURE_PROMPT),
  questionMediaJson: PICTURE,
};
const decision = {
  phase: "decision",
  questionNumber: 3,
  questionStage: 3,
  unbankedPoints: 3,
  deadlineAt: at(14_000),
  lastQuestionRevealJson: resolved(2, true, 1),
};
const trap = {
  phase: "break-reveal",
  questionNumber: 3,
  questionStage: 3,
  unbankedPoints: 3,
  deadlineAt: at(8_000),
  comboBreakRevealedByTeamId: "team-b",
  chargesJson: JSON.stringify({ "team-a": "available", "team-b": "spent" }),
  lastQuestionRevealJson: resolved(2, true, 1),
};
const handOver = (run: Record<string, unknown>) => ({
  phase: "run-complete",
  runIndex: 1,
  questionNumber: 1,
  activeTeamId: "team-b",
  assignedParticipantId: "p-b1",
  unbankedPoints: 0,
  deadlineAt: at(18_000),
  runResultsJson: JSON.stringify([
    { teamId: "team-a", runIndex: 0, endedAt: at(-2_000), ...run },
  ]),
});
const fall = handOver({
  bankedPoints: 0,
  questionsAnswered: 4,
  endedBy: "combo-break",
  brokenByTeamId: null,
});
const bank = handOver({
  bankedPoints: 3,
  questionsAnswered: 3,
  endedBy: "cash-out",
  brokenByTeamId: null,
});

/** A phone of `participantId`'s team, with what the server tells it. */
const phone = (
  participantId: string,
  extra: Record<string, unknown>,
  options: { availableActions?: string[]; navigator?: unknown; scope?: string } = {},
): PhoneBenchState => ({ participantId, runtime: state(extra, options) });

const playing = { isActiveTeam: true, actorTeamId: "team-a" };
const holder = { ...playing, isAssignedActor: true, ownAssignmentSequence: 3 };
const other = {
  isActiveTeam: false,
  actorTeamId: "team-b",
  breakHolderParticipantId: "p-b1",
};

export const combo: MechanicBenchFixture = {
  modeKey: "combo",
  challengeKey: "combo",
  challengeName: "الكومبو",
  requiresPhones: true,
  challenge: {
    question: state(question()),
    "question-long": state(question({ questionPrompt: JSON.stringify(LONG_PROMPT) }), {
      scope: "دوري أبطال آسيا",
    }),
    "question-image": state(question(picture), { scope: "أبطال أوروبا" }),
    "question-forced": state(
      question({
        questionNumber: 4,
        questionStage: 4,
        unbankedPoints: 3,
        forcedQuestion: true,
        comboBreakRevealedByTeamId: "team-b",
        chargesJson: JSON.stringify({ "team-a": "available", "team-b": "spent" }),
      }),
    ),
    decision: state(decision),
    "break-reveal": state(trap),
    fall: state(fall, { navigator: NAVIGATOR }),
    bank: state(bank, { navigator: NAVIGATOR }),
    // The host's screen may press the hand-over itself.
    "bank-host": state(bank, {
      navigator: NAVIGATOR,
      availableActions: ["mode:advance-combo-run"],
    }),
    count: state(
      question({ questionNumber: 1, questionStage: 1, unbankedPoints: 0, visibleFrom: at(1_700), deadlineAt: at(61_700) }),
    ),
  },
  phone: {
    // The holder of the question.
    question: phone("p-a1", question(holder), {
      availableActions: ["mode:submit-combo-answer"],
    }),
    "question-image": phone("p-a1", question({ ...holder, ...picture }), {
      availableActions: ["mode:submit-combo-answer"],
      scope: "أبطال أوروبا",
    }),
    // A teammate: the same question, still.
    "question-teammate": phone("p-a2", question(playing)),
    // The other team's phone holding «ورّطوهم».
    trick: phone("p-b1", question({ ...other, isBreakHolder: true, canArmComboBreak: true }), {
      availableActions: ["mode:arm-combo-break"],
    }),
    "trick-teammate": phone("p-b2", question({ ...other, canArmComboBreak: true })),
    "trick-armed": phone(
      "p-b1",
      question({
        ...other,
        isBreakHolder: true,
        ownComboBreakArmed: true,
        chargesJson: JSON.stringify({ "team-a": "available", "team-b": "spent" }),
      }),
    ),
    decision: phone("p-a1", { ...decision, ...holder }, {
      availableActions: ["mode:cash-out-combo", "mode:continue-combo"],
    }),
    "decision-teammate": phone("p-a2", { ...decision, ...playing }),
    "decision-other": phone("p-b1", { ...decision, ...other }),
    forced: phone("p-a1", { ...trap, ...holder }, {
      availableActions: ["mode:continue-combo"],
    }),
    "forced-other": phone("p-b1", { ...trap, ...other }),
    // The hand-over: the next team's captain starts its run.
    "fall-navigator": phone("p-b1", { ...fall, isActiveTeam: true, actorTeamId: "team-b" }, {
      navigator: NAVIGATOR,
      availableActions: ["mode:advance-combo-run"],
    }),
    "bank-played": phone("p-a1", { ...bank, isActiveTeam: false, actorTeamId: "team-a" }, {
      navigator: NAVIGATOR,
    }),
    // The beat after an answer, held open (the bench's clock stands still).
    beat: phone("p-a1", { ...decision, ...holder, ...beat(true) }),
    "beat-wrong": phone("p-a1", { ...decision, ...holder, ...beat(false) }),
    "beat-other": phone("p-b1", { ...decision, ...other, ...beat(false) }),
    // The player whose run fell, with the answer it missed.
    "fall-miss": phone(
      "p-a1",
      {
        ...fall,
        isActiveTeam: false,
        actorTeamId: "team-a",
        lastQuestionRevealJson: resolved(3, false, 0),
      },
      { navigator: NAVIGATOR },
    ),
    count: phone("p-a1", question({ ...holder, questionNumber: 1, unbankedPoints: 0, visibleFrom: at(1_700) })),
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      points: { "team-a": 3, "team-b": 0 },
      tie: false,
      runs: [
        { teamId: "team-a", bankedPoints: 3, questionsAnswered: 3, endedBy: "cash-out", brokenByTeamId: null },
        { teamId: "team-b", bankedPoints: 0, questionsAnswered: 3, endedBy: "combo-break", brokenByTeamId: "team-a" },
      ],
    },
  },
  resultVariants: {
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        points: { "team-a": 2, "team-b": 2 },
        tie: true,
        runs: [
          { teamId: "team-a", bankedPoints: 2, questionsAnswered: 2, endedBy: "cash-out", brokenByTeamId: null },
          { teamId: "team-b", bankedPoints: 2, questionsAnswered: 2, endedBy: "cash-out", brokenByTeamId: null },
        ],
      },
    },
  },
};

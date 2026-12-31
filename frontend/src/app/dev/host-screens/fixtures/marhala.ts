import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Illustrative only — layout review, not verified content. */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

/** The batch-5 pacing, mirrored here so a beat lands mid-move. */
const DICE_MS = 1100;
const STEP_MS = 320;

const PROMPT = "وش اسم الطفيليات اللي تتحكم في أهل القرية في Resident Evil 4؟";
const OPTIONS = [
  { id: "opt-a", label: { ar: "Uroboros" } },
  { id: "opt-b", label: { ar: "Las Plagas" } },
  { id: "opt-c", label: { ar: "T-Virus" } },
  { id: "opt-d", label: { ar: "G-Virus" } },
];
const IMAGE_URL =
  "http://localhost:3138/tutorial-media/bomb/football/anfield.jpg";

/** The shared-screen projection: no actor, so no team of its own. */
const shared = (over: ModeState = {}): ModeState => ({
  phase: "difficulty-choice",
  activeTeamId: "team-a",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  positionsJson: JSON.stringify({ "team-a": 8, "team-b": 5 }),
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
  deadlineAt: at(16_000),
  ...over,
});

const question = (over: ModeState = {}): ModeState =>
  shared({
    phase: "question",
    selectedDifficulty: "medium",
    possibleLandings: null,
    possibleLandingsJson: JSON.stringify([10, 11, 12]),
    deadlineAt: at(42_000),
    questionPrompt: JSON.stringify({ ar: PROMPT }),
    questionOptionsJson: JSON.stringify(OPTIONS),
    ...over,
  });

const REVEAL_QUESTION = JSON.stringify({
  prompt: { ar: PROMPT },
  options: OPTIONS.map((option) => ({ id: option.id, label: option.label })),
});

/** A turn by team-a that resolved `elapsedMs` ago. */
const turn = (
  elapsedMs: number,
  record: Record<string, unknown>,
  over: ModeState = {},
): ModeState =>
  shared({
    activeTeamId: "team-b",
    assignedParticipantId: "p-b1",
    turnNumber: 8,
    deadlineAt: at(20_000 + 4_000),
    revealQuestionJson: REVEAL_QUESTION,
    lastTurnJson: JSON.stringify({
      turnNumber: 7,
      teamId: "team-a",
      difficulty: "medium",
      resolvedBy: "answer",
      resolvedAt: at(-elapsedMs),
      ...record,
    }),
    ...over,
  });

/** «صح عليهم! طلع لهم 2»: 8 → 10, the dice just landed. */
const rolled = () =>
  turn(DICE_MS + STEP_MS, {
    correct: true,
    submittedOptionId: "opt-b",
    correctOptionId: "opt-b",
    correctAnswer: "Las Plagas",
    movement: 2,
    fromPosition: 8,
    baseLanding: 10,
    tile: "boost",
    finalLanding: 17,
  }, { positionsJson: JSON.stringify({ "team-a": 17, "team-b": 14 }) });

/** «قفزة! طلعوا لـ 17»: the ladder from 10. */
const ladder = () =>
  turn(DICE_MS + 2 * STEP_MS + 700, {
    correct: true,
    submittedOptionId: "opt-b",
    correctOptionId: "opt-b",
    correctAnswer: "Las Plagas",
    movement: 2,
    fromPosition: 8,
    baseLanding: 10,
    tile: "boost",
    finalLanding: 17,
  }, { positionsJson: JSON.stringify({ "team-a": 17, "team-b": 14 }) });

/** «زحلقة! نزلوا لـ 9»: 14 + 4 = 18, down the slide to 9. */
const slide = () =>
  turn(DICE_MS + 4 * STEP_MS + 800, {
    correct: true,
    difficulty: "hard",
    submittedOptionId: "opt-b",
    correctOptionId: "opt-b",
    correctAnswer: "Las Plagas",
    movement: 4,
    fromPosition: 14,
    baseLanding: 18,
    tile: "trap",
    finalLanding: 9,
  }, { positionsJson: JSON.stringify({ "team-a": 9, "team-b": 14 }) });

/** A wrong choice: ب was right, they chose ج. */
const wrong = () =>
  turn(1_200, {
    correct: false,
    submittedOptionId: "opt-c",
    correctOptionId: "opt-b",
    correctAnswer: "Las Plagas",
  }, { positionsJson: JSON.stringify({ "team-a": 8, "team-b": 5 }) });

const image = () =>
  question({
    questionPrompt: JSON.stringify({ ar: "وش اسم هذا الملعب؟" }),
    questionOptionsJson: JSON.stringify([
      { id: "opt-a", label: { ar: "أولد ترافورد" } },
      { id: "opt-b", label: { ar: "سان سيرو" } },
      { id: "opt-c", label: { ar: "كامب نو" } },
      { id: "opt-d", label: { ar: "سانتياغو برنابيو" } },
    ]),
    questionMediaJson: JSON.stringify({
      type: "image",
      url: IMAGE_URL,
      altText: "صورة ملعب",
    }),
  });

const rolling = (over: ModeState = {}) =>
  shared({
    phase: "rolling",
    selectedDifficulty: "medium",
    possibleLandingsJson: JSON.stringify([10, 11, 12]),
    deadlineAt: at(4_000),
    pendingTurnJson: JSON.stringify({
      turnNumber: 7,
      teamId: "team-a",
      difficulty: "medium",
      correct: true,
      resolvedBy: "answer",
      submittedOptionId: "opt-b",
      correctOptionId: "opt-b",
      correctAnswer: "Las Plagas",
      resolvedAt: at(-1_000),
    }),
    ...over,
  });

/** The 3-2-1 count before the first choice: «2» showing. */
const counting = (over: ModeState = {}) =>
  shared({
    turnNumber: 1,
    positionsJson: JSON.stringify({ "team-a": 1, "team-b": 1 }),
    visibleFrom: at(1_700),
    deadlineAt: at(21_700),
    ...over,
  });

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "Resident Evil" },
    activeRound: {
      id: "round-marhala",
      sequence: 1,
      status: "active",
      modeState: {},
      transitionRevision: 1,
      createdAt: "2026-12-15T17:59:40.000Z",
    },
    modeState,
    ...extra,
  }) as BenchRuntime;

/** One player's projection: whose team, and whether they hold the turn. */
const actor = (
  modeState: ModeState,
  teamId: "team-a" | "team-b",
  holds: boolean,
): ModeState => ({
  ...modeState,
  actorTeamId: teamId,
  isActiveTeam: modeState.activeTeamId === teamId,
  isAssignedActor: holds,
  ...(holds ? { ownAssignmentSequence: 3 } : {}),
});

const HOLDER_ACTIONS = [
  "mode:choose-marhala-difficulty",
  "mode:submit-marhala-answer",
  "mode:roll-marhala-dice",
];

export const marhala: MechanicBenchFixture = {
  modeKey: "marhala",
  challengeKey: "marhala",
  challengeName: "المرحلة",
  requiresPhones: true,
  challenge: {
    level: state(shared()),
    question: state(question()),
    image: state(
      image(),
      { scope: { name: "أبطال أوروبا" } } as Partial<BenchRuntime>,
    ),
    // A typed question: no choices on the screen.
    typed: state(question({ questionOptionsJson: null })),
    rolling: state(rolling()),
    roll: state(rolled()),
    ladder: state(ladder()),
    slide: state(slide()),
    wrong: state(wrong()),
    count: state(counting()),
  },
  phone: {
    level: {
      participantId: "p-a2",
      runtime: state(actor(shared(), "team-a", true), {
        availableActions: HOLDER_ACTIONS,
      }),
    },
    "level-teammate": {
      participantId: "p-a1",
      runtime: state(actor(shared(), "team-a", false), {
        availableActions: HOLDER_ACTIONS,
      }),
    },
    answer: {
      participantId: "p-a2",
      runtime: state(actor(question(), "team-a", true), {
        availableActions: HOLDER_ACTIONS,
      }),
    },
    typed: {
      participantId: "p-a2",
      runtime: state(
        actor(question({ questionOptionsJson: null }), "team-a", true),
        { availableActions: HOLDER_ACTIONS },
      ),
    },
    throw: {
      participantId: "p-a2",
      runtime: state(actor(rolling(), "team-a", true), {
        availableActions: HOLDER_ACTIONS,
      }),
    },
    wait: {
      participantId: "p-b1",
      runtime: state(
        actor(
          question({ positionsJson: JSON.stringify({ "team-a": 8, "team-b": 14 }) }),
          "team-b",
          false,
        ),
        { availableActions: HOLDER_ACTIONS },
      ),
    },
    image: {
      participantId: "p-a2",
      runtime: state(actor(image(), "team-a", true), {
        availableActions: HOLDER_ACTIONS,
      }),
    },
    // The other side of each moment of team-a's turn.
    ...Object.fromEntries(
      Object.entries({
        "wait-level": shared(),
        "wait-image": image(),
        "wait-throw": rolling(),
        "wait-up": ladder(),
        "wait-down": slide(),
        "wait-wrong": wrong(),
      }).map(([name, modeState]) => [
        name,
        {
          participantId: "p-b1",
          runtime: state(actor(modeState, "team-b", false)),
        },
      ]),
    ),
    up: {
      participantId: "p-a2",
      runtime: state(actor(ladder(), "team-a", false)),
    },
    down: {
      participantId: "p-a2",
      runtime: state(actor(slide(), "team-a", false)),
    },
    wrong: {
      participantId: "p-a2",
      runtime: state(actor(wrong(), "team-a", false)),
    },
    count: {
      participantId: "p-a1",
      runtime: state(actor(counting(), "team-a", false)),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      endedBy: "finish",
      positions: { "team-a": 21, "team-b": 9 },
      turnsPlayed: 14,
    },
  },
  resultVariants: {
    exhausted: {
      winnerTeamId: null,
      details: {
        endedBy: "content-exhausted",
        positions: { "team-a": 16, "team-b": 12 },
        turnsPlayed: 30,
      },
    },
  },
};

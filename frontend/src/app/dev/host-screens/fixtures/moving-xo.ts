import type { BenchRuntime, MechanicBenchFixture } from "./types";

/**
 * The reference's mirror puzzle (XoQuestion), drawn inline so the bench needs
 * no server. Illustrative only — layout review, not verified content.
 */
const PUZZLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#FFFDF8"/><path d="M200 24V376" stroke="#1B173B" stroke-width="3.500" stroke-dasharray="4 11" stroke-linecap="round"></path><rect x="38" y="40" width="44" height="44" rx="5" fill="#3D7BE0" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></rect><path d="M150 36L177 83H123Z" fill="#35A86A" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></path><path d="M250 36L277 83H223Z" fill="#35A86A" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></path><rect x="318" y="40" width="44" height="44" rx="5" fill="#3D7BE0" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></rect><circle cx="60" cy="154" r="24" fill="#E2554B" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><path d="M136 130H164L178 154L164 178H136L122 154Z" fill="#E9B437" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></path><path d="M236 130H264L278 154L264 178H236L222 154Z" fill="#E9B437" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></path><circle cx="340" cy="154" r="24" fill="#E2554B" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><circle cx="60" cy="246" r="24" fill="#E9B437" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><rect x="128" y="224" width="44" height="44" rx="5" fill="#E2554B" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></rect><rect x="228" y="224" width="44" height="44" rx="5" fill="#E2554B" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></rect><path d="M340 220L367 267H313Z" fill="#E9B437" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></path><circle cx="60" cy="338" r="24" fill="#35A86A" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><circle cx="150" cy="338" r="24" fill="#3D7BE0" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><circle cx="250" cy="338" r="24" fill="#3D7BE0" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><circle cx="340" cy="338" r="24" fill="#35A86A" stroke="#1B173B" stroke-width="4" stroke-linejoin="round"></circle><circle cx="177" cy="36" r="16" fill="#57429F" stroke="#FFFFFF" stroke-width="2.500"></circle><text x="177" y="42" direction="rtl" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="700" fill="#FFFFFF">أ</text><circle cx="87" cy="128" r="16" fill="#57429F" stroke="#FFFFFF" stroke-width="2.500"></circle><text x="87" y="134" direction="rtl" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="700" fill="#FFFFFF">ب</text><circle cx="87" cy="220" r="16" fill="#57429F" stroke="#FFFFFF" stroke-width="2.500"></circle><text x="87" y="226" direction="rtl" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="700" fill="#FFFFFF">ج</text><circle cx="177" cy="312" r="16" fill="#57429F" stroke="#FFFFFF" stroke-width="2.500"></circle><text x="177" y="318" direction="rtl" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="700" fill="#FFFFFF">د</text></svg>`;
const PUZZLE = `data:image/svg+xml;utf8,${encodeURIComponent(PUZZLE_SVG)}`;

const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

type Owner = "team-a" | "team-b" | null;
const board = (cells: Owner[], markOrder: Record<string, number[]>) => ({
  cells,
  markOrder,
});

/** XoQuestion / XoPlace: three marks each; team-a's oldest (cell 0) moves next. */
const FULL = board(
  ["team-a", "team-b", null, null, "team-a", "team-b", "team-b", "team-a", null],
  { "team-a": [0, 4, 7], "team-b": [1, 5, 6] },
);
/** XoMove: team-a's mark has left cell 0 for cell 8. */
const MOVED = board(
  [null, "team-b", null, null, "team-a", "team-b", "team-b", "team-a", "team-a"],
  { "team-a": [4, 7, 8], "team-b": [1, 5, 6] },
);
/** XoFinal: the board as الحسم opens. */
const FINAL = board(
  ["team-a", "team-a", "team-b", "team-b", "team-b", "team-a", null, "team-a", null],
  { "team-a": [0, 1, 5, 7], "team-b": [2, 3, 4] },
);
/** XoWin: team-a's diagonal 2-4-6. */
const WON = board(
  ["team-b", "team-b", "team-a", null, "team-a", "team-b", "team-a", null, null],
  { "team-a": [2, 4, 6], "team-b": [0, 1, 5] },
);

const PUZZLE_ITEM = {
  contentItemId: "xo-item-6",
  scopeId: "scope-puzzles",
  answerMode: "multiple_choice",
  prompt: { ar: "نص اللوحة مراية للنص الثاني إلا شكل واحد، أي واحد؟" },
  media: {
    type: "image",
    assets: [{ url: PUZZLE, altText: "لوحة أشكال نصها مراية للنص الثاني" }],
  },
  options: [
    { id: "a", label: { ar: "أ" } },
    { id: "b", label: { ar: "ب" } },
    { id: "c", label: { ar: "ج" } },
    { id: "d", label: { ar: "د" } },
  ],
};
const TEXT_ITEM = {
  contentItemId: "xo-item-7",
  scopeId: "scope-puzzles",
  answerMode: "match",
  prompt: {
    ar: "عندي مدن بلا بيوت، وأنهار بلا ماء، وغابات بلا شجر. وش أنا؟",
  },
  media: { type: "none", assets: [] },
  options: [],
};

const round = {
  id: "round-moving-xo",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

/**
 * Moving XO's runtime projects nested objects (`board`, `question`) straight
 * into `modeState`, so the flat contract type is bypassed here on purpose.
 */
type ModeState = Record<string, unknown>;
const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "اكتشف الخطأ" },
    activeRound: round,
    modeState: modeState as unknown as BenchRuntime["modeState"],
    ...extra,
  }) as BenchRuntime;

const base: ModeState = {
  activeTeamId: "team-a",
  successfulMoveCount: 6,
  decisivePhase: false,
  pendingMove: false,
  questionsPresented: 4,
  assignedParticipantId: "p-a2",
  isAssignedActor: false,
  legalCells: [],
  correctByTeam: { "team-a": 3, "team-b": 2 },
};

/** Sarah (team-a) answers the mirror puzzle, 42 seconds left. */
const answering = (over: ModeState = {}): ModeState => ({
  ...base,
  phase: "answering",
  board: FULL,
  deadlineAt: at(42_000),
  question: PUZZLE_ITEM,
  ...over,
});

/** Right: Sarah places, 7 seconds left; cell 0's X moves where she taps, or stays. */
const placing = (over: ModeState = {}): ModeState => ({
  ...base,
  phase: "placement",
  pendingMove: true,
  board: FULL,
  deadlineAt: at(7_000),
  legalCells: [0, 2, 3, 8],
  expiringCell: 0,
  lastAnswerRevealJson: JSON.stringify({
    teamId: "team-a",
    contentItemId: "xo-item-6",
    answerMode: "multiple_choice",
    submittedAnswer: "ج",
    correct: true,
    correctAnswer: "ج",
    resolvedAt: at(-6_000),
  }),
  ...over,
});

/** A second ago team-a moved cell 0's X to cell 8; team-b's turn opens. */
const moved = (over: ModeState = {}): ModeState => ({
  ...base,
  phase: "answering",
  activeTeamId: "team-b",
  assignedParticipantId: "p-b1",
  board: MOVED,
  deadlineAt: at(62_000),
  question: TEXT_ITEM,
  successfulMoveCount: 7,
  lastMoveJson: JSON.stringify({
    teamId: "team-a",
    cell: 8,
    fromCell: 0,
    decisiveStarted: false,
    resolvedAt: at(-1_000),
  }),
  ...over,
});

/** A second ago team-a kept cell 0's X where it was; team-b's turn opens. */
const kept = (): ModeState =>
  moved({
    board: board(FULL.cells, { "team-a": [4, 7, 0], "team-b": [1, 5, 6] }),
    lastMoveJson: JSON.stringify({
      teamId: "team-a",
      cell: 0,
      fromCell: 0,
      decisiveStarted: false,
      resolvedAt: at(-1_000),
    }),
  });

/** A second ago team-a picked «ب»; the answer was «ج». */
const wrong = (over: ModeState = {}): ModeState => ({
  ...base,
  phase: "answering",
  activeTeamId: "team-b",
  assignedParticipantId: "p-b1",
  board: board(
    ["team-a", "team-b", null, null, "team-a", "team-b", "team-b", "team-a", null],
    { "team-a": [0, 4, 7], "team-b": [1, 5, 6] },
  ),
  deadlineAt: at(62_000),
  // The bench's screen never saw the puzzle before; in play it remembers it.
  question: PUZZLE_ITEM,
  lastAnswerRevealJson: JSON.stringify({
    teamId: "team-a",
    contentItemId: "xo-item-6",
    answerMode: "multiple_choice",
    submittedAnswer: "ب",
    correct: false,
    correctAnswer: "ج",
    resolvedAt: at(-1_000),
  }),
  ...over,
});

/** Team-a's clock ran out on the same puzzle. */
const TIMED_OUT: ModeState = {
  lastAnswerRevealJson: JSON.stringify({
    teamId: "team-a",
    contentItemId: "xo-item-6",
    answerMode: "multiple_choice",
    submittedAnswer: "",
    correct: false,
    correctAnswer: "ج",
    resolvedAt: at(-1_000),
  }),
};

export const movingXo: MechanicBenchFixture = {
  modeKey: "moving-xo",
  challengeKey: "moving-xo",
  challengeName: "إكس أو المتحرك",
  requiresPhones: true,
  challenge: {
    question: state(answering()),
    "question-text": state(answering({ question: TEXT_ITEM })),
    count: state(
      answering({
        visibleFrom: at(1_700),
        deadlineAt: at(61_700),
        successfulMoveCount: 0,
        board: board(Array(9).fill(null), {}),
      }),
    ),
    place: state(placing()),
    move: state(moved()),
    kept: state(kept()),
    wrong: state(wrong()),
    timeout: state(wrong(TIMED_OUT)),
    final: state(
      moved({
        activeTeamId: "team-a",
        assignedParticipantId: "p-a2",
        decisivePhase: true,
        successfulMoveCount: 12,
        board: FINAL,
        lastMoveJson: JSON.stringify({
          teamId: "team-b",
          cell: 4,
          fromCell: null,
          decisiveStarted: true,
          resolvedAt: at(-1_000),
        }),
      }),
    ),
    won: state({
      ...base,
      phase: "completed",
      outcome: "win",
      winningTeamId: "team-a",
      board: WON,
      lastMoveJson: JSON.stringify({
        teamId: "team-a",
        cell: 6,
        fromCell: 7,
        decisiveStarted: false,
        resolvedAt: at(-4_000),
      }),
    }),
    draw: state({
      ...base,
      phase: "completed",
      outcome: "draw",
      decisivePhase: true,
      board: board(
        ["team-a", "team-b", "team-a", "team-a", "team-b", "team-b", "team-b", "team-a", "team-a"],
        {},
      ),
    }),
    pending: state({
      ...base,
      phase: "question-pending",
      activeTeamId: "team-b",
      board: FULL,
    }),
  },
  phone: {
    count: {
      participantId: "p-a2",
      runtime: state(
        answering({
          visibleFrom: at(1_700),
          deadlineAt: at(61_700),
          isAssignedActor: true,
          board: board(Array(9).fill(null), {}),
        }),
        { availableActions: ["mode:submit-moving-xo-answer"] },
      ),
    },
    answer: {
      participantId: "p-a2",
      runtime: state(answering({ isAssignedActor: true, ownAssignmentSequence: 3 }), {
        availableActions: ["mode:submit-moving-xo-answer"],
      }),
    },
    "answer-text": {
      participantId: "p-a2",
      runtime: state(
        answering({ question: TEXT_ITEM, isAssignedActor: true }),
        { availableActions: ["mode:submit-moving-xo-answer"] },
      ),
    },
    // Mohammed, Sarah's teammate: same screen, no buttons, who answers.
    "answer-teammate": {
      participantId: "p-a1",
      runtime: state(answering(), {
        availableActions: ["mode:submit-moving-xo-answer"],
      }),
    },
    place: {
      participantId: "p-a2",
      runtime: state(placing({ isAssignedActor: true }), {
        availableActions: ["mode:place-moving-xo-mark"],
      }),
    },
    "place-teammate": {
      participantId: "p-a1",
      runtime: state(placing(), {
        availableActions: ["mode:place-moving-xo-mark"],
      }),
    },
    // Team-a kept its oldest mark a second ago: its own phone, the other team's.
    kept: { participantId: "p-a2", runtime: state(kept()) },
    "kept-other": {
      participantId: "p-b1",
      runtime: state({ ...kept(), isAssignedActor: true }, {
        availableActions: ["mode:submit-moving-xo-answer"],
      }),
    },
    // Team-a missed a second ago: the sender, then the other team, then a
    // typed answer and a clock that ran out.
    wrong: { participantId: "p-a2", runtime: state(wrong()) },
    "wrong-other": {
      participantId: "p-b1",
      runtime: state(wrong({ isAssignedActor: true }), {
        availableActions: ["mode:submit-moving-xo-answer"],
      }),
    },
    "wrong-text": {
      participantId: "p-a2",
      runtime: state(
        wrong({
          lastAnswerRevealJson: JSON.stringify({
            teamId: "team-a",
            contentItemId: "xo-item-7",
            answerMode: "match",
            submittedAnswer: "كتاب الجغرافيا حق ثالث متوسط",
            correct: false,
            correctAnswer: "الخريطة",
            resolvedAt: at(-1_000),
          }),
        }),
      ),
    },
    timeout: { participantId: "p-a2", runtime: state(wrong(TIMED_OUT)) },
    "timeout-other": { participantId: "p-b1", runtime: state(wrong(TIMED_OUT)) },
    wait: {
      participantId: "p-b1",
      runtime: state(answering({ legalCells: [] })),
    },
    won: {
      participantId: "p-a1",
      runtime: state({
        ...base,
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
      correctByTeam: { "team-a": 5, "team-b": 4 },
    },
  },
  resultVariants: {
    draw: {
      winnerTeamId: null,
      tie: true,
      details: {
        endedBy: "draw",
        correctByTeam: { "team-a": 7, "team-b": 7 },
      },
    },
  },
};

import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/**
 * The reference's own Mustang, with a wheel from another car. Served by the
 * dev server itself (an absolute address, so the bench does not need the API).
 * Illustrative only — layout review, not verified content.
 */
const picture = (file: string) => ({
  width: 960,
  height: 639,
  orientation: "landscape",
  media: {
    type: "image",
    assets: [{ url: `http://localhost:3138/tutorial-media/odd-piece-v2/${file}` }],
  },
});
const MODIFIED = picture("mustang-modified.png");
const ORIGINAL = picture("mustang-original.jpg");
/** The rear wheel, as an octagon around it (0..1 of the picture). */
const WHEEL = [
  { x: 0.548, y: 0.505 },
  { x: 0.602, y: 0.505 },
  { x: 0.628, y: 0.6 },
  { x: 0.618, y: 0.7 },
  { x: 0.575, y: 0.745 },
  { x: 0.53, y: 0.7 },
  { x: 0.52, y: 0.6 },
  { x: 0.53, y: 0.53 },
];

const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const round = {
  id: "round-odd-piece",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

const base = (over: ModeState = {}): ModeState => ({
  phase: "open",
  currentPuzzleIndex: 1,
  puzzleCount: 3,
  prompt: "وين القطعة الدخيلة؟",
  modifiedImageJson: JSON.stringify(MODIFIED),
  answerOwnerTeamId: null,
  canClaim: false,
  canSelect: false,
  attemptUsed: false,
  deadlineAt: at(42_000),
  attemptsJson: "[]",
  spentAttemptsJson: "[]",
  resultsJson: "[]",
  holdersJson: JSON.stringify({ "team-a": "p-a2", "team-b": "p-b1" }),
  ...over,
});

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "سيارات أمريكية" },
    activeRound: round,
    modeState,
    ...extra,
  }) as BenchRuntime;

/** Sarah said «لقيناها!» for team-a: four seconds left to tap. */
const tapping = (over: ModeState = {}) =>
  base({
    phase: "answering",
    answerOwnerTeamId: "team-a",
    deadlineAt: at(4_000),
    ...over,
  });

/** Team-a touched the wrong place; Khaled taps for team-b with 8 seconds. */
const stealing = (outcome: "wrong" | "timeout" = "wrong", over: ModeState = {}) =>
  base({
    phase: "answering",
    answerOwnerTeamId: "team-b",
    deadlineAt: at(8_000),
    spentAttemptsJson: JSON.stringify([{ teamId: "team-a", outcome }]),
    ...over,
  });

const REVEAL = JSON.stringify({
  originalImage: ORIGINAL,
  targetVehicleLabel: "Ford Mustang",
  intruderVehicleLabel: "Porsche 911",
  intruderPartLabel: "الجنط",
  hotspot: { polygon: WHEEL, tolerance: 0.01 },
});

/** The third picture, revealed: team-b found the wheel after team-a missed. */
const revealed = (winner: boolean) => {
  const attempts = [
    { teamId: "team-a", correct: false, outcome: "wrong", x: 0.41, y: 0.48 },
    winner
      ? { teamId: "team-b", correct: true, outcome: "correct", x: 0.571, y: 0.582 }
      : { teamId: "team-b", correct: false, outcome: "wrong", x: 0.86, y: 0.55 },
  ];
  return base({
    phase: "revealed",
    currentPuzzleIndex: 1,
    deadlineAt: at(14_000),
    attemptsJson: JSON.stringify(attempts),
    spentAttemptsJson: JSON.stringify(
      attempts.map(({ teamId, outcome }) => ({ teamId, outcome })),
    ),
    holdersJson: null,
    resultsJson: JSON.stringify([
      {
        puzzleIndex: 0,
        contentItemId: "p-0",
        winnerTeamId: "team-a",
        attempts: [],
        resolvedAt: at(-60_000),
      },
      {
        puzzleIndex: 1,
        contentItemId: "p-1",
        winnerTeamId: winner ? "team-b" : null,
        attempts,
        resolvedAt: at(-1_000),
      },
    ]),
    revealJson: REVEAL,
  });
};

/** Sarah (team-a) moves the room on; with a winner it is team-b's turn. */
const NAV_A = { teamId: "team-a", participantId: "p-a2", isCaptain: false };
const NAV_B = { teamId: "team-b", participantId: "p-b1", isCaptain: true };

/** The 3-2-1 count before the first picture: «2» showing. */
const counting = (over: ModeState = {}) =>
  base({
    currentPuzzleIndex: 0,
    visibleFrom: at(1_700),
    deadlineAt: at(61_700),
    ...over,
  });

export const oddPiece: MechanicBenchFixture = {
  modeKey: "odd-piece",
  challengeKey: "odd-piece",
  challengeName: "القطعة الدخيلة",
  requiresPhones: true,
  challenge: {
    // OddLook: both teams search.
    look: state(base()),
    count: state(counting()),
    // OddTap: Sarah taps for team-a.
    tap: state(tapping()),
    // OddWrong: team-a missed; team-b taps.
    wrong: state(stealing()),
    "wrong-timeout": state(stealing("timeout")),
    // OddReveal: team-b found it.
    reveal: state(revealed(true), {
      availableActions: ["mode:advance-odd-piece-hotspot"],
      navigator: NAV_B,
    } as Partial<BenchRuntime>),
    // OddNone: nobody found it.
    none: state(revealed(false), {
      availableActions: ["mode:advance-odd-piece-hotspot"],
      navigator: NAV_A,
    } as Partial<BenchRuntime>),
  },
  phone: {
    // OddPhoneLook: Sarah holds team-a's «لقيناها!».
    look: {
      participantId: "p-a2",
      runtime: state(
        {
          ...base(),
          actorTeamId: "team-a",
          canClaim: true,
          isAssignedActor: true,
          assignedParticipantId: "p-a2",
        },
        { availableActions: ["mode:claim-odd-piece-hotspot"] },
      ),
    },
    count: {
      participantId: "p-a2",
      runtime: state({
        ...counting(),
        actorTeamId: "team-a",
        canClaim: true,
        isAssignedActor: true,
      }),
    },
    // OddPhoneMate: Mohammed, Sarah's teammate.
    mate: {
      participantId: "p-a1",
      runtime: state({
        ...base(),
        actorTeamId: "team-a",
        canClaim: true,
        isAssignedActor: false,
        assignedParticipantId: "p-a2",
        standInAt: at(600_000),
      }),
    },
    // OddPhoneTap: Sarah taps.
    tap: {
      participantId: "p-a2",
      runtime: state(
        {
          ...tapping(),
          actorTeamId: "team-a",
          canSelect: true,
          isAssignedActor: true,
          assignedParticipantId: "p-a2",
        },
        { availableActions: ["mode:submit-odd-piece-hotspot"] },
      ),
    },
    // Mohammed while Sarah taps.
    "teammate-tap": {
      participantId: "p-a1",
      runtime: state({
        ...tapping(),
        actorTeamId: "team-a",
        canSelect: true,
        isAssignedActor: false,
        assignedParticipantId: "p-a2",
        standInAt: at(600_000),
      }),
    },
    // OddPhoneWait: team-b while team-a taps.
    wait: {
      participantId: "p-b2",
      runtime: state({ ...tapping(), actorTeamId: "team-b" }),
    },
    // OddPhoneSteal: Khaled, after team-a missed.
    steal: {
      participantId: "p-b1",
      runtime: state(
        {
          ...stealing(),
          actorTeamId: "team-b",
          canSelect: true,
          isAssignedActor: true,
          assignedParticipantId: "p-b1",
        },
        { availableActions: ["mode:submit-odd-piece-hotspot"] },
      ),
    },
    // Team-a after its miss: the picture stays, the spot stays hidden.
    out: {
      participantId: "p-a1",
      runtime: state({
        ...stealing(),
        actorTeamId: "team-a",
        attemptUsed: true,
      }),
    },
    "reveal-navigator": {
      participantId: "p-b1",
      runtime: state(
        { ...revealed(true), actorTeamId: "team-b" },
        {
          availableActions: ["mode:advance-odd-piece-hotspot"],
          navigator: NAV_B,
        } as Partial<BenchRuntime>,
      ),
    },
    "reveal-other": {
      participantId: "p-a1",
      runtime: state({ ...revealed(true), actorTeamId: "team-a" }, {
        navigator: NAV_B,
      } as Partial<BenchRuntime>),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      points: { "team-a": 2, "team-b": 1 },
      puzzles: [
        { puzzleIndex: 0, winnerTeamId: "team-a", label: "Jeep Wrangler" },
        { puzzleIndex: 1, winnerTeamId: "team-b", label: "Ford Mustang" },
        { puzzleIndex: 2, winnerTeamId: "team-a", label: "BMW M4" },
      ],
    },
  },
  resultVariants: {
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        points: { "team-a": 1, "team-b": 1 },
        puzzles: [
          { puzzleIndex: 0, winnerTeamId: "team-a", label: "Jeep Wrangler" },
          { puzzleIndex: 1, winnerTeamId: null, label: "Ford Mustang" },
          { puzzleIndex: 2, winnerTeamId: "team-b", label: "BMW M4" },
        ],
      },
    },
  },
};

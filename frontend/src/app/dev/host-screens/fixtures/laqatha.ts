import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Illustrative only — layout review, not verified content. */
const text = (order: number, ar: string) => ({
  order,
  value: 6 - order,
  modality: "text",
  text: { ar },
});
const CLUES = [
  text(1, "مزارع كان طيار، يترك بنته ويسافر بعيد"),
  text(2, "الأرض تموت، والزرع يخرب من الغبار"),
  text(3, "يعبرون ثقب دودي قرب كوكب زحل"),
  text(4, "ساعة وحدة في كوكب المويه تساوي 7 سنين في الأرض"),
  text(5, "من إخراج كريستوفر نولان"),
];
/** The same third clue, as a picture. */
const IMAGE_CLUE = {
  order: 3,
  value: 3,
  modality: "image",
  media: {
    type: "image",
    assets: [
      {
        url: "http://localhost:3138/tutorial-media/bomb/football/anfield.jpg",
        altText: "صورة الدليل",
      },
    ],
  },
};

const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const round = {
  id: "round-laqatha",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

const base = (count: number, over: ModeState = {}): ModeState => ({
  phase: "revealing",
  currentQuestionIndex: 1,
  questionCount: 3,
  revealedClueCount: count,
  currentReward: 6 - count,
  cluesJson: JSON.stringify(CLUES.slice(0, count)),
  claimOwnerTeamId: null,
  claimOwnerParticipantId: null,
  failedTeamIdsJson: "[]",
  failedAnswersJson: "{}",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  deadlineAt: at(7_000),
  ...over,
});

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "أفلام عالمية" },
    activeRound: round,
    modeState,
    ...extra,
  }) as BenchRuntime;

/** Sarah (team-a) grabbed on clue 3, with 17 seconds left to type. */
const claiming = (over: ModeState = {}) =>
  base(3, {
    phase: "claiming",
    claimOwnerTeamId: "team-a",
    claimOwnerParticipantId: "p-a2",
    cluesJson: "[]",
    deadlineAt: at(17_000),
    ...over,
  });

/** Team-a wrote «Inception» and is out; team-b plays on. */
const wrong = (over: ModeState = {}) =>
  base(3, {
    failedTeamIdsJson: JSON.stringify(["team-a"]),
    failedAnswersJson: JSON.stringify({ "team-a": "Inception" }),
    deadlineAt: at(6_000),
    ...over,
  });

const NAVIGATOR = { teamId: "team-a", participantId: "p-a2", isCaptain: false };

/** The longest film name on the books, and one with an apostrophe. */
const LONGEST_TITLE = "Pirates of the Caribbean: The Curse of the Black Pearl";
const APOSTROPHE_TITLE = "Schindler's List";

const resolved = (
  winner: boolean,
  over: ModeState = {},
  title = "Interstellar",
) =>
  base(winner ? 3 : 5, {
    phase: "resolved",
    deadlineAt: at(14_000),
    cluesJson: JSON.stringify(CLUES.slice(0, winner ? 3 : 5)),
    revealJson: JSON.stringify({
      title,
      resolvedAt: at(-1_000),
      winnerTeamId: winner ? "team-a" : null,
      solvedAtClue: winner ? 3 : null,
      points: { "team-a": winner ? 3 : 0, "team-b": 0 },
      failedTeamIds: winner ? [] : ["team-a"],
      clues: CLUES,
      answers: winner
        ? { "team-a": "انترستيلر", "team-b": null }
        : { "team-a": "Inception", "team-b": null },
    }),
    ...over,
  });

/** The 3-2-1 count before the first movie: «2» showing, clue 1 held back. */
const counting = (over: ModeState = {}) =>
  base(1, {
    currentQuestionIndex: 0,
    visibleFrom: at(1_700),
    deadlineAt: at(11_700),
    ...over,
  });

const resolvedFor = (winner: boolean, title?: string) =>
  // The reveal of the next-to-last clues: the reference keeps 4 and 5 unread.
  resolved(winner, winner ? {} : { revealedClueCount: 3 }, title);

export const laqatha: MechanicBenchFixture = {
  modeKey: "laqatha",
  challengeKey: "laqatha",
  challengeName: "القطها",
  requiresPhones: true,
  challenge: {
    count: state(counting()),
    "count-before": state(counting({ visibleFrom: at(3_250) })),
    clues: state(base(3)),
    image: state(
      base(3, {
        cluesJson: JSON.stringify([CLUES[0], CLUES[1], IMAGE_CLUE]),
      }),
    ),
    // Densest ladder: every clue down.
    five: state(base(5, { deadlineAt: at(4_000) })),
    grab: state(claiming()),
    wrong: state(wrong()),
    reveal: state(resolvedFor(true), {
      availableActions: ["mode:advance-laqatha"],
      navigator: NAVIGATOR,
    } as Partial<BenchRuntime>),
    none: state(resolvedFor(false), {
      availableActions: ["mode:advance-laqatha"],
      navigator: NAVIGATOR,
    } as Partial<BenchRuntime>),
    "reveal-long": state(resolvedFor(true, LONGEST_TITLE), {
      availableActions: ["mode:advance-laqatha"],
      navigator: NAVIGATOR,
    } as Partial<BenchRuntime>),
    "none-long": state(resolvedFor(false, LONGEST_TITLE), {
      availableActions: ["mode:advance-laqatha"],
      navigator: NAVIGATOR,
    } as Partial<BenchRuntime>),
    "reveal-apostrophe": state(resolvedFor(true, APOSTROPHE_TITLE), {
      availableActions: ["mode:advance-laqatha"],
      navigator: NAVIGATOR,
    } as Partial<BenchRuntime>),
  },
  phone: {
    count: {
      participantId: "p-a1",
      runtime: state(
        { ...counting(), cluesJson: "[]", actorTeamId: "team-a", canClaim: true },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    grab: {
      participantId: "p-b1",
      runtime: state(
        { ...base(3), cluesJson: "[]", actorTeamId: "team-b", canClaim: true },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    // No TV: the server gives both phones the clues.
    "clues-1": {
      participantId: "p-b1",
      runtime: state(
        { ...base(1), actorTeamId: "team-b", canClaim: true },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    clues: {
      participantId: "p-b1",
      runtime: state(
        { ...base(3), actorTeamId: "team-b", canClaim: true },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    "clues-image": {
      participantId: "p-b1",
      runtime: state(
        {
          ...base(3, {
            cluesJson: JSON.stringify([CLUES[0], CLUES[1], IMAGE_CLUE]),
          }),
          actorTeamId: "team-b",
          canClaim: true,
        },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    "clues-five": {
      participantId: "p-b1",
      runtime: state(
        { ...base(5), actorTeamId: "team-b", canClaim: true },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    "clues-last-chance": {
      participantId: "p-b1",
      runtime: state(
        { ...wrong(), actorTeamId: "team-b", canClaim: true },
        { availableActions: ["mode:claim-laqatha"] },
      ),
    },
    "clues-out": {
      participantId: "p-a1",
      runtime: state({ ...wrong(), actorTeamId: "team-a", attemptUsed: true }),
    },
    type: {
      participantId: "p-a2",
      runtime: state(
        { ...claiming(), actorTeamId: "team-a", canSubmit: true },
        { availableActions: ["mode:submit-laqatha"] },
      ),
    },
    // Mohammed, Sarah's teammate: she types, he watches.
    teammate: {
      participantId: "p-a1",
      runtime: state({ ...claiming(), actorTeamId: "team-a" }),
    },
    wait: {
      participantId: "p-b1",
      runtime: state({ ...claiming(), actorTeamId: "team-b" }),
    },
    out: {
      participantId: "p-a1",
      runtime: state({
        ...wrong(),
        cluesJson: "[]",
        actorTeamId: "team-a",
        attemptUsed: true,
      }),
    },
    "reveal-navigator": {
      participantId: "p-a2",
      runtime: state(
        { ...resolvedFor(true), cluesJson: "[]", actorTeamId: "team-a" },
        {
          availableActions: ["mode:advance-laqatha"],
          navigator: NAVIGATOR,
        } as Partial<BenchRuntime>,
      ),
    },
    "reveal-none": {
      participantId: "p-b1",
      runtime: state(
        { ...resolvedFor(false), cluesJson: "[]", actorTeamId: "team-b" },
        { navigator: NAVIGATOR } as Partial<BenchRuntime>,
      ),
    },
    "reveal-other": {
      participantId: "p-b1",
      runtime: state(
        { ...resolvedFor(true), cluesJson: "[]", actorTeamId: "team-b" },
        { navigator: NAVIGATOR } as Partial<BenchRuntime>,
      ),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 8, "team-b": 2 },
      items: [
        {
          title: "The Godfather",
          winnerTeamId: "team-b",
          solvedAtClue: 4,
          points: { "team-a": 0, "team-b": 2 },
        },
        {
          title: "Interstellar",
          winnerTeamId: "team-a",
          solvedAtClue: 3,
          points: { "team-a": 3, "team-b": 0 },
        },
        {
          title: "Titanic",
          winnerTeamId: "team-a",
          solvedAtClue: 1,
          points: { "team-a": 5, "team-b": 0 },
        },
      ],
    },
  },
};

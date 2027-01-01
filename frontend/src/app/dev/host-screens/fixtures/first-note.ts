import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Served from `public/tutorial-media` by the bench's screenshot script. */
const AUDIO = {
  type: "audio",
  assets: [{ url: "/tutorial-media/first-note/ala-baly-intro-15s.m4a" }],
};

const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const round = {
  id: "round-first-note",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

/** team-a opened at 10, team-b went to 7: team-a's turn to raise or withdraw. */
const BIDS = [
  { teamId: "team-a", seconds: 10 },
  { teamId: "team-b", seconds: 7 },
];
/** …then team-a said 4 and team-b withdrew. */
const BIDS_WON = [...BIDS, { teamId: "team-a", seconds: 4 }];

/** Illustrative only — layout review, not verified content. */
const base = (over: ModeState = {}): ModeState => ({
  phase: "auction",
  currentSongIndex: 2,
  songCount: 5,
  contextualClueJson: JSON.stringify({ ar: "عبدالمجيد عبدالله" }),
  clueLabelJson: JSON.stringify({ ar: "الفنان" }),
  currentBidSeconds: 7,
  currentBidTeamId: "team-b",
  biddingTeamId: "team-a",
  bidHistoryJson: JSON.stringify(BIDS),
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  turnParticipantId: "p-a2",
  canBid: false,
  canPass: false,
  canAnswer: false,
  canPlayClip: false,
  clipPlaySequence: 0,
  audioJson: JSON.stringify(AUDIO),
  ...over,
});

/** The first song, mid-count: «2» on every screen (the bench stops its clock). */
const counting = (over: ModeState = {}) =>
  base({
    currentSongIndex: 0,
    currentBidSeconds: null,
    currentBidTeamId: null,
    bidHistoryJson: "[]",
    visibleFrom: at(1_700),
    ...over,
  });

const answering = (over: ModeState = {}) =>
  base({
    phase: "answering",
    currentBidSeconds: 4,
    currentBidTeamId: "team-a",
    biddingTeamId: null,
    answerOwnerTeamId: "team-a",
    finalBidSeconds: 4,
    bidHistoryJson: JSON.stringify(BIDS_WON),
    ...over,
  });

/** team-a answered «يا طيب القلب»: team-b steals with its own 7 seconds. */
const steal = (over: ModeState = {}) =>
  answering({
    phase: "steal",
    answerOwnerTeamId: "team-b",
    stealSeconds: 7,
    turnParticipantId: "p-b1",
    wrongAnswerJson: JSON.stringify({
      teamId: "team-a",
      answer: "يا طيب القلب",
    }),
    ...over,
  });

/** After the clip: 42 seconds of the minute left. */
const clocked = (modeState: ModeState): ModeState => ({
  ...modeState,
  clipPlaySequence: 1,
  answerSeconds: 60,
  answerDeadlineAt: at(42_000),
});

const resolved = (stolen: boolean | null, over: ModeState = {}) =>
  answering({
    phase: "resolved",
    answerOwnerTeamId: null,
    turnParticipantId: null,
    deadlineAt: at(14_000),
    advanceAt: at(14_000),
    revealJson: JSON.stringify({
      title: "على البال",
      finalBidSeconds: 4,
      auctionTeamId: "team-a",
      winnerTeamId: stolen === null ? null : stolen ? "team-b" : "team-a",
      stolen: stolen === true,
      points: {
        "team-a": stolen === false ? 12 : 0,
        "team-b": stolen ? 9 : 0,
      },
      answers:
        stolen === null
          ? { "team-a": "يا طيب القلب", "team-b": "ابعتذر" }
          : stolen
            ? { "team-a": "يا طيب القلب", "team-b": "على البال" }
            : { "team-a": "على البال" },
    }),
    ...over,
  });

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "أغاني خليجية" },
    activeRound: round,
    modeState,
    ...extra,
  }) as BenchRuntime;

const NAVIGATOR = { teamId: "team-b", participantId: "p-b2", isCaptain: false };
const reveal = (stolen: boolean | null) =>
  state(resolved(stolen), {
    availableActions: ["mode:advance-first-note"],
    navigator: NAVIGATOR,
  } as Partial<BenchRuntime>);

export const firstNote: MechanicBenchFixture = {
  modeKey: "first-note",
  challengeKey: "first-note",
  challengeName: "من أول نغمة",
  requiresPhones: true,
  challenge: {
    bid: state(base()),
    // Nobody has bid yet: team-a opens.
    open: state(
      base({
        currentBidSeconds: null,
        currentBidTeamId: null,
        bidHistoryJson: "[]",
      }),
    ),
    count: state(counting()),
    play: state(answering({ clipPlaySequence: 1 })),
    // The clip is over and the minute runs.
    clock: state(clocked(answering())),
    steal: state(steal()),
    "steal-clock": state(clocked(steal({ wrongAnswerJson: "null" }))),
    reveal: reveal(true),
    known: reveal(false),
    none: reveal(null),
  },
  phone: {
    count: {
      participantId: "p-a2",
      runtime: state(
        { ...counting(), actorTeamId: "team-a", canBid: true },
        { availableActions: ["mode:submit-first-note-bid"] },
      ),
    },
    open: {
      participantId: "p-a2",
      runtime: state(
        {
          ...base({
            currentBidSeconds: null,
            currentBidTeamId: null,
            bidHistoryJson: "[]",
          }),
          actorTeamId: "team-a",
          canBid: true,
          isAssignedActor: true,
          assignedParticipantId: "p-a2",
        },
        { availableActions: ["mode:submit-first-note-bid"] },
      ),
    },
    bid: {
      participantId: "p-a2",
      runtime: state(
        {
          ...base(),
          actorTeamId: "team-a",
          canBid: true,
          canPass: true,
          isAssignedActor: true,
          assignedParticipantId: "p-a2",
        },
        {
          availableActions: [
            "mode:submit-first-note-bid",
            "mode:pass-first-note-bid",
          ],
        },
      ),
    },
    // Mohammed, Sarah's teammate: she decides, he watches the pointer.
    teammate: {
      participantId: "p-a1",
      runtime: state(
        {
          ...base(),
          actorTeamId: "team-a",
          canBid: true,
          canPass: true,
          isAssignedActor: false,
          assignedParticipantId: "p-a2",
        },
        {
          availableActions: [
            "mode:submit-first-note-bid",
            "mode:pass-first-note-bid",
          ],
        },
      ),
    },
    "bid-wait": {
      participantId: "p-b1",
      runtime: state({ ...base(), actorTeamId: "team-b" }),
    },
    answer: {
      participantId: "p-a2",
      runtime: state(
        {
          ...answering(),
          actorTeamId: "team-a",
          canAnswer: true,
          canPlayClip: true,
          isAssignedActor: true,
          assignedParticipantId: "p-a2",
        },
        {
          availableActions: [
            "mode:submit-first-note-answer",
            "mode:play-first-note-clip",
          ],
        },
      ),
    },
    "answer-clock": {
      participantId: "p-a2",
      runtime: state(
        {
          ...clocked(answering()),
          actorTeamId: "team-a",
          canAnswer: true,
          canPlayClip: true,
          isAssignedActor: true,
          assignedParticipantId: "p-a2",
        },
        {
          availableActions: [
            "mode:submit-first-note-answer",
            "mode:play-first-note-clip",
          ],
        },
      ),
    },
    "wait-clock": {
      participantId: "p-b1",
      runtime: state({ ...clocked(answering()), actorTeamId: "team-b" }),
    },
    wait: {
      participantId: "p-b1",
      runtime: state({ ...answering(), actorTeamId: "team-b" }),
    },
    steal: {
      participantId: "p-b1",
      runtime: state(
        {
          ...steal(),
          actorTeamId: "team-b",
          canAnswer: true,
          canPlayClip: true,
          isAssignedActor: true,
          assignedParticipantId: "p-b1",
        },
        {
          availableActions: [
            "mode:submit-first-note-answer",
            "mode:play-first-note-clip",
          ],
        },
      ),
    },
    "steal-clock": {
      participantId: "p-b1",
      runtime: state(
        {
          ...clocked(steal()),
          actorTeamId: "team-b",
          canAnswer: true,
          canPlayClip: true,
          isAssignedActor: true,
          assignedParticipantId: "p-b1",
        },
        {
          availableActions: [
            "mode:submit-first-note-answer",
            "mode:play-first-note-clip",
          ],
        },
      ),
    },
    "steal-wait": {
      participantId: "p-a1",
      runtime: state({ ...steal(), actorTeamId: "team-a" }),
    },
    "reveal-navigator": {
      participantId: "p-b2",
      runtime: state(
        { ...resolved(true), actorTeamId: "team-b" },
        {
          availableActions: ["mode:advance-first-note"],
          navigator: NAVIGATOR,
        } as Partial<BenchRuntime>,
      ),
    },
    "reveal-other": {
      participantId: "p-a1",
      runtime: state(
        { ...resolved(true), actorTeamId: "team-a" },
        { navigator: NAVIGATOR } as Partial<BenchRuntime>,
      ),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 23, "team-b": 9 },
      items: [
        {
          title: "قارئة الفنجان",
          finalBidSeconds: 2,
          auctionTeamId: "team-a",
          winnerTeamId: "team-a",
          stolen: false,
          points: { "team-a": 14, "team-b": 0 },
        },
        {
          title: "على البال",
          finalBidSeconds: 4,
          auctionTeamId: "team-a",
          winnerTeamId: "team-b",
          stolen: true,
          points: { "team-a": 0, "team-b": 9 },
        },
        {
          title: "الأماكن",
          finalBidSeconds: 7,
          auctionTeamId: "team-a",
          winnerTeamId: "team-a",
          stolen: false,
          points: { "team-a": 9, "team-b": 0 },
        },
        {
          title: "Shape of You",
          finalBidSeconds: 5,
          auctionTeamId: "team-b",
          winnerTeamId: null,
          stolen: false,
          points: { "team-a": 0, "team-b": 0 },
        },
      ],
    },
  },
};

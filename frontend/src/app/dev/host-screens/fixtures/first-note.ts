import type { MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** Served from `public/tutorial-media` by the bench's screenshot script. */
const AUDIO = {
  type: "audio",
  assets: [{ url: "/tutorial-media/first-note/ala-baly-intro-15s.m4a" }],
};

const base = (over: ModeState = {}): ModeState => ({
  phase: "auction",
  currentSongIndex: 1,
  songCount: 3,
  contextualClueJson: JSON.stringify({
    ar: "أغنية خليجية من أواخر التسعينات، لحّنها الفنان نفسه وانتشرت في حفلات الأعراس",
  }),
  clueLabelJson: JSON.stringify({ ar: "الحقبة والمناسبة" }),
  currentBidSeconds: 7,
  currentBidTeamId: "team-b",
  biddingTeamId: "team-a",
  canBid: false,
  canPass: false,
  canAnswer: false,
  audioJson: JSON.stringify(AUDIO),
  deadlineAt: "2026-12-15T18:00:15.000Z",
  ...over,
});

export const firstNote: MechanicBenchFixture = {
  modeKey: "first-note",
  challengeKey: "first-note",
  challengeName: "من أول نغمة",
  requiresPhones: true,
  challenge: {
    auction: { status: "round-active", modeState: base() },
    steal: {
      status: "round-active",
      modeState: base({
        phase: "steal",
        answerOwnerTeamId: "team-b",
        finalBidSeconds: 3,
        stealSeconds: 5,
      }),
    },
    resolved: {
      status: "round-active",
      availableActions: ["mode:advance-first-note"],
      modeState: base({
        phase: "resolved",
        finalBidSeconds: 3,
        deadlineAt: null,
        revealJson: JSON.stringify({
          title: "على البال — عبدالمجيد عبدالله",
          finalBidSeconds: 3,
          auctionTeamId: "team-b",
          winnerTeamId: "team-a",
          stolen: true,
          points: { "team-a": 3, "team-b": 0 },
          answers: { "team-b": "يا طيب القلب", "team-a": "على البال" },
        }),
      }),
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 7, "team-b": 4 },
      items: [
        { title: "قارئة الفنجان — عبدالحليم حافظ", finalBidSeconds: 2, winnerTeamId: "team-a", stolen: false },
        { title: "على البال — عبدالمجيد عبدالله", finalBidSeconds: 3, winnerTeamId: "team-a", stolen: true },
        { title: "الأماكن — محمد عبده", finalBidSeconds: 11, winnerTeamId: "team-b", stolen: false },
      ],
    },
  },
};

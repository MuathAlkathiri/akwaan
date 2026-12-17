import type { MechanicBenchFixture } from "./types";

type ModeState = Record<string, string | number | boolean | null>;

/** A portrait photo; served from `public/tutorial-media` by the bench's screenshot script. */
const MEDIA = {
  type: "image",
  assets: [{ url: "/tutorial-media/ekshifni-v1/radwa-el-sherbiny.jpg", altText: "الصورة المغطاة" }],
};
const SHAPES = [
  { x: 0.3, y: 0.08, width: 0.4, height: 0.16 },
  { x: 0.25, y: 0.26, width: 0.5, height: 0.14 },
  { x: 0.05, y: 0.45, width: 0.4, height: 0.2 },
  { x: 0.55, y: 0.45, width: 0.4, height: 0.2 },
  { x: 0.1, y: 0.7, width: 0.35, height: 0.22 },
  { x: 0.55, y: 0.7, width: 0.35, height: 0.22 },
];
const regions = (revealed: number[]) =>
  SHAPES.map((shape, index) => ({
    id: `r${index + 1}`,
    number: index + 1,
    revealed: revealed.includes(index + 1),
    shape,
  }));

const base = (revealed: number[], over: ModeState = {}): ModeState => ({
  phase: "playing",
  currentImageIndex: 1,
  imageCount: 3,
  imageNumber: 2,
  regionCount: 6,
  regionsJson: JSON.stringify(regions(revealed)),
  revealedRegionIdsJson: JSON.stringify(revealed.map((n) => `r${n}`)),
  currentValue: 5 - revealed.length,
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  selectingTeamId: "team-a",
  initiativeTeamId: "team-a",
  answerPenaltyTeamId: null,
  imageMediaJson: JSON.stringify(MEDIA),
  promptJson: JSON.stringify({ ar: "مين هذي الشخصية؟" }),
  ...over,
});

export const ekshifni: MechanicBenchFixture = {
  modeKey: "ekshifni",
  challengeKey: "ekshifni",
  challengeName: "اكشفني",
  requiresPhones: true,
  challenge: {
    playing: { status: "round-active", modeState: base([2, 5]) },
    // One team waiting out a wrong answer while the other chooses.
    penalty: {
      status: "round-active",
      modeState: base([1, 2, 4, 5], {
        initiativeTeamId: "team-b",
        selectingTeamId: "team-b",
        answerPenaltyTeamId: "team-a",
      }),
    },
    resolved: {
      status: "round-active",
      availableActions: ["mode:advance-ekshifni"],
      modeState: base([1, 2, 5], {
        phase: "resolved",
        revealJson: JSON.stringify({
          imageIndex: 1,
          identity: "رضوى الشربيني",
          value: 2,
          winnerTeamId: "team-b",
          resolvedBy: "answer",
          attempts: [
            { teamId: "team-a", answer: "منى الشاذلي", correct: false },
            { teamId: "team-b", answer: "رضوى الشربيني", correct: true },
          ],
          points: { "team-a": 0, "team-b": 2 },
          revealedRegionIds: ["r1", "r2", "r5"],
          resolvedAt: "2026-12-15T18:00:00.000Z",
        }),
      }),
    },
  },
  result: {
    winnerTeamId: "team-b",
    details: {
      mechanicTotals: { "team-a": 3, "team-b": 6 },
      items: [
        { identity: "محمد عبده", winnerTeamId: "team-a", value: 3, revealedRegionIds: ["r1", "r3"], resolvedBy: "answer" },
        { identity: "رضوى الشربيني", winnerTeamId: "team-b", value: 2, revealedRegionIds: ["r1", "r2", "r5"], resolvedBy: "answer" },
        { identity: "عبدالحسين عبدالرضا", winnerTeamId: "team-b", value: 4, revealedRegionIds: ["r6"], resolvedBy: "answer" },
      ],
    },
  },
};

import type { MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const TITLE = "أكثر اللاعبين تسجيلاً للأهداف في تاريخ دوري روشن السعودي للمحترفين";

const ENTRIES = [
  { id: "e1", label: "عبدالرزاق حمدالله", rank: 1 },
  { id: "e2", label: "عمر السومة", rank: 2 },
  { id: "e3", label: "كريستيانو رونالدو", rank: 3 },
  { id: "e4", label: "ناصر الشمراني", rank: 4 },
  { id: "e5", label: "يوسف السالم", rank: 5 },
  { id: "e6", label: "محمد الشلهوب", rank: null },
  { id: "e7", label: "أوديون إيغالو", rank: null },
  { id: "e8", label: "سالم الدوسري", rank: null },
  { id: "e9", label: "بافيتمبي غوميز", rank: null },
  { id: "e10", label: "ياسر القحطاني", rank: null },
];

/** Deal order: [entry, deciding team, owner]. */
const DEALT: Array<[string, string, string]> = [
  ["e6", "team-a", "team-b"],
  ["e2", "team-b", "team-b"],
  ["e9", "team-a", "team-a"],
  ["e1", "team-b", "team-a"],
  ["e8", "team-a", "team-b"],
  ["e3", "team-b", "team-b"],
  ["e10", "team-a", "team-a"],
  ["e4", "team-b", "team-a"],
  ["e7", "team-a", "team-b"],
  ["e5", "team-b", "team-a"],
];

const label = (id: string) => ENTRIES.find((entry) => entry.id === id)!.label;

/** The live ownership log after the first `count` cards. */
const ownershipJson = (count: number) =>
  JSON.stringify(
    DEALT.slice(0, count).map(([entryId, actingTeamId, ownerTeamId], turn) => ({
      turn,
      entryId,
      label: label(entryId),
      actingTeamId,
      ownerTeamId,
      action: actingTeamId === ownerTeamId ? "keep" : "give",
      resolutionReason: "submitted",
    })),
  );

const cardRound = (cardNumber: number, activeTeamId: string, activeParticipantId: string) => ({
  id: `round-card-${cardNumber}`,
  sequence: cardNumber,
  status: "active" as const,
  activeTeamId,
  activeParticipantId,
  modeState: {
    phase: "deciding",
    activeTeamId,
    activeParticipantId,
    cardNumber,
    cardCount: 10,
    assignmentSequence: cardNumber,
    currentCardJson: JSON.stringify({
      id: DEALT[cardNumber - 1]![0],
      label: label(DEALT[cardNumber - 1]![0]),
    }),
  },
  transitionRevision: cardNumber,
  createdAt: "2026-12-15T17:59:40.000Z",
  startedAt: "2026-12-15T17:59:40.000Z",
});

/** The same result with every card dealt to the teams in `owners`. */
const resultWith = (owners: string[], winnerTeamId: string) => ({
  winnerTeamId,
  details: {
    title: TITLE,
    entries: ENTRIES,
    ownership: DEALT.map(([entryId], turn) => ({
      entryId,
      ownerTeamId: owners[turn]!,
      // Alternating deciders, so about half the cards read as given.
      actingTeamId: turn % 2 === 0 ? "team-a" : "team-b",
      turn,
    })),
    top5Counts: {},
    trapCounts: {},
    revealOrder: DEALT.map(([entryId]) => entryId),
    winnerTeamId,
  },
});
const A = "team-a";
const B = "team-b";

export const top5: MechanicBenchFixture = {
  modeKey: "top-5",
  challengeKey: "top-5",
  challengeName: "أفضل 5",
  requiresPhones: true,
  challenge: {
    // The first card: both columns empty.
    "first-card": {
      status: "round-active",
      scope: { name: "الدوري السعودي" },
      modeState: { title: TITLE, ownershipJson: ownershipJson(0) },
      activeRound: cardRound(1, "team-a", "p-a1"),
    },
    // The last card: both columns nearly full, the longest names on screen.
    "last-card": {
      status: "round-active",
      scope: { name: "الدوري السعودي" },
      modeState: { title: TITLE, ownershipJson: ownershipJson(9) },
      activeRound: cardRound(10, "team-b", "p-b2"),
    },
    // Every card dealt, waiting on the reveal.
    completed: {
      status: "round-active",
      scope: { name: "الدوري السعودي" },
      modeState: { title: TITLE, ownershipJson: ownershipJson(10) },
      activeRound: {
        ...cardRound(10, "team-b", "p-b2"),
        modeState: { phase: "completed", cardNumber: 10, cardCount: 10 },
      },
    },
  },
  resultVariants: {
    // Nothing caps how many cards one team ends up holding.
    uneven: resultWith([A, A, B, A, A, B, A, A, B, A], A),
    "one-team": resultWith(Array.from({ length: 10 }, () => A), A),
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      title: TITLE,
      rankingBasis: "عدد الأهداف في الدوري منذ موسم 2008–2009",
      sourceLabel: "إحصاءات رابطة الدوري",
      entries: ENTRIES,
      ownership: DEALT.map(([entryId, actingTeamId, ownerTeamId], turn) => ({
        entryId,
        ownerTeamId,
        actingTeamId,
        turn,
        action: actingTeamId === ownerTeamId ? "keep" : "give",
      })),
      top5Counts: { "team-a": 3, "team-b": 2 },
      trapCounts: { "team-a": 2, "team-b": 3 },
      revealOrder: ["e6", "e2", "e9", "e1", "e8", "e3", "e10", "e4", "e7", "e5"],
      winnerTeamId: "team-a",
    },
  },
};

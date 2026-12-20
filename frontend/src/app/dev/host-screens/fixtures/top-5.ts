import type { BenchRuntime, MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const TITLE = "الهدافون التاريخيون لدوري أبطال أوروبا";
const SCOPE = { name: "أساطير كرة القدم" };
/** The bench's own instant (`bench.tsx`). */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const ENTRIES = [
  { id: "e1", label: "كريستيانو رونالدو", rank: 1, valueLabel: "140 هدف" },
  { id: "e2", label: "ليونيل ميسي", rank: 2, valueLabel: "129 هدف" },
  { id: "e3", label: "روبرت ليفاندوفسكي", rank: 3, valueLabel: "105 هدف" },
  { id: "e4", label: "كريم بنزيما", rank: 4, valueLabel: "90 هدف" },
  { id: "e5", label: "راؤول غونزاليس", rank: 5, valueLabel: "71 هدف" },
  { id: "e6", label: "رود فان نيستلروي", rank: null, valueLabel: "56 هدف" },
  { id: "e7", label: "توماس مولر", rank: null, valueLabel: "57 هدف" },
  { id: "e8", label: "تييري هنري", rank: null, valueLabel: "50 هدف" },
  { id: "e9", label: "زلاتان إبراهيموفيتش", rank: null, valueLabel: "48 هدف" },
  { id: "e10", label: "أندريه شيفتشينكو", rank: null, valueLabel: "48 هدف" },
];

const A = "team-a";
const B = "team-b";

/** Deal order: [entry, deciding team, owner]. The deciders alternate. */
const DEALT: Array<[string, string, string]> = [
  ["e2", A, A],
  ["e6", B, B],
  ["e7", A, B],
  ["e5", B, A],
  ["e8", A, B],
  ["e4", B, B],
  ["e1", A, A],
  ["e9", B, A],
  ["e10", A, A],
  ["e3", B, B],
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

/** Who decides each team's cards on the bench. */
const DECIDER: Record<string, string> = { [A]: "p-a1", [B]: "p-b2" };

const cardRound = (cardNumber: number) => {
  const activeTeamId = DEALT[cardNumber - 1]![1];
  const activeParticipantId = DECIDER[activeTeamId]!;
  return {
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
  };
};

/** Card `cardNumber` in front of its team with `secondsLeft` on its clock. */
const deciding = (
  cardNumber: number,
  secondsLeft: number,
  actions: string[] = [],
): BenchRuntime => ({
  status: "round-active",
  scope: SCOPE,
  availableActions: actions,
  modeState: {
    title: TITLE,
    phase: "deciding",
    teamPlaces: 5,
    deadlineAt: at(secondsLeft * 1000),
    ownershipJson: ownershipJson(cardNumber - 1),
  },
  activeRound: cardRound(cardNumber),
} as unknown as BenchRuntime);

/** A deal where the first team has its five after seven cards. */
const FULL_EARLY: Array<[string, string, string]> = [
  ["e2", A, A],
  ["e7", B, A],
  ["e1", A, A],
  ["e6", B, B],
  ["e4", A, A],
  ["e5", B, B],
  ["e9", A, A],
  ["e10", B, B],
  ["e3", B, B],
  ["e8", B, B],
];

/** Names as long as the cards are allowed to run. */
const LONG_NAMES: Record<string, string> = {
  e2: "زلاتان إبراهيموفيتش السويدي",
  e7: "بيير إيميريك أوباميانغ الغابوني",
  e1: "كريستيانو رونالدو دوس سانتوس",
  e6: "رود فان نيستلروي الهولندي",
  e4: "روبرت ليفاندوفسكي البولندي",
  e5: "راؤول غونزاليس بلانكو الإسباني",
  e9: "أندريه شيفتشينكو الأوكراني",
  e10: "Pierre-Emerick Aubameyang",
};

/**
 * One team full after card seven. `cardNumber` is the card placing itself, and
 * `fromMs` when it comes up: a minute ahead holds «امتلأت أماكن …» still.
 */
const placing = (
  cardNumber: number,
  fromMs: number,
  names: Record<string, string> = {},
): BenchRuntime => {
  const nameOf = (id: string) => names[id] ?? label(id);
  const entryId = FULL_EARLY[cardNumber - 1]![0];
  return {
    status: "round-active",
    scope: SCOPE,
    availableActions: [],
    modeState: {
      title: TITLE,
      phase: "placing",
      teamPlaces: 5,
      placingTeamId: B,
      placingFrom: at(fromMs),
      deadlineAt: null,
      ownershipJson: JSON.stringify(
        FULL_EARLY.slice(0, cardNumber - 1).map(
          ([id, actingTeamId, ownerTeamId], index) => ({
            turn: index + 1,
            entryId: id,
            label: nameOf(id),
            actingTeamId,
            ownerTeamId,
            action: actingTeamId === ownerTeamId ? "keep" : "give",
            resolutionReason: index < 7 ? "submitted" : "auto-placed",
          }),
        ),
      ),
    },
    activeRound: {
      id: `round-placing-${cardNumber}`,
      sequence: cardNumber,
      status: "active",
      activeTeamId: B,
      modeState: {
        phase: "placing",
        activeTeamId: B,
        activeParticipantId: null,
        cardNumber,
        cardCount: 10,
        assignmentSequence: null,
        currentCardJson: JSON.stringify({ id: entryId, label: nameOf(entryId) }),
      },
      transitionRevision: cardNumber,
      createdAt: "2026-12-15T17:59:40.000Z",
      startedAt: "2026-12-15T17:59:40.000Z",
    },
  } as unknown as BenchRuntime;
};

/**
 * The 3-2-1 count before the first card: the card opens `opensInMs` from
 * now, and its 30 s clock starts there.
 */
const counting = (opensInMs: number, actions: string[] = []): BenchRuntime => {
  const runtime = deciding(1, 30, actions) as unknown as {
    modeState: Record<string, unknown>;
  };
  return {
    ...runtime,
    modeState: {
      ...runtime.modeState,
      visibleFrom: at(opensInMs),
      deadlineAt: at(opensInMs + 30_000),
    },
  } as unknown as BenchRuntime;
};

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
      actingTeamId: turn % 2 === 0 ? A : B,
      turn,
    })),
    top5Counts: {},
    trapCounts: {},
    revealOrder: DEALT.map(([entryId]) => entryId),
    winnerTeamId,
  },
});

export const top5: MechanicBenchFixture = {
  modeKey: "top-5",
  challengeKey: "top-5",
  challengeName: "أفضل 5",
  requiresPhones: true,
  challenge: {
    // «3، 2، 1، يلا!» before the first card (the quiet lead, then the count).
    "count-before": counting(3_250),
    count: counting(1_700),
    // The first card: both columns empty, the full clock.
    "first-card": deciding(1, 30),
    // Card 6 of 10 with 22 seconds left (the reference).
    deciding: deciding(6, 22),
    // The last five seconds.
    hurry: deciding(6, 4),
    // Card 5 was just slipped to the other team: «دسّوها عليهم!».
    slip: deciding(6, 29),
    // Card 9, the latest a team can be asked about.
    "last-decision": deciding(9, 18),
    // «امتلأت أماكن أسود الشمال!», then the rest place themselves.
    full: placing(8, 60_000),
    placing: placing(9, -600),
    "placing-last": placing(10, -600),
    "full-long": placing(8, 60_000, LONG_NAMES),
    "placing-long": placing(9, -600, LONG_NAMES),
    // A challenge that was running before the five places arrived.
    "no-places": {
      ...deciding(6, 22),
      modeState: { ...deciding(6, 22).modeState, teamPlaces: null },
    } as unknown as BenchRuntime,
    // Every card dealt, waiting on the reveal.
    completed: {
      status: "round-active",
      scope: SCOPE,
      modeState: { title: TITLE, phase: "completed", ownershipJson: ownershipJson(10) },
      activeRound: {
        ...cardRound(10),
        modeState: { phase: "completed", cardNumber: 10, cardCount: 10 },
      },
    },
  },
  phone: {
    // The count before the first card, on the first decider's phone.
    count: { participantId: "p-a1", runtime: counting(1_700, ["mode:decide-card"]) },
    // Noura decides card 6 for her team.
    decider: { participantId: "p-b2", runtime: deciding(6, 22, ["mode:decide-card"]) },
    // Khaled, her teammate, sees the card and who decides.
    teammate: { participantId: "p-b1", runtime: deciding(6, 22) },
    // Mohammed's team waits, holding its cards.
    waiting: { participantId: "p-a1", runtime: deciding(6, 22) },
    // The first card: five places each.
    "first-card": { participantId: "p-a1", runtime: deciding(1, 30, ["mode:decide-card"]) },
    // Late in the deal: the waiting team has one place left.
    "waiting-full": { participantId: "p-a1", runtime: deciding(8, 18) },
    // Both teams' phones while the rest place themselves.
    "full-own": { participantId: "p-a1", runtime: placing(8, 60_000) },
    "full-other": { participantId: "p-b2", runtime: placing(9, -600) },
    "full-own-long": { participantId: "p-a1", runtime: placing(8, 60_000, LONG_NAMES) },
    done: {
      participantId: "p-a1",
      runtime: {
        status: "round-active",
        scope: SCOPE,
        modeState: { title: TITLE, phase: "completed", ownershipJson: ownershipJson(10) },
        activeRound: {
          ...cardRound(10),
          modeState: { phase: "completed", cardNumber: 10, cardCount: 10 },
        },
      } as unknown as BenchRuntime,
    },
  },
  resultVariants: {
    // Records from before each team had five places: one side may hold more.
    uneven: resultWith([A, A, B, A, A, B, A, A, B, A], A),
    "one-team": resultWith(Array.from({ length: 10 }, () => A), A),
  },
  result: {
    winnerTeamId: A,
    details: {
      title: TITLE,
      rankingBasis: "الأهداف في دوري أبطال أوروبا",
      sourceLabel: "إحصاءات الاتحاد الأوروبي",
      entries: ENTRIES,
      ownership: DEALT.map(([entryId, actingTeamId, ownerTeamId], turn) => ({
        entryId,
        ownerTeamId,
        actingTeamId,
        turn,
        action: actingTeamId === ownerTeamId ? "keep" : "give",
        // The first team had its five, so the tenth came by itself.
        resolutionReason: turn === 9 ? "auto-placed" : "submitted",
      })),
      top5Counts: { [A]: 3, [B]: 2 },
      trapCounts: { [A]: 2, [B]: 3 },
      revealOrder: DEALT.map(([entryId]) => entryId),
      winnerTeamId: A,
    },
  },
};

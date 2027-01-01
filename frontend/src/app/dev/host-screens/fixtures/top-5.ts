import type { BenchRuntime, MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const SCOPE = { name: "أساطير كرة القدم" };
/** The bench's own instant (`bench.tsx`). */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const A = "team-a";
const B = "team-b";
type Name = {
  id: string;
  label: string;
  rank: number | null;
  valueLabel: string;
};

const TITLE = "أكثر 5 هدافين في تاريخ دوري أبطال أوروبا";
const NAMES: Name[] = [
  { id: "c1", label: "كريم بنزيما", rank: 4, valueLabel: "90 هدف" },
  { id: "c2", label: "زلاتان إبراهيموفيتش", rank: null, valueLabel: "48 هدف" },
  { id: "c3", label: "ليونيل ميسي", rank: 2, valueLabel: "129 هدف" },
  { id: "c4", label: "توماس مولر", rank: null, valueLabel: "57 هدف" },
  { id: "c5", label: "راؤول غونزاليس", rank: 5, valueLabel: "71 هدف" },
  { id: "c6", label: "تييري هنري", rank: null, valueLabel: "50 هدف" },
  { id: "c7", label: "كريستيانو رونالدو", rank: 1, valueLabel: "140 هدف" },
  { id: "c8", label: "رود فان نيستلروي", rank: null, valueLabel: "56 هدف" },
  { id: "c9", label: "أندريه شيفتشينكو", rank: null, valueLabel: "48 هدف" },
  { id: "c10", label: "روبرت ليفاندوفسكي", rank: 3, valueLabel: "105 هدف" },
];
/** Labels and figures as long as the content rules let them run. */
const LONG_TITLE =
  "أكثر 5 لاعبين تسجيلًا للأهداف مع المنتخب السعودي في كل البطولات الرسمية";
const LONG: Record<string, string> = {
  c1: "بيير إيميريك أوباميانغ الغابوني",
  c3: "كريستيانو رونالدو دوس سانتوس",
  c4: "Pierre-Emerick Aubameyang",
  c8: "رود فان نيستلروي الهولندي",
};
const TRAPS: Record<string, string[]> = {
  [A]: ["c2", "c4", "c5"],
  [B]: ["c6", "c4", "c8"],
};

type Opened = [id: string, teamId: string, kind: "real" | "trap" | "wrong"];
const OPENED: Opened[] = [
  ["c7", A, "real"],
  ["c2", B, "trap"],
  ["c9", A, "wrong"],
  ["c3", B, "real"],
];
const ALL: Opened[] = [
  ...OPENED,
  ["c5", A, "real"],
  ["c1", B, "real"],
  ["c6", A, "trap"],
  ["c10", B, "real"],
];

const names = (opened: Opened[], long: boolean, over = false) =>
  NAMES.map(({ rank, valueLabel, ...name }) => {
    const open = opened.find(([id]) => id === name.id);
    return {
      id: name.id,
      label: (long && LONG[name.id]) || name.label,
      ...(open ? { kind: open[2], teamId: open[1] } : {}),
      ...((open?.[2] === "real" || over) && rank ? { rank, valueLabel } : {}),
    };
  });

/** The room's state in one phase; `own` adds what a team's own phones get. */
const state = (
  phase: string,
  over: {
    opened?: Opened[];
    scores?: [number, number];
    turn?: string;
    picker?: string | null;
    secondsLeft?: number;
    planted?: string[];
    pending?: string;
    topic?: number;
    winner?: string;
    long?: boolean;
    visibleInMs?: number;
    own?: {
      team: string;
      planter?: string;
      assigned?: boolean;
      traps?: string[];
    };
  } = {},
): BenchRuntime => {
  const opened = over.opened ?? [];
  const scores = over.scores ?? [0, 0];
  const last = opened[opened.length - 1];
  const end = phase === "topic-end" || phase === "completed";
  return {
    mode: { key: "top-5", version: 2 },
    status: "round-active",
    scope: SCOPE,
    availableActions: ["mode:pick-top5-name", "mode:set-top5-traps"],
    modeState: {
      rules: "traps",
      phase,
      topicIndex: over.topic ?? 0,
      topicCount: 2,
      title: over.long ? LONG_TITLE : TITLE,
      entriesJson: JSON.stringify(names(opened, over.long ?? false)),
      turnTeamId: over.turn ?? A,
      pickerParticipantId: over.picker ?? null,
      pickerStandInAt: null,
      pendingEntryId: over.pending ?? null,
      lastOpeningJson:
        phase === "reveal" && last
          ? JSON.stringify({
              entryId: last[0],
              teamId: last[1],
              kind: last[2],
              points: last[2] === "trap" ? 2 : last[2] === "real" ? 1 : 0,
              pointsTeamId:
                last[2] === "wrong"
                  ? null
                  : last[2] === "real"
                    ? last[1]
                    : last[1] === A
                      ? B
                      : A,
            })
          : null,
      plantedTeamIdsJson: JSON.stringify(over.planted ?? []),
      scoresJson: JSON.stringify({ [A]: scores[0], [B]: scores[1] }),
      remaining: 5 - opened.filter(([, , kind]) => kind === "real").length,
      deadlineAt: at((over.secondsLeft ?? 12) * 1000 + (over.visibleInMs ?? 0)),
      visibleFrom: over.visibleInMs ? at(over.visibleInMs) : null,
      topicResultJson: end
        ? JSON.stringify({
            traps: TRAPS,
            scores: { [A]: scores[0], [B]: scores[1] },
            entries: names(opened, over.long ?? false, true),
          })
        : null,
      winnerTeamId: over.winner ?? null,
      lastTopic: end ? Boolean(over.winner) : null,
      ...(over.own
        ? {
            ownTrapsJson: JSON.stringify(
              over.own.traps ?? TRAPS[over.own.team],
            ),
            planterParticipantId: over.own.planter ?? null,
            planterStandInAt: null,
            isAssignedActor: over.own.assigned ?? false,
          }
        : {}),
    },
    activeRound: {
      id: "round-top5",
      sequence: 1,
      status: "active",
      modeState: { phase },
      transitionRevision: 1,
      createdAt: "2026-12-15T17:59:40.000Z",
      startedAt: "2026-12-15T17:59:40.000Z",
    },
  } as unknown as BenchRuntime;
};

const picking = { opened: OPENED, scores: [3, 1] as [number, number] };
const topic = (title: string, a: number, b: number) => ({
  contentItemId: title,
  title,
  scores: { [A]: a, [B]: b },
});

export const top5: MechanicBenchFixture = {
  modeKey: "top-5",
  challengeKey: "top-5",
  challengeName: "أفضل 5",
  requiresPhones: true,
  challenge: {
    count: state("planting", { secondsLeft: 45, visibleInMs: 1_700 }),
    planting: state("planting", { secondsLeft: 31, planted: [B] }),
    picking: state("picking", { ...picking, picker: "p-a1" }),
    "picking-long": state("picking", {
      ...picking,
      picker: "p-a1",
      long: true,
    }),
    first: state("picking", { turn: B, picker: "p-b2", secondsLeft: 20 }),
    suspense: state("suspense", { ...picking, pending: "c10" }),
    real: state("reveal", { opened: OPENED, scores: [3, 1], turn: B }),
    trap: state("reveal", {
      opened: OPENED.slice(0, 2),
      scores: [3, 0],
      turn: B,
    }),
    wrong: state("reveal", { opened: OPENED.slice(0, 3), scores: [3, 0] }),
    "topic-end": state("topic-end", { opened: ALL, scores: [4, 5] }),
    "topic-end-long": state("topic-end", {
      opened: ALL,
      scores: [4, 5],
      long: true,
    }),
    decider: state("topic-end", { opened: ALL, scores: [9, 9], topic: 1 }),
    completed: state("completed", {
      opened: ALL,
      scores: [12, 9],
      topic: 2,
      winner: A,
    }),
  },
  phone: {
    count: {
      participantId: "p-a1",
      runtime: state("planting", {
        secondsLeft: 45,
        visibleInMs: 1_700,
        own: { team: A, planter: "p-a1", assigned: true, traps: [] },
      }),
    },
    plant: {
      participantId: "p-a1",
      runtime: state("planting", {
        secondsLeft: 31,
        own: { team: A, planter: "p-a1", assigned: true, traps: ["c2"] },
      }),
    },
    "plant-ready": {
      participantId: "p-a1",
      runtime: state("planting", {
        secondsLeft: 9,
        own: { team: A, planter: "p-a1", assigned: true },
      }),
    },
    "plant-long": {
      participantId: "p-a1",
      runtime: state("planting", {
        secondsLeft: 31,
        long: true,
        own: { team: A, planter: "p-a1", assigned: true },
      }),
    },
    "plant-teammate": {
      participantId: "p-a2",
      runtime: state("planting", {
        secondsLeft: 31,
        own: { team: A, planter: "p-a1", traps: ["c2", "c4"] },
      }),
    },
    planted: {
      participantId: "p-b1",
      runtime: state("planting", {
        secondsLeft: 31,
        planted: [B],
        own: { team: B },
      }),
    },
    pick: {
      participantId: "p-a1",
      runtime: state("picking", {
        ...picking,
        picker: "p-a1",
        own: { team: A, assigned: true },
      }),
    },
    "pick-long": {
      participantId: "p-a1",
      runtime: state("picking", {
        ...picking,
        long: true,
        picker: "p-a1",
        own: { team: A, assigned: true },
      }),
    },
    "pick-teammate": {
      participantId: "p-a2",
      runtime: state("picking", {
        ...picking,
        picker: "p-a1",
        own: { team: A },
      }),
    },
    "their-turn": {
      participantId: "p-b1",
      runtime: state("picking", {
        ...picking,
        picker: "p-a1",
        own: { team: B },
      }),
    },
    suspense: {
      participantId: "p-a1",
      runtime: state("suspense", {
        ...picking,
        pending: "c10",
        own: { team: A },
      }),
    },
    real: {
      participantId: "p-b1",
      runtime: state("reveal", { ...picking, turn: B, own: { team: B } }),
    },
    caught: {
      participantId: "p-b1",
      runtime: state("reveal", {
        opened: OPENED.slice(0, 2),
        scores: [3, 0],
        turn: B,
        own: { team: B },
      }),
    },
    catch: {
      participantId: "p-a1",
      runtime: state("reveal", {
        opened: OPENED.slice(0, 2),
        scores: [3, 0],
        turn: B,
        own: { team: A },
      }),
    },
    wrong: {
      participantId: "p-a1",
      runtime: state("reveal", {
        opened: OPENED.slice(0, 3),
        scores: [3, 0],
        own: { team: A },
      }),
    },
    "topic-end": {
      participantId: "p-b1",
      runtime: state("topic-end", {
        opened: ALL,
        scores: [4, 5],
        own: { team: B },
      }),
    },
  },
  result: {
    winnerTeamId: A,
    details: {
      rules: "traps",
      topics: [topic(TITLE, 5, 4), topic(LONG_TITLE, 6, 3)],
      totals: { [A]: 11, [B]: 7 },
      decidedBy: "points",
      winnerTeamId: A,
    },
  },
  resultVariants: {
    "three-topics": {
      winnerTeamId: B,
      details: {
        rules: "traps",
        topics: [
          topic(TITLE, 5, 4),
          topic(LONG_TITLE, 3, 4),
          topic(TITLE, 2, 4),
        ],
        totals: { [A]: 10, [B]: 12 },
        decidedBy: "points",
        winnerTeamId: B,
      },
    },
    "last-topic": {
      winnerTeamId: B,
      details: {
        rules: "traps",
        topics: [topic(TITLE, 5, 4), topic(LONG_TITLE, 3, 4)],
        totals: { [A]: 8, [B]: 8 },
        decidedBy: "last-topic",
        winnerTeamId: B,
      },
    },
  },
};

import { personPhrase } from "../match/person-phrases";
import { TOP5_COPY } from "./top5-view-model";
import { forName } from "./bomb-view-model";

/**
 * «أفضل 5» by «ازرعوا الفخ»: ten names, five of them real, and three traps each
 * team plants in secret. The runtime as its screens read it, and every word
 * they say. Pure: no React, no clock.
 *
 * An unopened name is its label and nothing else, and a team's traps reach only
 * its own phones, so nothing here can tell early.
 */

/** Seconds of each window (backend `TOP5_PLANT_SECONDS`, `TOP5_PICK_SECONDS`). */
export const TOP5_PLANT_SECONDS = 45;
export const TOP5_PICK_SECONDS = 20;
export const TOP5_TRAPS_EACH = 3;

export type Top5TrapsPhase =
  "planting" | "picking" | "suspense" | "reveal" | "topic-end" | "completed";

export type Top5NameKind = "real" | "trap" | "wrong";

export interface Top5Name {
  id: string;
  label: string;
  /** The rest is absent until the name is open. */
  kind?: Top5NameKind;
  /** Who opened it. */
  teamId?: string;
  rank?: number | null;
  valueLabel?: string;
}

export interface Top5Opening {
  entryId: string;
  teamId: string;
  kind: Top5NameKind;
  points: number;
  pointsTeamId: string | null;
}

/** A topic that is over: every place, and both teams' traps. */
export interface Top5TopicEnd {
  traps: Record<string, string[]>;
  scores: Record<string, number>;
  entries: Top5Name[];
}

export interface Top5TrapsPlay {
  phase: Top5TrapsPhase;
  title: string;
  topicIndex: number;
  topicCount: number;
  names: Top5Name[];
  turnTeamId: string | undefined;
  picker: Top5Holder;
  pendingEntryId: string | undefined;
  opening: Top5Opening | undefined;
  plantedTeamIds: string[];
  scores: Record<string, number>;
  remaining: number;
  deadlineAt: string | undefined;
  visibleFrom: string | undefined;
  end: Top5TopicEnd | undefined;
  /** Nothing comes after this topic. */
  lastTopic: boolean;
  winnerTeamId: string | undefined;
  /** This phone's own team only. */
  ownTraps: string[];
  planter: Top5Holder;
}

/** Whose press it is, and when a teammate may do it instead. */
export interface Top5Holder {
  participantId: string | undefined;
  standInAt: string | undefined;
}

function parse<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return (JSON.parse(value) as T) ?? fallback;
  } catch {
    return fallback;
  }
}
const text = (value: unknown) =>
  typeof value === "string" && value ? value : undefined;

export function readTop5Traps(state: Record<string, unknown>): Top5TrapsPlay {
  const end = parse<Top5TopicEnd | undefined>(state.topicResultJson, undefined);
  return {
    phase: (text(state.phase) ?? "planting") as Top5TrapsPhase,
    title: text(state.title) ?? TOP5_COPY.name,
    topicIndex: Number(state.topicIndex ?? 0),
    topicCount: Number(state.topicCount ?? 2),
    names: end?.entries ?? parse<Top5Name[]>(state.entriesJson, []),
    turnTeamId: text(state.turnTeamId),
    picker: {
      participantId: text(state.pickerParticipantId),
      standInAt: text(state.pickerStandInAt),
    },
    pendingEntryId: text(state.pendingEntryId),
    opening: parse<Top5Opening | undefined>(state.lastOpeningJson, undefined),
    plantedTeamIds: parse<string[]>(state.plantedTeamIdsJson, []),
    scores: parse<Record<string, number>>(state.scoresJson, {}),
    remaining: Number(state.remaining ?? 5),
    deadlineAt: text(state.deadlineAt),
    visibleFrom: text(state.visibleFrom),
    end,
    lastTopic: state.lastTopic === true,
    winnerTeamId: text(state.winnerTeamId),
    ownTraps: parse<string[]>(state.ownTrapsJson, []),
    planter: {
      participantId: text(state.planterParticipantId),
      standInAt: text(state.planterStandInAt),
    },
  };
}

/** The ring of the two windows a team is waited for in; none in the rest. */
export function top5TrapsClock(
  phase: Top5TrapsPhase,
  remainingMs: number | undefined,
): { seconds: number; fraction: number } | undefined {
  if (phase !== "planting" && phase !== "picking") return undefined;
  if (remainingMs === undefined) return undefined;
  const whole =
    (phase === "planting" ? TOP5_PLANT_SECONDS : TOP5_PICK_SECONDS) * 1000;
  // While the names are still behind the count, the window has not begun.
  const ms = Math.min(whole, Math.max(0, remainingMs));
  return { seconds: Math.ceil(ms / 1000), fraction: ms / whole };
}

/** The teams whose trap stands on a name, once the topic is over. */
export const top5TrappersOf = (end: Top5TopicEnd | undefined, id: string) =>
  Object.keys(end?.traps ?? {}).filter((team) =>
    end!.traps[team]!.includes(id),
  );

/** The words. Plural: a side is a team, however many hold its phones. */
export const TOP5_TRAPS_COPY = {
  name: TOP5_COPY.name,
  motto: "ازرعوا الفخ لخصمكم، ولا تطيحون في فخّه",
  plant: "ازرعوا 3 أفخاخ",
  plantHint: "على أسماء مو من أفضل 5، وخصمكم يحسبها منهم",
  plantIt: "ازرعوهم",
  planting: "يزرعون أفخاخهم…",
  planted: "الأفخاخ جاهزة",
  plantTv: "كل فريق يزرع 3 أفخاخ بالسر من جواله",
  turnAsk: "مين من الخمسة؟",
  turnHint: "اختاروا اسم واحد",
  yourTurn: "دوركم",
  theirTurn: "دورهم",
  trapHere: "هنا الفخ",
  ownTrap: "فخّكم",
  theirTraps: "أفخاخهم",
  wasTrapped: "كان مفخّخ",
  notOne: "مو من الخمسة",
  showTraps: "وين أفخاخنا؟",
  hideTraps: "أخفوا أفخاخنا",
  suspense: "نشوف…",
  real: "من الخمسة!",
  trap: "فخ!",
  wrong: "غلط!",
  noTrap: "بس ما عليه فخ",
  level: "تعادل",
  decider: "تعادل! باقي الفاصل",
  topics: "المواضيع",
  settledByLast: "تعادل بالنقاط، والموضوع الأخير حسمها",
} as const;

const PLACES = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس"];
export const top5Place = (rank: number) => PLACES[rank] ?? String(rank);

/** «الموضوع 1 من 2», «الموضوع 3 الفاصل». */
export const top5TopicLine = (index: number, count: number) =>
  index >= 2
    ? `الموضوع ${index + 1} الفاصل`
    : `الموضوع ${index + 1} من ${count}`;

/** «باقي فخّين»: what is left to plant, until the three are down. */
export const top5PlantButton = (chosen: number) => {
  const left = TOP5_TRAPS_EACH - chosen;
  if (left <= 0) return TOP5_TRAPS_COPY.plantIt;
  return `باقي ${left === 1 ? "فخ واحد" : left === 2 ? "فخّين" : `${left} أفخاخ`}`;
};

/** «الأول · 140 هدف». */
export const top5PlaceLine = (name: Pick<Top5Name, "rank" | "valueLabel">) =>
  [name.rank ? top5Place(name.rank) : "", name.valueLabel]
    .filter(Boolean)
    .join(" · ");

export const top5LeftLine = (left: number) => `باقي ${left} من الخمسة`;

export const top5PointsWord = (points: number) =>
  points === 1 ? "نقطة" : points === 2 ? "نقطتين" : `${points} نقاط`;
export const top5PointsLine = (points: number, teamName: string) =>
  `${top5PointsWord(points)} ${forName(teamName)}`;

export const top5CaughtLine = (catcher: string, caught: string) =>
  `${catcher} صاد ${caught}!`;
/** The same with one player a side: no verb beside either's name. */
export const top5CaughtAlone = (won: boolean, rival: string) =>
  won ? `صدتوا ${rival}!` : `طحتوا في فخ ${rival}!`;

export const top5NotOneLine = (label: string) =>
  `${label} ${TOP5_TRAPS_COPY.notOne}`;
export const top5TrapsOfLine = (teamName: string) => `أفخاخ ${teamName}`;
export const top5PlantingLine = (teamName: string) =>
  `${teamName} ${TOP5_TRAPS_COPY.planting}`;
export const top5ChoosesLine = (name: string) => personPhrase("choice", name);

/**
 * How the topic left things: who took the challenge, that a third topic
 * settles it, or who is ahead.
 */
export function top5EndLine(
  play: Pick<
    Top5TrapsPlay,
    "lastTopic" | "winnerTeamId" | "topicIndex" | "topicCount" | "scores"
  >,
  teams: ReadonlyArray<{ id: string; name: string }>,
): string {
  if (play.lastTopic) {
    const winner = teams.find((team) => team.id === play.winnerTeamId);
    return winner ? `الفوز لفريق ${winner.name}` : TOP5_TRAPS_COPY.level;
  }
  const [first, second] = teams;
  const gap =
    (play.scores[first?.id ?? ""] ?? 0) - (play.scores[second?.id ?? ""] ?? 0);
  if (gap === 0) {
    return play.topicIndex + 1 >= play.topicCount
      ? TOP5_TRAPS_COPY.decider
      : TOP5_TRAPS_COPY.level;
  }
  return `${(gap > 0 ? first : second)?.name ?? ""} متقدم`;
}

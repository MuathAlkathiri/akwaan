import { personPhrase } from "../match/person-phrases";

/**
 * «أفضل 5» as its screens read it: the runtime the server projects, parsed
 * once, and the copy every screen shares. Pure — no React, no clock.
 *
 * What the runtime carries during play is public on purpose: the card in
 * front of the deciding team, who decides, and who holds which card (kept or
 * slipped). The rank and the card's figure («71 هدف») are not in it at all;
 * they arrive with the result, so nothing here can show them early.
 */

/** Seconds a team has on one card (backend `TOP5_TURN_SECONDS`). */
export const TOP5_TURN_SECONDS = 30;
/** How long «دسّوها عليهم!» holds the room's screen after a give. */
export const TOP5_SLIP_MS = 2600;
/** The last stretch that ticks on the room's screen. */
export const TOP5_TICK_FROM_SECONDS = 5;

export const TOP5_COPY = {
  name: "أفضل 5",
  ask: "يحتفظون فيها، ولا يدسّونها؟",
  waiting: "ينتظرون",
  slipped: "دسّوها",
  received: "جتهم بطاقة",
  slipStamp: "دسّوها عليهم!",
  slippedTag: "مدسوسة",
  keep: "احتفظ فيها",
  keepLine: "تحسها من أفضل 5؟ خلها عندكم",
  give: "دسّها عليهم",
  giveLine: "تحسها فخ؟ ارمها عليهم",
  sending: "نرسل قراركم…",
  mayGive: "ممكن يدسّونها عليكم!",
  yourCards: "بطاقاتكم",
  /** Under the names once a team has its five. */
  fullStatus: "امتلأت أماكنهم",
  takesRest: "الباقي يجيهم",
  ownFull: "امتلأت أماكنكم",
  restToThem: "الباقي يروح عندهم",
  otherFull: "امتلأت أماكنهم",
  restToUs: "الباقي يجيكم",
  done: "خلصت البطاقات. شوفوا الكشف على الشاشة.",
  doneTv: "خلصت البطاقات العشر. نجهّز الكشف…",
  inTop5: (rank: number) => `من أفضل 5، المركز ${rank}`,
  outTop5: "برا أفضل 5!",
  resultList: "أفضل 5 طلعت عند مين؟",
} as const;

/**
 * The phones' words when there is no TV and a side is one player: said to that
 * player alone, and about the other by name.
 */
export const top5Alone = (other: string) => ({
  keep: TOP5_COPY.keep,
  keepLine: "تحسها من أفضل 5؟ خلها عندك",
  give: `دسّها على ${other}`,
  giveLine: `تحسها فخ؟ ارمها على ${other}`,
  sending: "نرسل قرارك…",
  ownLeft: (left: number) => `باقي لك ${top5PlacesLeft(left)}`,
  otherLeft: (left: number) => `الباقي عند ${other}: ${top5PlacesLeft(left)}`,
  mayGive: "ممكن تندسّ عليك!",
  yourCards: "بطاقاتك",
  ownFull: "امتلأت أماكنك",
  otherFull: top5FullLine(other),
  restToOther: top5RestLine(other),
  restToYou: "الباقي يجيك",
  done: TOP5_COPY.doneTv,
});
export type Top5AloneCopy = ReturnType<typeof top5Alone>;

export const top5CardLine = (current: number, total: number) =>
  `البطاقة ${current} من ${total}`;
export const top5RevealLine = (current: number, total: number) =>
  `نكشف ${current} من ${total}`;
export const top5DeciderLine = (name: string) => personPhrase("decision", name);
export const top5DecidingLine = (teamName: string) => `${teamName} يقررون`;

export interface Top5Card {
  id: string;
  label: string;
  shortLabel?: string;
  media?: { url?: string; altText?: string };
}

/** «امتلأت أماكن أسود الشمال!»: said once, as the team fills up. */
export const top5FullLine = (teamName: string) => `امتلأت أماكن ${teamName}!`;
export const top5RestLine = (teamName: string) =>
  `الباقي يروح عند ${teamName}`;
/** Under a name that places itself. */
export const top5PlacingLine = (teamName: string) => `يروح عند ${teamName}`;
/** «3 أماكن», «مكانين», «مكان واحد». */
export const top5PlacesLeft = (left: number) =>
  left === 1 ? "مكان واحد" : left === 2 ? "مكانين" : `${left} أماكن`;

export type Top5Resolution =
  | "submitted"
  | "host-skipped"
  | "timed-out"
  /** The other team was full, so nobody decided. */
  | "auto-placed";

export interface Top5OwnershipRecord {
  turn: number;
  entryId: string;
  label: string;
  actingTeamId: string;
  ownerTeamId: string;
  action: "keep" | "give";
  resolutionReason: Top5Resolution;
}

function parse<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/** The playing state, from the runtime and its active round. */
export interface Top5PlayState {
  title: string;
  /** `placing`: one team is full, and the rest go to the other by themselves. */
  phase: "deciding" | "placing" | "completed";
  /** How many cards a team may hold; absent in a challenge without the rule. */
  teamPlaces: number | undefined;
  /** While placing: the team the rest go to. */
  placingTeamId: string | undefined;
  /** While placing: when the card comes up; before it, «امتلأت أماكن …». */
  placingFrom: string | undefined;
  card: Top5Card | null;
  cardNumber: number;
  cardCount: number;
  activeTeamId: string;
  activeParticipantId: string;
  assignmentSequence: number | undefined;
  ownership: Top5OwnershipRecord[];
  /** When the card in front of the team runs out, server time. */
  deadlineAt: string | undefined;
  /** When the first card comes up, after the 3-2-1 count; server time. */
  visibleFrom: string | undefined;
}

export function readTop5Play(
  runtimeState: Record<string, unknown>,
  roundState: Record<string, unknown>,
): Top5PlayState {
  const completed =
    roundState.phase === "completed" || runtimeState.phase === "completed";
  const placing = !completed && runtimeState.phase === "placing";
  return {
    title: String(runtimeState.title || TOP5_COPY.name),
    phase: completed ? "completed" : placing ? "placing" : "deciding",
    teamPlaces:
      typeof runtimeState.teamPlaces === "number"
        ? runtimeState.teamPlaces
        : undefined,
    placingTeamId:
      placing && typeof runtimeState.placingTeamId === "string"
        ? runtimeState.placingTeamId
        : undefined,
    placingFrom:
      placing && typeof runtimeState.placingFrom === "string"
        ? runtimeState.placingFrom
        : undefined,
    card: parse<Top5Card | null>(roundState.currentCardJson, null),
    cardNumber: Number(roundState.cardNumber ?? 1),
    cardCount: Number(roundState.cardCount ?? 10),
    activeTeamId: String(roundState.activeTeamId ?? ""),
    activeParticipantId: String(roundState.activeParticipantId ?? ""),
    assignmentSequence:
      typeof roundState.assignmentSequence === "number"
        ? roundState.assignmentSequence
        : undefined,
    ownership: parse<Top5OwnershipRecord[]>(runtimeState.ownershipJson, []),
    deadlineAt:
      !completed && !placing && typeof runtimeState.deadlineAt === "string"
        ? runtimeState.deadlineAt
        : undefined,
    visibleFrom:
      typeof runtimeState.visibleFrom === "string"
        ? runtimeState.visibleFrom
        : undefined,
  };
}

/**
 * The give that has just happened, while «دسّوها عليهم!» still holds the room.
 *
 * Derived from the server, never from a local event, so a screen that loads
 * in the middle sees the same moment: the next card's clock starts when the
 * previous card is decided, so its deadline minus the turn says when that was.
 */
export function top5SlipMoment(
  play: Top5PlayState,
  serverNowMs: number | undefined,
): Top5OwnershipRecord | undefined {
  if (play.phase !== "deciding" || !play.deadlineAt) return undefined;
  if (serverNowMs === undefined) return undefined;
  const last = play.ownership[play.ownership.length - 1];
  if (!last || last.action !== "give") return undefined;
  if (last.turn !== play.cardNumber - 2) return undefined;
  const decidedAtMs = Date.parse(play.deadlineAt) - TOP5_TURN_SECONDS * 1000;
  const since = serverNowMs - decidedAtMs;
  return since >= 0 && since < TOP5_SLIP_MS ? last : undefined;
}

/**
 * The line under a revealed card, from who decided and whether it was real:
 * «الفريق الثاني دسّوها على معذه وطلعت صح!», «معذه دسّوها عليهم!».
 */
export function top5RevealSentence(input: {
  actingTeamName: string;
  ownerTeamName: string;
  given: boolean;
  inTop5: boolean;
  /** It came by itself: nobody kept it and nobody slipped it. */
  autoPlaced?: boolean;
}): string {
  if (input.autoPlaced) {
    return `راحت عند ${input.ownerTeamName} لحالها وطلعت ${input.inTop5 ? "صح" : "فخ"}!`;
  }
  if (input.given) {
    return input.inTop5
      ? `${input.actingTeamName} دسّوها على ${input.ownerTeamName} وطلعت صح!`
      : `${input.actingTeamName} دسّوها عليهم!`;
  }
  return input.inTop5
    ? `${input.ownerTeamName} احتفظوا فيها وطلعت صح!`
    : `${input.ownerTeamName} احتفظوا فيها وطلعت فخ!`;
}

/** The same line with one player a side: no verb after either name. */
export function top5RevealSentenceAlone(input: {
  acting: string;
  owner: string;
  given: boolean;
  inTop5: boolean;
  autoPlaced?: boolean;
}): string {
  const verdict = `وطلعت ${input.inTop5 ? "صح" : "فخ"}!`;
  if (input.autoPlaced) return `راحت عند ${input.owner} لحالها، ${verdict}`;
  return input.given
    ? `من ${input.acting} إلى ${input.owner}، ${verdict}`
    : `عند ${input.owner}، ${verdict}`;
}

/** Whole seconds left and the share of the card's window, for the ring. */
export function top5Clock(remainingMs: number | undefined): {
  seconds: number;
  fraction: number;
} {
  const ms = Math.max(0, remainingMs ?? TOP5_TURN_SECONDS * 1000);
  return {
    seconds: Math.ceil(ms / 1000),
    fraction: Math.min(1, ms / (TOP5_TURN_SECONDS * 1000)),
  };
}

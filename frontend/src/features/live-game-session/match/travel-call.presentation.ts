import type { GameplayRuntimeSnapshot } from "../model";
import type { LatLng } from "./travel-call-map.geometry";

export const TRAVEL_CALL_MODE_KEY = "travel-call";
export const TRAVEL_CALL_CHALLENGE_NAME = "رسالة من المسافر";

export const TRAVEL_CALL_PLACE_COMMAND = "place-travel-call-pin";
export const TRAVEL_CALL_LOCK_COMMAND = "lock-travel-call-pin";
export const TRAVEL_CALL_ADVANCE_COMMAND = "advance-travel-call";
export const TRAVEL_CALL_PHOTO_COMMAND = "ready-travel-call-photo";
export const TRAVEL_CALL_MESSAGE_COMMAND = "send-travel-call-message";
export const TRAVEL_CALL_FINISH_COMMAND = "finish-travel-call-description";

/** The server's own timings, for drawing the clock only. */
export const TRAVEL_CALL_CLUE_MS = 12_000;
const TRAVELLER_ROUND_MS = 45_000;

/** What a traveller may write in one round; the server holds them to it. */
export const TRAVEL_CALL_MAX_MESSAGES = 5;
export const TRAVEL_CALL_MESSAGE_CHARACTERS = 60;

/** What a round asks for: the whole of a country, or one exact spot. */
export type TravelCallAnswer = "country" | "landmark";

/** What every screen opens a round with, so nobody hunts a spot for a country. */
export function travelCallQuestion(
  answer: TravelCallAnswer,
  who: string,
): string {
  return answer === "country" ? `${who} في أي دولة؟` : `وين ${who} بالضبط؟`;
}

/** What a player is told to do when رائد is the one who pins. */
export function travelCallDescribeTitle(answer: TravelCallAnswer): string {
  return answer === "country" ? "وصّف الدولة لرائد" : "وصّف المكان لرائد";
}

export const TRAVEL_CALL_MESSAGE_NAMES = [
  "الرسالة الأولى",
  "الرسالة الثانية",
  "الرسالة الثالثة",
] as const;

/** «3 نقاط»، «نقطتين»، «نقطة». */
export function travelCallPointsLabel(points: number): string {
  if (points <= 0) return "ولا نقطة";
  if (points === 1) return "نقطة";
  if (points === 2) return "نقطتين";
  return points <= 10 ? `${points} نقاط` : `${points} نقطة`;
}

/** What locking pays while a message is the newest: 3, then 2, then 1. */
export function travelCallPointsAt(clueIndex: number): number {
  return Math.max(1, 3 - clueIndex);
}

export function travelCallLockLabel(clueIndex: number): string {
  const points = travelCallPointsAt(clueIndex);
  return `ثبّت المكان الحين ${points > 2 ? "بـ" : "ب"}${travelCallPointsLabel(points)}`;
}

export function travelCallNextMessageLine(seconds: number): string {
  const after =
    seconds <= 1
      ? "ثانية"
      : seconds === 2
        ? "ثانيتين"
        : seconds <= 10
          ? `${seconds} ثواني`
          : `${seconds} ثانية`;
  return `الرسالة الجاية بعد ${after}`;
}

/** The server measures in fractions of a kilometre; people read whole ones. */
export function travelCallKm(km: number): string {
  return `${Math.round(km).toLocaleString("en-US")} كم`;
}

/** Beside a pin on the result's map. A country is 0 km away only from inside. */
export function travelCallPinLabel(
  km: number,
  answer: TravelCallAnswer,
): string {
  if (answer === "landmark") return travelCallKm(km);
  return km === 0 ? "داخل البلد" : travelCallKm(Math.max(1, km));
}

/**
 * How far, and where a point went: «بعيدين 74 كم بس» when it paid in full,
 * «بعيدين 288 كم ولهم نقطتين، وراحت وحدة بكلمة ممنوعة» when it did not. For a
 * country, «داخل البلد» or «بعيدين 140 كم عن حدوده».
 */
export function travelCallScoreLine(
  team: TravelCallTeamRound,
  whose: "لهم" | "لكم",
  answer: TravelCallAnswer,
): string {
  if (team.km === null) return "";
  const country = answer === "country";
  const label = travelCallPinLabel(team.km, answer);
  const far =
    country && team.km === 0
      ? label
      : `بعيدين ${label}${country ? " عن حدوده" : ""}`;
  const { basePoints = team.points, penalty = 0 } = team;
  if (basePoints <= 0) return far;
  if (penalty <= 0) return country ? far : `${far} بس`;
  const lost =
    basePoints === 1
      ? "وراحت بكلمة ممنوعة"
      : penalty >= basePoints
        ? "وراحت كلها بكلمات ممنوعة"
        : penalty === 1
          ? "وراحت وحدة بكلمة ممنوعة"
          : "وراحت ثنتين بكلمات ممنوعة";
  return `${far} و${whose} ${travelCallPointsLabel(basePoints)}، ${lost}`;
}

/**
 * One against one, under a player's name: how near the pin came and what went
 * to a forbidden word. The pin is the subject, so the line fits either player.
 */
export function travelCallSoloLine(
  team: TravelCallTeamRound,
  answer: TravelCallAnswer,
  described: boolean,
): string {
  if (team.km === null) {
    if (!described) return "بدون دبوس";
    return team.messages?.length ? "رائد ما عرف المكان" : "بدون وصف";
  }
  const label = travelCallPinLabel(team.km, answer);
  const where =
    answer === "country"
      ? team.km === 0
        ? label
        : `يبعد ${label} عن حدوده`
      : `يبعد ${label}`;
  const line = described ? `دبوس رائد ${where}` : where;
  const { penalty = 0 } = team;
  if (penalty <= 0) return line;
  const lost =
    penalty === 1 ? "نقطة" : penalty === 2 ? "نقطتين" : `${penalty} نقاط`;
  return `${line}، وراحت ${lost} بكلمات ممنوعة`;
}

export function travelCallMessagesLeftLine(left: number): string {
  if (left <= 0) return "خلصت رسائلك";
  if (left === 1) return "باقي لك رسالة وحدة";
  if (left === 2) return "باقي لك رسالتين";
  return `باقي لك ${left} رسائل`;
}

/** What stopped the last message, and what it cost. */
export function travelCallBlockedLines(
  blocked: TravelCallBlocked,
  solo = false,
): [string, string] {
  if (blocked.word === null) {
    return ["بدون اسم المكان ولا رموز", "وصّفه بكلامك وأرسلها"];
  }
  return blocked.costsPoint
    ? [
        `«${blocked.word}» ممنوعة، راحت ${solo ? "عليك" : "عليكم"} نقطة`,
        "رسالتك ما وصلت. غيّرها وأرسلها",
      ]
    : [`«${blocked.word}» ممنوعة، ورسالتك ما وصلت`, "غيّرها وأرسلها"];
}

/** The server counts a character as a person does: an emoji is one. */
export function travelCallMessageDraft(value: string): string {
  return [...value].slice(0, TRAVEL_CALL_MESSAGE_CHARACTERS).join("");
}

export interface TravelCallBlocked {
  text: string;
  /** Null when it was no forbidden word, but the name or a code for it. */
  word: string | null;
  /** False once there was no point left to lose. */
  costsPoint: boolean;
}

/** What only the traveller's own phone is sent. */
export interface TravelCallTraveller {
  media?: { type: string; url: string } | null;
  forbidden: string[];
  messagesLeft: number;
  blocked: TravelCallBlocked | null;
}

export interface TravelCallTeamRound {
  teamId: string;
  /** Null when رائد wrote to both teams. */
  travellerId?: string | null;
  holderId: string;
  pin: LatLng | null;
  km: number | null;
  /** What the distance earned, and what forbidden words took from it. */
  basePoints?: number;
  penalty?: number;
  points: number;
  lockedAtClue: number | null;
  messages?: string[];
  lastBlocked?: { text: string; word: string } | null;
}

export interface TravelCallReveal {
  roundIndex: number;
  form?: TravelCallView["form"];
  /** رائد could not read what the players wrote, and described it himself. */
  turned?: boolean;
  answer?: TravelCallAnswer;
  /** The landmark's name, or the country's own. */
  placeName: string;
  country: string;
  mapKey: string;
  /** Which country to light, when one was asked for. */
  countryIso3?: string;
  /** What the photo of a country shows. */
  sight?: string;
  /** A landmark's spot. */
  lat?: number;
  lng?: number;
  teams: TravelCallTeamRound[];
  /** The place's photo; it travels with the reveal and never before it. */
  media?: { type: string; url: string; altText?: string } | null;
  resolvedAt: string;
}

export interface TravelCallView {
  phase:
    | "preparing"
    | "gathering"
    | "briefing"
    | "playing"
    | "reading"
    | "revealed"
    | "completed";
  /**
   * A player writes to each team, رائد writes to both, or each player writes to
   * رائد.
   */
  form: "traveller" | "character" | "describe";
  /** One against one with no TV: every line is said to one player. */
  solo: boolean;
  /** This round began as one to describe, and رائد could not read. */
  turned: boolean;
  /** All that is said of the place before the result. */
  answer: TravelCallAnswer;
  roundIndex: number;
  roundCount: number;
  mapKey?: string;
  teamIds: string[];
  /** When the count before the first round ends. */
  visibleFrom?: string;
  endsAt?: string;
  clueIndex: number;
  clueCount: number;
  /** The messages shown so far; the server sends no other. */
  clues: string[];
  roles: Record<string, { travellerId: string | null; holderId: string }>;
  teamStatus: Record<string, { locked: boolean }>;
  actorTeamId?: string;
  isMapHolder: boolean;
  isTraveller: boolean;
  /** Was this round's traveller and was replaced: no map for them. */
  hasSeenPhoto: boolean;
  traveller?: TravelCallTraveller;
  /** The viewer's own team's messages. The other team's are never sent. */
  messages: string[];
  /** How many each traveller has sent: the room's screen only, and no text. */
  messageCounts: Record<string, number>;
  /** The viewer's own team's pin. The other team's is never sent. */
  ownPin?: LatLng;
  reveal?: TravelCallReveal;
}

function json<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || !value) return fallback;
  try {
    return (JSON.parse(value) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

const text = (value: unknown): string | undefined =>
  typeof value === "string" && value ? value : undefined;

export function readTravelCallView(
  state: GameplayRuntimeSnapshot["modeState"],
): TravelCallView {
  return {
    phase: (text(state.phase) ?? "preparing") as TravelCallView["phase"],
    form:
      state.form === "traveller" || state.form === "describe"
        ? state.form
        : "character",
    solo: state.describes === true,
    turned: state.turned === true,
    answer: state.answer === "country" ? "country" : "landmark",
    roundIndex: Number(state.roundIndex ?? 0),
    roundCount: Number(state.roundCount ?? 3),
    mapKey: text(state.mapKey),
    teamIds: json<string[]>(state.teamIdsJson, []),
    visibleFrom: text(state.visibleFrom),
    endsAt: text(state.endsAt),
    clueIndex: Number(state.clueIndex ?? 0),
    clueCount: Number(state.clueCount ?? 3),
    clues: json<string[]>(state.cluesJson, []),
    roles: json<TravelCallView["roles"]>(state.rolesJson, {}),
    teamStatus: json<TravelCallView["teamStatus"]>(state.teamStatusJson, {}),
    actorTeamId: text(state.actorTeamId),
    isMapHolder: state.isMapHolder === true,
    isTraveller: state.isTraveller === true,
    hasSeenPhoto: state.hasSeenPhoto === true,
    traveller: json<TravelCallTraveller | undefined>(
      state.travellerJson,
      undefined,
    ),
    messages: json<string[]>(state.messagesJson, []),
    messageCounts: json<Record<string, number>>(state.messageCountsJson, {}),
    ownPin: json<LatLng | undefined>(state.ownPinJson, undefined),
    reveal: json<TravelCallReveal | undefined>(state.revealJson, undefined),
  };
}

/** How long this round's whole clock is. */
export function travelCallRoundMs(view: TravelCallView): number {
  return view.form === "character"
    ? TRAVEL_CALL_CLUE_MS * view.clueCount
    : TRAVELLER_ROUND_MS;
}

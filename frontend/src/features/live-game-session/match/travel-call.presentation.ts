import type { GameplayRuntimeSnapshot } from "../model";
import type { LatLng } from "./travel-call-map.geometry";

export const TRAVEL_CALL_MODE_KEY = "travel-call";
export const TRAVEL_CALL_CHALLENGE_NAME = "رسالة من المسافر";

export const TRAVEL_CALL_PLACE_COMMAND = "place-travel-call-pin";
export const TRAVEL_CALL_LOCK_COMMAND = "lock-travel-call-pin";
export const TRAVEL_CALL_ADVANCE_COMMAND = "advance-travel-call";

/** The server's own timings for the character form, for drawing the clock only. */
export const TRAVEL_CALL_CLUE_MS = 12_000;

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

/** «بعيدين 74 كم بس» when it paid, plain when it did not. */
export function travelCallDistanceLine(team: TravelCallTeamRound): string {
  if (team.km === null) return "";
  return `بعيدين ${travelCallKm(team.km)}${team.points > 0 ? " بس" : ""}`;
}

export interface TravelCallTeamRound {
  teamId: string;
  holderId: string;
  pin: LatLng | null;
  km: number | null;
  points: number;
  lockedAtClue: number | null;
}

export interface TravelCallReveal {
  roundIndex: number;
  placeName: string;
  country: string;
  mapKey: string;
  lat: number;
  lng: number;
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
    | "revealed"
    | "completed";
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
    ownPin: json<LatLng | undefined>(state.ownPinJson, undefined),
    reveal: json<TravelCallReveal | undefined>(state.revealJson, undefined),
  };
}

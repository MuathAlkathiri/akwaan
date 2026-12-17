/**
 * «اقرأ خصمك»: what each screen shows, worked out from the server's state.
 *
 * Pure functions only — no React, no clock of their own — so every rule the
 * screens depend on (when the count runs, who moves the room on, which points
 * a row shows, what a phone says after a question) can be tested on its own.
 */
import type { GameplayRuntimeSnapshot } from "../model";
import type { AuthoredText } from "../authored-text";
import {
  CHALLENGE_COUNT_LEAD_MS,
  CHALLENGE_COUNT_MS,
  countStepAt,
  type CountStep,
} from "../match/components/stage/challenge-count";
import { ryoDecisionRevealLabel } from "../match/ryo-decision.presentation";

/**
 * The one-time count before the first question, in ms: «3، 2، 1» at 650 each
 * and «يلا!» at 700, after an empty lead of RYO_COUNT_LEAD_MS. The server opens
 * the first item `lead + count` after it activates (`visibleFrom`), under the
 * same names. Shared with every challenge that counts.
 */
export const RYO_COUNTDOWN_MS = CHALLENGE_COUNT_MS;
export const RYO_COUNT_LEAD_MS = CHALLENGE_COUNT_LEAD_MS;

export interface RyoItem {
  id: string;
  prompt: AuthoredText;
  media?: {
    type: "image" | "audio";
    url: string;
    altText?: AuthoredText;
  } | null;
  answerMode: "multiple_choice" | "closest";
  options?: Array<{ id: string; label: AuthoredText }> | null;
}

export function parseRyoItem(value: unknown): RyoItem | undefined {
  if (typeof value !== "string") return undefined;
  try {
    return JSON.parse(value) as RyoItem;
  } catch {
    return undefined;
  }
}

/**
 * Where the count stands, or `undefined` when there is no count to show.
 *
 * Only the first question has one, and only while the server's clock is still
 * before the question's `visibleFrom`. The start is `visibleFrom −
 * RYO_COUNTDOWN_MS`, so the screen and every phone count the same beats, and a
 * screen that reloads in the middle picks the count up where it is.
 *
 * More than RYO_COUNTDOWN_MS before `visibleFrom` is the lead: `before` is true
 * and `step` undefined — the count's screen with an empty disc, never «3» early.
 */
export function ryoCountWindow(input: {
  itemIndex: number;
  visibleFrom: string | undefined;
  serverNowMs: number;
}):
  | {
      startServerMs: number;
      /** Negative during the lead. */
      elapsedMs: number;
      before: boolean;
      step: CountStep | undefined;
    }
  | undefined {
  if (input.itemIndex !== 0 || !input.visibleFrom) return undefined;
  const visibleMs = Date.parse(input.visibleFrom);
  if (!Number.isFinite(visibleMs)) return undefined;
  const left = visibleMs - input.serverNowMs;
  // Past the question's start: no count.
  if (left <= 0) return undefined;
  const startServerMs = visibleMs - RYO_COUNTDOWN_MS;
  const elapsedMs = input.serverNowMs - startServerMs;
  return {
    startServerMs,
    elapsedMs,
    before: elapsedMs < 0,
    step: countStepAt(elapsedMs),
  };
}

/** Each team's points from one resolved question, `teamId → delta`. */
export type RyoPoints = Record<string, number>;

function numberRecord(value: unknown): RyoPoints | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const out: RyoPoints = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "number" && Number.isFinite(entry)) out[key] = entry;
  }
  return out;
}

/**
 * The points a question moved, per team, as the server published them.
 *
 * Reads `pointsByTeam` (object or JSON), then the flat answering/opposing
 * fields, then — for a record from before those existed — the item's own score
 * events. Both teams are always present, at 0 when nothing moved for them.
 */
export function ryoPointsOf(
  source: Record<string, unknown> | undefined,
  teams: { answeringTeamId?: string; opposingTeamId?: string },
  fallbackEvents: Array<{ teamId: string; delta: number }> = [],
): RyoPoints {
  const answering = teams.answeringTeamId ?? String(source?.answeringTeamId ?? "");
  const opposing = teams.opposingTeamId ?? String(source?.opposingTeamId ?? "");
  const base: RyoPoints = {};
  if (answering) base[answering] = 0;
  if (opposing) base[opposing] = 0;
  if (!source) return base;
  let direct = numberRecord(source.pointsByTeam);
  if (!direct && typeof source.pointsByTeam === "string") {
    try {
      direct = numberRecord(JSON.parse(source.pointsByTeam));
    } catch {
      direct = undefined;
    }
  }
  if (!direct && typeof source.pointsByTeamJson === "string") {
    try {
      direct = numberRecord(JSON.parse(source.pointsByTeamJson));
    } catch {
      direct = undefined;
    }
  }
  if (direct) return { ...base, ...direct };
  if (
    typeof source.answeringTeamPoints === "number" &&
    typeof source.opposingTeamPoints === "number"
  ) {
    return {
      ...base,
      ...(answering ? { [answering]: source.answeringTeamPoints } : {}),
      ...(opposing ? { [opposing]: source.opposingTeamPoints } : {}),
    };
  }
  // A recap item from before the per-team field: its mechanic points.
  const listed = Array.isArray(source.mechanicPoints)
    ? (source.mechanicPoints as Array<{ teamId?: unknown; points?: unknown }>)
    : undefined;
  if (listed) {
    const out = { ...base };
    for (const entry of listed) {
      if (typeof entry.teamId === "string" && typeof entry.points === "number") {
        out[entry.teamId] = (out[entry.teamId] ?? 0) + entry.points;
      }
    }
    return out;
  }
  const out = { ...base };
  for (const event of fallbackEvents) {
    out[event.teamId] = (out[event.teamId] ?? 0) + event.delta;
  }
  return out;
}

/** Whether a question moved no point at all, for anyone. */
export function ryoNoPoints(points: RyoPoints): boolean {
  return Object.values(points).every((delta) => delta === 0);
}

export interface RyoNavigator {
  teamId: string;
  participantId: string;
  isCaptain: boolean;
}

/**
 * Who moves the room on after a question, as the server names them: the
 * answering team's captain, or that team's answerer when the captain is not
 * here. Read from the runtime (object or JSON), then from the round.
 */
export function ryoNavigatorOf(
  runtime: Pick<GameplayRuntimeSnapshot, "modeState" | "activeRound"> &
    Partial<Pick<GameplayRuntimeSnapshot, "ryoNavigator">>,
): RyoNavigator | undefined {
  const candidates: unknown[] = [
    runtime.ryoNavigator,
    (runtime.modeState as Record<string, unknown>).ryoNavigator,
    (runtime.modeState as Record<string, unknown>).ryoNavigatorJson,
    runtime.activeRound?.modeState.ryoNavigator,
    runtime.activeRound?.modeState.ryoNavigatorJson,
  ];
  for (const candidate of candidates) {
    let value = candidate;
    if (typeof value === "string") {
      try {
        value = JSON.parse(value) as unknown;
      } catch {
        continue;
      }
    }
    const record = value as Record<string, unknown> | null | undefined;
    if (
      record &&
      typeof record.teamId === "string" &&
      typeof record.participantId === "string"
    ) {
      return {
        teamId: record.teamId,
        participantId: record.participantId,
        isCaptain: record.isCaptain === true,
      };
    }
  }
  return undefined;
}

/** «كابتن {team}» or the player's own name. */
export function ryoNavigatorName(
  navigator: RyoNavigator,
  names: { team: (id: string) => string; person: (id: string) => string },
): string {
  return navigator.isCaptain
    ? `كابتن ${names.team(navigator.teamId)}`
    : names.person(navigator.participantId) || `كابتن ${names.team(navigator.teamId)}`;
}

/** The decision a row or phone shows, or «ما قرروا» when nobody decided. */
export function ryoDecisionText(
  decision: unknown,
  decisionSubmitted: unknown,
): string {
  if (decisionSubmitted === false) return "ما قرروا";
  return ryoDecisionRevealLabel(typeof decision === "string" ? decision : "");
}

/** Whether the answering team sent an answer at all. */
export function ryoAnswered(source: Record<string, unknown>): boolean {
  if (source.answerSubmitted === false) return false;
  const selected = source.selectedAnswer;
  if (source.answerSubmitted === true) return true;
  return (
    (typeof selected === "string" && selected.trim().length > 0) ||
    typeof selected === "number"
  );
}

export interface RyoAfterPhoneCopy {
  /** This phone's team's points for the question. */
  delta: number;
  title: string;
  line: string;
}

/**
 * What a phone says after a question, from its own team's side.
 *
 * The answering side hears how its answer went and what the other team
 * thought of it; the reading side hears whether its read was right.
 */
export function ryoAfterPhoneCopy(input: {
  side: "answering" | "opposing" | "none";
  delta: number;
  correct: boolean;
  answered: boolean;
  decision: string;
  decisionSubmitted: boolean;
  correctAnswer: string;
  answeringName: string;
  opposingName: string;
}): RyoAfterPhoneCopy {
  const {
    side,
    delta,
    correct,
    answered,
    decision,
    decisionSubmitted,
    correctAnswer,
    answeringName,
    opposingName,
  } = input;
  if (side === "answering") {
    const read = !decisionSubmitted
      ? `و${opposingName} ما قرروا`
      : decision === "steal"
        ? `و${opposingName} كان متأكد منكم`
        : `و${opposingName} كان شاكك فيكم`;
    if (correct) {
      return { delta, title: `جاوبتوا صح: ${correctAnswer}`, line: read };
    }
    return {
      delta,
      title: answered ? "جاوبتوا غلط" : "ما جاوبتوا",
      line: `الجواب الصح: ${correctAnswer}`,
    };
  }
  if (side === "opposing") {
    if (!decisionSubmitted) {
      return {
        delta,
        title: "ما قررتوا",
        line: correct
          ? `وجاوبوا صح: ${correctAnswer}`
          : `والجواب الصح: ${correctAnswer}`,
      };
    }
    const outcome = correct
      ? `وجاوبوا صح: ${correctAnswer}`
      : answered
        ? "وجاوبوا غلط"
        : "وما جاوبوا";
    const read =
      decision === "steal"
        ? `تأكدتوا من ${answeringName} ${outcome}`
        : `شكّيتوا في ${answeringName} ${outcome}`;
    if (delta > 0) return { delta, title: "قريتوهم صح!", line: read };
    return {
      delta,
      title: correct ? "طلعوا يعرفونها!" : "طلعوا ما يعرفونها!",
      line: read,
    };
  }
  return { delta, title: `الجواب: ${correctAnswer}`, line: "" };
}

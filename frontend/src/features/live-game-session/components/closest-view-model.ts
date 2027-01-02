/**
 * «مين أقرب»'s screens as plain data: which form the question takes, what
 * the room and the phones say at each moment, and where each team's pointer
 * lands on the reveal. Pure, so the copy and the leak rules are tested
 * without a session.
 */

import type { ClosestSlider } from "../closest-value";
import { CLOSEST_COLOUR_MODE } from "../closest-colour";
import { CLOSEST_VOICE_MIMIC_MODE } from "../closest-value";
import { personNameOf, personPhrase } from "../match/person-phrases";

/** The four forms of «مين أقرب». */
export type ClosestForm = "number" | "hue" | "line" | "voice";

export function closestFormOf(
  slider: Pick<ClosestSlider, "mode"> | undefined,
  resultMode?: string,
): ClosestForm {
  const mode = slider?.mode ?? resultMode;
  if (mode === CLOSEST_COLOUR_MODE) return "hue";
  if (mode === CLOSEST_VOICE_MIMIC_MODE) return "voice";
  if (mode === "between-anchors") return "line";
  return "number";
}

/** The item result the server projects once an item is revealed. */
export interface ClosestRevealResult {
  correctValue: number;
  sliderMode?: string;
  answers: Record<string, number | null>;
  distances: Record<string, number | null>;
  winnerTeamId: string | null;
  tie: boolean;
  decidedBy?: "first-answer";
  /** A take the judge could not score: nobody's item, and not a tie. */
  noScoreReason?: "voice-unjudged";
  /** Between-anchors only: the answer's name, when the author gave one. */
  answerLabel?: string;
  voiceClips?: Record<string, string | null>;
  voiceComments?: Record<string, string | null>;
}

/** Fixed lines, verbatim. */
export const CLOSEST_COPY = {
  challenge: "مين أقرب",
  pointer: "المؤشر",
  lockNumber: "ثبّتوا الرقم",
  lockColour: "ثبّتوا اللون",
  lockPlace: "ثبّتوا المكان",
  eyesUp: "عيونكم على الشاشة",
  own: { number: "رقمكم", hue: "لونكم", line: "مكانكم" },
  colourHint: "حرّك المؤشر ولوّنها",
  moving: "يحرّكون المؤشر...",
  choosingColour: "يختارون اللون...",
  lockedNumber: "ثبّتوا رقمهم",
  lockedColour: "ثبّتوا لونهم",
  lockedPlace: "ثبّتوا مكانهم",
  watching: "عيونهم على الشاشة",
  showColour: "احفظوا اللون!",
  hueReveal: "هذا هو اللون!",
  nearest: "الأقرب",
  nearestColour: "الأقرب للون",
  further: "أبعد شوي",
  hear: "اسمعوا المقطع زين!",
  firstToMimic: "أول من يقلّد",
  after: "بعدهم",
  recording: "يسجّلون...",
  laughing: "يسمعون ويضحكون",
  bothCount: "النبرة والكلمات، الثنتين تنحسب",
  yourTurn: "دورك، التسجيل عندك!",
  yourTurnNext: "بعدهم دورك",
  nextPhone: "السؤال اللي بعده",
  results: "شوفوا النتيجة",
  even: "تعادل",
  // «تقليد الصوت»: the judge works behind the play.
  voiceDone: "خلّصوا دورهم",
  voiceUpNow: "دورهم الحين",
  voiceSent: "وصل صوتك",
  voiceSkipped: "تخطّيتوا دوركم",
  voiceOwnDone: "خلّصتوا دوركم",
  voiceJudging: "نحكم بين الصوتين…",
  voiceUnjudged: "ما قدرنا نحكم هالمرة، ولا نقطة لأحد",
} as const;

/**
 * The same lines when there is no TV and a side is one player: said to that
 * player alone, and about the other by name.
 */
export const CLOSEST_ALONE = {
  lockNumber: "ثبّت الرقم",
  lockColour: "ثبّت اللون",
  lockPlace: "ثبّت المكان",
  showColour: "احفظ اللون!",
  results: "شوف النتيجة",
  waitFor: (name: string) => `ننتظر ${name}`,
  anchorHint: (left: string, right: string) =>
    `حط المؤشر في مكانه بين ${left} و${right}`,
  ownNearest: "أنت الأقرب!",
  nearest: (name: string) => `${name} أقرب`,
  even: "نفس القرب!",
  right: "الصح",
  own: { number: "رقمك", hue: "لونك", line: "مكانك" },
  other: {
    number: (name: string) => `رقم ${name}`,
    hue: (name: string) => `لون ${name}`,
    line: (name: string) => `مكان ${name}`,
  },
  ownNone: {
    number: "ما اخترت رقم",
    hue: "ما اخترت لون",
    line: "ما اخترت مكان",
  },
  otherNone: "ما فيه",
} as const;

/** Where there is no TV and a side is a team: its own half of the reveal. */
export const CLOSEST_TEAM = {
  own: CLOSEST_COPY.own,
  ownNone: {
    number: "ما اخترتوا رقم",
    hue: "ما اخترتوا لون",
    line: "ما اخترتوا مكان",
  },
} as const;

/** «معذه أقرب!»: on a phone after the reveal. */
export function closestNearerTitle(teamName: string): string {
  return `${teamName} أقرب!`;
}

/** «نفس المسافة، بس معذه أسرع!»: equal distance, the faster team took it. */
export function closestTieLine(teamName: string): string {
  return `نفس المسافة، بس ${teamName} أسرع!`;
}

/** «حطوا المؤشر في مكانه بين 1 يناير و31 ديسمبر». */
export function closestAnchorHint(left: string, right: string): string {
  return `حطوا المؤشر في مكانه بين ${left} و${right}`;
}

/** «دور معذه يقلّدون!». */
export function closestVoiceTurnTitle(teamName: string): string {
  return `دور ${teamName} يقلّدون!`;
}

/** «دور سارة»: whose turn to record, over the room's screen. */
export function closestVoicePersonTitle(name: string): string {
  return `دور ${name}`;
}

/** «بعد المقطع، أول دور على معذه». */
export function closestVoiceStartsLine(teamName: string): string {
  return `بعد المقطع، ${personPhrase("opening", teamName)}`;
}

/** «معذه أقرب للمقطع!». */
export function closestVoiceWinnerTitle(teamName: string): string {
  return `${teamName} أقرب للمقطع!`;
}

/** «بينهم وبينه 2». */
export function closestGapLine(gap: string): string {
  return `بينهم وبينه ${gap}`;
}

/** «الحين سارة» / «بعدهم معاذ»; a team's name where the player's is unknown. */
export function closestVoiceNowChip(teamName: string): string {
  return `الحين ${teamName}`;
}
export function closestVoiceNextChip(teamName: string): string {
  return `بعدهم ${teamName}`;
}

/**
 * The way on after a reveal, on the room's screen: the next question's
 * number, or «شوفوا النتيجة» after the last.
 */
export function closestNextLabelTv(itemIndex: number, total = 3): string {
  return itemIndex + 1 >= total
    ? CLOSEST_COPY.results
    : `السؤال ${itemIndex + 2}`;
}

/** The same, on the navigator's phone. */
export function closestNextLabelPhone(itemIndex: number, total = 3): string {
  return itemIndex + 1 >= total ? CLOSEST_COPY.results : CLOSEST_COPY.nextPhone;
}

/** Who moves the room on, as the server names them. */
export interface StageNavigator {
  teamId: string;
  participantId: string;
  isCaptain: boolean;
}

export function readNavigator(raw: unknown): StageNavigator | null | undefined {
  if (raw === null) return null;
  if (!raw || typeof raw !== "object") return undefined;
  const value = raw as Partial<StageNavigator>;
  if (
    typeof value.teamId !== "string" ||
    typeof value.participantId !== "string"
  ) {
    return undefined;
  }
  return {
    teamId: value.teamId,
    participantId: value.participantId,
    isCaptain: value.isCaptain === true,
  };
}

/**
 * How a line names the person: the player's own name, or «قائد معذه» when
 * this screen does not know it.
 */
export function navigatorName(
  _navigator: StageNavigator,
  names: { teamName: string; displayName: string | undefined },
): string {
  return personNameOf(names);
}

/** One team's pointer on the reveal track. */
export interface ClosestMarker {
  teamId: string;
  /** 0..1 along the track, left to right. */
  at: number;
  value: number;
  distance: number | null;
  winner: boolean;
}

/** Where a value stands on the question's line, 0–1. */
export function closestPlaceOf(
  value: number,
  range: { min: number; max: number },
): number {
  const span = range.max - range.min;
  return span > 0 ? Math.max(0, Math.min(1, (value - range.min) / span)) : 0.5;
}

/**
 * Where each team's pointer lands, read only from the revealed result. No
 * result means no markers: before the reveal nothing on any screen knows
 * another team's value, and a team's own value stays on its own phone.
 */
export function closestMarkers(input: {
  result: ClosestRevealResult | null | undefined;
  teamIds: readonly string[];
  min: number;
  max: number;
}): ClosestMarker[] {
  const result = input.result;
  if (!result) return [];
  return input.teamIds.flatMap((teamId) => {
    const value = result.answers[teamId];
    if (typeof value !== "number") return [];
    return [
      {
        teamId,
        at: closestPlaceOf(value, input),
        value,
        distance: result.distances[teamId] ?? null,
        winner: !result.tie && result.winnerTeamId === teamId,
      },
    ];
  });
}

/**
 * The tie line, only when the server decided an equal distance by who
 * answered first. A real tie (voice-mimic equal) has none.
 */
export function closestTieOf(
  result: ClosestRevealResult | null | undefined,
  teamName: (id: string) => string,
): string | undefined {
  if (!result || result.tie) return undefined;
  if (result.decidedBy !== "first-answer" || !result.winnerTeamId)
    return undefined;
  return closestTieLine(teamName(result.winnerTeamId));
}

/** The between-anchors answer's name: shown only when the server sends one. */
export function closestAnswerLabel(
  result: ClosestRevealResult | null | undefined,
): string | undefined {
  const label = result?.answerLabel?.trim();
  return label ? label : undefined;
}

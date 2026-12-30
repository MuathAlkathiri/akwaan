import { durationLabel } from "@/features/dashboard/overview";
import { MATCH_TITLE_DEFINITIONS } from "@/features/live-game-session/match/match-end-titles";

import type { MatchStop, StopChallenge } from "./api";

/** The names players see; the rest of the challenges award no title. */
const CHALLENGE_NAMES: Record<string, string> = {
  ...Object.fromEntries(MATCH_TITLE_DEFINITIONS.map((title) => [title.modeKey, title.challengeAr])),
  ekshifni: "اكشفني",
  "one-clue": "بدليل واحد",
  rakkibha: "ركّبها",
  "distributed-information": "ركّبها",
};

const challengeName = (challenge: StopChallenge | null): string | null =>
  (challenge?.slug && CHALLENGE_NAMES[challenge.slug]) || challenge?.name || null;

/** «دقيقة», «دقيقتين», «3 دقايق», «28 دقيقة». */
const counted = (n: number, one: string, two: string, few: string) =>
  n === 1 ? one : n === 2 ? two : `${n} ${n >= 3 && n <= 10 ? few : one}`;

const minutesLabel = (minutes: number) =>
  minutes < 60 ? counted(minutes, "دقيقة", "دقيقتين", "دقايق") : durationLabel(minutes);

const secondsLabel = (seconds: number) =>
  seconds < 60
    ? counted(seconds, "ثانية", "ثانيتين", "ثواني")
    : minutesLabel(Math.floor(seconds / 60));

function phonesLabel(phones: number): string {
  if (phones === 0) return "ما دخل ولا جوال";
  if (phones === 1) return "دخل جوال واحد";
  return `دخل ${counted(phones, "جوال", "جوالين", "جوالات")}`;
}

/**
 * Where a Match stopped, in one line. Facts only, never why: a part that was
 * not recorded is left out.
 */
export function stopLine(stop: MatchStop): string {
  const name = challengeName(stop.challenge);
  const parts: Array<string | null> = [];
  switch (stop.place) {
    case "room":
      parts.push("وقفوا في الغرفة", stop.phonesJoined === null ? null : phonesLabel(stop.phonesJoined));
      break;
    case "nothing_finished":
      parts.push("وقفوا قبل ما يخلّصون أي تحدي");
      break;
    case "preparing":
      parts.push(`وقفوا وهم يجهّزون ${name ?? "التحدي"}`);
      break;
    case "paused":
      parts.push(
        `وقفوا عند ${name ?? "تحدي"}`,
        stop.pausedAfterSeconds
          ? `وقّفوه بعد ${secondsLabel(stop.pausedAfterSeconds)}`
          : "وقّفوه",
      );
      break;
    case "challenge":
      parts.push(
        `وقفوا داخل ${name ?? "تحدي"}`,
        stop.earlierPauses > 0
          ? `سبق ووقّفوه ${counted(stop.earlierPauses, "مرة", "مرتين", "مرات")}`
          : null,
      );
      break;
    case "between":
      parts.push(
        `وقفوا بعد ${stop.challengesPlayed === 1 ? "تحدي واحد" : counted(stop.challengesPlayed, "تحدي", "تحديين", "تحديات")}`,
        name && (stop.challengesPlayed === 1 ? name : `آخرها ${name}`),
        stop.minutesPlayed ? minutesLabel(stop.minutesPlayed) : null,
      );
      break;
  }
  if (stop.refusal) parts.push("آخر شي طلع لهم خطأ");
  return parts.filter(Boolean).join(" · ");
}

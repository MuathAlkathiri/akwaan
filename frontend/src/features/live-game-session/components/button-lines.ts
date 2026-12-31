import { createContext, useContext } from "react";
import type { RyoDecision } from "../match/ryo-decision.presentation";

/**
 * The line under every phone button that decides something: what pressing it
 * does. All of them are here, so the wording is read and changed in one place.
 *
 * `one` speaks to a player who is a whole side, `team` to a player for a team.
 * Buttons that only move on, the answers themselves, − / + and «قلها بصوتك»
 * have none.
 */
export const BUTTON_LINES = {
  one: {
    bombThrow: "لو جوابك صح، تروح للخصم",
    bombSkip: "سؤال جديد، ويروح منك 3 ثواني",
    closestLock: "ما تقدر تغيّره بعدها",
    voiceSkip: "نتيجتك 0%",
    voiceSend: "ما تقدر تعيده بعدها",
    top5Keep: "لو من أفضل 5، لك نقطة",
    top5Give: "لو فخ، تاكل مكان عند الخصم",
    ryoKnow: "ترسل جوابك وأنت عارفه",
    ryoGuess: "ترسل جوابك وهو هبدة",
    ryoYes: "لو جوابه صح، النقطة لك",
    ryoNo: "لو جوابه غلط، النقطة لك",
    ryoLock: "اكشفها الحين",
    travelSend: "ما تقدر تعدّلها بعدها",
    travelFinish: "رائد يقرأ اللي كتبته بس",
    travelLock: "ما تقدر تغيّره بعدها",
    travelLockEarly: "ما تقدر تغيّره، والنقاط تنقص مع كل رسالة",
  },
  team: {
    bombThrow: "لو جوابكم صح، تروح لهم",
    bombSkip: "سؤال جديد، ويروح منكم 3 ثواني",
    closestLock: "ما تقدرون تغيّرونه بعدها",
    voiceSkip: "نتيجتكم 0%",
    voiceSend: "ما تقدرون تعيدونه بعدها",
    top5Keep: "لو من أفضل 5، لكم نقطة",
    top5Give: "لو فخ، تاكل مكان عندهم",
    ryoKnow: "ترسل جوابك وأنت عارفه",
    ryoGuess: "ترسل جوابك وهو هبدة",
    ryoYes: "لو جوابهم صح، النقطة لكم",
    ryoNo: "لو جوابهم غلط، النقطة لكم",
    ryoLock: "اكشفها الحين",
    // One of the team writes, so this one speaks to one.
    travelSend: "ما تقدر تعدّلها بعدها",
    travelFinish: "رائد يقرأ اللي كتبته بس",
    travelLock: "ما تقدرون تغيّرونه بعدها",
    travelLockEarly: "ما تقدرون تغيّرونه، والنقاط تنقص مع كل رسالة",
  },
} as const satisfies Record<"one" | "team", Record<string, string>>;

export type ButtonLines = (typeof BUTTON_LINES)["one" | "team"];

/** «غيّرت رأيي»: what the answer becomes, and that it is shown at once. */
export const ryoChangeLine = (becomes: string) =>
  `تصير «${becomes}»، وتنكشف الحين`;

export const ryoReadLine = (lines: ButtonLines, read: RyoDecision) =>
  read === "steal" ? lines.ryoYes : lines.ryoNo;

/**
 * True where one player is a whole side: set by the phone's shell for a game
 * with no TV, and by the solo trial.
 */
const OnePlayerContext = createContext(false);
export const OnePlayerProvider = OnePlayerContext.Provider;

export function useButtonLines(): ButtonLines {
  return BUTTON_LINES[useContext(OnePlayerContext) ? "one" : "team"];
}

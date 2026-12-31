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
    comboAnswer: "لو غلط، يروح رصيدك كله",
    comboFirstAnswer: "لو غلط، تخلص جولتك",
    comboForce: "لو جاوب الخصم صح، ينجبر على سؤال زيادة",
    dishLock: "وحدة غلط وينحرق الطبق",
    xoAnswer: "لو صح، تحط علامتك",
    raceAnswer: "لو غلط، تبقى مكانك",
    animalGuess: "لو غلط، يطلع دليل لك وللخصم",
    filmGrab: "لو غلطت، الفرصة للخصم",
    filmGrabLast: "لو غلطت، يروح الفيلم",
    filmAnswer: "محاولة وحدة بس",
    songBid: "لو انسحب الخصم، تجاوب أنت",
    songPass: "لو غلط، تسرقها أنت",
    songAnswer: "لو غلط، الفرصة للخصم",
    songSteal: "لو غلط، محد ياخذ نقاط",
    eraserGuard: "يرجّع اللي انمسح، مرة وحدة",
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
    comboAnswer: "لو غلط، يروح رصيدكم كله",
    comboFirstAnswer: "لو غلط، تخلص جولتكم",
    comboForce: "لو جاوبوا صح، ينجبرون على سؤال زيادة",
    dishLock: "وحدة غلط وينحرق الطبق",
    xoAnswer: "لو صح، تحطون علامتكم",
    raceAnswer: "لو غلط، تبقون مكانكم",
    animalGuess: "لو غلط، يطلع دليل للفريقين",
    filmGrab: "لو غلطتوا، الفرصة لهم",
    filmGrabLast: "لو غلطتوا، يروح الفيلم",
    // The one who grabbed types it.
    filmAnswer: "محاولة وحدة بس",
    songBid: "لو انسحبوا، تجاوبون أنتم",
    songPass: "لو غلطوا، تسرقونها أنتم",
    songAnswer: "لو غلط، الفرصة لهم",
    songSteal: "لو غلط، محد ياخذ نقاط",
    eraserGuard: "يرجّع اللي انمسح، مرة وحدة",
  },
} as const satisfies Record<"one" | "team", Record<string, string>>;

export type ButtonLines = (typeof BUTTON_LINES)["one" | "team"];

/** «غيّرت رأيي»: what the answer becomes, and that it is shown at once. */
export const ryoChangeLine = (becomes: string) =>
  `تصير «${becomes}»، وتنكشف الحين`;

export const ryoReadLine = (lines: ButtonLines, read: RyoDecision) =>
  read === "steal" ? lines.ryoYes : lines.ryoNo;

/** «ثبّتوا»: what is kept, counted, and that the run ends. */
export const comboKeepLine = (one: boolean, points: string) =>
  one ? `تاخذ ${points} وتخلص جولتك` : `تاخذون ${points} وتخلص جولتكم`;

/** «كمّلوا»: what the balance becomes, either way. */
export const comboGoOnLine = (stake: number) =>
  `صح تصير ${stake + 1}، غلط تروح كلها`;

/** «سهل» / «متوسط» / «صعب»: how far a right answer goes. */
export const raceLevelLine = (one: boolean, range: string) =>
  one ? `لو صح، تتقدم ${range}` : `لو صح، تتقدمون ${range}`;

/**
 * True where one player is a whole side: set by the phone's shell for a game
 * with no TV, and by the solo trial.
 */
const OnePlayerContext = createContext(false);
export const OnePlayerProvider = OnePlayerContext.Provider;

/** Whether whoever holds this phone is a whole side. */
export const useOnePlayer = () => useContext(OnePlayerContext);

export function useButtonLines(): ButtonLines {
  return BUTTON_LINES[useContext(OnePlayerContext) ? "one" : "team"];
}

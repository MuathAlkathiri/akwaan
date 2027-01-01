import {
  FIRST_NOTE_COPY,
  firstNotePointsLabel,
  firstNoteReward,
  firstNoteSecondsLabel,
} from "../match/first-note.presentation";
import { useOnePlayer } from "./button-lines";

/**
 * What «من أول نغمة» says on a phone, to a team or to a player who is a whole
 * side. A lone rival is «الخصم»: a name does not say who it belongs to.
 */
const TEAM = {
  bidTitle: FIRST_NOTE_COPY.bidTitle as string,
  youOpen: FIRST_NOTE_COPY.youOpen as string,
  theySaid: (name: string) => `${name} قالوا`,
  weKnowIn: FIRST_NOTE_COPY.weKnowIn,
  pass: FIRST_NOTE_COPY.pass as string,
  ifRight: FIRST_NOTE_COPY.ifRightYou,
  play: FIRST_NOTE_COPY.play as string,
  playLine: FIRST_NOTE_COPY.playLine,
  send: FIRST_NOTE_COPY.send as string,
  deciding: FIRST_NOTE_COPY.deciding,
  youSaid: FIRST_NOTE_COPY.youSaid,
  listening: FIRST_NOTE_COPY.listening,
  stealChance: (seconds: number, _bid: boolean) =>
    FIRST_NOTE_COPY.stealChance(seconds),
  stealing: FIRST_NOTE_COPY.stealing,
  stealNoPoints: FIRST_NOTE_COPY.stealNoPoints as string,
  known: (_mine: boolean, stolen: boolean): string =>
    stolen ? FIRST_NOTE_COPY.stolen : FIRST_NOTE_COPY.known,
};

/** With no TV the song sounds from the phone that plays it. */
export function firstNotePlayHere(seconds: number): string {
  return `${firstNoteSecondsLabel(seconds)}، من جوالك`;
}

const ONE: typeof TEAM = {
  bidTitle: "من كم ثانية تعرفها؟",
  youOpen: "أنت تبدأ",
  theySaid: () => "الخصم قال",
  weKnowIn: (seconds) => `أعرفها من ${firstNoteSecondsLabel(seconds)}`,
  pass: "أنسحب، خل الخصم يجاوب",
  ifRight: (seconds) =>
    `لو صح تاخذ ${firstNotePointsLabel(firstNoteReward(seconds))}`,
  play: "شغّل المقطع",
  playLine: firstNotePlayHere,
  send: "أرسل الجواب",
  deciding: () => "القرار عند الخصم",
  youSaid: (seconds) => `قلت ${firstNoteSecondsLabel(seconds)}`,
  listening: () => "الخصم يسمع",
  stealChance: (seconds, bid) =>
    `لو غلط تسرقها، وتسمع ${firstNoteSecondsLabel(seconds)}${bid ? " زي ما قلت" : ""}`,
  stealing: () => "الخصم يحاول يسرقها",
  stealNoPoints: "لو غلط، محد ياخذ نقاط",
  known: (mine, stolen) =>
    stolen
      ? mine
        ? "سرقتها!"
        : "الخصم سرقها!"
      : mine
        ? "عرفتها!"
        : "الخصم عرفها!",
};

export const useFirstNoteCopy = () => (useOnePlayer() ? ONE : TEAM);

/** What only a phone with no TV beside it has to say. */
const NO_TV_TEAM = {
  rivalMissed: (said: string | undefined) =>
    said ? `جوابهم غلط: ${said}` : "خلص وقتهم، وتقدرون تسرقونها",
  song: "الأغنية",
  mine: "جوابكم",
  theirs: "جوابهم",
};
export const useFirstNoteNoTv = (): typeof NO_TV_TEAM =>
  useOnePlayer() ? FIRST_NOTE_ALONE : NO_TV_TEAM;

export const FIRST_NOTE_ALONE = {
  /** The steal is this phone's: why it opened. */
  rivalMissed: (said: string | undefined) =>
    said ? `جواب الخصم غلط: ${said}` : "خلص وقت الخصم، وتقدر تسرقها",
  soundFailed: "ما اشتغل الصوت، اضغط مرة ثانية",
  song: "الأغنية",
  mine: "جوابك",
  theirs: "جواب الخصم",
};

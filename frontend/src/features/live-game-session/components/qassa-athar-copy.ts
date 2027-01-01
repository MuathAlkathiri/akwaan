import { useOnePlayer } from "./button-lines";

/**
 * What «خمّن المخفي» says on a phone, to a team or to a player who is a whole
 * side. A lone rival is «الخصم»: a name does not say who it belongs to.
 */
const TEAM = {
  choose: "اختاروا حيوان",
  guess: (animal: string) => `خمّنوا ${animal}`,
  think: "فكروا في تخمينكم الجاي",
  foundByUs: (guesses: number, name: string) =>
    `${name} عرفوه من التخمين ${guesses}`,
  foundByThem: (guesses: number, name: string) =>
    `${name} عرفوه من التخمين ${guesses}`,
  result: "شوفوا النتيجة",
};

const ONE: typeof TEAM = {
  choose: "اختر حيوان",
  guess: (animal) => `خمّن ${animal}`,
  think: "فكّر في تخمينك الجاي",
  foundByUs: (guesses) => `عرفته من التخمين ${guesses}`,
  foundByThem: (guesses) => `الخصم عرفه من التخمين ${guesses}`,
  result: "شوف النتيجة",
};

export const useQassaAtharCopy = () => (useOnePlayer() ? ONE : TEAM);

/** A guess that just landed, on a phone that has the table. */
const LANDED_TEAM = {
  mine: (animal: string) => `تخمينكم: ${animal}`,
  theirs: (animal: string) => `تخمينهم: ${animal}`,
  timedOut: "خلص الوقت",
  close: "قريبين!",
};
export const useQassaAtharLanded = (): typeof LANDED_TEAM =>
  useOnePlayer() ? QASSA_ATHAR_ALONE : LANDED_TEAM;

export const QASSA_ATHAR_ALONE = {
  mine: (animal: string) => `تخمينك: ${animal}`,
  theirs: (animal: string) => `تخمين الخصم: ${animal}`,
  timedOut: "خلص الوقت",
  close: "قريب!",
};

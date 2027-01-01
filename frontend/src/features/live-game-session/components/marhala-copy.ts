import { marhalaSteps } from "../match/marhala.presentation";
import { useOnePlayer } from "./button-lines";

/** «1 أو 2» / «2 إلى 4». */
export function marhalaRange(range: { min: number; max: number }): string {
  if (range.max === range.min) return `${range.min}`;
  return range.max - range.min === 1
    ? `${range.min} أو ${range.max}`
    : `${range.min} إلى ${range.max}`;
}

/**
 * What «المرحلة» says on a phone, to a team or to a player who is a whole
 * side. A lone rival is «الخصم» wherever a verb would follow the name.
 */
const TEAM = {
  standing: (at: number) => `أنتم على ${at}`,
  choose: "وش تختارون؟",
  chooseLine: "الأرقام هي المحطات اللي ممكن توصلونها",
  ask: (level: string) => `${level}، جاوبوا صح وارموا النرد`,
  placeholder: "اكتبوا الجواب",
  sent: "وصلت إجابتكم",
  right: "صح عليكم!",
  range: (range: string) => `يطلع لكم من ${range}`,
  rolled: (value: number) => `طلع لكم ${value}`,
  roll: "ارموا النرد",
  arrived: "وصلتوا!",
  finish: "وصلتوا النهاية!",
  finishLine: "التحدي لكم",
  at: (to: number) => `صرتوا على ${to}`,
  back: (to: number) => `رجعتوا لـ ${to}`,
  left: (steps: number) => `باقي لكم ${marhalaSteps(steps)}`,
  stay: "ما تتحركون",
  handed: "الدور راح للفريق الثاني",
  picked: "اخترتوا",
  yourTurn: "جاكم الدور",
  theyMissed: (name: string) => `${name} غلطوا`,
  theyRanOut: (name: string) => `${name} خلص وقتهم`,
  listening: "نسمعكم…",
  understanding: "لحظة، نفهم اللي قلتوه…",
  silence: "ما سمعنا شي، جربوا مرة ثانية أو اكتبوها.",
  micBlocked: "المايك مقفل، اكتبوا الإجابة.",
  micFailed: "ما قدرنا نسمع، اكتبوا الإجابة.",
};

const ONE: typeof TEAM = {
  standing: (at) => `أنت على ${at}`,
  choose: "وش تختار؟",
  chooseLine: "الأرقام هي المحطات اللي ممكن توصلها",
  ask: (level) => `${level}، جاوب صح وارم النرد`,
  placeholder: "اكتب الجواب",
  sent: "وصلت إجابتك",
  right: "صح عليك!",
  range: (range) => `يطلع لك من ${range}`,
  rolled: (value) => `طلع لك ${value}`,
  roll: "ارم النرد",
  arrived: "وصلت!",
  finish: "وصلت النهاية!",
  finishLine: "التحدي لك",
  at: (to) => `صرت على ${to}`,
  back: (to) => `رجعت لـ ${to}`,
  left: (steps) => `باقي لك ${marhalaSteps(steps)}`,
  stay: "ما تتحرك",
  handed: "الدور راح للخصم",
  picked: "اخترت",
  yourTurn: "جاك الدور",
  theyMissed: () => "جواب الخصم غلط",
  theyRanOut: () => "خلص وقت الخصم",
  listening: "نسمعك…",
  understanding: "لحظة، نفهم اللي قلته…",
  silence: "ما سمعنا شي، جرب مرة ثانية أو اكتبها.",
  micBlocked: "المايك مقفل، اكتب الإجابة.",
  micFailed: "ما قدرنا نسمع، اكتب الإجابة.",
};

export const useMarhalaCopy = () => (useOnePlayer() ? ONE : TEAM);

/** The rival's move on a phone that has the board: what the room would hear. */
export const MARHALA_RIVAL = {
  right: "صح على الخصم!",
  rolled: (value: number) => `طلع للخصم ${value}`,
  finish: "الخصم وصل النهاية!",
  at: (to: number) => `الخصم على ${to}`,
  left: (steps: number) => `باقي للخصم ${marhalaSteps(steps)}`,
};

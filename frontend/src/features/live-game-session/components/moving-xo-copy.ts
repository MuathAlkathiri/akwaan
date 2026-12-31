import { useOnePlayer } from "./button-lines";
import { MOVING_XO_CONTENT_EXHAUSTED_COPY } from "../match/moving-xo.presentation";

/** What «إكس أو» says on a phone, to a team or to one player. */
const TEAM = {
  ask: "جاوبوا صح والعبوا حركتكم",
  placeholder: "اكتب جوابكم",
  right: "صح عليكم!",
  where: "وين تحطونها؟",
  placing: "نحط علامتكم…",
  decisive: "اضغطوا على مكان فاضي، وعلامتكم تثبت فيه",
  keepOrMove: "حطوها في مربع فاضي، أو ثبّتوها مكانها",
  moves: "اضغطوا على مكان فاضي، وعلامتكم القديمة تنتقل له",
  free: "اضغطوا على مكان فاضي",
  keptMine: "علامتكم ثابتة مكانها!",
  keptTheirs: "ثبّتوا علامتهم!",
  yourTurn: "جاكم الدور",
  onYou: "الدور عليكم",
  preparing: "نجهّز لغزكم…",
  think: "فكروا في حركتكم الجاية",
  won: "فزتوا!",
  lost: (name: string) => `فاز ${name}`,
  picked: "اخترتوا",
  said: "قلتوا",
  noAnswer: "ما وصلنا جوابكم",
  theyMissed: (name: string) => `${name} غلطوا`,
  theyRanOut: (name: string) => `${name} خلص وقتهم`,
  exhausted: MOVING_XO_CONTENT_EXHAUSTED_COPY,
};

const ONE: typeof TEAM = {
  ask: "جاوب صح والعب حركتك",
  placeholder: "اكتب جوابك",
  right: "صح عليك!",
  where: "وين تحطها؟",
  placing: "نحط علامتك…",
  decisive: "اضغط على مكان فاضي، وعلامتك تثبت فيه",
  keepOrMove: "حطها في مربع فاضي، أو ثبّتها مكانها",
  moves: "اضغط على مكان فاضي، وعلامتك القديمة تنتقل له",
  free: "اضغط على مكان فاضي",
  keptMine: "علامتك ثابتة مكانها!",
  keptTheirs: "الخصم ثبّت علامته!",
  yourTurn: "جاك الدور",
  onYou: "الدور عليك",
  preparing: "نجهّز لغزك…",
  think: "فكر في حركتك الجاية",
  won: "فزت!",
  lost: () => "فاز الخصم!",
  picked: "اخترت",
  said: "قلت",
  noAnswer: "ما وصلنا جوابك",
  theyMissed: () => "جواب الخصم غلط",
  theyRanOut: () => "خلص وقت الخصم",
  exhausted: MOVING_XO_CONTENT_EXHAUSTED_COPY,
};

export const useMovingXoCopy = () => (useOnePlayer() ? ONE : TEAM);

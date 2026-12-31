import { personPhrase } from "../match/person-phrases";
import { useOnePlayer } from "./button-lines";

/**
 * What «الكومبو» says on a phone, to a team or to a player who is a whole
 * side. A lone rival is «الخصم» wherever a verb follows, since a name does not
 * say whether it is a man or a woman.
 */
const TEAM = {
  stake: "رصيدكم على المحك",
  send: "أرسلوا الجواب",
  rightStake: "صح عليكم! رصيدكم",
  stopOrGo: "نوقف ولا نكمّل؟",
  keep: "ثبّتوا",
  goOn: "كمّلوا",
  force: "ورّطوهم!",
  forceHint: "مرة وحدة في التحدي، وما يدرون عنها",
  armed: "ورّطتوهم!",
  armedLine: "لو جاوبوا هالسؤال صح، ينجبرون على سؤال زيادة",
  spent: "استخدمتوا التوريطة، تفرّجوا عليهم",
  forced: "تورّطتوا!",
  forcedBy: (name: string) => `${name} ورّطوكم، ما فيه تثبيت هالمرة`,
  trickOut: (name: string) => `${name} ما يقدرون يثبّتون`,
  trickOutLine: "لازم يلعبون سؤال زيادة",
  deciding: (name: string) => `${name} يقررون`,
  kept: (points: string) => `ثبّتوا ${points}!`,
  safe: "محد يقدر ياخذها منكم",
  brokenBy: (name: string) => `${name} ورّطوكم وراح الرصيد`,
  yourTurn: "جاكم الدور!",
  theirBalance: (name: string) => `${name} رصيدهم`,
  said: "قلتوا",
  timeUp: "ما وصلنا جوابكم",
};

const ONE: typeof TEAM = {
  stake: "رصيدك على المحك",
  send: "أرسل الجواب",
  rightStake: "صح عليك! رصيدك",
  stopOrGo: "توقف ولا تكمّل؟",
  keep: "ثبّت",
  goOn: "كمّل",
  force: "ورّط الخصم!",
  forceHint: "مرة وحدة في التحدي، وما يدري عنها الخصم",
  armed: "ورّطت الخصم!",
  armedLine: "لو جاوب الخصم صح، ينجبر على سؤال زيادة",
  spent: "استخدمت التوريطة",
  forced: "تورّطت!",
  forcedBy: () => "الخصم ورّطك، ما فيه تثبيت هالمرة",
  trickOut: () => "ما فيه تثبيت للخصم",
  trickOutLine: "لازم يلعب سؤال زيادة",
  deciding: (name) => personPhrase("decision", name),
  kept: (points) => `ثبّت ${points}!`,
  safe: "محد يقدر ياخذها منك",
  brokenBy: () => "الخصم ورّطك وراح الرصيد",
  yourTurn: "جاك الدور!",
  theirBalance: (name) => `رصيد ${name}`,
  said: "قلت",
  timeUp: "ما وصلنا جوابك",
};

export const useComboCopy = () => (useOnePlayer() ? ONE : TEAM);

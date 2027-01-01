import { BOMB_SKIP_PENALTY_SECONDS } from "../bomb-rules";

/**
 * The only place the pre-challenge card copy lives.
 *
 * Every challenge answers the same three questions in the same order, so the
 * room learns the card once and then reads any challenge at a glance:
 * what you do, how you answer, and how you win. A challenge with a twist the
 * three lines cannot carry adds one «انتبهوا» line, read to screen readers
 * with the rest; the screen itself shows the three tiles only.
 *
 * The voice is friendly Saudi speech, and no line is written as a formula
 * («قراءة صح = نقطة»): it says what happens, the way a friend would.
 */
export interface ChallengeCardCopy {
  /** وش تسوون؟ — the idea of the challenge. */
  play: string;
  /** كيف تجاوبون؟ — phone, buzzer, voice… */
  answer: string;
  /** كيف تكسبون؟ — points, and what loses them. */
  win: string;
  /** انتبهوا — the one twist the three lines cannot carry. */
  heads?: string;
}

export const CHALLENGE_CARD_TILES = [
  { key: "play", label: "وش تسوون؟" },
  { key: "answer", label: "كيف تجاوبون؟" },
  { key: "win", label: "كيف تكسبون؟" },
] as const;

export type ChallengeCardTileKey = (typeof CHALLENGE_CARD_TILES)[number]["key"];

/**
 * A challenge told in pictures (see `challenge-card-motion.tsx`) puts four or
 * five words under each picture instead of the sentence: the picture already
 * shows the rest. Its full copy above stays the card's spoken description, so a
 * screen reader still hears every rule, «انتبهوا» included.
 */
export const CHALLENGE_CARD_CAPTIONS: Record<
  string,
  Record<ChallengeCardTileKey, string>
> = {
  "read-your-opponent": {
    play: "هم يجاوبون، وأنتم تقرونهم",
    answer: "بيطلع صح؟ إيه أو لا",
    win: "قريتوهم؟ لكم. ما قريتوهم؟ لهم",
  },
  bomb: {
    play: "جاوبوا صح وارموها عليهم",
    answer: `التخطّي ياكل ${BOMB_SKIP_PENALTY_SECONDS} ثواني`,
    win: "تخلص ساعتكم وهي معكم؟ خسرتوا",
  },
  closest: {
    play: "خمّنوا أقرب شي للجواب",
    answer: "كل فريق يكتب تقديره",
    win: "الأقرب للجواب ياخذها",
  },
  "top-5": {
    play: "5 صح من 10 أسماء",
    answer: "ازرعوا 3 أفخاخ بالسر",
    win: "الصح بنقطة، والفخ بنقطتين",
  },
  "moving-xo": {
    play: "جاوبوا صح وحطّوا علامتكم",
    answer: "الرابعة تنقل القديمة أو تثبّتها",
    win: "ثلاث على خط وفزتوا",
  },
  combo: {
    play: "كل صح يكبّر رصيدكم",
    answer: "تثبّتون ولا تكمّلون؟",
    win: "الغلطة تطيّر الرصيد كله",
  },
  "first-note": {
    play: "كم ثانية تكفيكم للأغنية؟",
    answer: "الأقل ثواني يجاوب أول",
    win: "ثواني أقل، نقاط أكثر",
  },
  ekshifni: {
    play: "الصورة تنكشف شوي شوي",
    answer: "جاوبوا متى ما بغيتوا",
    win: "كل ما انكشفت، نقصت النقاط",
  },
  "la-tahriqha": {
    play: "وش مكوّنات هذا الطبق؟",
    answer: "حطّوا من 3 إلى 5",
    win: "وحدة غلط تحرق الطبق",
  },
  "travel-call": {
    play: "المسافر يرسل، وأنتم تدوّرونه",
    answer: "حطّوا الدبوس من جوالكم",
    win: "أقرب وأبدر؟ نقاط أكثر",
  },
  eraser: {
    play: "واحد يرسم والخصم يمسح",
    answer: "خمّنوا الرسمة من جوالكم",
    win: "عرفتوها بدري؟ نقاط أكثر",
  },
  marhala: {
    play: "اختاروا الصعوبة وتقدّموا",
    answer: "تختارون من جوالكم",
    win: "الصعب يقدّمكم أكثر",
  },
  "odd-piece": {
    play: "قطعة مو منها، دوّروها",
    answer: "أول من يضغط يلمسها",
    win: "لقيتوها؟ النقطة لكم",
  },
  "qassa-athar": {
    play: "حيوان مخفي، وكل تخمين دليل",
    answer: "اختاروا حيوان من جوالكم",
    win: "عرفتوه بدري؟ نقاط أكثر",
  },
  laqatha: {
    play: "أدلة الفيلم تطلع وحدة وحدة",
    answer: "أول من يضغط «جاوب» يجاوب",
    win: "صح؟ لكم. غلط؟ الفرصة لهم",
  },
};

export const CHALLENGE_CARD_COPY: Record<string, ChallengeCardCopy> = {
  "read-your-opponent": {
    play: "واحد يجاوب، والخصم يقرا وجهه: يعرفها ولا هبدة؟",
    answer: "من الجوال: جوابه بيطلع صح؟ «إيه» أو «لا»، وبعدها 8 ثواني للي يبي يغيّر",
    win: "قريتوا خصمكم صح؟ النقطة لكم. ما قريتوهم؟ النقطة لهم",
    heads: "السر «أعرفها» أو «بهبد» ينكشف في النهاية، وما يحرّك أي نقطة.",
  },
  bomb: {
    play: "القنبلة بيدكم؟ جاوبوا صح وارموها عليهم",
    answer: `لاعب من كل فريق، والتخطّي ياكل من وقتكم ${BOMB_SKIP_PENALTY_SECONDS} ثواني`,
    win: "اللي تخلص ساعته والقنبلة عنده يخسر",
  },
  closest: {
    play: "خمّنوا أقرب شي للجواب: رقم، لون، تقليد صوت، أو مكان بين طرفين",
    answer: "كل فريق يكتب تقديره من جواله، والثاني ما يشوفه",
    win: "اللي أقرب للجواب ياخذها",
  },
  "top-5": {
    play: "10 أسماء قدامكم، 5 منها بس من أفضل 5",
    answer: "من جوالكم: ازرعوا 3 أفخاخ بالسر، وبعدها كل دور افتحوا اسم",
    win: "الاسم الصح بنقطة، وإذا طاحوا في فخكم لكم نقطتين",
    heads: "تلعبون موضوعين، ولو تعادلتوا يحسمها موضوع ثالث",
  },
  rakkibha: {
    play: "واحد منكم يشوف الشكل ويوصفه، والباقي معهم القطع",
    answer: "كل واحد يرسل قطعته من جواله",
    win: "ركّبوه صح قبلهم وهي لكم",
  },
  "moving-xo": {
    play: "جاوبوا صح وحطّوا علامتكم على اللوحة",
    answer: "معكم 3 علامات بس، وبعدها تنقلون القديمة أو تثبّتونها",
    win: "صفّوا ثلاث على خط وفزتوا",
  },
  combo: {
    play: "كل إجابة صح تكبّر رصيدكم",
    answer: "بعد كل سؤال تختارون: تثبّتون اللي معكم ولا تكمّلون؟",
    win: "ثبّتوا قبل لا تغلطون، الغلطة تطيّر الرصيد كله",
    heads:
      "الخصم عنده «كسر الكومبو» مرة وحدة، يجبركم تكمّلون وأنتم ما تدرون. نجحتوا؟ النقاط دبل. غلطتوا؟ يطير كل شي.",
  },
  "one-clue": {
    play: "الأدلة تطلع وحدة وحدة",
    answer: "كل فريق له محاولة وحدة بس",
    win: "كل ما جاوبتوا أبدر، نقاطكم أكثر",
  },
  laqatha: {
    play: "أدلة عن فيلم تطلع على الشاشة",
    answer: "اللي يضغط «جاوب» أول يجاوب",
    win: "صح؟ النقطة لكم. غلط؟ الفرصة تروح لهم",
  },
  "qassa-athar": {
    play: "فيه حيوان مخفي، وكل تخمين يكشف دليل للفريقين",
    answer: "صاحب القرار يختار حيوان من جواله، والدور بالتناوب",
    win: "اللي يعرفه بدري ياخذ نقاط أكثر، وثلاث جولات تحدد الفايز",
  },
  "first-note": {
    play: "كم ثانية تكفيكم من الأغنية عشان تعرفونها؟",
    answer: "كل فريق يسمع ثوانيه، والأقل يجاوب أول",
    win: "كل ما عرفتوها بثواني أقل، نقاطكم أكثر",
  },
  ekshifni: {
    play: "صورة مشهور مغطّاة، وتنكشف شوي شوي",
    answer: "جاوبوا متى ما بغيتوا",
    win: "لا تنطرون كثير، كل جزء ينكشف ينقّص من نقاطكم",
  },
  "la-tahriqha": {
    play: "نعطيكم اسم الطبق، وأنتم تعرفون مكوّناته",
    answer: "حطّوا من 3 إلى 5، وقائد الطبق يثبّت",
    win: "كل مكوّن صح بنقطة، والخمسة كاملة بسبع، بس وحدة غلط تحرق الطبق",
  },
  "travel-call": {
    play: "المسافر يرسل لكم رسائل من مكان ما يقول اسمه",
    answer: "حطّوا الدبوس على الخريطة من جوالكم وثبّتوه",
    win: "كل ما ثبّتوا أبدر والدبوس قريب، نقاطكم أكثر",
  },
  eraser: {
    play: "واحد منكم يرسم كلمة، والخصم يمسح عليه وهو يرسم",
    answer: "الباقين يكتبون تخمينهم من جوالاتهم",
    win: "كل ما عرفتوها أبدر نقاطكم أكثر، وإذا ما عرفتوها فالنقطة للخصم",
  },
  marhala: {
    play: "اختاروا صعوبة السؤال وتقدّموا على اللوحة",
    answer: "تختارون من جوالكم",
    win: "الصعب يقدّمكم أكثر، بس الغلط يضيّع دوركم",
  },
  "odd-piece": {
    play: "في الصورة قطعة مو منها، دوّروها",
    answer: "اللي يضغط «جاوب» أول، عنده 5 ثواني يلمسها",
    win: "لقيتوها؟ النقطة لكم. غلطتوا؟ الفرصة تروح لهم",
  },
};

/** The card copy for a challenge mechanic key, or undefined if unknown. */
export function challengeCardCopy(key: string): ChallengeCardCopy | undefined {
  return Object.prototype.hasOwnProperty.call(CHALLENGE_CARD_COPY, key)
    ? CHALLENGE_CARD_COPY[key]
    : undefined;
}

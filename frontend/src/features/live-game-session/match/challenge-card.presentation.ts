/** The only place the pre-challenge card copy lives: one sentence and three chips per challenge. */
export interface ChallengeCardCopy {
  line: string;
  chips: readonly [string, string, string];
}

export const CHALLENGE_CARD_COPY: Record<string, ChallengeCardCopy> = {
  "read-your-opponent": {
    line: "فريق يجاوب، والثاني يخمّن: يعرفون الجواب ولا لا؟",
    chips: ["قراءة صح = نقطة", "القرار من الجوال", "3 أسئلة"],
  },
  bomb: {
    line: "جاوب صح وارمِ القنبلة على خصمك.",
    chips: ["اللي تخلص ساعته يخسر", "لاعب من كل فريق", "تخطّي = −5 ثواني"],
  },
  closest: {
    line: "قرّبوا من الجواب: رقم، لون، تقليد صوت، أو موضع بين طرفين.",
    chips: ["الأقرب يكسب", "التقدير من الجوال", "ما يشوفون تقديركم"],
  },
  "top-5": {
    line: "بطاقات فيها التوب 5، وفيها فخاخ.",
    chips: ["خلّ الصح عندكم", "ارمِ الفخ عليهم", "القرار من الجوال"],
  },
  rakkibha: {
    line: "واحد يشوف الشكل، والباقي معهم القطع.",
    chips: ["الوصف بالكلام", "كل واحد يرسل قطعته", "ركّبوه قبلهم"],
  },
  "moving-xo": {
    line: "جاوب صح والعب حركتك على XO.",
    chips: ["ثلاث على خط تكسب", "معكم 3 علامات بس", "الباهتة تنتقل"],
  },
  combo: {
    line: "كل إجابة صح تكبّر رصيدكم.",
    chips: ["ثبّتوا أو كمّلوا", "غلطة = يروح الرصيد", "الخصم يقدر يورّطكم"],
  },
  "one-clue": {
    line: "أدلة تنكشف وحدة وحدة.",
    chips: ["إجابة وحدة لكل فريق", "جاوبوا بدري = أكثر", "غلط = برّا السؤال"],
  },
  laqatha: {
    line: "أدلة عن فيلم، وأول من يضغط يجاوب.",
    chips: ["اضغطوا «جاوب» قبلهم", "غلط؟ الفرصة لهم", "الأدلة على الشاشة"],
  },
  "first-note": {
    line: "كم ثانية تكفيكم من الأغنية؟ الأقل يجاوب أول.",
    chips: ["كل فريق يسمع ثوانيه", "أقل ثواني = نقاط أكثر", "غلطوا؟ الخصم يسمع ثوانيه"],
  },
  ekshifni: {
    line: "صورة مشهور مغطّاة، تنكشف جزء جزء.",
    chips: ["كل جزء ينقّص نقطة", "الإجابة مفتوحة أي وقت", "الصورة على الشاشة"],
  },
  "la-tahriqha": {
    line: "ثمانية مكوّنات وطبق واحد.",
    chips: ["اختاروا 3 إلى 5", "وحدة غلط تحرق الطبق", "قائد الطبق يثبّت"],
  },
  marhala: {
    line: "اختاروا مستوى السؤال وتحرّكوا على اللوحة.",
    chips: ["صعب = خطوة أكبر", "غلط = الدور يروح", "القرار من الجوال"],
  },
  "odd-piece": {
    line: "في الصورة قطعة مو منها.",
    chips: ["أول من يضغط «جاوب»", "5 ثواني تلمسونها", "أول لمسة هي الإجابة"],
  },
};

/** The card copy for a challenge mechanic key, or undefined if unknown. */
export function challengeCardCopy(key: string): ChallengeCardCopy | undefined {
  return Object.prototype.hasOwnProperty.call(CHALLENGE_CARD_COPY, key)
    ? CHALLENGE_CARD_COPY[key]
    : undefined;
}

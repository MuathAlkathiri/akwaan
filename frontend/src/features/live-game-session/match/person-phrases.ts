/**
 * How the Match says what a player is doing, on the TV and on every phone.
 *
 * Arabic conjugates the verb for a man or a woman, and the Match does not know
 * which a player is. So a player's name is never followed by a verb: every
 * moment is a noun phrase that ends in the name, «الدور على معاذ». One phrase
 * for one meaning, and only here, so no screen writes its own.
 *
 * A team is a group, so its name takes the plural («الفريق الأول يختارون»),
 * never a singular verb.
 *
 * `src/test/person-phrases.test.ts` reads every screen of the Match and fails
 * on a singular verb straight after a name.
 */
export const PERSON_PHRASES = {
  /** Answering or playing the turn. */
  turn: "الدور على",
  /** Choosing one thing of several (a holder, a region, the ingredients). */
  choice: "الاختيار عند",
  /** A yes or no, a level, a square: the call the team lives with. */
  decision: "القرار عند",
  /** The next challenge on the board. */
  pick: "اختيار التحدي الجاي عند",
  /** Typing the answer. */
  writing: "الكتابة عند",
  /** Moving the room on to the next question. */
  moving: "الانتقال عند",
  /** Playing the first turn of a challenge. */
  opening: "أول دور على",
  /** Pressing start: a challenge, or a round of it. */
  start: "البداية عند",
  /** Caught the clue first. */
  grab: "اللقطة عند",
  /** The one tap on the picture. */
  touch: "اللمسة عند",
  /** Throwing the dice. */
  dice: "النرد عند",
  /** Dragging the pointer of «مين أقرب». */
  pointer: "المؤشر عند",
  /** Holding the map's pin of «رسالة من المسافر». */
  pin: "الدبوس عند",
  /** Recording the voice of «تقليد الصوت». */
  recording: "التسجيل عند",
  /** Drawing the word of «رسمسح». */
  drawing: "الرسم عند",
  /** Whose guess was the word. */
  solved: "الجواب من عند",
  /** Holding the rival's eraser of «رسمسح». */
  rubber: "الممحاة عند",
  /** Holding the bomb. */
  bomb: "القنبلة عند",
} as const;

export type PersonPhraseKind = keyof typeof PERSON_PHRASES;

/** «الدور على معاذ». */
export function personPhrase(kind: PersonPhraseKind, name: string): string {
  return `${PERSON_PHRASES[kind]} ${name}`;
}

/**
 * Who a line names: the player, whoever they are in the team. The room looks
 * for a person, not for a role, so «قائد الفريق الأول» is only for a captain
 * whose name this screen does not have.
 */
export function personNameOf(input: {
  displayName: string | undefined;
  teamName: string;
}): string {
  return input.displayName || `قائد ${input.teamName}`;
}

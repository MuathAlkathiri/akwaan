import { useOnePlayer } from "./button-lines";

/**
 * What «القطها» says on a phone, to a team or to a player who is a whole side.
 * A lone rival is «الخصم»: a name does not say who it belongs to.
 */
const TEAM = {
  hint: "عرفتوا الفيلم؟ القطوها قبلهم",
  out: "طلعتوا من هالفيلم",
  outLast: "جوابكم غلط، وهذا آخر فيلم",
  outUntil: (next: number) => `جوابكم غلط، ترجعون في الفيلم ${next}`,
  grabbed: (name: string) => `${name} لقطوها!`,
  back: "لو غلطوا يرجع الدور لكم",
  known: (_mine: boolean, clue: number | string) => `عرفوه من الدليل ${clue}!`,
  result: "شوفوا النتيجة",
};

const ONE: typeof TEAM = {
  hint: "عرفت الفيلم؟ القطها قبل الخصم",
  out: "طلعت من هالفيلم",
  outLast: "جوابك غلط، وهذا آخر فيلم",
  outUntil: (next) => `جوابك غلط، ترجع في الفيلم ${next}`,
  grabbed: () => "الخصم لقطها!",
  back: "لو غلط يرجع الدور لك",
  known: (mine, clue) =>
    mine ? `عرفته من الدليل ${clue}!` : `الخصم عرفه من الدليل ${clue}!`,
  result: "شوف النتيجة",
};

export const useLaqathaCopy = () => (useOnePlayer() ? ONE : TEAM);

/** What only a phone with no TV beside it has to say. */
export const LAQATHA_ALONE = {
  rivalMissed: (wrote: string | undefined) =>
    wrote ? `جواب الخصم غلط: ${wrote}` : "خلص وقت الخصم، والفرصة لك",
  rivalPlays: "الفرصة للخصم الحين",
  rivalTypes: "الخصم يجاوب الحين",
  answer: "الفيلم",
  mine: "جوابك",
  theirs: "جواب الخصم",
};

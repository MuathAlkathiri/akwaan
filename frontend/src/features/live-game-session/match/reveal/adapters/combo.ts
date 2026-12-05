import { COMBO_MODE_KEY, readComboView } from "../../combo.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";

/**
 * الكومبو: the question the active team just answered.
 *
 * A timeout is `nobody` rather than `wrong`: nothing was said, so nothing was
 * missed.
 */
export const comboRevealAdapter: RevealAdapter = (state) => {
  const reveal = readComboView(state).lastQuestionReveal;
  if (!reveal || typeof reveal.resolvedAt !== "string") return undefined;
  return {
    key: revealKey(COMBO_MODE_KEY, reveal.questionIndex, reveal.resolvedAt),
    resolvedAt: reveal.resolvedAt,
    verdict: reveal.correct
      ? "correct"
      : reveal.resolvedBy === "timeout"
        ? "nobody"
        : "wrong",
    correctAnswer: reveal.correctAnswer ?? "",
    teamId: reveal.teamId,
    submittedAnswer: reveal.submittedAnswer ?? null,
    ...(typeof reveal.earned === "number" ? { points: reveal.earned } : {}),
  };
};

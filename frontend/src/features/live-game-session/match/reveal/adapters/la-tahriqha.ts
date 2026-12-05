import {
  LA_TAHRIQHA_MODE_KEY,
  readLaTahriqhaView,
} from "../../la-tahriqha.presentation";
import type { RevealAdapter } from "../read-reveal-moment";
import { revealKey } from "../reveal-moment";

type ReaderState = Parameters<typeof readLaTahriqhaView>[0];

/**
 * لا تحرقها: the five ingredients that belonged, and the better kitchen.
 *
 * Both teams cook the same dish, so the verdict is per team; the card headlines
 * the team with the higher grade, or no team when the grades are level. The
 * result carries ingredient ids only, so their labels come from the dish the
 * panel is already showing. A dish nobody chose anything for is `nobody`; one
 * where every choice scored nothing is `wrong`.
 */
export const laTahriqhaRevealAdapter: RevealAdapter = (state) => {
  const view = readLaTahriqhaView(state as ReaderState);
  const reveal = view.reveal;
  if (
    !reveal ||
    typeof reveal.resolvedAt !== "string" ||
    !Array.isArray(reveal.correctIngredientIds) ||
    !Array.isArray(reveal.teams)
  ) {
    return undefined;
  }
  const labels = new Map(
    (view.dish?.ingredients ?? []).map((card) => [card.localId, card.label]),
  );
  const correctAnswer = reveal.correctIngredientIds
    .map((id) => labels.get(id))
    .filter((label): label is string => Boolean(label))
    .join("، ");

  const best = Math.max(...reveal.teams.map((team) => team.points));
  const leaders = reveal.teams.filter((team) => team.points === best);
  const leader = leaders.length === 1 ? leaders[0].teamId : null;
  const chose = reveal.teams.some((team) => (team.selected ?? []).length > 0);
  const verdict = best > 0 ? "correct" : chose ? "wrong" : "nobody";
  return {
    key: revealKey(LA_TAHRIQHA_MODE_KEY, reveal.dishIndex, reveal.resolvedAt),
    resolvedAt: reveal.resolvedAt,
    verdict,
    correctAnswer,
    teamId: verdict === "nobody" ? null : leader,
    ...(best > 0 ? { points: best } : {}),
  };
};

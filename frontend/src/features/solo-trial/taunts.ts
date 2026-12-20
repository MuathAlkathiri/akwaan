import type { Side, TrialResult } from "./rules";

/**
 * What the opponent says to the player. He teases how they played and nothing
 * else, at the same moments for everybody, and never before a result is out.
 */

export function resultTaunt({
  winner,
  wins,
}: Pick<TrialResult, "winner" | "wins">): string {
  const margin = Math.abs(wins.player - wins.opponent);
  if (winner === null) return "تعادل؟ أنا كنت أسخّن.";
  if (winner === "opponent")
    return margin > 1
      ? "كنت ألعب بيد وحدة، ما حبيت أحرجك."
      : "قربت! بس القريب ما ينحسب.";
  return margin > 1
    ? "طيب، لا تنشرها. خلها بيننا."
    : "حظ. خل واحد من أصحابك يجرب ونشوف.";
}

/**
 * Said under a round's result: after the first round and the last, each with
 * its own words, so no line comes back within a game. `late` is a player who
 * never chose. A level round, or any other one, has nothing.
 */
export function roundTaunt(
  index: number,
  count: number,
  winner: Side | null,
  late: boolean,
): string | null {
  if (winner === null) return null;
  if (index === 0) {
    if (late) return "نمت؟";
    return winner === "opponent" ? "سهلة." : "خليتها لك.";
  }
  if (index === count - 1)
    return winner === "opponent" ? "أعطيك وقت زيادة؟" : "لا تتعود.";
  return null;
}

/**
 * Said once the five are all shown, to a player who lost and had handed over
 * more than two of them by their own decision.
 */
export function slippedTaunt(
  winner: Side | null,
  slipped: number,
): string | null {
  return winner === "opponent" && slipped > 2
    ? `دسّيت لي ${slipped} صح! أنت معي ولا ضدي؟`
    : null;
}

import { RESOLUTION_REVEAL_MS } from "./resolution-pacing";
import {
  withinBeat,
  type MovingXoLastAnswer,
  type MovingXoLastMove,
  type MovingXoPhase,
  type MovingXoView,
} from "./moving-xo.presentation";

/**
 * What the room's screen shows for «إكس أو المتحرك» right now, one of the
 * reference screens (Xo*). Read from the server's state and its clock only.
 *
 * Between turns the server has already moved on — the next puzzle may be
 * open for the other team — so the beat of what just happened (a wrong
 * answer, a move, الحسم) is drawn first, for RESOLUTION_REVEAL_MS from when it
 * resolved. The next puzzle's clock waits for that beat on the server too.
 */
export type MovingXoMoment =
  | { kind: "count" }
  | { kind: "question" }
  /** «صح عليهم! وين يحطونها؟» (XoPlace). */
  | { kind: "place" }
  /** «نقلوا علامتهم!» / «ثبّتوا علامتهم!» / «حطوا علامتهم!» (XoMove). */
  | { kind: "move"; move: MovingXoLastMove }
  /** «الحسم!» (XoFinal): the move that opened it. */
  | { kind: "final"; move: MovingXoLastMove }
  /** «غلط! راحت عليهم الحركة» (XoWrong), or the clock ran out. */
  | { kind: "wrong"; answer: MovingXoLastAnswer }
  /** «3 على خط واحد!» (XoWin). */
  | { kind: "won" }
  | { kind: "draw" }
  | { kind: "exhausted" }
  /** Between turns, the next puzzle on its way. */
  | { kind: "pending" };

export function movingXoMoment(input: {
  view: MovingXoView;
  /** The phase the stage draws (pending while a recurring wait holds it). */
  phase: MovingXoPhase;
  serverNowMs: number | undefined;
  counting: boolean;
}): MovingXoMoment {
  const { view, phase, serverNowMs, counting } = input;
  if (phase === "completed") {
    if (view.outcome === "win") return { kind: "won" };
    if (view.outcome === "draw") return { kind: "draw" };
    return { kind: "exhausted" };
  }
  if (counting) return { kind: "count" };

  const move = view.lastMove;
  const answer = view.lastAnswer;
  const moveAt = move ? Date.parse(move.resolvedAt) : Number.NaN;
  const answerAt = answer ? Date.parse(answer.resolvedAt) : Number.NaN;
  const moveIsLatest =
    Number.isFinite(moveAt) && !(Number.isFinite(answerAt) && answerAt > moveAt);

  if (
    move &&
    moveIsLatest &&
    withinBeat(move.resolvedAt, serverNowMs, RESOLUTION_REVEAL_MS)
  ) {
    return move.decisiveStarted
      ? { kind: "final", move }
      : { kind: "move", move };
  }
  if (
    answer &&
    !moveIsLatest &&
    !answer.correct &&
    withinBeat(answer.resolvedAt, serverNowMs, RESOLUTION_REVEAL_MS)
  ) {
    return { kind: "wrong", answer };
  }
  if (phase === "placement") return { kind: "place" };
  if (phase === "answering" && view.question) return { kind: "question" };
  return { kind: "pending" };
}

import { MovingXoBoard } from "../../components/moving-xo-board";
import type { LiveSessionSnapshot } from "../../model";
import {
  MOVING_XO_CONTENT_EXHAUSTED_COPY,
  boardOf,
  winningLineOf,
} from "../moving-xo.presentation";
import type { MatchChallengeResult } from "../types";
import { ChallengeWinnerBanner } from "./challenge-result-banner";

/**
 * إكس أو, finished: the board as it stood, the line that won it, and the same
 * winner banner every other challenge ends on.
 */
export function MovingXoResultRecap({
  result,
  snapshot,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
}) {
  const exhausted = result.details.endedBy === "content-exhausted";
  const board = result.details.board ? boardOf(result.details.board) : null;
  return (
    <div
      className="flex min-h-0 flex-1 flex-col items-center gap-5"
      data-testid="moving-xo-result-recap"
    >
      {exhausted && (
        <p className="text-center text-h3 font-bold text-brand-plum">
          {MOVING_XO_CONTENT_EXHAUSTED_COPY}
        </p>
      )}
      {board && (
        <div className="w-full max-w-[22rem]">
          <MovingXoBoard
            compact
            board={board}
            teams={snapshot.teams}
            winningLine={winningLineOf(board)}
          />
        </div>
      )}
      <ChallengeWinnerBanner
        result={result}
        snapshot={snapshot}
        className="w-full"
      />
    </div>
  );
}

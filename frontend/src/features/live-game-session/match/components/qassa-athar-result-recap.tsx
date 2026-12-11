import { BidiText } from "@/components/akwaan/bidi-text";
import type { LiveSessionSnapshot } from "../../model";
import { teamName } from "../presentation";
import {
  qassaAtharGuessCountLabel,
  type QassaAtharRoundResultView,
} from "../qassa-athar.presentation";
import type { MatchChallengeResult } from "../types";
import {
  ChallengeWinnerBanner,
  ResultRoundCard,
} from "./challenge-result-banner";

interface QassaAtharDetails {
  tie?: boolean;
  totals?: Record<string, number>;
  rounds?: QassaAtharRoundResultView[];
}

/**
 * The three hidden animals and who found each.
 *
 * One card a round, on the same result shell as every other challenge. The
 * points on the cards are the challenge's own; the banner under them says what
 * the Match was told — a winner, or a tie.
 */
export function QassaAtharResultRecap({
  result,
  snapshot,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
}) {
  const details = (result.details ?? {}) as QassaAtharDetails;
  return (
    <div className="space-y-5" data-testid="qassa-athar-challenge-result">
      <ol className="grid list-none gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {details.rounds?.map((round) => (
          <ResultRoundCard
            key={round.roundIndex}
            data-testid={`qassa-athar-result-round-${round.roundIndex}`}
            round={round.roundIndex + 1}
            snapshot={snapshot}
            question={<BidiText>{round.nameAr}</BidiText>}
            facts={[
              round.winnerTeamId
                ? {
                    label: teamName(snapshot, round.winnerTeamId),
                    value: `عرفوه بعد ${qassaAtharGuessCountLabel(round.guessesUsed)}`,
                  }
                : { label: "النتيجة", value: "ما أحد عرفه" },
            ]}
            points={
              round.winnerTeamId
                ? [{ teamId: round.winnerTeamId, points: round.points }]
                : []
            }
          />
        ))}
      </ol>
      <ChallengeWinnerBanner
        result={result}
        snapshot={snapshot}
        {...(details.totals ? { totals: details.totals } : {})}
      />
    </div>
  );
}

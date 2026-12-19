import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import {
  ChallengeResultCanvas,
  ResultPoints,
  ResultQuiet,
} from "./challenge-result-canvas";

interface OneClueDetails {
  mechanicTotals?: Record<string, number>;
  items?: Array<{
    correctAnswer: string;
    clueNumber: number;
    points?: Record<string, number>;
  }>;
}

/** The finished «بدليل واحد»: each answer, the clue it fell on, its points. */
export function OneClueResultRecap({
  result,
  snapshot,
  sound,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = result.details as OneClueDetails;
  return (
    <ChallengeResultCanvas
      result={result}
      snapshot={snapshot}
      testId="one-clue-challenge-result"
      listTitle="مين عرفها؟"
      {...(details.mechanicTotals ? { totals: details.mechanicTotals } : {})}
      {...(sound === undefined ? {} : { sound })}
      rows={(details.items ?? []).map((item, index) => {
        const scored = Object.entries(item.points ?? {}).filter(
          ([, points]) => points !== 0,
        );
        return {
          key: `${index}:${item.correctAnswer}`,
          testId: `one-clue-result-item-${index}`,
          main: <BidiText>{item.correctAnswer}</BidiText>,
          sub: `عند الدليل ${item.clueNumber}`,
          end: scored.length ? (
            <span className="flex flex-none items-center gap-2">
              {scored.map(([teamId, points]) => (
                <ResultPoints
                  key={teamId}
                  slot={teamIdentityOf(teamId, snapshot.teams).slot}
                  points={points}
                />
              ))}
            </span>
          ) : (
            <ResultQuiet>محد</ResultQuiet>
          ),
        };
      })}
    />
  );
}

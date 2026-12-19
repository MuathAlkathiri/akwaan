import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import {
  ChallengeResultCanvas,
  ResultPoints,
  ResultQuiet,
} from "./challenge-result-canvas";

interface EkshifniDetails {
  mechanicTotals?: Record<string, number>;
  items?: Array<{
    identity: string;
    winnerTeamId: string | null;
    value: number;
    revealedRegionIds?: string[];
    resolvedBy?: "answer" | "timeout";
  }>;
}

/** «ولا منطقة», «منطقة وحدة», «منطقتين», «3 مناطق». */
const regionsLabel = (count: number) =>
  count === 0
    ? "ولا منطقة"
    : count === 1
      ? "منطقة وحدة"
      : count === 2
        ? "منطقتين"
        : `${count} مناطق`;

/**
 * The finished «اكشفني»: each picture, who got it and how many regions were
 * open by then, which is the whole story of the mechanic. A picture nobody
 * solved carries no point, because a timeout rewards no one.
 */
export function EkshifniResultRecap({
  result,
  snapshot,
  sound,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const details = (result.details ?? {}) as EkshifniDetails;
  return (
    <ChallengeResultCanvas
      result={result}
      snapshot={snapshot}
      testId="ekshifni-challenge-result"
      listTitle="مين كشفها؟"
      {...(details.mechanicTotals ? { totals: details.mechanicTotals } : {})}
      {...(sound === undefined ? {} : { sound })}
      rows={(details.items ?? []).map((item, index) => ({
        key: `${index}:${item.identity}`,
        testId: `ekshifni-result-item-${index}`,
        main: <BidiText>{item.identity}</BidiText>,
        sub: item.winnerTeamId ? (
          `انكشف قبلها ${regionsLabel(item.revealedRegionIds?.length ?? 0)}`
        ) : (
          "محد عرفها"
        ),
        end: item.winnerTeamId ? (
          <ResultPoints
            slot={teamIdentityOf(item.winnerTeamId, snapshot.teams).slot}
            points={item.value}
          />
        ) : (
          <ResultQuiet>محد</ResultQuiet>
        ),
      }))}
    />
  );
}

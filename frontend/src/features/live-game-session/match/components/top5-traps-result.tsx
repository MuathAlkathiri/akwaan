"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  TOP5_TRAPS_COPY,
  top5TopicLine,
} from "../../components/top5-traps-view-model";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { PodiumResult } from "./podium-result";

interface TopicSummary {
  title: string;
  scores: Record<string, number>;
}
interface TrapsDetails {
  topics: TopicSummary[];
  totals: Record<string, number>;
  /** Level on points: the last topic's count of the five settled it. */
  byLastTopic: boolean;
}

/** The record of a challenge played by «ازرعوا الفخ»; nothing for an older one. */
export function parseTop5TrapsDetails(
  details: Record<string, unknown> | undefined,
): TrapsDetails | undefined {
  if (details?.rules !== "traps") return undefined;
  const topics = Array.isArray(details.topics)
    ? (details.topics as Array<Partial<TopicSummary>>)
    : [];
  return {
    topics: topics.map((topic) => ({
      title: String(topic.title ?? ""),
      scores: topic.scores ?? {},
    })),
    totals: (details.totals as Record<string, number> | undefined) ?? {},
    byLastTopic: details.decidedBy === "last-topic",
  };
}

/**
 * The end of «ازرعوا الفخ»: who took it, what each topic was worth to each
 * side, and the podium on the points. Every name and trap was shown when its
 * topic ended, so nothing is turned over again.
 */
export function Top5TrapsResult({
  result,
  details,
  snapshot,
  sound,
}: {
  result: MatchChallengeResult;
  details: TrapsDetails;
  snapshot: LiveSessionSnapshot;
  sound: boolean;
}) {
  const teams = snapshot.teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, snapshot.teams).slot,
  }));
  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="top5-result"
      podiumTestId="top5-podium"
      outcome={result.tie || !result.winnerTeamId ? "tie" : "win"}
      listTitle={TOP5_TRAPS_COPY.topics}
      listLabel={TOP5_TRAPS_COPY.topics}
      total={(team) => details.totals[team.id] ?? 0}
      totalTestId={(team) => `top5-total-${team.slot}`}
    >
      <ol className="m-0 grid list-none gap-2.5 p-0">
        {details.topics.map((topic, index) => (
          <li
            key={index}
            data-testid="top5-result-topic"
            className="box-border flex max-w-[460px] items-center gap-3 rounded-[20px] bg-[var(--look-cream)] px-4 py-2.5 text-[color:var(--look-ink)]"
          >
            <span className="min-w-0 flex-1">
              {details.topics.length > 1 && (
                <span className="block text-[15px] font-bold leading-6 text-brand-slate">
                  {top5TopicLine(index, 2)}
                </span>
              )}
              <strong className="block text-[18px] font-bold leading-[26px] [overflow-wrap:anywhere]">
                <BidiText>{topic.title}</BidiText>
              </strong>
            </span>
            {teams.map((team) => (
              <strong
                key={team.id}
                aria-label={`${team.name}: ${topic.scores[team.id] ?? 0}`}
                className={cn(
                  "min-w-[42px] flex-none rounded-[11px] px-2 text-center text-[23px] font-extrabold leading-[40px] [font-family:var(--look-number-font)]",
                  team.slot === "1"
                    ? "bg-team-1-fill text-team-1-fill-foreground"
                    : "bg-team-2-fill text-team-2-fill-foreground",
                )}
              >
                {topic.scores[team.id] ?? 0}
              </strong>
            ))}
          </li>
        ))}
      </ol>
      {details.byLastTopic && (
        <p className="m-0 mt-3 text-[18px] font-bold leading-7">
          {TOP5_TRAPS_COPY.settledByLast}
        </p>
      )}
    </PodiumResult>
  );
}

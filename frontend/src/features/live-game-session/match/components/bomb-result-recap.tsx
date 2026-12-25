import { BidiText } from "@/components/akwaan/bidi-text";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import { ChallengeResultCanvas, ResultQuiet } from "./challenge-result-canvas";
import { BoomMark } from "./stage/bomb-dial";
import { TickIcon } from "./stage/drawn-phone";
import { TeamDot } from "./stage/play-field";

type Item = {
  teamId: string | null;
  prompt: string;
  submittedAnswer: string | null;
  correctAnswer: string;
  outcome: "correct" | "skipped" | "timeout";
};

/**
 * The finished القنبلة: every question the bomb stopped on, in order, with
 * whose it was and how it ended. Skipping and running out of time are not
 * wrong answers, so they are said quietly and never in red.
 */
export function BombResultRecap({
  result,
  snapshot,
  sound,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  sound?: boolean;
}) {
  const items = Array.isArray(result.details.items)
    ? (result.details.items as Item[])
    : [];
  const right = Object.fromEntries(
    snapshot.teams.map((team) => [
      team.id,
      items.filter(
        (item) => item.teamId === team.id && item.outcome === "correct",
      ).length,
    ]),
  );
  // The team whose clock ran out: why the other one won, even with fewer right
  // answers.
  const boomTeamId = result.tie
    ? null
    : items.find((item) => item.outcome === "timeout")?.teamId;
  const boomLine = boomTeamId
    ? `انفجرت عند ${teamName(snapshot, boomTeamId)}`
    : null;
  const question = "وين راحت القنبلة؟";
  return (
    <ChallengeResultCanvas
      result={result}
      snapshot={snapshot}
      testId="bomb-terminal-summary"
      listTitle={
        // One line over the list: a long name takes the question's place.
        !boomLine
          ? question
          : boomLine.length > 26
            ? boomLine
            : `${question} ${boomLine}`
      }
      totals={right}
      unit="إجابات صحيحة"
      {...(sound === undefined ? {} : { sound })}
      rows={items.map((item, index) => {
        const slot = item.teamId
          ? teamIdentityOf(item.teamId, snapshot.teams).slot
          : undefined;
        return {
          key: String(index),
          testId: `bomb-result-item-${index}`,
          main: <BidiText>{item.correctAnswer}</BidiText>,
          sub: item.teamId ? (
            <bdi className="block truncate">
              {teamName(snapshot, item.teamId)}
            </bdi>
          ) : undefined,
          end: (
            <span className="flex flex-none items-center gap-2">
              {item.outcome === "correct" ? (
                <TickIcon size={30} />
              ) : item.outcome === "skipped" ? (
                <ResultQuiet>تخطي</ResultQuiet>
              ) : (
                <>
                  <BoomMark />
                  {/* A long list has room for the answer or the words, not
                      both: the drawing says it there. */}
                  {items.length > 5 ? (
                    <span className="sr-only">خلص الوقت</span>
                  ) : (
                    <ResultQuiet>خلص الوقت</ResultQuiet>
                  )}
                </>
              )}
              {slot && <TeamDot slot={slot} size={20} />}
            </span>
          ),
        };
      })}
    />
  );
}

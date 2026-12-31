import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import { ChallengeResultCanvas, ResultQuiet } from "./challenge-result-canvas";
import { usePhoneResult } from "./phone-result";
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
 * Each team's time left as the room reads it: whole seconds, rounded up like
 * the dial. Two clocks apart by less than a second go finer, so the higher one
 * never looks equal. Undefined for a result saved before the time was kept.
 */
function secondsLeft(value: unknown): Record<string, string> | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const times = Object.entries(value as Record<string, unknown>);
  if (!times.every(([, ms]) => typeof ms === "number" && Number.isFinite(ms))) {
    return undefined;
  }
  const exact = new Set(times.map(([, ms]) => ms));
  for (const digits of [0, 1, 2, 3]) {
    const unit = 1000 / 10 ** digits;
    const read = times.map(
      ([teamId, ms]) =>
        [
          teamId,
          (Math.ceil((ms as number) / unit) / 10 ** digits).toFixed(digits),
        ] as const,
    );
    if (digits === 3 || new Set(read.map(([, said]) => said)).size === exact.size) {
      return Object.fromEntries(read);
    }
  }
  return undefined;
}

/** «ثانية», «ثانيتين», «3 ثواني», «11 ثانية». */
function secondsSaid(seconds: string): { figure?: string; word: string } {
  if (seconds === "1") return { word: "ثانية" };
  if (seconds === "2") return { word: "ثانيتين" };
  const few = /^([3-9]|10)$/.test(seconds);
  return { figure: seconds, word: few ? "ثواني" : "ثانية" };
}

/** A side's time at a phone's size, in one line. */
function PhoneTimeLeft({ seconds }: { seconds: string }) {
  const { figure, word } = secondsSaid(seconds);
  return (
    <span className="whitespace-nowrap text-[20px]">
      {figure && `${figure} `}
      {word}
    </span>
  );
}

/** What a team's podium says: its time, or the bomb that went off on it. */
function TimeLeft({
  testId,
  boom,
  label,
  seconds,
  won,
}: {
  testId: string;
  boom: boolean;
  label: string | undefined;
  seconds: string | undefined;
  won: boolean;
}) {
  if (boom) {
    return (
      <span data-testid={testId} className="grid place-items-center">
        <BoomMark size={96} />
        <span className="sr-only">انفجرت عندهم</span>
      </span>
    );
  }
  if (seconds === undefined) return null;
  const { figure, word } = secondsSaid(seconds);
  return (
    <span data-testid={testId} className="flex flex-col items-center">
      {label && (
        <span className="text-[20px] font-bold leading-[26px]">{label} </span>
      )}
      {figure ? (
        <>
          <strong
            className={cn(
              "akwaan-numeral font-extrabold [font-family:var(--look-number-font)]",
              figure.length > 2
                ? "text-[54px] leading-[70px]"
                : won
                  ? "text-[84px] leading-[88px]"
                  : "text-[68px] leading-[76px]",
            )}
          >
            {figure}
          </strong>{" "}
          <span className="text-[20px] font-medium leading-6">{word}</span>
        </>
      ) : (
        <strong className="text-[44px] font-normal leading-[72px] [font-family:var(--look-title-font)]">
          {word}
        </strong>
      )}
    </span>
  );
}

/**
 * The finished القنبلة: every question the bomb stopped on, in order, with
 * whose it was and how it ended. Skipping and running out of time are not
 * wrong answers, so they are said quietly and never in red. The challenge is
 * won by time, so the podiums show time and nothing is counted.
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
  // The team whose clock ran out: why the other one won. A question that had
  // only just appeared is not listed, so there the verdict says it.
  const boomTeamId = result.tie
    ? null
    : (items.find((item) => item.outcome === "timeout")?.teamId ??
      (result.details.endedBy === "clock-expired" && result.winnerTeamId
        ? snapshot.teams.find((team) => team.id !== result.winnerTeamId)?.id
        : undefined));
  const left = secondsLeft(result.details.remainingMsByTeam);
  const boomLine = boomTeamId
    ? `انفجرت عند ${teamName(snapshot, boomTeamId)}`
    : null;
  const question = "وين راحت القنبلة؟";
  const phone = Boolean(usePhoneResult());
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
      podiumOf={(teamId, won) =>
        phone ? (
          teamId === boomTeamId ? (
            <BoomMark size={34} />
          ) : (
            left?.[teamId] !== undefined && (
              <PhoneTimeLeft seconds={left[teamId]} />
            )
          )
        ) : (
        <TimeLeft
          testId={`bomb-time-${teamIdentityOf(teamId, snapshot.teams).slot}`}
          boom={teamId === boomTeamId}
          label={!won ? undefined : boomTeamId ? "باقي لهم" : "وقتهم أعلى"}
          seconds={left?.[teamId]}
          won={won}
        />
        )
      }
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
                phone ? (
                  <ResultQuiet>صح</ResultQuiet>
                ) : (
                  <TickIcon size={30} />
                )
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

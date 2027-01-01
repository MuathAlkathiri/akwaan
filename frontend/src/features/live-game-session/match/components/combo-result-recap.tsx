"use client";

import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { cn } from "@/lib/utils";
import { useOnePlayer } from "../../components/button-lines";
import { teamName } from "../presentation";
import { PodiumResult, podiumTeams } from "./podium-result";
import { TeamDot } from "./stage/play-field";
import styles from "./stage/stage.module.css";

/**
 * How "الكومبو" ended, read from the completion summary the launcher recorded.
 *
 * Everything here is authoritative. `endedBy` is the mechanic's own word for how
 * a Run finished, so the outcome line is never guessed from a point total — a
 * team can bank zero by being broken on question one or by cashing out nothing,
 * and those are different stories.
 */
interface ComboRunDetail {
  teamId: string;
  bankedPoints: number;
  /** The question the Run *ended on*, 1-based — not always the count answered. */
  questionsAnswered: number;
  endedBy: "cash-out" | "combo-break" | "timeout" | "final-question";
  brokenByTeamId: string | null;
}

interface ComboDetails {
  points?: Record<string, number>;
  tie?: boolean;
  runs?: ComboRunDetail[];
}

const COMBO_STAGE_COUNT = 4;

/** «نقطة», «نقطتين», «3 نقاط». */
function pointsWord(count: number) {
  if (count === 1) return "نقطة";
  if (count === 2) return "نقطتين";
  if (count >= 3 && count <= 10) return `${count} نقاط`;
  return `${count} نقطة`;
}

/** True when the Run ended by losing the question it was on. */
function lost(run: ComboRunDetail): boolean {
  return run.endedBy === "combo-break" || run.endedBy === "timeout";
}

/** The same for a lone player, in words that do not guess who they are. */
function storyOfOne(run: ComboRunDetail): { title: string; line: string } {
  const at = run.questionsAnswered;
  switch (run.endedBy) {
    case "final-question":
      return {
        title: `ثبتت ${pointsWord(run.bankedPoints)}`,
        line: "الأسئلة كلها صح",
      };
    case "cash-out":
      return {
        title: `ثبتت ${pointsWord(run.bankedPoints)}`,
        line: `لين السؤال ${at}`,
      };
    case "timeout":
      return {
        title: "خلص الوقت وطاح الرصيد",
        line: `خلص الوقت في السؤال ${at}`,
      };
    default:
      return {
        title: run.brokenByTeamId ? "توريطة طيّحت الرصيد" : "طاح الرصيد",
        line: `غلط في السؤال ${at}`,
      };
  }
}

/** How the run went, in two lines: what happened, and where. */
function storyOf(
  run: ComboRunDetail,
  snapshot: LiveSessionSnapshot,
  one: boolean,
): { title: string; line: string } {
  const at = run.questionsAnswered;
  if (one) return storyOfOne(run);
  if (run.endedBy === "final-question") {
    return {
      title: `ثبّتوا ${pointsWord(run.bankedPoints)}`,
      line: "جاوبوا الأسئلة كلها",
    };
  }
  if (run.endedBy === "cash-out") {
    return {
      title: `ثبّتوا ${pointsWord(run.bankedPoints)}`,
      line: `وصلوا السؤال ${at}`,
    };
  }
  if (run.endedBy === "timeout") {
    return {
      title: "خلص وقتهم وطاح رصيدهم",
      line: `خلص الوقت في السؤال ${at}`,
    };
  }
  return {
    title: run.brokenByTeamId
      ? `${teamName(snapshot, run.brokenByTeamId)} ورّطوهم وطاح رصيدهم`
      : "طاح رصيدهم",
    line: `غلطوا في السؤال ${at}`,
  };
}

/**
 * The run as four marks, a question each: green for those it took, red for
 * the one it fell on, and pale for those it never played.
 */
function Trail({ run, label }: { run: ComboRunDetail; label: string }) {
  const fell = lost(run);
  const taken = fell ? run.questionsAnswered - 1 : run.questionsAnswered;
  return (
    <span
      role="img"
      aria-label={label}
      data-testid={`combo-trail-${run.teamId}`}
      className="flex flex-none gap-1.5"
    >
      {Array.from({ length: COMBO_STAGE_COUNT }, (_, index) => (
        <i
          key={index}
          className={cn(
            "block h-3 w-9 rounded-full",
            index < taken
              ? "bg-[var(--look-right)]"
              : fell && index === taken
                ? "bg-[var(--look-wrong)]"
                : "bg-[var(--look-lavender)]",
          )}
        />
      ))}
    </span>
  );
}

/**
 * The finished «الكومبو», on its own full canvas: who took it, how each team
 * played its run, the two teams on a podium with the points they kept, and
 * the way on. The Combo's points and the one Match point are different
 * numbers, and the line under the winner says which one moves the Match.
 */
export function ComboResultRecap({
  result,
  snapshot,
  sound = true,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  /** Cheer for a winner; off for a preview. */
  sound?: boolean;
}) {
  const one = useOnePlayer();
  const details = (result.details ?? {}) as ComboDetails;
  const points = details.points ?? {};
  const runs = details.runs ?? [];
  const runOf = (teamId: string) =>
    runs.find((entry) => entry.teamId === teamId);

  return (
    <PodiumResult
      result={result}
      snapshot={snapshot}
      sound={sound}
      testId="combo-challenge-result"
      podiumTestId="combo-podium"
      outcome={!result.tie && result.winnerTeamId ? "win" : "tie"}
      listTitle="كيف لعبوها؟"
      listLabel="الأسئلة"
      total={(team) => points[team.id] ?? runOf(team.id)?.bankedPoints ?? 0}
      totalTestId={(team) => `combo-points-${team.id}`}
    >
      <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
        {podiumTeams(snapshot).map((team, index) => {
          const run = runOf(team.id);
          const story = run ? storyOf(run, snapshot, one) : undefined;
          return (
            <li
              key={team.id}
              data-testid={`combo-result-${team.id}`}
              className={cn(
                "box-border max-w-[420px] rounded-[20px] bg-[var(--look-cream)] px-[18px] pb-4 pt-3.5 text-[color:var(--look-ink)]",
                styles.resultRise,
              )}
              style={{ animationDelay: `${180 + index * 120}ms` }}
            >
              {story ? (
                <strong
                  data-testid={`combo-outcome-${team.id}`}
                  data-lost={run && lost(run) ? "true" : "false"}
                  className="flex items-center gap-2.5 text-[21px] font-bold leading-[30px]"
                >
                  <TeamDot slot={team.slot} size={18} />
                  <span className="sr-only">{team.name}: </span>
                  <bdi className="min-w-0">{story.title}</bdi>
                </strong>
              ) : (
                // No run recorded for this team: name it, invent nothing.
                <strong className="flex items-center gap-2.5 text-[21px] font-bold leading-[30px]">
                  <TeamDot slot={team.slot} size={18} />
                  <bdi className="min-w-0">{team.name}</bdi>
                </strong>
              )}
              {run && story && (
                <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Trail run={run} label={story.line} />
                  <span className="whitespace-nowrap text-[17px] font-medium leading-[26px] text-brand-slate">
                    {story.line}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </PodiumResult>
  );
}

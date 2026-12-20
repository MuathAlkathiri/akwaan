"use client";

import { useContext } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { teamName } from "../presentation";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { CountdownSurfaceProvider } from "./countdown-presentation";
import { Confetti, Crown, WinSound } from "./ryo-result-recap";
import { useRyoRayColor } from "../../components/ryo-tv-screen";
import { NextArrow } from "./stage/drawn-phone";
import { TeamMascot } from "./stage/team-mascot";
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

/** How the run went, in two lines: what happened, and where. */
function storyOf(
  run: ComboRunDetail,
  snapshot: LiveSessionSnapshot,
): { title: string; line: string } {
  const at = run.questionsAnswered;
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
 * The run as four squares: the questions it took (gold when kept, coral when
 * they fell with the run), and white for the rest.
 */
function Squares({ run, label }: { run: ComboRunDetail; label: string }) {
  const fell = lost(run);
  const taken = fell ? run.questionsAnswered - 1 : run.questionsAnswered;
  return (
    <span
      role="img"
      aria-label={label}
      data-testid={`combo-trail-${run.teamId}`}
      className="flex flex-none gap-[5px]"
    >
      {Array.from({ length: COMBO_STAGE_COUNT }, (_, index) => (
        <i
          key={index}
          className={cn(
            "box-border block h-5 w-[clamp(22px,2.4vw,34px)] rounded-md border-[2.5px] border-[hsl(var(--brand-navy))]",
            index < taken
              ? fell
                ? "bg-brand-coral"
                : "bg-[hsl(var(--brand-gold))]"
              : "bg-white",
          )}
        />
      ))}
    </span>
  );
}

function Dot({ slot, size = 16 }: { slot: TeamSlot; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "box-border inline-block flex-none rounded-full border-2 border-[hsl(var(--brand-navy))]",
        slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
      )}
    />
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
  const rayColor = useRyoRayColor();
  const continueAction = useContext(ChallengeResultActionContext);
  const details = (result.details ?? {}) as ComboDetails;
  const points = details.points ?? {};
  const runs = details.runs ?? [];
  const teams = snapshot.teams;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winnerName = winnerId ? teamName(snapshot, winnerId) : undefined;
  const totalOf = (teamId: string) =>
    points[teamId] ??
    runs.find((entry) => entry.teamId === teamId)?.bankedPoints ??
    0;
  const podium = teams.slice(0, 2).map((team) => ({
    id: team.id,
    name: team.name,
    slot: teamIdentityOf(team.id, teams).slot,
  }));

  return (
    <div
      data-testid="combo-challenge-result"
      data-outcome={winnerId ? "win" : "tie"}
      className="relative isolate flex min-h-[640px] flex-1 flex-col overflow-hidden rounded-[28px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white font-play text-[hsl(var(--brand-navy))]"
    >
      {sound && winnerId && (
        <CountdownSurfaceProvider surface="stage">
          <WinSound resultId={result.id} />
        </CountdownSurfaceProvider>
      )}
      <WorldRays color={rayColor} centerY="64%" className="-z-10" />
      {winnerId && <Confetti />}

      <header
        data-testid="combo-verdict"
        className={cn("px-6 pt-[18px] text-center", styles.fadeUp)}
      >
        <h1 className="akwaan-logo-title m-0 break-words text-[clamp(44px,4.4vw,62px)] leading-[1.35]">
          {winnerName ? (
            <>
              كفو يا <bdi>{winnerName}</bdi>!
            </>
          ) : (
            "تعادل!"
          )}
        </h1>
        <p
          data-testid="combo-match-reward"
          className="m-0 text-[21px] font-medium leading-[30px] text-brand-slate"
        >
          {winnerName
            ? "التحدي لكم، ومعه نقطة في المباراة"
            : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="mx-auto box-border grid w-full max-w-[1340px] flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-8 px-8 pt-4">
        <section aria-label="الأسئلة" className="min-w-0 self-center pb-6">
          <h2 className="m-0 mb-3 text-[22px] font-bold leading-8">
            كيف لعبوها؟
          </h2>
          <ol className="m-0 flex max-w-[380px] list-none flex-col gap-3.5 p-0">
            {podium.map((team, index) => {
              const run = runs.find((entry) => entry.teamId === team.id);
              const story = run ? storyOf(run, snapshot) : undefined;
              return (
                <li
                  key={team.id}
                  data-testid={`combo-result-${team.id}`}
                  className={cn(
                    "box-border rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] pb-4 pt-3.5",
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
                      <Dot slot={team.slot} />
                      <span className="sr-only">{team.name}: </span>
                      <bdi className="min-w-0">{story.title}</bdi>
                    </strong>
                  ) : (
                    // No run recorded for this team: name it, invent nothing.
                    <strong className="flex items-center gap-2.5 text-[21px] font-bold leading-[30px]">
                      <Dot slot={team.slot} />
                      <bdi className="min-w-0">{team.name}</bdi>
                    </strong>
                  )}
                  {run && story && (
                    <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Squares run={run} label={story.line} />
                      <span className="whitespace-nowrap text-[18px] font-medium leading-[26px] text-brand-slate">
                        {story.line}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <div className="flex items-end" data-testid="combo-podium">
          {podium.map((team, index) => {
            const won = team.id === winnerId;
            const height = winnerId ? (won ? 236 : 158) : 190;
            return (
              <div
                key={team.id}
                className="flex w-[236px] flex-col items-center"
                data-winner={won ? "true" : "false"}
              >
                <div className="relative flex flex-col items-center">
                  {won && (
                    <span
                      aria-hidden
                      className={cn("absolute -top-11", styles.crownDrop)}
                    >
                      <Crown />
                    </span>
                  )}
                  <span
                    className={cn(
                      "-mb-2.5 block",
                      won
                        ? "size-[184px]"
                        : winnerId
                          ? "size-[136px]"
                          : "size-[160px]",
                    )}
                  >
                    <TeamMascot slot={team.slot} className="size-full" />
                  </span>
                </div>
                <div
                  className={cn(
                    "box-border flex w-full flex-col items-center border-[3px] border-b-0 border-[hsl(var(--brand-navy))] px-3 pt-2.5",
                    won ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
                    index === 0
                      ? "rounded-tr-[22px]"
                      : "rounded-tl-[22px] border-r-0",
                    styles.podiumRise,
                  )}
                  style={{
                    height,
                    animationDelay: `${index * 120}ms`,
                  }}
                >
                  <strong
                    data-testid={`combo-points-${team.id}`}
                    className={cn(
                      "akwaan-numeral font-bold",
                      won
                        ? "text-[104px] leading-[116px]"
                        : "text-[76px] leading-[88px]",
                    )}
                  >
                    {totalOf(team.id)}
                  </strong>
                  <span className="flex max-w-full items-center gap-2.5 text-center text-[25px] font-bold leading-9">
                    <Dot slot={team.slot} size={18} />
                    <bdi className="line-clamp-2 min-w-0 break-words">
                      {team.name}
                    </bdi>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <section className="flex min-w-0 flex-col items-end self-center pb-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="text-[21px] font-medium leading-7 text-brand-slate">
              اللي بعده
            </span>
            {continueAction ? (
              <button
                type="button"
                disabled={continueAction.disabled}
                onClick={
                  continueAction.inert ? undefined : continueAction.onClick
                }
                data-testid={
                  continueAction.inert
                    ? "challenge-result-continue-preview"
                    : "challenge-result-continue"
                }
                className="box-border flex h-[72px] items-center gap-3.5 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-7 text-[28px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
              >
                {continueAction.label}
                <NextArrow size={28} />
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

"use client";

import { createContext, useContext, type ReactNode } from "react";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { forName } from "../../components/bomb-view-model";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { WinSound } from "./stage/celebration";
import { useStageGlow } from "./stage/stage-context";
import { TeamMascot } from "./stage/team-mascot";
import styles from "./stage/stage.module.css";

/**
 * The player holding this phone, when there is no TV and so the phone is where
 * a challenge's result is read. `undefined` everywhere else, which leaves every
 * result canvas drawn for the room's screen.
 */
export const PhoneResultContext = createContext<
  | {
      teamId: string;
      /** This page saw the challenge end: a reload of its result is silent. */
      fresh?: boolean;
    }
  | undefined
>(undefined);

export const usePhoneResult = () => useContext(PhoneResultContext);

/**
 * A finished challenge at a phone's size: the same facts as its canvas on the
 * room's screen, said to one player. The rows scroll; the way on never does.
 */
export function PhoneResult({
  result,
  snapshot,
  listTitle,
  children,
  valueOf,
}: {
  result: MatchChallengeResult;
  snapshot: LiveSessionSnapshot;
  listTitle: string;
  children: ReactNode;
  /** What a side stands on: its count, or its time. */
  valueOf?: (teamId: string, won: boolean) => ReactNode;
}) {
  const glow = useStageGlow();
  const phone = usePhoneResult();
  const mine = phone?.teamId;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winner = snapshot.teams.find((team) => team.id === winnerId);
  return (
    <LookStage
      glow={glow}
      data-testid="phone-result"
      data-outcome={!winner ? "tie" : winner.id === mine ? "win" : "lose"}
      className="box-border flex min-h-0 flex-1 flex-col gap-[clamp(8px,1.6dvh,14px)] overflow-hidden px-[18px] pb-[clamp(10px,2.4dvh,20px)] pt-1 font-play"
    >
      {phone?.fresh && winner && <WinSound resultId={result.id} />}
      <header className={cn("flex-none text-center", styles.fadeUp)}>
        <h1 className="m-0 break-words text-[clamp(27px,5dvh,36px)] font-normal leading-[1.35] [font-family:var(--look-title-font)]">
          {!winner
            ? "تعادل!"
            : winner.id === mine
              ? "التحدي لك!"
              : `التحدي ${forName(winner.name)}!`}
        </h1>
        <p className="m-0 text-[17px] font-medium leading-[25px] text-[color:var(--look-on-soft)]">
          {winner
            ? "ومعه نقطة في المباراة"
            : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </p>
      </header>

      <div className="flex flex-none gap-2.5">
        {snapshot.teams.slice(0, 2).map((team) => {
          const won = team.id === winnerId;
          const slot = teamIdentityOf(team.id, snapshot.teams).slot;
          return (
            <div
              key={team.id}
              data-testid={`phone-result-side-${slot}`}
              data-winner={won ? "true" : "false"}
              className={cn(
                "box-border flex min-w-0 flex-1 items-center gap-2 rounded-[20px] px-2.5 py-1.5",
                won
                  ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
                  : sideFill(slot),
              )}
            >
              <span className="block size-[clamp(44px,8dvh,62px)] flex-none">
                <TeamMascot
                  slot={slot}
                  pose={won ? "cheer" : winnerId ? "sad" : "stand"}
                  className="size-full"
                />
              </span>
              <span className="flex min-w-0 flex-1 flex-col items-center">
                <bdi className="line-clamp-2 max-w-full break-words text-center text-[17px] font-bold leading-[22px]">
                  {team.name}
                </bdi>
                {valueOf && (
                  <strong className="text-[26px] font-extrabold leading-[34px] [font-family:var(--look-number-font)]">
                    {valueOf(team.id, won)}
                  </strong>
                )}
              </span>
            </div>
          );
        })}
      </div>

      <section
        aria-label={listTitle}
        className="flex min-h-0 flex-1 flex-col gap-1.5"
      >
        <h2 className="m-0 flex-none text-[20px] font-normal leading-7 [font-family:var(--look-title-font)]">
          {listTitle}
        </h2>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[16px]">
          {children}
        </div>
      </section>

      <PhoneResultAction />
    </LookStage>
  );
}

function sideFill(slot: TeamSlot) {
  return slot === "1"
    ? "bg-team-1-fill text-team-1-fill-foreground"
    : "bg-team-2-fill text-team-2-fill-foreground";
}

/** The way on: this player's own press, or the last one's for both. */
export function PhoneResultAction() {
  const action = useContext(ChallengeResultActionContext);
  if (!action) return null;
  return (
    <LookButton
      data-testid="challenge-result-continue"
      disabled={action.disabled}
      onClick={action.onClick}
      className="min-h-[58px] w-full flex-none text-[24px]"
    >
      {action.label}
    </LookButton>
  );
}

/** One line of a result's list. */
export function PhoneResultRow({
  index,
  testId,
  main,
  sub,
  end,
}: {
  index: number;
  testId?: string;
  main: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <li
      {...(testId ? { "data-testid": testId } : {})}
      className="box-border flex min-w-0 items-center gap-2.5 rounded-[16px] bg-[var(--look-cream)] px-2.5 py-2 text-[color:var(--look-ink)]"
    >
      <span
        aria-hidden
        className="grid size-7 flex-none place-items-center rounded-[9px] bg-[var(--look-glow)] text-[16px] font-extrabold text-white [font-family:var(--look-number-font)]"
      >
        {index + 1}
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block break-words text-[18px] font-bold leading-[26px]">
          {main}
        </strong>
        {sub && (
          <span className="block text-[16px] font-medium leading-6 text-brand-slate">
            {sub}
          </span>
        )}
      </span>
      {end}
    </li>
  );
}

export function PhoneResultList({ children }: { children: ReactNode }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-1.5 p-0">{children}</ol>
  );
}

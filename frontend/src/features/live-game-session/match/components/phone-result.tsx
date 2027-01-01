"use client";

import { createContext, useContext, type ReactNode } from "react";
import { teamIdentityOf } from "@/lib/team-identity";
import { forName } from "../../components/bomb-view-model";
import { isOnePlayerASide } from "../../hooks/one-player-a-side";
import type { LiveSessionSnapshot } from "../../model";
import type { MatchChallengeResult } from "../types";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { WinSound } from "./stage/celebration";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionSheet,
  QuestionStage,
  QuestionTile,
  QuestionTiles,
  QuestionTray,
} from "./stage/question-frame";
import own from "./phone-result.module.css";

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
  const phone = usePhoneResult();
  const one = isOnePlayerASide(snapshot);
  const mine = phone?.teamId;
  const winnerId = result.tie ? null : result.winnerTeamId;
  const winner = snapshot.teams.find((team) => team.id === winnerId);
  const sides = snapshot.teams.slice(0, 2).map((team) => ({
    ...team,
    slot: teamIdentityOf(team.id, snapshot.teams).slot,
    won: team.id === winnerId,
  }));
  return (
    <QuestionFrame
      testId="phone-result"
      data-outcome={!winner ? "tie" : winner.id === mine ? "win" : "lose"}
    >
      {phone?.fresh && winner && <WinSound resultId={result.id} />}
      <QuestionStage className={own.stage ?? ""}>
        <div className={own.characters}>
          {sides.map((team) => (
            <QuestionCharacter
              key={team.id}
              slot={team.slot}
              size={team.won ? "md" : "sm"}
              pose={team.won ? "cheer" : winnerId ? "sad" : "stand"}
            />
          ))}
        </div>
        <h1 className={own.title}>
          {!winner
            ? "تعادل!"
            : winner.id === mine
              ? one
                ? "التحدي لك!"
                : "التحدي لكم!"
              : `التحدي ${forName(winner.name)}!`}
        </h1>
        <QuestionLine>
          {winner
            ? "ومعه نقطة في المباراة"
            : "محد قدر على الثاني، وما فيه نقطة هالمرة"}
        </QuestionLine>
      </QuestionStage>
      <QuestionSheet className={own.sheet ?? ""} tray={<PhoneResultAction />}>
        <QuestionTiles>
          {sides.map((team) => (
            <QuestionTile
              key={team.id}
              testId={`phone-result-side-${team.slot}`}
              data-winner={team.won ? "true" : "false"}
              label={team.name}
              gold={team.won}
              number
            >
              {valueOf?.(team.id, team.won)}
            </QuestionTile>
          ))}
        </QuestionTiles>
        <section aria-label={listTitle} className={own.list}>
          <h2>{listTitle}</h2>
          <div>{children}</div>
        </section>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** The way on: this player's own press, or the last one's for both. */
export function PhoneResultAction() {
  const action = useContext(ChallengeResultActionContext);
  if (!action) return null;
  return (
    <QuestionTray>
      <QuestionButton
        data-testid="challenge-result-continue"
        disabled={action.disabled}
        onClick={action.onClick}
      >
        {action.label}
      </QuestionButton>
    </QuestionTray>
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
      className="box-border flex min-w-0 items-center gap-2.5 rounded-[16px] bg-white px-2.5 py-2 text-[color:var(--look-ink)]"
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

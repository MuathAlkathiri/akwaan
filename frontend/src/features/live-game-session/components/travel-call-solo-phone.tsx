"use client";

import type { ComponentProps } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookCharacter } from "@/components/look/look-character";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  QuestionLine,
  QuestionSheet,
  QuestionStage,
  QuestionWaiting,
} from "../match/components/stage/question-frame";
import {
  travelCallPointsLabel,
  travelCallSoloLine,
  type TravelCallAnswer,
  type TravelCallTeamRound,
} from "../match/travel-call.presentation";
import { TravelCallBubble } from "./travel-call-parts";
import {
  TravelCallFrame,
  TravelCallRevealFrame,
} from "./travel-call-phone-screen";
import styles from "./travel-call.module.css";

/**
 * «رسالة من المسافر» one against one, where there is no TV: the two moments a
 * phone has here and nowhere else. Everything is said to one player, about one
 * player.
 */

/**
 * Both have written and رائد is reading: this player's own words on the stage,
 * and a sheet in his colour, since it is him the phone waits for and no rival.
 */
export function TravelCallReadingPhone({
  messages,
}: {
  messages: readonly string[];
}) {
  return (
    <TravelCallFrame testId="travel-call-phone-reading">
      <QuestionStage {...(styles.untimed ? { className: styles.untimed } : {})}>
        {messages.length > 0 && (
          <ul
            aria-label="وصفك"
            className="m-0 flex flex-none list-none flex-col gap-2 self-stretch p-0 text-start"
          >
            {messages.map((message, index) => (
              <TravelCallBubble
                key={index}
                className="px-3.5 py-1.5 text-[18px] leading-[27px]"
              >
                {message}
              </TravelCallBubble>
            ))}
          </ul>
        )}
      </QuestionStage>
      <QuestionSheet tone="theirs" host>
        <QuestionWaiting
          main
          slot="1"
          title="رائد يقرأ الوصف"
          character={
            <LookCharacter
              characterKey="astronaut"
              pose="phone"
              className="size-[132px] flex-none self-center"
            />
          }
        >
          <QuestionLine>ثواني ويحط الدبوس</QuestionLine>
        </QuestionWaiting>
      </QuestionSheet>
    </TravelCallFrame>
  );
}

export interface TravelCallSoloSide {
  slot: TeamSlot;
  name: string;
  round: TravelCallTeamRound;
}

const CHIP: Record<TeamSlot, string> = {
  "1": "bg-team-1-fill text-team-1-fill-foreground",
  "2": "bg-team-2-fill text-team-2-fill-foreground",
};

/**
 * The place, both pins on the map, and each player's side of it: the points,
 * how near the pin came, and the words it came from. The two sides scroll, the
 * map and the way on never do.
 */
export function TravelCallSoloReveal({
  answer,
  described,
  sides,
  ...reveal
}: Omit<ComponentProps<typeof TravelCallRevealFrame>, "children"> & {
  answer: TravelCallAnswer;
  /** رائد placed the pins, from what the players wrote. */
  described: boolean;
  /** This phone's own player first. */
  sides: readonly TravelCallSoloSide[];
}) {
  return (
    <TravelCallRevealFrame {...reveal}>
      <ul className={styles.sides}>
        {sides.map(({ slot, name, round }) => (
          <li
            key={round.teamId}
            data-testid={`travel-call-side-${slot}`}
            className="box-border flex-none rounded-[16px] bg-white px-3 py-1.5 text-[color:var(--look-ink)]"
          >
            <div className="flex items-center justify-between gap-2">
              <bdi className="min-w-0 truncate text-[18px] font-bold leading-[27px]">
                {name}
              </bdi>
              <strong
                className={cn(
                  "flex-none rounded-full px-3 text-[17px] font-bold leading-[29px]",
                  CHIP[slot],
                )}
              >
                {travelCallPointsLabel(round.points)}
              </strong>
            </div>
            <p className="m-0 text-[16px] font-bold leading-[24px]">
              {travelCallSoloLine(round, answer, described)}
            </p>
            {described && (round.messages?.length ?? 0) > 0 && (
              <p className="m-0 text-[15px] font-medium leading-[22px] text-brand-slate [overflow-wrap:anywhere]">
                <BidiText>{`«${round.messages!.join("، ")}»`}</BidiText>
              </p>
            )}
          </li>
        ))}
      </ul>
    </TravelCallRevealFrame>
  );
}

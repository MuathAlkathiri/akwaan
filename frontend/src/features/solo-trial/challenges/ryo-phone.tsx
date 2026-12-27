"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { PhoneFrameBody } from "@/features/live-game-session/match/components/stage/phone-frame";
import { RingTimer } from "@/features/live-game-session/match/components/stage/ring-timer";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { RYO_DECISION_PRESENTATION } from "@/features/live-game-session/match/ryo-decision.presentation";
import { cn } from "@/lib/utils";
import type { TrialQuestion } from "../pack";

/**
 * «اقرأ خصمك» for one person. The opponent is not in the room, so there is no
 * secret to keep from them and no confrontation: one press is the whole turn.
 */

interface Clock {
  seconds: number;
  fraction: number;
  /** The seconds from which the ring turns red. */
  urgentFrom: number;
}

const CARD =
  "box-border w-full rounded-[20px] bg-white font-normal text-[color:var(--look-ink)] transition-[transform,background-color] [font-family:var(--look-title-font)] active:scale-[0.98] active:bg-[var(--look-gold)] motion-reduce:transition-none motion-reduce:active:scale-100";

/** Two columns while every option fits half a narrow phone on one line. */
const SHORT_OPTION = 11;

/** The question beside its clock, as on the Match's own phone. */
function Asked({
  clock,
  className,
  children,
}: {
  clock: Clock;
  className: string;
  children: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <h1
        className={cn(
          "m-0 min-w-0 flex-1 text-center font-normal [font-family:var(--look-title-font)] [text-wrap:balance]",
          className,
        )}
      >
        <BidiText>{children}</BidiText>
      </h1>
      <RingTimer size="phone-sm" {...clock} />
    </div>
  );
}

/** The player answers. */
export function TrialRyoAnswer({
  question,
  clock,
  onPick,
}: {
  question: TrialQuestion;
  clock: Clock;
  onPick: (optionId: string) => void;
}) {
  const twoColumns = question.options.every(
    (option) => option.label.length <= SHORT_OPTION,
  );
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-choose"
        className="box-border flex min-h-0 flex-1 flex-col justify-between gap-[clamp(10px,2.2dvh,18px)] px-[18px] pb-[clamp(14px,3dvh,26px)] pt-1"
      >
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          <Asked
            clock={clock}
            className="text-[clamp(23px,3.9dvh,31px)] leading-[1.45]"
          >
            {question.prompt}
          </Asked>
        </div>
        <div
          className={cn(
            "grid",
            twoColumns
              ? "grid-cols-2 gap-[clamp(9px,1.8dvh,14px)]"
              : "gap-[clamp(8px,1.6dvh,13px)]",
          )}
          data-testid="ryo-phone-answer-controls"
        >
          {question.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onPick(option.id)}
              className={cn(
                CARD,
                "flex items-center justify-center px-3 py-1 text-center [overflow-wrap:anywhere]",
                twoColumns
                  ? "min-h-[clamp(64px,12dvh,92px)] text-[clamp(21px,3.3dvh,27px)] leading-tight"
                  : "min-h-[clamp(54px,9.2dvh,74px)] text-[clamp(19px,3dvh,24px)] leading-tight",
              )}
            >
              <span className="min-w-0">
                <BidiText>{option.label}</BidiText>
              </span>
            </button>
          ))}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/** The player reads the opponent, from the question and what they said. */
export function TrialRyoRead({
  question,
  clock,
  opponentName,
  options,
  line,
  compact,
  onDecide,
}: {
  question: TrialQuestion;
  clock: Clock;
  opponentName: string;
  options: ReactNode;
  /** What the opponent said about their answer. */
  line: ReactNode;
  /** A long question with its options on a short phone: tighter there. */
  compact: boolean;
  onDecide: (read: "steal" | "trust") => void;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-read"
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-1"
      >
        <Asked
          clock={clock}
          className={cn(
            "text-[clamp(20px,3.2dvh,25px)] leading-[1.45]",
            compact && "[@media(max-height:720px)]:leading-[1.35]",
          )}
        >
          {question.prompt}
        </Asked>
        <div className="mt-2">{options}</div>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center">
          <div className="flex flex-col items-center gap-1.5 [@media(max-height:720px)]:flex-row">
            <span className="block h-[clamp(44px,calc(14dvh-40px),104px)] w-[clamp(44px,13dvh,104px)]">
              <TeamMascot slot="2" className="size-full" />
            </span>
            <strong className="text-[clamp(23px,3.9dvh,30px)] font-normal leading-[1.4] [font-family:var(--look-title-font)]">
              جواب <bdi>{opponentName}</bdi> بيطلع صح؟
            </strong>
          </div>
          {line}
          <span className="font-play text-[17px] font-bold leading-7 text-[color:var(--look-on-soft)]">
            قريته صح؟ النقطة لك
          </span>
        </div>
        <div
          className="mt-1 grid grid-cols-2 gap-3"
          data-testid="ryo-phone-decision-controls"
        >
          {(["steal", "trust"] as const).map((read) => (
            <button
              key={read}
              type="button"
              data-decision={read}
              onClick={() => onDecide(read)}
              className={cn(
                CARD,
                "h-[clamp(70px,13dvh,104px)] text-[clamp(32px,5.6dvh,42px)] leading-none",
              )}
            >
              {RYO_DECISION_PRESENTATION[read].title}
            </button>
          ))}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

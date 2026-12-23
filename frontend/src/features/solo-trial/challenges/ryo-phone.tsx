"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { OPTION_LETTERS } from "@/features/live-game-session/match/components/stage/drawn-phone";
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

const PRESS =
  "transition-transform active:translate-x-[2px] active:translate-y-[2px] active:bg-[hsl(var(--brand-gold))] active:shadow-[1px_2px_0_hsl(var(--brand-navy))]";

function Timer(clock: Clock) {
  return (
    <div className="flex shrink-0 justify-center pt-1">
      <RingTimer size="phone" {...clock} />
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
  return (
    <PhoneFrameBody>
      <Timer {...clock} />
      <main
        data-testid="ryo-phone-choose"
        className="box-border flex min-h-0 flex-1 flex-col justify-between gap-[clamp(10px,2.2dvh,18px)] px-[18px] pb-[clamp(14px,3dvh,26px)] pt-[clamp(10px,2.2dvh,18px)]"
      >
        <h1 className="m-auto text-center font-question text-[clamp(20px,3.4dvh,26px)] font-bold leading-[1.5] [text-wrap:balance]">
          <BidiText>{question.prompt}</BidiText>
        </h1>
        <div
          className="flex flex-col gap-[clamp(8px,1.9dvh,15px)]"
          data-testid="ryo-phone-answer-controls"
        >
          {question.options.map((option, index) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onPick(option.id)}
              className={cn(
                "box-border flex min-h-[clamp(54px,9.6dvh,78px)] w-full items-center gap-4 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-lobby-panel px-4 py-1 font-question text-[clamp(20px,3.2dvh,25px)] font-bold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                PRESS,
              )}
            >
              <span
                aria-hidden
                className="size-11 flex-none rounded-xl bg-lobby-card-2 text-center text-[25px] leading-[42px] text-white"
              >
                {OPTION_LETTERS[index] ?? index + 1}
              </span>
              <span
                className={cn(
                  "min-w-0 text-start [overflow-wrap:anywhere]",
                  option.label.length > 18 &&
                    "text-[clamp(16px,2.5dvh,19px)] leading-tight",
                )}
              >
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
      <Timer {...clock} />
      <main
        data-testid="ryo-phone-read"
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-[clamp(10px,2.2dvh,18px)]"
      >
        <h1
          className={cn(
            "m-0 text-center font-question text-[clamp(18px,3dvh,23px)] font-bold leading-[1.55] [text-wrap:balance]",
            compact && "[@media(max-height:720px)]:leading-[1.35]",
          )}
        >
          <BidiText>{question.prompt}</BidiText>
        </h1>
        <div className="mt-2">{options}</div>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 text-center">
          <div className="flex flex-col items-center gap-1.5 [@media(max-height:720px)]:flex-row">
            <span className="block h-[clamp(44px,calc(14dvh-40px),104px)] w-[clamp(44px,13dvh,104px)]">
              <TeamMascot slot="2" className="size-full" />
            </span>
            <strong className="font-play text-[clamp(20px,3.4dvh,26px)] font-bold leading-9">
              جواب <bdi>{opponentName}</bdi> بيطلع صح؟
            </strong>
          </div>
          {line}
          <span className="font-play text-[17px] font-bold leading-7 text-brand-slate">
            توقعتها؟ لك نقطة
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
                "box-border h-[clamp(70px,13dvh,104px)] w-full rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] bg-white font-play text-[clamp(30px,5.2dvh,40px)] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))]",
                PRESS,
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

"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { Input } from "@/components/ui/input";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { authoredText } from "../authored-text";
import { RYO_DECISION_PRESENTATION } from "../match/ryo-decision.presentation";
import { ChallengePhoneCount } from "../match/components/stage/challenge-count-screens";
import { NextArrow, TickIcon } from "../match/components/stage/drawn-phone";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { signedPoint } from "../match/components/stage/teams-stage";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { OPTION_LETTERS } from "../match/components/stage/drawn-phone";
import type { RyoItem } from "./ryo-view-model";

/**
 * The two reads, as the reading team's phone offers them. The wording is the
 * reference's: each says what it wins and what it costs.
 */
export const RYO_PHONE_DECISIONS = [
  {
    decision: "steal",
    label: RYO_DECISION_PRESENTATION.steal.title,
    win: "عرفوا",
    lose: "غلطوا",
  },
  {
    decision: "trust",
    label: RYO_DECISION_PRESENTATION.trust.title,
    win: "غلطوا",
    lose: "عرفوا",
  },
] as const;

/** count-phone: the same count as the screen, under «اقرأ خصمك». */
export function RyoPhoneCount({ startAt }: { startAt: number }) {
  return (
    <ChallengePhoneCount title="اقرأ خصمك" startAt={startAt} testId="ryo-phone-count" />
  );
}

function PhoneTimer({
  seconds,
  fraction,
  urgentFrom,
}: {
  seconds?: number;
  fraction: number;
  urgentFrom?: number;
}) {
  if (seconds === undefined) return null;
  return (
    <div className="flex shrink-0 justify-center pt-1">
      <RingTimer
        size="phone"
        seconds={seconds}
        fraction={fraction}
        {...(urgentFrom !== undefined ? { urgentFrom } : {})}
      />
    </div>
  );
}

/** «الدور على …», for the teammates of whoever holds the turn. */
function TurnLine({ name }: { name: string }) {
  return (
    <p
      data-testid="ryo-phone-turn-line"
      className="m-0 text-center font-play text-[18px] font-bold leading-7 text-brand-slate"
    >
      الدور على <bdi className="text-[hsl(var(--brand-navy))]">{name}</bdi>
    </p>
  );
}

/** Between the tap and the server's answer. */
function SendingLine() {
  return (
    <p
      role="status"
      className="m-0 text-center font-play text-[16px] font-bold leading-6 text-brand-slate"
    >
      جارٍ تثبيت اختيارك…
    </p>
  );
}

/** choose-phone: the answering team's question and its options. */
export function RyoPhoneChoose({
  item,
  seconds,
  fraction,
  canAct,
  holderName,
  sending,
  onPick,
  number,
  setNumber,
  onSendNumber,
  replay,
  urgentFrom,
}: {
  item: RyoItem;
  seconds?: number;
  fraction: number;
  /** This phone holds the turn: the options are buttons. */
  canAct: boolean;
  /** Who holds it, for a teammate's phone. */
  holderName?: string;
  sending: boolean;
  onPick: (optionId: string, label: string) => void;
  number: string;
  setNumber: (value: string) => void;
  onSendNumber: () => void;
  replay?: ReactNode;
  /** The seconds from which the ring turns red, on a shorter clock. */
  urgentFrom?: number;
}) {
  const options = item.options ?? [];
  const numericValid = number.trim().length > 0 && Number.isFinite(Number(number));
  return (
    <PhoneFrameBody>
      <PhoneTimer
        {...(seconds !== undefined ? { seconds } : {})}
        {...(urgentFrom !== undefined ? { urgentFrom } : {})}
        fraction={fraction}
      />
      <main
        data-testid="ryo-phone-choose"
        className="box-border flex min-h-0 flex-1 flex-col justify-between gap-[clamp(10px,2.2dvh,18px)] px-[18px] pb-[clamp(14px,3dvh,26px)] pt-[clamp(10px,2.2dvh,18px)]"
      >
        <h1 className="m-auto font-question text-[clamp(20px,3.4dvh,26px)] font-bold leading-[1.5] [text-wrap:balance] text-center">
          <BidiText>{authoredText(item.prompt)}</BidiText>
        </h1>
        {replay}
        {!canAct && holderName && <TurnLine name={holderName} />}
        {sending && <SendingLine />}
        {item.answerMode === "closest" ? (
          canAct ? (
            <div className="flex flex-col gap-3" data-testid="ryo-phone-answer-controls">
              <Input
                dir="ltr"
                inputMode="decimal"
                enterKeyHint="send"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && numericValid) onSendNumber();
                }}
                placeholder="اكتب تقديرك الرقمي"
                className="h-16 text-center text-h2 font-black"
                data-testid="ryo-phone-number"
              />
              <button
                type="button"
                disabled={!numericValid || sending}
                onClick={onSendNumber}
                data-testid="ryo-phone-number-submit"
                className="box-border h-16 w-full rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[22px] font-bold shadow-[4px_5px_0_hsl(var(--brand-navy))] disabled:opacity-55"
              >
                {sending ? "جارٍ الإرسال…" : "إرسال الإجابة"}
              </button>
            </div>
          ) : null
        ) : (
          <div
            className="flex flex-col gap-[clamp(8px,1.9dvh,15px)]"
            data-testid={canAct ? "ryo-phone-answer-controls" : "ryo-phone-answer-preview"}
          >
            {options.map((option, index) => {
              const label = authoredText(option.label);
              const face = (
                <>
                  <span
                    aria-hidden
                    className="size-11 flex-none rounded-xl bg-lobby-card-2 text-center text-[25px] leading-[42px] text-white"
                  >
                    {OPTION_LETTERS[index] ?? index + 1}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 text-start [overflow-wrap:anywhere]",
                      label.length > 18 && "text-[clamp(16px,2.5dvh,19px)] leading-tight",
                    )}
                  >
                    <BidiText>{label}</BidiText>
                  </span>
                </>
              );
              const shape =
                "box-border flex min-h-[clamp(54px,9.6dvh,78px)] w-full items-center py-1 gap-4 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-lobby-panel px-4 font-question text-[clamp(20px,3.2dvh,25px)] font-bold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]";
              return canAct ? (
                <button
                  key={option.id}
                  type="button"
                  disabled={sending}
                  onClick={() => onPick(option.id, label)}
                  className={cn(
                    shape,
                    "transition-transform active:translate-x-[2px] active:translate-y-[2px] active:bg-[hsl(var(--brand-gold))] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60",
                  )}
                >
                  {face}
                </button>
              ) : (
                <div key={option.id} aria-disabled className={cn(shape, "opacity-60")}>
                  {face}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** read-phone: the reading team's question, the person it reads, and the two reads. */
export function RyoPhoneRead({
  item,
  seconds,
  fraction,
  answeringName,
  answeringSlot,
  canAct,
  holderName,
  sending,
  onDecide,
  replay,
  copy,
  line,
  urgentFrom,
  compact = false,
}: {
  item: RyoItem;
  seconds?: number;
  fraction: number;
  answeringName: string;
  answeringSlot: TeamSlot;
  canAct: boolean;
  holderName?: string;
  sending: boolean;
  onDecide: (decision: "trust" | "steal") => void;
  replay?: ReactNode;
  /** The Match speaks to a team; the solo trial passes its own words. */
  copy?: {
    title: ReactNode;
    decisions: Record<
      "trust" | "steal",
      { label: string; line: ReactNode }
    >;
  };
  /** What the one being read said, under the title. */
  line?: ReactNode;
  urgentFrom?: number;
  /** A long question with its options on a short phone: tighter there. */
  compact?: boolean;
}) {
  return (
    <PhoneFrameBody>
      <PhoneTimer
        {...(seconds !== undefined ? { seconds } : {})}
        {...(urgentFrom !== undefined ? { urgentFrom } : {})}
        fraction={fraction}
      />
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
          <BidiText>{authoredText(item.prompt)}</BidiText>
        </h1>
        {replay && <div className="mt-2">{replay}</div>}
        <div
          data-testid="ryo-phone-read-panel"
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5"
        >
          <div
            className={cn(
              "flex flex-col items-center gap-1.5",
              // What they said needs the room on a short phone.
              line && "[@media(max-height:720px)]:flex-row",
            )}
          >
            <span
              className={cn(
                "block h-[clamp(48px,14dvh,112px)] w-[clamp(44px,13dvh,104px)]",
                line && "h-[clamp(44px,calc(14dvh-40px),104px)]",
              )}
            >
              <TeamMascot slot={answeringSlot} className="size-full" />
            </span>
            <strong className="text-center font-play text-[clamp(20px,3.4dvh,26px)] font-bold leading-9">
              {copy?.title ?? (
                <>
                  <bdi>{answeringName}</bdi> بيعرفها؟
                </>
              )}
            </strong>
          </div>
          {line}
        </div>
        {!canAct && holderName && (
          <div className="mb-3">
            <TurnLine name={holderName} />
          </div>
        )}
        {sending && (
          <div className="mb-3">
            <SendingLine />
          </div>
        )}
        <div
          className="flex flex-col gap-[clamp(10px,2.2dvh,18px)]"
          data-testid={canAct ? "ryo-phone-decision-controls" : "ryo-phone-decision-preview"}
        >
          {RYO_PHONE_DECISIONS.map(({ decision, label, win, lose }) => {
            const face = (
              <>
                <strong className="block text-[clamp(22px,3.6dvh,28px)] leading-10">
                  {copy?.decisions[decision].label ?? label}
                </strong>
                {copy?.decisions[decision].line ?? (
                  <>
                    {win} <bdi dir="ltr">+1</bdi> لكم، {lose}{" "}
                    <bdi dir="ltr">−1</bdi>
                  </>
                )}
              </>
            );
            const shape = cn(
              "box-border w-full min-h-[clamp(78px,13dvh,104px)] rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] bg-lobby-panel px-[18px] py-[clamp(6px,1.5dvh,12px)] text-center font-play text-[17px] font-medium leading-[26px] text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))]",
              compact &&
                "[@media(max-height:720px)]:min-h-0 [@media(max-height:720px)]:py-0.5 [@media(max-height:720px)]:leading-[22px] [@media(max-height:720px)]:[&>strong]:leading-8",
            );
            return canAct ? (
              <button
                key={decision}
                type="button"
                data-decision={decision}
                disabled={sending}
                onClick={() => onDecide(decision)}
                className={cn(
                  shape,
                  "transition-transform active:translate-x-[2px] active:translate-y-[2px] active:bg-[hsl(var(--brand-gold))] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60",
                )}
              >
                {face}
              </button>
            ) : (
              <div key={decision} aria-disabled className={cn(shape, "opacity-60")}>
                {face}
              </div>
            );
          })}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/** locked-phone: the team's choice is in; eyes on the screen. */
export function RyoPhoneLocked({
  pick,
  otherTeam,
}: {
  /** This phone's own choice when it made it; otherwise the team's line. */
  pick: string;
  /** The other team, while it is still choosing. */
  otherTeam?: { name: string; slot: TeamSlot; verb: string };
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="ryo-phone-locked"
        className="box-border flex flex-1 flex-col items-center justify-between px-[18px] pb-[clamp(16px,3.6dvh,30px)] pt-5 text-center"
      >
        <div className="box-border flex w-full items-center justify-center gap-3 rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] py-3.5">
          <span className="flex size-[38px] flex-none items-center justify-center rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-mint">
            <TickIcon size={24} />
          </span>
          <strong
            data-testid="ryo-phone-locked-pick"
            className="min-w-0 break-words text-[24px] font-bold leading-9"
          >
            <BidiText>{pick}</BidiText>
          </strong>
        </div>
        <div className="flex flex-col items-center gap-[18px]">
          <svg
            width="172"
            height="124"
            viewBox="0 0 172 124"
            fill="none"
            stroke="hsl(var(--brand-navy))"
            strokeWidth="5"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden
            className="h-[clamp(70px,16dvh,124px)] w-auto"
          >
            <rect x="8" y="8" width="156" height="90" rx="14" fill="white" />
            <path d="M60 118h52M86 98v20" />
            <path
              d="M46 53c12-20 26-28 40-28s28 8 40 28c-12 20-26 28-40 28S58 73 46 53z"
              fill="hsl(var(--lobby-panel))"
            />
            <circle cx="86" cy="50" r="14" fill="hsl(var(--brand-purple))" />
            <circle cx="86" cy="46" r="5" fill="hsl(var(--brand-navy))" />
          </svg>
          <h1 className="m-0 font-play text-[clamp(26px,5dvh,34px)] font-bold leading-[1.4]">
            عيونكم على الشاشة
          </h1>
        </div>
        {otherTeam ? (
          <span className="flex items-center gap-[9px] font-play text-[18px] font-medium leading-7 text-brand-slate">
            <span
              aria-hidden
              className={cn(
                "box-border size-3.5 flex-none rounded-full border-2 border-[hsl(var(--brand-navy))]",
                otherTeam.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
              )}
            />
            <span>
              <bdi>{otherTeam.name}</bdi> {otherTeam.verb}
            </span>
          </span>
        ) : (
          <span />
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** after-right-phone / after-wrong-phone: how the question went for this team. */
export function RyoPhoneAfter({
  slot,
  delta,
  title,
  line,
  verdict,
  nav,
}: {
  slot: TeamSlot;
  delta: number;
  title: string;
  line: string;
  /**
   * «عجبني السؤال» / «فيه غلط؟», as the shell offers them; or the question
   * about keeping a voice take. Above the way on, never instead of it.
   */
  verdict?: ReactNode;
  nav:
    | { kind: "button"; label: string; onClick: () => void; busy: boolean }
    | { kind: "line"; text: string; slot: TeamSlot; avatarKey?: string }
    | { kind: "none" };
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-after"
        data-delta={delta}
        className="box-border flex flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-3.5 text-center"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
          <span className="block h-[clamp(60px,16dvh,130px)] w-[clamp(56px,15dvh,120px)]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <strong
            data-testid="ryo-phone-after-points"
            className={cn(
              "-rotate-2 rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] px-[22px] text-[clamp(32px,6dvh,44px)] font-bold leading-[1.4] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
              delta > 0 ? "bg-brand-mint" : delta < 0 ? "bg-brand-coral" : "bg-white",
            )}
          >
            <bdi dir="ltr">{signedPoint(delta)}</bdi>
          </strong>
          <h1 className="m-0 mt-[clamp(6px,2dvh,18px)] break-words font-play text-[clamp(22px,3.8dvh,28px)] font-bold leading-[1.5]">
            <BidiText>{title}</BidiText>
          </h1>
          {line && (
            <p className="m-0 break-words text-[18px] leading-7 text-brand-slate">
              <BidiText>{line}</BidiText>
            </p>
          )}
        </div>
        {verdict && <div className="mb-[clamp(8px,2dvh,18px)]">{verdict}</div>}
        {nav.kind === "button" ? (
          <button
            type="button"
            data-testid="ryo-phone-next"
            disabled={nav.busy}
            onClick={nav.onClick}
            className="box-border flex h-[clamp(58px,9.5dvh,72px)] w-full items-center justify-center gap-3.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[25px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60"
          >
            {nav.label}
            <NextArrow size={26} />
          </button>
        ) : nav.kind === "line" ? (
          <span
            data-testid="ryo-phone-navigator"
            className="flex min-h-[clamp(58px,9.5dvh,72px)] items-center justify-center gap-2.5 text-[18px] font-medium text-brand-slate"
          >
            {nav.avatarKey ? (
              <PlayerAvatar avatarKey={nav.avatarKey} slot={nav.slot} size={36} />
            ) : (
              <span
                aria-hidden
                className={cn(
                  "box-border size-3.5 flex-none rounded-full border-2 border-[hsl(var(--brand-navy))]",
                  nav.slot === "1" ? "bg-team-1-base" : "bg-team-2-base",
                )}
              />
            )}
            <bdi>{nav.text}</bdi>
          </span>
        ) : null}
      </main>
    </PhoneFrameBody>
  );
}

/** A plain wait, in the phone's own type. */
export function RyoPhoneWaiting({
  children,
  testId,
}: {
  children: ReactNode;
  testId: string;
}) {
  return (
    <PhoneFrameBody>
      <p
        data-testid={testId}
        className="m-0 flex flex-1 items-center justify-center px-6 text-center font-play text-[20px] font-bold leading-8 text-brand-slate"
      >
        {children}
      </p>
    </PhoneFrameBody>
  );
}

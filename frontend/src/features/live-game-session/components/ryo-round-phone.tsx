"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { authoredText } from "../authored-text";
import {
  RYO_DECISION_PRESENTATION,
  type RyoDecision,
} from "../match/ryo-decision.presentation";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "../match/components/stage/stage.module.css";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { personPhrase } from "../match/person-phrases";
import { RYO_SECRETS, type RyoSecret } from "./ryo-round-copy";
import type { RyoItem } from "./ryo-view-model";

const PRESS =
  "transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))]";
const CARD =
  "box-border w-full rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] font-play font-bold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]";
const GOLD = "bg-[hsl(var(--brand-gold))]";
/** Two columns while every option fits half a narrow phone on one line. */
const SHORT_OPTION = 11;

/** «الدور على …», for the teammates of whoever plays this side. */
function TurnLine({ name }: { name: string }) {
  return (
    <p
      data-testid="ryo-phone-turn-line"
      className="m-0 shrink-0 text-center text-[17px] font-bold leading-7 text-brand-slate"
    >
      <bdi>{personPhrase("turn", name)}</bdi>
    </p>
  );
}

function Mascot({ slot, large = false }: { slot: TeamSlot; large?: boolean }) {
  return (
    <span
      className={cn(
        "block",
        large
          ? "h-[clamp(84px,20dvh,150px)] w-[clamp(78px,18.5dvh,139px)]"
          : "h-[clamp(64px,14dvh,112px)] w-[clamp(59px,13dvh,104px)]",
      )}
    >
      <TeamMascot slot={slot} className="size-full" />
    </span>
  );
}

/** A page with one thing in its middle. */
function CenteredPage({
  testId,
  children,
}: {
  testId: string;
  children: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid={testId}
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(8px,2dvh,16px)] px-6 pb-6 text-center"
      >
        {children}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The answerer: the question, its options, and under them the secret. The
 * secret's press is also the send, and it opens only once an option is picked.
 */
export function RyoAnswerPhone({
  item,
  seconds,
  fraction,
  canAct,
  holderName,
  picked,
  sending,
  onPick,
  onSend,
  replay,
}: {
  item: RyoItem;
  seconds?: number;
  fraction: number;
  /** This phone plays: a teammate sees the same page with nothing to press. */
  canAct: boolean;
  holderName?: string;
  picked: string | undefined;
  sending: boolean;
  onPick: (optionId: string) => void;
  onSend: (secret: RyoSecret) => void;
  replay?: ReactNode;
}) {
  const options = item.options ?? [];
  const labels = options.map((option) => authoredText(option.label));
  const columns = labels.every((label) => label.length <= SHORT_OPTION) ? 2 : 1;
  const prompt = authoredText(item.prompt);
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-choose"
        data-columns={columns}
        className="box-border flex min-h-0 flex-1 flex-col justify-between gap-[clamp(8px,1.8dvh,18px)] px-[18px] pb-[clamp(10px,2.2dvh,22px)] pt-1"
      >
        <div className="flex min-h-0 flex-1 items-center gap-3">
          <h1
            className={cn(
              "m-0 min-w-0 flex-1 text-center font-question font-bold [text-wrap:balance]",
              prompt.length > 80
                ? "text-[clamp(16px,2.6dvh,21px)] leading-[1.4]"
                : "text-[clamp(19px,3.2dvh,25px)] leading-[1.5]",
            )}
          >
            <BidiText>{prompt}</BidiText>
          </h1>
          {seconds !== undefined && (
            <RingTimer size="phone-sm" seconds={seconds} fraction={fraction} />
          )}
        </div>
        {replay}
        <div
          data-testid={
            canAct ? "ryo-phone-answer-controls" : "ryo-phone-answer-preview"
          }
          className={cn(
            "grid shrink-0",
            columns === 2
              ? "grid-cols-2 gap-[clamp(9px,1.8dvh,14px)]"
              : "gap-[clamp(7px,1.4dvh,12px)]",
          )}
        >
          {options.map((option, index) => {
            const label = labels[index]!;
            const chosen = canAct && picked === option.id;
            const shape = cn(
              CARD,
              "flex items-center justify-center px-3 py-1 text-center font-question",
              columns === 2
                ? "min-h-[clamp(56px,11dvh,84px)] text-[clamp(20px,3.2dvh,26px)] leading-tight"
                : "min-h-[clamp(44px,8dvh,64px)] text-[clamp(17px,2.7dvh,21px)] leading-tight",
              chosen ? GOLD : "bg-white",
            );
            const face = (
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <BidiText>{label}</BidiText>
              </span>
            );
            return canAct ? (
              <button
                key={option.id}
                type="button"
                aria-pressed={chosen}
                disabled={sending}
                onClick={() => onPick(option.id)}
                className={cn(shape, PRESS, "disabled:opacity-60")}
              >
                {face}
              </button>
            ) : (
              <div
                key={option.id}
                aria-disabled
                className={cn(shape, "opacity-60")}
              >
                {face}
              </div>
            );
          })}
        </div>
        {canAct ? (
          <div className="shrink-0 text-center">
            <p
              role="status"
              data-testid="ryo-phone-secret-hint"
              className={cn(
                "m-0 mb-[clamp(5px,1.2dvh,10px)] text-[17px] leading-7",
                !picked && "text-brand-slate",
              )}
            >
              {sending
                ? "جارٍ تثبيت اختيارك…"
                : picked
                  ? "بيني وبينك، تعرفها؟"
                  : "اختار جوابك أول"}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {RYO_SECRETS.map(({ secret, label }) => (
                <button
                  key={secret}
                  type="button"
                  data-secret={secret}
                  disabled={!picked || sending}
                  onClick={() => onSend(secret)}
                  className={cn(
                    CARD,
                    PRESS,
                    "bg-white py-[clamp(4px,1.2dvh,12px)] text-[clamp(20px,3.3dvh,25px)] leading-[1.35] active:bg-[hsl(var(--brand-gold))] disabled:opacity-40",
                  )}
                >
                  {label}
                  <span className="block text-[14px] leading-5">أرسل</span>
                </button>
              ))}
            </div>
            <p className="m-0 mt-[clamp(6px,1.4dvh,12px)] text-[14px] leading-5 text-brand-slate">
              سرك ما ينكشف إلا في النهاية
            </p>
          </div>
        ) : (
          holderName && <TurnLine name={holderName} />
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** The answerer once the answer is in: a face to keep, and what to hide. */
export function RyoActPhone({
  slot,
  readerName,
  secret,
  mine,
}: {
  slot: TeamSlot;
  readerName: string;
  /** Only on the phone that sent it. */
  secret: RyoSecret | undefined;
  mine: boolean;
}) {
  const line = RYO_SECRETS.find((entry) => entry.secret === secret)?.act;
  return (
    <CenteredPage testId="ryo-phone-act">
      <Mascot slot={slot} large />
      <h1 className="m-0 text-[clamp(26px,4.6dvh,32px)] font-bold leading-[1.45] [overflow-wrap:anywhere]">
        {mine ? (
          <>
            مثّل على <bdi>{readerName}</bdi>!
          </>
        ) : (
          "عيونكم على الشاشة"
        )}
      </h1>
      {mine && line && (
        <p
          data-testid="ryo-phone-act-line"
          className="m-0 text-[18px] leading-[1.6] text-brand-slate"
        >
          {line}
        </p>
      )}
    </CenteredPage>
  );
}

/** The reader: the opponent's face, one question about them, «إيه» or «لا». */
export function RyoReadPhone({
  answererName,
  answererSlot,
  seconds,
  fraction,
  canAct,
  holderName,
  picked,
  onChoose,
  replay,
}: {
  answererName: string;
  answererSlot: TeamSlot;
  seconds?: number;
  fraction: number;
  canAct: boolean;
  holderName?: string;
  picked: RyoDecision | undefined;
  onChoose: (read: RyoDecision) => void;
  replay?: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      {seconds !== undefined && (
        <div className="flex shrink-0 justify-center pt-1">
          <RingTimer size="phone-sm" seconds={seconds} fraction={fraction} />
        </div>
      )}
      <main
        data-testid="ryo-phone-read"
        className="box-border flex min-h-0 flex-1 flex-col justify-center gap-[clamp(12px,3dvh,28px)] px-[22px] pb-[clamp(14px,3dvh,26px)] pt-2 text-center"
      >
        <div className="flex min-h-0 flex-col items-center">
          <Mascot slot={answererSlot} />
          <h1 className="m-0 mt-1 text-[clamp(23px,4dvh,30px)] font-bold leading-[1.5] [overflow-wrap:anywhere]">
            جواب <bdi>{answererName}</bdi> <br />
            بيطلع صح؟
          </h1>
          <p
            data-testid="ryo-phone-read-line"
            className="m-0 text-[17px] leading-7 text-brand-slate"
          >
            {canAct && picked
              ? "تقدر تغيّر لين ينتهي الوقت"
              : "توقعتها؟ لك نقطة"}
          </p>
        </div>
        {replay}
        <div
          data-testid={
            canAct
              ? "ryo-phone-decision-controls"
              : "ryo-phone-decision-preview"
          }
          className="flex shrink-0 flex-col gap-[clamp(12px,2.6dvh,18px)]"
        >
          {(["steal", "trust"] as const).map((read) => {
            const chosen = canAct && picked === read;
            const shape = cn(
              CARD,
              "h-[clamp(70px,14dvh,104px)] text-[clamp(32px,5.6dvh,42px)] leading-none",
              chosen ? GOLD : "bg-white",
            );
            const label = RYO_DECISION_PRESENTATION[read].title;
            return canAct ? (
              <button
                key={read}
                type="button"
                data-decision={read}
                aria-pressed={chosen}
                onClick={() => onChoose(read)}
                className={cn(shape, PRESS)}
              >
                {label}
              </button>
            ) : (
              <div
                key={read}
                aria-disabled
                className={cn(
                  shape,
                  "flex items-center justify-center opacity-60",
                )}
              >
                {label}
              </div>
            );
          })}
        </div>
        {!canAct && holderName && <TurnLine name={holderName} />}
      </main>
    </PhoneFrameBody>
  );
}

/** The confrontation on the reader's phone: stand by it, or turn it over. */
export function RyoConfrontPhone({
  answererName,
  answererSlot,
  read,
  seconds,
  fraction,
  canAct,
  holderName,
  busy,
  onLock,
  onChange,
}: {
  answererName: string;
  answererSlot: TeamSlot;
  /** The word as the server has it now. */
  read: RyoDecision;
  seconds: number;
  fraction: number;
  canAct: boolean;
  holderName?: string;
  busy: boolean;
  onLock: () => void;
  onChange: () => void;
}) {
  return (
    <PhoneFrameBody>
      <div className="flex shrink-0 justify-center pt-1">
        <RingTimer
          size="phone-sm"
          seconds={seconds}
          fraction={fraction}
          urgentFrom={3}
        />
      </div>
      <main
        data-testid="ryo-phone-confront"
        className="box-border flex min-h-0 flex-1 flex-col justify-center gap-[clamp(12px,3dvh,28px)] px-[22px] pb-[clamp(14px,3dvh,26px)] pt-2 text-center"
      >
        <div className="flex flex-col items-center">
          <Mascot slot={answererSlot} />
          <p className="m-0 mt-1 text-[19px] leading-[1.6] text-brand-slate [overflow-wrap:anywhere]">
            جواب <bdi>{answererName}</bdi>؟ قلت
          </p>
          <h1
            key={read}
            data-testid="ryo-phone-confront-read"
            className={cn(
              "m-0 text-[clamp(24px,4.2dvh,30px)] font-bold leading-[1.6]",
              styles.pop,
            )}
          >
            {RYO_DECISION_PRESENTATION[read].revealLabel}
          </h1>
        </div>
        {canAct ? (
          <div
            data-testid="ryo-phone-confront-controls"
            className="flex shrink-0 flex-col gap-[clamp(12px,2.6dvh,18px)]"
          >
            <button
              type="button"
              disabled={busy}
              onClick={onLock}
              data-testid="ryo-phone-lock"
              className={cn(
                CARD,
                PRESS,
                GOLD,
                "min-h-[clamp(76px,14.5dvh,106px)] text-[clamp(29px,5dvh,36px)] leading-[1.3] disabled:opacity-60",
              )}
            >
              ثابت
              <span className="block text-[15px] leading-[22px]">
                اكشفها الحين
              </span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onChange}
              data-testid="ryo-phone-change"
              className={cn(
                CARD,
                PRESS,
                "min-h-[clamp(60px,11.5dvh,86px)] bg-white text-[clamp(21px,3.6dvh,26px)] disabled:opacity-60",
              )}
            >
              غيّرت رأيي
            </button>
          </div>
        ) : (
          holderName && <TurnLine name={holderName} />
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** While the screen tells the story, the phones do not spoil it. */
export function RyoRevealWaitPhone({ slot }: { slot: TeamSlot }) {
  return (
    <CenteredPage testId="ryo-phone-reveal-wait">
      <Mascot slot={slot} large />
      <h1 className="m-0 text-[clamp(26px,4.6dvh,32px)] font-bold leading-[1.45]">
        لحظة الكشف...
      </h1>
    </CenteredPage>
  );
}

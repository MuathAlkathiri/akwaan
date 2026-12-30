"use client";

import { useContext, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { authoredText } from "../authored-text";
import {
  RYO_DECISION_PRESENTATION,
  type RyoDecision,
} from "../match/ryo-decision.presentation";
import { ChallengeTeamSlotContext } from "../match/components/stage/stage-context";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { RingTimer } from "../match/components/stage/ring-timer";
import styles from "../match/components/stage/stage.module.css";
import sideways from "../match/components/phone-sideways.module.css";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { personPhrase } from "../match/person-phrases";
import {
  RYO_ALONE_READ_LINE,
  RYO_SECRETS,
  type RyoSecret,
} from "./ryo-round-copy";
import type { RyoItem } from "./ryo-view-model";

const PRESS =
  "transition-[transform,background-color] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100";
const CARD =
  "box-border w-full rounded-[20px] font-normal [font-family:var(--look-title-font)]";
const QUIET = "bg-white text-[color:var(--look-ink)]";
const GOLD = "bg-[var(--look-gold)] text-[color:var(--look-ink)]";
/** What this phone picked, in its own team's colour. */
const PICKED: Record<TeamSlot, string> = {
  "1": "bg-team-1-fill text-team-1-fill-foreground",
  "2": "bg-team-2-fill text-team-2-fill-foreground",
};
function usePickedLook(): string {
  const slot = useContext(ChallengeTeamSlotContext);
  return slot ? PICKED[slot] : GOLD;
}
/** Two columns while every option fits half a narrow phone on one line. */
const SHORT_OPTION = 11;

/** «الدور على …», for the teammates of whoever plays this side. */
function TurnLine({ name }: { name: string }) {
  return (
    <p
      data-testid="ryo-phone-turn-line"
      className="m-0 shrink-0 text-center text-[17px] font-bold leading-7 text-[color:var(--look-on-soft)]"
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
  picture,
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
  /** The question's picture, when there is no TV to show it. */
  picture?: ReactNode;
}) {
  const pickedLook = usePickedLook();
  const options = item.options ?? [];
  const labels = options.map((option) => authoredText(option.label));
  const columns = labels.every((label) => label.length <= SHORT_OPTION) ? 2 : 1;
  const prompt = authoredText(item.prompt);
  return (
    <PhoneFrameBody>
      <main
        data-testid="ryo-phone-choose"
        data-columns={columns}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col justify-between gap-[clamp(8px,1.8dvh,18px)] px-[18px] pb-[clamp(10px,2.2dvh,22px)] pt-1",
          sideways.page,
        )}
      >
        <div className="flex min-h-0 flex-1 items-center gap-3">
          <h1
            className={cn(
              "m-0 min-w-0 flex-1 text-center font-normal [font-family:var(--look-title-font)] [text-wrap:balance]",
              prompt.length > 80
                ? "text-[clamp(18px,2.9dvh,24px)] leading-[1.4]"
                : "text-[clamp(22px,3.8dvh,30px)] leading-[1.45]",
            )}
          >
            <BidiText>{prompt}</BidiText>
          </h1>
          {seconds !== undefined && (
            <RingTimer size="phone-sm" seconds={seconds} fraction={fraction} />
          )}
        </div>
        {picture}
        {replay}
        <div
          data-testid={
            canAct ? "ryo-phone-answer-controls" : "ryo-phone-answer-preview"
          }
          className={cn(
            "grid shrink-0",
            sideways.press,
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
              "flex items-center justify-center px-3 py-1 text-center",
              columns === 2
                ? "min-h-[clamp(56px,11dvh,84px)] text-[clamp(20px,3.2dvh,26px)] leading-tight"
                : "min-h-[clamp(44px,8dvh,64px)] text-[clamp(17px,2.7dvh,21px)] leading-tight",
              chosen ? pickedLook : QUIET,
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
                !picked && "text-[color:var(--look-on-soft)]",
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
                    QUIET,
                    "py-[clamp(4px,1.2dvh,12px)] text-[clamp(22px,3.6dvh,28px)] leading-[1.35] active:bg-[var(--look-gold)] disabled:opacity-40",
                  )}
                >
                  {label}
                  <span className="block font-play text-[14px] font-bold leading-5">
                    أرسل
                  </span>
                </button>
              ))}
            </div>
            <p className="m-0 mt-[clamp(6px,1.4dvh,12px)] text-[14px] leading-5 text-[color:var(--look-on-soft)]">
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
      <h1 className="m-0 text-[clamp(28px,5dvh,36px)] font-normal leading-[1.45] [font-family:var(--look-title-font)] [overflow-wrap:anywhere]">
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
          className="m-0 text-[18px] leading-[1.6] text-[color:var(--look-on-soft)]"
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
  question,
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
  /** The question the other player is answering, when there is no TV. */
  question?: { item: RyoItem; picture?: ReactNode };
}) {
  const pickedLook = usePickedLook();
  return (
    <PhoneFrameBody className={sideways.frame}>
      {seconds !== undefined && (
        <div className="flex shrink-0 justify-center pt-1">
          <RingTimer size="phone-sm" seconds={seconds} fraction={fraction} />
        </div>
      )}
      <main
        data-testid="ryo-phone-read"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col justify-center gap-[clamp(12px,3dvh,28px)] px-[22px] pb-[clamp(14px,3dvh,26px)] pt-2 text-center",
          sideways.page,
        )}
      >
        {question && (
          <div
            data-testid="ryo-phone-read-question"
            className="flex min-h-0 w-full flex-col items-center gap-[clamp(5px,1.2dvh,10px)]"
          >
            {question.picture}
            <p className="m-0 flex-none font-question text-[clamp(18px,3dvh,23px)] font-bold leading-[1.4] [overflow-wrap:anywhere] [text-wrap:balance]">
              <BidiText>{authoredText(question.item.prompt)}</BidiText>
            </p>
            <ul className="m-0 flex flex-none list-none flex-wrap justify-center gap-1.5 p-0">
              {(question.item.options ?? []).map((option) => (
                <li
                  key={option.id}
                  className="rounded-full bg-[var(--look-lavender-soft)] px-3.5 py-0.5 text-[16px] font-bold leading-[26px] [overflow-wrap:anywhere]"
                >
                  <BidiText>{authoredText(option.label)}</BidiText>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div
          className={cn(
            "flex min-h-0 flex-col items-center",
            question && "flex-none",
          )}
        >
          {!question && <Mascot slot={answererSlot} />}
          <h1 className="m-0 mt-1 text-[clamp(25px,4.4dvh,34px)] font-normal leading-[1.45] [font-family:var(--look-title-font)] [overflow-wrap:anywhere]">
            جواب <bdi>{answererName}</bdi> {!question && <br />}
            بيطلع صح؟
          </h1>
          <p
            data-testid="ryo-phone-read-line"
            className="m-0 text-[17px] leading-7 text-[color:var(--look-on-soft)]"
          >
            {canAct && picked
              ? "تقدر تغيّر لين ينتهي الوقت"
              : question
                ? RYO_ALONE_READ_LINE
                : "قريتوهم صح؟ النقطة لكم"}
          </p>
        </div>
        {replay}
        <div
          data-testid={
            canAct
              ? "ryo-phone-decision-controls"
              : "ryo-phone-decision-preview"
          }
          className={cn(
            "flex shrink-0 flex-col gap-[clamp(12px,2.6dvh,18px)]",
            sideways.press,
          )}
        >
          {(["steal", "trust"] as const).map((read) => {
            const chosen = canAct && picked === read;
            const shape = cn(
              CARD,
              question
                ? "h-[clamp(54px,10dvh,84px)] text-[clamp(28px,4.8dvh,38px)] leading-none"
                : "h-[clamp(70px,14dvh,104px)] text-[clamp(32px,5.6dvh,42px)] leading-none",
              chosen ? pickedLook : QUIET,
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
    <PhoneFrameBody className={sideways.frame}>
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
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col justify-center gap-[clamp(12px,3dvh,28px)] px-[22px] pb-[clamp(14px,3dvh,26px)] pt-2 text-center",
          sideways.page,
        )}
      >
        <div className="flex flex-col items-center">
          <Mascot slot={answererSlot} />
          <p className="m-0 mt-1 text-[19px] leading-[1.6] text-[color:var(--look-on-soft)] [overflow-wrap:anywhere]">
            جواب <bdi>{answererName}</bdi>؟ قلت
          </p>
          <h1
            key={read}
            data-testid="ryo-phone-confront-read"
            className={cn(
              "m-0 text-[clamp(26px,4.6dvh,34px)] font-normal leading-[1.5] [font-family:var(--look-title-font)]",
              styles.pop,
            )}
          >
            {RYO_DECISION_PRESENTATION[read].revealLabel}
          </h1>
        </div>
        {canAct ? (
          <div
            data-testid="ryo-phone-confront-controls"
            className={cn(
              "flex shrink-0 flex-col gap-[clamp(12px,2.6dvh,18px)]",
              sideways.press,
            )}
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
              <span className="block font-play text-[15px] font-bold leading-[22px]">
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
                QUIET,
                "min-h-[clamp(60px,11.5dvh,86px)] text-[clamp(21px,3.6dvh,26px)] disabled:opacity-60",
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
      <h1 className="m-0 text-[clamp(28px,5dvh,36px)] font-normal leading-[1.45] [font-family:var(--look-title-font)]">
        لحظة الكشف...
      </h1>
    </CenteredPage>
  );
}

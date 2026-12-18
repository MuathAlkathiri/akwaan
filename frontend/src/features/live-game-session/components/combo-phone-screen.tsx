"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  ANSWER_AUTOCOMPLETE_MIN_CHARS,
  type AnswerChoice,
  matchAnswerChoices,
  normalizeForMatch,
} from "@/features/answer-autocomplete/match-answer-choices";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerLine } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import styles from "../match/components/stage/stage.module.css";
import { PHONE_GOLD_BUTTON } from "./bomb-phone-screen";
import { comboPointsLabel, type ComboPerson } from "./combo-tv-screen";

export interface ComboPhoneTimer {
  seconds: number;
  fraction: number;
}

/** Who has the turn, said under a teammate's still screen. */
export interface ComboTurnLine {
  text: string;
  person?: ComboPerson;
  slot: TeamSlot;
}

const FIELD =
  "box-border w-full rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-5 font-play text-[21px] font-medium text-[hsl(var(--brand-navy))] placeholder:text-brand-slate focus-visible:outline-none focus-visible:border-[3px] focus-visible:shadow-[0_0_0_4px_hsl(var(--brand-gold))] disabled:opacity-60";

function TurnLine({ line }: { line: ComboTurnLine }) {
  return (
    <p
      data-testid="combo-phone-turn-line"
      className="m-0 flex min-h-[clamp(48px,9.2dvh,72px)] flex-none items-center justify-center text-center font-play text-[18px] font-medium text-brand-slate"
    >
      {line.person ? (
        <PlayerLine avatarKey={line.person.avatarKey} slot={line.slot}>
          <bdi>{line.text}</bdi>
        </PlayerLine>
      ) : (
        <bdi>{line.text}</bdi>
      )}
    </p>
  );
}

function Balance({ points }: { points: number }) {
  return (
    <div
      data-testid="combo-phone-balance"
      className="flex flex-none items-center justify-between rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-[18px] py-[min(1dvh,8px)]"
    >
      <span className="font-play text-[19px] font-bold">رصيدكم على المحك</span>
      <strong className="akwaan-numeral font-play text-[32px] font-bold leading-[44px]">
        {points}
      </strong>
    </div>
  );
}

/**
 * A name picked from the question's pool, drawn the phone's way: the field
 * (gold ring while typing), the suggestions under it (the highlighted one in
 * lavender), and once picked, the name in a lavender pill with «غيّر». The
 * ranking is the shared one (`matchAnswerChoices`): names that start with the
 * letters first, then the rest.
 */
export function ComboAnswerPicker({
  choices,
  selected,
  onSelect,
  onTypingChange,
  disabled = false,
}: {
  choices: readonly AnswerChoice[];
  selected: AnswerChoice | undefined;
  onSelect: (choice: AnswerChoice | undefined) => void;
  /** Whether suggestions are open, so the screen can make room for them. */
  onTypingChange?: (typing: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(0);
  const matches = useMemo(
    () => matchAnswerChoices(typed, choices),
    [typed, choices],
  );
  const tooShort =
    Array.from(normalizeForMatch(typed)).length < ANSWER_AUTOCOMPLETE_MIN_CHARS;
  const open = !selected && !disabled && matches.length > 0;

  const type = (value: string) => {
    setTyped(value);
    setActive(0);
    onTypingChange?.(value.trim().length > 0);
  };
  const choose = (choice: AnswerChoice) => {
    onSelect(choice);
    setTyped("");
    setActive(0);
    onTypingChange?.(false);
  };

  if (selected) {
    return (
      <div
        className="flex flex-none gap-3"
        data-testid="answer-autocomplete-chosen"
      >
        <strong
          aria-live="polite"
          className="box-border flex h-[clamp(48px,8.7dvh,68px)] min-w-0 flex-1 items-center rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-lavender px-5 font-play text-[27px] font-bold"
        >
          <bdi className="truncate">{selected.label}</bdi>
        </strong>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(undefined)}
          data-testid="answer-autocomplete-change"
          className="h-[clamp(48px,8.7dvh,68px)] flex-none rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[22px] font-play text-[19px] font-bold text-[hsl(var(--brand-navy))] disabled:opacity-60"
        >
          غيّر
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-none flex-col">
      <input
        type="text"
        role="combobox"
        aria-label="إجابتك"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        {...(open ? { "aria-activedescendant": `${id}-option-${active}` } : {})}
        autoComplete="off"
        value={typed}
        disabled={disabled}
        placeholder="اكتب أول حرفين واختر"
        data-testid="combo-answer-input"
        onChange={(event) => type(event.target.value)}
        onKeyDown={(event) => {
          if (!open) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => (index + 1) % matches.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => (index - 1 + matches.length) % matches.length);
          } else if (event.key === "Enter") {
            event.preventDefault();
            const choice = matches[active];
            if (choice) choose(choice);
          } else if (event.key === "Escape") {
            event.preventDefault();
            type("");
          }
        }}
        className={cn(
          FIELD,
          "h-[clamp(48px,8.7dvh,68px)]",
          open && "border-[3px] font-bold shadow-[0_0_0_4px_hsl(var(--brand-gold))]",
        )}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="اقتراحات"
        hidden={!open}
        className="m-0 mt-[min(1.8dvh,14px)] flex list-none flex-col gap-[min(1dvh,8px)] p-0"
        data-testid="answer-autocomplete-list"
      >
        {matches.map((choice, index) => (
          <li
            key={choice.key}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={index === active}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(choice)}
            className={cn(
              "box-border flex h-[min(6.7dvh,52px)] min-h-[40px] cursor-pointer items-center rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] px-5 font-play text-[22px] font-bold",
              index === active ? "bg-brand-lavender" : "bg-white",
            )}
            data-testid="answer-autocomplete-option"
          >
            <bdi className="truncate">{choice.label}</bdi>
          </li>
        ))}
      </ul>
      {!open && !tooShort && !disabled && (
        <p
          role="status"
          className="m-0 mt-2 text-center font-play text-[16px] font-medium text-brand-slate"
          data-testid="answer-autocomplete-empty"
        >
          ما لقينا اسم يطابق، جرّب كتابة ثانية
        </p>
      )}
    </div>
  );
}

/**
 * The phone holding the question: the ring, what the run has at stake, the
 * question (its picture too), the answer and «أرسلوا الجواب». While names are
 * being suggested the question moves up beside the ring to make room. A
 * teammate sees the same screen, still, with who answers under it.
 */
export function ComboPhoneAnswer({
  timer,
  stake,
  prompt,
  picture,
  forced,
  picker,
  textAnswer,
  ready,
  sending,
  onSubmit,
  typing,
  watch,
}: {
  timer?: ComboPhoneTimer;
  stake: number;
  prompt: string;
  picture?: { src: string; alt: string };
  forced: boolean;
  /** A question answered by picking a name. */
  picker?: ReactNode;
  /** A free-text question. */
  textAnswer?: { value: string; onChange: (value: string) => void };
  ready: boolean;
  sending: boolean;
  onSubmit: () => void;
  /** Suggestions are open. */
  typing: boolean;
  /** A teammate's still copy: no field, no button. */
  watch?: ComboTurnLine;
}) {
  const compact = typing && !watch;
  const ring = (size: "phone" | "phone-sm") =>
    timer ? (
      <RingTimer
        seconds={timer.seconds}
        fraction={timer.fraction}
        size={size}
        className={size === "phone" ? "scale-[0.92]" : undefined}
      />
    ) : null;
  return (
    <PhoneFrameBody>
      <main
        data-testid="combo-phone-answer"
        data-forced={forced ? "true" : "false"}
        data-watch-only={watch ? "true" : "false"}
        className="box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[min(3.3dvh,26px)] pt-1"
      >
        {compact ? (
          <div className="mb-[min(1.8dvh,14px)] flex min-h-[min(11.8dvh,92px)] flex-none items-center gap-3.5">
            {picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={picture.src}
                alt={picture.alt}
                className="box-border h-[min(11.8dvh,92px)] w-[122px] flex-none rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] object-cover"
              />
            )}
            <h1
              data-testid="combo-prompt"
              className="m-0 min-w-0 flex-1 font-play text-[23px] font-bold leading-[34px] [overflow-wrap:anywhere] [text-wrap:balance]"
            >
              <BidiText>{prompt}</BidiText>
            </h1>
            {ring("phone-sm")}
          </div>
        ) : (
          <>
            {picture ? (
              <div className="flex flex-none items-center gap-3.5">
                {ring("phone-sm")}
                <div className="min-w-0 flex-1">
                  <Balance points={stake} />
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-none justify-center">{ring("phone")}</div>
                <div className="mt-[min(2dvh,16px)] flex-none">
                  <Balance points={stake} />
                </div>
              </>
            )}
            {forced && (
              <p
                data-testid="combo-phone-forced"
                className="m-0 mt-2 flex-none text-center font-play text-[17px] font-bold text-brand-slate"
              >
                سؤال إجباري: <bdi dir="ltr">+2</bdi> لو صح، وكل شي يروح لو غلط
              </p>
            )}
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.6dvh,12px)] py-[min(1.6dvh,12px)]">
              {picture && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={picture.src}
                  alt={picture.alt}
                  data-testid="combo-phone-picture"
                  className="box-border block min-h-0 max-w-full flex-shrink rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] object-contain"
                  style={{ maxHeight: "min(30dvh, 240px)" }}
                />
              )}
              <h1
                data-testid="combo-prompt"
                className="m-0 text-center font-play text-[clamp(22px,3.4dvh,30px)] font-bold leading-[1.5] [overflow-wrap:anywhere] [text-wrap:balance]"
              >
                <BidiText>{prompt}</BidiText>
              </h1>
            </div>
          </>
        )}
        {watch ? (
          <TurnLine line={watch} />
        ) : (
          <div
            data-testid="combo-answer-controls"
            className={cn("flex flex-none flex-col", compact && "min-h-0 flex-1")}
          >
            {picker ??
              (textAnswer && (
                <input
                  type="text"
                  aria-label="إجابتك"
                  autoComplete="off"
                  value={textAnswer.value}
                  placeholder="اكتب الجواب"
                  data-testid="combo-answer-input"
                  onChange={(event) => textAnswer.onChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && ready && !sending) onSubmit();
                  }}
                  className={cn(FIELD, "h-[clamp(48px,8.7dvh,68px)]")}
                />
              ))}
            {!compact && (
              <button
                type="button"
                data-testid="combo-answer-submit"
                disabled={!ready || sending}
                onClick={onSubmit}
                className={cn(PHONE_GOLD_BUTTON, "mt-[min(2dvh,16px)] text-[26px]")}
              >
                أرسلوا الجواب
              </button>
            )}
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}

const CHOICE =
  "box-border w-full min-h-[clamp(48px,15.9dvh,124px)] rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] px-[18px] py-[min(1.5dvh,12px)] text-center font-play text-[18px] font-medium leading-[27px] text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] [text-wrap:balance] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60";

/**
 * Right answer: «صح عليكم! رصيدكم», the run's points, and the two ways on —
 * «ثبّتوا» (green) or «كمّلوا» (gold) — under a 20-second ring.
 */
export function ComboPhoneDecide({
  timer,
  stake,
  sending,
  onCashOut,
  onContinue,
  watch,
}: {
  timer?: ComboPhoneTimer;
  stake: number;
  sending: boolean;
  onCashOut: () => void;
  onContinue: () => void;
  watch?: ComboTurnLine;
}) {
  return (
    <PhoneFrameBody>
      {timer && (
        <div className="flex flex-none justify-center pt-1">
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="phone"
            className="scale-[0.92]"
          />
        </div>
      )}
      <main
        data-testid="combo-phone-decision"
        data-watch-only={watch ? "true" : "false"}
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(2dvh,16px)]"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1dvh,8px)] text-center">
          <span className="font-play text-[20px] leading-[30px] text-brand-slate">
            صح عليكم! رصيدكم
          </span>
          <strong className="akwaan-numeral font-play text-[clamp(64px,11.8dvh,92px)] font-bold leading-[1.13]">
            {stake}
          </strong>
          <h1 className="m-0 mt-1.5 font-play text-[28px] font-bold leading-[42px]">
            نوقف ولا نكمّل؟
          </h1>
        </div>
        {watch ? (
          <TurnLine line={watch} />
        ) : (
          <div className="flex flex-none flex-col gap-[min(2.3dvh,18px)]">
            <button
              type="button"
              data-testid="combo-phone-cash-out"
              disabled={sending}
              onClick={onCashOut}
              className={cn(CHOICE, "bg-brand-mint")}
            >
              <strong className="block text-[32px] font-bold leading-[46px]">
                ثبّتوا
              </strong>
              تاخذون {comboPointsLabel(stake)} وتخلص جولتكم
            </button>
            <button
              type="button"
              data-testid="combo-phone-continue"
              disabled={sending}
              onClick={onContinue}
              className={cn(CHOICE, "bg-[hsl(var(--brand-gold))]")}
            >
              <strong className="block text-[32px] font-bold leading-[46px]">
                كمّلوا
              </strong>
              صح تصير {stake + 1}، غلط تروح كلها
            </button>
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The other team's phone while a question is open: the playing team's
 * points, and — while its one trick is in hand — the coral «ورّطوهم!». Once
 * played, it says so here and nowhere else.
 */
export function ComboPhoneTrick({
  timer,
  slot,
  activeTeamName,
  stake,
  state,
  sending,
  onArm,
  watch,
}: {
  timer?: ComboPhoneTimer;
  slot: TeamSlot;
  activeTeamName: string;
  stake: number;
  /** In hand, already played on this question, or spent earlier. */
  state: "ready" | "armed" | "spent";
  sending: boolean;
  onArm: () => void;
  watch?: ComboTurnLine;
}) {
  return (
    <PhoneFrameBody>
      {timer && (
        <div className="flex flex-none justify-center pt-1">
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="phone"
            className="scale-[0.92]"
          />
        </div>
      )}
      <main
        data-testid="combo-phone-opponent-run"
        data-trick={state}
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(2dvh,16px)]"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.3dvh,10px)] text-center">
          <span className="block h-[min(14.4dvh,112px)] w-[104px]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <h1 className="m-0 font-play text-[26px] font-bold leading-[38px]">
            <bdi>{activeTeamName}</bdi> رصيدهم {stake}
          </h1>
          <p className="m-0 font-play text-[19px] leading-[31px] text-brand-slate [text-wrap:balance]">
            {state === "ready"
              ? "ورّطوهم، ولو جاوبوا هالسؤال ما يقدرون يثبّتون، وينجبرون على سؤال زيادة"
              : state === "armed"
                ? "ورّطتوهم! لو جاوبوا هالسؤال صح، ينجبرون على سؤال زيادة"
                : "استخدمتوا التوريطة، تفرّجوا عليهم"}
          </p>
        </div>
        {state === "ready" &&
          (watch ? (
            <TurnLine line={watch} />
          ) : (
            <>
              <button
                type="button"
                data-testid="combo-phone-force"
                disabled={sending}
                onClick={onArm}
                className="box-border h-[clamp(48px,11.8dvh,92px)] w-full flex-none rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] bg-brand-coral font-play text-[32px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60"
              >
                ورّطوهم!
              </button>
              <span className="mt-[min(2.3dvh,18px)] flex-none text-center font-play text-[18px] font-medium leading-[27px] text-brand-slate">
                مرة وحدة في التحدي، وما يدرون عنها
              </span>
            </>
          ))}
        {state === "armed" && (
          <span
            data-testid="combo-armed-acknowledgement"
            className="mx-auto flex-none -rotate-2 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-brand-coral px-6 font-play text-[24px] font-bold leading-[52px] shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          >
            ورّطتوهم!
          </span>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * «تورّطتوا!»: the playing team answered right, but the other team had played
 * its trick. No keeping this time: +2 if right, 0 if wrong. The holder opens
 * the forced question (it opens by itself after 10 seconds).
 */
export function ComboPhoneForced({
  timer,
  byName,
  sending,
  onOpen,
  watch,
}: {
  timer?: ComboPhoneTimer;
  byName: string;
  sending: boolean;
  onOpen: () => void;
  watch?: ComboTurnLine;
}) {
  const box =
    "akwaan-numeral box-border min-w-[118px] rounded-3xl border-[3.5px] border-[hsl(var(--brand-navy))] px-5 pb-1 font-play text-[clamp(52px,9.2dvh,72px)] font-bold leading-[1.33] shadow-[5px_6px_0_hsl(var(--brand-navy))]";
  return (
    <PhoneFrameBody>
      <main
        data-testid="combo-phone-break-reveal"
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1.5dvh,12px)]"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(2.8dvh,22px)] text-center">
          <strong
            className={cn(
              "inline-block -rotate-[4deg] whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-brand-coral px-[26px] pb-[min(1dvh,8px)] pt-0.5 font-play text-[clamp(34px,5.6dvh,44px)] font-bold leading-[1.55] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
              styles.stamp,
            )}
          >
            تورّطتوا!
          </strong>
          <p className="m-0 font-play text-[21px] font-medium leading-[34px] [text-wrap:balance]">
            <bdi>{byName}</bdi> ورّطوكم، ما فيه تثبيت هالمرة
          </p>
          <div className="flex gap-3">
            <div className="flex flex-col items-center text-center">
              <strong className={cn(box, "bg-brand-mint")}>
                <bdi dir="ltr">+2</bdi>
              </strong>
              <span className="mt-[min(1.8dvh,14px)] whitespace-nowrap font-play text-[21px] font-bold leading-[31px]">
                لو صح
              </span>
            </div>
            <div className="flex flex-col items-center text-center">
              <strong className={cn(box, "bg-brand-coral")}>0</strong>
              <span className="mt-[min(1.8dvh,14px)] whitespace-nowrap font-play text-[21px] font-bold leading-[31px]">
                لو غلط
              </span>
            </div>
          </div>
          {timer && (
            <RingTimer
              seconds={timer.seconds}
              fraction={timer.fraction}
              size="phone-sm"
            />
          )}
        </div>
        {watch ? (
          <TurnLine line={watch} />
        ) : (
          <button
            type="button"
            data-testid="combo-phone-forced-continue"
            disabled={sending}
            onClick={onOpen}
            className={cn(PHONE_GOLD_BUTTON, "text-[26px]")}
          >
            يلا السؤال الإجباري
          </button>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** A plain moment on a phone: the team's character, a title and a line. */
export function ComboPhoneMoment({
  testId,
  slot,
  title,
  line,
  stamp,
  timer,
  footer,
}: {
  testId: string;
  slot: TeamSlot;
  title: string;
  line?: string;
  /** A coral stamp instead of the character («ورّطتوهم!»). */
  stamp?: string;
  timer?: ComboPhoneTimer;
  footer?: ReactNode;
}) {
  return (
    <PhoneFrameBody>
      {timer && (
        <div className="flex flex-none justify-center pt-1">
          <RingTimer
            seconds={timer.seconds}
            fraction={timer.fraction}
            size="phone"
            className="scale-[0.92]"
          />
        </div>
      )}
      <main
        data-testid={testId}
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-3.5 text-center"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.6dvh,12px)]">
          {stamp ? (
            <strong
              className={cn(
                "inline-block -rotate-[4deg] whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] bg-brand-coral px-[26px] pb-2 pt-0.5 font-play text-[36px] font-bold leading-[1.5] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                styles.stamp,
              )}
            >
              {stamp}
            </strong>
          ) : (
            <span className="block h-[clamp(60px,16dvh,130px)] w-[clamp(56px,15dvh,120px)]">
              <TeamMascot slot={slot} className="size-full" />
            </span>
          )}
          <h1 className="m-0 break-words font-play text-[clamp(22px,3.8dvh,28px)] font-bold leading-[1.5]">
            <BidiText>{title}</BidiText>
          </h1>
          {line && (
            <p className="m-0 break-words font-play text-[18px] leading-7 text-brand-slate [text-wrap:balance]">
              <BidiText>{line}</BidiText>
            </p>
          )}
        </div>
        {footer}
      </main>
    </PhoneFrameBody>
  );
}

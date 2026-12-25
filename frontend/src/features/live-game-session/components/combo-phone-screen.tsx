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
import stage from "../match/components/stage/stage.module.css";
import { UnderlinedTitle } from "../match/components/underlined-title";
import styles from "./combo-phone.module.css";
import { ComboCoin } from "./combo-tower";
import { comboPointsLabel, type ComboPerson } from "./combo-tv-screen";
import { PHONE_FIELD, PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";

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

const GOLD_BUTTON = cn(PHONE_GOLD, "h-[clamp(48px,9.7dvh,76px)] text-[28px]");
const LINE =
  "m-0 break-words font-play text-[18px] font-medium leading-[28px] [text-wrap:balance]";

function TurnLine({ line }: { line: ComboTurnLine }) {
  return (
    <p
      data-testid="combo-phone-turn-line"
      className="m-0 flex min-h-[clamp(48px,9.2dvh,72px)] w-full flex-none items-center justify-center text-center font-play text-[18px] font-medium text-[color:var(--look-on-soft)]"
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

/** The top of a phone: the clock, a line, and the run's coin at the end. */
function Top({
  timer,
  children,
  end,
}: {
  timer?: ComboPhoneTimer | undefined;
  children?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <div className="flex min-h-[clamp(56px,9.6dvh,76px)] flex-none items-center gap-3 px-[18px] pt-1.5">
      {timer && (
        <RingTimer
          seconds={timer.seconds}
          fraction={timer.fraction}
          size="phone-sm"
        />
      )}
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
      {end}
    </div>
  );
}

/** «رصيدكم على المحك» and the coin the room's screen shows too. */
function Balance({ points }: { points: number }) {
  return (
    <div
      data-testid="combo-phone-balance"
      className="flex w-full min-w-0 items-center gap-3"
    >
      <span className="min-w-0 flex-1 text-center font-play text-[19px] font-bold leading-[28px]">
        رصيدكم على المحك
      </span>
      <ComboCoin points={points} size={60} />
    </div>
  );
}

function PhoneStamp({ children }: { children: string }) {
  return (
    <strong
      className={cn(
        "inline-block -rotate-[4deg] whitespace-nowrap rounded-[18px] bg-[var(--look-wrong)] px-6 pb-1 pt-2 text-[clamp(34px,5.6dvh,44px)] font-normal leading-[1.4] text-white [font-family:var(--look-title-font)]",
        stage.stamp,
      )}
    >
      {children}
    </strong>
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
          className="box-border flex h-[clamp(48px,8.7dvh,68px)] min-w-0 flex-1 items-center rounded-[18px] bg-[var(--look-lavender)] px-5 font-play text-[26px] font-bold"
        >
          <bdi className="truncate">{selected.label}</bdi>
        </strong>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(undefined)}
          data-testid="answer-autocomplete-change"
          className="h-[clamp(48px,8.7dvh,68px)] flex-none rounded-[18px] bg-white px-[22px] font-play text-[19px] font-bold text-[color:var(--look-ink)] disabled:opacity-60"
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
        placeholder="أول حرفين تكفي"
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
          PHONE_FIELD,
          "h-[clamp(48px,8.7dvh,68px)] text-[21px] disabled:opacity-60",
          open && "border-[color:var(--look-gold-deep)]",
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
              "box-border flex h-[min(6.7dvh,52px)] min-h-[40px] cursor-pointer items-center rounded-2xl px-5 font-play text-[21px] font-bold",
              index === active
                ? "bg-[var(--look-lavender)]"
                : "bg-[var(--look-lavender-soft)]",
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
          className={cn(
            PHONE_SOFT,
            "m-0 mt-2 text-center font-play text-[16px] font-medium",
          )}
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
  const question = (
    <h1
      data-testid="combo-prompt"
      className={cn(
        "m-0 font-question font-bold [overflow-wrap:anywhere] [text-wrap:balance]",
        compact
          ? "min-w-0 flex-1 text-[21px] leading-[31px]"
          : "text-center text-[clamp(21px,3.3dvh,28px)] leading-[1.45]",
      )}
    >
      <BidiText>{prompt}</BidiText>
    </h1>
  );
  return (
    <PhoneFrameBody className={styles.frame}>
      <Top timer={timer}>
        {compact ? (
          // The question moves up beside the clock, to leave the names the room.
          <div className="mb-1.5 flex min-h-[min(11.8dvh,92px)] min-w-0 flex-1 items-center gap-3">
            {picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={picture.src}
                alt={picture.alt}
                className="box-border h-[min(11.8dvh,92px)] w-[110px] flex-none rounded-[14px] bg-white object-cover"
              />
            )}
            {question}
          </div>
        ) : (
          <Balance points={stake} />
        )}
      </Top>
      <main
        data-testid="combo-phone-answer"
        data-forced={forced ? "true" : "false"}
        data-watch-only={watch ? "true" : "false"}
        data-typing={compact ? "true" : "false"}
        className={cn(
          styles.page,
          "box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[min(3.3dvh,26px)] pt-1",
        )}
      >
        {!compact && (
          <div
            className={cn(
              styles.read,
              "flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.6dvh,12px)] py-[min(1.6dvh,12px)]",
            )}
          >
            {forced && (
              <p
                data-testid="combo-phone-forced"
                className="m-0 flex-none rounded-full bg-[var(--look-wrong)] px-4 py-1 text-center font-play text-[16px] font-bold leading-[25px] text-white"
              >
                سؤال إجباري: <bdi dir="ltr">+2</bdi> لو صح، وكل شي يروح لو غلط
              </p>
            )}
            {picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={picture.src}
                alt={picture.alt}
                data-testid="combo-phone-picture"
                className="box-border block min-h-0 max-w-full flex-shrink rounded-[22px] bg-white object-contain p-2"
                style={{ maxHeight: "min(34dvh, 280px)" }}
              />
            )}
            {question}
          </div>
        )}
        <div className={cn(styles.press, "flex min-h-0 flex-none flex-col", compact && "flex-1")}>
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
                    placeholder="الجواب هنا"
                    data-testid="combo-answer-input"
                    onChange={(event) => textAnswer.onChange(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && ready && !sending) onSubmit();
                    }}
                    className={cn(
                      PHONE_FIELD,
                      "h-[clamp(48px,8.7dvh,68px)] text-[21px]",
                    )}
                  />
                ))}
              {!compact && (
                <button
                  type="button"
                  data-testid="combo-answer-submit"
                  disabled={!ready || sending}
                  onClick={onSubmit}
                  className={cn(GOLD_BUTTON, "mt-[min(1.6dvh,12px)]")}
                >
                  أرسلوا الجواب
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

const CHOICE =
  "box-border w-full min-h-[clamp(48px,13.4dvh,108px)] rounded-[22px] px-[18px] py-[min(1.3dvh,10px)] text-center font-play text-[17px] font-bold leading-[26px] transition-transform [text-wrap:balance] active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100";
const CHOICE_NAME =
  "block text-[34px] font-normal leading-[44px] [font-family:var(--look-title-font)]";

/**
 * Right answer: «صح عليكم! رصيدكم», the run's points, and the two ways on —
 * «ثبّتوا» (green) or «كمّلوا» (gold) — with a 20-second ring.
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
    <PhoneFrameBody className={styles.frame}>
      <Top timer={timer}>
        <h1 className={cn(PHONE_TITLE, "text-[29px] leading-[42px]")}>
          <UnderlinedTitle text="نوقف ولا نكمّل؟" />
        </h1>
      </Top>
      <main
        data-testid="combo-phone-decision"
        data-watch-only={watch ? "true" : "false"}
        className={cn(
          styles.page,
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1dvh,8px)]",
        )}
      >
        <div
          className={cn(
            styles.read,
            "flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.6dvh,12px)] text-center",
          )}
        >
          <span className="font-play text-[20px] font-bold leading-[30px]">
            صح عليكم! رصيدكم
          </span>
          <ComboCoin points={stake} size={124} />
        </div>
        <div className={cn(styles.press, "flex flex-none flex-col")}>
          {watch ? (
            <TurnLine line={watch} />
          ) : (
            <div className="flex flex-col gap-[min(1.6dvh,12px)]">
              <button
                type="button"
                data-testid="combo-phone-cash-out"
                disabled={sending}
                onClick={onCashOut}
                className={cn(CHOICE, "bg-[var(--look-right)] text-white")}
              >
                <strong className={CHOICE_NAME}>ثبّتوا</strong>
                تاخذون {comboPointsLabel(stake)} وتخلص جولتكم
              </button>
              <button
                type="button"
                data-testid="combo-phone-continue"
                disabled={sending}
                onClick={onContinue}
                className={cn(
                  CHOICE,
                  "bg-[var(--look-gold)] text-[color:var(--look-ink)]",
                )}
              >
                <strong className={CHOICE_NAME}>كمّلوا</strong>
                صح تصير {stake + 1}، غلط تروح كلها
              </button>
            </div>
          )}
        </div>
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
    <PhoneFrameBody className={styles.frame}>
      <Top timer={timer} end={<ComboCoin points={stake} size={60} />}>
        <h1 className="m-0 w-full text-center font-play text-[19px] font-bold leading-[28px]">
          <bdi>{activeTeamName}</bdi> رصيدهم
        </h1>
      </Top>
      <main
        data-testid="combo-phone-opponent-run"
        data-trick={state}
        className={cn(
          styles.page,
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1dvh,8px)]",
        )}
      >
        <div
          className={cn(
            styles.read,
            "flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.6dvh,12px)] text-center",
          )}
        >
          <span className="block size-[clamp(72px,20dvh,164px)]">
            <TeamMascot
              slot={slot}
              pose={state === "armed" ? "cheer" : "stand"}
              className="size-full"
            />
          </span>
          {state === "armed" && (
            <span data-testid="combo-armed-acknowledgement">
              <PhoneStamp>ورّطتوهم!</PhoneStamp>
            </span>
          )}
          <p className={cn(LINE, "text-[19px] leading-[31px]")}>
            {state === "ready"
              ? "ورّطوهم، ولو جاوبوا هالسؤال ما يقدرون يثبّتون، وينجبرون على سؤال زيادة"
              : state === "armed"
                ? "لو جاوبوا هالسؤال صح، ينجبرون على سؤال زيادة"
                : "استخدمتوا التوريطة، تفرّجوا عليهم"}
          </p>
        </div>
        {state === "ready" && (
          <div className={cn(styles.press, "flex flex-none flex-col")}>
            {watch ? (
              <TurnLine line={watch} />
            ) : (
              <>
                <button
                  type="button"
                  data-testid="combo-phone-force"
                  disabled={sending}
                  onClick={onArm}
                  className="box-border h-[clamp(52px,11.8dvh,92px)] w-full flex-none rounded-[22px] bg-[var(--look-wrong)] text-[36px] font-normal text-white transition-transform [font-family:var(--look-title-font)] active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                  ورّطوهم!
                </button>
                <span
                  className={cn(
                    PHONE_SOFT,
                    "mt-[min(1.6dvh,12px)] flex-none text-center font-play text-[17px] font-medium leading-[26px]",
                  )}
                >
                  مرة وحدة في التحدي، وما يدرون عنها
                </span>
              </>
            )}
          </div>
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
    "flex min-w-0 flex-1 flex-col items-center rounded-[22px] px-3 pb-3 pt-[min(1.8dvh,14px)] text-white";
  const number =
    "text-[clamp(44px,8dvh,64px)] font-extrabold leading-[1.1] [font-family:var(--look-number-font)]";
  return (
    <PhoneFrameBody className={styles.frame}>
      <Top timer={timer} />
      <main
        data-testid="combo-phone-break-reveal"
        className={cn(
          styles.page,
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1dvh,8px)]",
        )}
      >
        <div
          className={cn(
            styles.read,
            "flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(2.4dvh,18px)] text-center",
          )}
        >
          <PhoneStamp>تورّطتوا!</PhoneStamp>
          <p className={cn(LINE, "text-[21px] font-bold leading-[33px]")}>
            <bdi>{byName}</bdi> ورّطوكم، ما فيه تثبيت هالمرة
          </p>
        </div>
        <div className={cn(styles.press, "flex flex-none flex-col gap-[min(2.4dvh,18px)]")}>
          <div className="flex gap-3">
            <div className={cn(box, "bg-[var(--look-right)]")}>
              <strong className={number}>
                <bdi dir="ltr">+2</bdi>
              </strong>
              <span className="font-play text-[19px] font-bold leading-[28px]">
                لو صح
              </span>
            </div>
            <div className={cn(box, "bg-[var(--look-wrong)]")}>
              <strong className={number}>0</strong>
              <span className="font-play text-[19px] font-bold leading-[28px]">
                لو غلط
              </span>
            </div>
          </div>
          {watch ? (
            <TurnLine line={watch} />
          ) : (
            <button
              type="button"
              data-testid="combo-phone-forced-continue"
              disabled={sending}
              onClick={onOpen}
              className={GOLD_BUTTON}
            >
              يلا السؤال الإجباري
            </button>
          )}
        </div>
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
  /** A red stamp instead of the character («ورّطتوهم!»). */
  stamp?: string;
  timer?: ComboPhoneTimer;
  footer?: ReactNode;
}) {
  return (
    <PhoneFrameBody
      tone="lavender"
      {...(timer ? { className: styles.frame } : {})}
    >
      {timer && <Top timer={timer} />}
      <main
        data-testid={testId}
        className={cn(
          !footer && styles.wide,
          styles.page,
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-3.5 text-center",
        )}
      >
        <div
          className={cn(
            styles.read,
            "flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(1.6dvh,12px)]",
          )}
        >
          {stamp ? (
            <PhoneStamp>{stamp}</PhoneStamp>
          ) : (
            <span className="block size-[clamp(72px,19dvh,156px)]">
              <TeamMascot slot={slot} className="size-full" />
            </span>
          )}
          <h1
            className={cn(
              PHONE_TITLE,
              "max-w-full text-[clamp(27px,4.4dvh,36px)] leading-[1.35]",
            )}
          >
            <BidiText>{title}</BidiText>
          </h1>
          {line && (
            <p className={cn(PHONE_SOFT, LINE)}>
              <BidiText>{line}</BidiText>
            </p>
          )}
        </div>
        {footer && (
          <div className={cn(styles.press, "flex flex-none flex-col")}>
            {footer}
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}

"use client";

import type { CSSProperties, ReactNode, Ref } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  DieFace,
  OPTION_LETTERS,
} from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import marhalaStyles from "../match/components/marhala-stage.module.css";

/** The row under the header: the clock, and a line beside it. */
function TimerRow({
  timer,
  title,
  line,
  titleSize = 24,
}: {
  timer?: { seconds: number; fraction: number };
  title: ReactNode;
  line: ReactNode;
  titleSize?: 22 | 24;
}) {
  return (
    <div
      data-testid="marhala-phone-timer-row"
      className="flex items-center gap-3.5 px-[18px] pt-1"
    >
      {timer && (
        <RingTimer
          seconds={timer.seconds}
          fraction={timer.fraction}
          size="phone-sm"
          urgentFrom={5}
        />
      )}
      <div className="min-w-0 flex-1 font-play">
        <strong
          className={cn(
            "block font-bold",
            titleSize === 24
              ? "text-[24px] leading-[35px]"
              : "text-[22px] leading-[33px]",
          )}
        >
          {title}
        </strong>
        <span className="text-[18px] leading-[27px] text-brand-slate">
          {line}
        </span>
      </div>
    </div>
  );
}

export interface MarhalaPhoneLevel {
  difficulty: string;
  label: string;
  dice: string;
  available: boolean;
  /** The stations this level could reach, with what each one does. */
  stations: ReadonlyArray<{ position: number; kind: "plain" | "up" | "down" }>;
}

function UpArrow({ down = false }: { down?: boolean }) {
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden>
      <path
        d={down ? "M6 1v12M1.5 8.5 6 13l4.5-4.5" : "M6 13V1M1.5 5.5 6 1l4.5 4.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The Match speaks to a team; the solo trial passes its own words. */
export interface MarhalaPhoneLevelCopy {
  standing: (position: number) => string;
  question: string;
  hint: string;
}

const TEAM_LEVEL_COPY: MarhalaPhoneLevelCopy = {
  standing: (position) => `أنتم على ${position}`,
  question: "وش تختارون؟",
  hint: "الأرقام هي المحطات اللي ممكن توصلونها",
};

/**
 * The level choice (MarPhoneLevel): where the team stands, and three buttons —
 * each level with the die it rolls and the stations it could reach.
 */
export function MarhalaPhoneLevel({
  timer,
  position,
  remaining,
  levels,
  onChoose,
  disabled,
  holderLine,
  copy = TEAM_LEVEL_COPY,
}: {
  timer?: { seconds: number; fraction: number };
  position: number;
  remaining: number;
  levels: readonly MarhalaPhoneLevel[];
  /** Absent for a teammate: the same screen, read-only. */
  onChoose?: (difficulty: string) => void;
  disabled: boolean;
  /** «القرار عند سارة», for a teammate. */
  holderLine?: ReactNode;
  copy?: MarhalaPhoneLevelCopy;
}) {
  return (
    <PhoneFrameBody>
      <TimerRow
        {...(timer ? { timer } : {})}
        title={copy.standing(position)}
        line={`باقي ${remaining} للنهاية`}
      />
      <main
        data-testid="marhala-phone-level"
        className="box-border flex flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(2dvh,16px)]"
      >
        <div className="my-auto text-center">
          <h1 className="m-0 font-play text-[30px] font-bold leading-[44px]">
            {copy.question}
          </h1>
          <p className="m-0 mt-1 font-play text-[18px] leading-7 text-brand-slate">
            {holderLine ?? copy.hint}
          </p>
        </div>
        <div className="flex flex-col gap-[min(2.3dvh,18px)]">
          {levels.map((level) => {
            const inert = !onChoose || !level.available;
            return (
              <button
                key={level.difficulty}
                type="button"
                data-testid={`marhala-difficulty-${level.difficulty}`}
                disabled={inert || disabled}
                aria-disabled={inert || disabled}
                onClick={onChoose ? () => onChoose(level.difficulty) : undefined}
                className={cn(
                  "box-border flex w-full items-center justify-between gap-3 rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] bg-[#EAE4FA] px-[18px] pb-[min(1.8dvh,14px)] pt-[min(1.5dvh,12px)] font-play text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_3px_0_hsl(var(--brand-navy))]",
                  !level.available && "opacity-45",
                  !onChoose && level.available && "cursor-default",
                )}
              >
                <span className="text-right">
                  <strong className="block text-[29px] font-bold leading-[42px]">
                    {level.label}
                  </strong>
                  <span className="text-[18px] font-medium leading-[27px] text-brand-slate">
                    {level.available ? level.dice : "خلصت أسئلته"}
                  </span>
                </span>
                <span className="flex flex-wrap justify-end gap-1.5">
                  {level.stations.map((station) => (
                    <span
                      key={station.position}
                      data-kind={station.kind}
                      className={cn(
                        "box-border flex h-[min(5.4dvh,42px)] min-w-[42px] items-center justify-center gap-[5px] rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-2 text-[21px] font-bold",
                        station.kind === "up"
                          ? "bg-brand-mint"
                          : station.kind === "down"
                            ? "bg-brand-coral"
                            : "bg-white",
                      )}
                    >
                      {station.position}
                      {station.kind !== "plain" && (
                        <UpArrow down={station.kind === "down"} />
                      )}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The question on the turn holder's phone (MarPhoneAnswer): a tap on a
 * choice sends it at once. A typed question keeps its field and its button.
 */
export function MarhalaPhoneAnswer({
  timer,
  levelLabel,
  line,
  prompt,
  media,
  options,
  onPick,
  typed,
  disabled,
  compact = false,
}: {
  timer?: { seconds: number; fraction: number };
  levelLabel: string;
  line: ReactNode;
  prompt: string;
  media?: ReactNode;
  options?: ReadonlyArray<{ id: string; label: string }>;
  /** Absent for a teammate: the choices are shown, not offered. */
  onPick?: (optionId: string) => void;
  typed?: ReactNode;
  disabled: boolean;
  /** Lower choices, so a picture above them keeps its size on a short phone. */
  compact?: boolean;
}) {
  return (
    <PhoneFrameBody>
      <TimerRow
        {...(timer ? { timer } : {})}
        title={levelLabel}
        titleSize={22}
        line={line}
      />
      <main
        data-testid="marhala-answer-form"
        className="box-border flex min-h-0 flex-1 flex-col gap-3 px-[18px] pb-[min(3.3dvh,26px)] pt-[min(2dvh,16px)]"
      >
        {media && (
          <div className="mx-auto w-full max-w-[min(100%,36dvh)] [&_[data-testid=marhala-question-image]]:max-w-none">
            {media}
          </div>
        )}
        <h1
          data-testid="marhala-phone-prompt"
          className={cn(
            "m-0 my-auto text-center font-question text-[25px] font-bold leading-[39px] [text-wrap:balance]",
            compact &&
              "[@media(max-height:720px)]:text-[19px] [@media(max-height:720px)]:leading-[28px]",
          )}
        >
          <BidiText>{prompt}</BidiText>
        </h1>
        {options ? (
          <div
            className={cn(
              "flex flex-col gap-[min(1.9dvh,15px)]",
              compact && "gap-[min(1.5dvh,12px)]",
            )}
            data-testid="marhala-options"
          >
            {options.map((option, index) => (
              <button
                key={option.id}
                type="button"
                data-testid={`marhala-option-${option.id}`}
                disabled={!onPick || disabled}
                onClick={onPick ? () => onPick(option.id) : undefined}
                className={cn(
                  "box-border flex h-[clamp(48px,10dvh,78px)] w-full items-center gap-4 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[#EAE4FA] px-4 text-right font-question text-[25px] font-bold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:cursor-default",
                  compact && "h-[clamp(46px,7.4dvh,64px)]",
                )}
              >
                <span className="size-[min(5.6dvh,44px)] flex-none rounded-xl bg-[#57429F] text-center text-[25px] leading-[min(5.4dvh,42px)] text-white">
                  {OPTION_LETTERS[index]}
                </span>
                <span
                  className={cn(
                    "line-clamp-2 min-w-0 text-[clamp(18px,3dvh,25px)] leading-tight",
                    // Two lines at full size would touch a lower button's edge.
                    compact && option.label.length > 18 && "text-[18px]",
                  )}
                >
                  <BidiText>{option.label}</BidiText>
                </span>
              </button>
            ))}
          </div>
        ) : (
          typed
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** The typed answer: the field, the send button and the microphone. */
export function MarhalaTypedAnswer({
  value,
  onChange,
  onSubmit,
  disabled,
  inputRef,
  voice,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  inputRef?: Ref<HTMLInputElement>;
  voice?: {
    state: string;
    onToggle: () => void;
    disabled: boolean;
    note?: string;
  };
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label>
        <span className="sr-only">الإجابة</span>
        <input
          id="marhala-answer"
          ref={inputRef}
          type="text"
          autoComplete="off"
          aria-label="الإجابة"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="اكتبوا الجواب"
          className="box-border h-[clamp(48px,9.2dvh,72px)] w-full rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 text-center font-play text-[23px] font-bold text-[hsl(var(--brand-navy))] outline-none focus-visible:border-[hsl(var(--brand-gold))]"
        />
      </label>
      <div className="flex items-center gap-2.5">
        <button
          type="submit"
          data-testid="marhala-answer-submit"
          disabled={disabled || !value.trim()}
          className="box-border h-[clamp(48px,9.7dvh,76px)] flex-1 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-60"
        >
          أرسل الجواب
        </button>
        {voice && (
          <button
            type="button"
            data-testid="marhala-voice"
            disabled={voice.disabled}
            onClick={voice.onToggle}
            aria-label={
              voice.state === "listening" ? "إيقاف الاستماع" : "الإجابة بالصوت"
            }
            className={cn(
              "box-border grid size-[clamp(48px,9.7dvh,76px)] flex-none place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] disabled:opacity-55",
              voice.state === "listening" ? "bg-brand-coral" : "bg-white",
            )}
          >
            {voice.state === "listening" ? (
              <Square className="size-6 fill-current" aria-hidden />
            ) : voice.state === "processing" ? (
              <Loader2 className="size-6 animate-spin" aria-hidden />
            ) : (
              <Mic className="size-6" aria-hidden />
            )}
          </button>
        )}
      </div>
      {voice?.note && (
        <p
          role="status"
          data-testid="marhala-voice-state"
          className="m-0 text-center font-play text-[17px] font-bold text-brand-slate"
        >
          {voice.note}
        </p>
      )}
    </form>
  );
}

export function Stamp({
  children,
  tone,
  size,
}: {
  children: ReactNode;
  tone: "green" | "coral";
  size: 36 | 44;
}) {
  return (
    <strong
      className={cn(
        "inline-block whitespace-nowrap rounded-2xl border-[3.5px] border-[hsl(var(--brand-navy))] px-[26px] pb-[min(1dvh,8px)] pt-0.5 font-play font-bold shadow-[4px_5px_0_hsl(var(--brand-navy))]",
        tone === "green" ? "bg-brand-mint" : "bg-brand-coral",
        size === 44 ? "text-[44px] leading-[68px]" : "text-[36px] leading-[56px]",
        marhalaStyles.stamp,
      )}
      style={{ "--r": "-4deg", transform: "rotate(-4deg)" } as CSSProperties}
    >
      {children}
    </strong>
  );
}

export interface MarhalaPhoneThrowCopy {
  stamp: string;
  rolled: (value: number) => string;
  range: (min: number, max: number) => string;
  throw: string;
}

const TEAM_THROW_COPY: MarhalaPhoneThrowCopy = {
  stamp: "صح عليكم!",
  rolled: (value) => `طلع لكم ${value}`,
  range: (min, max) => `يطلع لكم من ${min} إلى ${max}`,
  throw: "ارموا النرد",
};

/**
 * A right answer on the team's phones (MarPhoneThrow): «صح عليكم!», the die,
 * what it can show, and — on the turn holder's phone — «ارموا النرد». After
 * the throw the same screen shows what came up.
 */
export function MarhalaPhoneThrow({
  range,
  rolled,
  onThrow,
  sending,
  disabled,
  holderLine,
  reducedMotion,
  copy = TEAM_THROW_COPY,
}: {
  range: { min: number; max: number };
  /** The number that came up, once thrown. */
  rolled?: number;
  onThrow?: () => void;
  sending: boolean;
  disabled: boolean;
  /** «سارة ترمي النرد», for a teammate. */
  holderLine?: ReactNode;
  reducedMotion: boolean;
  copy?: MarhalaPhoneThrowCopy;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="marhala-phone-throw"
        data-rolled={rolled ?? ""}
        className="box-border flex flex-1 flex-col overflow-hidden px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1.5dvh,12px)]"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(3.3dvh,26px)] text-center">
          <Stamp tone="green" size={36}>
            {copy.stamp}
          </Stamp>
          <span
            className={cn(
              "block",
              !reducedMotion &&
                (sending ? marhalaStyles.shake : rolled ? undefined : marhalaStyles.sway),
            )}
          >
            <DieFace
              value={rolled ?? 5}
              size={150}
              style={{ width: "min(19dvh,150px)", height: "min(19dvh,150px)" }}
            />
          </span>
          <p className="m-0 font-play text-[21px] font-medium leading-[33px]">
            {rolled
              ? copy.rolled(rolled)
              : copy.range(range.min, range.max)}
          </p>
        </div>
        {onThrow && !rolled ? (
          <button
            type="button"
            data-testid="marhala-roll"
            disabled={disabled}
            onClick={onThrow}
            className="box-border h-[clamp(48px,12.8dvh,100px)] w-full flex-none rounded-[26px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[34px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-70"
          >
            {sending ? "لحظة…" : copy.throw}
          </button>
        ) : holderLine && !rolled ? (
          <p
            data-testid="marhala-roll-holder"
            className="m-0 flex-none text-center font-play text-[20px] font-bold leading-8 text-brand-slate"
          >
            {holderLine}
          </p>
        ) : null}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The other team's turn on this phone (MarPhoneWait): their character, whose
 * turn it is, and where this team stands.
 */
export function MarhalaPhoneWait({
  slot,
  title,
  line = "عيونكم على الشاشة",
  position,
  remaining,
  testId = "marhala-phone-waiting",
}: {
  slot: TeamSlot;
  title: ReactNode;
  line?: ReactNode;
  position?: number;
  remaining?: number;
  testId?: string;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid={testId}
        className="box-border flex flex-1 flex-col items-center px-[18px] pb-[min(3.8dvh,30px)] pt-[min(1.5dvh,12px)] text-center"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(1.8dvh,14px)]">
          <span className="block h-[min(16.7dvh,130px)] w-[120px]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <h1 className="m-0 break-words font-play text-[32px] font-bold leading-[46px]">
            {title}
          </h1>
          <span className="font-play text-[20px] leading-[31px] text-brand-slate">
            {line}
          </span>
        </div>
        {position !== undefined && remaining !== undefined && (
          <div
            data-testid="marhala-phone-position"
            className="box-border flex w-full items-center justify-between rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-5 py-[min(1.8dvh,14px)] font-play text-[20px] font-bold"
          >
            <span>أنتم على {position}</span>
            <span className="font-medium text-brand-slate">
              باقي {remaining} للنهاية
            </span>
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}

type MovedKind = "up" | "down" | "plain" | "miss" | "finish";

const TEAM_STAMPS: Record<MovedKind, string> = {
  up: "قفزة!",
  down: "زحلقة!",
  plain: "صح عليكم!",
  miss: "غلط!",
  finish: "وصلتوا!",
};

/**
 * Where the move left this team (MarPhoneUp / MarPhoneDown, and a plain move
 * or a miss): a stamp, the station it stopped on (and where it came from
 * when a ladder or slide moved it), and what is left.
 */
export function MarhalaPhoneMoved({
  kind,
  from,
  to,
  title,
  line,
  testId = "marhala-phone-moved",
  stamps,
}: {
  kind: MovedKind;
  from?: number;
  to?: number;
  title: ReactNode;
  line: ReactNode;
  testId?: string;
  /** Other words for some of the stamps. */
  stamps?: Partial<Record<MovedKind, string>>;
}) {
  const tile = (value: number, tone: "white" | "green" | "coral") => (
    <span
      className={cn(
        "box-border size-[min(11.8dvh,92px)] rounded-[26px] border-[3px] border-[hsl(var(--brand-navy))] text-center font-play text-[44px] font-bold leading-[min(10.8dvh,84px)] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
        tone === "green"
          ? "bg-brand-mint"
          : tone === "coral"
            ? "bg-brand-coral"
            : "bg-white",
      )}
    >
      {value}
    </span>
  );
  const stamp = stamps?.[kind] ?? TEAM_STAMPS[kind];
  return (
    <PhoneFrameBody>
      <main
        data-testid={testId}
        data-kind={kind}
        className="box-border flex flex-1 flex-col overflow-hidden px-[18px] pb-[min(3.8dvh,30px)] pt-[min(1.5dvh,12px)] text-center"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(2.6dvh,20px)]">
          <Stamp tone={kind === "down" || kind === "miss" ? "coral" : "green"} size={44}>
            {stamp}
          </Stamp>
          {to !== undefined && (
            <div className="mt-[min(1.8dvh,14px)] flex items-center gap-3.5">
              {from !== undefined && from !== to && (
                <>
                  {tile(from, kind === "up" ? "green" : kind === "down" ? "coral" : "white")}
                  <svg width="40" height="24" viewBox="0 0 40 24" aria-hidden>
                    <path
                      d="M37 12H5M14 4l-9 8 9 8"
                      fill="none"
                      stroke="hsl(var(--brand-navy))"
                      strokeWidth={4.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </>
              )}
              {tile(to, "white")}
            </div>
          )}
          <h1 className="m-0 font-play text-[32px] font-bold leading-[46px]">
            {title}
          </h1>
          <p className="m-0 font-play text-[20px] leading-[31px] text-brand-slate">
            {line}
          </p>
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/** A teammate's line: «القرار عند سارة», with her character. */
export function MarhalaHolderLine({
  avatarKey,
  slot,
  text,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  text: string;
}) {
  return (
    <span
      data-testid="marhala-phone-decides"
      className="inline-flex items-center justify-center gap-2"
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={30} ring={2.5} />
      <bdi>{text}</bdi>
    </span>
  );
}

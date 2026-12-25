"use client";

import type { CSSProperties, ReactNode, Ref } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import sideways from "../match/components/phone-sideways.module.css";
import { OPTION_LETTERS } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import marhalaStyles from "../match/components/marhala-stage.module.css";
import { MarhalaDie } from "./marhala-die";
import { MarhalaStationChip, type MarhalaLevelChip } from "./marhala-tv-screen";
import { PHONE_FIELD, PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";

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
      className={cn(
        "flex flex-none items-center gap-3.5 px-[18px] pt-1",
        marhalaStyles.timerRow,
      )}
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
            "block font-normal [font-family:var(--look-title-font)]",
            titleSize === 24
              ? "text-[25px] leading-[35px]"
              : "text-[23px] leading-[33px]",
          )}
        >
          {title}
        </strong>
        <span
          className={cn("text-[17px] font-medium leading-[26px]", PHONE_SOFT)}
        >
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
  stations: MarhalaLevelChip["stations"];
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
    <PhoneFrameBody className={sideways.frame}>
      <TimerRow
        {...(timer ? { timer } : {})}
        title={copy.standing(position)}
        line={`باقي ${remaining} للنهاية`}
      />
      <main
        data-testid="marhala-phone-level"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.3dvh,26px)] pt-[min(2dvh,16px)]",
          sideways.page,
        )}
      >
        <div className="my-auto text-center">
          <h1 className="m-0 text-[32px] font-normal leading-[44px] [font-family:var(--look-title-font)]">
            {copy.question}
          </h1>
          <p
            className={cn(
              "m-0 mt-1 text-[17px] font-medium leading-7",
              PHONE_SOFT,
            )}
          >
            {holderLine ?? copy.hint}
          </p>
        </div>
        <div
          className={cn("flex flex-col gap-[min(1.9dvh,14px)]", sideways.press)}
        >
          {levels.map((level) => {
            const inert = !onChoose || !level.available;
            return (
              <button
                key={level.difficulty}
                type="button"
                data-testid={`marhala-difficulty-${level.difficulty}`}
                disabled={inert || disabled}
                aria-disabled={inert || disabled}
                onClick={
                  onChoose ? () => onChoose(level.difficulty) : undefined
                }
                className={cn(
                  "box-border flex w-full items-center justify-between gap-3 rounded-[20px] bg-[var(--look-lavender-soft)] px-[18px] py-[min(1.7dvh,13px)] font-play text-[color:var(--look-ink)] transition-transform active:scale-[0.98] motion-reduce:active:scale-100",
                  !level.available && "opacity-45",
                  !onChoose &&
                    level.available &&
                    "cursor-default active:scale-100",
                )}
              >
                <span className="text-right">
                  <strong className="block text-[29px] font-normal leading-[38px] [font-family:var(--look-title-font)]">
                    {level.label}
                  </strong>
                  <span
                    className={cn(
                      "text-[17px] font-medium leading-6",
                      PHONE_SOFT,
                    )}
                  >
                    {level.available ? level.dice : "خلصت أسئلته"}
                  </span>
                </span>
                <span className="flex flex-wrap justify-end gap-1.5">
                  {level.stations.map((station) => (
                    <MarhalaStationChip
                      key={station.position}
                      size="phone"
                      {...station}
                    />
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
    <PhoneFrameBody className={sideways.frame}>
      <TimerRow
        {...(timer ? { timer } : {})}
        title={levelLabel}
        titleSize={22}
        line={line}
      />
      <main
        data-testid="marhala-answer-form"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col gap-3 px-[18px] pb-[min(3.3dvh,26px)] pt-[min(2dvh,16px)]",
          sideways.page,
        )}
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
              sideways.press,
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
                  "box-border flex h-[clamp(48px,10dvh,78px)] w-full items-center gap-4 rounded-[20px] bg-[var(--look-lavender-soft)] px-4 text-right font-question text-[25px] font-bold text-[color:var(--look-ink)] transition-transform active:scale-[0.98] disabled:cursor-default disabled:active:scale-100 motion-reduce:active:scale-100",
                  compact && "h-[clamp(46px,7.4dvh,64px)]",
                )}
              >
                <span className="grid size-[clamp(34px,5.6dvh,44px)] flex-none place-items-center rounded-xl bg-[var(--look-purple)] text-[24px] font-normal leading-none text-white [font-family:var(--look-title-font)]">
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
          typed && <div className={sideways.press}>{typed}</div>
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
          className={cn(
            PHONE_FIELD,
            "h-[clamp(48px,9.2dvh,72px)] text-center text-[23px]",
          )}
        />
      </label>
      <div className="flex items-center gap-2.5">
        <button
          type="submit"
          data-testid="marhala-answer-submit"
          disabled={disabled || !value.trim()}
          className={cn(
            PHONE_GOLD,
            "h-[clamp(48px,9.7dvh,72px)] min-w-0 !flex-1 text-[26px]",
          )}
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
              "box-border grid size-[clamp(48px,9.7dvh,76px)] flex-none place-items-center rounded-full text-[color:var(--look-ink)] disabled:opacity-55",
              voice.state === "listening"
                ? "bg-[var(--look-wrong)] !text-white"
                : "bg-white",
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
          className={cn("m-0 text-center text-[17px] font-bold", PHONE_SOFT)}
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
        "inline-block whitespace-nowrap rounded-2xl px-[26px] pb-1 pt-2 font-normal text-white [font-family:var(--look-title-font)]",
        tone === "green" ? "bg-[var(--look-right)]" : "bg-[var(--look-wrong)]",
        size === 44
          ? "text-[42px] leading-[58px]"
          : "text-[35px] leading-[48px]",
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
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[min(3.3dvh,26px)] pt-[min(1.5dvh,12px)]",
          sideways.page,
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(3.3dvh,26px)] text-center">
          <Stamp tone="green" size={36}>
            {copy.stamp}
          </Stamp>
          <span
            className={cn(
              "block",
              !reducedMotion &&
                (sending
                  ? marhalaStyles.shake
                  : rolled
                    ? undefined
                    : marhalaStyles.sway),
            )}
          >
            {/* Before the throw it shows a number this level can roll. */}
            <MarhalaDie
              value={rolled || range.max}
              className="size-[clamp(80px,19dvh,150px)]"
            />
          </span>
          <p className="m-0 text-[22px] font-bold leading-[33px]">
            {rolled ? copy.rolled(rolled) : copy.range(range.min, range.max)}
          </p>
        </div>
        {onThrow && !rolled ? (
          <button
            type="button"
            data-testid="marhala-roll"
            disabled={disabled}
            onClick={onThrow}
            className={cn(
              PHONE_GOLD,
              "h-[clamp(64px,12.4dvh,96px)] rounded-[26px] text-[36px]",
              sideways.press,
            )}
          >
            {sending ? "لحظة…" : copy.throw}
          </button>
        ) : holderLine && !rolled ? (
          <p
            data-testid="marhala-roll-holder"
            className={cn(
              sideways.press,
              "m-0 flex-none text-center text-[20px] font-bold leading-8",
              PHONE_SOFT,
            )}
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
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col items-center px-[18px] pb-[min(3.8dvh,30px)] pt-[min(1.5dvh,12px)] text-center",
          position !== undefined && sideways.page,
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-[min(1.8dvh,14px)]">
          <span className="block size-[clamp(76px,17dvh,136px)]">
            <TeamMascot slot={slot} className="size-full" />
          </span>
          <h1
            className={cn(
              PHONE_TITLE,
              "text-[clamp(26px,4.2dvh,33px)] leading-[1.4]",
            )}
          >
            {title}
          </h1>
          <span
            className={cn("text-[19px] font-medium leading-[30px]", PHONE_SOFT)}
          >
            {line}
          </span>
        </div>
        {position !== undefined && remaining !== undefined && (
          <div
            data-testid="marhala-phone-position"
            className="box-border flex w-full items-center justify-between rounded-[18px] bg-white px-5 py-[min(1.6dvh,12px)] text-[20px] font-bold"
          >
            <span>أنتم على {position}</span>
            <span className={cn("font-medium", PHONE_SOFT)}>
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
        "grid size-[clamp(64px,11.8dvh,92px)] place-items-center rounded-[24px] text-[44px] font-extrabold leading-none [font-family:var(--look-number-font)]",
        tone === "green"
          ? "bg-[var(--look-right)] text-white"
          : tone === "coral"
            ? "bg-[var(--look-wrong)] text-white"
            : "bg-[var(--look-lavender-soft)]",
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
          <Stamp
            tone={kind === "down" || kind === "miss" ? "coral" : "green"}
            size={44}
          >
            {stamp}
          </Stamp>
          {to !== undefined && (
            <div className="mt-[min(1.8dvh,14px)] flex items-center gap-3.5">
              {from !== undefined && from !== to && (
                <>
                  {tile(
                    from,
                    kind === "up"
                      ? "green"
                      : kind === "down"
                        ? "coral"
                        : "white",
                  )}
                  <svg width="40" height="24" viewBox="0 0 40 24" aria-hidden>
                    <path
                      d="M37 12H5M14 4l-9 8 9 8"
                      fill="none"
                      stroke="var(--look-ink)"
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
          <h1
            className={cn(
              PHONE_TITLE,
              "text-[clamp(26px,4.2dvh,33px)] leading-[1.4]",
            )}
          >
            {title}
          </h1>
          <p
            className={cn(
              "m-0 text-[20px] font-medium leading-[31px]",
              PHONE_SOFT,
            )}
          >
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

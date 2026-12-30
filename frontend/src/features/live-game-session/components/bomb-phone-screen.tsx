"use client";

import type { FormEvent, ReactNode, RefObject } from "react";
import { Check, FastForward, Loader2, MicOff } from "lucide-react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import sideways from "../match/components/phone-sideways.module.css";
import {
  AnswerChip,
  BombDial,
  BoomBurst,
} from "../match/components/stage/bomb-dial";
import { MicIcon } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { BOMB_COPY } from "./bomb-view-model";
import { BombPicture } from "./bomb-picture";
import { PHONE_FIELD, PHONE_GOLD, PHONE_SOFT, PHONE_TITLE } from "./phone-look";

/** The gold button every play phone presses, sized by the phone's height. */
export const PHONE_GOLD_BUTTON = `${PHONE_GOLD} h-[clamp(48px,9.2dvh,72px)] text-[25px]`;

/** «تخطي السؤال» and what it costs, in the one line the copy keeps. */
const [SKIP_WORDS, SKIP_COST] = BOMB_COPY.skip.split("، ") as [string, string];

export type BombMicState =
  "idle" | "listening" | "processing" | "muted" | "unsupported";

/**
 * The holder's phone: the bomb with its own clock, «القنبلة عندك!» («بسرعة!»
 * in the last ten seconds) and what the other team has left, the picture,
 * the question, the answer box with its mic, «ارمها عليهم!», and the skip.
 */
export function BombPhoneHolder({
  seconds,
  share,
  hurry,
  otherLine,
  picture,
  prompt,
  status,
  notes,
  answer,
  onAnswer,
  onSubmit,
  inputRef,
  inputDisabled,
  submitDisabled,
  sending,
  mic,
  onMic,
  micDisabled,
  onSkip,
  skipDisabled,
  closed,
  throwLabel = BOMB_COPY.throw,
}: {
  seconds: number;
  share: number;
  hurry: boolean;
  /** «الفريق الثاني باقي له 38». */
  otherLine?: string;
  /** The question's picture, already sized; absent without one. */
  picture?: ReactNode;
  prompt: string;
  /** In place of the controls (the clock ran out, being judged). */
  status?: ReactNode;
  /** Lines about the last try, the mic, a refusal. */
  notes?: ReactNode;
  answer: string;
  onAnswer: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  inputRef?: RefObject<HTMLInputElement>;
  inputDisabled: boolean;
  submitDisabled: boolean;
  sending: boolean;
  mic: BombMicState;
  onMic: () => void;
  micDisabled: boolean;
  onSkip: () => void;
  skipDisabled: boolean;
  /**
   * The question is closed and its answer is in the field (the answer beat).
   * The field itself stays: taking it away would close the keyboard.
   */
  closed?: "right" | "skipped";
  /** The gold button's words, when the other side is one player. */
  throwLabel?: string;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="bomb-phone"
        data-hurry={hurry ? "true" : "false"}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[clamp(12px,2.8dvh,22px)]",
          sideways.page,
        )}
      >
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <div className="flex flex-none items-center justify-center gap-3.5 pb-[clamp(4px,1.5dvh,12px)] pt-0.5">
            <span
              data-testid="bomb-phone-clock"
              data-urgency={
                seconds <= 5 ? "critical" : hurry ? "warning" : "calm"
              }
              className="block size-[clamp(80px,15dvh,122px)] flex-none"
            >
              <BombDial
                seconds={seconds}
                share={share}
                size="fill"
                hurry={hurry}
                still={Boolean(closed)}
              />
            </span>
            <div className="min-w-0">
              <strong
                data-testid="bomb-phone-title"
                className={cn(PHONE_TITLE, "block text-[28px] leading-[38px]")}
              >
                {hurry ? BOMB_COPY.hurry : BOMB_COPY.holder}
              </strong>
              {otherLine && (
                <span
                  data-testid="bomb-phone-other"
                  className={cn(
                    "block break-words text-[17px] leading-[26px]",
                    PHONE_SOFT,
                  )}
                >
                  {otherLine}
                </span>
              )}
            </div>
          </div>
          {picture}
          <h1
            data-testid="bomb-phone-prompt"
            className={cn(
              "m-0 flex-none text-center font-question font-bold leading-[1.42] [overflow-wrap:anywhere] [text-wrap:balance]",
              // Alone on the page, the question takes the picture's place.
              picture
                ? "my-[clamp(6px,1.8dvh,14px)] text-[clamp(21px,3.4dvh,25px)]"
                : "my-auto rounded-[20px] bg-[var(--look-lavender-soft)] px-4 py-[clamp(10px,3dvh,26px)] text-[clamp(21px,3.6dvh,28px)]",
            )}
          >
            {prompt}
          </h1>
        </div>
        <div
          className={cn(
            "flex w-full flex-none flex-col gap-[clamp(6px,1.4dvh,11px)]",
            sideways.press,
          )}
        >
          {notes && <div className="flex flex-col gap-2">{notes}</div>}
          {status ?? (
            <form
              onSubmit={onSubmit}
              data-testid="bomb-phone-controls"
              className="flex flex-col gap-[clamp(6px,1.4dvh,11px)]"
            >
              <div className="flex gap-3">
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">{BOMB_COPY.answerLabel}</span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={answer}
                    onChange={(event) => onAnswer(event.target.value)}
                    placeholder={BOMB_COPY.placeholder}
                    autoComplete="off"
                    enterKeyHint="send"
                    disabled={inputDisabled}
                    aria-readonly={closed ? true : undefined}
                    data-testid="bomb-phone-answer"
                    {...(closed ? { "data-answer": closed } : {})}
                    className={cn(
                      PHONE_FIELD,
                      "h-[clamp(48px,8.2dvh,64px)] text-[20px] disabled:opacity-60",
                      closed === "right" &&
                        "border-[color:var(--look-right)] bg-[var(--look-right)] pe-12 text-white focus-visible:border-[color:var(--look-right)]",
                      closed === "skipped" && "bg-[var(--look-lavender-soft)]",
                    )}
                  />
                  {closed === "right" && (
                    <Check
                      className="pointer-events-none absolute end-4 top-1/2 size-7 -translate-y-1/2 text-white"
                      strokeWidth={4}
                      aria-hidden
                    />
                  )}
                </label>
                <button
                  type="button"
                  aria-label={BOMB_COPY.mic}
                  aria-pressed={mic === "listening"}
                  data-testid="bomb-phone-voice"
                  data-mic={mic}
                  disabled={micDisabled || mic === "unsupported"}
                  onClick={onMic}
                  className={cn(
                    "box-border flex size-[clamp(48px,8.2dvh,64px)] flex-none items-center justify-center rounded-full transition-colors disabled:opacity-50",
                    mic === "listening"
                      ? "bg-brand-coral"
                      : "bg-[var(--look-lavender-soft)]",
                  )}
                >
                  {mic === "processing" ? (
                    <Loader2 className="size-7 animate-spin" aria-hidden />
                  ) : mic === "muted" || mic === "unsupported" ? (
                    <MicOff className="size-7" aria-hidden />
                  ) : (
                    <MicIcon size={28} />
                  )}
                </button>
              </div>
              <button
                type="submit"
                disabled={submitDisabled}
                aria-busy={sending}
                data-testid="bomb-phone-submit"
                className={PHONE_GOLD_BUTTON}
              >
                {throwLabel}
              </button>
              <button
                type="button"
                disabled={skipDisabled}
                onClick={onSkip}
                data-testid="bomb-phone-skip"
                className="box-border flex min-h-[clamp(46px,7.4dvh,58px)] w-full flex-none items-center justify-center gap-2.5 whitespace-nowrap rounded-[20px] bg-[var(--look-lavender-soft)] px-3 text-[19px] font-normal text-[color:var(--look-ink)] transition-transform [font-family:var(--look-title-font)] active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none"
              >
                <FastForward
                  className="size-5 flex-none -scale-x-100 fill-current"
                  aria-hidden
                />
                <span>
                  {SKIP_WORDS}
                  <span className="sr-only">، </span>
                </span>
                <span
                  data-testid="bomb-phone-skip-cost"
                  className="rounded-full bg-white px-3 text-[15px] leading-[30px] text-[color:var(--look-wrong)]"
                >
                  {SKIP_COST}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
    </PhoneFrameBody>
  );
}

/** The picture on the holder's phone: it gives way first on a short phone. */
export function BombPhonePicture({
  url,
  alt,
  decoded,
}: {
  url: string;
  alt: string;
  decoded?: HTMLImageElement | undefined;
}) {
  return (
    <BombPicture
      url={url}
      alt={alt}
      decoded={decoded}
      testId="bomb-phone-image"
      className="box-border block max-h-[clamp(110px,calc(276px-(780px-100dvh)*0.6),276px)] min-h-0 w-full flex-shrink object-contain rounded-[20px] bg-[var(--look-lavender-soft)]"
    />
  );
}

/**
 * A phone without the bomb: the bomb with the running clock, whose it is,
 * and — for the other team — that a right answer sends it to them, with
 * their own clock standing still.
 */
export function BombPhoneWait({
  seconds,
  share,
  hurry,
  title,
  holder,
  line,
  stoppedSeconds,
  stoppedLabel = BOMB_COPY.stoppedAt,
  still = false,
  question,
}: {
  seconds: number;
  share: number;
  hurry: boolean;
  /** «القنبلة عند معذه». */
  title: string;
  /** The holder's character, for a teammate watching them answer. */
  holder?: { avatarKey: string | undefined; slot: TeamSlot };
  line?: string;
  /** This team's own clock, stopped. */
  stoppedSeconds?: number;
  stoppedLabel?: string;
  /** No clock is running: the answer beat. */
  still?: boolean;
  /**
   * The question on the other phone, when there is no TV to read it on. The
   * bomb then stands above it, as it does on the holder's phone.
   */
  question?: { prompt: string; picture?: ReactNode; answer?: string };
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="bomb-phone-wait"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col items-center overflow-hidden px-[18px] pb-[clamp(14px,3.3dvh,26px)] text-center",
        )}
      >
        <div
          className={cn(
            "flex min-h-0 w-full flex-1 flex-col items-center",
            question ? "pt-0.5" : "justify-center",
          )}
        >
          <span
            className={cn(
              "block flex-none",
              question
                ? "size-[clamp(80px,15dvh,122px)]"
                : "size-[clamp(120px,27dvh,210px)]",
            )}
          >
            <BombDial
              seconds={seconds}
              share={share}
              size="fill"
              hurry={hurry}
              still={still}
            />
          </span>
          <strong
            data-testid="bomb-phone-wait-title"
            className={cn(
              PHONE_TITLE,
              "flex items-center justify-center gap-2",
              question
                ? "mt-1 text-[24px] leading-[34px]"
                : "mt-[clamp(8px,2.3dvh,18px)] text-[30px] leading-[44px]",
            )}
          >
            {holder && (
              <PlayerAvatar
                avatarKey={holder.avatarKey}
                slot={holder.slot}
                size={40}
              />
            )}
            <bdi className="break-words">{title}</bdi>
          </strong>
          {line && (
            <span className={cn("text-[19px] leading-[30px]", PHONE_SOFT)}>
              {line}
            </span>
          )}
          {question && (
            <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[clamp(6px,1.4dvh,12px)] py-[clamp(6px,1.4dvh,12px)]">
              {question.picture}
              <h1
                data-testid="bomb-phone-prompt"
                className="m-0 flex-none text-center font-question text-[clamp(21px,3.4dvh,25px)] font-bold leading-[1.42] [overflow-wrap:anywhere] [text-wrap:balance]"
              >
                {question.prompt}
              </h1>
              {question.answer && (
                <AnswerChip size="md" className="max-w-[92%] flex-none">
                  <bdi>{question.answer}</bdi>
                </AnswerChip>
              )}
            </div>
          )}
        </div>
        {stoppedSeconds !== undefined && (
          <div
            data-testid="bomb-phone-stopped"
            className="box-border flex w-full flex-none items-center justify-between rounded-[20px] bg-white px-5 py-[clamp(8px,1.8dvh,14px)]"
          >
            <span className="font-play text-[19px] font-medium">
              {stoppedLabel}
            </span>
            <strong className="akwaan-numeral text-[34px] font-extrabold leading-[44px] [font-family:var(--look-number-font)]">
              {stoppedSeconds}
            </strong>
          </div>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * Every phone during the server's boom hold: the room's «بوووم!» burst, who
 * it went off on, who takes the challenge, and the answer that was on screen.
 * Silent: the boom sound is the TV's alone.
 */
export function BombPhoneBoom({
  title,
  line,
  answer,
}: {
  /** «انفجرت عند معذه!». */
  title: string;
  /** «التحدي لـالفريق الثاني». */
  line?: string;
  answer?: string;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="bomb-phone-boom"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(6px,1.8dvh,14px)] overflow-hidden px-[18px] pb-[clamp(14px,3.3dvh,26px)] text-center"
      >
        <BoomBurst
          size={220}
          className="!size-[clamp(140px,34dvh,250px)] flex-none"
        />
        <strong
          data-testid="bomb-phone-boom-title"
          className={cn(PHONE_TITLE, "text-[30px] leading-[42px]")}
        >
          <bdi className="break-words">{title}</bdi>
        </strong>
        {line && (
          <span className={cn("text-[19px] leading-[28px]", PHONE_SOFT)}>
            <bdi>{line}</bdi>
          </span>
        )}
        {answer && (
          <AnswerChip
            size="md"
            className="mt-[clamp(4px,1.5dvh,12px)] max-w-[92%]"
          >
            <bdi>{answer}</bdi>
          </AnswerChip>
        )}
      </main>
    </PhoneFrameBody>
  );
}

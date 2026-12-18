"use client";

import type { FormEvent, ReactNode, RefObject } from "react";
import { Loader2, MicOff } from "lucide-react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  AnswerChip,
  BombDial,
  BoomBurst,
} from "../match/components/stage/bomb-dial";
import { MicIcon } from "../match/components/stage/drawn-phone";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { BOMB_COPY } from "./bomb-view-model";

/** The gold button every play phone presses, sized by the phone's height. */
export const PHONE_GOLD_BUTTON =
  "box-border flex h-[clamp(48px,9.2dvh,72px)] w-full flex-none items-center justify-center gap-3 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[25px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none";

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
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="bomb-phone"
        data-hurry={hurry ? "true" : "false"}
        className="box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[clamp(12px,2.8dvh,22px)]"
      >
        <div className="flex flex-none items-center justify-center gap-3.5 pb-[clamp(4px,1.5dvh,12px)] pt-0.5">
          <span
            data-testid="bomb-phone-clock"
            data-urgency={
              seconds <= 5 ? "critical" : hurry ? "warning" : "calm"
            }
            className="block size-[clamp(84px,16dvh,126px)] flex-none"
          >
            <BombDial
              seconds={seconds}
              share={share}
              size="fill"
              hurry={hurry}
            />
          </span>
          <div className="min-w-0">
            <strong
              data-testid="bomb-phone-title"
              className="block font-play text-[27px] font-bold leading-[38px]"
            >
              {hurry ? BOMB_COPY.hurry : BOMB_COPY.holder}
            </strong>
            {otherLine && (
              <span
                data-testid="bomb-phone-other"
                className="block break-words text-[17px] leading-[26px] text-brand-slate"
              >
                {otherLine}
              </span>
            )}
          </div>
        </div>
        {picture}
        <h1
          data-testid="bomb-phone-prompt"
          className="m-0 my-[clamp(6px,1.8dvh,14px)] flex-none text-center font-play text-[clamp(21px,3.4dvh,25px)] font-bold leading-[1.42] [overflow-wrap:anywhere] [text-wrap:balance]"
        >
          {prompt}
        </h1>
        {notes && <div className="flex flex-none flex-col gap-2">{notes}</div>}
        {status ?? (
          <form
            onSubmit={onSubmit}
            data-testid="bomb-phone-controls"
            className="mt-auto flex flex-none flex-col"
          >
            <div className="flex gap-3">
              <label className="min-w-0 flex-1">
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
                  data-testid="bomb-phone-answer"
                  className="box-border h-[clamp(48px,8.2dvh,64px)] w-full rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] font-play text-[20px] font-medium text-[hsl(var(--brand-navy))] placeholder:text-brand-slate disabled:opacity-60"
                />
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
                  "box-border flex size-[clamp(48px,8.2dvh,64px)] flex-none items-center justify-center rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] disabled:opacity-50",
                  mic === "listening" ? "bg-brand-coral" : "bg-lobby-panel",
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
              className={cn(PHONE_GOLD_BUTTON, "mt-[clamp(8px,1.8dvh,14px)]")}
            >
              {BOMB_COPY.throw}
            </button>
            <button
              type="button"
              disabled={skipDisabled}
              onClick={onSkip}
              data-testid="bomb-phone-skip"
              className="mt-[clamp(8px,2dvh,16px)] min-h-11 self-center rounded-full border-2 border-[hsl(var(--lobby-line))] bg-white px-[18px] font-play text-[17px] font-medium text-[hsl(var(--brand-navy))] disabled:opacity-60"
            >
              {BOMB_COPY.skip}
            </button>
          </form>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** The picture on the holder's phone: it gives way first on a short phone. */
export function BombPhonePicture({ url, alt }: { url: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      data-testid="bomb-phone-image"
      className="box-border block max-h-[clamp(110px,calc(276px-(780px-100dvh)*0.6),276px)] min-h-0 w-full flex-shrink object-contain rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-brand-lavender"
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
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="bomb-phone-wait"
        className="box-border flex min-h-0 flex-1 flex-col items-center overflow-hidden px-[18px] pb-[clamp(14px,3.3dvh,26px)] text-center"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          <span className="block size-[clamp(120px,27dvh,210px)] flex-none">
            <BombDial
              seconds={seconds}
              share={share}
              size="fill"
              hurry={hurry}
            />
          </span>
          <strong
            data-testid="bomb-phone-wait-title"
            className="mt-[clamp(8px,2.3dvh,18px)] flex items-center justify-center gap-2 font-play text-[30px] font-bold leading-[44px]"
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
            <span className="font-play text-[19px] leading-[30px] text-brand-slate">
              {line}
            </span>
          )}
        </div>
        {stoppedSeconds !== undefined && (
          <div
            data-testid="bomb-phone-stopped"
            className="box-border flex w-full flex-none items-center justify-between rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-5 py-[clamp(8px,1.8dvh,14px)]"
          >
            <span className="font-play text-[19px] font-medium">
              {BOMB_COPY.stoppedAt}
            </span>
            <strong className="akwaan-numeral font-play text-[34px] font-bold leading-[44px]">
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
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="bomb-phone-boom"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(6px,1.8dvh,14px)] overflow-hidden px-[18px] pb-[clamp(14px,3.3dvh,26px)] text-center"
      >
        <BoomBurst
          size={220}
          className="!size-[clamp(150px,30dvh,230px)] flex-none [&>strong]:!text-[clamp(30px,5.8dvh,44px)]"
        />
        <strong
          data-testid="bomb-phone-boom-title"
          className="font-play text-[28px] font-bold leading-[40px]"
        >
          <bdi className="break-words">{title}</bdi>
        </strong>
        {line && (
          <span className="font-play text-[19px] leading-[28px] text-brand-slate">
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

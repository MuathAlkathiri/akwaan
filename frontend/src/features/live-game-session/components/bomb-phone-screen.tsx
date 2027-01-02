"use client";

import type { FormEvent, ReactNode, RefObject } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { AnswerChip, BoomBurst } from "../match/components/stage/bomb-dial";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionPair,
  QuestionPicture,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTiles,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamBomb,
  useOwnSlot,
  useRivalSlot,
} from "../match/components/stage/question-frame";
import { BOMB_COPY } from "./bomb-view-model";
import own from "./bomb-phone.module.css";
import { useButtonLines } from "./button-lines";
import { PHONE_GOLD } from "./phone-look";

/** The gold button every play phone presses, sized by the phone's height. */
export const PHONE_GOLD_BUTTON = `${PHONE_GOLD} h-[clamp(48px,9.2dvh,72px)] text-[25px]`;

export type BombMicState =
  "idle" | "listening" | "processing" | "muted" | "unsupported";

/** What the voice button says it is doing: words, never a drawn microphone. */
const MIC_WORDS: Record<BombMicState, string> = {
  idle: BOMB_COPY.mic,
  muted: BOMB_COPY.mic,
  listening: BOMB_COPY.micListening,
  processing: BOMB_COPY.micProcessing,
  unsupported: BOMB_COPY.micUnsupported,
};

/**
 * The holder's phone: the question (over its picture), the bomb with its own
 * clock on the seam, «القنبلة عندك!» («بسرعة!» in the last ten seconds) and
 * what the other team has left, the field with «قلها بصوتك» inside it, and in
 * the tray the skip beside «ارمها عليهم!».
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
  /** `none`: this phone is in a call, and its player types. */
  mic: BombMicState | "none";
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
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="bomb-phone" data-hurry={hurry ? "true" : "false"}>
      <QuestionStage {...(picture ? { picture } : {})}>
        <QuestionPrompt testId="bomb-phone-prompt">{prompt}</QuestionPrompt>
      </QuestionStage>
      <form
        onSubmit={onSubmit}
        data-testid="bomb-phone-controls"
        className="contents"
      >
        <QuestionSheet
          timer={
            <span
              data-testid="bomb-phone-clock"
              data-urgency={
                seconds <= 5 ? "critical" : hurry ? "warning" : "calm"
              }
            >
              <SeamBomb
                seconds={seconds}
                share={share}
                hurry={hurry}
                still={Boolean(closed)}
              />
            </span>
          }
          {...(status
            ? {}
            : {
                tray: (
                  <QuestionTray>
                    <QuestionPair narrow>
                      <QuestionButton
                        tone="ghost"
                        disabled={skipDisabled}
                        onClick={onSkip}
                        data-testid="bomb-phone-skip"
                        note={
                          <span data-testid="bomb-phone-skip-cost">
                            {lines.bombSkip}
                          </span>
                        }
                      >
                        {BOMB_COPY.skip}
                      </QuestionButton>
                      <QuestionButton
                        type="submit"
                        disabled={submitDisabled}
                        aria-busy={sending}
                        data-testid="bomb-phone-submit"
                        note={lines.bombThrow}
                      >
                        {throwLabel}
                      </QuestionButton>
                    </QuestionPair>
                  </QuestionTray>
                ),
              })}
        >
          <QuestionTitle testId="bomb-phone-title">
            {hurry ? BOMB_COPY.hurry : BOMB_COPY.holder}
          </QuestionTitle>
          {otherLine && (
            <span className={own.other}>
              <QuestionLine testId="bomb-phone-other">{otherLine}</QuestionLine>
            </span>
          )}
          {notes && <div className={own.notes}>{notes}</div>}
          {status ?? (
            <div
              className={own.field}
              {...(closed ? { "data-answer": closed } : {})}
            >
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
                  aria-readonly={closed ? true : undefined}
                  data-testid="bomb-phone-answer"
                  {...(closed ? { "data-answer": closed } : {})}
                />
              </label>
              {mic !== "none" && (
                <button
                  type="button"
                  aria-pressed={mic === "listening"}
                  data-testid="bomb-phone-voice"
                  data-mic={mic}
                  disabled={micDisabled || mic === "unsupported"}
                  onClick={onMic}
                >
                  {mic === "listening" ? (
                    <span role="status" data-testid="answer-listening">
                      {MIC_WORDS.listening}
                    </span>
                  ) : (
                    MIC_WORDS[mic]
                  )}
                </button>
              )}
            </div>
          )}
        </QuestionSheet>
      </form>
    </QuestionFrame>
  );
}

/** The picture on a phone, filling the stage behind the question. */
export function BombPhonePicture({
  url,
  alt,
  decoded,
  grey = false,
}: {
  url: string;
  alt: string;
  decoded?: HTMLImageElement | undefined;
  grey?: boolean;
}) {
  return (
    <QuestionPicture
      url={url}
      alt={alt}
      decoded={decoded}
      grey={grey}
      testId="bomb-phone-image"
    />
  );
}

/**
 * A phone without the bomb. The other team's turn is a panel in their colour,
 * with the running bomb, whose it is, and this side's own clock standing
 * still. A teammate of the holder is on the holder's side, so theirs is cream.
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
  /** The question on the other phone, when there is no TV to read it on. */
  question?: { prompt: string; picture?: ReactNode; answer?: string };
}) {
  const ownSlot = useOwnSlot();
  const rivalSlot = useRivalSlot();
  // Only the other team has a clock of its own to have stopped.
  const theirs = stoppedSeconds !== undefined || !holder;
  return (
    <QuestionFrame testId="bomb-phone-wait">
      <QuestionStage
        {...(question?.picture ? { picture: question.picture } : {})}
      >
        {question ? (
          <QuestionPrompt testId="bomb-phone-prompt">
            {question.prompt}
          </QuestionPrompt>
        ) : (
          <>
            <QuestionCharacter
              slot={ownSlot}
              size="lg"
              pose={theirs ? "stand" : "cheer"}
            />
            {line && <QuestionTitle main>{line}</QuestionTitle>}
          </>
        )}
        {question?.answer && (
          <AnswerChip size="md" className="max-w-[92%] flex-none">
            <bdi>{question.answer}</bdi>
          </AnswerChip>
        )}
      </QuestionStage>
      <QuestionSheet
        tone={theirs ? "theirs" : "mine"}
        timer={
          <SeamBomb
            seconds={seconds}
            share={share}
            hurry={hurry}
            still={still}
          />
        }
      >
        <QuestionWaiting
          main={!question && !line}
          slot={theirs ? rivalSlot : ownSlot}
          title={title}
          titleTestId="bomb-phone-wait-title"
          {...(holder
            ? {
                character: (
                  <span className="self-center">
                    <PlayerAvatar
                      avatarKey={holder.avatarKey}
                      slot={holder.slot}
                      size={84}
                    />
                  </span>
                ),
              }
            : {})}
        >
          {question && line && <QuestionLine>{line}</QuestionLine>}
          {stoppedSeconds !== undefined && (
            <QuestionLine testId="bomb-phone-stopped">
              {stoppedLabel} <b className="akwaan-numeral">{stoppedSeconds}</b>
            </QuestionLine>
          )}
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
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
    <QuestionFrame testId="bomb-phone-boom">
      <QuestionStage>
        <BoomBurst
          size={220}
          className="!size-[clamp(130px,30dvh,230px)] flex-none"
        />
        <QuestionTitle main testId="bomb-phone-boom-title">
          <bdi className="break-words">{title}</bdi>
        </QuestionTitle>
        {line && (
          <p className={own.won}>
            <bdi>{line}</bdi>
          </p>
        )}
      </QuestionStage>
      {answer && (
        <QuestionSheet>
          <QuestionTiles single>
            <div className={cn(own.right)}>
              <span>{BOMB_COPY.rightAnswer}</span>
              <AnswerChip size="md" className="!bg-transparent !p-0">
                <bdi>{answer}</bdi>
              </AnswerChip>
            </div>
          </QuestionTiles>
        </QuestionSheet>
      )}
    </QuestionFrame>
  );
}

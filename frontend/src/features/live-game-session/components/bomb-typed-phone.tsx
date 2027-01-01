"use client";

import {
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { AnswerChip } from "../match/components/stage/bomb-dial";
import {
  QuestionButton,
  QuestionFrame,
  QuestionLine,
  QuestionPair,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamBomb,
  useRivalSlot,
} from "../match/components/stage/question-frame";
import { BOMB_COPY, BOMB_TYPED } from "./bomb-view-model";
import own from "./bomb-typed-phone.module.css";
import { useButtonLines } from "./button-lines";
import { VoiceMute } from "../voice/voice-controls";

export type TypedMic = "off" | "listening" | "blocked" | "none";

const MIC_WORDS: Record<Exclude<TypedMic, "none">, string> = {
  off: BOMB_COPY.mic,
  listening: BOMB_COPY.micListening,
  blocked: BOMB_TYPED.micBlocked,
};

/** A press that leaves the field its focus, and so the keyboard open. */
const keepFocus = (event: MouseEvent) => {
  if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
};

/** The player's own voice, here only while the keyboard is open. */
const Mute = () => (
  <VoiceMute {...(own.mute ? { className: own.mute } : {})} />
);

/**
 * «القنبلة» in a game on phones, on the phone that plays for its side.
 *
 * One tree for both turns, so the field is the same element from one to the
 * other: a phone closes its keyboard when the field it writes in goes, and an
 * iPhone opens it again only for a tap. In the other side's turn the field is
 * there, out of sight, and takes nothing.
 */
export function BombTypedPhone({
  seconds,
  share,
  hurry,
  still,
  prompt,
  picture,
  inputRef,
  answer,
  onAnswer,
  holder,
  waiting,
}: {
  seconds: number;
  share: number;
  hurry: boolean;
  /** No clock is running: the answer beat. */
  still: boolean;
  prompt: string;
  picture?: ReactNode;
  inputRef: RefObject<HTMLInputElement>;
  answer: string;
  onAnswer: (value: string) => void;
  /** This side's turn. */
  holder?: {
    otherLine?: string;
    throwLabel?: string;
    /** In place of the controls: the clock ran out. */
    status?: string;
    /** About the last try. */
    notice?: string;
    wrong?: boolean;
    /** The question is closed, and its answer is in the field. */
    closed?: { right: boolean; answer: string };
    onSubmit: (event: FormEvent) => void;
    canSend: boolean;
    onSkip: () => void;
    canSkip: boolean;
    mic: TypedMic;
    onMic: () => void;
  };
  /** The other side's. */
  waiting?: {
    title: string;
    line?: string;
    stopped?: { label: string; seconds: number };
    answer?: string;
  };
}) {
  const lines = useButtonLines();
  const [focused, setFocused] = useState(false);
  const rival = useRivalSlot();
  const closed = holder?.closed;
  const writing = Boolean(holder && !holder.status);
  return (
    <QuestionFrame
      testId={holder ? "bomb-phone" : "bomb-phone-wait"}
      data-hurry={hurry ? "true" : "false"}
      className={own.frame ?? ""}
      keyboardShrinks
    >
      <QuestionStage {...(picture ? { picture } : {})}>
        <QuestionPrompt testId="bomb-phone-prompt">{prompt}</QuestionPrompt>
        {waiting?.answer && (
          <AnswerChip size="md" className="max-w-[92%] flex-none">
            <bdi>{waiting.answer}</bdi>
          </AnswerChip>
        )}
      </QuestionStage>
      <form
        className="contents"
        data-testid="bomb-phone-controls"
        onSubmit={holder?.onSubmit ?? ((event) => event.preventDefault())}
        onMouseDown={keepFocus}
      >
        <QuestionSheet
          tone={holder ? "mine" : "theirs"}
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
                still={still}
              />
            </span>
          }
          {...(holder && writing
            ? {
                tray: (
                  <QuestionTray>
                    <QuestionPair narrow>
                      {/* The row that holds it is away with the keyboard open. */}
                      <Mute />
                      {/* Not `disabled`: a phone drops the field's focus when
                          a disabled button is pressed. */}
                      <QuestionButton
                        tone="ghost"
                        aria-disabled={!holder.canSkip}
                        onClick={() => holder.canSkip && holder.onSkip()}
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
                        aria-disabled={!holder.canSend}
                        data-testid="bomb-phone-submit"
                        note={lines.bombThrow}
                      >
                        {holder.throwLabel ?? BOMB_COPY.throw}
                      </QuestionButton>
                    </QuestionPair>
                  </QuestionTray>
                ),
              }
            : {})}
        >
          {holder ? (
            <div className={own.words}>
              <QuestionTitle testId="bomb-phone-title">
                {holder.status ??
                  (hurry ? BOMB_COPY.hurry : BOMB_COPY.holder)}
              </QuestionTitle>
              {holder.otherLine && writing && (
                <QuestionLine testId="bomb-phone-other">
                  {holder.otherLine}
                </QuestionLine>
              )}
            </div>
          ) : (
            <div className={own.theirs}>
              <QuestionWaiting
                slot={rival}
                title={waiting?.title}
                titleTestId="bomb-phone-wait-title"
              >
                {waiting?.line && (
                  <span className={own.waitLine}>
                    <QuestionLine>{waiting.line}</QuestionLine>
                  </span>
                )}
                {waiting?.stopped && (
                  <QuestionLine testId="bomb-phone-stopped">
                    {waiting.stopped.label}{" "}
                    <b className="akwaan-numeral">{waiting.stopped.seconds}</b>
                  </QuestionLine>
                )}
              </QuestionWaiting>
            </div>
          )}
          {!writing && <Mute />}
          <div
            className={writing ? own.row : own.away}
            {...(closed
              ? { "data-answer": closed.right ? "right" : "skipped" }
              : {})}
            {...(holder?.wrong ? { "data-wrong": "true" } : {})}
          >
            {holder?.notice && writing && (
              <p
                role="status"
                className={own.notice}
                data-testid="bomb-phone-answer-notice"
              >
                <bdi>{holder.notice}</bdi>
              </p>
            )}
            <label className={own.box}>
              <span className="sr-only">{BOMB_COPY.answerLabel}</span>
              <input
                ref={inputRef}
                type="text"
                value={closed ? closed.answer : writing ? answer : ""}
                onChange={(event) => {
                  if (writing && !closed) onAnswer(event.target.value);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={
                  focused ? BOMB_COPY.placeholder : BOMB_TYPED.tapToType
                }
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
                aria-hidden={writing ? undefined : true}
                tabIndex={writing ? undefined : -1}
                aria-readonly={closed ? true : undefined}
                data-testid="bomb-phone-answer"
              />
            </label>
            {holder && writing && holder.mic !== "none" && (
              <button
                type="button"
                aria-pressed={holder.mic === "listening"}
                data-testid="bomb-phone-voice"
                data-mic={holder.mic}
                onClick={holder.onMic}
              >
                {MIC_WORDS[holder.mic]}
              </button>
            )}
          </div>
        </QuestionSheet>
      </form>
    </QuestionFrame>
  );
}

"use client";

import { useRef, type PointerEvent, type ReactNode, type Ref } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import {
  QuestionButton,
  QuestionField,
  QuestionFrame,
  QuestionLine,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import {
  FIRST_NOTE_COPY,
  FIRST_NOTE_MAX_PLAYBACK_SECONDS,
  firstNoteSecondsLabel,
} from "../match/first-note.presentation";
import { useButtonLines } from "./button-lines";
import {
  FIRST_NOTE_ALONE,
  firstNotePlayHere,
  useFirstNoteCopy,
} from "./first-note-copy";
import styles from "./first-note-phone.module.css";
import {
  ClipBars,
  FirstNoteCounter,
  FirstNotePrize,
} from "./first-note-tv-screen";

/** «من أول نغمة» on a player's phone, in the shared question frame. */

interface PhoneClock {
  seconds: number;
  fraction: number;
}
const ring = (clock: PhoneClock | undefined) =>
  clock ? { timer: <SeamRing {...clock} urgentFrom={10} /> } : {};

/**
 * The bars themselves are the slider: a finger on them picks the second under
 * it, and never one the auction no longer allows. The range input behind them
 * is what a keyboard and a screen reader use.
 */
function BidBars({
  seconds,
  slider,
  disabled,
}: {
  seconds: number;
  slider: { min: number; max: number; onChange: (value: number) => void };
  disabled: boolean;
}) {
  const copy = useFirstNoteCopy();
  const box = useRef<HTMLDivElement>(null);
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = box.current?.getBoundingClientRect();
    if (disabled || !bounds?.width) return;
    // The first second is the first bar on the right.
    const share = (bounds.right - event.clientX) / bounds.width;
    const bar = Math.floor(share * FIRST_NOTE_MAX_PLAYBACK_SECONDS) + 1;
    const value = Math.min(slider.max, Math.max(slider.min, bar));
    if (value !== seconds) slider.onChange(value);
  };
  return (
    <div
      ref={box}
      data-testid="first-note-bid-bars"
      className={styles.bars}
      onPointerDown={(event) => {
        if (disabled) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        pick(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons) pick(event);
      }}
    >
      <ClipBars filled={seconds} size="phone" locked={slider.max + 1} />
      <input
        type="range"
        aria-label="عدد الثواني"
        aria-valuetext={copy.weKnowIn(seconds)}
        min={slider.min}
        max={slider.max}
        step={1}
        value={String(seconds)}
        disabled={disabled}
        onChange={(event) => slider.onChange(Number(event.target.value))}
        data-testid="first-note-bid-slider"
        className="sr-only"
      />
    </div>
  );
}

/**
 * The bid, on the phone that holds the decision: the song's clue and what the
 * other side said on the stage; the seconds, as a number and as bars a finger
 * drags, on the sheet. Gold sends the bid, the other withdraws.
 *
 * A teammate sees the same screen with nothing to press and who decides.
 */
export function FirstNotePhoneBid({
  clue,
  strip,
  seconds,
  slider,
  onBid,
  bidDisabled,
  sending = false,
  pass,
  holder,
}: {
  clue?: ReactNode;
  /** «أنتم تبدون · من 8 إلى 15», or «الفريق الثاني قالوا · 7 ثواني». */
  strip: { start: ReactNode; end: string };
  seconds: number;
  slider: { min: number; max: number; onChange: (value: number) => void };
  onBid: () => void;
  bidDisabled: boolean;
  /** The bid is on its way: «نرسلها…» until the server answers. */
  sending?: boolean;
  pass?: { onClick: () => void; disabled: boolean };
  /** This phone only watches: who decides. */
  holder?: ReactNode;
}) {
  const copy = useFirstNoteCopy();
  const lines = useButtonLines();
  const readOnly = Boolean(holder);
  const nudge = (direction: 1 | -1) =>
    slider.onChange(
      Math.min(slider.max, Math.max(slider.min, seconds + direction)),
    );
  return (
    <QuestionFrame
      testId="first-note-phone-bid"
      data-watch-only={readOnly ? "true" : "false"}
    >
      <QuestionStage>
        {clue}
        <QuestionTitle main>{copy.bidTitle}</QuestionTitle>
        <div data-testid="first-note-phone-strip" className={styles.ask}>
          <QuestionLine>{strip.start}</QuestionLine>
          <QuestionLine>
            <b>{strip.end}</b>
          </QuestionLine>
        </div>
      </QuestionStage>
      <QuestionSheet
        tray={
          <QuestionTray>
            {holder ?? (
              <>
                <QuestionButton
                  data-testid="first-note-submit-bid"
                  disabled={bidDisabled}
                  onClick={onBid}
                  note={lines.songBid}
                >
                  {sending ? "نرسلها…" : copy.weKnowIn(seconds)}
                </QuestionButton>
                {pass && (
                  <QuestionButton
                    tone="ghost"
                    data-testid="first-note-pass"
                    disabled={pass.disabled}
                    onClick={pass.onClick}
                    note={<span data-free>{lines.songPass}</span>}
                  >
                    {copy.pass}
                  </QuestionButton>
                )}
              </>
            )}
          </QuestionTray>
        }
      >
        <div className={styles.picker}>
          <button
            type="button"
            aria-label="زوّد"
            data-testid="first-note-bid-up"
            disabled={readOnly || seconds >= slider.max}
            onClick={() => nudge(1)}
          >
            +
          </button>
          <strong data-testid="first-note-bid-value">
            {firstNoteSecondsLabel(seconds)}
          </strong>
          <button
            type="button"
            aria-label="نقّص"
            data-testid="first-note-bid-down"
            disabled={readOnly || seconds <= slider.min}
            onClick={() => nudge(-1)}
          >
            −
          </button>
        </div>
        <BidBars seconds={seconds} slider={slider} disabled={readOnly} />
        <p className={styles.prize}>{copy.ifRight(seconds)}</p>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The answer, on the phone that holds it: the clue, the bought seconds and the
 * prize, «شغّلوا المقطع» (as often as the side likes), then the name.
 *
 * The clip sounds on the room's screen. In a game with no TV it sounds here:
 * `audio` is this phone's own copy.
 */
export function FirstNotePhoneAnswer({
  clue,
  clock,
  seconds,
  live,
  steal,
  why,
  onPlay,
  playBusy,
  audio,
  soundFailed = false,
  answer,
  onAnswer,
  onSend,
  sendDisabled,
  sending = false,
  holder,
}: {
  clue?: ReactNode;
  /** The minute, once the clip has been played. */
  clock?: PhoneClock | undefined;
  /** The seconds the clip runs for this side. */
  seconds: number;
  /** The clip is sounding on this phone. */
  live?: boolean;
  steal: boolean;
  /** No TV: why the steal opened. */
  why?: string | undefined;
  onPlay: () => void;
  playBusy: boolean;
  audio?: { ref: Ref<HTMLAudioElement>; src: string } | undefined;
  /** The last press gave no sound, so nothing has started. */
  soundFailed?: boolean;
  answer: string;
  onAnswer: (value: string) => void;
  onSend: () => void;
  sendDisabled: boolean;
  /** The answer is on its way. */
  sending?: boolean;
  holder?: ReactNode;
}) {
  const copy = useFirstNoteCopy();
  const lines = useButtonLines();
  return (
    <QuestionFrame
      testId="first-note-phone-answer"
      data-watch-only={holder ? "true" : "false"}
    >
      <QuestionStage>
        {why && (
          <div className={styles.why}>
            <QuestionLine testId="first-note-phone-why">{why}</QuestionLine>
          </div>
        )}
        {clue}
        <div data-why={why ? "true" : "false"} className={styles.songTitle}>
          <QuestionTitle main>{FIRST_NOTE_COPY.songTitle}</QuestionTitle>
        </div>
        <div className={styles.counter}>
          <FirstNoteCounter
            size="phone"
            seconds={seconds}
            live={live ?? false}
            line={<FirstNotePrize size="phone" text={copy.ifRight(seconds)} />}
          />
        </div>
      </QuestionStage>
      <form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          if (!sendDisabled) onSend();
        }}
      >
        <QuestionSheet
          {...ring(clock)}
          tray={
            <QuestionTray>
              {holder ?? (
                <QuestionButton
                  type="submit"
                  data-testid="first-note-submit-answer"
                  disabled={sendDisabled}
                  note={steal ? lines.songSteal : lines.songAnswer}
                >
                  {sending ? "نرسلها…" : copy.send}
                </QuestionButton>
              )}
            </QuestionTray>
          }
        >
          {audio && (
            <audio
              ref={audio.ref}
              src={audio.src}
              preload="auto"
              className="hidden"
              data-testid="first-note-phone-audio"
            />
          )}
          <div className={styles.entry}>
            <QuestionButton
              tone="purple"
              data-testid="first-note-play-clip"
              disabled={Boolean(holder) || playBusy}
              onClick={onPlay}
              note={(audio ? firstNotePlayHere : copy.playLine)(seconds)}
            >
              {copy.play}
            </QuestionButton>
            {soundFailed && (
              <p role="alert" className={styles.failed}>
                {FIRST_NOTE_ALONE.soundFailed}
              </p>
            )}
            {!holder && (
              <QuestionField>
                <label>
                  <span className="sr-only">اسم الأغنية</span>
                  <input
                    type="text"
                    dir="auto"
                    value={answer}
                    onChange={(event) => onAnswer(event.target.value)}
                    placeholder={FIRST_NOTE_COPY.answerPlaceholder}
                    data-testid="first-note-answer-input"
                    autoComplete="off"
                    enterKeyHint="send"
                  />
                </label>
              </QuestionField>
            )}
          </div>
        </QuestionSheet>
      </form>
    </QuestionFrame>
  );
}

/**
 * The other side's phone while one bids, listens or answers: the clue and the
 * seconds on the table over that side's character, what it is doing, and what
 * this side gets if it slips.
 */
export function FirstNotePhoneWait({
  clue,
  clock,
  slot,
  title,
  line,
  seconds,
  testId = "first-note-phone-wait",
}: {
  clue?: ReactNode;
  /** That side's minute, once its clip has been played. */
  clock?: PhoneClock | undefined;
  /** The side being waited on. */
  slot: TeamSlot;
  title: ReactNode;
  line?: ReactNode;
  /** The seconds on the table; absent before the opening bid. */
  seconds?: number;
  testId?: string;
}) {
  return (
    <QuestionFrame testId={testId}>
      <QuestionStage>
        {clue}
        {seconds !== undefined && (
          <div className={styles.counter}>
            <FirstNoteCounter
              size="phone"
              seconds={seconds}
              line={
                <FirstNotePrize
                  size="phone"
                  text={FIRST_NOTE_COPY.ifRight(seconds)}
                />
              }
            />
          </div>
        )}
      </QuestionStage>
      <QuestionSheet tone="theirs" slot={slot} {...ring(clock)}>
        <QuestionWaiting slot={slot} title={title}>
          {line && <QuestionLine>{line}</QuestionLine>}
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}

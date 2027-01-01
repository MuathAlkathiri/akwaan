"use client";

import type { ReactNode, Ref } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { getMediaUrl } from "@/lib/api/media-url";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  QuestionAnswers,
  QuestionOptions,
} from "../match/components/stage/question-answers";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionField,
  QuestionFrame,
  QuestionLine,
  QuestionMedia,
  QuestionPicture,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTile,
  QuestionTiles,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
  useOwnSlot,
  useRivalSlot,
} from "../match/components/stage/question-frame";
import type { MarhalaMedia } from "../match/marhala.presentation";
import { BOMB_COPY } from "./bomb-view-model";
import { useButtonLines } from "./button-lines";
import { useMarhalaCopy } from "./marhala-copy";
import { MarhalaDie } from "./marhala-die";
import { MarhalaQuestionAudio } from "./marhala-question-media";
import type { MarhalaLevelChip } from "./marhala-tv-screen";
import styles from "./marhala-phone.module.css";

/**
 * «المرحلة» on a player's phone, in the shared question frame. The room's
 * screen holds the board; in a game with no TV each screen here is given it
 * (`board`), and the question to whoever waits.
 */

export interface MarhalaClock {
  seconds: number;
  fraction: number;
}

const ring = (clock: MarhalaClock | undefined, urgentFrom: number) =>
  clock ? { timer: <SeamRing {...clock} urgentFrom={urgentFrom} /> } : {};

/** The question as the stage carries it: its picture, then what it asks. */
export function MarhalaPhoneStage({
  prompt,
  media,
  testId,
  children,
}: {
  prompt: string;
  media?: MarhalaMedia | undefined;
  testId?: string;
  children?: ReactNode;
}) {
  const picture =
    media?.type === "image" && media.url ? (
      <QuestionPicture
        url={getMediaUrl(media.url) ?? media.url}
        alt={media.altText || "صورة السؤال"}
        testId="marhala-question-image"
      />
    ) : media?.type === "audio" && media.url ? (
      <QuestionMedia>
        <MarhalaQuestionAudio url={media.url} />
      </QuestionMedia>
    ) : undefined;
  return (
    <QuestionStage {...(picture ? { picture } : {})}>
      <QuestionPrompt {...(testId ? { testId } : {})}>{prompt}</QuestionPrompt>
      {children}
    </QuestionStage>
  );
}

export interface MarhalaPhoneLevelChoice {
  difficulty: string;
  label: string;
  /** «لو صح، تتقدم 1 أو 2». */
  line: string;
  available: boolean;
  stations: MarhalaLevelChip["stations"];
}

/** The level choice: where this side stands, and what each level could give. */
export function MarhalaPhoneChoose({
  clock,
  position,
  board,
  levels,
  onChoose,
  disabled,
  holder,
}: {
  clock?: MarhalaClock | undefined;
  position: ReactNode;
  board?: ReactNode;
  levels: readonly MarhalaPhoneLevelChoice[];
  /** Absent for a teammate: the same screen, read-only. */
  onChoose?: (difficulty: string) => void;
  disabled: boolean;
  holder?: ReactNode;
}) {
  const copy = useMarhalaCopy();
  return (
    <QuestionFrame testId="marhala-phone-level">
      <QuestionStage className={styles.choose ?? ""}>
        {board}
        {/* A teammate reads whose choice it is, and the board needs the room. */}
        {!(board && holder) && <QuestionTitle main>{copy.choose}</QuestionTitle>}
        {/* The board says where they stand. */}
        {!board && position}
        {!board && <QuestionLine>{copy.chooseLine}</QuestionLine>}
      </QuestionStage>
      <QuestionSheet {...ring(clock, 5)}>
        {holder}
        {levels.map((level) => (
          <button
            key={level.difficulty}
            type="button"
            data-testid={`marhala-difficulty-${level.difficulty}`}
            disabled={!onChoose || !level.available || disabled}
            onClick={() => onChoose?.(level.difficulty)}
            className={styles.level}
          >
            <span>
              <strong>{level.label}</strong>
              <small>{level.available ? level.line : "خلصت أسئلته"}</small>
            </span>
            <span className={styles.stations}>
              {level.stations.map(({ position: station, kind }) => (
                <span key={station} data-kind={kind} className={styles.station}>
                  {station}
                </span>
              ))}
            </span>
          </button>
        ))}
      </QuestionSheet>
    </QuestionFrame>
  );
}

export interface MarhalaPhoneVoice {
  state: string;
  onToggle: () => void;
  disabled: boolean;
  note?: string | undefined;
}

/** The question on the turn holder's phone: a tap on a choice sends it. */
export function MarhalaPhoneAsk({
  clock,
  line,
  prompt,
  media,
  options,
  picked,
  onPick,
  typed,
  disabled,
}: {
  clock?: MarhalaClock | undefined;
  line: ReactNode;
  prompt: string;
  media?: MarhalaMedia | undefined;
  options?: ReadonlyArray<{ id: string; label: string }> | undefined;
  picked?: string | undefined;
  onPick: (optionId: string) => void;
  /** Absent for a teammate, and for a question with choices. */
  typed?:
    | {
        value: string;
        onChange: (value: string) => void;
        onSubmit: () => void;
        sending: boolean;
        inputRef: Ref<HTMLInputElement>;
        voice?: MarhalaPhoneVoice | undefined;
      }
    | undefined;
  disabled: boolean;
}) {
  const copy = useMarhalaCopy();
  const lines = useButtonLines();
  const voice = typed?.voice;
  return (
    <QuestionFrame testId="marhala-answer-form">
      <MarhalaPhoneStage
        prompt={prompt}
        media={media}
        testId="marhala-phone-prompt"
      />
      <form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          typed?.onSubmit();
        }}
      >
        <QuestionSheet
          {...ring(clock, 10)}
          {...(typed
            ? {
                tray: (
                  <QuestionTray>
                    <QuestionButton
                      type="submit"
                      data-testid="marhala-answer-submit"
                      disabled={disabled || !typed.value.trim()}
                      note={lines.raceAnswer}
                    >
                      {typed.sending ? "نرسل…" : "أرسل الجواب"}
                    </QuestionButton>
                  </QuestionTray>
                ),
              }
            : {})}
        >
          {typeof line === "string" ? (
            <QuestionLine>{line}</QuestionLine>
          ) : (
            line
          )}
          {options ? (
            <QuestionAnswers
              testId="marhala-options"
              answerTestId="marhala-option"
              answers={options}
              picked={picked}
              disabled={disabled}
              onPick={onPick}
            />
          ) : (
            typed && (
              <QuestionField>
                <label>
                  <span className="sr-only">الإجابة</span>
                  <input
                    id="marhala-answer"
                    ref={typed.inputRef}
                    type="text"
                    autoComplete="off"
                    enterKeyHint="send"
                    aria-label="الإجابة"
                    value={typed.value}
                    onChange={(event) => typed.onChange(event.target.value)}
                    placeholder={copy.placeholder}
                  />
                </label>
                {voice && (
                  <button
                    type="button"
                    data-testid="marhala-voice"
                    data-on={voice.state === "listening"}
                    aria-pressed={voice.state === "listening"}
                    disabled={voice.disabled}
                    onClick={voice.onToggle}
                  >
                    {voice.state === "listening"
                      ? BOMB_COPY.micListening
                      : voice.state === "processing"
                        ? BOMB_COPY.micProcessing
                        : BOMB_COPY.mic}
                  </button>
                )}
              </QuestionField>
            )
          )}
          {voice?.note && (
            <p
              role="status"
              data-testid="marhala-voice-state"
              className="m-0 text-[15px] font-bold"
            >
              {voice.note}
            </p>
          )}
        </QuestionSheet>
      </form>
    </QuestionFrame>
  );
}

/** A right answer: the die, what it can show, and the throw. */
export function MarhalaPhoneRoll({
  mine,
  title,
  range,
  answer,
  shown,
  rolled,
  board,
  clock,
  onThrow,
  sending = false,
  disabled = false,
  holder,
}: {
  /** The rival's throw, on a phone with the board: their colour. */
  mine: boolean;
  title: string;
  range: string;
  answer?: string | undefined;
  /** The face before the throw. */
  shown: number;
  rolled?: number | undefined;
  board?: ReactNode;
  clock?: MarhalaClock | undefined;
  onThrow?: () => void;
  sending?: boolean;
  disabled?: boolean;
  holder?: ReactNode;
}) {
  const copy = useMarhalaCopy();
  const die = (
    <MarhalaDie
      value={rolled || shown}
      className={cn(
        board ? styles.small : styles.die,
        !rolled && (sending ? styles.shake : styles.sway),
      )}
    />
  );
  const stamp = <QuestionStamp>{title}</QuestionStamp>;
  const said = <QuestionTitle main>{range}</QuestionTitle>;
  const right = answer ? (
    <QuestionLine>
      الجواب <BidiText>{answer}</BidiText>
    </QuestionLine>
  ) : null;
  return (
    <QuestionFrame testId="marhala-phone-throw" data-rolled={rolled ?? ""}>
      <QuestionStage>
        {board ?? (
          <>
            {stamp}
            {die}
            {said}
            {right}
          </>
        )}
      </QuestionStage>
      {(board || onThrow || holder) && (
        <QuestionSheet
          tone={mine ? "mine" : "theirs"}
          {...ring(clock, 2)}
          {...(onThrow
            ? {
                tray: (
                  <QuestionTray>
                    <QuestionButton
                      data-testid="marhala-roll"
                      disabled={disabled}
                      onClick={onThrow}
                    >
                      {sending ? "لحظة…" : copy.roll}
                    </QuestionButton>
                  </QuestionTray>
                ),
              }
            : {})}
        >
          {board && (
            <div className={styles.beside}>
              {die}
              <div>
                {stamp}
                {said}
                {right}
              </div>
            </div>
          )}
          {holder}
        </QuestionSheet>
      )}
    </QuestionFrame>
  );
}

export type MarhalaMovedKind = "up" | "down" | "plain" | "finish";

const STAMP: Record<"up" | "down", string> = { up: "قفزة!", down: "زحلقة!" };

/**
 * Where the move ended: the stamp, the station it stopped on (and the one it
 * was carried from), and what is left. With no TV the board shows the
 * stations itself.
 */
export function MarhalaPhoneLanded({
  mine,
  kind,
  stamp,
  from,
  to,
  title,
  line,
  board,
  testId = "marhala-phone-moved",
}: {
  mine: boolean;
  kind: MarhalaMovedKind;
  /** What a plain move or the finish is stamped with. */
  stamp: string;
  from?: number | undefined;
  to: number;
  title: string;
  line: string;
  board?: ReactNode;
  testId?: string;
}) {
  const mark = (
    <QuestionStamp tone={kind === "down" ? "wrong" : "right"}>
      {kind === "up" || kind === "down" ? STAMP[kind] : stamp}
    </QuestionStamp>
  );
  return (
    <QuestionFrame testId={testId} data-kind={kind}>
      <QuestionStage>
        {board ?? (
          <>
            {mark}
            <div className={styles.stops}>
              {from !== undefined && from !== to && (
                <>
                  <b data-kind={kind}>{from}</b>
                  <span>إلى</span>
                </>
              )}
              <b>{to}</b>
            </div>
            <QuestionTitle main>{title}</QuestionTitle>
            <QuestionLine>{line}</QuestionLine>
          </>
        )}
      </QuestionStage>
      {board && (
        <QuestionSheet tone={mine ? "mine" : "theirs"}>
          <div className={styles.beside}>
            <div aria-hidden className={styles.small}>
              <Mover mine={mine} kind={kind} />
            </div>
            <div>
              {mark}
              <QuestionTitle main>{title}</QuestionTitle>
              <QuestionLine>{line}</QuestionLine>
            </div>
          </div>
        </QuestionSheet>
      )}
    </QuestionFrame>
  );
}

/** Whoever moved, glad or not. */
function Mover({ mine, kind }: { mine: boolean; kind: MarhalaMovedKind }) {
  const own = useOwnSlot();
  const rival = useRivalSlot();
  return (
    <QuestionCharacter
      slot={mine ? own : rival}
      size="sm"
      pose={kind === "down" ? "sad" : "cheer"}
    />
  );
}

/** A miss, for the side that made it. */
export function MarhalaPhoneMissed({
  title,
  picked,
  answer,
  question,
  next,
}: {
  title: string;
  /** What was sent; only where the phones are the only screens. */
  picked?: string | undefined;
  answer?: string | undefined;
  question?: { prompt: string; media?: MarhalaMedia | undefined } | undefined;
  /** Whose turn it is now, where no other screen says it. */
  next?: ReactNode;
}) {
  const copy = useMarhalaCopy();
  const facts = answer && (
    <div className={styles.answer}>
      <QuestionTiles single={!picked}>
        {picked && (
          <QuestionTile label={copy.picked}>
            <BidiText>{picked}</BidiText>
          </QuestionTile>
        )}
        <QuestionTile label={<>الجواب </>} gold>
          <BidiText>{answer}</BidiText>
        </QuestionTile>
      </QuestionTiles>
    </div>
  );
  const stamp = <QuestionStamp tone="wrong">غلط!</QuestionStamp>;
  const rival = useRivalSlot();
  return (
    <QuestionFrame testId="marhala-phone-wrong">
      {question ? (
        <MarhalaPhoneStage {...question}>
          {stamp}
          {facts}
        </MarhalaPhoneStage>
      ) : (
        <QuestionStage>
          {stamp}
          <QuestionTitle main>{title}</QuestionTitle>
          {facts || <QuestionLine>{copy.handed}</QuestionLine>}
        </QuestionStage>
      )}
      {next && (
        <QuestionSheet tone="theirs">
          <QuestionWaiting slot={rival} title={next}>
            <QuestionLine>{title}</QuestionLine>
          </QuestionWaiting>
        </QuestionSheet>
      )}
    </QuestionFrame>
  );
}

/** The rival missed, and the turn is here. */
export function MarhalaPhoneHanded({
  line,
  position,
  answer,
  question,
}: {
  line: string;
  position: ReactNode;
  answer?: string | undefined;
  question?: { prompt: string; media?: MarhalaMedia | undefined } | undefined;
}) {
  const copy = useMarhalaCopy();
  const own = useOwnSlot();
  if (question) {
    return (
      <QuestionFrame testId="marhala-phone-next">
        <MarhalaPhoneStage {...question}>
          {answer && (
            <div className={styles.answer}>
              <QuestionTiles single>
                <QuestionTile label={<>الجواب </>} gold>
                  <BidiText>{answer}</BidiText>
                </QuestionTile>
              </QuestionTiles>
            </div>
          )}
        </MarhalaPhoneStage>
        <QuestionSheet>
          <QuestionTitle>{copy.yourTurn}</QuestionTitle>
          <QuestionLine>
            <bdi>{line}</bdi>
          </QuestionLine>
          {position}
        </QuestionSheet>
      </QuestionFrame>
    );
  }
  return (
    <QuestionFrame testId="marhala-phone-next">
      <QuestionStage>
        <QuestionCharacter slot={own} size="lg" pose="cheer" />
        <QuestionTitle main>{copy.yourTurn}</QuestionTitle>
        <QuestionLine>
          <bdi>{line}</bdi>
        </QuestionLine>
        {position}
      </QuestionStage>
    </QuestionFrame>
  );
}

/** The other side is playing: their colour, and where this side stands. */
export function MarhalaPhoneWatch({
  slot,
  title,
  position,
  clock,
  board,
  question,
}: {
  slot: TeamSlot;
  title: ReactNode;
  position: ReactNode;
  clock?: MarhalaClock | undefined;
  /** No TV: the board, or the question they are answering. */
  board?: ReactNode;
  question?:
    | {
        prompt: string;
        media?: MarhalaMedia | undefined;
        options?: ReadonlyArray<{ id: string; label: string }> | undefined;
      }
    | undefined;
}) {
  return (
    <QuestionFrame testId="marhala-phone-waiting">
      {question ? (
        <MarhalaPhoneStage prompt={question.prompt} media={question.media}>
          {question.options && <QuestionOptions answers={question.options} />}
        </MarhalaPhoneStage>
      ) : (
        <QuestionStage>
          {board ?? <QuestionTitle main>عيونكم على الشاشة</QuestionTitle>}
        </QuestionStage>
      )}
      <QuestionSheet tone="theirs" slot={slot} {...ring(clock, 5)}>
        <QuestionWaiting slot={slot} title={title} main={Boolean(board)}>
          {position}
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** The answer is in, and the room's screen says how it went. */
export function MarhalaPhoneSent({ position }: { position: ReactNode }) {
  const copy = useMarhalaCopy();
  const own = useOwnSlot();
  return (
    <QuestionFrame testId="marhala-phone-submitted">
      <QuestionStage>
        <QuestionCharacter slot={own} size="lg" pose="stand" />
        <QuestionTitle main>{copy.sent}</QuestionTitle>
        <QuestionLine>عيونكم على الشاشة</QuestionLine>
        {position}
      </QuestionStage>
    </QuestionFrame>
  );
}

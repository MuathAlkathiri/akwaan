"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import {
  ANSWER_AUTOCOMPLETE_MIN_CHARS,
  type AnswerChoice,
  matchAnswerChoices,
  normalizeForMatch,
} from "@/features/answer-autocomplete/match-answer-choices";
import { PlayerLine } from "../match/components/stage/player-badge";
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
import { QuestionNavTray } from "../match/components/stage/question-moments";
import {
  comboGoOnLine,
  comboKeepLine,
  useButtonLines,
  useOnePlayer,
} from "./button-lines";
import { useComboCopy } from "./combo-copy";
import own from "./combo-phone.module.css";
import { ComboCoin } from "./combo-tower";
import { comboPointsLabel, type ComboPerson } from "./combo-tv-screen";
import type { PhoneNav } from "./ryo-phone-screen";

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

export interface ComboPhonePicture {
  src: string;
  alt: string;
}

/** The question, for a phone in a game with no TV to read it on. */
export interface ComboPhoneQuestion {
  prompt: string;
  picture?: ComboPhonePicture;
}

const ring = (timer: ComboPhoneTimer | undefined) =>
  timer ? { timer: <SeamRing {...timer} /> } : {};

const pictureOf = (picture: ComboPhonePicture | undefined) =>
  picture
    ? {
        picture: (
          <QuestionPicture
            url={picture.src}
            alt={picture.alt}
            testId="combo-phone-picture"
          />
        ),
      }
    : {};

function TurnLine({ line }: { line: ComboTurnLine }) {
  return (
    <div data-testid="combo-phone-turn-line" className={own.stake}>
      {line.person ? (
        <PlayerLine avatarKey={line.person.avatarKey} slot={line.slot}>
          <bdi>{line.text}</bdi>
        </PlayerLine>
      ) : (
        <bdi>{line.text}</bdi>
      )}
    </div>
  );
}

/**
 * A name picked from the question's pool, under it the
 * suggestions, and once picked, the name in this side's colour with «غيّر». The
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
      <div className={own.chosen} data-testid="answer-autocomplete-chosen">
        <strong aria-live="polite">
          <bdi>{selected.label}</bdi>
        </strong>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(undefined)}
          data-testid="answer-autocomplete-change"
        >
          غيّر
        </button>
      </div>
    );
  }

  return (
    <>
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
        className={own.field}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="اقتراحات"
        hidden={!open}
        className={own.names}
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
            data-testid="answer-autocomplete-option"
          >
            <bdi>{choice.label}</bdi>
          </li>
        ))}
      </ul>
      {!open && !tooShort && !disabled && (
        <p
          role="status"
          className={own.note}
          data-testid="answer-autocomplete-empty"
        >
          ما لقينا اسم يطابق، جرّب كتابة ثانية
        </p>
      )}
    </>
  );
}

/**
 * The phone holding the question: the question over its picture, what the run
 * has at stake, the answer, and the send in the tray. While names are being
 * suggested the question gives them the room and the tray waits. A teammate
 * sees the same screen, still, with who answers.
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
  picture?: ComboPhonePicture;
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
  const copy = useComboCopy();
  const lines = useButtonLines();
  const compact = typing && !watch;
  return (
    <QuestionFrame
      testId="combo-phone-answer"
      data-forced={forced ? "true" : "false"}
      data-watch-only={watch ? "true" : "false"}
      data-typing={compact ? "true" : "false"}
      {...(compact && own.typing ? { className: own.typing } : {})}
    >
      <QuestionStage {...pictureOf(picture)}>
        {forced && !compact && (
          <p data-testid="combo-phone-forced" className={own.forced}>
            سؤال إجباري: <bdi dir="ltr">+2</bdi> لو صح، وكل شي يروح لو غلط
          </p>
        )}
        <QuestionPrompt testId="combo-prompt">{prompt}</QuestionPrompt>
      </QuestionStage>
      <QuestionSheet
        {...ring(timer)}
        {...(watch || compact
          ? {}
          : {
              tray: (
                <QuestionTray>
                  <QuestionButton
                    data-testid="combo-answer-submit"
                    disabled={!ready || sending}
                    onClick={onSubmit}
                    note={stake > 0 ? lines.comboAnswer : lines.comboFirstAnswer}
                  >
                    {copy.send}
                  </QuestionButton>
                </QuestionTray>
              ),
            })}
      >
        {!compact && (
          <div data-testid="combo-phone-balance" className={own.stake}>
            {copy.stake}
            <ComboCoin points={stake} size={46} />
          </div>
        )}
        {watch ? (
          <TurnLine line={watch} />
        ) : (
          <div data-testid="combo-answer-controls" className="contents">
            {picker ??
              (textAnswer && (
                <input
                  type="text"
                  aria-label="إجابتك"
                  autoComplete="off"
                  enterKeyHint="send"
                  value={textAnswer.value}
                  placeholder="الجواب هنا"
                  data-testid="combo-answer-input"
                  onChange={(event) => textAnswer.onChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && ready && !sending) onSubmit();
                  }}
                  className={own.field}
                />
              ))}
          </div>
        )}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * How the question went, on phones with no TV: what was answered, stamped, and
 * the right answer, for the beat the room's screen gives it.
 */
export function ComboPhoneVerdict({
  question,
  correct,
  submitted,
  answer,
  mine,
}: {
  /** Absent on a phone that opened after the question was gone. */
  question?: ComboPhoneQuestion;
  correct: boolean;
  /** Empty when the clock ran out. */
  submitted: string;
  answer: string;
  /** This phone's side answered. */
  mine: boolean;
}) {
  const copy = useComboCopy();
  const slot = useOwnSlot();
  return (
    <QuestionFrame testId="combo-phone-verdict" data-correct={String(correct)}>
      <QuestionStage {...pictureOf(question?.picture)}>
        {question ? (
          <QuestionPrompt testId="combo-prompt">
            {question.prompt}
          </QuestionPrompt>
        ) : (
          <QuestionCharacter slot={slot} size="lg" pose="stand" />
        )}
      </QuestionStage>
      <QuestionSheet>
        <span>
          <QuestionStamp tone={correct ? "right" : "wrong"}>
            {correct ? "صح!" : submitted ? "غلط!" : "خلص الوقت!"}
          </QuestionStamp>
        </span>
        <QuestionTiles single={correct || !submitted}>
          {!correct && submitted && (
            <QuestionTile label={mine ? copy.said : "جواب الخصم"}>
              <BidiText>{submitted}</BidiText>
            </QuestionTile>
          )}
          <QuestionTile label="الجواب" gold testId="combo-phone-right-answer">
            <BidiText>{answer}</BidiText>
          </QuestionTile>
        </QuestionTiles>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** Right answer: the run's points on the stage, and the two ways on. */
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
  const copy = useComboCopy();
  const one = useOnePlayer();
  return (
    <QuestionFrame
      testId="combo-phone-decision"
      data-watch-only={watch ? "true" : "false"}
    >
      <QuestionStage>
        <QuestionTitle>{copy.rightStake}</QuestionTitle>
        <ComboCoin points={stake} size={118} />
      </QuestionStage>
      <QuestionSheet
        {...ring(timer)}
        {...(watch
          ? {}
          : {
              tray: (
                <QuestionTray>
                  <QuestionPair>
                    <QuestionButton
                      size="tall"
                      data-testid="combo-phone-cash-out"
                      disabled={sending}
                      onClick={onCashOut}
                      note={comboKeepLine(one, comboPointsLabel(stake))}
                    >
                      {copy.keep}
                    </QuestionButton>
                    <QuestionButton
                      size="tall"
                      tone="purple"
                      data-testid="combo-phone-continue"
                      disabled={sending}
                      onClick={onContinue}
                      note={comboGoOnLine(stake)}
                    >
                      {copy.goOn}
                    </QuestionButton>
                  </QuestionPair>
                </QuestionTray>
              ),
            })}
      >
        <QuestionTitle main>{copy.stopOrGo}</QuestionTitle>
        {watch && <TurnLine line={watch} />}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The other side's phone while a question is open: the running balance (and
 * the question itself with no TV), and, while its one trick is in hand,
 * «ورّطوهم!». Once played, it says so here and nowhere else.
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
  question,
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
  question?: ComboPhoneQuestion;
}) {
  const copy = useComboCopy();
  const lines = useButtonLines();
  const armed = state === "armed" && (
    <span data-testid="combo-armed-acknowledgement">
      <QuestionStamp tone="wrong">{copy.armed}</QuestionStamp>
    </span>
  );
  return (
    <QuestionFrame testId="combo-phone-opponent-run" data-trick={state}>
      <QuestionStage {...pictureOf(question?.picture)}>
        {question ? (
          <QuestionPrompt testId="combo-prompt">
            {question.prompt}
          </QuestionPrompt>
        ) : (
          <>
            <QuestionCharacter
              slot={slot}
              size="lg"
              pose={state === "armed" ? "cheer" : "stand"}
            />
            {armed}
          </>
        )}
      </QuestionStage>
      <QuestionSheet
        tone="theirs"
        {...ring(timer)}
        {...(state === "ready" && !watch
          ? {
              tray: (
                <QuestionTray hint={copy.forceHint}>
                  <QuestionButton
                    tone="purple"
                    data-testid="combo-phone-force"
                    disabled={sending}
                    onClick={onArm}
                    note={lines.comboForce}
                  >
                    {copy.force}
                  </QuestionButton>
                </QuestionTray>
              ),
            }
          : {})}
      >
        {question && armed}
        <div className={own.stake}>
          <bdi>{copy.theirBalance(activeTeamName)}</bdi>
          <ComboCoin points={stake} size={46} />
        </div>
        {state !== "ready" && (
          <QuestionLine>
            {state === "armed" ? copy.armedLine : copy.spent}
          </QuestionLine>
        )}
        {state === "ready" && watch && <TurnLine line={watch} />}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * «تورّطتوا!»: the playing side answered right, but the other had played its
 * trick. No keeping this time: +2 if right, 0 if wrong. The holder opens the
 * forced question (it opens by itself after 10 seconds).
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
  const copy = useComboCopy();
  return (
    <QuestionFrame testId="combo-phone-break-reveal">
      <QuestionStage>
        <QuestionStamp tone="wrong">{copy.forced}</QuestionStamp>
        <QuestionTitle main>
          <bdi>{copy.forcedBy(byName)}</bdi>
        </QuestionTitle>
      </QuestionStage>
      <QuestionSheet
        {...ring(timer)}
        {...(watch
          ? {}
          : {
              tray: (
                <QuestionTray>
                  <QuestionButton
                    data-testid="combo-phone-forced-continue"
                    disabled={sending}
                    onClick={onOpen}
                  >
                    يلا السؤال الإجباري
                  </QuestionButton>
                </QuestionTray>
              ),
            })}
      >
        <div className={own.numbers}>
          <div>
            <strong>
              <bdi dir="ltr">+2</bdi>
            </strong>
            <span>لو صح</span>
          </div>
          <div>
            <strong>0</strong>
            <span>لو غلط</span>
          </div>
        </div>
        {watch && <TurnLine line={watch} />}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** A plain moment: this side's character (or a stamp), a title and a line. */
export function ComboPhoneMoment({
  testId,
  slot,
  title,
  line,
  stamp,
  timer,
  points,
  nav,
  children,
}: {
  testId: string;
  slot: TeamSlot;
  title: string;
  line?: string;
  /** A red stamp instead of the character («ورّطتوهم!»). */
  stamp?: string;
  timer?: ComboPhoneTimer;
  /** The other side's balance while it decides, with no TV to show it. */
  points?: number;
  nav?: PhoneNav;
  children?: ReactNode;
}) {
  const rival = useRivalSlot();
  const moves = nav !== undefined && nav.kind !== "none";
  return (
    <QuestionFrame testId={testId}>
      <QuestionStage>
        {points !== undefined ? (
          <ComboCoin points={points} size={118} />
        ) : stamp ? (
          <QuestionStamp tone="wrong">{stamp}</QuestionStamp>
        ) : (
          <QuestionCharacter slot={slot} size="lg" pose="stand" />
        )}
        {!timer && (
          <>
            <QuestionTitle main>
              <BidiText>{title}</BidiText>
            </QuestionTitle>
            {line && (
              <QuestionLine>
                <BidiText>{line}</BidiText>
              </QuestionLine>
            )}
          </>
        )}
      </QuestionStage>
      {timer ? (
        <QuestionSheet tone="theirs" {...ring(timer)}>
          <QuestionWaiting main slot={rival} title={<BidiText>{title}</BidiText>}>
            {line && <QuestionLine>{line}</QuestionLine>}
          </QuestionWaiting>
        </QuestionSheet>
      ) : (
        (moves || children) && (
          <QuestionSheet {...(moves ? { tray: <QuestionNavTray nav={nav} testId="combo-advance-run" /> } : {})}>
            {children || undefined}
          </QuestionSheet>
        )
      )}
    </QuestionFrame>
  );
}

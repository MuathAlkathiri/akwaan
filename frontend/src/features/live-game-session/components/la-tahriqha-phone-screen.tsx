"use client";

import {
  useEffect,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { BurntPot } from "../match/components/stage/drawn-phone";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import {
  QuestionButton,
  QuestionFrame,
  QuestionLine,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import { QuestionNavTray } from "../match/components/stage/question-moments";
import {
  laTahriqhaDishPoints,
  type LaTahriqhaOutsideView,
  type LaTahriqhaPantryEntry,
  type LaTahriqhaSlotView,
} from "../match/la-tahriqha.presentation";
import { personPhrase } from "../match/person-phrases";
import { useButtonLines } from "./button-lines";
import { FitLabel, type LabelSizes } from "./fit-label";
import { useLaTahriqhaCopy } from "./la-tahriqha-copy";
import styles from "./la-tahriqha-phone.module.css";
import type { PhoneNav } from "./ryo-phone-screen";

/** Names on the cards and on what was chosen. */
const CARD_LABEL: LabelSizes = {
  oneLine: { max: 18, min: 15 },
  twoLineMax: 17,
};

/** One chosen ingredient on a phone. */
export interface LatChosen {
  key: string;
  label: string;
}

export interface LatPhoneTimer {
  seconds: number;
  fraction: number;
}

/** What every open dish shows: its clock, its name, and the line under it. */
export interface LatDish {
  timer?: LatPhoneTimer;
  name: string;
  line: ReactNode;
}

const ring = (timer: LatPhoneTimer | undefined) =>
  timer ? { timer: <SeamRing {...timer} /> } : {};

function DishStage({ dish }: { dish: LatDish }) {
  return (
    <QuestionStage>
      <QuestionPrompt testId="la-tahriqha-phone-dish">{dish.name}</QuestionPrompt>
      <div className={styles.line}>{dish.line}</div>
    </QuestionStage>
  );
}

/** «لو كلها صح تاخذون 4 نقاط», over the button that keeps the dish. */
function Stakes({ count, typed }: { count: number; typed: boolean }) {
  const copy = useLaTahriqhaCopy();
  return (
    <span role="status" data-testid="la-tahriqha-phone-stakes">
      {count >= 3 ? copy.pays(laTahriqhaDishPoints(count)) : copy.atLeast(typed)}
    </span>
  );
}

function LockTray({
  count,
  typed,
  onLock,
  disabled,
}: {
  count: number;
  typed: boolean;
  onLock?: (() => void) | undefined;
  disabled: boolean;
}) {
  const copy = useLaTahriqhaCopy();
  const lines = useButtonLines();
  return (
    <QuestionTray hint={<Stakes count={count} typed={typed} />}>
      {onLock && (
        <QuestionButton
          data-testid="la-tahriqha-phone-lock"
          onClick={onLock}
          disabled={disabled}
          note={lines.dishLock}
        >
          {copy.lock}
        </QuestionButton>
      )}
    </QuestionTray>
  );
}

/**
 * The visible part of the page: with the on-screen keyboard open, the
 * visual viewport is all a player can see.
 */
export function useVisibleViewport(): {
  height: number;
  offsetTop: number;
  layoutHeight: number;
} {
  const read = () =>
    typeof window === "undefined"
      ? { height: 800, offsetTop: 0, layoutHeight: 800 }
      : {
          height: window.visualViewport?.height ?? window.innerHeight,
          offsetTop: window.visualViewport?.offsetTop ?? 0,
          layoutHeight: window.innerHeight,
        };
  // The first render matches the server's; the real numbers land right after.
  const [value, setValue] = useState({
    height: 800,
    offsetTop: 0,
    layoutHeight: 800,
  });
  useEffect(() => {
    const update = () => setValue(read());
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, []);
  return value;
}

/**
 * Typing: what is chosen (a tap takes it out), the box, a refused pick under
 * it, and the pantry's suggestions for what is typed. The frame holds itself
 * to what the keyboard leaves.
 */
export function LatPhonePick({
  dish,
  chosen,
  max,
  query,
  onQuery,
  inputRef,
  onFocus,
  onBlur,
  onSubmit,
  onRemove,
  suggestions,
  onPick,
  refusal,
  disabled,
}: {
  dish: LatDish;
  chosen: readonly LatChosen[];
  max: number;
  query: string;
  onQuery: (value: string) => void;
  inputRef: RefObject<HTMLInputElement>;
  onFocus: () => void;
  onBlur: () => void;
  onSubmit: () => void;
  onRemove: (key: string) => void;
  suggestions: readonly LaTahriqhaPantryEntry[];
  onPick: (entry: LaTahriqhaPantryEntry) => void;
  refusal?: { label: string; message: string; id: number };
  disabled: boolean;
}) {
  const copy = useLaTahriqhaCopy();
  // A tap on a chip or a suggestion keeps the box focused: the keyboard
  // stays up and the screen does not jump to the closed layout mid-tap.
  const keepFocus = (event: { preventDefault: () => void }) =>
    event.preventDefault();
  return (
    <QuestionFrame
      testId="la-tahriqha-phone-pick"
      {...(styles.typing ? { className: styles.typing } : {})}
    >
      <DishStage dish={dish} />
      <QuestionSheet {...ring(dish.timer)}>
        {chosen.length > 0 && (
          <ul
            aria-label={copy.mine}
            data-testid="la-tahriqha-phone-chips"
            className={styles.chips}
          >
            {chosen.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  aria-label={`شيل ${item.label}`}
                  data-testid={`la-tahriqha-chip-${item.key}`}
                  onPointerDown={keepFocus}
                  onMouseDown={keepFocus}
                  onClick={() => onRemove(item.key)}
                  disabled={disabled}
                >
                  <BidiText>{item.label}</BidiText>
                  <small aria-hidden>شيل</small>
                </button>
              </li>
            ))}
            <li data-testid="la-tahriqha-phone-count">
              <bdi dir="ltr">{`${chosen.length}/${max}`}</bdi>
            </li>
          </ul>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            inputMode="text"
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="اسم المكوّن"
            placeholder="اسم المكوّن"
            data-testid="la-tahriqha-phone-input"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onFocus={onFocus}
            onBlur={onBlur}
            disabled={disabled}
            className={styles.field}
          />
        </form>
        {refusal && (
          <p
            key={refusal.id}
            role="alert"
            data-testid="la-tahriqha-phone-refusal"
            className={styles.refusal}
          >
            <strong>
              «<BidiText>{refusal.label}</BidiText>»
            </strong>
            {refusal.message}
          </p>
        )}
        {suggestions.length > 0 && (
          <ul
            aria-label="اقتراحات"
            data-testid="la-tahriqha-phone-suggestions"
            className={styles.names}
          >
            {suggestions.map((entry) => (
              <li key={entry.key}>
                <button
                  type="button"
                  data-testid={`la-tahriqha-suggestion-${entry.key}`}
                  onPointerDown={keepFocus}
                  onMouseDown={keepFocus}
                  onClick={() => onPick(entry)}
                  disabled={disabled}
                >
                  <BidiText>{entry.label}</BidiText>
                </button>
              </li>
            ))}
          </ul>
        )}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The keyboard closed: what is chosen (a tap takes it out), «ضيف الخامس»
 * while there is room, what the set pays, and the lock from three. A teammate
 * of the captain sees the same set without a single button.
 */
export function LatPhoneReady({
  dish,
  chosen,
  onRemove,
  add,
  onLock,
  canLock,
  busy,
  readOnly = false,
}: {
  dish: LatDish;
  chosen: readonly LatChosen[];
  onRemove?: (key: string) => void;
  add?: { label: string; onAdd: () => void };
  onLock?: () => void;
  canLock?: boolean;
  busy?: boolean;
  readOnly?: boolean;
}) {
  const copy = useLaTahriqhaCopy();
  return (
    <QuestionFrame
      testId={readOnly ? "la-tahriqha-phone-mate" : "la-tahriqha-phone-ready"}
    >
      <DishStage dish={dish} />
      <QuestionSheet
        {...ring(dish.timer)}
        tray={
          <LockTray
            count={chosen.length}
            typed
            onLock={readOnly ? undefined : onLock}
            disabled={!canLock || Boolean(busy)}
          />
        }
      >
        <ul aria-label={copy.mine} className={styles.cards}>
          {chosen.map((item) => (
            <li key={item.key}>
              {readOnly || !onRemove ? (
                <div
                  data-testid={`la-tahriqha-tile-${item.key}`}
                  data-chosen="true"
                  className={styles.card}
                >
                  <FitLabel text={item.label} sizes={CARD_LABEL} />
                </div>
              ) : (
                <button
                  type="button"
                  aria-label={`شيل ${item.label}`}
                  data-testid={`la-tahriqha-tile-${item.key}`}
                  data-chosen="true"
                  disabled={busy}
                  onClick={() => onRemove(item.key)}
                  className={styles.card}
                >
                  <span className={styles.name}>
                    <FitLabel text={item.label} sizes={CARD_LABEL} />
                  </span>
                  <small aria-hidden>شيل</small>
                </button>
              )}
            </li>
          ))}
        </ul>
        {add && !readOnly && (
          <button
            type="button"
            data-testid="la-tahriqha-phone-add"
            onClick={add.onAdd}
            disabled={busy}
            className={styles.add}
          >
            {add.label}
          </button>
        )}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** «القرار عند نورة، قولوا رايكم», with her character. */
export function LatDeciderLine({
  name,
  avatarKey,
  slot,
}: {
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <span
      data-testid="la-tahriqha-phone-decider"
      className="flex min-w-0 items-center gap-2"
    >
      <PlayerAvatar avatarKey={avatarKey} slot={slot} size={36} />
      <bdi className="min-w-0">{`${personPhrase("decision", name)}، قولوا رايكم`}</bdi>
    </span>
  );
}

/**
 * Locked in: this side's dish on the stage, and the rival still choosing
 * under it.
 */
export function LatPhoneWait({
  otherSlot,
  line,
  chosen,
  timer,
}: {
  otherSlot: TeamSlot;
  line: ReactNode;
  chosen: readonly LatChosen[];
  timer?: LatPhoneTimer;
}) {
  const copy = useLaTahriqhaCopy();
  return (
    <QuestionFrame testId="la-tahriqha-phone-wait">
      <QuestionStage>
        <QuestionTitle main>{copy.locked}</QuestionTitle>
        <ul
          aria-label={copy.dish}
          data-testid="la-tahriqha-phone-own-dish"
          className={styles.own}
        >
          {chosen.map((item) => (
            <li key={item.key}>
              <BidiText>{item.label}</BidiText>
            </li>
          ))}
        </ul>
      </QuestionStage>
      <QuestionSheet tone="theirs" slot={otherSlot} {...ring(timer)}>
        <QuestionWaiting slot={otherSlot} title={line} />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The dish opened, on phones with no TV: every true ingredient with the
 * colours of who picked it, then the picks that burn, in red.
 */
export function LatPhoneReveal({
  slots,
  outside,
  slotOf,
  nameOf,
}: {
  slots: readonly LaTahriqhaSlotView[];
  outside: readonly LaTahriqhaOutsideView[];
  slotOf: (teamId: string) => TeamSlot;
  nameOf: (teamId: string) => string;
}) {
  const row = (key: string, label: string, teamIds: readonly string[], wrong: boolean) => (
    <li key={key} data-wrong={wrong} data-nobody={teamIds.length === 0}>
      <span>
        <BidiText>{label}</BidiText>
      </span>
      {teamIds.map((id) => (
        <i
          key={id}
          role="img"
          aria-label={nameOf(id)}
          className={slotOf(id) === "1" ? "bg-team-1-base" : "bg-team-2-base"}
        />
      ))}
    </li>
  );
  return (
    <ul
      aria-label="مكونات الطبق"
      data-testid="la-tahriqha-phone-truth"
      className={styles.truth}
    >
      {slots.map((slot) => row(slot.key, slot.label, slot.teamIds, false))}
      {outside.map((pick) =>
        row(`${pick.teamId}-${pick.key}`, pick.label, [pick.teamId], true),
      )}
    </ul>
  );
}

/** «انحرق طبقكم!»: the pick that burnt it, and what it cost. */
export function LatPhoneBurn({
  pick,
  correctCount,
  nav,
  children,
}: {
  pick: string;
  correctCount: number;
  nav?: PhoneNav;
  /** `LatPhoneReveal`, with no TV. */
  children?: ReactNode;
}) {
  const copy = useLaTahriqhaCopy();
  const moves = nav && nav.kind !== "none";
  return (
    <QuestionFrame testId="la-tahriqha-phone-burn">
      <QuestionStage>
        <BurntPot size={150} className={styles.pot ?? ""} />
        <QuestionTitle main>{copy.burnt}</QuestionTitle>
        <QuestionLine>
          «<BidiText>{pick}</BidiText>» مو من مكونات الطبق
        </QuestionLine>
        <QuestionLine>
          {correctCount > 0
            ? `${correctCount} صح، بس الغلطة تحرق الطبق كله`
            : "والغلطة تحرق الطبق كله"}
        </QuestionLine>
      </QuestionStage>
      {(moves || children) && (
        <QuestionSheet
          {...(moves
            ? {
                tray: (
                  <QuestionNavTray nav={nav} testId="la-tahriqha-phone-next" />
                ),
              }
            : {})}
        >
          {children}
        </QuestionSheet>
      )}
    </QuestionFrame>
  );
}

/** Eight cards on the captain's phone: a tap puts one in, another takes it out. */
export function LatPhoneCards({
  dish,
  cards,
  chosen,
  onToggle,
  maxReached,
  busy,
  readOnly,
  onLock,
  canLock,
  count,
}: {
  dish: LatDish;
  cards: ReadonlyArray<{ localId: string; label: string }>;
  chosen: ReadonlySet<string>;
  onToggle?: (localId: string) => void;
  maxReached: boolean;
  busy: boolean;
  readOnly: boolean;
  onLock?: () => void;
  canLock?: boolean;
  count: number;
}) {
  return (
    <QuestionFrame
      testId={readOnly ? "la-tahriqha-phone-mate" : "la-tahriqha-phone-cards"}
    >
      <DishStage dish={dish} />
      <QuestionSheet
        {...ring(dish.timer)}
        tray={
          <LockTray
            count={count}
            typed={false}
            onLock={readOnly ? undefined : onLock}
            disabled={!canLock || busy}
          />
        }
      >
        <ul
          aria-label="المكونات"
          data-testid="la-tahriqha-cards"
          className={styles.cards}
        >
          {cards.map((card) => {
            const on = chosen.has(card.localId);
            return (
              <li key={card.localId}>
                {readOnly || !onToggle ? (
                  <div
                    className={styles.card}
                    data-testid={`la-tahriqha-card-${card.localId}`}
                    data-chosen={String(on)}
                  >
                    <FitLabel text={card.label} sizes={CARD_LABEL} />
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-pressed={on}
                    data-testid={`la-tahriqha-card-${card.localId}`}
                    data-chosen={String(on)}
                    disabled={busy || (!on && maxReached)}
                    onClick={() => onToggle(card.localId)}
                    className={styles.card}
                  >
                    <FitLabel text={card.label} sizes={CARD_LABEL} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </QuestionSheet>
    </QuestionFrame>
  );
}

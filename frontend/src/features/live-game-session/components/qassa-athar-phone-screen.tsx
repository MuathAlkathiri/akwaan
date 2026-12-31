"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayerLine } from "../match/components/stage/player-badge";
import {
  QuestionButton,
  QuestionFrame,
  QuestionLine,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import { QuestionNavTray } from "../match/components/stage/question-moments";
import { signedPoint } from "../match/components/stage/teams-stage";
import {
  QASSA_ATHAR_FLIP_STAGGER_MS,
  qassaAtharCellText,
  qassaAtharCellTone,
  qassaAtharVerdictText,
  type QassaAtharAnimalView,
  type QassaAtharChip,
  type QassaAtharColumnView,
  type QassaAtharRowView,
} from "../match/qassa-athar.presentation";
import { useButtonLines } from "./button-lines";
import { QASSA_ATHAR_ALONE, useQassaAtharCopy } from "./qassa-athar-copy";
import { QASSA_ATHAR_TONE } from "./qassa-athar-tv-screen";
import type { PhoneNav } from "./ryo-phone-screen";
import flip from "./qassa-athar.module.css";
import styles from "./qassa-athar-phone.module.css";

/** A weight says the most («أثقل من 300 كجم»), a count of legs the least. */
const widthOf = ({ key }: QassaAtharColumnView) =>
  /weight/i.test(key) ? 1.25 : /legs/i.test(key) ? 0.85 : 1;

const QUESTION = "وش الحيوان المخفي؟";
const TEAM_BASE: Record<TeamSlot, string> = {
  "1": "bg-team-1-base",
  "2": "bg-team-2-base",
};

interface Clock {
  seconds: number;
  fraction: number;
}
const ring = (clock: Clock | undefined) =>
  clock ? { timer: <SeamRing {...clock} urgentFrom={10} /> } : {};

/** «اللي عرفناه»: every clue so far, in words. */
export function QassaAtharChips({
  chips,
}: {
  chips: readonly QassaAtharChip[];
}) {
  if (!chips.length) return null;
  return (
    <ul
      aria-label="اللي عرفناه"
      data-testid="qassa-athar-chips"
      className={styles.chips}
    >
      {chips.map((chip) => (
        <li
          key={chip.key}
          data-tone={chip.tone}
          className={QASSA_ATHAR_TONE[chip.tone]}
        >
          <bdi>{chip.text}</bdi>
        </li>
      ))}
    </ul>
  );
}

/**
 * The room's table in the hand, for a game with no TV: the guesses so far and
 * what each told. Green is a match, struck through is ruled out, gold points
 * the way.
 */
export function QassaAtharPhoneTable({
  columns,
  rows,
  slotOf,
  freshGuess,
}: {
  columns: readonly QassaAtharColumnView[];
  rows: readonly QassaAtharRowView[];
  slotOf: (teamId: string) => TeamSlot;
  /** The guess whose cells are turning over right now. */
  freshGuess?: number | undefined;
}) {
  if (!rows.length) return null;
  return (
    <div
      role="table"
      aria-label="جدول التخمينات"
      data-testid="qassa-athar-phone-table"
      className={styles.table}
      style={{
        gridTemplateColumns: [1.6, ...columns.map(widthOf)]
          .map((width) => `minmax(0, ${width}fr)`)
          .join(" "),
      }}
    >
      {["التخمين", ...columns.map((column) => column.labelAr)].map((label) => (
        <span key={label} role="columnheader">
          {label}
        </span>
      ))}
      {rows.flatMap((row) => {
        const dot = <i aria-hidden className={TEAM_BASE[slotOf(row.teamId)]} />;
        if (row.kind === "timeout")
          return [
            <span
              key={row.guessNumber}
              role="rowheader"
              className={styles.name}
            >
              {dot}
              {row.guessNumber}
            </span>,
            <span
              key={`${row.guessNumber}-late`}
              role="cell"
              className={styles.timeout}
              style={{ gridColumn: "2 / -1" }}
            >
              {QASSA_ATHAR_ALONE.timedOut}
            </span>,
          ];
        return [
          <span
            key={row.guessNumber}
            role="rowheader"
            className={styles.name}
            data-correct={row.correct ? "true" : "false"}
          >
            {dot}
            <bdi>{row.nameAr}</bdi>
          </span>,
          ...row.cells.map((cell, index) => (
            <span
              key={`${row.guessNumber}-${cell.column}`}
              role="cell"
              data-tone={qassaAtharCellTone(cell)}
              className={cn(
                QASSA_ATHAR_TONE[qassaAtharCellTone(cell)],
                freshGuess === row.guessNumber && flip.flip,
              )}
              style={{
                animationDelay: `${index * QASSA_ATHAR_FLIP_STAGGER_MS}ms`,
              }}
            >
              {qassaAtharCellText(cell)}
              <span className="sr-only">
                {qassaAtharVerdictText(cell, columns)}
              </span>
            </span>
          )),
        ];
      })}
    </div>
  );
}

/**
 * The deciding phone (and, without the button, a teammate's): what the table
 * has told so far, the clock, the search over every animal, and «خمّنوا …» in
 * the tray. The animal list is the one place on a play phone that scrolls.
 */
export function QassaAtharPhoneGuess({
  title,
  line,
  clues,
  clock,
  query,
  onQuery,
  animals,
  guessedIds,
  selected,
  onSelect,
  decider,
  onSubmit,
  disabled,
  sending,
}: {
  title?: string | undefined;
  /** Which guess this is and what it is worth, when no TV says it. */
  line?: string | undefined;
  clues: ReactNode;
  clock?: Clock | undefined;
  query: string;
  onQuery: (value: string) => void;
  animals: readonly QassaAtharAnimalView[];
  guessedIds: ReadonlySet<string>;
  selected?: QassaAtharAnimalView | undefined;
  onSelect: (id: string) => void;
  /** A teammate reads the list but cannot pick: who does. */
  decider?: ReactNode;
  onSubmit: () => void;
  disabled: boolean;
  sending: boolean;
}) {
  const copy = useQassaAtharCopy();
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="qassa-athar-phone-guess">
      <QuestionStage className={cn(styles.stage, styles.wide)}>
        <QuestionTitle main>{title ?? QUESTION}</QuestionTitle>
        {line && <QuestionLine>{line}</QuestionLine>}
        {clues}
      </QuestionStage>
      <QuestionSheet
        className={styles.sheet ?? ""}
        {...ring(clock)}
        tray={
          <QuestionTray>
            {decider ?? (
              <QuestionButton
                data-testid="qassa-athar-submit"
                disabled={!selected || disabled}
                onClick={onSubmit}
                note={lines.animalGuess}
              >
                {sending ? (
                  "نرسل…"
                ) : selected ? (
                  <bdi>{copy.guess(selected.nameAr)}</bdi>
                ) : (
                  copy.choose
                )}
              </QuestionButton>
            )}
          </QuestionTray>
        }
      >
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          aria-label="ابحث عن حيوان"
          placeholder="اسم الحيوان"
          autoComplete="off"
          enterKeyHint="search"
          data-testid="qassa-athar-search"
          className={styles.search}
        />
        <ul
          aria-label="كل الحيوانات"
          data-testid="qassa-athar-results"
          className={styles.animals}
        >
          {animals.map((animal) => {
            const guessed = guessedIds.has(animal.id);
            return (
              <li key={animal.id}>
                <button
                  type="button"
                  disabled={guessed || Boolean(decider)}
                  aria-pressed={animal.id === selected?.id}
                  onClick={() => onSelect(animal.id)}
                  data-testid={`qassa-athar-animal-${animal.id}`}
                  className={styles.animal}
                >
                  <bdi>{animal.nameAr}</bdi>
                  {guessed && <small>اتخمّن قبل</small>}
                </button>
              </li>
            );
          })}
          {!animals.length && (
            <li className="contents">
              <p>ما لقينا حيوان بهالاسم</p>
            </li>
          )}
        </ul>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** A teammate's footer: who sends the guess, with their character. */
export function QassaAtharDecider({
  name,
  avatarKey,
  slot,
}: {
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <div data-testid="qassa-athar-decider" className={styles.decider}>
      <PlayerLine avatarKey={avatarKey} slot={slot}>
        <bdi>{name}</bdi>
      </PlayerLine>
    </div>
  );
}

/**
 * The waiting side's phone: whose turn it is, and what the table has told
 * everyone so far, to think about the next guess.
 */
export function QassaAtharPhoneWait({
  slot,
  title,
  line,
  turn,
  clues,
  clock,
  crowded = false,
}: {
  /** The playing side's colour, for its panel and character. */
  slot: TeamSlot;
  title?: string | undefined;
  line?: string | undefined;
  turn: ReactNode;
  clues: ReactNode;
  clock?: Clock | undefined;
  /** A long table: the character gives it its room. */
  crowded?: boolean;
}) {
  const copy = useQassaAtharCopy();
  return (
    <QuestionFrame
      testId="qassa-athar-phone-wait"
      className={styles.wait ?? ""}
    >
      <QuestionStage className={styles.wide ?? ""}>
        <QuestionTitle main>{title ?? QUESTION}</QuestionTitle>
        {line && <QuestionLine>{line}</QuestionLine>}
        {clues}
      </QuestionStage>
      <QuestionSheet tone="theirs" slot={slot} {...ring(clock)}>
        <QuestionWaiting
          slot={slot}
          title={turn}
          {...(crowded ? { character: <></> } : {})}
        >
          <QuestionLine>{copy.think}</QuestionLine>
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** A round that ended, with the table that led to it: a game with no TV. */
export function QassaAtharPhoneEnd({
  delta,
  title,
  line,
  table,
  nav,
}: {
  delta: number;
  title: string;
  line: string;
  table: ReactNode;
  nav: PhoneNav;
}) {
  return (
    <QuestionFrame testId="ryo-phone-after" data-delta={delta}>
      <QuestionStage className={styles.wide ?? ""}>
        <QuestionTitle main>
          <BidiText>{title}</BidiText>
        </QuestionTitle>
        <QuestionLine>
          <BidiText>{line}</BidiText>
        </QuestionLine>
        {delta > 0 && (
          <QuestionStamp testId="ryo-phone-after-points">
            <bdi dir="ltr">{signedPoint(delta)}</bdi>
          </QuestionStamp>
        )}
        {table}
      </QuestionStage>
      {nav.kind !== "none" && (
        <QuestionSheet tray={<QuestionNavTray nav={nav} />} />
      )}
    </QuestionFrame>
  );
}

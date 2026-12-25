"use client";

import type { CSSProperties, ReactNode } from "react";
import { LookStage } from "@/components/look/look-stage";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { useStageGlow } from "../match/components/stage/stage-context";
import {
  QASSA_ATHAR_CHALLENGE_NAME,
  QASSA_ATHAR_FLIP_STAGGER_MS,
  QASSA_ATHAR_POINT_GROUPS,
  qassaAtharCellText,
  qassaAtharCellTone,
  qassaAtharVerdictText,
  type QassaAtharCellView,
  type QassaAtharColumnView,
  type QassaAtharRowView,
} from "../match/qassa-athar.presentation";
import styles from "./qassa-athar.module.css";

/** Every round has eight guess slots, always drawn. */
const SLOTS = 8;

/** How wide each column draws, by key; a column the list adds gets 1. */
const COLUMN_WEIGHT: Record<string, number> = {
  class: 0.9,
  diet: 0.96,
  habitat: 1.2,
  weightKg: 1.5,
  legs: 0.9,
};

/** What a cell or a chip wears: green, a red tint, or a gold one. */
export const QASSA_ATHAR_TONE = {
  match: "bg-[var(--look-right)] text-white",
  miss: "bg-[color-mix(in_srgb,var(--look-wrong)_16%,white)] text-[color:var(--look-ink)]",
  hint: "bg-[color-mix(in_srgb,var(--look-gold)_80%,white)] text-[color:var(--look-ink)]",
} as const;

/**
 * «خمّن المخفي» on the room's screen: the top row (the Scope, the headline
 * over «الجولة 1 من 3، التخمين 4 من 8», the clock or the way on), and the
 * field with each team as a narrow column at its edge and the table between.
 */
export function QassaAtharTvScreen({
  scope,
  title,
  question = false,
  subtitle,
  end,
  teams,
  table,
  rayColor,
  testId,
}: {
  scope?: string;
  title: ReactNode;
  /** The title is the question itself, so it wears the question face. */
  question?: boolean;
  subtitle?: ReactNode;
  end?: ReactNode;
  teams: readonly [FieldTeam, FieldTeam];
  table: ReactNode;
  rayColor: string;
  testId: string;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={QASSA_ATHAR_CHALLENGE_NAME}
        title={title}
        question={question}
        titleSize="lg"
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField
        columns
        columnWidth={160}
        teams={teams}
        rayColor={rayColor}
        center={
          <div className="box-border h-full w-full px-1 pb-3.5 pt-3">
            {table}
          </div>
        }
      />
    </LookStage>
  );
}

function CellIcon({
  cell,
  size = 20,
}: {
  cell: QassaAtharCellView;
  size?: number;
}) {
  const path =
    cell.verdict === "match"
      ? "M5 12.5l4.5 4.5L19 7.5"
      : cell.verdict === "mismatch"
        ? "M7 7l10 10M17 7L7 17"
        : cell.verdict === "higher"
          ? "M12 19V5M6 11l6-6 6 6"
          : "M12 5v14M6 13l6 6 6-6";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn(
        "flex-none",
        cell.verdict === "mismatch" && "text-[color:var(--look-wrong)]",
      )}
    >
      <path d={path} />
    </svg>
  );
}

/** A tick, a cross or an arrow, for a chip or a cell outside the table. */
export function QassaAtharToneIcon({
  tone,
  size = 17,
}: {
  tone: "match" | "miss" | "hint";
  size?: number;
}) {
  if (tone === "hint") return null;
  return (
    <CellIcon
      cell={{
        column: "",
        value: "",
        labelAr: "",
        verdict: tone === "match" ? "match" : "mismatch",
      }}
      size={size}
    />
  );
}

/**
 * The eight guesses of a round, always all drawn, grouped by what finding
 * the animal on them is worth (3، نقطتين، نقطة). Each cell says what it
 * means: green is a match, red a miss, gold a number that points the way
 * («أثقل من 199 كجم»).
 */
export function QassaAtharTable({
  columns,
  rows,
  slotOf,
  teamName,
  choosingTeamId,
  currentGuess,
  freshGuess,
}: {
  columns: readonly QassaAtharColumnView[];
  rows: readonly QassaAtharRowView[];
  slotOf: (teamId: string) => TeamSlot;
  teamName: (teamId: string) => string;
  /** The team choosing the next guess, drawn in the next empty slot. */
  choosingTeamId?: string;
  /** The guess slot the points groups count from (gold group). */
  currentGuess: number;
  /** The guess whose cells are turning over right now. */
  freshGuess?: number;
}) {
  const currentGroup = QASSA_ATHAR_POINT_GROUPS.findIndex(
    (group) => currentGuess >= group.from && currentGuess <= group.to,
  );
  const byNumber = new Map(rows.map((row) => [row.guessNumber, row]));
  const nextSlot = rows.length + 1;
  const template = [
    "74px",
    "minmax(max-content, 1.2fr)",
    // A value column is never narrower than its widest value: a squeezed
    // cell would wrap «أثقل من 199 كجم» onto two lines. Too narrow overflows
    // instead, and FitStage zooms the whole stage down until it fits.
    ...columns.map(
      (column) => `minmax(max-content, ${COLUMN_WEIGHT[column.key] ?? 1}fr)`,
    ),
  ].join(" ");

  const slot = (number: number) => {
    const row = byNumber.get(number);
    const gridRow = number + 1;
    if (row?.kind === "guess") {
      const fresh = freshGuess === number;
      return [
        <div
          key={`g-${number}`}
          role="rowheader"
          data-testid={`qassa-athar-row-${number}`}
          data-kind="guess"
          {...(row.correct ? { "data-correct": "true" } : {})}
          className={cn(
            "box-border flex min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl px-2.5 text-[23px] font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]",
            row.correct ? "bg-[var(--look-gold)]" : "bg-[var(--look-cream)]",
          )}
          style={{ gridRow, gridColumn: 2 }}
        >
          <TeamDot slot={slotOf(row.teamId)} size={15} />
          <bdi className="min-w-0 truncate">{row.nameAr}</bdi>
        </div>,
        ...row.cells.map((cell, index) => {
          const tone = qassaAtharCellTone(cell);
          return (
            <div
              key={`c-${number}-${cell.column}`}
              role="cell"
              data-testid={`qassa-athar-cell-${number}-${cell.column}`}
              data-verdict={cell.verdict}
              data-tone={tone}
              className={cn(
                "box-border flex min-w-0 items-center justify-between gap-1 rounded-xl pe-2 ps-2.5 text-[17px] font-bold",
                QASSA_ATHAR_TONE[tone],
                fresh && styles.flip,
              )}
              style={{
                gridRow,
                gridColumn: index + 3,
                ...(fresh
                  ? ({
                      animationDelay: `${index * QASSA_ATHAR_FLIP_STAGGER_MS}ms`,
                    } as CSSProperties)
                  : {}),
              }}
            >
              <span
                data-testid="qassa-athar-cell-label"
                className="whitespace-nowrap leading-[21px]"
              >
                {qassaAtharCellText(cell)}
              </span>
              <CellIcon cell={cell} />
              <span className="sr-only">
                {qassaAtharVerdictText(cell, columns)}
              </span>
            </div>
          );
        }),
      ];
    }
    if (row?.kind === "timeout") {
      return [
        <div
          key={`t-${number}`}
          role="row"
          data-testid={`qassa-athar-row-${number}`}
          data-kind="timeout"
          className="box-border flex min-w-0 items-center gap-2.5 rounded-xl bg-[color-mix(in_srgb,var(--look-on)_15%,transparent)] px-3 text-[20px] font-bold"
          style={{ gridRow, gridColumn: "2 / -1" }}
        >
          <TeamDot slot={slotOf(row.teamId)} size={15} />
          <bdi className="min-w-0 truncate">{teamName(row.teamId)}</bdi>
          <span className="flex-none font-medium text-[color:var(--look-on-soft)]">
            خلص وقتهم
          </span>
        </div>,
      ];
    }
    if (choosingTeamId && number === nextSlot) {
      return [
        <div
          key={`choose-${number}`}
          role="row"
          data-testid="qassa-athar-turn-row"
          className="box-border flex min-w-0 items-center gap-2.5 rounded-xl bg-[var(--look-cream)] px-3 text-[24px] font-normal text-[color:var(--look-ink)] shadow-[0_0_0_4px_var(--look-gold)] [font-family:var(--look-title-font)]"
          style={{ gridRow, gridColumn: "2 / -1" }}
        >
          <TeamDot slot={slotOf(choosingTeamId)} size={15} />
          <bdi className="min-w-0 truncate">
            {teamName(choosingTeamId)} يختارون...
          </bdi>
        </div>,
      ];
    }
    return [
      <div
        key={`e-${number}`}
        aria-hidden
        data-testid={`qassa-athar-empty-${number}`}
        className="box-border min-w-0 rounded-xl bg-[color-mix(in_srgb,var(--look-on)_12%,transparent)]"
        style={{ gridRow, gridColumn: "2 / -1" }}
      />,
    ];
  };

  return (
    <div
      role="table"
      aria-label="جدول التخمينات"
      data-testid="qassa-athar-table"
      data-rows={rows.length}
      className="grid h-full"
      style={{
        gridTemplateColumns: template,
        gridTemplateRows: `30px repeat(${SLOTS}, minmax(0, 1fr))`,
        gap: "6px 7px",
      }}
    >
      {["التخمين", ...columns.map((column) => column.labelAr)].map(
        (label, index) => (
          <div
            key={`h-${label}`}
            role="columnheader"
            className="min-w-0 truncate text-center text-[19px] font-bold leading-[30px] text-[color:var(--look-on-soft)]"
            style={{ gridRow: 1, gridColumn: index + 2 }}
          >
            {label}
          </div>
        ),
      )}
      {QASSA_ATHAR_POINT_GROUPS.map((group, index) => {
        const current = index === currentGroup;
        const passed = index < currentGroup;
        return (
          <div
            key={group.label}
            data-testid={`qassa-athar-group-${group.points}`}
            data-state={current ? "current" : passed ? "passed" : "future"}
            className={cn(
              "box-border flex min-w-0 items-center justify-center rounded-2xl text-center text-[21px] font-normal leading-[27px] [font-family:var(--look-title-font)]",
              current
                ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
                : "bg-[color-mix(in_srgb,var(--look-on)_15%,transparent)] text-[color:var(--look-lavender)]",
              passed && "line-through opacity-60",
            )}
            style={{
              gridRow: `${group.from + 1} / span ${group.to - group.from + 1}`,
              gridColumn: 1,
            }}
          >
            {group.points === 3 ? (
              <span>
                <span className="text-[34px] font-extrabold leading-[36px] [font-family:var(--look-number-font)]">
                  3
                </span>
                <br />
                نقاط
              </span>
            ) : (
              group.label
            )}
          </div>
        );
      })}
      {Array.from({ length: SLOTS }, (_unused, index) => slot(index + 1))}
    </div>
  );
}

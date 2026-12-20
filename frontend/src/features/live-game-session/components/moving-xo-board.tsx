"use client";

import type { CSSProperties } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  movingXoSymbol,
  type MovingXoBoardView,
} from "../match/moving-xo.presentation";
import styles from "./moving-xo.module.css";

/** The board's drawing space (Xo* reference screens). */
const VIEW_W = 496;
const VIEW_H = 500;
const CELL = 142;
const STEP = 164;
const ORIGIN = 9;

const NAVY = "hsl(var(--brand-navy))";
const GOLD = "hsl(var(--brand-gold))";
const COLOUR: Record<TeamSlot, string> = {
  "1": "hsl(var(--team-1-base))",
  "2": "hsl(var(--team-2-base))",
};

const cellX = (cell: number) => ORIGIN + STEP * (cell % 3);
const cellY = (cell: number) => ORIGIN + STEP * Math.floor(cell / 3);
const centreX = (cell: number) => cellX(cell) + CELL / 2;
const centreY = (cell: number) => cellY(cell) + CELL / 2;

const X_PATH = "M-28 -28L28 28M28 -28L-28 28";
const O_PATH = "M0 -31A31 31 0 1 1 -.1 -31Z";

/**
 * One mark, drawn as the reference draws it: a thick navy stroke under the
 * team's colour. X is the first team's (blue), O the second's (pink).
 */
function MarkStrokes({
  symbol,
  slot,
  className,
  style,
}: {
  symbol: "X" | "O";
  slot: TeamSlot;
  className?: string;
  style?: CSSProperties;
}) {
  const d = symbol === "X" ? X_PATH : O_PATH;
  return (
    <g
      className={className}
      style={style}
      fill="none"
      strokeLinecap="round"
      data-mark={symbol}
    >
      <path d={d} stroke={NAVY} strokeWidth={31} />
      <path d={d} stroke={COLOUR[slot]} strokeWidth={20} />
    </g>
  );
}

/** A team's mark on its own, beside its name or in a result row. */
export function MovingXoMark({
  symbol,
  slot,
  size = 30,
  className,
}: {
  symbol: "X" | "O";
  slot: TeamSlot;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="-46 -46 92 92"
      className={cn("flex-none", className)}
      data-testid="moving-xo-mark"
      data-mark={symbol}
    >
      <MarkStrokes symbol={symbol} slot={slot} />
    </svg>
  );
}

/** The mark a team plays and its colour, from the Match's team order. */
export function markOf(
  teamId: string | null | undefined,
  teams: ReadonlyArray<{ id: string }>,
): { symbol: "X" | "O"; slot: TeamSlot } | undefined {
  const symbol = movingXoSymbol(teamId, teams);
  if (!symbol || !teamId) return undefined;
  return { symbol, slot: teamIdentityOf(teamId, teams).slot };
}

/**
 * The 3×3 board, drawn the same on the room's screen and in a hand.
 *
 * A cell is white with a navy shadow; the mark that moves on the active
 * team's next move sits faded in a dashed lavender cell over «بتنتقل»; a cell
 * that may be played is gold and dashed, breathing; the winning line is gold.
 * When that same mark may also be kept, its cell is gold like the free ones, the
 * mark is drawn in full, and it sits over «ثبّتوها».
 * A move draws its dotted flight and the mark flying along it.
 *
 * With `onPlace` the free cells are buttons laid over the drawing; without
 * it nothing on the board can be pressed.
 */
export function MovingXoBoard({
  board,
  teams,
  ghostCell,
  goldCells = [],
  winningLine = [],
  move,
  onPlace,
  disabled = false,
  label = "لوحة إكس أو",
  className,
}: {
  board: MovingXoBoardView;
  teams: ReadonlyArray<{ id: string; name: string }>;
  /** The active team's oldest mark, which moves on its next move. */
  ghostCell?: number;
  /** Cells drawn gold and dashed: where the mark may go. */
  goldCells?: readonly number[];
  winningLine?: readonly number[];
  /**
   * The move just played: the mark flies from `from` (if any) to `to`. From a
   * cell to itself is a mark kept in place: it lands, nothing flies.
   */
  move?: { to: number; from: number | null };
  onPlace?: (cell: number) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  const interactive = Boolean(onPlace);
  const cells = board.cells.map((owner, cell) => ({
    owner,
    cell,
    mark: markOf(owner, teams),
    ghost: cell === ghostCell && Boolean(owner),
    gold: goldCells.includes(cell) && (!owner || cell === ghostCell),
    winning: winningLine.includes(cell),
  }));
  const flying = move ? cells[move.to] : undefined;
  const from = move && move.from !== move.to ? move.from : null;
  const path =
    move && from !== null
      ? (() => {
          const fx = centreX(from);
          const fy = centreY(from);
          const tx = centreX(move.to);
          const ty = centreY(move.to);
          // A curve bowed off the straight line, as the reference draws it.
          const mx = (fx + tx) / 2 + (ty - fy) * 0.45;
          const my = (fy + ty) / 2 - (tx - fx) * 0.45;
          return `M${fx} ${fy}Q${mx} ${my} ${tx} ${ty}`;
        })()
      : undefined;

  return (
    <div
      className={cn("relative h-full w-full", className)}
      style={{ containerType: "size" }}
    >
      <div
        role="grid"
        dir="ltr"
        aria-label={label}
        data-testid="moving-xo-board"
        className="absolute inset-0 m-auto"
        style={{
          width: `min(100cqw, calc(100cqh * ${VIEW_W / VIEW_H}))`,
          aspectRatio: `${VIEW_W} / ${VIEW_H}`,
        }}
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block size-full overflow-visible"
        >
          {cells.map(({ cell, ghost, gold, winning }) => {
            const x = cellX(cell);
            const y = cellY(cell);
            if (ghost && !gold) {
              return (
                <rect
                  key={cell}
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx={30}
                  fill="#F5F2FD"
                  stroke={NAVY}
                  strokeWidth={4.5}
                  strokeDasharray="13 12"
                />
              );
            }
            if (gold) {
              return (
                <g key={cell} className={styles.pk}>
                  <rect
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={30}
                    fill="#FBF3E0"
                    stroke={GOLD}
                    strokeWidth={9}
                  />
                  <rect
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={30}
                    fill="none"
                    stroke={NAVY}
                    strokeWidth={4.5}
                    strokeDasharray="13 12"
                  />
                </g>
              );
            }
            return (
              <g key={cell}>
                <rect
                  x={x + 7}
                  y={y + 9}
                  width={CELL}
                  height={CELL}
                  rx={30}
                  fill={NAVY}
                />
                <rect
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx={30}
                  fill={winning ? GOLD : "#FFFFFF"}
                  stroke={NAVY}
                  strokeWidth={5}
                />
              </g>
            );
          })}
          {cells.map(({ cell, mark, ghost, gold, winning }) => {
            if (!mark || cell === move?.to) return null;
            if (ghost) {
              // Leaving whatever they do: faded. Theirs to keep: in full.
              return (
                <g key={cell} {...(gold ? {} : { className: styles.gho })}>
                  <g
                    transform={`translate(${centreX(cell)} ${centreY(cell) - 14}) scale(0.82)`}
                    opacity={gold ? 1 : 0.6}
                  >
                    <MarkStrokes symbol={mark.symbol} slot={mark.slot} />
                  </g>
                </g>
              );
            }
            return (
              <g
                key={cell}
                transform={`translate(${centreX(cell)} ${centreY(cell)}) scale(1.08)`}
              >
                <MarkStrokes
                  symbol={mark.symbol}
                  slot={mark.slot}
                  {...(winning ? { className: styles.pk } : {})}
                />
              </g>
            );
          })}
          {cells.map(({ cell, ghost, gold }) =>
            ghost ? (
              <text
                key={cell}
                x={centreX(cell)}
                y={cellY(cell) + 127}
                direction="rtl"
                textAnchor="middle"
                fontSize={25}
                fontWeight={700}
                fill={NAVY}
                className="font-play"
              >
                {gold ? "ثبّتوها" : "بتنتقل"}
              </text>
            ) : null,
          )}
          {path && (
            <path
              data-move="flight"
              d={path}
              fill="none"
              stroke={NAVY}
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="2 16"
              className={styles.trail}
            />
          )}
          {move && flying?.mark && (
            <g
              data-move="landing"
              transform={`translate(${centreX(move.to)} ${centreY(move.to)}) scale(1.08)`}
            >
              <MarkStrokes
                symbol={flying.mark.symbol}
                slot={flying.mark.slot}
                className={from !== null ? styles.flyx : styles.boom}
                style={
                  from !== null
                    ? ({
                        "--a": `${(centreX(from) - centreX(move.to)) / 1.08}px`,
                        "--b": `${(centreY(from) - centreY(move.to)) / 1.08}px`,
                      } as CSSProperties)
                    : undefined
                }
              />
            </g>
          )}
        </svg>
        {cells.map(({ cell, owner, mark, ghost, gold, winning }) => {
          const legal = interactive && gold && !disabled;
          const name = mark
            ? `${teams.find((team) => team.id === owner)?.name ?? "فريق"}، ${
                mark.symbol === "X" ? "إكس" : "أو"
              }${
                ghost
                  ? gold
                    ? "، تنتقل أو تثبت مكانها"
                    : "، بتنتقل في الحركة الجاية"
                  : ""
              }`
            : gold
              ? "فاضية ومتاحة"
              : "فاضية";
          const shared = {
            role: "gridcell",
            "aria-label": `الخانة ${cell + 1}: ${name}`,
            "data-testid": `moving-xo-cell-${cell}`,
            "data-owner": owner ?? "empty",
            "data-expiring": ghost ? "true" : "false",
            "data-winning": winning ? "true" : "false",
            "data-legal": gold ? "true" : "false",
            style: {
              left: `${(cellX(cell) / VIEW_W) * 100}%`,
              top: `${(cellY(cell) / VIEW_H) * 100}%`,
              width: `${(CELL / VIEW_W) * 100}%`,
              height: `${(CELL / VIEW_H) * 100}%`,
            },
            className: cn(
              "absolute rounded-[21%] p-0",
              legal &&
                "cursor-pointer focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--brand-navy))]",
            ),
          } as const;
          return interactive ? (
            <button
              key={cell}
              type="button"
              {...shared}
              disabled={!legal}
              onClick={() => legal && onPlace?.(cell)}
            />
          ) : (
            <div key={cell} {...shared} />
          );
        })}
      </div>
    </div>
  );
}

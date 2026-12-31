"use client";

import { useOnePlayer } from "./button-lines";
import type { CSSProperties } from "react";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  movingXoSymbol,
  type MovingXoBoardView,
} from "../match/moving-xo.presentation";
import styles from "./moving-xo.module.css";

/** The board's drawing space: nine square tiles, the gaps between them open. */
const VIEW = 470;
const CELL = 144;
const STEP = 158;
const ORIGIN = 5;

const INK = "var(--look-ink)";
const COLOUR: Record<TeamSlot, string> = {
  "1": "hsl(var(--team-1-base))",
  "2": "hsl(var(--team-2-base))",
};

const cellX = (cell: number) => ORIGIN + STEP * (cell % 3);
const cellY = (cell: number) => ORIGIN + STEP * Math.floor(cell / 3);
const centreX = (cell: number) => cellX(cell) + CELL / 2;
const centreY = (cell: number) => cellY(cell) + CELL / 2;

/** A mark's own drawing: 110 wide, 124 tall, its feet on the bottom edge. */
const MARK_W = 110;
const MARK_H = 124;

/** A thick line in the team's colour with the drawing's ink around it. */
function Limb({ d, colour, width }: { d: string; colour: string; width: number }) {
  return (
    <>
      <path d={d} stroke={INK} strokeWidth={width + 9} />
      <path d={d} stroke={colour} strokeWidth={width} />
    </>
  );
}

function Eyes({ xs, y }: { xs: readonly [number, number]; y: number }) {
  return (
    <>
      {xs.map((x) => (
        <g key={x}>
          <circle cx={x} cy={y} r={10.5} fill="white" stroke={INK} strokeWidth={3.5} />
          <circle cx={x + 1.5} cy={y + 1} r={4.7} fill={INK} />
        </g>
      ))}
    </>
  );
}

/**
 * One mark, alive: an X with a face for the first team (blue), an O with
 * arms and legs for the second (pink). `packed` puts a small gold suitcase
 * beside its feet: it is the next one to leave.
 */
function LivingMark({
  symbol,
  slot,
  packed = false,
}: {
  symbol: "X" | "O";
  slot: TeamSlot;
  packed?: boolean;
}) {
  const colour = COLOUR[slot];
  return (
    <g
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-mark={symbol}
    >
      {symbol === "X" ? (
        <>
          <Limb d="M24 26L86 106M86 26L24 106" colour={colour} width={23} />
          <Eyes xs={[43, 67]} y={56} />
          <path d="M47 75q8 9 16 0" stroke={INK} strokeWidth={4} />
        </>
      ) : (
        <>
          <Limb d="M41 96v14M69 96v14" colour={colour} width={9} />
          <Limb d="M14 62L6 44M96 62L104 44" colour={colour} width={7} />
          <circle cx={55} cy={56} r={33} stroke={INK} strokeWidth={32} />
          <circle cx={55} cy={56} r={33} stroke={colour} strokeWidth={23} />
          <Eyes xs={[41, 69]} y={29} />
          <path d="M46 88q9 8 18 0" stroke={INK} strokeWidth={4} />
        </>
      )}
      {packed && (
        <g transform="translate(-16 80)">
          <path d="M17 13V7q0-3 3-3h8q3 0 3 3v6" stroke={INK} strokeWidth={4} />
          <rect
            x={4}
            y={12}
            width={40}
            height={28}
            rx={6}
            fill="var(--look-gold)"
            stroke={INK}
            strokeWidth={4}
          />
          <path
            d="M14 15v22M34 15v22"
            stroke="var(--look-gold-deep)"
            strokeWidth={4}
          />
        </g>
      )}
    </g>
  );
}

/** Stands a mark in a cell: centred, its feet `foot` below the middle. */
const standing = (cell: number, scale: number, foot: number) =>
  `translate(${centreX(cell) - (MARK_W / 2) * scale} ${
    centreY(cell) + foot - MARK_H * scale
  }) scale(${scale})`;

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
      viewBox="-7 0 124 124"
      className={cn("flex-none", className)}
      data-testid="moving-xo-mark"
      data-mark={symbol}
    >
      <LivingMark symbol={symbol} slot={slot} />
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

/** The gold corners that hold a mark in its cell once الحسم is on. */
function clampOf(cell: number): string {
  const x = centreX(cell);
  const y = centreY(cell);
  return [-1, 1]
    .flatMap((h) => [-1, 1].map((v) => [h, v] as const))
    .map(
      ([h, v]) =>
        `M${x + h * 64} ${y + v * 40}V${y + v * 50}Q${x + h * 64} ${y + v * 64} ${
          x + h * 50
        } ${y + v * 64}H${x + h * 40}`,
    )
    .join("");
}

/** The arc from one cell to another, and four points on it to hop through. */
function flightOf(
  from: number,
  to: number,
): { path: string; hops: CSSProperties } {
  const [ax, ay] = [centreX(from), centreY(from)];
  const [bx, by] = [centreX(to), centreY(to)];
  const [mx, my] = [(ax + bx) / 2, Math.min(ay, by) - 130];
  const at = (t: number) => {
    const u = 1 - t;
    return [
      u * u * ax + 2 * u * t * mx + t * t * bx - bx,
      u * u * ay + 2 * u * t * my + t * t * by - by,
    ];
  };
  const hops: Record<string, string> = {};
  [0, 0.25, 0.5, 0.75].forEach((t, index) => {
    const [x, y] = at(t);
    hops[`--x${index}`] = `${Math.round(x!)}px`;
    hops[`--y${index}`] = `${Math.round(y!)}px`;
  });
  return {
    path: `M${ax} ${ay}Q${mx} ${my} ${bx} ${by}`,
    hops: hops as CSSProperties,
  };
}

/**
 * The 3×3 board, drawn the same on the room's screen and in a hand: nine flat
 * tiles, and on them marks that are alive.
 *
 * The mark that moves on the active team's next move has its case packed and
 * cannot stand still, over «بتنتقل»; a cell that may be played is gold and
 * breathes. When that same mark may also be kept, its cell is gold like the
 * free ones and it stands over «ثبّتوها». A move is a hop along a dotted gold
 * arc, case in hand, out of a cell that keeps its trace. In الحسم gold corners
 * hold every mark where it is, and the winning three jump on gold while the
 * rest fade back.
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
  locked = false,
  lockedStill = false,
  move,
  tile = "cream",
  onPlace,
  disabled = false,
  label = "لوحة إكس أو",
  className,
}: {
  board: MovingXoBoardView;
  teams: ReadonlyArray<{ id: string; name: string }>;
  /** The active team's oldest mark, which moves on its next move. */
  ghostCell?: number;
  /** Cells drawn gold: where the mark may go. */
  goldCells?: readonly number[];
  winningLine?: readonly number[];
  /**
   * The move just played: the mark flies from `from` (if any) to `to`. From a
   * cell to itself is a mark kept in place: it lands, nothing flies. `still`
   * draws it already landed, on a screen that opened after it was played.
   */
  move?: { to: number; from: number | null; still?: boolean };
  /** الحسم: every mark is held in its place. */
  locked?: boolean;
  /** It was already locked when this screen opened. */
  lockedStill?: boolean;
  /** The tiles' own colour: lavender on a cream phone, cream anywhere else. */
  tile?: "cream" | "lavender";
  onPlace?: (cell: number) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  const one = useOnePlayer();
  const interactive = Boolean(onPlace);
  const cells = board.cells.map((owner, cell) => ({
    owner,
    cell,
    mark: markOf(owner, teams),
    ghost: cell === ghostCell && Boolean(owner),
    gold: goldCells.includes(cell) && (!owner || cell === ghostCell),
    winning: winningLine.includes(cell),
  }));
  const landing = move ? cells[move.to] : undefined;
  const from = move && move.from !== move.to ? move.from : null;
  const flies = from !== null && !move?.still;
  const flight = move && from !== null ? flightOf(from, move.to) : undefined;
  const tileFill =
    tile === "lavender" ? "var(--look-lavender-soft)" : "var(--look-cream)";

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
          width: "min(100cqw, 100cqh)",
          aspectRatio: "1",
        }}
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          className="block size-full overflow-visible"
        >
          {cells.map(({ cell, owner, gold, winning }) => {
            const x = cellX(cell);
            const y = cellY(cell);
            return (
              <g key={cell}>
                <rect
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  rx={28}
                  fill={gold || winning ? "var(--look-gold)" : tileFill}
                />
                {(gold || winning) && (
                  <rect
                    x={x + 9}
                    y={y + 9}
                    width={CELL - 18}
                    height={CELL - 18}
                    rx={20}
                    fill={
                      winning
                        ? "var(--look-gold-deep)"
                        : "color-mix(in srgb, var(--look-gold) 42%, white)"
                    }
                    className={gold ? styles.open : undefined}
                  />
                )}
                {locked && owner && !winning && (
                  <path
                    data-locked="true"
                    data-still={lockedStill ? "true" : "false"}
                    d={clampOf(cell)}
                    fill="none"
                    stroke="var(--look-gold-deep)"
                    strokeWidth={11}
                    strokeLinecap="round"
                    className={lockedStill ? undefined : styles.clamp}
                    style={{ animationDelay: `${200 + cell * 70}ms` }}
                  />
                )}
              </g>
            );
          })}
          {flight && from !== null && (
            <>
              {/* Where it stood: the trace it leaves behind. */}
              <ellipse
                data-left={from}
                cx={centreX(from)}
                cy={centreY(from) + 52}
                rx={38}
                ry={9}
                fill="var(--look-ink)"
                opacity={0.16}
              />
              <path
                data-move="flight"
                d={flight.path}
                fill="none"
                stroke="var(--look-gold-deep)"
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray="1 17"
                className={move?.still ? undefined : styles.trail}
              />
            </>
          )}
          {cells.map(({ cell, mark, ghost, winning }) => {
            if (!mark || cell === move?.to) return null;
            return (
              <g
                key={cell}
                data-cell={cell}
                {...(ghost ? { "data-packed": "true" } : {})}
                transform={ghost ? standing(cell, 0.88, 47) : standing(cell, 1, 62)}
                opacity={winningLine.length > 0 && !winning ? 0.45 : 1}
              >
                <g
                  className={cn(ghost && styles.fidget, winning && styles.joy)}
                  style={
                    winning
                      ? { animationDelay: `${winningLine.indexOf(cell) * 110}ms` }
                      : undefined
                  }
                >
                  <LivingMark symbol={mark.symbol} slot={mark.slot} packed={ghost} />
                </g>
              </g>
            );
          })}
          {cells.map(({ cell, ghost, gold }) =>
            ghost ? (
              <g key={cell}>
                <rect
                  x={centreX(cell) - 52}
                  y={cellY(cell) + CELL - 39}
                  width={104}
                  height={34}
                  rx={17}
                  fill="var(--look-ink)"
                />
                <text
                  x={centreX(cell)}
                  y={cellY(cell) + CELL - 14}
                  direction="rtl"
                  textAnchor="middle"
                  fontSize={25}
                  fill="white"
                  className="[font-family:var(--look-title-font)]"
                >
                  {gold ? (one ? "ثبّتها" : "ثبّتوها") : "بتنتقل"}
                </text>
              </g>
            ) : null,
          )}
          {move && landing?.mark && (
            <g
              data-move="landing"
              data-flying={flies ? "true" : "false"}
              transform={standing(move.to, 1, 62)}
            >
              <g
                className={
                  move.still ? undefined : flies ? styles.fly : styles.land
                }
                style={flies ? flight?.hops : undefined}
              >
                <LivingMark symbol={landing.mark.symbol} slot={landing.mark.slot} />
                {flies && (
                  <g data-packed="true" className={styles.unpack}>
                    <LivingMark
                      symbol={landing.mark.symbol}
                      slot={landing.mark.slot}
                      packed
                    />
                  </g>
                )}
              </g>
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
              left: `${(cellX(cell) / VIEW) * 100}%`,
              top: `${(cellY(cell) / VIEW) * 100}%`,
              width: `${(CELL / VIEW) * 100}%`,
              height: `${(CELL / VIEW) * 100}%`,
            },
            className: cn(
              "absolute rounded-[19%] p-0",
              legal &&
                "cursor-pointer focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--look-ink)]",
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

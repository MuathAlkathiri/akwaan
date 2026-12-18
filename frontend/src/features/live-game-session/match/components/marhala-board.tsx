"use client";

import type { CSSProperties } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  MARHALA_BOARD,
  MARHALA_FINISH_POSITION,
  MARHALA_LADDER_MS,
  MARHALA_ROW_LENGTH,
  MARHALA_SLIDE_MS,
  MARHALA_START_POSITION,
  marhalaRoutes,
  type MarhalaRoute,
} from "../marhala.presentation";
import { TeamMascot } from "./stage/team-mascot";
import styles from "./marhala-stage.module.css";

const NAVY = "#1B173B";
const GREEN = "#5FD6A0";
const CORAL = "#FF7B6B";
const GOLD = "#D9B168";
const SLATE = "#4A5468";
const FONT = "Google Sans, sans-serif";

/** Horizontal distance between two stations, and the rows' height. */
const STEP_X = 150;
const ROW_Y = 214;
const LAST_X = STEP_X * (MARHALA_ROW_LENGTH - 1);
const BOTTOM_Y = ROW_Y * 2;

/** A hop between stations on the room's screen. */
export const MARHALA_HOP_MS = 280;

export interface MarhalaBoardTeam {
  id: string;
  slot: TeamSlot;
}

/**
 * A station's centre in the board's own units. The start is at the bottom on
 * the right (Arabic reading order), the path snakes up, and the finish is at
 * the top on the left.
 */
export function marhalaStationPoint(position: number): { x: number; y: number } {
  const index =
    Math.min(Math.max(position, MARHALA_START_POSITION), MARHALA_FINISH_POSITION) -
    1;
  const row = Math.floor(index / MARHALA_ROW_LENGTH);
  const offset = index % MARHALA_ROW_LENGTH;
  const fromStart = row % 2 === 0 ? offset : MARHALA_ROW_LENGTH - 1 - offset;
  return { x: LAST_X - STEP_X * fromStart, y: BOTTOM_Y - ROW_Y * row };
}

function linkEnds(route: Pick<MarhalaRoute, "from" | "to">) {
  const a = marhalaStationPoint(route.from);
  const b = marhalaStationPoint(route.to);
  const sx = Math.sign(b.x - a.x);
  const sy = Math.sign(b.y - a.y);
  const start = { x: a.x + sx * 24, y: a.y + sy * 42 };
  const end = { x: b.x - sx * 24, y: b.y - sy * 42 };
  const length = Math.round(Math.hypot(end.x - start.x, end.y - start.y));
  const angle =
    Math.round(
      ((Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI) * 10,
    ) / 10;
  return { start, end, length, angle };
}

const TRACK = MARHALA_BOARD.map((tile, index) => {
  const point = marhalaStationPoint(tile.position);
  return `${index === 0 ? "M" : "L"}${point.x} ${point.y}`;
}).join("");

/** The small arrows on the track, half way between two stations. */
const CHEVRONS = MARHALA_BOARD.slice(0, -1).map((tile) => {
  const a = marhalaStationPoint(tile.position);
  const b = marhalaStationPoint(tile.position + 1);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  if (a.y === b.y) {
    const d = Math.sign(b.x - a.x);
    return `M${mx - d * 5} ${my + 9}L${mx + d * 6} ${my}L${mx - d * 5} ${my - 9}`;
  }
  return `M${mx - 9} ${my + 5}L${mx} ${my - 6}L${mx + 9} ${my + 5}`;
});

function Slide({ route }: { route: MarhalaRoute }) {
  const { start, length: l, angle } = linkEnds(route);
  const curve = `M0 0C${Math.round(0.2 * l)} 0 ${Math.round(0.25 * l)} -12 ${Math.round(l / 2)} 0S${Math.round(0.8 * l)} 0 ${l} 0`;
  const count = Math.floor(l / 44) - 1;
  const first = (l - (count - 1) * 44) / 2 - 5;
  const chevrons = Array.from(
    { length: Math.max(0, count) },
    (_unused, index) => `M${Math.round(first + index * 44)} -9l10 9-10 9`,
  ).join("");
  return (
    <g
      fill="none"
      transform={`translate(${start.x} ${start.y}) rotate(${angle})`}
      data-route={`trap-${route.from}-${route.to}`}
    >
      <path d={curve} stroke={NAVY} strokeWidth={46} />
      <path d={curve} stroke={CORAL} strokeWidth={35} />
      <path
        d={chevrons}
        stroke={NAVY}
        strokeWidth={5.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function Ladder({ route }: { route: MarhalaRoute }) {
  const { start, length: l, angle } = linkEnds(route);
  const rails = `M0 -18H${l}M0 18H${l}`;
  const rungs = Array.from(
    { length: Math.max(0, Math.floor((l - 14) / 21) + 1) },
    (_unused, index) => `M${14 + index * 21} -18v36`,
  ).join("");
  return (
    <g
      fill="none"
      transform={`translate(${start.x} ${start.y}) rotate(${angle})`}
      data-route={`boost-${route.from}-${route.to}`}
    >
      <path d={rails} stroke={NAVY} strokeWidth={16} />
      <path d={rungs} stroke={NAVY} strokeWidth={15} />
      <path d={rails} stroke={GREEN} strokeWidth={8} />
      <path d={rungs} stroke={GREEN} strokeWidth={7} />
    </g>
  );
}

function Station({
  position,
  destination,
}: {
  position: number;
  destination: number;
}) {
  const { x, y } = marhalaStationPoint(position);
  const label = { direction: "rtl", textAnchor: "middle", fontFamily: FONT, fontWeight: 700 } as const;
  if (position === MARHALA_FINISH_POSITION) {
    return (
      <g data-station={position} data-kind="finish">
        <rect x={x - 51} y={y - 49} width={112} height={112} rx={26} fill={NAVY} />
        <rect x={x - 56} y={y - 56} width={112} height={112} rx={26} fill={GOLD} stroke={NAVY} strokeWidth={5} />
        <path
          transform={`translate(${x} ${y})`}
          d="M0.0 -36.0L7.6 -18.4L26.6 -16.7L12.2 -4.0L16.5 14.7L0.0 4.9L-16.5 14.7L-12.2 -4.0L-26.6 -16.7L-7.6 -18.4Z"
          fill="#FFFFFF"
          stroke={NAVY}
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <text x={x} y={y + 43} {...label} fontSize={22} fill={NAVY}>
          النهاية
        </text>
      </g>
    );
  }
  const up = destination > position;
  const down = destination < position;
  const fill = up ? GREEN : down ? CORAL : "#FFFFFF";
  return (
    <g data-station={position} data-kind={up ? "boost" : down ? "trap" : "normal"}>
      <rect x={x - 45} y={y - 43} width={100} height={100} rx={26} fill={NAVY} />
      <rect x={x - 50} y={y - 50} width={100} height={100} rx={26} fill={fill} stroke={NAVY} strokeWidth={5} />
      {position === MARHALA_START_POSITION ? (
        <>
          <text x={x} y={y + 4} {...label} fontSize={44} fill={NAVY}>
            {position}
          </text>
          <text x={x} y={y + 33} {...label} fontSize={23} fill={SLATE}>
            البداية
          </text>
        </>
      ) : up || down ? (
        <>
          <text x={x} y={y + 3} {...label} fontSize={44} fill={NAVY}>
            {position}
          </text>
          <path
            d={
              up
                ? `M${x - 22} ${y + 37}v-20M${x - 31} ${y + 25}l8.5-8.5 8.5 8.5`
                : `M${x - 22} ${y + 17}v20M${x - 31} ${y + 28}l8.5 8.5 8.5-8.5`
            }
            fill="none"
            stroke={NAVY}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x={x + 14} y={y + 37} {...label} fontSize={30} fill={NAVY}>
            {destination}
          </text>
        </>
      ) : (
        <text x={x} y={y + 18} {...label} fontSize={50} fill={NAVY}>
          {position}
        </text>
      )}
    </g>
  );
}

/** How a team's token is travelling right now. */
export type MarhalaTokenMotion = "hop" | "ladder" | "slide";

/**
 * The المرحلة board as the room's screen draws it: 21 stations on a white
 * track that snakes from the start (bottom right) to the gold finish (top
 * left), the two ladders and four slides drawn diagonally between rows, and
 * each team's character standing on its station.
 *
 * Presentation only. Where a token stands is the caller's (the server's
 * position, or the replay's frame of a resolved turn); the board draws it.
 */
export function MarhalaBoard({
  teams,
  positions,
  activeTeamId,
  candidates = [],
  movingTeamId,
  motion,
  trail,
  route,
  reducedMotion = false,
  className,
}: {
  teams: readonly MarhalaBoardTeam[];
  positions: Readonly<Record<string, number>>;
  /** The team in play: its character bounces. */
  activeTeamId?: string;
  /** The stations the active team could reach, ringed in gold. */
  candidates?: readonly number[];
  movingTeamId?: string;
  motion?: MarhalaTokenMotion;
  /** Stations hopped so far this move, for the dashed trail. */
  trail?: readonly number[];
  /** The ladder or slide being taken, lit gold under it. */
  route?: Pick<MarhalaRoute, "from" | "to">;
  reducedMotion?: boolean;
  className?: string;
}) {
  const routes = marhalaRoutes();
  const slides = routes.filter((entry) => entry.kind === "trap");
  const ladders = routes.filter((entry) => entry.kind === "boost");
  const lit = route ? linkEnds(route) : undefined;
  return (
    <svg
      role="img"
      aria-label="لوحة المرحلة"
      data-testid="marhala-board"
      viewBox="-74 -136 1050 626"
      preserveAspectRatio="xMidYMid meet"
      className={cn("absolute inset-0 size-full", className)}
    >
      <path d={TRACK} transform="translate(5 7)" fill="none" stroke={NAVY} strokeWidth={40} strokeLinejoin="round" />
      <path d={TRACK} fill="none" stroke={NAVY} strokeWidth={44} strokeLinejoin="round" />
      <path d={TRACK} fill="none" stroke="#FFFFFF" strokeWidth={34} strokeLinejoin="round" />
      {CHEVRONS.map((d) => (
        <path key={d} d={d} fill="none" stroke={NAVY} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {lit && (
        <path
          data-testid="marhala-route-lit"
          d={`M${lit.start.x} ${lit.start.y}L${lit.end.x} ${lit.end.y}`}
          stroke={GOLD}
          strokeWidth={74}
          strokeLinecap="round"
          opacity={0.85}
        />
      )}
      {slides.map((entry) => (
        <Slide key={entry.from} route={entry} />
      ))}
      {ladders.map((entry) => (
        <Ladder key={entry.from} route={entry} />
      ))}
      {MARHALA_BOARD.map((tile) => (
        <Station key={tile.position} position={tile.position} destination={tile.destination} />
      ))}
      {candidates.map((station) => {
        const { x, y } = marhalaStationPoint(station);
        return (
          <rect
            key={`candidate-${station}`}
            data-testid={`marhala-candidate-${station}`}
            x={x - 62}
            y={y - 62}
            width={124}
            height={124}
            rx={36}
            fill="none"
            stroke={GOLD}
            strokeWidth={9}
            className={cn(!reducedMotion && styles.ring)}
          />
        );
      })}
      {trail && trail.length > 1 &&
        trail.slice(1).map((station, index) => {
          const a = marhalaStationPoint(trail[index]!);
          const b = marhalaStationPoint(station);
          const midX = (a.x + b.x) / 2;
          const top = Math.min(a.y, b.y) - 58;
          return (
            <path
              key={`trail-${station}`}
              d={`M${a.x} ${a.y - 58}Q${midX} ${top - 62} ${b.x} ${b.y - 58}`}
              fill="none"
              stroke={NAVY}
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray="2 15"
            />
          );
        })}
      {teams.map((team) => {
        const position = positions[team.id] ?? MARHALA_START_POSITION;
        const { x, y } = marhalaStationPoint(position);
        const moving = team.id === movingTeamId ? motion : undefined;
        const duration =
          reducedMotion || !moving
            ? 0
            : moving === "ladder"
              ? MARHALA_LADDER_MS
              : moving === "slide"
                ? MARHALA_SLIDE_MS
                : MARHALA_HOP_MS;
        const style: CSSProperties = {
          transform: `translate(${x - (team.slot === "1" ? 14 : 86)}px, ${y - 136}px)`,
          transition: duration
            ? `transform ${duration}ms ${moving === "hop" ? "ease-out" : "ease-in-out"}`
            : undefined,
        };
        return (
          <g
            key={team.id}
            data-testid={`marhala-token-${team.id}`}
            data-position={position}
            data-team-slot={team.slot}
            style={style}
          >
            <g
              className={cn(
                !reducedMotion &&
                  (moving === "hop"
                    ? styles.hopOnce
                    : team.id === activeTeamId && !moving
                      ? styles.hopp
                      : undefined),
              )}
              key={moving === "hop" ? `hop-${position}` : "still"}
            >
              <svg x={0} y={0} width={99} height={108} viewBox="0 0 120 130" overflow="visible">
                <TeamMascot slot={team.slot} />
              </svg>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

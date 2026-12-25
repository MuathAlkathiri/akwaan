"use client";

import { useMemo, type CSSProperties } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  MARHALA_BOARD_SPEC,
  MARHALA_LADDER_MS,
  MARHALA_SLIDE_MS,
  MARHALA_START_POSITION,
  marhalaBoardTiles,
  marhalaRoutes,
  type MarhalaBoardSpec,
  type MarhalaRoute,
} from "../marhala.presentation";
import { TeamMascot } from "./stage/team-mascot";
import styles from "./marhala-stage.module.css";

const INK = "var(--look-ink)";
const GOLD = "var(--look-gold)";
const FLOOR_LINE = "var(--look-lavender-soft)";

/** Horizontal distance between two stations, and the rows' height. */
const STEP_X = 150;
const ROW_Y = 214;

/** How far above a station's centre its floor's top lies, and its height. */
const FLOOR_UP = 30;
const FLOOR_HEIGHT = 74;
/** From an end station's centre to the end of its floor. */
const FLOOR_END = 72;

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
export function marhalaStationPoint(
  position: number,
  spec: MarhalaBoardSpec = MARHALA_BOARD_SPEC,
): { x: number; y: number } {
  const index =
    Math.min(Math.max(position, MARHALA_START_POSITION), spec.length) - 1;
  const row = Math.floor(index / spec.rowLength);
  const offset = index % spec.rowLength;
  const fromStart = row % 2 === 0 ? offset : spec.rowLength - 1 - offset;
  return {
    x: STEP_X * (spec.rowLength - 1 - fromStart),
    y: ROW_Y * (rowCount(spec) - 1 - row),
  };
}

function rowCount(spec: MarhalaBoardSpec): number {
  return Math.ceil(spec.length / spec.rowLength);
}

/** A ladder or slide runs from the top of one floor to the top of the other. */
function linkEnds(
  route: Pick<MarhalaRoute, "from" | "to">,
  spec: MarhalaBoardSpec,
) {
  const a = marhalaStationPoint(route.from, spec);
  const b = marhalaStationPoint(route.to, spec);
  return {
    start: { x: a.x, y: a.y - FLOOR_UP },
    end: { x: b.x, y: b.y - FLOOR_UP },
  };
}

const r = Math.round;

/** The slide's own curve: off its floor, down, and out along the lower one. */
function slidePath(
  route: Pick<MarhalaRoute, "from" | "to">,
  spec: MarhalaBoardSpec,
) {
  const { start, end } = linkEnds(route, spec);
  const w = start.x - end.x;
  return `M${start.x} ${start.y}C${r(start.x - w * 0.45)} ${start.y + 6} ${r(end.x + w * 0.42)} ${end.y - 15} ${end.x} ${end.y - 3}`;
}

/** Everything about a board that does not change while it is played on. */
function drawBoard(spec: MarhalaBoardSpec) {
  const tiles = marhalaBoardTiles(spec);
  const floors = Array.from({ length: rowCount(spec) }, (_unused, row) => {
    const points = tiles
      .filter((tile) => tile.row === row + 1)
      .map((tile) => marhalaStationPoint(tile.position, spec));
    const xs = points.map((point) => point.x);
    const left = Math.min(...xs) - FLOOR_END;
    const right = Math.max(...xs) + FLOOR_END;
    const top = points[0]!.y - FLOOR_UP;
    // The lit edge drips along its underside, two drips to a station.
    const drips = r((right - left) / 52);
    const step = (right - left) / drips;
    const edge = Array.from({ length: drips }, (_n, index) => {
      const depth = [11, 5, 14, 8][index % 4]!;
      return `q${(-step / 4).toFixed(1)} ${depth} ${(-step / 2).toFixed(1)} ${depth}t${(-step / 2).toFixed(1)} -${depth}`;
    }).join("");
    return {
      left,
      right,
      top,
      light: `M${left} ${top + 14}a14 14 0 0 1 14 -14H${right - 14}a14 14 0 0 1 14 14V${top + 19}${edge}z`,
    };
  });
  // A lift at every row's end carries the path to the next floor.
  const lifts = tiles
    .filter(
      (tile) =>
        tile.position % spec.rowLength === 0 && tile.position < spec.length,
    )
    .map((tile) => {
      const { x, y } = marhalaStationPoint(tile.position, spec);
      return {
        x,
        bottom: y - FLOOR_UP,
        top: y - FLOOR_UP - ROW_Y + FLOOR_HEIGHT - 8,
      };
    });
  const width = STEP_X * (spec.rowLength - 1) + 150;
  const height = ROW_Y * (rowCount(spec) - 1) + 198;
  return {
    tiles,
    floors,
    lifts,
    routes: marhalaRoutes(tiles),
    viewBox: `-74 -136 ${width} ${height}`,
  };
}

function Lift({ x, top, bottom }: { x: number; top: number; bottom: number }) {
  const chevrons = [0, 1, 2].map((index) => bottom - 26 - index * 34);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d={`M${x - 56} ${top}V${bottom}M${x + 56} ${top}V${bottom}`}
        stroke="var(--look-lavender)"
        strokeOpacity={0.55}
        strokeWidth={7}
      />
      {chevrons.map((y, index) => (
        <path
          key={y}
          className={styles.lift}
          style={{ animationDelay: `${index * 0.25}s` }}
          d={`M${x - 19} ${y}l19 -17 19 17`}
          stroke={GOLD}
          strokeWidth={9}
        />
      ))}
    </g>
  );
}

function Slide({
  route,
  spec,
}: {
  route: MarhalaRoute;
  spec: MarhalaBoardSpec;
}) {
  const curve = slidePath(route, spec);
  return (
    <g
      fill="none"
      strokeLinecap="round"
      data-route={`trap-${route.from}-${route.to}`}
    >
      <path d={curve} stroke="var(--slide-edge)" strokeWidth={41} />
      <path d={curve} stroke="var(--slide)" strokeWidth={26} />
      <path
        d={curve}
        stroke="var(--slide-light)"
        strokeWidth={8}
        strokeDasharray="9 27"
      />
    </g>
  );
}

function Ladder({
  route,
  spec,
}: {
  route: MarhalaRoute;
  spec: MarhalaBoardSpec;
}) {
  const { start, end } = linkEnds(route, spec);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const dx = (end.x - start.x) / length;
  const dy = (end.y - start.y) / length;
  // Across the ladder, half its width.
  const nx = -dy * 21;
  const ny = dx * 21;
  // It leans a little past the floor it reaches.
  const top = { x: end.x + dx * 24, y: end.y + dy * 24 };
  const count = Math.floor(length / 29);
  const rungs = Array.from({ length: Math.max(0, count - 1) }, (_u, index) => {
    const at = ((index + 1) * length) / count;
    const x = start.x + dx * at;
    const y = start.y + dy * at;
    return `M${r(x + nx)} ${r(y + ny)}L${r(x - nx)} ${r(y - ny)}`;
  }).join("");
  const rails = `M${r(start.x + nx)} ${r(start.y + ny)}L${r(top.x + nx)} ${r(top.y + ny)}M${r(start.x - nx)} ${r(start.y - ny)}L${r(top.x - nx)} ${r(top.y - ny)}`;
  return (
    <g
      fill="none"
      strokeLinecap="round"
      data-route={`boost-${route.from}-${route.to}`}
    >
      <path d={rungs} stroke="var(--ladder-light)" strokeWidth={10} />
      <path d={rails} stroke="var(--ladder)" strokeWidth={14} />
    </g>
  );
}

/**
 * A station: its number on the floor it belongs to. A ladder's or a slide's
 * foot is capped in its colour and says where it leads; one the team could
 * reach becomes a lit sign with an arrow over it.
 */
function Station({
  position,
  destination,
  spec,
  reachable,
  reducedMotion,
}: {
  position: number;
  destination: number;
  spec: MarhalaBoardSpec;
  reachable: boolean;
  reducedMotion: boolean;
}) {
  const { x, y } = marhalaStationPoint(position, spec);
  const finish = position === spec.length;
  const start = position === MARHALA_START_POSITION;
  const up = !finish && destination > position;
  const down = !finish && destination < position;
  const top = y - FLOOR_UP;
  const ink = reachable ? INK : "var(--look-on)";
  const name = {
    direction: "rtl",
    textAnchor: "middle",
    fontWeight: 700,
    className: styles.name,
  } as const;
  return (
    <g
      data-station={position}
      data-kind={finish ? "finish" : up ? "boost" : down ? "trap" : "normal"}
    >
      {finish && (
        <g>
          <path
            d={`M${x + 40} ${top}V${top - 100}`}
            stroke="var(--look-cream)"
            strokeWidth={10}
            strokeLinecap="round"
          />
          <path
            d={`M${x + 36} ${top - 98}h-86l20 28 -20 28h86z`}
            fill={GOLD}
            stroke={GOLD}
            strokeWidth={4}
            strokeLinejoin="round"
          />
          <path
            transform={`translate(${x + 5} ${top - 70})`}
            d="M0-18L5-6 18-5 8 3 11 16 0 9-11 16-8 3-18-5-5-6Z"
            fill={INK}
          />
        </g>
      )}
      {(up || down) && (
        <rect
          x={x - 46}
          y={top - 5}
          width={92}
          height={19}
          rx={9.5}
          fill={up ? "var(--ladder)" : "var(--slide)"}
        />
      )}
      {reachable && (
        <>
          <rect
            data-testid={`marhala-candidate-${position}`}
            x={x - 62}
            y={top + 6}
            width={124}
            height={66}
            rx={20}
            fill={
              up ? "var(--ladder-light)" : down ? "var(--slide-light)" : GOLD
            }
          />
          <path
            d={`M${x - 20} ${top - 38}h40l-20 25z`}
            fill={GOLD}
            className={cn(!reducedMotion && styles.point)}
          />
        </>
      )}
      {finish || start ? (
        <text x={x} y={top + 57} {...name} fontSize={30} fill={ink}>
          {finish ? (
            "النهاية"
          ) : (
            <>
              البداية <tspan className={styles.number}>{position}</tspan>
            </>
          )}
        </text>
      ) : up || down ? (
        <>
          <text
            x={x + 27}
            y={top + 59}
            textAnchor="middle"
            className={styles.number}
            fontSize={39}
            fill={ink}
          >
            {position}
          </text>
          <path
            d={
              up
                ? `M${x - 7} ${top + 55}v-22M${x - 16} ${top + 41}l9-9 9 9`
                : `M${x - 7} ${top + 33}v22M${x - 16} ${top + 47}l9 9 9-9`
            }
            fill="none"
            stroke={
              reachable
                ? INK
                : up
                  ? "var(--ladder-light)"
                  : "var(--slide-light)"
            }
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x={x - 37}
            y={top + 56}
            textAnchor="middle"
            className={styles.number}
            fontSize={29}
            fill={
              reachable
                ? INK
                : up
                  ? "var(--ladder-light)"
                  : "var(--slide-light)"
            }
          >
            {destination}
          </text>
        </>
      ) : (
        <text
          x={x}
          y={top + 59}
          textAnchor="middle"
          className={styles.number}
          fontSize={reachable ? 46 : 39}
          fill={ink}
        >
          {position}
        </text>
      )}
    </g>
  );
}

/** How a team's token is travelling right now. */
export type MarhalaTokenMotion = "hop" | "ladder" | "slide";

/**
 * The المرحلة board as the room's screen draws it: three floors of a building,
 * a lift at the end of each, from the start (bottom right) to the gold flag
 * (top left). Ladders and slides lean between the floors, and each team's
 * character stands on its station.
 *
 * Presentation only. Where a token stands is the caller's (the server's
 * position, or the replay's frame of a resolved turn); the board draws it.
 */
export function MarhalaBoard({
  spec = MARHALA_BOARD_SPEC,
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
  /** A board of another size; the Match's own without it. */
  spec?: MarhalaBoardSpec;
  teams: readonly MarhalaBoardTeam[];
  positions: Readonly<Record<string, number>>;
  /** The team in play: its character bounces. */
  activeTeamId?: string;
  /** The stations the active team could reach, lit as signs. */
  candidates?: readonly number[];
  movingTeamId?: string;
  motion?: MarhalaTokenMotion;
  /** Stations hopped so far this move, for the dotted trail. */
  trail?: readonly number[];
  /** The ladder or slide being taken, lit gold under it. */
  route?: Pick<MarhalaRoute, "from" | "to">;
  reducedMotion?: boolean;
  className?: string;
}) {
  const { tiles, floors, lifts, routes, viewBox } = useMemo(
    () => drawBoard(spec),
    [spec],
  );
  const slides = routes.filter((entry) => entry.kind === "trap");
  const ladders = routes.filter((entry) => entry.kind === "boost");
  const litEnds = route ? linkEnds(route, spec) : undefined;
  const lit =
    route && litEnds
      ? route.to < route.from
        ? slidePath(route, spec)
        : `M${litEnds.start.x} ${litEnds.start.y}L${litEnds.end.x} ${litEnds.end.y}`
      : undefined;
  return (
    <svg
      role="img"
      aria-label="لوحة المرحلة"
      data-testid="marhala-board"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={cn("absolute inset-0 size-full", styles.board, className)}
    >
      {lifts.map((lift) => (
        <Lift key={`${lift.x}:${lift.top}`} {...lift} />
      ))}
      {lit && (
        <path
          data-testid="marhala-route-lit"
          d={lit}
          fill="none"
          stroke={GOLD}
          strokeWidth={66}
          strokeLinecap="round"
        />
      )}
      {slides.map((entry) => (
        <Slide key={entry.from} route={entry} spec={spec} />
      ))}
      {ladders.map((entry) => (
        <Ladder key={entry.from} route={entry} spec={spec} />
      ))}
      {floors.map((floor) => (
        <g key={floor.top}>
          <rect
            x={floor.left}
            y={floor.top}
            width={floor.right - floor.left}
            height={FLOOR_HEIGHT}
            rx={20}
            fill="var(--floor)"
          />
          <path d={floor.light} fill={FLOOR_LINE} />
        </g>
      ))}
      {tiles.map((tile) => (
        <Station
          key={tile.position}
          position={tile.position}
          destination={tile.destination}
          spec={spec}
          reachable={candidates.includes(tile.position)}
          reducedMotion={reducedMotion}
        />
      ))}
      {trail &&
        trail.length > 1 &&
        trail.slice(1).map((station, index) => {
          const a = marhalaStationPoint(trail[index]!, spec);
          const b = marhalaStationPoint(station, spec);
          const midX = (a.x + b.x) / 2;
          const top = Math.min(a.y, b.y) - 58;
          return (
            <path
              key={`trail-${station}`}
              d={`M${a.x} ${a.y - 58}Q${midX} ${top - 62} ${b.x} ${b.y - 58}`}
              fill="none"
              stroke="var(--look-cream)"
              strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray="1 17"
            />
          );
        })}
      {teams.map((team) => {
        const position = positions[team.id] ?? MARHALA_START_POSITION;
        const { x, y } = marhalaStationPoint(position, spec);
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
              <svg
                x={0}
                y={0}
                width={99}
                height={108}
                viewBox="0 0 120 130"
                overflow="visible"
              >
                <TeamMascot slot={team.slot} />
              </svg>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

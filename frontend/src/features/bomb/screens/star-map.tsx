"use client";

import { useEffect, useRef } from "react";
import {
  BombMark,
  BoomMark,
} from "@/features/live-game-session/match/components/stage/bomb-dial";
import { REGIONS, REGION_KEYS, STARS, isRegion, type Place } from "../regions";
import { sounds } from "../sound";
import styles from "../bomb.module.css";
import { isStill } from "./turn-screen";

/** Off to the side: the bomb is with somebody, and nobody knows where. */
const UNKNOWN = { x: 322, y: 34 };
const FLIGHT = 480;

const starOf = (region: Place) => (isRegion(region) ? STARS[region] : UNKNOWN);

/**
 * One star for each region, no borders, and only the hops the server told.
 * `onArrived` hears how many of them have been drawn.
 */
export function StarMap({
  hops,
  from,
  drawn,
  boom,
  onArrived,
}: {
  hops: { region: Place }[];
  from: Place;
  /** How many of the hops have been shown. */
  drawn: number;
  boom: boolean;
  onArrived: (count: number) => void;
}) {
  const bomb = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const heard = useRef(onArrived);
  heard.current = onArrived;
  const road = hops.map((hop) => hop.region);
  const key = road.join();
  const at = drawn > 0 ? (road[drawn - 1] ?? null) : from;
  const point = starOf(at);

  useEffect(() => {
    const regions = key ? key.split(",") : [];
    if (drawn >= hops.length) return;
    const start = starOf(drawn > 0 ? (regions[drawn - 1] as Place) : from);
    const end = starOf(regions[drawn] as Place);
    let frame = 0;
    const land = () => {
      sounds.land();
      heard.current(drawn + 1);
    };
    // A breath between two hops, so each one is seen.
    const timer = setTimeout(
      () => {
        if (isStill()) return land();
        sounds.hop();
        const middle = {
          x: (start.x + end.x) / 2,
          y: Math.min(start.y, end.y) - 70,
        };
        trail.current?.setAttribute(
          "d",
          `M${start.x} ${start.y}Q${middle.x} ${middle.y} ${end.x} ${end.y}`,
        );
        const begin = performance.now();
        const fly = () => {
          const u = Math.min(1, (performance.now() - begin) / FLIGHT);
          const v = 1 - u;
          const along = (a: number, b: number, c: number) =>
            v * v * a + 2 * v * u * b + u * u * c;
          bomb.current?.setAttribute(
            "transform",
            `translate(${along(start.x, middle.x, end.x)} ${along(start.y, middle.y, end.y)})`,
          );
          if (u < 1) frame = requestAnimationFrame(fly);
          else land();
        };
        fly();
      },
      drawn === 0 ? 150 : 700,
    );
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [drawn, from, hops.length, key]);

  useEffect(() => {
    if (boom) sounds.boom();
  }, [boom]);

  return (
    <div className={styles.sky}>
      <svg viewBox="0 0 360 330" aria-hidden>
        {REGION_KEYS.map((region) => {
          const { x, y, up } = STARS[region];
          return (
            <g
              key={region}
              className={styles.star}
              data-here={region === at ? "" : undefined}
            >
              <circle cx={x} cy={y} r="4.5" />
              <text x={x} y={y + (region === at ? 24 : up ? -11 : 21)}>
                {REGIONS[region]}
              </text>
            </g>
          );
        })}
        <path ref={trail} className={styles.trail} />
        {boom ? (
          <g transform={`translate(${point.x - 60} ${point.y - 60})`}>
            <BoomMark size={120} />
          </g>
        ) : (
          (drawn > 0 || isRegion(from)) && (
            <g ref={bomb} transform={`translate(${point.x} ${point.y})`}>
              {/* An svg, not a foreignObject: Safari misplaces a moving one. */}
              <svg x="-24" y="-42" width="48" height="48">
                <BombMark />
              </svg>
            </g>
          )
        )}
      </svg>
    </div>
  );
}

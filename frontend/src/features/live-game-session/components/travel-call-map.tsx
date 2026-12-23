"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  fitView,
  frameView,
  mapProjection,
  type LatLng,
  type MapPoint,
  type MapSize,
  type TravelCallMapFile,
} from "../match/travel-call-map.geometry";

export type { LatLng } from "../match/travel-call-map.geometry";

/** The pin's tip stands this far above the finger, so the finger hides nothing. */
const FINGER_GAP = 56;
const MAGNIFIER = 116;
const MAGNIFIER_EDGE = 12;
const MAGNIFIER_ZOOM = 2.1;
/** One arrow key, in pixels; with Shift, one pixel. */
const KEY_STEP = 6;

const NAVY = "hsl(var(--brand-navy))";
const SEA = "#CDEBF0";
const TEAM_NAME: Record<TeamSlot, string> = {
  "1": "الفريق الأول",
  "2": "الفريق الثاني",
};
const TEAM_FILL: Record<TeamSlot, string> = {
  "1": "hsl(var(--team-1-base))",
  "2": "hsl(var(--team-2-base))",
};
const TEAM_PALE: Record<TeamSlot, string> = {
  "1": "#DDE6FF",
  "2": "#FBDAE9",
};
const TEAM_LINE: Record<TeamSlot, string> = { "1": "#8FB0FF", "2": "#FF9CC9" };

// ── The files: each is downloaded once and kept ───────────────────────────

const files = new Map<string, Promise<TravelCallMapFile>>();

function loadMap(key: string): Promise<TravelCallMapFile> {
  const known = files.get(key);
  if (known) return known;
  const loading = fetch(`/maps/travel-call/${encodeURIComponent(key)}.json`)
    .then((response) => {
      if (!response.ok) throw new Error(`map ${key}: ${response.status}`);
      return response.json() as Promise<TravelCallMapFile>;
    })
    .catch((error: unknown) => {
      files.delete(key);
      throw error;
    });
  files.set(key, loading);
  return loading;
}

/** Fetches a map ahead of its round, so the round opens on it. */
export function preloadTravelCallMap(key: string): void {
  loadMap(key).catch(() => undefined);
}

/** For tests: the next map is downloaded again. */
export function forgetTravelCallMaps(): void {
  files.clear();
}

function useTravelCallMap(key: string) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    map?: TravelCallMapFile;
  }>();
  useEffect(() => {
    let current = true;
    setLoaded(undefined);
    loadMap(key).then(
      (map) => current && setLoaded({ key, map }),
      () => current && setLoaded({ key }),
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);
  return {
    map: loaded?.key === key ? loaded.map : undefined,
    failed: loaded?.key === key && !loaded.map,
    retry: () => setAttempt((value) => value + 1),
  };
}

/** The element's own size, in the pixels its children are laid out in. */
function useSize(fallback: MapSize) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<MapSize>();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const read = () => {
      const rect = element.getBoundingClientRect();
      const width = element.offsetWidth || rect.width;
      const height = element.offsetHeight || rect.height;
      if (width && height) {
        setSize((old) =>
          old?.width === width && old.height === height
            ? old
            : { width, height },
        );
      }
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size ?? fallback] as const;
}

export interface TravelCallPin {
  slot: TeamSlot;
  at: LatLng;
  /** The team this screen speaks to (both, on the room's screen). */
  large?: boolean;
  /** Beside the pin: «74 كم». */
  label?: string;
}

/**
 * The challenge's map, on a phone and on the room's screen: the region's land,
 * the rest drawn faint, no names. With `onPin` the player drags a pin over it —
 * the pin stands above the finger and a magnifier shows the spot under its tip —
 * and the place is reported once, when the finger lifts.
 *
 * Only a position leaves this component. The distance is the server's to say.
 */
export function TravelCallMap({
  mapKey,
  view,
  pins,
  answer,
  onPin,
  slot = "1",
  className,
}: {
  mapKey: string;
  view: "phone" | "tv" | { fit: LatLng[]; insetLeft?: number };
  pins: readonly TravelCallPin[];
  answer?: LatLng;
  /** Absent: the map is read-only. */
  onPin?: (at: LatLng) => void;
  /** Whose pin `onPin` moves; only read with it. */
  slot?: TeamSlot;
  className?: string;
}) {
  const { map, failed, retry } = useTravelCallMap(mapKey);
  const wide = view === "tv";
  const [ref, size] = useSize(
    wide ? { width: 688, height: 392 } : { width: 354, height: 392 },
  );
  const project = useMemo(() => (map ? mapProjection(map) : undefined), [map]);
  const drawingId = useId();
  const [drag, setDrag] = useState<{
    id: number;
    tip: MapPoint;
    finger: MapPoint;
  }>();
  /** Moved by the arrow keys and not reported yet. */
  const [keyed, setKeyed] = useState<MapPoint>();
  const own = onPin ? pins.find((pin) => pin.slot === slot)?.at : undefined;
  const ownKey = own ? `${own.lat},${own.lng}` : "";
  useEffect(() => setKeyed(undefined), [ownKey, mapKey]);
  const readOnly = !onPin;
  useEffect(() => {
    if (readOnly) setDrag(undefined);
  }, [readOnly]);

  const fit = typeof view === "object" ? view : undefined;
  const big = size.width >= 560;
  const headOf = (large?: boolean) => (large ? (big ? 62 : 48) : fit ? 34 : 40);
  const mapView = useMemo(() => {
    if (!map || !project) return undefined;
    if (!fit) return frameView(wide ? map.tvBox : map.phoneBox, size);
    const points = fit.fit
      .map(({ lat, lng }) => project([lng, lat]))
      .filter((point): point is MapPoint => Boolean(point));
    if (!points.length) return frameView(map.phoneBox, size);
    const head = big ? 62 : 48;
    return fitView(map, points, size, {
      above: head * 2.1,
      side: head,
      ...(fit.insetLeft ? { insetLeft: fit.insetLeft } : {}),
    });
  }, [map, project, fit, wide, size, big]);

  /** A place, in pixels from this map's top left corner. */
  const toScreen = useCallback(
    (at: LatLng): MapPoint | undefined => {
      const point = project?.([at.lng, at.lat]);
      return point && mapView
        ? [
            (point[0] - mapView.x) * mapView.scale,
            (point[1] - mapView.y) * mapView.scale,
          ]
        : undefined;
    },
    [project, mapView],
  );
  const report = (tip: MapPoint) => {
    if (!project?.invert || !mapView || !onPin) return;
    const at = project.invert([
      tip[0] / mapView.scale + mapView.x,
      tip[1] / mapView.scale + mapView.y,
    ]);
    if (!at || !at.every(Number.isFinite)) return;
    onPin({ lat: Number(at[1].toFixed(4)), lng: Number(at[0].toFixed(4)) });
  };
  const inside = ([x, y]: MapPoint): MapPoint => [
    Math.max(0, Math.min(size.width, x)),
    Math.max(0, Math.min(size.height, y)),
  ];
  const under = (event: PointerEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const finger: MapPoint = [
      ((event.clientX - rect.left) * size.width) / rect.width,
      ((event.clientY - rect.top) * size.height) / rect.height,
    ];
    return { finger, tip: inside([finger[0], finger[1] - FINGER_GAP]) };
  };

  const active = Boolean(onPin && mapView);
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!active || drag || event.button > 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setKeyed(undefined);
    setDrag({ id: event.pointerId, ...under(event) });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag?.id === event.pointerId) {
      setDrag({ id: event.pointerId, ...under(event) });
    }
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag?.id !== event.pointerId) return;
    setDrag(undefined);
    report(under(event).tip);
  };
  const onPointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (drag?.id === event.pointerId) setDrag(undefined);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!active) return;
    const step = event.shiftKey ? 1 : KEY_STEP;
    const by: Record<string, MapPoint> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const from =
      keyed ??
      (own ? toScreen(own) : undefined) ??
      ([size.width / 2, size.height / 2] as MapPoint);
    if (by[event.key]) {
      event.preventDefault();
      setKeyed(
        inside([from[0] + by[event.key]![0], from[1] + by[event.key]![1]]),
      );
    } else if (event.key === "Enter" && keyed) {
      event.preventDefault();
      report(keyed);
    }
  };

  const moving = drag?.tip ?? keyed;
  const placed = pins.flatMap((pin) => {
    const at = moving && onPin && pin.slot === slot ? moving : toScreen(pin.at);
    return at ? [{ ...pin, x: at[0], y: at[1] }] : [];
  });
  const drawn =
    moving && onPin && !placed.some((pin) => pin.slot === slot)
      ? [
          ...placed,
          {
            slot,
            at: { lat: 0, lng: 0 },
            x: moving[0],
            y: moving[1],
          } as (typeof placed)[number],
        ]
      : placed;
  const star = answer ? toScreen(answer) : undefined;
  const [one, two] = drawn;
  const close =
    one && two
      ? Math.abs(one.x - two.x) < headOf(true) * 1.7 &&
        Math.abs(one.y - two.y) < headOf(true) * 1.7
      : false;
  /** Two pins on one spot lean their heads apart: −1 left, 1 right. */
  const leanOf = (pin: (typeof drawn)[number]) =>
    !close || !one || !two ? 0 : pin === (one.x <= two.x ? one : two) ? -1 : 1;

  return (
    <div
      ref={ref}
      dir="ltr"
      data-testid="travel-call-map"
      className={cn("relative h-full w-full", className)}
    >
      <div
        data-testid="travel-call-map-surface"
        role={onPin ? "application" : "img"}
        aria-label={
          onPin
            ? "الخريطة، حرّك الدبوس بالأسهم وثبّته بزر الإدخال"
            : "خريطة بدون أسماء"
        }
        {...(onPin ? { tabIndex: 0 } : {})}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onKeyDown={onKeyDown}
        className={cn(
          "absolute inset-0 select-none overflow-hidden rounded-[17px] outline-none",
          onPin &&
            "cursor-crosshair focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-gold))]",
        )}
        style={{ background: SEA, ...(onPin ? { touchAction: "none" } : {}) }}
      >
        {map && mapView && (
          <svg
            aria-hidden
            className="block size-full"
            viewBox={`${mapView.x} ${mapView.y} ${size.width / mapView.scale} ${size.height / mapView.scale}`}
          >
            <MapDrawing id={drawingId} map={map} big={big || Boolean(fit)} />
          </svg>
        )}
        {star &&
          drawn
            .filter((pin) => pin.large)
            .map((pin) => (
              <svg
                key={pin.slot}
                aria-hidden
                className="pointer-events-none absolute inset-0 size-full"
              >
                {[
                  { stroke: NAVY, strokeWidth: 7 },
                  {
                    stroke: TEAM_LINE[pin.slot],
                    strokeWidth: 3.5,
                    strokeDasharray: "2 9",
                  },
                ].map((line) => (
                  <line
                    key={line.strokeWidth}
                    x1={star[0]}
                    y1={star[1]}
                    x2={pin.x}
                    y2={pin.y}
                    strokeLinecap="round"
                    {...line}
                  />
                ))}
              </svg>
            ))}
      </div>

      {star && <AnswerStar x={star[0]} y={star[1]} size={big ? 52 : 40} />}
      {drawn
        .slice()
        .sort((a, b) => Number(a.large ?? false) - Number(b.large ?? false))
        .map((pin) => (
          <PinMark
            key={pin.slot}
            slot={pin.slot}
            x={pin.x}
            y={pin.y}
            head={headOf(pin.large)}
            lean={leanOf(pin)}
            width={size.width}
            {...(pin.label ? { label: pin.label } : {})}
          />
        ))}
      {drag && map && mapView && (
        <Magnifier
          drag={drag}
          size={size}
          slot={slot}
          viewBox={magnifierBox(drag.tip, mapView)}
          drawingId={drawingId}
        />
      )}
      {!map && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 font-play text-[18px] font-bold text-[hsl(var(--brand-navy))]">
          {failed ? (
            <>
              <span role="alert">الخريطة ما فتحت</span>
              <button
                type="button"
                onClick={retry}
                className="min-h-12 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6"
              >
                حاول مرة ثانية
              </button>
            </>
          ) : (
            <span role="status">الخريطة تفتح...</span>
          )}
        </div>
      )}
    </div>
  );
}

/** Land last, so its coast covers the faint neighbours' edge. */
function MapDrawing({
  id,
  map,
  big,
}: {
  id: string;
  map: TravelCallMapFile;
  big: boolean;
}) {
  // The paths are long and never change with a drag.
  return useMemo(
    () => (
      <g id={id} strokeLinejoin="round" strokeLinecap="round">
        <path
          d={map.faint}
          fill="#E3DFF0"
          stroke="#B9B2D9"
          strokeWidth={big ? 1.6 : 1}
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-testid="travel-call-map-land"
          d={map.land}
          fill="#FEFDFB"
          stroke="#1D173B"
          strokeWidth={big ? 2.2 : 1.4}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={map.borders}
          fill="none"
          stroke="#8C86B0"
          strokeWidth={big ? 1.5 : 1}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    ),
    [id, map, big],
  );
}

function PinMark({
  slot,
  x,
  y,
  head,
  lean,
  width,
  label,
}: {
  slot: TeamSlot;
  x: number;
  y: number;
  head: number;
  lean: number;
  width: number;
  label?: string;
}) {
  const radius = head * 0.62;
  const boxWidth = head * 1.5;
  const height = head * 2.05;
  const centre = boxWidth / 2;
  const headX = centre + lean * radius * 0.9;
  const headY = radius + 4;
  // Beside the head, on the side with the room for it.
  const right = lean !== 0 ? lean > 0 : x < width * 0.62;
  return (
    <div
      role="img"
      aria-label={`دبوس ${TEAM_NAME[slot]}${label ? `، ${label}` : ""}`}
      data-testid={`travel-call-pin-${slot}`}
      className="pointer-events-none absolute size-0"
      style={{ left: x, top: y }}
    >
      <svg
        width={boxWidth}
        height={height}
        viewBox={`0 0 ${boxWidth} ${height}`}
        className="absolute overflow-visible"
        style={{ left: -centre, top: -height }}
      >
        <ellipse
          cx={centre}
          cy={height}
          rx={head * 0.2}
          ry={head * 0.08}
          fill={NAVY}
          opacity=".3"
        />
        <path
          d={`M${headX - radius * 0.62} ${headY + radius * 0.7}L${centre} ${height}L${headX + radius * 0.62} ${headY + radius * 0.7}z`}
          fill={TEAM_FILL[slot]}
          stroke={NAVY}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle
          cx={headX}
          cy={headY}
          r={radius}
          fill={TEAM_PALE[slot]}
          stroke={NAVY}
          strokeWidth="3"
        />
      </svg>
      <span
        className="absolute"
        style={{
          left: headX - centre - head * 0.42,
          top: headY - height - head * 0.46,
          width: head * 0.84,
        }}
      >
        <TeamMascot slot={slot} className="block h-auto w-full" />
      </span>
      {label && (
        <span
          dir="rtl"
          className={cn(
            "absolute whitespace-nowrap rounded-xl border-[2.5px] border-[hsl(var(--brand-navy))] px-2.5 font-play text-[20px] font-bold leading-[30px]",
            slot === "1"
              ? "bg-team-1-fill text-team-1-fill-foreground"
              : "bg-team-2-fill text-team-2-fill-foreground",
          )}
          style={{
            top: headY - height - 17,
            ...(right
              ? { left: headX - centre + radius + 10 }
              : { right: centre - headX + radius + 10 }),
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function AnswerStar({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <div
      role="img"
      aria-label="المكان الصحيح"
      data-testid="travel-call-answer"
      className="pointer-events-none absolute size-0"
      style={{ left: x, top: y }}
    >
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        className="absolute"
        style={{ left: -size / 2, top: -size / 2 }}
      >
        <circle
          cx="24"
          cy="24"
          r="21"
          fill="#fff"
          stroke={NAVY}
          strokeWidth="3"
        />
        <path
          d="M24 9.5l4.4 9 9.9 1.4-7.2 7 1.7 9.8L24 32l-8.8 4.7 1.7-9.8-7.2-7 9.9-1.4z"
          fill="hsl(var(--brand-gold))"
          stroke={NAVY}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function magnifierBox(
  [x, y]: MapPoint,
  view: { x: number; y: number; scale: number },
): string {
  const span = MAGNIFIER / (MAGNIFIER_ZOOM * view.scale);
  return `${x / view.scale + view.x - span / 2} ${y / view.scale + view.y - span / 2} ${span} ${span}`;
}

/** The spot under the pin's tip, larger, in whichever top corner is free. */
function Magnifier({
  drag,
  size,
  slot,
  viewBox,
  drawingId,
}: {
  drag: { tip: MapPoint; finger: MapPoint };
  size: MapSize;
  slot: TeamSlot;
  viewBox: string;
  drawingId: string;
}) {
  const reach = MAGNIFIER + MAGNIFIER_EDGE + 34;
  const covered = [drag.tip, drag.finger].some(
    ([x, y]) => x > size.width - reach && y < reach + 60,
  );
  const side = covered ? "left" : "right";
  return (
    <div
      aria-hidden
      data-testid="travel-call-magnifier"
      data-side={side}
      className="pointer-events-none absolute box-border overflow-hidden rounded-full border-[3px] border-[hsl(var(--brand-navy))] shadow-[0_0_0_4px_hsl(var(--brand-gold))]"
      style={{
        width: MAGNIFIER,
        height: MAGNIFIER,
        top: MAGNIFIER_EDGE,
        [side]: MAGNIFIER_EDGE,
        background: SEA,
      }}
    >
      <svg viewBox={viewBox} className="block size-full">
        <use href={`#${drawingId}`} />
      </svg>
      <span
        className="absolute left-1/2 top-1/2 box-border size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[hsl(var(--brand-navy))]"
        style={{ background: TEAM_FILL[slot] }}
      />
    </div>
  );
}

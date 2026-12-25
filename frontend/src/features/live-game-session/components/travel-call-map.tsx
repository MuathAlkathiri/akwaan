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
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  fitView,
  fitViewBesidePhoto,
  frameView,
  MAP_CORNERS,
  mapProjection,
  type LatLng,
  type MapBox,
  type MapCorner,
  type MapPoint,
  type MapSize,
  type MapView,
  pointInView,
  type TravelCallMapFile,
} from "../match/travel-call-map.geometry";
import styles from "./travel-call.module.css";

export type { LatLng } from "../match/travel-call-map.geometry";

/** The pin's tip stands this far above the finger, so the finger hides nothing. */
const FINGER_GAP = 56;
const MAGNIFIER = 116;
const MAGNIFIER_EDGE = 12;
const MAGNIFIER_ZOOM = 2.1;
/** One arrow key, in pixels; with Shift, one pixel. */
const KEY_STEP = 6;
/** The widest thing said beside a pin: «داخل البلد». */
const LABEL_WIDTH = 108;
/** The photo over the room's map, its caption, and the edge kept around it. */
const PHOTO = { width: 280, height: 178, caption: 38, edge: 18 };
/** On a narrow map it is drawn smaller: this share of the width, and no less. */
const PHOTO_SHARE = 0.42;
const PHOTO_LEAST = 0.64;
/** How far a pin turns about its tip from another beside it: 24°. */
const LEAN = 0.42;

const INK = "hsl(var(--brand-navy))"; // look-allow: the drawing's own ink
const GOLD = "var(--map-lit)";
const TEAM_NAME: Record<TeamSlot, string> = {
  "1": "الفريق الأول",
  "2": "الفريق الثاني",
};
const TEAM_FILL: Record<TeamSlot, string> = {
  "1": "hsl(var(--team-1-base))",
  "2": "hsl(var(--team-2-base))",
};
const TEAM_PALE: Record<TeamSlot, string> = {
  "1": "color-mix(in srgb, hsl(var(--team-1-base)) 18%, white)",
  "2": "color-mix(in srgb, hsl(var(--team-2-base)) 18%, white)",
};
const TEAM_LINE: Record<TeamSlot, string> = {
  "1": "color-mix(in srgb, hsl(var(--team-1-base)) 45%, white)",
  "2": "color-mix(in srgb, hsl(var(--team-2-base)) 45%, white)",
};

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

/** What was right: one spot, or the whole of a country by its code. */
export type TravelCallMapAnswer = LatLng | { country: string };

/** The place's photo, laid over a result's map where it hides the least. */
export interface TravelCallMapPhoto {
  src: string;
  alt: string;
  /** «في الصورة: البتراء». */
  caption?: string;
}

/**
 * The challenge's map, on a phone and on the room's screen: the region's land,
 * the rest drawn faint, no names. With `onPin` the player drags a pin over it —
 * the pin stands above the finger and a magnifier shows the spot under its tip —
 * and the place is reported once, when the finger lifts. A `result` is drawn as
 * near as its answer and its pins allow.
 *
 * Only a position leaves this component. The distance is the server's to say.
 */
export function TravelCallMap({
  mapKey,
  view,
  pins,
  answer,
  photo,
  onPin,
  slot = "1",
  night = false,
  className,
}: {
  mapKey: string;
  view: "phone" | "tv" | "result";
  pins: readonly TravelCallPin[];
  answer?: TravelCallMapAnswer;
  /** Only read by a `result`. */
  photo?: TravelCallMapPhoto;
  /** Absent: the map is read-only. */
  onPin?: (at: LatLng) => void;
  /** Whose pin `onPin` moves; only read with it. */
  slot?: TeamSlot;
  /** The game's dark paint; the review inbox keeps the released one. */
  night?: boolean;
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

  const result = view === "result";
  const big = size.width >= 560;
  const headOf = (large?: boolean) =>
    large ? (big ? 62 : 48) : result ? 34 : 40;
  const starSize = big ? 52 : 40;
  const spot = answer && "lat" in answer ? answer : undefined;
  // A map kept from before the countries were drawn has none to light.
  const lit =
    answer && "country" in answer
      ? map?.countries?.[answer.country]
      : undefined;
  const photoArea = useMemo(
    () => (result && photo ? photoAreaOn(size, photo) : undefined),
    [result, photo, size],
  );
  const layout = useMemo(():
    { view: MapView; corner?: MapCorner } | undefined => {
    if (!map || !project) return undefined;
    if (!result) {
      return { view: frameView(wide ? map.tvBox : map.phoneBox, size) };
    }
    const placeOf = ({ lat, lng }: LatLng) => project([lng, lat]) ?? undefined;
    const tips = pins.flatMap(({ at }) => {
      const tip = placeOf(at);
      return tip ? [tip] : [];
    });
    const star = spot && placeOf(spot);
    /** The answer on the map file: a spot is a box of no size. */
    const target: MapBox | undefined = lit?.box ?? (star && [...star, 0, 0]);
    const points: MapPoint[] = target
      ? [
          ...tips,
          [target[0], target[1]],
          [target[0] + target[2], target[1] + target[3]],
        ]
      : tips;
    if (!points.length) return { view: frameView(map.phoneBox, size) };
    const head = big ? 62 : 48;
    const room = { above: head * 2.1, side: head };
    if (!photoArea) return { view: fitView(map, points, size, room) };
    return fitViewBesidePhoto(map, points, size, room, photoArea, (seen) => {
      const shown = tips.map((tip): MapBox => {
        const [x, y] = pointInView(tip, seen);
        return [x - head / 2, y - head * 2.1, head, head * 2.1];
      });
      if (target) {
        const [x, y] = pointInView([target[0], target[1]], seen);
        shown.push([
          x - starSize / 2,
          y - starSize / 2,
          target[2] * seen.scale + starSize,
          target[3] * seen.scale + starSize,
        ]);
      }
      return shown;
    });
  }, [
    map,
    project,
    result,
    wide,
    size,
    big,
    starSize,
    pins,
    spot,
    lit,
    photoArea,
  ]);
  const mapView = layout?.view;

  /** A place, in pixels from this map's top left corner. */
  const toScreen = useCallback(
    (at: LatLng): MapPoint | undefined => {
      const point = project?.([at.lng, at.lat]);
      return point && mapView ? pointInView(point, mapView) : undefined;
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
  const star = spot ? toScreen(spot) : undefined;
  /** The middle of a country that would be a speck here. */
  const speck =
    lit &&
    mapView &&
    Math.max(lit.box[2], lit.box[3]) * mapView.scale < starSize * 0.6
      ? pointInView(
          [lit.box[0] + lit.box[2] / 2, lit.box[1] + lit.box[3] / 2],
          mapView,
        )
      : undefined;
  const [one, two] = drawn;
  const close =
    one && two
      ? Math.abs(one.x - two.x) < headOf(true) * 1.7 &&
        Math.abs(one.y - two.y) < headOf(true) * 1.7
      : false;
  /** The way a pin turns when it has to: from the other, or to the middle. */
  const awayOf = (pin: (typeof drawn)[number]) =>
    (one && two ? pin === (one.x <= two.x ? one : two) : pin.x > size.width / 2)
      ? -1
      : 1;

  return (
    <div
      ref={ref}
      dir="ltr"
      data-testid="travel-call-map"
      data-lit={result}
      data-paint={night ? "night" : "paper"}
      className={cn("relative h-full w-full", styles.map, className)}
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
          "absolute inset-0 select-none overflow-hidden outline-none",
          styles.sea,
          styles.surface,
          onPin &&
            "cursor-crosshair focus-visible:ring-4 focus-visible:ring-[color:var(--look-gold)]",
        )}
        style={onPin ? { touchAction: "none" } : undefined}
      >
        {map && mapView && (
          <svg
            aria-hidden
            className="block size-full"
            viewBox={`${mapView.x} ${mapView.y} ${size.width / mapView.scale} ${size.height / mapView.scale}`}
          >
            <MapDrawing id={drawingId} map={map} big={big || result} />
            {lit && <LitCountry outline={lit.outline} big={big} />}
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
                  { stroke: INK, strokeWidth: 7 },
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

      {photo && photoArea && (
        <MapPhoto
          photo={photo}
          corner={layout?.corner ?? MAP_CORNERS[0]}
          scale={photoArea.scale}
        />
      )}
      {speck && <SpeckRing x={speck[0]} y={speck[1]} size={starSize} />}
      {star && <AnswerStar x={star[0]} y={star[1]} size={starSize} />}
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
            away={awayOf(pin)}
            close={close}
            under={result}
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
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-3 font-play text-[18px] font-bold",
            styles.said,
          )}
          style={{ bottom: photoArea?.height }}
        >
          {failed ? (
            <>
              <span role="alert">الخريطة ما فتحت</span>
              <button
                type="button"
                onClick={retry}
                className="min-h-12 rounded-full bg-[var(--look-gold)] px-6 text-[color:var(--look-ink)]"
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
          fill="var(--map-far)"
          stroke="var(--map-far-edge)"
          strokeWidth={big ? 1.6 : 1}
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-testid="travel-call-map-land"
          d={map.land}
          fill="var(--map-land)"
          stroke="var(--map-coast)"
          strokeWidth={big ? 2.2 : 1.4}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={map.borders}
          fill="none"
          stroke="var(--map-border)"
          strokeWidth={big ? 1.5 : 1}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    ),
    [id, map, big],
  );
}

/**
 * The country that was right, lit over the rest. Its edge is drawn outside it,
 * so an island a few pixels wide is still gold.
 */
function LitCountry({ outline, big }: { outline: string; big: boolean }) {
  return (
    <g strokeLinejoin="round">
      <path
        d={outline}
        fill="none"
        stroke={INK}
        strokeWidth={big ? 9 : 7}
        vectorEffect="non-scaling-stroke"
      />
      <path
        data-testid="travel-call-country"
        d={outline}
        fill={GOLD}
        stroke={GOLD}
        strokeWidth={big ? 4 : 3}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
}

/** Around a lit country nobody would find by itself: البحرين on a whole map. */
function SpeckRing({ x, y, size }: { x: number; y: number; size: number }) {
  const middle = size / 2 + 5;
  return (
    <svg
      aria-hidden
      data-testid="travel-call-ring"
      width={middle * 2}
      height={middle * 2}
      className="pointer-events-none absolute"
      style={{ left: x - middle, top: y - middle }}
    >
      {[
        { stroke: INK, strokeWidth: 9 },
        { stroke: GOLD, strokeWidth: 4 },
      ].map((line) => (
        <circle
          key={line.strokeWidth}
          cx={middle}
          cy={middle}
          r={size / 2}
          fill="none"
          {...line}
        />
      ))}
    </svg>
  );
}

/** The photo's scale on a map, and how far in from its corner it covers it. */
function photoAreaOn(map: MapSize, photo: TravelCallMapPhoto) {
  const scale = Math.max(
    PHOTO_LEAST,
    Math.min(1, (map.width * PHOTO_SHARE) / PHOTO.width),
  );
  const height = PHOTO.height + (photo.caption ? PHOTO.caption : 0);
  return {
    scale,
    width: PHOTO.width * scale + PHOTO.edge,
    height: height * scale + PHOTO.edge,
  };
}

function MapPhoto({
  photo,
  corner,
  scale,
}: {
  photo: TravelCallMapPhoto;
  corner: MapCorner;
  scale: number;
}) {
  return (
    <figure
      dir="rtl"
      data-side={corner.side}
      data-end={corner.end}
      className="pointer-events-none absolute m-0 box-border overflow-hidden rounded-[18px] border-[3px] border-[color:var(--look-cream)] bg-[var(--look-cream)] shadow-[0_10px_26px_rgb(0_0_0/0.35)]"
      style={{
        width: PHOTO.width,
        [corner.side]: PHOTO.edge,
        [corner.end]: PHOTO.edge,
        transform: `scale(${scale})`,
        transformOrigin: `${corner.side} ${corner.end}`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- live media, any host */}
      <img
        src={photo.src}
        alt={photo.alt}
        className="block w-full object-cover"
        style={{ height: PHOTO.height - 6 }}
      />
      {photo.caption && (
        <figcaption
          className="px-2.5 py-1 text-center font-play text-[19px] font-bold leading-[30px] text-[color:var(--look-ink)] [text-wrap:balance]"
          style={{ minHeight: PHOTO.caption }}
        >
          <BidiText>{photo.caption}</BidiText>
        </figcaption>
      )}
    </figure>
  );
}

function PinMark({
  slot,
  x,
  y,
  head,
  away,
  close,
  under,
  width,
  label,
}: {
  slot: TeamSlot;
  x: number;
  y: number;
  head: number;
  /** The way it turns when it has to: −1 left, 1 right. */
  away: number;
  /** Another pin stands beside it. */
  close: boolean;
  /** Its head stays under the map's top edge. */
  under: boolean;
  width: number;
  label?: string;
}) {
  const radius = head * 0.62;
  const boxWidth = head * 1.5;
  const height = head * 2.05;
  const centre = boxWidth / 2;
  /** From the tip to the middle of the head. */
  const neck = height - radius - 4;
  // The pin turns about its tip: a little from another beside it, and as far as
  // it takes when there is no room for its head over it.
  const turn = Math.max(
    close ? LEAN : 0,
    under ? Math.acos(Math.min(1, (y - radius - 2) / neck)) : 0,
  );
  const reaches = neck + radius;
  const fits = away < 0 ? x >= reaches : x + reaches <= width;
  const lean = turn * (fits ? away : -away);
  const headX = centre + neck * Math.sin(lean);
  const headY = height - neck * Math.cos(lean);
  // Beside the head, on the side with the room for it. When two pins stand
  // together at the map's side: over it, or under one that lies on its side.
  const right = lean !== 0 ? lean > 0 : x < width * 0.62;
  const middle = headX - centre;
  const reach = radius + 10 + LABEL_WIDTH;
  const side = (right ? x + middle + reach <= width : x + middle - reach >= 0)
    ? right
      ? "right"
      : "left"
    : turn > LEAN
      ? "under"
      : "over";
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
          fill={INK}
          opacity=".3"
        />
        <g
          transform={`rotate(${(lean * 180) / Math.PI} ${centre} ${height})`}
          stroke={INK}
          strokeWidth="3"
        >
          <path
            d={`M${centre - radius * 0.62} ${radius * 1.7 + 4}L${centre} ${height}L${centre + radius * 0.62} ${radius * 1.7 + 4}z`}
            fill={TEAM_FILL[slot]}
            strokeLinejoin="round"
          />
          <circle
            cx={centre}
            cy={radius + 4}
            r={radius}
            fill={TEAM_PALE[slot]}
          />
        </g>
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
          data-at={side}
          className={cn(
            "absolute whitespace-nowrap rounded-full px-3 font-play text-[20px] font-bold leading-[34px]",
            slot === "1"
              ? "bg-team-1-fill text-team-1-fill-foreground"
              : "bg-team-2-fill text-team-2-fill-foreground",
          )}
          style={{
            top:
              headY -
              height +
              { over: -radius - 42, under: radius + 6, left: -17, right: -17 }[
                side
              ],
            ...(side === "over" || side === "under"
              ? { left: middle, transform: "translateX(-50%)" }
              : side === "right"
                ? { left: middle + radius + 10 }
                : { right: radius + 10 - middle }),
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
          fill="var(--map-disc)"
          stroke={INK}
          strokeWidth="3"
        />
        <path
          d="M24 9.5l4.4 9 9.9 1.4-7.2 7 1.7 9.8L24 32l-8.8 4.7 1.7-9.8-7.2-7 9.9-1.4z"
          fill="var(--map-star)"
          stroke={INK}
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
      className={cn(
        "pointer-events-none absolute box-border overflow-hidden rounded-full border-[3px] border-[color:var(--look-cream)] shadow-[0_8px_22px_rgb(0_0_0/0.4)]",
        styles.sea,
      )}
      style={{
        width: MAGNIFIER,
        height: MAGNIFIER,
        top: MAGNIFIER_EDGE,
        [side]: MAGNIFIER_EDGE,
      }}
    >
      <svg viewBox={viewBox} className="block size-full">
        <use href={`#${drawingId}`} />
      </svg>
      <span
        className="absolute left-1/2 top-1/2 box-border size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[color:var(--look-ink)]"
        style={{ background: TEAM_FILL[slot] }}
      />
    </div>
  );
}

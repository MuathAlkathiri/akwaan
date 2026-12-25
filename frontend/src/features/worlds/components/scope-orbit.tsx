"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getMediaUrl } from "@/lib/api/media-url";
import type { PlayableScope, PlayableWorld } from "../types";
import { ScopeCapsule } from "./scope-capsule";
import { scopeTint } from "./scope-tint";
import { discTint } from "./world-disc";

/**
 * The Scopes of one World as an orbit: the World as a large disc in the exact
 * middle, its Scopes as capsules on a ring around it.
 *
 * Up to eight Scopes, the geometry is fixed: the disc, the ring and every
 * capsule are the same size, and a World with more Scopes only fills more of
 * the ring. Nine to twelve are all shown at once too (owner, 2026-12-15 — the
 * ninth was hidden behind the window): the ring widens and the capsules shrink
 * a little so they still clear each other. Only past twelve does the ring
 * hold eight at a time and let the rest come round.
 *
 * The ring itself stands still. Each capsule floats instead, tracing a small
 * upright circle about its own place (3 × 2 px, seven to eight seconds round,
 * each on its own timing), so the screen feels alive while every Scope stays
 * where the player saw it. The owner picked this over a turning ring and over
 * a plain bob, from a side-by-side comparison (2026-12-05). A capsule stops
 * floating under the pointer or with focus. Past twelve, the ring turns only
 * when dragged or stepped with the arrows.
 *
 * On a phone the ring changes shape instead of shrinking (`phoneOrbit`), so a
 * Scope's name stays readable at 360px.
 *
 * Focus order follows `sortOrder`, not where a capsule happens to be on the
 * ring. Tabbing to a capsule that has turned out of view brings it to the top.
 */

/** Every Scope stands on the ring at once up to this many. */
export const SHOW_ALL_UP_TO = 12;
/** Past `SHOW_ALL_UP_TO`, how many the turning window shows. */
const WINDOW = 8;
const STEP = 360 / WINDOW;
/** The capsule, from `ScopeCapsule`: 188 × 96. */
const CAPSULE_W = 188;
const CAPSULE_H = 96;
/** The World disc in the middle: well larger than a capsule. */
export const DISC = 260;
/** Room under the ring for the arrows of a World past twelve. */
const CONTROLS_H = 56;

/**
 * Ring radius and capsule scale for nine to twelve Scopes. Each keeps at least
 * 6 px between neighbouring capsules at any turn of the ring — room for the
 * float — and every capsule clear of the World disc.
 */
const CROWDED: Record<number, { radius: number; capsuleScale: number }> = {
  9: { radius: 305, capsuleScale: 0.92 },
  10: { radius: 320, capsuleScale: 0.88 },
  11: { radius: 335, capsuleScale: 0.85 },
  12: { radius: 350, capsuleScale: 0.82 },
};

/** How big the ring is, and how big its capsules, for a World of `count`. */
export function orbitGeometry(count: number): {
  radius: number;
  capsuleScale: number;
  capsuleWidth: number;
  capsuleHeight: number;
} {
  const { radius, capsuleScale } = CROWDED[count] ?? {
    radius: 280,
    capsuleScale: 1,
  };
  return {
    radius,
    capsuleScale,
    capsuleWidth: CAPSULE_W * capsuleScale,
    capsuleHeight: CAPSULE_H * capsuleScale,
  };
}

/** Under this width the orbit takes its phone shape. */
const PHONE_WIDTH = 640;
/** A Scope's name on a phone, before the stage is scaled to a short box. */
export const PHONE_NAME_PX = 15;
/** Between two capsules, and between one and the edge: room for the float. */
const PHONE_GAP = 6;
const PHONE_EDGE = 4;

export interface PhoneOrbit {
  /** The stage in its own px, and what fits it into the room it was given. */
  width: number;
  height: number;
  scale: number;
  capsuleWidth: number;
  capsuleHeight: number;
  /** A short box: names only, without the star. */
  starless: boolean;
  /** The World in the middle. */
  disc: number;
  /** The dashed track's half-axes. */
  ringX: number;
  ringY: number;
  /** Where a capsule at `theta` (0 = first place, clockwise) has its centre. */
  place: (theta: number) => { x: number; y: number };
}

/**
 * The same orbit on a phone. Scaling the big ring down to 330px left names of
 * 7px, so here the capsules keep their size and the ring takes the shape of
 * the screen: an upright track round the World, or a flat one on a phone held
 * sideways. Capsules still travel along it when it is turned.
 */
export function phoneOrbit(
  count: number,
  width: number,
  height?: number,
): PhoneOrbit {
  const sideways = width >= 560;
  const windowed = count > SHOW_ALL_UP_TO;
  const places = windowed ? WINDOW : Math.max(1, count);
  const room = height && height > 0 ? height : undefined;

  const build = (capsuleHeight: number) => {
    const capsuleWidth = sideways
      ? 122
      : Math.min(
          124,
          Math.floor((width - 2 * PHONE_EDGE - 2 * PHONE_GAP) / 3),
        );
    // `along` is the track's long way, `across` its short way.
    const alongSize = sideways ? capsuleWidth : capsuleHeight;
    const acrossSize = sideways ? capsuleHeight : capsuleWidth;
    const pitch = alongSize + PHONE_GAP;
    let disc: number;
    let across: number;
    if (sideways) {
      const free = (room ?? 260) - 2 * capsuleHeight - 24;
      disc = Math.max(48, Math.min(104, free));
      across = Math.max(
        disc / 2 + capsuleHeight / 2 + PHONE_GAP + 2,
        capsuleHeight + PHONE_GAP,
      );
    } else {
      across = width / 2 - PHONE_EDGE - capsuleWidth / 2;
      disc = Math.min(124, 2 * (across - capsuleWidth / 2 - PHONE_GAP));
    }
    /** The nearest a capsule may stand to the World on the long way. */
    const clear = disc / 2 + alongSize / 2 + 16;

    const onSide = windowed ? places / 2 : Math.floor((places - 1) / 2);
    const hasEnd = !windowed && places > 1 && places % 2 === 0;
    const sidePitch = windowed ? Math.max(pitch, clear / 1.5) : pitch;
    // With nobody at the far end, the sides lean that way to close the ring.
    const lean = windowed || hasEnd || onSide === 0 ? 0 : onSide === 1 ? 34 : 14;
    const sides = Array.from({ length: onSide }, (_, i) => ({
      along: (i - (onSide - 1) / 2) * sidePitch + lean,
      // The turning window has no capsule at the two ends, so its first and
      // last pairs draw together there.
      across:
        windowed && (i === 0 || i === onSide - 1)
          ? acrossSize / 2 + PHONE_GAP / 2
          : across,
    }));
    let end = Math.max(clear, ((onSide - 1) / 2) * sidePitch);
    const reach = () =>
      Math.max(windowed ? 0 : end, ...sides.map((s) => Math.abs(s.along))) +
      alongSize / 2 +
      PHONE_EDGE;
    if (!windowed) {
      // Whatever height is left bows the two ends out, towards an oval.
      const spare = sideways
        ? 24
        : room === undefined
          ? 28
          : (room - 2 * reach()) / 2;
      end += Math.max(0, Math.min(36, spare));
    }
    const longWay = 2 * reach();
    const shortWay = 2 * (across + acrossSize / 2 + PHONE_EDGE);
    const track = windowed ? Math.max(...sides.map((s) => s.along)) : end;

    const slots = [
      ...(windowed ? [] : [{ x: 0, y: -end }]),
      ...sides.map((s) => ({ x: s.across, y: s.along })),
      ...(hasEnd ? [{ x: 0, y: end }] : []),
      ...sides
        .slice()
        .reverse()
        .map((s) => ({ x: -s.across, y: s.along })),
      // On its side the track turns a quarter, so the first place is the right
      // end: where a line of Arabic starts.
    ].map((slot) => (sideways ? { x: -slot.y, y: slot.x } : slot));

    return {
      width: sideways ? longWay : shortWay,
      height: sideways ? shortWay : longWay,
      capsuleWidth,
      capsuleHeight,
      disc,
      ringX: sideways ? track : across,
      ringY: sideways ? across : track,
      place: (theta: number) => {
        const at = mod((theta / 360) * places - (windowed ? 0.5 : 0), places);
        const from = Math.floor(at) % places;
        const a = slots[from]!;
        const b = slots[(from + 1) % places]!;
        const part = at - Math.floor(at);
        return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
      },
    };
  };

  const full = build(68);
  const starless = room !== undefined && (sideways || full.height > room);
  const shape = starless ? build(sideways ? 46 : 50) : full;
  return {
    ...shape,
    starless,
    scale: Math.max(
      0.5,
      Math.min(1, width / shape.width, (room ?? Infinity) / shape.height),
    ),
  };
}

/** How far the pointer must travel before a press becomes a drag. */
const DRAG_THRESHOLD = 6;

/**
 * Where a turning ring stops with Scope `index` at the top, the short way from
 * `from`. A phone's capsules rest in the track's places, never between two.
 */
export function topOffset(
  index: number,
  count: number,
  from: number,
  phone: boolean,
) {
  const loop = count * STEP;
  const top = index * STEP + STEP / 2 - 180;
  const base = phone ? Math.round(top / STEP) * STEP : top;
  return base + Math.round((from - base) / loop) * loop;
}

/** `ScopeCapsule` on a phone: smaller, with its name on up to two lines. */
const PHONE_CAPSULE =
  "gap-0 rounded-[16px] [&>span:last-child]:whitespace-normal [&>span:last-child]:px-1.5 [&>span:last-child]:leading-[18px] [&>span:first-child:not(:last-child)]:-left-1 [&>span:first-child:not(:last-child)]:-top-1 [&>svg]:size-[24px]";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Measured before the first paint, so a phone never shows the big ring first. */
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A media query, read safely on the server and in test environments that have
 * no `matchMedia`: both get `fallback`.
 */
export function useMediaQuery(query: string, fallback: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list =
        typeof window !== "undefined" ? window.matchMedia?.(query) : undefined;
      if (!list) return () => undefined;
      list.addEventListener?.("change", onChange);
      return () => list.removeEventListener?.("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () =>
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia(query).matches
        : fallback,
    () => fallback,
  );
}

/**
 * One capsule's float timing: half a circle in 3.6 to 4 seconds, and a start
 * part-way round. Fixed per position, so capsules never move in step.
 */
function floatTiming(index: number): CSSProperties {
  const half = 3.6 + ((index * 0.37) % 0.4);
  const start = -((index * 0.73) % half);
  return {
    "--float-half": `${half.toFixed(2)}s`,
    "--float-delay": `${start.toFixed(2)}s`,
  } as CSSProperties;
}

function mod(value: number, by: number): number {
  return ((value % by) + by) % by;
}

/** Where a capsule sits: its angle on the ring (0 = top, clockwise) and how visible it is. */
export function capsulePlacement(
  index: number,
  count: number,
  offset: number,
): { theta: number; opacity: number } {
  if (count <= SHOW_ALL_UP_TO) {
    return { theta: mod((index * 360) / count - offset, 360), opacity: 1 };
  }
  // The Scopes stand on a loop longer than the ring. The ring shows a window of
  // eight of them; the seam of the window is the bottom of the ring. Half a
  // step in, so at rest the seam falls between two capsules and all eight
  // stand in full view; only a capsule passing the seam fades.
  const along = mod(index * STEP + STEP / 2 - offset, count * STEP);
  if (along >= 360) return { theta: 180, opacity: 0 };
  const fromBottom = Math.min(along, 360 - along);
  const opacity = Math.max(0, Math.min(1, (fromBottom - 4) / 16));
  return { theta: 180 + along, opacity };
}

export function ScopeOrbit({
  world,
  scopes,
  selectedScopeIds,
  complete,
  onToggle,
  animateOpen = true,
  closing = false,
  fit = "width",
  tone = "light",
}: {
  world?: PlayableWorld;
  /** Already filtered to the selectable ones and sorted by `sortOrder`. */
  scopes: PlayableScope[];
  selectedScopeIds: string[];
  complete: boolean;
  onToggle: (scopeId: string) => void;
  /** The opening spin: capsules fly out of the World. Once per mount. */
  animateOpen?: boolean;
  /** The capsules fall back into the World. */
  closing?: boolean;
  /**
   * `width`: scale to the width it is given, height follows.
   * `box`: scale to fit both ways inside a parent of fixed size.
   */
  fit?: "width" | "box";
  /** What the ring is drawn over: the page (light) or a dimmed backdrop (dark). */
  tone?: "light" | "dark";
}) {
  const reduceMotion = useMediaQuery(REDUCED_MOTION, false);
  // Fixed at mount: the ring re-renders every frame while it turns, and the
  // opening must not be cut short or replayed by any of those renders.
  const [opening] = useState(animateOpen);
  const count = scopes.length;
  const turns = count > SHOW_ALL_UP_TO;
  // The room the orbit is given; nothing until it is laid out (and in tests).
  const [room, setRoom] = useState<{ width: number; height: number }>();
  const controls = turns ? CONTROLS_H : 0;
  // A phone, upright or sideways: the big ring would shrink its names away.
  const phone =
    room &&
    (room.width < PHONE_WIDTH ||
      (fit === "box" && room.width < 960 && room.height < 330))
      ? phoneOrbit(
          count,
          room.width,
          fit === "box" ? Math.max(1, room.height - controls) : undefined,
        )
      : undefined;
  const { radius, capsuleScale: bigScale } = orbitGeometry(count);
  const capsuleScale = phone ? 1 : bigScale;
  const capsuleW = phone?.capsuleWidth ?? CAPSULE_W;
  const capsuleH = phone?.capsuleHeight ?? CAPSULE_H;
  const disc = phone?.disc ?? DISC;
  const ringX = phone?.ringX ?? radius;
  const ringY = phone?.ringY ?? radius;
  const ringW = phone?.width ?? radius * 2 + CAPSULE_W * capsuleScale + 16;
  const ringH = phone?.height ?? radius * 2 + CAPSULE_H * capsuleScale + 16;
  const stageW = ringW;
  const cx = ringW / 2;
  const cy = ringH / 2;
  // Room for the arrows only when there are arrows.
  const stageH = ringH + controls;

  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  offsetRef.current = offset;
  /** An offset the ring is easing towards (arrows, focus), or null. */
  const targetRef = useRef<number | null>(null);
  const dragRef = useRef<{
    lastAngle: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // Scale the fixed-size stage to the room it is given.
  const frameRef = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = frame;
      if (width <= 0) return;
      setRoom((now) =>
        // Fitted to its width, the frame's height is the orbit's own doing.
        now?.width === width && (fit === "width" || now.height === height)
          ? now
          : { width, height },
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    measure();
    return () => observer.disconnect();
  }, [fit]);
  const fitted = room
    ? fit === "box"
      ? Math.min(room.width / stageW, room.height / stageH)
      : room.width / stageW
    : 1;
  const scale =
    Number.isFinite(fitted) && fitted > 0
      ? Math.max(0.35, Math.min(1, fitted))
      : 1;

  // One frame loop, for easing towards a target (arrows, focus). The ring does
  // not move on its own.
  useEffect(() => {
    if (!count || typeof window.requestAnimationFrame !== "function") return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const seconds = Math.min(now - last, 100) / 1000;
      last = now;
      setOffset((previous) => {
        const target = targetRef.current;
        if (target !== null) {
          const gap = target - previous;
          if (Math.abs(gap) < 0.25) {
            targetRef.current = null;
            return target;
          }
          return previous + gap * Math.min(1, seconds * 7);
        }
        return previous;
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [count]);

  const turnTo = useCallback(
    (next: number) => {
      if (reduceMotion) {
        targetRef.current = null;
        setOffset(next);
      } else {
        targetRef.current = next;
      }
    },
    [reduceMotion],
  );

  const step = (direction: 1 | -1) =>
    turnTo((targetRef.current ?? offsetRef.current) + direction * STEP);

  /** Turns the ring the short way until Scope `index` stands at the top. */
  const bringToTop = (index: number) => {
    turnTo(topOffset(index, count, offsetRef.current, Boolean(phone)));
  };

  const angleOf = (event: ReactPointerEvent) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return 0;
    // The ring's centre, scaled with the stage.
    const ratio = box.height / stageH || 1;
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + cy * ratio);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    if (!count || event.button !== 0) return;
    dragRef.current = {
      lastAngle: angleOf(event),
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (!drag.moved) {
      const travelled = Math.hypot(
        event.clientX - drag.startX,
        event.clientY - drag.startY,
      );
      if (travelled < DRAG_THRESHOLD) return;
      drag.moved = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    const angle = angleOf(event);
    let delta = angle - drag.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    drag.lastAngle = angle;
    targetRef.current = null;
    // The capsules follow the pointer round the ring.
    setOffset((previous) => previous - delta);
  };

  const endDrag = () => {
    if (dragRef.current?.moved) {
      suppressClickRef.current = true;
      // A phone's capsules rest in the track's places, never between two.
      if (phone) {
        const between = 360 / (turns ? WINDOW : count);
        turnTo(Math.round(offsetRef.current / between) * between);
      }
    }
    dragRef.current = null;
  };

  return (
    <div
      ref={frameRef}
      data-testid="scope-orbit"
      className={cn("relative w-full", fit === "box" && "h-full")}
      style={fit === "width" ? { height: stageH * scale } : undefined}
    >
      <div
        ref={stageRef}
        className={cn(
          "absolute left-1/2 top-1/2 select-none",
          count > 0 && "cursor-grab touch-none active:cursor-grabbing",
        )}
        style={{
          width: stageW,
          height: stageH,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          // A drag that ends anywhere is a turn: not a pick, and not a click
          // on the background either.
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            event.stopPropagation();
            event.preventDefault();
          }
        }}
      >
        {/* The ring. */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute rounded-[999px] border-[3px] border-dotted",
            tone === "dark"
              ? "border-white/40"
              : "border-[color:var(--look-lavender)]",
            closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
          )}
          style={{
            left: cx - ringX,
            top: cy - ringY,
            width: ringX * 2,
            height: ringY * 2,
          }}
        />

        {world && (
          <OrbitWorld
            world={world}
            closing={closing}
            cx={cx}
            cy={cy}
            size={disc}
            tone={tone}
          />
        )}

        {/* The capsules, in sortOrder so Tab follows the catalogue. */}
        {scopes.map((scope, index) => {
          const { theta, opacity } = capsulePlacement(index, count, offset);
          const radians = (theta * Math.PI) / 180;
          const { x, y } = phone
            ? phone.place(theta)
            : { x: radius * Math.sin(radians), y: -radius * Math.cos(radians) };
          const selected = selectedScopeIds.includes(scope.id);
          return (
            <div
              key={scope.id}
              className="akwaan-float-slot absolute"
              data-testid="scope-orbit-slot"
              data-visible={opacity > 0 ? "true" : "false"}
              style={{
                left: cx - capsuleW / 2,
                top: cy - capsuleH / 2,
                // Scaled about the capsule's own centre, so it stays on the ring.
                transform:
                  capsuleScale === 1
                    ? `translate(${x}px, ${y}px)`
                    : `translate(${x}px, ${y}px) scale(${capsuleScale})`,
                opacity,
                pointerEvents: opacity < 0.5 ? "none" : undefined,
                zIndex: opacity < 1 ? 1 : 2,
              }}
            >
              <div
                className={cn(
                  closing
                    ? "akwaan-orbit-close"
                    : opening && "akwaan-orbit-open",
                )}
                style={
                  {
                    // Inside the scaled slot: undo the scale so the capsule
                    // still flies out of the World's centre.
                    "--orbit-from-x": `${-x / capsuleScale}px`,
                    "--orbit-from-y": `${-y / capsuleScale}px`,
                  } as CSSProperties
                }
              >
                <div className="akwaan-float-x" style={floatTiming(index)}>
                  <div className="akwaan-float-y">
                    <ScopeCapsule
                      scope={scope}
                      tint={scopeTint(index)}
                      selected={selected}
                      disabled={complete && !selected}
                      onToggle={onToggle}
                      onFocus={() => {
                        if (turns && opacity < 1) bringToTop(index);
                      }}
                      {...(phone
                        ? {
                            className: cn(
                              PHONE_CAPSULE,
                              phone.starless && "[&>svg]:hidden",
                              // A long name takes two lines, whole.
                              scope.name.length > 18
                                ? "[&>span:last-child]:text-[13px]"
                                : "[&>span:last-child]:text-[15px]",
                            ),
                            style: { width: capsuleW, height: capsuleH },
                          }
                        : {})}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {turns && !closing && (
          <div
            className="absolute inset-x-0 flex justify-center"
            style={{ top: ringH }}
          >
            <div className="flex items-center gap-1 rounded-full bg-[var(--look-cream)] px-1 py-0.5 text-small font-bold text-[color:var(--look-ink)]">
              <button
                type="button"
                aria-label="النطاقات السابقة"
                onClick={() => step(-1)}
                className="grid size-9 place-items-center rounded-full hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
              <span data-testid="scope-orbit-window" className="px-1">
                <span className="akwaan-numeral">{WINDOW}</span> من{" "}
                <span className="akwaan-numeral">{count}</span>
              </span>
              <button
                type="button"
                aria-label="النطاقات التالية"
                onClick={() => step(1)}
                className="grid size-9 place-items-center rounded-full hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The World in the exact middle of the ring: its artwork in a large disc, and
 * its name on a label across the disc's lower edge.
 */
function OrbitWorld({
  world,
  closing,
  cx,
  cy,
  size,
  tone,
}: {
  world: PlayableWorld;
  closing: boolean;
  /** The ring's centre on the stage. */
  cx: number;
  cy: number;
  /** The disc, in the stage's px. */
  size: number;
  tone: "light" | "dark";
}) {
  const artwork =
    getMediaUrl(world.icon?.url) || getMediaUrl(world.banner?.url) || "";
  return (
    <div
      data-orbit-keep
      data-testid="scope-orbit-world"
      className={cn(
        "absolute",
        closing ? "akwaan-orbit-world-out" : "akwaan-orbit-world-in",
      )}
      style={{
        left: cx - size / 2,
        top: cy - size / 2,
        width: size,
        height: size,
      }}
    >
      <span
        className="absolute inset-0 overflow-hidden rounded-full"
        style={{ background: discTint(world.id) }}
      >
        {artwork && (
          <Image
            src={artwork}
            alt={world.icon?.altText ?? ""}
            unoptimized
            fill
            sizes="260px"
            className="object-cover"
          />
        )}
      </span>
      <h2
        className={cn(
          "absolute left-1/2 m-0 -translate-x-1/2 whitespace-nowrap rounded-full font-normal [font-family:var(--look-title-font)]",
          size < 160
            ? "-bottom-3 px-3 text-[16px] leading-[26px]"
            : "-bottom-4 px-5 py-1 text-h3",
          tone === "dark"
            ? "bg-[var(--look-surface-3)] text-white"
            : "bg-[var(--look-cream)] text-[color:var(--look-ink)]",
        )}
      >
        {world.name}
      </h2>
    </div>
  );
}

/**
 * What is chosen, kept in view even after it turns out of sight on the ring,
 * each removable. `status` and `action` let a screen put its own count and its
 * own confirm button at the ends.
 */
export function ScopeTray({
  scopes,
  selectedScopeIds,
  onToggle,
  status,
  action,
  className,
}: {
  scopes: PlayableScope[];
  selectedScopeIds: string[];
  onToggle: (scopeId: string) => void;
  status?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const chosen = selectedScopeIds
    .map((id) => scopes.findIndex((scope) => scope.id === id))
    .filter((position) => position >= 0)
    .map((position) => ({ scope: scopes[position], tint: scopeTint(position) }));

  return (
    <div
      data-orbit-keep
      data-testid="scope-orbit-tray"
      className={cn(
        "flex min-h-[4rem] w-full flex-wrap items-center gap-3 rounded-[24px] bg-[var(--look-cream)] px-4 py-2.5 text-[color:var(--look-ink)]",
        className,
      )}
    >
      <span className="text-small font-black">
        {status ??
          (chosen.length ? (
            <>
              اخترت <span className="akwaan-numeral">{chosen.length}</span>
            </>
          ) : (
            "اضغط على النطاقات لتختارها"
          ))}
      </span>
      <ul className="flex flex-1 list-none flex-wrap gap-2 p-0">
        {chosen.map(({ scope, tint }) => (
          <li
            key={scope.id}
            className="flex items-center gap-1.5 rounded-full bg-[var(--look-gold)] py-1 pe-1 ps-3 text-small font-bold"
          >
            <i
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ background: tint }}
            />
            {scope.name}
            <button
              type="button"
              aria-label={`إزالة ${scope.name}`}
              onClick={() => onToggle(scope.id)}
              className="grid size-7 place-items-center rounded-full hover:bg-white/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {action}
    </div>
  );
}

"use client";

import {
  useCallback,
  useEffect,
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
/** How far the pointer must travel before a press becomes a drag. */
const DRAG_THRESHOLD = 6;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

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
  const { radius, capsuleScale } = orbitGeometry(count);
  const ringW = radius * 2 + CAPSULE_W * capsuleScale + 16;
  const ringH = radius * 2 + CAPSULE_H * capsuleScale + 16;
  const stageW = ringW;
  const cx = ringW / 2;
  const cy = ringH / 2;
  // Room for the arrows only when there are arrows.
  const stageH = ringH + (turns ? CONTROLS_H : 0);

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
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const byWidth = frame.clientWidth / stageW;
      const next =
        fit === "box"
          ? Math.min(byWidth, frame.clientHeight / stageH)
          : byWidth;
      if (Number.isFinite(next) && next > 0) {
        setScale(Math.max(0.35, Math.min(1, next)));
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    measure();
    return () => observer.disconnect();
  }, [fit, stageH, stageW]);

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
    const loop = count * STEP;
    const base = index * STEP + STEP / 2 - 180;
    const turnsAway = Math.round((offsetRef.current - base) / loop);
    turnTo(base + turnsAway * loop);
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
    if (dragRef.current?.moved) suppressClickRef.current = true;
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
            "absolute rounded-full border-[3px] border-dashed",
            tone === "dark"
              ? "border-white/45"
              : "border-[hsl(var(--brand-purple)/.5)]",
            closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
          )}
          style={{
            left: cx - radius,
            top: cy - radius,
            width: radius * 2,
            height: radius * 2,
          }}
        />

        {world && (
          <OrbitWorld world={world} closing={closing} cx={cx} cy={cy} />
        )}

        {/* The capsules, in sortOrder so Tab follows the catalogue. */}
        {scopes.map((scope, index) => {
          const { theta, opacity } = capsulePlacement(index, count, offset);
          const radians = (theta * Math.PI) / 180;
          const x = radius * Math.sin(radians);
          const y = -radius * Math.cos(radians);
          const selected = selectedScopeIds.includes(scope.id);
          return (
            <div
              key={scope.id}
              className="akwaan-float-slot absolute"
              data-testid="scope-orbit-slot"
              data-visible={opacity > 0 ? "true" : "false"}
              style={{
                left: cx - CAPSULE_W / 2,
                top: cy - CAPSULE_H / 2,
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
            <div className="flex items-center gap-1 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-1 py-0.5 text-small font-bold text-[hsl(var(--brand-navy))]">
              <button
                type="button"
                aria-label="النطاقات السابقة"
                onClick={() => step(-1)}
                className="grid size-9 place-items-center rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-purple))]"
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
                className="grid size-9 place-items-center rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-purple))]"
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
}: {
  world: PlayableWorld;
  closing: boolean;
  /** The ring's centre on the stage. */
  cx: number;
  cy: number;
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
        left: cx - DISC / 2,
        top: cy - DISC / 2,
        width: DISC,
        height: DISC,
      }}
    >
      <span
        className="absolute inset-0 overflow-hidden rounded-full border-[3px] border-[hsl(var(--brand-navy))] shadow-[6px_7px_0_hsl(var(--brand-navy))]"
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
      <h2 className="absolute -bottom-4 left-1/2 m-0 -translate-x-1/2 whitespace-nowrap rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 py-1 font-display text-h3 font-black text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]">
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
        "flex min-h-[4rem] w-full flex-wrap items-center gap-3 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 py-2.5 shadow-[4px_5px_0_hsl(var(--brand-navy))]",
        className,
      )}
    >
      <span className="font-display text-small font-black text-[hsl(var(--brand-navy))]">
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
            className="flex items-center gap-1.5 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-[#F6E3B4] py-1 pe-1 ps-3 text-small font-semibold text-[hsl(var(--brand-navy))]"
          >
            <i
              aria-hidden="true"
              className="size-2.5 rounded-full border-[1.5px] border-[hsl(var(--brand-navy))]"
              style={{ background: tint }}
            />
            {scope.name}
            <button
              type="button"
              aria-label={`إزالة ${scope.name}`}
              onClick={() => onToggle(scope.id)}
              className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-white/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-purple))]"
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

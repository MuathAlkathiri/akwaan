"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlayableScope, PlayableWorld } from "../types";
import { ScopeCapsule } from "./scope-capsule";
import { scopeTint } from "./scope-tint";
import { WorldDisc } from "./world-disc";

/**
 * The Scopes of one World as an orbit: the World in the middle, its Scopes as
 * capsules on a ring around it.
 *
 * Up to eight capsules sit on the ring at once. A World with more turns: the
 * ring drifts very slowly on its own, and the player can drag it or step it
 * with the arrows. A capsule leaves at the bottom on one side while the next
 * comes in on the other, fading through the bottom of the ring.
 *
 * The drift is deliberately slow (about one capsule every half minute) and it
 * stops while the pointer is over the orbit or keyboard focus is inside it, so
 * nobody has to chase a Scope to press it.
 *
 * Focus order follows `sortOrder`, not where a capsule happens to be on the
 * ring. Tabbing to a capsule that has drifted out of view turns the ring to
 * bring it to the top.
 */

const RADIUS = 222;
const MAX_VISIBLE = 8;
const STEP = 360 / MAX_VISIBLE;
/** Degrees per second. One capsule step every ~37 seconds. */
const DRIFT_DEG_PER_SEC = 1.2;
/** Half the capsule (144 × 88). */
const HALF_W = 72;
const HALF_H = 44;
const STAGE_W = 600;
const STAGE_H = 552;
const CX = STAGE_W / 2;
const CY = STAGE_H / 2;
/** How far the pointer must travel before a press becomes a drag. */
const DRAG_THRESHOLD = 6;
/** The World disc is drawn smaller than on the home screen to clear the ring. */
const DISC_SCALE = 0.82;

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

function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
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
  if (count <= MAX_VISIBLE) {
    return { theta: (index * 360) / count, opacity: 1 };
  }
  // The Scopes stand on a loop longer than the ring. The ring shows a window of
  // eight of them; the seam of the window is the bottom of the ring.
  // Half a step in, so at rest the seam falls between two capsules and all
  // eight stand in full view; only a capsule passing the seam fades.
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
  animateOpen,
  worldTransitionName,
}: {
  world?: PlayableWorld;
  /**
   * The home card's World disc morphs into this one when the page supports
   * view transitions, so it needs the same name the card's disc carries.
   */
  worldTransitionName?: string;
  /** Already filtered to the selectable ones and sorted by `sortOrder`. */
  scopes: PlayableScope[];
  selectedScopeIds: string[];
  complete: boolean;
  onToggle: (scopeId: string) => void;
  /** The opening spin plays once per visit to this step, never again. */
  animateOpen: boolean;
}) {
  const reduceMotion = useMediaQuery(REDUCED_MOTION, false);
  // Fixed at mount: the ring re-renders every frame while it drifts, and the
  // opening must not be cut short or replayed by any of those renders.
  const [opening] = useState(animateOpen);
  const count = scopes.length;
  const turns = count > MAX_VISIBLE;

  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  offsetRef.current = offset;
  /** An offset the ring is easing towards (arrows, focus), or null. */
  const targetRef = useRef<number | null>(null);
  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const dragRef = useRef<{
    lastAngle: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // One frame loop for the drift and for easing towards a target.
  useEffect(() => {
    if (!turns || typeof window.requestAnimationFrame !== "function") return;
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
        const paused =
          reduceMotion || hoverRef.current || focusRef.current || dragRef.current?.moved;
        return paused ? previous : previous + DRIFT_DEG_PER_SEC * seconds;
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [turns, reduceMotion]);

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
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    if (!turns || event.button !== 0) return;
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

  const chosen = selectedScopeIds
    .map((id) => scopes.findIndex((scope) => scope.id === id))
    .filter((position) => position >= 0)
    .map((position) => ({ scope: scopes[position], tint: scopeTint(position) }));

  return (
    <div className="flex flex-col items-center gap-4" data-testid="scope-orbit">
      <div
        ref={stageRef}
        className={cn(
          "relative select-none",
          turns && "cursor-grab touch-none active:cursor-grabbing",
        )}
        style={{ width: STAGE_W, height: STAGE_H }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") hoverRef.current = true;
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
        }}
        onFocus={(event) => {
          // Keyboard focus holds the ring still. A mouse is already covered by
          // hover, and a click's leftover focus must not freeze it for good.
          focusRef.current = isFocusVisible(event.target);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            focusRef.current = false;
          }
        }}
        onClickCapture={(event) => {
          // A drag that ends over a capsule is a turn, not a pick.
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
          className="absolute rounded-full border-[3px] border-dashed border-[hsl(var(--brand-purple)/.45)]"
          style={{
            left: CX - RADIUS,
            top: CY - RADIUS,
            width: RADIUS * 2,
            height: RADIUS * 2,
          }}
        />

        {/* The World. */}
        <div
          aria-hidden="true"
          className="akwaan-soft-pop pointer-events-none absolute"
          style={{ left: CX - 100 * DISC_SCALE, top: CY - 150 * DISC_SCALE }}
        >
          <div
            style={{
              width: 200 * DISC_SCALE,
              height: 250 * DISC_SCALE,
              viewTransitionName: worldTransitionName,
            }}
          >
            {/* Scaled rather than resized: the disc is drawn in fixed units. */}
            <div
              className="origin-top-left"
              style={{ transform: `scale(${DISC_SCALE})` }}
            >
              {world ? (
                <WorldDisc world={world} />
              ) : (
                <span className="mt-[3.125rem] block size-[12.5rem] rounded-full bg-muted" />
              )}
            </div>
          </div>
        </div>
        {world && (
          <span
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-3 py-0.5 font-display text-small font-black text-[hsl(var(--brand-navy))]"
            style={{ top: CY + 100 * DISC_SCALE + 6 }}
          >
            {world.name}
          </span>
        )}

        {/* The capsules, in sortOrder so Tab follows the catalogue. */}
        {scopes.map((scope, index) => {
          const { theta, opacity } = capsulePlacement(index, count, offset);
          const radians = (theta * Math.PI) / 180;
          const x = RADIUS * Math.sin(radians);
          const y = -RADIUS * Math.cos(radians);
          const selected = selectedScopeIds.includes(scope.id);
          return (
            <div
              key={scope.id}
              className="absolute"
              data-testid="scope-orbit-slot"
              data-visible={opacity > 0 ? "true" : "false"}
              style={{
                left: CX - HALF_W,
                top: CY - HALF_H,
                transform: `translate(${x}px, ${y}px)`,
                opacity,
                pointerEvents: opacity < 0.5 ? "none" : undefined,
                zIndex: opacity < 1 ? 0 : 1,
              }}
            >
              <div
                className={cn(opening && "akwaan-orbit-open")}
                style={
                  {
                    "--orbit-from-x": `${-x}px`,
                    "--orbit-from-y": `${-y}px`,
                  } as CSSProperties
                }
              >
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
          );
        })}
      </div>

      {turns && (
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
            <span className="akwaan-numeral">{MAX_VISIBLE}</span> من{" "}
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
      )}

      {/* What is chosen stays here even after it turns out of view. */}
      <div
        data-testid="scope-orbit-tray"
        className="flex min-h-[3.75rem] w-full flex-wrap items-center gap-2 rounded-[18px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 py-2 shadow-[4px_5px_0_hsl(var(--brand-navy))]"
      >
        <span className="font-display text-small font-black text-[hsl(var(--brand-navy))]">
          {chosen.length ? (
            <>
              اخترت <span className="akwaan-numeral">{chosen.length}</span>
            </>
          ) : turns ? (
            "اسحب المدار أو استخدم الأسهم لترى بقية النطاقات"
          ) : (
            "اضغط على النطاقات لتختارها"
          )}
        </span>
        <ul className="flex list-none flex-wrap gap-2">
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
      </div>
    </div>
  );
}

/**
 * «مدار / قائمة»: the orbit for browsing, the list for whoever already knows
 * what they want. Shown only where the orbit fits (tablet width and up).
 */
export function ScopeViewSwitch({
  view,
  onChange,
}: {
  view: "orbit" | "list";
  onChange: (view: "orbit" | "list") => void;
}) {
  const options = [
    { value: "orbit", label: "مدار" },
    { value: "list", label: "قائمة" },
  ] as const;
  return (
    <div
      role="group"
      aria-label="طريقة العرض"
      className="flex overflow-hidden rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white font-display text-small font-black"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={view === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "px-4 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--brand-purple))]",
            view === option.value
              ? "bg-[hsl(var(--brand-navy))] text-white"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

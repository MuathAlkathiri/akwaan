"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactNode,
} from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { BLOCKS, SIZE } from "./eraser-canvas";
import { pixels, readRgb } from "./eraser-paint";
import styles from "./eraser.module.css";
import type { Point } from "./eraser-tools";
import type { EraserDrawing } from "./use-eraser-drawing";

/** The canvas is this much sharper than the picture, so its edges are calm. */
const SHARP = 768;
/** A cell the rival takes stays in their colour this long. */
const HOT_MS = 260;
const BACK_AFTER_MS = 500;
const BACK_MS = 900;

/** One finger on the page, in cells. Returning false lets go of it. */
export interface BoardHand {
  down: (at: Point) => boolean | void;
  move: (at: Point) => void;
  up: () => void;
}

/**
 * The page everybody looks at: the same picture on a phone and on the TV.
 *
 * It repaints from the drawing itself, never from React, and at most once a
 * frame. With a `hand` it takes one finger, and the finger only draws: it never
 * scrolls or zooms the phone.
 */
export const EraserBoard = forwardRef<
  HTMLDivElement,
  {
    drawing: EraserDrawing;
    /** The erasing team, whose colour everything of the rival's wears. */
    rivalSlot: TeamSlot;
    label: string;
    /** The whole drawing, with what was erased coming back. */
    reveal?: boolean;
    /** The rival's eraser over the page. */
    rubber?: number | null;
    hand?: BoardHand;
    /** Under the ink: the drawer's tracing shape. */
    paper?: ReactNode;
    children?: ReactNode;
    className?: string;
  }
>(function EraserBoard(
  {
    drawing,
    rivalSlot,
    label,
    reveal = false,
    rubber = null,
    hand,
    paper,
    children,
    className,
  },
  forwarded,
) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(forwarded, () => box.current!);
  const { client, watch } = drawing;

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || !client) return;
    const small = document.createElement("canvas");
    small.width = SIZE;
    small.height = SIZE;
    const smallContext = small.getContext("2d")!;
    const tint = readRgb(getComputedStyle(element).color);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let erased = client.sync.whole();
    let hot: { cells: number[]; until: number }[] = [];
    let frame = 0;
    const opened = performance.now();
    const paint = (now: number) => {
      frame = 0;
      hot = hot.filter(({ until }) => until > now);
      const back = !reveal
        ? 0
        : still?.matches
          ? 1
          : Math.min(1, Math.max(0, now - opened - BACK_AFTER_MS) / BACK_MS);
      const data = pixels(client.sync.view(), {
        erased: { cells: erased.back, colours: erased.grid, back },
        hot: hot.flatMap(({ cells }) => cells),
        tint,
      });
      const image = smallContext.createImageData(SIZE, SIZE);
      image.data.set(data);
      smallContext.putImageData(image, 0, 0);
      context.clearRect(0, 0, SHARP, SHARP);
      context.imageSmoothingQuality = "high";
      context.drawImage(small, 0, 0, SHARP, SHARP);
      if (hot.length || (reveal && back < 1)) ask();
    };
    const ask = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };
    ask();
    const unwatch = watch(({ applied, replayed }) => {
      // What the rival took is worked out again only when it can have changed.
      if (replayed || applied.some(({ op }) => "ebuc".includes(op[0])))
        erased = client.sync.whole();
      const cells = applied.flatMap((one) => one.cells);
      if (cells.length) hot.push({ cells, until: performance.now() + HOT_MS });
      ask();
    });
    return () => {
      unwatch();
      window.cancelAnimationFrame(frame);
    };
  }, [client, watch, reveal, rivalSlot]);

  // ── The finger ───────────────────────────────────────────────────────────
  const holding = useRef<number | null>(null);
  const cellAt = (event: { clientX: number; clientY: number }): Point => {
    const frame = canvas.current!.getBoundingClientRect();
    const cell = (value: number, side: number) =>
      Math.max(0, Math.min(SIZE - 1, Math.floor((value / side) * SIZE)));
    return [
      cell(event.clientX - frame.left, frame.width),
      cell(event.clientY - frame.top, frame.height),
    ];
  };
  const latest = useRef(hand);
  latest.current = hand;
  const letGo = (pointerId: number) => {
    if (holding.current !== pointerId) return;
    holding.current = null;
    latest.current?.up();
  };
  // Some phones scroll or zoom whatever `touch-action` says.
  const takes = Boolean(hand);
  useEffect(() => {
    const element = box.current;
    if (!element || !takes) return;
    const stay = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };
    element.addEventListener("touchstart", stay, { passive: false });
    element.addEventListener("touchmove", stay, { passive: false });
    return () => {
      element.removeEventListener("touchstart", stay);
      element.removeEventListener("touchmove", stay);
    };
  }, [takes]);

  return (
    <div
      ref={box}
      data-testid="eraser-board"
      className={cn(styles.board, takes && styles.touch, className)}
      {...(hand
        ? {
            onPointerDown: (event) => {
              // A second finger, or a palm, is not a second pen.
              if (holding.current !== null || event.button > 0) return;
              holding.current = event.pointerId;
              event.currentTarget.setPointerCapture?.(event.pointerId);
              if (hand.down(cellAt(event)) === false) holding.current = null;
            },
            onPointerMove: (event) => {
              if (holding.current !== event.pointerId) return;
              const { nativeEvent } = event;
              const between = nativeEvent.getCoalescedEvents?.() ?? [];
              for (const one of between.length ? between : [nativeEvent])
                hand.move(cellAt(one));
            },
            onPointerUp: (event) => letGo(event.pointerId),
            onPointerCancel: (event) => letGo(event.pointerId),
            onLostPointerCapture: (event) => letGo(event.pointerId),
          }
        : {})}
    >
      {paper}
      <canvas
        ref={canvas}
        width={SHARP}
        height={SHARP}
        role="img"
        aria-label={label}
        style={{ color: `hsl(var(--team-${rivalSlot}-base))` }}
      />
      {rubber !== null && (
        <span
          aria-hidden
          data-testid="eraser-rubber"
          className={styles.rubber}
          style={{
            left: `${(((rubber % BLOCKS) + 0.5) / BLOCKS) * 100}%`,
            top: `${((Math.floor(rubber / BLOCKS) + 0.5) / BLOCKS) * 100}%`,
          }}
        >
          <Rubber slot={rivalSlot} />
        </span>
      )}
      {drawing.guarded && (
        <strong
          data-testid="eraser-guarded"
          className={styles.stamp}
          style={{
            background: `hsl(var(--team-${rivalSlot === "1" ? "2" : "1"}-base))`,
          }}
        >
          صدّ!
        </strong>
      )}
      {children}
    </div>
  );
});

/** The eraser itself, in its team's colour. */
export function Rubber({ slot }: { slot: TeamSlot }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="block w-full">
      <g stroke="var(--look-ink)" strokeWidth="2.5" strokeLinejoin="round">
        <path
          d="M17 41L5 29a4 4 0 010-6L23 5a4 4 0 016 0l14 14a4 4 0 010 6L27 41z"
          fill={`hsl(var(--team-${slot}-base))`}
        />
        <path d="M17 41L5 29a4 4 0 010-6l8-8 20 20-6 6z" fill="white" />
      </g>
    </svg>
  );
}

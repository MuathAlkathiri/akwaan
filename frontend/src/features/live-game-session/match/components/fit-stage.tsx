"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Below this the room can no longer read the screen; scrolling is kinder. */
export const FIT_STAGE_MIN_ZOOM = 0.7;

/**
 * The shared screen, fitted to the room's screen.
 *
 * A Match is watched from a sofa, so a stage that scrolls is a stage half of
 * the room cannot see. Every stage is laid out for a large TV; on a smaller
 * screen — a laptop on a table — the whole stage is zoomed down together until
 * it fits, so nothing gets squeezed into anything else and every card keeps
 * its proportions. Only past `FIT_STAGE_MIN_ZOOM` does it fall back to
 * scrolling.
 *
 * CSS `zoom` rather than a transform: it changes layout, so a zoomed stage
 * still fills the width it is given and reflows into it, and percentages still
 * resolve against the real region.
 *
 * Phones never come here: below `md` the stage keeps its natural flow.
 */
export function FitStage({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    // Nothing to measure without a layout engine (tests, very old browsers):
    // the stage simply keeps its natural flow.
    if (
      !element ||
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function" ||
      typeof ResizeObserver === "undefined"
    ) {
      return;
    }
    const wide = window.matchMedia("(min-width: 768px)");
    let frame = 0;

    const fit = () => {
      frame = 0;
      if (!wide.matches) {
        element.style.zoom = "";
        delete element.dataset.fitZoom;
        return;
      }
      // Start from the natural size every time, so a stage that got smaller
      // grows back instead of staying shrunk.
      element.style.zoom = "1";
      let zoom = 1;
      // Width reflows as the zoom changes, so converge rather than divide once.
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const needed = element.scrollHeight;
        const available = element.clientHeight;
        if (needed <= available + 1 || zoom <= FIT_STAGE_MIN_ZOOM) break;
        zoom = Math.max(
          FIT_STAGE_MIN_ZOOM,
          zoom * (available / needed) - 0.005,
        );
        element.style.zoom = String(zoom);
      }
      element.dataset.fitZoom = zoom.toFixed(2);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(fit);
    };

    fit();
    const resize = new ResizeObserver(schedule);
    resize.observe(element.parentElement ?? element);
    const mutations = new MutationObserver(schedule);
    mutations.observe(element, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    // A picture arriving changes the height without changing the tree.
    element.addEventListener("load", schedule, true);
    wide.addEventListener("change", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      element.removeEventListener("load", schedule, true);
      wide.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-testid="fit-stage"
      className={cn("md:overflow-y-auto", className)}
    >
      {children}
    </div>
  );
}

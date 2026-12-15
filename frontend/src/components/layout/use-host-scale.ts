"use client";

import { useLayoutEffect } from "react";
import { applyHostScale, hostScaleForPath } from "./host-scale";

/**
 * Keeps the page's zoom in step with the screen and the route (see
 * `host-scale.ts`). Runs before paint, so moving from a reading page to a host
 * screen never shows a frame at the wrong size, and again whenever the window
 * changes size — a laptop mirrored to a television mid-Match included.
 */
export function useHostScale(pathname: string) {
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const body = document.body;
    let frame = 0;
    const update = () => {
      frame = 0;
      applyHostScale(
        body,
        hostScaleForPath(pathname, window.innerWidth, window.innerHeight),
      );
    };
    update();
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  // Leaving the app shell altogether (unmount) leaves no zoom behind.
  useLayoutEffect(
    () => () => {
      if (typeof document !== "undefined") applyHostScale(document.body, 1);
    },
    [],
  );
}

"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Below this the room can no longer read the screen; scrolling is kinder. */
export const FIT_STAGE_MIN_ZOOM = 0.7;
/**
 * Past this a stage stops growing. A short question card on a 1080p television
 * would otherwise be blown up until its words looked like a poster.
 */
export const FIT_STAGE_MAX_ZOOM = 1.45;

/** Binary-search steps between the two bounds: about 0.006 apart at the end. */
const SEARCH_STEPS = 8;

/**
 * The shared screen, fitted to the room's screen — in both directions.
 *
 * A Match is watched from a sofa, so a stage that scrolls is a stage half of
 * the room cannot see, and a stage drawn small in the middle of an empty
 * television is a stage the back row cannot read. So the whole stage is zoomed
 * together to the largest size that still fits the region it is given: down on
 * a laptop whose screen is short, up on a television with room to spare.
 * Nothing gets squeezed into anything else and every card keeps its
 * proportions. Only past `FIT_STAGE_MIN_ZOOM` does it fall back to scrolling.
 *
 * CSS `zoom` rather than a transform: it changes layout, so a zoomed stage
 * still fills the width it is given and reflows into it, and percentages still
 * resolve against the real region.
 *
 * It refits when the region changes size or the stage changes shape. A change
 * of size or text alone — the countdown ticking, a score — only refits if the stage no
 * longer fits. Refitting on every tick reset the zoom, overflowed the region
 * for a moment and made macOS flash its scrollbar once a second.
 *
 * Phones never come here: below `md` the stage keeps its natural flow.
 *
 * On a host screen the whole page is already zoomed to the room's screen
 * (`components/layout/host-scale.ts`), so the region measured here is in the
 * reference laptop's px whatever the screen: a television hands FitStage the
 * same region a laptop does, FitStage picks the same zoom it picked there, and
 * the two multiply. Nothing here needs to know about the outer zoom — every
 * size it compares (`scrollHeight` with `clientHeight`) is in the stage's own
 * px — and it must not try to grow the stage to the television on its own,
 * which would apply the screen's size twice.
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
    // Whether the next fit has to search again, or may keep the zoom it has
    // while the stage still fits.
    let reshaped = true;
    // A ceiling learnt from a zoom that fitted while it was measured and then
    // overflowed a frame later (see `verify`). Cleared when the region or the
    // stage's shape changes.
    let ceiling = Number.POSITIVE_INFINITY;
    let verifyFrame = 0;

    const fits = () =>
      element.scrollHeight <= element.clientHeight + 1 &&
      element.scrollWidth <= element.clientWidth + 1;
    const apply = (zoom: number) => {
      element.style.zoom = String(zoom);
    };

    const fit = () => {
      frame = 0;
      if (!wide.matches) {
        element.style.zoom = "";
        element.style.overflowY = "";
        delete element.dataset.fitZoom;
        reshaped = true;
        return;
      }
      // A stage already laid out against the viewport caps how far it grows.
      const capped = Number(
        element.querySelector<HTMLElement>("[data-fit-max-zoom]")?.dataset
          .fitMaxZoom,
      );
      const maxZoom = Math.max(
        FIT_STAGE_MIN_ZOOM,
        Math.min(
          capped > 0
            ? Math.max(FIT_STAGE_MIN_ZOOM, Math.min(FIT_STAGE_MAX_ZOOM, capped))
            : FIT_STAGE_MAX_ZOOM,
          ceiling,
        ),
      );
      const current = Number(element.dataset.fitZoom);
      const search = reshaped || !current;
      reshaped = false;
      // Same shape, new text: the zoom stands while it still fits — and a stage
      // already scrolling at the smallest size has nowhere further to go.
      if (!search && (fits() || current <= FIT_STAGE_MIN_ZOOM)) return;
      // The probes below overflow the stage on purpose. A clipped stage has no
      // scrollbar to show while they do.
      element.style.overflowY = "hidden";

      let zoom: number;
      apply(maxZoom);
      if (fits()) {
        zoom = maxZoom;
      } else {
        apply(FIT_STAGE_MIN_ZOOM);
        if (!fits()) {
          zoom = FIT_STAGE_MIN_ZOOM;
        } else {
          // Width reflows as the zoom changes, so the height is not
          // proportional to it: search rather than divide.
          let low = FIT_STAGE_MIN_ZOOM;
          let high = maxZoom;
          for (let step = 0; step < SEARCH_STEPS; step += 1) {
            const middle = (low + high) / 2;
            apply(middle);
            if (fits()) low = middle;
            else high = middle;
          }
          zoom = Math.floor(low * 1000) / 1000;
        }
      }
      apply(zoom);
      // Too tall even at the smallest readable size: let it scroll.
      if (!fits()) element.style.overflowY = "auto";
      element.dataset.fitZoom = zoom.toFixed(2);
      verifyLater(zoom);
    };
    // Some stages settle a frame after they are zoomed — a ring or a picture
    // sized by its own ResizeObserver — and come out taller than they were
    // measured. Nothing inside the stage is observed that deeply, so a zoom
    // that fitted during the search is checked again two frames on, and if
    // the stage now overflows, the search runs again below it.
    const verifyLater = (zoom: number) => {
      if (verifyFrame) window.cancelAnimationFrame(verifyFrame);
      verifyFrame = window.requestAnimationFrame(() => {
        verifyFrame = window.requestAnimationFrame(() => {
          verifyFrame = 0;
          if (fits() || zoom <= FIT_STAGE_MIN_ZOOM) return;
          ceiling = Math.max(FIT_STAGE_MIN_ZOOM, zoom - 0.02);
          reshaped = true;
          schedule();
        });
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(fit);
    };
    const reshape = () => {
      reshaped = true;
      ceiling = Number.POSITIVE_INFINITY;
      schedule();
    };

    fit();
    const resize = new ResizeObserver(reshape);
    resize.observe(element.parentElement ?? element);
    // Content that grows or shrinks without a DOM change (a panel opening by
    // transition, a font arriving) refits only if it no longer fits — the same
    // rule as new text, so a stage clipped while probing is never left so.
    const content = new ResizeObserver(schedule);
    for (const child of Array.from(element.children)) content.observe(child);
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList"))
        reshaped = true;
      schedule();
    });
    mutations.observe(element, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    // A picture arriving changes the height without changing the tree.
    element.addEventListener("load", reshape, true);
    wide.addEventListener("change", reshape);
    // A web font arriving reflows every line without changing the tree.
    let fontsLive = true;
    void document.fonts?.ready.then(() => {
      if (fontsLive) reshape();
    });
    return () => {
      fontsLive = false;
      if (frame) window.cancelAnimationFrame(frame);
      if (verifyFrame) window.cancelAnimationFrame(verifyFrame);
      resize.disconnect();
      content.disconnect();
      mutations.disconnect();
      element.removeEventListener("load", reshape, true);
      wide.removeEventListener("change", reshape);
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

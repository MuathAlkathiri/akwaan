"use client";

import { useLayoutEffect, useRef } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";

const ONE_LINE_LEADING = 1.33;
const TWO_LINE_LEADING = 1.2;
/** The size text is measured at, so whole-pixel widths stay precise. */
const PROBE_PX = 100;

export interface LabelSizes {
  /** One line: the usual size, and the smallest worth keeping on one line. */
  oneLine: { max: number; min: number };
  /** The largest size for a name that needs two lines. */
  twoLineMax: number;
}

/**
 * The font size and lines for a name in its box, from the measured width of
 * the text (in ems). One line is kept down to `oneLine.min`; a longer name
 * takes two lines at the largest size that fits both the width and the height.
 */
export function fitLabel({
  lineEm,
  splitEm,
  width,
  height,
  sizes,
}: {
  /** Width of the whole name on one line. */
  lineEm: number;
  /** Width of its wider line once split in two at the best space. */
  splitEm: number;
  width: number;
  height: number;
  sizes: LabelSizes;
}): { size: number; lines: 1 | 2 } {
  const one = Math.min(sizes.oneLine.max, Math.floor(width / lineEm));
  if (one >= sizes.oneLine.min) return { size: one, lines: 1 };
  const two = Math.min(
    sizes.twoLineMax,
    Math.floor(width / splitEm),
    Math.floor(height / 2 / TWO_LINE_LEADING),
  );
  return two > one ? { size: two, lines: 2 } : { size: one, lines: 1 };
}

/** Every way to put the name on two lines, as pairs of lines. */
function splits(text: string): string[][] {
  const words = text.trim().split(/\s+/);
  return words
    .slice(1)
    .map((_word, index) => [
      words.slice(0, index + 1).join(" "),
      words.slice(index + 1).join(" "),
    ]);
}

/**
 * A name that always shows in full inside its parent box. Where nothing is
 * laid out (tests) it keeps the usual size.
 */
export function FitLabel({
  text,
  sizes,
  height,
  className,
}: {
  text: string;
  sizes: LabelSizes;
  /** Room for the name; the parent's inner height when left out. */
  height?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const { max, min } = sizes.oneLine;
  const { twoLineMax } = sizes;

  useLayoutEffect(() => {
    const element = ref.current;
    const box = element?.parentElement;
    if (!element || !box) return;
    let live = true;

    const fit = () => {
      if (!live) return;
      const probe = document.createElement("span");
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-size:${PROBE_PX}px`;
      element.appendChild(probe);
      const em = (value: string) => {
        probe.textContent = value;
        return probe.offsetWidth / PROBE_PX;
      };
      const lineEm = em(text);
      const splitEm = Math.min(
        lineEm,
        ...splits(text).map((lines) => Math.max(...lines.map(em))),
      );
      probe.remove();
      const style = getComputedStyle(box);
      const width =
        box.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      if (!lineEm || width <= 0) return;
      const { size, lines } = fitLabel({
        lineEm,
        splitEm,
        width,
        height: height ?? box.clientHeight,
        sizes: { oneLine: { max, min }, twoLineMax },
      });
      element.style.fontSize = `${size}px`;
      element.style.lineHeight = String(
        lines === 1 ? ONE_LINE_LEADING : TWO_LINE_LEADING,
      );
      element.style.whiteSpace = lines === 1 ? "nowrap" : "normal";
    };

    fit();
    // The play face can land after the first paint, with other widths.
    void document.fonts?.ready.then(fit);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    observer?.observe(box);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [text, max, min, twoLineMax, height]);

  return (
    <strong
      ref={ref}
      className={cn("max-w-full text-center font-bold", className)}
      style={{ fontSize: max, lineHeight: ONE_LINE_LEADING }}
    >
      <BidiText>{text}</BidiText>
    </strong>
  );
}

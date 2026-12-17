import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** A length for the rays' centre: px as a number, or any CSS length. */
type Length = number | string;

const toCss = (value: Length) =>
  typeof value === "number" ? `${value}px` : value;

/**
 * A World's rays: twelve of them, each 15° wide with a 15° gap after it,
 * turning around one point. The ray is the World's colour (`--world-ray`, from
 * `lobby-world-rays.ts`); the gap is that colour mixed with white, never plain
 * white.
 *
 * A background and nothing else: hidden from screen readers, never in the way
 * of a click, and still. It fills its positioned parent (`absolute inset-0`),
 * and a conic gradient covers whatever box it is given, so it never needs to
 * know how big the screen is. The centre is in the box's own px or any CSS
 * length; the board puts it on a planet, the lobby can put it anywhere.
 */
export function WorldRays({
  color,
  centerX = "50%",
  centerY = "50%",
  className,
  ...rest
}: {
  /** The ray colour: a whole CSS colour, such as `worldRayColor(slug)`. */
  color: string;
  centerX?: Length;
  centerY?: Length;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      aria-hidden
      data-world-ray={color}
      {...rest}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
      style={
        {
          "--world-ray": color,
          backgroundImage: `repeating-conic-gradient(from 0deg at ${toCss(centerX)} ${toCss(centerY)}, color-mix(in srgb, var(--world-ray) 62%, white) 0deg 15deg, var(--world-ray) 15deg 30deg)`,
        } as CSSProperties
      }
    />
  );
}

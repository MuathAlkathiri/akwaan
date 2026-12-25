import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** A length for the rays' centre: px as a number, or any CSS length. */
type Length = number | string;

const toCss = (value: Length) =>
  typeof value === "number" ? `${value}px` : value;

/**
 * A World's light on a screen that is still on the white page: its colour
 * (`--world-ray`, from `lobby-world-rays.ts`) as one soft glow around a point.
 * It was twelve rays until the new look; the name stays with its callers. A
 * screen inside a `LookStage` has the page's own glow, so this one hides.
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
          backgroundImage: `radial-gradient(75% 85% at ${toCss(centerX)} ${toCss(centerY)}, var(--world-ray), color-mix(in srgb, var(--world-ray) 45%, white) 100%)`,
        } as CSSProperties
      }
    />
  );
}

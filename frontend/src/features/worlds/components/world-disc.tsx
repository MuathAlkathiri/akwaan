import Image from "next/image";
import { cn } from "@/lib/utils";
import { getMediaUrl } from "@/lib/api/media-url";
import type { PlayableWorld } from "../types";

/**
 * A World as the identity draws it: its planet standing on the page, a thin
 * gold orbit wrapped round it, and a small moon on the orbit.
 *
 * The artwork is a SLOT, never a shipped file. Every World's picture is
 * uploaded by an admin, so this component draws whatever the catalogue gives
 * it and draws a plain tinted disc when the catalogue gives nothing. Hardcoding
 * artwork here would mean a World added next month looks broken until someone
 * remembers to edit this file — and it would put pictures in the repository
 * that nobody cleared the rights to.
 *
 * The frame adds nothing the artwork already has. World art is a square,
 * transparent picture whose planet fills about four fifths of it and which
 * carries its own rim glow and ground shadow; a tinted disc or a second shadow
 * behind it made the planet look set into a coin.
 */

/**
 * The disc tint, chosen from the identity's palette by the World's own id.
 *
 * Deterministic rather than random, so a World keeps its colour between
 * visits, and derived rather than mapped, so a new World is tinted the moment
 * it exists instead of falling back to grey until someone adds it to a list.
 */
const DISC_TINTS = [
  "#E3DAF6", // lavender
  "#DDEED6", // sage
  "#F1DCEC", // blush
  "#EFE3C6", // sand
  "#D9E8F0", // sky
] as const;

export function discTint(worldId: string): string {
  let sum = 0;
  for (const char of worldId) sum = (sum + char.charCodeAt(0)) % 9973;
  return DISC_TINTS[sum % DISC_TINTS.length];
}

/**
 * How much larger than the box the picture is drawn, so the planet inside it
 * — not the picture's transparent margin — is what fills the box.
 */
const ARTWORK_SCALE = 1.28;

/**
 * The orbit, in the box's own 200-unit space. It is centred a little below the
 * planet's middle and reaches about 13 units past each side of the box, which
 * is what the gap between two World cards has to clear.
 */
const ORBIT = { cx: 100, cy: 110, rx: 116, ry: 33, tilt: -14 } as const;
const ORBIT_TRANSFORM = `rotate(${ORBIT.tilt} ${ORBIT.cx} ${ORBIT.cy})`;
const ORBIT_START = `M ${ORBIT.cx - ORBIT.rx} ${ORBIT.cy}`;
const ORBIT_END = `${ORBIT.cx + ORBIT.rx} ${ORBIT.cy}`;
/** The far half passes behind the planet, the near half in front of it. */
const ORBIT_BACK = `${ORBIT_START} A ${ORBIT.rx} ${ORBIT.ry} 0 0 1 ${ORBIT_END}`;
const ORBIT_FRONT = `${ORBIT_START} A ${ORBIT.rx} ${ORBIT.ry} 0 0 0 ${ORBIT_END}`;
/** The moon rides the near half, just inside the orbit's low end. */
const MOON_ANGLE = (160 * Math.PI) / 180;
const MOON = {
  cx: ORBIT.cx + ORBIT.rx * Math.cos(MOON_ANGLE),
  cy: ORBIT.cy + ORBIT.ry * Math.sin(MOON_ANGLE),
} as const;

const ORBIT_SVG =
  "pointer-events-none absolute inset-0 size-full overflow-visible";

export function WorldDisc({
  world,
  className,
}: {
  world: PlayableWorld;
  className?: string;
}) {
  // `banner` is only a fallback for `icon`.
  //
  // `getMediaUrl` answers with an empty string, not null, for anything it
  // cannot resolve, so the fallback is written on emptiness rather than nullish.
  const artwork =
    getMediaUrl(world.icon?.url) || getMediaUrl(world.banner?.url) || "";

  return (
    <span
      className={cn("relative block size-[12.5rem]", className)}
      data-has-artwork={artwork ? "true" : "false"}
    >
      {/* The far half of the orbit, behind the planet. */}
      <svg aria-hidden="true" viewBox="0 0 200 200" className={ORBIT_SVG}>
        <path
          d={ORBIT_BACK}
          fill="none"
          stroke="hsl(var(--brand-gold))"
          strokeWidth="2.5"
          transform={ORBIT_TRANSFORM}
        />
      </svg>

      {artwork ? (
        /* Drawn once, whole, straight on the page: no disc behind it and no
           clip, so the glow and shadow in the picture are the only ones. */
        <span
          data-testid="world-artwork"
          className="pointer-events-none absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2"
          style={{
            width: `${ARTWORK_SCALE * 100}%`,
            height: `${ARTWORK_SCALE * 100}%`,
          }}
        >
          <Image
            src={artwork}
            alt={world.icon?.altText ?? ""}
            unoptimized
            fill
            sizes="256px"
            className="object-contain"
          />
        </span>
      ) : (
        /* No picture yet: a plain tinted disc, so an empty World reads as a
           finished shape rather than as a hole inside an orbit. */
        <span
          data-testid="world-disc-placeholder"
          className="absolute inset-0 block rounded-full"
          style={{ background: discTint(world.id) }}
        />
      )}

      {/* The near half, over the planet, with the moon resting on it. */}
      <svg aria-hidden="true" viewBox="0 0 200 200" className={ORBIT_SVG}>
        <g transform={ORBIT_TRANSFORM}>
          <path
            d={ORBIT_FRONT}
            fill="none"
            stroke="hsl(var(--brand-gold))"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle
            cx={MOON.cx}
            cy={MOON.cy}
            r="7"
            fill="hsl(var(--brand-gold))"
            stroke="hsl(var(--brand-navy))"
            strokeWidth="2"
          />
        </g>
      </svg>
    </span>
  );
}

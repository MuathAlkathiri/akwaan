import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The World as the laptop board draws it: a bigger planet, one dotted ring,
 * and discs of a fixed size standing on it. `world-orbit.tsx` decides what
 * each position is; this file only draws it.
 */

/** Where each slot sits on the 448×330 box: on the ring, right to left. */
export const LAPTOP_SLOT_PLACES = [
  { left: "72.54%", top: "25.45%", labelAbove: true },
  { left: "13.62%", top: "52.73%", labelAbove: true },
  { left: "86.38%", top: "47.27%", labelAbove: false },
  { left: "27.46%", top: "74.55%", labelAbove: false },
] as const;

/** Half of the ring: the back goes behind the planet, the front over it. */
function RingHalf({ front }: { front: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 448 330"
      fill="none"
      stroke="white"
      strokeOpacity=".5"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeDasharray="0.1 11"
      className="absolute inset-0 size-full"
    >
      <path
        transform="translate(224 165) rotate(-15)"
        d={`M-185 0A185 67 0 0 ${front ? 0 : 1} 185 0`}
      />
    </svg>
  );
}

export function LaptopOrbitFrame({
  artwork,
  worldName,
  children,
}: {
  artwork?: string;
  worldName: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative aspect-[448/330] w-full max-w-[448px]">
      <RingHalf front={false} />
      {/* Whole, not cropped to a circle: a World's picture is a cut-out planet
          with things standing on its edge. */}
      <span
        data-testid="laptop-planet"
        data-planet
        className="absolute left-1/2 top-1/2 grid aspect-square w-[57%] -translate-x-1/2 -translate-y-1/2 place-items-center"
      >
        {artwork ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artwork} alt="" className="size-full object-contain" />
        ) : (
          <span className="grid size-[88%] place-items-center rounded-full bg-[var(--look-surface-3)] p-3 text-center text-body font-bold text-white">
            {worldName}
          </span>
        )}
      </span>
      <RingHalf front />
      {children}
    </div>
  );
}

/** The circle, and the challenge's name above or below it. */
export function LaptopNodeBody({
  name,
  labelAbove,
  dim,
  disc,
}: {
  name: string;
  labelAbove: boolean;
  /** Cannot be picked: the name steps back with its circle. */
  dim: boolean;
  disc: ReactNode;
}) {
  return (
    <>
      {disc}
      <span
        className={cn(
          "absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[20px] font-normal leading-[28px] [font-family:var(--look-title-font)]",
          labelAbove ? "bottom-[calc(100%+3px)]" : "top-[calc(100%+5px)]",
          dim && "text-[color:var(--look-lavender)]",
        )}
      >
        {name}
      </span>
    </>
  );
}

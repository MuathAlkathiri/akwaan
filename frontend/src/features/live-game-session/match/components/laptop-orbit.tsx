import { Check, Loader2, Lock, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The World as the laptop board draws it: a bigger planet, one purple ring,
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
      stroke="hsl(var(--brand-purple))"
      strokeWidth="4"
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
        // The board's rays turn around this box's centre.
        data-planet
        className="absolute left-1/2 top-1/2 grid aspect-square w-[57%] -translate-x-1/2 -translate-y-1/2 place-items-center"
      >
        {artwork ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artwork} alt="" className="size-full object-contain" />
        ) : (
          <span className="font-display grid size-[88%] place-items-center rounded-full bg-brand-mist p-3 text-center text-body font-black text-[hsl(var(--brand-navy)/.65)]">
            {worldName}
          </span>
        )}
      </span>
      <RingHalf front />
      {children}
    </div>
  );
}

export function LaptopNodeBody({
  name,
  Icon,
  labelAbove,
  completed,
  ownerFill,
  locked,
  inProgress,
  pending,
  interactive,
}: {
  name: string;
  Icon: LucideIcon;
  labelAbove: boolean;
  completed: boolean;
  /** The winning team's fill; absent on a draw, which stays navy. */
  ownerFill?: string;
  locked: boolean;
  inProgress: boolean;
  pending: boolean;
  interactive: boolean;
}) {
  return (
    <>
      <span
        data-testid="position-disc"
        className={cn(
          "grid size-full place-items-center rounded-full border-4 border-[hsl(var(--brand-navy))] text-[hsl(var(--brand-navy))] group-focus-visible:ring-4 group-focus-visible:ring-[hsl(var(--brand-purple))] group-focus-visible:ring-offset-2",
          completed
            ? cn("text-white", ownerFill ?? "bg-[hsl(var(--brand-navy))]")
            : locked
              ? "border-[3px] border-[hsl(var(--brand-navy)/.22)] bg-muted text-muted-foreground"
              : cn(
                  "shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                  inProgress ? "bg-brand-mist" : "bg-white",
                ),
          interactive &&
            "transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none",
        )}
      >
        {pending ? (
          <Loader2
            className="size-6 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        ) : completed ? (
          <Check className="size-7" strokeWidth={3.4} aria-hidden />
        ) : locked ? (
          <Lock data-testid="position-lock" className="size-5" aria-hidden />
        ) : (
          <Icon className="size-6" aria-hidden />
        )}
      </span>
      <span
        className={cn(
          // Lalezar with a soft white halo, so a name reads on the rays.
          "absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[18px] font-extrabold leading-[28px] [text-shadow:0_0_4px_#fff,0_0_4px_#fff,0_0_4px_#fff]",
          labelAbove ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+11px)]",
          completed && "text-brand-slate",
          locked && "text-muted-foreground",
        )}
      >
        {name}
      </span>
    </>
  );
}

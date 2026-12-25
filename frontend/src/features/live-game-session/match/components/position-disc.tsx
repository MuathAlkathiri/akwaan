import {
  Check,
  Loader2,
  Lock,
  Pause,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** A draw is both teams': each colour on its own side of the screen. */
const DRAW =
  "[background:linear-gradient(90deg,hsl(var(--team-2-base))_50%,hsl(var(--team-1-base))_50%)]";

/**
 * One challenge on the board, as a circle.
 *
 * A colour and a tick mean finished, and nothing else does: the winner's
 * colour, or both on a draw. What is still to be played is cream, what waits
 * half-played is cream in a gold ring, and what cannot be picked is dark with
 * a lock.
 */
export function PositionDisc({
  Icon,
  completed,
  ownerFill,
  locked,
  inProgress,
  paused,
  pending,
  interactive,
  className,
}: {
  Icon: LucideIcon;
  completed: boolean;
  /** The winning team's fill; absent on a draw. */
  ownerFill?: string;
  locked: boolean;
  inProgress: boolean;
  paused: boolean;
  /** The host's tap is on its way. */
  pending: boolean;
  interactive: boolean;
  className?: string;
}) {
  return (
    <span
      data-testid="position-disc"
      className={cn(
        "relative grid aspect-square place-items-center rounded-full group-focus-visible:ring-4 group-focus-visible:ring-white",
        completed
          ? cn("text-white", ownerFill ?? DRAW)
          : locked
            ? "bg-[var(--look-surface-3)] text-[color:var(--look-lavender)]"
            : "bg-[var(--look-cream)] text-[color:var(--look-ink)]",
        inProgress && "ring-4 ring-[var(--look-gold-deep)]",
        interactive &&
          "transition-transform group-hover:-translate-y-0.5 group-hover:scale-105 motion-reduce:transition-none",
        className,
      )}
    >
      {pending ? (
        // Only a tap in flight spins: the circles are what the host aims at
        // and the room reads, so everything else holds still.
        <Loader2
          className="size-[44%] animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      ) : completed ? (
        <Check className="size-[52%]" strokeWidth={3.4} aria-label="مكتمل" />
      ) : locked ? (
        <Lock data-testid="position-lock" className="size-[38%]" aria-hidden />
      ) : paused ? (
        <Pause className="size-[44%] fill-current" aria-hidden />
      ) : (
        <Icon className="size-[46%]" aria-hidden />
      )}
    </span>
  );
}

import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ButtonProps = ComponentPropsWithoutRef<typeof Button>;

const TONE = {
  /** The one thing to press. */
  gold: "bg-[var(--look-gold)] text-[color:var(--look-ink)] hover:bg-[#f5dca8]",
  /** Everything beside it, on the dark page. */
  quiet:
    "bg-[var(--look-surface-3)] text-white hover:bg-[var(--look-edge)] hover:text-white",
  /** A choice, or a second action on a coloured ground. */
  cream:
    "bg-[var(--look-cream)] text-[color:var(--look-ink)] hover:bg-white hover:text-[color:var(--look-ink)]",
} as const;

/** The new look's button: a flat pill, no outline and no hard shadow. */
export const LookButton = forwardRef<
  HTMLButtonElement,
  ButtonProps & { tone?: "gold" | "quiet" | "cream" }
>(function LookButton({ tone = "gold", className, ...props }, ref) {
  return (
    <Button
      ref={ref}
      type={props.asChild ? undefined : "button"}
      {...props}
      data-tone={tone}
      className={cn(
        "h-auto min-h-[52px] rounded-full border-0 px-7 py-2 text-[21px] font-normal leading-[1.4] shadow-none transition-[background-color,transform] duration-150 [font-family:var(--look-title-font)] hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] focus-visible:ring-offset-0",
        TONE[tone],
        className,
      )}
    />
  );
});

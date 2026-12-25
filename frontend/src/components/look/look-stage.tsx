import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./look.module.css";

/**
 * The charcoal page of the new look, lit by one glow in the World's colour
 * (`worldColour(…)`). Everything inside reads as being on a dark page: the
 * shared pieces turn their own text light, and a World's old backdrop is not
 * drawn a second time.
 *
 * It only paints; the screen gives it its size and layout through `className`.
 */
export function LookStage({
  glow,
  children,
  className,
  ...rest
}: {
  /** The World's colour; the games' purple when there is none. */
  glow?: string;
  children: ReactNode;
  className?: string;
  /** `data-testid`, `data-step`…: marks for tests and for CSS. */
  [mark: `data-${string}`]: string | number | undefined;
}) {
  return (
    <div
      {...rest}
      data-look-stage=""
      className={cn(styles.stage, className)}
      style={{ "--look-glow": glow } as CSSProperties}
    >
      {children}
    </div>
  );
}

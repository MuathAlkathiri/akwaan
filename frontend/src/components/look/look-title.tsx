import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./look.module.css";

/** Utilities, not CSS rules, so a caller's own `text-[…]` replaces them. */
const SIZE = {
  h1: "text-[clamp(30px,4.4vw,62px)]",
  h2: "text-[clamp(22px,2.4vw,34px)]",
} as const;

/**
 * A page's or a section's title, with the gold hand-drawn line under its key
 * word: `<LookTitle mark="المباراة">ألقاب </LookTitle>`. The marked word comes
 * after `children`; leave `children` empty to underline the whole title.
 */
export function LookTitle({
  children,
  mark,
  as: Heading = "h1",
  className,
}: {
  children?: ReactNode;
  mark: ReactNode;
  as?: "h1" | "h2";
  /** Another size (`text-[…]`) or spacing; the look itself is fixed. */
  className?: string;
}) {
  return (
    <Heading className={cn(styles.title, SIZE[Heading], className)}>
      {children}
      <mark className={styles.mark}>
        {mark}
        <svg
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          aria-hidden="true"
          className={styles.underline}
        >
          <path
            d="M3 8Q44 1 92 6T197 5"
            fill="none"
            stroke="var(--look-gold-deep)"
            strokeWidth="5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </mark>
    </Heading>
  );
}

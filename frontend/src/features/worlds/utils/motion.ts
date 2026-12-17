/**
 * Whether to animate at all: not under reduced motion, and not where there is
 * no `matchMedia` to ask (tests), so nothing waits on an animation that never
 * plays.
 */
export function motionAllowed(): boolean {
  return Boolean(
    typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches,
  );
}

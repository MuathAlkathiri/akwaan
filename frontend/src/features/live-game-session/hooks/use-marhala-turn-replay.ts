"use client";

import { useEffect, useState } from "react";

/**
 * Whether the viewer asked for reduced motion. «المرحلة» narrates a turn from
 * the server's clock (`marhalaBeatAt`); under reduced motion the tokens jump
 * to each beat's station instead of travelling there.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => setReduced(query.matches);
    decide();
    query.addEventListener("change", decide);
    return () => query.removeEventListener("change", decide);
  }, []);
  return reduced;
}

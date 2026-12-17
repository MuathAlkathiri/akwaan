import { Lalezar } from "next/font/google";

/**
 * Lalezar, the challenge lobby's display face for headings and buttons.
 *
 * Loaded only by the lobby (`challenge-lobby.tsx`), so no other screen pays
 * for it. Apply `lalezar.variable` on the lobby's root; `font-lalezar` reads it.
 */
export const lalezar = Lalezar({
  weight: "400",
  subsets: ["arabic", "latin"],
  variable: "--font-lalezar",
  display: "swap",
});

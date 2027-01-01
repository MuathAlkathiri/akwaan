import { comboRevealAdapter } from "./adapters/combo";
import { ekshifniRevealAdapter } from "./adapters/ekshifni";
import { firstNoteRevealAdapter } from "./adapters/first-note";
import { oneClueRevealAdapter } from "./adapters/one-clue";
import type { RevealMoment } from "./reveal-moment";

/**
 * Reads one resolved question out of one mechanic's own state.
 *
 * Each mechanic owns a small pure adapter, so the reveal layer never learns what
 * a bomb or a clue is. An adapter returns `undefined` for a state that has not
 * resolved anything yet, and must read only values the server already published
 * for this viewer: the layer shows what it is given and grades nothing.
 */
export type RevealAdapter = (
  modeState: Record<string, unknown>,
  ctx: { ownTeamId?: string },
) => RevealMoment | undefined;

/** The adapters, by mode key: one per mechanic. */
export const REVEAL_ADAPTERS: Partial<Record<string, RevealAdapter>> = {
  "one-clue": oneClueRevealAdapter,
  combo: comboRevealAdapter,
  ekshifni: ekshifniRevealAdapter,
  "first-note": firstNoteRevealAdapter,
};

/**
 * Mechanics that deliberately have no per-question reveal, each with the reason.
 * A mode key belongs here only by a recorded product decision, never to quiet the
 * coverage test.
 */
export const REVEAL_EXCEPTIONS: Record<string, string> = {
  "read-your-opponent":
    "the after-question screen held by the server between items (ryo-round-tv RyoTvReveal)",
  bomb: "the bomb's own screen shows the answer as it flies and at the boom (redesign batch 2, owner 2026-12-18)",
  closest:
    "the reveal track held by the server between items (closest-tv-screen, redesign batch 2, owner 2026-12-18)",
  laqatha:
    "the movie's own reveal held by the server between movies (laqatha-tv-screen, redesign batch 4, owner 2026-12-18)",
  "odd-piece":
    "the picture's own reveal — taps, ring and the two crops — held by the server between pictures (odd-piece-tv-screen, redesign batch 5, owner 2026-12-18)",
  "moving-xo":
    "the room's screen draws the wrong answer, the move and الحسم as their own beats (moving-xo-screen, redesign batch 5, owner 2026-12-18)",
  "la-tahriqha":
    "the dish's own reveal — the picture, the slots turning over with who wrote each, then the picks outside in red — held by the server between dishes (la-tahriqha-tv-screen, redesign batch 6, owner 2026-12-18)",
  "travel-call":
    "the place's own reveal — its photo, the zoomed map with both pins, distances and points — held by the server between rounds (travel-call-tv-screen, owner-approved boards 2026-12-22)",
  eraser:
    "the drawing's own reveal — the whole picture with what was erased returning in the rival's colour — held by the server between rounds (eraser-gameplay-panel, owner-approved design 2026-12-27)",
  marhala:
    "the room's screen draws the verdict, the dice, the hops and the ladder or slide as their own beats (marhala-screen, redesign batch 5, owner 2026-12-18)",
  "top-5":
    "each name opens on the stage as it is picked (top5-traps-tv-screen, owner 2026-12-31)",
  rakkibha:
    "cancelled by the owner (2026-12-05); isolated, kept for possible reuse",
  "qassa-athar":
    "the guess's row on the clue table is the reveal; a round nobody wins shows the animal's own row (owner, 2026-12-11)",
};

/**
 * Mechanics the router renders that have no adapter yet and no exception.
 *
 * This is a to-do list, not a place to park mechanics, and it is empty: every
 * mechanic has its reveal or a named exception. A new mechanic may sit here
 * only while its adapter is being built; the coverage test keeps it honest.
 */
export const REVEAL_PENDING: readonly string[] = [];

export function readRevealMoment(
  modeKey: string,
  modeState: unknown,
  ctx: { ownTeamId?: string },
): RevealMoment | undefined {
  const adapter = REVEAL_ADAPTERS[modeKey];
  if (!adapter || typeof modeState !== "object" || modeState === null) {
    return undefined;
  }
  return adapter(modeState as Record<string, unknown>, ctx);
}

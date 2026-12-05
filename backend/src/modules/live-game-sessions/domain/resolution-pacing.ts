/**
 * How long every surface holds a resolved item's reveal card, in milliseconds.
 *
 * The single backend twin of `RESOLUTION_REVEAL_MS` in
 * `frontend/src/features/live-game-session/match/resolution-pacing.ts`. The
 * frontend owns the beat — it decides, from the server's `resolvedAt`, how long
 * the card stays up — and the server owns the clocks. The two must agree, or a
 * mechanic that opens its next timed window the moment an item resolves spends
 * the first seconds of that window behind the card. Change one and change the
 * other.
 *
 * This is pacing, not a rule: it never scores, never decides when an item is
 * over, and never shortens a window. It only moves where a window that follows a
 * reveal begins.
 */
export const RESOLUTION_REVEAL_MS = 3_000;

/** The instant the reveal of an item resolved at `resolvedAt` comes down. */
export function resolutionRevealEndsAt(resolvedAt: Date): Date {
  return new Date(resolvedAt.getTime() + RESOLUTION_REVEAL_MS);
}

/**
 * Where a clock that follows a reveal may start.
 *
 * Never before the reveal of the item resolved at `resolvedAt` has come down,
 * and never before `now`: a window opened well after the beat starts when it
 * opens, exactly as it did before. A missing or unreadable `resolvedAt` means
 * no reveal is up, so the clock starts at `now`.
 */
export function clockStartAfterReveal(
  now: Date,
  resolvedAt: Date | string | null | undefined,
): Date {
  const resolved =
    resolvedAt instanceof Date
      ? resolvedAt.getTime()
      : typeof resolvedAt === 'string'
        ? Date.parse(resolvedAt)
        : Number.NaN;
  if (!Number.isFinite(resolved)) return now;
  const revealEnds = resolved + RESOLUTION_REVEAL_MS;
  return revealEnds > now.getTime() ? new Date(revealEnds) : now;
}

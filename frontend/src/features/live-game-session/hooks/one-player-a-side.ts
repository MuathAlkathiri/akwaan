import type { LiveSessionSnapshot } from "../model";

/** How many a room with no TV holds, and a side of it. The server's own limit. */
export const PHONES_MAX_PLAYERS = 8;
export const PHONES_TEAM_CAPACITY = 4;

export const seated = (snapshot: LiveSessionSnapshot): LiveSessionSnapshot["participants"] =>
  snapshot.participants.filter(
    (one) => one.role === "team-player" && one.presence !== "removed",
  );

/** A Match on phones only where no side has more than one player. */
export function isOnePlayerASide(
  snapshot: LiveSessionSnapshot | undefined,
): boolean {
  if (snapshot?.screens !== "phones") return false;
  const sides = seated(snapshot).map((one) => one.teamId);
  return new Set(sides).size === sides.length;
}

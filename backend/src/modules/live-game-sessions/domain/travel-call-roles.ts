import type { TravelCallForm } from './travel-call-gameplay.plugin';

/**
 * Who does what for one team in one round of «رسالة من المسافر».
 *
 * Kept apart from the shared team-action assignment on purpose: that one
 * replaces an absent player at once, which would one day hand the map to the
 * player who has already seen the photo.
 */
export interface TravelCallRoles {
  /** Sees the photo and writes. Nobody, in the character form. */
  travellerId: string | null;
  /** The one player whose finger moves the team's pin. */
  holderId: string;
}

const from = (roster: readonly string[], start: number): string[] =>
  roster.map((_, step) => roster[(start + step) % roster.length]);

/**
 * The next to travel: whoever here has travelled least, and among those the
 * first after the last one who did. So a player who was away for their turn
 * gets it when they are back, and nobody goes twice in a row. «رسمسح» picks its
 * drawer and its eraser by the same rule.
 */
export function pickTraveller(input: {
  roundIndex: number;
  roster: readonly string[];
  connected: ReadonlySet<string>;
  travelled: readonly (string | null)[];
}): string | null {
  const { roster, connected, roundIndex } = input;
  const before = input.travelled.filter((id): id is string => id !== null);
  const last = roster.indexOf(before[before.length - 1] ?? '');
  const trips = (id: string) => before.filter((other) => other === id).length;
  const waiting = from(roster, last >= 0 ? last + 1 : roundIndex).filter((id) =>
    connected.has(id),
  );
  // The sort keeps the order of equals, which is the rotation.
  return waiting.sort((a, b) => trips(a) - trips(b))[0] ?? null;
}

/**
 * The captain holds the map while connected; otherwise the team takes turns by
 * round, in join order, skipping whoever is not here. The traveller never holds
 * it: they have seen the place.
 */
export function pickRoles(input: {
  form: TravelCallForm;
  roundIndex: number;
  roster: string[];
  connected: ReadonlySet<string>;
  captainId?: string;
  /** Who travelled in the rounds before, oldest first. */
  travelled?: readonly (string | null)[];
}): TravelCallRoles {
  const { roster, connected, captainId, roundIndex } = input;
  const travellerId =
    input.form === 'traveller'
      ? pickTraveller({ ...input, travelled: input.travelled ?? [] })
      : null;
  if (
    captainId &&
    captainId !== travellerId &&
    roster.includes(captainId) &&
    connected.has(captainId)
  ) {
    return { travellerId, holderId: captainId };
  }
  const inTurn = from(roster, roundIndex).filter((id) => id !== travellerId);
  return {
    travellerId,
    // With the whole team gone the seat still has a name: whoever it is can
    // come back and play it.
    holderId: inTurn.find((id) => connected.has(id)) ?? inTurn[0] ?? '',
  };
}

/** Who travels for the rest of a round when its traveller has not come back. */
export function replacementTraveller(input: {
  roundIndex: number;
  roster: readonly string[];
  connected: ReadonlySet<string>;
  holderId: string;
  travelled: readonly (string | null)[];
}): string | null {
  return pickTraveller({
    ...input,
    roster: input.roster.filter((id) => id !== input.holderId),
  });
}

/**
 * Who takes the map from a holder who has gone: the captain, else the next in
 * join order. Nobody who has seen this round's photo, so possibly nobody.
 */
export function replacementHolder(input: {
  roster: readonly string[];
  connected: ReadonlySet<string>;
  holderId: string;
  captainId?: string;
  seen: readonly (string | null)[];
}): string | null {
  const { roster, connected, holderId, captainId, seen } = input;
  const free = from(roster, roster.indexOf(holderId) + 1).filter(
    (id) => id !== holderId && connected.has(id) && !seen.includes(id),
  );
  return free.find((id) => id === captainId) ?? free[0] ?? null;
}

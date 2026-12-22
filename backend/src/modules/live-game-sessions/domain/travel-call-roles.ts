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

/**
 * The captain holds the map while connected; otherwise the team takes turns by
 * round, in join order, skipping whoever is not here.
 */
export function pickRoles(input: {
  form: TravelCallForm;
  roundIndex: number;
  roster: string[];
  connected: ReadonlySet<string>;
  captainId?: string;
}): TravelCallRoles {
  const { roster, connected, captainId, roundIndex } = input;
  if (captainId && roster.includes(captainId) && connected.has(captainId)) {
    return { travellerId: null, holderId: captainId };
  }
  const inTurn = roster.map(
    (_, step) => roster[(roundIndex + step) % roster.length],
  );
  return {
    travellerId: null,
    // With the whole team gone the seat still has a name: whoever it is can
    // come back and play it.
    holderId: inTurn.find((id) => connected.has(id)) ?? inTurn[0] ?? '',
  };
}

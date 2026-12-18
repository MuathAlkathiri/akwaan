import { EligibleParticipant } from './team-action-assignment';

/**
 * The one player of a team who may press for the room right now — move past a
 * held reveal, pick the next challenge, start it.
 *
 * Read by the permission check and by the snapshot alike, so the phone that is
 * shown the button is exactly the phone the server accepts.
 */
export interface TeamNavigator {
  teamId: string;
  participantId: string;
  isCaptain: boolean;
}

/**
 * The team's captain while the captain is connected; otherwise the team takes
 * turns.
 *
 * The turn goes to the next connected player after `lastHolderId`, in the
 * roster's own order (join order), wrapping round. A holder who disconnects
 * simply stops being connected, so the same call hands the turn to the next
 * connected player without any state having to change. The caller records
 * the holder as `lastHolderId` when the turn is *used*, which is what moves
 * the rotation on to the next player the next time one is needed.
 *
 * `undefined` when nobody on the team is connected: the host's own control and
 * any server timer still move the room on.
 */
export function captainOrRotatingPlayer(input: {
  teamId: string | undefined;
  /** Every team player of the session, in roster (join) order. */
  participants: readonly EligibleParticipant[];
  captainId?: string;
  lastHolderId?: string;
}): TeamNavigator | undefined {
  const teamId = input.teamId;
  if (!teamId) return undefined;
  const roster = input.participants.filter(
    (participant) => participant.teamId === teamId,
  );
  const captain = input.captainId
    ? roster.find(
        (participant) =>
          participant.participantId === input.captainId &&
          participant.connected,
      )
    : undefined;
  if (captain) {
    return { teamId, participantId: captain.participantId, isCaptain: true };
  }
  if (!roster.length) return undefined;
  const last = input.lastHolderId
    ? roster.findIndex(
        (participant) => participant.participantId === input.lastHolderId,
      )
    : -1;
  for (let step = 1; step <= roster.length; step += 1) {
    const candidate = roster[(last + step) % roster.length];
    if (candidate.connected) {
      return {
        teamId,
        participantId: candidate.participantId,
        isCaptain: false,
      };
    }
  }
  return undefined;
}

/** What to persist as `lastHolderId` once a turn has been used. */
export function nextLastHolderId(
  navigator: TeamNavigator | undefined,
  previous: string | undefined,
): string | undefined {
  // A captain's press does not move the rotation: it belongs to the players
  // standing in for an absent captain.
  if (!navigator || navigator.isCaptain) return previous;
  return navigator.participantId;
}

import {
  captainOrRotatingPlayer,
  TeamNavigator,
} from '../../live-game-sessions/domain/team-navigator';
import { Match } from '../domain/match';

/** The parts of the live session the picker rule reads. */
export interface PickerSessionView {
  participants: ReadonlyArray<{
    id: string;
    role: string;
    teamId?: string;
    connected: boolean;
    removedAt?: Date;
    credentialVersion?: number;
  }>;
  teams: ReadonlyArray<{ id: string; captainParticipantId?: string }>;
}

/**
 * Who chooses the next challenge from their phone, and who starts it.
 *
 * The picking team (`Match.pickingTeamId`) picks through its captain while the
 * captain is connected. A team without one takes turns: each challenge it picks
 * goes to the next connected player after the last stand-in (the Match keeps
 * that per team), and a stand-in who disconnects mid-pick hands it on to the
 * next connected player at once.
 *
 * One function for the permission and for the snapshot, so the phone shown the
 * board is exactly the phone the server accepts. `undefined` when nobody on
 * the picking team is connected — the big screen's board still works.
 */
export function matchPicker(
  match: Match,
  session: PickerSessionView,
): { pickingTeamId?: string; picker?: TeamNavigator } {
  const pickingTeamId = match.pickingTeamId();
  if (!pickingTeamId) return {};
  const picker = captainOrRotatingPlayer({
    teamId: pickingTeamId,
    participants: (session.participants ?? [])
      .filter(
        (participant) =>
          participant.role === 'team-player' && !participant.removedAt,
      )
      .map((participant) => ({
        participantId: participant.id,
        teamId: participant.teamId,
        connected: participant.connected,
      })),
    captainId: (session.teams ?? []).find((team) => team.id === pickingTeamId)
      ?.captainParticipantId,
    lastHolderId: match.pickerRotation[pickingTeamId],
  });
  return { pickingTeamId, ...(picker ? { picker } : {}) };
}

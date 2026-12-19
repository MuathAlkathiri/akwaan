"use client";

import { teamIdentityOf } from "@/lib/team-identity";
import type { LiveSessionSnapshot } from "../../model";
import { readPicker } from "../next-pick";
import { personNameOf } from "../person-phrases";
import { teamName } from "../presentation";
import { DeciderHighlight } from "./stage/decider-highlight";

/**
 * Whose phone picks (or, at a preflight, starts) the next challenge, in the
 * Match's own highlight. The server names the player; when it says nobody on
 * the picking team is connected, the team itself stands there. Nothing at the
 * end of the Match, when there is no next challenge to pick.
 */
export function NextPickerHighlight({
  snapshot,
  kind = "pick",
}: {
  snapshot: LiveSessionSnapshot;
  kind?: "pick" | "start";
}) {
  const match = snapshot.match;
  const picker = readPicker(match);
  const board = match?.unified?.board;
  if (!match || (board && board.completedPositionCount >= board.totalPositionCount)) {
    return null;
  }
  if (picker) {
    const person = snapshot.participants.find(
      (entry) => entry.id === picker.participantId,
    );
    return (
      <DeciderHighlight
        kind={kind}
        name={personNameOf({
          displayName: person?.displayName,
          teamName: teamName(snapshot, picker.teamId),
        })}
        avatarKey={person?.avatarKey}
        slot={teamIdentityOf(picker.teamId, snapshot.teams).slot}
      />
    );
  }
  const teamId = match.unified?.pickingTeamId;
  if (picker === null && teamId && kind === "pick") {
    return (
      <DeciderHighlight
        kind={kind}
        team
        name={teamName(snapshot, teamId)}
        slot={teamIdentityOf(teamId, snapshot.teams).slot}
      />
    );
  }
  return null;
}

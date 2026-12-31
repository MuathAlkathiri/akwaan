export type LiveSessionActor =
  | { kind: 'user'; actorId: string }
  | {
      kind: 'participant';
      actorId: string;
      sessionId: string;
      participantId: string;
      role: 'team-player' | 'observer';
      credentialVersion: number;
    }
  | ViewerActor;

/**
 * A copy of the TV, far from the room. It watches one session and may do
 * nothing in it: it is neither the host nor a participant, so everything that
 * asks for either refuses it.
 */
export interface ViewerActor {
  kind: 'viewer';
  actorId: string;
  linkId: string;
  sessionId: string;
}

export function actorSnapshotId(actor: LiveSessionActor): string {
  return actor.kind === 'participant' ? actor.participantId : actor.actorId;
}

import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  assignmentPolicyNow,
  LiveSessionJoinAccess,
} from '../domain/live-session-join-access';
import {
  LIVE_SESSION_JOIN_ACCESS_REPOSITORY,
  LiveSessionJoinAccessRepository,
} from '../domain/live-session-join-access.repository';
import { LiveGameSession } from '../domain/live-game-session';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  LiveSessionConcurrencyError,
  LiveSessionDomainError,
  LiveSessionForbiddenError,
  LiveSessionNotFoundError,
} from '../domain/live-session.errors';
import { LiveSessionActor } from './live-session-actor';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { ReassignTeamActions } from './reassign-team-actions.use-case';
import {
  LiveGameSessionSnapshot,
  LiveGameSessionSnapshotMapper,
} from './live-game-session.snapshot';
import {
  LIVE_SESSION_TRANSITION_PUBLISHER,
  LiveSessionTransitionPublisher,
} from './live-session-transition.publisher';
import { ParticipantCredentialService } from './participant-credential.service';
import {
  LIVE_SESSION_MAX_TEAM_PLAYERS,
  normalizeJoinCode,
} from '../domain/live-session-join-access';
import { LiveSessionSnapshotComposer } from './live-session-snapshot.composer';

export interface JoinedLiveParticipant {
  sessionId: string;
  participantId: string;
  credential: string;
  credentialExpiresAt: string;
  snapshot: LiveGameSessionSnapshot;
}

interface JoinInput {
  joinCode: string;
  displayName: string;
  requestedTeamId?: string;
  joinRequestId: string;
  device?: { label?: string; platform?: string };
  /** The character the player chose, or none to be given the first free one. */
  avatarKey?: string;
}

/** Refuses a team that is already full, not counting the player themselves. */
function assertTeamHasRoom(
  session: LiveGameSession,
  access: LiveSessionJoinAccess | null | undefined,
  input: { teamId: string; participantId: string },
): void {
  const teamCapacity =
    access?.serialize().teamCapacity ?? LIVE_SESSION_MAX_TEAM_PLAYERS;
  const others = session
    .serialize()
    .participants.filter(
      (participant) =>
        participant.role === 'team-player' &&
        !participant.removedAt &&
        participant.teamId === input.teamId &&
        participant.id !== input.participantId,
    );
  if (others.length >= teamCapacity) {
    throw new LiveSessionDomainError(
      'TEAM_FULL',
      'Selected team capacity has been reached',
    );
  }
}

@Injectable()
export class JoinLiveSession {
  constructor(
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly credentials: ParticipantCredentialService,
    private readonly snapshotComposer: LiveSessionSnapshotComposer,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  /**
   * Two phones joining in the same second both read the room at one revision,
   * and the second save loses the race. Without a retry that player saw a bare
   * failure; re-reading the room instead gives the honest answer — usually
   * AVATAR_TAKEN when both tapped the same character, which the phone turns
   * into «سبقك أحد عليها، اخترنا لك غيرها», or simply a clean join.
   */
  async execute(input: JoinInput): Promise<JoinedLiveParticipant> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.attempt(input);
      } catch (error) {
        if (!(error instanceof LiveSessionConcurrencyError) || attempt >= 3) {
          throw error;
        }
      }
    }
  }

  private async attempt(input: JoinInput): Promise<JoinedLiveParticipant> {
    const access = await this.accesses.findByCode(
      normalizeJoinCode(input.joinCode),
    );
    if (!access) {
      throw new LiveSessionDomainError(
        'JOIN_ACCESS_UNAVAILABLE',
        'Session join access is unavailable',
      );
    }
    const now = this.clock.now();
    access.assertAvailable(now);
    const session = await this.sessions.findById(access.sessionId);
    if (!session) throw new LiveSessionNotFoundError(access.sessionId);
    const state = session.serialize();
    const existing = state.participants.find(
      (participant) =>
        participant.joinRequestId === input.joinRequestId &&
        !participant.removedAt,
    );
    if (existing && existing.role !== 'controller') {
      return this.result(session, existing.id, existing.role, now);
    }

    // A player whose phone lost its credential — a closed tab, a new one, a
    // private window — reaches here as a fresh join under their old name. Give
    // them their own place back rather than refusing it. This runs before the
    // capacity checks on purpose: they are already counted in the room, so a
    // full session or a full team would otherwise lock out the very person who
    // belongs in it.
    const reclaimed = session.reclaimParticipantByName({
      displayName: input.displayName,
      joinRequestId: input.joinRequestId,
      now,
    });
    if (reclaimed) {
      const revisionBeforeReclaim = session.revision;
      session.completeCommand(input.joinRequestId, now);
      await this.sessions.save(session, revisionBeforeReclaim);
      // The reclaim only ever matches a team player; the narrower literal is
      // what `result` accepts.
      const result = await this.result(
        session,
        reclaimed.id,
        'team-player',
        now,
      );
      this.publisher.publish(
        'live-session:participant-joined',
        result.snapshot,
        { participantId: reclaimed.id },
      );
      return result;
    }
    if (session.closedToNewPhones) {
      throw new LiveSessionDomainError(
        'SESSION_STARTED',
        'The game in this room has already begun',
      );
    }
    const accessState = access.serialize();
    const activePlayers = state.participants.filter(
      (participant) =>
        participant.role === 'team-player' && !participant.removedAt,
    );
    if (
      accessState.maximumParticipantCount !== undefined &&
      activePlayers.length >= accessState.maximumParticipantCount
    ) {
      throw new LiveSessionDomainError(
        'SESSION_FULL',
        'Session participant capacity has been reached',
      );
    }
    const teamId = this.assignTeam(session, access, input.requestedTeamId);
    if (
      teamId &&
      accessState.teamCapacity !== undefined &&
      activePlayers.filter((participant) => participant.teamId === teamId)
        .length >= accessState.teamCapacity
    ) {
      throw new LiveSessionDomainError(
        'TEAM_FULL',
        'Selected team capacity has been reached',
      );
    }
    const previousRevision = session.revision;
    const participant = session.enrollParticipant({
      id: randomUUID(),
      displayName: input.displayName,
      avatarKey: input.avatarKey,
      teamId,
      role: 'team-player',
      joinRequestId: input.joinRequestId,
      device: input.device,
      now,
    });
    session.completeCommand(input.joinRequestId, now);
    await this.sessions.save(session, previousRevision);
    const result = await this.result(
      session,
      participant.id,
      'team-player',
      now,
    );
    this.publisher.publish('live-session:participant-joined', result.snapshot, {
      participantId: participant.id,
    });
    return result;
  }

  private assignTeam(
    session: LiveGameSession,
    access: LiveSessionJoinAccess,
    requestedTeamId?: string,
  ): string | undefined {
    const sessionState = session.serialize();
    const accessState = access.serialize();
    const eligibleTeams = sessionState.teams.filter(
      (team) =>
        team.active &&
        (!accessState.teamScopeId || team.id === accessState.teamScopeId),
    );
    const policy = assignmentPolicyNow(session, access);
    if (policy === 'host-assigned') return undefined;
    if (policy === 'explicit') {
      if (
        !requestedTeamId ||
        !eligibleTeams.some((team) => team.id === requestedTeamId)
      ) {
        throw new LiveSessionDomainError(
          'TEAM_SELECTION_REQUIRED',
          'Select an eligible team',
        );
      }
      return requestedTeamId;
    }
    return eligibleTeams
      .map((team, index) => ({
        id: team.id,
        index,
        count: sessionState.participants.filter(
          (participant) =>
            participant.role === 'team-player' &&
            !participant.removedAt &&
            participant.teamId === team.id,
        ).length,
      }))
      .sort(
        (left, right) => left.count - right.count || left.index - right.index,
      )
      .at(0)?.id;
  }

  private async result(
    session: LiveGameSession,
    participantId: string,
    role: 'team-player' | 'observer',
    now: Date,
  ): Promise<JoinedLiveParticipant> {
    const participant = session.participantById(participantId);
    const issued = await this.credentials.issue({
      sessionId: session.id,
      participantId,
      role,
      credentialVersion: participant.credentialVersion,
    });
    return {
      sessionId: session.id,
      participantId,
      credential: issued.credential,
      credentialExpiresAt: issued.expiresAt,
      snapshot: await this.snapshotComposer.compose(
        session,
        {
          kind: 'participant',
          actorId: participantId,
          participantId,
          sessionId: session.id,
          role,
          credentialVersion: participant.credentialVersion,
        },
        now,
      ),
    };
  }
}

@Injectable()
export class ReconnectLiveParticipant {
  constructor(
    private readonly credentials: ParticipantCredentialService,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly snapshotComposer: LiveSessionSnapshotComposer,
  ) {}

  async execute(credential: string): Promise<JoinedLiveParticipant> {
    const actor = await this.credentials.authenticate(credential);
    if (actor.kind !== 'participant') throw new LiveSessionForbiddenError();
    const session = await this.sessions.findById(actor.sessionId);
    if (!session) throw new LiveSessionNotFoundError(actor.sessionId);
    const issued = await this.credentials.issue({
      sessionId: actor.sessionId,
      participantId: actor.participantId,
      role: actor.role,
      credentialVersion: actor.credentialVersion,
    });
    return {
      sessionId: actor.sessionId,
      participantId: actor.participantId,
      credential: issued.credential,
      credentialExpiresAt: issued.expiresAt,
      snapshot: await this.snapshotComposer.compose(
        session,
        actor,
        this.clock.now(),
      ),
    };
  }
}

@Injectable()
export class SetParticipantReadiness {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  async execute(input: {
    actor: LiveSessionActor;
    ready: boolean;
    expectedRevision: number;
    commandId: string;
  }) {
    if (input.actor.kind !== 'participant') {
      throw new LiveSessionForbiddenError();
    }
    const session = await this.sessions.findById(input.actor.sessionId);
    if (!session) throw new LiveSessionNotFoundError(input.actor.sessionId);
    if (session.isDuplicate(input.commandId)) {
      return this.snapshots.toSnapshot(
        session,
        input.actor.participantId,
        this.clock.now(),
      );
    }
    session.assertRevision(input.expectedRevision);
    const previousRevision = session.revision;
    const now = this.clock.now();
    session.setParticipantReady(input.actor.participantId, input.ready, now);
    session.completeCommand(input.commandId, now);
    await this.sessions.save(session, previousRevision);
    const snapshot = this.snapshots.toSnapshot(
      session,
      input.actor.participantId,
      now,
    );
    this.publisher.publish('live-session:participant-ready-changed', snapshot, {
      participantId: input.actor.participantId,
    });
    return snapshot;
  }
}

/**
 * A player moving themselves between the two teams.
 *
 * Distinct from `AssignParticipantTeam`, which is the host's and refuses anyone
 * who is not the controller. A player needs this because the whole point of the
 * room is that people sort themselves out: the suggestion on their phone is a
 * nudge, not an assignment, and changing your mind should not need the host's
 * attention.
 *
 * The window is the domain's, not this class's: `assignParticipantTeam` allows
 * only `waiting` and `ready`, so a player cannot switch sides once the match is
 * running. Capacity is re-checked here because the host's path checks it too and
 * a player must not be the one way around a full team.
 */
@Injectable()
export class ChooseOwnTeam {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
  ) {}

  async execute(input: {
    actor: LiveSessionActor;
    teamId: string;
    expectedRevision: number;
    commandId: string;
  }) {
    // Pulled into a local so the narrowing survives the closure below: a
    // property access does not stay narrowed inside a callback.
    const actor = input.actor;
    if (actor.kind !== 'participant') {
      throw new LiveSessionForbiddenError();
    }
    const session = await this.sessions.findById(actor.sessionId);
    if (!session) throw new LiveSessionNotFoundError(actor.sessionId);
    if (session.isDuplicate(input.commandId)) {
      return this.snapshots.toSnapshot(
        session,
        actor.participantId,
        this.clock.now(),
      );
    }
    const access = await this.accesses.findCurrentBySessionId(actor.sessionId);
    assertTeamHasRoom(session, access, {
      teamId: input.teamId,
      participantId: actor.participantId,
    });
    session.assertRevision(input.expectedRevision);
    const previousRevision = session.revision;
    const now = this.clock.now();
    session.assignParticipantTeam(actor.participantId, input.teamId, now);
    session.completeCommand(input.commandId, now);
    await this.sessions.save(session, previousRevision);
    const snapshot = this.snapshots.toSnapshot(
      session,
      actor.participantId,
      now,
    );
    this.publisher.publish('live-session:participant-team-changed', snapshot, {
      participantId: actor.participantId,
    });
    return snapshot;
  }
}

abstract class HostParticipantMutation {
  constructor(
    protected readonly sessions: LiveGameSessionRepository,
    protected readonly clock: LiveSessionClock,
    protected readonly snapshots: LiveGameSessionSnapshotMapper,
    protected readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  protected async mutate(input: {
    sessionId: string;
    actorId: string;
    participantId?: string;
    expectedRevision: number;
    commandId: string;
    event: string;
    action: (session: LiveGameSession, now: Date) => void;
  }) {
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new LiveSessionNotFoundError(input.sessionId);
    if (session.controllerActorId !== input.actorId) {
      throw new LiveSessionForbiddenError();
    }
    if (session.isDuplicate(input.commandId)) {
      return this.snapshots.toSnapshot(
        session,
        input.actorId,
        this.clock.now(),
      );
    }
    session.assertRevision(input.expectedRevision);
    const previousRevision = session.revision;
    const now = this.clock.now();
    input.action(session, now);
    session.completeCommand(input.commandId, now);
    await this.sessions.save(session, previousRevision);
    const snapshot = this.snapshots.toSnapshot(session, input.actorId, now);
    this.publisher.publish(input.event, snapshot, {
      participantId: input.participantId,
    });
    return snapshot;
  }
}

@Injectable()
export class AssignParticipantTeam extends HostParticipantMutation {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY) sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) clock: LiveSessionClock,
    snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    publisher: LiveSessionTransitionPublisher,
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
  ) {
    super(sessions, clock, snapshots, publisher);
  }

  async execute(input: {
    sessionId: string;
    actorId: string;
    participantId: string;
    teamId: string;
    expectedRevision: number;
    commandId: string;
  }) {
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new LiveSessionNotFoundError(input.sessionId);
    const access = await this.accesses.findCurrentBySessionId(input.sessionId);
    assertTeamHasRoom(session, access, input);
    return this.mutate({
      ...input,
      event: 'live-session:participant-team-changed',
      action: (session, now) =>
        session.assignParticipantTeam(input.participantId, input.teamId, now),
    });
  }
}

/**
 * The session's half of the host moving a player between challenges. Reached
 * only through the Match (`MoveMatchPlayer`), which knows whether one is in
 * play; there is deliberately no route to this class of its own.
 */
@Injectable()
export class MoveParticipantDuringMatch {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
  ) {}

  /** Every refusal, without writing; answers the team the player is on now. */
  async check(input: MoveParticipantInput): Promise<string> {
    return (await this.moved(input)).fromTeamId;
  }

  /** Read again on a lost race: someone joining must not undo the move. */
  async execute(input: MoveParticipantInput): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      const { session, previousRevision, now } = await this.moved(input);
      session.completeCommand(input.commandId, now);
      try {
        await this.sessions.save(session, previousRevision);
      } catch (error) {
        if (error instanceof LiveSessionConcurrencyError && attempt < 3) {
          continue;
        }
        throw error;
      }
      this.publisher.publish(
        'live-session:participant-team-changed',
        this.snapshots.toSnapshot(session, input.actorId, now),
        { participantId: input.participantId },
      );
      return;
    }
  }

  private async moved(input: MoveParticipantInput) {
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new LiveSessionNotFoundError(input.sessionId);
    if (session.controllerActorId !== input.actorId) {
      throw new LiveSessionForbiddenError();
    }
    const access = await this.accesses.findCurrentBySessionId(input.sessionId);
    assertTeamHasRoom(session, access, input);
    const previousRevision = session.revision;
    const now = this.clock.now();
    const fromTeamId = session.participantById(input.participantId).teamId;
    session.moveParticipantDuringMatch(input.participantId, input.teamId, now);
    return { session, previousRevision, now, fromTeamId: fromTeamId! };
  }
}

export interface MoveParticipantInput {
  sessionId: string;
  actorId: string;
  participantId: string;
  teamId: string;
  commandId: string;
}

/**
 * The host naming — or clearing — a team's captain.
 *
 * Allowed mid-Match, not only in the lobby: a captain who walks out holding
 * the turn used to leave her team unable to act for the rest of the challenge,
 * and the host had no way to fix it. With no captain the team's actions rotate
 * over its whole roster. Published as a team change: it is part of how the
 * teams are set up, and every client already refreshes on that event.
 *
 * Two halves, because the captain is recorded in two places. The session is
 * authoritative for the *next* challenge; the challenge being played right now
 * holds its own rotation in the gameplay runtime, so a live retarget has to
 * follow — otherwise the host sees the armband move and the team still cannot
 * act, which is the bug rather than the fix.
 */
@Injectable()
export class SetTeamCaptain extends HostParticipantMutation {
  private readonly logger = new Logger(SetTeamCaptain.name);

  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY) sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) clock: LiveSessionClock,
    snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    publisher: LiveSessionTransitionPublisher,
    private readonly reassignments: ReassignTeamActions,
  ) {
    super(sessions, clock, snapshots, publisher);
  }

  async execute(input: {
    sessionId: string;
    actorId: string;
    teamId: string;
    participantId: string | null;
    expectedRevision: number;
    commandId: string;
  }) {
    const snapshot = await this.mutate({
      ...input,
      participantId: input.participantId ?? undefined,
      event: 'live-session:participant-team-changed',
      action: (session, now) =>
        session.setTeamCaptain(
          input.teamId,
          input.participantId ?? undefined,
          now,
        ),
    });
    // Best effort on purpose: the armband has already moved on the session and
    // been published. If the live rotation cannot be retargeted — no challenge
    // running, or a mechanic that never opted into assignment — the host's
    // change still stands and the next assignment honours it. Failing the whole
    // command here would tell the host their change did not happen when it did.
    try {
      await this.reassignments.retargetCaptain(
        input.sessionId,
        input.teamId,
        input.participantId ?? undefined,
      );
    } catch (error) {
      this.logger.warn({
        event: 'captain_live_retarget_failed',
        sessionId: input.sessionId,
        teamId: input.teamId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return snapshot;
  }
}

/**
 * The host renaming a team (the pencil next to its name in the lobby). Published
 * as a team change, which every client already refreshes on.
 */
@Injectable()
export class RenameTeam extends HostParticipantMutation {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY) sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) clock: LiveSessionClock,
    snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    publisher: LiveSessionTransitionPublisher,
  ) {
    super(sessions, clock, snapshots, publisher);
  }

  execute(input: {
    sessionId: string;
    actorId: string;
    teamId: string;
    name: string;
    expectedRevision: number;
    commandId: string;
  }) {
    return this.mutate({
      ...input,
      event: 'live-session:participant-team-changed',
      action: (session, now) =>
        session.renameTeam(input.teamId, input.name, now),
    });
  }
}

@Injectable()
export class RemoveLiveParticipant extends HostParticipantMutation {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY) sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) clock: LiveSessionClock,
    snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    publisher: LiveSessionTransitionPublisher,
  ) {
    super(sessions, clock, snapshots, publisher);
  }

  execute(input: {
    sessionId: string;
    actorId: string;
    participantId: string;
    expectedRevision: number;
    commandId: string;
  }) {
    return this.mutate({
      ...input,
      event: 'live-session:participant-removed',
      action: (session, now) =>
        session.removeParticipant(input.participantId, now),
    });
  }
}

@Injectable()
export class RevokeParticipantCredential extends HostParticipantMutation {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY) sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) clock: LiveSessionClock,
    snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    publisher: LiveSessionTransitionPublisher,
  ) {
    super(sessions, clock, snapshots, publisher);
  }

  execute(input: {
    sessionId: string;
    actorId: string;
    participantId: string;
    expectedRevision: number;
    commandId: string;
  }) {
    return this.mutate({
      ...input,
      event: 'live-session:participant-credential-revoked',
      action: (session, now) =>
        session.revokeParticipantCredential(input.participantId, now),
    });
  }
}

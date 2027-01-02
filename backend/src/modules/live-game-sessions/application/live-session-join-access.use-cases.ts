import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  assignmentPolicyNow,
  generateJoinCode,
  LiveSessionJoinAccess,
  normalizeJoinCode,
  TeamAssignmentPolicy,
} from '../domain/live-session-join-access';
import {
  LIVE_SESSION_JOIN_ACCESS_REPOSITORY,
  LiveSessionJoinAccessRepository,
} from '../domain/live-session-join-access.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  LiveSessionDomainError,
  LiveSessionForbiddenError,
  LiveSessionNotFoundError,
} from '../domain/live-session.errors';
import { PHONES_TEAM_NAMES } from '../domain/phones-session-limits';
import { PlayerAvatarKey } from '../domain/player-avatars';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { RoomVoiceService } from './room-voice.service';
import {
  LIVE_SESSION_TRANSITION_PUBLISHER,
  LiveSessionTransitionPublisher,
} from './live-session-transition.publisher';

export interface JoinAccessView {
  joinCode: string;
  assignmentPolicy: TeamAssignmentPolicy;
  teamScopeId?: string;
  maximumParticipantCount?: number;
  teamCapacity?: number;
  createdAt: string;
  expiresAt: string;
  enabled: boolean;
  revokedAt?: string;
}

function mapAccess(access: LiveSessionJoinAccess): JoinAccessView {
  const state = access.serialize();
  return {
    joinCode: state.publicCode,
    assignmentPolicy: state.assignmentPolicy,
    teamScopeId: state.teamScopeId,
    maximumParticipantCount: state.maximumParticipantCount,
    teamCapacity: state.teamCapacity,
    createdAt: state.createdAt.toISOString(),
    expiresAt: state.expiresAt.toISOString(),
    enabled: state.enabled,
    revokedAt: state.revokedAt?.toISOString(),
  };
}

@Injectable()
export class CreateSessionJoinAccess {
  private readonly logger = new Logger(CreateSessionJoinAccess.name);

  constructor(
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  async execute(input: {
    sessionId: string;
    actorId: string;
    assignmentPolicy: TeamAssignmentPolicy;
    teamScopeId?: string;
    maximumParticipantCount?: number;
    teamCapacity?: number;
    expiresInMinutes?: number;
  }): Promise<JoinAccessView> {
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new LiveSessionNotFoundError(input.sessionId);
    if (session.controllerActorId !== input.actorId) {
      throw new LiveSessionForbiddenError();
    }
    const existing = await this.accesses.findCurrentBySessionId(
      input.sessionId,
    );
    const now = this.clock.now();
    if (existing) {
      try {
        existing.assertAvailable(now);
        return mapAccess(existing);
      } catch {
        const revision = existing.revision;
        existing.revoke(input.actorId, now);
        await this.accesses.save(existing, revision);
      }
    }
    const sessionState = session.serialize();
    // The aggregate owns which statuses accept a participant — an active session is
    // joinable so phones can be invited at a challenge preflight, mid-match.
    if (!session.acceptsNewParticipants(this.clock.now())) {
      throw new LiveSessionDomainError(
        'SESSION_NOT_JOINABLE',
        'Session is not accepting participants',
      );
    }
    if (
      input.teamScopeId &&
      !sessionState.teams.some(
        (team) => team.id === input.teamScopeId && team.active,
      )
    ) {
      throw new LiveSessionDomainError(
        'UNKNOWN_TEAM',
        'Join access team does not belong to this session',
      );
    }
    const requestedExpiration = new Date(
      now.getTime() + (input.expiresInMinutes ?? 120) * 60_000,
    );
    const expiresAt =
      requestedExpiration.getTime() < sessionState.expiresAt.getTime()
        ? requestedExpiration
        : sessionState.expiresAt;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const access = LiveSessionJoinAccess.create({
        sessionId: input.sessionId,
        publicCode: generateJoinCode(),
        assignmentPolicy: input.assignmentPolicy,
        teamScopeId: input.teamScopeId,
        maximumParticipantCount: input.maximumParticipantCount,
        teamCapacity: input.teamCapacity,
        createdByActorId: input.actorId,
        now,
        expiresAt,
      });
      try {
        await this.accesses.create(access);
        const view = mapAccess(access);
        this.publisher.publishEvent(
          input.sessionId,
          'live-session:join-access-changed',
          { ...view },
        );
        this.logger.log({
          event: 'join_access_created',
          sessionId: input.sessionId,
          actorId: input.actorId,
          expiresAt,
        });
        return view;
      } catch (error) {
        if (!isDuplicateKey(error) || attempt === 4) throw error;
      }
    }
    throw new LiveSessionDomainError(
      'JOIN_CODE_GENERATION_FAILED',
      'Unable to allocate a unique join code',
    );
  }
}

@Injectable()
export class GetSessionJoinAccess {
  constructor(
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
  ) {}

  async execute(sessionId: string, actorId: string) {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new LiveSessionNotFoundError(sessionId);
    if (session.controllerActorId !== actorId) {
      throw new LiveSessionForbiddenError();
    }
    const access = await this.accesses.findCurrentBySessionId(sessionId);
    return access ? mapAccess(access) : null;
  }
}

@Injectable()
export class RevokeSessionJoinAccess {
  constructor(
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  async execute(sessionId: string, actorId: string): Promise<JoinAccessView> {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new LiveSessionNotFoundError(sessionId);
    if (session.controllerActorId !== actorId) {
      throw new LiveSessionForbiddenError();
    }
    const access = await this.accesses.findCurrentBySessionId(sessionId);
    if (!access) {
      throw new LiveSessionDomainError(
        'JOIN_ACCESS_NOT_FOUND',
        'No active join access exists',
      );
    }
    const revision = access.revision;
    access.revoke(actorId, this.clock.now());
    await this.accesses.save(access, revision);
    const view = mapAccess(access);
    this.publisher.publishEvent(sessionId, 'live-session:join-access-changed', {
      ...view,
    });
    return view;
  }
}

@Injectable()
export class RegenerateSessionJoinAccess {
  constructor(
    private readonly revoke: RevokeSessionJoinAccess,
    private readonly create: CreateSessionJoinAccess,
  ) {}

  async execute(input: Parameters<CreateSessionJoinAccess['execute']>[0]) {
    const current = await this.create.execute(input).catch(() => null);
    if (current?.enabled) {
      await this.revoke.execute(input.sessionId, input.actorId);
    }
    return this.create.execute(input);
  }
}

@Injectable()
export class ResolveJoinCode {
  private readonly logger = new Logger(ResolveJoinCode.name);

  constructor(
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly accesses: LiveSessionJoinAccessRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly voice: RoomVoiceService,
  ) {}

  async execute(joinCode: string) {
    const access = await this.accesses.findByCode(normalizeJoinCode(joinCode));
    try {
      return await this.read(access);
    } catch (error) {
      if (error instanceof LiveSessionDomainError) {
        // Never the code: it is the key to the room.
        this.logger.warn({
          event: 'join_code_refused',
          reason: error.code,
          ...(access ? { sessionId: access.sessionId } : {}),
        });
      }
      throw error;
    }
  }

  private async read(access: LiveSessionJoinAccess | null) {
    if (!access) {
      throw new LiveSessionDomainError(
        'JOIN_ACCESS_UNAVAILABLE',
        'Session join access is unavailable',
      );
    }
    access.assertAvailable(this.clock.now());
    const session = await this.sessions.findById(access.sessionId);
    if (!session) throw new LiveSessionNotFoundError(access.sessionId);
    const state = session.serialize();
    if (session.closedToNewPhones) {
      throw new LiveSessionDomainError(
        'SESSION_STARTED',
        'The game in this room has already begun',
      );
    }
    if (!session.acceptsNewParticipants(this.clock.now())) {
      throw new LiveSessionDomainError(
        'SESSION_NOT_JOINABLE',
        'Session is not accepting participants',
      );
    }
    const policy = access.serialize();
    const assignmentPolicy = assignmentPolicyNow(session, access);
    const players = state.participants.filter(
      (participant) =>
        participant.role === 'team-player' && !participant.removedAt,
    );
    return {
      available: true,
      mode: { key: state.modeKey, version: state.modeVersion },
      status: state.status,
      assignmentPolicy,
      teams:
        assignmentPolicy === 'explicit'
          ? state.teams
              .filter(
                (team) =>
                  team.active &&
                  (!policy.teamScopeId || team.id === policy.teamScopeId),
              )
              // The colour travels with the team rather than being derived from
              // this array's order: the list is filtered, so a phone deriving
              // colour from position would paint the wrong team.
              .map((team) => ({
                id: team.id,
                // Two players are two names until a third comes in, and this
                // phone is the third: it chooses between the teams to be.
                name:
                  (session.onPhonesOnly
                    ? PHONES_TEAM_NAMES[session.teamIndexOf(team.id)]
                    : undefined) ?? team.name,
                colorId: team.colorId,
                // How many are already there, so the phone can mark the smaller
                // side. A nudge is what keeps the teams even without anyone
                // being told where to go.
                playerCount: players.filter(
                  (participant) => participant.teamId === team.id,
                ).length,
                // The characters already on this side, drawn on the phone's team
                // card (JoinTeam). Characters only, no names: the same keys
                // `takenAvatarKeys` already publishes, grouped by side.
                avatarKeys: players
                  .filter((participant) => participant.teamId === team.id)
                  .map((participant) => participant.avatarKey)
                  .filter((key): key is PlayerAvatarKey => key !== undefined),
                // A room opened by a link a friend sent says who is in it, so
                // the next one in can choose whose side to be on.
                ...(session.onPhonesOnly
                  ? {
                      playerNames: players
                        .filter((participant) => participant.teamId === team.id)
                        .map((participant) => participant.displayName),
                    }
                  : {}),
              }))
          : [],
      // Which characters are gone. A player picking a taken one is refused, so
      // the phone greys them out rather than letting someone choose and fail.
      takenAvatarKeys: players
        .map((participant) => participant.avatarKey)
        .filter((key): key is PlayerAvatarKey => key !== undefined),
      // The room's limits, so a phone can say a side or the room is full
      // before the player taps (the join itself is still checked).
      teamCapacity: policy.teamCapacity,
      maximumParticipantCount: policy.maximumParticipantCount,
      playerCount: players.length,
      // There is a call in this room: the phone asks for its microphone from
      // the tap that joins, and not at all when this is missing.
      ...(session.onPhonesOnly && this.voice.enabled ? { voice: true } : {}),
      expiresAt: policy.expiresAt.toISOString(),
      displayName: { required: true, maximumLength: 40 },
    };
  }
}

function isDuplicateKey(error: unknown): error is { code: number } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

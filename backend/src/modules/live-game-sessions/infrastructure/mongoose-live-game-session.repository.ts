import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LiveGameModeRegistry } from '../domain/live-game-mode.registry';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../domain/live-game-session';
import {
  LiveGameSessionRepository,
  OwnedSessionStatus,
  OwnedSessionRef,
  SessionTitleRoster,
} from '../domain/live-game-session.repository';
import { LiveSessionConcurrencyError } from '../domain/live-session.errors';
import {
  PARTICIPANT_PRESENCE,
  ParticipantPresence,
} from '../application/participant-presence.port';
import { LiveGameSessionDocument } from './live-game-session.schema';
import { toPersistedState } from './live-session-state.persistence';

@Injectable()
export class MongooseLiveGameSessionRepository implements LiveGameSessionRepository {
  constructor(
    @InjectModel(LiveGameSessionDocument.name)
    private readonly model: Model<LiveGameSessionDocument>,
    private readonly modes: LiveGameModeRegistry,
    @Inject(PARTICIPANT_PRESENCE)
    private readonly presence: ParticipantPresence,
  ) {}

  async create(session: LiveGameSession): Promise<void> {
    await this.model.create(this.toDocument(session.serialize()));
  }

  async findById(sessionId: string): Promise<LiveGameSession | null> {
    const document = await this.model.findOne({ sessionId }).lean().exec();
    return this.restore(document?.state as LiveGameSessionState | undefined);
  }

  async findOwnedSessionRefs(
    controllerActorId: string,
  ): Promise<OwnedSessionRef[]> {
    const rows = await this.model
      .find({ controllerActorId }, { sessionId: 1, status: 1, expiresAt: 1 })
      .lean()
      .exec();
    return rows.map((row) => ({
      sessionId: row.sessionId,
      status: row.status as OwnedSessionStatus,
      expiresAt: new Date(row.expiresAt),
    }));
  }

  async findTitleRosters(sessionIds: string[]): Promise<SessionTitleRoster[]> {
    if (!sessionIds.length) return [];
    const rows = await this.model
      .find(
        { sessionId: { $in: sessionIds } },
        {
          _id: 0,
          sessionId: 1,
          'state.participants.id': 1,
          'state.participants.displayName': 1,
          'state.participants.avatarKey': 1,
          'state.participants.teamId': 1,
          'state.teams.id': 1,
          'state.teams.name': 1,
          'state.teams.captainParticipantId': 1,
        },
      )
      .lean()
      .exec();
    const text = (value: unknown): string | undefined =>
      typeof value === 'string' && value.length > 0 ? value : undefined;
    return rows.map((row) => {
      const state = (row.state ?? {}) as unknown as {
        participants?: Array<Record<string, unknown>>;
        teams?: Array<Record<string, unknown>>;
      };
      return {
        sessionId: row.sessionId,
        participants: (Array.isArray(state.participants)
          ? state.participants
          : []
        ).flatMap((participant) => {
          const id = text(participant?.id);
          if (!id) return [];
          const avatarKey = text(participant.avatarKey);
          const teamId = text(participant.teamId);
          return [
            {
              id,
              displayName: text(participant.displayName) ?? '',
              ...(avatarKey ? { avatarKey } : {}),
              ...(teamId ? { teamId } : {}),
            },
          ];
        }),
        teams: (Array.isArray(state.teams) ? state.teams : []).flatMap(
          (team) => {
            const id = text(team?.id);
            if (!id) return [];
            const captain = text(team.captainParticipantId);
            return [
              {
                id,
                name: text(team.name) ?? '',
                ...(captain ? { captainParticipantId: captain } : {}),
              },
            ];
          },
        ),
      };
    });
  }

  async findSessionIdsInBombCountdown(): Promise<string[]> {
    // Bounded by the `status` index; `ready` is a seconds-long state. An
    // expired session refuses every command, so a countdown left `ready` past
    // its session's expiry is not one presence can (or needs to) cancel.
    const rows = await this.model
      .find(
        { status: 'ready', modeKey: 'bomb', expiresAt: { $gt: new Date() } },
        { sessionId: 1, _id: 0 },
      )
      .limit(500)
      .lean()
      .exec();
    return rows.map((row) => row.sessionId);
  }

  async findRecentlyActiveOwnedSessionIds(
    controllerActorId: string,
    since: Date,
    limit: number,
  ): Promise<string[]> {
    // Narrowed by the `controllerActorId` index first; one host's sessions are
    // few, so sorting the rest in memory is cheap.
    const rows = await this.model
      .find(
        { controllerActorId, 'state.lastTransitionAt': { $gte: since } },
        { sessionId: 1, _id: 0 },
      )
      .sort({ 'state.lastTransitionAt': -1 })
      .limit(limit)
      .lean()
      .exec();
    return rows.map((row) => row.sessionId);
  }

  async save(
    session: LiveGameSession,
    expectedRevision: number,
  ): Promise<void> {
    const state = session.serialize();
    const result = await this.model
      .replaceOne(
        { sessionId: session.id, revision: expectedRevision },
        this.toDocument(state),
      )
      .exec();
    if (result.modifiedCount !== 1) {
      throw new LiveSessionConcurrencyError();
    }
  }

  /** Restores an aggregate and merges the presence the server actually observes. */
  private async restore(
    state: LiveGameSessionState | undefined,
  ): Promise<LiveGameSession | null> {
    if (!state) return null;
    const session = LiveGameSession.restore(
      state,
      this.modes.resolve(state.modeKey, state.modeVersion),
    );
    session.applyPresence(await this.presence.read(state.id));
    return session;
  }

  private toDocument(state: LiveGameSessionState) {
    return {
      sessionId: state.id,
      parentGameId: state.parentGameId,
      parentGameQuestionId: state.parentGameQuestionId,
      status: state.status,
      modeKey: state.modeKey,
      modeVersion: state.modeVersion,
      controllerActorId: state.controllerActorId,
      revision: state.revision,
      expiresAt: state.expiresAt,
      // Presence is removed here, not merely ignored: the replacement written
      // to Mongo contains no `connected`, `connectedDeviceCount` or
      // `lastSeenAt`, so this save has no opinion about them to impose.
      state: toPersistedState(state),
    };
  }
}

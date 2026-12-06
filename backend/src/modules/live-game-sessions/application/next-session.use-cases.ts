import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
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
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { LiveGameSessionSnapshotMapper } from './live-game-session.snapshot';
import {
  LIVE_SESSION_TRANSITION_PUBLISHER,
  LiveSessionTransitionPublisher,
} from './live-session-transition.publisher';
import { JoinedLiveParticipant } from './live-participant.use-cases';
import { ParticipantCredentialService } from './participant-credential.service';
import { LiveSessionSnapshotComposer } from './live-session-snapshot.composer';

/**
 * «لعبة جديدة بنفس الجماعة».
 *
 * Every game has its own join code, so a room that wanted to play again used
 * to scan a fresh QR on every phone. Instead, a game the host opens takes over
 * the players of the host's previous game: the old session is pointed at the
 * new one, every phone still sitting in the old room sees that on its next
 * snapshot, and moves itself across with the same name, character and side.
 *
 * Nobody is moved by the server. A phone that has been closed simply never
 * follows; the QR in the new waiting room still works for anyone new.
 */

/**
 * How recently the previous game must have been touched for its players to be
 * taken over. Long enough to cover a break between games; short enough that a
 * game from another evening, with phones long closed, is left alone.
 */
export const TAKE_OVER_WINDOW_MS = 3 * 60 * 60 * 1000;
const CANDIDATE_LIMIT = 5;
const SAVE_ATTEMPTS = 5;

export interface TakenOverPlayers {
  /** The game whose players were invited across; absent when none qualified. */
  previousSessionId?: string;
  /** How many players that game still had seated. */
  invitedPlayerCount: number;
}

@Injectable()
export class TakeOverPreviousPlayers {
  private readonly logger = new Logger(TakeOverPreviousPlayers.name);

  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly snapshots: LiveGameSessionSnapshotMapper,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  async execute(input: {
    sessionId: string;
    actorId: string;
  }): Promise<TakenOverPlayers> {
    const now = this.clock.now();
    const next = await this.sessions.findById(input.sessionId);
    if (!next) throw new LiveSessionNotFoundError(input.sessionId);
    if (next.controllerActorId !== input.actorId) {
      throw new LiveSessionForbiddenError();
    }
    if (!next.acceptsNewParticipants(now)) {
      throw new LiveSessionDomainError(
        'NEXT_SESSION_CLOSED',
        'This game is no longer taking players',
      );
    }

    const previous =
      (next.previousSessionId
        ? await this.sessions.findById(next.previousSessionId)
        : null) ?? (await this.findPrevious(next, now));
    if (!previous) return { invitedPlayerCount: 0 };

    await this.retry(async () => {
      const fresh = await this.sessions.findById(next.id);
      if (!fresh) throw new LiveSessionNotFoundError(next.id);
      const revision = fresh.revision;
      if (fresh.markTakesPlayersFrom(previous.id, now)) {
        await this.sessions.save(fresh, revision);
      }
    });
    await this.retry(async () => {
      const fresh = await this.sessions.findById(previous.id);
      if (!fresh) throw new LiveSessionNotFoundError(previous.id);
      const revision = fresh.revision;
      if (fresh.linkNextSession(next.id, now)) {
        await this.sessions.save(fresh, revision);
        // The phones in the old room refetch on this and find where to go.
        this.publisher.publish(
          'live-session:state-changed',
          this.snapshots.toSnapshot(fresh, fresh.controllerActorId, now),
        );
      }
    });

    const invitedPlayerCount = previous.activeTeamPlayers().length;
    this.logger.log({
      event: 'live_session_players_taken_over',
      sessionId: next.id,
      previousSessionId: previous.id,
      invitedPlayerCount,
    });
    return { previousSessionId: previous.id, invitedPlayerCount };
  }

  /**
   * The host's most recently touched other game that still has players in it.
   * A game that already handed its players to a newer one is passed over, so
   * opening an older game's link again cannot pull a room backwards.
   */
  private async findPrevious(
    next: LiveGameSession,
    now: Date,
  ): Promise<LiveGameSession | null> {
    const ids = await this.sessions.findRecentlyActiveOwnedSessionIds(
      next.controllerActorId,
      new Date(now.getTime() - TAKE_OVER_WINDOW_MS),
      CANDIDATE_LIMIT + 1,
    );
    for (const id of ids) {
      if (id === next.id) continue;
      const candidate = await this.sessions.findById(id);
      if (!candidate) continue;
      if (candidate.previousSessionId === next.id) continue;
      if (candidate.activeTeamPlayers().length === 0) continue;
      return candidate;
    }
    return null;
  }

  private async retry(work: () => Promise<void>): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        await work();
        return;
      } catch (error) {
        if (
          !(error instanceof LiveSessionConcurrencyError) ||
          attempt >= SAVE_ATTEMPTS
        ) {
          throw error;
        }
      }
    }
  }
}

@Injectable()
export class FollowNextSession {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly credentials: ParticipantCredentialService,
    private readonly snapshotComposer: LiveSessionSnapshotComposer,
    @Inject(LIVE_SESSION_TRANSITION_PUBLISHER)
    private readonly publisher: LiveSessionTransitionPublisher,
  ) {}

  /**
   * Seats the player holding `credential` in the game that followed theirs.
   *
   * Idempotent per player: the seat is keyed by the old session and the old
   * participant, so a phone that retries, or two tabs on one phone, land in
   * the same seat.
   */
  async execute(credential: string): Promise<JoinedLiveParticipant> {
    const actor = await this.credentials.authenticate(credential);
    if (actor.kind !== 'participant' || actor.role !== 'team-player') {
      throw new LiveSessionForbiddenError();
    }
    const previous = await this.sessions.findById(actor.sessionId);
    if (!previous) throw new LiveSessionNotFoundError(actor.sessionId);
    const nextSessionId = previous.nextSessionId;
    if (!nextSessionId) {
      throw new LiveSessionDomainError(
        'NO_NEXT_SESSION',
        'The host has not opened a next game',
      );
    }
    const player = previous.participantById(actor.participantId);
    const joinRequestId = `follow:${previous.id}:${player.id}`;
    const sameSideIndex = previous.teamIndexOf(player.teamId);
    const wasCaptain =
      !!player.teamId && previous.captainOf(player.teamId) === player.id;

    for (let attempt = 1; ; attempt += 1) {
      const now = this.clock.now();
      const next = await this.sessions.findById(nextSessionId);
      if (!next) throw new LiveSessionNotFoundError(nextSessionId);
      // The link is written on both sides; a pointer the new game does not
      // acknowledge is not followed.
      if (next.previousSessionId !== previous.id) {
        throw new LiveSessionForbiddenError();
      }
      const state = next.serialize();
      const seated = state.participants.find(
        (participant) =>
          participant.joinRequestId === joinRequestId && !participant.removedAt,
      );
      if (seated) return this.result(next, seated.id, now);
      if (!next.acceptsNewParticipants(now)) {
        throw new LiveSessionDomainError(
          'NEXT_SESSION_CLOSED',
          'The next game is no longer taking players',
        );
      }

      const revision = next.revision;
      // Someone may already sit under this name: this same player joining by
      // the code on another device, most likely. If that seat is idle it is
      // theirs to take back; if it is in use the phone falls back to the QR.
      const reclaimed = next.reclaimParticipantByName({
        displayName: player.displayName,
        joinRequestId,
        now,
      });
      let participantId: string;
      if (reclaimed) {
        participantId = reclaimed.id;
      } else {
        const teamId = next.teamIdAt(sameSideIndex);
        const taken = state.participants
          .filter((participant) => !participant.removedAt)
          .map((participant) => participant.avatarKey);
        const avatarKey =
          player.avatarKey && !taken.includes(player.avatarKey)
            ? player.avatarKey
            : undefined;
        const seat = next.enrollParticipant({
          id: randomUUID(),
          displayName: player.displayName,
          ...(avatarKey ? { avatarKey } : {}),
          teamId,
          role: 'team-player',
          joinRequestId,
          ...(player.device ? { device: player.device } : {}),
          now,
        });
        participantId = seat.id;
        if (wasCaptain && teamId && !next.captainOf(teamId)) {
          next.setTeamCaptain(teamId, seat.id, now);
        }
      }
      next.completeCommand(joinRequestId, now);
      try {
        await this.sessions.save(next, revision);
      } catch (error) {
        // A whole room follows at once, so losing a race here is normal.
        if (
          error instanceof LiveSessionConcurrencyError &&
          attempt < SAVE_ATTEMPTS
        ) {
          continue;
        }
        throw error;
      }
      const result = await this.result(next, participantId, now);
      this.publisher.publish(
        'live-session:participant-joined',
        result.snapshot,
        { participantId },
      );
      return result;
    }
  }

  private async result(
    session: LiveGameSession,
    participantId: string,
    now: Date,
  ): Promise<JoinedLiveParticipant> {
    const participant = session.participantById(participantId);
    const issued = await this.credentials.issue({
      sessionId: session.id,
      participantId,
      role: 'team-player',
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
          role: 'team-player',
          credentialVersion: participant.credentialVersion,
        },
        now,
      ),
    };
  }
}

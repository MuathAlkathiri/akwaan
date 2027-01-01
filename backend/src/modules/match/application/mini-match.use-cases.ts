import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { CreateLiveGameSession } from '../../live-game-sessions/application/create-live-game-session.use-case';
import {
  JoinedLiveParticipant,
  JoinLiveSession,
} from '../../live-game-sessions/application/live-participant.use-cases';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import { CreateSessionJoinAccess } from '../../live-game-sessions/application/live-session-join-access.use-cases';
import {
  BeginLiveGameSession,
  CancelLiveGameSession,
} from '../../live-game-sessions/application/live-session-lifecycle.use-cases';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import {
  PHONES_MAX_PLAYERS,
  PHONES_TEAM_CAPACITY,
} from '../../live-game-sessions/domain/phones-session-limits';
import { WorldRepository } from '../../world-content/persistence/world.repository';
import { MatchStage, MatchStatus } from '../domain/match.constants';
import {
  MatchDomainError,
  MiniMatchForbiddenError,
} from '../domain/match.errors';
import {
  canEndWithoutOpponent,
  MINI_MATCH_WORLD_SLUGS,
  miniMatchControllerId,
  miniMatchDay,
} from '../domain/mini-match';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import { MiniMatchDayRepository } from '../persistence/mini-match-day.repository';
import { MATCH_CLOCK, MatchClock } from './match-clock';
import { MatchSetupContentCheck } from './match-setup-content-check.service';
import { MatchUseCases } from './match.use-cases';

/** As players type names, this one cannot be typed: it is nobody's. */
const CONTROLLER_NAME = '«أكوان»';

/**
 * «أكوان مصغّر» without an account: opens the room, and does for its players
 * the few things only a host may do. Everything else is the Match's own.
 */
@Injectable()
export class MiniMatchUseCases {
  private readonly logger = new Logger(MiniMatchUseCases.name);

  constructor(
    private readonly config: ConfigService,
    private readonly matches: MatchUseCases,
    @Inject(MATCH_REPOSITORY) private readonly repository: MatchRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(MATCH_CLOCK) private readonly clock: MatchClock,
    private readonly days: MiniMatchDayRepository,
    private readonly worlds: WorldRepository,
    private readonly contentCheck: MatchSetupContentCheck,
    private readonly createSession: CreateLiveGameSession,
    private readonly createAccess: CreateSessionJoinAccess,
    private readonly joinSession: JoinLiveSession,
    private readonly beginSession: BeginLiveGameSession,
    private readonly cancelSession: CancelLiveGameSession,
  ) {}

  get enabled(): boolean {
    return this.config.get<string>('MINI_MATCH_ENABLED') === 'true';
  }

  assertEnabled(): void {
    if (!this.enabled) throw new NotFoundException();
  }

  /** Four Scopes this phone can play a whole game of, before any room exists. */
  async drawScopes(input: {
    phoneId: string;
    worldId: string;
  }): Promise<{ selectedScopeIds: string[] }> {
    this.assertEnabled();
    await this.assertWorldOpen(input.worldId);
    const selectedScopeIds = await this.contentCheck.drawPlayableScopes(
      miniMatchControllerId(input.phoneId),
      input.worldId,
      this.clock.now(),
    );
    if (!selectedScopeIds) {
      throw new MatchDomainError(
        'MINI_MATCH_NO_SCOPES',
        'No four Scopes of this World can play all four challenges on phones',
      );
    }
    return { selectedScopeIds };
  }

  async create(input: {
    phoneId: string;
    worldId: string;
    selectedScopeIds: string[];
    displayName: string;
    avatarKey?: string;
    requestId: string;
  }): Promise<JoinedLiveParticipant & { joinCode: string }> {
    this.assertEnabled();
    await this.assertWorldOpen(input.worldId);
    const actorId = miniMatchControllerId(input.phoneId);
    const today = {
      phoneKey: actorId,
      worldId: input.worldId,
      day: miniMatchDay(this.clock.now()),
    };
    if (await this.days.sessionFor(today)) throw dayUsed();

    const { snapshot } = await this.createSession.execute({
      // The mode every Match is played in.
      modeKey: 'core-timed-turns',
      modeVersion: 1,
      actor: { id: actorId, fullName: CONTROLLER_NAME } as AuthenticatedUser,
      screens: 'phones',
    });
    const sessionId = snapshot.sessionId;
    try {
      await this.matches.createUnified(
        {
          sessionId,
          actorId,
          occurrences: [
            {
              occurrenceIndex: 0,
              worldId: input.worldId,
              selectedScopeIds: input.selectedScopeIds,
            },
          ],
        },
        undefined,
        true,
      );
      const access = await this.createAccess.execute({
        sessionId,
        actorId,
        // The first two sit opposite each other; from the third on they pick.
        assignmentPolicy: 'explicit',
        maximumParticipantCount: PHONES_MAX_PLAYERS,
        teamCapacity: PHONES_TEAM_CAPACITY,
      });
      const joined = await this.joinSession.execute({
        joinCode: access.joinCode,
        displayName: input.displayName,
        joinRequestId: input.requestId,
        ...(input.avatarKey ? { avatarKey: input.avatarKey } : {}),
      });
      this.logger.log({ event: 'mini_match_created', sessionId });
      return { ...joined, joinCode: access.joinCode };
    } catch (error) {
      // Nobody holds a link to this room: close it rather than leave it.
      await this.closeSession(sessionId, actorId).catch(() => undefined);
      throw error;
    }
  }

  /** «يلا»: the first player starts the game once each side has somebody. */
  async begin(sessionId: string, actor: LiveSessionActor): Promise<void> {
    const { session } = await this.seat(sessionId, actor, true);
    if (session.serialize().status === 'active') return;
    const sides = new Set(session.activeTeamPlayers().map((p) => p.teamId));
    if (sides.size < 2) {
      throw new MatchDomainError(
        'MINI_MATCH_WAITING_FOR_FRIEND',
        'Each side needs a player before the game begins',
      );
    }
    const match = await this.requireMatch(sessionId);
    const now = this.clock.now();
    const today = {
      phoneKey: session.controllerActorId,
      worldId: match.occurrences[0].worldId,
      day: miniMatchDay(now),
    };
    if ((await this.days.claim(today, sessionId, now)) !== sessionId) {
      throw dayUsed();
    }
    try {
      await this.beginSession.execute({
        sessionId,
        actorId: session.controllerActorId,
        expectedRevision: session.revision,
        commandId: randomUUID(),
      });
    } catch (error) {
      const current = await this.sessions.findById(sessionId);
      // Two presses at once: the other one began it.
      if (current?.serialize().status === 'active') return;
      await this.days.release(today, sessionId);
      throw error;
    }
  }

  async changeScopes(
    sessionId: string,
    actor: LiveSessionActor,
    command: {
      commandId: string;
      expectedMatchRevision: number;
      selectedScopeIds: string[];
    },
  ): Promise<void> {
    const { session } = await this.seat(sessionId, actor, true);
    await this.matches.changeOccurrenceScopes({
      sessionId,
      actorId: session.controllerActorId,
      occurrenceIndex: 0,
      ...command,
    });
  }

  /** «النتيجة»: from the last result to the end, for every phone. */
  async finish(sessionId: string, actor: LiveSessionActor): Promise<void> {
    const { session } = await this.seat(sessionId, actor);
    await this.finishAs(sessionId, session.controllerActorId);
  }

  async finishAs(sessionId: string, actorId: string): Promise<void> {
    const match = await this.requireMatch(sessionId);
    if (match.status !== MatchStatus.COMPLETED) {
      throw new MatchDomainError(
        'MINI_MATCH_NOT_FINISHED',
        'There are still challenges to play',
      );
    }
    // Another phone pressed first: this one is already there.
    if (match.stage !== MatchStage.CHALLENGE_RESULT) return;
    await this.matches.continueFromChallengeResult({
      sessionId,
      actorId,
      commandId: `mini-finish:${match.id}`,
      expectedMatchRevision: match.revision,
    });
  }

  /** Leaving a game whose whole other side has been gone two minutes. */
  async end(sessionId: string, actor: LiveSessionActor): Promise<void> {
    const { session, participantId } = await this.seat(sessionId, actor);
    const { teamId } = session.participantById(participantId);
    const opponents = session
      .activeTeamPlayers()
      .filter((player) => player.teamId !== teamId);
    if (!canEndWithoutOpponent(opponents, this.clock.now())) {
      throw new MatchDomainError(
        'MINI_MATCH_OPPONENT_PRESENT',
        'The game can end this way only when the other side is gone',
      );
    }
    const match = await this.repository.findActiveBySessionId(sessionId);
    if (match) {
      await this.matches.cancel({
        sessionId,
        actorId: session.controllerActorId,
        commandId: `mini-end:${match.id}`,
        expectedMatchRevision: match.revision,
      });
    }
    await this.closeSession(sessionId, session.controllerActorId);
  }

  /**
   * The seat this credential holds. A credential of another room, or a room
   * with a TV and a host, is refused before anything about it is read out.
   */
  private async seat(
    sessionId: string,
    actor: LiveSessionActor,
    firstPlayerOnly = false,
  ) {
    this.assertEnabled();
    if (actor.kind !== 'participant' || actor.sessionId !== sessionId) {
      throw new MiniMatchForbiddenError();
    }
    const session = await this.sessions.findById(sessionId);
    if (
      !session?.onPhonesOnly ||
      !session
        .activeTeamPlayers()
        .some((player) => player.id === actor.participantId) ||
      (firstPlayerOnly && session.hostParticipantId !== actor.participantId)
    ) {
      throw new MiniMatchForbiddenError();
    }
    return { session, participantId: actor.participantId };
  }

  private async assertWorldOpen(worldId: string): Promise<void> {
    const slug = (await this.worlds.findById(worldId))?.slug;
    if (!slug || !MINI_MATCH_WORLD_SLUGS.includes(slug)) {
      throw new MatchDomainError(
        'MINI_MATCH_WORLD_UNAVAILABLE',
        'This World cannot be played as a mini match yet',
      );
    }
  }

  private async requireMatch(sessionId: string) {
    const match = await this.repository.findLatestBySessionId(sessionId);
    if (!match) {
      throw new MatchDomainError('MATCH_NOT_FOUND', 'This room has no match');
    }
    return match;
  }

  private async closeSession(sessionId: string, actorId: string) {
    const session = await this.sessions.findById(sessionId);
    if (!session) return;
    await this.cancelSession.execute({
      sessionId,
      actorId,
      expectedRevision: session.revision,
      commandId: randomUUID(),
    });
  }
}

function dayUsed(): MatchDomainError {
  return new MatchDomainError(
    'MINI_MATCH_DAY_USED',
    'This phone already played this World today',
  );
}

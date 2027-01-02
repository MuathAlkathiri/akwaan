import { Inject, Injectable } from '@nestjs/common';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  LIVE_SESSION_JOIN_ACCESS_REPOSITORY,
  LiveSessionJoinAccessRepository,
} from '../domain/live-session-join-access.repository';
import {
  createViewerLink,
  isViewerToken,
  LIVE_SESSION_VIEWER_LINK_REPOSITORY,
  LiveSessionViewerLinkRepository,
} from '../domain/live-session-viewer-link';
import {
  LiveSessionDomainError,
  LiveSessionForbiddenError,
  LiveSessionNotFoundError,
} from '../domain/live-session.errors';
import { GetLiveGameSession } from './get-live-game-session.use-case';
import { LiveGameSessionSnapshot } from './live-game-session.snapshot';
import { ViewerActor } from './live-session-actor';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { ViewerConnectionRegistry } from './viewer-connection.registry';

/** The link for a friend who is far away: the host's side and the viewer's. */
@Injectable()
export class LiveSessionViewerLinks {
  private readonly offListeners: ((sessionId: string) => void)[] = [];

  constructor(
    @Inject(LIVE_SESSION_VIEWER_LINK_REPOSITORY)
    private readonly links: LiveSessionViewerLinkRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly joinAccess: LiveSessionJoinAccessRepository,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly getSession: GetLiveGameSession,
    private readonly connections: ViewerConnectionRegistry,
  ) {}

  /** The room's link, or `null` while there is none. */
  async current(sessionId: string, actorId: string) {
    await this.assertHost(sessionId, actorId);
    const link = await this.links.findEnabled(sessionId);
    return link ? { token: link.token } : null;
  }

  /** Asked twice, it answers the same link. */
  async open(sessionId: string, actorId: string) {
    const session = await this.assertHost(sessionId, actorId);
    // With no TV there is nothing to copy.
    if (session.onPhonesOnly) throw new LiveSessionForbiddenError();
    this.assertOpen(await this.getSession.execute(sessionId, actorId));
    const link =
      (await this.links.findEnabled(sessionId)) ??
      (await this.links.createOrFind(
        createViewerLink(sessionId, this.clock.now()),
      ));
    return { token: link.token };
  }

  /** Every open copy closes with it. */
  async turnOff(sessionId: string, actorId: string): Promise<void> {
    await this.assertHost(sessionId, actorId);
    await this.links.disable(sessionId);
    this.connections.closeAll(sessionId);
    for (const listener of this.offListeners) listener(sessionId);
  }

  /** Told after a room's link was turned off. */
  onTurnedOff(listener: (sessionId: string) => void): void {
    this.offListeners.push(listener);
  }

  async authenticate(token: string): Promise<ViewerActor> {
    const link = isViewerToken(token)
      ? await this.links.findEnabledByToken(token)
      : null;
    if (!link) throw unavailable();
    return {
      kind: 'viewer',
      actorId: `viewer:${link.id}`,
      linkId: link.id,
      sessionId: link.sessionId,
    };
  }

  /** What the link's page needs before it opens anything. */
  async resolve(token: string) {
    const actor = await this.authenticate(token);
    await this.watch(actor);
    const joinCode = await this.joinCodeOf(actor.sessionId);
    return {
      sessionId: actor.sessionId,
      ...(joinCode ? { joinCode } : {}),
    };
  }

  /** The viewer's snapshot, refused once the link is off or the Match is over. */
  async watch(actor: ViewerActor): Promise<LiveGameSessionSnapshot> {
    if (!(await this.links.isEnabled(actor.linkId))) throw unavailable();
    return this.assertOpen(
      await this.getSession.execute(actor.sessionId, actor),
    );
  }

  private assertOpen(
    snapshot: LiveGameSessionSnapshot,
  ): LiveGameSessionSnapshot {
    if (
      ['finished', 'cancelled', 'expired'].includes(snapshot.status) ||
      snapshot.match?.stage.key === 'match_complete'
    ) {
      throw new LiveSessionDomainError(
        'VIEWER_MATCH_OVER',
        'The match this link belongs to is over',
      );
    }
    return snapshot;
  }

  private async assertHost(sessionId: string, actorId: string) {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new LiveSessionNotFoundError(sessionId);
    if (session.controllerActorId !== actorId) {
      throw new LiveSessionForbiddenError();
    }
    return session;
  }

  private async joinCodeOf(sessionId: string): Promise<string | undefined> {
    const access = await this.joinAccess.findCurrentBySessionId(sessionId);
    try {
      access?.assertAvailable(this.clock.now());
      return access?.serialize().publicCode;
    } catch {
      return undefined;
    }
  }
}

function unavailable() {
  return new LiveSessionDomainError(
    'VIEWER_LINK_UNAVAILABLE',
    'This link is not available',
  );
}

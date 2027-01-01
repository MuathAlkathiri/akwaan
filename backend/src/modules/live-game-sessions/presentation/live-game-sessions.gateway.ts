import { Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { corsOriginDelegate } from '../../../common/config/cors-origins';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';
import { UsersService } from '../../users/users.service';
import { JwtPayload } from '../../auth/auth.types';
import { GetLiveGameSession } from '../application/get-live-game-session.use-case';
import { GameplayObserverRegistry } from '../application/gameplay-observer.registry';
import { UpdateParticipantPresence } from '../application/update-participant-presence.use-case';
import { PresenceConnectionRegistry } from '../application/presence-connection.registry';
import { ParticipantCredentialService } from '../application/participant-credential.service';
import { LiveSessionActor } from '../application/live-session-actor';
import { LiveSessionViewerLinks } from '../application/live-session-viewer-link.service';
import {
  ViewerClosedReason,
  ViewerConnectionRegistry,
} from '../application/viewer-connection.registry';
import { isViewerToken } from '../domain/live-session-viewer-link';
import { SetParticipantReadiness } from '../application/live-participant.use-cases';
import {
  CancelLiveGameSession,
  FinishLiveGameSession,
  MarkSessionReady,
  PauseLiveGameSession,
  ResumeLiveGameSession,
  StartLiveGameSession,
  BeginLiveGameSession,
} from '../application/live-session-lifecycle.use-cases';
import {
  EndActiveTurn,
  PauseActiveTurn,
  ResumeActiveTurn,
  StartTeamTurn,
  SwitchActiveTeam,
} from '../application/live-session-turn.use-cases';
import { SocketLiveSessionPublisher } from '../infrastructure/socket-live-session.publisher';
import {
  FinishLiveSessionDto,
  LiveSessionSocketMutationDto,
  LiveSessionTurnMutationDto,
  SubscribeLiveSessionDto,
} from './live-game-session.dto';
import {
  LiveSessionDomainError,
  LiveSessionForbiddenError,
} from '../domain/live-session.errors';
import { GameplayRuntimeSocketFacade } from '../application/gameplay-runtime.socket-facade';
import {
  BombProbeSocketDto,
  RyoChoiceSocketDto,
  CompleteGameplayRoundSocketDto,
  CreateGameplayRoundSocketDto,
  GameplayRoundSocketMutationDto,
  GameplaySocketMutationDto,
  SubmitGameplaySocketCommandDto,
} from './gameplay-runtime.dto';
import { GameplayInteractionUseCases } from '../application/gameplay-interaction.use-cases';
import {
  AdjudicateInteractionSocketDto,
  InteractionSocketMutationDto,
  PrepareInteractionSocketDto,
  SubmitInteractionSocketDto,
} from './gameplay-interaction.dto';

interface LiveSocketData {
  actor: LiveSessionActor;
  subscribedParticipants: Map<string, string>;
  commandTimestamps: number[];
  lastHeartbeatAt?: number;
  /** A copy of the TV only: which browser tab this is. */
  copyId?: string;
}
interface LiveServerEvents {
  'live-session:error': (error: { code: string; message: string }) => void;
  'live-session:gameplay-error': (error: {
    code: string;
    message: string;
  }) => void;
  'live-session:snapshot': (snapshot: unknown) => void;
  'live-session:presence-recovery': (payload: { sessionId: string }) => void;
  'live-session:viewer-closed': (payload: {
    reason: ViewerClosedReason;
  }) => void;
}
type LiveSocket = Socket<
  Record<string, never>,
  LiveServerEvents,
  Record<string, never>,
  LiveSocketData
>;

/**
 * What a command's sender gets back once the command has committed.
 *
 * Deliberately not the snapshot. Authoritative state reaches this client the
 * same way it reaches every other client — `live-session:snapshot` for a
 * gameplay command, the broadcast-then-resync path for a session command — so
 * returning it here too only put a second copy of the same document on the
 * wire, which no caller read. The client's own contract is narrow: it needs to
 * know the command was accepted and against which revisions, and on failure it
 * needs the error code its stale-revision retry keys on. That failure shape is
 * unchanged.
 */
export interface LiveSessionCommandAck {
  ok: true;
  sessionId: string;
  revision: number;
  runtimeRevision?: number;
}

/**
 * Narrows a committed snapshot to the acknowledgement above.
 *
 * Anything that is not a recognisable snapshot is passed through untouched: a
 * handler that already answers with something small (the heartbeat's server
 * timestamp) must keep answering with exactly that.
 */
function commandAck(result: unknown): unknown {
  if (!result || typeof result !== 'object') return result;
  const snapshot = result as {
    sessionId?: unknown;
    revision?: unknown;
    gameplay?: { revision?: unknown } | null;
  };
  if (
    typeof snapshot.sessionId !== 'string' ||
    typeof snapshot.revision !== 'number'
  ) {
    return result;
  }
  const runtimeRevision = snapshot.gameplay?.revision;
  return {
    ok: true,
    sessionId: snapshot.sessionId,
    revision: snapshot.revision,
    ...(typeof runtimeRevision === 'number' ? { runtimeRevision } : {}),
  } satisfies LiveSessionCommandAck;
}

/**
 * All a copy of the TV may send. A list of what is allowed, so a command added
 * later is refused without anybody remembering to refuse it.
 */
export const VIEWER_MESSAGES: ReadonlySet<string> = new Set([
  'live-session:view',
  'live-session:request-snapshot',
  // The page's connection check; it answers the time and writes nothing.
  'live-session:participant-heartbeat',
  // «رسمسح»: the drawing as it is drawn. Sending into it is not on the list.
  'draw:join',
]);

/** How long a socket asked to recover may stay before the server drops it. */
export const PRESENCE_RECOVERY_FALLBACK_MS = 3_000;

@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
@WebSocketGateway({
  namespace: '/live-game-sessions',
  // The same allowlist the HTTP API uses. `origin: true` reflected whatever
  // asked, which with `credentials: true` lets any page on the internet open a
  // session socket on a signed-in player's behalf.
  cors: { origin: corsOriginDelegate(), credentials: true },
})
export class LiveGameSessionsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private namespace!: Namespace;

  private readonly logger = new Logger(LiveGameSessionsGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersService,
    private readonly publisher: SocketLiveSessionPublisher,
    private readonly getSession: GetLiveGameSession,
    private readonly markReady: MarkSessionReady,
    private readonly startSession: StartLiveGameSession,
    private readonly beginSession: BeginLiveGameSession,
    private readonly pauseSession: PauseLiveGameSession,
    private readonly resumeSession: ResumeLiveGameSession,
    private readonly startTurn: StartTeamTurn,
    private readonly pauseTurn: PauseActiveTurn,
    private readonly resumeTurn: ResumeActiveTurn,
    private readonly endTurn: EndActiveTurn,
    private readonly switchTurn: SwitchActiveTeam,
    private readonly finishSession: FinishLiveGameSession,
    private readonly cancelSession: CancelLiveGameSession,
    private readonly presence: UpdateParticipantPresence,
    private readonly participantCredentials: ParticipantCredentialService,
    private readonly participantReadiness: SetParticipantReadiness,
    private readonly gameplay: GameplayRuntimeSocketFacade,
    private readonly interactions: GameplayInteractionUseCases,
    private readonly presenceConnections: PresenceConnectionRegistry,
    private readonly observers: GameplayObserverRegistry,
    private readonly viewerLinks: LiveSessionViewerLinks,
    private readonly viewers: ViewerConnectionRegistry,
  ) {}

  afterInit(namespace: Namespace): void {
    this.publisher.attach(namespace);
    namespace.use((socket, next) => {
      void this.authenticateSocket(socket as LiveSocket)
        .then(() => {
          this.holdViewerToWatching(socket as LiveSocket);
          next();
        })
        .catch(() => next(new Error('Unauthorized')));
    });
  }

  handleConnection(client: LiveSocket): void {
    this.logger.log({
      event: 'live_session_socket_connected',
      actorId: client.data.actor.actorId,
      socketId: client.id,
    });
  }

  private async authenticateSocket(client: LiveSocket): Promise<void> {
    try {
      const rawToken = client.handshake.auth?.token;
      if (typeof rawToken !== 'string') throw new Error('Missing token');
      const token = rawToken.startsWith('Bearer ')
        ? rawToken.slice(7)
        : rawToken;
      if (isViewerToken(token)) {
        const copyId: unknown = client.handshake.auth?.copyId;
        if (typeof copyId !== 'string' || !/^[\w-]{8,64}$/.test(copyId)) {
          throw new Error('Missing copy id');
        }
        client.data.actor = await this.viewerLinks.authenticate(token);
        client.data.copyId = copyId;
        client.data.subscribedParticipants = new Map();
        client.data.commandTimestamps = [];
        return;
      }
      try {
        client.data.actor =
          await this.participantCredentials.authenticate(token);
      } catch {
        const payload = await this.jwt.verifyAsync<JwtPayload>(token);
        const user = await this.users.findById(payload.sub);
        client.data.actor = {
          kind: 'user',
          actorId: user._id.toString(),
        };
      }
      client.data.subscribedParticipants = new Map();
      client.data.commandTimestamps = [];
    } catch {
      throw new Error('A valid access token is required');
    }
  }

  /** Before any handler: what is not on the list never reaches one. */
  private holdViewerToWatching(client: LiveSocket): void {
    if (client.data.actor.kind !== 'viewer') return;
    client.use((packet: unknown[], next) => {
      if (VIEWER_MESSAGES.has(String(packet[0]))) return next();
      const refusal = {
        code: 'VIEWER_READ_ONLY',
        message: 'This screen can only watch',
      };
      client.emit('live-session:error', refusal);
      const acknowledge = packet.at(-1);
      if (typeof acknowledge === 'function') {
        (acknowledge as (details: typeof refusal) => void)(refusal);
      }
    });
  }

  /**
   * A copy of the TV starts watching. No presence is written: the room neither
   * counts it as its TV nor as a phone, and nothing ever waits for it.
   */
  @SubscribeMessage('live-session:view')
  view(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.respond(client, async () => {
      const { actor, copyId } = client.data;
      if (
        actor.kind !== 'viewer' ||
        !copyId ||
        actor.sessionId !== body.sessionId
      ) {
        throw new LiveSessionForbiddenError();
      }
      const claimed = this.viewers.claim(actor.sessionId, copyId, {
        socketId: client.id,
        close: (reason) => {
          client.emit('live-session:viewer-closed', { reason });
          client.disconnect();
        },
      });
      if (!claimed) {
        throw new LiveSessionDomainError(
          'VIEWER_LIMIT',
          'This room has as many copies open as it may',
        );
      }
      try {
        // In the room first, so no change falls between the two.
        await client.join(this.room(actor.sessionId));
        const snapshot = await this.viewerLinks.watch(actor);
        // Named by nobody: `draw:*` lets it watch and has no player to draw as.
        client.data.subscribedParticipants.set(actor.sessionId, '');
        client.emit('live-session:snapshot', snapshot);
        return { ok: true };
      } catch (error) {
        this.viewers.release(actor.sessionId, copyId, client.id);
        await client.leave(this.room(actor.sessionId));
        throw error;
      }
    });
  }

  handleDisconnect(client: LiveSocket): void {
    if (client.data.actor?.kind === 'viewer') {
      this.viewers.release(
        client.data.actor.sessionId,
        client.data.copyId ?? '',
        client.id,
      );
      return;
    }
    // Unregister before removing presence, so the ownership tick never sees a
    // live registration without its entry (or an entry it would call orphaned
    // while this removal is still in flight).
    this.presenceConnections.unregisterSocket(client.id);
    for (const [sessionId, participantId] of client.data
      .subscribedParticipants ?? []) {
      void this.presence
        .disconnected(sessionId, participantId, client.id)
        .catch((error: unknown) =>
          // A disconnect has nobody left to report to, so a failure here can
          // only be logged. Left unhandled it was a rejected promise with no
          // catch anywhere above it.
          this.logger.error({
            event: 'participant_disconnect_failed',
            sessionId,
            participantId,
            connectionId: client.id,
            message: error instanceof Error ? error.message : String(error),
          }),
        );
    }
  }

  /**
   * This socket is live but its presence entry was removed elsewhere (a false
   * lease expiry, or a rolled-back release resetting presence). Re-adding the
   * entry silently would leave the client's own state (readiness under this
   * connection, fair-start acks) out of step, so the socket is asked to
   * reconnect: a new connection re-subscribes, restores its snapshot and
   * re-acknowledges readiness under a new connection epoch.
   *
   * Current clients reconnect on `live-session:presence-recovery`. The fallback
   * closes the underlying transport rather than issuing a namespace disconnect:
   * Socket.IO v4 treats the former as a recoverable network loss, so an older
   * frontend that does not know this event still reconnects normally. Explicit
   * authentication failures remain final because they never enter this path.
   */
  private requestPresenceRecovery(client: LiveSocket, sessionId: string): void {
    this.logger.warn({
      event: 'participant_presence_recovery_requested',
      sessionId,
      socketId: client.id,
    });
    client.emit('live-session:presence-recovery', { sessionId });
    const fallback = setTimeout(() => {
      if (client.connected) client.client.conn.close();
    }, PRESENCE_RECOVERY_FALLBACK_MS);
    fallback.unref?.();
  }

  @SubscribeMessage('live-session:subscribe')
  async subscribe(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.respond(client, async () => {
      const initial = await this.getSession.execute(
        body.sessionId,
        client.data.actor,
      );
      const participantId =
        client.data.actor.kind === 'participant'
          ? client.data.actor.participantId
          : initial.participants.find(
              (participant) => participant.role === 'controller',
            )?.id;
      if (!participantId) {
        throw new Error('Session participant identity is unavailable');
      }
      await client.join(this.room(body.sessionId));
      client.data.subscribedParticipants.set(body.sessionId, participantId);
      // Registered before presence is written, so the ownership tick never
      // treats this socket's fresh entry as an orphan.
      this.presenceConnections.register({
        sessionId: body.sessionId,
        participantId,
        socketId: client.id,
        requestRecovery: () =>
          this.requestPresenceRecovery(client, body.sessionId),
      });
      // `client.id` is the connection identity presence is keyed by, so a
      // reconnect is a different connection rather than a second count on the
      // same one, and this socket's eventual disconnect removes exactly this
      // entry.
      let connected = false;
      try {
        connected = await this.presence.connected(
          body.sessionId,
          participantId,
          client.id,
        );
      } finally {
        if (!connected) {
          this.presenceConnections.unregister(client.id, body.sessionId);
          await client.leave(this.room(body.sessionId));
          client.data.subscribedParticipants.delete(body.sessionId);
        }
      }
      if (!connected) {
        throw Object.assign(new Error('Participant connection limit reached'), {
          code: 'PARTICIPANT_CONNECTION_LIMIT',
        });
      }
      const snapshot = await this.getSession.execute(
        body.sessionId,
        client.data.actor,
      );
      client.emit('live-session:snapshot', snapshot);
      this.publisher.publishEvent(
        body.sessionId,
        'live-session:participant-presence-changed',
        { participantId, presence: 'connected' },
      );
      this.logger.log({
        event: 'participant_connected',
        sessionId: body.sessionId,
        actorId: client.data.actor.actorId,
      });
      return snapshot;
    });
  }

  @SubscribeMessage('live-session:unsubscribe')
  async unsubscribe(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    await client.leave(this.room(body.sessionId));
    const participantId = client.data.subscribedParticipants.get(
      body.sessionId,
    );
    client.data.subscribedParticipants.delete(body.sessionId);
    this.presenceConnections.unregister(client.id, body.sessionId);
    if (participantId) {
      await this.presence.disconnected(
        body.sessionId,
        participantId,
        client.id,
      );
    }
  }

  @SubscribeMessage('live-session:request-snapshot')
  requestSnapshot(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.respond(client, async () => {
      const snapshot = await this.getSession.execute(
        body.sessionId,
        client.data.actor,
      );
      client.emit('live-session:snapshot', snapshot);
      return snapshot;
    });
  }

  @SubscribeMessage('live-session:participant-subscribe')
  participantSubscribe(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.subscribe(client, body);
  }

  @SubscribeMessage('live-session:participant-ready')
  participantReady(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.participantMutation(client, body, true);
  }

  @SubscribeMessage('live-session:participant-not-ready')
  participantNotReady(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.participantMutation(client, body, false);
  }

  @SubscribeMessage('live-session:participant-heartbeat')
  participantHeartbeat(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.respond(client, async () => {
      if (client.data.actor?.kind === 'viewer') {
        return { serverTimestamp: new Date().toISOString() };
      }
      const participantId = client.data.subscribedParticipants.get(
        body.sessionId,
      );
      if (!participantId) throw new Error('Subscribe before sending heartbeat');
      const now = Date.now();
      if (
        !client.data.lastHeartbeatAt ||
        now - client.data.lastHeartbeatAt > 30_000
      ) {
        client.data.lastHeartbeatAt = now;
        await this.presence.heartbeat(body.sessionId, participantId);
      }
      return { serverTimestamp: new Date(now).toISOString() };
    });
  }

  @SubscribeMessage('live-session:runtime-subscribe')
  runtimeSubscribe(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.runtimeRespond(client, () =>
      this.gameplay.snapshot(client.data.actor, body.sessionId),
    );
  }

  @SubscribeMessage('live-session:runtime-request-snapshot')
  runtimeSnapshot(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubscribeLiveSessionDto,
  ) {
    return this.runtimeSubscribe(client, body);
  }

  @SubscribeMessage('live-session:runtime-start')
  runtimeStart(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplaySocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.start(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:round-create')
  roundCreate(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: CreateGameplayRoundSocketDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.create(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:round-start')
  gameplayRoundStart(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplayRoundSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.startRoundCommand(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:round-pause')
  gameplayRoundPause(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplayRoundSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.pause(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:round-resume')
  gameplayRoundResume(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplayRoundSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.resume(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:round-complete')
  gameplayRoundComplete(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: CompleteGameplayRoundSocketDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.completeRoundCommand(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:round-cancel')
  gameplayRoundCancel(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplayRoundSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.cancelRoundCommand(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:gameplay-command')
  gameplayCommand(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubmitGameplaySocketCommandDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.submit(client.data.actor, body),
    );
  }

  /**
   * A Bomb reading still being spoken. Answered with `matched` and nothing
   * else: on a miss nothing was written and there is no state to send, and on
   * a hit the caller gets the same snapshot an answer command would bring.
   */
  @SubscribeMessage('live-session:bomb-probe')
  bombProbe(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: BombProbeSocketDto,
  ) {
    return this.respond(client, async () => {
      this.assertCommandRate(client);
      const result = await this.gameplay.probeBombAnswer(
        client.data.actor,
        body,
      );
      if (result.matched) {
        client.emit('live-session:snapshot', result.snapshot);
      }
      return { ok: true, matched: result.matched };
    });
  }

  /**
   * اقرأ خصمك: keeps a pick nobody else may notice.
   *
   * Only the caller hears anything, and only that it was kept or why not. No
   * snapshot, no event to the room, and a refusal is an answer rather than an
   * error banner: the usual one is that the question ended a moment earlier.
   */
  @SubscribeMessage('live-session:ryo-choice')
  async ryoChoice(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: RyoChoiceSocketDto,
  ) {
    try {
      this.assertCommandRate(client);
      await this.gameplay.saveRyoChoice(client.data.actor, body);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        code:
          error instanceof Error &&
          'code' in error &&
          typeof error.code === 'string'
            ? error.code
            : 'LIVE_SESSION_ERROR',
      };
    }
  }

  @SubscribeMessage('live-session:runtime-complete')
  runtimeComplete(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplaySocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.complete(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:runtime-cancel')
  runtimeCancel(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplaySocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.cancel(client.data.actor, body),
    );
  }

  @SubscribeMessage('live-session:presentation-ready')
  presentationReady(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: GameplaySocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.gameplay.presentationReady(client.data.actor, body, client.id),
    );
  }

  @SubscribeMessage('live-session:interaction-prepare')
  interactionPrepare(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: PrepareInteractionSocketDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.prepare({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-open')
  interactionOpen(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: InteractionSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.open({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-close')
  interactionClose(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: InteractionSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.close({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-submit')
  interactionSubmit(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: SubmitInteractionSocketDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.submit({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-adjudicate')
  interactionAdjudicate(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: AdjudicateInteractionSocketDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.adjudicate({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-resolve')
  interactionResolve(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: InteractionSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.resolve({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-cancel')
  interactionCancel(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: InteractionSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.cancel({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:interaction-expire')
  interactionExpire(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: InteractionSocketMutationDto,
  ) {
    return this.runtimeMutation(client, () =>
      this.interactions.expire({ ...body, actor: client.data.actor }),
    );
  }

  @SubscribeMessage('live-session:ready')
  ready(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.markReady.execute(command),
    );
  }

  @SubscribeMessage('live-session:start')
  start(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.startSession.execute(command),
    );
  }

  @SubscribeMessage('live-session:begin')
  begin(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.beginSession.execute(command),
    );
  }

  @SubscribeMessage('live-session:pause')
  pause(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.pauseSession.execute(command),
    );
  }

  @SubscribeMessage('live-session:resume')
  resume(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.resumeSession.execute(command),
    );
  }

  @SubscribeMessage('live-session:start-turn')
  startTeamTurn(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionTurnMutationDto,
  ) {
    return this.mutate(client, body, (command) => {
      if (!body.teamId) throw new Error('teamId is required');
      return this.startTurn.execute({
        ...command,
        teamId: body.teamId,
        reason: body.reason,
      });
    });
  }

  @SubscribeMessage('live-session:pause-turn')
  pauseActiveTurn(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.pauseTurn.execute(command),
    );
  }

  @SubscribeMessage('live-session:resume-turn')
  resumeActiveTurn(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.resumeTurn.execute(command),
    );
  }

  @SubscribeMessage('live-session:end-turn')
  endActiveTurn(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionTurnMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.endTurn.execute({ ...command, reason: body.reason }),
    );
  }

  @SubscribeMessage('live-session:switch-turn')
  switchActiveTurn(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionTurnMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.switchTurn.execute({
        ...command,
        teamId: body.teamId,
        reason: body.reason,
      }),
    );
  }

  @SubscribeMessage('live-session:finish')
  finish(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: FinishLiveSessionDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.finishSession.execute({
        ...command,
        reason: body.reason,
        winnerTeamId: body.winnerTeamId,
        metadata: body.metadata,
      }),
    );
  }

  @SubscribeMessage('live-session:cancel')
  cancel(
    @ConnectedSocket() client: LiveSocket,
    @MessageBody() body: LiveSessionSocketMutationDto,
  ) {
    return this.mutate(client, body, (command) =>
      this.cancelSession.execute(command),
    );
  }

  private mutate<T extends LiveSessionSocketMutationDto>(
    client: LiveSocket,
    body: T,
    action: (command: T & { actorId: string }) => Promise<unknown>,
  ): Promise<unknown> {
    return this.respond(
      client,
      () => {
        this.assertCommandRate(client);
        return action({ ...body, actorId: client.data.actor.actorId });
      },
      commandAck,
    );
  }

  private async respond(
    client: LiveSocket,
    action: () => Promise<unknown>,
    /**
     * How the caller's acknowledgement is derived from the result.
     *
     * Applied on success only, so the failure acknowledgement below stays
     * byte-identical — it is the shape the client's stale-revision retry reads.
     */
    toAck: (result: unknown) => unknown = (result) => result,
  ): Promise<unknown> {
    try {
      return toAck(await action());
    } catch (error) {
      const details =
        error instanceof Error
          ? {
              code:
                'code' in error && typeof error.code === 'string'
                  ? error.code
                  : 'LIVE_SESSION_ERROR',
              message: error.message,
            }
          : { code: 'LIVE_SESSION_ERROR', message: 'Live session error' };
      client.emit('live-session:error', details);
      this.logger.warn({
        event: 'live_session_command_rejected',
        actorId: client.data.actor.actorId,
        ...details,
      });
      this.reportRefusal(client, details.code);
      return details;
    }
  }

  private runtimeMutation(
    client: LiveSocket,
    action: () => Promise<unknown>,
  ): Promise<unknown> {
    return this.runtimeRespond(
      client,
      () => {
        this.assertCommandRate(client);
        return action();
      },
      commandAck,
    );
  }

  private async runtimeRespond(
    client: LiveSocket,
    action: () => Promise<unknown>,
    toAck: (result: unknown) => unknown = (result) => result,
  ): Promise<unknown> {
    try {
      const snapshot = await action();
      // The authoritative state still reaches this client in full, on the same
      // channel every other client uses. Only the acknowledgement is trimmed.
      client.emit('live-session:snapshot', snapshot);
      return toAck(snapshot);
    } catch (error) {
      const details =
        error instanceof Error
          ? {
              code:
                'code' in error && typeof error.code === 'string'
                  ? error.code
                  : 'GAMEPLAY_RUNTIME_ERROR',
              message: error.message,
            }
          : {
              code: 'GAMEPLAY_RUNTIME_ERROR',
              message: 'Gameplay runtime error',
            };
      client.emit('live-session:gameplay-error', details);
      this.logger.warn({
        event: 'gameplay_command_rejected',
        actorId: client.data.actor.actorId,
        ...details,
      });
      this.reportRefusal(client, details.code);
      return details;
    }
  }

  private participantMutation(
    client: LiveSocket,
    body: LiveSessionSocketMutationDto,
    ready: boolean,
  ) {
    return this.respond(client, () => {
      this.assertCommandRate(client);
      return this.participantReadiness.execute({
        actor: client.data.actor,
        ready,
        expectedRevision: body.expectedRevision,
        commandId: body.commandId,
      });
    });
  }

  /** Of the room this socket is in; a socket in none has no room to report. */
  private reportRefusal(client: LiveSocket, code: string): void {
    // A copy commands nothing, so what it is refused says nothing of the Match.
    if (client.data.actor?.kind === 'viewer') return;
    const sessionId = [...client.data.subscribedParticipants.keys()].at(-1);
    if (sessionId) this.observers.notifyCommandRefused({ sessionId, code });
  }

  private room(sessionId: string): string {
    return `live-session:${sessionId}`;
  }

  private assertCommandRate(client: LiveSocket): void {
    const now = Date.now();
    const recent = (client.data.commandTimestamps ?? []).filter(
      (timestamp) => now - timestamp < 1_000,
    );
    if (recent.length >= 20) {
      throw Object.assign(new Error('Live session command rate exceeded'), {
        code: 'COMMAND_RATE_EXCEEDED',
      });
    }
    recent.push(now);
    client.data.commandTimestamps = recent;
  }
}

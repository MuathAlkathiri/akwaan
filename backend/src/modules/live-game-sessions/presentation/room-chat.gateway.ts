import { Logger } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { corsOriginDelegate } from '../../../common/config/cors-origins';
import { RoomChatService } from '../application/room-chat.service';

/** A phone asks again every half second until it is in; this is well over it. */
const JOINS_IN_A_ROW = 20;
const JOIN_REFILL_MS = 400;

interface ChatSocketData {
  /** Set by the session gateway when this socket subscribed to a session. */
  subscribedParticipants?: Map<string, string>;
  chat?: string;
  chatJoins?: { left: number; at: number };
}

/**
 * The chat of a game on phones, on the session's own socket. It only knows
 * which player each socket is; who may read what is the service's to say.
 *
 *   chat:join {sessionId}  → chat:recent messages | chat:off | chat:refused
 *   chat:send {to, text}   → acknowledged {ok} or {ok: false, code}
 *   everybody who may read it, its sender too: chat:message message
 */
@WebSocketGateway({
  namespace: '/live-game-sessions',
  cors: { origin: corsOriginDelegate(), credentials: true },
})
export class RoomChatGateway {
  private readonly logger = new Logger(RoomChatGateway.name);

  constructor(private readonly chat: RoomChatService) {}

  @SubscribeMessage('chat:join')
  async join(client: Socket, body: unknown): Promise<void> {
    if (!this.chat.enabled) {
      client.emit('chat:off');
      return;
    }
    const data = client.data as ChatSocketData;
    const sessionId = fieldsOf(body).sessionId;
    const participantId =
      typeof sessionId === 'string'
        ? data.subscribedParticipants?.get(sessionId)
        : undefined;
    if (
      typeof sessionId !== 'string' ||
      !participantId ||
      !this.withinRate(data)
    ) {
      client.emit('chat:refused');
      return;
    }
    try {
      const joined = await this.chat.join(
        sessionId,
        client.id,
        {
          participantId,
          catchUp: (recent) => client.emit('chat:recent', recent),
          hear: (message) => client.emit('chat:message', message),
        },
        () => client.connected,
      );
      if (!joined) {
        client.emit('chat:refused');
        return;
      }
      if (data.chat !== sessionId) {
        data.chat = sessionId;
        client.once('disconnect', () => this.chat.leave(sessionId, client.id));
      }
    } catch (error) {
      this.failed(error);
      client.emit('chat:refused');
    }
  }

  @SubscribeMessage('chat:send')
  async send(
    client: Socket,
    body: unknown,
  ): Promise<{ ok: true } | { ok: false; code: string }> {
    const sessionId = (client.data as ChatSocketData).chat;
    if (!sessionId) return { ok: false, code: 'CHAT_NOT_SEATED' };
    try {
      const { to, text } = fieldsOf(body);
      const answer = await this.chat.say(sessionId, client.id, { to, text });
      return answer === 'sent' ? { ok: true } : { ok: false, code: answer };
    } catch (error) {
      this.failed(error);
      return { ok: false, code: 'CHAT_FAILED' };
    }
  }

  /** That it failed, and never what was being said. */
  private failed(error: unknown): void {
    this.logger.warn({
      event: 'room_chat_failed',
      error: error instanceof Error ? error.name : 'unknown',
    });
  }

  private withinRate(data: ChatSocketData): boolean {
    const now = Date.now();
    const last = data.chatJoins ?? { left: JOINS_IN_A_ROW, at: now };
    const left = Math.min(
      JOINS_IN_A_ROW,
      last.left + (now - last.at) / JOIN_REFILL_MS,
    );
    data.chatJoins = { left: Math.max(0, left - 1), at: now };
    return left >= 1;
  }
}

const fieldsOf = (body: unknown): Record<string, unknown> =>
  (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

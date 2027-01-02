import { Logger } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { corsOriginDelegate } from '../../../common/config/cors-origins';
import {
  FarCall,
  RoomVoiceService,
  VoiceAnswer,
  VoiceRefusal,
} from '../application/room-voice.service';
import { SocketLiveSessionPublisher } from '../infrastructure/socket-live-session.publisher';

interface VoiceSocketData {
  /** Set by the session gateway when this socket subscribed to a session. */
  subscribedParticipants?: Map<string, string>;
  voice?: string;
  /** A join of this socket is being read; the next one waits for it. */
  voiceJoining?: boolean;
}

/** What may have moved or removed a player, or ended the room. */
const RESEATS = new Set([
  'live-session:participant-team-changed',
  'live-session:participant-removed',
  'live-session:state-changed',
]);

type Reply<T = object> =
  VoiceAnswer<T> | { ok: false; code: VoiceRefusal | 'VOICE_FAILED' };

/**
 * The call of a room, on the session's own socket. Everything is
 * asked by the phone, one thing at a time, and answered where it was asked:
 *
 *   voice:room {sessionId, token?} → {ok, open, phone?, far}
 *                             is there a call in this match with a TV
 *   voice:join {sessionId, take?} → {ok}          a line for this phone
 *   voice:publish {sdp, mids} → {ok, sdp}         its voice goes in
 *   voice:hear                → {ok, sdp?, voices, more}
 *   voice:answer {sdp}        → {ok}              the offer above, answered
 *   voice:leave
 *
 * Unasked, the server says `voice:notice` to one phone (see `VoiceNotice`) and
 * `voice:room` to all of a match with a TV when that changed. No sound comes
 * here, and nothing of what does is logged.
 */
@WebSocketGateway({
  namespace: '/live-game-sessions',
  cors: { origin: corsOriginDelegate(), credentials: true },
})
export class RoomVoiceGateway {
  private readonly logger = new Logger(RoomVoiceGateway.name);

  constructor(
    private readonly voice: RoomVoiceService,
    publisher: SocketLiveSessionPublisher,
  ) {
    voice.onFarCall((sessionId, call) =>
      publisher.publishEvent(sessionId, 'voice:room', { ...call }),
    );
    publisher.watch((event, sessionId) => {
      if (!RESEATS.has(event)) return;
      this.voice
        .reseat(sessionId)
        .catch((error: unknown) => this.failed(error));
    });
  }

  @SubscribeMessage('voice:room')
  async room(client: Socket, body: unknown): Promise<Reply<FarCall>> {
    if (!this.voice.farEnabled) return { ok: false, code: 'VOICE_OFF' };
    const seat = seatOf(client, body);
    if (!seat) return { ok: false, code: 'VOICE_NOT_SEATED' };
    return this.guarded(() =>
      this.voice.farCall(
        seat.sessionId,
        seat.participantId,
        fieldsOf(body).token,
      ),
    );
  }

  @SubscribeMessage('voice:join')
  async join(client: Socket, body: unknown): Promise<Reply> {
    if (!this.voice.enabled && !this.voice.farEnabled) {
      return { ok: false, code: 'VOICE_OFF' };
    }
    const data = client.data as VoiceSocketData;
    const seat = seatOf(client, body);
    if (!seat) return { ok: false, code: 'VOICE_NOT_SEATED' };
    const { sessionId, participantId } = seat;
    if (data.voiceJoining) return { ok: false, code: 'VOICE_TOO_MANY' };
    data.voiceJoining = true;
    try {
      // One call for one phone, whatever rooms its socket has been in.
      if (data.voice && data.voice !== sessionId) this.leave(client);
      return await this.guarded(async () => {
        const answer = await this.voice.join(
          sessionId,
          {
            connectionId: client.id,
            participantId,
            tell: (notice) => client.emit('voice:notice', notice),
          },
          () => client.connected,
          fieldsOf(body).take === true,
        );
        if (answer.ok) {
          if (!('voice' in data)) {
            client.once('disconnect', () => this.leave(client));
          }
          data.voice = sessionId;
        }
        return answer;
      });
    } finally {
      data.voiceJoining = false;
    }
  }

  @SubscribeMessage('voice:publish')
  publish(client: Socket, body: unknown): Promise<Reply<{ sdp: string }>> {
    const { sdp, mids } = fieldsOf(body);
    return this.guarded(() =>
      this.voice.publish(roomOf(client), client.id, { sdp, mids }),
    );
  }

  @SubscribeMessage('voice:hear')
  hear(client: Socket): ReturnType<RoomVoiceService['hear']> | Promise<Reply> {
    return this.guarded(() => this.voice.hear(roomOf(client), client.id));
  }

  @SubscribeMessage('voice:answer')
  answer(client: Socket, body: unknown): Promise<Reply> {
    const { sdp } = fieldsOf(body);
    return this.guarded(() =>
      this.voice.answer(roomOf(client), client.id, sdp),
    );
  }

  @SubscribeMessage('voice:leave')
  leave(client: Socket): void {
    const data = client.data as VoiceSocketData;
    if (!data.voice) return;
    this.voice.leave(data.voice, client.id);
    data.voice = undefined;
  }

  private async guarded<T>(run: () => Promise<Reply<T>>): Promise<Reply<T>> {
    try {
      return await run();
    } catch (error) {
      this.failed(error);
      return { ok: false, code: 'VOICE_FAILED' };
    }
  }

  /** The carrier's own errors are short codes; anything else gives its name. */
  private failed(error: unknown): void {
    const { name, message } =
      error instanceof Error ? error : { name: 'unknown', message: '' };
    this.logger.warn({
      event: 'room_voice_failed',
      error: /^VOICE_CARRIER_\w+$/.test(message) ? message : name,
    });
  }
}

const roomOf = (client: Socket): string =>
  (client.data as VoiceSocketData).voice ?? '';

/** The room a phone names, if this socket is a player of it. */
const seatOf = (client: Socket, body: unknown) => {
  const { sessionId } = fieldsOf(body);
  if (typeof sessionId !== 'string') return undefined;
  const participantId = (
    client.data as VoiceSocketData
  ).subscribedParticipants?.get(sessionId);
  return participantId ? { sessionId, participantId } : undefined;
};

const fieldsOf = (body: unknown): Record<string, unknown> =>
  (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

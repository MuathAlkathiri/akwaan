import { ConfigService } from '@nestjs/config';
import {
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { corsOriginDelegate } from '../../common/config/cors-origins';
import {
  VOICE_TEST_PHONES,
  VOICE_TEST_ROOMS,
  VoiceTestJoin,
  VoiceTestRooms,
} from './voice-test.rooms';

/** Every seat there is, and a few phones still on the first screen. */
const CONNECTIONS = VOICE_TEST_ROOMS * VOICE_TEST_PHONES + 20;

/**
 * The greetings of the throwaway page `/voice-test`, where we learn how real
 * phones treat an open call. Closed unless `VOICE_TEST_ENABLED` is exactly
 * `true`. Anybody with the link may enter: there is no account, nothing is
 * stored or logged, and no sound passes through here. Remove this folder, and
 * the page's, when voice goes into the game.
 *
 *   join {room?, phone}        → acknowledged, see `VoiceTestJoin`
 *   signal {to, kind, value}   → to that phone: signal {from, kind, value}
 *   the others in the room     ← joined seat | left id
 */
@WebSocketGateway({
  namespace: '/voice-test',
  cors: { origin: corsOriginDelegate(), credentials: true },
})
export class VoiceTestGateway implements OnGatewayInit, OnGatewayDisconnect {
  @WebSocketServer()
  private namespace!: Namespace;

  private readonly rooms = new VoiceTestRooms();

  constructor(private readonly config: ConfigService) {}

  afterInit(namespace: Namespace): void {
    namespace.use((_socket, next) => {
      if (this.config.get<string>('VOICE_TEST_ENABLED') !== 'true') {
        next(new Error('VOICE_TEST_OFF'));
      } else if (namespace.sockets.size >= CONNECTIONS) {
        next(new Error('VOICE_TEST_FULL'));
      } else next();
    });
  }

  @SubscribeMessage('join')
  join(client: Socket, body: unknown): VoiceTestJoin {
    const joined = this.rooms.join(client.id, body);
    if (!joined.ok) return joined;
    const { replaced, ...answer } = joined;
    for (const { id } of joined.others) {
      if (replaced) this.namespace.to(id).emit('left', replaced);
      this.namespace.to(id).emit('joined', joined.you);
    }
    if (replaced) this.namespace.sockets.get(replaced)?.disconnect();
    return answer;
  }

  @SubscribeMessage('signal')
  signal(client: Socket, body: unknown): void {
    const passed = this.rooms.relay(client.id, body);
    if (!passed) return;
    const { to, kind, value } = passed;
    this.namespace.to(to).emit('signal', { from: client.id, kind, value });
  }

  handleDisconnect(client: Socket): void {
    for (const id of this.rooms.leave(client.id)) {
      this.namespace.to(id).emit('left', client.id);
    }
  }
}

import { Logger } from '@nestjs/common';
import {
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { corsOriginDelegate } from '../../../common/config/cors-origins';
import { EraserDrawingService } from '../application/eraser-drawing.service';

/**
 * A phone sends 25 messages a second. What it could not send while it was
 * offline comes in a short burst after it, so there is room for one.
 */
const MAX_MESSAGES_PER_SECOND = 40;
const BURST = 80;

interface DrawingSocketData {
  /** Set by the session gateway when this socket subscribed to a session. */
  subscribedParticipants?: Map<string, string>;
  drawing?: { sessionId: string; room: string };
  drawingAllowance?: { left: number; at: number };
}

/**
 * «رسمسح»: the drawing itself, on the session's own socket.
 *
 * Kept apart from commands: a drawing changes 25 times a second and is not
 * saved one by one. Who may send what is decided by the service from the saved
 * challenge; this only knows which player each socket is.
 *
 *   draw:join {sessionId, room?, after?} → draw:replay {room, after, ops, state}
 *   draw:op    op            → draw:ack number | draw:refused; others: draw:op number, op
 *              an erasing or a «صدّ!»: everybody gets draw:op, or nobody
 *   draw:lift  swipe         → draw:state state
 *   draw:at    block | null  → others: draw:at block | null, never kept
 */
@WebSocketGateway({
  namespace: '/live-game-sessions',
  cors: { origin: corsOriginDelegate(), credentials: true },
})
export class EraserDrawingGateway implements OnGatewayInit {
  @WebSocketServer()
  private namespace!: Namespace;
  private readonly logger = new Logger(EraserDrawingGateway.name);

  constructor(private readonly drawings: EraserDrawingService) {}

  afterInit(): void {
    this.drawings.audience = {
      op: (sessionId, number, op, except) => {
        const watching = this.namespace.to(watchers(sessionId));
        (except ? watching.except(except) : watching).emit(
          'draw:op',
          number,
          op,
        );
      },
      state: (sessionId, state) =>
        this.namespace.to(watchers(sessionId)).emit('draw:state', state),
    };
  }

  @SubscribeMessage('draw:join')
  async join(client: Socket, body: unknown): Promise<void> {
    const { sessionId, room, after } = (
      body && typeof body === 'object' ? body : {}
    ) as Record<string, unknown>;
    if (!this.withinRate(client)) return;
    const data = client.data as DrawingSocketData;
    if (
      typeof sessionId !== 'string' ||
      !data.subscribedParticipants?.has(sessionId)
    ) {
      client.emit('draw:refused');
      return;
    }
    await this.answer(client, async () => {
      const replay = await this.drawings.join(sessionId, { room, after });
      if (!replay) {
        client.emit('draw:refused');
        return;
      }
      data.drawing = { sessionId, room: replay.room };
      // In one turn of the loop, so the first live operation follows the replay.
      void client.join(watchers(sessionId));
      client.emit('draw:replay', replay);
    });
  }

  /** Always answered: a sender left waiting would keep ink nobody else has. */
  @SubscribeMessage('draw:op')
  async op(client: Socket, op: unknown): Promise<void> {
    const who = this.playerOf(client);
    if (!who || !this.withinRate(client)) {
      client.emit('draw:refused');
      return;
    }
    await this.answer(client, async () => {
      const number = await this.drawings.send(who.sessionId, {
        participantId: who.participantId,
        room: who.room,
        op,
        from: client.id,
      });
      // An erasing or a «صدّ!» comes back to its sender as everybody sees it,
      // and one that did nothing left nothing to take back.
      if (Array.isArray(op) && (op[0] === 'e' || op[0] === 'b')) return;
      if (number === null) client.emit('draw:refused');
      else client.emit('draw:ack', number);
    });
  }

  @SubscribeMessage('draw:lift')
  async lift(client: Socket, swipe: unknown): Promise<void> {
    const who = this.playerOf(client);
    if (!who || !this.withinRate(client)) return;
    await this.answer(client, () =>
      this.drawings.lift(who.sessionId, {
        participantId: who.participantId,
        swipe,
      }),
    );
  }

  /** Where the rival's eraser is: seen, never kept, dropped when late. */
  @SubscribeMessage('draw:at')
  async at(client: Socket, at: unknown): Promise<void> {
    const who = this.playerOf(client);
    if (!who || !this.withinRate(client)) return;
    if (at !== null && !(Number.isInteger(at) && Number(at) >= 0)) return;
    await this.answer(client, async () => {
      if (await this.drawings.erasing(who.sessionId, who.participantId))
        client.volatile.to(watchers(who.sessionId)).emit('draw:at', at);
    });
  }

  private playerOf(
    client: Socket,
  ): { sessionId: string; room: string; participantId: string } | null {
    const { drawing, subscribedParticipants } =
      client.data as DrawingSocketData;
    const participantId =
      drawing && subscribedParticipants?.get(drawing.sessionId);
    return participantId ? { ...drawing, participantId } : null;
  }

  private async answer(
    client: Socket,
    action: () => Promise<void>,
  ): Promise<void> {
    try {
      await action();
    } catch (error) {
      client.emit('draw:refused');
      this.logger.warn(
        `drawing message failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private withinRate(client: Socket): boolean {
    const data = client.data as DrawingSocketData;
    const now = Date.now();
    const last = data.drawingAllowance ?? { left: BURST, at: now };
    const left = Math.min(
      BURST,
      last.left + ((now - last.at) / 1000) * MAX_MESSAGES_PER_SECOND,
    );
    data.drawingAllowance = { left: Math.max(0, left - 1), at: now };
    return left >= 1;
  }
}

const watchers = (sessionId: string): string => `draw:${sessionId}`;

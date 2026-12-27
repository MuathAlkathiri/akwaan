import { timingSafeEqual } from 'crypto';
import { monitorEventLoopDelay } from 'perf_hooks';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { corsOriginDelegate } from '../../common/config/cors-origins';
import { DrawingCanvas, DrawingOp, validOp } from './drawing-canvas';
import { drawingSpikeKey } from './drawing-spike.switch';

/** SPIKE — throwaway, not for `main`. Limits of the approved design, §8. */
const MAX_OPS = 4_000;
const MAX_ROOMS = 4;
const MAX_SOCKETS_PER_ROOM = 14;
const MAX_MESSAGES_PER_SECOND = 40;
const ROOM_LIFE_MS = 5 * 60_000;

interface Room {
  log: DrawingOp[];
  canvas: DrawingCanvas;
  members: Set<string>;
  applyMs: number;
  timer: NodeJS.Timeout;
}
interface SpikeData {
  room: string;
  role: string;
  second: number;
  messages: number;
}

/**
 * Orders drawing operations in memory and sends them on. No database, no
 * session, no player: a room is a name, and it is gone after five minutes.
 */
@WebSocketGateway({
  namespace: '/drawing-spike',
  cors: { origin: corsOriginDelegate(), credentials: true },
})
export class DrawingSpikeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private namespace!: Namespace;
  private readonly rooms = new Map<string, Room>();
  private readonly loop = monitorEventLoopDelay({ resolution: 5 });

  afterInit(namespace: Namespace): void {
    this.loop.enable();
    const expected = Buffer.from(drawingSpikeKey() ?? '');
    namespace.use((socket, next) => {
      const { key, room, role } = socket.handshake.auth ?? {};
      const given = Buffer.from(String(key ?? ''));
      const known =
        expected.length > 0 &&
        given.length === expected.length &&
        timingSafeEqual(given, expected);
      if (!known || !/^[a-z0-9-]{1,40}$/.test(String(room)))
        return next(new Error('Unauthorized'));
      const existing = this.rooms.get(String(room));
      if (
        existing
          ? existing.members.size >= MAX_SOCKETS_PER_ROOM
          : this.rooms.size >= MAX_ROOMS
      )
        return next(new Error('Full'));
      Object.assign(socket.data, {
        room: String(room),
        role: String(role),
        second: 0,
        messages: 0,
      } satisfies SpikeData);
      next();
    });
  }

  handleConnection(client: Socket): void {
    const { room: name } = client.data as SpikeData;
    let room = this.rooms.get(name);
    if (!room) {
      const timer = setTimeout(() => {
        this.rooms.delete(name);
        this.namespace.in(name).disconnectSockets(true);
      }, ROOM_LIFE_MS);
      timer.unref();
      room = {
        log: [],
        canvas: new DrawingCanvas(),
        members: new Set(),
        applyMs: 0,
        timer,
      };
      this.rooms.set(name, room);
    }
    room.members.add(client.id);
    // Joined and told what it missed in one turn of the loop: nothing can be
    // numbered in between, so the first live operation follows the replay.
    void client.join(name);
    const after = Number(client.handshake.auth?.after ?? 0) || 0;
    client.emit('replay', after, room.log.slice(after));
  }

  handleDisconnect(client: Socket): void {
    this.rooms.get((client.data as SpikeData).room)?.members.delete(client.id);
  }

  /** The sender gets its number back; everybody else gets the operation. */
  @SubscribeMessage('op')
  op(client: Socket, op: unknown): void {
    const { room: name, role } = client.data as SpikeData;
    const room = this.rooms.get(name);
    if (!room) return;
    // Always answered: a sender left waiting would keep ink nobody else has.
    if (
      !this.withinRate(client) ||
      !validOp(role, op) ||
      room.log.length >= MAX_OPS
    ) {
      client.emit('refused', room.log.length);
      return;
    }
    const started = performance.now();
    room.canvas.apply(op);
    room.applyMs += performance.now() - started;
    const number = room.log.push(op);
    client.emit('ack', number);
    client.to(name).emit('op', number, op);
  }

  /** Where the rival's eraser is. Seen, never kept, dropped when late. */
  @SubscribeMessage('at')
  at(client: Socket, at: unknown): void {
    const { room, role } = client.data as SpikeData;
    if (role !== 'eraser' || !this.withinRate(client)) return;
    if (!Number.isInteger(at)) return;
    client.volatile.to(room).emit('at', at);
  }

  /** Asked by the measuring script only. */
  @SubscribeMessage('stats')
  stats(client: Socket): Record<string, unknown> {
    const { room: name } = client.data as SpikeData;
    const room = this.rooms.get(name);
    const loop = {
      p50: this.loop.percentile(50) / 1e6,
      p95: this.loop.percentile(95) / 1e6,
      p99: this.loop.percentile(99) / 1e6,
      max: this.loop.max / 1e6,
    };
    this.loop.reset();
    return {
      cpu: process.cpuUsage(),
      memory: process.memoryUsage(),
      uptime: process.uptime(),
      loop,
      applyMs: room?.applyMs,
      ops: room?.log.length,
      rooms: this.rooms.size,
      grid: room && Buffer.from(room.canvas.grid.buffer).toString('base64'),
    };
  }

  private withinRate(client: Socket): boolean {
    const data = client.data as SpikeData;
    const second = Math.floor(Date.now() / 1_000);
    if (data.second !== second) Object.assign(data, { second, messages: 0 });
    data.messages += 1;
    return data.messages <= MAX_MESSAGES_PER_SECOND;
  }
}

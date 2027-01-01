import { randomUUID } from 'crypto';
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { DrawingOp } from '../domain/eraser-canvas';
import {
  eraserElapsedMs,
  ERASER_MODE_KEY,
  EraserTurn,
  eraserTurn,
} from '../domain/eraser-gameplay.plugin';
import { readyTimeline } from '../domain/eraser-ready-drawings';
import {
  EraserRoom,
  EraserRoomSnapshot,
  EraserRoomState,
} from '../domain/eraser-room';
import { GameplayRuntimeState } from '../domain/gameplay-runtime';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  GameplayObserverRegistry,
  GameplayTerminalObserver,
} from './gameplay-observer.registry';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';

export const ERASER_DRAWING_STORE = Symbol('ERASER_DRAWING_STORE');
export interface EraserDrawingStore {
  load(id: string): Promise<EraserRoomSnapshot | null>;
  /** The snapshot as JSON, so what is saved is one moment of it. */
  save(id: string, snapshot: string): Promise<void>;
}

/** Everybody watching one session's drawing. */
export interface EraserDrawingAudience {
  op(sessionId: string, number: number, op: DrawingOp, except?: string): void;
  state(sessionId: string, state: EraserRoomState): void;
}

export interface EraserReplay {
  /** This drawing on this server. Another name means: start from nothing. */
  room: string;
  after: number;
  ops: DrawingOp[];
  state: EraserRoomState;
}

interface OpenRoom {
  id: string;
  name: string;
  room: EraserRoom;
  dirty: boolean;
  timer: NodeJS.Timeout | null;
  saving: Promise<void>;
}

interface Table {
  revision: number;
  turn: EraserTurn | null;
  roomId: string | null;
  opening: Promise<OpenRoom> | null;
  open: OpenRoom | null;
  hand: NodeJS.Timeout | null;
  usedAt: number;
}

const SAVE_EVERY_MS = 2_000;
/** How often the character's hand moves. */
const HAND_EVERY_MS = 100;
const FORGET_AFTER_MS = 30 * 60_000;

const isOver = (status: GameplayRuntimeState['status']): boolean =>
  ['completed', 'cancelled'].includes(status);

/**
 * The drawings being made right now, in memory.
 *
 * A drawing changes 25 times a second, so it is not a saved command. This keeps
 * each round's `EraserRoom`, answers every message from it, and writes it to
 * the database every two seconds, at every erasing and «صدّ!», and when the
 * round ends. A server that restarts reads it back and goes on.
 *
 * Who may draw, erase or «صدّ!», and until when, comes from the challenge's own
 * saved state, never from a message.
 */
@Injectable()
export class EraserDrawingService
  implements GameplayTerminalObserver, OnModuleInit, OnModuleDestroy
{
  readonly name = 'eraser-drawing';
  audience: EraserDrawingAudience | null = null;
  private readonly logger = new Logger(EraserDrawingService.name);
  private readonly tables = new Map<string, Table>();

  constructor(
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(LIVE_SESSION_CLOCK)
    private readonly clock: LiveSessionClock,
    @Inject(ERASER_DRAWING_STORE)
    private readonly store: EraserDrawingStore,
    private readonly observers: GameplayObserverRegistry,
  ) {}

  onModuleInit(): void {
    this.observers.registerTerminalObserver(this);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [...this.tables.values()].map(({ open }) => open && this.save(open)),
    );
    this.stop();
  }

  /** Forgets everything in memory and holds no timer. */
  stop(): void {
    for (const sessionId of [...this.tables.keys()]) this.forget(sessionId);
  }

  async onRuntimeMutated(input: {
    sessionId: string;
    runtimeId: string;
    runtimeState: GameplayRuntimeState;
  }): Promise<void> {
    if (input.runtimeState.modeKey !== ERASER_MODE_KEY) {
      // Another challenge took this session's place.
      this.forget(input.sessionId);
      return;
    }
    this.follow(input.sessionId, input.runtimeState);
  }

  /** The drawing as it stands, or only what this phone has missed. */
  async join(
    sessionId: string,
    known: { room?: unknown; after?: unknown },
  ): Promise<EraserReplay | undefined> {
    const open = await this.openRoom(sessionId, true);
    if (!open) return undefined;
    const { log } = open.room;
    const after =
      known.room === open.name &&
      Number.isInteger(known.after) &&
      Number(known.after) >= 0 &&
      Number(known.after) <= log.length
        ? Number(known.after)
        : 0;
    return {
      room: open.name,
      after,
      ops: log.slice(after),
      state: open.room.state(),
    };
  }

  /** The operation's number, or null when this player may not do that now. */
  async send(
    sessionId: string,
    message: {
      participantId: string;
      room: unknown;
      op: unknown;
      from: string;
    },
  ): Promise<number | null> {
    const live = await this.live(sessionId);
    if (!live || live.open.name !== message.room) return null;
    const { open, turn, at } = live;
    const { op, participantId: by } = message;
    const kind: unknown = Array.isArray(op) ? op[0] : null;
    if (kind === 'e' || kind === 'b') {
      if (by !== (kind === 'e' ? turn.eraserId : turn.guardId)) return null;
      const [, swipe, blocks] = op as unknown[];
      const done =
        kind === 'e' ? open.room.erase(swipe, blocks, at) : open.room.guard(at);
      if (!done) return null;
      this.audience?.op(sessionId, done.number, done.op);
      this.audience?.state(sessionId, open.room.state());
      // Points may hang on these, so they do not wait their two seconds.
      open.dirty = true;
      void this.save(open);
      return done.number;
    }
    if (by !== turn.drawerId) return null;
    const number = open.room.draw(op);
    if (number === null) return null;
    this.audience?.op(sessionId, number, op as DrawingOp, message.from);
    this.saveSoon(open);
    return number;
  }

  async lift(
    sessionId: string,
    message: { participantId: string; swipe: unknown },
  ): Promise<void> {
    const live = await this.live(sessionId);
    if (!live || message.participantId !== live.turn.eraserId) return;
    if (!live.open.room.lift(message.swipe, live.at)) return;
    this.audience?.state(sessionId, live.open.room.state());
    this.saveSoon(live.open);
  }

  /** Whether this player holds the rival's eraser at this moment. */
  async erasing(sessionId: string, participantId: string): Promise<boolean> {
    return (await this.live(sessionId))?.turn.eraserId === participantId;
  }

  /** The room, only while its clock is running. */
  private async live(
    sessionId: string,
  ): Promise<{ open: OpenRoom; turn: EraserTurn; at: number } | null> {
    const table = this.tables.get(sessionId);
    // Already open: answered without giving way, so order is order of arrival.
    const open = table?.open ?? (await this.openRoom(sessionId));
    const turn = this.tables.get(sessionId)?.turn;
    if (!open || !turn || turn.phase !== 'drawing' || turn.suspended)
      return null;
    const now = this.clock.now();
    if (now.getTime() >= Date.parse(turn.endsAt!)) return null;
    return { open, turn, at: eraserElapsedMs({ endsAt: turn.endsAt }, now) };
  }

  /** What the saved challenge says now; an older word than ours is ignored. */
  private follow(sessionId: string, state: GameplayRuntimeState): Table {
    let table = this.tables.get(sessionId);
    if (!table) {
      this.forgetIdle();
      table = {
        revision: -1,
        turn: null,
        roomId: null,
        opening: null,
        open: null,
        hand: null,
        usedAt: 0,
      };
      this.tables.set(sessionId, table);
    }
    table.usedAt = this.clock.now().getTime();
    const turn = eraserTurn(state.runtimeState);
    const roomId = `${state.id}:${turn.roundIndex}:${turn.attempt}`;
    const sameRuntime = table.roomId?.startsWith(`${state.id}:`);
    if (sameRuntime && state.revision < table.revision) return table;
    table.revision = state.revision;
    table.turn = {
      ...turn,
      suspended: Boolean(state.suspendedAt) || state.status === 'round-paused',
    };
    if (table.roomId !== roomId) {
      if (table.open) void this.save(table.open);
      Object.assign(table, { roomId, open: null, opening: null });
    }
    if (table.turn.phase !== 'drawing' && table.open)
      void this.save(table.open);
    if (table.turn.phase === 'completed' || isOver(state.status)) {
      this.forget(sessionId);
      return table;
    }
    this.moveHand(sessionId, table);
    return table;
  }

  private async openRoom(
    sessionId: string,
    fresh = false,
  ): Promise<OpenRoom | null> {
    let table = this.tables.get(sessionId);
    // A phone may ask before this server has heard of the step it is showing.
    if (!table || (fresh && !table.open)) {
      const runtime = (
        await this.runtimes.findBySessionId(sessionId)
      )?.serialize();
      if (!runtime || runtime.modeKey !== ERASER_MODE_KEY) return null;
      table = this.follow(sessionId, runtime);
    }
    if (!['drawing', 'revealed'].includes(String(table.turn?.phase)))
      return null;
    if (table.open) return table.open;
    const id = table.roomId!;
    table.opening ??= this.store.load(id).then((saved) => ({
      id,
      name: `${id}:${randomUUID().slice(0, 8)}`,
      room: saved ? EraserRoom.restore(saved) : new EraserRoom(),
      dirty: false,
      timer: null,
      saving: Promise.resolve(),
    }));
    const { opening } = table;
    try {
      const open = await opening;
      if (table.roomId === id) table.open ??= open;
      return table.roomId === id ? table.open : null;
    } catch (error) {
      // Not remembered: the next message reads it again.
      if (table.opening === opening) table.opening = null;
      throw error;
    }
  }

  /**
   * The character draws for a team of one, on the round's own clock. Its hand
   * is different in every round: the round's saved name is the seed.
   */
  private moveHand(sessionId: string, table: Table): void {
    if (table.hand) clearInterval(table.hand);
    table.hand = null;
    const { turn } = table;
    if (!turn?.ready || turn.phase !== 'drawing' || turn.suspended) return;
    const timeline = readyTimeline(turn.ready, table.roomId!);
    let busy = false;
    const move = async () => {
      if (busy) return;
      busy = true;
      try {
        const live = await this.live(sessionId);
        if (!live) return;
        const { log } = live.open.room;
        let drawn = log.filter(([kind]) => kind !== 'e' && kind !== 'b').length;
        for (; timeline[drawn]?.at <= live.at; drawn += 1) {
          const { op } = timeline[drawn];
          const number = live.open.room.draw(op);
          if (number === null) return;
          this.audience?.op(sessionId, number, op);
          this.saveSoon(live.open);
        }
        if (!timeline[drawn] && table.hand) {
          clearInterval(table.hand);
          table.hand = null;
        }
      } catch (error) {
        this.warn('character could not draw', error);
      } finally {
        busy = false;
      }
    };
    table.hand = setInterval(() => void move(), HAND_EVERY_MS);
    table.hand.unref?.();
  }

  private saveSoon(open: OpenRoom): void {
    open.dirty = true;
    if (open.timer) return;
    open.timer = setTimeout(() => {
      open.timer = null;
      void this.save(open);
    }, SAVE_EVERY_MS);
    open.timer.unref?.();
  }

  /** One save at a time for a drawing, so an older one never lands last. */
  private save(open: OpenRoom): Promise<void> {
    open.saving = open.saving.then(async () => {
      if (!open.dirty) return;
      open.dirty = false;
      try {
        await this.store.save(open.id, JSON.stringify(open.room.snapshot()));
      } catch (error) {
        this.warn('drawing not saved, trying again', error);
        this.saveSoon(open);
      }
    });
    return open.saving;
  }

  private forget(sessionId: string): void {
    const table = this.tables.get(sessionId);
    if (!table) return;
    if (table.hand) clearInterval(table.hand);
    if (table.open?.timer) clearTimeout(table.open.timer);
    if (table.open) table.open.timer = null;
    this.tables.delete(sessionId);
  }

  /** Matches nobody came back to. Their drawings are saved. */
  private forgetIdle(): void {
    const now = this.clock.now().getTime();
    for (const [sessionId, table] of this.tables)
      if (now - table.usedAt > FORGET_AFTER_MS) this.forget(sessionId);
  }

  private warn(message: string, error: unknown): void {
    this.logger.warn(
      `${message}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

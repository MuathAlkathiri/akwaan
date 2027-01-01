import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { riyadhDay } from '../../trial-counter/trial-counter.domain';
import {
  BombRegion,
  movedPlace,
  RegionPlace,
  RegionRow,
  regionTable,
  regionWinner,
} from '../domain/bomb-region';
import { BOMB_COUNTS, BombCount } from '../domain/bomb-rules';
import {
  Bomb,
  BombDay,
  BombState,
  Thrower,
  throwerOf,
} from '../persistence/bomb.schemas';
import { BombClock } from './bomb-clock';

const FLUSH_MS = 5_000;
const BOARD_FRESH_MS = 3_000;
/** After a turn ended: soon enough for its player, whose page waits longer. */
const BOARD_CHANGED_MS = 500;

/** What everybody sees, all of it real. */
export interface BombBoard {
  blewUpToday: number;
  longestToday: number;
  last: { name: string | null; thrower: Thrower } | null;
  regions: RegionRow[];
  yesterdayWinner: BombRegion | null;
}

const DAY_MS = 24 * 60 * 60_000;

/**
 * The day's numbers. What people did is added up in memory and written every
 * few seconds, as one write however many played; how each turn ended, which
 * everybody sees, is written as it happens.
 */
@Injectable()
export class BombTally implements OnModuleDestroy {
  private readonly logger = new Logger(BombTally.name);
  private readonly pending = new Map<string, Map<BombCount, number>>();
  private timer?: NodeJS.Timeout;
  private seen?: {
    day: string;
    at: number;
    /** A turn ended since it was read. */
    changed?: boolean;
    board: Promise<BombBoard>;
  };

  constructor(
    @InjectModel(BombDay.name) private readonly days: Model<BombDay>,
    @InjectModel(BombState.name) private readonly state: Model<BombState>,
    private readonly clock: BombClock,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await this.flush();
  }

  count(event: BombCount): void {
    const day = riyadhDay(this.clock.now());
    const counts = this.pending.get(day) ?? new Map<BombCount, number>();
    counts.set(event, (counts.get(event) ?? 0) + 1);
    this.pending.set(day, counts);
    this.timer ??= setTimeout(() => void this.flush(), FLUSH_MS).unref();
  }

  async flush(): Promise<void> {
    clearTimeout(this.timer);
    this.timer = undefined;
    const batch = [...this.pending];
    this.pending.clear();
    for (const [day, counts] of batch) {
      const $inc = Object.fromEntries(
        [...counts].map(([event, count]) => [`counts.${event}`, count]),
      );
      await this.days
        .updateOne({ _id: day }, { $inc }, { upsert: true })
        .catch((error: unknown) =>
          this.logger.warn(`Bomb counts lost: ${String(error)}`),
        );
    }
  }

  /** One turn's end in the day's numbers, and what it did to its region. */
  async ended(
    day: string,
    turn: {
      survived: boolean;
      count: number;
      /** The day says how many people it went off on, not how often. */
      firstToday: boolean;
      region?: BombRegion;
    },
  ): Promise<RegionPlace | null> {
    const { survived, count, firstToday, region } = turn;
    const $inc = {
      ...(!survived && firstToday ? { exploded: 1 } : {}),
      ...(region
        ? { [`regions.${region}.${survived ? 'right' : 'blew'}`]: 1 }
        : {}),
    };
    const after = await this.days
      .findOneAndUpdate(
        { _id: day },
        {
          ...(survived ? { $max: { longest: count } } : {}),
          ...(Object.keys($inc).length ? { $inc } : {}),
        },
        { upsert: true, new: true, projection: { regions: 1 } },
      )
      .lean();
    if (this.seen) this.seen.changed = true;
    return region ? movedPlace(after.regions ?? {}, region, survived) : null;
  }

  /** The last one it blew up on. */
  async last(at: Date, bomb: Bomb): Promise<void> {
    await this.state.replaceOne(
      { _id: 'last' },
      {
        turnId: bomb.turnId,
        at,
        ...(bomb.from ? { byTurnId: bomb.from.turnId } : {}),
        thrower: throwerOf(bomb),
      },
      { upsert: true },
    );
  }

  /**
   * A name given, or with nothing taken away. Says whether the board is still
   * about that turn: with many bombs, another may have gone off since.
   */
  async rename(turnId: string, name?: string): Promise<boolean> {
    const rows = await Promise.all([
      this.state.updateOne(
        { _id: 'last', turnId },
        name ? { $set: { name } } : { $unset: { name: 1 } },
      ),
      this.state.updateOne(
        { _id: 'last', byTurnId: turnId },
        { $set: { 'thrower.name': name ?? null } },
      ),
    ]);
    this.forget();
    return rows.some(({ matchedCount }) => matchedCount > 0);
  }

  board(): Promise<BombBoard> {
    const day = riyadhDay(this.clock.now());
    if (
      !this.seen ||
      this.seen.day !== day ||
      Date.now() - this.seen.at >
        (this.seen.changed ? BOARD_CHANGED_MS : BOARD_FRESH_MS)
    ) {
      const board = this.readBoard(day);
      const seen = { day, at: Date.now(), board };
      this.seen = seen;
      board.catch(() => {
        if (this.seen === seen) this.seen = undefined;
      });
    }
    return this.seen.board;
  }

  forget(): void {
    this.seen = undefined;
  }

  async report() {
    await this.flush();
    const days = await this.days.find().sort({ _id: -1 }).limit(30).lean();
    return days.map(({ _id, exploded = 0, longest = 0, counts = {} }) => ({
      day: _id,
      exploded,
      longest,
      counts: Object.fromEntries(
        BOMB_COUNTS.map((event) => [event, counts[event] ?? 0]),
      ) as Record<BombCount, number>,
    }));
  }

  private async readBoard(day: string): Promise<BombBoard> {
    const before = riyadhDay(new Date(this.clock.now().getTime() - DAY_MS));
    const [days, last] = await Promise.all([
      this.days.find({ _id: { $in: [day, before] } }).lean(),
      this.state.findById('last').lean(),
    ]);
    const today = days.find(({ _id }) => _id === day);
    const yesterday = days.find(({ _id }) => _id === before);
    return {
      blewUpToday: today?.exploded ?? 0,
      longestToday: today?.longest ?? 0,
      last: last?.thrower
        ? { name: last.name ?? null, thrower: last.thrower }
        : null,
      regions: regionTable(today?.regions ?? {}),
      yesterdayWinner: regionWinner(yesterday?.regions ?? {}),
    };
  }
}

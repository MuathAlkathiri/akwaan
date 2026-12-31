import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { challengePlayedMs } from '../../admin-overview/domain/match-stop';
import {
  CommandRefusalObserver,
  GameplayObserverRegistry,
} from '../../live-game-sessions/application/gameplay-observer.registry';
import { Match } from '../domain/match';
import { MatchStopTraceRepository } from '../persistence/match-stop-trace.repository';
import { MATCH_CLOCK, MatchClock } from './match-clock';

/** One write per room in this long, however fast its commands are refused. */
export const REFUSAL_WRITE_INTERVAL_MS = 2_000;
const MAX_ROOMS_TRACKED = 1_000;

/**
 * Refusals the players never see, so they are not «طلع لهم خطأ»: a command that
 * raced a newer state (every healthy room has them), and the ones a challenge
 * answers in its own screen. The client's lists are `recoverable` and
 * `handledInPlace` in `match-errors.ts`. A forbidden caller is not this room's
 * player at all.
 */
const UNSEEN =
  /STALE|CONCURRENT|^PRESENTATION_SURFACE_INVALID$|^RYO_CHOICE_UNAVAILABLE$|^BOMB_ITEM_MOVED_ON$|^LA_TAHRIQHA_INGREDIENT_|^TRAVEL_CALL_(ALREADY_LOCKED|NOT_MAP_HOLDER|NOT_TRAVELLER|NO_MESSAGES_LEFT|NOTHING_WRITTEN)$|^ERASER_(NOT_DRAWER|NOT_GUESSER|TOO_FAST)$|^(MATCH|SESSION)_FORBIDDEN$/;

/**
 * Keeps what the server log forgets after a week: each pause, and the last
 * refusal a player hit. Best effort by contract — callers never wait for it and
 * never hear about a failure.
 */
@Injectable()
export class MatchStopTraceRecorder
  implements OnModuleInit, CommandRefusalObserver
{
  readonly name = 'match-stop-trace';
  private readonly logger = new Logger(MatchStopTraceRecorder.name);
  private readonly lastWrite = new Map<string, number>();

  constructor(
    private readonly traces: MatchStopTraceRepository,
    private readonly observers: GameplayObserverRegistry,
    @Inject(MATCH_CLOCK) private readonly clock: MatchClock,
  ) {}

  onModuleInit(): void {
    this.observers.registerRefusalObserver(this);
  }

  /** Call once the paused Match is saved. */
  onPaused(match: Match): void {
    const { id, stageHistory, pausedChallenge } = match.serialize();
    if (!pausedChallenge) return;
    const { challengeKey, startedAt, pausedAt } = pausedChallenge;
    this.write(() =>
      this.traces.addPause(id, {
        challenge: challengeKey,
        afterMs: challengePlayedMs(stageHistory, startedAt, pausedAt),
        at: pausedAt,
      }),
    );
  }

  onCommandRefused({
    sessionId,
    code,
  }: {
    sessionId: string;
    code: string;
  }): void {
    // Only ever a code: a message could carry a name or an answer.
    if (!/^[A-Z0-9_]{1,64}$/.test(code) || UNSEEN.test(code)) return;
    const at = this.clock.now();
    const last = this.lastWrite.get(sessionId);
    if (last !== undefined && at.getTime() - last < REFUSAL_WRITE_INTERVAL_MS) {
      return;
    }
    if (this.lastWrite.size >= MAX_ROOMS_TRACKED) this.lastWrite.clear();
    this.lastWrite.set(sessionId, at.getTime());
    this.write(() => this.traces.setRefusal(sessionId, { code, at }));
  }

  private write(work: () => Promise<void>): void {
    void Promise.resolve()
      .then(work)
      .catch((error: unknown) =>
        this.logger.warn({
          event: 'match_stop_trace_failed',
          message: error instanceof Error ? error.message : String(error),
        }),
      );
  }
}

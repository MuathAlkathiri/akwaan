import { randomUUID } from 'crypto';
import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../domain/gameplay-runtime';
import { GameplayCommandPayload } from '../domain/gameplay-mode.plugin';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  TRAVEL_CALL_CLAIM_COMMAND,
  TRAVEL_CALL_MODE_KEY,
  TRAVEL_CALL_READ_COMMAND,
  TRAVEL_CALL_READING_PHASE,
  travelCallDescriptions,
  TravelCallRuntimePlace,
} from '../domain/travel-call-gameplay.plugin';
import {
  GameplayObserverRegistry,
  GameplayTerminalObserver,
  SessionSnapshotEnricher,
} from './gameplay-observer.registry';
import { LiveGameSessionSnapshot } from './live-game-session.snapshot';
import { PlaceGuessService } from './place-guess.service';
import { SubmitGameplayCommand } from './submit-gameplay-command.use-case';

/** Another command committed first; this one still applies. */
const RETRY_CODES = new Set([
  'STALE_REVISION',
  'STALE_RUNTIME_REVISION',
  'CONCURRENT_UPDATE',
]);
/** The challenge is paused; the pins wait for it to go on. */
const PAUSED_CODES = new Set([
  'GAMEPLAY_RUNTIME_SUSPENDED',
  'MODE_COMMAND_UNAVAILABLE',
]);
const ATTEMPTS = 8;
const BACKOFF_MS = 100;
/** Held pins of rooms that never came back are forgotten past this many. */
const MAX_HELD = 200;

interface Reading {
  sessionId: string;
  roundId: string;
  roundIndex: number;
  /** Null when a description could not be read. */
  pinsJson: string | null;
}

/**
 * Has رائد read what the players of a `describe` round wrote.
 *
 * A committed `reading` phase is what starts it. First the round is claimed, in
 * the runtime itself: whoever commits the claim is the only one who may ask the
 * model, so a reload, a second server or a restart never buys a second guess.
 * After a restart nobody answers, and the round's own deadline turns it.
 */
@Injectable()
export class TravelCallReadingService
  implements GameplayTerminalObserver, SessionSnapshotEnricher, OnModuleInit
{
  readonly name = 'travel-call-reading';
  /** رائد is seen thinking this long, however fast he was. */
  leastMs = 2_000;
  private readonly logger = new Logger(TravelCallReadingService.name);
  private readonly inFlight = new Set<string>();
  /** Pins that landed while their challenge was paused, by session. */
  private readonly held = new Map<string, Reading>();

  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly guesses: PlaceGuessService,
    private readonly submitCommand: SubmitGameplayCommand,
    private readonly observers: GameplayObserverRegistry,
  ) {}

  onModuleInit(): void {
    this.observers.registerTerminalObserver(this);
    this.observers.registerSnapshotEnricher(this);
  }

  /** Not awaited: the player's own command must not wait for a model. */
  async onRuntimeMutated(input: {
    sessionId: string;
    runtimeState: GameplayRuntimeState;
  }): Promise<void> {
    this.look(input.sessionId, input.runtimeState);
  }

  /** A read recovers a round whose announcement reached nobody. */
  async enrich(snapshot: LiveGameSessionSnapshot): Promise<void> {
    const runtime = await this.runtimes.findBySessionId(snapshot.sessionId);
    if (runtime) this.look(snapshot.sessionId, runtime.serialize());
  }

  private look(sessionId: string, state: GameplayRuntimeState): void {
    const runtime = state.runtimeState ?? {};
    if (
      state.modeKey !== TRAVEL_CALL_MODE_KEY ||
      runtime.phase !== TRAVEL_CALL_READING_PHASE ||
      state.suspendedAt ||
      state.activeRound?.status !== 'active'
    ) {
      return;
    }
    const waiting = this.held.get(sessionId);
    if (waiting) {
      this.held.delete(sessionId);
      this.inBackground(this.deliver(waiting));
      return;
    }
    if (runtime.readingClaimed === true) return;
    const key = `${state.id}:${Number(runtime.roundIndex)}`;
    if (this.inFlight.has(key)) return;
    this.inFlight.add(key);
    this.inBackground(
      this.read(sessionId, state).finally(() => this.inFlight.delete(key)),
    );
  }

  private async read(
    sessionId: string,
    state: GameplayRuntimeState,
  ): Promise<void> {
    const runtime = state.runtimeState ?? {};
    const roundIndex = Number(runtime.roundIndex);
    const roundId = state.activeRound!.id;
    const claimed = await this.send(
      sessionId,
      roundId,
      TRAVEL_CALL_CLAIM_COMMAND,
      { roundIndex },
    );
    if (claimed !== 'done') return;
    const [pinsJson] = await Promise.all([
      this.pinsFor(runtime, roundIndex),
      new Promise((resolve) => setTimeout(resolve, this.leastMs)),
    ]);
    await this.deliver({ sessionId, roundId, roundIndex, pinsJson });
  }

  /** Each description on its own, and the same words once. */
  private async pinsFor(
    runtime: GameplayRuntimeState['runtimeState'],
    roundIndex: number,
  ): Promise<string | null> {
    const places = JSON.parse(
      String(runtime.placesJson),
    ) as TravelCallRuntimePlace[];
    const { mapKey: region, answer } = places[roundIndex];
    const asked = new Map<string, ReturnType<PlaceGuessService['guess']>>();
    const guess = (description: string) => {
      const same = description.toLowerCase().replace(/\s+/gu, ' ').trim();
      const guessed =
        asked.get(same) ??
        this.guesses.guess({ description: same, region, answer });
      asked.set(same, guessed);
      return guessed;
    };
    try {
      const pins = await Promise.all(
        Object.entries(travelCallDescriptions(runtime)).map(
          async ([teamId, description]) => [teamId, await guess(description)],
        ),
      );
      return JSON.stringify(Object.fromEntries(pins));
    } catch {
      // Why is already in the guess's own log.
      return null;
    }
  }

  private async deliver(reading: Reading): Promise<void> {
    const { sessionId, roundId, roundIndex, pinsJson } = reading;
    const outcome = await this.send(
      sessionId,
      roundId,
      TRAVEL_CALL_READ_COMMAND,
      { roundIndex, pinsJson },
    );
    if (outcome !== 'paused') return;
    while (this.held.size >= MAX_HELD) {
      this.held.delete(this.held.keys().next().value!);
    }
    this.held.set(sessionId, reading);
  }

  /** Commits one server-owned command, over whatever else is being committed. */
  private async send(
    sessionId: string,
    roundId: string,
    commandType: string,
    payload: GameplayCommandPayload,
  ): Promise<'done' | 'paused' | 'refused'> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        const session = await this.sessions.findById(sessionId);
        const runtime = await this.runtimes.findBySessionId(sessionId);
        if (!session || !runtime) return 'refused';
        await this.submitCommand.execute(
          {
            sessionId,
            roundId,
            actor: { kind: 'user', actorId: session.controllerActorId },
            commandId: randomUUID(),
            expectedSessionRevision: session.revision,
            expectedRuntimeRevision: runtime.revision,
            commandType,
            payload,
          },
          { serverOwned: true },
        );
        return 'done';
      } catch (error) {
        const code =
          error instanceof LiveSessionDomainError ? error.code : undefined;
        if (code && PAUSED_CODES.has(code)) {
          if (await this.isPaused(sessionId)) return 'paused';
        } else if (code && !RETRY_CODES.has(code)) {
          // Turned, resolved or claimed by another server.
          return 'refused';
        }
        if (attempt === ATTEMPTS) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, BACKOFF_MS * attempt),
        );
      }
    }
  }

  private async isPaused(sessionId: string): Promise<boolean> {
    const state = (await this.runtimes.findBySessionId(sessionId))?.serialize();
    return Boolean(
      state && (state.suspendedAt || state.activeRound?.status === 'paused'),
    );
  }

  private inBackground(work: Promise<void>): void {
    work.catch((error: unknown) =>
      this.logger.error({
        event: 'travel_call_reading_failed',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

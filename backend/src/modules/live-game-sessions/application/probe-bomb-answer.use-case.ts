import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  BOMB_MAX_CLIENT_JSON_LENGTH,
  BOMB_MODE_KEY,
  isBombBeat,
  matchBombAnswer,
} from '../domain/bomb-gameplay.plugin';
import {
  isBombHolderSetupComplete,
  isBombStarted,
} from '../domain/bomb-holder-setup';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import { GameplayAuthorization } from './gameplay-authorization';
import {
  GAMEPLAY_TRANSACTION_UNIT_OF_WORK,
  GameplayTransactionUnitOfWork,
} from './gameplay-transaction.unit-of-work';
import { LiveSessionActor } from './live-session-actor';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import {
  assertBombClockExpired,
  SubmitGameplayCommand,
} from './submit-gameplay-command.use-case';

/** The least time between two probes from one player that are both judged. */
export const BOMB_PROBE_MIN_INTERVAL_MS = 150;
/** A reading longer than this is not a name being said. */
export const BOMB_PROBE_MAX_LENGTH = 240;
const THROTTLE_ENTRIES = 2_000;

export interface BombProbeInput {
  sessionId: string;
  roundId: string;
  /** The picture the phone was showing when this was heard. */
  itemIndex: number;
  heard: string;
  commandId?: string;
  clientJson?: string;
  actor: LiveSessionActor;
}

export type BombProbeResult =
  { matched: false } | { matched: true; snapshot: unknown };

/**
 * Is the answer in what the player has said so far?
 *
 * القنبلة is meant to pass the moment the name is said. Until this existed the
 * phone sent nothing until the speech engine declared the sentence finished,
 * which costs most of a second in a quiet room and never happens in a loud one.
 * The phone now sends each reading as it grows, and this judges it with the
 * same matcher a finished answer gets.
 *
 * A probe has two outcomes and only two:
 *
 *  - **It holds the answer.** It becomes the ordinary `submit-answer` command,
 *    against exactly the revisions that were read here, and everything a
 *    correct answer does happens the ordinary way.
 *  - **It does not.** Nothing is written, no revision moves, no event is
 *    recorded and the room sees nothing: a half-said word is not a wrong
 *    answer. The phone learns "not yet" and nothing else — never the answer,
 *    never how close it was.
 *
 * Every refusal — wrong player, picture moved on, clock spent, throttled, a
 * race lost — is also "not yet". The finished answer still arrives by its own
 * path and gets a real verdict.
 */
@Injectable()
export class ProbeBombAnswer {
  private readonly logger = new Logger(ProbeBombAnswer.name);
  private readonly lastProbeAt = new Map<string, number>();

  constructor(
    @Inject(GAMEPLAY_TRANSACTION_UNIT_OF_WORK)
    private readonly unitOfWork: GameplayTransactionUnitOfWork,
    private readonly modes: GameplayModeRegistry,
    private readonly authorization: GameplayAuthorization,
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
    private readonly submit: SubmitGameplayCommand,
  ) {}

  async execute(input: BombProbeInput): Promise<BombProbeResult> {
    const heard = String(input.heard ?? '').trim();
    if (!heard || heard.length > BOMB_PROBE_MAX_LENGTH) {
      return { matched: false };
    }
    const startedAt = this.clock.now().getTime();
    if (this.throttled(input.actor.actorId, startedAt)) {
      return { matched: false };
    }
    if (
      input.actor.kind === 'participant' &&
      input.actor.sessionId !== input.sessionId
    ) {
      return { matched: false };
    }

    // Reads only. Nothing in here saves, so a miss cannot move a revision.
    const judged = await this.unitOfWork.execute(async (context) => {
      const session = await context.findSession(input.sessionId);
      const runtime = await context.findRuntime(input.sessionId);
      if (!session || !runtime) return undefined;
      const runtimeState = runtime.serialize();
      const round = runtimeState.activeRound;
      if (
        runtimeState.modeKey !== BOMB_MODE_KEY ||
        !round ||
        round.id !== input.roundId ||
        round.status !== 'active' ||
        round.modeState.phase !== 'presenting' ||
        Number(round.modeState.itemIndex) !== input.itemIndex ||
        !isBombHolderSetupComplete(runtimeState.runtimeState) ||
        !isBombStarted(runtimeState.runtimeState)
      ) {
        return undefined;
      }
      const definition = this.modes
        .resolve(runtimeState.modeKey, runtimeState.modeVersion)
        .command('submit-answer');
      if (!definition) return undefined;
      const sessionState = session.serialize();
      try {
        this.authorization.assert(
          definition.authorization,
          input.actor,
          sessionState,
          runtimeState,
        );
      } catch {
        return undefined;
      }
      // A spent clock belongs to the expiry path, which gives the room a real
      // verdict; a probe must not race it.
      if (this.clockSpent(sessionState, new Date(startedAt))) return undefined;
      // The shared count before the first picture: nothing is heard until the
      // picture is up. "Not yet", like every other probe refusal, so the mic
      // keeps listening and the phone shows nothing.
      const visibleFrom = runtimeState.runtimeState.visibleFrom;
      if (
        typeof visibleFrom === 'string' &&
        new Date(visibleFrom).getTime() > startedAt
      ) {
        return undefined;
      }
      // Between two questions as well: the next one is not on screen yet.
      if (isBombBeat(runtimeState.runtimeState, new Date(startedAt))) {
        return undefined;
      }
      if (
        matchBombAnswer(runtimeState.runtimeState, round.modeState, [heard]) ===
        undefined
      ) {
        // Kept in case the question closes without its answer.
        this.submit.bombHeard.note(
          input.sessionId,
          round.id,
          input.itemIndex,
          heard,
        );
        return undefined;
      }
      return {
        sessionRevision: session.revision,
        runtimeRevision: runtime.revision,
      };
    });
    if (!judged) return { matched: false };

    const clientJson =
      typeof input.clientJson === 'string' &&
      input.clientJson.length <= BOMB_MAX_CLIENT_JSON_LENGTH
        ? input.clientJson
        : undefined;
    try {
      const snapshot = await this.submit.execute({
        sessionId: input.sessionId,
        roundId: input.roundId,
        commandType: 'submit-answer',
        commandId: input.commandId ?? randomUUID(),
        expectedSessionRevision: judged.sessionRevision,
        expectedRuntimeRevision: judged.runtimeRevision,
        actor: input.actor,
        payload: { answer: heard, ...(clientJson ? { clientJson } : {}) },
      });
      this.logger.log({
        event: 'bomb_probe_matched',
        sessionId: input.sessionId,
        roundId: input.roundId,
        itemIndex: input.itemIndex,
        actorId: input.actor.actorId,
        serverMs: this.clock.now().getTime() - startedAt,
      });
      return { matched: true, snapshot };
    } catch (error) {
      // Something else landed between the read and the write. The reading is
      // still growing on the phone; its next probe is judged against that.
      this.logger.warn({
        event: 'bomb_probe_lost_race',
        sessionId: input.sessionId,
        code:
          error instanceof Error && 'code' in error ? error.code : undefined,
      });
      return { matched: false };
    }
  }

  private clockSpent(
    state: Parameters<typeof assertBombClockExpired>[0],
    now: Date,
  ): boolean {
    try {
      assertBombClockExpired(state, now);
      return true;
    } catch {
      return false;
    }
  }

  private throttled(actorId: string, now: number): boolean {
    const last = this.lastProbeAt.get(actorId);
    if (last !== undefined && now - last < BOMB_PROBE_MIN_INTERVAL_MS) {
      return true;
    }
    if (this.lastProbeAt.size >= THROTTLE_ENTRIES) this.lastProbeAt.clear();
    this.lastProbeAt.set(actorId, now);
    return false;
  }
}

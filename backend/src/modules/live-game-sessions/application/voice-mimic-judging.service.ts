import { randomUUID } from 'crypto';
import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CLOSEST_VOICE_VERDICT_COMMAND } from '../domain/closest-gameplay.plugin';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  GameplayObserverRegistry,
  GameplayTerminalObserver,
} from './gameplay-observer.registry';
import { SavedVoiceClipService } from './saved-voice-clip.service';
import { SubmitGameplayCommand } from './submit-gameplay-command.use-case';
import { VoiceMimicClipPayload } from './voice-mimic-clip.store';
import {
  settleHeadToHead,
  VoiceMimicJudgeResult,
  VoiceMimicJudgeService,
} from './voice-mimic-judge.service';

/** What both takes of an item are judged against. */
export interface VoiceTakeBrief {
  referenceAudioUrl?: string | null;
  clipKind: 'speech' | 'sound-effect';
  promptAr?: string;
  targetTranscript?: string;
}

export interface VoiceTakeToJudge {
  sessionId: string;
  roundId: string;
  itemId: string;
  teamId: string;
  clipId: string;
  take: VoiceMimicClipPayload;
  brief: VoiceTakeBrief;
  durationMs?: number;
}

interface Verdict {
  sessionId: string;
  roundId: string;
  teamId: string;
  clipId: string;
  /** Null when the judge could not score the take, twice. */
  result: VoiceMimicJudgeResult | null;
}

interface FirstTake {
  teamId: string;
  take: VoiceMimicClipPayload;
  result: Promise<VoiceMimicJudgeResult | null>;
  startedAt: number;
}

/** Another command committed first; the same verdict still applies. */
const RETRY_CODES = new Set([
  'STALE_REVISION',
  'STALE_RUNTIME_REVISION',
  'CONCURRENT_UPDATE',
]);
/** The challenge is paused; the verdict waits for it to go on. */
const PAUSED_CODES = new Set([
  'GAMEPLAY_RUNTIME_SUSPENDED',
  'MODE_COMMAND_UNAVAILABLE',
]);
const DELIVERY_ATTEMPTS = 8;
const DELIVERY_BACKOFF_MS = 100;
/** Longer than any item's two turns: after this no second take can come. */
const FIRST_TAKE_TTL_MS = 5 * 60 * 1000;
const MAX_HELD_VERDICTS = 200;
/**
 * How long two known scores wait for the side-by-side listen. It runs beside
 * the second judgement, so it is normally done by then; one that hangs must
 * not cost the room an item that both scores already decide.
 */
export const VOICE_COMPARE_GRACE_MS = 8_000;

/**
 * Judges «تقليد الصوت» takes behind the play.
 *
 * The upload endpoint starts a job here once the take is committed and does
 * not wait for it. A job hears its take (twice if the model fails), lines the
 * second take up with the first, and hands the verdict in as a server-owned
 * command. The mechanic decides when a verdict may be seen and what to do with
 * one that comes late, so nothing here knows about turns or reveals.
 *
 * Jobs live in this process, like the takes themselves. A restart loses them,
 * and the item's own deadline then ends the wait.
 */
@Injectable()
export class VoiceMimicJudgingService
  implements GameplayTerminalObserver, OnModuleInit
{
  readonly name = 'voice-mimic-judging';
  private readonly logger = new Logger(VoiceMimicJudgingService.name);
  private readonly firstTakes = new Map<string, FirstTake>();
  /** Verdicts that landed while their challenge was paused, by clip id. */
  private readonly held = new Map<string, Verdict>();

  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly judge: VoiceMimicJudgeService,
    private readonly submitCommand: SubmitGameplayCommand,
    private readonly observers: GameplayObserverRegistry,
    private readonly savedClips: SavedVoiceClipService,
  ) {}

  onModuleInit(): void {
    this.observers.registerTerminalObserver(this);
  }

  /** Resuming a paused challenge is a runtime mutation: hand in what waited. */
  async onRuntimeMutated(input: { sessionId: string }): Promise<void> {
    for (const [clipId, verdict] of this.held) {
      if (verdict.sessionId !== input.sessionId) continue;
      this.held.delete(clipId);
      // Not awaited: a pause or resume must not wait for a verdict.
      this.inBackground(this.deliver(verdict));
    }
  }

  /** Starts judging one committed take. Returns before any of it happens. */
  start(input: VoiceTakeToJudge): void {
    this.inBackground(this.run(input));
  }

  private async run(input: VoiceTakeToJudge): Promise<void> {
    const key = `${input.sessionId}:${input.roundId}:${input.itemId}`;
    this.forgetOldTakes();
    const first = this.firstTakes.get(key);
    const heard = this.hear(input);
    let result: VoiceMimicJudgeResult | null;
    if (first && first.teamId !== input.teamId) {
      this.firstTakes.delete(key);
      result = await this.besideFirst(input, first, heard);
    } else {
      this.firstTakes.set(key, {
        teamId: input.teamId,
        take: input.take,
        result: heard,
        startedAt: Date.now(),
      });
      result = await heard;
    }
    await this.deliver({
      sessionId: input.sessionId,
      roundId: input.roundId,
      teamId: input.teamId,
      clipId: input.clipId,
      result,
    });
    // Temporary, and only for the owner's own matches. Last, in this
    // background job: the game is already done with the take.
    await this.savedClips.keep({
      sessionId: input.sessionId,
      clipId: input.clipId,
      itemId: input.itemId,
      prompt: input.brief.promptAr ?? '',
      score: result?.score ?? null,
      durationMs: input.durationMs,
      take: input.take,
    });
  }

  /** One take's own score; null once a second try has failed as well. */
  private async hear(
    input: VoiceTakeToJudge,
  ): Promise<VoiceMimicJudgeResult | null> {
    const listen = () =>
      this.judge.judge({
        ...input.brief,
        attemptBuffer: input.take.buffer,
        attemptMimeType: input.take.mimeType,
        attemptDurationMs: input.durationMs,
      });
    try {
      return await listen();
    } catch (error) {
      this.warn('judge failed, hearing the take again', input, error);
    }
    try {
      // A model call costs money: not for an item the room has left.
      if (!(await this.isAwaited(input))) return null;
      return await listen();
    } catch (error) {
      this.warn('judge failed twice, the take has no score', input, error);
      return null;
    }
  }

  /**
   * The second take's score, lined up with a side-by-side listen. Only this
   * take's number moves, and each keeps its own comment.
   */
  private async besideFirst(
    input: VoiceTakeToJudge,
    first: FirstTake,
    heard: Promise<VoiceMimicJudgeResult | null>,
  ): Promise<VoiceMimicJudgeResult | null> {
    const comparison = first.result.then((result) =>
      result?.source === 'ai'
        ? this.judge
            .compareTakes({
              referenceAudioUrl: input.brief.referenceAudioUrl,
              clipKind: input.brief.clipKind,
              promptAr: input.brief.promptAr,
              first: first.take,
              second: input.take,
            })
            .catch(() => null)
        : null,
    );
    const [firstResult, second] = await Promise.all([first.result, heard]);
    if (firstResult?.source !== 'ai' || second?.source !== 'ai') return second;
    let grace: NodeJS.Timeout | undefined;
    const winner = await Promise.race([
      comparison,
      new Promise<null>((resolve) => {
        grace = setTimeout(() => resolve(null), VOICE_COMPARE_GRACE_MS);
      }),
    ]).finally(() => clearTimeout(grace));
    return {
      ...second,
      score: settleHeadToHead({
        firstScore: firstResult.score,
        secondScore: second.score,
        winner,
      }),
    };
  }

  private async deliver(verdict: Verdict): Promise<void> {
    for (let attempt = 1; attempt <= DELIVERY_ATTEMPTS; attempt += 1) {
      try {
        const session = await this.sessions.findById(verdict.sessionId);
        const runtime = await this.runtimes.findBySessionId(verdict.sessionId);
        if (!session || !runtime) return;
        await this.submitCommand.execute(
          {
            sessionId: verdict.sessionId,
            roundId: verdict.roundId,
            actor: { kind: 'user', actorId: session.controllerActorId },
            commandId: randomUUID(),
            expectedSessionRevision: session.revision,
            expectedRuntimeRevision: runtime.revision,
            commandType: CLOSEST_VOICE_VERDICT_COMMAND,
            payload: {
              teamId: verdict.teamId,
              voiceClipId: verdict.clipId,
              ...(verdict.result
                ? {
                    value: verdict.result.score,
                    voiceCommentAr: verdict.result.commentAr,
                    voiceJudgeSource: verdict.result.source,
                  }
                : { failed: true }),
            },
          },
          { serverOwned: true },
        );
        return;
      } catch (error) {
        const code =
          error instanceof LiveSessionDomainError ? error.code : undefined;
        if (code && PAUSED_CODES.has(code)) {
          if (await this.isPaused(verdict.sessionId)) {
            this.hold(verdict);
            return;
          }
        } else if (code && !RETRY_CODES.has(code)) {
          // The item, the round or the whole challenge is over.
          this.logger.log(
            `voice-mimic verdict dropped for ${verdict.sessionId}: ${code}`,
          );
          return;
        }
        if (attempt === DELIVERY_ATTEMPTS) {
          this.warn('verdict could not be recorded', verdict, error);
          return;
        }
        await new Promise((resolve) =>
          setTimeout(resolve, DELIVERY_BACKOFF_MS * attempt),
        );
      }
    }
  }

  private hold(verdict: Verdict): void {
    while (this.held.size >= MAX_HELD_VERDICTS) {
      const oldest = this.held.keys().next().value;
      if (oldest === undefined) break;
      this.held.delete(oldest);
    }
    this.held.set(verdict.clipId, verdict);
  }

  private async isPaused(sessionId: string): Promise<boolean> {
    const state = (await this.runtimes.findBySessionId(sessionId))?.serialize();
    return Boolean(
      state && (state.suspendedAt || state.activeRound?.status === 'paused'),
    );
  }

  private async isAwaited(input: VoiceTakeToJudge): Promise<boolean> {
    const runtime = await this.runtimes.findBySessionId(input.sessionId);
    const pending = runtime?.serialize().runtimeState.voicePendingJson;
    if (typeof pending !== 'string') return false;
    return (
      (JSON.parse(pending) as Record<string, string>)[input.teamId] ===
      input.clipId
    );
  }

  private forgetOldTakes(): void {
    const oldest = Date.now() - FIRST_TAKE_TTL_MS;
    for (const [key, take] of this.firstTakes) {
      if (take.startedAt < oldest) this.firstTakes.delete(key);
    }
  }

  private inBackground(work: Promise<void>): void {
    work.catch((error: unknown) =>
      this.logger.error(
        `voice-mimic judging failed: ${error instanceof Error ? error.message : String(error)}`,
      ),
    );
  }

  private warn(
    what: string,
    input: { sessionId: string; teamId: string },
    error: unknown,
  ): void {
    this.logger.warn(
      `voice-mimic ${what} (${input.sessionId}/${input.teamId}): ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

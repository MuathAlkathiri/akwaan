import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import { miniMatchStep } from '../domain/mini-match';
import {
  MATCH_REPOSITORY,
  MatchRepository,
  PhonesMatchView,
} from '../persistence/match.repository';
import { MatchChallengePauseUseCases } from './match-challenge-pause.use-cases';
import { MATCH_CLOCK, MatchClock } from './match-clock';
import { MiniMatchUseCases } from './mini-match.use-cases';

/**
 * The host a mini game does not have: pauses a challenge when a side has nobody
 * left, resumes it when somebody is back, and leaves the last result if nobody presses.
 *
 * Every pass reads the database, so a restart loses nothing. Two servers
 * passing at once are settled by the Match's own revision check.
 */
@Injectable()
export class MiniMatchSweeper
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(MiniMatchSweeper.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  private static readonly INTERVAL_MS = 2_000;
  /** A stage older than this belongs to a game its players left. */
  private static readonly LOOKBACK_MS = 6 * 60 * 60 * 1000;

  constructor(
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(MATCH_CLOCK) private readonly clock: MatchClock,
    private readonly pauses: MatchChallengePauseUseCases,
    private readonly mini: MiniMatchUseCases,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.mini.enabled) return;
    this.timer = setInterval(
      () => void this.sweep(),
      MiniMatchSweeper.INTERVAL_MS,
    );
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** One pass. Never throws and never overlaps itself. */
  async sweep(): Promise<void> {
    if (this.running || !this.matches.findPhonesAwaitingStep) return;
    this.running = true;
    try {
      const since = new Date(
        this.clock.now().getTime() - MiniMatchSweeper.LOOKBACK_MS,
      );
      for (const match of await this.matches.findPhonesAwaitingStep(since)) {
        await this.step(match).catch((error: unknown) =>
          // Usually a press that landed first; the next pass looks again.
          this.logger.warn({
            event: 'mini_match_step_failed',
            sessionId: match.sessionId,
            message: error instanceof Error ? error.message : String(error),
          }),
        );
      }
    } catch (error) {
      this.logger.error({
        event: 'mini_match_sweep_failed',
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      this.running = false;
    }
  }

  private async step(match: PhonesMatchView): Promise<void> {
    const session = await this.sessions.findById(match.sessionId);
    if (!session) return;
    const step = miniMatchStep(
      {
        screens: 'phones',
        status: match.status,
        stage: match.stage,
        paused: Boolean(match.paused),
        stageEnteredAt: match.stageEnteredAt,
        players: session.activeTeamPlayers(),
      },
      this.clock.now(),
    );
    if (!step) return;
    const actorId = session.controllerActorId;
    const command = {
      sessionId: match.sessionId,
      actorId,
      commandId: `mini-${step}:${match.revision}`,
      expectedMatchRevision: match.revision,
    };
    if (step === 'pause') await this.pauses.pause(command);
    if (step === 'resume' && match.paused) {
      await this.pauses.resume({ ...command, ...match.paused });
    }
    if (step === 'finish') await this.mini.finishAs(match.sessionId, actorId);
  }
}

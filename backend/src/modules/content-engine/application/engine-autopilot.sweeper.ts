import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { traceStartupStep } from '../../../common/diagnostics/startup-diagnostics';
import { autopilotKeyOn } from '../domain/autopilot-settings';
import { EngineAutopilotService } from './engine-autopilot.service';
import { GenerationJobService } from './generation-job.service';

/**
 * The clock of the hourly automatic generation: once a minute it offers this
 * hour to `runRound`, which takes it once and answers null the other times.
 * So the round starts a minute into its hour at most, whichever instance is
 * up, and an hour nobody was up for is not made up.
 *
 * With the server key off there is no clock, and what the last instance left
 * open is stopped: turning the key off and restarting stops everything
 * automatic, a batch that is running included.
 */
@Injectable()
export class EngineAutopilotSweeper
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(EngineAutopilotSweeper.name);
  private timer?: NodeJS.Timeout;
  private running = false;
  private stopped = false;

  static readonly INTERVAL_MS = 60_000;

  constructor(
    private readonly config: ConfigService,
    private readonly jobs: GenerationJobService,
    private readonly autopilot: EngineAutopilotService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.jobs.enabled()) return;
    if (!autopilotKeyOn(this.config)) {
      await traceStartupStep(
        'EngineAutopilotSweeper.onApplicationBootstrap',
        () => this.stopEverything(),
      );
      return;
    }
    this.timer = setInterval(() => {
      void this.tick();
    }, EngineAutopilotSweeper.INTERVAL_MS);
    // Never hold the process open for a round the next one can start.
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** One pass. Never throws, and never overlaps itself. */
  async tick(now?: Date): Promise<void> {
    if (this.stopped || this.running) return;
    this.running = true;
    try {
      await this.autopilot.runRound(now);
    } catch (error) {
      this.failed('engine_autopilot_round_failed', error);
    } finally {
      this.running = false;
    }
  }

  private async stopEverything(): Promise<void> {
    try {
      await this.autopilot.cancelOpen({ running: true });
    } catch (error) {
      // The queue starts nothing automatic without the key either.
      this.failed('engine_autopilot_stop_failed', error);
    }
  }

  private failed(event: string, error: unknown): void {
    this.logger.error({
      event,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

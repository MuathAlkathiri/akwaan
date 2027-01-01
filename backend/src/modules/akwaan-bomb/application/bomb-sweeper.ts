import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { BombGame } from './bomb-game';
import { BombSwitch } from './bomb-switch';

const INTERVAL_MS = 2_000;

/**
 * A phone that closed the page answers nothing, so somebody has to say that
 * its bomb went off. One indexed read every two seconds, and only while the
 * page is on. Reads the database each time, so a restart loses nothing.
 */
@Injectable()
export class BombSweeper implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(BombSweeper.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly game: BombGame,
    private readonly power: BombSwitch,
  ) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(() => void this.sweep(), INTERVAL_MS);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  /** One pass. Never throws and never overlaps itself. */
  async sweep(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      if (await this.power.on()) await this.game.settleOverdue();
    } catch (error) {
      this.logger.error({
        event: 'bomb_sweep_failed',
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      this.running = false;
    }
  }
}

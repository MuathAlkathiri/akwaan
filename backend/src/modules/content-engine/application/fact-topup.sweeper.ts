import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ENGINE_FACT_TOPUP_ENABLED,
  FACT_TOPUP_BELOW,
  isOn,
} from '../domain/fact-store.constants';
import { AuthoringContextService } from './authoring-context.service';
import { FactHarvestService } from './fact-harvest.service';
import { GenerationJobService } from './generation-job.service';

/**
 * Collects for a family that is running low, one job a pass. It spends with
 * nobody asking, so it needs its own key beside the store's; without both
 * there is no clock at all.
 */
@Injectable()
export class FactTopupSweeper
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(FactTopupSweeper.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  static readonly INTERVAL_MS = 60 * 60_000;

  constructor(
    private readonly config: ConfigService,
    private readonly jobs: GenerationJobService,
    private readonly contexts: AuthoringContextService,
    private readonly harvest: FactHarvestService,
  ) {}

  private enabled(): boolean {
    return (
      this.jobs.enabled() &&
      this.harvest.enabled() &&
      isOn(this.config.get<string>(ENGINE_FACT_TOPUP_ENABLED))
    );
  }

  onApplicationBootstrap(): void {
    if (!this.enabled()) return;
    this.timer = setInterval(() => {
      void this.tick();
    }, FactTopupSweeper.INTERVAL_MS);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** One pass. Never throws, and never overlaps itself. */
  async tick(): Promise<void> {
    if (this.running || !this.enabled()) return;
    this.running = true;
    try {
      for (const { worldKey, scopeKey } of this.contexts.catalog().scopes) {
        const { families } = this.contexts.resolveCanonicalFamiliesForScope({
          worldKey,
          scopeKey,
        });
        for (const family of families) {
          if (!family.factRecipe || !(await this.harvest.needsMore(family)))
            continue;
          const { finished } = await this.harvest.start({
            worldKey,
            scopeKey,
            familyKey: family.familyKey,
            target: FACT_TOPUP_BELOW,
            startedBy: 'topup',
          });
          return await finished;
        }
      }
    } catch (error) {
      this.logger.error({
        event: 'engine_fact_topup_failed',
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      this.running = false;
    }
  }
}

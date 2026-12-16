import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { hostname } from 'os';
import { traceStartupStep } from '../../../common/diagnostics/startup-diagnostics';
import { MAX_JOB_ATTEMPTS } from '../domain/content-engine.constants';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { EngineBudgetService } from './engine-budget.service';
import { EngineJobQueueService } from './engine-job-queue.service';
import { GenerationJobService } from './generation-job.service';

/** Shown in the Admin as the reason a job ended «فشلت». */
export const INTERRUPTED_ATTEMPTS_EXHAUSTED =
  'RUN_INTERRUPTED_ATTEMPTS_EXHAUSTED: the run was interrupted (its server stopped) and the job has used all its attempts; regenerate the batch';

/**
 * The part that notices a generation run whose server went away.
 *
 * A job runs inside the process that claimed it, under a lease that process renews while it works. A deploy that replaces
 * the instance kills the run mid-pipeline and leaves the job `leased` for good:
 * nothing else ever looks at it, and the Admin shows it running forever.
 *
 * Nothing new is written to make that recoverable, because the record already
 * is: a lease nobody renews IS the statement that its holder died. This
 * rediscovers those jobs and resumes them where they stopped. It decides
 * nothing about the work itself — the orchestrator resumes from the job's
 * checkpoints, and its existing guards are what keep a resume from repeating
 * a paid call (candidates already generated are not regenerated; a judge call
 * whose outcome is unknown goes to a person).
 *
 * The same pass starts the queued jobs nobody else will (`EngineJobQueueService`).
 *
 * Concurrency is the database's: during a deploy two instances sweep at once,
 * and every transition here is a single fenced write, so exactly one of them
 * claims a job and the other is refused.
 */
@Injectable()
export class EngineLeaseRecoverySweeper
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(EngineLeaseRecoverySweeper.name);
  private timer?: NodeJS.Timeout;
  private running = false;
  private stopped = false;
  /** The one resumed run this instance is carrying, if any. */
  private resuming: Promise<void> | null = null;
  private readonly owner = `recovery:${hostname()}:${process.pid}`;

  /**
   * At boot a dead instance's lease may still have up to a full lease left, so
   * one pass is not enough; this is how soon after it lapses a job resumes.
   */
  static readonly INTERVAL_MS = 60_000;
  private static readonly BATCH = 20;

  constructor(
    private readonly jobs: GenerationJobService,
    private readonly budget: EngineBudgetService,
    private readonly orchestrator: ContentEngineOrchestratorService,
    @Optional() private readonly queue?: EngineJobQueueService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // With the engine off nothing can run, so there is nothing to recover.
    if (!this.jobs.enabled()) return;
    this.stopped = false;
    await traceStartupStep(
      'EngineLeaseRecoverySweeper.onApplicationBootstrap',
      () => this.sweep(),
    );
    this.timer = setInterval(() => {
      void this.sweep();
    }, EngineLeaseRecoverySweeper.INTERVAL_MS);
    // Never hold the process open for a sweep that can always run later.
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** Resolves when the resumed run this instance started, if any, settles. */
  async idle(): Promise<void> {
    await this.resuming;
  }

  /**
   * One pass. Never throws and never overlaps itself; a job it could not
   * handle stays lapsed in the database for the next pass.
   */
  async sweep(): Promise<{
    resumed: string | null;
    failed: number;
    cancelled: number;
  }> {
    const outcome = { resumed: null as string | null, failed: 0, cancelled: 0 };
    if (this.stopped || this.running) return outcome;
    this.running = true;
    try {
      const lapsed = await this.jobs.findExpiredLeases({
        limit: EngineLeaseRecoverySweeper.BATCH,
      });
      for (const job of lapsed) {
        if (this.stopped) break;
        try {
          if (job.cancellationRequested || job.attempts >= MAX_JOB_ATTEMPTS) {
            const status = job.cancellationRequested ? 'cancelled' : 'failed';
            const settled = await this.jobs.settleExpiredLease({
              jobId: job.jobId,
              leaseEpoch: job.leaseEpoch,
              status,
              ...(status === 'failed'
                ? { lastError: INTERRUPTED_ATTEMPTS_EXHAUSTED }
                : {}),
            });
            if (!settled) continue;
            if (status === 'failed') outcome.failed += 1;
            else outcome.cancelled += 1;
            await this.reclaim(job.jobId);
            this.logger.warn({
              event: 'engine_lease_recovery_settled',
              jobId: job.jobId,
              status,
              attempts: job.attempts,
            });
            continue;
          }

          // One resumed run per instance at a time: a run is long and paid,
          // and the next sweep is a minute away.
          if (this.resuming || outcome.resumed) continue;

          // The dead run's open reservations can never be settled by it.
          // Reclaimed now, while the lease is still lapsed — the only state in
          // which the budget allows it — they are charged in full, never
          // released, so an unknown provider outcome is not undercounted.
          await this.reclaim(job.jobId);
          const leased = await this.jobs.leaseById({
            jobId: job.jobId,
            owner: this.owner,
            requireExpiredLease: true,
          });
          if (!leased) continue; // another instance claimed it first

          outcome.resumed = leased.jobId;
          this.logger.warn({
            event: 'engine_lease_recovery_resumed',
            jobId: leased.jobId,
            attempt: leased.attempts,
            leaseEpoch: leased.leaseEpoch,
          });
          this.resuming = this.orchestrator
            .run(leased)
            .catch((error: unknown) => {
              this.logger.error({
                event: 'engine_lease_recovery_run_failed',
                jobId: leased.jobId,
                message: error instanceof Error ? error.message : String(error),
              });
            })
            .finally(() => {
              this.resuming = null;
            });
        } catch (error) {
          // One job that cannot be recovered must not stop the rest.
          this.logger.error({
            event: 'engine_lease_recovery_failed',
            jobId: job.jobId,
            message: error instanceof Error ? error.message : String(error),
          });
        }
      }
      // Then the jobs waiting for their turn whose admin has nothing running:
      // what a restart left queued, and a retry whose delay has passed.
      if (!this.stopped) await this.queue?.startAll();
    } catch (error) {
      this.logger.error({
        event: 'engine_lease_recovery_sweep_failed',
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      this.running = false;
    }
    return outcome;
  }

  private reclaim(jobId: string): Promise<number> {
    return this.budget.reclaimStaleReservations({ staleAfterMs: 0, jobId });
  }
}

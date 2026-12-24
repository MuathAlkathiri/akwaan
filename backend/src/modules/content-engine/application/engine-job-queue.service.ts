import { Injectable, Logger, OnModuleDestroy, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AUTOPILOT_ACTOR_ID,
  autopilotKeyOn,
} from '../domain/autopilot-settings';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { GenerationJobService } from './generation-job.service';

/**
 * Each admin's batches, one after another, on the server.
 *
 * The queue is the `engine_jobs` collection: a `queued` job with a `queuedAt`
 * is in it, oldest first, and nothing is kept in memory. `startNext` is the
 * one way a queued job starts by itself. It is called when a job is submitted,
 * when one ends, and by the lease-recovery tick for whatever a restart left
 * behind; a nightly cron can call it the same way.
 *
 * It runs a job through the same lease and the same `orchestrator.run` as a
 * pressed «شغّل», so there is one execution path. One job per admin at a time.
 *
 * The hourly automatic generation queues under a name of its own, so its
 * batches and an admin's never wait for each other, and they start only while
 * its server key is on.
 */
@Injectable()
export class EngineJobQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(EngineJobQueueService.name);
  private readonly runs = new Set<Promise<void>>();
  private stopped = false;

  constructor(
    private readonly jobs: GenerationJobService,
    private readonly orchestrator: ContentEngineOrchestratorService,
    @Optional() private readonly config?: ConfigService,
  ) {}

  onModuleDestroy(): void {
    // A process on its way out starts nothing more; the next one picks it up.
    this.stopped = true;
  }

  /** Resolves when every run this instance started, and what follows, is over. */
  async idle(): Promise<void> {
    while (this.runs.size) await Promise.all(this.runs);
  }

  /**
   * Starts this admin's oldest queued job unless one of theirs is running.
   * Returns its id once it is claimed; the run itself goes on in the
   * background. Never throws: a job that could not be started stays queued for
   * the next call.
   */
  async startNext(adminId: string | null | undefined): Promise<string | null> {
    if (!adminId || this.stopped || !this.jobs.enabled()) return null;
    if (adminId === AUTOPILOT_ACTOR_ID && !autopilotKeyOn(this.config)) {
      return null;
    }
    try {
      // The oldest job is read before asking whether one is running. In the
      // other order two instances could each see "nothing running" and then
      // claim different jobs: the second one's read already skips the first's.
      const next = await this.jobs.nextQueued(adminId);
      if (!next || (await this.jobs.hasRunning(adminId))) return null;
      const leased = await this.jobs.leaseById({
        jobId: next.jobId,
        owner: `admin:${adminId}`,
        executedBy: adminId,
        executedByEmail: next.createdByEmail,
      });
      if (!leased) return null; // another instance, or a cancel, got there first

      this.logger.log({
        event: 'engine_queue_started',
        jobId: leased.jobId,
        attempt: leased.attempts,
      });
      const run: Promise<void> = this.orchestrator
        .run(leased)
        .catch((error: unknown) => {
          this.logger.error({
            event: 'engine_queue_run_failed',
            jobId: leased.jobId,
            message: error instanceof Error ? error.message : String(error),
          });
        })
        .then(() => this.startNext(adminId))
        .then(() => undefined)
        .finally(() => this.runs.delete(run));
      this.runs.add(run);
      return leased.jobId;
    } catch (error) {
      this.logger.error({
        event: 'engine_queue_start_failed',
        message: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  isBusy(adminId: string): Promise<boolean> {
    return this.jobs.hasRunning(adminId);
  }

  /** A job from before the queue, asked to run while another is running. */
  add(jobId: string): Promise<void> {
    return this.jobs.enqueue(jobId);
  }

  /** `startNext` for every admin with a job waiting: the tick, and a restart. */
  async startAll(): Promise<string[]> {
    if (this.stopped || !this.jobs.enabled()) return [];
    const started: string[] = [];
    for (const adminId of await this.jobs.adminsWithQueuedJobs()) {
      const jobId = await this.startNext(adminId);
      if (jobId) started.push(jobId);
    }
    return started;
  }
}

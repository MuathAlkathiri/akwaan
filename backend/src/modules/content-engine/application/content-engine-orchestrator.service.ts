import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  AmbiguousProviderOutcomeError,
  BudgetExceededError,
  DEFAULT_LEASE_MS,
  LeaseLostError,
  PricingUnavailableError,
  FIRST_NOTE_SONGS_EXHAUSTED,
  PROVIDER_OUTPUT_TOKENS_EXHAUSTED,
  ProviderOutputTokensExhaustedError,
  REVIEWABLE_PIPELINE_STATUSES,
} from '../domain/content-engine.constants';
import { SourcedNumberQuestionService } from './sourced-number-question.service';
import { SongLengthQuestionService } from './song-length-question.service';
import { FcCardQuestionService } from './fc-card-question.service';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import {
  RuleConflictError,
  assertNoRuleConflicts,
} from '../domain/effective-rules';
import { planCandidateMedia } from '../domain/candidate-media-planning';
import { familyModalityOf } from './content-engine-review.service';
import {
  expectsGameplayPicture,
  familyImageAcquisitionOf,
  isBombTextCard,
  resolveMediaRequirements,
} from '../domain/media-requirements';
import {
  CandidateMediaEnrichmentService,
  type MediaEnrichmentInput,
} from './candidate-media-enrichment.service';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import type { CandidateMediaSlot } from '../domain/candidate-media-plan';
import type { OddPieceMediaIntent } from '../domain/media-acquisition.ports';
import {
  BOMB_SLUG,
  ODD_PIECE_SLUG,
  QASSA_ATHAR_SLUG,
  LAQATHA_SLUG,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import { QASSA_ATHAR_PAYLOAD_VARIANT } from '../../live-game-sessions/domain/qassa-athar-content';
import { OddPieceMediaEnrichmentService } from './odd-piece-media-enrichment.service';
import { MediaLibraryService } from './media-library.service';
import type { VehiclePhotoHostSummary } from '../domain/vehicle-photo';
import {
  GenerationSpecValidationError,
  GenerationSpecification,
  promptVersionFor,
  computeGenerationPlanSeed,
  generatorAnswerModeFor,
  isGenerationSpecificationComplete,
} from '../domain/generation-specification';
import { AuthoringContextService } from './authoring-context.service';
import { CandidateCompatibilityService } from './candidate-compatibility.service';
import {
  CandidateGeneratorService,
  CandidateParseError,
  replacementReservationPrefix,
  type GenerateInput,
} from './candidate-generator.service';
import {
  DeterministicScreenService,
  hasIncompleteHistoricalVerification,
} from './deterministic-screen.service';
import { EngineBudgetService } from './engine-budget.service';
import {
  EngineCreditCheckService,
  type CreditCheckBatch,
} from './engine-credit-check.service';
import { FactVerificationService } from './fact-verification.service';
import { LaqathaFilmService } from './laqatha-film.service';
import { TravelCallPlaceService } from './travel-call-place.service';
import { OwnerTasteService, type BatchTaste } from './owner-taste.service';
import { filmHistory } from '../domain/laqatha-films';
import { placeHistory, travelCallAnswers } from '../domain/travel-call-places';
import { LaTahriqhaDishService } from './la-tahriqha-dish.service';
import {
  APPROVED_PLAN_CHECKPOINT_STAGE,
  GenerationJobService,
  LeasedJob,
} from './generation-job.service';
import {
  QualityJudgeParseError,
  QualityJudgeService,
} from './quality-judge.service';
import {
  GenerationPlannerService,
  GenerationPlan,
  computeGenerationPlanDigest,
} from './generation-planner.service';
import { CreativePlannerError } from '../domain/creative-plan.types';
import { answerChoiceLabel } from '../../world-content/domain/answer-autocomplete.policy';
import type { AnswerLibraryPromptEntry } from './candidate-generator.service';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import {
  DEFAULT_SEARCH_REQUESTS_PER_QUESTION,
  ENGINE_SEARCH_REQUESTS_PER_QUESTION,
  SEARCH_CREDITS_EXHAUSTED,
  noSearches,
  noteCreditsSpent,
  searchRequestBudget,
} from '../domain/search-request-budget';
import {
  splitOrdinaryLegs,
  withRuleSettledClaims,
} from '../domain/ordinary-legs';
import { candidateConcurrency, runPool } from '../domain/run-pool';
import { braveCreditsExhausted } from '../infrastructure/brave-rate-gate';
import { serperCreditsExhausted } from '../infrastructure/serper-http';
import {
  ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY,
  ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY,
} from '../domain/content-engine.constants';
import { braveSearchEnabled } from '../domain/engine-media-flags';
import {
  attachedFilesOf,
  PICTURE_FILE_REPEATED_IN_BATCH,
  PICTURE_REQUIRED_NOT_FOUND,
  PICTURE_SUBJECT_REPEATED_IN_BATCH,
  isRealPictureQuestion,
  realPhotoPictureOf,
} from '../domain/real-photo-batch';
import {
  AUDIO_REQUIRED_NOT_FOUND,
  isWorthSecondTry,
  missingRequiredMedia,
} from '../domain/required-media';
import {
  dropReasonOf,
  isDropped,
  MAX_REPLACEMENT_ROUNDS,
  nextReplacementRound,
  shortfallOf,
  type JobShortfall,
  type ReplacementRound,
  type ReplacementStop,
} from '../domain/replacement-rounds';
import { replacementPlan } from './replacement-plan';
import { avoidLineOf, libraryAvoidList } from '../domain/library-avoid-list';
import { isOtherChallenge } from '../domain/duplicate-rule';
import { usedEntityIds } from '../domain/used-entities';
import type { OwnerRejection } from '../domain/owner-rejections';
import {
  splitPictureIdentityClaims,
  withPictureSettledClaims,
} from '../domain/picture-identity-claims';
import { factQuestionOf } from '../domain/fact-question';
import { playerUsesOf, verifyBankDirectCandidate } from '../domain/family-bank';
import {
  isEngineComposed,
  verifyComposedVisualCandidate,
} from '../domain/composed-visual-verification';

/** The candidate statuses the review queue lists, and so must be planned. */
const MEDIA_PLANNABLE_STATUSES: ReadonlySet<string> = new Set(
  REVIEWABLE_PIPELINE_STATUSES,
);

/**
 * How often a running job renews its lease. A fifth of the lease, so several
 * renewals can be missed (a slow database, a long GC pause) before the lease
 * lapses and lease recovery treats the run as dead.
 */
export const LEASE_HEARTBEAT_MS = Math.floor(DEFAULT_LEASE_MS / 5);

/** Durable, one-job-at-a-time Phase 1c runner. `EngineJobQueueService` decides what runs next. */

type CandidateRow = EngineCandidateDocument & { _id: unknown };

@Injectable()
export class ContentEngineOrchestratorService {
  private readonly logger = new Logger(ContentEngineOrchestratorService.name);

  constructor(
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    private readonly jobs: GenerationJobService,
    private readonly budget: EngineBudgetService,
    private readonly contexts: AuthoringContextService,
    private readonly generator: CandidateGeneratorService,
    private readonly screen: DeterministicScreenService,
    private readonly facts: FactVerificationService,
    private readonly compatibility: CandidateCompatibilityService,
    private readonly quality: QualityJudgeService,
    @Optional()
    private readonly planner?: GenerationPlannerService,
    @Optional()
    private readonly config?: ConfigService,
    @Optional()
    private readonly mediaEnrichment?: CandidateMediaEnrichmentService,
    @Optional()
    private readonly sourcedNumbers?: SourcedNumberQuestionService,
    @Optional()
    private readonly fcCards?: FcCardQuestionService,
    @Optional()
    private readonly oddPieceMedia?: OddPieceMediaEnrichmentService,
    @Optional()
    private readonly mediaLibrary?: MediaLibraryService,
    @Optional()
    private readonly songLengths?: SongLengthQuestionService,
    @Optional()
    private readonly dishes?: LaTahriqhaDishService,
    @Optional()
    private readonly credits?: EngineCreditCheckService,
    @Optional()
    private readonly travelPlaces?: TravelCallPlaceService,
    @Optional()
    private readonly ownerTaste?: OwnerTasteService,
    @Optional()
    private readonly laqathaFilms?: LaqathaFilmService,
  ) {}

  /** The dish records a composed لا تحرقها item is checked against. */
  private dishRecords(): LaTahriqhaDishService {
    return (this.dishRecordsFallback ??=
      this.dishes ?? new LaTahriqhaDishService(this.config));
  }

  private dishRecordsFallback?: LaTahriqhaDishService;

  async runNext(owner: string): Promise<{ jobId: string } | null> {
    const leased = await this.jobs.lease({ owner });
    if (!leased) return null;
    await this.run(leased);
    return { jobId: leased.jobId };
  }

  async runJob(
    jobId: string,
    owner: string,
    actor?: { actorId?: string | null; actorEmail?: string | null },
  ): Promise<{ jobId: string } | null> {
    const leased = await this.jobs.leaseById({
      jobId,
      owner,
      executedBy: actor?.actorId,
      executedByEmail: actor?.actorEmail,
    });
    if (!leased) return null;
    await this.run(leased);
    return { jobId: leased.jobId };
  }

  /**
   * Fail-closed guards for a plan read back from a checkpoint — pinned at
   * `context_resolved` by an earlier attempt, or approved at Submit. Returns
   * the `awaitReview` reason, or null when the plan may be executed as-is.
   */
  private storedPlanDefect(
    plan: GenerationPlan,
    label: 'PINNED_PLAN' | 'APPROVED_PLAN',
    job: LeasedJob,
    expectedCount: number,
    expectedSeed: string,
  ): string | null {
    const noun = label === 'PINNED_PLAN' ? 'pinned' : 'approved';
    const isMalformed =
      !plan ||
      typeof plan !== 'object' ||
      !plan.digest ||
      typeof plan.digest !== 'string' ||
      !plan.worldKey ||
      !plan.scopeKey ||
      !plan.mechanicKey ||
      typeof plan.count !== 'number';
    if (isMalformed) {
      return `${label}_MALFORMED: existing ${noun} plan is missing required fields or valid digest`;
    }
    if (
      plan.worldKey !== job.worldKey ||
      plan.scopeKey !== job.scopeKey ||
      plan.mechanicKey !== job.mechanicKey ||
      plan.count !== expectedCount
    ) {
      return `${label}_TARGET_MISMATCH: ${noun} plan target parameters do not match leased job`;
    }
    if (plan.digest !== computeGenerationPlanDigest(plan)) {
      return `${label}_DIGEST_MISMATCH: ${noun} generation plan digest does not match its contents`;
    }
    // Plans pinned before C-9 carry no seed and were allocated from jobId;
    // they are honoured unchanged. A recorded seed must be this batch's.
    if (plan.seed !== undefined && plan.seed !== expectedSeed) {
      return `${label}_SEED_MISMATCH: ${noun} plan was allocated from a different batch seed`;
    }
    return null;
  }

  private async resolveProvenanceSpecification(job: LeasedJob): Promise<{
    valid: boolean;
    spec: GenerationSpecification | null;
    reason?: string;
  }> {
    let candidateSpec: unknown = job.generationSpec;
    if (
      candidateSpec === undefined &&
      typeof this.jobs.findById === 'function'
    ) {
      const stored = await this.jobs.findById(job.jobId);
      if (stored && ('_id' in stored || 'status' in stored)) {
        candidateSpec = stored.generationSpec ?? null;
      }
    }

    if (candidateSpec === undefined) {
      return { valid: true, spec: null };
    }
    if (!isGenerationSpecificationComplete(candidateSpec)) {
      return {
        valid: false,
        spec: null,
        reason:
          'JOB_PROVENANCE_INSUFFICIENT: job lacks a complete, valid generationSpecification',
      };
    }
    if (
      candidateSpec.mechanicKey !== job.mechanicKey ||
      candidateSpec.worldKey !== job.worldKey ||
      candidateSpec.scopeKey !== job.scopeKey ||
      candidateSpec.targetCount !== job.targetCount
    ) {
      return {
        valid: false,
        spec: null,
        reason:
          'JOB_PROVENANCE_INSUFFICIENT: generationSpec target fields do not match job record',
      };
    }
    const expectedAnswerMode = generatorAnswerModeFor(job.mechanicKey);
    if (
      expectedAnswerMode &&
      (candidateSpec.answerMode !== expectedAnswerMode ||
        candidateSpec.promptVersion !== promptVersionFor(job.mechanicKey))
    ) {
      return {
        valid: false,
        spec: null,
        reason:
          'JOB_PROVENANCE_DRIFT: generationSpec answerMode or promptVersion does not match active generator',
      };
    }
    return { valid: true, spec: candidateSpec };
  }

  /**
   * Run a leased job, renewing its lease for as long as the run is alive.
   *
   * A lease is the only evidence that a run is still in progress, and lease
   * recovery resumes any job whose lease lapsed. Without the heartbeat a
   * healthy run longer than the lease would be taken over mid-flight; with it,
   * a lapsed lease means the process holding it is gone.
   */
  async run(job: LeasedJob): Promise<void> {
    const stopHeartbeat = this.keepLeaseAlive(job);
    try {
      // Every paid web search this run makes counts against its own limit.
      await searchRequestBudget.run(
        { used: 0, max: this.searchRequestLimit(job), usage: noSearches() },
        async () => {
          try {
            await this.runPipeline(job);
          } finally {
            await this.recordRunNotes(job.jobId);
          }
        },
      );
    } finally {
      stopHeartbeat();
    }
  }

  /** Ends the job, once what it searched and ran out of is on record. */
  private async endInReview(
    input: Parameters<GenerationJobService['awaitReview']>[0],
  ): Promise<void> {
    await this.recordRunNotes(input.jobId);
    await this.jobs.awaitReview(input);
  }

  /**
   * Writes down the searches made since the last time, and which services
   * refused this run for lack of credit. Before every stored result, so a run
   * that dies takes neither along.
   */
  private async recordRunNotes(jobId: string): Promise<void> {
    const run = searchRequestBudget.getStore();
    if (run?.usage) {
      const { usage } = run;
      run.usage = undefined;
      await this.noteOnJob(jobId, () =>
        this.jobs.recordSearchUsage(jobId, usage),
      );
    }
    if (run?.spent?.size) {
      const spent = [...run.spent];
      run.spent.clear();
      await this.noteOnJob(jobId, () =>
        this.jobs.recordCreditNotices(
          jobId,
          spent.map((service) => ({ service, state: 'spent' })),
        ),
      );
    }
  }

  /** A note for the owner is never worth the batch it is about. */
  private async noteOnJob(
    jobId: string,
    write: () => Promise<void>,
  ): Promise<void> {
    try {
      await write();
    } catch (error) {
      this.logger.warn({
        event: 'engine_job_note_not_recorded',
        jobId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  private searchRequestLimit(job: LeasedJob): number {
    const perQuestion = Number(
      this.config?.get<string>(ENGINE_SEARCH_REQUESTS_PER_QUESTION),
    );
    return (
      Math.max(1, job.targetCount ?? 1) *
      (Number.isFinite(perQuestion) && perQuestion > 0
        ? perQuestion
        : DEFAULT_SEARCH_REQUESTS_PER_QUESTION)
    );
  }

  private keepLeaseAlive(job: LeasedJob): () => void {
    if (typeof this.jobs.renew !== 'function') return () => undefined;
    let stopped = false;
    let renewing = false;
    const timer = setInterval(() => {
      if (stopped || renewing) return;
      renewing = true;
      Promise.resolve()
        .then(() =>
          this.jobs.renew({ jobId: job.jobId, leaseEpoch: job.leaseEpoch }),
        )
        .then((held) => {
          // Lost or settled: fencing refuses the rest of this run's writes.
          if (held === false) stop();
        })
        .catch((error: unknown) => {
          // A missed renewal is survivable; the next tick tries again.
          this.logger.warn({
            event: 'engine_lease_heartbeat_failed',
            jobId: job.jobId,
            message: error instanceof Error ? error.message : String(error),
          });
        })
        .finally(() => {
          renewing = false;
        });
    }, LEASE_HEARTBEAT_MS);
    timer.unref?.();
    const stop = () => {
      stopped = true;
      clearInterval(timer);
    };
    return stop;
  }

  private async runPipeline(job: LeasedJob): Promise<void> {
    // The replacement round under way, for the one failure that still parks
    // the job with what it has.
    let replacing: { firstOrdinal: number; target: number } | null = null;
    try {
      if (await this.stopIfCancelled(job)) return;
      const context = this.contexts.resolve(job);
      // The guard that actually protects spend. Preflight and submit both
      // check too, but a job queued before a profile changed would otherwise
      // reach the provider under a configuration nobody validated — and a
      // retry re-enters here, so there is no path around it.
      //
      // It sits before the first checkpoint and before generation, so a
      // conflicting context cannot reach a paid call.
      assertNoRuleConflicts(context.effectiveRules);

      let rows = await this.rows(job.jobId);
      const provenance = await this.resolveProvenanceSpecification(job);
      if (!provenance.valid && !rows.length) {
        await this.endInReview({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          reason: provenance.reason!,
        });
        return;
      }

      if (
        !rows.length &&
        (await this.budget.hasLedgerEntry(job.jobId, 'generation'))
      ) {
        await this.endInReview({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          reason: 'GENERATION_OUTCOME_REQUIRES_RECONCILIATION',
          stage: 'provider_outcome_ambiguous',
        });
        return;
      }

      // Inventory may have changed after the job was submitted. Recheck before
      // a queued or retried job can make its first paid generation call.
      // What the Scope already holds, read from the same inventory load, so
      // the generator is shown the library it must not repeat.
      let existingPrompts: string[] = [];
      let existingEntityIds: string[] = [];
      // رسالة من المسافر: places refused in an earlier batch, drawn last.
      let triedEntityIds: string[] = [];
      // القطها: films this job already holds, when one is being replaced.
      let batchEntityIds: string[] = [];
      // The FIFA cards of the Scope's other batches, in every challenge.
      let othersCards: unknown[] = [];
      let ownerRejections: OwnerRejection[] = [];
      // The Scope's answer-library names, read with the same inventory load,
      // so a Combo candidate can name its answer's key.
      let answerLibrary: AnswerLibraryPromptEntry[] = [];
      {
        let complete = false;
        try {
          const session = this.screen.createSession({
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
          });
          complete =
            (
              await this.screen.loadHistoricalScope(
                { worldKey: job.worldKey, scopeKey: job.scopeKey },
                session,
              )
            ).status === 'COMPLETE';
          // Best effort: a library that cannot be read costs the generator
          // a hint, never the batch. An automatic batch ends instead: with
          // no list of what was used, it would repeat a bank.
          try {
            // Only this challenge's: the same subject in another challenge is
            // another question (`duplicate-rule.ts`).
            const records = (session?.historicalRecords ?? []).filter(
              (record) =>
                !isOtherChallenge(job.mechanicKey, record.mechanicKeys),
            );
            existingPrompts = libraryAvoidList(job.mechanicKey, records);
            othersCards = (session?.historicalRecords ?? [])
              .filter(
                (record) =>
                  !record.ownerRejected &&
                  !record.engineDropped &&
                  record.jobId !== job.jobId,
              )
              .map(({ draft }) => draft);
            ownerRejections = records.flatMap((record) =>
              record.ownerRejection ? [record.ownerRejection] : [],
            );
            existingEntityIds = usedEntityIds(job.mechanicKey, records, {
              automatic: Boolean(provenance.spec?.automatic),
            });
            if (job.mechanicKey === TRAVEL_CALL_SLUG)
              ({ used: existingEntityIds, tried: triedEntityIds } =
                placeHistory(records));
            // القطها: a film the Scope's Bomb already asks is spent too.
            if (job.mechanicKey === LAQATHA_SLUG && this.laqathaFilms) {
              const films = this.laqathaFilms.records(job.scopeKey);
              const history = session?.historicalRecords ?? [];
              ({ used: existingEntityIds, tried: triedEntityIds } = filmHistory(
                films,
                history,
              ));
              batchEntityIds = filmHistory(
                films,
                history.filter(
                  (record) => String(record.jobId) === String(job.jobId),
                ),
              ).used;
            }
            answerLibrary = (session?.answerLibrary ?? []).map((entry) => ({
              key: entry.canonicalKey,
              label: answerChoiceLabel(entry.forms),
              ...(entry.kind ? { kind: entry.kind } : {}),
            }));
            // خمّن المخفي: a guess may name any animal of the World, so the
            // model is shown every published one, not only this Scope's.
            if (job.mechanicKey === QASSA_ATHAR_SLUG) {
              await this.screen.loadQassaAtharWorld?.(
                { worldKey: job.worldKey, scopeKey: job.scopeKey },
                session,
              );
              existingPrompts = [
                ...new Set([
                  ...existingPrompts,
                  ...(session?.qassaAtharWorld ?? []).map(
                    (animal) => animal.nameAr,
                  ),
                ]),
              ];
            }
          } catch (error) {
            if (provenance.spec?.automatic) throw error;
            existingPrompts = [];
            existingEntityIds = [];
            triedEntityIds = [];
            batchEntityIds = [];
            othersCards = [];
            ownerRejections = [];
            answerLibrary = [];
          }
        } catch {
          complete = false;
        }
        if (!complete) {
          await this.endInReview({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            reason: 'HISTORICAL_INVENTORY_INCOMPLETE',
          });
          return;
        }
      }

      if (
        provenance.spec &&
        !rows.length &&
        /^[a-f0-9]{64}$/.test(provenance.spec.contextHash)
      ) {
        if (provenance.spec.contextHash !== context.contextHash) {
          await this.endInReview({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            reason:
              'JOB_CONTEXT_DRIFT: authoring context has changed since the job specification was pinned',
          });
          return;
        }
        if (
          /^[a-f0-9]{64}$/.test(provenance.spec.ruleSetDigest) &&
          provenance.spec.ruleSetDigest !== context.effectiveRules.digest
        ) {
          await this.endInReview({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            reason:
              'JOB_RULESET_DRIFT: effective authoring rules have changed since the job specification was pinned',
          });
          return;
        }
      }

      const existingJob =
        typeof this.jobs.findById === 'function'
          ? await this.jobs.findById(job.jobId)
          : null;
      type Checkpoints = Record<string, Record<string, unknown> | undefined>;
      const persisted = existingJob?.stageCheckpoints as
        Checkpoints | undefined;
      const leased = (job as { stageCheckpoints?: Checkpoints })
        .stageCheckpoints;
      const existingPinnedPlan = (persisted?.context_resolved?.pinnedPlan ??
        leased?.context_resolved?.pinnedPlan) as GenerationPlan | undefined;
      const approvedPlan = (persisted?.[APPROVED_PLAN_CHECKPOINT_STAGE]
        ?.approvedPlan ??
        leased?.[APPROVED_PLAN_CHECKPOINT_STAGE]?.approvedPlan) as
        GenerationPlan | undefined;

      const expectedCount = provenance.spec?.targetCount ?? job.targetCount;
      // C-9: the same spec-derived seed Preflight priced and Submit approved.
      // Legacy jobs without a specification keep their historical jobId seed.
      const expectedSeed = provenance.spec
        ? computeGenerationPlanSeed(provenance.spec)
        : job.jobId;

      let pinnedPlan = existingPinnedPlan;
      // Precedence: an already-pinned plan (retry/resume) is authoritative;
      // otherwise the plan approved at Submit; only legacy or plan-less jobs
      // are planned here. Either stored plan passes the same guards.
      const storedPlan = existingPinnedPlan
        ? { plan: existingPinnedPlan, label: 'PINNED_PLAN' as const }
        : approvedPlan
          ? { plan: approvedPlan, label: 'APPROVED_PLAN' as const }
          : null;
      if (storedPlan) {
        const defect = this.storedPlanDefect(
          storedPlan.plan,
          storedPlan.label,
          job,
          expectedCount,
          expectedSeed,
        );
        if (defect) {
          await this.endInReview({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            reason: defect,
          });
          return;
        }
        pinnedPlan = storedPlan.plan;
      } else if (provenance.spec?.automatic) {
        // Its plan is what kept it to unasked questions and open families.
        await this.endInReview({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          reason:
            'PLANNER_FAILURE: automatic batch without its approved plan is not planned again',
        });
        return;
      } else if (this.planner) {
        pinnedPlan = await this.planner.planWithResolvedContext({
          worldKey: job.worldKey,
          scopeKey: job.scopeKey,
          mechanicKey: job.mechanicKey,
          count: expectedCount,
          difficulty: provenance.spec?.difficulty,
          batchGuidance: provenance.spec?.batchGuidance,
          seed: expectedSeed,
          // Same constraint the approved plan was built under, so a job
          // planned here cannot quietly widen to families the owner excluded.
          ...(provenance.spec?.familyKeys?.length
            ? {
                scopeDiversityConstraints: {
                  allowedFamilyKeys: [...provenance.spec.familyKeys],
                },
              }
            : {}),
        });
      }

      await this.jobs.checkpoint({
        jobId: job.jobId,
        leaseEpoch: job.leaseEpoch,
        stage: 'context_resolved',
        // `stageCheckpoints` already carries free-form details, so provenance
        // records here without a schema change or a migration. Historical
        // checkpoints simply lack the key.
        details: {
          contextHash: context.contextHash,
          ruleSetDigest: context.effectiveRules.digest,
          structuredRuleCount: context.effectiveRules.rules.length,
          ...(pinnedPlan
            ? {
                pinnedPlan,
                planDigest: pinnedPlan.digest,
                ...(pinnedPlan.catalogDigest
                  ? { catalogDigest: pinnedPlan.catalogDigest }
                  : {}),
                ...(pinnedPlan.coverageDigest
                  ? { coverageDigest: pinnedPlan.coverageDigest }
                  : {}),
                ...(pinnedPlan.slots
                  ? { slotCount: pinnedPlan.slots.length }
                  : {}),
              }
            : {}),
          ...(provenance.spec
            ? {
                specVersion: provenance.spec.specVersion,
                promptVersion: provenance.spec.promptVersion,
              }
            : {}),
        },
      });

      // The slots as planned: the generator fills its own copy in as it goes.
      const plannedBatch = pinnedPlan ? structuredClone(pinnedPlan) : undefined;
      // Read once for the batch and its replacement rounds.
      // What Submit priced comes first, so a retry sends the same text too.
      let taste = (persisted?.[APPROVED_PLAN_CHECKPOINT_STAGE]?.approvedTaste ??
        leased?.[APPROVED_PLAN_CHECKPOINT_STAGE]?.approvedTaste) as
        BatchTaste | undefined;
      let cameShort = false;
      const write = async (
        over: Pick<GenerateInput, 'count' | 'generationPlan'> &
          Partial<GenerateInput>,
      ) => {
        // Odd piece: the cars the owner has real photos of, so hosts are
        // picked from them. Best effort — an unreadable library costs a hint.
        let vehiclePhotoLibrary: VehiclePhotoHostSummary[] = [];
        if (job.mechanicKey === ODD_PIECE_SLUG && this.mediaLibrary) {
          try {
            vehiclePhotoLibrary =
              await this.mediaLibrary.listVehiclePhotoHosts();
          } catch {
            vehiclePhotoLibrary = [];
          }
        }
        taste ??= await this.ownerTaste?.forBatch({
          worldKey: job.worldKey,
          mechanicKey: job.mechanicKey,
          familyKeys: [
            ...new Set(plannedBatch?.slots?.map((slot) => slot.familyKey)),
          ],
        });
        // What the owner loved is shown to be learnt from, never copied: last
        // in the list, where its limit cuts nothing off.
        const loved = new Set(taste?.avoid);
        const written = await this.generator.generate({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          attempt: job.attempts,
          context,
          existingEntityIds,
          playerUses: playerUsesOf(othersCards),
          ...(triedEntityIds.length ? { triedEntityIds } : {}),
          ...(batchEntityIds.length ? { batchEntityIds } : {}),
          ...(ownerRejections.length ? { ownerRejections } : {}),
          ...(taste ? { ownerTaste: taste.taste } : {}),
          ...(answerLibrary.length ? { answerLibrary } : {}),
          ...(vehiclePhotoLibrary.length ? { vehiclePhotoLibrary } : {}),
          ...(provenance.spec
            ? {
                generationSpec: provenance.spec,
                difficulty: provenance.spec.difficulty,
                batchGuidance: provenance.spec.batchGuidance,
              }
            : {}),
          ...over,
          existingPrompts: [
            ...(over.existingPrompts ?? existingPrompts).filter(
              (line) => !loved.has(line),
            ),
            ...loved,
          ],
        });
        // Fewer than asked, and no error: the Scope's real songs ran out.
        cameShort = (written?.length ?? over.count) < over.count;
      };

      const rounds: ReplacementRound[] = [
        ...(existingJob?.replacementRounds ?? []),
      ];
      const creditBatch: CreditCheckBatch = {
        mechanicKey: job.mechanicKey,
        scopeKey: job.scopeKey,
        slots: plannedBatch?.slots,
        families: context.canonicalFamilies?.families,
      };
      if (!rows.length) {
        // A spent search balance would leave every question of the batch
        // without a fact check or a picture: refuse before the paid
        // generation rather than after it.
        const spent = await this.spentSearchService(creditBatch);
        if (spent) {
          await this.endInReview({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            reason: `${SEARCH_CREDITS_EXHAUSTED}: ${spent}`,
          });
          return;
        }
        if (await this.credits?.cleaningCreditLow(creditBatch)) {
          await this.noteOnJob(job.jobId, () =>
            this.jobs.recordCreditNotices(job.jobId, [
              { service: 'openrouter', state: 'low' },
            ]),
          );
        }
        await write({
          count: expectedCount,
          generationPlan: pinnedPlan ?? undefined,
        });
        rows = await this.rows(job.jobId);
      }
      await this.jobs.checkpoint({
        jobId: job.jobId,
        leaseEpoch: job.leaseEpoch,
        stage: 'generated',
        details: { candidateCount: rows.length },
      });

      const evaluate = (firstOrdinal: number) =>
        this.evaluateCandidates(job, context, provenance.spec, firstOrdinal);
      // A recorded round means the first batch was already seen through.
      if (!rounds.length && !(await evaluate(0))) return;

      // What the engine dropped, it writes again: the same slots, told what
      // was just dropped, at most twice.
      let stoppedBy: ReplacementStop | null = null;
      let resuming = rounds.length > 0;
      while (!stoppedBy) {
        rows = await this.rows(job.jobId);
        if (!resuming) {
          const next = nextReplacementRound(
            rows,
            expectedCount,
            plannedBatch?.slots,
            rounds.length + 1,
          );
          // With no batch at all there is nothing to replace.
          if (!next || !rows.length || rounds.length >= MAX_REPLACEMENT_ROUNDS)
            break;
          const spent = await this.spentSearchService(creditBatch);
          if (spent) noteCreditsSpent(spent);
          if (
            spent ||
            nothingButServiceFailures(rows, rounds.at(-1)?.firstOrdinal ?? 0)
          ) {
            stoppedBy = 'service_down';
            break;
          }
          if (await this.stopIfCancelled(job)) return;
          rounds.push(next);
          await this.jobs.recordReplacementRounds({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            rounds,
          });
        }
        const round = rounds[rounds.length - 1];
        const roundRows = () =>
          rows.filter((row) => row.ordinal >= round.firstOrdinal);
        replacing = {
          firstOrdinal: round.firstOrdinal,
          target: expectedCount,
        };
        if (!roundRows().length) {
          // Paid for before the crash, and nothing came of it: its outcome is
          // unknown, so the round is spent, never bought twice.
          const paid =
            resuming &&
            (await this.budget.reservationIds(job.jobId, 'generation')).some(
              (id) =>
                id.startsWith(
                  replacementReservationPrefix(job.jobId, round.round),
                ),
            );
          if (paid) {
            stoppedBy = 'generation';
            break;
          }
          stoppedBy = await this.writeReplacements(job, () =>
            write({
              count: round.count,
              generationPlan: plannedBatch
                ? replacementPlan(plannedBatch, round)
                : undefined,
              existingPrompts: [
                ...new Set([
                  ...existingPrompts,
                  ...rows
                    .map((row) =>
                      avoidLineOf(
                        job.mechanicKey,
                        row.draft ?? {},
                        (
                          row.authoring as
                            | { assignedSlot?: { familyKey?: string } }
                            | null
                            | undefined
                        )?.assignedSlot?.familyKey,
                      ),
                    )
                    .filter(Boolean),
                ]),
              ],
              existingEntityIds: [
                ...new Set([
                  ...existingEntityIds,
                  ...rows.flatMap((row) => entityIdOf(row.draft)),
                ]),
              ],
              playerUses: playerUsesOf([
                ...othersCards,
                ...rows.map(({ draft }) => draft),
              ]),
              replacement: {
                round: round.round,
                firstOrdinal: round.firstOrdinal,
                slotIndexes: round.slotIndexes,
              },
            }),
          );
          rows = await this.rows(job.jobId);
          if (!roundRows().length) {
            stoppedBy ??= 'generation';
            break;
          }
          await this.jobs.checkpoint({
            jobId: job.jobId,
            leaseEpoch: job.leaseEpoch,
            stage: 'generated',
            details: { candidateCount: rows.length },
          });
        }
        resuming = false;
        if (!(await evaluate(round.firstOrdinal))) return;
      }
      rows = await this.rows(job.jobId);
      if (cameShort) stoppedBy ??= 'used_up';
      const shortfall = shortfallOf(rows, expectedCount, stoppedBy);
      // Every surviving candidate still requires authoritative human approval.
      await this.endInReview({
        jobId: job.jobId,
        leaseEpoch: job.leaseEpoch,
        reason: 'PHASE_1C_EVALUATION_COMPLETE',
        ...(shortfall ? { shortfall } : {}),
      });
    } catch (error) {
      if (error instanceof LeaseLostError) throw error;
      if (error instanceof RuleConflictError) {
        // A configuration conflict will not resolve itself, so retrying only
        // burns attempts. It waits for a human to fix the profile, using the
        // existing await-review convention rather than a new job state.
        await this.endInReview({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          reason: error.message,
        });
        return;
      }
      if (error instanceof CreativePlannerError) {
        await this.endInReview({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          reason: `PLANNER_FAILURE: ${error.code} - ${error.message}`,
        });
        return;
      }
      if (
        error instanceof GenerationSpecValidationError ||
        error instanceof CandidateParseError
      ) {
        // This is a deterministic candidate schema or parser failure on the model's
        // output (or a preflight capability boundary), not a transient network or
        // ambiguous provider outcome. The provider has already billed, so retrying
        // the identical prompt would only burn budget or trigger an ambiguous
        // reconciliation halt on attempt 2. Fail closed deterministically.
        await this.jobs.fail(job.jobId, job.leaseEpoch, error.message);
        return;
      }
      if (error instanceof ProviderOutputTokensExhaustedError) {
        // The call completed and was settled at its reported cost; the same
        // request would exhaust the same ceiling. Fail closed — never retry,
        // never park as ambiguous — so the fix is a deliberate configuration
        // decision (reasoning effort / output allowance), not another spend.
        await this.jobs.fail(job.jobId, job.leaseEpoch, error.message);
        return;
      }
      if (error instanceof AmbiguousProviderOutcomeError) {
        // The job parks with its candidates in the review queue, so they are
        // given the plan the media stage would have written — plan only: no
        // search is spent while a provider outcome is still unsettled. A
        // failure here must not hide the outcome that parked the job.
        try {
          await this.planMedia(job, {
            enrich: false,
            firstOrdinal: replacing?.firstOrdinal,
          });
        } catch (planError) {
          if (planError instanceof LeaseLostError) throw planError;
        }
        const shortfall: JobShortfall | null = replacing
          ? shortfallOf(await this.rows(job.jobId), replacing.target, null)
          : null;
        await this.endInReview({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
          reason: error.message,
          stage: 'provider_outcome_ambiguous',
          ...(shortfall ? { shortfall } : {}),
        });
        return;
      }
      if (
        error instanceof BudgetExceededError ||
        error instanceof PricingUnavailableError
      ) {
        // A spent cap or a missing price refuses the next attempt as well, so
        // the job ends with that reason and the admin's next one starts.
        await this.jobs.fail(job.jobId, job.leaseEpoch, error.message);
        return;
      }
      await this.jobs.releaseForRetry(
        job.jobId,
        job.leaseEpoch,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  /**
   * Screens, fact checks, judges and finds the media of every candidate from
   * `firstOrdinal` on. Each step reads the row's own status, so a resumed job
   * walks past what is done. False when the job was cancelled on the way.
   */
  private async evaluateCandidates(
    job: LeasedJob,
    context: ReturnType<AuthoringContextService['resolve']>,
    generationSpec: GenerationSpecification | null,
    firstOrdinal: number,
  ): Promise<boolean> {
    let rows = await this.rows(job.jobId);
    if (await this.stopIfCancelled(job)) return false;
    // Screening intentionally sees the untouched historical corpus so
    // withheld/rejected subjects remain detectable as duplicates. The
    // generator only receives context.exemplars (the APPROVED-only view).
    const screenSession = this.screen.createSession?.({
      worldKey: job.worldKey,
      scopeKey: job.scopeKey,
      exemplars: context.historicalExemplars,
      mechanicProfile: context.mechanic,
    });

    await this.screen.loadHistoricalScope?.(
      {
        worldKey: job.worldKey,
        scopeKey: job.scopeKey,
      },
      screenSession,
    );
    // خمّن المخفي: every animal is screened against the World's published
    // ones, which no Scope inventory holds.
    if (job.mechanicKey === QASSA_ATHAR_SLUG) {
      await this.screen.loadQassaAtharWorld?.(
        { worldKey: job.worldKey, scopeKey: job.scopeKey },
        screenSession,
      );
    }
    if (screenSession) {
      this.screen.beginBatch(context.historicalExemplars, context.mechanic, {
        scopeKey: job.scopeKey,
        worldKey: job.worldKey,
        session: screenSession,
      });
    } else {
      this.screen.beginBatch(context.historicalExemplars, context.mechanic);
    }
    // The job's own candidates are compared as a batch, never as history.
    if (screenSession) {
      screenSession.historicalRecords = screenSession.historicalRecords.filter(
        (record) => record.jobId !== job.jobId,
      );
    }
    const needsScreening = (row: EngineCandidateDocument) =>
      row.status === 'generated' ||
      (row.status === 'screened_pass' &&
        hasIncompleteHistoricalVerification(row.findings));
    // The ones already standing, from before a crash or an earlier round,
    // so a repeat of one is seen.
    const standing = rows.filter(
      (row) => !isDropped(row) && !needsScreening(row),
    );
    if (standing.length) {
      this.screen.seedBatch(standing, {
        scopeKey: job.scopeKey,
        worldKey: job.worldKey,
        mechanicKey: job.mechanicKey,
        session: screenSession,
      });
    }
    for (const row of rows) {
      if (!needsScreening(row)) continue;

      const assignedFamilyKey = (
        row.authoring as { assignedSlot?: { familyKey?: string } } | undefined
      )?.assignedSlot?.familyKey;
      const compliance = assignedFamilyKey
        ? evaluateFamilyCompliance({
            assignedFamilyKey,
            draft: row.draft ?? {},
            authoring: row.authoring,
          })
        : null;
      const authoringWithCompliance = compliance
        ? {
            ...(row.authoring ?? {}),
            familyCompliance: compliance,
          }
        : row.authoring;

      const result = this.screen.screen(
        row.draft ?? {},
        authoringWithCompliance,
        {
          candidateId: row.candidateId ?? String(row._id),
          scopeKey: job.scopeKey,
          worldKey: job.worldKey,
          mechanicKey: job.mechanicKey,
          session: screenSession,
          beingWritten: true,
        },
      );

      await this.updateCandidate(job, String(row._id), {
        status: result.passed ? 'screened_pass' : 'screened_reject',
        findings: result.findings,
        ...(compliance
          ? {
              authoring: authoringWithCompliance,
            }
          : {}),
      });
    }
    await this.jobs.checkpoint({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      stage: 'screened',
    });

    rows = await this.rows(job.jobId);
    for (const row of rows) {
      if (row.status === 'screened_reject' || row.compatibilityEvaluation) {
        continue;
      }
      const result = this.compatibility.evaluate({
        mechanicKey: job.mechanicKey,
        draft: row.draft ?? {},
      });
      await this.updateCandidate(job, String(row._id), {
        compatibilityEvaluation: result,
        ...(result.preDraft.blockers.length
          ? { status: 'screened_reject' }
          : {}),
      });
    }

    // A Bomb question without its picture is dropped, so its picture is found
    // and checked before anything is paid for its facts or its judgement.
    if (this.findsPicturesFirst(job)) {
      await this.planMedia(job, { firstOrdinal, beforeFacts: true });
      if (await this.stopIfCancelled(job)) return false;
    }

    // The judge only advises (135 of the 155 it rejected were approved), so
    // it runs beside the fact check and neither waits for the other.
    rows = await this.rows(job.jobId);
    const stages = await Promise.allSettled([
      this.verifyFacts(job, context, rows),
      this.judgeCandidates(job, context, generationSpec, rows),
    ]);
    for (const stage of stages) {
      if (stage.status === 'rejected') throw stage.reason;
    }
    if (await this.stopIfCancelled(job)) return false;
    await this.jobs.checkpoint({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      stage: 'verified',
    });

    await this.jobs.checkpoint({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      stage: 'compatibility_checked',
    });

    rows = await this.rows(job.jobId);
    for (const row of rows) {
      // Unsupported/unresolved facts and advisory judge rejections are not
      // automatic rejects; make their required human handoff explicit.
      if (row.status !== 'screened_pass') continue;
      await this.updateCandidate(job, String(row._id), {
        status: 'awaiting_review',
      });
    }
    await this.jobs.checkpoint({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      stage: 'judged',
    });
    await this.planMedia(job, { firstOrdinal });
    return true;
  }

  private findsPicturesFirst(job: LeasedJob): boolean {
    return (
      job.mechanicKey === BOMB_SLUG &&
      resolveEngineMediaFlags(this.config).enrichment &&
      Boolean(this.mediaEnrichment?.isAvailable())
    );
  }

  /**
   * Checks each question's claims, several questions at a time. A
   * contradicted one is blocked. Each row is one task's alone to write.
   */
  private async verifyFacts(
    job: LeasedJob,
    context: ReturnType<AuthoringContextService['resolve']>,
    rows: CandidateRow[],
  ): Promise<void> {
    const unchecked = rows.filter(
      (row) => row.status === 'screened_pass' && !row.factVerification,
    );
    if (!unchecked.length) return;
    const startedReads = new Set(
      await this.budget.reservationIds(job.jobId, 'fact_assessment'),
    );
    const startedAt = Date.now();
    const checkOne = async (row: CandidateRow) => {
      if (await this.jobs.isCancellationRequested(job.jobId)) return;
      // An answer taken from a dataset record is checked against that record,
      // not searched for again: its two sources are the evidence. So is an
      // FC card question, against the stored card it shows.
      // A لا تحرقها dish is checked card by card against the verified
      // record it was drawn from (`la-tahriqha-dishes.ts`).
      // An item the engine composed whole is settled by its composer.
      // "The animal pictured is X" is the picture's to settle, not the
      // web's: for a match question on a retrieved picture such a claim is
      // recorded as settled by the vision check and never searched for.
      const claims = splitPictureIdentityClaims(row, {
        worldKey: job.worldKey,
      });
      // «خمّن المخفي»: the legs of a bird or a horse follow from its class.
      const legs = splitOrdinaryLegs(row.draft, claims.web);
      const result =
        this.sourcedNumbers?.verify(row) ??
        (await this.songLengths?.verify(row)) ??
        (await this.fcCards?.verify(row)) ??
        this.dishRecords().verify(row) ??
        // Each clue was read against the place's own article when written.
        this.travelPlaces?.verify(row) ??
        this.laqathaFilms?.verify(row) ??
        verifyComposedVisualCandidate(row) ??
        verifyBankDirectCandidate({
          authoring: row.authoring,
          factualClaims: row.factualClaims,
          families: context.canonicalFamilies?.families,
        }) ??
        withPictureSettledClaims(
          withRuleSettledClaims(
            await this.facts.verify(legs.web, {
              jobId: job.jobId,
              candidateId: row.candidateId ?? String(row._id),
              question: factQuestionOf(row.draft),
              startedReads,
              checked: row.factProgress,
              onChecked: (factProgress) =>
                this.updateCandidate(job, String(row._id), { factProgress }),
            }),
            legs.settled,
          ),
          claims.settled,
          legs.web.length,
        );
      await this.updateCandidate(job, String(row._id), {
        factVerification: result,
        ...(legs.web.length ? { factProgress: [] } : {}),
        ...(result.state === 'CONTRADICTED' ? { status: 'fact_blocked' } : {}),
      });
    };
    await runPool(
      unchecked.map((row) => () => checkOne(row)),
      candidateConcurrency(this.config),
    );
    this.logStage(job, 'facts', startedAt, { questions: unchecked.length });
  }

  /**
   * Stores the judge's scores. Whatever goes wrong with a judgement is stored
   * in its place: the question goes to the person unjudged, and the job goes
   * on. The status is the fact check's to write, not this method's.
   */
  private async judgeCandidates(
    job: LeasedJob,
    context: ReturnType<AuthoringContextService['resolve']>,
    generationSpec: GenerationSpecification | null,
    rows: CandidateRow[],
  ): Promise<void> {
    const priorReservations = await this.budget.reservationIds(
      job.jobId,
      'quality',
    );
    const judgeOne = async (row: CandidateRow) => {
      if (await this.jobs.isCancellationRequested(job.jobId)) return;
      let evaluation: unknown;
      // A Bomb question already holds the picture found for it. The judge
      // reads words: it is asked about the card as it was written.
      const foundPicture =
        this.findsPicturesFirst(job) &&
        draftCarriesImage(row.draft) &&
        !isBombTextCard({
          mechanicKey: job.mechanicKey,
          familyModality: familyModalityOf(row.authoring),
        });
      const draft = { ...row.draft };
      if (foundPicture) delete draft.media;
      if (
        priorReservations.some((reservationId) =>
          reservationId.includes(`:quality:${row.candidateId}:`),
        )
      ) {
        evaluation = { error: 'QUALITY_OUTCOME_REQUIRES_RECONCILIATION' };
      } else {
        try {
          evaluation = await this.quality.judge({
            jobId: job.jobId,
            candidateId: row.candidateId,
            attempt: job.attempts,
            draft,
            claims: row.factualClaims ?? [],
            context,
            ...(generationSpec ? { generationSpec } : {}),
            // A picture question reaches the judge without its picture, not
            // yet found or left out above. Told so, it judges the
            // card as it will be played instead of rejecting it as text-only.
            media: {
              picturePlanned:
                expectsGameplayPicture({
                  mechanicKey: job.mechanicKey,
                  scopeKey: job.scopeKey,
                  familyModality: familyModalityOf(row.authoring),
                }) &&
                (foundPicture || !draftCarriesImage(row.draft)),
            },
          });
        } catch (error) {
          evaluation = this.judgementFailure(job, row, error);
        }
      }
      await this.updateCandidate(job, String(row._id), {
        qualityEvaluation: evaluation,
      });
    };
    const [first, ...rest] = rows.filter((row) => this.mayJudge(row));
    if (!first) return;
    const startedAt = Date.now();
    // The first judgement writes the prompt cache the others read.
    await judgeOne(first);
    await runPool(
      rest.map((row) => () => judgeOne(row)),
      candidateConcurrency(this.config),
    );
    this.logStage(job, 'judge', startedAt, { questions: rest.length + 1 });
  }

  private judgementFailure(
    job: LeasedJob,
    row: EngineCandidateDocument,
    error: unknown,
  ): { error: string; evidence?: unknown } {
    if (error instanceof LeaseLostError) throw error;
    if (
      error instanceof BudgetExceededError ||
      error instanceof PricingUnavailableError
    ) {
      return { error: 'QUALITY_BUDGET_UNAVAILABLE' };
    }
    if (error instanceof QualityJudgeParseError) return { error: error.code };
    if (error instanceof ProviderOutputTokensExhaustedError) {
      return {
        error: PROVIDER_OUTPUT_TOKENS_EXHAUSTED,
        evidence: error.evidence,
      };
    }
    this.logger.warn({
      event: 'engine_quality_judge_failed',
      jobId: job.jobId,
      candidateId: row.candidateId,
      message: error instanceof Error ? error.message : String(error),
    });
    return {
      error:
        error instanceof AmbiguousProviderOutcomeError
          ? 'QUALITY_OUTCOME_REQUIRES_RECONCILIATION'
          : 'QUALITY_JUDGE_FAILED',
    };
  }

  /**
   * One round's paid call. The batch it adds to is already good, so nothing
   * that goes wrong here may fail the job: it stops the rounds instead, and
   * the job ends by saying how far it got. Only a lost lease is passed on.
   */
  private async writeReplacements(
    job: LeasedJob,
    write: () => Promise<void>,
  ): Promise<ReplacementStop | null> {
    try {
      await write();
      return null;
    } catch (error) {
      if (error instanceof LeaseLostError) throw error;
      this.logger.warn({
        event: 'engine_replacement_round_stopped',
        jobId: job.jobId,
        message: error instanceof Error ? error.message : String(error),
      });
      return error instanceof BudgetExceededError ||
        error instanceof PricingUnavailableError
        ? 'budget'
        : error instanceof CandidateParseError &&
            (error.code === FIRST_NOTE_SONGS_EXHAUSTED ||
              error.code === 'SONG_SOUND_SONGS_EXHAUSTED')
          ? 'used_up'
          : error instanceof CandidateParseError &&
              error.code === 'SONG_SOUND_STORE_INCOMPLETE'
            ? 'service_down'
            : 'generation';
    }
  }

  /**
   * The spent search service this batch needs, from its live balance. Without
   * the credit check wired only a recent refusal is known.
   */
  private async spentSearchService(
    batch: CreditCheckBatch,
  ): Promise<'serper' | 'brave' | null> {
    if (this.credits) return this.credits.spentSearchService(batch);
    if (
      serperCreditsExhausted(
        this.config?.get<string>(ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY),
      )
    )
      return 'serper';
    return braveSearchEnabled(this.config) &&
      braveCreditsExhausted(
        this.config?.get<string>(ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY),
      )
      ? 'brave'
      : null;
  }

  private async stopIfCancelled(job: LeasedJob): Promise<boolean> {
    if (!(await this.jobs.isCancellationRequested(job.jobId))) return false;
    await this.jobs.cancelLeased(job.jobId, job.leaseEpoch);
    return true;
  }

  private rows(jobId: string) {
    return this.candidates.find({ jobId }).sort({ ordinal: 1 }).lean().exec();
  }

  private mayJudge(row: EngineCandidateDocument): boolean {
    const facts = row.factVerification as {
      state?: string;
      claims?: Array<{ reason?: string }>;
    } | null;
    const compatibility = row.compatibilityEvaluation as {
      preDraft?: { blockers?: unknown[] };
    } | null;
    // An item the engine drew is its picture, and `colour-hue` / `voice-mimic`
    // items depend on the retrieved image's measured colour or uploaded audio
    // clip: a text-only judge cannot see the picture or hear the audio and
    // would reject valid items before media enrichment runs.
    if (
      (row.authoring as { composedVisual?: unknown } | null)?.composedVisual
    ) {
      return false;
    }
    if (
      (row.authoring as { bankDirect?: unknown } | null)?.bankDirect === true
    ) {
      return false;
    }
    const closestMode = (
      row.draft as {
        mechanicPayload?: { closestSlider?: { mode?: unknown } };
      } | null
    )?.mechanicPayload?.closestSlider?.mode;
    if (closestMode === 'colour-hue' || closestMode === 'voice-mimic') {
      return false;
    }
    // القطها: two calls of its own read its clues, one of them as a player.
    if ((row.authoring as { laqathaFilm?: unknown } | null)?.laqathaFilm) {
      return false;
    }
    // رسالة من المسافر: a photo to describe and a point on a map. Every place
    // has the same prompt, so a judge of questions has nothing to read.
    if (
      (row.draft as { answerPayload?: { mode?: unknown } } | null)
        ?.answerPayload?.mode === 'travel_call'
    ) {
      return false;
    }
    // خمّن المخفي: an animal record, not a question. Each value was fact
    // checked and the record screened against the World; a question judge
    // has nothing to read and the reviewer judges the record itself.
    if (
      (row.draft as { mechanicPayload?: { variant?: unknown } } | null)
        ?.mechanicPayload?.variant === QASSA_ATHAR_PAYLOAD_VARIANT
    ) {
      return false;
    }
    // The fact check runs beside the judge, so on a first run nothing is known
    // yet. A resumed job does know, and pays for no judgement of a question
    // its facts already stopped, or whose search failed.
    const retrievalFailed = (facts?.claims ?? []).some(
      (claim) => claim.reason === 'RETRIEVAL_FAILED',
    );
    const isFactStateEligible =
      !facts?.state ||
      facts.state === 'SUPPORTED' ||
      (facts.state === 'UNRESOLVED' && !retrievalFailed);
    return (
      row.status === 'screened_pass' &&
      isFactStateEligible &&
      !compatibility?.preDraft?.blockers?.length &&
      !row.qualityEvaluation
    );
  }

  /**
   * Media planning for the candidates that survived (§30.22 decision 2, step 6).
   *
   * Only survivors: media is the expensive part of authoring, and a candidate
   * the free checks already rejected must never cost anything. The flags are
   * resolved fail-closed, so a missing ConfigService plans nothing rather than
   * authorizing a call.
   *
   * Planning itself contacts nobody: it records which slots this target
   * requires, and why each unfilled one is unfilled — which turns the readiness
   * gate's "no plan entry" into a sentence that names the next action. When
   * image discovery is switched on, the awaited image slots are then filled
   * with a found image, still awaiting a person's review.
   *
   * `beforeFacts` is the Bomb's early pass: only the questions still on their
   * way to the fact check, and only the picture the engine must retrieve. The
   * full pass afterwards finds those slots filled and leaves them alone.
   */
  private async planMedia(
    job: LeasedJob,
    {
      enrich = true,
      firstOrdinal = 0,
      beforeFacts = false,
    }: {
      enrich?: boolean;
      firstOrdinal?: number;
      beforeFacts?: boolean;
    } = {},
  ): Promise<void> {
    const flags = resolveEngineMediaFlags(this.config);
    // Real-photo picture questions (`photographOnly`) across the batch:
    // which animals each family already has, and which files are taken.
    const subjectsSeen = new Set<string>();
    const filesSeen = new Set<string>();
    const sourcesSeen: string[] = [];
    // The addresses questions are taking right now: address → question.
    const sourcesHeld = new Map<string, string>();
    // Only once the engine could have looked: with enrichment off the
    // misconfiguration is what needs fixing, not every question.
    const enrichmentLive =
      enrich &&
      flags.enrichment &&
      Boolean(this.mediaEnrichment?.isAvailable());
    const parksMissingMedia =
      enrichmentLive ||
      (enrich &&
        flags.enrichment &&
        job.mechanicKey === ODD_PIECE_SLUG &&
        Boolean(this.oddPieceMedia));
    // An earlier batch of this job is settled, and only counts: its clips
    // on their way and its suggestions must not be planned over. So does a
    // question the early pass has nothing to find for.
    const onlyCounts = (row: CandidateRow) =>
      row.ordinal < firstOrdinal ||
      (beforeFacts && !this.awaitsPicture(job, row));
    const planRow = async (row: CandidateRow): Promise<void> => {
      if (onlyCounts(row)) {
        const earlier = isDropped(row)
          ? null
          : (realPhotoPictureOf(row.authoring) ??
            (isRealPictureQuestion(row.authoring) ? { subjectKey: '' } : null));
        if (!earlier) return;
        const files = attachedFilesOf(
          (row.mediaPlan ?? []) as unknown as CandidateMediaSlot[],
        );
        if (earlier.subjectKey) subjectsSeen.add(earlier.subjectKey);
        for (const sha of files.sha256s) filesSeen.add(sha);
        sourcesSeen.push(...files.sources);
        return;
      }
      // Every status the review queue lists gets its plan. Planning is free,
      // and a reviewable row without one reads "no media record yet" with no
      // way forward: a contradicted fact check (`fact_blocked`) or a job that
      // stopped before this stage (`screened_pass`) is still shown, and still
      // needs its picture once a person overrules the block.
      if (!MEDIA_PLANNABLE_STATUSES.has(String(row.status))) return;
      if (beforeFacts && (await this.jobs.isCancellationRequested(job.jobId)))
        return;
      // Discovery costs searches and vision checks, so it stays with the
      // survivors, exactly as before.
      // An item the engine composed has its picture already, or never needs
      // one, unless it names a photo to look for (its `mediaIntent`).
      const composedWhole =
        isEngineComposed(row.authoring) &&
        !(row.authoring as { mediaIntent?: unknown }).mediaIntent;
      const mayEnrich =
        enrich &&
        (beforeFacts || row.status === 'awaiting_review') &&
        !composedWhole;
      const target = {
        mechanicKey: job.mechanicKey,
        scopeKey: job.scopeKey,
        // An image family is asked for a picture even where its mechanic
        // declares no slot — اقرأ خصمك and مين أقرب declare none.
        familyModality: familyModalityOf(row.authoring),
        imageAcquisition: familyImageAcquisitionOf(row.authoring),
      };
      const outcome = planCandidateMedia({
        ...target,
        // Stored as Mixed, so Mongoose hands back an index signature. The
        // planner reads it defensively and rewrites only what the registry
        // declares, which is what makes this cast safe rather than hopeful.
        mediaPlan: (row.mediaPlan ?? null) as unknown as
          readonly CandidateMediaSlot[] | null,
        flags,
        acquisitionHeld: !mayEnrich,
      });
      // Ungoverned candidates are left byte-identical: a plan entry is itself
      // what makes a candidate media-governed, so writing one would gate a text
      // question's approval on media nobody requires.
      if (!outcome.governed) return;
      const stored = Array.isArray(row.mediaPlan)
        ? (row.mediaPlan as unknown as CandidateMediaSlot[])
        : [];
      const realPhoto = enrichmentLive
        ? realPhotoPictureOf(row.authoring)
        : null;
      // The same animal twice in one family (animals prod-1: the sea turtle
      // in marine): the later one is parked before a search is spent on it.
      if (realPhoto?.subjectKey) {
        if (subjectsSeen.has(realPhoto.subjectKey)) {
          await this.parkCandidate(
            job,
            row,
            PICTURE_SUBJECT_REPEATED_IN_BATCH,
            `another question of this family in the batch is already about ${realPhoto.subjectKey.split(':').slice(1).join(':')}`,
          );
          return;
        }
      }
      const changes: Record<string, unknown> = outcome.mediaPlan
        ? { mediaPlan: outcome.mediaPlan }
        : {};

      const oddPieceIntent = ((
        row.authoring as Record<string, unknown> | undefined
      )?.oddPieceMediaIntent ??
        (row.draft as Record<string, unknown> | undefined)
          ?.oddPieceMediaIntent) as OddPieceMediaIntent | undefined;

      if (
        mayEnrich &&
        job.mechanicKey === ODD_PIECE_SLUG &&
        flags.enrichment &&
        this.oddPieceMedia &&
        oddPieceIntent &&
        typeof oddPieceIntent.targetSearchQuery === 'string'
      ) {
        await this.jobs.renew({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
        });
        const enriched = await this.oddPieceMedia.enrichCandidate({
          candidateId: String(row._id),
          jobId: job.jobId,
          scopeKey: job.scopeKey,
          mediaPlan: outcome.mediaPlan ?? stored,
          mediaReviewRevision:
            typeof row.mediaReviewRevision === 'number'
              ? row.mediaReviewRevision
              : 0,
          intent: oddPieceIntent,
        });
        if (enriched.changed) {
          Object.assign(changes, {
            mediaPlan: enriched.mediaPlan,
            ...enriched.draftSetPatch,
          });
        }
      } else if (
        mayEnrich &&
        flags.enrichment &&
        this.mediaEnrichment?.isAvailable() &&
        // Found by the early pass: nothing is left to look for.
        !(
          this.findsPicturesFirst(job) &&
          (outcome.mediaPlan ?? stored).every((slot) => slot.asset?.url)
        )
      ) {
        // A search and a download per candidate is seconds, not milliseconds.
        await this.jobs.renew({
          jobId: job.jobId,
          leaseEpoch: job.leaseEpoch,
        });
        const slider = (
          row.draft as {
            mechanicPayload?: {
              closestSlider?: {
                mode?: string;
                clipKind?: 'speech' | 'sound-effect';
                characterOrSource?: string;
                referenceTranscript?: string;
              };
            };
          } | null
        )?.mechanicPayload?.closestSlider;
        const request: MediaEnrichmentInput = {
          mechanicKey: job.mechanicKey,
          scopeKey: job.scopeKey,
          authoring: row.authoring ?? null,
          mediaPlan: outcome.mediaPlan ?? stored,
          mediaReviewRevision: row.mediaReviewRevision ?? null,
          ...((realPhoto || isRealPictureQuestion(row.authoring)) &&
          sourcesSeen.length
            ? { excludeSourceUrls: [...sourcesSeen] }
            : {}),
          ...(realPhoto || isRealPictureQuestion(row.authoring)
            ? {
                claimSources: (urls: readonly string[]) => {
                  const id = String(row._id);
                  if (urls.some((url) => (sourcesHeld.get(url) ?? id) !== id))
                    return false;
                  for (const url of urls) sourcesHeld.set(url, id);
                  return true;
                },
                releaseSources: (urls: readonly string[]) => {
                  for (const url of urls) sourcesHeld.delete(url);
                },
              }
            : {}),
          check: {
            jobId: job.jobId,
            candidateId: String(row.candidateId ?? row._id),
            question: questionTextOf(row.draft),
            acceptedAnswers: isRealPictureQuestion(row.authoring)
              ? realPictureAnswersOf(row.draft)
              : acceptedAnswersOf(row.draft),
            ...(slider?.mode === 'voice-mimic'
              ? {
                  voiceMimic: {
                    clipKind:
                      slider.clipKind === 'sound-effect'
                        ? 'sound-effect'
                        : 'speech',
                    characterOrSource: slider.characterOrSource ?? '',
                    ...(slider.referenceTranscript
                      ? { referenceTranscript: slider.referenceTranscript }
                      : {}),
                  },
                }
              : {}),
          },
        };
        const requirements = resolveMediaRequirements(target);
        const missingAfter = (set: Record<string, unknown>) =>
          missingRequiredMedia(
            (set.mediaPlan ??
              request.mediaPlan) as readonly CandidateMediaSlot[],
            requirements,
          );
        const enriched = await this.mediaEnrichment.enrich(request);
        Object.assign(changes, enriched.set);
        // One more look, further down the same results, before the question
        // is given up on (owner, 2026-12-16).
        const missing = missingAfter(enriched.set);
        if (missing && isWorthSecondTry(missing.failureReason)) {
          const again = await this.mediaEnrichment.enrich({
            ...request,
            mediaPlan: (enriched.set.mediaPlan ??
              request.mediaPlan) as readonly CandidateMediaSlot[],
            mediaReviewRevision: (enriched.set.mediaReviewRevision ??
              request.mediaReviewRevision) as number | null,
            retryAfter: enriched.tried ?? [],
          });
          if (!missingAfter(again.set)) Object.assign(changes, again.set);
        }
      }

      const finalPlan = (
        Array.isArray(changes.mediaPlan) ? changes.mediaPlan : stored
      ) as CandidateMediaSlot[];
      // A question with no picture or no sound is no question (D-020): it is
      // parked with the slot's reason instead of reaching a person, whatever
      // its challenge.
      const missing = parksMissingMedia
        ? missingRequiredMedia(finalPlan, resolveMediaRequirements(target))
        : null;
      if (missing) {
        await this.parkCandidate(
          job,
          row,
          missing.mediaType === 'audio'
            ? AUDIO_REQUIRED_NOT_FOUND
            : PICTURE_REQUIRED_NOT_FOUND,
          `no ${missing.mediaType === 'audio' ? 'sound' : 'picture'} for ${missing.slotKey} (${missing.failureReason})`,
          changes,
        );
        return;
      }

      // A real picture (`realPicture`) is one question's too: two subjects of
      // one batch can find the same file.
      if (
        realPhoto ||
        (enrichmentLive && isRealPictureQuestion(row.authoring))
      ) {
        const files = attachedFilesOf(finalPlan);
        if (files.sha256s.some((sha) => filesSeen.has(sha))) {
          await this.parkCandidate(
            job,
            row,
            PICTURE_FILE_REPEATED_IN_BATCH,
            'the same picture file is already attached to another question of the batch',
            changes,
          );
          return;
        }
        // Counted once it stands: an animal whose first question found no
        // picture still gets its second.
        if (realPhoto?.subjectKey) subjectsSeen.add(realPhoto.subjectKey);
        for (const sha of files.sha256s) filesSeen.add(sha);
        sourcesSeen.push(...files.sources);
      }

      if (Object.keys(changes).length === 0) return;
      await this.updateCandidate(job, String(row._id), changes);
    };
    const rows = await this.rows(job.jobId);
    // What is settled already is counted first: it costs nothing, and the
    // others must know of it before they look.
    const settled = rows.filter((row) => onlyCounts(row));
    for (const row of settled) await planRow(row);
    // Questions of one family about the same animal take their turn in order,
    // as one task: the second is looked for only when the first found nothing.
    // No other two share more than a file, and each file is claimed by one.
    const turns = new Map<string, CandidateRow[]>();
    for (const row of rows) {
      if (onlyCounts(row)) continue;
      const turn =
        realPhotoPictureOf(row.authoring)?.subjectKey || `row:${row._id}`;
      turns.set(turn, [...(turns.get(turn) ?? []), row]);
    }
    const startedAt = Date.now();
    await runPool(
      [...turns.values()].map((turn) => async () => {
        for (const row of turn) await planRow(row);
      }),
      candidateConcurrency(this.config),
    );
    this.logStage(job, beforeFacts ? 'pictures-first' : 'media', startedAt, {
      questions: rows.length - settled.length,
    });
    // A plan-only pass is not the media stage, and must not mark it done.
    if (!enrich || beforeFacts) return;
    await this.jobs.checkpoint({
      jobId: job.jobId,
      leaseEpoch: job.leaseEpoch,
      stage: 'media_enriched',
    });
  }

  /** One line per stage, so a slow batch can be read from the logs. */
  private logStage(
    job: LeasedJob,
    stage: string,
    startedAt: number,
    counts: Record<string, number>,
  ): void {
    this.logger.log({
      event: 'engine_stage_timing',
      jobId: job.jobId,
      mechanicKey: job.mechanicKey,
      stage,
      ms: Date.now() - startedAt,
      ...counts,
    });
  }

  /** Whether this question still needs a picture the engine must retrieve. */
  private awaitsPicture(job: LeasedJob, row: CandidateRow): boolean {
    if (row.status !== 'screened_pass' || isEngineComposed(row.authoring))
      return false;
    const target = {
      mechanicKey: job.mechanicKey,
      scopeKey: job.scopeKey,
      familyModality: familyModalityOf(row.authoring),
      imageAcquisition: familyImageAcquisitionOf(row.authoring),
    };
    if (isBombTextCard(target)) return false;
    const plan = (row.mediaPlan ?? []) as unknown as CandidateMediaSlot[];
    return resolveMediaRequirements(target).some(
      ({ slotKey, required, mediaType, acquisition }) =>
        required &&
        mediaType === 'image' &&
        acquisition.includes('retrieve') &&
        !plan.some((slot) => slot.slotKey === slotKey && slot.asset?.url),
    );
  }

  /**
   * Takes a question out of the review queue with its reason, as a blocking finding beside the ones it already had.
   */
  private async parkCandidate(
    job: LeasedJob,
    row: { _id: unknown; findings?: unknown },
    code: string,
    message: string,
    changes: Record<string, unknown> = {},
  ): Promise<void> {
    const findings = Array.isArray(row.findings) ? row.findings : [];
    await this.updateCandidate(job, String(row._id), {
      ...changes,
      status: 'screened_reject',
      failureReason: `${code}: ${message}`,
      findings: [...findings, { code, severity: 'blocking', message }],
    });
  }

  private async updateCandidate(
    job: LeasedJob,
    id: string,
    changes: Record<string, unknown>,
  ): Promise<void> {
    await this.recordRunNotes(job.jobId);
    if (!(await this.jobs.holdsLease(job.jobId, job.leaseEpoch))) {
      throw new LeaseLostError(job.jobId, job.leaseEpoch);
    }
    const result = await this.candidates
      .updateOne(
        {
          _id: id,
          jobId: job.jobId,
          writeEpoch: { $lte: job.leaseEpoch },
        },
        { $set: { ...changes, writeEpoch: job.leaseEpoch } },
      )
      .exec();
    if (result.matchedCount !== 1) {
      throw new LeaseLostError(job.jobId, job.leaseEpoch);
    }
  }
}

/** Whether the latest batch lost questions, and only to a service being down. */
function nothingButServiceFailures(
  rows: readonly EngineCandidateDocument[],
  firstOrdinal: number,
): boolean {
  const dropped = rows.filter(
    (row) => row.ordinal >= firstOrdinal && isDropped(row),
  );
  return (
    dropped.length > 0 &&
    dropped.every((row) => dropReasonOf(row) === 'service_down')
  );
}

function entityIdOf(draft: unknown): string[] {
  const entityId = (draft as { metadata?: { entityId?: unknown } } | null)
    ?.metadata?.entityId;
  return typeof entityId === 'string' && entityId ? [entityId] : [];
}

/** The question as players will read it, for a model that is shown its image. */
function questionTextOf(draft: unknown): string {
  const prompt = (draft as { prompt?: unknown } | null | undefined)?.prompt;
  if (typeof prompt === 'string') return prompt;
  const localized = prompt as { ar?: unknown; en?: unknown } | undefined;
  return [localized?.ar, localized?.en]
    .filter((text): text is string => typeof text === 'string' && !!text.trim())
    .join(' / ');
}

function acceptedAnswersOf(draft: unknown): string[] {
  const answers = (
    draft as { answerPayload?: { acceptedAnswers?: unknown } } | null
  )?.answerPayload?.acceptedAnswers;
  const words = travelCallAnswers(draft);
  if (words.length) return words;
  return Array.isArray(answers)
    ? answers.filter((answer): answer is string => typeof answer === 'string')
    : [];
}

/**
 * A real picture is held to its answer, so a choice must name the right option:
 * without it the look was told "none given" and could not tell Mars from Earth
 * (kashkool `earth-or-mars`, trial 2026-12-30).
 */
function realPictureAnswersOf(draft: unknown): string[] {
  const answers = acceptedAnswersOf(draft);
  if (answers.length) return answers;
  const payload = (
    draft as {
      answerPayload?: { options?: unknown; correctOptionId?: unknown };
    } | null
  )?.answerPayload;
  const options = Array.isArray(payload?.options)
    ? (payload.options as { id?: unknown; label?: unknown }[])
    : [];
  const label = options.find(({ id }) => id === payload?.correctOptionId)
    ?.label as string | { ar?: unknown; en?: unknown } | undefined;
  return (typeof label === 'string' ? [label] : [label?.ar, label?.en]).filter(
    (text): text is string => typeof text === 'string' && !!text.trim(),
  );
}

/** Whether the draft already carries an image asset (a re-judged candidate). */
function draftCarriesImage(draft: unknown): boolean {
  const assets = (draft as { media?: { assets?: unknown } } | null | undefined)
    ?.media?.assets;
  return (
    Array.isArray(assets) &&
    assets.some(
      (asset) =>
        typeof (asset as { url?: unknown } | null)?.url === 'string' &&
        !!(asset as { url: string }).url.trim(),
    )
  );
}

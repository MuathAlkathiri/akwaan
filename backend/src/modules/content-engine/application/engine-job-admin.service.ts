import {
  isVariantPausedFor,
  type CanonicalFamily,
  isFamilyPausedFor,
} from '../domain/canonical-family.types';
import { resolveBankGenerationModel } from '../domain/generation-specification';
import {
  SONG_SOUND_FAMILIES,
  YEAR_BY_EAR_VARIANT,
  isSongSoundFamily,
  isSongSoundSlot,
  isSoundOnlyFamily,
  pickTokens,
  type SongSoundFamilyKey,
} from '../domain/song-sound';
import { SongSoundQuestionService } from './song-sound-question.service';
import { LaqathaFilmService } from './laqatha-film.service';
import { SongFinderService } from './song-finder.service';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model } from 'mongoose';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import { toScopeView } from '../../world-content/application/world-content.mapper';
import { ScopeCompatibilityPolicy } from '../../world-content/domain/scope-compatibility.policy';
import {
  ANSWER_MODE_COMPATIBLE_ITEM_MODES,
  ChallengeAnswerMode,
  FIRST_NOTE_SLUG,
  LAQATHA_SLUG,
  MARHALA_CONSUMABLE_ITEM_MODES,
  MARHALA_SLUG,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import { WorldRepository } from '../../world-content/persistence/world.repository';
import {
  BudgetExceededError,
  CONTENT_ENGINE_ENABLED,
  ENGINE_AI_PROVIDER,
  ENGINE_FACT_ASSESSMENT_MODEL,
  ENGINE_LIVE_PROVIDER_ENABLED,
  microsToSar,
  PricingUnavailableError,
} from '../domain/content-engine.constants';
import {
  FACT_EVIDENCE_RETRIEVER,
  FactEvidenceRetriever,
} from '../domain/fact-verification.types';
import {
  RuleConflict,
  RuleConflictError,
  assertNoRuleConflicts,
} from '../domain/effective-rules';
import {
  GENERATION_SPEC_VERSION,
  GenerationSpecValidationError,
  GenerationSpecification,
  GeneratorAnswerMode,
  MAX_BATCH_GUIDANCE_LENGTH,
  MARHALA_REQUESTED_DIFFICULTIES,
  RYO_REQUESTED_DIFFICULTIES,
  RyoDifficultyTargets,
  RyoRequestedDifficulty,
  buildGenerationSpecification,
  computeGenerationPlanSeed,
  computePreflightPlanDigest,
  freezeGenerationSpecification,
  generatorAnswerModeFor,
  isGenerationSpecificationComplete,
  normalizeBatchGuidance,
  normalizeBatchIntentId,
  resolveMaxBatchSize,
  resolveOutputTokensPerCandidate,
  resolveReasoningEffort,
  resolveRequestedDifficulty,
  resolveRyoMixedDifficultyTargets,
  generationMaxOutputTokens,
  generationModelFor,
  validateTargetCount,
  type AutomaticBatch,
} from '../domain/generation-specification';
import {
  resolveCanonicalWorld,
  resolveCanonicalScope,
  resolveCanonicalChallengeType,
  resolveScopeInList,
  resolveWorldInList,
} from './authoring-target-resolver';
import {
  GenerationPlannerService,
  GenerationPlan,
} from './generation-planner.service';
import { OwnerTasteService, type BatchTaste } from './owner-taste.service';
import { HistoricalCoverageService } from './historical-coverage.service';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import {
  AuthoringContextService,
  AuthoringContextUnavailableError,
  ResolvedAuthoringContext,
} from './authoring-context.service';
import {
  composeGenerationPromptParts,
  estimateGenerationPromptTokens,
} from './candidate-generator.service';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { EngineJobQueueService } from './engine-job-queue.service';
import { EngineBudgetService } from './engine-budget.service';
import { GenerationJobService } from './generation-job.service';
import {
  DeterministicScreenService,
  type HistoricalContentRecord,
} from './deterministic-screen.service';
import { ComposedVisualService } from './composed-visual.service';
import { SourcedNumberQuestionService } from './sourced-number-question.service';
import { CreativePlannerError } from '../domain/creative-plan.types';
import {
  familyRoomLeft,
  type FamilyRoomLeft,
} from '../domain/family-room-left';
import { usedEntityIds } from '../domain/used-entities';
import {
  ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY,
  ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY,
} from '../domain/content-engine.constants';
import { braveSearchEnabled } from '../domain/engine-media-flags';
import { braveCreditsExhausted } from '../infrastructure/brave-rate-gate';
import { serperCreditsExhausted } from '../infrastructure/serper-http';
import type { CreditNotice } from '../domain/service-credits';
import {
  EngineCreditCheckService,
  estimatedSearches,
  type CreditCheckBatch,
} from './engine-credit-check.service';
import { SEARCH_CREDITS_EXHAUSTED } from '../domain/search-request-budget';
import {
  composedSlotCount,
  isComposedFamily,
  isFullyComposedPlan,
} from '../domain/composed-visuals';
import {
  QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
  estimateQualityJudgePromptTokens,
  qualityJudgeDraftAllowanceTokens,
} from './quality-judge.service';

export interface EngineAdminActor {
  actorId: string;
  actorEmail: string;
}

export interface PreflightRequest {
  mechanicKey: string;
  worldKey: string;
  scopeKey: string;
  targetCount: number;
  difficulty?: RyoRequestedDifficulty | string | null;
  batchGuidance?: string | null;
  /**
   * One intentional "New Batch" action, minted by the client and sent with
   * both Preflight and Submit. Part of the specification, so it shapes the
   * request identity, the creative-slot seed and the plan digest.
   */
  batchIntentId?: string | null;
  /**
   * The families this batch may draw from. Part of the specification, so it
   * shapes the request identity, the slot seed and the plan digest — send the
   * same value to Preflight and Submit or the plan drifts between them.
   */
  familyKeys?: string[] | null;
  /**
   * A batch the server starts by itself; see `AutomaticBatch`. Never on the
   * request DTOs, so no page can send it.
   */
  automatic?: AutomaticBatch | null;
}

export interface SubmitJobRequest extends PreflightRequest {
  planDigest?: string | null;
}

const BATCH_EXCEEDS_FAMILY_ROOM = 'BATCH_EXCEEDS_FAMILY_ROOM';
const BATCH_REPEATS_ONE_IDEA = 'BATCH_REPEATS_ONE_IDEA';
const ALL_FAMILIES_PAUSED = 'ALL_FAMILIES_PAUSED';
const ALL_FAMILIES_FULL = 'ALL_FAMILIES_FULL';
/** Automatic batches only, as `NO_FAMILIES` is: a manual one may repeat. */
const ALL_FAMILIES_USED_UP = 'ALL_FAMILIES_USED_UP';
const NO_FAMILIES = 'NO_FAMILIES';

/**
 * Every family that fits the chosen mechanic is paused (a product decision) or
 * full. Said before the owner submits, in plain Arabic, instead of letting a
 * fallback plan be priced and the job stop later on a raw planner error.
 */
class AllFamiliesUnavailableError extends Error {
  constructor(
    readonly code:
      | typeof ALL_FAMILIES_PAUSED
      | typeof ALL_FAMILIES_FULL
      | typeof ALL_FAMILIES_USED_UP
      | typeof NO_FAMILIES,
    message: string,
  ) {
    super(message);
    this.name = 'AllFamiliesUnavailableError';
  }
}

function describeUnavailableFamilies(
  details: Record<string, unknown> | undefined,
  rich: 'pausedFamilies' | 'fullFamilies' | 'usedUpFamilies',
  plain: 'pausedFamilyKeys' | 'fullFamilyKeys' | 'usedUpFamilyKeys',
): string {
  const richList = details?.[rich];
  if (Array.isArray(richList) && richList.length) {
    return (
      richList as Array<{ familyKey: string; name?: string; reason?: string }>
    )
      .map(
        (f) =>
          `${f.name ? `${f.name} (${f.familyKey})` : f.familyKey}${f.reason ? ` — ${f.reason}` : ''}`,
      )
      .join('؛ ');
  }
  const keys = details?.[plain];
  return Array.isArray(keys) ? keys.join('، ') : '';
}

const allFamiliesFull = (details?: Record<string, unknown>) =>
  new AllFamiliesUnavailableError(
    ALL_FAMILIES_FULL,
    `كل العوائل المناسبة لهذه الآلية في هذا السكوب ممتلئة، فما في مكان لأسئلة جديدة: ${describeUnavailableFamilies(details, 'fullFamilies', 'fullFamilyKeys')}. أضف قوالب أو عوائل قبل التوليد.`,
  );

const allFamiliesPaused = (details?: Record<string, unknown>) =>
  new AllFamiliesUnavailableError(
    ALL_FAMILIES_PAUSED,
    `كل العوائل المناسبة لهذه الآلية في هذا السكوب موقوفة بقرار منتج، فما يمكن توليد أسئلة لها الحين: ${describeUnavailableFamilies(details, 'pausedFamilies', 'pausedFamilyKeys')}. اختر آلية أو سكوب ثاني، أو افتح الإيقاف من قرار المنتج.`,
  );

/**
 * Why none of the families a person chose can be drawn: each is full or paused
 * (`null` when neither). The planner lists every paused family of the Scope,
 * so only the chosen ones are named.
 */
function chosenFamiliesUnavailable(
  details: Record<string, unknown> | undefined,
  chosen: readonly string[],
): AllFamiliesUnavailableError | null {
  const among = (rich: 'fullFamilies' | 'pausedFamilies') =>
    (
      (details?.[rich] ?? []) as Array<{ familyKey: string; name?: string }>
    ).filter((family) => chosen.includes(family.familyKey));
  const full = among('fullFamilies');
  if (full.length)
    return new AllFamiliesUnavailableError(
      ALL_FAMILIES_FULL,
      `العائلة اللي اخترتها ممتلئة، فكل أسئلتها معتمدة من قبل وما بقى لها مكان: ${describeUnavailableFamilies({ fullFamilies: full }, 'fullFamilies', 'fullFamilyKeys')}. أضف لها أسئلة أو اختر عائلة ثانية.`,
    );
  const paused = among('pausedFamilies');
  if (paused.length)
    return new AllFamiliesUnavailableError(
      ALL_FAMILIES_PAUSED,
      `العائلة اللي اخترتها موقوفة بقرار منتج، فما يمكن توليد أسئلة لها الحين: ${describeUnavailableFamilies({ pausedFamilies: paused }, 'pausedFamilies', 'pausedFamilyKeys')}. اختر عائلة ثانية، أو افتح الإيقاف من قرار المنتج.`,
    );
  return null;
}

/** Why an automatic batch has no family to draw from, read from the planner's error. */
function noFamilyForAutomaticBatch(details?: Record<string, unknown>) {
  const some = (key: string) =>
    Array.isArray(details?.[key]) && details[key].length > 0;
  if (some('usedUpFamilyKeys')) {
    return new AllFamiliesUnavailableError(
      ALL_FAMILIES_USED_UP,
      `كل العوائل المناسبة لهذه الآلية في هذا السكوب خلصت أسئلتها، وما بقى فيها شي ما انسأل قبل: ${describeUnavailableFamilies(details, 'usedUpFamilies', 'usedUpFamilyKeys')}. أضف لها أسئلة أو عوائل جديدة قبل التوليد.`,
    );
  }
  if (some('fullFamilyKeys')) return allFamiliesFull(details);
  if (some('pausedFamilyKeys')) return allFamiliesPaused(details);
  return new AllFamiliesUnavailableError(
    NO_FAMILIES,
    'ما فيه عوائل مناسبة لهذه الآلية في هذا السكوب، فما يمكن توليد أسئلة لها الحين. أضف عوائل قبل التوليد.',
  );
}

/** More questions were asked for than the Scope can give without repeating. */
class BatchTooBigError extends Error {
  constructor(
    readonly code:
      typeof BATCH_EXCEEDS_FAMILY_ROOM | typeof BATCH_REPEATS_ONE_IDEA,
    message: string,
    readonly maxTargetCount: number,
  ) {
    super(message);
    this.name = 'BatchTooBigError';
  }
}

const repeatsOneIdea = (details?: Record<string, unknown>) => {
  const fits = Number(details?.maxTargetCount ?? 0);
  const names = (
    (details?.families ?? []) as Array<{ familyKey: string; name?: string }>
  ).map((family) => family.name ?? family.familyKey);
  return new BatchTooBigError(
    BATCH_REPEATS_ONE_IDEA,
    `أفكار «مين أقرب» المختلفة هنا تكفي لدفعة من ${fits}، وأكثر من كذا تتكرر نفس الفكرة بشكل ثاني (${names.join('، ')}). اطلب ${fits}، أو أضف عوائل شكلها مختلف.`,
    fits,
  );
};

export interface PreflightDiagnostic {
  code: string;
  message: string;
}

interface RuntimeCompatibilityCheck {
  compatible: boolean;
  runtimeTargetResolved: boolean;
  onBoard: boolean;
  boardSlotKeys: string[];
  offBoardAuthoringAllowed: boolean;
  blockedCode?: string;
  blockedReason?: string;
}

/**
 * The Admin-facing seam for starting work.
 *
 * Resolves server-derived authoring options, computes read-only preflight plans
 * with a deterministic digest, validates and persists an immutable generation
 * specification on submission, attributes jobs to the authenticated Admin, and
 * executes only the exact targeted job requested.
 */
/**
 * The item modes a ChallengeType takes, as the engine's preflight reads them.
 * المرحلة keeps its ChallengeType in `match` while it consumes both typed and
 * four-option items (D-123); the runtime's own rule says so, and the preflight
 * reads that rule rather than a copy of it.
 */
const engineCompatibleItemModes = (
  mechanicKey: string,
  challengeAnswerMode: ChallengeAnswerMode,
): readonly ChallengeAnswerMode[] =>
  mechanicKey === MARHALA_SLUG &&
  challengeAnswerMode === ChallengeAnswerMode.MATCH
    ? MARHALA_CONSUMABLE_ITEM_MODES
    : (ANSWER_MODE_COMPATIBLE_ITEM_MODES[challengeAnswerMode] ?? []);

/** `Array.map`, one at a time: each item waits for the one before it. */
async function inTurn<T, R>(
  items: readonly T[],
  each: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (const item of items) results.push(await each(item));
  return results;
}

/** Why the authoring files block a combination; nulls when they do not. */
interface AuthoringVerdict {
  blockedCode: string | null;
  blockedReason: string | null;
}

@Injectable()
export class EngineJobAdminService {
  private readonly logger = new Logger(EngineJobAdminService.name);
  /** In-flight `runJob` / `runNow` keys, so a double click cannot start two runs. */
  private readonly running = new Set<string>();
  /** The last verdict on each combination, with the stamp of its files. */
  private readonly verdicts = new Map<
    string,
    { stamp: string; verdict: Promise<AuthoringVerdict> }
  >();

  constructor(
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    private readonly jobs: GenerationJobService,
    private readonly budget: EngineBudgetService,
    private readonly contexts: AuthoringContextService,
    private readonly orchestrator: ContentEngineOrchestratorService,
    private readonly config: ConfigService,
    @Optional() private readonly worlds?: WorldRepository,
    @Optional() private readonly scopes?: ScopeRepository,
    @Optional() private readonly challengeTypes?: ChallengeTypeRepository,
    @Optional()
    private readonly worldChallengeConfigs?: WorldChallengeConfigurationRepository,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly aiProvider?: AiProvider | null,
    @Optional()
    @Inject(FACT_EVIDENCE_RETRIEVER)
    _factRetriever?: FactEvidenceRetriever | null,
    @Optional()
    private readonly historicalCoverage?: HistoricalCoverageService,
    @Optional()
    private readonly planner?: GenerationPlannerService,
    @Optional()
    private readonly historicalScreen?: DeterministicScreenService,
    /**
     * Presence only: the estimate quotes a composed slot at zero exactly when
     * the generator would skip the model for it, and that needs the composer
     * to be registered. Without it the estimate stays conservative.
     */
    @Optional() private readonly composedVisuals?: ComposedVisualService,
    @Optional() private readonly queue?: EngineJobQueueService,
    @Optional() private readonly credits?: EngineCreditCheckService,
    /** The verified numbers an automatic batch counts what is left of. */
    @Optional() private readonly sourcedNumbers?: SourcedNumberQuestionService,
    @Optional() private readonly ownerTaste?: OwnerTasteService,
    @Optional() private readonly songSounds?: SongSoundQuestionService,
    @Optional() private readonly songFinder?: SongFinderService,
    @Optional() private readonly laqathaFilms?: LaqathaFilmService,
  ) {}

  /**
   * Null when the Scope's history was read in full; otherwise a short reason
   * the operator can act on. The reason is the whole point: "incomplete" alone
   * does not say whether the Scope is unknown, too large, or unreadable.
   */
  private async historicalInventoryGap(
    worldKey: string,
    scopeKey: string,
  ): Promise<string | null> {
    return (await this.loadScopeHistory(worldKey, scopeKey)).gap;
  }

  /** The questions a Scope has already asked, or why they cannot all be read. */
  private async loadScopeHistory(
    worldKey: string,
    scopeKey: string,
  ): Promise<{
    gap: string | null;
    records: readonly HistoricalContentRecord[];
  }> {
    const unread = (gap: string) => ({ gap, records: [] });
    if (!this.historicalScreen) return unread('UNAVAILABLE: screen not wired');
    try {
      const session = this.historicalScreen.createSession({
        worldKey,
        scopeKey,
      });
      const result = await this.historicalScreen.loadHistoricalScope(
        { worldKey, scopeKey },
        session,
      );
      if (result.status === 'COMPLETE') {
        return { gap: null, records: session.historicalRecords };
      }
      const detail = result.isTruncated
        ? `more than ${result.canonicalCount} items or ${result.candidateCount} approved candidates in this Scope`
        : (result.error ?? 'no detail');
      return unread(`${result.status}: ${detail}`);
    } catch (error) {
      return unread(
        `UNAVAILABLE: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Only an automatic batch is planned from the questions themselves, and one
   * of a Scope with a store-fed family: its room is what it has not asked.
   */
  private async historyFor(
    input: PreflightRequest,
    worldKey: string,
    scopeKey: string,
  ): ReturnType<EngineJobAdminService['loadScopeHistory']> {
    return input.automatic || this.hasStoreFed(worldKey, scopeKey)
      ? this.loadScopeHistory(worldKey, scopeKey)
      : {
          gap: await this.historicalInventoryGap(worldKey, scopeKey),
          records: [],
        };
  }

  private hasStoreFed(worldKey: string, scopeKey: string): boolean {
    try {
      return this.contexts
        .resolveCanonicalFamiliesForScope({ worldKey, scopeKey })
        .families.some(({ storeFed }) => storeFed);
    } catch {
      // A catalog that cannot be read is the planner's to report.
      return false;
    }
  }

  /**
   * What each family with a fixed list has never asked (`familyRoomLeft`). A
   * batch a person starts is held to it for store-fed families alone.
   */
  private async roomLeft(
    { mechanicKey, worldKey, scopeKey, automatic }: GenerationSpecification,
    history: readonly HistoricalContentRecord[],
  ): Promise<Record<string, FamilyRoomLeft>> {
    const used = new Set(
      usedEntityIds(mechanicKey, history, { automatic: Boolean(automatic) }),
    );
    const sourcedNumbers = this.sourcedNumbers;
    const left: Record<string, FamilyRoomLeft> = {};
    const findsSongs =
      mechanicKey === FIRST_NOTE_SLUG &&
      ((await this.songFinder?.covers(scopeKey)) ?? false);
    for (const family of this.contexts.resolveCanonicalFamiliesForScope({
      worldKey,
      scopeKey,
    }).families) {
      if (!automatic && !family.storeFed) continue;
      const room = familyRoomLeft({
        family,
        mechanicKey,
        scopeKey,
        used,
        songPins: this.contexts.firstNotePins?.(),
        findsSongs,
        sourcedRecords:
          sourcedNumbers && ((path) => sourcedNumbers.records(path)),
      });
      if (room) left[family.familyKey] = room;
    }
    return left;
  }

  /**
   * `left` with the Music sound families, which no list in the catalog counts:
   * their room is the Scope's real songs. An automatic batch draws them in the
   * Music World alone.
   */
  private async withSongSoundRoom(
    { mechanicKey, worldKey, scopeKey, automatic }: GenerationSpecification,
    history: readonly HistoricalContentRecord[],
    left: Record<string, FamilyRoomLeft>,
  ): Promise<Record<string, FamilyRoomLeft>> {
    if (!this.songSounds) return left;
    let catalog: CanonicalFamily[];
    try {
      catalog = this.contexts.resolveCanonicalFamiliesForScope({
        worldKey,
        scopeKey,
      }).families;
    } catch {
      // A catalog that cannot be read is the planner's to report.
      return left;
    }
    const families = catalog.filter(
      (family) =>
        isSongSoundFamily(mechanicKey, family.familyKey) &&
        (family.evidenceType === 'audio' ||
          family.variants?.some(
            ({ evidenceType }) => evidenceType === 'audio',
          )),
    );
    if (!families.length) return left;
    const songs =
      automatic && worldKey !== 'music'
        ? {}
        : await this.songSounds.room({
            worldKey,
            scopeKey,
            mechanicKey,
            used: new Set(
              usedEntityIds(mechanicKey, history, {
                automatic: Boolean(automatic),
              }),
            ),
          });
    const all = { ...left };
    for (const family of families) {
      const sounds = songs[family.familyKey as SongSoundFamilyKey] ?? 0;
      if (isSoundOnlyFamily(mechanicKey, family.familyKey)) {
        all[family.familyKey] = { total: sounds };
        continue;
      }
      const text = family.variants?.some(
        (variant) =>
          (variant.evidenceType ?? family.evidenceType) !== 'audio' &&
          !isVariantPausedFor(variant, mechanicKey),
      )
        ? (left[family.familyKey]?.total ?? Number.MAX_SAFE_INTEGER)
        : 0;
      all[family.familyKey] = {
        // A song's year is one question, heard or read.
        total: Math.max(text, sounds),
        byVariant: { [YEAR_BY_EAR_VARIANT]: sounds },
      };
    }
    return all;
  }

  /** The spent search service this batch needs; see `EngineCreditCheckService`. */
  private async spentSearchService(
    batch: CreditCheckBatch,
  ): Promise<'serper' | 'brave' | null> {
    if (this.credits)
      return this.credits.spentSearchService(batch, { preview: true });
    if (
      serperCreditsExhausted(
        this.config.get<string>(ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY),
      )
    )
      return 'serper';
    return braveSearchEnabled(this.config) &&
      braveCreditsExhausted(
        this.config.get<string>(ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY),
      )
      ? 'brave'
      : null;
  }

  private truthy(key: string): boolean {
    return ['true', '1', 'yes', 'on'].includes(
      this.config.get<string>(key)?.trim().toLowerCase() ?? '',
    );
  }

  /**
   * The plan Preflight prices and Submit approves. Seeded from the
   * specification (C-9), so Runtime — which holds the same specification —
   * would allocate the identical slots; Submit additionally persists the plan.
   *
   * `resolved` is false when the canonical catalog/coverage could not be
   * resolved and the estimate fell back to a V1 plan. Such a plan is good
   * enough to price, but it is never persisted as the approved plan: Runtime
   * must keep failing closed on the same resolution error rather than inherit
   * a silently degraded plan.
   *
   * An automatic batch has no fallback: it is planned from `history`, the
   * questions its Scope already asked, or not at all.
   */
  private async resolveGenerationPlan(
    generationSpec: GenerationSpecification,
    history: readonly HistoricalContentRecord[],
  ): Promise<{ plan: GenerationPlan; resolved: boolean }> {
    const planner =
      this.planner ??
      new GenerationPlannerService(this.contexts, this.historicalCoverage);
    const fedRoom =
      !generationSpec.automatic &&
      this.hasStoreFed(generationSpec.worldKey, generationSpec.scopeKey)
        ? await this.roomLeft(generationSpec, history)
        : null;
    const manualRoom = generationSpec.automatic
      ? {}
      : await this.withSongSoundRoom(generationSpec, history, fedRoom ?? {});
    const hasManualRoom = Object.keys(manualRoom).length > 0;
    const input = {
      worldKey: generationSpec.worldKey,
      scopeKey: generationSpec.scopeKey,
      mechanicKey: generationSpec.mechanicKey,
      count: generationSpec.targetCount,
      difficulty: generationSpec.difficulty,
      batchGuidance: generationSpec.batchGuidance,
      seed: computeGenerationPlanSeed(generationSpec),
      // The owner's own choice of families, when they made one. The allocator
      // has always accepted it; nothing ever passed it.
      ...(generationSpec.familyKeys?.length || hasManualRoom
        ? {
            scopeDiversityConstraints: {
              ...(generationSpec.familyKeys?.length
                ? { allowedFamilyKeys: [...generationSpec.familyKeys] }
                : {}),
              ...(hasManualRoom ? { roomLeft: manualRoom } : {}),
            },
          }
        : {}),
      ...(generationSpec.automatic
        ? {
            scopeDiversityConstraints: {
              forbiddenFamilyKeys: [
                ...generationSpec.automatic.leaveOutFamilyKeys,
              ],
              ...(generationSpec.automatic.favouredFamilyKeys
                ? {
                    favouredFamilyKeys: [
                      ...generationSpec.automatic.favouredFamilyKeys,
                    ],
                  }
                : {}),
              roomLeft: await this.withSongSoundRoom(
                generationSpec,
                history,
                await this.roomLeft(generationSpec, history),
              ),
            },
          }
        : {}),
    };
    try {
      const plan = await planner.planWithResolvedContext(input);
      // A Scope that lists no families is planned without slots.
      if (generationSpec.automatic && !plan.slots?.length) {
        throw noFamilyForAutomaticBatch();
      }
      return { plan, resolved: true };
    } catch (error) {
      // Too many questions for what the families have left is an answer with
      // a number in it, not a planning failure: falling back to an unslotted
      // plan would price a batch the runtime then refuses for free, and the
      // cell would never be filled with the questions that do fit.
      if (
        error instanceof CreativePlannerError &&
        error.code === 'BATCH_EXCEEDS_FAMILY_ROOM'
      ) {
        throw new BatchTooBigError(
          BATCH_EXCEEDS_FAMILY_ROOM,
          error.message,
          Number(error.details?.maxTargetCount ?? 0),
        );
      }
      if (
        error instanceof CreativePlannerError &&
        error.code === BATCH_REPEATS_ONE_IDEA
      ) {
        throw repeatsOneIdea(error.details);
      }
      if (generationSpec.automatic) {
        throw error instanceof CreativePlannerError &&
          error.code === 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC'
          ? noFamilyForAutomaticBatch(error.details)
          : error;
      }
      // A store-fed family asked every fact it has: more are collected, and
      // nothing is priced or repeated.
      if (
        error instanceof CreativePlannerError &&
        error.code === 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC' &&
        Array.isArray(error.details?.usedUpFamilyKeys) &&
        error.details.usedUpFamilyKeys.length > 0
      ) {
        throw noFamilyForAutomaticBatch(error.details);
      }
      // Every fitting family is paused or full: that is a product state, not a
      // plan to price. The V1 fallback below would happily price it and the
      // job would only stop later on a raw English planner error.
      if (
        !generationSpec.familyKeys?.length &&
        error instanceof CreativePlannerError &&
        error.code === 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC'
      ) {
        const paused = Array.isArray(error.details?.pausedFamilyKeys)
          ? error.details.pausedFamilyKeys
          : [];
        const full = Array.isArray(error.details?.fullFamilyKeys)
          ? error.details.fullFamilyKeys
          : [];
        if (full.length > 0 && paused.length === 0) {
          throw allFamiliesFull(error.details);
        }
        if (paused.length > 0) throw allFamiliesPaused(error.details);
      }
      // A named family the Scope does not carry is a mistake worth naming.
      // Left to the fallback it becomes an empty plan or a 500, and the owner
      // is told nothing about which of their choices was wrong. One that is
      // there but full or paused is no mistake, and is not called missing.
      if (
        generationSpec.familyKeys?.length &&
        error instanceof CreativePlannerError &&
        error.code === 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC'
      ) {
        const unavailable = chosenFamiliesUnavailable(
          error.details,
          generationSpec.familyKeys,
        );
        if (unavailable) throw unavailable;
        throw new BadRequestException({
          code: 'FAMILY_KEYS_NOT_IN_SCOPE',
          message: `none of the chosen families are available for ${generationSpec.mechanicKey} in ${generationSpec.scopeKey}: ${generationSpec.familyKeys.join(', ')}`,
        });
      }
      try {
        return { plan: planner.plan(input), resolved: false };
      } catch (fallbackError) {
        if (
          generationSpec.familyKeys?.length &&
          fallbackError instanceof CreativePlannerError
        ) {
          throw new BadRequestException({
            code: 'FAMILY_KEYS_NOT_IN_SCOPE',
            message: `none of the chosen families are available for ${generationSpec.mechanicKey} in ${generationSpec.scopeKey}: ${generationSpec.familyKeys.join(', ')}`,
          });
        }
        throw fallbackError;
      }
    }
  }

  private tasteFor(
    { worldKey, mechanicKey }: GenerationSpecification,
    plan: GenerationPlan,
  ): Promise<BatchTaste> | undefined {
    return this.ownerTaste?.forBatch({
      worldKey,
      mechanicKey,
      familyKeys: [...new Set(plan.slots?.map((slot) => slot.familyKey))],
    });
  }

  private estimateBatchCost(
    context: Pick<
      ResolvedAuthoringContext,
      'mechanicKey' | 'worldKey' | 'scopeKey'
    > &
      Partial<
        Pick<
          ResolvedAuthoringContext,
          | 'global'
          | 'mechanic'
          | 'world'
          | 'scope'
          | 'knowledge'
          | 'exemplars'
          | 'canonicalFamilies'
        >
      >,
    generationSpec: GenerationSpecification,
    generationPlan?: GenerationPlan,
    /** What the batch will be sent, so its price counts it. */
    taste?: BatchTaste,
  ): {
    estimatedMicros: number;
    generationEstimatedMicros: number;
    conditionalJudgeEstimatedMicros: number;
    maxJudgeEstimatedMicros: number;
    judgeEligible: boolean;
    generationPromptTokens: number;
    generationMaxOutputTokens: number;
    judgeCallsExpected: number;
    judgePromptTokensPerCall: number;
    judgeMaxOutputTokensPerCall: number;
  } {
    // القطها: any films of the list price the batch; which ones are drawn is
    // the job's to decide.
    const films =
      generationSpec.mechanicKey === LAQATHA_SLUG
        ? (this.laqathaFilms
            ?.records(generationSpec.scopeKey)
            .slice(0, generationSpec.targetCount) ?? [])
        : null;
    const { prompt: generationPrompt, stable } = composeGenerationPromptParts(
      context,
      generationSpec.targetCount,
      generationSpec.answerMode,
      {
        difficulty: generationSpec.difficulty,
        ryoDifficultyTargets: generationSpec.ryoDifficultyTargets,
        batchGuidance: generationSpec.batchGuidance,
        generationPlan,
        ownerTaste: taste?.taste,
        existingPrompts: taste?.avoid,
        laqathaFilms: films,
      },
      () => resolveRyoMixedDifficultyTargets(this.config),
    );
    const generationPromptTokens =
      estimateGenerationPromptTokens(generationPrompt);
    const generationMaxOutputTokens = generationSpec.maxOutputTokens;
    // What the engine draws itself costs nothing, and the estimate has to say
    // so. A batch whose every slot is composed asks no model at all, and a
    // composed candidate never reaches the quality judge — so quoting it like
    // an authored batch is how the batch cap came to refuse twenty questions
    // that would have cost zero (owner, 2026-12-01).
    //
    // The same predicate the generator uses, and the service presence it also
    // requires: without the composer those slots WOULD be written by a model,
    // and an estimate of zero would under-quote the one direction that
    // matters.
    const plannedSlots = generationPlan?.slots ?? [];
    const composerReady = Boolean(this.composedVisuals);
    const fullyComposed =
      composerReady &&
      isFullyComposedPlan(plannedSlots, generationSpec.targetCount);
    // A Music sound question is the engine's too: at most one cheap call
    // chooses the wrong options of the whole batch, and none is judged.
    const soundSlots = this.songSounds
      ? plannedSlots
          .slice(0, generationSpec.targetCount)
          .filter((slot) => isSongSoundSlot(generationSpec.mechanicKey, slot))
      : [];
    const composedCount =
      (composerReady
        ? composedSlotCount(plannedSlots, generationSpec.targetCount)
        : 0) + soundSlots.length;
    const pickEstimatedMicros = this.songPickMicros(
      generationSpec.provider,
      soundSlots,
    );
    const nobodyWrites =
      fullyComposed ||
      (soundSlots.length > 0 && composedCount >= generationSpec.targetCount);
    const generationEstimatedMicros = nobodyWrites
      ? pickEstimatedMicros
      : pickEstimatedMicros +
        this.budget.estimate({
          provider: generationSpec.provider,
          model: generationModelFor(
            generationSpec,
            context.canonicalFamilies?.families,
            plannedSlots,
            generationSpec.targetCount,
          ),
          callsExpected: 1,
          expected: {
            promptTokens: generationPromptTokens,
            cacheablePromptTokens: estimateGenerationPromptTokens(stable),
            maxOutputTokens: generationMaxOutputTokens,
          },
        });

    const qualityModel =
      generationSpec.qualityModel ?? generationSpec.generationModel;
    const judgePromptTokensPerCall = estimateQualityJudgePromptTokens(
      context.mechanic ?? '',
      undefined,
      qualityJudgeDraftAllowanceTokens(generationSpec.outputTokensPerCandidate),
    );
    const judgeMaxOutputTokensPerCall = QUALITY_JUDGE_MAX_OUTPUT_TOKENS;
    // `mayJudge` refuses a composed candidate outright: the answer is right
    // by construction and a judge reading only the words would be paid to
    // assess a drawing it cannot see. Only authored slots are quoted.
    const authoredCount = Math.max(
      0,
      generationSpec.targetCount - composedCount,
    );
    const filmChecksMicros =
      films && this.laqathaFilms
        ? this.laqathaFilms.checksEstimateMicros({
            provider: generationSpec.provider,
            writerModel: generationSpec.generationModel,
            checkModel:
              this.config.get<string>(ENGINE_FACT_ASSESSMENT_MODEL)?.trim() ||
              qualityModel,
            films,
            writerOutputTokens: generationMaxOutputTokens,
          })
        : null;
    const maxJudgeEstimatedMicros =
      filmChecksMicros ??
      this.budget.estimate({
        provider: generationSpec.provider,
        model: qualityModel,
        callsExpected: authoredCount,
        expected: {
          promptTokens: judgePromptTokensPerCall,
          cacheablePromptTokens: estimateQualityJudgePromptTokens(
            context.mechanic ?? '',
            '',
          ),
          maxOutputTokens: judgeMaxOutputTokensPerCall,
        },
      });

    // With retrieval switched off, claims stay UNRESOLVED and the orchestrator
    // still judges them (§30 Track B), so every candidate can reach the judge
    // whatever the retrieval config says. A retrieval that *fails* skips the
    // judge, which only makes this a conservative upper bound — never an
    // understatement of the bill.
    const judgeEligible = authoredCount > 0;
    const judgeCallsExpected = authoredCount;
    const conditionalJudgeEstimatedMicros = maxJudgeEstimatedMicros;
    const estimatedMicros =
      generationEstimatedMicros + conditionalJudgeEstimatedMicros;

    return {
      estimatedMicros,
      generationEstimatedMicros,
      conditionalJudgeEstimatedMicros,
      maxJudgeEstimatedMicros,
      judgeEligible,
      generationPromptTokens,
      generationMaxOutputTokens,
      judgeCallsExpected,
      judgePromptTokensPerCall,
      judgeMaxOutputTokensPerCall,
    };
  }

  /** The most the one call that groups a batch's songs may cost. */
  private songPickMicros(
    provider: string,
    slots: ReadonlyArray<{ familyKey?: string | null }>,
  ): number {
    const tasteful = slots.filter(
      ({ familyKey }) =>
        SONG_SOUND_FAMILIES[familyKey as SongSoundFamilyKey].needsTaste,
    ).length;
    const model = tasteful
      ? resolveBankGenerationModel(this.config, provider, '')
      : undefined;
    return model
      ? this.budget.estimate({
          provider,
          model,
          callsExpected: 1,
          expected: pickTokens(tasteful),
        })
      : 0;
  }

  maxBatchSize(): number {
    return resolveMaxBatchSize(this.config);
  }

  private resolveEngineReadiness(input?: {
    targetCount?: number;
    outputTokensPerCandidate?: number;
  }): {
    engineEnabled: boolean;
    provider: string | null;
    generationModel: string | null;
    qualityModel: string | null;
    providerConfigured: boolean;
    generationModelConfigured: boolean;
    qualityModelConfigured: boolean;
    liveProviderEnabled: boolean;
    providerReady: boolean;
    pricingConfigured: boolean;
    estimatedMicros?: number;
    estimatedSar?: number;
    submissionReady: boolean;
    blockedCode: string | null;
    blockedReason: string | null;
  } {
    const rawEnabled = this.config.get<string>(CONTENT_ENGINE_ENABLED);
    const engineEnabled =
      rawEnabled !== undefined
        ? this.truthy(CONTENT_ENGINE_ENABLED)
        : typeof this.jobs?.enabled === 'function'
          ? this.jobs.enabled()
          : false;
    const liveProviderEnabled = this.truthy(ENGINE_LIVE_PROVIDER_ENABLED);

    const configuredProvider =
      this.config.get<string>('ENGINE_PROVIDER_NAME')?.trim() || null;
    const configuredGenModel =
      this.config.get<string>('ENGINE_GENERATION_MODEL')?.trim() || null;
    const configuredQualityModel =
      this.config.get<string>('ENGINE_QUALITY_MODEL')?.trim() ||
      configuredGenModel;

    const providerConfigured = Boolean(configuredProvider);
    const generationModelConfigured = Boolean(configuredGenModel);
    const qualityModelConfigured = Boolean(configuredQualityModel);

    // Check whether the AI provider slot can execute.
    let providerReady = false;
    let providerBlockedCode: string | null = null;
    let providerBlockedReason: string | null = null;

    if (!engineEnabled) {
      providerBlockedCode = 'ENGINE_DISABLED';
      providerBlockedReason =
        'ENGINE_DISABLED: CONTENT_ENGINE_ENABLED must be enabled before submitting generation jobs';
    } else if (!providerConfigured) {
      providerBlockedCode = 'PROVIDER_NOT_CONFIGURED';
      providerBlockedReason =
        'PROVIDER_NOT_CONFIGURED: ENGINE_PROVIDER_NAME is not configured';
    } else if (!generationModelConfigured) {
      providerBlockedCode = 'GENERATION_MODEL_NOT_CONFIGURED';
      providerBlockedReason =
        'GENERATION_MODEL_NOT_CONFIGURED: ENGINE_GENERATION_MODEL is not configured';
    } else if (this.aiProvider === null) {
      providerBlockedCode = 'ENGINE_AI_PROVIDER_DISABLED';
      providerBlockedReason =
        'ENGINE_AI_PROVIDER_DISABLED: no AI provider is bound to the Content Engine';
    } else if (configuredProvider!.toLowerCase() !== 'fake') {
      if (!liveProviderEnabled) {
        providerBlockedCode = 'LIVE_PROVIDER_DISABLED';
        providerBlockedReason = `LIVE_PROVIDER_DISABLED: ENGINE_LIVE_PROVIDER_ENABLED must be enabled for provider "${configuredProvider}"`;
      } else if (
        configuredProvider!.toLowerCase() === 'openrouter' &&
        !this.config.get<string>('OPENROUTER_API_KEY')?.trim() &&
        !this.aiProvider
      ) {
        providerBlockedCode = 'PROVIDER_CREDENTIALS_MISSING';
        providerBlockedReason =
          'PROVIDER_CREDENTIALS_MISSING: OPENROUTER_API_KEY is required when ENGINE_PROVIDER_NAME is openrouter';
      } else {
        providerReady = true;
      }
    } else {
      providerReady = true;
    }

    const providerForPricing = configuredProvider ?? 'fake';
    const modelForPricing = configuredGenModel ?? 'fake-model';
    const qualityForPricing = configuredQualityModel ?? modelForPricing;
    const countForEstimate = input?.targetCount ?? 1;
    const perCandidateTokens =
      input?.outputTokensPerCandidate ??
      resolveOutputTokensPerCandidate(this.config);

    let pricingConfigured = false;
    let estimatedMicros: number | undefined;
    let pricingBlockedReason: string | null = null;

    if (typeof this.budget?.estimate === 'function') {
      try {
        const genProbe = this.budget.estimate({
          provider: providerForPricing,
          model: modelForPricing,
          callsExpected: 1,
          expected: {
            promptTokens: 1_000,
            maxOutputTokens: generationMaxOutputTokens(
              countForEstimate,
              perCandidateTokens,
              resolveReasoningEffort(this.config),
            ),
          },
        });
        const judgeProbe = this.budget.estimate({
          provider: providerForPricing,
          model: qualityForPricing,
          callsExpected: countForEstimate,
          expected: {
            promptTokens: estimateQualityJudgePromptTokens(''),
            maxOutputTokens: QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
          },
        });
        estimatedMicros = genProbe + judgeProbe;
        pricingConfigured = true;
      } catch (error) {
        if (error instanceof PricingUnavailableError) {
          pricingConfigured = false;
          pricingBlockedReason = error.message;
        } else {
          throw error;
        }
      }
    }

    const blockedCode =
      providerBlockedCode ??
      (!pricingConfigured ? 'PRICING_NOT_CONFIGURED' : null);
    const blockedReason =
      providerBlockedReason ??
      (!pricingConfigured
        ? (pricingBlockedReason ??
          'PRICING_NOT_CONFIGURED: model pricing is not configured')
        : null);

    const submissionReady =
      engineEnabled &&
      providerConfigured &&
      generationModelConfigured &&
      qualityModelConfigured &&
      providerReady &&
      pricingConfigured;

    return {
      engineEnabled,
      provider: configuredProvider,
      generationModel: configuredGenModel,
      qualityModel: configuredQualityModel,
      providerConfigured,
      generationModelConfigured,
      qualityModelConfigured,
      liveProviderEnabled,
      providerReady,
      pricingConfigured,
      ...(estimatedMicros !== undefined
        ? {
            estimatedMicros,
            estimatedSar: microsToSar(estimatedMicros),
          }
        : {}),
      submissionReady,
      blockedCode,
      blockedReason,
    };
  }

  private async evaluateRuntimeCompatibility(input: {
    worldKey: string;
    scopeKey: string;
    mechanicKey: string;
    answerMode?: GeneratorAnswerMode;
  }): Promise<RuntimeCompatibilityCheck> {
    if (!this.worlds || !this.scopes || !this.challengeTypes) {
      return {
        compatible: true,
        runtimeTargetResolved: false,
        onBoard: false,
        boardSlotKeys: [],
        offBoardAuthoringAllowed: true,
      };
    }

    const [world, challengeType] = await Promise.all([
      resolveCanonicalWorld(this.worlds, input.worldKey),
      resolveCanonicalChallengeType(this.challengeTypes, input.mechanicKey),
    ]);

    if (world && world.status === WorldContentStatus.ARCHIVED) {
      const msg = `WORLD_ARCHIVED: World "${input.worldKey}" is archived and cannot accept new content`;
      return {
        compatible: false,
        runtimeTargetResolved: false,
        onBoard: false,
        boardSlotKeys: [],
        offBoardAuthoringAllowed: false,
        blockedCode: 'WORLD_ARCHIVED',
        blockedReason: msg,
      };
    }

    if (challengeType && challengeType.status === WorldContentStatus.ARCHIVED) {
      const msg = `CHALLENGE_TYPE_ARCHIVED: ChallengeType "${input.mechanicKey}" is archived and cannot accept new content`;
      return {
        compatible: false,
        runtimeTargetResolved: false,
        onBoard: false,
        boardSlotKeys: [],
        offBoardAuthoringAllowed: false,
        blockedCode: 'CHALLENGE_TYPE_ARCHIVED',
        blockedReason: msg,
      };
    }

    if (challengeType && input.answerMode) {
      const compatibleModes = engineCompatibleItemModes(
        input.mechanicKey,
        challengeType.answerMode,
      );
      if (!compatibleModes.includes(input.answerMode as ChallengeAnswerMode)) {
        const msg = `ANSWER_MODE_INCOMPATIBLE: ChallengeType "${input.mechanicKey}" answerMode "${challengeType.answerMode}" is incompatible with generated item mode "${input.answerMode}"`;
        return {
          compatible: false,
          runtimeTargetResolved: false,
          onBoard: false,
          boardSlotKeys: [],
          offBoardAuthoringAllowed: false,
          blockedCode: 'ANSWER_MODE_INCOMPATIBLE',
          blockedReason: msg,
        };
      }
    }

    const scope = world
      ? await resolveCanonicalScope(
          this.scopes,
          String(world._id),
          input.scopeKey,
        )
      : null;

    if (world && !scope) {
      const allScopes = await this.scopes.list();
      const scopeInOtherWorld = allScopes.find(
        (candidate) =>
          candidate.slug === input.scopeKey &&
          String(candidate.worldId) !== String(world._id),
      );
      if (scopeInOtherWorld) {
        const msg = `SCOPE_WORLD_MISMATCH: Scope "${input.scopeKey}" belongs to a different World in runtime persistence`;
        return {
          compatible: false,
          runtimeTargetResolved: false,
          onBoard: false,
          boardSlotKeys: [],
          offBoardAuthoringAllowed: false,
          blockedCode: 'SCOPE_WORLD_MISMATCH',
          blockedReason: msg,
        };
      }
    }

    if (scope && scope.status === WorldContentStatus.ARCHIVED) {
      const msg = `SCOPE_ARCHIVED: Scope "${input.scopeKey}" is archived and cannot accept new content`;
      return {
        compatible: false,
        runtimeTargetResolved: false,
        onBoard: false,
        boardSlotKeys: [],
        offBoardAuthoringAllowed: false,
        blockedCode: 'SCOPE_ARCHIVED',
        blockedReason: msg,
      };
    }

    if (scope && challengeType) {
      const scopeView = toScopeView(scope);
      if (
        !ScopeCompatibilityPolicy.isChallengeTypeAllowed(
          scopeView,
          String(challengeType._id),
        )
      ) {
        const msg = `CHALLENGE_TYPE_EXCLUDED_BY_SCOPE: ChallengeType "${input.mechanicKey}" is excluded from Scope "${input.scopeKey}"`;
        return {
          compatible: false,
          runtimeTargetResolved: true,
          onBoard: false,
          boardSlotKeys: [],
          offBoardAuthoringAllowed: false,
          blockedCode: 'CHALLENGE_TYPE_EXCLUDED_BY_SCOPE',
          blockedReason: msg,
        };
      }
    }

    let boardSlotKeys: string[] = [];
    if (world && challengeType && this.worldChallengeConfigs) {
      const boardConfigs = await this.worldChallengeConfigs.listByWorld(
        String(world._id),
      );
      boardSlotKeys = boardConfigs
        .filter(
          (cfg) => String(cfg.challengeTypeId) === String(challengeType._id),
        )
        .map((cfg) => cfg.slotKey);
    }
    const onBoard = boardSlotKeys.length > 0;
    const runtimeTargetResolved = Boolean(world && scope && challengeType);

    return {
      compatible: true,
      runtimeTargetResolved,
      onBoard,
      boardSlotKeys,
      offBoardAuthoringAllowed: !onBoard,
    };
  }

  /**
   * Server-derived authoring options based on canonical World/Scope
   * eligibility, generator capability, and runtime ContentItem compatibility.
   */
  /**
   * Where a World is thinnest, by Scope and family.
   *
   * The unit is a (Scope, family) pair, not a Scope (owner, 2026-12-01): the
   * Saudi league is not "short of questions", it is short of «قميص أي موسم».
   * A Scope with two hundred questions and nothing of one family has a hole
   * a Scope-level count cannot see.
   *
   * Counted by `humanApprovedCount` — content with real evidence of human
   * approval — because that is what a player will actually be served.
   * Operational inventory includes things nobody has signed off.
   *
   * Read-only and generates nothing. The owner picks a row and the studio
   * opens on it.
   */
  async coverageGaps(input: { worldKey: string; limit?: number }): Promise<{
    worldKey: string;
    scopesRead: number;
    gaps: {
      scopeKey: string;
      familyKey: string;
      familyName: string;
      mechanicKey: string;
      fit: string;
      approved: number;
      free: boolean;
    }[];
    unreadable: { scopeKey: string; reason: string }[];
  }> {
    const limit = Math.min(Math.max(input.limit ?? 40, 1), 200);
    const catalog = this.contexts.catalog();
    const world = catalog.worlds.find(
      (entry) => entry.worldKey === input.worldKey,
    );
    if (!world) {
      throw new BadRequestException({
        code: 'UNKNOWN_WORLD',
        message: `no authoring World "${input.worldKey}"`,
      });
    }

    const gaps: Awaited<ReturnType<typeof this.coverageGaps>>['gaps'] = [];
    const unreadable: { scopeKey: string; reason: string }[] = [];
    let scopesRead = 0;

    for (const scopeKey of world.scopeKeys) {
      let families;
      try {
        families = this.contexts.resolveCanonicalFamiliesForScope({
          worldKey: input.worldKey,
          scopeKey,
        }).families;
      } catch (error) {
        unreadable.push({
          scopeKey,
          reason: error instanceof Error ? error.message : String(error),
        });
        continue;
      }
      // Coverage needs the database; without it the catalogue still says what
      // families exist, and every one of them reads as empty — which is the
      // honest answer for a Scope whose inventory cannot be counted.
      let counts: Record<string, { humanApprovedCount?: number }> = {};
      try {
        const report = await this.historicalCoverage?.getCoverage({
          worldKey: input.worldKey,
          scopeKey,
        });
        counts = (report?.families ?? {}) as typeof counts;
      } catch (error) {
        unreadable.push({
          scopeKey,
          reason: error instanceof Error ? error.message : String(error),
        });
        continue;
      }
      scopesRead += 1;

      for (const family of families ?? []) {
        const fits = Object.entries(
          (family.mechanicFit ?? {}) as Record<string, string>,
        ).filter(([, fit]) => fit && fit !== 'DO_NOT_FORCE');
        if (!fits.length) continue;
        // A family is as empty as its own count, whichever mechanic would
        // carry it; the best-fitting mechanic is the one offered.
        const [mechanicKey, fit] =
          fits.find(([, value]) => value === 'EXCELLENT') ?? fits[0];
        gaps.push({
          scopeKey,
          familyKey: family.familyKey,
          familyName: family.name ?? family.familyKey,
          mechanicKey,
          fit,
          approved: counts[family.familyKey]?.humanApprovedCount ?? 0,
          free: isComposedFamily(family.familyKey),
        });
      }
    }

    // Leanest first. Beyond that the order is arbitrary and says so: ties are
    // broken by a hash of the pair, which spreads them without pretending one
    // is more urgent than another, and keeps the list stable between reads.
    gaps.sort(
      (a, b) =>
        a.approved - b.approved ||
        createHash('sha256')
          .update(`${a.scopeKey}/${a.familyKey}`)
          .digest('hex')
          .localeCompare(
            createHash('sha256')
              .update(`${b.scopeKey}/${b.familyKey}`)
              .digest('hex'),
          ),
    );

    return {
      worldKey: input.worldKey,
      scopesRead,
      gaps: gaps.slice(0, limit),
      unreadable,
    };
  }

  /**
   * The families a batch of this mechanic could draw from, for choosing.
   *
   * `free` is the part that matters when the owner is deciding: a composed
   * family is drawn by the engine, so a batch made entirely of composed
   * families asks no model, is judged by none, and costs nothing — which is
   * what makes twenty of them a reasonable thing to ask for.
   */
  familiesFor(input: {
    worldKey: string;
    scopeKey: string;
    mechanicKey: string;
  }): {
    worldKey: string;
    scopeKey: string;
    mechanicKey: string;
    families: {
      familyKey: string;
      name: string;
      fit: string;
      modality: string | null;
      free: boolean;
    }[];
  } {
    const catalog = this.contexts.resolveCanonicalFamiliesForScope({
      worldKey: input.worldKey,
      scopeKey: input.scopeKey,
    });
    const families = (catalog.families ?? [])
      // Nothing is drawn from a paused one, so choosing it only fails.
      .filter((family) => !isFamilyPausedFor(family, input.mechanicKey))
      .map((family) => ({
        familyKey: family.familyKey,
        name: family.name,
        fit:
          (family.mechanicFit as Record<string, string> | undefined)?.[
            input.mechanicKey
          ] ?? 'DO_NOT_FORCE',
        modality: family.modality ?? null,
        free: isComposedFamily(family.familyKey),
      }))
      .filter((family) => family.fit !== 'DO_NOT_FORCE')
      .sort(
        (a, b) =>
          Number(b.free) - Number(a.free) ||
          a.familyKey.localeCompare(b.familyKey),
      );
    return { ...input, families };
  }

  /**
   * What the authoring files say about a combination, kept while its `stamp`
   * says they are the same files.
   *
   * Reading them for every combination takes seconds on the server, and the
   * same process runs the live rooms. So before each one, whatever else is
   * waiting gets its turn, and calls that arrive together share one reading.
   */
  private authoringVerdict(
    combination: { mechanicKey: string; worldKey: string; scopeKey: string },
    stamp: string,
  ): Promise<AuthoringVerdict> {
    const { mechanicKey, worldKey, scopeKey } = combination;
    const key = `${mechanicKey}/${worldKey}/${scopeKey}`;
    const kept = this.verdicts.get(key);
    if (kept?.stamp === stamp) return kept.verdict;

    const verdict = new Promise((turn) => setImmediate(turn)).then(() =>
      this.readAuthoringVerdict(combination),
    );
    this.verdicts.set(key, { stamp, verdict });
    // Any other error is no verdict: the caller gets it, the next call retries.
    verdict.catch(() => this.verdicts.delete(key));
    return verdict;
  }

  private readAuthoringVerdict(combination: {
    mechanicKey: string;
    worldKey: string;
    scopeKey: string;
  }): AuthoringVerdict {
    try {
      const { conflicts } = this.contexts.resolve(combination, {
        quiet: true,
      }).effectiveRules;
      return conflicts.length > 0
        ? {
            blockedCode: 'AUTHORING_RULE_CONFLICT',
            blockedReason: new RuleConflictError(conflicts).message,
          }
        : { blockedCode: null, blockedReason: null };
    } catch (error) {
      if (error instanceof AuthoringContextUnavailableError) {
        return { blockedCode: error.code, blockedReason: error.message };
      }
      throw error;
    }
  }

  async options() {
    const catalog = this.contexts.catalog();
    const [
      runtimeWorlds,
      runtimeScopes,
      runtimeChallengeTypes,
      runtimeBoardConfigs,
    ] = await Promise.all([
      this.worlds ? this.worlds.list() : Promise.resolve([]),
      this.scopes ? this.scopes.list() : Promise.resolve([]),
      this.challengeTypes ? this.challengeTypes.list() : Promise.resolve([]),
      this.worldChallengeConfigs
        ? this.worldChallengeConfigs.list()
        : Promise.resolve([]),
    ]);

    const challengeTypeBySlug = new Map(
      runtimeChallengeTypes.map((ct) => [ct.slug, ct]),
    );
    const challengeTypeById = new Map(
      runtimeChallengeTypes.map((ct) => [String(ct._id), ct]),
    );

    // Knowledge keys reach runtime records through the same alias rules the
    // runtime resolver uses (`world-1785615381449` is anime), in memory
    // against the lists already loaded.
    const scopesByWorldId = new Map<string, typeof runtimeScopes>();
    for (const scope of runtimeScopes) {
      const list = scopesByWorldId.get(String(scope.worldId)) ?? [];
      list.push(scope);
      scopesByWorldId.set(String(scope.worldId), list);
    }

    const boardSlotsByWorldAndChallenge = new Map<string, string[]>();
    for (const cfg of runtimeBoardConfigs) {
      const key = `${String(cfg.worldId)}:${String(cfg.challengeTypeId)}`;
      const slots = boardSlotsByWorldAndChallenge.get(key) ?? [];
      slots.push(cfg.slotKey);
      boardSlotsByWorldAndChallenge.set(key, slots);
    }

    let ryoExperimentalTargets: RyoDifficultyTargets | null = null;
    let ryoTargetsInvalidError: string | null = null;
    try {
      ryoExperimentalTargets = resolveRyoMixedDifficultyTargets(this.config);
    } catch (error) {
      ryoTargetsInvalidError =
        error instanceof Error ? error.message : String(error);
    }

    const mechanics = catalog.mechanics.map((mechanic) => {
      const answerMode = generatorAnswerModeFor(mechanic.mechanicKey) ?? null;
      const generatorSupported = Boolean(answerMode);
      const runtimeCt = challengeTypeBySlug.get(mechanic.mechanicKey) ?? null;
      const runtimeStatus = runtimeCt?.status ?? null;

      let blockedCode: string | null = null;
      let blockedReason: string | null = null;

      if (mechanic.status !== 'AUTHORABLE') {
        blockedCode = 'MECHANIC_NOT_AUTHORABLE';
        blockedReason = `AUTHORING_BLOCKED — MECHANIC_NOT_AUTHORABLE (${mechanic.mechanicKey})`;
      } else if (!mechanic.profilePresent) {
        blockedCode = 'REQUIRED_MECHANIC_PROFILE_MISSING';
        blockedReason = `AUTHORING_BLOCKED — REQUIRED_MECHANIC_PROFILE_MISSING (${mechanic.profilePath})`;
      } else if (!generatorSupported) {
        blockedCode = 'MECHANIC_NOT_GENERATABLE';
        blockedReason = `MECHANIC_NOT_GENERATABLE: no authored answer mode for mechanic "${mechanic.mechanicKey}"`;
      } else if (runtimeCt?.status === WorldContentStatus.ARCHIVED) {
        blockedCode = 'CHALLENGE_TYPE_ARCHIVED';
        blockedReason = `CHALLENGE_TYPE_ARCHIVED: ChallengeType "${mechanic.mechanicKey}" is archived`;
      } else if (runtimeCt && answerMode) {
        const allowedModes = engineCompatibleItemModes(
          mechanic.mechanicKey,
          runtimeCt.answerMode,
        );
        if (!allowedModes.includes(answerMode as ChallengeAnswerMode)) {
          blockedCode = 'ANSWER_MODE_INCOMPATIBLE';
          blockedReason = `ANSWER_MODE_INCOMPATIBLE: ChallengeType "${mechanic.mechanicKey}" answerMode "${runtimeCt.answerMode}" is incompatible with "${answerMode}"`;
        }
      }

      if (
        !blockedCode &&
        mechanic.mechanicKey === 'read-your-opponent' &&
        ryoTargetsInvalidError
      ) {
        blockedCode = 'RYO_DIFFICULTY_TARGETS_INVALID';
        blockedReason = ryoTargetsInvalidError;
      }

      const isRyo = mechanic.mechanicKey === 'read-your-opponent';
      const isMarhala = mechanic.mechanicKey === 'marhala';
      const isClosest = mechanic.mechanicKey === 'closest';

      return {
        mechanicKey: mechanic.mechanicKey,
        aliases: mechanic.aliases,
        name: runtimeCt?.name ?? null,
        category:
          mechanic.category.toLowerCase() === 'signature'
            ? ('signature' as const)
            : ('standard' as const),
        boundWorldKey: mechanic.boundWorldKey,
        manifestStatus: mechanic.status,
        generatorSupported,
        answerMode,
        runtimeChallengeTypeId: runtimeCt ? String(runtimeCt._id) : null,
        runtimeStatus,
        runtimeTargetResolved: Boolean(runtimeCt),
        eligible: blockedCode === null,
        supportsDifficultySelection: isRyo || isMarhala,
        supportedDifficulties: isRyo
          ? [...RYO_REQUESTED_DIFFICULTIES]
          : isMarhala
            ? [...MARHALA_REQUESTED_DIFFICULTIES]
            : [],
        defaultDifficulty: isRyo || isMarhala ? ('mixed' as const) : null,
        difficultyDeferredReason: isClosest
          ? 'CLOSEST_DIFFICULTY_DEFERRED'
          : null,
        experimentalDifficultyDistribution: isRyo
          ? ryoExperimentalTargets
          : null,
        blockedCode,
        blockedReason,
      };
    });

    const mechanicStamps = new Map(
      catalog.mechanics.map((m) => [m.mechanicKey, m.stamp]),
    );
    const scopesByWorldKey = new Map<string, typeof catalog.scopes>();
    for (const scope of catalog.scopes) {
      const list = scopesByWorldKey.get(scope.worldKey) ?? [];
      list.push(scope);
      scopesByWorldKey.set(scope.worldKey, list);
    }

    const worlds = await inTurn(catalog.worlds, async (world) => {
      const runtimeWorld = resolveWorldInList(runtimeWorlds, world.worldKey);
      let worldBlockedCode: string | null = null;
      let worldBlockedReason: string | null = null;

      if (!catalog.globalProfilePresent) {
        worldBlockedCode = 'REQUIRED_GLOBAL_PROFILE_MISSING';
        worldBlockedReason =
          'AUTHORING_BLOCKED — REQUIRED_GLOBAL_PROFILE_MISSING';
      } else if (!world.profilePresent) {
        worldBlockedCode = 'REQUIRED_WORLD_PROFILE_MISSING';
        worldBlockedReason = `AUTHORING_BLOCKED — REQUIRED_WORLD_PROFILE_MISSING (${world.profilePath})`;
      } else if (runtimeWorld?.status === WorldContentStatus.ARCHIVED) {
        worldBlockedCode = 'WORLD_ARCHIVED';
        worldBlockedReason = `WORLD_ARCHIVED: World "${world.worldKey}" is archived`;
      }

      const worldScopes = await inTurn(
        scopesByWorldKey.get(world.worldKey) ?? [],
        async (scope) => {
          const runtimeScope = runtimeWorld
            ? resolveScopeInList(
                scopesByWorldId.get(String(runtimeWorld._id)) ?? [],
                scope.scopeKey,
              )
            : null;

          const excludedMechanicKeys = (
            runtimeScope?.excludedChallengeTypeIds ?? []
          )
            .map((id) => challengeTypeById.get(String(id))?.slug)
            .filter((slug): slug is string => Boolean(slug));

          let scopeBlockedCode: string | null = worldBlockedCode;
          let scopeBlockedReason: string | null = worldBlockedReason;

          if (!scopeBlockedCode) {
            if (!scope.scopeProfilePresent) {
              scopeBlockedCode = 'REQUIRED_SCOPE_PROFILE_MISSING';
              scopeBlockedReason = `AUTHORING_BLOCKED — REQUIRED_SCOPE_PROFILE_MISSING (${scope.scopePath})`;
            } else if (!scope.knowledgePresent) {
              scopeBlockedCode = 'REQUIRED_SCOPE_KNOWLEDGE_MISSING';
              scopeBlockedReason = `AUTHORING_BLOCKED — REQUIRED_SCOPE_KNOWLEDGE_MISSING (${scope.knowledgePath})`;
            } else if (runtimeScope?.status === WorldContentStatus.ARCHIVED) {
              scopeBlockedCode = 'SCOPE_ARCHIVED';
              scopeBlockedReason = `SCOPE_ARCHIVED: Scope "${scope.scopeKey}" is archived`;
            }
          }

          const scopeMechanics = await inTurn(mechanics, async (mechanic) => {
            const runtimeCt =
              challengeTypeBySlug.get(mechanic.mechanicKey) ?? null;
            const boardSlotKeys =
              runtimeWorld && runtimeCt
                ? (boardSlotsByWorldAndChallenge.get(
                    `${String(runtimeWorld._id)}:${String(runtimeCt._id)}`,
                  ) ?? [])
                : [];
            const onBoard = boardSlotKeys.length > 0;
            const runtimeTargetResolved = Boolean(
              runtimeWorld && runtimeScope && runtimeCt,
            );

            let comboBlockedCode: string | null = null;
            let comboBlockedReason: string | null = null;

            if (mechanic.manifestStatus !== 'AUTHORABLE') {
              comboBlockedCode = 'MECHANIC_NOT_AUTHORABLE';
              comboBlockedReason = `AUTHORING_BLOCKED — MECHANIC_NOT_AUTHORABLE (${mechanic.mechanicKey})`;
            } else if (
              mechanic.category === 'signature' &&
              mechanic.boundWorldKey &&
              mechanic.boundWorldKey !== world.worldKey
            ) {
              comboBlockedCode = 'MECHANIC_WORLD_MISMATCH';
              comboBlockedReason = `AUTHORING_BLOCKED — MECHANIC_WORLD_MISMATCH (${mechanic.mechanicKey} is bound to ${mechanic.boundWorldKey}, not ${world.worldKey})`;
            } else if (scopeBlockedCode) {
              comboBlockedCode = scopeBlockedCode;
              comboBlockedReason = scopeBlockedReason;
            } else if (
              runtimeScope &&
              runtimeCt &&
              !ScopeCompatibilityPolicy.isChallengeTypeAllowed(
                toScopeView(runtimeScope),
                String(runtimeCt._id),
              )
            ) {
              comboBlockedCode = 'CHALLENGE_TYPE_EXCLUDED_BY_SCOPE';
              comboBlockedReason = `CHALLENGE_TYPE_EXCLUDED_BY_SCOPE: ChallengeType "${mechanic.mechanicKey}" is excluded from Scope "${scope.scopeKey}"`;
            } else if (mechanic.blockedCode) {
              comboBlockedCode = mechanic.blockedCode;
              comboBlockedReason = mechanic.blockedReason;
            } else {
              // Verify canonical context resolution and rule conflicts for
              // combinations that pass all static and runtime checks.
              const verdict = await this.authoringVerdict(
                {
                  mechanicKey: mechanic.mechanicKey,
                  worldKey: world.worldKey,
                  scopeKey: scope.scopeKey,
                },
                [
                  catalog.stamp,
                  world.stamp,
                  scope.stamp,
                  mechanicStamps.get(mechanic.mechanicKey),
                ].join(' '),
              );
              comboBlockedCode = verdict.blockedCode;
              comboBlockedReason = verdict.blockedReason;
            }

            const authorable =
              comboBlockedCode === null ||
              comboBlockedCode === 'MECHANIC_NOT_GENERATABLE';
            const runtimeCompatible = ![
              'WORLD_ARCHIVED',
              'SCOPE_ARCHIVED',
              'CHALLENGE_TYPE_ARCHIVED',
              'CHALLENGE_TYPE_EXCLUDED_BY_SCOPE',
              'SIGNATURE_CHALLENGE_WORLD_MISMATCH',
              'ANSWER_MODE_INCOMPATIBLE',
            ].includes(comboBlockedCode ?? '');
            const eligible = comboBlockedCode === null;

            return {
              mechanicKey: mechanic.mechanicKey,
              category: mechanic.category,
              boundWorldKey: mechanic.boundWorldKey,
              manifestStatus: mechanic.manifestStatus,
              generatorSupported: mechanic.generatorSupported,
              answerMode: mechanic.answerMode,
              authorable,
              runtimeCompatible,
              runtimeTargetResolved,
              eligible,
              onBoard,
              offBoardAuthoringAllowed: eligible && !onBoard,
              boardSlotKeys,
              supportsDifficultySelection: mechanic.supportsDifficultySelection,
              supportedDifficulties: mechanic.supportedDifficulties,
              defaultDifficulty: mechanic.defaultDifficulty,
              difficultyDeferredReason: mechanic.difficultyDeferredReason,
              blockedCode: comboBlockedCode,
              blockedReason: comboBlockedReason,
            };
          });

          const hasEligibleMechanic = scopeMechanics.some((m) => m.eligible);

          return {
            scopeKey: scope.scopeKey,
            worldKey: world.worldKey,
            name: runtimeScope?.name ?? null,
            runtimeScopeId: runtimeScope ? String(runtimeScope._id) : null,
            runtimeStatus: runtimeScope?.status ?? null,
            runtimeTargetResolved: Boolean(runtimeScope),
            exemplarsPresent: scope.exemplarsPresent,
            excludedMechanicKeys,
            eligible: scopeBlockedCode === null && hasEligibleMechanic,
            blockedCode: scopeBlockedCode,
            blockedReason: scopeBlockedReason,
            mechanics: scopeMechanics,
          };
        },
      );

      const hasEligibleScope = worldScopes.some((s) => s.eligible);

      return {
        worldKey: world.worldKey,
        name: runtimeWorld?.name ?? null,
        runtimeWorldId: runtimeWorld ? String(runtimeWorld._id) : null,
        runtimeStatus: runtimeWorld?.status ?? null,
        runtimeTargetResolved: Boolean(runtimeWorld),
        eligible: worldBlockedCode === null && hasEligibleScope,
        blockedCode: worldBlockedCode,
        blockedReason: worldBlockedReason,
        scopes: worldScopes,
      };
    });

    const engineReadiness = this.resolveEngineReadiness();

    return {
      specVersion: GENERATION_SPEC_VERSION,
      limits: {
        minTargetCount: 1,
        maxTargetCount: this.maxBatchSize(),
        maxBatchGuidanceLength: MAX_BATCH_GUIDANCE_LENGTH,
      },
      engine: engineReadiness,
      worlds,
      scopes: worlds.flatMap((w) => w.scopes),
      mechanics,
    };
  }

  /**
   * Everything a human needs before spending: is the combination authorable,
   * what will it cost, and is there room.
   *
   * Strictly read-only. Never mutates jobs, candidates, budget documents, or
   * canonical content. Returns a deterministic `planDigest` and immutable
   * `generationSpec` for resolvable combinations.
   */
  async preflight(input: PreflightRequest): Promise<{
    resolvable: boolean;
    submissionReady?: boolean;
    planDigest?: string;
    generationPlan?: GenerationPlan;
    generationSpec?: GenerationSpecification;
    contextHash?: string;
    ruleSetDigest?: string;
    estimatedMicros?: number;
    estimatedSar?: number;
    totalEstimatedMicros?: number;
    totalEstimatedSar?: number;
    generationEstimatedMicros?: number;
    conditionalJudgeEstimatedMicros?: number;
    maxJudgeEstimatedMicros?: number;
    judgeEligible?: boolean;
    pricingConfigured: boolean;
    liveProviderEnabled: boolean;
    engineEnabled: boolean;
    providerConfigured?: boolean;
    providerReady?: boolean;
    onBoard?: boolean;
    offBoardAuthoringAllowed?: boolean;
    boardSlotKeys?: string[];
    withinBatchCap?: boolean;
    withinMonthlyBudget?: boolean;
    budget: Awaited<ReturnType<EngineBudgetService['snapshot']>>;
    /** Whether CandidateGeneratorService has an authored answer mode. */
    generatorSupported?: boolean;
    diagnostic?: PreflightDiagnostic;
    blockedCode?: string;
    blockedReason?: string;
    /** Paid searches the batch may make, at most (`estimatedSearches`). */
    estimatedSearches?: number;
    /** A balance the batch may need more of. It can still be submitted. */
    creditNotices?: CreditNotice[];
    /** With BATCH_EXCEEDS_FAMILY_ROOM: the most questions that fit now. */
    maxTargetCount?: number;
    ruleConflicts?: RuleConflict[];
  }> {
    const budget = await this.budget.snapshot();
    const engineEnabled = this.truthy(CONTENT_ENGINE_ENABLED);
    const liveProviderEnabled = this.truthy(ENGINE_LIVE_PROVIDER_ENABLED);

    let resolvedContext: ResolvedAuthoringContext | undefined;
    let contextHash: string | undefined;
    let resolvedMechanicKey: string | undefined;
    let resolvedWorldKey: string | undefined;
    let resolvedScopeKey: string | undefined;
    let ruleSetDigest: string | undefined;
    let ruleConflicts: RuleConflict[] = [];
    try {
      const context = this.contexts.resolve(input);
      resolvedContext = context;
      contextHash = context.contextHash;
      resolvedMechanicKey = context.mechanicKey;
      resolvedWorldKey = context.worldKey ?? input.worldKey;
      resolvedScopeKey = context.scopeKey ?? input.scopeKey;
      ruleSetDigest =
        context.effectiveRules?.digest ??
        createHash('sha256').update(context.contextHash).digest('hex');
      ruleConflicts = context.effectiveRules?.conflicts ?? [];
    } catch (error) {
      if (error instanceof AuthoringContextUnavailableError) {
        return {
          resolvable: false,
          submissionReady: false,
          pricingConfigured: false,
          liveProviderEnabled,
          engineEnabled,
          budget,
          blockedCode: error.code,
          blockedReason: error.message,
        };
      }
      throw error;
    }

    // A structurally conflicting configuration is reported here rather than
    // discovered after a paid call. The conflicts travel as data so a reviewer
    // sees which layer attempted what, against which constraint.
    if (ruleConflicts.length) {
      return {
        resolvable: false,
        submissionReady: false,
        contextHash,
        ruleSetDigest,
        pricingConfigured: false,
        liveProviderEnabled,
        engineEnabled,
        budget,
        blockedCode: 'AUTHORING_RULE_CONFLICT',
        blockedReason: new RuleConflictError(ruleConflicts).message,
        ruleConflicts,
      };
    }

    const answerMode = generatorAnswerModeFor(resolvedMechanicKey!);
    if (!answerMode) {
      const message = `MECHANIC_NOT_GENERATABLE: no authored answer mode for mechanic "${resolvedMechanicKey}"`;
      return {
        resolvable: true,
        submissionReady: false,
        contextHash,
        ruleSetDigest,
        pricingConfigured: false,
        liveProviderEnabled,
        engineEnabled,
        budget,
        generatorSupported: false,
        diagnostic: { code: 'MECHANIC_NOT_GENERATABLE', message },
        blockedCode: 'MECHANIC_NOT_GENERATABLE',
        blockedReason: message,
      };
    }

    // Validate candidate count capacity, difficulty, and batch guidance.
    try {
      validateTargetCount(input.targetCount, this.maxBatchSize());
      resolveRequestedDifficulty(resolvedMechanicKey!, input.difficulty);
      normalizeBatchGuidance(input.batchGuidance);
      normalizeBatchIntentId(input.batchIntentId);
    } catch (error) {
      if (error instanceof GenerationSpecValidationError) {
        return {
          resolvable: false,
          submissionReady: false,
          contextHash,
          ruleSetDigest,
          pricingConfigured: false,
          liveProviderEnabled,
          engineEnabled,
          budget,
          generatorSupported: true,
          diagnostic: { code: error.code, message: error.message },
          blockedCode: error.code,
          blockedReason: error.message,
        };
      }
      throw error;
    }

    // Validate canonical runtime compatibility (archived entities, Scope
    // exclusions, signature bindings, on-board vs off-board status).
    const runtimeCheck = await this.evaluateRuntimeCompatibility({
      worldKey: resolvedWorldKey!,
      scopeKey: resolvedScopeKey!,
      mechanicKey: resolvedMechanicKey!,
      answerMode,
    });
    if (!runtimeCheck.compatible) {
      return {
        resolvable: false,
        submissionReady: false,
        contextHash,
        ruleSetDigest,
        pricingConfigured: false,
        liveProviderEnabled,
        engineEnabled,
        budget,
        generatorSupported: true,
        onBoard: runtimeCheck.onBoard,
        offBoardAuthoringAllowed: false,
        boardSlotKeys: runtimeCheck.boardSlotKeys,
        diagnostic: {
          code: runtimeCheck.blockedCode!,
          message: runtimeCheck.blockedReason!,
        },
        blockedCode: runtimeCheck.blockedCode,
        blockedReason: runtimeCheck.blockedReason,
      };
    }

    const { gap: inventoryGap, records: history } = await this.historyFor(
      input,
      resolvedWorldKey!,
      resolvedScopeKey!,
    );
    if (inventoryGap) {
      const message = `Historical inventory could not be verified completely (${inventoryGap}); resolve inventory issues before generation.`;
      return {
        resolvable: true,
        submissionReady: false,
        contextHash,
        ruleSetDigest,
        pricingConfigured: false,
        liveProviderEnabled,
        engineEnabled,
        budget,
        generatorSupported: true,
        diagnostic: { code: 'HISTORICAL_INVENTORY_INCOMPLETE', message },
        blockedCode: 'HISTORICAL_INVENTORY_INCOMPLETE',
        blockedReason: message,
      };
    }

    let generationSpec: GenerationSpecification;
    try {
      generationSpec = buildGenerationSpecification({
        config: this.config,
        context: {
          worldKey: resolvedWorldKey!,
          scopeKey: resolvedScopeKey!,
          mechanicKey: resolvedMechanicKey!,
          contextHash: contextHash!,
          effectiveRules: {
            version: 1,
            digest: ruleSetDigest!,
            rules: [],
            resolved: [],
            conflicts: [],
            structuredSources: [],
          },
        },
        targetCount: input.targetCount,
        difficulty: input.difficulty,
        batchGuidance: input.batchGuidance,
        batchIntentId: input.batchIntentId,
        familyKeys: input.familyKeys,
        automatic: input.automatic,
      });
    } catch (error) {
      if (error instanceof GenerationSpecValidationError) {
        return {
          resolvable: false,
          submissionReady: false,
          contextHash,
          ruleSetDigest,
          pricingConfigured: false,
          liveProviderEnabled,
          engineEnabled,
          budget,
          generatorSupported: true,
          diagnostic: { code: error.code, message: error.message },
          blockedCode: error.code,
          blockedReason: error.message,
        };
      }
      throw error;
    }

    const readiness = this.resolveEngineReadiness({
      targetCount: generationSpec.targetCount,
      outputTokensPerCandidate: generationSpec.outputTokensPerCandidate,
    });

    try {
      const { plan: generationPlan } = await this.resolveGenerationPlan(
        generationSpec,
        history,
      );
      const costPlan = this.estimateBatchCost(
        resolvedContext!,
        generationSpec,
        generationPlan,
        await this.tasteFor(generationSpec, generationPlan),
      );
      const {
        estimatedMicros,
        generationEstimatedMicros,
        conditionalJudgeEstimatedMicros,
        maxJudgeEstimatedMicros,
        judgeEligible,
      } = costPlan;

      const batchCapMicros =
        typeof this.budget.batchCapMicros === 'function'
          ? this.budget.batchCapMicros()
          : undefined;
      const totalEstimatedMicros =
        generationEstimatedMicros + maxJudgeEstimatedMicros;
      const withinBatchCap =
        batchCapMicros !== undefined
          ? totalEstimatedMicros <= batchCapMicros
          : true;
      const withinMonthlyBudget =
        totalEstimatedMicros <= budget.availableMicros;

      const planDigest = computePreflightPlanDigest({
        spec: generationSpec,
        estimatedMicros,
        pricingConfigured: true,
        engineEnabled,
        liveProviderEnabled,
        providerReady: readiness.providerReady,
        generationPlanDigest: generationPlan.digest,
      });

      // The runtime refuses such a batch before generating; saying so here
      // keeps the production list from queueing batches that would only be parked.
      const creditBatch = {
        mechanicKey: resolvedMechanicKey!,
        scopeKey: resolvedScopeKey!,
        slots: generationPlan.slots,
        families: resolvedContext?.canonicalFamilies?.families,
      };
      const spentService = await this.spentSearchService(creditBatch);
      const searchCreditsSpent = spentService !== null;
      const cleaningLow = await this.credits?.cleaningCreditLow(creditBatch, {
        preview: true,
      });
      const creditNotices: CreditNotice[] = cleaningLow
        ? [{ service: 'openrouter', state: 'low' }]
        : [];
      const submissionReady =
        readiness.submissionReady &&
        withinBatchCap &&
        withinMonthlyBudget &&
        !searchCreditsSpent;
      const blockedCode = !readiness.submissionReady
        ? (readiness.blockedCode ?? undefined)
        : !withinBatchCap
          ? 'BATCH_CAP_EXCEEDED'
          : !withinMonthlyBudget
            ? 'MONTHLY_BUDGET_EXCEEDED'
            : searchCreditsSpent
              ? SEARCH_CREDITS_EXHAUSTED
              : undefined;
      const blockedReason = !readiness.submissionReady
        ? (readiness.blockedReason ?? undefined)
        : !withinBatchCap
          ? `BATCH_CAP_EXCEEDED: estimated total job cost ${totalEstimatedMicros} micros exceeds batch cap ${batchCapMicros} micros`
          : !withinMonthlyBudget
            ? `MONTHLY_BUDGET_EXCEEDED: estimated total job cost ${totalEstimatedMicros} micros exceeds available monthly budget ${budget.availableMicros} micros`
            : spentService === 'serper'
              ? `${SEARCH_CREDITS_EXHAUSTED}: Serper balance is spent; top it up in the Serper dashboard, then try again in a minute`
              : spentService === 'brave'
                ? `${SEARCH_CREDITS_EXHAUSTED}: Brave Search answered 402; top up its balance, then wait up to five minutes`
                : undefined;

      return {
        resolvable: true,
        submissionReady,
        planDigest,
        generationPlan,
        generationSpec,
        contextHash,
        ruleSetDigest,
        estimatedMicros,
        estimatedSar: microsToSar(estimatedMicros),
        totalEstimatedMicros,
        totalEstimatedSar: microsToSar(totalEstimatedMicros),
        generationEstimatedMicros,
        conditionalJudgeEstimatedMicros,
        maxJudgeEstimatedMicros,
        judgeEligible,
        pricingConfigured: true,
        liveProviderEnabled,
        engineEnabled,
        providerConfigured: readiness.providerConfigured,
        providerReady: readiness.providerReady,
        onBoard: runtimeCheck.onBoard,
        offBoardAuthoringAllowed: runtimeCheck.offBoardAuthoringAllowed,
        boardSlotKeys: runtimeCheck.boardSlotKeys,
        withinBatchCap,
        withinMonthlyBudget,
        budget,
        generatorSupported: true,
        estimatedSearches: estimatedSearches(creditBatch),
        ...(blockedCode ? { blockedCode, blockedReason } : {}),
        ...(creditNotices.length ? { creditNotices } : {}),
      };
    } catch (error) {
      if (error instanceof BatchTooBigError) {
        return {
          resolvable: true,
          submissionReady: false,
          generationSpec,
          contextHash,
          ruleSetDigest,
          pricingConfigured: true,
          liveProviderEnabled,
          engineEnabled,
          providerConfigured: readiness.providerConfigured,
          providerReady: readiness.providerReady,
          onBoard: runtimeCheck.onBoard,
          offBoardAuthoringAllowed: runtimeCheck.offBoardAuthoringAllowed,
          boardSlotKeys: runtimeCheck.boardSlotKeys,
          budget,
          generatorSupported: true,
          diagnostic: {
            code: error.code,
            message: error.message,
          },
          blockedCode: error.code,
          blockedReason: error.message,
          maxTargetCount: error.maxTargetCount,
        };
      }
      if (error instanceof AllFamiliesUnavailableError) {
        return {
          resolvable: true,
          submissionReady: false,
          generationSpec,
          contextHash,
          ruleSetDigest,
          pricingConfigured: true,
          liveProviderEnabled,
          engineEnabled,
          providerConfigured: readiness.providerConfigured,
          providerReady: readiness.providerReady,
          onBoard: runtimeCheck.onBoard,
          offBoardAuthoringAllowed: runtimeCheck.offBoardAuthoringAllowed,
          boardSlotKeys: runtimeCheck.boardSlotKeys,
          budget,
          generatorSupported: true,
          diagnostic: { code: error.code, message: error.message },
          blockedCode: error.code,
          blockedReason: error.message,
        };
      }
      if (error instanceof PricingUnavailableError) {
        // Not an error state for a preflight — it is the answer. No price, no
        // estimate, and the engine will refuse to reserve later for the same
        // reason.
        const planDigest = computePreflightPlanDigest({
          spec: generationSpec,
          estimatedMicros: null,
          pricingConfigured: false,
          engineEnabled,
          liveProviderEnabled,
          providerReady: readiness.providerReady,
        });
        return {
          resolvable: true,
          submissionReady: false,
          planDigest,
          generationSpec,
          contextHash,
          ruleSetDigest,
          pricingConfigured: false,
          liveProviderEnabled,
          engineEnabled,
          providerConfigured: readiness.providerConfigured,
          providerReady: readiness.providerReady,
          onBoard: runtimeCheck.onBoard,
          offBoardAuthoringAllowed: runtimeCheck.offBoardAuthoringAllowed,
          boardSlotKeys: runtimeCheck.boardSlotKeys,
          budget,
          generatorSupported: true,
          blockedCode: 'PRICING_NOT_CONFIGURED',
          blockedReason: error.message,
        };
      }
      throw error;
    }
  }

  /**
   * Submit a generation job idempotently.
   *
   * Enforces candidate capacity limits, canonical World/Scope/mechanic
   * compatibility, difficulty and guidance constraints, provider/model/pricing/
   * live flag completeness, preflight plan digest matching, and authenticated
   * Admin attribution.
   */
  async submit(
    input: SubmitJobRequest,
    actor?: EngineAdminActor,
  ): Promise<{
    jobId: string;
    created: boolean;
    contextHash: string;
    planDigest?: string;
    generationSpec?: GenerationSpecification;
    createdBy?: string | null;
    createdByEmail?: string | null;
  }> {
    try {
      validateTargetCount(input.targetCount, this.maxBatchSize());
    } catch (error) {
      if (error instanceof GenerationSpecValidationError) {
        throw new BadRequestException({
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }

    let resolvedContext: ResolvedAuthoringContext;
    let contextHash: string;
    let resolvedMechanicKey: string;
    let resolvedWorldKey: string;
    let resolvedScopeKey: string;
    let ruleSetDigest: string;
    try {
      const context = this.contexts.resolve(input);
      assertNoRuleConflicts(context.effectiveRules);
      resolvedContext = context;
      contextHash = context.contextHash;
      resolvedMechanicKey = context.mechanicKey;
      resolvedWorldKey = context.worldKey ?? input.worldKey;
      resolvedScopeKey = context.scopeKey ?? input.scopeKey;
      ruleSetDigest =
        context.effectiveRules?.digest ??
        createHash('sha256').update(context.contextHash).digest('hex');
    } catch (error) {
      if (
        error instanceof AuthoringContextUnavailableError ||
        error instanceof RuleConflictError
      ) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }

    // Submission must enforce the same capability boundary as preflight. A
    // caller may skip preflight, and an unsupported mechanic must never become
    // a persisted job that can later reach queueing, budgeting, or a provider.
    const answerMode = generatorAnswerModeFor(resolvedMechanicKey);
    if (!answerMode) {
      const message = `MECHANIC_NOT_GENERATABLE: no authored answer mode for mechanic "${resolvedMechanicKey}"`;
      throw new BadRequestException({
        code: 'MECHANIC_NOT_GENERATABLE',
        message,
      });
    }

    let generationSpec: GenerationSpecification;
    try {
      generationSpec = buildGenerationSpecification({
        config: this.config,
        context: {
          worldKey: resolvedWorldKey,
          scopeKey: resolvedScopeKey,
          mechanicKey: resolvedMechanicKey,
          contextHash,
          effectiveRules: {
            version: 1,
            digest: ruleSetDigest,
            rules: [],
            resolved: [],
            conflicts: [],
            structuredSources: [],
          },
        },
        targetCount: input.targetCount,
        difficulty: input.difficulty,
        batchGuidance: input.batchGuidance,
        batchIntentId: input.batchIntentId,
        familyKeys: input.familyKeys,
        automatic: input.automatic,
      });
    } catch (error) {
      if (error instanceof GenerationSpecValidationError) {
        throw new BadRequestException({
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }

    const runtimeCheck = await this.evaluateRuntimeCompatibility({
      worldKey: resolvedWorldKey,
      scopeKey: resolvedScopeKey,
      mechanicKey: resolvedMechanicKey,
      answerMode,
    });
    if (!runtimeCheck.compatible) {
      throw new BadRequestException({
        code: runtimeCheck.blockedCode,
        message: runtimeCheck.blockedReason,
      });
    }

    const { gap: inventoryGap, records: history } = await this.historyFor(
      input,
      resolvedWorldKey,
      resolvedScopeKey,
    );
    if (inventoryGap) {
      throw new BadRequestException({
        code: 'HISTORICAL_INVENTORY_INCOMPLETE',
        message: `Historical inventory could not be verified completely (${inventoryGap}); resolve inventory issues before generation.`,
      });
    }

    // Enforce provider, model, pricing, and live flags when budget/config is wired.
    const hasExplicitEngineConfig =
      this.config.get<string>(CONTENT_ENGINE_ENABLED) !== undefined ||
      this.config.get<string>('ENGINE_PROVIDER_NAME') !== undefined ||
      this.config.get<string>('ENGINE_GENERATION_MODEL') !== undefined ||
      typeof this.budget?.estimate === 'function' ||
      this.aiProvider !== undefined;

    let currentPlanDigest: string | undefined;
    let approvedPlan: GenerationPlan | undefined;
    let approvedTaste: BatchTaste | undefined;
    if (hasExplicitEngineConfig) {
      const readiness = this.resolveEngineReadiness({
        targetCount: generationSpec.targetCount,
        outputTokensPerCandidate: generationSpec.outputTokensPerCandidate,
      });
      if (!readiness.submissionReady) {
        throw new BadRequestException({
          code: readiness.blockedCode ?? 'PROVIDER_CONFIG_INCOMPLETE',
          message:
            readiness.blockedReason ??
            'PROVIDER_CONFIG_INCOMPLETE: provider, model, pricing, or live flags are incomplete',
        });
      }

      const { plan: generationPlan, resolved: planResolved } =
        await this.resolveGenerationPlan(generationSpec, history).catch(
          (error) => {
            if (error instanceof BatchTooBigError) {
              throw new BadRequestException({
                code: error.code,
                message: error.message,
                maxTargetCount: error.maxTargetCount,
              });
            }
            if (error instanceof AllFamiliesUnavailableError) {
              throw new BadRequestException({
                code: error.code,
                message: error.message,
              });
            }
            throw error;
          },
        );
      const taste = await this.tasteFor(generationSpec, generationPlan);
      const costPlan = this.estimateBatchCost(
        resolvedContext,
        generationSpec,
        generationPlan,
        taste,
      );
      const { estimatedMicros } = costPlan;
      const totalEstimatedMicros =
        costPlan.generationEstimatedMicros + costPlan.maxJudgeEstimatedMicros;

      const budget =
        typeof this.budget?.snapshot === 'function'
          ? await this.budget.snapshot()
          : undefined;
      const batchCapMicros =
        typeof this.budget?.batchCapMicros === 'function'
          ? this.budget.batchCapMicros()
          : undefined;
      if (
        batchCapMicros !== undefined &&
        totalEstimatedMicros > batchCapMicros
      ) {
        throw new BadRequestException({
          code: 'BATCH_CAP_EXCEEDED',
          message: `BATCH_CAP_EXCEEDED: estimated total job cost ${totalEstimatedMicros} micros exceeds batch cap ${batchCapMicros} micros`,
        });
      }
      if (budget && totalEstimatedMicros > budget.availableMicros) {
        throw new BadRequestException({
          code: 'MONTHLY_BUDGET_EXCEEDED',
          message: `MONTHLY_BUDGET_EXCEEDED: estimated total job cost ${totalEstimatedMicros} micros exceeds available monthly budget ${budget.availableMicros} micros`,
        });
      }

      currentPlanDigest = computePreflightPlanDigest({
        spec: generationSpec,
        estimatedMicros,
        pricingConfigured: true,
        engineEnabled: readiness.engineEnabled,
        liveProviderEnabled: readiness.liveProviderEnabled,
        providerReady: readiness.providerReady,
        generationPlanDigest: generationPlan.digest,
      });

      const suppliedDigest = input.planDigest?.trim();
      if (!suppliedDigest) {
        throw new BadRequestException({
          code: 'PREFLIGHT_PLAN_DIGEST_REQUIRED',
          message:
            'PREFLIGHT_PLAN_DIGEST_REQUIRED: planDigest from preflight is required before submitting a job',
        });
      }
      if (suppliedDigest !== currentPlanDigest) {
        throw new ConflictException({
          code: 'PREFLIGHT_PLAN_DRIFT',
          message:
            'PREFLIGHT_PLAN_DRIFT: generation plan has changed since preflight; run preflight again before submitting',
        });
      }
      // The digest matched, so this is exactly the plan the Admin approved
      // and was priced. Persisting it is what lets Runtime execute it rather
      // than re-plan against coverage that may have moved since.
      if (planResolved) {
        approvedPlan = generationPlan;
        approvedTaste = taste;
      }
    } else if (input.planDigest !== undefined) {
      const engineEnabled = this.truthy(CONTENT_ENGINE_ENABLED);
      const liveProviderEnabled = this.truthy(ENGINE_LIVE_PROVIDER_ENABLED);
      currentPlanDigest = computePreflightPlanDigest({
        spec: generationSpec,
        estimatedMicros: null,
        pricingConfigured: false,
        engineEnabled,
        liveProviderEnabled,
        providerReady: true,
      });
      const suppliedDigest = input.planDigest?.trim();
      if (!suppliedDigest) {
        throw new BadRequestException({
          code: 'PREFLIGHT_PLAN_DIGEST_REQUIRED',
          message:
            'PREFLIGHT_PLAN_DIGEST_REQUIRED: planDigest from preflight is required before submitting a job',
        });
      }
      if (suppliedDigest !== currentPlanDigest) {
        throw new ConflictException({
          code: 'PREFLIGHT_PLAN_DRIFT',
          message:
            'PREFLIGHT_PLAN_DRIFT: generation plan has changed since preflight; run preflight again before submitting',
        });
      }
    }

    const result = await this.jobs.submit({
      mechanicKey: input.mechanicKey,
      worldKey: input.worldKey,
      scopeKey: input.scopeKey,
      targetCount: input.targetCount,
      // The context hash is part of the request identity: a Skill edit makes
      // this genuinely different work, while a repeated click does not.
      contextRevision: contextHash,
      generationSpec,
      ...(currentPlanDigest ? { planDigest: currentPlanDigest } : {}),
      ...(approvedPlan ? { approvedPlan } : {}),
      ...(approvedTaste ? { approvedTaste } : {}),
      ...(actor
        ? {
            createdBy: actor.actorId,
            createdByEmail: actor.actorEmail,
          }
        : {}),
    });
    this.logger.log({
      event: 'engine_job_submitted',
      jobId: result.jobId,
      created: result.created,
      mechanicKey: input.mechanicKey,
      scopeKey: input.scopeKey,
      actorId: actor?.actorId ?? null,
    });
    // Starts now, or waits its turn behind this admin's other batches.
    await this.queue?.startNext(actor?.actorId);
    return {
      jobId: result.jobId,
      created: result.created,
      contextHash,
      ...(currentPlanDigest ? { planDigest: currentPlanDigest } : {}),
      ...(result.generationSpec
        ? { generationSpec: result.generationSpec }
        : {}),
      ...(actor
        ? {
            createdBy: actor.actorId,
            createdByEmail: actor.actorEmail,
          }
        : {}),
    };
  }

  /**
   * Execute one exact job by `jobId`, attributed to the authenticated Admin.
   *
   * Never leases or executes a different queued job, and fails closed if the
   * target job is a legacy record with insufficient provenance.
   */
  async runJob(
    jobId: string,
    actor: EngineAdminActor,
  ): Promise<{ jobId: string | null; alreadyRunning: boolean }> {
    const trimmedJobId = jobId?.trim();
    if (!trimmedJobId) {
      throw new BadRequestException({
        code: 'JOB_ID_REQUIRED',
        message:
          'JOB_ID_REQUIRED: exact jobId is required to execute a generation job',
      });
    }
    if (!actor?.actorId?.trim()) {
      throw new BadRequestException({
        code: 'AUTHENTICATED_ADMIN_REQUIRED',
        message:
          'AUTHENTICATED_ADMIN_REQUIRED: authenticated Admin identity is required to run a job',
      });
    }

    const owner = `admin:${actor.actorId.trim()}`;
    if (this.running.has(trimmedJobId)) {
      return { jobId: trimmedJobId, alreadyRunning: true };
    }

    const existing = await this.jobs.findById(trimmedJobId);
    if (!existing) {
      throw new NotFoundException(`Job ${trimmedJobId} not found`);
    }

    if (existing.status === 'leased') {
      const now = new Date();
      if (!existing.leaseExpiresAt || existing.leaseExpiresAt >= now) {
        return { jobId: trimmedJobId, alreadyRunning: true };
      }
    }

    if (
      existing.cancellationRequested ||
      existing.status === 'cancelled' ||
      existing.status === 'completed' ||
      existing.status === 'failed' ||
      existing.status === 'awaiting_review'
    ) {
      throw new ConflictException({
        code: 'JOB_NOT_RUNNABLE',
        message: `JOB_NOT_RUNNABLE: job ${trimmedJobId} is in status "${existing.status}"`,
      });
    }

    if (
      !isGenerationSpecificationComplete(existing.generationSpec) ||
      existing.generationSpec.mechanicKey !== existing.mechanicKey ||
      existing.generationSpec.worldKey !== existing.worldKey ||
      existing.generationSpec.scopeKey !== existing.scopeKey ||
      existing.generationSpec.targetCount !== existing.targetCount
    ) {
      throw new ConflictException({
        code: 'JOB_PROVENANCE_INSUFFICIENT',
        message: `JOB_PROVENANCE_INSUFFICIENT: job ${trimmedJobId} lacks a complete generationSpecification and cannot be executed`,
      });
    }

    // One batch per admin: with another under way this one takes its turn.
    if (
      this.running.has(owner) ||
      (existing.status === 'queued' &&
        (await this.queue?.isBusy(actor.actorId.trim())))
    ) {
      await this.queue?.add(trimmedJobId);
      return { jobId: trimmedJobId, alreadyRunning: true };
    }

    this.running.add(trimmedJobId);
    this.running.add(owner);
    try {
      const result = await this.orchestrator.runJob(trimmedJobId, owner, {
        actorId: actor.actorId.trim(),
        actorEmail: actor.actorEmail?.trim() ?? null,
      });
      return { jobId: result?.jobId ?? null, alreadyRunning: false };
    } catch (error) {
      if (error instanceof BudgetExceededError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    } finally {
      this.running.delete(trimmedJobId);
      this.running.delete(owner);
      for (const adminId of new Set([actor.actorId.trim(), existing.createdBy]))
        await this.queue?.startNext(adminId);
    }
  }

  /**
   * Run one job now, under an explicit owner.
   *
   * Two guards against a double click: the in-process set below, and — the one
   * that actually matters across processes — the job lease the orchestrator
   * takes. The set only spares the database a pointless contended claim.
   */
  async runNow(
    owner: string,
    jobId?: string,
    actor?: EngineAdminActor,
  ): Promise<{ jobId: string | null; alreadyRunning: boolean }> {
    if (jobId) {
      return this.runJob(
        jobId,
        actor ?? {
          actorId: owner.replace(/^admin:/, ''),
          actorEmail: '',
        },
      );
    }
    if (this.running.has(owner)) return { jobId: null, alreadyRunning: true };
    this.running.add(owner);
    try {
      const result = await this.orchestrator.runNext(owner);
      return { jobId: result?.jobId ?? null, alreadyRunning: false };
    } catch (error) {
      if (error instanceof BudgetExceededError)
        throw new BadRequestException(error.message);
      throw error;
    } finally {
      this.running.delete(owner);
    }
  }

  private formatJobView(
    jobId: string,
    job: EngineJobDocument,
    spend: { spentMicros: number; reservedMicros: number; calls: number },
    candidates: Record<string, number>,
    queuePosition: number | null,
  ): Record<string, unknown> {
    const provenanceComplete =
      isGenerationSpecificationComplete(job.generationSpec) &&
      job.generationSpec.mechanicKey === job.mechanicKey &&
      job.generationSpec.worldKey === job.worldKey &&
      job.generationSpec.scopeKey === job.scopeKey &&
      job.generationSpec.targetCount === job.targetCount;
    const timestamps = job as unknown as {
      createdAt?: Date | string;
      updatedAt?: Date | string;
    };

    return {
      jobId,
      worldKey: job.worldKey,
      scopeKey: job.scopeKey,
      mechanicKey: job.mechanicKey,
      targetCount: job.targetCount,
      status: job.status,
      // «بالدور»: 1 is the next to start. Null when it is not in the queue.
      queuePosition,
      pipelineStage: job.pipelineStage,
      attempts: job.attempts,
      cancellationRequested: job.cancellationRequested,
      awaitingReviewReason: job.awaitingReviewReason ?? null,
      // «ولّدنا 13 من 15»: how far short the batch ended, and why.
      shortfall: job.shortfall ?? null,
      // Which paid service ran out, or was low, while it ran.
      creditNotices: job.creditNotices ?? [],
      notes: job.notes ?? [],
      // Null on a job from before searches were counted.
      searchUsage: job.searchUsage ?? null,
      lastError: job.lastError ?? null,
      specVersion: job.specVersion ?? job.generationSpec?.specVersion ?? null,
      generationSpec: job.generationSpec
        ? freezeGenerationSpecification(job.generationSpec)
        : null,
      planDigest: job.planDigest ?? null,
      pinnedPlan:
        (
          job as unknown as {
            stageCheckpoints?: {
              context_resolved?: { pinnedPlan?: unknown };
            };
          }
        )?.stageCheckpoints?.context_resolved?.pinnedPlan ?? null,
      provenanceComplete,
      createdBy: job.createdBy ?? null,
      createdByEmail: job.createdByEmail ?? null,
      lastExecutedBy: job.lastExecutedBy ?? null,
      lastExecutedByEmail: job.lastExecutedByEmail ?? null,
      createdAt: timestamps.createdAt ?? null,
      updatedAt: timestamps.updatedAt ?? null,
      candidates,
      spentMicros: spend.spentMicros,
      spentSar: microsToSar(spend.spentMicros),
      outstandingReservedMicros: spend.reservedMicros,
      providerCalls: spend.calls,
    };
  }

  private async queuePositions(
    jobs: readonly EngineJobDocument[],
  ): Promise<Map<string, number>> {
    const admins = new Set(
      jobs.flatMap((job) =>
        job.status === 'queued' && job.queuedAt && job.createdBy
          ? [job.createdBy]
          : [],
      ),
    );
    return admins.size ? this.jobs.queuePositions([...admins]) : new Map();
  }

  /** Progress for one job: stage, attempts, failure, and what it has spent. */
  async status(jobId: string): Promise<Record<string, unknown> | null> {
    const job = await this.jobs.findById(jobId);
    if (!job) return null;
    const spend = await this.budget.spentForJob(jobId);
    const counts = await this.candidates.aggregate<{
      _id: string;
      count: number;
    }>([
      { $match: { jobId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    return this.formatJobView(
      jobId,
      job,
      spend,
      Object.fromEntries(counts.map((row) => [row._id, row.count])),
      (await this.queuePositions([job])).get(jobId) ?? null,
    );
  }

  /**
   * Read-only paginated job listing with candidate status counts and ledger spend.
   */
  async listJobs(query?: {
    cursor?: string;
    limit?: number;
    status?: string;
    worldKey?: string;
    scopeKey?: string;
    mechanicKey?: string;
    batchIntentId?: string;
  }): Promise<{
    items: Record<string, unknown>[];
    nextCursor: string | null;
  }> {
    const page = await this.jobs.list(query);
    if (page.items.length === 0) {
      return { items: [], nextCursor: null };
    }

    const jobIds = page.items.map((job) =>
      String((job as { _id?: unknown })._id ?? ''),
    );
    const [candidateRows, spends, positions] = await Promise.all([
      this.candidates.aggregate<{
        _id: { jobId: string; status: string };
        count: number;
      }>([
        { $match: { jobId: { $in: jobIds } } },
        {
          $group: {
            _id: { jobId: '$jobId', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      Promise.all(jobIds.map((jobId) => this.budget.spentForJob(jobId))),
      this.queuePositions(page.items),
    ]);

    const candidatesByJob = new Map<string, Record<string, number>>();
    for (const row of candidateRows) {
      const id = row?._id?.jobId;
      const st = row?._id?.status;
      if (!id || !st) continue;
      const existing = candidatesByJob.get(id) ?? {};
      existing[st] = row.count;
      candidatesByJob.set(id, existing);
    }

    const items = page.items.map((job, idx) => {
      const jobId = jobIds[idx];
      return this.formatJobView(
        jobId,
        job,
        spends[idx] ?? { spentMicros: 0, reservedMicros: 0, calls: 0 },
        candidatesByJob.get(jobId) ?? {},
        positions.get(jobId) ?? null,
      );
    });

    return {
      items,
      nextCursor: page.nextCursor,
    };
  }

  cancel(jobId: string): Promise<boolean> {
    return this.jobs.requestCancellation(jobId);
  }
}

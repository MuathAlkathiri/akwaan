import { ContentEngineDeletionParticipant } from './application/content-engine-deletion.participant';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ContentItemService } from '../world-content/application/content-item.service';
import { ContentItemCompatibilityPolicy } from '../world-content/domain/content-item-compatibility.policy';
import { ChallengeTypeRepository } from '../world-content/persistence/challenge-type.repository';
import { BombClipQuestionService } from './application/bomb-clip-question.service';
import { ContentItemRepository } from '../world-content/persistence/content-item.repository';
import { ScopeRepository } from '../world-content/persistence/scope.repository';
import { WorldChallengeConfigurationRepository } from '../world-content/persistence/world-challenge-configuration.repository';
import { WorldRepository } from '../world-content/persistence/world.repository';
import {
  ChallengeType,
  ChallengeTypeSchema,
} from '../world-content/schemas/challenge-type.schema';
import {
  ContentItem,
  ContentItemSchema,
} from '../world-content/schemas/content-item.schema';
import { Scope, ScopeSchema } from '../world-content/schemas/scope.schema';
import {
  WorldChallengeConfiguration,
  WorldChallengeConfigurationSchema,
} from '../world-content/schemas/world-challenge-configuration.schema';
import { World, WorldSchema } from '../world-content/schemas/world.schema';
import {
  AnswerAlias,
  AnswerAliasSchema,
} from '../world-content/schemas/answer-alias.schema';
import { AnswerAliasAdminService } from './application/answer-alias-admin.service';
import { ContentEngineAnswerAliasController } from './presentation/content-engine-answer-alias.controller';
import { AuthoringContextService } from './application/authoring-context.service';
import { CandidateGeneratorService } from './application/candidate-generator.service';
import { DeterministicScreenService } from './application/deterministic-screen.service';
import { FactVerificationService } from './application/fact-verification.service';
import { QualityJudgeService } from './application/quality-judge.service';
import { CandidateCompatibilityService } from './application/candidate-compatibility.service';
import { ContentEngineOrchestratorService } from './application/content-engine-orchestrator.service';
import { EngineLeaseRecoverySweeper } from './application/engine-lease-recovery.sweeper';
import { ContentEngineReviewService } from './application/content-engine-review.service';
import { HistoricalCoverageService } from './application/historical-coverage.service';
import { GenerationPlannerService } from './application/generation-planner.service';
import { EngineBudgetService } from './application/engine-budget.service';
import { GenerationJobService } from './application/generation-job.service';
import type { AiProvider } from '../ai-agent/domain/ai-provider.interface';
import {
  CONTENT_ENGINE_ENABLED,
  ENGINE_AI_PROVIDER,
  ENGINE_IMAGE_PROVIDER,
  ENGINE_LIVE_PROVIDER_ENABLED,
} from './domain/content-engine.constants';
import { AnthropicAiProvider } from './infrastructure/anthropic-ai.provider';
import { OpenRouterAiProvider } from './infrastructure/openrouter-ai.provider';
import { WigoloClient } from '../ai-agent/infrastructure/wigolo/wigolo-client';
import {
  FACT_EVIDENCE_RETRIEVER,
  FactEvidenceRetriever,
} from './domain/fact-verification.types';
import { factEvidenceRetrieverFor } from './infrastructure/fact-evidence-retriever.factory';
import { FactEvidenceAssessorService } from './application/fact-evidence-assessor.service';
import { EngineImageIngestionService } from './infrastructure/engine-image-ingestion.service';
import { WikimediaMediaDiscoveryProvider } from './infrastructure/wikimedia-media-discovery.provider';
import { CloudPartSegmentationProvider } from './infrastructure/cloud-part-segmentation.provider';
import { CloudImageEditingProvider } from './infrastructure/cloud-image-editing.provider';
import { ENGINE_CREDIT_CHECK_PROVIDER } from './application/engine-credit-check.service';
import { GEMINI_IMAGE_TEXT_CLEANER_PROVIDER } from './infrastructure/gemini-image-text-cleaner.provider';
import {
  ENGINE_IMAGE_EDITING_PROVIDER,
  ENGINE_IMAGE_SEGMENTATION_PROVIDER,
  ENGINE_MEDIA_DISCOVERY_PROVIDER,
  ImageEditingProvider,
  ImageSegmentationProvider,
  MediaDiscoveryProvider as OddPieceMediaDiscoveryProvider,
} from './domain/media-acquisition.ports';
import { resolveEngineMediaFlags } from './domain/engine-media-flags';
import { OddPieceMediaEnrichmentService } from './application/odd-piece-media-enrichment.service';
import { EngineAudioIngestionService } from './infrastructure/engine-audio-ingestion.service';
import { SvgRasterizer } from './infrastructure/svg-rasterizer';
import { ComposedVisualService } from './application/composed-visual.service';
import { FcCardComposer } from './application/fc-card-composer.service';
import { FcCardQuestionService } from './application/fc-card-question.service';
import { MinecraftCraftingComposer } from './application/minecraft-crafting-composer.service';
import { MinecraftCraftingQuestionService } from './application/minecraft-crafting-question.service';
import { RecipeCompositor } from './application/recipe-compositor.service';
import { RecipeQuestionService } from './application/recipe-question.service';
import { SourcedNumberQuestionService } from './application/sourced-number-question.service';
import { LaTahriqhaDishService } from './application/la-tahriqha-dish.service';
import { LaqathaFilmService } from './application/laqatha-film.service';
import { TravelCallPlaceService } from './application/travel-call-place.service';
import { WikipediaArticleReader } from './infrastructure/wikipedia-article.reader';
import { BombPictureService } from './application/bomb-picture.service';
import { FcCard, FcCardSchema } from '../world-content/schemas/fc-card.schema';
import { DifferenceSceneService } from './application/difference-scene.service';
import { DifferenceSceneStore } from './infrastructure/difference-scene.store';
import {
  EngineDifferenceSceneDocument,
  EngineDifferenceSceneSchema,
} from './schemas/engine-difference-scene.schema';
import { MediaStorageModule } from '../../common/uploads/media-storage.module';
import { LocalImageStorageService } from '../../common/uploads/local-image-storage.service';
import { ImageDownloadService } from '../ai-agent/infrastructure/assets/image-download.service';
import { CandidateMediaReviewService } from './application/candidate-media-review.service';
import { MediaDiscoveryService } from './application/media-discovery.service';
import { MediaLibraryService } from './application/media-library.service';
import { SongLibraryService } from './application/song-library.service';
import { OwnerTasteService } from './application/owner-taste.service';
import {
  EngineTasteNoteDocument,
  EngineTasteNoteSchema,
} from './schemas/engine-taste-note.schema';
import { SongLibraryFeed } from './application/song-library-feed.service';
import { FactExtractorService } from './application/fact-extractor.service';
import { FactFeed } from './application/fact-feed.service';
import { FactHarvestService } from './application/fact-harvest.service';
import { FactTopupSweeper } from './application/fact-topup.sweeper';
import { SafePageReader } from './infrastructure/safe-page.reader';
import { ContentEngineFactsController } from './presentation/content-engine-facts.controller';
import {
  EngineFactDocument,
  EngineFactSchema,
} from './schemas/engine-fact.schema';
import {
  EngineFactRunDocument,
  EngineFactRunSchema,
} from './schemas/engine-fact-run.schema';
import { ContentEngineTasteController } from './presentation/content-engine-taste.controller';
import { SongFinderService } from './application/song-finder.service';
import { SongSourceReader } from './infrastructure/song-source.reader';
import {
  EngineSongSingerDocument,
  EngineSongSingerSchema,
  EngineSongSourceAnswerDocument,
  EngineSongSourceAnswerSchema,
} from './schemas/engine-song-source.schema';
import { ContentEngineSongLibraryController } from './presentation/content-engine-song-library.controller';
import {
  EngineSongLibraryDocument,
  EngineSongLibrarySchema,
} from './schemas/engine-song-library.schema';
import { ContentEngineMediaLibraryController } from './presentation/content-engine-media-library.controller';
import { YoutubeProbeController } from './presentation/youtube-probe.controller';
import { YoutubeProbeService } from './application/youtube-probe.service';
import {
  EngineMediaLibraryDocument,
  EngineMediaLibrarySchema,
} from './schemas/engine-media-library.schema';
import { MediaVisualCheckService } from './application/media-visual-check.service';
import { MediaAudioCheckService } from './application/media-audio-check.service';
import { MediaFetchServiceService } from './application/media-fetch-service.service';
import { YoutubeListenService } from './application/youtube-listen.service';
import { CandidateMediaEnrichmentService } from './application/candidate-media-enrichment.service';
import {
  ENGINE_MEDIA_DISCOVERY_PROVIDERS,
  MediaDiscoveryProvider,
} from './domain/media-discovery';
import { ENGINE_MEDIA_DISCOVERY_USER_AGENT } from './domain/content-engine.constants';
import {
  braveDiscoveryKey,
  commonsDiscoveryEnabled,
  serperDiscoveryKey,
  wikidataDiscoveryEnabled,
} from './domain/engine-media-flags';
import { WikimediaCommonsDiscoveryProvider } from './infrastructure/wikimedia-commons.discovery';
import { WikidataDiscoveryProvider } from './infrastructure/wikidata.discovery';
import { BraveImageSearchDiscoveryProvider } from './infrastructure/brave-image-search.discovery';
import { SerperImageSearchDiscoveryProvider } from './infrastructure/serper-image-search.discovery';
import {
  SERPER_SEARCH_CACHE_PROVIDER,
  SerperSearchCache,
} from './infrastructure/serper-search-cache';
import {
  EngineSearchCacheDocument,
  EngineSearchCacheSchema,
} from './schemas/engine-search-cache.schema';
import { FandomWikiDiscoveryProvider } from './infrastructure/fandom-wiki.discovery';
import { MyInstantsAudioDiscoveryProvider } from './infrastructure/myinstants-audio.discovery';
import { ItunesSongPreviewDiscoveryProvider } from './infrastructure/itunes-song-preview.discovery';
import { AudioTrimmerService } from './infrastructure/audio-trimmer.service';
import { YoutubeSongSearchProvider } from './infrastructure/youtube-song-search.provider';
import { FirstNoteSongCatalogService } from './application/first-note-song-catalog.service';
import { QassaAtharCatalogService } from '../world-content/application/qassa-athar-catalog.service';
import { SongLengthQuestionService } from './application/song-length-question.service';
import { MediaRightsModule } from '../media-rights/media-rights.module';
import { EnginePricingService } from './domain/engine-pricing.service';
import { EngineJobAdminService } from './application/engine-job-admin.service';
import { EngineJobQueueService } from './application/engine-job-queue.service';
import { EngineInventoryService } from './application/engine-inventory.service';
import { LaunchRequirementsReader } from './application/launch-requirements.reader';
import { EngineAcceptanceService } from './application/engine-acceptance.service';
import { EngineAutopilotService } from './application/engine-autopilot.service';
import { EngineAutopilotStore } from './application/engine-autopilot.store';
import { EngineAutopilotSweeper } from './application/engine-autopilot.sweeper';
import { EngineOverviewReaderService } from './application/engine-overview.reader';
import { ENGINE_OVERVIEW_READER } from '../admin-overview/domain/overview';
import { ContentEngineAutopilotController } from './presentation/content-engine-autopilot.controller';
import { ContentEngineInventoryController } from './presentation/content-engine-inventory.controller';
import { ContentEngineJobsController } from './presentation/content-engine-jobs.controller';
import { ContentEngineReviewController } from './presentation/content-engine-review.controller';
import {
  ContentEngineMediaFetchController,
  ContentEngineMediaFetchLinkController,
} from './presentation/content-engine-media-fetch.controller';
import {
  EngineMediaFetchLinkDocument,
  EngineMediaFetchLinkSchema,
} from './schemas/engine-media-fetch-link.schema';
import {
  EngineAutopilotHoldDocument,
  EngineAutopilotHoldSchema,
} from './schemas/engine-autopilot-hold.schema';
import {
  EngineAutopilotRoundDocument,
  EngineAutopilotRoundSchema,
} from './schemas/engine-autopilot-round.schema';
import {
  EngineAutopilotSettingsDocument,
  EngineAutopilotSettingsSchema,
} from './schemas/engine-autopilot-settings.schema';
import {
  EngineBudgetDocument,
  EngineBudgetSchema,
} from './schemas/engine-budget.schema';
import {
  EngineCostEntryDocument,
  EngineCostEntrySchema,
} from './schemas/engine-cost-entry.schema';
import {
  EngineCandidateDocument,
  EngineCandidateSchema,
} from './schemas/engine-candidate.schema';
import {
  EngineJobDocument,
  EngineJobSchema,
} from './schemas/engine-job.schema';
import {
  EngineDraftPublicationDocument,
  EngineDraftPublicationSchema,
} from './schemas/engine-draft-publication.schema';
import {
  EngineInventoryFence,
  EngineInventoryFenceSchema,
} from './schemas/engine-inventory-fence.schema';
import { SongSoundClipService } from './application/song-sound-clip.service';
import { SongSoundQuestionService } from './application/song-sound-question.service';
import {
  EngineSongCutDocument,
  EngineSongCutSchema,
} from './schemas/engine-song-cut.schema';

/**
 * Akwaan Content Engine — Phase 1 implementation (roadmap §30).
 *
 * Generated candidates remain isolated from canonical content until an Admin
 * completes human review. The review service then enters World Content only
 * through ContentItemService, and only to create a draft.
 *
 * No Redis, no scheduler: the queue is the job collection. At this volume a Mongo-backed job with an
 * atomic claim is the simplest thing that is actually correct across processes.
 *
 * The controller is review-only: it cannot start generation, bind a provider,
 * mark content READY, or publish into gameplay.
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: World.name, schema: WorldSchema },
      { name: AnswerAlias.name, schema: AnswerAliasSchema },
      { name: Scope.name, schema: ScopeSchema },
      { name: ChallengeType.name, schema: ChallengeTypeSchema },
      {
        name: WorldChallengeConfiguration.name,
        schema: WorldChallengeConfigurationSchema,
      },
      { name: ContentItem.name, schema: ContentItemSchema },
      { name: EngineJobDocument.name, schema: EngineJobSchema },
      { name: EngineBudgetDocument.name, schema: EngineBudgetSchema },
      { name: EngineCostEntryDocument.name, schema: EngineCostEntrySchema },
      { name: EngineCandidateDocument.name, schema: EngineCandidateSchema },
      { name: EngineInventoryFence.name, schema: EngineInventoryFenceSchema },
      {
        name: EngineDraftPublicationDocument.name,
        schema: EngineDraftPublicationSchema,
      },
      {
        name: EngineMediaLibraryDocument.name,
        schema: EngineMediaLibrarySchema,
      },
      {
        name: EngineSongLibraryDocument.name,
        schema: EngineSongLibrarySchema,
      },
      { name: EngineSongSingerDocument.name, schema: EngineSongSingerSchema },
      {
        name: EngineSongSourceAnswerDocument.name,
        schema: EngineSongSourceAnswerSchema,
      },
      { name: EngineSongCutDocument.name, schema: EngineSongCutSchema },
      // What the engine found itself, and the jobs that found it.
      { name: EngineFactDocument.name, schema: EngineFactSchema },
      { name: EngineFactRunDocument.name, schema: EngineFactRunSchema },
      { name: EngineTasteNoteDocument.name, schema: EngineTasteNoteSchema },
      {
        name: EngineDifferenceSceneDocument.name,
        schema: EngineDifferenceSceneSchema,
      },
      // FC27 cards and their stored layers, read for FC card questions.
      { name: FcCard.name, schema: FcCardSchema },
      {
        name: EngineSearchCacheDocument.name,
        schema: EngineSearchCacheSchema,
      },
      // The hourly automatic generation: its settings, its hours, its holds.
      {
        name: EngineAutopilotSettingsDocument.name,
        schema: EngineAutopilotSettingsSchema,
      },
      {
        name: EngineMediaFetchLinkDocument.name,
        schema: EngineMediaFetchLinkSchema,
      },
      {
        name: EngineAutopilotRoundDocument.name,
        schema: EngineAutopilotRoundSchema,
      },
      {
        name: EngineAutopilotHoldDocument.name,
        schema: EngineAutopilotHoldSchema,
      },
    ]),
    // Explicit, though global in the app: the engine's media ingestion needs
    // the R2 mirror token even where the module is compiled on its own.
    MediaStorageModule,
    // Rights are read live from the authoritative record for media gates.
    MediaRightsModule,
  ],
  controllers: [
    ContentEngineReviewController,
    ContentEngineMediaFetchController,
    ContentEngineMediaFetchLinkController,
    ContentEngineJobsController,
    ContentEngineInventoryController,
    ContentEngineAutopilotController,
    ContentEngineMediaLibraryController,
    ContentEngineSongLibraryController,
    ContentEngineFactsController,
    ContentEngineTasteController,
    YoutubeProbeController,
    ContentEngineAnswerAliasController,
  ],
  providers: [
    ContentEngineDeletionParticipant,
    {
      // The engine's own slot. See ENGINE_AI_PROVIDER for why this is not the
      // global AI_PROVIDER_TOKEN.
      //
      // Four independent conditions must hold before a paid call is possible:
      // the engine enabled, live mode explicitly on, a provider named, and a
      // key present. Any one missing leaves the slot unbound (`null`) and
      // generation impossible — which is the Phase 1b/1c behaviour, preserved.
      provide: ENGINE_AI_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): AiProvider | null => {
        const truthy = (key: string) =>
          ['true', '1', 'yes', 'on'].includes(
            config.get<string>(key)?.trim().toLowerCase() ?? '',
          );
        if (!truthy(CONTENT_ENGINE_ENABLED)) return null;
        if (!truthy(ENGINE_LIVE_PROVIDER_ENABLED)) return null;
        const name = config
          .get<string>('ENGINE_PROVIDER_NAME')
          ?.trim()
          .toLowerCase();
        // Two suppliers, chosen by configuration so staging and production
        // can differ by one line: OpenRouter for rehearsal, Claude for the
        // questions that will actually be approved (owner, 2026-11-29).
        if (name === 'anthropic') {
          if (!config.get<string>('ANTHROPIC_API_KEY')?.trim()) return null;
          return new AnthropicAiProvider(config);
        }
        if (name !== 'openrouter') return null;
        if (!config.get<string>('OPENROUTER_API_KEY')?.trim()) return null;
        return new OpenRouterAiProvider(config);
      },
    },
    {
      // The drawing slot, always OpenRouter. Claude does not draw, so this
      // one does not follow ENGINE_PROVIDER_NAME: a deployment that moves
      // text to Claude keeps its scenes.
      provide: ENGINE_IMAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): AiProvider | null => {
        const truthy = (key: string) =>
          ['true', '1', 'yes', 'on'].includes(
            config.get<string>(key)?.trim().toLowerCase() ?? '',
          );
        if (!truthy(CONTENT_ENGINE_ENABLED)) return null;
        if (!truthy(ENGINE_LIVE_PROVIDER_ENABLED)) return null;
        if (!config.get<string>('OPENROUTER_API_KEY')?.trim()) return null;
        return new OpenRouterAiProvider(config);
      },
    },
    {
      // Retrieval is also fail-closed. A production adapter can reuse the
      // existing research/cache stack without enabling it implicitly here.
      provide: FACT_EVIDENCE_RETRIEVER,
      inject: [ConfigService, WigoloClient, SerperSearchCache],
      useFactory: (
        config: ConfigService,
        wigolo: WigoloClient,
        cache: SerperSearchCache,
      ): FactEvidenceRetriever | undefined =>
        factEvidenceRetrieverFor(config, wigolo, cache),
    },
    SERPER_SEARCH_CACHE_PROVIDER,
    WigoloClient,
    EnginePricingService,
    GenerationJobService,
    EngineBudgetService,
    WorldRepository,
    ScopeRepository,
    ChallengeTypeRepository,
    WorldChallengeConfigurationRepository,
    ContentItemRepository,
    ContentItemCompatibilityPolicy,
    ContentItemService,
    // خمّن المخفي: ContentItemService checks an animal against its World's
    // published ones at publish, and the screen reads the same list.
    QassaAtharCatalogService,
    AnswerAliasAdminService,
    EngineJobAdminService,
    EngineInventoryService,
    LaunchRequirementsReader,
    EngineAcceptanceService,
    EngineAutopilotService,
    EngineAutopilotStore,
    EngineAutopilotSweeper,
    { provide: ENGINE_OVERVIEW_READER, useClass: EngineOverviewReaderService },
    AuthoringContextService,
    CandidateGeneratorService,
    DeterministicScreenService,
    CandidateCompatibilityService,
    FactVerificationService,
    FactEvidenceAssessorService,
    QualityJudgeService,
    ContentEngineOrchestratorService,
    EngineJobQueueService,
    // Resumes a run whose server died (a deploy mid-batch).
    EngineLeaseRecoverySweeper,
    ContentEngineReviewService,
    HistoricalCoverageService,
    GenerationPlannerService,
    // §30.22 Phase 2: canonical download and storage services, reused.
    ImageDownloadService,
    LocalImageStorageService,
    EngineImageIngestionService,
    EngineAudioIngestionService,
    // مركّب الصور: pictures the engine draws itself.
    SvgRasterizer,
    ComposedVisualService,
    FcCardComposer,
    FcCardQuestionService,
    MinecraftCraftingComposer,
    MinecraftCraftingQuestionService,
    RecipeCompositor,
    RecipeQuestionService,
    SourcedNumberQuestionService,
    LaTahriqhaDishService,
    TravelCallPlaceService,
    LaqathaFilmService,
    {
      provide: WikipediaArticleReader,
      useFactory: () => new WikipediaArticleReader(),
    },
    BombPictureService,
    YoutubeProbeService,
    DifferenceSceneStore,
    DifferenceSceneService,
    CandidateMediaReviewService,
    // §30.22 / §16.7 Odd Piece V2 cloud media providers (fail-closed).
    {
      provide: ENGINE_MEDIA_DISCOVERY_PROVIDER,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService,
      ): OddPieceMediaDiscoveryProvider | undefined => {
        if (!resolveEngineMediaFlags(config).enrichment) return undefined;
        return new WikimediaMediaDiscoveryProvider();
      },
    },
    {
      provide: ENGINE_IMAGE_SEGMENTATION_PROVIDER,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService,
      ): ImageSegmentationProvider | undefined => {
        if (!resolveEngineMediaFlags(config).imageSegmentation)
          return undefined;
        if (
          !config.get<string>('ENGINE_SEGMENTATION_API_URL')?.trim() ||
          !config.get<string>('ENGINE_SEGMENTATION_API_KEY')?.trim()
        ) {
          return undefined;
        }
        return new CloudPartSegmentationProvider(config);
      },
    },
    {
      provide: ENGINE_IMAGE_EDITING_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): ImageEditingProvider | undefined => {
        if (!resolveEngineMediaFlags(config).imageEditing) return undefined;
        if (
          !config.get<string>('ENGINE_IMAGE_EDIT_API_URL')?.trim() ||
          !config.get<string>('ENGINE_IMAGE_EDIT_API_KEY')?.trim()
        ) {
          return undefined;
        }
        return new CloudImageEditingProvider(config);
      },
    },
    OddPieceMediaEnrichmentService,
    {
      // Image discovery is fail-closed like the provider slots above: with the
      // switch down the list is empty, the service reports itself unavailable,
      // and no outbound call can be made on a reviewer's behalf.
      provide: ENGINE_MEDIA_DISCOVERY_PROVIDERS,
      inject: [ConfigService, SerperSearchCache],
      useFactory: (
        config: ConfigService,
        cache: SerperSearchCache,
      ): MediaDiscoveryProvider[] => {
        const options = {
          userAgent:
            config.get<string>(ENGINE_MEDIA_DISCOVERY_USER_AGENT)?.trim() ||
            undefined,
        };
        const serperKey = serperDiscoveryKey(config);
        const braveKey = braveDiscoveryKey(config);
        // Order is preference: the catalogue's own choice before word search.
        return [
          ...(wikidataDiscoveryEnabled(config)
            ? [new WikidataDiscoveryProvider(options)]
            : []),
          ...(commonsDiscoveryEnabled(config)
            ? [new WikimediaCommonsDiscoveryProvider(options)]
            : []),
          ...(serperKey
            ? [
                new SerperImageSearchDiscoveryProvider(serperKey, {
                  ...options,
                  cache,
                }),
              ]
            : []),
          ...(braveKey
            ? [new BraveImageSearchDiscoveryProvider(braveKey, options)]
            : []),
        ];
      },
    },
    {
      provide: FandomWikiDiscoveryProvider,
      inject: [ConfigService],
      useFactory: (config: ConfigService): FandomWikiDiscoveryProvider =>
        new FandomWikiDiscoveryProvider({
          userAgent:
            config.get<string>(ENGINE_MEDIA_DISCOVERY_USER_AGENT)?.trim() ||
            undefined,
        }),
    },
    {
      // Opt-in only (owner, 2026-12-06): community soundboards contain too many
      // foreign dubs and off-subject memes for Anime voice-mimic; leave off by
      // default so Admin uploads the exact clip directly on the review card.
      provide: MyInstantsAudioDiscoveryProvider,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService,
      ): MyInstantsAudioDiscoveryProvider | null => {
        const enabled = ['true', '1', 'yes', 'on'].includes(
          config
            .get<string>('ENGINE_MEDIA_MYINSTANTS_ENABLED')
            ?.trim()
            .toLowerCase() ?? '',
        );
        if (!enabled) return null;
        return new MyInstantsAudioDiscoveryProvider({
          userAgent:
            config.get<string>(ENGINE_MEDIA_DISCOVERY_USER_AGENT)?.trim() ||
            undefined,
        });
      },
    },
    {
      // On by default (owner, 2026-12-08): used only by a Scope whose catalog
      // declares `audioSource: "song-preview"` (the Music World). Set
      // ENGINE_MEDIA_SONG_PREVIEW_ENABLED=false to leave song clips to a
      // reviewer.
      provide: ItunesSongPreviewDiscoveryProvider,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService,
      ): ItunesSongPreviewDiscoveryProvider | null => {
        const toggle = config
          .get<string>('ENGINE_MEDIA_SONG_PREVIEW_ENABLED')
          ?.trim()
          .toLowerCase();
        if (toggle && ['false', '0', 'no', 'off'].includes(toggle)) return null;
        return new ItunesSongPreviewDiscoveryProvider({
          userAgent:
            config.get<string>(ENGINE_MEDIA_DISCOVERY_USER_AGENT)?.trim() ||
            undefined,
        });
      },
    },
    {
      provide: AudioTrimmerService,
      useFactory: (): AudioTrimmerService => new AudioTrimmerService(),
    },
    {
      // A song the store has no usable recording of is looked up on YouTube
      // and its results offered to the reviewer. Search only: the clip is
      // fetched by the owner's tool. ENGINE_MEDIA_YOUTUBE_ENABLED=false
      // turns the search off.
      provide: YoutubeSongSearchProvider,
      inject: [ConfigService],
      useFactory: (config: ConfigService): YoutubeSongSearchProvider | null => {
        const toggle = config
          .get<string>('ENGINE_MEDIA_YOUTUBE_ENABLED')
          ?.trim()
          .toLowerCase();
        if (toggle && ['false', '0', 'no', 'off'].includes(toggle)) return null;
        return new YoutubeSongSearchProvider();
      },
    },
    {
      // من أول نغمة songs come from the store's catalogue of each Scope's
      // chosen artists. Off with the song-preview source.
      provide: FirstNoteSongCatalogService,
      inject: [ItunesSongPreviewDiscoveryProvider, SongLibraryFeed],
      useFactory: (
        store: ItunesSongPreviewDiscoveryProvider | null,
        library: SongLibraryFeed,
      ): FirstNoteSongCatalogService | null =>
        store
          ? new FirstNoteSongCatalogService(store, {
              pinnedSongs: () => library.firstNotePins(),
              decidedSongs: () => library.decided(),
              isRefused: (song) => library.isRefused(song),
            })
          : null,
    },
    {
      provide: SongLengthQuestionService,
      inject: [FirstNoteSongCatalogService, ItunesSongPreviewDiscoveryProvider],
      useFactory: (
        catalogs: FirstNoteSongCatalogService | null,
        store: ItunesSongPreviewDiscoveryProvider | null,
      ): SongLengthQuestionService | null =>
        catalogs
          ? new SongLengthQuestionService(catalogs, store ?? undefined)
          : null,
    },
    BombClipQuestionService,
    SongSoundQuestionService,
    SongSoundClipService,
    MediaDiscoveryService,
    MediaVisualCheckService,
    MediaAudioCheckService,
    YoutubeListenService,
    MediaFetchServiceService,
    MediaLibraryService,
    SongLibraryService,
    SongLibraryFeed,
    SongSourceReader,
    SongFinderService,
    FactFeed,
    FactExtractorService,
    FactHarvestService,
    FactTopupSweeper,
    SafePageReader,
    OwnerTasteService,
    CandidateMediaEnrichmentService,
    GEMINI_IMAGE_TEXT_CLEANER_PROVIDER,
    ENGINE_CREDIT_CHECK_PROVIDER,
  ],
  exports: [
    EnginePricingService,
    GenerationJobService,
    EngineBudgetService,
    AuthoringContextService,
    CandidateGeneratorService,
    DeterministicScreenService,
    CandidateCompatibilityService,
    FactVerificationService,
    QualityJudgeService,
    ContentEngineOrchestratorService,
    HistoricalCoverageService,
    GenerationPlannerService,
    OddPieceMediaEnrichmentService,
    ENGINE_OVERVIEW_READER,
  ],
})
export class ContentEngineModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LocalImageStorageService } from '../../common/uploads/local-image-storage.service';
import { ScoringModule } from '../scoring/scoring.module';
import { ChallengeTypeService } from './application/challenge-type.service';
import { ContentItemService } from './application/content-item.service';
import { PlayerCatalogService } from './application/player-catalog.service';
import { ScopeService } from './application/scope.service';
import { WorldChallengeConfigurationService } from './application/world-challenge-configuration.service';
import { WorldContentAssetMutator } from './application/world-content-asset.mutator';
import { WorldPresentationService } from './application/world-presentation.service';
import { WorldContentClassificationService } from './application/world-content-classification.service';
import { WorldContentReferenceRegistry } from './application/world-content-reference.registry';
import { WorldReadinessService } from './application/world-readiness.service';
import { WorldService } from './application/world.service';
import { BoardDefinitionPolicy } from './domain/board-definition.policy';
import { ChallengeLaunchabilityRegistry } from './domain/challenge-launchability.registry';
import { ChallengePresentationPolicy } from './domain/challenge-presentation.policy';
import { ChallengeTypePolicy } from './domain/challenge-type.policy';
import { ContentItemCompatibilityPolicy } from './domain/content-item-compatibility.policy';
import { MatchWorldSelectionPolicy } from './domain/match-world-selection.policy';
import { ScopeCompatibilityPolicy } from './domain/scope-compatibility.policy';
import { WorldReadinessPolicy } from './domain/world-readiness.policy';
import { ChallengeTypeRepository } from './persistence/challenge-type.repository';
import { ContentItemRepository } from './persistence/content-item.repository';
import { ScopeRepository } from './persistence/scope.repository';
import { WorldChallengeConfigurationRepository } from './persistence/world-challenge-configuration.repository';
import { WorldRepository } from './persistence/world.repository';
import { ProductionMechanicLifecycleRepository } from './persistence/production-mechanic-lifecycle.repository';
import { ChallengeTypesController } from './presentation/challenge-types.controller';
import {
  AdminMechanicTutorialsController,
  AdminWorldMechanicTutorialsController,
  MechanicTutorialsController,
  WorldMechanicTutorialsController,
} from './presentation/mechanic-tutorials.controller';
import { MechanicTutorialService } from './application/mechanic-tutorial.service';
import { QassaAtharCatalogService } from './application/qassa-athar-catalog.service';
import { ContentItemsController } from './presentation/content-items.controller';
import { PlayerWorldsController } from './presentation/player-worlds.controller';
import { ScopesController } from './presentation/scopes.controller';
import { WorldChallengeConfigurationsController } from './presentation/world-challenge-configurations.controller';
import { WorldsController } from './presentation/worlds.controller';
import {
  ChallengeType,
  ChallengeTypeSchema,
} from './schemas/challenge-type.schema';
import { ContentItem, ContentItemSchema } from './schemas/content-item.schema';
import { Scope, ScopeSchema } from './schemas/scope.schema';
import {
  WorldChallengeConfiguration,
  WorldChallengeConfigurationSchema,
} from './schemas/world-challenge-configuration.schema';
import { World, WorldSchema } from './schemas/world.schema';
import {
  ScopedMechanicTutorial,
  ScopedMechanicTutorialSchema,
} from './schemas/scoped-mechanic-tutorial.schema';
import { ScopedMechanicTutorialRepository } from './persistence/scoped-mechanic-tutorial.repository';
import { AdminDeletionLogReader } from './persistence/admin-deletion-log.reader';
import { WorldContentDeletionService } from './application/permanent-deletion/world-content-deletion.service';
import { WorldContentFenceService } from './application/permanent-deletion/world-content-fence.service';
import {
  AdminDeletionLog,
  AdminDeletionLogSchema,
} from './schemas/admin-deletion-log.schema';

/**
 * World -> Scope -> ChallengeType -> ContentItem.
 *
 * The new-system content domain. It depends on the central scoring module and on
 * nothing from the legacy `games`/`questions`/`categories` modules (roadmap 17).
 */
@Module({
  imports: [
    ScoringModule,
    MongooseModule.forFeature([
      { name: World.name, schema: WorldSchema },
      { name: Scope.name, schema: ScopeSchema },
      { name: ChallengeType.name, schema: ChallengeTypeSchema },
      {
        name: WorldChallengeConfiguration.name,
        schema: WorldChallengeConfigurationSchema,
      },
      { name: ContentItem.name, schema: ContentItemSchema },
      {
        name: ScopedMechanicTutorial.name,
        schema: ScopedMechanicTutorialSchema,
      },
      { name: AdminDeletionLog.name, schema: AdminDeletionLogSchema },
    ]),
  ],
  controllers: [
    // Player read surface (authenticated, not admin-only).
    PlayerWorldsController,
    WorldsController,
    ScopesController,
    WorldChallengeConfigurationsController,
    ChallengeTypesController,
    AdminMechanicTutorialsController,
    AdminWorldMechanicTutorialsController,
    MechanicTutorialsController,
    WorldMechanicTutorialsController,
    ContentItemsController,
  ],
  providers: [
    MechanicTutorialService,
    QassaAtharCatalogService,
    // domain policies
    ChallengePresentationPolicy,
    ChallengeTypePolicy,
    BoardDefinitionPolicy,
    ChallengeLaunchabilityRegistry,
    ScopeCompatibilityPolicy,
    ContentItemCompatibilityPolicy,
    WorldReadinessPolicy,
    MatchWorldSelectionPolicy,
    // persistence
    WorldRepository,
    ScopeRepository,
    ChallengeTypeRepository,
    WorldChallengeConfigurationRepository,
    ContentItemRepository,
    ProductionMechanicLifecycleRepository,
    ScopedMechanicTutorialRepository,
    AdminDeletionLogReader,
    // application
    WorldService,
    ScopeService,
    ChallengeTypeService,
    WorldChallengeConfigurationService,
    WorldContentDeletionService,
    WorldContentFenceService,
    ContentItemService,
    PlayerCatalogService,
    WorldReadinessService,
    WorldContentClassificationService,
    WorldContentReferenceRegistry,
    WorldContentAssetMutator,
    WorldPresentationService,
    LocalImageStorageService,
  ],
  exports: [
    ChallengeLaunchabilityRegistry,
    // The only surfaces other modules may consume.
    WorldContentClassificationService,
    WorldReadinessService,
    // The Match reads a World's question backdrop when it launches a challenge.
    WorldPresentationService,
    WorldContentReferenceRegistry,
    // Match creation takes the same per-World fence as permanent deletion.
    WorldContentFenceService,
    MatchWorldSelectionPolicy,
    ContentItemCompatibilityPolicy,
    ContentItemRepository,
    ChallengeTypeRepository,
    WorldChallengeConfigurationRepository,
    // The Match builds each World occurrence's content pool from Scopes.
    ScopeRepository,
    // A mini match opens only for some Worlds, named by slug.
    WorldRepository,
    // The admin activity log shows permanent deletions alongside other writes.
    AdminDeletionLogReader,
    // «خمّن المخفي» plays its whole published animal list (D-138).
    QassaAtharCatalogService,
  ],
})
export class WorldContentModule {}

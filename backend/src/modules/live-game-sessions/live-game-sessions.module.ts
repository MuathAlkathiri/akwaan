import { ScopeNamingService } from './application/scope-naming.service';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { CreateLiveGameSession } from './application/create-live-game-session.use-case';
import { GetLiveGameSession } from './application/get-live-game-session.use-case';
import { LiveSessionCommandExecutor } from './application/live-session-command.base';
import {
  CancelLiveGameSession,
  FinishLiveGameSession,
  MarkSessionReady,
  PauseLiveGameSession,
  ResumeLiveGameSession,
  StartLiveGameSession,
  BeginLiveGameSession,
} from './application/live-session-lifecycle.use-cases';
import {
  EndActiveTurn,
  PauseActiveTurn,
  ResumeActiveTurn,
  StartTeamTurn,
  SwitchActiveTeam,
} from './application/live-session-turn.use-cases';
import { ReconnectParticipant } from './application/reconnect-participant.use-case';
import {
  LIVE_SESSION_CLOCK,
  SystemLiveSessionClock,
} from './application/live-session-clock';
import { LiveGameSessionSnapshotMapper } from './application/live-game-session.snapshot';
import { LIVE_SESSION_TRANSITION_PUBLISHER } from './application/live-session-transition.publisher';
import { PARTICIPANT_PRESENCE } from './application/participant-presence.port';
import { MongooseParticipantPresenceRepository } from './infrastructure/mongoose-participant-presence.repository';
import {
  LiveSessionPresenceDocument,
  LiveSessionPresenceSchema,
} from './infrastructure/live-session-presence.schema';
import { UpdateParticipantPresence } from './application/update-participant-presence.use-case';
import {
  CreateSessionJoinAccess,
  GetSessionJoinAccess,
  RegenerateSessionJoinAccess,
  ResolveJoinCode,
  RevokeSessionJoinAccess,
} from './application/live-session-join-access.use-cases';
import {
  AssignParticipantTeam,
  MoveParticipantDuringMatch,
  SetTeamCaptain,
  RenameTeam,
  JoinLiveSession,
  ReconnectLiveParticipant,
  RemoveLiveParticipant,
  RevokeParticipantCredential,
  ChooseOwnTeam,
  SetParticipantReadiness,
} from './application/live-participant.use-cases';
import { ParticipantCredentialService } from './application/participant-credential.service';
import {
  FollowNextSession,
  TakeOverPreviousPlayers,
} from './application/next-session.use-cases';
import { LiveGameModeRegistry } from './domain/live-game-mode.registry';
import { LIVE_GAME_SESSION_REPOSITORY } from './domain/live-game-session.repository';
import {
  LiveGameSessionDocument,
  LiveGameSessionSchema,
} from './infrastructure/live-game-session.schema';
import { MongooseLiveGameSessionRepository } from './infrastructure/mongoose-live-game-session.repository';
import { SocketLiveSessionPublisher } from './infrastructure/socket-live-session.publisher';
import {
  LiveSessionJoinAccessDocument,
  LiveSessionJoinAccessSchema,
} from './infrastructure/live-session-join-access.schema';
import { MongooseLiveSessionJoinAccessRepository } from './infrastructure/mongoose-live-session-join-access.repository';
import { LIVE_SESSION_JOIN_ACCESS_REPOSITORY } from './domain/live-session-join-access.repository';
import {
  LiveSessionViewerLinkDocument,
  LiveSessionViewerLinkSchema,
} from './infrastructure/live-session-viewer-link.schema';
import { MongooseLiveSessionViewerLinkRepository } from './infrastructure/mongoose-live-session-viewer-link.repository';
import { LIVE_SESSION_VIEWER_LINK_REPOSITORY } from './domain/live-session-viewer-link';
import { LiveSessionViewerLinks } from './application/live-session-viewer-link.service';
import { ViewerConnectionRegistry } from './application/viewer-connection.registry';
import {
  LiveSessionViewerController,
  LiveSessionViewerLinkController,
} from './presentation/live-session-viewer.controller';
import { PublicJoinRateLimiter } from './infrastructure/public-join-rate-limiter';
import { LiveGameSessionsController } from './presentation/live-game-sessions.controller';
import { LiveGameSessionsGateway } from './presentation/live-game-sessions.gateway';
import {
  LiveGameParticipantsController,
  LiveGameSessionJoinController,
} from './presentation/live-game-session-join.controller';
import { ParticipantCredentialGuard } from './presentation/participant-auth';
import { GameplayModeRegistry } from './domain/gameplay-mode.registry';
import {
  GameplayRuntimeDocument,
  GameplayRuntimeSchema,
} from './infrastructure/gameplay-runtime.schema';
import { MongooseGameplayRuntimeRepository } from './infrastructure/mongoose-gameplay-runtime.repository';
import { GAMEPLAY_RUNTIME_REPOSITORY } from './domain/gameplay-runtime.repository';
import { GameplayAuthorization } from './application/gameplay-authorization';
import { GameplayRuntimeSnapshotMapper } from './application/gameplay-runtime.snapshot';
import { GameplayRuntimeExecutor } from './application/gameplay-runtime.executor';
import {
  CreateGameplayRuntime,
  GetGameplayRuntime,
} from './application/gameplay-runtime.queries';
import {
  CancelGameplayRound,
  CancelGameplayRuntime,
  ResumeSuspendedGameplayRuntime,
  SuspendGameplayRuntime,
  CompleteGameplayRound,
  CompleteGameplayRuntime,
  CreateGameplayRound,
  PauseGameplayRound,
  PresentationReady,
  ResumeGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './application/gameplay-runtime.lifecycle';
import { SubmitGameplayCommand } from './application/submit-gameplay-command.use-case';
import { SaveRyoChoice } from './application/save-ryo-choice.use-case';
import { ProbeBombAnswer } from './application/probe-bomb-answer.use-case';
import { GameplayRuntimeSocketFacade } from './application/gameplay-runtime.socket-facade';
import { GameplayRuntimeController } from './presentation/gameplay-runtime.controller';
import { GameplayInteractionUseCases } from './application/gameplay-interaction.use-cases';
import { GAMEPLAY_TRANSACTION_UNIT_OF_WORK } from './application/gameplay-transaction.unit-of-work';
import { MongooseGameplayTransactionUnitOfWork } from './infrastructure/mongoose-gameplay-transaction.unit-of-work';
import {
  GameplayInteractionController,
  GameplayParticipantInteractionController,
} from './presentation/gameplay-interaction.controller';
import { StartBombGameplayFromContent } from './application/start-bomb-from-content.use-case';
import { LiveSessionSnapshotComposer } from './application/live-session-snapshot.composer';
import { ScoringModule } from '../scoring/scoring.module';
import { WorldContentModule } from '../world-content/world-content.module';
import { StartRyoGameplay } from './application/start-ryo-gameplay.use-case';
import { StartTop5 } from './application/start-top5.use-case';
import { ReassignTeamActions } from './application/reassign-team-actions.use-case';
import { StartRakkibha } from './application/start-rakkibha.use-case';
import { GameplayDeadlineScheduler } from './application/gameplay-deadline.scheduler';
import { GAMEPLAY_DEADLINE_SYNCHRONIZER } from './application/gameplay-deadline.port';
import { GameplayObserverRegistry } from './application/gameplay-observer.registry';
import { StartClosestGameplay } from './application/start-closest-gameplay.use-case';
import { StartMarhalaGameplay } from './application/start-marhala-gameplay.use-case';
import { MarhalaQuestionSourceRegistry } from './application/marhala-question-source.registry';
import { MarhalaTurnSupplier } from './application/marhala-turn.supplier';
import { StartMovingXoGameplay } from './application/start-moving-xo-gameplay.use-case';
import { StartQassaAtharGameplay } from './application/start-qassa-athar-gameplay.use-case';
import { MovingXoQuestionSourceRegistry } from './application/moving-xo-question-source.registry';
import { MovingXoTurnSupplier } from './application/moving-xo-turn.supplier';
import { StartComboGameplay } from './application/start-combo-gameplay.use-case';
import { StartOneClueGameplay } from './application/start-one-clue-gameplay.use-case';
import { WithdrawPresentationReadiness } from './application/withdraw-presentation-readiness.use-case';
import {
  createPresenceInstance,
  PRESENCE_INSTANCE,
} from './application/presence-instance';
import { PresenceConnectionRegistry } from './application/presence-connection.registry';
import { PresenceEffectsReconciler } from './application/presence-effects.reconciler';
import { PresenceOwnershipService } from './application/presence-ownership.service';
import { MongooseInstanceLeaseRepository } from './infrastructure/mongoose-instance-lease.repository';
import { MongoosePresenceReconcileTargets } from './infrastructure/mongoose-presence-reconcile-targets';
import {
  BackendInstanceLeaseDocument,
  BackendInstanceLeaseSchema,
} from './infrastructure/backend-instance-lease.schema';
import { StartOddPieceGameplay } from './application/start-odd-piece-gameplay.use-case';
import { StartLaqathaGameplay } from './application/start-laqatha-gameplay.use-case';
import { StartFirstNoteGameplay } from './application/start-first-note-gameplay.use-case';
import { StartEkshifniGameplay } from './application/start-ekshifni-gameplay.use-case';
import { StartLaTahriqhaGameplay } from './application/start-la-tahriqha-gameplay.use-case';
import { StartEraserGameplay } from './application/start-eraser-gameplay.use-case';
import {
  ERASER_DRAWING_STORE,
  EraserDrawingService,
} from './application/eraser-drawing.service';
import { MongooseEraserDrawingStore } from './infrastructure/mongoose-eraser-drawing.store';
import {
  EraserDrawingDocument,
  EraserDrawingSchema,
} from './infrastructure/eraser-drawing.schema';
import { RoomChatService } from './application/room-chat.service';
import { RoomChatGateway } from './presentation/room-chat.gateway';
import { RoomVoiceService } from './application/room-voice.service';
import { VOICE_CARRIER } from './application/voice-carrier';
import { CloudflareVoiceCarrier } from './infrastructure/cloudflare-voice.carrier';
import { RoomVoiceGateway } from './presentation/room-voice.gateway';
import { EraserDrawingGateway } from './presentation/eraser-drawing.gateway';
import { PlaceGuessService } from './application/place-guess.service';
import { TravelCallReadingService } from './application/travel-call-reading.service';
import { StartTravelCallGameplay } from './application/start-travel-call-gameplay.use-case';
import { SavedVoiceClipService } from './application/saved-voice-clip.service';
import { SavedVoiceClipRepository } from './infrastructure/saved-voice-clip.repository';
import {
  SavedVoiceClip,
  SavedVoiceClipSchema,
} from './infrastructure/saved-voice-clip.schema';
import { SavedVoiceClipsAdminController } from './presentation/saved-voice-clips-admin.controller';
import { VoiceMimicClipStore } from './application/voice-mimic-clip.store';
import { VoiceMimicJudgeService } from './application/voice-mimic-judge.service';
import { VoiceMimicJudgingService } from './application/voice-mimic-judging.service';
import { ClosestVoiceMimicController } from './presentation/closest-voice-mimic.controller';

import { LocalImageStorageService } from '../../common/uploads/local-image-storage.service';
import { ColourPartService } from './application/colour-part.service';
import { ColourPartController } from './presentation/colour-part.controller';

const applicationProviders = [
  StartFirstNoteGameplay,
  CreateLiveGameSession,
  GetLiveGameSession,
  LiveSessionSnapshotComposer,
  ReconnectParticipant,
  LiveSessionCommandExecutor,
  MarkSessionReady,
  StartLiveGameSession,
  BeginLiveGameSession,
  PauseLiveGameSession,
  ResumeLiveGameSession,
  StartTeamTurn,
  PauseActiveTurn,
  ResumeActiveTurn,
  EndActiveTurn,
  SwitchActiveTeam,
  FinishLiveGameSession,
  CancelLiveGameSession,
  UpdateParticipantPresence,
  CreateSessionJoinAccess,
  GetSessionJoinAccess,
  RegenerateSessionJoinAccess,
  RevokeSessionJoinAccess,
  ResolveJoinCode,
  LiveSessionViewerLinks,
  ViewerConnectionRegistry,
  JoinLiveSession,
  ReconnectLiveParticipant,
  TakeOverPreviousPlayers,
  FollowNextSession,
  ChooseOwnTeam,
  SetParticipantReadiness,
  AssignParticipantTeam,
  MoveParticipantDuringMatch,
  SetTeamCaptain,
  RenameTeam,
  RemoveLiveParticipant,
  RevokeParticipantCredential,
  ParticipantCredentialService,
  GameplayRuntimeExecutor,
  CreateGameplayRuntime,
  ScopeNamingService,
  GetGameplayRuntime,
  StartGameplayRuntime,
  CreateGameplayRound,
  StartGameplayRound,
  PresentationReady,
  PauseGameplayRound,
  ResumeGameplayRound,
  CompleteGameplayRound,
  CancelGameplayRound,
  SubmitGameplayCommand,
  ProbeBombAnswer,
  SaveRyoChoice,
  CompleteGameplayRuntime,
  CancelGameplayRuntime,
  SuspendGameplayRuntime,
  ResumeSuspendedGameplayRuntime,
  GameplayRuntimeSocketFacade,
  GameplayInteractionUseCases,
  StartBombGameplayFromContent,
  StartRyoGameplay,
  StartTop5,
  ReassignTeamActions,
  StartRakkibha,
  GameplayDeadlineScheduler,
  StartClosestGameplay,
  StartComboGameplay,
  StartOneClueGameplay,
  WithdrawPresentationReadiness,
  PresenceConnectionRegistry,
  PresenceEffectsReconciler,
  PresenceOwnershipService,
  StartOddPieceGameplay,
  StartLaqathaGameplay,
  StartEkshifniGameplay,
  StartLaTahriqhaGameplay,
  StartTravelCallGameplay,
  StartEraserGameplay,
  VoiceMimicClipStore,
  VoiceMimicJudgeService,
  VoiceMimicJudgingService,
  PlaceGuessService,
  TravelCallReadingService,
  SavedVoiceClipRepository,
  SavedVoiceClipService,
  LocalImageStorageService,
  ColourPartService,
];

@Module({
  imports: [
    AuthModule,
    UsersModule,
    ScoringModule,
    WorldContentModule,
    MongooseModule.forFeature([
      {
        name: LiveGameSessionDocument.name,
        schema: LiveGameSessionSchema,
      },
      {
        name: LiveSessionJoinAccessDocument.name,
        schema: LiveSessionJoinAccessSchema,
      },
      {
        name: LiveSessionViewerLinkDocument.name,
        schema: LiveSessionViewerLinkSchema,
      },
      {
        name: GameplayRuntimeDocument.name,
        schema: GameplayRuntimeSchema,
      },
      {
        name: LiveSessionPresenceDocument.name,
        schema: LiveSessionPresenceSchema,
      },
      {
        name: BackendInstanceLeaseDocument.name,
        schema: BackendInstanceLeaseSchema,
      },
      { name: SavedVoiceClip.name, schema: SavedVoiceClipSchema },
      { name: EraserDrawingDocument.name, schema: EraserDrawingSchema },
    ]),
  ],
  controllers: [
    LiveGameSessionsController,
    LiveGameSessionJoinController,
    LiveGameParticipantsController,
    LiveSessionViewerLinkController,
    LiveSessionViewerController,
    GameplayRuntimeController,
    GameplayInteractionController,
    GameplayParticipantInteractionController,
    ClosestVoiceMimicController,
    SavedVoiceClipsAdminController,
    ColourPartController,
  ],
  providers: [
    StartMarhalaGameplay,
    MarhalaQuestionSourceRegistry,
    MarhalaTurnSupplier,
    StartMovingXoGameplay,
    StartQassaAtharGameplay,
    MovingXoQuestionSourceRegistry,
    MovingXoTurnSupplier,
    LiveGameModeRegistry,
    LiveGameSessionSnapshotMapper,
    GameplayModeRegistry,
    GameplayObserverRegistry,
    GameplayAuthorization,
    GameplayRuntimeSnapshotMapper,
    SystemLiveSessionClock,
    {
      provide: LIVE_SESSION_CLOCK,
      useExisting: SystemLiveSessionClock,
    },
    // The session-command boundary depends on the narrow synchronizer contract,
    // not on the scheduler class, so converging a deadline stays one call with
    // no knowledge of timers on the calling side.
    {
      provide: GAMEPLAY_DEADLINE_SYNCHRONIZER,
      useExisting: GameplayDeadlineScheduler,
    },
    MongooseLiveGameSessionRepository,
    MongooseParticipantPresenceRepository,
    MongooseInstanceLeaseRepository,
    MongoosePresenceReconcileTargets,
    {
      // One identity per process: every presence entry this instance writes
      // carries it, and its lease proves the instance is alive.
      provide: PRESENCE_INSTANCE,
      useFactory: () => createPresenceInstance(),
    },
    MongooseLiveSessionJoinAccessRepository,
    MongooseGameplayRuntimeRepository,
    MongooseGameplayTransactionUnitOfWork,
    {
      provide: LIVE_GAME_SESSION_REPOSITORY,
      useExisting: MongooseLiveGameSessionRepository,
    },
    {
      provide: LIVE_SESSION_JOIN_ACCESS_REPOSITORY,
      useExisting: MongooseLiveSessionJoinAccessRepository,
    },
    {
      provide: LIVE_SESSION_VIEWER_LINK_REPOSITORY,
      useClass: MongooseLiveSessionViewerLinkRepository,
    },
    {
      provide: GAMEPLAY_RUNTIME_REPOSITORY,
      useExisting: MongooseGameplayRuntimeRepository,
    },
    {
      provide: GAMEPLAY_TRANSACTION_UNIT_OF_WORK,
      useExisting: MongooseGameplayTransactionUnitOfWork,
    },
    {
      provide: PARTICIPANT_PRESENCE,
      useExisting: MongooseParticipantPresenceRepository,
    },
    SocketLiveSessionPublisher,
    PublicJoinRateLimiter,
    ParticipantCredentialGuard,
    {
      provide: LIVE_SESSION_TRANSITION_PUBLISHER,
      useExisting: SocketLiveSessionPublisher,
    },
    ...applicationProviders,
    LiveGameSessionsGateway,
    { provide: ERASER_DRAWING_STORE, useClass: MongooseEraserDrawingStore },
    EraserDrawingService,
    EraserDrawingGateway,
    RoomChatService,
    RoomChatGateway,
    { provide: VOICE_CARRIER, useClass: CloudflareVoiceCarrier },
    RoomVoiceService,
    RoomVoiceGateway,
  ],
  // Exported so the Match layer can register itself without this module
  // ever needing to know that a Match exists.
  exports: [
    // The Match layer registers its content source here; the supplier itself
    // is internal and is driven by the observer registry.
    MarhalaQuestionSourceRegistry,
    StartMarhalaGameplay,
    MovingXoQuestionSourceRegistry,
    StartMovingXoGameplay,
    StartQassaAtharGameplay,
    CancelGameplayRuntime,
    SuspendGameplayRuntime,
    ResumeSuspendedGameplayRuntime,
    ReassignTeamActions,
    GameplayObserverRegistry,
    GetLiveGameSession,
    GameplayModeRegistry,
    StartBombGameplayFromContent,
    StartRyoGameplay,
    StartTop5,
    StartClosestGameplay,
    StartComboGameplay,
    StartFirstNoteGameplay,
    StartOneClueGameplay,
    StartRakkibha,
    StartOddPieceGameplay,
    StartLaqathaGameplay,
    StartEkshifniGameplay,
    StartLaTahriqhaGameplay,
    StartTravelCallGameplay,
    StartEraserGameplay,
    GAMEPLAY_RUNTIME_REPOSITORY,
    LIVE_GAME_SESSION_REPOSITORY,
    // The Match layer announces its transitions on the session's own channel.
    LIVE_SESSION_TRANSITION_PUBLISHER,
    // A challenge preflight shows the session's join code; it reuses this rather
    // than growing a second join system.
    GetSessionJoinAccess,
    CreateSessionJoinAccess,
    // A mini game has no host, so the Match layer opens, begins and closes it.
    CreateLiveGameSession,
    JoinLiveSession,
    MoveParticipantDuringMatch,
    BeginLiveGameSession,
    CancelLiveGameSession,
    PublicJoinRateLimiter,
    // Whether a mini game has a call, for the tap that opens one.
    RoomVoiceService,
    ParticipantCredentialService,
    ParticipantCredentialGuard,
    LIVE_SESSION_JOIN_ACCESS_REPOSITORY,
  ],
})
export class LiveGameSessionsModule {}

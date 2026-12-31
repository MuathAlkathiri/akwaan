import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import {
  ContentItemStatus,
  TRAVEL_CALL_ROUND_COUNT,
  TRAVEL_CALL_SLUG,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { validateTravelCallPayload } from '../../world-content/domain/travel-call-content.policy';
import { TravelCallPayload } from '../../world-content/domain/world-content.types';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  TRAVEL_CALL_MODE_KEY,
  TravelCallRuntimePlace,
} from '../domain/travel-call-gameplay.plugin';
import { eligibleParticipantsOf, teamCaptainsOf } from './start-top5.use-case';
import {
  CreateGameplayRuntime,
  GetGameplayRuntime,
} from './gameplay-runtime.queries';
import {
  CreateGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './gameplay-runtime.lifecycle';

/** Opens «رسالة من المسافر» from three ready places. */
@Injectable()
export class StartTravelCallGameplay {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly items: ContentItemRepository,
    private readonly challengeTypes: ChallengeTypeRepository,
    private readonly configurations: WorldChallengeConfigurationRepository,
    private readonly createRuntime: CreateGameplayRuntime,
    private readonly startRuntime: StartGameplayRuntime,
    private readonly createRound: CreateGameplayRound,
    private readonly startRound: StartGameplayRound,
    private readonly getRuntime: GetGameplayRuntime,
  ) {}

  async execute(input: {
    sessionId: string;
    actorId: string;
    worldId: string;
    slotKey: WorldChallengeSlotKey;
    contentItemIds: string[];
  }) {
    if (
      input.contentItemIds.length !== TRAVEL_CALL_ROUND_COUNT ||
      new Set(input.contentItemIds).size !== TRAVEL_CALL_ROUND_COUNT
    ) {
      throw new LiveSessionDomainError(
        'TRAVEL_CALL_REQUIRES_THREE_PLACES',
        'Select exactly three different places for رسالة من المسافر',
      );
    }
    const session = await this.sessions.findById(input.sessionId);
    if (!session || session.controllerActorId !== input.actorId) {
      throw new LiveSessionDomainError(
        'TRAVEL_CALL_LAUNCH_FORBIDDEN',
        'Only the session controller can launch رسالة من المسافر',
      );
    }
    const sessionState = session.serialize();
    if (sessionState.status !== 'active') {
      throw new LiveSessionDomainError(
        'SESSION_NOT_ACTIVE',
        'Start the live session before launching رسالة من المسافر',
      );
    }
    const configuration = await this.configurations.findByWorldAndSlot(
      input.worldId,
      input.slotKey,
    );
    const mechanic = configuration
      ? await this.challengeTypes.findById(
          String(configuration.challengeTypeId),
        )
      : null;
    if (mechanic?.slug !== TRAVEL_CALL_SLUG) {
      throw new LiveSessionDomainError(
        'TRAVEL_CALL_SLOT_INVALID',
        'The selected board slot must hold رسالة من المسافر',
      );
    }
    const documents = await Promise.all(
      input.contentItemIds.map((id) => this.items.findById(id)),
    );
    const places = documents.map((item): TravelCallRuntimePlace => {
      if (
        !item ||
        item.status !== ContentItemStatus.READY ||
        String(item.worldId) !== input.worldId ||
        !item.compatibleChallengeTypeIds.some(
          (id) => String(id) === String(mechanic._id),
        )
      ) {
        throw new LiveSessionDomainError(
          'TRAVEL_CALL_CONTENT_INVALID',
          'Every place must be ready, in this World, and made for رسالة من المسافر',
        );
      }
      // The very check the Admin ran when the place was saved.
      const payload = item.mechanicPayload as
        Partial<TravelCallPayload> | undefined;
      const [problem] = validateTravelCallPayload(payload, item.media);
      if (problem) {
        throw new LiveSessionDomainError(
          'TRAVEL_CALL_CONTENT_INVALID',
          problem.message,
        );
      }
      const place = payload as TravelCallPayload;
      return {
        id: String(item._id),
        mapKey: place.mapKey,
        answer: place.answer,
        placeName: place.placeName.ar.trim(),
        country: place.country.ar.trim(),
        countryIso3: place.countryIso3,
        ...(place.answer === 'country'
          ? { sight: place.sight?.ar.trim() }
          : { lat: place.lat, lng: place.lng }),
        media: item.media ?? null,
        forbidden: place.forbidden.map((word) => ({
          label: word.label.trim(),
          forms: [...word.forms],
        })),
        clues: place.clues.map((clue) =>
          clue.ar.trim(),
        ) as TravelCallRuntimePlace['clues'],
      };
    });

    if (
      new Set(places.map((place) => place.countryIso3)).size !== places.length
    ) {
      throw new LiveSessionDomainError(
        'TRAVEL_CALL_COUNTRY_REPEATED',
        'One play never asks about one country twice, whole or by a landmark',
      );
    }

    const teams = sessionState.teams
      .filter((team) => team.active)
      .map((team) => team.id);
    if (teams.length !== 2) {
      throw new LiveSessionDomainError(
        'TRAVEL_CALL_REQUIRES_TWO_TEAMS',
        'رسالة من المسافر needs exactly two active teams',
      );
    }
    const participants = eligibleParticipantsOf(sessionState);
    // One against one with no TV: the players describe, and رائد pins.
    const describes =
      session.onPhonesOnly &&
      teams.every(
        (teamId) =>
          participants.filter((player) => player.teamId === teamId).length ===
          1,
      );

    const actor = { kind: 'user' as const, actorId: input.actorId };
    await this.createRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      modeKey: TRAVEL_CALL_MODE_KEY,
      modeVersion: 1,
      initialState: {
        challengeId: randomUUID(),
        worldId: input.worldId,
        slotKey: input.slotKey,
        placesJson: JSON.stringify(places),
        teamIdsJson: JSON.stringify(teams),
        rosterJson: JSON.stringify(
          Object.fromEntries(
            teams.map((teamId) => [
              teamId,
              participants
                .filter((participant) => participant.teamId === teamId)
                .map((participant) => participant.participantId),
            ]),
          ),
        ),
        captainsJson: JSON.stringify(teamCaptainsOf(sessionState)),
        ...(describes ? { describes } : {}),
        roundIndex: 0,
        // No clock until the room's screen is ready.
        phase: 'preparing',
        deadlineAt: null,
        resultsJson: '[]',
      },
    });
    let runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.startRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
    });
    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.createRound.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
      activeTeamId: teams[0],
    });
    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.startRound.execute({
      sessionId: input.sessionId,
      roundId: runtime.serialize().activeRound!.id,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
    });
    return this.getRuntime.execute(input.sessionId, actor);
  }
}

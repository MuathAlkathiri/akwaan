import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { FirstNotePayload } from '../../world-content/domain/world-content.types';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import { teamsInPlayOrder } from '../domain/starting-team';
import {
  assignNextTeamActionOrHold,
  buildTeamRotations,
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from '../domain/team-action-assignment';
import { FIRST_NOTE_TURN_ACTION } from '../domain/first-note-gameplay.plugin';
import { eligibleParticipantsOf, teamCaptainsOf } from './start-top5.use-case';
import {
  FIRST_NOTE_ITEM_COUNT,
  FIRST_NOTE_MODE_KEY,
  FirstNoteRuntimeSong,
  validateFirstNoteSong,
} from '../domain/first-note-gameplay.plugin';
import {
  CreateGameplayRuntime,
  GetGameplayRuntime,
} from './gameplay-runtime.queries';
import {
  CreateGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './gameplay-runtime.lifecycle';

@Injectable()
export class StartFirstNoteGameplay {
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
    /** The team that picked the challenge: it moves the room past each reveal. */
    pickingTeamId?: string;
    /** The team that bids first; the first team when nobody named one. */
    startingTeamId?: string;
  }) {
    if (
      input.contentItemIds.length !== FIRST_NOTE_ITEM_COUNT ||
      new Set(input.contentItemIds).size !== FIRST_NOTE_ITEM_COUNT
    )
      throw new LiveSessionDomainError(
        'FIRST_NOTE_REQUIRES_THREE_ITEMS',
        'Select exactly three distinct songs',
      );
    const session = await this.sessions.findById(input.sessionId);
    if (!session || session.controllerActorId !== input.actorId)
      throw new LiveSessionDomainError(
        'FIRST_NOTE_LAUNCH_FORBIDDEN',
        'Only the controller can launch First Note',
      );
    const sessionState = session.serialize();
    const configuration = await this.configurations.findByWorldAndSlot(
      input.worldId,
      input.slotKey,
    );
    const mechanic = configuration
      ? await this.challengeTypes.findById(
          String(configuration.challengeTypeId),
        )
      : null;
    if (!configuration || !mechanic || mechanic.slug !== FIRST_NOTE_MODE_KEY)
      throw new LiveSessionDomainError(
        'FIRST_NOTE_SLOT_INVALID',
        'The slot must use First Note',
      );
    const documents = await Promise.all(
      input.contentItemIds.map((id) => this.items.findById(id)),
    );
    const songs: FirstNoteRuntimeSong[] = documents.map((item) => {
      if (
        !item ||
        item.status !== ContentItemStatus.READY ||
        String(item.worldId) !== input.worldId ||
        item.answerPayload.mode !== ChallengeAnswerMode.MATCH ||
        !item.compatibleChallengeTypeIds.some(
          (id) => String(id) === String(mechanic._id),
        )
      )
        throw new LiveSessionDomainError(
          'FIRST_NOTE_CONTENT_INVALID',
          'Every song must be ready and compatible',
        );
      const payload = item.mechanicPayload as
        Partial<FirstNotePayload> | undefined;
      return validateFirstNoteSong({
        contentItemId: String(item._id),
        title: item.answerPayload.acceptedAnswers[0] ?? '',
        acceptedAnswers: item.answerPayload.acceptedAnswers,
        contextualClue: payload?.contextualClue ?? { ar: '' },
        clueLabel: payload?.clueLabel ?? null,
        audio: item.media!,
      });
    });
    // The auctions open in this order, song by song.
    const teams = teamsInPlayOrder(
      sessionState.teams.filter((t) => t.active).map((t) => t.id),
      input.startingTeamId,
    );
    if (teams.length !== 2)
      throw new LiveSessionDomainError(
        'FIRST_NOTE_REQUIRES_TWO_TEAMS',
        'First Note requires two teams',
      );
    const actor = { kind: 'user' as const, actorId: input.actorId };
    await this.createRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      modeKey: FIRST_NOTE_MODE_KEY,
      modeVersion: 1,
      initialState: {
        challengeId: randomUUID(),
        worldId: input.worldId,
        slotKey: input.slotKey,
        songsJson: JSON.stringify(songs),
        teamIdsJson: JSON.stringify(teams),
        currentSongIndex: 0,
        phase: 'preparing',
        biddingTeamId: teams[0],
        currentBidSeconds: null,
        currentBidTeamId: null,
        answerOwnerTeamId: null,
        finalBidSeconds: null,
        bidHistoryJson: '[]',
        resultsJson: '[]',
        ...(input.pickingTeamId && teams.includes(input.pickingTeamId)
          ? { pickingTeamId: input.pickingTeamId }
          : {}),
        // No answer window: the answer and the steal are open-ended (owner
        // decision 2026-12-15), so the runtime carries no clock at all.
        // One phone per team moment, from the opening bid onward. Without this
        // the auction accepts a bid from any of the team's phones and the room
        // argues about which one counted.
        teamActionJson: serializeTeamActionAssignments(
          assignNextTeamActionOrHold(
            createTeamActionAssignmentState(
              buildTeamRotations({
                teams,
                participants: eligibleParticipantsOf(sessionState),
                randomIndex: () => 0,
                captains: teamCaptainsOf(sessionState),
              }),
            ),
            {
              teamId: teams[0],
              action: FIRST_NOTE_TURN_ACTION,
              participants: eligibleParticipantsOf(sessionState),
              now: new Date(),
            },
          ).state,
        ),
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

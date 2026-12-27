import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import {
  ContentItemStatus,
  ERASER_DIFFICULTIES,
  ERASER_ROUND_COUNT,
  ERASER_SLUG,
  ERASER_WORD_COUNT,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { validateEraserPayload } from '../../world-content/domain/eraser-content.policy';
import { EraserPayload } from '../../world-content/domain/world-content.types';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import { ERASER_MODE_KEY, EraserWord } from '../domain/eraser-gameplay.plugin';
import { readyDrawingFor } from '../domain/eraser-ready-drawings';
import { teamsInPlayOrder } from '../domain/starting-team';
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

/**
 * Pairs as the rounds offer them, an easier word beside a harder one, so the
 * choice is a real one and no team is given only hard words.
 */
export function easyBesideHard(words: readonly EraserWord[]): EraserWord[] {
  const sorted = [...words].sort(
    (a, b) =>
      ERASER_DIFFICULTIES.indexOf(a.difficulty) -
      ERASER_DIFFICULTIES.indexOf(b.difficulty),
  );
  const pairs: EraserWord[] = [];
  while (sorted.length)
    pairs.push(...sorted.splice(0, 1), ...sorted.splice(-1));
  return pairs;
}

/** Opens «رسمسح» from its words: eight, or in a replay the ones that were drawn. */
@Injectable()
export class StartEraserGameplay {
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
    /** The team that picked the challenge draws first. */
    startingTeamId?: string;
  }) {
    if (
      input.contentItemIds.length < ERASER_ROUND_COUNT ||
      input.contentItemIds.length > ERASER_WORD_COUNT ||
      new Set(input.contentItemIds).size !== input.contentItemIds.length
    ) {
      throw new LiveSessionDomainError(
        'ERASER_WORDS_INVALID',
        'رسمسح needs four to eight different words',
      );
    }
    const session = await this.sessions.findById(input.sessionId);
    if (!session || session.controllerActorId !== input.actorId) {
      throw new LiveSessionDomainError(
        'ERASER_LAUNCH_FORBIDDEN',
        'Only the session controller can launch رسمسح',
      );
    }
    const sessionState = session.serialize();
    if (sessionState.status !== 'active') {
      throw new LiveSessionDomainError(
        'SESSION_NOT_ACTIVE',
        'Start the live session before launching رسمسح',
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
    if (mechanic?.slug !== ERASER_SLUG) {
      throw new LiveSessionDomainError(
        'ERASER_SLOT_INVALID',
        'The selected board slot must hold رسمسح',
      );
    }
    const documents = await Promise.all(
      input.contentItemIds.map((id) => this.items.findById(id)),
    );
    const words = documents.map((item): EraserWord => {
      if (
        !item ||
        item.status !== ContentItemStatus.READY ||
        String(item.worldId) !== input.worldId ||
        !item.compatibleChallengeTypeIds.some(
          (id) => String(id) === String(mechanic._id),
        )
      ) {
        throw new LiveSessionDomainError(
          'ERASER_CONTENT_INVALID',
          'Every word must be ready, in this World, and made for رسمسح',
        );
      }
      // The very check the Admin ran when the word was saved.
      const payload = item.mechanicPayload as
        Partial<EraserPayload> | undefined;
      const [problem] = validateEraserPayload(payload, item.prompt);
      if (problem) {
        throw new LiveSessionDomainError(
          'ERASER_CONTENT_INVALID',
          problem.message,
        );
      }
      const { word, accepted, difficulty } = payload as EraserPayload;
      return {
        id: String(item._id),
        word: word.trim(),
        accepted: [word.trim(), ...accepted],
        difficulty,
        ready: readyDrawingFor(word),
      };
    });

    const teams = teamsInPlayOrder(
      sessionState.teams.filter((team) => team.active).map((team) => team.id),
      input.startingTeamId,
    );
    if (teams.length !== 2) {
      throw new LiveSessionDomainError(
        'ERASER_REQUIRES_TWO_TEAMS',
        'رسمسح needs exactly two active teams',
      );
    }
    const participants = eligibleParticipantsOf(sessionState);

    const actor = { kind: 'user' as const, actorId: input.actorId };
    await this.createRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      modeKey: ERASER_MODE_KEY,
      modeVersion: 1,
      initialState: {
        challengeId: randomUUID(),
        worldId: input.worldId,
        slotKey: input.slotKey,
        wordsJson: JSON.stringify(easyBesideHard(words)),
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

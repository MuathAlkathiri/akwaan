import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import {
  buildBombRuntimeItems,
  isTextCardPayload,
  type BombAuthoredItem,
} from '../../world-content/domain/bomb-content.policy';
import { drawTagsOf } from '../../world-content/domain/draw-tags';
import {
  BLACK_AND_WHITE_PRESENTATION,
  subjectPresentationOf,
} from '../../world-content/domain/subject-presentation';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import { startingTeamOf } from '../domain/starting-team';
import { BOMB_MODE_KEY } from '../domain/bomb-gameplay.plugin';
import {
  BOMB_TEAM_CLOCK_MS,
  MINI_BOMB_TEAM_CLOCK_MS,
} from '../domain/live-game-mode.registry';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import {
  findEligibleTeamParticipant,
  type TeamParticipantEligibilityCandidate,
} from '../domain/team-participant-eligibility';

export function resolveUnifiedBombRepresentative<
  T extends TeamParticipantEligibilityCandidate,
>(participants: readonly T[], teamId: string): T | undefined {
  return findEligibleTeamParticipant(participants, {
    teamId,
    requiresConnectedPresence: true,
  });
}
import {
  CreateGameplayRuntime,
  GetGameplayRuntime,
} from './gameplay-runtime.queries';
import type { BombHolderSetup } from '../domain/bomb-holder-setup';
import {
  assignNextTeamActionOrHold,
  buildTeamRotations,
  createTeamActionAssignmentState,
} from '../domain/team-action-assignment';
import { eligibleParticipantsOf, teamCaptainsOf } from './start-top5.use-case';

/**
 * Each team's initial bomb holder, as the launch can know it.
 *
 * A team with a lobby captain waits for that captain's choice (the captain may
 * choose themselves). A team without one gets its holder from the canonical
 * full-roster rotation — the first connected player in roster order — so it is
 * never waiting on anybody.
 */
export function initialBombHolderSetup(
  state: Parameters<typeof eligibleParticipantsOf>[0],
  teams: readonly string[],
  /**
   * How many Bomb challenges this Match has played before this one. A team
   * with no captain gets its holder by rotation *per challenge*: the first
   * Bomb goes to its first connected player, the next Bomb to the next one,
   * and so on, wrapping round (owner playtest 2026-12-18: «اختيار تلقائي
   * بالتناوب» gave the same player every time).
   */
  holderTurn = 0,
): BombHolderSetup {
  const participants = eligibleParticipantsOf(state);
  const captains = teamCaptainsOf(state);
  const rotations = createTeamActionAssignmentState(
    buildTeamRotations({ teams, participants, randomIndex: () => 0 }),
  );
  return {
    teams: teams.map((teamId) => {
      const captain = captains[teamId];
      if (captain) {
        return {
          teamId,
          captainParticipantId: captain,
          holderParticipantId: null,
          autoAssigned: false,
        };
      }
      const connected = participants.filter(
        (participant) => participant.teamId === teamId && participant.connected,
      );
      const picked =
        holderTurn > 0 && connected.length
          ? connected[holderTurn % connected.length].participantId
          : assignNextTeamActionOrHold(rotations, {
              teamId,
              action: 'bomb.initial-holder',
              participants,
              now: new Date(),
            }).assignment.participantId;
      return {
        teamId,
        captainParticipantId: null,
        holderParticipantId: picked,
        autoAssigned: true,
      };
    }),
  };
}
import {
  CreateGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './gameplay-runtime.lifecycle';

/**
 * The canonical Akwaan way to start "القنبلة".
 *
 * Bomb already had a start path, but it reached into the legacy Game/Question
 * model. This one takes an ordered selection of ContentItems instead, so the
 * mechanic sits in World → Scope → ChallengeType → ContentItem like every other
 * one. The legacy path is left alone: it still serves existing Bomb questions.
 *
 * The adapter boundary is deliberate. `buildBombRuntimeItems` turns
 * ContentItems into the `{imageUrl, altText, acceptedAnswers}` shape the Bomb
 * plugin already expects, so the domain plugin never learns that ContentItems
 * exist and needs no change to be playable from a board.
 *
 * Team clocks are not allocated here. The live session mode allocates them when
 * the session is created; Bomb starts the active team's turn only after the
 * presentation surface acknowledges readiness, so cold-start cannot burn the
 * first team's clock.
 */
@Injectable()
export class StartBombGameplayFromContent {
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
    @Inject(LIVE_SESSION_CLOCK) private readonly clock: LiveSessionClock,
  ) {}

  async execute(input: {
    sessionId: string;
    actorId: string;
    worldId: string;
    slotKey: WorldChallengeSlotKey;
    contentItemIds: string[];
    /** The team that picked this challenge, and the phone that did. */
    pickingTeamId?: string;
    pickerParticipantId?: string;
    /** The team that goes first; the first team when nobody named one. */
    startingTeamId?: string;
    /** Bomb challenges this Match has already played; rotates the holder. */
    holderTurn?: number;
    /** A replay plays only what the original showed, however few pictures. */
    replay?: boolean;
  }) {
    const session = await this.sessions.findById(input.sessionId);
    if (!session || session.controllerActorId !== input.actorId) {
      throw new LiveSessionDomainError(
        'BOMB_LAUNCH_FORBIDDEN',
        'Only the session controller can launch Bomb',
      );
    }
    const sessionState = session.serialize();
    if (sessionState.status !== 'active') {
      throw new LiveSessionDomainError(
        'SESSION_NOT_ACTIVE',
        'Start the live session before launching Bomb',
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
    if (!configuration || !mechanic || mechanic.slug !== BOMB_MODE_KEY) {
      throw new LiveSessionDomainError(
        'BOMB_SLOT_INVALID',
        'The selected board slot must use the canonical Bomb mechanic',
      );
    }

    // Fetched in the caller's order: the selection order *is* gameplay order.
    const documents = await Promise.all(
      input.contentItemIds.map((id) => this.items.findById(id)),
    );
    const authored: BombAuthoredItem[] = documents.map((item, index) => {
      if (
        !item ||
        String(item.worldId) !== input.worldId ||
        !item.compatibleChallengeTypeIds.some(
          (id) => String(id) === String(mechanic._id),
        )
      ) {
        throw new LiveSessionDomainError(
          'BOMB_CONTENT_INVALID',
          `Bomb item ${index + 1} is missing, from another World, or not compatible with this mechanic`,
        );
      }
      return {
        id: String(item._id),
        status: item.status,
        prompt: item.prompt as BombAuthoredItem['prompt'],
        media: item.media as BombAuthoredItem['media'],
        revealMedia: item.revealMedia as BombAuthoredItem['revealMedia'],
        answerPayload: item.answerPayload as BombAuthoredItem['answerPayload'],
        textCard: isTextCardPayload(item.mechanicPayload),
        drawTags: drawTagsOf(item.mechanicPayload),
        grey:
          subjectPresentationOf(item.mechanicPayload) ===
          BLACK_AND_WHITE_PRESENTATION,
      };
    });

    // Cardinality, media, answers and normalization all live in one policy, so
    // the board and the admin reject the same content for the same reasons.
    const runtimeItems = buildBombRuntimeItems(authored, {
      replay: input.replay,
    });

    const teams = sessionState.teams
      .filter((team) => team.active)
      .map((team) => team.id);
    if (teams.length !== 2) {
      throw new LiveSessionDomainError(
        'BOMB_REQUIRES_TWO_TEAMS',
        'Bomb requires exactly two active teams',
      );
    }

    const startingTeamId = startingTeamOf(teams, input.startingTeamId);
    const holderSetup = initialBombHolderSetup(
      sessionState,
      teams,
      input.holderTurn ?? 0,
    );

    const actor = { kind: 'user' as const, actorId: input.actorId };
    const clockCommandId = randomUUID();
    const clockNow = this.clock.now();
    const previousSessionRevision = session.revision;
    session.allocateChallengeTeamClocks(
      session.onPhonesOnly ? MINI_BOMB_TEAM_CLOCK_MS : BOMB_TEAM_CLOCK_MS,
      clockNow,
    );
    session.completeCommand(clockCommandId, clockNow);
    await this.sessions.save(session, previousSessionRevision);

    await this.createRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      modeKey: BOMB_MODE_KEY,
      modeVersion: 1,
      initialState: {
        phase: 'ready',
        questionIndex: 0,
        // One Bomb "question" holding the whole ordered run, which is the shape
        // the plugin already reads. Each item carries its own prompt; the
        // question-level one exists only as the legacy fallback.
        questionsJson: JSON.stringify([
          {
            id: randomUUID(),
            prompt: runtimeItems[0].prompt,
            items: runtimeItems,
          },
        ]),
        // Held until every team has a holder; see bomb-holder-setup.ts.
        holderSetupJson: JSON.stringify(holderSetup),
        ...(input.pickingTeamId && teams.includes(input.pickingTeamId)
          ? { pickingTeamId: input.pickingTeamId }
          : {}),
        ...(input.pickingTeamId && input.pickerParticipantId
          ? { pickerParticipantId: input.pickerParticipantId }
          : {}),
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
    // The starting team's holder when it is already known (no captain, so the
    // rotation chose); otherwise the existing representative until the
    // captain's choice replaces it at activation.
    const autoHolder = holderSetup.teams.find(
      (team) => team.teamId === startingTeamId,
    )?.holderParticipantId;
    const representative =
      (autoHolder
        ? sessionState.participants.find(
            (participant) =>
              participant.id === autoHolder && participant.connected,
          )
        : undefined) ??
      resolveUnifiedBombRepresentative(
        sessionState.participants,
        startingTeamId,
      );
    if (!representative) {
      throw new LiveSessionDomainError(
        'BOMB_REPRESENTATIVE_REQUIRED',
        'The active Bomb team requires a connected representative',
      );
    }
    await this.createRound.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
      activeTeamId: startingTeamId,
      activeParticipantId: representative.id,
    });

    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    const roundId = runtime.serialize().activeRound!.id;
    await this.startRound.execute({
      sessionId: input.sessionId,
      roundId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
    });

    return this.getRuntime.execute(input.sessionId, actor);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { randomInt, randomUUID } from 'crypto';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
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
  QASSA_ATHAR_ROUND_COUNT,
  QassaAtharDataset,
  validateQassaAtharDataset,
} from '../domain/qassa-athar-clues';
import {
  QassaAtharContentDataset,
  serializeQassaAtharDataset,
} from '../domain/qassa-athar-content';
import { QASSA_ATHAR_MODE_KEY } from '../domain/qassa-athar-gameplay.plugin';
import { CreateGameplayRuntime } from './gameplay-runtime.queries';
import {
  CreateGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './gameplay-runtime.lifecycle';
import { StartTeamTurn, SwitchActiveTeam } from './live-session-turn.use-cases';
import {
  buildTeamRotations,
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from '../domain/team-action-assignment';
import { eligibleParticipantsOf, teamCaptainsOf } from './start-top5.use-case';

/**
 * The animals that may be hidden in this match: those of the Scopes it was set
 * up with. Guesses are still taken from the whole list — an animal outside the
 * chosen Scopes can be guessed, it just can never be the answer.
 */
export function qassaAtharHiddenPool(
  dataset: QassaAtharDataset,
  scopeIds: readonly string[],
): string[] {
  const chosen = new Set(scopeIds);
  return dataset.animals
    .filter((animal) => chosen.has(animal.scopeId))
    .map((animal) => animal.id);
}

/**
 * The hidden animals for one challenge: one per round, never the same twice,
 * all from the match's chosen Scopes, and each from the Scope that has given
 * the fewest (owner, 2026-12-29) — at random between equal Scopes, and at
 * random inside the Scope.
 *
 * `preferredIds` — the animals this account has not been asked yet — are drawn
 * from when they can fill the challenge alone; otherwise the whole pool is,
 * since an animal met before is still a fair round (every animal is guessable
 * anyway) and refusing the challenge would be worse. That choice comes before
 * the Scopes: unseen animals of one Scope are hidden before a seen one of
 * another.
 *
 * `randomIndex` is injected so the draw can be tested; the caller passes a
 * cryptographic source.
 */
export function drawQassaAtharSecrets(
  dataset: QassaAtharDataset,
  scopeIds: readonly string[],
  randomIndex: (exclusiveMax: number) => number,
  preferredIds?: readonly string[],
): string[] {
  const all = qassaAtharHiddenPool(dataset, scopeIds);
  const preferred = preferredIds ? new Set(preferredIds) : undefined;
  const fresh = preferred ? all.filter((id) => preferred.has(id)) : all;
  const pool = new Set(fresh.length >= QASSA_ATHAR_ROUND_COUNT ? fresh : all);
  let scopes = [...new Set(scopeIds)].map((scopeId) => ({
    given: 0,
    left: dataset.animals
      .filter((animal) => animal.scopeId === scopeId && pool.has(animal.id))
      .map((animal) => animal.id),
  }));
  const drawn: string[] = [];
  while (drawn.length < QASSA_ATHAR_ROUND_COUNT) {
    scopes = scopes.filter((scope) => scope.left.length);
    if (!scopes.length) break;
    const fewest = Math.min(...scopes.map((scope) => scope.given));
    const equal = scopes.filter((scope) => scope.given === fewest);
    const scope = equal[randomIndex(equal.length)];
    drawn.push(...scope.left.splice(randomIndex(scope.left.length), 1));
    scope.given += 1;
  }
  return drawn;
}

/**
 * Starts «خمّن المخفي».
 *
 * The animals are the World's published items (D-138), read by the launcher
 * and frozen here into the runtime, so a match plays the list it started with.
 * This draws the three hidden animals, builds each team's turn
 * rotation (captain first, where a team chose one) and opens round 1 for the
 * team that picked the tile. There is no coin flip.
 */
@Injectable()
export class StartQassaAtharGameplay {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly challengeTypes: ChallengeTypeRepository,
    private readonly configurations: WorldChallengeConfigurationRepository,
    private readonly createRuntime: CreateGameplayRuntime,
    private readonly startRuntime: StartGameplayRuntime,
    private readonly createRound: CreateGameplayRound,
    private readonly startRound: StartGameplayRound,
    private readonly startTeamTurn: StartTeamTurn,
    private readonly switchActiveTeam: SwitchActiveTeam,
  ) {}

  async execute(input: {
    sessionId: string;
    actorId: string;
    worldId: string;
    slotKey: WorldChallengeSlotKey;
    /** The team that picked the tile; it opens round 1. */
    startingTeamId?: string;
    /** Slugs of the Scopes chosen for this match; the hidden animals' pool. */
    hiddenScopeIds: string[];
    /** The World's published animals, as the catalog built them. */
    catalog: QassaAtharContentDataset;
    /** Animal ids this account has not been asked yet; preferred as hidden. */
    unseenAnimalIds?: string[];
    /**
     * A replay's hidden animals, in round order: exactly these and nothing
     * drawn (owner, 2026-12-21). Each must be in the chosen Scopes.
     */
    secretAnimalIds?: string[];
  }) {
    const dataset = input.catalog.dataset;
    // An unreviewed or empty list is not playable. Refused here, before any
    // session state changes, so a failed launch leaves nothing behind.
    if (validateQassaAtharDataset(dataset).length) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_DATASET_NOT_READY',
        'The خمّن المخفي animal list is not ready to play',
      );
    }
    // Three rounds need three different animals from the chosen Scopes.
    if (
      qassaAtharHiddenPool(dataset, input.hiddenScopeIds).length <
      QASSA_ATHAR_ROUND_COUNT
    ) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_SCOPE_POOL_TOO_SMALL',
        'The chosen Scopes hold too few animals to hide one per round',
      );
    }
    const session = await this.sessions.findById(input.sessionId);
    if (!session || session.controllerActorId !== input.actorId) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_LAUNCH_FORBIDDEN',
        'Only the session controller can launch خمّن المخفي',
      );
    }
    const sessionState = session.serialize();
    if (sessionState.status !== 'active') {
      throw new LiveSessionDomainError(
        'SESSION_NOT_ACTIVE',
        'Start the live session before launching خمّن المخفي',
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
    if (!configuration || !mechanic || mechanic.slug !== QASSA_ATHAR_MODE_KEY) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_SLOT_INVALID',
        'The selected board slot must use the خمّن المخفي mechanic',
      );
    }

    const teams = sessionState.teams.map((team) => team.id);
    if (teams.length !== 2) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_REQUIRES_TWO_TEAMS',
        'خمّن المخفي is played between exactly two teams',
      );
    }
    const startingTeamId = input.startingTeamId ?? sessionState.activeTeamId;
    if (!startingTeamId || !teams.includes(startingTeamId)) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_STARTING_TEAM_INVALID',
        'خمّن المخفي needs the team that picked the tile to start',
      );
    }

    // Align the session's own turn with the Match's, so the runtime's active
    // team and the session's are the same team from the first guess onward.
    if (!sessionState.activeTeamId) {
      await this.startTeamTurn.execute({
        sessionId: input.sessionId,
        actorId: input.actorId,
        commandId: randomUUID(),
        expectedRevision: session.revision,
        teamId: startingTeamId,
        reason: 'qassa-athar-start',
      });
    } else if (sessionState.activeTeamId !== startingTeamId) {
      await this.switchActiveTeam.execute({
        sessionId: input.sessionId,
        actorId: input.actorId,
        commandId: randomUUID(),
        expectedRevision: session.revision,
        teamId: startingTeamId,
        reason: 'qassa-athar-start',
      });
    }
    const launchedSession =
      (await this.sessions.findById(input.sessionId)) ?? session;

    // Every team's whole roster in turn, or its lobby captain. The plugin
    // opens each turn for one phone.
    const launchedState = launchedSession.serialize();
    const rotations = createTeamActionAssignmentState(
      buildTeamRotations({
        teams,
        participants: eligibleParticipantsOf(launchedState),
        randomIndex: () => 0,
        captains: teamCaptainsOf(launchedState),
      }),
    );

    // Drawn once, here, and never sent to any client. A replay brings its own.
    const pool = new Set(qassaAtharHiddenPool(dataset, input.hiddenScopeIds));
    if (
      input.secretAnimalIds &&
      (input.secretAnimalIds.length !== QASSA_ATHAR_ROUND_COUNT ||
        new Set(input.secretAnimalIds).size !== QASSA_ATHAR_ROUND_COUNT ||
        input.secretAnimalIds.some((id) => !pool.has(id)))
    ) {
      throw new LiveSessionDomainError(
        'QASSA_ATHAR_REPLAY_SECRETS_INVALID',
        'The replayed hidden animals are no longer playable here',
      );
    }
    const secretIds = input.secretAnimalIds
      ? [...input.secretAnimalIds]
      : drawQassaAtharSecrets(
          dataset,
          input.hiddenScopeIds,
          randomInt,
          input.unseenAnimalIds,
        );
    const actor = { kind: 'user' as const, actorId: input.actorId };
    await this.createRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: launchedSession.revision,
      modeKey: QASSA_ATHAR_MODE_KEY,
      modeVersion: 1,
      initialState: {
        challengeId: randomUUID(),
        worldId: input.worldId,
        slotKey: input.slotKey,
        teamIdsJson: JSON.stringify(teams),
        activeTeamId: startingTeamId,
        secretIdsJson: JSON.stringify(secretIds),
        // Server-only: which published items the hidden animals are, so the
        // Match can spend them once shown. Never projected.
        secretContentItemIdsJson: JSON.stringify(
          secretIds.map((id) => input.catalog.contentItemIdByAnimalId[id]),
        ),
        datasetJson: serializeQassaAtharDataset(dataset),
        teamActionJson: serializeTeamActionAssignments(rotations),
      } as never,
    });

    let runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.startRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: launchedSession.revision,
      expectedRuntimeRevision: runtime.revision,
    });
    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.createRound.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: launchedSession.revision,
      expectedRuntimeRevision: runtime.revision,
      activeTeamId: startingTeamId,
    });
    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    const roundId = runtime.serialize().activeRound!.id;
    await this.startRound.execute({
      sessionId: input.sessionId,
      roundId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: launchedSession.revision,
      expectedRuntimeRevision: runtime.revision,
    });
    return this.runtimes.findBySessionId(input.sessionId);
  }
}

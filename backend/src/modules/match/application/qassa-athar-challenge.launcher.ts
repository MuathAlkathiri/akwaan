import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { validateQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-clues';
import { QassaAtharContentDataset } from '../../live-game-sessions/domain/qassa-athar-content';
import {
  QASSA_ATHAR_MODE_KEY,
  qassaAtharPresentedContentItemIds,
  qassaAtharResult,
} from '../../live-game-sessions/domain/qassa-athar-gameplay.plugin';
import {
  qassaAtharHiddenPool,
  StartQassaAtharGameplay,
} from '../../live-game-sessions/application/start-qassa-athar-gameplay.use-case';
import { QASSA_ATHAR_ROUND_COUNT } from '../../live-game-sessions/domain/qassa-athar-clues';
import { QassaAtharCatalogService } from '../../world-content/application/qassa-athar-catalog.service';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { MatchDomainError } from '../domain/match.errors';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import {
  ChallengeLauncherRegistry,
  MatchChallengeCompletionSummary,
  MatchChallengeLaunchContext,
  MatchChallengeLaunchRequirements,
  MatchChallengeLauncher,
} from './challenge-launcher.registry';
import { ContentExposureService } from './content-exposure.service';
import {
  minByParticipant,
  tallyPlayerStats,
} from '../domain/challenge-player-stats';

/**
 * «خمّن المخفي» on a Match board.
 *
 * The animals are content (D-138): one published item per animal, in its
 * Scope. The Match binds no fixed deck (`contentItemCount: 0`) because the
 * game needs the World's **whole** list — every animal can be guessed — while
 * only the three hidden ones come from the Scopes this World occurrence was
 * set up with (D-136). The launcher reads that list here, prefers hidden
 * animals this account has not met yet, and reports the hidden ones as
 * presented so the account's history spends them.
 *
 * The challenge's own 3/2/1 points stay inside it; the Match is told the
 * winner, or nobody when the three rounds end level.
 */
@Injectable()
export class QassaAtharChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = QASSA_ATHAR_MODE_KEY;
  readonly launchRequirements: MatchChallengeLaunchRequirements = {
    contentItemCount: 0,
    // One hidden animal a round is what an account's history spends.
    typicalContentItemCount: QASSA_ATHAR_ROUND_COUNT,
    // A replay needs all three hidden animals of the original (owner,
    // 2026-12-21): a fourth could only be a new question.
    replayMinimumItems: QASSA_ATHAR_ROUND_COUNT,
    // The guess is sent from a phone; the shared screen has no input.
    requiresPhones: true,
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
  };

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startQassaAthar: StartQassaAtharGameplay,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(MATCH_REPOSITORY)
    private readonly matches: MatchRepository,
    private readonly scopes: ScopeRepository,
    private readonly catalog: QassaAtharCatalogService,
    private readonly exposures: ContentExposureService,
  ) {}

  /** Animal ids of the hidden pool this account has not been asked yet. */
  private async unseenAnimalIds(
    context: MatchChallengeLaunchContext,
    catalog: QassaAtharContentDataset,
    scopeSlugs: readonly string[],
  ): Promise<string[]> {
    const chosen = new Set(scopeSlugs);
    const byItem = new Map(
      catalog.dataset.animals
        .filter((animal) => chosen.has(animal.scopeId))
        .map((animal) => [catalog.contentItemIdByAnimalId[animal.id], animal.id]),
    );
    const selectable = await this.exposures.selectable(
      {
        ownerAccountId: context.actorId,
        challengeTypeKey: QASSA_ATHAR_MODE_KEY,
        matchId: context.matchId,
      },
      [...byItem.keys()],
      new Date(),
    );
    return selectable.map((id) => byItem.get(id)!);
  }

  /**
   * A replay's hidden animals: the original's, in round order, and never a
   * draw (owner, 2026-12-21). Undefined when the Match is not a replay.
   */
  private async replayedSecrets(
    context: MatchChallengeLaunchContext,
    catalog: QassaAtharContentDataset,
  ): Promise<string[] | undefined> {
    const match = await this.matches.findById(context.matchId);
    if (!match?.isReplay) return undefined;
    const recorded =
      match.replayRecordFor({
        occurrenceIndex: context.occurrenceIndex,
        slotKey: context.slotKey,
        challengeTypeId: context.challengeTypeId,
      })?.presentedContentItemIds ?? [];
    const animalByItem = new Map(
      Object.entries(catalog.contentItemIdByAnimalId).map(
        ([animalId, itemId]) => [itemId, animalId],
      ),
    );
    const animals = recorded.map((itemId) => animalByItem.get(itemId));
    if (
      animals.length < QASSA_ATHAR_ROUND_COUNT ||
      animals.some((animal) => !animal)
    ) {
      throw new MatchDomainError(
        'MATCH_REPLAY_POSITION_UNAVAILABLE',
        'The hidden animals of the original match can no longer be played here',
      );
    }
    return animals.slice(0, QASSA_ATHAR_ROUND_COUNT) as string[];
  }

  /** Slugs of the Scopes chosen for this occurrence of the World. */
  private async chosenScopeSlugs(
    context: MatchChallengeLaunchContext,
  ): Promise<string[]> {
    const match = await this.matches.findById(context.matchId);
    const ids = match?.selectedScopeIds(context.occurrenceIndex) ?? [];
    if (!ids.length) return [];
    return (await this.scopes.findByIds(ids)).map((scope) => scope.slug);
  }

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === QASSA_ATHAR_MODE_KEY ||
      input.challengeTypeSlug === QASSA_ATHAR_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    if (context.contentItemIds.length) {
      throw new MatchDomainError(
        'QASSA_ATHAR_TAKES_NO_LAUNCH_CONTENT',
        'خمّن المخفي reads its whole published animal list and binds no deck',
      );
    }
    if (!context.startingTeamId) {
      throw new MatchDomainError(
        'QASSA_ATHAR_STARTING_TEAM_REQUIRED',
        'خمّن المخفي needs the team that picked the tile',
      );
    }
    // Too few published animals, no game: refused before the Match commits
    // to the launch rather than failing halfway through it.
    const { dataset } = await this.catalog.load({ worldId: context.worldId });
    if (validateQassaAtharDataset(dataset).length) {
      throw new MatchDomainError(
        'QASSA_ATHAR_DATASET_NOT_READY',
        'The خمّن المخفي animal list is not ready to play',
      );
    }
    // One hidden animal per round, each from a chosen Scope and none twice.
    const pool = qassaAtharHiddenPool(
      dataset,
      await this.chosenScopeSlugs(context),
    );
    if (pool.length < QASSA_ATHAR_ROUND_COUNT) {
      throw new MatchDomainError(
        'QASSA_ATHAR_SCOPE_POOL_TOO_SMALL',
        'The chosen Scopes hold too few animals for خمّن المخفي',
      );
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    const catalog = await this.catalog.load({ worldId: context.worldId });
    const hiddenScopeIds = await this.chosenScopeSlugs(context);
    const replayed = await this.replayedSecrets(context, catalog);
    await this.startQassaAthar.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      startingTeamId: context.startingTeamId,
      hiddenScopeIds,
      catalog,
      ...(replayed
        ? { secretAnimalIds: replayed }
        : {
            unseenAnimalIds: await this.unseenAnimalIds(
              context,
              catalog,
              hiddenScopeIds,
            ),
          }),
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime) {
      throw new MatchDomainError(
        'QASSA_ATHAR_RUNTIME_NOT_CREATED',
        'The خمّن المخفي runtime was not created',
      );
    }
    return { runtimeId: runtime.id };
  }

  /** The hidden animal of every round opened so far. */
  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
  }): string[] {
    const runtime = input.runtime;
    if (!runtime.runtimeState) return [];
    // Not shown until the shared screen has the table up.
    if (!runtime.presentationActivatedAt) return [];
    return qassaAtharPresentedContentItemIds(runtime.runtimeState);
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return qassaAtharResult(runtime.runtimeState ?? {}) !== undefined;
  }

  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const result = qassaAtharResult(runtime.runtimeState ?? {});
    const won = (result?.rounds ?? []).filter(
      (round) => round.outcome === 'won' && round.winnerParticipantId,
    );
    return {
      challengeKey: this.key,
      // The challenge's own verdict, verbatim. Level points stay a tie.
      winnerTeamId: result?.winnerTeamId ?? null,
      details: {
        endedBy: 'finish',
        tie: result?.tie ?? false,
        totals: result?.totals ?? {},
        rounds: (result?.rounds ?? []).map((round) => ({
          roundIndex: round.roundIndex,
          outcome: round.outcome,
          animalId: round.animalId,
          nameAr: round.nameAr,
          winnerTeamId: round.winnerTeamId,
          points: round.points,
          guessesUsed: round.guessesUsed,
          winnerParticipantId: round.winnerParticipantId ?? null,
        })),
        // The guess that found it; the fewest guesses the round took is
        // «محقق الحارة».
        playerStats: tallyPlayerStats(
          won.map((round) => ({
            participantId: round.winnerParticipantId,
            correct: true,
            at: round.wonAt,
          })),
        ),
        titleStat: minByParticipant(
          won.map((round) => ({
            participantId: round.winnerParticipantId,
            value: round.guessesUsed,
          })),
        ),
      },
    };
  }
}

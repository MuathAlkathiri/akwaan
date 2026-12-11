import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { validateQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-clues';
import { QASSA_ATHAR_DATASET } from '../../live-game-sessions/domain/qassa-athar-dataset';
import {
  QASSA_ATHAR_MODE_KEY,
  qassaAtharResult,
} from '../../live-game-sessions/domain/qassa-athar-gameplay.plugin';
import {
  qassaAtharHiddenPool,
  StartQassaAtharGameplay,
} from '../../live-game-sessions/application/start-qassa-athar-gameplay.use-case';
import { QASSA_ATHAR_ROUND_COUNT } from '../../live-game-sessions/domain/qassa-athar-clues';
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

/**
 * «خمّن المخفي» on a Match board.
 *
 * It asks for **no content**: the animals are a reviewed list in code, so
 * nothing is drawn, reserved or spent from the account's content. The
 * challenge's own 3/2/1 points stay inside it; the Match is told the winner,
 * or nobody when the three rounds end level.
 *
 * The hidden animals come only from the Scopes this World occurrence was set
 * up with; the launcher reads those Scopes here and hands their slugs on.
 */
@Injectable()
export class QassaAtharChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = QASSA_ATHAR_MODE_KEY;
  readonly launchRequirements: MatchChallengeLaunchRequirements = {
    contentItemCount: 0,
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
  ) {}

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
        'خمّن المخفي plays from its own animal list and accepts no content items',
      );
    }
    if (!context.startingTeamId) {
      throw new MatchDomainError(
        'QASSA_ATHAR_STARTING_TEAM_REQUIRED',
        'خمّن المخفي needs the team that picked the tile',
      );
    }
    // No approved animal list, no game: refused before the Match commits to
    // the launch rather than failing halfway through it.
    if (validateQassaAtharDataset(QASSA_ATHAR_DATASET).length) {
      throw new MatchDomainError(
        'QASSA_ATHAR_DATASET_NOT_READY',
        'The خمّن المخفي animal list is not ready to play',
      );
    }
    // One hidden animal per round, each from a chosen Scope and none twice.
    const pool = qassaAtharHiddenPool(
      QASSA_ATHAR_DATASET,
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
    await this.startQassaAthar.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      startingTeamId: context.startingTeamId,
      hiddenScopeIds: await this.chosenScopeSlugs(context),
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

  /** Nothing is ever presented from the content catalog. */
  presentedContentItemIds(): string[] {
    return [];
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return qassaAtharResult(runtime.runtimeState ?? {}) !== undefined;
  }

  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const result = qassaAtharResult(runtime.runtimeState ?? {});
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
        })),
      },
    };
  }
}

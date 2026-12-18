import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { StartOddPieceGameplay } from '../../live-game-sessions/application/start-odd-piece-gameplay.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN,
  ODD_PIECE_MODE_KEY,
  OddPieceHotspotChallengeResult,
  OddPieceHotspotResult,
} from '../../live-game-sessions/domain/odd-piece-hotspot-gameplay.plugin';
import { ODD_PIECE_ITEM_COUNT } from '../../world-content/domain/odd-piece-content.policy';
import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import { MatchDomainError } from '../domain/match.errors';
import {
  ChallengeLauncherRegistry,
  MatchChallengeCompletionSummary,
  MatchChallengeLaunchContext,
  MatchChallengeLauncher,
  MatchSelectableContentItem,
} from './challenge-launcher.registry';
import {
  sumByParticipant,
  tallyPlayerStats,
} from '../domain/challenge-player-stats';

export const ODD_PIECE_LAUNCHER_REQUIREMENTS = {
  contentItemCount: ODD_PIECE_ITEM_COUNT,
  requiresPhones: true,
  readiness: {
    minParticipantsPerTeam: 1,
    requiresBothTeams: true,
    requiresTeamAssignment: true,
    requiresConnectedPresence: true,
  },
  selectionStrata: {
    strata: ['easy', 'medium', 'hard'],
    perStratum: 1,
    stratumOf: (item: MatchSelectableContentItem) =>
      item.oddPieceDifficulty ?? '',
  },
  isPlayableItem: (item: MatchSelectableContentItem) =>
    item.answerMode === ChallengeAnswerMode.ODD_PIECE &&
    item.mechanicVariant === 'odd-piece' &&
    item.oddPieceVersion === 2,
};

@Injectable()
export class OddPieceChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = ODD_PIECE_MODE_KEY;
  readonly launchRequirements = ODD_PIECE_LAUNCHER_REQUIREMENTS;

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startOddPiece: StartOddPieceGameplay,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === ODD_PIECE_MODE_KEY ||
      input.challengeTypeSlug === ODD_PIECE_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    if (
      context.contentItemIds.length !== ODD_PIECE_ITEM_COUNT ||
      new Set(context.contentItemIds).size !== ODD_PIECE_ITEM_COUNT
    )
      throw new MatchDomainError(
        'ODD_PIECE_REQUIRES_THREE_ITEMS',
        `Odd Piece needs exactly ${ODD_PIECE_ITEM_COUNT} distinct puzzles`,
      );
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    await this.startOddPiece.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      contentItemIds: context.contentItemIds,
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime)
      throw new MatchDomainError(
        'ODD_PIECE_RUNTIME_NOT_CREATED',
        'The Odd Piece runtime was not created',
      );
    return { runtimeId: runtime.id };
  }

  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
  }): string[] {
    const plugin = ODD_PIECE_HOTSPOT_GAMEPLAY_PLUGIN;
    if (
      !input.runtime.presentationActivatedAt ||
      !plugin.presentedContentItemIds
    )
      return [];
    return plugin.presentedContentItemIds({
      runtimeState: input.runtime.runtimeState,
      roundState: input.runtime.activeRound?.modeState ?? {},
      orderedContentItemIds: input.orderedContentItemIds,
    });
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return runtime.runtimeState?.phase === 'completed';
  }

  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const result = this.parse<OddPieceHotspotChallengeResult>(
      runtime.runtimeState?.resultJson,
    ) ?? { winnerTeamId: null, tie: true, points: {} };
    const puzzles =
      this.parse<OddPieceHotspotResult[]>(runtime.runtimeState?.resultsJson) ??
      [];
    // The car each picture showed, for the result's «مين لقاها؟» list. The
    // challenge is over, so nothing here is still a secret.
    const authored =
      this.parse<Array<{ targetVehicleLabel?: unknown }>>(
        runtime.runtimeState?.puzzlesJson,
      ) ?? [];
    return {
      challengeKey: this.key,
      winnerTeamId: result.winnerTeamId,
      mechanicSummary: result.points,
      details: {
        points: result.points,
        tie: result.tie,
        puzzles: puzzles.map((puzzle) => ({
          puzzleIndex: puzzle.puzzleIndex,
          winnerTeamId: puzzle.winnerTeamId,
          attempts: puzzle.attempts.length,
          foundByParticipantId:
            puzzle.attempts.find((attempt) => attempt.correct)?.participantId ??
            null,
          ...(typeof authored[puzzle.puzzleIndex]?.targetVehicleLabel ===
          'string'
            ? {
                label: authored[puzzle.puzzleIndex]
                  .targetVehicleLabel as string,
              }
            : {}),
        })),
        // Every tap a player made; the pieces they found are «ستة على ستة».
        playerStats: tallyPlayerStats(
          puzzles.flatMap((puzzle) =>
            puzzle.attempts.map((attempt) => ({
              participantId: attempt.participantId,
              correct: attempt.correct,
              at: puzzle.resolvedAt,
            })),
          ),
        ),
        titleStat: sumByParticipant(
          puzzles.flatMap((puzzle) =>
            puzzle.attempts
              .filter((attempt) => attempt.correct)
              .map((attempt) => ({
                participantId: attempt.participantId,
                value: 1,
              })),
          ),
        ),
      },
    };
  }

  private parse<T>(value: unknown): T | undefined {
    if (typeof value !== 'string' || !value) return undefined;
    try {
      return JSON.parse(value) as T;
    } catch {
      return undefined;
    }
  }
}

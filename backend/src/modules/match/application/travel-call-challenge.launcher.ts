import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { StartTravelCallGameplay } from '../../live-game-sessions/application/start-travel-call-gameplay.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  TRAVEL_CALL_GAMEPLAY_PLUGIN,
  TRAVEL_CALL_MODE_KEY,
  TravelCallChallengeResult,
  TravelCallRoundResult,
} from '../../live-game-sessions/domain/travel-call-gameplay.plugin';
import {
  ChallengeAnswerMode,
  TRAVEL_CALL_ROUND_COUNT,
} from '../../world-content/domain/world-content.constants';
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

/**
 * How «رسالة من المسافر» is opened and how it hands its result back.
 *
 * Its own round points never touch the Match score: they decide who won, and
 * the Match gives that one verdict its one point through `challenge-win`.
 */
@Injectable()
export class TravelCallChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = TRAVEL_CALL_MODE_KEY;
  readonly launchRequirements = {
    contentItemCount: TRAVEL_CALL_ROUND_COUNT,
    requiresPhones: true,
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
    isPlayableItem: (item: MatchSelectableContentItem) =>
      item.answerMode === ChallengeAnswerMode.TRAVEL_CALL,
    // One play never asks about one country twice, whole or by a landmark.
    subjectGuard: {
      keysOf: ({ travelCallCountry }: MatchSelectableContentItem) =>
        travelCallCountry ? [travelCallCountry] : [],
      guards: () => true,
    },
  };

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startTravelCall: StartTravelCallGameplay,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === TRAVEL_CALL_MODE_KEY ||
      input.challengeTypeSlug === TRAVEL_CALL_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    if (
      context.contentItemIds.length !== TRAVEL_CALL_ROUND_COUNT ||
      new Set(context.contentItemIds).size !== TRAVEL_CALL_ROUND_COUNT
    ) {
      throw new MatchDomainError(
        'TRAVEL_CALL_REQUIRES_THREE_PLACES',
        'رسالة من المسافر needs exactly three different places',
      );
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    await this.startTravelCall.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      contentItemIds: context.contentItemIds,
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime) {
      throw new MatchDomainError(
        'TRAVEL_CALL_RUNTIME_NOT_CREATED',
        'The رسالة من المسافر runtime was not created',
      );
    }
    return { runtimeId: runtime.id };
  }

  /** The mechanic alone knows what it has shown; behind the count is nothing. */
  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
  }): string[] {
    return (
      TRAVEL_CALL_GAMEPLAY_PLUGIN.presentedContentItemIds?.({
        runtimeState: input.runtime.runtimeState ?? {},
        roundState: input.runtime.activeRound?.modeState ?? {},
        orderedContentItemIds: input.orderedContentItemIds,
      }) ?? []
    );
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return runtime.runtimeState?.phase === 'completed';
  }

  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const rounds =
      this.parse<TravelCallRoundResult[]>(runtime.runtimeState?.resultsJson) ??
      [];
    const outcome = this.parse<TravelCallChallengeResult>(
      runtime.runtimeState?.resultJson,
    );
    const totals = outcome?.totals ?? {};
    // One entry for each player who had a part in the round's points: whoever
    // held the map and, when there was one, the traveller who described it.
    const parts = rounds.flatMap((round) =>
      round.teams.flatMap((team) =>
        [team.holderId, team.travellerId]
          .filter((id): id is string => Boolean(id))
          .map((participantId) => ({
            participantId,
            points: team.points,
            at: round.resolvedAt,
          })),
      ),
    );
    return {
      challengeKey: this.key,
      winnerTeamId: outcome?.winnerTeamId ?? null,
      mechanicSummary: totals,
      details: {
        rounds,
        mechanicTotals: totals,
        tie: outcome?.tie ?? false,
        playerStats: tallyPlayerStats(
          parts.map(({ participantId, points, at }) => ({
            participantId,
            correct: points > 0,
            at,
          })),
        ),
        titleStat: sumByParticipant(
          parts.map(({ participantId, points }) => ({
            participantId,
            value: points,
          })),
        ),
      },
    };
  }

  private parse<T>(value: unknown): T | undefined {
    if (typeof value !== 'string') return undefined;
    try {
      return JSON.parse(value) as T;
    } catch {
      return undefined;
    }
  }
}

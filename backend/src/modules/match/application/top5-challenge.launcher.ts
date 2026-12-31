import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { StartTop5 } from '../../live-game-sessions/application/start-top5.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  TOP5_KEEP_OR_GIVE_PLUGIN,
  Top5Result,
} from '../../live-game-sessions/domain/top5-keep-or-give.plugin';
import {
  TOP5_TRAPS_PLUGIN,
  TOP5_TRAPS_VERSION,
  Top5TrapsResult,
} from '../../live-game-sessions/domain/top5-traps.plugin';
import {
  ChallengeAnswerMode,
  TOP5_MAX_TOPIC_COUNT,
  TOP5_SLUG,
  TOP5_VARIANT,
} from '../../world-content/domain/world-content.constants';
import { MATCH_CONTENT_CARDINALITY } from '../domain/match.constants';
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
 * أفضل 5, as a Match board slot.
 *
 * One content item per topic: two, and a third for a level score, drawn when the
 * unseen pool allows it. The mechanic owns its topics, its turns and its
 * verdict; this adapter binds, recognises the terminal state, and hands the
 * Match a summary.
 */
@Injectable()
export class Top5ChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = TOP5_SLUG;

  /**
   * One item is the floor, so a Scope that could play before still can; three
   * is what the rules want. Phones, because traps are planted in secret on them.
   */
  readonly launchRequirements = {
    contentItemCount: MATCH_CONTENT_CARDINALITY[TOP5_SLUG],
    preferredContentItemCount: TOP5_MAX_TOPIC_COUNT,
    requiresPhones: true,
    /**
     * One phone per team, no upper bound: each team plants and picks from a
     * phone, and more players take turns.
     */
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
    isPlayableItem: (item: MatchSelectableContentItem) =>
      item.answerMode === ChallengeAnswerMode.TOP_5 &&
      item.mechanicVariant === TOP5_VARIANT,
  };

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startTop5: StartTop5,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === TOP5_SLUG ||
      input.challengeTypeSlug === TOP5_SLUG
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    const required = MATCH_CONTENT_CARDINALITY[TOP5_SLUG];
    const count = context.contentItemIds.length;
    if (count < required || count > TOP5_MAX_TOPIC_COUNT) {
      throw new MatchDomainError(
        'TOP5_REQUIRES_ONE_ITEM',
        `Top 5 needs ${required} to ${TOP5_MAX_TOPIC_COUNT} content items`,
      );
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    await this.startTop5.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      challengeTypeId: context.challengeTypeId,
      contentItemIds: context.contentItemIds,
      ...(context.startingTeamId
        ? { startingTeamId: context.startingTeamId }
        : {}),
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime) {
      throw new MatchDomainError(
        'TOP5_RUNTIME_NOT_CREATED',
        'The Top 5 runtime was not created',
      );
    }
    return { runtimeId: runtime.id };
  }

  /** Delegated to the mechanic, which alone knows what it has presented. */
  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
  }): string[] {
    const runtimeState = input.runtime.runtimeState;
    if (!runtimeState) return [];
    // A challenge begun under the earlier rules still finishes under them.
    const plugin =
      input.runtime.modeVersion === TOP5_TRAPS_VERSION
        ? TOP5_TRAPS_PLUGIN
        : TOP5_KEEP_OR_GIVE_PLUGIN;
    return (
      plugin.presentedContentItemIds?.({
        runtimeState,
        roundState: input.runtime.activeRound?.modeState ?? {},
        orderedContentItemIds: input.orderedContentItemIds,
      }) ?? []
    );
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return (
      runtime.runtimeState?.phase === 'completed' ||
      runtime.activeRound?.modeState?.phase === 'completed'
    );
  }

  /**
   * Both topics whole — ranks, figures and both teams' traps — because nothing
   * of them is secret once the challenge is over.
   *
   * A challenge that began under the earlier rules (kept and given cards) hands
   * over its own record, for the reveal that still knows how to show it.
   */
  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const raw = runtime.runtimeState?.resultJson;
    let result: Partial<Top5TrapsResult> & Partial<Top5Result> = {};
    if (typeof raw === 'string' && raw) {
      try {
        result = JSON.parse(raw) as typeof result;
      } catch {
        result = {};
      }
    }
    const topics = result.topics ?? [];
    return {
      challengeKey: this.key,
      winnerTeamId: result.winnerTeamId ?? undefined,
      ...(result.totals ? { mechanicSummary: result.totals } : {}),
      details: {
        winnerTeamId: result.winnerTeamId ?? null,
        ...(result.rules === 'traps'
          ? {
              rules: result.rules,
              topics,
              totals: result.totals ?? {},
              decidedBy: result.decidedBy ?? null,
            }
          : {
              title: runtime.runtimeState?.title ?? '',
              rankingBasis: runtime.runtimeState?.rankingBasis ?? '',
              sourceLabel: runtime.runtimeState?.sourceLabel ?? '',
              entries: result.entries ?? [],
              ownership: result.ownership ?? [],
              top5Counts: result.top5Counts ?? {},
              trapCounts: result.trapCounts ?? {},
              revealOrder: result.revealOrder ?? [],
            }),
        playerStats: tallyPlayerStats(
          topics
            .flatMap((topic) => topic.opened)
            .map((opening) => ({
              participantId: opening.participantId,
              correct: opening.kind === 'real',
              at: opening.at,
            })),
        ),
        // «بياع الوهم»: whose traps the other team fell in.
        titleStat: sumByParticipant(
          (result.catches ?? []).map(({ participantId, count }) => ({
            participantId,
            value: count,
          })),
        ),
      },
    };
  }
}

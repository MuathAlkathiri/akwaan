import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StartEraserGameplay } from '../../live-game-sessions/application/start-eraser-gameplay.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  ERASER_GAMEPLAY_PLUGIN,
  ERASER_MODE_KEY,
  EraserChallengeResult,
  EraserRoundResult,
} from '../../live-game-sessions/domain/eraser-gameplay.plugin';
import {
  ChallengeAnswerMode,
  ERASER_ROUND_COUNT,
  ERASER_WORD_COUNT,
} from '../../world-content/domain/world-content.constants';
import { readyDrawingFor } from '../../live-game-sessions/domain/eraser-ready-drawings';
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

/** The switch. Off (absent or anything but a true-ish value): closed. */
export const ERASER_ENABLED = 'ERASER_ENABLED';

/**
 * How «رسمسح» is opened and how it hands its result back.
 *
 * Its own round points never touch the Match score: they decide who won, and
 * the Match gives that one verdict its one point through `challenge-win`.
 */
@Injectable()
export class EraserChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = ERASER_MODE_KEY;
  readonly launchRequirements = {
    contentItemCount: ERASER_WORD_COUNT,
    // A replay has the words that were drawn, one a round.
    replayMinimumItems: ERASER_ROUND_COUNT,
    requiresPhones: true,
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
    // Read at draw time, so flipping the switch needs no new launcher.
    isPlayableItem: (item: MatchSelectableContentItem) =>
      item.answerMode === ChallengeAnswerMode.ERASER && this.enabled(),
    // Enough for two teams of one, whose words the character draws. Teams of
    // more take the rest of each pair.
    maxMatchingItems: {
      predicate: ({ eraserWord }: MatchSelectableContentItem) =>
        Boolean(eraserWord && readyDrawingFor(eraserWord)),
      max: ERASER_WORD_COUNT,
      preferAtLeast: ERASER_ROUND_COUNT,
    },
  };

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startEraser: StartEraserGameplay,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly config: ConfigService,
  ) {}

  /** Absent or falsy keeps رسمسح closed to players. Default is off. */
  enabled(): boolean {
    const raw = this.config.get<string>(ERASER_ENABLED)?.trim().toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'yes' || raw === 'on';
  }

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === ERASER_MODE_KEY ||
      input.challengeTypeSlug === ERASER_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    if (!this.enabled()) {
      throw new MatchDomainError(
        'ERASER_NOT_OPEN',
        'رسمسح is not open to players yet',
      );
    }
    const { length } = context.contentItemIds;
    const enough = context.replay
      ? length >= ERASER_ROUND_COUNT && length <= ERASER_WORD_COUNT
      : length === ERASER_WORD_COUNT;
    if (!enough || new Set(context.contentItemIds).size !== length) {
      throw new MatchDomainError(
        'ERASER_WORDS_INVALID',
        'رسمسح needs eight different words, or in a replay the drawn ones',
      );
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    await this.startEraser.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      contentItemIds: context.contentItemIds,
      ...(context.startingTeamId
        ? { startingTeamId: context.startingTeamId }
        : {}),
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime) {
      throw new MatchDomainError(
        'ERASER_RUNTIME_NOT_CREATED',
        'The رسمسح runtime was not created',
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
      ERASER_GAMEPLAY_PLUGIN.presentedContentItemIds?.({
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
      this.parse<EraserRoundResult[]>(runtime.runtimeState?.resultsJson) ?? [];
    const outcome = this.parse<EraserChallengeResult>(
      runtime.runtimeState?.resultJson,
    );
    const totals = outcome?.totals ?? {};
    // One entry for each player who had a part in the round's points: whoever
    // drew and whoever guessed, or whoever erased it out of reach.
    const parts = rounds.flatMap((round) => {
      const drew = round.points[round.drawTeamId] ?? 0;
      const erased = round.points[round.eraseTeamId] ?? 0;
      return [
        [round.drawerId, drew] as const,
        [round.guessedBy, drew] as const,
        [round.eraserId, erased] as const,
      ].flatMap(([participantId, points]) =>
        participantId ? [{ participantId, points, at: round.resolvedAt }] : [],
      );
    });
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

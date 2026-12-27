import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  hasRyoChoices,
  StartRyoGameplay,
} from '../../live-game-sessions/application/start-ryo-gameplay.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  RYO_MODE_KEY,
  RYO_GAMEPLAY_PLUGIN,
} from '../../live-game-sessions/domain/ryo-gameplay.plugin';
import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import { MATCH_CONTENT_CARDINALITY } from '../domain/match.constants';
import { MatchDomainError } from '../domain/match.errors';
import {
  ChallengeLauncherRegistry,
  DRAW_TAG_GUARD,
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
 * Read Your Opponent, as a Match board slot.
 *
 * Startup is delegated wholesale to StartRyoGameplay; this adapter only reports
 * the runtime id back to the Match binding and recognises the terminal state the
 * plugin already sets after its third item.
 */
@Injectable()
export class RyoChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = RYO_MODE_KEY;

  /**
   * Three items, and both phones.
   *
   * The exchange only resolves when the answering team submits an answer and the
   * opposing team submits its steal/trust decision, each privately from its own
   * phone — the plugin refuses a submission from the wrong side and auto-resolves
   * only once both have arrived. There is no host-driven substitute.
   */
  readonly launchRequirements = {
    contentItemCount: MATCH_CONTENT_CARDINALITY[RYO_MODE_KEY],
    requiresPhones: true,
    /**
     * One phone per team is enough, and there is no upper bound.
     *
     * The plugin authorises submissions as `connected-player` and auto-resolves on
     * one answer from the answering team plus one decision from the opposing team —
     * so each team needs at least one connected player, and extra phones are
     * harmless. Deliberately *not* the two-or-three range ركّبها needs.
     */
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
    // Choices only: the phone shows options and nothing else, so an item
    // without them is never drawn, whatever its status says.
    isPlayableItem: (item: MatchSelectableContentItem) =>
      item.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
      hasRyoChoices(item.answerPayload),
    subjectGuard: DRAW_TAG_GUARD,
  };

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startRyo: StartRyoGameplay,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === RYO_MODE_KEY ||
      input.challengeTypeSlug === RYO_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    const required = MATCH_CONTENT_CARDINALITY[RYO_MODE_KEY];
    if (
      context.contentItemIds.length !== required ||
      new Set(context.contentItemIds).size !== required
    ) {
      throw new MatchDomainError(
        'RYO_REQUIRES_THREE_ITEMS',
        `Read Your Opponent needs exactly ${required} distinct content items`,
      );
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    await this.startRyo.execute({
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
        'RYO_RUNTIME_NOT_CREATED',
        'The Read Your Opponent runtime was not created',
      );
    }
    return { runtimeId: runtime.id };
  }

  /** The plugin sets phase `completed` once the third item has resolved. */
  /** Delegated to the mechanic, which alone knows what it has presented. */
  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
  }): string[] {
    const runtimeState = input.runtime.runtimeState;
    if (!runtimeState || !RYO_GAMEPLAY_PLUGIN.presentedContentItemIds)
      return [];
    return RYO_GAMEPLAY_PLUGIN.presentedContentItemIds({
      runtimeState,
      roundState: input.runtime.activeRound?.modeState ?? {},
      orderedContentItemIds: input.orderedContentItemIds,
    });
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return runtime.runtimeState?.phase === 'completed';
  }

  /**
   * Everything the recap needs to explain all three interactions.
   *
   * Each item carries who answered, what they answered, whether it was right,
   * who made the read, and the points that moved. Those
   * payoffs are *mechanic* accounting: they decide who won the challenge and
   * they are what the recap shows, but they never reach the Match scoreboard —
   * the Match receives one point for the winner and nothing else.
   *
   * The winner is therefore still the mechanic's own conclusion (the sum of its
   * own signed events), computed here rather than by the Match or a client. A
   * genuine tie returns no winner, and a tie mints no Match point.
   */
  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const results = this.parseList(runtime.runtimeState?.resultsJson);
    const totals = new Map<string, number>();
    const items = results.map((result, index) => {
      // Every event the item minted: none or one, or two under the rule before
      // 2026-12-27. A record from before the list has only the single one.
      const listed = this.parseList(result.itemScoreEventsJson);
      const single = this.parseEvent(result.scoreEventJson);
      const events = listed.length ? listed : single ? [single] : [];
      const mechanicPoints: Array<{ teamId: string; points: number }> = [];
      // Both teams of the item, at 0 unless an event moved them — the result
      // rows show each team's point, and «محد» only when nobody scored.
      const pointsByTeam: Record<string, number> = {};
      for (const teamId of [result.answeringTeamId, result.opposingTeamId]) {
        if (typeof teamId === 'string' && teamId) {
          pointsByTeam[teamId] = 0;
          // An item can score nothing, so a team may have no event at all: it
          // still ranks, at 0.
          totals.set(teamId, totals.get(teamId) ?? 0);
        }
      }
      for (const event of events) {
        if (typeof event.teamId !== 'string') continue;
        const delta = typeof event.delta === 'number' ? event.delta : 0;
        totals.set(event.teamId, (totals.get(event.teamId) ?? 0) + delta);
        mechanicPoints.push({ teamId: event.teamId, points: delta });
        pointsByTeam[event.teamId] = (pointsByTeam[event.teamId] ?? 0) + delta;
      }
      return {
        itemIndex: Number(result.itemIndex ?? index),
        prompt: result.promptText ?? null,
        answeringTeamId: result.answeringTeamId ?? null,
        answererParticipantId: result.answererParticipantId ?? null,
        selectedAnswer: result.selectedAnswer ?? null,
        correctAnswer: result.correctAnswer ?? null,
        correct: result.correct ?? null,
        opposingTeamId: result.opposingTeamId ?? null,
        deciderParticipantId: result.deciderParticipantId ?? null,
        decision: result.decision ?? null,
        // «أعرفها» / «بهبد»: what the answerer admitted, if anything.
        secret: result.secret ?? null,
        // Whether each side acted before the window closed. A record from
        // before these existed did not say: its answer is read from whether
        // one was recorded, and its read as made — what the recap always showed.
        answerSubmitted:
          typeof result.answerSubmitted === 'boolean'
            ? result.answerSubmitted
            : result.selectedAnswer !== null &&
              result.selectedAnswer !== undefined,
        decisionSubmitted:
          typeof result.decisionSubmitted === 'boolean'
            ? result.decisionSubmitted
            : true,
        pointsByTeam,
        // Renamed from `points`: these are payoff swings inside the mechanic,
        // not Match points, and one name must not mean both.
        mechanicPoints,
      };
    });
    const ranked = [...totals.entries()].sort(
      (left, right) => right[1] - left[1],
    );
    // RYO's payoff matrix can genuinely tie, unlike Top 5; a tie declares no
    // winner rather than inventing one.
    const winnerTeamId =
      ranked.length && (ranked.length === 1 || ranked[0][1] > ranked[1][1])
        ? ranked[0][0]
        : null;
    const mechanicTotals = Object.fromEntries(totals);
    // An item can score nothing, so the record names its own instant; an older
    // one is read from the event it always had.
    const resolvedAt = results.map((result) => {
      const at =
        result.resolvedAt ?? this.parseEvent(result.scoreEventJson)?.createdAt;
      return typeof at === 'string' ? at : null;
    });
    return {
      challengeKey: this.key,
      winnerTeamId,
      mechanicSummary: mechanicTotals,
      details: {
        itemsPlayed: results.length,
        items,
        /**
         * The challenge's own signed totals, e.g. `{ teamA: 2, teamB: -1 }`.
         * Persisted here because the Match ledger no longer carries them, and
         * losing them would lose the recap.
         */
        mechanicTotals,
        tie: winnerTeamId === null,
        // The answerer's right answers count for the MVP, whoever took the
        // point: a wrong answer that fooled the reader is never one. A read
        // made in time that took the point is «كاميرا مراقبة».
        playerStats: tallyPlayerStats(
          items.map((item, index) => ({
            participantId: item.answerSubmitted
              ? (item.answererParticipantId as string | null)
              : null,
            correct: item.correct === true,
            at: resolvedAt[index],
          })),
        ),
        titleStat: sumByParticipant(
          results.map((result) => ({
            participantId:
              result.decisionSubmitted === true &&
              result.readMatchedOutcome === true &&
              typeof result.deciderParticipantId === 'string'
                ? result.deciderParticipantId
                : null,
            value: 1,
          })),
        ),
      },
    };
  }

  private parseEvent(value: unknown): Record<string, unknown> | undefined {
    if (typeof value !== 'string' || !value) return undefined;
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, unknown>)
        : undefined;
    } catch {
      return undefined;
    }
  }

  private parseList(value: unknown): Array<Record<string, unknown>> {
    if (typeof value !== 'string' || !value) return [];
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed)
        ? (parsed as Array<Record<string, unknown>>)
        : [];
    } catch {
      return [];
    }
  }
}

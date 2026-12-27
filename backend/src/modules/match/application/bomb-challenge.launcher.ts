import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { StartBombGameplayFromContent } from '../../live-game-sessions/application/start-bomb-from-content.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import {
  GameplayRuntimeState,
  isTerminalRuntimeStatus,
} from '../../live-game-sessions/domain/gameplay-runtime';
import {
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_MODE_KEY,
  bombTerminalSummary,
} from '../../live-game-sessions/domain/bomb-gameplay.plugin';
import {
  BOMB_ITEM_COUNT,
  BOMB_MAX_ITEMS,
  BOMB_MIN_ITEMS,
  BombAuthoredItem,
  readBombItem,
} from '../../world-content/domain/bomb-content.policy';
import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import { answerSubjectKeys } from '../../world-content/domain/subject-presentation';
import { MatchDomainError } from '../domain/match.errors';
import {
  sumByParticipant,
  tallyPlayerStats,
} from '../domain/challenge-player-stats';
import {
  ChallengeLauncherRegistry,
  MatchChallengeCompletionSummary,
  MatchChallengeLaunchContext,
  MatchChallengeLauncher,
  MatchSelectableContentItem,
} from './challenge-launcher.registry';

/** One question in this many may be a sound. */
export const BOMB_CLIP_ONE_IN = 3;

/**
 * "القنبلة" as a board Challenge.
 *
 * Bomb decides its own winner — most clock left, or the other team when a clock
 * runs out — and writes that verdict onto the runtime when it completes. This
 * launcher only reads it back, so the mechanic's rules stay inside the mechanic
 * and the Match applies its single canonical rule: the winner takes a point, a
 * tie takes none.
 */
@Injectable()
export class BombChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = BOMB_MODE_KEY;
  readonly launchRequirements = {
    // Bomb is the one mechanic with a range rather than a fixed count: a run is
    // 10–30 pictures. It draws 30 when the account has that many unseen, plays
    // what is left down to 10, and only a pool under 10 counts as spent. What
    // no screen showed stays unspent (`presentedContentItemIds`).
    contentItemCount: BOMB_MIN_ITEMS,
    replayMinimumItems: 1,
    preferredContentItemCount: BOMB_ITEM_COUNT,
    // What stock is planned for: a run of two 45-second clocks shows about
    // this many, however many it holds in hand.
    typicalContentItemCount: 15,
    requiresPhones: true,
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
    // The same per-item check the Bomb start runs, so the draw never hands it
    // an item it will refuse (owner playtest 2026-12-18: a Puzzles Bomb was
    // picked and then failed at Start with BOMB_ITEM_ANSWER_DUPLICATE). Too
    // few playable items now reads as «غير متاح» on the board instead.
    isPlayableItem: (item: MatchSelectableContentItem) =>
      item.answerMode === ChallengeAnswerMode.MATCH &&
      readBombItem(item as unknown as BombAuthoredItem, 1).value !== null,
    // A sound question is one in three of a bomb, never the first (owner,
    // 2026-12-27): the room hears the songs among its pictures, not only songs.
    maxMatchingItems: {
      predicate: (item: MatchSelectableContentItem) =>
        (item.media as { type?: unknown } | undefined)?.type === 'audio',
      max: BOMB_ITEM_COUNT / BOMB_CLIP_ONE_IN,
      oneIn: BOMB_CLIP_ONE_IN,
    },
    // A close-up and a full photo of one animal are two questions, but never
    // both in one bomb (owner, animals/wild, 2026-12-11). Only items whose
    // Scope declared a presentation are guarded; every other bomb draws as
    // before.
    //
    // An item its bank tagged is held apart by its tags alone (draw-tags.ts):
    // «دولار، غير أمريكا» and the flag of كندا share an answer and may meet.
    subjectGuard: {
      keysOf: (item: MatchSelectableContentItem) =>
        item.drawTags && !item.subjectPresentation
          ? item.drawTags.map((tag) => `tag:${tag}`)
          : answerSubjectKeys(item.answerPayload),
      guards: (item: MatchSelectableContentItem) =>
        Boolean(item.subjectPresentation || item.drawTags),
    },
  };

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startBomb: StartBombGameplayFromContent,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === BOMB_MODE_KEY ||
      input.challengeTypeSlug === BOMB_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    const count = context.contentItemIds.length;
    // A replay plays only the pictures the original showed, however few
    // (owner, 2026-12-21: «يوقف عند اللي ظهر»).
    const minimum = context.replay ? 1 : BOMB_MIN_ITEMS;
    if (count < minimum || count > BOMB_MAX_ITEMS) {
      throw new MatchDomainError(
        // The code is on the wire and older pages know it; the range moved to
        // 10–30 on 2026-12-27.
        'BOMB_REQUIRES_TEN_TO_FIFTEEN_ITEMS',
        `Bomb needs ${BOMB_MIN_ITEMS}–${BOMB_MAX_ITEMS} ordered items, received ${count}`,
      );
    }
    if (new Set(context.contentItemIds).size !== count) {
      throw new MatchDomainError(
        'BOMB_ITEMS_NOT_DISTINCT',
        'A Bomb challenge cannot play the same item twice',
      );
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    // The selection array is passed through untouched: its order is the order
    // the pictures appear in.
    await this.startBomb.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      contentItemIds: context.contentItemIds,
      ...(context.startingTeamId
        ? { startingTeamId: context.startingTeamId }
        : {}),
      ...(context.pickingTeamId
        ? { pickingTeamId: context.pickingTeamId }
        : {}),
      ...(context.pickerParticipantId
        ? { pickerParticipantId: context.pickerParticipantId }
        : {}),
      holderTurn: context.playedBefore ?? 0,
      ...(context.replay ? { replay: true } : {}),
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime) {
      throw new MatchDomainError(
        'BOMB_RUNTIME_NOT_CREATED',
        'The Bomb runtime was not created',
      );
    }
    return { runtimeId: runtime.id };
  }

  /**
   * Bomb's runtime phase stays `ready` for the whole challenge — the round
   * carries the phase — so terminality comes from the runtime status the
   * completion step sets, not from a mode field.
   */
  /** Delegated to the mechanic, which alone knows what it has presented. */
  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
    now?: Date;
  }): string[] {
    const state = input.runtime.runtimeState;
    const roundState = input.runtime.activeRound?.modeState;
    if (!state || !BOMB_GAMEPLAY_PLUGIN.presentedContentItemIds) return [];
    return BOMB_GAMEPLAY_PLUGIN.presentedContentItemIds({
      runtimeState: state,
      roundState: roundState ?? {},
      orderedContentItemIds: input.orderedContentItemIds,
      ...(input.now ? { now: input.now } : {}),
    });
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return isTerminalRuntimeStatus(runtime.status);
  }

  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const verdict = this.parseVerdict(runtime.runtimeState?.resultJson);
    const winnerTeamId = verdict?.winnerTeamId ?? null;
    const items = bombTerminalSummary(runtime.runtimeState);
    const answered = items.filter(
      (item) => item.outcome === 'correct' && item.participantId,
    );
    return {
      challengeKey: this.key,
      // `null` is a genuine tie — equal clocks after every item — and the Match
      // scores it as zero rather than picking a side.
      winnerTeamId,
      mechanicSummary: winnerTeamId ? { [winnerTeamId]: 1 } : {},
      details: {
        endedBy: verdict?.endedBy ?? 'unknown',
        ...(verdict?.remainingMsByTeam
          ? { remainingMsByTeam: verdict.remainingMsByTeam }
          : {}),
        items,
        tie: winnerTeamId === null,
        // Only the holder answers, so every correct answer is one answered
        // while holding the bomb: «الثلاجة».
        playerStats: tallyPlayerStats(
          answered.map((item) => ({
            participantId: item.participantId,
            correct: true,
            at: item.answeredAt,
          })),
        ),
        titleStat: sumByParticipant(
          answered.map((item) => ({
            participantId: item.participantId,
            value: 1,
          })),
        ),
      },
    };
  }

  private parseVerdict(value: unknown):
    | {
        winnerTeamId: string | null;
        endedBy: string;
        /** Absent on a verdict from before 2026-12-27. */
        remainingMsByTeam?: Record<string, number>;
      }
    | undefined {
    if (typeof value !== 'string') return undefined;
    try {
      const parsed = JSON.parse(value) as {
        winnerTeamId?: unknown;
        endedBy?: unknown;
        remainingMsByTeam?: unknown;
      };
      const left = parsed.remainingMsByTeam;
      const kept =
        left !== null &&
        typeof left === 'object' &&
        Object.values(left).every(
          (ms) => typeof ms === 'number' && Number.isFinite(ms) && ms >= 0,
        );
      return {
        ...(kept ? { remainingMsByTeam: left as Record<string, number> } : {}),
        winnerTeamId:
          typeof parsed.winnerTeamId === 'string' && parsed.winnerTeamId
            ? parsed.winnerTeamId
            : null,
        endedBy:
          typeof parsed.endedBy === 'string' ? parsed.endedBy : 'unknown',
      };
    } catch {
      return undefined;
    }
  }
}

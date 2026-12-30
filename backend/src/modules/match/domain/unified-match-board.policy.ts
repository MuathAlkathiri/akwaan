import {
  isRetiredMechanic,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import { ConfiguredWorldOccurrence } from './configured-world-occurrence';
import { MatchBoardPositionKey } from './match-board-position-key';
import {
  MATCH_SLOT_ORDER,
  MATCH_WORLD_OCCURRENCE_COUNT,
  matchBoardPositionCount,
  MatchSize,
  MatchSlotStatus,
} from './match.constants';
import { MatchDomainError } from './match.errors';

/**
 * The configuration of one of the twelve board positions, captured when the Match
 * is created.
 *
 * The mechanic identity is stored rather than re-read from World Content on every
 * load: a World edited mid-match must not silently change what a Match is playing,
 * and a reload must rebuild exactly the board that was persisted.
 */
export interface MatchBoardPositionConfiguration {
  occurrenceIndex: number;
  worldId: string;
  /**
   * The World's name as it was when the Match was configured. Captured for the
   * same reason the mechanic is: a World renamed mid-match must not change what a
   * Match says it is playing. Absent on Matches created before it was captured.
   */
  worldName?: string;
  slotKey: WorldChallengeSlotKey;
  challengeTypeId: string;
  challengeTypeSlug: string;
  displayName: string;
  description?: string;
}

/** A configured position merged with the progress the Match owns for it. */
export interface UnifiedMatchBoardPosition extends MatchBoardPositionConfiguration {
  /** `occurrenceIndex + slotKey`; never `worldId + slotKey`. */
  positionKey: string;
  /** The Scope pool this position — and only this position — draws from. */
  selectedScopeIds: string[];
  status: MatchSlotStatus;
  runtimeId?: string;
  completedAt?: Date;
  /** Set while the challenge in this position waits on the board. */
  pausedAt?: Date;
}

/** The mechanic identity a World contributes to one board position. */
export interface UnifiedBoardSlotDefinition {
  slotKey: WorldChallengeSlotKey;
  challengeTypeId: string;
  challengeTypeSlug: string;
  displayName: string;
  description?: string;
}

/** The World facts a Match captures once, at configuration time. */
export interface UnifiedBoardWorldDefinition {
  worldId: string;
  name: string;
}

/**
 * The board of a unified Match: all twelve positions, playable in any order.
 *
 * Nothing here consults a "current" occurrence. Which position may be launched is
 * decided by that position's own status, and which team may launch it is decided
 * by `selectingTeamId` — never by how far a sequence has progressed.
 */
export class UnifiedMatchBoardPolicy {
  /**
   * Builds the twelve configured positions, in board order, from the three
   * configured occurrences and each World's four board slots.
   */
  buildPositions(
    occurrences: readonly ConfiguredWorldOccurrence[],
    slotsByOccurrenceIndex: ReadonlyMap<
      number,
      readonly UnifiedBoardSlotDefinition[]
    >,
    worldsById: ReadonlyMap<string, UnifiedBoardWorldDefinition> = new Map(),
    size: MatchSize = MATCH_WORLD_OCCURRENCE_COUNT,
  ): MatchBoardPositionConfiguration[] {
    const positions: MatchBoardPositionConfiguration[] = [];
    for (const occurrence of occurrences) {
      const slots =
        slotsByOccurrenceIndex.get(occurrence.occurrenceIndex) ?? [];
      if (slots.length !== MATCH_SLOT_ORDER.length) {
        throw new MatchDomainError(
          'UNIFIED_BOARD_SLOT_COUNT_INVALID',
          `World occurrence ${occurrence.occurrenceIndex} contributes ${slots.length} board positions instead of ${MATCH_SLOT_ORDER.length}`,
        );
      }
      for (const slotKey of MATCH_SLOT_ORDER) {
        const slot = slots.find((candidate) => candidate.slotKey === slotKey);
        if (!slot) {
          throw new MatchDomainError(
            'UNIFIED_BOARD_SLOT_MISSING',
            `World occurrence ${occurrence.occurrenceIndex} has no mechanic in the ${slotKey} position`,
          );
        }
        const world = worldsById.get(occurrence.worldId);
        positions.push({
          occurrenceIndex: occurrence.occurrenceIndex,
          worldId: occurrence.worldId,
          ...(world ? { worldName: world.name } : {}),
          slotKey,
          challengeTypeId: slot.challengeTypeId,
          challengeTypeSlug: slot.challengeTypeSlug,
          displayName: slot.displayName,
          ...(slot.description ? { description: slot.description } : {}),
        });
      }
    }
    if (positions.length !== matchBoardPositionCount(size)) {
      throw new MatchDomainError(
        'UNIFIED_BOARD_POSITION_COUNT_INVALID',
        `A unified match board has exactly ${matchBoardPositionCount(size)} positions, built ${positions.length}`,
      );
    }
    return positions;
  }

  /**
   * Every configured position is required for V1: a Match completes when all
   * twelve are done, and no position is optional or skippable.
   */
  requiredPositionKeys(
    positions: readonly MatchBoardPositionConfiguration[],
  ): string[] {
    return positions.map((position) => this.keyOf(position).value);
  }

  /**
   * Every position is done, or can never be played.
   *
   * The one exception to "all twelve": a position whose mechanic was retired
   * after the Match captured it, and that never started. It can no longer be
   * launched, so it must not hold the Match open; it simply does not count. A
   * retired position that started (in progress or completed) is judged like any
   * other, and nothing is recorded or scored for one that did not.
   *
   * The second exception is the same idea: an open position whose every
   * question this account has already been shown («خلّصتوها ✓», owner
   * 2026-12-11), or one the catalogue has too few questions for («غير متاح»,
   * owner 2026-12-16). Neither can be played, so neither holds the Match open. The caller works that out from the content; the
   * board itself knows nothing about questions.
   */
  isComplete(
    positions: readonly UnifiedMatchBoardPosition[],
    unplayablePositionKeys: ReadonlySet<string> = new Set(),
    size: MatchSize = MATCH_WORLD_OCCURRENCE_COUNT,
  ): boolean {
    return (
      positions.length === matchBoardPositionCount(size) &&
      positions.every(
        (position) =>
          position.status === MatchSlotStatus.COMPLETED ||
          (position.status === MatchSlotStatus.AVAILABLE &&
            (isRetiredMechanic(position.challengeTypeSlug) ||
              unplayablePositionKeys.has(position.positionKey))),
      )
    );
  }

  completedCount(positions: readonly UnifiedMatchBoardPosition[]): number {
    return positions.filter(
      (position) => position.status === MatchSlotStatus.COMPLETED,
    ).length;
  }

  /**
   * Board selection alternates: the coin-toss winner selects the first position,
   * the opponent the next, and so on for all twelve. One rule, one place.
   */
  nextSelectingTeamId(teamIds: readonly string[], current: string): string {
    const other = teamIds.find((teamId) => teamId !== current);
    return other ?? current;
  }

  keyOf(position: {
    occurrenceIndex: number;
    slotKey: WorldChallengeSlotKey;
  }): MatchBoardPositionKey {
    return MatchBoardPositionKey.of(position.occurrenceIndex, position.slotKey);
  }
}

export const unifiedMatchBoardPolicy = new UnifiedMatchBoardPolicy();

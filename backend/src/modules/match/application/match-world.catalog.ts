import { Injectable } from '@nestjs/common';
import { BoardSlot } from '../../world-content/domain/board-definition.policy';
import {
  WorldContentStatus,
  isRetiredMechanic,
} from '../../world-content/domain/world-content.constants';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { WorldReadinessService } from '../../world-content/application/world-readiness.service';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchSlotStatus,
} from '../domain/match.constants';
import { MatchDomainError } from '../domain/match.errors';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';

export interface MatchSelectableWorld {
  worldId: string;
  name: string;
  boardReady: boolean;
  hasRelationalChallenge: boolean;
  slotKeys: WorldChallengeSlotKey[];
}

export interface MatchWorldBoard {
  worldId: string;
  name: string;
  boardReady: boolean;
  slots: BoardSlot[];
}

/**
 * The Match's read-only view of World Content.
 *
 * Board composition, readiness, and mechanic identity all stay in world-content;
 * this only translates them into what the Match needs: which Worlds may be chosen,
 * which board positions a chosen World schedules, and whether the mechanic in a
 * position is actually implemented.
 */
@Injectable()
export class MatchWorldCatalog {
  constructor(
    private readonly readiness: WorldReadinessService,
    private readonly launchers: ChallengeLauncherRegistry,
  ) {}

  /** Every World a Match may pick: active, with a valid board. */
  async listSelectableWorlds(): Promise<MatchSelectableWorld[]> {
    const evaluated = await this.readiness.evaluateAllWorlds();
    return evaluated
      .filter(
        ({ world, report }) =>
          world.status === WorldContentStatus.ACTIVE && report.boardReady,
      )
      .map(({ world, report }) => ({
        worldId: world.id,
        name: world.name,
        boardReady: report.boardReady,
        hasRelationalChallenge: report.hasRelationalChallenge,
        slotKeys: this.orderSlotKeys(report.board.slots),
      }));
  }

  async describeWorld(worldId: string): Promise<MatchWorldBoard> {
    const report = await this.readiness.evaluateWorld(worldId);
    const evaluated = await this.readiness.evaluateAllWorlds();
    const world = evaluated.find(
      (candidate) => candidate.world.id === worldId,
    )?.world;
    if (!world) {
      throw new MatchDomainError('MATCH_WORLD_NOT_FOUND', 'World not found');
    }
    return {
      worldId,
      name: world.name,
      boardReady: report.boardReady,
      slots: report.board.slots,
    };
  }

  /**
   * The open, launchable board positions of several Worlds, read in one pass.
   *
   * Only the Worlds a Match may pick are answered; anything else is simply
   * absent. A retired or unimplemented mechanic is left out, because a setup
   * check must ask only about positions a launch could actually open.
   */
  async launchableBoards(
    worldIds: string[],
  ): Promise<Map<string, BoardSlot[]>> {
    const wanted = new Set(worldIds);
    const evaluated = await this.readiness.evaluateAllWorlds();
    const boards = new Map<string, BoardSlot[]>();
    for (const { world, report } of evaluated) {
      if (!wanted.has(world.id)) continue;
      if (world.status !== WorldContentStatus.ACTIVE || !report.boardReady) {
        continue;
      }
      boards.set(
        world.id,
        report.board.slots.filter(
          (slot) =>
            this.launchabilityFor(slot) === MatchSlotLaunchability.LAUNCHABLE,
        ),
      );
    }
    return boards;
  }

  /**
   * The board positions one occurrence of a World will play, in board order.
   * A World must be active and its board valid before a Match may schedule it.
   */
  async scheduleFor(worldId: string): Promise<{
    worldName: string;
    slotKeys: WorldChallengeSlotKey[];
    slots: BoardSlot[];
  }> {
    const report = await this.readiness.evaluateWorld(worldId);
    const evaluated = await this.readiness.evaluateAllWorlds();
    const world = evaluated.find(
      (candidate) => candidate.world.id === worldId,
    )?.world;
    if (!world) {
      throw new MatchDomainError('MATCH_WORLD_NOT_FOUND', 'World not found');
    }
    if (world.status !== WorldContentStatus.ACTIVE) {
      throw new MatchDomainError(
        'MATCH_WORLD_NOT_ACTIVE',
        'Only an active World can be selected for a match',
      );
    }
    if (!report.boardReady) {
      throw new MatchDomainError(
        'MATCH_WORLD_BOARD_NOT_READY',
        'The selected World does not have a valid board',
      );
    }
    return {
      worldName: world.name,
      slotKeys: this.orderSlotKeys(report.board.slots),
      slots: report.board.slots,
    };
  }

  /**
   * A configured position whose mechanic has no launcher is reported, never
   * hidden and never auto-completed.
   *
   * Takes anything that names a mechanic, so a live World board slot and a
   * Match-persisted board position are judged by exactly the same rule.
   *
   * A retired mechanic keeps its launcher, so a position that already started
   * still resolves; one that has not started can no longer be opened.
   */
  launchabilityFor(
    slot:
      | (Pick<BoardSlot, 'challengeTypeSlug'> & { status?: MatchSlotStatus })
      | undefined,
  ): MatchSlotLaunchability {
    if (!slot) return MatchSlotLaunchability.UNAVAILABLE;
    if (!this.launchers.find({ challengeTypeSlug: slot.challengeTypeSlug })) {
      return MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED;
    }
    // A live World slot carries no status; a Match position is still open
    // while it is available. Either is a new entry.
    const notStarted =
      slot.status === undefined || slot.status === MatchSlotStatus.AVAILABLE;
    return isRetiredMechanic(slot.challengeTypeSlug) && notStarted
      ? MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED
      : MatchSlotLaunchability.LAUNCHABLE;
  }

  private orderSlotKeys(slots: BoardSlot[]): WorldChallengeSlotKey[] {
    return [...slots]
      .sort(
        (left, right) =>
          MATCH_SLOT_ORDER.indexOf(left.slotKey) -
          MATCH_SLOT_ORDER.indexOf(right.slotKey),
      )
      .map((slot) => slot.slotKey);
  }
}

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { BoardSlot } from '../../world-content/domain/board-definition.policy';
import { ScopeCompatibilityPolicy } from '../../world-content/domain/scope-compatibility.policy';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { ConfiguredWorldOccurrence } from '../domain/configured-world-occurrence';
import {
  MATCH_SCOPES_PER_OCCURRENCE,
  MATCH_SLOT_ORDER,
  MatchScreens,
} from '../domain/match.constants';
import { requirementsOnScreens } from '../domain/phones-content';
import {
  isCatalogueShortage,
  MatchScopeContentShortError,
  ScopeContentShortfall,
} from '../domain/match.errors';
import { ContentExposureRepository } from '../persistence/content-exposure.repository';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { MatchContentExhaustedError } from './content-exposure.service';
import { MatchContentPool } from './match-content-pool.service';
import {
  MatchContentSelector,
  shuffle,
} from './match-content-selection.service';
import { MatchWorldCatalog } from './match-world.catalog';
import { SharedContentReads } from '../../world-content/application/shared-content-reads';
import type { MatchSelectableContentItem } from './challenge-launcher.registry';

/** One World's Scopes as this account can still use them. */
export interface WorldScopeAvailability {
  worldId: string;
  /** Scopes with ready questions on this board, every one already seen. */
  spentScopeIds: string[];
  /**
   * Scopes this account can still pick: every one it has not used up. A Scope
   * the catalogue left empty for this board counts, because only the account's
   * own history may close a Scope or a World (owner, 2026-12-16).
   */
  openScopeCount: number;
}

/**
 * Stands in for a Match id while no Match exists yet. It only seeds the draw
 * and names "this Match" for reservations, and no reservation is ever made
 * under it, so every live reservation of the account still counts.
 */
const SETUP_CHECK_MATCH_ID = 'setup-check';

interface OccurrenceCheck {
  ownerAccountId: string;
  worldId: string;
  selectedScopeIds: string[];
  occurrenceIndex?: number;
  now?: Date;
  screens?: MatchScreens;
}

/** One board position of a World, and every question phones could play in it. */
interface PhonesPosition {
  slot: BoardSlot;
  questions: readonly MatchSelectableContentItem[];
}

/** What a World offers on phones, the same for everybody who asks. */
interface PhonesWorld {
  positions: PhonesPosition[];
  /** Scopes with a use on this board. */
  scopeIds: string[];
  /** For a phone that has played nothing: the sets full enough, and the answers. */
  forNewPhone: { sets: string[][]; plays: Map<string, Promise<boolean>> };
}

/** How many sets that look full enough are put to the real draw. */
const PLAYABLE_SET_ATTEMPTS = 10;

/**
 * Whether four Scopes can actually play a World's board for this account,
 * before a Match is made from them.
 *
 * The XO bug (prod, 2026-12-14): four Scopes with 20 unseen XO puzzles passed
 * setup, though XO needs 24, and the board then showed XO as «خلّصتوها ✓». The
 * fix is to ask the real draw at setup time — the same `MatchContentSelector`
 * and the same `launchRequirements` a launch uses.
 *
 * Only the account's own exhaustion refuses a set (owner, 2026-12-16). A
 * position the catalogue cannot fill for anyone does not: Anime `closest` had
 * no ready question in any Scope, and refusing it would have closed the whole
 * World to everybody. The board shows that position as «غير متاح» instead.
 * A game on phones alone is four challenges and nothing more, so there both
 * kinds of shortage refuse the set (2026-12-30).
 *
 * Two questions, both per account:
 *
 * - **which Scopes to hide** — a Scope with nothing unseen left for any
 *   challenge on the World's board. Counted from the catalogue and one
 *   aggregate over the account's exposures, not drawn, because the World step
 *   asks it for every World at once.
 * - **whether four picked Scopes are enough** — every launchable board
 *   position is drawn for real. A position this account has used up names the
 *   picked Scope with the fewest unseen questions for that challenge.
 *
 * On phones a crowd asks both at once (2027-01-01), so there the questions are
 * read once for everybody and kept a short time (`SharedContentReads`), and
 * only what a phone has seen is read for each. Creation still reads the World
 * and its Scopes itself, and a launch its questions, so nothing closed or
 * unpublished is ever played from what is kept here.
 */
@Injectable()
export class MatchSetupContentCheck {
  private readonly onPhones = new SharedContentReads<PhonesWorld>();

  constructor(
    private readonly worlds: MatchWorldCatalog,
    private readonly launchers: ChallengeLauncherRegistry,
    private readonly selector: MatchContentSelector,
    private readonly contentPool: MatchContentPool,
    private readonly items: ContentItemRepository,
    private readonly scopes: ScopeRepository,
    private readonly exposures: ContentExposureRepository,
    @InjectModel(ContentItem.name)
    private readonly itemModel: Model<ContentItem>,
  ) {}

  async scopeAvailability(
    ownerAccountId: string,
    worldIds: string[],
  ): Promise<WorldScopeAvailability[]> {
    const unique = [...new Set(worldIds)];
    const boards = await this.worlds.launchableBoards(unique);
    const known = [...boards.keys()];
    const [exposed, perWorld] = await Promise.all([
      this.exposures.exposedInWorlds(
        ownerAccountId,
        known,
        this.itemModel.collection.name,
      ),
      Promise.all(
        known.map((worldId) =>
          Promise.all([
            this.contentPool.listSelectableScopes(worldId),
            this.items.readyCountsByScopeAndChallenge(worldId),
          ]),
        ),
      ),
    ]);

    const answers = new Map<string, WorldScopeAvailability>();
    known.forEach((worldId, index) => {
      const board = boards.get(worldId) ?? [];
      const [scopes, ready] = perWorld[index];
      const challengeIdBySlug = new Map(
        board.map((slot) => [slot.challengeTypeSlug, slot.challengeTypeId]),
      );
      // Seen, per `scopeId:challengeTypeId`, the key `ready` uses. An item
      // seen under a mechanic it is no longer compatible with is not counted:
      // it is not in `ready` for that mechanic either.
      const seen = new Map<string, number>();
      for (const row of exposed) {
        if (row.worldId !== worldId) continue;
        const challengeTypeId = challengeIdBySlug.get(row.challengeTypeKey);
        if (!challengeTypeId) continue;
        if (!row.compatibleChallengeTypeIds.includes(challengeTypeId)) continue;
        const key = `${row.scopeId}:${challengeTypeId}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      }

      const spentScopeIds: string[] = [];
      let openScopeCount = 0;
      for (const scope of scopes) {
        const usable = board.filter((slot) =>
          ScopeCompatibilityPolicy.isChallengeTypeAllowed(
            { excludedChallengeTypeIds: scope.excludedChallengeTypeIds },
            slot.challengeTypeId,
          ),
        );
        let total = 0;
        let unseen = 0;
        for (const slot of usable) {
          const key = `${scope.scopeId}:${slot.challengeTypeId}`;
          const readyHere = ready.get(key) ?? 0;
          total += readyHere;
          unseen += Math.max(0, readyHere - (seen.get(key) ?? 0));
        }
        if (total > 0 && unseen === 0) spentScopeIds.push(scope.scopeId);
        else if (usable.length > 0) openScopeCount += 1;
      }
      answers.set(worldId, { worldId, spentScopeIds, openScopeCount });
    });

    // A World that cannot be picked at all has nothing open.
    return unique.map(
      (worldId) =>
        answers.get(worldId) ?? {
          worldId,
          spentScopeIds: [],
          openScopeCount: 0,
        },
    );
  }

  /**
   * The first board position (in board order) this account has seen too much
   * of for these four Scopes to fill, or `undefined` when there is none. A
   * position the catalogue cannot fill for anyone is skipped, except on
   * phones, where it is a shortfall like any other.
   */
  async checkOccurrence(
    input: OccurrenceCheck,
  ): Promise<ScopeContentShortfall | undefined> {
    const draws =
      input.screens === 'phones'
        ? await this.phonesDraws(input)
        : await this.boardDraws(input);
    const results = await Promise.all(
      draws.map(async ({ slot, draw }) => {
        try {
          await this.selector.select(draw);
          return undefined;
        } catch (error) {
          if (isCatalogueShortage(error)) {
            if (input.screens !== 'phones') return undefined;
          } else if (!(error instanceof MatchContentExhaustedError)) {
            throw error;
          }
          const unseen = await this.selector.unseenByScope(draw);
          return { slot, unseen };
        }
      }),
    );

    const short = results.find((result) => result !== undefined);
    if (!short) return undefined;
    // The picked Scope with the fewest unseen questions for this challenge;
    // on a tie, the one picked first.
    let weakest = input.selectedScopeIds[0];
    for (const scopeId of input.selectedScopeIds) {
      if ((short.unseen.get(scopeId) ?? 0) < (short.unseen.get(weakest) ?? 0)) {
        weakest = scopeId;
      }
    }
    const [scope] = await this.scopes.findByIds([weakest]);
    const scopeName = scope?.name ?? '';
    return {
      slotKey: short.slot.slotKey,
      challengeTypeSlug: short.slot.challengeTypeSlug,
      challengeName: short.slot.displayName,
      scopeId: weakest,
      scopeName,
      unseen: short.unseen.get(weakest) ?? 0,
      message: scopeShortMessage(scopeName),
    };
  }

  /**
   * Four random Scopes of this World that can play every challenge on its
   * board on phones, or `undefined` when no four can.
   *
   * Counting each Scope once rules out most sets without a draw; what is left
   * is put to the real draw. A phone that has played nothing gets the answer
   * every such phone gets, so in a crowd each set is drawn once.
   */
  async drawPlayableScopes(
    ownerAccountId: string,
    worldId: string,
    now: Date = new Date(),
  ): Promise<string[] | undefined> {
    const world = await this.phonesWorld(worldId);
    if (world.positions.length < MATCH_SLOT_ORDER.length) return undefined;
    const isNew = !(await this.exposures.hasAny(ownerAccountId));
    const positions = isNew
      ? world.positions
      : await Promise.all(
          world.positions.map(async ({ slot, questions }) => ({
            slot,
            questions: await this.selector.withoutSeen(
              questions,
              exposureScopeOf(ownerAccountId, slot),
              now,
            ),
          })),
        );
    const sets = isNew
      ? world.forNewPhone.sets
      : this.fullSets(world.scopeIds, positions);
    for (const set of shuffle(sets, Math.random).slice(
      0,
      PLAYABLE_SET_ATTEMPTS,
    )) {
      if (!isNew) {
        if (await this.canPlay(worldId, positions, set)) return set;
        continue;
      }
      const { plays } = world.forNewPhone;
      const key = set.join();
      if (!plays.has(key)) {
        plays.set(key, this.canPlay(worldId, positions, set));
      }
      if (await plays.get(key)) return set;
    }
    return undefined;
  }

  /**
   * What the board of a room on phones may draw from in place of reading it
   * again. Nothing when one of its Scopes, or its World, closed since: that
   * room still plays what it chose, so its board must be read.
   */
  async phonesQuestions(
    worldId: string,
    selectedScopeIds: readonly string[],
    challengeTypeId: string,
  ): Promise<readonly MatchSelectableContentItem[] | undefined> {
    const world = await this.phonesWorld(worldId);
    return selectedScopeIds.every((id) => world.scopeIds.includes(id))
      ? world.positions.find(
          ({ slot }) => slot.challengeTypeId === challengeTypeId,
        )?.questions
      : undefined;
  }

  /** Read once for everybody: every question of this World phones could play. */
  private phonesWorld(worldId: string): Promise<PhonesWorld> {
    return this.onPhones.get(worldId, async () => {
      const scopes = await this.contentPool.listSelectableScopes(worldId);
      const selectedScopeIds = scopes.map((scope) => scope.scopeId);
      const positions = await Promise.all(
        (await this.board(worldId)).map(async (slot) => ({
          slot,
          questions: await this.selector.listEligible({
            worldId,
            selectedScopeIds,
            challengeTypeId: slot.challengeTypeId,
            requirements: this.requirements(slot, 'phones'),
            usedContentItemIds: [],
          }),
        })),
      );
      const scopeIds = scopes
        .filter((scope) =>
          positions.some(({ slot }) =>
            ScopeCompatibilityPolicy.isChallengeTypeAllowed(
              { excludedChallengeTypeIds: scope.excludedChallengeTypeIds },
              slot.challengeTypeId,
            ),
          ),
        )
        .map((scope) => scope.scopeId);
      return {
        positions,
        scopeIds,
        forNewPhone: {
          sets: this.fullSets(scopeIds, positions),
          plays: new Map(),
        },
      };
    });
  }

  /** The sets of four whose questions, counted, could fill every position. */
  private fullSets(
    scopeIds: readonly string[],
    positions: readonly PhonesPosition[],
  ): string[][] {
    const stock = positions.map(({ slot, questions }) => {
      const { contentItemCount, minimumUsableContentItems } = this.requirements(
        slot,
        'phones',
      );
      const counts = new Map<string, number>();
      for (const { scopeId } of questions) {
        counts.set(scopeId, (counts.get(scopeId) ?? 0) + 1);
      }
      return {
        needed: Math.max(contentItemCount, minimumUsableContentItems ?? 0),
        counts,
      };
    });
    return setsOf(scopeIds, MATCH_SCOPES_PER_OCCURRENCE).filter((set) =>
      stock.every(
        ({ needed, counts }) =>
          set.reduce((sum, id) => sum + (counts.get(id) ?? 0), 0) >= needed,
      ),
    );
  }

  /** Whether the real draw fills every position from these four Scopes. */
  private async canPlay(
    worldId: string,
    positions: readonly PhonesPosition[],
    selectedScopeIds: string[],
  ): Promise<boolean> {
    try {
      await Promise.all(
        positions.map(({ slot, questions }) =>
          this.selector.select({
            ...this.drawOf(slot, { worldId, selectedScopeIds }, 'phones'),
            candidates: questions,
          }),
        ),
      );
      return true;
    } catch (error) {
      if (isCatalogueShortage(error)) return false;
      throw error;
    }
  }

  /** As `boardDraws`, from the questions everybody shares. */
  private async phonesDraws(input: OccurrenceCheck) {
    const [{ positions }, isNew] = await Promise.all([
      this.phonesWorld(input.worldId),
      this.exposures.hasAny(input.ownerAccountId).then((any) => !any),
    ]);
    return positions.map(({ slot, questions }) => ({
      slot,
      draw: {
        ...this.drawOf(slot, input, 'phones'),
        candidates: questions,
        ...(isNew
          ? {}
          : { exposureScope: exposureScopeOf(input.ownerAccountId, slot) }),
      },
    }));
  }

  /** The draw a launch would make for each board position, in board order. */
  private async boardDraws(input: OccurrenceCheck) {
    return (await this.board(input.worldId)).map((slot) => ({
      slot,
      draw: {
        ...this.drawOf(slot, input, input.screens ?? 'tv'),
        exposureScope: exposureScopeOf(input.ownerAccountId, slot),
      },
    }));
  }

  /** The positions of this World a launch could open, in board order. */
  private async board(worldId: string): Promise<BoardSlot[]> {
    const boards = await this.worlds.launchableBoards([worldId]);
    return [...(boards.get(worldId) ?? [])]
      .sort(
        (left, right) =>
          MATCH_SLOT_ORDER.indexOf(left.slotKey) -
          MATCH_SLOT_ORDER.indexOf(right.slotKey),
      )
      .filter((slot) => this.launcherOf(slot));
  }

  private launcherOf({ challengeTypeSlug }: BoardSlot) {
    return this.launchers.find({ challengeTypeSlug });
  }

  private requirements(slot: BoardSlot, screens: MatchScreens) {
    return requirementsOnScreens(
      this.launcherOf(slot)!.launchRequirements,
      screens,
    );
  }

  private drawOf(
    slot: BoardSlot,
    input: Pick<
      OccurrenceCheck,
      'worldId' | 'selectedScopeIds' | 'occurrenceIndex' | 'now'
    >,
    screens: MatchScreens,
  ) {
    return {
      matchId: SETUP_CHECK_MATCH_ID,
      occurrenceIndex: input.occurrenceIndex ?? 0,
      worldId: input.worldId,
      selectedScopeIds: input.selectedScopeIds,
      slotKey: slot.slotKey,
      challengeTypeId: slot.challengeTypeId,
      requirements: this.requirements(slot, screens),
      usedContentItemIds: [],
      now: input.now ?? new Date(),
    };
  }

  /**
   * Refuses a Match whose Scopes this account has used up. Run at Match creation,
   * which «قيم جديد بنفس اللاعبين» goes through as well, so a client that
   * skipped the setup screen's check still cannot make one.
   */
  async assertOccurrences(
    ownerAccountId: string,
    occurrences: readonly ConfiguredWorldOccurrence[],
    now?: Date,
    screens: MatchScreens = 'tv',
  ): Promise<void> {
    for (const occurrence of occurrences) {
      const shortfall = await this.checkOccurrence({
        ownerAccountId,
        worldId: occurrence.worldId,
        selectedScopeIds: occurrence.selectedScopeIds,
        occurrenceIndex: occurrence.occurrenceIndex,
        ...(now ? { now } : {}),
        screens,
      });
      if (shortfall) {
        throw new MatchScopeContentShortError(
          occurrence.occurrenceIndex,
          shortfall,
        );
      }
    }
  }
}

function exposureScopeOf(ownerAccountId: string, slot: BoardSlot) {
  return {
    ownerAccountId,
    challengeTypeKey: slot.challengeTypeSlug,
    matchId: SETUP_CHECK_MATCH_ID,
  };
}

/** Every way to choose `size` of these. */
function setsOf(ids: readonly string[], size: number): string[][] {
  if (size === 0) return [[]];
  return ids.flatMap((id, index) =>
    setsOf(ids.slice(index + 1), size - 1).map((rest) => [id, ...rest]),
  );
}

/**
 * What the host reads. Always «نطاق …», never «سكوب» (owner, 2026-12-15).
 */
export function scopeShortMessage(scopeName: string): string {
  return `نطاق ${scopeName} ما فيه أسئلة كافية، اختر نطاق ثاني`;
}

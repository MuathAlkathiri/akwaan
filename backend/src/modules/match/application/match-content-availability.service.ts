import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import { isRetiredMechanic } from '../../world-content/domain/world-content.constants';
import { Match } from '../domain/match';
import {
  MatchSlotLaunchability,
  MatchSlotStatus,
} from '../domain/match.constants';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { isCatalogueShortage } from '../domain/match.errors';
import { requirementsOnScreens } from '../domain/phones-content';
import { MatchContentExhaustedError } from './content-exposure.service';
import { MatchContentSelector } from './match-content-selection.service';
import { MatchWorldCatalog } from './match-world.catalog';
import { MatchContentPool } from './match-content-pool.service';
import { MatchSetupContentCheck } from './match-setup-content-check.service';
import {
  replayRecordOrUndefined,
  replayShownDeck,
} from './match-replay-content';

/** Open positions that cannot be played, by why. No key is in both sets. */
export interface PositionContentState {
  /** This account has been shown every question: «خلّصتوها ✓». */
  spent: ReadonlySet<string>;
  /** The catalogue has too few questions for anyone: «غير متاح». */
  short: ReadonlySet<string>;
}

/**
 * Which open board positions have no questions left to play, and why.
 *
 * «خلّصتوها ✓» (owner, 2026-12-11): a position whose every question — fresh
 * and «احتياطي» alike — has already been shown to the Match owner's account is
 * not an error. Only zero unseen counts (owner, 2026-12-15): a position with
 * some unseen questions but fewer than its launch minimum is not finished. The
 * board shows it as finished, the host cannot pick it, and the Match can end
 * without it. No question is ever repeated to make it playable (roadmap §5.5).
 *
 * «غير متاح» (owner, 2026-12-16): a position the catalogue cannot fill for
 * anyone does not block setup, so the board says so from the start instead of
 * failing when it is tapped. The Match can end without it in the same way.
 *
 * The answer comes from running the real draw for each open position, so it
 * can never disagree with what a launch would do. The draw writes nothing.
 * It is cached per Match revision, because every screen in the room asks for
 * the same board at the same moment.
 */
@Injectable()
export class MatchContentAvailability {
  private readonly logger = new Logger(MatchContentAvailability.name);
  private readonly cache = new Map<
    string,
    { storedAt: number; state: Promise<PositionContentState> }
  >();
  private static readonly CACHE_MS = 2 * 60 * 1000;
  private static readonly CACHE_ENTRIES = 500;

  constructor(
    private readonly selector: MatchContentSelector,
    private readonly launchers: ChallengeLauncherRegistry,
    private readonly worlds: MatchWorldCatalog,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Optional() private readonly contentPool?: MatchContentPool,
    @Optional() private readonly setupCheck?: MatchSetupContentCheck,
  ) {}

  /** The open positions that cannot be played, as two sets of position keys. */
  positionContentState(
    match: Match,
    sessionId: string,
    now: Date = new Date(),
  ): Promise<PositionContentState> {
    const key = `${match.id}:${match.revision}`;
    const cached = this.cache.get(key);
    if (
      cached &&
      now.getTime() - cached.storedAt < MatchContentAvailability.CACHE_MS
    ) {
      return cached.state;
    }
    const state = this.compute(match, sessionId, now).catch((error) => {
      // A board must still render if this fails; it then simply shows every
      // open position as open, which is what it showed before this existed.
      this.cache.delete(key);
      this.logger.warn({
        event: 'content_availability_failed',
        matchId: match.id,
        message: error instanceof Error ? error.message : String(error),
      });
      return { spent: new Set<string>(), short: new Set<string>() };
    });
    if (this.cache.size >= MatchContentAvailability.CACHE_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, { storedAt: now.getTime(), state });
    return state;
  }

  private async compute(
    match: Match,
    sessionId: string,
    now: Date,
  ): Promise<PositionContentState> {
    const session = await this.sessions.findById(sessionId);
    const ownerAccountId = session?.controllerActorId;
    const spent = new Set<string>();
    const short = new Set<string>();
    if (!ownerAccountId) return { spent, short };

    const open = match
      .unifiedBoard()
      .filter(
        (position) =>
          position.status === MatchSlotStatus.AVAILABLE &&
          !isRetiredMechanic(position.challengeTypeSlug) &&
          this.worlds.launchabilityFor(position) ===
            MatchSlotLaunchability.LAUNCHABLE,
      );

    await Promise.all(
      open.map(async (position) => {
        const launcher = this.launchers.find({
          challengeTypeSlug: position.challengeTypeSlug,
        });
        if (!launcher) return;
        // A replay plays only what its source Match played and never draws
        // (owner, 2026-12-21): a position with nothing playable recorded is
        // «غير متاح», and the catalogue is never asked about it.
        if (match.isReplay) {
          if (!(await this.replayPlayable(match, position, launcher))) {
            short.add(position.positionKey);
          }
          return;
        }
        const draw = {
          matchId: match.id,
          occurrenceIndex: position.occurrenceIndex,
          worldId: position.worldId,
          selectedScopeIds: match.selectedScopeIds(position.occurrenceIndex),
          slotKey: position.slotKey,
          challengeTypeId: position.challengeTypeId,
          requirements: requirementsOnScreens(
            launcher.launchRequirements,
            match.screens,
          ),
          usedContentItemIds: match.usedContentItemIds(
            position.occurrenceIndex,
          ),
          exposureScope: {
            ownerAccountId,
            challengeTypeKey: position.challengeTypeSlug,
            matchId: match.id,
          },
          now,
          ...(match.screens === 'phones'
            ? {
                candidates: await this.setupCheck?.phonesQuestions(
                  position.worldId,
                  match.selectedScopeIds(position.occurrenceIndex),
                  position.challengeTypeId,
                ),
              }
            : {}),
        };
        try {
          await this.selector.select(draw);
        } catch (error) {
          // A catalog that never had enough is not something the players
          // finished: the board says «غير متاح», not «خلّصتوها».
          if (isCatalogueShortage(error)) {
            short.add(position.positionKey);
            return;
          }
          if (!(error instanceof MatchContentExhaustedError)) return;
          // «خلّصتوها» means nothing unseen is left (owner, 2026-12-15). A
          // position below its launch minimum — 20 unseen puzzles where XO
          // needs 24 — is short, not finished, and stays open.
          const unseen = await this.selector.unseenByScope(draw);
          const left = [...unseen.values()].reduce((sum, n) => sum + n, 0);
          if (left === 0) spent.add(position.positionKey);
        }
      }),
    );
    return { spent, short };
  }

  private async replayPlayable(
    match: Match,
    position: ReturnType<Match['unifiedBoard']>[number],
    launcher: NonNullable<ReturnType<ChallengeLauncherRegistry['find']>>,
  ): Promise<boolean> {
    const record = replayRecordOrUndefined(
      match,
      position,
      launcher.launchRequirements,
    );
    if (!record) return false;
    if (!launcher.launchRequirements.contentItemCount || !this.contentPool) {
      return true;
    }
    try {
      await this.contentPool.assertPlayableItems({
        occurrenceIndex: position.occurrenceIndex,
        worldId: position.worldId,
        // What the launch checks: a question drawn but never shown can be
        // stopped later without closing the position.
        contentItemIds: replayShownDeck(record),
        selectedScopeIds: match.selectedScopeIds(position.occurrenceIndex),
        challengeTypeId: position.challengeTypeId,
        usedContentItemIds: match.usedContentItemIds(position.occurrenceIndex),
      });
      return true;
    } catch {
      return false;
    }
  }
}

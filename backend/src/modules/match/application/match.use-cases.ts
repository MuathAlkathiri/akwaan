import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import type { ClientSession } from 'mongoose';
import { MatchCreationFence } from './match-creation.fence';
import { randomInt, randomUUID } from 'crypto';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { WorldPresentationService } from '../../world-content/application/world-presentation.service';
import { ConfiguredWorldOccurrence } from '../domain/configured-world-occurrence';
import { requirementsOnScreens } from '../domain/phones-content';
import {
  Match,
  MatchCoinToss,
  MatchReplaySource,
  MatchTeam,
} from '../domain/match';
import {
  MATCH_WORLD_OCCURRENCE_COUNT,
  MatchSetupMode,
  MatchSlotLaunchability,
  MatchStage,
  MatchStatus,
  isRoomWaiting,
} from '../domain/match.constants';
import {
  MatchDomainError,
  MatchForbiddenError,
  MatchNotFoundError,
  MatchPickForbiddenError,
  MatchReplayScopesFixedError,
  MatchScopesLockedError,
} from '../domain/match.errors';
import { EVERY_TEAM_NEEDS_A_PLAYER } from '../domain/match-challenge-readiness';
import { matchPicker, PickerSessionView } from './match-picker';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import {
  CreateSessionJoinAccess,
  GetSessionJoinAccess,
} from '../../live-game-sessions/application/live-session-join-access.use-cases';
import {
  ChallengeLauncherRegistry,
  MatchChallengeLauncher,
  MatchChallengeReadinessRequirement,
} from './challenge-launcher.registry';
import { MatchChallengeReadinessService } from './match-challenge-readiness.service';
import { MATCH_CLOCK, MatchClock } from './match-clock';
import { MatchContentSelector } from './match-content-selection.service';
import { MatchContentAvailability } from './match-content-availability.service';
import { ContentExposureService } from './content-exposure.service';
import { MatchContentPool } from './match-content-pool.service';
import {
  MatchTransitionNotifier,
  MatchTransitionReason,
} from './match-transition.notifier';
import { MatchWorldCatalog } from './match-world.catalog';
import { TokenLedgerService } from '../../entitlements/application/token-ledger.service';
import { LaunchCampaignService } from '../../entitlements/application/launch-campaign.service';
import { allocateSessionClocksForLaunch } from './session-clock-allocation';
import { releaseSessionTurnForBoardReturn } from './session-turn-release';
import { UnifiedMatchSetupValidator } from './unified-match-setup.validator';
import { replayLaunchContent } from './match-replay-content';
import { MatchSetupContentCheck } from './match-setup-content-check.service';
import {
  assertTeamActionAuthorized,
  assignNextTeamAction,
  buildTeamRotations,
  createTeamActionAssignmentState,
} from '../../live-game-sessions/domain/team-action-assignment';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import { CancelGameplayRuntime } from '../../live-game-sessions/application/gameplay-runtime.lifecycle';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { ScoringService } from '../../scoring/application/scoring.service';
import { SCORING_RULE_IDS } from '../../scoring/domain/scoring-rule';

/** Live-session statuses a Match may be configured in. See `playingTeams`. */
const MATCH_CONFIGURABLE_SESSION_STATUSES: ReadonlySet<string> = new Set([
  'waiting',
  'ready',
  'active',
]);

interface MatchCommand {
  sessionId: string;
  actorId: string;
  commandId: string;
  expectedMatchRevision: number;
}

/**
 * Every Match command in one place, because they all share the same three
 * guards — the caller is the session controller, the command has not already been
 * applied, and the client is acting on the revision it last saw.
 */
@Injectable()
export class MatchUseCases {
  private readonly logger = new Logger(MatchUseCases.name);

  constructor(
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(MATCH_CLOCK) private readonly clock: MatchClock,
    private readonly worlds: MatchWorldCatalog,
    private readonly launchers: ChallengeLauncherRegistry,
    private readonly transitions: MatchTransitionNotifier,
    private readonly contentPool: MatchContentPool,
    private readonly unifiedSetup: UnifiedMatchSetupValidator,
    private readonly contentSelector: MatchContentSelector,
    private readonly exposureLedger: ContentExposureService,
    private readonly readiness: MatchChallengeReadinessService,
    private readonly joinAccess: GetSessionJoinAccess,
    private readonly createJoinAccess: CreateSessionJoinAccess,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly cancelRuntime: CancelGameplayRuntime,
    private readonly scoring: ScoringService,
    private readonly worldPresentation: WorldPresentationService,
    private readonly tokens: TokenLedgerService,
    private readonly campaign: LaunchCampaignService,
    // Always provided by DI; absent only in unit tests that build this by hand.
    @Optional() private readonly creationFence?: MatchCreationFence,
    @Optional() private readonly contentAvailability?: MatchContentAvailability,
    @Optional() private readonly setupContentCheck?: MatchSetupContentCheck,
  ) {}

  /**
   * Creates a fully configured Match in one write.
   *
   * Every decision is made and validated before anything is persisted: the live
   * session and its controller, the two teams, all three World occurrences with
   * their four Scopes each, the mechanic in each of the twelve board positions,
   * and the coin toss that decides who selects first. Only then is a single
   * document inserted, so a configuration that fails to validate leaves no Match
   * behind at all — there is no partial state to clean up and nothing to roll
   * back. The insert itself runs in a short transaction fenced per World, so
   * Admin permanent deletion and Match creation serialise (MatchCreationFence).
   *
   * The coin toss is server-owned. No client may supply the starting team.
   */
  /**
   * Plays a finished Match again from «مبارياتي» with the same board and the
   * same questions in every position (owner, 2026-12-21).
   *
   * A new Match is made, so the finished one keeps its history and stats. Only
   * the account that owned the finished Match can replay it, and only once it
   * is complete. A replay is free: the questions were already paid for and
   * seen, so it claims no free Match and spends no token. A position that was
   * never played, or whose World now runs another mechanic there, draws fresh.
   */
  async replayFinished(input: {
    sessionId: string;
    actorId: string;
    sourceMatchId: string;
  }): Promise<Match> {
    // Someone else's Match reads as missing, so its id reveals nothing.
    const source = await this.matches.findById(input.sourceMatchId);
    const sourceSession = source
      ? await this.sessions.findById(source.liveSessionId)
      : null;
    if (
      !source ||
      !sourceSession ||
      sourceSession.controllerActorId !== input.actorId
    ) {
      throw new MatchNotFoundError('There is no finished match to replay');
    }
    if (
      source.status !== MatchStatus.COMPLETED ||
      source.setupMode !== MatchSetupMode.UNIFIED_PRECONFIGURED
    ) {
      throw new MatchDomainError(
        'MATCH_REPLAY_NOT_FINISHED',
        'Only a finished match can be played again with the same questions',
      );
    }
    return this.createUnified(
      {
        sessionId: input.sessionId,
        actorId: input.actorId,
        occurrences: source.occurrences.map((occurrence) => ({
          occurrenceIndex: occurrence.index,
          worldId: occurrence.worldId,
          selectedScopeIds: [...occurrence.selectedScopeIds],
        })),
      },
      {
        sourceMatchId: source.id,
        positions: source.replayPositions(
          await this.shownBeforeRecording(source),
        ),
      },
    );
  }

  /**
   * A fixed deck whose result does not say what it showed: finished before
   * shown questions were recorded, or stored with an empty list by the bug
   * fixed on 2026-12-22 (a challenge that finished showed something). It is
   * read from the no-repeat history, which keeps each shown item under the
   * Match that showed it. Nothing found → nothing to replay there.
   * A per-turn position has no deck to check, so it stays «غير متاح».
   */
  private async shownBeforeRecording(
    source: Match,
  ): Promise<Map<string, string[]>> {
    const shown = new Map<string, string[]>();
    const unrecorded = source.challengeResults.filter(
      (result) =>
        !result.presentedContentItemIds?.length &&
        result.contentItemIds.length > 0,
    );
    if (!unrecorded.length) return shown;
    const exposed = new Set(
      await this.exposureLedger.shownInMatch(
        source.id,
        unrecorded.flatMap((result) => result.contentItemIds),
      ),
    );
    for (const result of unrecorded) {
      shown.set(
        result.positionKey,
        result.contentItemIds.filter((id) => exposed.has(id)),
      );
    }
    return shown;
  }

  async createUnified(
    input: {
      sessionId: string;
      actorId: string;
      occurrences: ConfiguredWorldOccurrence[];
    },
    replay?: MatchReplaySource,
    /** «أكوان مصغّر»: one World on phones, and free. */
    mini = false,
  ): Promise<Match> {
    const session = await this.requireControlledSession(
      input.sessionId,
      input.actorId,
    );
    const existing = await this.matches.findActiveBySessionId(input.sessionId);
    if (existing) {
      // Never silently discard a configuration by returning someone else's Match.
      throw new MatchDomainError(
        'MATCH_ALREADY_IN_PROGRESS',
        'This live session already has a match in progress',
      );
    }
    const teams = this.playingTeams(session);
    // Validated once up front for clean errors, then again inside the fenced
    // transaction so a concurrent Admin deletion cannot slip in between.
    const size = mini ? 1 : MATCH_WORLD_OCCURRENCE_COUNT;
    let setup = await this.unifiedSetup.validate(input.occurrences, size);
    // Four Scopes this account has seen too much of are refused here, before
    // anything is paid for or written — the same draw the setup screen asks
    // before Continue, so a skipped or stale screen cannot get past it (owner,
    // 2026-12-15). A position the catalogue cannot fill for anyone is let
    // through, and the board shows it as «غير متاح» (owner, 2026-12-16).
    // A replay's questions are already chosen, so how much of a Scope the
    // account has seen says nothing about whether it can be played.
    if (!replay) {
      await this.setupContentCheck?.assertOccurrences(
        session.controllerActorId,
        setup.occurrences,
        this.clock.now(),
        mini ? 'phones' : 'tv',
      );
    }
    let match!: Match;
    const persist = async (transaction?: ClientSession) => {
      if (transaction) {
        setup = await this.unifiedSetup.validate(input.occurrences, size);
      }
      const now = this.clock.now();
      match = Match.createUnified({
        liveSessionId: input.sessionId,
        teams,
        occurrences: setup.occurrences,
        boardPositions: setup.boardPositions,
        coinToss: this.tossCoin(teams, now),
        now,
        size,
        screens: mini ? 'phones' : 'tv',
        ...(replay ? { replay } : {}),
      });
      // Paying for the Match and creating it happen together or not at all.
      // Inside the fence this shares the Match's transaction, so a setup that
      // fails to persist cannot leave an account charged for a Match that does
      // not exist — and a token cannot be taken twice for the same Match, since
      // the spend is keyed on its id.
      const owner = session.controllerActorId;
      // A replay of a finished Match is free (owner, 2026-12-21): it plays
      // questions this account already paid for, so nothing is claimed or spent.
      // A mini game has no account behind it to charge.
      if (replay || mini) {
        await this.matches.create(match, transaction);
        return;
      }
      // A Match is free when the campaign's week still has one left, or when
      // it is the account's first ever. Only otherwise is the balance touched.
      const free = await this.campaign.claimFreeMatch(
        owner,
        match.id,
        now,
        transaction,
      );
      if (!free) {
        const charged = await this.tokens.spendForMatch({
          accountId: owner,
          matchId: match.id,
          transaction,
        });
        if (!charged.charged) {
          throw new MatchDomainError(
            'MATCH_TOKEN_REQUIRED',
            'This account has no token left to start a match',
          );
        }
      }
      await this.matches.create(match, transaction);
    };
    if (this.creationFence) {
      await this.creationFence.run(
        [...new Set(input.occurrences.map((occurrence) => occurrence.worldId))],
        persist,
      );
    } else {
      await persist();
    }
    this.transitions.publish(match, 'created');
    this.logger.log({
      event: 'match_created',
      matchId: match.id,
      sessionId: input.sessionId,
      setupMode: match.setupMode,
      occurrenceWorldIds: setup.occurrences.map(
        (occurrence) => occurrence.worldId,
      ),
      boardPositionCount: setup.boardPositions.length,
      selectingTeamId: match.selectingTeamId,
      ...(replay
        ? {
            replayOfMatchId: replay.sourceMatchId,
            replayedPositionCount: replay.positions.length,
          }
        : {}),
    });
    return match;
  }

  /**
   * Replaces the four Scopes of one World while everybody is still in the
   * waiting room (owner, 2026-12-25: Scopes are chosen in the room).
   *
   * Refused as creation refuses, under the same fence, and only for the World
   * that changes. Nothing is charged, and nothing is given back either: no
   * question is drawn before a launch, so the old four cost nothing.
   *
   * A resent command is answered before its revision is looked at, so a host
   * whose first answer was lost is not told somebody else changed the room.
   */
  async changeOccurrenceScopes(
    command: MatchCommand & {
      occurrenceIndex: number;
      selectedScopeIds: string[];
    },
  ): Promise<Match> {
    const match = await this.load(command);
    if (match.isDuplicate(command.commandId)) return match;
    match.assertRevision(command.expectedMatchRevision);
    if (match.isReplay) throw new MatchReplayScopesFixedError();
    const session = await this.requireControlledSession(
      command.sessionId,
      command.actorId,
    );
    if (!isRoomWaiting(session.serialize().status) || !match.canChangeScopes) {
      throw new MatchScopesLockedError();
    }
    const configuration = match.configurationWith(
      command.occurrenceIndex,
      command.selectedScopeIds,
    );
    const setup = await this.unifiedSetup.validate(configuration, match.size);
    const now = this.clock.now();
    const changed = setup.occurrences.filter(
      (occurrence) => occurrence.occurrenceIndex === command.occurrenceIndex,
    );
    await this.setupContentCheck?.assertOccurrences(
      session.controllerActorId,
      changed,
      now,
      match.screens,
    );
    const revision = match.revision;
    match.replaceOccurrenceScopes({
      commandId: command.commandId,
      now,
      occurrenceIndex: command.occurrenceIndex,
      selectedScopeIds: command.selectedScopeIds,
    });
    const persist = async (transaction?: ClientSession) => {
      if (transaction)
        await this.unifiedSetup.validate(configuration, match.size);
      await this.matches.save(match, revision, transaction);
    };
    if (this.creationFence) {
      await this.creationFence.run(
        changed.map((occurrence) => occurrence.worldId),
        persist,
      );
    } else {
      await persist();
    }
    this.transitions.publish(match, 'scopes-changed');
    this.logger.log({
      event: 'match_scopes_changed',
      matchId: match.id,
      sessionId: command.sessionId,
      occurrenceIndex: command.occurrenceIndex,
    });
    return match;
  }

  /**
   * Chooses a board position and shows the host what it needs before it starts.
   *
   * Nothing is started here. For a phone-required mechanic that is the entire
   * point: the runtime used to be created the moment a tile was clicked, and would
   * then fail because the players were not in the room. Now the position is held,
   * join access is made available, and the mechanic's own readiness contract is
   * reported until it is satisfied.
   *
   * Content is *not* drawn during prepare — see `launchUnifiedChallenge`. A
   * cancelled preflight must not have reserved anything.
   */
  async prepareUnifiedChallenge(
    command: MatchCommand & {
      occurrenceIndex: number;
      slotKey: WorldChallengeSlotKey;
      selectingTeamId?: string;
    },
  ): Promise<Match> {
    const match = await this.load(command);
    match.assertRevision(command.expectedMatchRevision);
    if (match.isDuplicate(command.commandId)) return match;
    const revision = match.revision;
    const prepared = await this.prepareOnBoard(match, command);
    await this.matches.save(match, revision);
    this.transitions.publish(match, 'challenge-prepared');
    this.logPrepared(match, command, prepared);
    return match;
  }

  private logPrepared(
    match: Match,
    command: { sessionId: string; slotKey: WorldChallengeSlotKey },
    prepared: {
      occurrenceIndex: number;
      challengeKey: string;
      requiresPhones: boolean;
      by?: 'phone';
    },
  ): void {
    this.logger.log({
      event: 'match_challenge_prepared',
      matchId: match.id,
      sessionId: command.sessionId,
      occurrenceIndex: prepared.occurrenceIndex,
      slotKey: command.slotKey,
      challengeKey: prepared.challengeKey,
      requiresPhones: prepared.requiresPhones,
      ...(prepared.by ? { by: prepared.by } : {}),
    });
  }

  /**
   * Prepares one position on a Match that is on its board, without saving.
   *
   * Shared by the host's prepare and the picker's phone, so a position chosen
   * from either is prepared exactly the same way. `actorId` is the session
   * controller's: the join code belongs to the host's session either way.
   */
  private async prepareOnBoard(
    match: Match,
    command: {
      sessionId: string;
      actorId: string;
      commandId: string;
      occurrenceIndex: number;
      slotKey: WorldChallengeSlotKey;
      selectingTeamId?: string;
    },
  ): Promise<{
    occurrenceIndex: number;
    challengeKey: string;
    requiresPhones: boolean;
  }> {
    const occurrence = this.requireLaunchOccurrence(
      match,
      command.occurrenceIndex,
    );
    const slot = await this.launchableSlot(match, occurrence, command.slotKey);
    const launcher = this.launchers.require({
      challengeTypeSlug: slot.challengeTypeSlug,
    });
    const requirements = launcher.launchRequirements;
    // A replay position with nothing recorded is «غير متاح»: refused at the
    // tap, before a preflight gathers phones for it (owner, 2026-12-21).
    if (match.isReplay) {
      replayLaunchContent(
        match,
        {
          occurrenceIndex: occurrence.index,
          slotKey: command.slotKey,
          challengeTypeId: slot.challengeTypeId,
        },
        requirements,
      );
    }
    // Only a mechanic that needs phones needs a join code; asking for one otherwise
    // would put a QR on screen for no reason.
    const joinCode = requirements.requiresPhones
      ? await this.ensureJoinCode(command.sessionId, command.actorId)
      : undefined;
    const session = await this.sessions.findById(command.sessionId);
    if (!session) throw new MatchNotFoundError();
    const participants = session
      .serialize()
      .participants.filter(
        (participant) =>
          participant.role === 'team-player' && !participant.removedAt,
      )
      .map((participant) => ({
        participantId: participant.id,
        teamId: participant.teamId,
        connected: participant.connected,
      }));
    let doubleAssignments = createTeamActionAssignmentState(
      match.teamDoubles.flatMap((token) => {
        if (token.status !== 'available') return [];
        if (
          !participants.some(
            (participant) =>
              participant.teamId === token.teamId && participant.connected,
          )
        ) {
          return [];
        }
        return buildTeamRotations({
          teams: [token.teamId],
          participants,
          randomIndex: (exclusiveMax) => randomInt(0, exclusiveMax),
        });
      }),
    );
    for (const rotation of doubleAssignments.rotations) {
      doubleAssignments = assignNextTeamAction(doubleAssignments, {
        teamId: rotation.teamId,
        action: `match.double.${rotation.teamId}`,
        participants,
        now: this.clock.now(),
      }).state;
    }
    match.prepareChallenge({
      commandId: command.commandId,
      now: this.clock.now(),
      occurrenceIndex: occurrence.index,
      slotKey: command.slotKey,
      challengeTypeId: slot.challengeTypeId,
      challengeTypeSlug: slot.challengeTypeSlug,
      requiresPhones: requirements.requiresPhones,
      ...(requirements.readiness ? { readiness: requirements.readiness } : {}),
      ...(joinCode ? { joinCode } : {}),
      ...(command.selectingTeamId
        ? { selectingTeamId: command.selectingTeamId }
        : {}),
      doubleAssignments,
    });
    return {
      occurrenceIndex: occurrence.index,
      challengeKey: launcher.key,
      requiresPhones: requirements.requiresPhones,
    };
  }

  /**
   * The picker chooses the next challenge from their phone.
   *
   * Allowed to exactly one player — `matchPicker` — and nobody else, the host
   * included (the host keeps the big screen's own board). From the result
   * screen it does what «التالي» does (back to the board, selection passes to
   * the other team, the session turn is released) and then prepares the
   * position, all in one compare-and-set save: two phones pressing at once
   * produce one preflight and one stale-revision refusal.
   */
  async pickFromPhone(input: {
    sessionId: string;
    actor: LiveSessionActor;
    commandId: string;
    expectedMatchRevision: number;
    occurrenceIndex: number;
    slotKey: WorldChallengeSlotKey;
  }): Promise<Match> {
    const { match, session } = await this.loadForPicker(input);
    if (match.isDuplicate(input.commandId)) return match;
    if (
      match.stage !== MatchStage.CHALLENGE_RESULT &&
      match.stage !== MatchStage.BOARD
    ) {
      throw new MatchDomainError(
        'MATCH_STAGE_INVALID',
        `The next challenge is picked from the result or the board, not from ${match.stage}`,
      );
    }
    this.assertPicker(match, session.serialize(), input.actor);
    // Everything that can be checked before the Match moves is checked first,
    // so a bad position never leaves the result screen.
    const occurrence = this.requireLaunchOccurrence(
      match,
      input.occurrenceIndex,
    );
    await this.launchableSlot(match, occurrence, input.slotKey);
    match.assertPositionOpen({
      occurrenceIndex: occurrence.index,
      slotKey: input.slotKey,
    });
    const revision = match.revision;
    const now = this.clock.now();
    const continued = match.stage === MatchStage.CHALLENGE_RESULT;
    if (continued) {
      const contentState = this.contentAvailability
        ? await this.contentAvailability.positionContentState(
            match,
            input.sessionId,
            now,
          )
        : undefined;
      match.continueFromChallengeResult({
        commandId: `${input.commandId}:continue`,
        now,
        ...(contentState
          ? {
              unplayablePositionKeys: new Set([
                ...contentState.spent,
                ...contentState.short,
              ]),
            }
          : {}),
      });
    }
    if (match.stage !== MatchStage.BOARD) {
      // Nothing left to play: the continue ended the Match.
      await this.matches.save(match, revision);
      this.transitions.publish(match, this.transitions.continueReason(match));
      if (continued) {
        await this.releaseSessionTurn(input.sessionId, 'challenge-ended');
      }
      return match;
    }
    const prepared = await this.prepareOnBoard(match, {
      sessionId: input.sessionId,
      actorId: session.controllerActorId,
      commandId: input.commandId,
      occurrenceIndex: input.occurrenceIndex,
      slotKey: input.slotKey,
      ...(match.selectingTeamId
        ? { selectingTeamId: match.selectingTeamId }
        : {}),
    });
    await this.matches.save(match, revision);
    this.transitions.publish(match, 'challenge-prepared');
    if (continued) {
      await this.releaseSessionTurn(input.sessionId, 'challenge-ended');
    }
    this.logPrepared(match, input, { ...prepared, by: 'phone' });
    return match;
  }

  /**
   * The picker starts the prepared challenge from their phone — the same
   * launch as the host's button, refused on the same rule: every team needs a
   * player. Two taps at once start it once: launches of one session queue
   * behind each other here, and the Match save is a compare-and-set, so the
   * second finds the revision moved (or the same command already applied).
   */
  async startFromPhone(input: {
    sessionId: string;
    actor: LiveSessionActor;
    commandId: string;
    expectedMatchRevision: number;
  }): Promise<Match> {
    return this.serialised(input.sessionId, async () => {
      const { match, session } = await this.loadForPicker(input);
      if (match.isDuplicate(input.commandId)) return match;
      if (match.stage !== MatchStage.PREFLIGHT || !match.pendingChallenge) {
        throw new MatchDomainError(
          'MATCH_STAGE_INVALID',
          `A prepared challenge is started from its preflight, not from ${match.stage}`,
        );
      }
      this.assertPicker(match, session.serialize(), input.actor);
      const pending = match.pendingChallenge;
      await this.assertChallengeReadiness({
        sessionId: input.sessionId,
        requirement:
          this.launchers.find({ challengeTypeSlug: pending.challengeTypeSlug })
            ?.launchRequirements.readiness ??
          pending.readiness ??
          EVERY_TEAM_NEEDS_A_PLAYER,
      });
      const selectingTeamId = pending.selectingTeamId ?? match.selectingTeamId;
      return this.launchUnifiedChallenge({
        sessionId: input.sessionId,
        // The launch runs as the host's session, as the big screen's does: the
        // mechanics start under the controller. The phone only earned the right
        // to press.
        actorId: session.controllerActorId,
        commandId: input.commandId,
        expectedMatchRevision: input.expectedMatchRevision,
        occurrenceIndex: pending.occurrenceIndex,
        slotKey: pending.slotKey,
        ...(selectingTeamId ? { selectingTeamId } : {}),
      });
    });
  }

  private readonly inFlight = new Map<string, Promise<unknown>>();

  /** Runs one phone launch per session at a time, in this process. */
  private async serialised<T>(
    sessionId: string,
    work: () => Promise<T>,
  ): Promise<T> {
    const previous = this.inFlight.get(sessionId) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(work);
    this.inFlight.set(sessionId, run);
    try {
      return await run;
    } finally {
      if (this.inFlight.get(sessionId) === run) this.inFlight.delete(sessionId);
    }
  }

  /** The participant's session and active Match, at the revision they saw. */
  async loadForPicker(input: {
    sessionId: string;
    actor: LiveSessionActor;
    expectedMatchRevision: number;
  }) {
    if (
      input.actor.kind !== 'participant' ||
      input.actor.sessionId !== input.sessionId ||
      input.actor.role !== 'team-player'
    ) {
      throw new MatchPickForbiddenError();
    }
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new MatchNotFoundError();
    const match = await this.matches.findActiveBySessionId(input.sessionId);
    if (!match) {
      throw new MatchNotFoundError(
        'This live session has no match in progress',
      );
    }
    if (match.status === MatchStatus.CANCELLED) {
      throw new MatchDomainError('MATCH_CANCELLED', 'This match was cancelled');
    }
    match.assertRevision(input.expectedMatchRevision);
    return { match, session };
  }

  assertPicker(
    match: Match,
    session: PickerSessionView,
    actor: LiveSessionActor,
  ): void {
    const participant =
      actor.kind === 'participant'
        ? session.participants.find(
            (candidate) =>
              candidate.id === actor.participantId &&
              !candidate.removedAt &&
              candidate.credentialVersion === actor.credentialVersion,
          )
        : undefined;
    const { picker } = matchPicker(match, session);
    if (!participant || picker?.participantId !== participant.id) {
      throw new MatchPickForbiddenError();
    }
  }

  /** Participant-only command for the private preflight Double control. */
  async setTeamDouble(input: {
    sessionId: string;
    actor: LiveSessionActor;
    commandId: string;
    expectedMatchRevision: number;
    assignmentSequence: number;
    armed: boolean;
  }): Promise<Match> {
    if (
      input.actor.kind !== 'participant' ||
      input.actor.sessionId !== input.sessionId ||
      input.actor.role !== 'team-player'
    ) {
      throw new MatchForbiddenError();
    }
    const actor = input.actor;
    const session = await this.sessions.findById(input.sessionId);
    const participant = session
      ?.serialize()
      .participants.find(
        (candidate) =>
          candidate.id === actor.participantId &&
          !candidate.removedAt &&
          candidate.credentialVersion === actor.credentialVersion,
      );
    if (!participant?.teamId) throw new MatchForbiddenError();
    const match = await this.matches.findActiveBySessionId(input.sessionId);
    if (!match) throw new MatchNotFoundError();
    match.assertRevision(input.expectedMatchRevision);
    if (match.isDuplicate(input.commandId)) return match;
    const assignments = match.pendingChallenge?.doubleAssignments;
    if (!assignments) throw new MatchForbiddenError();
    // Strict holder-only: the stand-in grace is not wired here yet, because
    // this path has no eligible-participant list to hand it. A team whose
    // double-holder leaves keeps the default — it does not block the
    // challenge — so the gap costs a choice, never the match.
    assertTeamActionAuthorized(assignments, {
      action: `match.double.${participant.teamId}`,
      teamId: participant.teamId,
      participantId: participant.id,
      sequence: input.assignmentSequence,
      participants: [],
      now: this.clock.now(),
    });
    const revision = match.revision;
    match.setTeamDouble({
      commandId: input.commandId,
      now: this.clock.now(),
      teamId: participant.teamId,
      armed: input.armed,
    });
    await this.matches.save(match, revision);
    this.transitions.publish(match, 'double-updated');
    return match;
  }

  armBoardDouble(command: MatchCommand & { teamId: string }): Promise<Match> {
    return this.mutate(command, 'double-updated', (match) =>
      match.armSelectingTeamDouble({
        commandId: command.commandId,
        teamId: command.teamId,
      }),
    );
  }

  adjustManualScore(
    command: MatchCommand & { teamId: string; delta: 1 | -1 },
  ): Promise<Match> {
    return this.mutate(command, 'score-corrected', (match, now) => {
      const [event] = this.scoring.score(
        SCORING_RULE_IDS.MANUAL_CORRECTION,
        { teamId: command.teamId, delta: command.delta },
        {
          matchId: match.id,
          challengeSessionId: `manual:${command.commandId}`,
          occurredAt: now,
          eventIdSeed: command.commandId,
        },
      );
      match.applyManualScoreCorrection({
        commandId: command.commandId,
        event,
      });
    });
  }

  switchBoardTurn(command: MatchCommand): Promise<Match> {
    return this.mutate(command, 'turn-switched', (match) =>
      match.switchSelectingTeam({ commandId: command.commandId }),
    );
  }

  /**
   * The authoritative readiness check.
   *
   * Runs immediately before a runtime is created, so a launch cannot succeed on a
   * readiness that was true a minute ago. The requirement itself always comes from
   * the mechanic's launcher.
   */
  private async assertChallengeReadiness(input: {
    sessionId: string;
    requirement?: MatchChallengeReadinessRequirement;
  }): Promise<void> {
    if (!input.requirement) return;
    const session = await this.sessions.findById(input.sessionId);
    if (!session) throw new MatchNotFoundError();
    const readiness = this.readiness.evaluate({
      session: session.serialize(),
      requirement: input.requirement,
    });
    if (readiness.allTeamsReady) return;
    throw new MatchDomainError(
      'MATCH_CHALLENGE_NOT_READY',
      readiness.blockingReasons
        .map((blocker) =>
          blocker.teamName
            ? `${blocker.teamName}: ${blocker.connectedCount} connected, ${blocker.required} required`
            : blocker.code,
        )
        .join('; ') || 'The players this challenge needs are not connected',
    );
  }

  /**
   * Leaves the challenge result and returns the Match to its board — or ends it.
   *
   * The only transition out of `challenge_result`. It awards nothing: every point
   * was imported when the result was recorded, so a double press, a replayed
   * command, or a reconnect that resends it cannot move a score. A press from
   * any other stage is refused rather than silently ignored.
   */
  async continueFromChallengeResult(command: MatchCommand): Promise<Match> {
    const match = await this.mutate(
      command,
      (match) => this.transitions.continueReason(match),
      async (match, now) => {
        // Finished on the server with its last result: the press only moves
        // the room to the end screen, so there is nothing to look up.
        if (match.status === MatchStatus.COMPLETED) {
          match.continueFromChallengeResult({
            commandId: command.commandId,
            now,
          });
          return;
        }
        // «خلّصتوها ✓» positions cannot be played without a repeat, and «غير
        // متاح» ones have too few questions for anyone, so a board left with
        // only those ends the Match instead of waiting on them.
        const contentState = this.contentAvailability
          ? await this.contentAvailability.positionContentState(
              match,
              command.sessionId,
              now,
            )
          : undefined;
        match.continueFromChallengeResult({
          commandId: command.commandId,
          now,
          ...(contentState
            ? {
                unplayablePositionKeys: new Set([
                  ...contentState.spent,
                  ...contentState.short,
                ]),
              }
            : {}),
        });
      },
      // The Match may already be COMPLETED (finished with its last result)
      // while the room still shows that result.
      { allowFinishedOnResult: true },
    );
    await this.releaseSessionTurn(command.sessionId, 'challenge-ended');
    return match;
  }

  /**
   * Neutralizes the session now that the board is selectable again.
   *
   * Best effort on purpose: a player who has finished a challenge must reach the
   * board even if this fails, so a refusal is logged rather than raised. The log
   * carries the code, because the only way this should ever fail is a genuine
   * lifecycle defect worth seeing.
   */
  private async releaseSessionTurn(
    sessionId: string,
    reason: string,
  ): Promise<void> {
    try {
      await releaseSessionTurnForBoardReturn({
        sessions: this.sessions,
        sessionId,
        reason,
        now: this.clock.now(),
      });
    } catch (error) {
      this.logger.error({
        event: 'session_turn_release_failed',
        sessionId,
        reason,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Hands this challenge a clean clock, and never fails a launch over it.
   *
   * Logged rather than raised for the same reason the release is: the player
   * experience of a launch that worked beats a strict seam, and since expiry no
   * longer refuses a turn, stale clocks cost a wrong number in the snapshot
   * rather than a stranded Match.
   */
  private async allocateSessionClocks(sessionId: string): Promise<void> {
    try {
      await allocateSessionClocksForLaunch({
        sessions: this.sessions,
        sessionId,
        now: this.clock.now(),
      });
    } catch (error) {
      this.logger.error({
        event: 'session_clock_allocation_failed',
        sessionId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /** Abandons a prepared position. Consumes nothing and changes no turn. */
  cancelUnifiedPreflight(command: MatchCommand): Promise<Match> {
    return this.mutate(command, 'preflight-cancelled', (match, now) =>
      match.cancelPreflight({ commandId: command.commandId, now }),
    );
  }

  /**
   * Reuses the session's current join access, creating one only if there is none.
   *
   * A phone that already scanned stays paired for the whole Match, so a second
   * phone-required challenge must not rotate the code out from under it.
   */
  private async ensureJoinCode(
    sessionId: string,
    actorId: string,
  ): Promise<string> {
    const current = await this.joinAccess.execute(sessionId, actorId);
    if (current?.enabled) return current.joinCode;
    const created = await this.createJoinAccess.execute({
      sessionId,
      actorId,
      // Players pick their own team on the phone, which is the existing contract
      // for a two-team session.
      assignmentPolicy: 'explicit',
    });
    return created.joinCode;
  }

  /**
   * Starts the mechanic in one board position, with the server choosing the
   * content.
   *
   * The caller names a *position* — `occurrenceIndex + slotKey` — and nothing else.
   * No ContentItem id is accepted: which items get played is a server decision,
   * drawn from that occurrence's own four Scopes, and the ids never reach a
   * client. A unified Match accepts any available position of any of its three
   * occurrences, in any order.
   */
  launchUnifiedChallenge(
    command: MatchCommand & {
      occurrenceIndex: number;
      slotKey: WorldChallengeSlotKey;
      selectingTeamId?: string;
    },
  ): Promise<Match> {
    return this.performLaunch(command, async (context) => {
      const launcher = this.launchers.require({
        challengeTypeSlug: context.slot.challengeTypeSlug,
      });
      // A phone-required mechanic is launched from its preflight, and the phones
      // are counted again here: the client's readiness view is informational, and
      // players can leave the room between seeing it and pressing the button.
      if (launcher.launchRequirements.requiresPhones) {
        const pending = context.match.requirePendingChallenge({
          occurrenceIndex: context.occurrence.index,
          slotKey: command.slotKey,
        });
        await this.assertChallengeReadiness({
          sessionId: command.sessionId,
          requirement:
            launcher.launchRequirements.readiness ?? pending.readiness,
        });
      }
      // A replay plays only what this position played the first time, and
      // never reaches the selector (owner, 2026-12-21). Those questions were
      // already seen, so the account's history is neither consulted nor spent.
      if (context.match.isReplay) {
        return this.replayedContent(context, command.slotKey, launcher);
      }
      // Whose history applies. The Match's owner is the account that controls the
      // live session — never a phone participant, so who is holding a phone this
      // evening cannot change what the account has already been shown.
      const session = await this.sessions.findById(command.sessionId);
      const exposureScope = session
        ? {
            ownerAccountId: session.controllerActorId,
            // The mechanic's slug: the same key the launcher registry and the
            // presentation observer dispatch on, so both ends of the ledger
            // agree without either resolving an ObjectId.
            challengeTypeKey: context.slot.challengeTypeSlug,
            matchId: context.match.id,
          }
        : undefined;
      const now = this.clock.now();

      // Deterministic in the Match and the position, so a retry that gets this
      // far draws exactly the set the first attempt drew.
      const selected = await this.contentSelector.select({
        matchId: context.match.id,
        occurrenceIndex: context.occurrence.index,
        worldId: context.occurrence.worldId,
        selectedScopeIds: context.match.selectedScopeIds(
          context.occurrence.index,
        ),
        slotKey: command.slotKey,
        challengeTypeId: context.slot.challengeTypeId,
        requirements: requirementsOnScreens(
          launcher.launchRequirements,
          context.match.screens,
        ),
        usedContentItemIds: context.match.usedContentItemIds(
          context.occurrence.index,
        ),
        playedChallenges: context.match.playedContentByChallenge(
          context.occurrence.index,
        ),
        matchContentItemIds: context.match.playedContentItemIds(),
        ...(exposureScope ? { exposureScope, now } : {}),
      });

      // Claim the draw before anything is started. A concurrent Match of the same
      // account that reached the same items first wins them, and this launch fails
      // rather than showing one account the same question twice.
      if (exposureScope) {
        const { lost } = await this.exposureLedger.reserve(
          exposureScope,
          selected,
          now,
        );
        if (lost.length) {
          throw new MatchDomainError(
            'MATCH_CONTENT_RESERVED_ELSEWHERE',
            `${lost.length} of the drawn items were claimed by another Match of this account; retry the launch`,
          );
        }
      }
      return selected;
    });
  }

  /**
   * The recorded questions of a replayed position. Still checked against this
   * occurrence's pool: an item since archived, moved or deleted makes the
   * position «غير متاح» in the replay — it is never refilled.
   */
  private async replayedContent(
    context: {
      match: Match;
      occurrence: { index: number; worldId: string };
      slot: { challengeTypeId: string; challengeTypeSlug: string };
    },
    slotKey: WorldChallengeSlotKey,
    launcher: MatchChallengeLauncher,
  ): Promise<string[]> {
    const recorded = replayLaunchContent(
      context.match,
      {
        occurrenceIndex: context.occurrence.index,
        slotKey,
        challengeTypeId: context.slot.challengeTypeId,
      },
      launcher.launchRequirements,
    );
    if (!recorded.length) return recorded;
    try {
      await this.contentPool.assertPlayableItems({
        occurrenceIndex: context.occurrence.index,
        worldId: context.occurrence.worldId,
        contentItemIds: recorded,
        selectedScopeIds: context.match.selectedScopeIds(
          context.occurrence.index,
        ),
        challengeTypeId: context.slot.challengeTypeId,
        usedContentItemIds: context.match.usedContentItemIds(
          context.occurrence.index,
        ),
      });
    } catch (error) {
      if (!(error instanceof MatchDomainError)) throw error;
      this.logger.warn({
        event: 'match_replay_content_unplayable',
        matchId: context.match.id,
        occurrenceIndex: context.occurrence.index,
        slotKey,
        reason: (error.getResponse() as { code?: string }).code,
      });
      throw new MatchDomainError(
        'MATCH_REPLAY_POSITION_UNAVAILABLE',
        'A question from the original match can no longer be played here',
      );
    }
    return recorded;
  }

  /**
   * Starts the mechanic in one board position from explicitly named content.
   *
   * The content is still validated against this occurrence's own pool before
   * anything is launched. The server-owned counterpart is
   * {@link MatchUseCases.launchUnifiedChallenge}, which draws the content itself.
   */
  async launchChallenge(
    command: MatchCommand & {
      slotKey: WorldChallengeSlotKey;
      occurrenceIndex: number;
      contentItemIds: string[];
      startingTeamId?: string;
      selectingTeamId?: string;
    },
  ): Promise<Match> {
    return this.performLaunch(command, async ({ occurrence, slot, match }) => {
      // Explicit selection is still validated against the pool of this
      // occurrence — a repeated World never reaches its twin's Scopes.
      await this.contentPool.assertPlayableItems({
        occurrenceIndex: occurrence.index,
        worldId: occurrence.worldId,
        contentItemIds: command.contentItemIds,
        selectedScopeIds: match.selectedScopeIds(occurrence.index),
        challengeTypeId: slot.challengeTypeId,
        usedContentItemIds: match.usedContentItemIds(occurrence.index),
      });
      return command.contentItemIds;
    });
  }

  /**
   * The one launch sequence, shared by server-owned and client-supplied content.
   *
   * Order matters and is deliberate: everything is validated, then the content is
   * resolved, then the runtime is created, and only then is the binding written.
   * A failure anywhere before the save leaves the Match on its board with the
   * position still available — a failed launch can never strand a Match in the
   * challenge stage, and never half-consumes a position.
   */
  private async performLaunch(
    command: MatchCommand & {
      slotKey: WorldChallengeSlotKey;
      occurrenceIndex: number;
      startingTeamId?: string;
      selectingTeamId?: string;
    },
    resolveContent: (context: {
      match: Match;
      occurrence: { index: number; worldId: string };
      slot: { challengeTypeId: string; challengeTypeSlug: string };
    }) => Promise<string[]>,
  ): Promise<Match> {
    const match = await this.load(command);
    match.assertRevision(command.expectedMatchRevision);
    if (match.isDuplicate(command.commandId)) return match;
    // A launch comes from the board, or from the preflight that has just gathered
    // the phones the mechanic needs.
    if (
      match.stage !== MatchStage.BOARD &&
      match.stage !== MatchStage.PREFLIGHT
    ) {
      throw new MatchDomainError(
        'MATCH_STAGE_INVALID',
        `Challenges are launched from the board, not from ${match.stage}`,
      );
    }
    const occurrence = this.requireLaunchOccurrence(
      match,
      command.occurrenceIndex,
    );
    if (!match.hasCompleteScopeSelection(occurrence.index)) {
      throw new MatchDomainError(
        'SCOPE_SELECTION_INCOMPLETE',
        "Choose this World occurrence's four Scopes before starting a challenge",
      );
    }
    const slot = await this.launchableSlot(match, occurrence, command.slotKey);
    // The aggregate re-checks every one of these before it mutates; asserting the
    // position is free and available here only avoids starting a runtime that the
    // aggregate would then refuse to bind.
    match.assertPositionLaunchable({
      occurrenceIndex: occurrence.index,
      slotKey: command.slotKey,
      ...(command.selectingTeamId
        ? { selectingTeamId: command.selectingTeamId }
        : {}),
    });
    const launcher: MatchChallengeLauncher = this.launchers.require({
      challengeTypeSlug: slot.challengeTypeSlug,
    });
    await this.recoverUnboundRuntime(match, command);
    const contentItemIds = await resolveContent({ match, occurrence, slot });
    const pickingTeamId = command.selectingTeamId ?? match.pickingTeamId();
    const context = {
      sessionId: command.sessionId,
      actorId: command.actorId,
      matchId: match.id,
      occurrenceIndex: occurrence.index,
      worldId: occurrence.worldId,
      slotKey: command.slotKey,
      challengeTypeId: slot.challengeTypeId,
      challengeTypeSlug: slot.challengeTypeSlug,
      contentItemIds,
      ...(match.isReplay ? { replay: true } : {}),
      // Who opens this challenge. The team that selected the position is the
      // team that starts it, which is the Match's own semantics and what a
      // mechanic anchored to the selecting team — اكشفني rotates its opening
      // initiative A → B → A from exactly this team — needs in order to be
      // right rather than right half the time. An explicit `startingTeamId`
      // still wins. A launch from the big screen names no team, so the Match
      // itself says who picked.
      ...((command.startingTeamId ?? pickingTeamId)
        ? { startingTeamId: command.startingTeamId ?? pickingTeamId }
        : {}),
      ...(pickingTeamId ? { pickingTeamId } : {}),
    };
    await launcher.validateLaunch(context);
    // The World's decorative backdrop for this challenge (roadmap §30.22 Track
    // A). Read once here rather than on every snapshot, and after the launch is
    // known to be valid so a refused launch costs nothing. It can never fail a
    // launch: a World with no artwork yields null and an advisory finding.
    const backdrop = await this.worldPresentation.questionBackdropFor(
      occurrence.worldId,
    );
    // Fresh clocks for this challenge, before any mechanic takes a turn on
    // them. القنبلة reallocates its own 30 seconds inside `launch`, which lands
    // after this and still wins.
    await this.allocateSessionClocks(command.sessionId);
    // Whoever was picking for the selecting team, read before the launch moves
    // the Match off its board: a stand-in's pick moves that team's rotation on.
    const pickingSession = await this.sessions.findById(command.sessionId);
    const { picker } = pickingSession
      ? matchPicker(match, pickingSession.serialize())
      : {};
    const { runtimeId } = await launcher.launch({
      ...context,
      ...(picker ? { pickerParticipantId: picker.participantId } : {}),
      playedBefore: match.challengeResults.filter(
        (result) => result.challengeTypeSlug === slot.challengeTypeSlug,
      ).length,
    });
    const revision = match.revision;
    match.launchChallenge({
      commandId: command.commandId,
      now: this.clock.now(),
      occurrenceIndex: occurrence.index,
      slotKey: command.slotKey,
      challengeKey: launcher.key,
      runtimeId,
      contentItemIds,
      launchability: MatchSlotLaunchability.LAUNCHABLE,
      ...(command.selectingTeamId
        ? { selectingTeamId: command.selectingTeamId }
        : {}),
      ...(backdrop.asset?.url
        ? { questionBackdropUrl: backdrop.asset.url }
        : {}),
      ...(picker ? { pickedBy: picker } : {}),
    });
    try {
      await this.matches.save(match, revision);
    } catch (error) {
      await this.compensateUnboundRuntime(command, runtimeId);
      // The draw claimed content before the runtime started. If the binding never
      // saved, nothing was ever shown, so the claim must go back — otherwise the
      // compensating relaunch is blocked by its own predecessor's reservation
      // until the TTL expires.
      await this.exposureLedger.releaseUnseen(match.id).catch(() => undefined);
      throw error;
    }
    this.transitions.publish(match, 'challenge-launched');
    this.logger.log({
      event: 'match_challenge_launched',
      matchId: match.id,
      sessionId: command.sessionId,
      occurrenceIndex: occurrence.index,
      slotKey: command.slotKey,
      challengeKey: launcher.key,
      runtimeId,
      // The ids are logged, never published: a client must not learn what is
      // coming, but an operator has to be able to trace what was played.
      contentItemCount: contentItemIds.length,
      // Named so an operator can see which World still needs artwork.
      ...(backdrop.defects.length
        ? { questionBackdrop: backdrop.defects.map((defect) => defect.code) }
        : {}),
    });
    return match;
  }

  /**
   * A non-terminal runtime with no Match binding is provably orphaned while the
   * Match is on board/preflight. It can occur if the process died after runtime
   * creation or if the subsequent optimistic Match save failed. Cancelling it is
   * safe and auditable; a bound active runtime is never touched here.
   */
  private async recoverUnboundRuntime(
    match: Match,
    command: MatchCommand,
  ): Promise<void> {
    if (match.currentChallenge) return;
    const runtime = await this.runtimes.findBySessionId(command.sessionId);
    if (!runtime || runtime.isTerminal) return;
    this.logger.error({
      event: 'match_orphan_runtime_recovery',
      matchId: match.id,
      sessionId: command.sessionId,
      runtimeId: runtime.id,
      runtimeStatus: runtime.status,
      matchStage: match.stage,
      recoveryAction: 'cancel-runtime',
      reason: 'non_terminal_runtime_without_current_challenge',
    });
    await this.cancelRuntime.execute({
      sessionId: command.sessionId,
      actor: { kind: 'user', actorId: command.actorId },
      commandId: `recover-orphan:${runtime.id}`,
      expectedSessionRevision: (
        await this.requireControlledSession(command.sessionId, command.actorId)
      ).revision,
      expectedRuntimeRevision: runtime.revision,
    });
  }

  private async compensateUnboundRuntime(
    command: MatchCommand,
    runtimeId: string,
  ): Promise<void> {
    const runtime = await this.runtimes.findById(runtimeId);
    if (!runtime || runtime.isTerminal) return;
    const session = await this.requireControlledSession(
      command.sessionId,
      command.actorId,
    );
    await this.cancelRuntime.execute({
      sessionId: command.sessionId,
      actor: { kind: 'user', actorId: command.actorId },
      commandId: `compensate-launch:${runtimeId}`,
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
    });
  }

  async cancel(command: MatchCommand): Promise<Match> {
    const match = await this.mutate(command, 'cancelled', (match, now) =>
      match.cancel({ commandId: command.commandId, now }),
    );
    // A challenge cut off here never reaches reconciliation, so what it drew
    // but never showed goes back to the account now. Shown items stay spent.
    // The cancel is already durable: a failed release waits for its expiry.
    await this.exposureLedger.releaseUnseen(match.id).catch(() => undefined);
    return match;
  }

  async get(input: { sessionId: string; actorId: string }): Promise<Match> {
    await this.requireControlledSession(input.sessionId, input.actorId);
    const match = await this.matches.findLatestBySessionId(input.sessionId);
    if (!match) throw new MatchNotFoundError();
    return match;
  }

  /**
   * The occurrence a launch targets: any of the three, named explicitly. No
   * sequence is consulted — a unified Match does not have a current occurrence.
   */
  private requireLaunchOccurrence(match: Match, occurrenceIndex: number) {
    const occurrence = match.occurrences.find(
      (candidate) => candidate.index === occurrenceIndex,
    );
    if (!occurrence) {
      throw new MatchDomainError(
        'MATCH_OCCURRENCE_NOT_FOUND',
        `This match has no World occurrence ${occurrenceIndex}`,
      );
    }
    return occurrence;
  }

  /**
   * The mechanic in one board position, and a refusal if it cannot be played.
   *
   * The board the Match persisted at creation is authoritative, so a World edited
   * mid-match cannot change what is already on the table.
   */
  private async launchableSlot(
    match: Match,
    occurrence: { index: number; worldId: string },
    slotKey: WorldChallengeSlotKey,
  ): Promise<{ challengeTypeId: string; challengeTypeSlug: string }> {
    const configured = match
      .unifiedBoard()
      .find(
        (position) =>
          position.occurrenceIndex === occurrence.index &&
          position.slotKey === slotKey,
      );
    const launchability = this.worlds.launchabilityFor(configured);
    if (!configured) {
      throw new MatchDomainError(
        'BOARD_SLOT_NOT_SCHEDULED',
        `The ${slotKey} position is not part of World occurrence ${occurrence.index}`,
      );
    }
    if (launchability !== MatchSlotLaunchability.LAUNCHABLE) {
      throw new MatchDomainError(
        'CHALLENGE_NOT_LAUNCHABLE',
        `The mechanic in the ${slotKey} position is ${launchability}`,
      );
    }
    return configured;
  }

  /**
   * The two teams a Match is played by, taken from the live session itself.
   *
   * A Match is configured before its room starts: the host sets it up, then
   * waits in the lobby while players join. Configuring a Match is not playing
   * it, so `waiting` and `ready` are accepted alongside `active`. Nothing can be
   * played from a session that is not active anyway — every challenge launch
   * creates a gameplay runtime, and runtime creation, start and round creation
   * each refuse a session that is not `active`.
   *
   * A paused session is refused because its game is already under way, and a
   * finished, cancelled or expired one because its room is over.
   */
  private playingTeams(session: {
    serialize(): {
      status: string;
      teams: Array<{ id: string; name: string; active: boolean }>;
    };
  }): MatchTeam[] {
    const state = session.serialize();
    if (!MATCH_CONFIGURABLE_SESSION_STATUSES.has(state.status)) {
      throw new MatchDomainError(
        'SESSION_NOT_ACTIVE',
        state.status === 'paused'
          ? 'A match cannot be set up while the live session is paused'
          : `A match cannot be set up for a live session that is ${state.status}`,
      );
    }
    return state.teams
      .filter((team) => team.active)
      .map((team) => ({ id: team.id, name: team.name }));
  }

  /**
   * The canonical server coin toss: one fair 50/50, resolved and stored server
   * side. No client supplies or influences the outcome, in either setup mode.
   */
  private tossCoin(teams: readonly MatchTeam[], now: Date): MatchCoinToss {
    const roll = randomInt(0, teams.length);
    return { winnerTeamId: teams[roll].id, roll, resolvedAt: now };
  }

  /**
   * A replayed command and a stale revision both return or throw before the
   * save, so neither can announce a transition that did not happen.
   */
  private async mutate(
    command: MatchCommand,
    reason: MatchTransitionReason | ((match: Match) => MatchTransitionReason),
    apply: (match: Match, now: Date) => void | Promise<void>,
    options: { allowFinishedOnResult?: boolean } = {},
  ): Promise<Match> {
    const match = await this.load(command, options);
    match.assertRevision(command.expectedMatchRevision);
    if (match.isDuplicate(command.commandId)) return match;
    const revision = match.revision;
    await apply(match, this.clock.now());
    await this.matches.save(match, revision);
    this.transitions.publish(
      match,
      typeof reason === 'function' ? reason(match) : reason,
    );
    return match;
  }

  private async load(
    command: MatchCommand,
    options: { allowFinishedOnResult?: boolean } = {},
  ): Promise<Match> {
    await this.requireControlledSession(command.sessionId, command.actorId);
    const match =
      (await this.matches.findActiveBySessionId(command.sessionId)) ??
      (options.allowFinishedOnResult
        ? await this.finishedOnResult(command.sessionId)
        : null);
    if (!match) {
      throw new MatchNotFoundError(
        'This live session has no match in progress',
      );
    }
    if (match.status === MatchStatus.CANCELLED) {
      throw new MatchDomainError('MATCH_CANCELLED', 'This match was cancelled');
    }
    return match;
  }

  /**
   * The session's latest Match when the server has already finished it — the
   * one case in which a COMPLETED Match still takes a command: «إنهاء
   * المباراة» from its last result. Also found on the end screen, so a press
   * resent after a lost response is a replay rather than "no match"; a new
   * press there is refused by the stage check.
   */
  private async finishedOnResult(sessionId: string): Promise<Match | null> {
    const latest = await this.matches.findLatestBySessionId(sessionId);
    return latest?.status === MatchStatus.COMPLETED &&
      (latest.stage === MatchStage.CHALLENGE_RESULT ||
        latest.stage === MatchStage.MATCH_COMPLETE)
      ? latest
      : null;
  }

  /**
   * Only the session controller drives a Match. Participants read the Match
   * through their session snapshot and never issue a Match command.
   */
  private async requireControlledSession(sessionId: string, actorId: string) {
    const session = await this.sessions.findById(sessionId);
    if (!session || session.controllerActorId !== actorId) {
      throw new MatchForbiddenError();
    }
    return session;
  }
}

/** Deterministic command ids for server-initiated Match commands. */
export function reconciliationCommandId(runtimeId: string): string {
  return `reconcile:${runtimeId}`;
}

export function newMatchCommandId(): string {
  return randomUUID();
}

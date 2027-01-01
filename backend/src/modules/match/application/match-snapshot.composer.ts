import { Inject, Injectable, OnModuleInit, Optional } from '@nestjs/common';
import {
  GameplayObserverRegistry,
  SessionSnapshotEnricher,
} from '../../live-game-sessions/application/gameplay-observer.registry';
import { LiveGameSessionSnapshot } from '../../live-game-sessions/application/live-game-session.snapshot';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import {
  LiveSessionChallengeResult,
  LiveSessionConfiguredOccurrence,
  LiveSessionMatchProjection,
  LiveSessionMatchScope,
  LiveSessionMatchTeamScore,
  LiveSessionUnifiedBoardPosition,
  LiveSessionUnifiedMatchProjection,
  LiveSessionUnifiedPreflight,
} from '../../live-game-sessions/application/live-session-match.projection';
import {
  isTerminalRuntimeStatus,
  type GameplayRuntimeStatus,
} from '../../live-game-sessions/domain/gameplay-runtime';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import {
  LIVE_SESSION_JOIN_ACCESS_REPOSITORY,
  LiveSessionJoinAccessRepository,
} from '../../live-game-sessions/domain/live-session-join-access.repository';
import { Match } from '../domain/match';
import {
  MATCH_STAGE_PRESENTATION,
  matchBoardPositionCount,
  MatchSlotLaunchability,
  MatchSlotStatus,
  MatchStage,
  MatchStatus,
  isRoomWaiting,
} from '../domain/match.constants';
import { unifiedMatchBoardPolicy } from '../domain/unified-match-board.policy';
import {
  MatchTitles,
  MatchTitlesRoster,
  readMatchTitles,
} from '../domain/match-titles';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import { EVERY_TEAM_NEEDS_A_PLAYER } from '../domain/match-challenge-readiness';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { MatchChallengeReadinessService } from './match-challenge-readiness.service';
import { MatchReconciliationService } from './match-reconciliation.service';
import {
  MatchContentPool,
  MatchSelectableScope,
} from './match-content-pool.service';
import { SharedContentReads } from '../../world-content/application/shared-content-reads';
import {
  MatchContentAvailability,
  PositionContentState,
} from './match-content-availability.service';
import { MatchWorldCatalog } from './match-world.catalog';
import { matchPicker } from './match-picker';

/**
 * Adds `snapshot.match` to the authoritative live-session snapshot.
 *
 * There is deliberately no second client protocol: the Match is one more
 * projection on the snapshot the clients already read, and `gameplay` keeps
 * describing the mechanic in progress. Nothing a client must not know is
 * included — no unresolved random World, no mechanic-private payload, and no
 * ScoreEvent internals beyond the totals a scoreboard needs.
 */
export { EVERY_TEAM_NEEDS_A_PLAYER };

@Injectable()
export class MatchSnapshotComposer
  implements SessionSnapshotEnricher, OnModuleInit
{
  readonly name = 'match-projection';

  /** Scope names, read once for every screen that shows them. */
  private readonly scopesOf = new SharedContentReads<MatchSelectableScope[]>();

  constructor(
    private readonly observers: GameplayObserverRegistry,
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepository,
    private readonly worlds: MatchWorldCatalog,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly reconciliation: MatchReconciliationService,
    private readonly contentPool: MatchContentPool,
    private readonly launchers: ChallengeLauncherRegistry,
    private readonly readinessService: MatchChallengeReadinessService,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_JOIN_ACCESS_REPOSITORY)
    private readonly joinAccess: LiveSessionJoinAccessRepository,
    // Always provided by DI; absent only in unit tests that build this by hand.
    @Optional() private readonly availability?: MatchContentAvailability,
  ) {}

  onModuleInit(): void {
    this.observers.registerSnapshotEnricher(this);
  }

  async enrich(
    snapshot: LiveGameSessionSnapshot,
    actor: LiveSessionActor,
  ): Promise<void> {
    const match = await this.matches.findLatestBySessionId(snapshot.sessionId);
    // A session without a Match keeps exactly the snapshot it had before.
    if (!match) return;
    snapshot.match = await this.project(
      (await this.reconcileIfPending(snapshot, match)) ?? match,
      actor,
      // A team renamed in the waiting room after the Match was set up is
      // renamed on the session, not on the Match's own copy: the session is
      // the live name every screen should show.
      new Map((snapshot.teams ?? []).map((team) => [team.id, team.name])),
      snapshot.sessionId,
      {
        participants: snapshot.participants ?? [],
        teams: snapshot.teams ?? [],
      },
      isRoomWaiting(snapshot.status),
    );
  }

  /**
   * Whether a snapshot could be showing a Match that has fallen behind its
   * runtime — and if so, catch it up before projecting.
   *
   * This is the read-your-writes half of convergence, and the only half that
   * lives here. Durability is Batch 4's: the post-commit observer converges
   * normally and `MatchConvergenceSweeper` recovers anything it missed, across
   * restarts. What a snapshot adds is immediacy — a host whose reconciliation
   * deferred must not be shown a finished challenge until the next sweep.
   *
   * It stays cheap by answering the question from state this snapshot already
   * holds. `snapshot.gameplay` was projected from the runtime the live-session
   * composer had already loaded, so the guard costs no reads of its own.
   *
   * Returns the reconciled Match when it ran and changed something, so the
   * projection below describes the state the caller is about to be told about
   * rather than the one from before.
   */
  private async reconcileIfPending(
    snapshot: LiveGameSessionSnapshot,
    match: Match,
  ): Promise<Match | undefined> {
    if (!this.mayNeedReconciliation(snapshot, match)) return undefined;
    await this.reconciliation.ensureReconciled(
      snapshot.sessionId,
      (await this.runtimes.findBySessionId(snapshot.sessionId))?.serialize(),
    );
    return (
      (await this.matches.findLatestBySessionId(snapshot.sessionId)) ??
      undefined
    );
  }

  /**
   * The condition under which reconciliation could still have work to do.
   *
   * Deliberately conservative in both directions. It says "no" only when the
   * loaded state proves the answer — no bound challenge, or a bound challenge
   * whose own runtime is still running — and says "yes" to everything it cannot
   * account for, including a runtime that is missing from the snapshot or is not
   * the one this Match bound. Those are invariant questions rather than fast
   * paths, and the reconciliation service is what reports them.
   */
  private mayNeedReconciliation(
    snapshot: LiveGameSessionSnapshot,
    match: Match,
  ): boolean {
    const current = match.currentChallenge;
    // Nothing is bound, so there is no obligation left to discharge. Orphan
    // recovery is the launch path's job and stays there.
    if (!current) return false;
    const gameplay = snapshot.gameplay;
    if (!gameplay || gameplay.runtimeId !== current.runtimeId) return true;
    // The shared lifecycle definition, not a second list: a mechanic added
    // later inherits this answer instead of needing a case here.
    return isTerminalRuntimeStatus(gameplay.status as GameplayRuntimeStatus);
  }

  private async project(
    match: Match,
    actor: LiveSessionActor,
    liveTeamNames: ReadonlyMap<string, string> = new Map(),
    sessionId?: string,
    roster?: MatchTitlesRoster,
    roomWaiting = false,
  ): Promise<LiveSessionMatchProjection> {
    const presentation = MATCH_STAGE_PRESENTATION[match.stage];
    const isController = actor.kind === 'user';
    const unified = await this.unified(match, actor, sessionId);

    return {
      id: match.id,
      revision: match.revision,
      setupMode: match.setupMode,
      status: match.status,
      stage: {
        key: match.stage,
        enteredAt: match.serialize().stageEnteredAt.toISOString(),
        minimumDisplayDurationMs: presentation.minimumDisplayDurationMs,
        audioCue: presentation.audioCue,
        animationCue: presentation.animationCue,
      },
      coinToss: match.coinToss
        ? {
            status: 'resolved',
            winnerTeamId: match.coinToss.winnerTeamId,
            firstChooserTeamId: match.coinToss.winnerTeamId,
          }
        : { status: 'pending' },
      unified,
      ...(match.currentChallenge
        ? {
            currentChallenge: {
              occurrenceIndex: match.currentChallenge.occurrenceIndex,
              slotKey: match.currentChallenge.slotKey,
              challengeKey: match.currentChallenge.challengeKey,
              runtimeId: match.currentChallenge.runtimeId,
              startedAt: match.currentChallenge.startedAt.toISOString(),
              doubledTeamIds: [...match.currentChallenge.doubledTeamIds],
              ...(match.currentChallenge.questionBackdropUrl
                ? {
                    questionBackdropUrl:
                      match.currentChallenge.questionBackdropUrl,
                  }
                : {}),
            },
          }
        : {}),
      doubles: match.teamDoubles.map((token) => ({
        teamId: token.teamId,
        // The controller needs its own authoritative board control state. Phone
        // participants retain the private preflight behaviour.
        status:
          isController || token.status !== 'armed' ? token.status : 'available',
      })),
      scoring: {
        matchTotals: match.teams.map((team) => this.score(match, team.id)),
        // World subtotals ride on each occurrence of `unified`; the projection
        // has no single "current" occurrence to answer for.
        worldSubtotals: [],
      },
      standings: match.teams.map((team) => ({
        ...this.score(match, team.id),
        name: liveTeamNames.get(team.id) || team.name,
      })),
      ...(match.pendingResult
        ? { challengeResult: this.challengeResult(match.pendingResult) }
        : {}),
      challengeHistory: match.challengeResults.map((result) =>
        this.challengeResult(result),
      ),
      ...(match.stage === MatchStage.MATCH_COMPLETE ||
      match.status === MatchStatus.COMPLETED
        ? { result: this.result(match) }
        : {}),
      titles: this.titles(match, roster),
      availableActions: isController
        ? [
            ...this.controllerActions(match),
            ...(roomWaiting && match.canChangeScopes
              ? ['match:change-scopes']
              : []),
          ]
        : this.pickerActions(match, actor, unified),
    };
  }

  /**
   * Public Scope summaries only: a name is what a player needs to recognise the
   * pool, and nothing about its content reaches a participant or a screen.
   */
  private async describeScopes(
    worldId: string,
    scopeIds: string[],
  ): Promise<Array<{ scopeId: string; name: string }>> {
    if (!scopeIds.length) return [];
    try {
      const selectable = await this.scopesOf.get(worldId, () =>
        this.contentPool.listSelectableScopes(worldId),
      );
      const byId = new Map(
        selectable.map((scope) => [scope.scopeId, scope.name]),
      );
      return scopeIds.map((scopeId) => ({
        scopeId,
        name: byId.get(scopeId) ?? '',
      }));
    } catch {
      // A World edited mid-match must not break an in-flight snapshot.
      return scopeIds.map((scopeId) => ({ scopeId, name: '' }));
    }
  }

  /**
   * The preconfigured Match: its three occurrences and all twelve board
   * positions, every one of them independently playable.
   *
   * The mechanic identity comes from the board the Match persisted at creation,
   * not from World Content as it stands now, so this projection is stable for the
   * life of the Match. Nothing authoring-only or ContentItem-private is exposed —
   * a position names its mechanic and its Scope pool, never its content.
   */
  private async unified(
    match: Match,
    actor: LiveSessionActor,
    sessionId?: string,
  ): Promise<LiveSessionUnifiedMatchProjection> {
    const positions = match.unifiedBoard();
    // «خلّصتوها ✓» and «غير متاح»: only asked while the board is the screen,
    // which is the only place they are shown, so a challenge in progress never
    // pays for it.
    // The result screen too: the picker's phone chooses the next challenge
    // from there, and must see the same played and unavailable positions.
    const contentState =
      this.availability &&
      sessionId &&
      (match.stage === MatchStage.BOARD ||
        match.stage === MatchStage.CHALLENGE_RESULT)
        ? await this.availability.positionContentState(match, sessionId)
        : undefined;
    const preflight = await this.unifiedPreflight(match, actor);
    const occurrences: LiveSessionConfiguredOccurrence[] = [];
    // A repeated World is described once; its two occurrences still keep their own
    // pools, so only the name lookup is shared.
    const namesByWorld = new Map<string, LiveSessionMatchScope[]>();
    for (const occurrence of match.occurrences) {
      const known = namesByWorld.get(occurrence.worldId);
      const described =
        known ??
        (await this.describeScopes(
          occurrence.worldId,
          // Every Scope of the World, so a repeated World resolves names once.
          match.occurrences
            .filter((candidate) => candidate.worldId === occurrence.worldId)
            .flatMap((candidate) => candidate.selectedScopeIds),
        ));
      namesByWorld.set(occurrence.worldId, described);
      const byId = new Map(described.map((scope) => [scope.scopeId, scope]));
      const selectedScopes = occurrence.selectedScopeIds.map(
        (scopeId) => byId.get(scopeId) ?? { scopeId, name: '' },
      );
      occurrences.push({
        occurrenceIndex: occurrence.index,
        worldId: occurrence.worldId,
        ...(this.worldNameFor(match, occurrence.index)
          ? { worldName: this.worldNameFor(match, occurrence.index) }
          : {}),
        selectedScopeIds: [...occurrence.selectedScopeIds],
        selectedScopes,
        ...(occurrence.completedAt
          ? { completedAt: occurrence.completedAt.toISOString() }
          : {}),
        subtotals: match.worldSubtotals(occurrence.index),
      });
    }

    return {
      occurrences,
      board: {
        positions: positions.map((position) =>
          this.unifiedPosition(match, position, contentState),
        ),
        totalPositionCount: matchBoardPositionCount(match.size),
        completedPositionCount:
          unifiedMatchBoardPolicy.completedCount(positions),
      },
      ...(match.selectingTeamId
        ? { selectingTeamId: match.selectingTeamId }
        : {}),
      ...(preflight ? { preflight } : {}),
      ...(await this.picking(match)),
    };
  }

  /** Who picks the next challenge from their phone (see `matchPicker`). */
  private async picking(
    match: Match,
  ): Promise<
    Pick<LiveSessionUnifiedMatchProjection, 'pickingTeamId' | 'picker'>
  > {
    if (!match.pickingTeamId()) return {};
    const session = await this.sessions.findById(match.liveSessionId);
    if (!session) return {};
    const { pickingTeamId, picker } = matchPicker(match, session.serialize());
    return {
      ...(pickingTeamId ? { pickingTeamId } : {}),
      picker: picker ?? null,
    };
  }

  /**
   * What the picker's phone may do: choose a position on the result screen or
   * the board, and start the prepared one once every team has its players.
   * Every other phone gets nothing — the server refuses them the same way.
   */
  private pickerActions(
    match: Match,
    actor: LiveSessionActor,
    unified: LiveSessionUnifiedMatchProjection,
  ): string[] {
    if (
      actor.kind !== 'participant' ||
      match.status !== MatchStatus.ACTIVE ||
      !unified.picker ||
      unified.picker.participantId !== actor.participantId
    ) {
      return [];
    }
    if (
      match.stage === MatchStage.CHALLENGE_RESULT ||
      match.stage === MatchStage.BOARD
    ) {
      return ['match:pick-challenge'];
    }
    if (
      match.stage === MatchStage.PREFLIGHT &&
      unified.preflight?.readyToLaunch
    ) {
      return ['match:start-challenge'];
    }
    return [];
  }

  /**
   * The prepared position and whether its phones are in the room.
   *
   * Everything here is derived from persisted Match state plus the live session, so
   * a refresh restores the same preflight. The readiness requirement comes from the
   * mechanic's launcher, and the counting is done by one shared service — the same
   * one the launch re-runs, so the button and the server cannot disagree.
   */
  private async unifiedPreflight(
    match: Match,
    actor: LiveSessionActor,
  ): Promise<LiveSessionUnifiedPreflight | undefined> {
    const pending = match.pendingChallenge;
    if (!pending) return undefined;
    const position = match
      .unifiedBoard()
      .find((candidate) => candidate.positionKey === pending.positionKey);
    const occurrence = match.occurrences.find(
      (candidate) => candidate.index === pending.occurrenceIndex,
    );
    const requirement =
      this.launchers.find({ challengeTypeSlug: pending.challengeTypeSlug })
        ?.launchRequirements.readiness ??
      pending.readiness ??
      EVERY_TEAM_NEEDS_A_PLAYER;
    const session = await this.sessions.findById(match.liveSessionId);
    const readiness =
      requirement && session
        ? this.readinessService.evaluate({
            session: session.serialize(),
            requirement,
          })
        : undefined;
    const join = pending.joinCode
      ? await this.joinFor(match.liveSessionId, pending.joinCode)
      : undefined;
    const ownAssignment =
      actor.kind === 'participant'
        ? pending.doubleAssignments?.assignments.find(
            (assignment) => assignment.participantId === actor.participantId,
          )
        : undefined;
    const ownToken = ownAssignment
      ? match.teamDoubles.find((token) => token.teamId === ownAssignment.teamId)
      : undefined;

    return {
      positionKey: pending.positionKey,
      occurrenceIndex: pending.occurrenceIndex,
      slotKey: pending.slotKey,
      worldId: occurrence?.worldId ?? position?.worldId ?? '',
      ...(position?.worldName ? { worldName: position.worldName } : {}),
      challengeTypeId: pending.challengeTypeId,
      challengeKey: pending.challengeTypeSlug,
      challengeName: position?.displayName ?? pending.challengeTypeSlug,
      ...(position?.description ? { description: position.description } : {}),
      requiresPhones: pending.requiresPhones,
      selectedScopes: occurrence
        ? await this.describeScopes(
            occurrence.worldId,
            occurrence.selectedScopeIds,
          )
        : [],
      ...(join ? { join } : {}),
      ...(requirement
        ? {
            requirement: {
              minParticipantsPerTeam: requirement.minParticipantsPerTeam,
              ...(requirement.maxParticipantsPerTeam !== undefined
                ? {
                    maxParticipantsPerTeam: requirement.maxParticipantsPerTeam,
                  }
                : {}),
              requiresBothTeams: requirement.requiresBothTeams,
            },
          }
        : {}),
      teams: readiness?.teams ?? [],
      allTeamsReady: readiness ? readiness.allTeamsReady : true,
      // Every challenge needs somebody on each side, phones or not: a mechanic
      // that wants no phones was launchable the moment it was prepared, so a
      // Match begun with one side empty ran a challenge that side could never
      // answer. Readiness is only absent if the session could not be read at
      // all, and that is a different failure than an empty team.
      readyToLaunch: readiness
        ? readiness.allTeamsReady
        : !pending.requiresPhones,
      blockingReasons: readiness?.blockingReasons ?? [],
      ...(pending.selectingTeamId
        ? { selectingTeamId: pending.selectingTeamId }
        : {}),
      preparedAt: pending.preparedAt.toISOString(),
      ...(ownAssignment && ownToken && ownToken.status !== 'consumed'
        ? {
            doubleControl: {
              teamId: ownAssignment.teamId,
              status: ownToken.status as 'available' | 'armed',
              assignmentSequence: ownAssignment.sequence,
            },
          }
        : {}),
    };
  }

  /**
   * The join code the host is showing, and where it points.
   *
   * The code comes from the prepared challenge, so it is stable; the expiry is read
   * from the session's own join access. No controller token or private credential is
   * ever included.
   */
  private async joinFor(
    sessionId: string,
    joinCode: string,
  ): Promise<LiveSessionUnifiedPreflight['join']> {
    let expiresAt: string | undefined;
    try {
      const access = await this.joinAccess.findCurrentBySessionId(sessionId);
      const state = access?.serialize();
      if (state?.publicCode === joinCode && state.enabled) {
        expiresAt = state.expiresAt.toISOString();
      }
    } catch {
      // A missing or unreadable access must not break an in-flight snapshot; the
      // code itself is still what the phone needs.
    }
    return {
      joinCode,
      // A path, not an absolute URL: the client that renders the QR is the only
      // thing that knows its own public origin, and inventing a server-side base
      // URL would add configuration for no gain.
      joinPath: `/join/live-session/${encodeURIComponent(joinCode)}`,
      ...(expiresAt ? { expiresAt } : {}),
    };
  }

  private unifiedPosition(
    match: Match,
    position: ReturnType<Match['unifiedBoard']>[number],
    contentState?: PositionContentState,
  ): LiveSessionUnifiedBoardPosition {
    const occurrence = match.occurrences.find(
      (candidate) => candidate.index === position.occurrenceIndex,
    );
    const eventIds = new Set(
      occurrence?.slots[position.slotKey]?.scoreEventIds ?? [],
    );
    const launcher = this.launchers.find({
      challengeTypeSlug: position.challengeTypeSlug,
    });
    const launchability = this.worlds.launchabilityFor(position);
    // Projected, never stored: the Match keeps the position open, and a later
    // board shows it playable again once the catalogue can fill it.
    const contentShort = contentState?.short.has(position.positionKey) ?? false;
    return {
      positionKey: position.positionKey,
      occurrenceIndex: position.occurrenceIndex,
      worldId: position.worldId,
      ...(position.worldName ? { worldName: position.worldName } : {}),
      slotKey: position.slotKey,
      challengeTypeId: position.challengeTypeId,
      challengeKey: position.challengeTypeSlug,
      challengeName: position.displayName,
      ...(position.description ? { description: position.description } : {}),
      // The mechanic's own launcher declares this; nothing infers it from a slug.
      requiresPhones: launcher?.launchRequirements.requiresPhones ?? false,
      launchability,
      status: contentShort ? MatchSlotStatus.UNAVAILABLE : position.status,
      ...(contentShort ||
      position.status === MatchSlotStatus.UNAVAILABLE ||
      launchability !== MatchSlotLaunchability.LAUNCHABLE
        ? {
            unavailableReason: contentShort
              ? ('content_short' as const)
              : position.status === MatchSlotStatus.UNAVAILABLE
                ? ('invalid_configuration' as const)
                : ('launcher_not_implemented' as const),
          }
        : {}),
      ...(contentState?.spent.has(position.positionKey)
        ? { contentSpent: true }
        : {}),
      ...(position.runtimeId ? { runtimeId: position.runtimeId } : {}),
      ...(position.completedAt
        ? { completedAt: position.completedAt.toISOString() }
        : {}),
      ...(position.pausedAt
        ? { pausedAt: position.pausedAt.toISOString() }
        : {}),
      ...(eventIds.size
        ? { scoreSummary: this.slotScores(match, eventIds) }
        : {}),
    };
  }

  /** The World name this Match captured for an occurrence, if it captured one. */
  private worldNameFor(
    match: Match,
    occurrenceIndex: number,
  ): string | undefined {
    return match
      .unifiedBoard()
      .find((position) => position.occurrenceIndex === occurrenceIndex)
      ?.worldName;
  }

  /** The recorded result, verbatim. Nothing is recomputed on the way out. */
  private challengeResult(
    result: import('../domain/match').MatchChallengeResult,
  ): LiveSessionChallengeResult {
    return {
      id: result.id,
      positionKey: result.positionKey,
      occurrenceIndex: result.occurrenceIndex,
      slotKey: result.slotKey,
      worldId: result.worldId,
      ...(result.worldName ? { worldName: result.worldName } : {}),
      challengeTypeId: result.challengeTypeId,
      challengeKey: result.challengeKey,
      ...(result.challengeName ? { challengeName: result.challengeName } : {}),
      selectedScopeIds: [...result.selectedScopeIds],
      winnerTeamId: result.winnerTeamId,
      matchPoints: result.matchPoints.map((entry) => ({ ...entry })),
      tie: result.tie,
      double: {
        consumedTeamIds: [...result.double.consumedTeamIds],
        appliedTeamId: result.double.appliedTeamId,
      },
      details: result.details,
      startedAt: result.startedAt.toISOString(),
      completedAt: result.completedAt.toISOString(),
    };
  }

  private score(match: Match, teamId: string): LiveSessionMatchTeamScore {
    const score = match.teamScore(teamId);
    return {
      teamId: score.teamId,
      signedTotal: score.signedTotal,
      displayTotal: score.displayTotal,
    };
  }

  /**
   * The end-of-Match titles, computed from the stored results on every read.
   * Only once the Match is complete; an old Match without player data, or a
   * roster that cannot be read, has none — never an error.
   */
  private titles(match: Match, roster?: MatchTitlesRoster): MatchTitles | null {
    if (
      !roster ||
      (match.stage !== MatchStage.MATCH_COMPLETE &&
        match.status !== MatchStatus.COMPLETED)
    ) {
      return null;
    }
    return readMatchTitles({
      results: match.challengeResults,
      roster,
      matchWinnerTeamId: match.result().winnerTeamId,
      playerMoves: match.playerMoves,
    });
  }

  private result(match: Match): LiveSessionMatchProjection['result'] {
    const result = match.result();
    return {
      teams: result.teams,
      winnerTeamId: result.winnerTeamId,
      tie: result.tie,
      worlds: result.worlds.map((world) => ({
        occurrenceIndex: world.occurrenceIndex,
        worldId: world.worldId,
        subtotals: world.subtotals,
        ...(world.completedAt
          ? { completedAt: world.completedAt.toISOString() }
          : {}),
      })),
    };
  }

  /** Per-slot totals only; individual ScoreEvents stay server-side. */
  private slotScores(
    match: Match,
    eventIds: Set<string>,
  ): LiveSessionMatchTeamScore[] {
    const events = match
      .serialize()
      .scoreEvents.filter((event) => eventIds.has(event.id));
    return match.teams.map((team) => {
      const signedTotal = events
        .filter((event) => event.teamId === team.id)
        .reduce((total, event) => total + event.delta, 0);
      return {
        teamId: team.id,
        signedTotal,
        displayTotal: Math.max(0, signedTotal),
      };
    });
  }

  /** What the controller may do next, derived from the stage. */
  private controllerActions(match: Match): string[] {
    // Finished on the server with its last result, still showing it: the host
    // may only take the room to the end screen.
    if (
      match.status === MatchStatus.COMPLETED &&
      match.stage === MatchStage.CHALLENGE_RESULT
    ) {
      return ['match:continue-from-result'];
    }
    if (match.status !== MatchStatus.ACTIVE) return [];
    switch (match.stage) {
      case MatchStage.BOARD:
        if (match.pausedChallenge) {
          return [
            'match:resume-challenge',
            'match:arm-double',
            'match:adjust-score',
            'match:cancel',
          ];
        }
        return [
          'match:launch-challenge',
          'match:arm-double',
          'match:adjust-score',
          'match:switch-turn',
          'match:move-player',
          'match:cancel',
        ];
      case MatchStage.CHALLENGE:
        return ['match:pause-challenge', 'match:cancel'];
      case MatchStage.CHALLENGE_RESULT:
        // One action is the way off this stage; moving a player stays on it.
        return [
          'match:continue-from-result',
          'match:move-player',
          'match:cancel',
        ];
      default:
        return [];
    }
  }
}

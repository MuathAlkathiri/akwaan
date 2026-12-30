import { GameplayObserverRegistry } from '../../live-game-sessions/application/gameplay-observer.registry';
import { LiveGameSessionSnapshot } from '../../live-game-sessions/application/live-game-session.snapshot';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { SCORING_RULE_IDS } from '../../scoring/domain/scoring-rule';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { ConfiguredWorldOccurrence } from '../domain/configured-world-occurrence';
import { Match } from '../domain/match';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchSlotStatus,
  MatchStage,
  MatchStatus,
} from '../domain/match.constants';
import { MatchBoardPositionConfiguration } from '../domain/unified-match-board.policy';
import { LiveGameSessionRepository } from '../../live-game-sessions/domain/live-game-session.repository';
import { LiveSessionJoinAccessRepository } from '../../live-game-sessions/domain/live-session-join-access.repository';
import { MatchRepository } from '../persistence/match.repository';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import { MatchChallengeReadinessService } from './match-challenge-readiness.service';
import {
  MatchContentAvailability,
  PositionContentState,
} from './match-content-availability.service';
import { MatchContentPool } from './match-content-pool.service';
import { MatchReconciliationService } from './match-reconciliation.service';
import { MatchSnapshotComposer } from './match-snapshot.composer';
import { MatchWorldCatalog } from './match-world.catalog';

const RYO = 'read-your-opponent';

describe('MatchSnapshotComposer', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const scoring = new ScoringService(new ScoringRuleRegistry());

  const snapshot = (): LiveGameSessionSnapshot =>
    ({ sessionId: 'live-session-1' }) as LiveGameSessionSnapshot;

  /** The canonical RYO mechanic has a launcher; every other slot does not. */
  const catalog = () =>
    ({
      launchabilityFor: (slot: { challengeTypeSlug?: string }) =>
        slot?.challengeTypeSlug === RYO
          ? MatchSlotLaunchability.LAUNCHABLE
          : MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED,
    }) as unknown as MatchWorldCatalog;

  const composerFor = (
    match: Match | null,
    contentState?: PositionContentState,
  ) => {
    const repository: MatchRepository = {
      create: () => Promise.resolve(),
      findById: () => Promise.resolve(match),
      findActiveBySessionId: () => Promise.resolve(match),
      findLatestBySessionId: () => Promise.resolve(match),
      findAwaitingConvergence: () => Promise.resolve([]),
      findListPageBySessionIds: () =>
        Promise.resolve({ active: [], completed: [], completedTotal: 0 }),
      save: () => Promise.resolve(),
    };
    const runtimes = {
      create: () => Promise.resolve(),
      findById: () => Promise.resolve(null),
      // No runtime in flight, so read-side convergence has nothing to reconcile.
      findBySessionId: () => Promise.resolve(null),
      findStateById: () => Promise.resolve(null),
      findStatusesByIds: () => Promise.resolve(new Map()),
      save: () => Promise.resolve(),
      findSessionIdsWithLiveRuntimes: () => Promise.resolve([]),
    };
    // Scope names only; content eligibility is proven in its own tests.
    const contentPool = {
      listSelectableScopes: () =>
        Promise.resolve([
          { scopeId: 's1', name: 'كأس العالم', readyContentItemCount: 40 },
          {
            scopeId: 's2',
            name: 'الدوري الإنجليزي',
            readyContentItemCount: 30,
          },
          { scopeId: 's3', name: 'الدوري السعودي', readyContentItemCount: 22 },
          { scopeId: 's4', name: 'أبطال أوروبا', readyContentItemCount: 18 },
        ]),
    } as unknown as MatchContentPool;
    const reconciliation = {
      ensureReconciled: () =>
        Promise.resolve({ outcome: 'no_current_challenge' as const }),
    };
    return new MatchSnapshotComposer(
      new GameplayObserverRegistry(),
      repository,
      catalog(),
      runtimes,
      reconciliation as unknown as MatchReconciliationService,
      contentPool,
      launchers(),
      new MatchChallengeReadinessService(),
      // Two connected players per team, which satisfies every readiness range the
      // registered mechanics declare.
      {
        findById: () =>
          Promise.resolve({
            serialize: () => ({
              teams: [
                { id: 'team-alpha', name: 'ألفا', active: true },
                { id: 'team-beta', name: 'بيتا', active: true },
              ],
              participants: [
                phone('p1', 'team-alpha'),
                phone('p2', 'team-alpha'),
                phone('p3', 'team-beta'),
                phone('p4', 'team-beta'),
              ],
            }),
          }),
      } as unknown as LiveGameSessionRepository,
      {
        findCurrentBySessionId: () => Promise.resolve(null),
      } as unknown as LiveSessionJoinAccessRepository,
      contentState
        ? ({
            positionContentState: () => Promise.resolve(contentState),
          } as unknown as MatchContentAvailability)
        : undefined,
    );
  };

  const phone = (id: string, teamId: string) => ({
    id,
    displayName: id,
    role: 'team-player',
    teamId,
    connected: true,
  });

  /**
   * Only the canonical RYO mechanic has a launcher, and it declares that it needs
   * phones — which is where the projection's `requiresPhones` comes from.
   */
  const launchers = () => {
    const registry = new ChallengeLauncherRegistry();
    registry.register({
      key: RYO,
      launchRequirements: { contentItemCount: 3, requiresPhones: true },
      supports: (input) => input.challengeTypeSlug === RYO,
      validateLaunch: () => Promise.resolve(),
      launch: () => Promise.resolve({ runtimeId: 'runtime-1' }),
      detectTerminal: () => false,
      buildCompletionSummary: () => ({ challengeKey: RYO, details: {} }),
    });
    return registry;
  };

  /** The example configuration: World 1, World 2, World 1 again. */
  const occurrences = (): ConfiguredWorldOccurrence[] => [
    {
      occurrenceIndex: 0,
      worldId: 'world-1',
      selectedScopeIds: ['s1', 's2', 's3', 's4'],
    },
    {
      occurrenceIndex: 1,
      worldId: 'world-2',
      selectedScopeIds: ['s1', 's2', 's3', 's4'],
    },
    {
      occurrenceIndex: 2,
      worldId: 'world-1',
      selectedScopeIds: ['s5', 's6', 's7', 's8'],
    },
  ];

  const boardPositions = (
    configured: ConfiguredWorldOccurrence[] = occurrences(),
  ): MatchBoardPositionConfiguration[] =>
    configured.flatMap((occurrence) =>
      MATCH_SLOT_ORDER.map((slotKey) => ({
        occurrenceIndex: occurrence.occurrenceIndex,
        worldId: occurrence.worldId,
        slotKey,
        challengeTypeId: `type-${slotKey}`,
        challengeTypeSlug:
          slotKey === WorldChallengeSlotKey.SLOT_2 ? RYO : `other-${slotKey}`,
        displayName: 'اقرأ خصمك',
      })),
    );

  /** A fully configured Match, created the only way a Match is created now. */
  const unifiedMatch = (
    options: {
      winnerTeamId?: string;
      configured?: ConfiguredWorldOccurrence[];
      positions?: MatchBoardPositionConfiguration[];
    } = {},
  ): Match => {
    const configured = options.configured ?? occurrences();
    return Match.createUnified({
      liveSessionId: 'live-session-1',
      teams: [
        { id: 'team-alpha', name: 'ألفا' },
        { id: 'team-beta', name: 'بيتا' },
      ],
      occurrences: configured,
      boardPositions: options.positions ?? boardPositions(configured),
      coinToss: {
        winnerTeamId: options.winnerTeamId ?? 'team-alpha',
        roll: 0,
        resolvedAt: now,
      },
      now,
    });
  };

  const controller: LiveSessionActor = { kind: 'user', actorId: 'host-1' };
  const player: LiveSessionActor = {
    kind: 'participant',
    actorId: 'participant-1',
    sessionId: 'live-session-1',
    participantId: 'participant-1',
    role: 'team-player',
    credentialVersion: 1,
  };

  it('leaves a session without a Match exactly as it was', async () => {
    const value = snapshot();
    await composerFor(null).enrich(value, controller);

    expect(value.match).toBeUndefined();
  });

  it('projects the stage with the presentation the clients must not invent', async () => {
    const value = snapshot();
    await composerFor(unifiedMatch()).enrich(value, controller);

    expect(value.match?.stage).toEqual({
      key: MatchStage.BOARD,
      enteredAt: now.toISOString(),
      minimumDisplayDurationMs: 0,
      audioCue: 'board-enter',
      animationCue: 'board-reveal',
    });
    // Every Match is unified; the projection always carries the preconfigured contract.
    expect(value.match?.unified.board.totalPositionCount).toBe(12);
  });

  it('reports an unimplemented board position instead of hiding it', async () => {
    const value = snapshot();
    await composerFor(unifiedMatch()).enrich(value, controller);

    const positions = value.match!.unified!.board.positions;
    expect(
      positions.find((position) => position.positionKey === '0#slot_1'),
    ).toMatchObject({
      launchability: MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED,
      status: MatchSlotStatus.AVAILABLE,
      unavailableReason: 'launcher_not_implemented',
    });
    expect(
      positions.find((position) => position.positionKey === '0#slot_2'),
    ).toMatchObject({
      launchability: MatchSlotLaunchability.LAUNCHABLE,
      status: MatchSlotStatus.AVAILABLE,
      challengeName: 'اقرأ خصمك',
    });
  });

  it('shows a position the catalogue cannot fill as unavailable, without storing it', async () => {
    const match = unifiedMatch();
    const value = snapshot();
    await composerFor(match, {
      spent: new Set(['1#slot_2']),
      short: new Set(['0#slot_2']),
    }).enrich(value, controller);

    const positions = value.match!.unified!.board.positions;
    const at = (key: string) =>
      positions.find((position) => position.positionKey === key)!;
    expect(at('0#slot_2')).toMatchObject({
      status: MatchSlotStatus.UNAVAILABLE,
      unavailableReason: 'content_short',
    });
    expect(at('0#slot_2')).not.toHaveProperty('contentSpent');
    // «خلّصتوها» stays its own state, and an untouched position stays open.
    expect(at('1#slot_2')).toMatchObject({
      status: MatchSlotStatus.AVAILABLE,
      contentSpent: true,
    });
    expect(at('1#slot_2')).not.toHaveProperty('unavailableReason');
    expect(at('2#slot_2').status).toBe(MatchSlotStatus.AVAILABLE);
    // A projection only: the Match itself still holds the position open.
    expect(
      match.unifiedBoard().find((p) => p.positionKey === '0#slot_2')?.status,
    ).toBe(MatchSlotStatus.AVAILABLE);
  });

  it('gives Match commands to the controller and none to a participant', async () => {
    const match = unifiedMatch();
    const hostView = snapshot();
    const playerView = snapshot();
    await composerFor(match).enrich(hostView, controller);
    await composerFor(match).enrich(playerView, player);

    // The board is idle, so the controller gets its launch action plus the
    // idle-only board recovery controls (Double, score correction, turn switch).
    expect(hostView.match?.availableActions).toEqual([
      'match:launch-challenge',
      'match:arm-double',
      'match:adjust-score',
      'match:switch-turn',
      'match:move-player',
      'match:cancel',
    ]);
    expect(playerView.match?.availableActions).toEqual([]);
  });

  it.each([
    ['waiting', true],
    ['ready', true],
    ['active', false],
  ])(
    'offers the Scopes to the controller of a %s room only while they can change: %s',
    async (status, offered) => {
      const hostView = { ...snapshot(), status } as LiveGameSessionSnapshot;
      const playerView = { ...snapshot(), status } as LiveGameSessionSnapshot;
      await composerFor(unifiedMatch()).enrich(hostView, controller);
      await composerFor(unifiedMatch()).enrich(playerView, player);

      expect(
        hostView.match!.availableActions.includes('match:change-scopes'),
      ).toBe(offered);
      expect(playerView.match!.availableActions).not.toContain(
        'match:change-scopes',
      );
    },
  );

  it('does not offer the Scopes of a replay', async () => {
    const replay = Match.restore(
      {
        ...unifiedMatch().serialize(),
        replay: { sourceMatchId: 'finished', positions: [] },
      },
      [],
    );
    const value = {
      ...snapshot(),
      status: 'waiting',
    } as LiveGameSessionSnapshot;
    await composerFor(replay).enrich(value, controller);
    expect(value.match!.availableActions).not.toContain('match:change-scopes');
  });

  describe('the picker of the next challenge (batch 2)', () => {
    const phoneOf = (participantId: string): LiveSessionActor => ({
      kind: 'participant',
      actorId: `actor-${participantId}`,
      sessionId: 'live-session-1',
      participantId,
      role: 'team-player',
      credentialVersion: 1,
    });

    const onResult = () => {
      const match = unifiedMatch();
      match.launchChallenge({
        commandId: 'launch',
        now,
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeKey: RYO,
        runtimeId: 'runtime-1',
        contentItemIds: ['a', 'b', 'c'],
        launchability: MatchSlotLaunchability.LAUNCHABLE,
      });
      match.completeChallenge({
        commandId: 'complete',
        now,
        runtimeId: 'runtime-1',
        events: [],
      });
      return match;
    };

    it('names the picker to every phone and gives only that phone the board', async () => {
      const match = unifiedMatch();
      const views = await Promise.all(
        ['p1', 'p2', 'p3'].map(async (id) => {
          const value = snapshot();
          await composerFor(match).enrich(value, phoneOf(id));
          return value.match!;
        }),
      );
      for (const view of views) {
        expect(view.unified.pickingTeamId).toBe('team-alpha');
        // No captain: the team's first player in join order.
        expect(view.unified.picker).toEqual({
          participantId: 'p1',
          teamId: 'team-alpha',
          isCaptain: false,
        });
      }
      expect(views.map((view) => view.availableActions)).toEqual([
        ['match:pick-challenge'],
        [],
        [],
      ]);
    });

    it('on the result screen, hands it to the next team and shows what is played or unavailable', async () => {
      const value = snapshot();
      await composerFor(onResult(), {
        spent: new Set(['1#slot_2']),
        short: new Set(['2#slot_2']),
      }).enrich(value, phoneOf('p3'));
      const view = value.match!;
      expect(view.stage.key).toBe(MatchStage.CHALLENGE_RESULT);
      expect(view.unified.picker).toEqual({
        participantId: 'p3',
        teamId: 'team-beta',
        isCaptain: false,
      });
      expect(view.availableActions).toEqual(['match:pick-challenge']);
      const at = (key: string) =>
        view.unified.board.positions.find(
          (position) => position.positionKey === key,
        )!;
      expect(at('0#slot_2').status).toBe(MatchSlotStatus.COMPLETED);
      expect(at('1#slot_2')).toMatchObject({ contentSpent: true });
      expect(at('2#slot_2')).toMatchObject({
        status: MatchSlotStatus.UNAVAILABLE,
        unavailableReason: 'content_short',
      });
    });

    it('lets the picker start a prepared challenge once both teams have players', async () => {
      const match = unifiedMatch();
      match.prepareChallenge({
        commandId: 'prepare',
        now,
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeTypeId: 'type-slot_2',
        challengeTypeSlug: RYO,
        requiresPhones: true,
        selectingTeamId: 'team-alpha',
      });
      const value = snapshot();
      await composerFor(match).enrich(value, phoneOf('p1'));
      expect(value.match!.unified.preflight?.readyToLaunch).toBe(true);
      expect(value.match!.availableActions).toEqual(['match:start-challenge']);
      const other = snapshot();
      await composerFor(match).enrich(other, phoneOf('p2'));
      expect(other.match!.availableActions).toEqual([]);
    });

    it('names nobody while a challenge is being played', async () => {
      const match = unifiedMatch();
      match.launchChallenge({
        commandId: 'launch',
        now,
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeKey: RYO,
        runtimeId: 'runtime-1',
        contentItemIds: ['a', 'b', 'c'],
        launchability: MatchSlotLaunchability.LAUNCHABLE,
      });
      const value = snapshot();
      await composerFor(match).enrich(value, phoneOf('p1'));
      expect(value.match!.unified).not.toHaveProperty('picker');
      expect(value.match!.availableActions).toEqual([]);
    });
  });

  it('publishes team totals but never the ScoreEvents behind them', async () => {
    const match = unifiedMatch();
    match.launchChallenge({
      commandId: 'launch',
      now,
      occurrenceIndex: 0,
      slotKey: WorldChallengeSlotKey.SLOT_2,
      challengeKey: RYO,
      runtimeId: 'runtime-1',
      contentItemIds: ['a', 'b', 'c'],
      launchability: MatchSlotLaunchability.LAUNCHABLE,
    });
    match.completeChallenge({
      commandId: 'complete',
      now,
      runtimeId: 'runtime-1',
      events: scoring.restoreEvents([
        {
          id: 'event-1',
          matchId: 'live-session-1',
          teamId: 'team-alpha',
          challengeSessionId: 'runtime-1',
          scoringRuleId: SCORING_RULE_IDS.RYO_PAYOFF_MATRIX,
          delta: -4,
          reason: 'STEAL_WRONG',
          createdAt: now.toISOString(),
        },
      ]),
    });
    const value = snapshot();
    await composerFor(match).enrich(value, player);

    // Signed totals stay signed; the display total clamps for the scoreboard.
    expect(value.match?.scoring.matchTotals).toEqual([
      { teamId: 'team-alpha', signedTotal: -4, displayTotal: 0 },
      { teamId: 'team-beta', signedTotal: 0, displayTotal: 0 },
    ]);
    const serialized = JSON.stringify(value.match);
    expect(serialized).not.toContain('scoringRuleId');
    expect(serialized).not.toContain('STEAL_WRONG');
    expect(serialized).not.toContain('event-1');
  });

  it('shows a team by the name it was renamed to after setup', async () => {
    const value = {
      ...snapshot(),
      teams: [
        { id: 'team-alpha', name: 'الصقور' },
        { id: 'team-beta', name: '' },
      ],
    } as LiveGameSessionSnapshot;
    await composerFor(unifiedMatch()).enrich(value, player);

    expect(value.match?.standings.map((team) => team.name)).toEqual([
      'الصقور',
      // A blank live name never replaces the one the Match holds.
      'بيتا',
    ]);
  });

  describe('a preconfigured Match', () => {
    it('publishes its setup mode, three occurrences, and twelve positions', async () => {
      const value = snapshot();
      await composerFor(unifiedMatch({ winnerTeamId: 'team-beta' })).enrich(
        value,
        controller,
      );

      expect(value.match?.setupMode).toBe('unified_preconfigured');
      expect(value.match?.stage.key).toBe(MatchStage.BOARD);
      expect(value.match?.unified?.selectingTeamId).toBe('team-beta');
      expect(value.match?.unified?.occurrences).toHaveLength(3);
      expect(
        value.match?.unified?.occurrences.map(
          (occurrence) => occurrence.selectedScopeIds.length,
        ),
      ).toEqual([4, 4, 4]);
      expect(value.match?.unified?.board.totalPositionCount).toBe(12);
      expect(value.match?.unified?.board.positions).toHaveLength(12);
      expect(value.match?.unified?.board.completedPositionCount).toBe(0);
    });

    it('keys positions by occurrence and slot, never by World', async () => {
      const value = snapshot();
      await composerFor(unifiedMatch()).enrich(value, controller);

      const positions = value.match!.unified!.board.positions;
      expect(
        new Set(positions.map((position) => position.positionKey)).size,
      ).toBe(12);
      expect(positions[0].positionKey).toBe('0#slot_1');
      // The repeated World keeps its own pool at its own positions.
      const repeated = positions.filter(
        (position) => position.occurrenceIndex === 2,
      );
      expect(repeated).toHaveLength(4);
      expect(value.match!.unified!.occurrences[2].selectedScopeIds).toEqual([
        's5',
        's6',
        's7',
        's8',
      ]);
      expect(value.match!.unified!.occurrences[0].selectedScopeIds).toEqual([
        's1',
        's2',
        's3',
        's4',
      ]);
    });

    it('reports launchability per position and leaves out the legacy sections', async () => {
      const value = snapshot();
      await composerFor(unifiedMatch()).enrich(value, controller);

      const positions = value.match!.unified!.board.positions;
      expect(
        positions
          .filter(
            (position) => position.slotKey === WorldChallengeSlotKey.SLOT_2,
          )
          .map((position) => position.launchability),
      ).toEqual([
        MatchSlotLaunchability.LAUNCHABLE,
        MatchSlotLaunchability.LAUNCHABLE,
        MatchSlotLaunchability.LAUNCHABLE,
      ]);
      expect(
        positions
          .filter(
            (position) => position.slotKey === WorldChallengeSlotKey.SLOT_1,
          )
          .map((position) => position.launchability),
      ).toEqual([
        MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED,
        MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED,
        MatchSlotLaunchability.CONFIGURED_BUT_UNIMPLEMENTED,
      ]);
      // The same slot appears across all three occurrences; each position
      // reports its own launchability and status.
      expect(value.match?.unified.board.positions).toHaveLength(12);
    });

    it('marks only the completed position and counts it once', async () => {
      const match = unifiedMatch();
      match.launchChallenge({
        commandId: 'launch',
        now,
        occurrenceIndex: 2,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeKey: RYO,
        runtimeId: 'runtime-1',
        contentItemIds: ['a'],
        launchability: MatchSlotLaunchability.LAUNCHABLE,
      });
      match.completeChallenge({
        commandId: 'complete',
        now,
        runtimeId: 'runtime-1',
        events: scoring.restoreEvents([
          {
            id: 'event-1',
            matchId: 'live-session-1',
            teamId: 'team-alpha',
            challengeSessionId: 'runtime-1',
            scoringRuleId: SCORING_RULE_IDS.RYO_PAYOFF_MATRIX,
            delta: 2,
            reason: 'TRUST_CORRECT',
            createdAt: now.toISOString(),
          },
        ]),
      });

      const value = snapshot();
      await composerFor(match).enrich(value, controller);

      const board = value.match!.unified!.board;
      expect(board.completedPositionCount).toBe(1);
      const completed = board.positions.filter(
        (position) => position.status === MatchSlotStatus.COMPLETED,
      );
      expect(completed.map((position) => position.positionKey)).toEqual([
        '2#slot_2',
      ]);
      expect(completed[0].scoreSummary).toHaveLength(2);
      // Occurrence 0's identically-slotted position is untouched.
      expect(
        board.positions.find((position) => position.positionKey === '0#slot_2')
          ?.status,
      ).toBe(MatchSlotStatus.AVAILABLE);
      // Only the occurrence that played it carries the subtotal.
      expect(
        value.match!.unified!.occurrences[2].subtotals.find(
          (score) => score.teamId === 'team-alpha',
        )?.signedTotal,
      ).toBe(2);
      expect(
        value.match!.unified!.occurrences[0].subtotals.find(
          (score) => score.teamId === 'team-alpha',
        )?.signedTotal,
      ).toBe(0);
      const serialized = JSON.stringify(value.match);
      expect(serialized).not.toContain('TRUST_CORRECT');
      expect(serialized).not.toContain('scoringRuleId');
      expect(serialized).not.toContain('contentItemIds');
    });
  });
  /** Batch 7: the end-of-Match titles ride on the Match projection. */
  describe('titles', () => {
    /** A Match restored as finished, holding the results given. */
    const finished = (
      details: Array<Record<string, unknown>>,
      stage: MatchStage = MatchStage.MATCH_COMPLETE,
    ): Match => {
      const state = unifiedMatch().serialize();
      return Match.restore(
        {
          ...state,
          stage,
          status:
            stage === MatchStage.MATCH_COMPLETE
              ? MatchStatus.COMPLETED
              : state.status,
          challengeResults: details.map((entry, index) => ({
            id: `result-${index}`,
            positionKey: `0#slot_${index + 1}`,
            occurrenceIndex: 0,
            slotKey: WorldChallengeSlotKey.SLOT_2,
            worldId: 'world-1',
            selectedScopeIds: [],
            challengeTypeId: 'type',
            challengeTypeSlug: String(entry.challengeKey),
            challengeKey: String(entry.challengeKey),
            runtimeId: `runtime-${index}`,
            contentItemIds: [],
            winnerTeamId: 'team-alpha',
            tie: false,
            double: { consumedTeamIds: [], appliedTeamId: null },
            matchPoints: [],
            matchPointEventId: null,
            mechanicScoreEvents: [],
            scoreEventIds: [],
            details: (entry.details ?? {}) as Record<string, unknown>,
            startedAt: now,
            completedAt: now,
          })),
        },
        [],
      );
    };

    const withRoster = (): LiveGameSessionSnapshot =>
      ({
        sessionId: 'live-session-1',
        teams: [
          { id: 'team-alpha', name: 'ألفا' },
          { id: 'team-beta', name: 'بيتا', captainParticipantId: 'p3' },
        ],
        participants: [
          {
            id: 'p1',
            displayName: 'سارة',
            avatarKey: 'cat',
            teamId: 'team-alpha',
          },
          { id: 'p2', displayName: 'فهد', teamId: 'team-alpha' },
          { id: 'p3', displayName: 'خالد', teamId: 'team-beta' },
        ],
      }) as unknown as LiveGameSessionSnapshot;

    it('are computed once the Match is complete', async () => {
      const value = withRoster();
      await composerFor(
        finished([
          {
            challengeKey: 'bomb',
            details: {
              playerStats: { p1: { correct: 6 }, p2: { correct: 2 } },
              titleStat: { p1: 6, p2: 2 },
            },
          },
          {
            challengeKey: 'closest',
            details: {
              playerStats: { p3: { correct: 3 } },
              teamCaptains: { 'team-beta': 'p3' },
              titleStat: { p3: 3 },
            },
          },
        ]),
      ).enrich(value, player);

      expect(value.match!.titles).toEqual({
        awarded: [
          {
            key: 'bomb-fridge',
            modeKey: 'bomb',
            titleAr: 'الثلاجة',
            holder: {
              kind: 'player',
              participantId: 'p2',
              name: 'فهد',
              avatarKey: null,
              teamId: 'team-alpha',
            },
            statAr: 'جوابين والقنبلة باليد',
            value: 2,
          },
          {
            key: 'closest-mm',
            modeKey: 'closest',
            titleAr: 'بالمليمتر',
            holder: { kind: 'team', teamId: 'team-beta', name: 'بيتا' },
            statAr: 'الأقرب 3 مرات',
            value: 3,
          },
        ],
        mvp: {
          holder: {
            kind: 'player',
            participantId: 'p1',
            name: 'سارة',
            avatarKey: 'cat',
            teamId: 'team-alpha',
          },
          correct: 6,
          statAr: '6 أجوبة صح في المباراة',
        },
      });
    });

    it('are null while the Match is still being played', async () => {
      const value = withRoster();
      await composerFor(
        finished(
          [
            {
              challengeKey: 'bomb',
              details: { playerStats: { p1: { correct: 1 } } },
            },
          ],
          MatchStage.CHALLENGE_RESULT,
        ),
      ).enrich(value, controller);
      expect(value.match!.titles).toBeNull();
    });

    it('are null for an old finished Match without player data, which still composes', async () => {
      const value = withRoster();
      await composerFor(
        finished([
          {
            challengeKey: 'bomb',
            details: { endedBy: 'clock-expired', items: [] },
          },
          { challengeKey: RYO, details: {} },
        ]),
      ).enrich(value, controller);
      expect(value.match!.result).toBeDefined();
      expect(value.match!.titles).toBeNull();
    });
  });

  /**
   * Batch C: what a snapshot spends on reconciliation.
   *
   * Durability belongs to Batch 4 — the post-commit observer converges, and the
   * sweeper recovers anything it missed. What a snapshot uniquely adds is
   * immediacy, and it is only ever needed when the Match is still bound to a
   * runtime that has already finished. These pin both halves: the healthy case
   * costs nothing, and the pending case still repairs.
   */
  describe('reconciliation on the snapshot path', () => {
    /** A composer whose reconciliation and repository calls are counted. */
    const instrumented = (
      match: Match | null,
      options: { runtimeState?: Record<string, unknown> } = {},
    ) => {
      const ensureReconciled = jest
        .fn()
        .mockResolvedValue({ outcome: 'not_terminal' as const });
      const findLatestBySessionId = jest.fn(() => Promise.resolve(match));
      const findBySessionId = jest.fn(() =>
        Promise.resolve(
          options.runtimeState
            ? { serialize: () => options.runtimeState }
            : null,
        ),
      );
      const composer = composerFor(match);
      // Swap in the counted collaborators; everything else stays as built.
      (composer as never as { reconciliation: unknown }).reconciliation = {
        ensureReconciled,
      };
      (composer as never as { matches: unknown }).matches = {
        findLatestBySessionId,
        findActiveBySessionId: () => Promise.resolve(match),
      };
      (composer as never as { runtimes: unknown }).runtimes = {
        findBySessionId,
      };
      return {
        composer,
        ensureReconciled,
        findLatestBySessionId,
        findBySessionId,
      };
    };

    /** A snapshot carrying the gameplay projection the live composer builds. */
    const withGameplay = (
      runtimeId: string,
      status: string,
    ): LiveGameSessionSnapshot =>
      ({
        sessionId: 'live-session-1',
        gameplay: { runtimeId, status },
      }) as unknown as LiveGameSessionSnapshot;

    const launched = () => {
      const match = unifiedMatch();
      match.launchChallenge({
        commandId: 'launch',
        now,
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeKey: RYO,
        runtimeId: 'runtime-1',
        contentItemIds: ['a'],
        launchability: MatchSlotLaunchability.LAUNCHABLE,
      });
      return match;
    };

    it('does not reconcile while the bound challenge is still being played', async () => {
      const { composer, ensureReconciled, findBySessionId } =
        instrumented(launched());

      await composer.enrich(
        withGameplay('runtime-1', 'round-active'),
        controller,
      );

      expect(ensureReconciled).not.toHaveBeenCalled();
      // And the guard did not buy its answer with the read it saved.
      expect(findBySessionId).not.toHaveBeenCalled();
    });

    it('reads the Match once for a healthy active snapshot', async () => {
      const { composer, findLatestBySessionId } = instrumented(launched());

      await composer.enrich(
        withGameplay('runtime-1', 'round-active'),
        controller,
      );

      expect(findLatestBySessionId).toHaveBeenCalledTimes(1);
    });

    it('does not reconcile when the Match holds no challenge', async () => {
      const { composer, ensureReconciled, findBySessionId } =
        instrumented(unifiedMatch());

      await composer.enrich(snapshot(), controller);

      expect(ensureReconciled).not.toHaveBeenCalled();
      expect(findBySessionId).not.toHaveBeenCalled();
    });

    it('reconciles a completed runtime the Match has not caught up with', async () => {
      // The freshness guarantee: the observer deferred, no sweep has run, and a
      // client asks for state. It must not be shown the finished challenge.
      const { composer, ensureReconciled, findBySessionId } = instrumented(
        launched(),
        { runtimeState: { id: 'runtime-1', status: 'completed' } },
      );

      await composer.enrich(withGameplay('runtime-1', 'completed'), controller);

      expect(ensureReconciled).toHaveBeenCalledTimes(1);
      expect(findBySessionId).toHaveBeenCalledTimes(1);
      expect(ensureReconciled).toHaveBeenCalledWith(
        'live-session-1',
        expect.objectContaining({ status: 'completed' }),
      );
    });

    it('reconciles a cancelled runtime the Match has not caught up with', async () => {
      const { composer, ensureReconciled } = instrumented(launched(), {
        runtimeState: { id: 'runtime-1', status: 'cancelled' },
      });

      await composer.enrich(withGameplay('runtime-1', 'cancelled'), controller);

      expect(ensureReconciled).toHaveBeenCalledTimes(1);
    });

    it('projects the Match as it stands after reconciling, not before', async () => {
      // Reconciliation mutates the Match. Projecting the copy loaded before it
      // ran would show the caller the state it just stopped being in.
      const before = launched();
      const after = unifiedMatch();
      const ensureReconciled = jest
        .fn()
        .mockResolvedValue({ outcome: 'reconciled' as const });
      const composer = composerFor(before);
      (composer as never as { reconciliation: unknown }).reconciliation = {
        ensureReconciled,
      };
      let call = 0;
      (composer as never as { matches: unknown }).matches = {
        findLatestBySessionId: () =>
          Promise.resolve(call++ === 0 ? before : after),
        findActiveBySessionId: () => Promise.resolve(before),
      };
      (composer as never as { runtimes: unknown }).runtimes = {
        findBySessionId: () =>
          Promise.resolve({
            serialize: () => ({ id: 'runtime-1', status: 'completed' }),
          }),
      };

      const value = withGameplay('runtime-1', 'completed');
      await composer.enrich(value, controller);

      expect(ensureReconciled).toHaveBeenCalledTimes(1);
      // `after` never had a challenge launched, so a stale projection would
      // still be advertising one.
      expect(value.match!.currentChallenge).toBeUndefined();
    });

    it('reconciles rather than assuming, when the bound runtime is missing', async () => {
      // A Match bound to a runtime the snapshot has no gameplay for is an
      // invariant question. The fast path must not answer it "nothing to do".
      const { composer, ensureReconciled } = instrumented(launched());

      await composer.enrich(snapshot(), controller);

      expect(ensureReconciled).toHaveBeenCalledTimes(1);
    });

    it('reconciles rather than assuming, when the runtime is a different one', async () => {
      const { composer, ensureReconciled } = instrumented(launched(), {
        runtimeState: { id: 'runtime-2', status: 'round-active' },
      });

      await composer.enrich(
        withGameplay('runtime-2', 'round-active'),
        controller,
      );

      expect(ensureReconciled).toHaveBeenCalledTimes(1);
    });

    it('stays at zero reconciliations however many clients ask', async () => {
      // Snapshot builds are still one per client until Batch D. The
      // reconciliation work they each used to trigger is what goes away here.
      const { composer, ensureReconciled, findBySessionId } =
        instrumented(launched());

      for (let client = 0; client < 8; client += 1) {
        await composer.enrich(
          withGameplay('runtime-1', 'round-active'),
          controller,
        );
      }

      expect(ensureReconciled).not.toHaveBeenCalled();
      expect(findBySessionId).not.toHaveBeenCalled();
    });
  });
});

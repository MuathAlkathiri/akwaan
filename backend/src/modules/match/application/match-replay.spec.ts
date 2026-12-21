import { LiveGameSessionRepository } from '../../live-game-sessions/domain/live-game-session.repository';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { Match, MatchChallengeResult, MatchState } from '../domain/match';
import { MatchDomainError } from '../domain/match.errors';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchStatus,
} from '../domain/match.constants';
import { MatchRepository } from '../persistence/match.repository';
import {
  ChallengeLauncherRegistry,
  MatchChallengeLauncher,
} from './challenge-launcher.registry';
import { MatchTransitionNotifier } from './match-transition.notifier';
import {
  CreateSessionJoinAccess,
  GetSessionJoinAccess,
} from '../../live-game-sessions/application/live-session-join-access.use-cases';
import { MatchChallengeReadinessService } from './match-challenge-readiness.service';
import { MatchContentPool } from './match-content-pool.service';
import { MatchContentSelector } from './match-content-selection.service';
import { ContentExposureService } from './content-exposure.service';
import { MatchWorldCatalog } from './match-world.catalog';
import { MatchUseCases } from './match.use-cases';
import { UnifiedMatchSetupValidator } from './unified-match-setup.validator';
import { unifiedMatchBoardPolicy } from '../domain/unified-match-board.policy';
import { unifiedMatchSetupPolicy } from '../domain/unified-match-setup.policy';

/**
 * Playing a finished Match again from «مبارياتي» with the same questions
 * (owner, 2026-12-21): a new Match, free, whose positions play what the
 * finished one played without drawing or touching the no-repeat history.
 */
const NEW_SESSION = 'session-replay';
const OLD_SESSION = 'session-finished';
const STRANGER_SESSION = 'session-stranger';
const CONTROLLER = 'host-1';
const WORLD_ID = 'world-1';
const RYO = 'read-your-opponent';
const scoring = new ScoringService(new ScoringRuleRegistry());
const now = new Date('2026-12-21T12:00:00.000Z');

const ryoLauncher = (): MatchChallengeLauncher => ({
  key: RYO,
  launchRequirements: { contentItemCount: 3, requiresPhones: false },
  supports: (input) => input.challengeTypeSlug === RYO,
  validateLaunch: () => Promise.resolve(),
  launch: () => Promise.resolve({ runtimeId: 'runtime-replay' }),
  detectTerminal: () => false,
  buildCompletionSummary: () => ({ challengeKey: RYO, details: {} }),
});

const occurrences = () =>
  [0, 1, 2].map((index) => ({
    occurrenceIndex: index,
    worldId: WORLD_ID,
    selectedScopeIds: ['s1', 's2', 's3', 's4'].map((s) => `${s}-${index}`),
  }));

const boardPositions = () =>
  occurrences().flatMap((occurrence) =>
    MATCH_SLOT_ORDER.map((slotKey) => ({
      occurrenceIndex: occurrence.occurrenceIndex,
      worldId: WORLD_ID,
      slotKey,
      challengeTypeId: 'type-ryo',
      challengeTypeSlug: RYO,
      displayName: `slot ${slotKey}`,
    })),
  );

/** A finished Match on `sessionId` whose position 0#slot_2 played p1–p3. */
const finishedMatch = (
  sessionId: string,
  status: MatchStatus = MatchStatus.COMPLETED,
): MatchState => {
  const match = Match.createUnified({
    id: `finished-${sessionId}`,
    liveSessionId: sessionId,
    teams: [
      { id: 'team-alpha', name: 'ألفا' },
      { id: 'team-beta', name: 'بيتا' },
    ],
    occurrences: occurrences(),
    boardPositions: boardPositions(),
    coinToss: {
      winnerTeamId: 'team-alpha',
      resolvedAt: now,
    } as never,
    now,
  });
  const played = {
    id: 'result-1',
    positionKey: '0#slot_2',
    occurrenceIndex: 0,
    slotKey: WorldChallengeSlotKey.SLOT_2,
    worldId: WORLD_ID,
    selectedScopeIds: [],
    challengeTypeId: 'type-ryo',
    challengeTypeSlug: RYO,
    challengeKey: RYO,
    runtimeId: 'runtime-old',
    contentItemIds: ['p1', 'p2', 'p3'],
  } as unknown as MatchChallengeResult;
  return {
    ...match.serialize(),
    status,
    challengeResults: [played],
  };
};

describe('replaying a finished Match with the same questions (owner, 2026-12-21)', () => {
  const setup = (
    options: {
      source?: MatchState;
      /** Makes the pool refuse the recorded questions, as an archived item would. */
      recordedUnplayable?: boolean;
    } = {},
  ) => {
    const stored = new Map<string, MatchState>();
    const source = options.source ?? finishedMatch(OLD_SESSION);
    stored.set(source.id, source);
    const restore = (state: MatchState) => {
      const copy = structuredClone(state);
      return Match.restore(copy, scoring.restoreEvents(copy.scoreEvents));
    };
    const matches: MatchRepository = {
      create: (match) => {
        stored.set(match.id, match.serialize());
        return Promise.resolve();
      },
      findById: (id) => {
        const state = stored.get(id);
        return Promise.resolve(state ? restore(state) : null);
      },
      findActiveBySessionId: (sessionId) => {
        const state = [...stored.values()].find(
          (candidate) =>
            candidate.liveSessionId === sessionId &&
            candidate.status === MatchStatus.ACTIVE,
        );
        return Promise.resolve(state ? restore(state) : null);
      },
      findLatestBySessionId: () => Promise.resolve(null),
      findAwaitingConvergence: () => Promise.resolve([]),
      findListPageBySessionIds: () =>
        Promise.resolve({ active: [], completed: [], completedTotal: 0 }),
      save: (match) => {
        stored.set(match.id, match.serialize());
        return Promise.resolve();
      },
    };
    const sessions = {
      findById: (id: string) =>
        Promise.resolve({
          controllerActorId:
            id === STRANGER_SESSION ? 'someone-else' : CONTROLLER,
          serialize: () => ({
            status: 'active',
            teams: [
              { id: 'team-alpha', name: 'ألفا', active: true },
              { id: 'team-beta', name: 'بيتا', active: true },
            ],
          }),
        }),
    } as unknown as LiveGameSessionRepository;
    const worldSchedule = {
      worldName: 'كرة القدم',
      slotKeys: [...MATCH_SLOT_ORDER],
      slots: MATCH_SLOT_ORDER.map((slotKey) => ({
        slotKey,
        challengeTypeId: 'type-ryo',
        challengeTypeSlug: RYO,
        displayName: `slot ${slotKey}`,
      })),
    };
    const worlds = {
      scheduleFor: () => Promise.resolve(worldSchedule),
      launchabilityFor: () => MatchSlotLaunchability.LAUNCHABLE,
    } as unknown as MatchWorldCatalog;
    const launchers = new ChallengeLauncherRegistry();
    launchers.register(ryoLauncher());
    const calls = {
      select: 0,
      reserve: 0,
      spend: 0,
      claimFree: 0,
      setupCheck: 0,
      checkedRecorded: [] as string[][],
    };
    const contentPool = {
      assertOccurrencePool: () => Promise.resolve(),
      assertPlayableItems: (input: { contentItemIds: string[] }) => {
        calls.checkedRecorded.push(input.contentItemIds);
        return options.recordedUnplayable
          ? Promise.reject(
              new MatchDomainError('CONTENT_ITEM_NOT_READY', 'archived'),
            )
          : Promise.resolve();
      },
    } as unknown as MatchContentPool;
    const useCases = new MatchUseCases(
      matches,
      sessions,
      { now: () => now },
      worlds,
      launchers,
      new MatchTransitionNotifier({
        publish: () => undefined,
        publishEvent: () => undefined,
      }),
      contentPool,
      new UnifiedMatchSetupValidator(
        worlds,
        contentPool,
        unifiedMatchSetupPolicy,
        unifiedMatchBoardPolicy,
      ),
      {
        select: () => {
          calls.select += 1;
          return Promise.resolve(['fresh-1', 'fresh-2', 'fresh-3']);
        },
      } as unknown as MatchContentSelector,
      {
        reserve: (_scope: unknown, ids: string[]) => {
          calls.reserve += 1;
          return Promise.resolve({ claimed: ids, lost: [] });
        },
        recordPresented: () => Promise.resolve(0),
        releaseUnseen: () => Promise.resolve(0),
      } as unknown as ContentExposureService,
      new MatchChallengeReadinessService(),
      {
        execute: () => Promise.resolve(null),
      } as unknown as GetSessionJoinAccess,
      {
        execute: () => Promise.resolve({ joinCode: 'JOIN01' }),
      } as unknown as CreateSessionJoinAccess,
      {
        findBySessionId: () => Promise.resolve(null),
        findById: () => Promise.resolve(null),
      } as unknown as import('../../live-game-sessions/domain/gameplay-runtime.repository').GameplayRuntimeRepository,
      {
        execute: () => Promise.resolve({}),
      } as unknown as import('../../live-game-sessions/application/gameplay-runtime.lifecycle').CancelGameplayRuntime,
      { score: () => [] } as unknown as ScoringService,
      {
        questionBackdropFor: () =>
          Promise.resolve({ asset: null, defects: [] }),
      } as unknown as import('../../world-content/application/world-presentation.service').WorldPresentationService,
      {
        spendForMatch: () => {
          calls.spend += 1;
          return Promise.resolve({ charged: true, balanceAfter: 0 });
        },
      } as unknown as import('../../entitlements/application/token-ledger.service').TokenLedgerService,
      {
        claimFreeMatch: () => {
          calls.claimFree += 1;
          return Promise.resolve(false);
        },
      } as unknown as import('../../entitlements/application/launch-campaign.service').LaunchCampaignService,
      undefined,
      undefined,
      {
        assertOccurrences: () => {
          calls.setupCheck += 1;
          return Promise.resolve();
        },
      } as unknown as import('./match-setup-content-check.service').MatchSetupContentCheck,
    );
    return { useCases, calls, source };
  };

  const replay = (context: ReturnType<typeof setup>, sourceMatchId?: string) =>
    context.useCases.replayFinished({
      sessionId: NEW_SESSION,
      actorId: CONTROLLER,
      sourceMatchId: sourceMatchId ?? context.source.id,
    });

  const launchPosition = (
    context: ReturnType<typeof setup>,
    match: Match,
    slotKey: WorldChallengeSlotKey,
  ) =>
    context.useCases.launchUnifiedChallenge({
      sessionId: NEW_SESSION,
      actorId: CONTROLLER,
      commandId: `launch-${slotKey}`,
      expectedMatchRevision: match.revision,
      occurrenceIndex: 0,
      slotKey,
    });

  it('makes a new Match with the same Worlds and Scopes, and leaves the finished one as it was', async () => {
    const context = setup();

    const replayed = await replay(context);

    expect(replayed.id).not.toBe(context.source.id);
    expect(replayed.liveSessionId).toBe(NEW_SESSION);
    expect(replayed.status).toBe(MatchStatus.ACTIVE);
    expect(
      replayed.occurrences.map((occurrence) => occurrence.selectedScopeIds),
    ).toEqual(occurrences().map((occurrence) => occurrence.selectedScopeIds));
    expect(replayed.replaySource).toEqual({
      sourceMatchId: context.source.id,
      positions: [
        {
          occurrenceIndex: 0,
          slotKey: WorldChallengeSlotKey.SLOT_2,
          challengeTypeId: 'type-ryo',
          contentItemIds: ['p1', 'p2', 'p3'],
        },
      ],
    });
    const source = await context.useCases['matches'].findById(
      context.source.id,
    );
    expect(source?.status).toBe(MatchStatus.COMPLETED);
    expect(source?.challengeResults).toHaveLength(1);
  });

  it('is free: claims no free Match, spends no token, and skips the seen-Scopes refusal', async () => {
    const context = setup();

    await replay(context);

    expect(context.calls).toMatchObject({
      claimFree: 0,
      spend: 0,
      setupCheck: 0,
    });
  });

  it('plays the recorded questions without the selector or a reservation', async () => {
    const context = setup();
    const replayed = await replay(context);

    const launched = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_2,
    );

    expect(launched.currentChallenge?.contentItemIds).toEqual([
      'p1',
      'p2',
      'p3',
    ]);
    expect(context.calls.select).toBe(0);
    expect(context.calls.reserve).toBe(0);
    expect(context.calls.checkedRecorded).toEqual([['p1', 'p2', 'p3']]);
    expect(launched.isReplayedContent(launched.currentChallenge!)).toBe(true);
  });

  it('draws fresh, as any Match does, for a position the finished Match never played', async () => {
    const context = setup();
    const replayed = await replay(context);

    const launched = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_3,
    );

    expect(launched.currentChallenge?.contentItemIds).toEqual([
      'fresh-1',
      'fresh-2',
      'fresh-3',
    ]);
    expect(context.calls.select).toBe(1);
    expect(context.calls.reserve).toBe(1);
    expect(launched.isReplayedContent(launched.currentChallenge!)).toBe(false);
  });

  it('draws fresh when a recorded question can no longer be played', async () => {
    const context = setup({ recordedUnplayable: true });
    const replayed = await replay(context);

    const launched = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_2,
    );

    expect(launched.currentChallenge?.contentItemIds).toEqual([
      'fresh-1',
      'fresh-2',
      'fresh-3',
    ]);
    expect(context.calls.select).toBe(1);
  });

  it('refuses a Match that has not finished', async () => {
    const context = setup({
      source: finishedMatch(OLD_SESSION, MatchStatus.ACTIVE),
    });

    const refused = await replay(context).catch((error) => error);

    expect((refused as MatchDomainError).getResponse()).toMatchObject({
      code: 'MATCH_REPLAY_NOT_FINISHED',
    });
  });

  it("treats another account's Match as missing", async () => {
    const context = setup({ source: finishedMatch(STRANGER_SESSION) });

    const refused = await replay(context).catch((error) => error);

    expect((refused as { getResponse(): unknown }).getResponse()).toMatchObject(
      { code: 'MATCH_NOT_FOUND' },
    );
    expect(context.calls.spend + context.calls.claimFree).toBe(0);
  });
});

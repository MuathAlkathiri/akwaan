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
import { MatchContentAvailability } from './match-content-availability.service';
import { UnifiedMatchSetupValidator } from './unified-match-setup.validator';
import { unifiedMatchBoardPolicy } from '../domain/unified-match-board.policy';
import { unifiedMatchSetupPolicy } from '../domain/unified-match-setup.policy';

/**
 * Playing a finished Match again from «مبارياتي» with the same questions
 * (owner, 2026-12-21): a new Match, free, that only ever shows what the
 * finished one showed. Nothing is drawn for it; a position with nothing
 * recorded is «غير متاح», never refilled.
 */
const NEW_SESSION = 'session-replay';
const OLD_SESSION = 'session-finished';
const STRANGER_SESSION = 'session-stranger';
const CONTROLLER = 'host-1';
const WORLD_ID = 'world-1';
const RYO = 'read-your-opponent';
const scoring = new ScoringService(new ScoringRuleRegistry());
const now = new Date('2026-12-21T12:00:00.000Z');

const PER_TURN = 'per-turn-mechanic';

const ryoLauncher = (): MatchChallengeLauncher => ({
  key: RYO,
  launchRequirements: { contentItemCount: 3, requiresPhones: false },
  supports: (input) => input.challengeTypeSlug === RYO,
  validateLaunch: () => Promise.resolve(),
  launch: () => Promise.resolve({ runtimeId: 'runtime-replay' }),
  detectTerminal: () => false,
  buildCompletionSummary: () => ({ challengeKey: RYO, details: {} }),
});

/** المرحلة / XO / قصّ الأثر: no deck at launch, one question a turn. */
const perTurnLauncher = (): MatchChallengeLauncher => ({
  key: PER_TURN,
  launchRequirements: { contentItemCount: 0, requiresPhones: false },
  supports: (input) => input.challengeTypeSlug === PER_TURN,
  validateLaunch: () => Promise.resolve(),
  launch: () => Promise.resolve({ runtimeId: 'runtime-per-turn' }),
  detectTerminal: () => false,
  buildCompletionSummary: () => ({ challengeKey: PER_TURN, details: {} }),
});

const occurrences = () =>
  [0, 1, 2].map((index) => ({
    occurrenceIndex: index,
    worldId: WORLD_ID,
    selectedScopeIds: ['s1', 's2', 's3', 's4'].map((s) => `${s}-${index}`),
  }));

/** slot_1 runs a per-turn mechanic; the other three run RYO. */
const slotMechanic = (slotKey: WorldChallengeSlotKey) =>
  slotKey === WorldChallengeSlotKey.SLOT_1
    ? { challengeTypeId: 'type-per-turn', challengeTypeSlug: PER_TURN }
    : { challengeTypeId: 'type-ryo', challengeTypeSlug: RYO };

const boardPositions = () =>
  occurrences().flatMap((occurrence) =>
    MATCH_SLOT_ORDER.map((slotKey) => ({
      occurrenceIndex: occurrence.occurrenceIndex,
      worldId: WORLD_ID,
      slotKey,
      ...slotMechanic(slotKey),
      displayName: `slot ${slotKey}`,
    })),
  );

const result = (input: {
  occurrenceIndex: number;
  slotKey: WorldChallengeSlotKey;
  challengeTypeId: string;
  contentItemIds: string[];
  presentedContentItemIds?: string[];
}): MatchChallengeResult =>
  ({
    id: `result-${input.occurrenceIndex}-${input.slotKey}`,
    positionKey: `${input.occurrenceIndex}#${input.slotKey}`,
    worldId: WORLD_ID,
    selectedScopeIds: [],
    challengeTypeSlug: RYO,
    challengeKey: RYO,
    runtimeId: 'runtime-old',
    ...input,
  }) as unknown as MatchChallengeResult;

/**
 * A finished Match on `sessionId`. In occurrence 0:
 * - slot_1 (per-turn) showed x1 then x2;
 * - slot_2 (RYO) played p1–p3;
 * - slot_3 was never played;
 * - slot_4 was played under a mechanic the World no longer runs there.
 * In occurrence 1, slot_1 (per-turn) finished before shown questions were
 * recorded, so nothing of it can be replayed.
 */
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
  return {
    ...match.serialize(),
    status,
    challengeResults: [
      result({
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_1,
        challengeTypeId: 'type-per-turn',
        contentItemIds: [],
        presentedContentItemIds: ['x1', 'x2'],
      }),
      result({
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeTypeId: 'type-ryo',
        contentItemIds: ['p1', 'p2', 'p3'],
        presentedContentItemIds: ['p1', 'p2', 'p3'],
      }),
      result({
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_4,
        challengeTypeId: 'type-retired',
        contentItemIds: ['r1', 'r2', 'r3'],
      }),
      result({
        occurrenceIndex: 1,
        slotKey: WorldChallengeSlotKey.SLOT_1,
        challengeTypeId: 'type-per-turn',
        contentItemIds: [],
      }),
    ],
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
        ...slotMechanic(slotKey),
        displayName: `slot ${slotKey}`,
      })),
    };
    const worlds = {
      scheduleFor: () => Promise.resolve(worldSchedule),
      launchabilityFor: () => MatchSlotLaunchability.LAUNCHABLE,
    } as unknown as MatchWorldCatalog;
    const launchers = new ChallengeLauncherRegistry();
    launchers.register(ryoLauncher());
    launchers.register(perTurnLauncher());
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
    // A replay must never reach the selector: this one fails the test if it does.
    const selector = {
      select: () => {
        calls.select += 1;
        return Promise.reject(
          new Error('the selector was called for a replay'),
        );
      },
      unseenByScope: () => {
        calls.select += 1;
        return Promise.reject(
          new Error('the selector was called for a replay'),
        );
      },
    } as unknown as MatchContentSelector;
    const availability = new MatchContentAvailability(
      selector,
      launchers,
      worlds,
      sessions,
      contentPool,
    );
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
      selector,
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
    return { useCases, calls, source, matches, availability };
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
    occurrenceIndex = 0,
  ) =>
    context.useCases.launchUnifiedChallenge({
      sessionId: NEW_SESSION,
      actorId: CONTROLLER,
      commandId: `launch-${occurrenceIndex}-${slotKey}`,
      expectedMatchRevision: match.revision,
      occurrenceIndex,
      slotKey,
    });

  const codeOf = (error: unknown) =>
    (error as { getResponse(): { code?: string } }).getResponse().code;

  it('makes a new Match with the same Worlds and Scopes, recording only what was played', async () => {
    const context = setup();

    const replayed = await replay(context);

    expect(replayed.id).not.toBe(context.source.id);
    expect(replayed.liveSessionId).toBe(NEW_SESSION);
    expect(replayed.status).toBe(MatchStatus.ACTIVE);
    expect(
      replayed.occurrences.map((occurrence) => occurrence.selectedScopeIds),
    ).toEqual(occurrences().map((occurrence) => occurrence.selectedScopeIds));
    expect(replayed.replaySource?.sourceMatchId).toBe(context.source.id);
    // The per-turn cell that predates the recording is not in it at all.
    expect(
      replayed.replaySource?.positions.map(
        (position) => `${position.occurrenceIndex}#${position.slotKey}`,
      ),
    ).toEqual(['0#slot_1', '0#slot_2', '0#slot_4']);
    const source = await context.matches.findById(context.source.id);
    expect(source?.status).toBe(MatchStatus.COMPLETED);
    expect(source?.challengeResults).toHaveLength(4);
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

  it('fixed deck: plays the recorded questions, without the selector or a reservation', async () => {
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
    expect(context.calls.checkedRecorded).toEqual([['p1', 'p2', 'p3']]);
    expect(context.calls.select).toBe(0);
    expect(context.calls.reserve).toBe(0);
  });

  it('per-turn: launches with no deck and no draw; its turns serve the recorded sequence', async () => {
    const context = setup();
    const replayed = await replay(context);

    const launched = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_1,
    );

    expect(launched.currentChallenge?.contentItemIds).toEqual([]);
    expect(
      launched.replayRecordFor({
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_1,
        challengeTypeId: 'type-per-turn',
      })?.presentedContentItemIds,
    ).toEqual(['x1', 'x2']);
    expect(context.calls.select).toBe(0);
    expect(context.calls.reserve).toBe(0);
  });

  it.each([
    ['a position the original never played', 0, WorldChallengeSlotKey.SLOT_3],
    [
      'a position whose mechanic has changed since',
      0,
      WorldChallengeSlotKey.SLOT_4,
    ],
    [
      'a per-turn position finished before its questions were recorded',
      1,
      WorldChallengeSlotKey.SLOT_1,
    ],
  ])(
    'refuses %s, and never refills it',
    async (_label, occurrenceIndex, slotKey) => {
      const context = setup();
      const replayed = await replay(context);

      const refused = await launchPosition(
        context,
        replayed,
        slotKey,
        occurrenceIndex,
      ).catch((error) => error);

      expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
      expect(context.calls.select).toBe(0);
      expect(context.calls.reserve).toBe(0);
    },
  );

  it('refuses the tap on a position with nothing to replay, before any preflight', async () => {
    const context = setup();
    const replayed = await replay(context);

    const refused = await context.useCases
      .prepareUnifiedChallenge({
        sessionId: NEW_SESSION,
        actorId: CONTROLLER,
        commandId: 'prepare-slot-3',
        expectedMatchRevision: replayed.revision,
        occurrenceIndex: 0,
        slotKey: WorldChallengeSlotKey.SLOT_3,
      })
      .catch((error) => error);

    expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
  });

  it('refuses a recorded question that can no longer be played, rather than drawing another', async () => {
    const context = setup({ recordedUnplayable: true });
    const replayed = await replay(context);

    const refused = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_2,
    ).catch((error) => error);

    expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
    expect(context.calls.select).toBe(0);
  });

  it('shows every position with nothing to replay as «غير متاح», asking no catalogue', async () => {
    const context = setup();
    const replayed = await replay(context);

    const state = await context.availability.positionContentState(
      replayed,
      NEW_SESSION,
    );

    expect([...state.short].sort()).toEqual(
      [
        '0#slot_3',
        '0#slot_4',
        '1#slot_1',
        '1#slot_2',
        '1#slot_3',
        '1#slot_4',
        '2#slot_1',
        '2#slot_2',
        '2#slot_3',
        '2#slot_4',
      ].sort(),
    );
    expect(state.spent.size).toBe(0);
    expect(context.calls.select).toBe(0);
  });

  it('the Match itself refuses to bind anything its source did not play', async () => {
    const context = setup();
    const replayed = await replay(context);

    const bind = (slotKey: WorldChallengeSlotKey, ids: string[]) => () =>
      replayed.launchChallenge({
        commandId: `bind-${slotKey}`,
        now,
        occurrenceIndex: 0,
        slotKey,
        challengeKey: RYO,
        runtimeId: 'runtime-x',
        contentItemIds: ids,
        launchability: MatchSlotLaunchability.LAUNCHABLE,
      });

    expect(bind(WorldChallengeSlotKey.SLOT_2, ['p1', 'p2', 'new-1'])).toThrow(
      expect.objectContaining({
        response: expect.objectContaining({
          code: 'MATCH_REPLAY_CONTENT_OUTSIDE_SOURCE',
        }),
      }),
    );
    expect(bind(WorldChallengeSlotKey.SLOT_3, ['p1', 'p2', 'p3'])).toThrow(
      expect.objectContaining({
        response: expect.objectContaining({
          code: 'MATCH_REPLAY_POSITION_UNAVAILABLE',
        }),
      }),
    );
  });

  it('refuses a Match that has not finished', async () => {
    const context = setup({
      source: finishedMatch(OLD_SESSION, MatchStatus.ACTIVE),
    });

    const refused = await replay(context).catch((error) => error);

    expect(codeOf(refused)).toBe('MATCH_REPLAY_NOT_FINISHED');
  });

  it("treats another account's Match as missing", async () => {
    const context = setup({ source: finishedMatch(STRANGER_SESSION) });

    const refused = await replay(context).catch((error) => error);

    expect(codeOf(refused)).toBe('MATCH_NOT_FOUND');
    expect(context.calls.spend + context.calls.claimFree).toBe(0);
  });
});

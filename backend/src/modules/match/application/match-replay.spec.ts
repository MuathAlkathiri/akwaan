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
const RANGE = 'range-mechanic';

/** Every launch context a launcher validated, to see what it was handed. */
const validated: Array<{ contentItemIds: string[]; replay?: boolean }> = [];

/** Like Bomb: a deck of a range, so it can play just the part that was shown. */
const rangeLauncher = (): MatchChallengeLauncher => ({
  key: RANGE,
  launchRequirements: {
    contentItemCount: 3,
    replayMinimumItems: 1,
    requiresPhones: false,
  },
  supports: (input) => input.challengeTypeSlug === RANGE,
  validateLaunch: (context) => {
    validated.push(context);
    return Promise.resolve();
  },
  launch: () => Promise.resolve({ runtimeId: 'runtime-range' }),
  detectTerminal: () => false,
  buildCompletionSummary: () => ({ challengeKey: RANGE, details: {} }),
});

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

/** slot_1 per-turn, slot_3 a Bomb-like range deck, slot_2 and slot_4 RYO. */
const slotMechanic = (slotKey: WorldChallengeSlotKey) =>
  slotKey === WorldChallengeSlotKey.SLOT_1
    ? { challengeTypeId: 'type-per-turn', challengeTypeSlug: PER_TURN }
    : slotKey === WorldChallengeSlotKey.SLOT_3
      ? { challengeTypeId: 'type-range', challengeTypeSlug: RANGE }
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
 * In occurrence 1, every position finished before shown questions were
 * recorded. The no-repeat history knows what its fixed decks showed:
 * - slot_1 (per-turn) has no deck, so nothing of it can be replayed;
 * - slot_2 (RYO) showed o1–o3;
 * - slot_3 (range) drew q1–q4 but showed only q1.
 * In occurrence 2:
 * - slot_2 (RYO) drew p4–p6 and showed only p4, p5;
 * - slot_3 (range) drew b1–b5 and boomed on b2;
 * - slot_4 (RYO) finished unrecorded, and the history has none of it.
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
      result({
        occurrenceIndex: 1,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeTypeId: 'type-ryo',
        contentItemIds: ['o1', 'o2', 'o3'],
      }),
      result({
        occurrenceIndex: 1,
        slotKey: WorldChallengeSlotKey.SLOT_3,
        challengeTypeId: 'type-range',
        contentItemIds: ['q1', 'q2', 'q3', 'q4'],
      }),
      result({
        occurrenceIndex: 2,
        slotKey: WorldChallengeSlotKey.SLOT_2,
        challengeTypeId: 'type-ryo',
        contentItemIds: ['p4', 'p5', 'p6'],
        presentedContentItemIds: ['p4', 'p5'],
      }),
      result({
        occurrenceIndex: 2,
        slotKey: WorldChallengeSlotKey.SLOT_3,
        challengeTypeId: 'type-range',
        contentItemIds: ['b1', 'b2', 'b3', 'b4', 'b5'],
        presentedContentItemIds: ['b1', 'b2'],
      }),
      result({
        occurrenceIndex: 2,
        slotKey: WorldChallengeSlotKey.SLOT_4,
        challengeTypeId: 'type-ryo',
        contentItemIds: ['z1', 'z2', 'z3'],
      }),
    ],
  };
};

/** What a replay of `finishedMatch` shows as «غير متاح» with nothing stopped. */
const NOTHING_TO_REPLAY = [
  '0#slot_3',
  '0#slot_4',
  '1#slot_1',
  '1#slot_4',
  '2#slot_1',
  '2#slot_2',
  '2#slot_4',
];

describe('replaying a finished Match with the same questions (owner, 2026-12-21)', () => {
  const setup = (
    options: {
      source?: MatchState;
      /** Questions stopped since the original: the pool refuses a set with one. */
      stopped?: string[];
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
    launchers.register(rangeLauncher());
    validated.length = 0;
    const calls = {
      select: 0,
      reserve: 0,
      spend: 0,
      claimFree: 0,
      setupCheck: 0,
      checkedRecorded: [] as string[][],
      historyAsked: [] as string[],
    };
    const contentPool = {
      assertOccurrencePool: () => Promise.resolve(),
      assertPlayableItems: (input: { contentItemIds: string[] }) => {
        calls.checkedRecorded.push(input.contentItemIds);
        return input.contentItemIds.some((id) => options.stopped?.includes(id))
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
        // What the no-repeat history holds as shown by the source Match.
        shownInMatch: (matchId: string, ids: readonly string[]) => {
          calls.historyAsked.push(matchId);
          const exposed = new Set(['o1', 'o2', 'o3', 'q1']);
          return Promise.resolve(ids.filter((id) => exposed.has(id)));
        },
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

  /** The positions the board of a replay shows as «غير متاح». */
  const unavailableOn = async (
    context: ReturnType<typeof setup>,
    match: Match,
  ) => {
    const { short } = await context.availability.positionContentState(
      match,
      NEW_SESSION,
    );
    return [...short].sort();
  };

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
    ).toEqual([
      '0#slot_1',
      '0#slot_2',
      '0#slot_4',
      '1#slot_2',
      '1#slot_3',
      '2#slot_2',
      '2#slot_3',
      '2#slot_4',
    ]);
    const source = await context.matches.findById(context.source.id);
    expect(source?.status).toBe(MatchStatus.COMPLETED);
    expect(source?.challengeResults).toHaveLength(9);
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

  it('fixed deck: stops at what was shown, never reaching the drawn but unshown part (owner: «يوقف عند اللي ظهر»)', async () => {
    const context = setup();
    const replayed = await replay(context);

    const launched = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_3,
      2,
    );

    expect(launched.currentChallenge?.contentItemIds).toEqual(['b1', 'b2']);
    expect(validated.at(-1)).toMatchObject({
      contentItemIds: ['b1', 'b2'],
      replay: true,
    });
    expect(context.calls.select).toBe(0);
  });

  it('refuses a deck that needs every item when only part of it was shown', async () => {
    const context = setup();
    const replayed = await replay(context);

    const refused = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_2,
      2,
    ).catch((error) => error);

    expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
    expect(context.calls.select).toBe(0);
  });

  it('an older Match: a fixed deck gets back what the no-repeat history says it showed', async () => {
    const context = setup();
    const replayed = await replay(context);

    const ryo = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_2,
      1,
    );
    expect(ryo.currentChallenge?.contentItemIds).toEqual(['o1', 'o2', 'o3']);
    expect(context.calls.historyAsked).toEqual([context.source.id]);
  });

  it('an older Match: a range deck gets back only its shown part', async () => {
    const context = setup();
    const replayed = await replay(context);

    const range = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_3,
      1,
    );
    expect(range.currentChallenge?.contentItemIds).toEqual(['q1']);
  });

  it('an older Match: a fixed deck the history knows nothing of is «غير متاح»', async () => {
    const context = setup();
    const replayed = await replay(context);

    const refused = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_4,
      2,
    ).catch((error) => error);

    expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
  });

  it('a Match stored with empty shown lists: the no-repeat history answers, exactly as for an older one', async () => {
    const source = finishedMatch(OLD_SESSION);
    const context = setup({
      source: {
        ...source,
        challengeResults: source.challengeResults.map((entry) => ({
          ...entry,
          presentedContentItemIds: entry.presentedContentItemIds ?? [],
        })),
      },
    });

    const replayed = await replay(context);

    const shownAt = (
      occurrenceIndex: number,
      slotKey: WorldChallengeSlotKey,
      challengeTypeId: string,
    ) =>
      replayed.replayRecordFor({ occurrenceIndex, slotKey, challengeTypeId })
        ?.presentedContentItemIds;
    expect(shownAt(1, WorldChallengeSlotKey.SLOT_2, 'type-ryo')).toEqual([
      'o1',
      'o2',
      'o3',
    ]);
    expect(shownAt(1, WorldChallengeSlotKey.SLOT_3, 'type-range')).toEqual([
      'q1',
    ]);
    // A recorded list is never second-guessed, and an unknown one stays empty.
    expect(shownAt(2, WorldChallengeSlotKey.SLOT_3, 'type-range')).toEqual([
      'b1',
      'b2',
    ]);
    const refused = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_4,
      2,
    ).catch((error) => error);
    expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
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
    const context = setup({ stopped: ['p2'] });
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

    expect([...state.short].sort()).toEqual(NOTHING_TO_REPLAY);
    expect(state.spent.size).toBe(0);
    expect(context.calls.select).toBe(0);
  });

  it('a stopped question the original never showed closes nothing: the deck is open on the board and launches', async () => {
    // Occurrence 2, slot_3 drew b1–b5 and boomed on b2.
    const context = setup({ stopped: ['b4'] });
    const replayed = await replay(context);

    expect(await unavailableOn(context, replayed)).toEqual(NOTHING_TO_REPLAY);
    const launched = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_3,
      2,
    );
    expect(launched.currentChallenge?.contentItemIds).toEqual(['b1', 'b2']);
  });

  it('a stopped question the original showed makes its deck «غير متاح», on the board and at launch', async () => {
    const context = setup({ stopped: ['b2'] });
    const replayed = await replay(context);

    expect(await unavailableOn(context, replayed)).toEqual(
      [...NOTHING_TO_REPLAY, '2#slot_3'].sort(),
    );
    const refused = await launchPosition(
      context,
      replayed,
      WorldChallengeSlotKey.SLOT_3,
      2,
    ).catch((error) => error);
    expect(codeOf(refused)).toBe('MATCH_REPLAY_POSITION_UNAVAILABLE');
  });

  it('the Match itself refuses to bind anything its source did not play', async () => {
    const context = setup();
    const replayed = await replay(context);

    const bind =
      (slotKey: WorldChallengeSlotKey, ids: string[], occurrenceIndex = 0) =>
      () =>
        replayed.launchChallenge({
          commandId: `bind-${slotKey}`,
          now,
          occurrenceIndex,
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
    // Drawn for that position but never shown is as new as the catalogue.
    expect(bind(WorldChallengeSlotKey.SLOT_3, ['b1', 'b2', 'b3'], 2)).toThrow(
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

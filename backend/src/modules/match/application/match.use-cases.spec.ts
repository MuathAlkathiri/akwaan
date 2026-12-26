import { LiveGameSessionRepository } from '../../live-game-sessions/domain/live-game-session.repository';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { SCORING_RULE_IDS } from '../../scoring/domain/scoring-rule';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { ConfiguredWorldOccurrence } from '../domain/configured-world-occurrence';
import { Match, MatchState } from '../domain/match';
import {
  MatchDomainError,
  MatchScopeContentShortError,
} from '../domain/match.errors';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchStage,
  MatchStatus,
} from '../domain/match.constants';
import { MatchRepository } from '../persistence/match.repository';
import { MatchConcurrencyError } from '../persistence/mongoose-match.repository';
import {
  ChallengeLauncherRegistry,
  MatchChallengeLauncher,
} from './challenge-launcher.registry';
import {
  MATCH_CHANGED_EVENT,
  MatchTransitionNotifier,
} from './match-transition.notifier';
import {
  CreateSessionJoinAccess,
  GetSessionJoinAccess,
} from '../../live-game-sessions/application/live-session-join-access.use-cases';
import { MatchChallengeReadinessService } from './match-challenge-readiness.service';
import {
  MatchContentAvailability,
  PositionContentState,
} from './match-content-availability.service';
import { MatchContentPool } from './match-content-pool.service';
import { MatchContentSelector } from './match-content-selection.service';
import { ContentExposureService } from './content-exposure.service';
import { MatchWorldCatalog } from './match-world.catalog';
import { MatchUseCases } from './match.use-cases';
import { UnifiedMatchSetupValidator } from './unified-match-setup.validator';
import { unifiedMatchBoardPolicy } from '../domain/unified-match-board.policy';
import { unifiedMatchSetupPolicy } from '../domain/unified-match-setup.policy';

const SESSION_ID = 'live-session-1';
const CONTROLLER = 'host-1';
const WORLD_ID = 'world-1';
const RYO = 'read-your-opponent';
const scoring = new ScoringService(new ScoringRuleRegistry());

const launcher = (): MatchChallengeLauncher => ({
  key: RYO,
  launchRequirements: { contentItemCount: 3, requiresPhones: false },
  supports: (input) => input.challengeTypeSlug === RYO,
  validateLaunch: () => Promise.resolve(),
  launch: () => Promise.resolve({ runtimeId: 'runtime-1' }),
  detectTerminal: () => false,
  buildCompletionSummary: () => ({ challengeKey: RYO, details: {} }),
});

describe('MatchUseCases transitions', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const setup = (
    options: {
      conflict?: boolean;
      scoreResult?: ReturnType<typeof scoring.restoreEvents>;
      sessionStatus?: string;
      /** False makes the ledger refuse, as an empty balance would. */
      tokenCharged?: boolean;
      /** What the setup content check says about the picked Scopes. */
      setupCheck?: (
        ownerAccountId: string,
        checked: ConfiguredWorldOccurrence[],
      ) => Promise<void>;
      /** Open positions with no questions to play, as the board reads them. */
      contentState?: PositionContentState;
      /** Refuses a setup on its nth check, as a World edited meanwhile would. */
      poolCheck?: (scopeIds: string[]) => Promise<void>;
      /** Which Worlds the creation fence was taken for, in order. */
      fenced?: string[][];
      /** Every spend the ledger was asked for. */
      spent?: string[];
      /** What each launch told the content draw. */
      draws?: Array<{ playedChallenges?: readonly (readonly string[])[] }>;
    } = {},
  ) => {
    let stored: MatchState | null = null;
    const published: Array<{
      event: string;
      payload: Record<string, unknown>;
    }> = [];
    const load = () => {
      if (!stored) return null;
      const state = structuredClone(stored);
      return Match.restore(state, scoring.restoreEvents(state.scoreEvents));
    };
    const matches: MatchRepository = {
      create: (match) => {
        stored = match.serialize();
        return Promise.resolve();
      },
      findById: () => Promise.resolve(load()),
      // Like the real query: a finished Match is no longer "active".
      findActiveBySessionId: () => {
        const match = load();
        return Promise.resolve(
          match?.status === MatchStatus.COMPLETED ? null : match,
        );
      },
      findLatestBySessionId: () => Promise.resolve(load()),
      findAwaitingConvergence: () => Promise.resolve([]),
      findListPageBySessionIds: () =>
        Promise.resolve({ active: [], completed: [], completedTotal: 0 }),
      save: (match, expectedRevision) => {
        if (options.conflict)
          return Promise.reject(new MatchConcurrencyError());
        if (!stored || stored.revision !== expectedRevision) {
          return Promise.reject(new MatchConcurrencyError());
        }
        stored = match.serialize();
        return Promise.resolve();
      },
    };
    const sessions = {
      findById: () =>
        Promise.resolve({
          controllerActorId: CONTROLLER,
          serialize: () => ({
            status: options.sessionStatus ?? 'active',
            teams: [
              { id: 'team-alpha', name: 'ألفا', active: true },
              { id: 'team-beta', name: 'بيتا', active: true },
            ],
          }),
        }),
    } as unknown as LiveGameSessionRepository;
    // A valid unified board needs all four positions in every occurrence.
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
    launchers.register(launcher());
    // World Content eligibility is proven in its own tests; these assert the
    // transitions, so the pool simply accepts what it is given.
    const contentPool = {
      assertOccurrencePool: (input: { scopeIds: string[] }) =>
        options.poolCheck?.(input.scopeIds) ?? Promise.resolve(),
    } as unknown as MatchContentPool;
    const useCases = new MatchUseCases(
      matches,
      sessions,
      { now: () => now },
      worlds,
      launchers,
      new MatchTransitionNotifier({
        publish: () => undefined,
        publishEvent: (_sessionId, event, payload) =>
          published.push({ event, payload }),
      }),
      contentPool,
      new UnifiedMatchSetupValidator(
        worlds,
        contentPool,
        unifiedMatchSetupPolicy,
        unifiedMatchBoardPolicy,
      ),
      // Server-side content selection has its own tests; these assert transitions.
      {
        select: (
          input: NonNullable<typeof options.draws>[number],
        ): Promise<string[]> => {
          options.draws?.push(input);
          return Promise.resolve(['i1', 'i2', 'i3']);
        },
      } as unknown as MatchContentSelector,
      // The exposure ledger has its own suites; a draw that always wins its
      // reservation keeps these assertions about the Match transitions.
      {
        reserve: (_scope: unknown, ids: string[]) =>
          Promise.resolve({ claimed: ids, lost: [] }),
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
      {
        score: () => options.scoreResult ?? [],
      } as unknown as ScoringService,
      // World artwork has its own suites; a World with no backdrop is the
      // state these transition assertions already assume.
      {
        questionBackdropFor: () =>
          Promise.resolve({ asset: null, defects: [] }),
      } as unknown as import('../../world-content/application/world-presentation.service').WorldPresentationService,
      // Tokens have their own suites. An account that can always afford the
      // Match keeps these assertions about the Match's own transitions; the
      // one that cannot is asserted here too, with a ledger that refuses.
      {
        spendForMatch: ({ matchId }: { matchId: string }) => {
          options.spent?.push(matchId);
          return Promise.resolve(
            options.tokenCharged === false
              ? { charged: false }
              : { charged: true, balanceAfter: 9 },
          );
        },
      } as unknown as import('../../entitlements/application/token-ledger.service').TokenLedgerService,
      {
        claimFreeMatch: () => Promise.resolve(false),
      } as unknown as import('../../entitlements/application/launch-campaign.service').LaunchCampaignService,
      options.fenced
        ? ({
            run: (
              worldIds: string[],
              work: (session: unknown) => Promise<void>,
            ) => {
              options.fenced!.push(worldIds);
              return work({});
            },
          } as unknown as import('./match-creation.fence').MatchCreationFence)
        : undefined,
      options.contentState
        ? ({
            positionContentState: () => Promise.resolve(options.contentState),
          } as unknown as MatchContentAvailability)
        : undefined,
      {
        assertOccurrences: (
          ownerAccountId: string,
          checked: ConfiguredWorldOccurrence[],
        ) => options.setupCheck?.(ownerAccountId, checked) ?? Promise.resolve(),
      } as unknown as import('./match-setup-content-check.service').MatchSetupContentCheck,
    );
    return { useCases, published, current: load, matches };
  };

  const command = (commandId: string, expectedMatchRevision: number) => ({
    sessionId: SESSION_ID,
    actorId: CONTROLLER,
    commandId,
    expectedMatchRevision,
  });

  const reasons = (
    published: Array<{ payload: Record<string, unknown> }>,
  ): unknown[] => published.map((entry) => entry.payload.reason);

  /** Three occurrences of the same World, each with its own four Scopes. */
  const occurrences = () =>
    [0, 1, 2].map((index) => ({
      occurrenceIndex: index,
      worldId: WORLD_ID,
      selectedScopeIds: ['s1', 's2', 's3', 's4'].map(
        (scope) => `${scope}-${index}`,
      ),
    }));

  /** Creates a fully configured Match, the only way a Match is created now. */
  const createUnified = async (context: ReturnType<typeof setup>) => {
    const { useCases } = context;
    return useCases.createUnified({
      sessionId: SESSION_ID,
      actorId: CONTROLLER,
      occurrences: occurrences(),
    });
  };

  const launch = (
    context: ReturnType<typeof setup>,
    commandId: string,
    expectedMatchRevision: number,
    slotKey: WorldChallengeSlotKey = WorldChallengeSlotKey.SLOT_2,
  ) =>
    context.useCases.launchUnifiedChallenge({
      ...command(commandId, expectedMatchRevision),
      occurrenceIndex: 0,
      slotKey,
    });

  it('tells the draw what the earlier challenges of this World asked', async () => {
    const draws: Array<{ playedChallenges?: readonly (readonly string[])[] }> =
      [];
    const context = setup({ draws });
    await createUnified(context);
    await launch(context, 'launch-1', 0);
    const match = context.current()!;
    const revision = match.revision;
    match.completeChallenge({
      commandId: 'complete-1',
      now,
      runtimeId: match.currentChallenge!.runtimeId,
      events: [],
      presentedContentItemIds: ['i1', 'i2'],
    });
    match.continueFromChallengeResult({ commandId: 'continue-1', now });
    await context.matches.save(match, revision);
    await launch(
      context,
      'launch-2',
      match.revision,
      WorldChallengeSlotKey.SLOT_3,
    );

    expect(draws.map((draw) => draw.playedChallenges)).toEqual([
      [],
      [['i1', 'i2']],
    ]);
  });

  it('leaves no Match behind when there is no token to pay for it', async () => {
    // The charge and the insert share one transaction, so a refused balance
    // must leave nothing: no Match, and nothing announced to the room.
    const context = setup({ tokenCharged: false });

    const refused = await createUnified(context).catch((error) => error);
    expect((refused as MatchDomainError).getResponse()).toMatchObject({
      code: 'MATCH_TOKEN_REQUIRED',
    });
    expect(context.current()).toBeNull();
    expect(context.published).toHaveLength(0);
  });

  it('refuses four Scopes that cannot fill the board for this account, and leaves nothing behind', async () => {
    // The same check the setup screen runs before Continue; a client that
    // skipped it (or «قيم جديد بنفس اللاعبين» from a stale draft) is refused here.
    const checkedFor: string[] = [];
    const context = setup({
      setupCheck: (ownerAccountId) => {
        checkedFor.push(ownerAccountId);
        return Promise.reject(
          new MatchScopeContentShortError(0, {
            slotKey: 'slot_2',
            challengeTypeSlug: 'moving-xo',
            challengeName: 'إكس أو',
            scopeId: 'scope-illusions',
            scopeName: 'الخدع البصرية',
            unseen: 1,
            message: 'نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني',
          }),
        );
      },
    });

    const refused = await createUnified(context).catch((error) => error);
    expect(
      (refused as MatchScopeContentShortError).getResponse(),
    ).toMatchObject({
      code: 'MATCH_SCOPE_CONTENT_SHORT',
      details: { scopeId: 'scope-illusions' },
    });
    expect(checkedFor).toEqual([CONTROLLER]);
    expect(context.current()).toBeNull();
    expect(context.published).toHaveLength(0);
  });

  it('announces every authoritative Match change on one channel', async () => {
    const context = setup();

    const created = await createUnified(context);
    const launched = await launch(context, 'launch', created.revision);

    expect(launched.stage).toBe(MatchStage.CHALLENGE);
    expect(
      context.published.every((entry) => entry.event === MATCH_CHANGED_EVENT),
    ).toBe(true);
    expect(reasons(context.published)).toEqual([
      'created',
      'challenge-launched',
    ]);
  });

  it('carries the new authoritative revision and stage, and nothing private', async () => {
    const context = setup();
    const created = await createUnified(context);

    const last = context.published.at(-1)!;
    expect(last.payload).toEqual({
      matchId: created.id,
      matchRevision: created.revision,
      stage: MatchStage.BOARD,
      status: created.status,
      reason: 'created',
    });
    expect(JSON.stringify(context.published)).not.toContain('contentItem');
  });

  it('announces a launched challenge once it is bound and stored', async () => {
    const context = setup();
    const created = await createUnified(context);
    const before = context.published.length;

    const launched = await launch(context, 'launch', created.revision);

    expect(context.published).toHaveLength(before + 1);
    expect(context.published.at(-1)!.payload).toMatchObject({
      matchRevision: launched.revision,
      stage: MatchStage.CHALLENGE,
      reason: 'challenge-launched',
    });
  });

  describe('a board left with positions nobody can play (owner, 2026-12-16)', () => {
    /** Every position but the one that is played, plus any left open. */
    const restExcept = (...open: string[]) =>
      [0, 1, 2]
        .flatMap((occurrenceIndex) =>
          MATCH_SLOT_ORDER.map((slotKey) => `${occurrenceIndex}#${slotKey}`),
        )
        .filter((key) => ![`0#slot_2`, ...open].includes(key));

    const playOne = async (contentState: PositionContentState) => {
      const context = setup({ contentState });
      const created = await createUnified(context);
      const first = created.selectingTeamId;
      const launched = await launch(context, 'launch', created.revision);
      // Reconciliation records a finished challenge; here it is done by hand.
      const match = context.current()!;
      match.completeChallenge({
        commandId: 'complete',
        now,
        runtimeId: 'runtime-1',
        events: [],
      });
      await context.matches.save(match, launched.revision);
      const after = await context.useCases.continueFromChallengeResult(
        command('continue', match.revision),
      );
      return { after, first };
    };

    it('ends the Match when only «غير متاح» positions remain', async () => {
      const { after } = await playOne({
        spent: new Set(),
        short: new Set(restExcept()),
      });
      expect(after.stage).toBe(MatchStage.MATCH_COMPLETE);
      expect(after.status).toBe(MatchStatus.COMPLETED);
      // Nothing is invented for the ones that could not be played.
      expect(after.challengeResults).toHaveLength(1);
    });

    it('ends it when the rest is a mix of «غير متاح» and «خلّصتوها»', async () => {
      const [spent, ...short] = restExcept();
      const { after } = await playOne({
        spent: new Set([spent]),
        short: new Set(short),
      });
      expect(after.stage).toBe(MatchStage.MATCH_COMPLETE);
    });

    it('returns to the board, with the turn passed, while one is still playable', async () => {
      const { after, first } = await playOne({
        spent: new Set(),
        short: new Set(restExcept('2#slot_4')),
      });
      expect(after.stage).toBe(MatchStage.BOARD);
      expect(after.status).toBe(MatchStatus.ACTIVE);
      expect(after.selectingTeamId).not.toBe(first);
    });
  });

  describe('the host button after the server finished the Match (owner, 2026-12-21)', () => {
    /** The last challenge recorded and the Match finished, as reconciliation does. */
    const finishedOnLastResult = async () => {
      const others = [0, 1, 2]
        .flatMap((occurrenceIndex) =>
          MATCH_SLOT_ORDER.map((slotKey) => `${occurrenceIndex}#${slotKey}`),
        )
        .filter((key) => key !== '0#slot_2');
      const context = setup({
        contentState: { spent: new Set(), short: new Set(others) },
      });
      const created = await createUnified(context);
      const launched = await launch(context, 'launch', created.revision);
      const match = context.current()!;
      match.completeChallenge({
        commandId: 'complete',
        now,
        runtimeId: 'runtime-1',
        events: [],
      });
      match.finishIfBoardComplete({
        commandId: 'finish',
        now,
        unplayablePositionKeys: new Set(others),
      });
      await context.matches.save(match, launched.revision);
      return { context, match: context.current()! };
    };

    it('only takes the room to the end screen', async () => {
      const { context, match } = await finishedOnLastResult();
      expect(match.status).toBe(MatchStatus.COMPLETED);
      expect(match.stage).toBe(MatchStage.CHALLENGE_RESULT);
      const completedAt = match.serialize().completedAt;

      const after = await context.useCases.continueFromChallengeResult(
        command('continue', match.revision),
      );

      expect(after.stage).toBe(MatchStage.MATCH_COMPLETE);
      expect(after.status).toBe(MatchStatus.COMPLETED);
      expect(context.current()!.serialize().completedAt).toEqual(completedAt);
      expect(reasons(context.published).at(-1)).toBe('match-completed');
    });

    it('treats a repeated press as a replay, not an error', async () => {
      const { context, match } = await finishedOnLastResult();
      await context.useCases.continueFromChallengeResult(
        command('continue', match.revision),
      );
      const stored = context.current()!;

      const again = await context.useCases.continueFromChallengeResult(
        command('continue', stored.revision),
      );

      expect(again.stage).toBe(MatchStage.MATCH_COMPLETE);
      expect(context.current()!.revision).toBe(stored.revision);
      // A new press on the end screen is still refused.
      await expect(
        context.useCases.continueFromChallengeResult(
          command('continue-2', stored.revision),
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'MATCH_STAGE_INVALID' }),
      });
    });

    it('refuses any other command on the finished Match', async () => {
      const { context, match } = await finishedOnLastResult();
      await expect(
        context.useCases.switchBoardTurn(command('switch', match.revision)),
      ).rejects.toThrow('This live session has no match in progress');
    });
  });

  describe('idle-board recovery controls', () => {
    it('arms the selecting team Double, persists it, and announces it', async () => {
      const context = setup();
      const created = await createUnified(context);
      const owner = created.selectingTeamId!;
      const before = context.published.length;

      const after = await context.useCases.armBoardDouble({
        ...command('arm-double', created.revision),
        teamId: owner,
      });

      expect(after.teamDoubles).toContainEqual(
        expect.objectContaining({ teamId: owner, status: 'armed' }),
      );
      expect(context.published).toHaveLength(before + 1);
      expect(context.published.at(-1)!.payload).toMatchObject({
        reason: 'double-updated',
      });
      // Reconnect reads the same authoritative state; the token stays armed.
      expect(context.current()!.teamDoubles).toContainEqual(
        expect.objectContaining({ teamId: owner, status: 'armed' }),
      );
    });

    it('refuses to arm the Double of the team that does not own the turn', async () => {
      const context = setup();
      const created = await createUnified(context);
      const other = created.teams.find(
        (team) => team.id !== created.selectingTeamId,
      )!.id;

      await expect(
        context.useCases.armBoardDouble({
          ...command('arm-wrong', created.revision),
          teamId: other,
        }),
      ).rejects.toBeInstanceOf(MatchDomainError);
    });

    it('switches the authoritative selecting team and announces it', async () => {
      const context = setup();
      const created = await createUnified(context);
      const owner = created.selectingTeamId!;

      const after = await context.useCases.switchBoardTurn(
        command('switch-turn', created.revision),
      );

      expect(after.selectingTeamId).not.toBe(owner);
      expect(context.published.at(-1)!.payload).toMatchObject({
        reason: 'turn-switched',
      });
      // Persisted: a reload reflects the switched team.
      expect(context.current()!.selectingTeamId).toBe(after.selectingTeamId);
    });

    it('applies a signed correction through the ledger, persists it, and is idempotent', async () => {
      const context = setup({
        scoreResult: scoring.restoreEvents([
          {
            id: 'manual:score-cmd:0',
            matchId: 'match',
            teamId: 'team-alpha',
            challengeSessionId: 'manual:score-cmd',
            scoringRuleId: SCORING_RULE_IDS.MANUAL_CORRECTION,
            delta: 1,
            reason: 'manual-correction',
            createdAt: now.toISOString(),
          },
        ]),
      });
      const created = await createUnified(context);

      const after = await context.useCases.adjustManualScore({
        ...command('score-cmd', created.revision),
        teamId: 'team-alpha',
        delta: 1,
      });
      expect(after.teamScore('team-alpha')).toEqual(
        expect.objectContaining({ signedTotal: 1, displayTotal: 1 }),
      );
      expect(context.published.at(-1)!.payload).toMatchObject({
        reason: 'score-corrected',
      });

      // A replayed command changes nothing — no double count, no second event.
      const publishedBefore = context.published.length;
      const replayed = await context.useCases.adjustManualScore({
        ...command('score-cmd', after.revision),
        teamId: 'team-alpha',
        delta: 1,
      });
      expect(replayed.teamScore('team-alpha')).toEqual(
        expect.objectContaining({ signedTotal: 1 }),
      );
      expect(context.published).toHaveLength(publishedBefore);
    });
  });

  it('says nothing when a command is a replay', async () => {
    const context = setup();
    const created = await createUnified(context);
    const launched = await launch(context, 'launch', created.revision);
    const before = context.published.length;

    const replay = await launch(context, 'launch', launched.revision);

    expect(replay.revision).toBe(launched.revision);
    expect(context.published).toHaveLength(before);
  });

  it('says nothing when the client acted on a stale revision', async () => {
    const context = setup();
    const created = await createUnified(context);
    await launch(context, 'launch', created.revision);
    const before = context.published.length;

    await expect(
      launch(context, 'launch-2', created.revision),
    ).rejects.toMatchObject({ response: { code: 'MATCH_STALE_REVISION' } });
    expect(context.published).toHaveLength(before);
  });

  it('says nothing when the save itself fails', async () => {
    const conflicted = setup({ conflict: true });
    await createUnified(conflicted);
    const before = conflicted.published.length;

    await expect(launch(conflicted, 'launch', 0)).rejects.toMatchObject({
      response: { code: 'MATCH_CONCURRENT_MODIFICATION' },
    });
    expect(conflicted.published).toHaveLength(before);
  });

  it('refuses a caller who is not the session controller', async () => {
    const context = setup();

    await expect(
      context.useCases.createUnified({
        sessionId: SESSION_ID,
        actorId: 'someone',
        occurrences: occurrences(),
      }),
    ).rejects.toMatchObject({ response: { code: 'MATCH_FORBIDDEN' } });
    expect(context.published).toEqual([]);
  });

  describe('the session a Match is configured in', () => {
    // Setup creates the room and configures its Match before anyone has
    // joined; the host then waits in the lobby. Requiring an active session
    // here is what made the lobby unreachable from setup.
    it('configures a Match while the room is still waiting for players', async () => {
      const context = setup({ sessionStatus: 'waiting' });

      const created = await createUnified(context);

      expect(created.serialize().teams).toEqual([
        { id: 'team-alpha', name: 'ألفا' },
        { id: 'team-beta', name: 'بيتا' },
      ]);
      expect(context.current()).not.toBeNull();
    });

    it.each(['ready', 'active'])(
      'configures a Match in a %s session',
      async (sessionStatus) => {
        const context = setup({ sessionStatus });
        await expect(createUnified(context)).resolves.toBeDefined();
      },
    );

    it.each(['cancelled', 'finished', 'expired', 'paused'])(
      'refuses a %s session and stores nothing',
      async (sessionStatus) => {
        const context = setup({ sessionStatus });

        await expect(createUnified(context)).rejects.toMatchObject({
          response: { code: 'SESSION_NOT_ACTIVE' },
        });
        expect(context.current()).toBeNull();
        expect(context.published).toEqual([]);
      },
    );
  });

  // Owner, 2026-12-25: Scopes are chosen in the room, not when a World is picked.
  describe('changing the Scopes of one World in the room', () => {
    const NEW = ['n1', 'n2', 'n3', 'n4'];
    const change = (
      context: ReturnType<typeof setup>,
      overrides: Partial<{
        actorId: string;
        commandId: string;
        expectedMatchRevision: number;
        occurrenceIndex: number;
        selectedScopeIds: string[];
      }> = {},
    ) =>
      context.useCases.changeOccurrenceScopes({
        ...command('change', 0),
        occurrenceIndex: 1,
        selectedScopeIds: NEW,
        ...overrides,
      });
    const scopesOf = (context: ReturnType<typeof setup>) =>
      context
        .current()!
        .occurrences.map((occurrence) => occurrence.selectedScopeIds);

    it('replaces that World alone, tells every screen, and charges nothing', async () => {
      const spent: string[] = [];
      const context = setup({ sessionStatus: 'waiting', spent });
      const created = await createUnified(context);
      const before = scopesOf(context);

      const changed = await change(context);

      expect(scopesOf(context)).toEqual([before[0], NEW, before[2]]);
      expect(changed.revision).toBe(created.revision + 1);
      expect(changed.stage).toBe(MatchStage.BOARD);
      expect(changed.selectingTeamId).toBe(created.selectingTeamId);
      expect(reasons(context.published)).toEqual(['created', 'scopes-changed']);
      expect(spent).toEqual([created.id]);
    });

    it('gives the same answer to a resent command, even with the old revision', async () => {
      const context = setup({ sessionStatus: 'waiting' });
      await createUnified(context);
      const first = await change(context);

      const again = await change(context, {
        selectedScopeIds: ['x1', 'x2', 'x3', 'x4'],
      });

      expect(again.revision).toBe(first.revision);
      expect(scopesOf(context)[1]).toEqual(NEW);
      expect(reasons(context.published)).toEqual(['created', 'scopes-changed']);
    });

    const refused = async (
      context: ReturnType<typeof setup>,
      code: string,
      overrides: Parameters<typeof change>[1] = {},
    ) => {
      const before = scopesOf(context);
      const announced = context.published.length;
      await expect(change(context, overrides)).rejects.toMatchObject({
        response: { code },
      });
      expect(scopesOf(context)).toEqual(before);
      expect(context.published).toHaveLength(announced);
    };

    it('refuses anybody but the controller of the room', async () => {
      const context = setup({ sessionStatus: 'waiting' });
      await createUnified(context);
      await refused(context, 'MATCH_FORBIDDEN', { actorId: 'someone' });
    });

    it('refuses a change made on an older picture of the Match', async () => {
      const context = setup({ sessionStatus: 'waiting' });
      await createUnified(context);
      await refused(context, 'MATCH_STALE_REVISION', {
        expectedMatchRevision: 7,
      });
    });

    it.each(['active', 'paused', 'finished', 'cancelled', 'expired'])(
      'refuses once the room is %s',
      async (status) => {
        const options = { sessionStatus: 'waiting' };
        const context = setup(options);
        await createUnified(context);
        options.sessionStatus = status;
        await refused(context, 'MATCH_SCOPES_LOCKED');
      },
    );

    it('refuses four Scopes this account has used up, and checks only that World', async () => {
      const checks: Array<[string, ConfiguredWorldOccurrence[]]> = [];
      let short = false;
      const context = setup({
        sessionStatus: 'waiting',
        setupCheck: (owner, checked) => {
          checks.push([owner, checked]);
          return short
            ? Promise.reject(
                new MatchScopeContentShortError(1, {
                  slotKey: 'slot_2',
                  challengeTypeSlug: 'moving-xo',
                  challengeName: 'إكس أو',
                  scopeId: 'n1',
                  scopeName: 'الخدع البصرية',
                  unseen: 1,
                  message:
                    'نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني',
                }),
              )
            : Promise.resolve();
        },
      });
      await createUnified(context);
      short = true;

      await refused(context, 'MATCH_SCOPE_CONTENT_SHORT');
      expect(checks.at(-1)).toEqual([
        CONTROLLER,
        [{ occurrenceIndex: 1, worldId: WORLD_ID, selectedScopeIds: NEW }],
      ]);
    });

    it('refuses what creation refuses: a wrong count, a repeat, another World', async () => {
      const context = setup({
        sessionStatus: 'waiting',
        poolCheck: (scopeIds) =>
          scopeIds.includes('foreign')
            ? Promise.reject(
                new MatchDomainError('SCOPE_NOT_IN_OCCURRENCE_WORLD', 'no'),
              )
            : Promise.resolve(),
      });
      await createUnified(context);
      await refused(context, 'SCOPE_SELECTION_COUNT_INVALID', {
        selectedScopeIds: NEW.slice(0, 3),
      });
      await refused(context, 'SCOPE_SELECTION_DUPLICATED', {
        selectedScopeIds: ['n1', 'n1', 'n2', 'n3'],
      });
      await refused(context, 'SCOPE_NOT_IN_OCCURRENCE_WORLD', {
        selectedScopeIds: ['n1', 'n2', 'n3', 'foreign'],
      });
      await refused(context, 'MATCH_OCCURRENCE_NOT_FOUND', {
        occurrenceIndex: 5,
      });
    });

    it('validates again inside the fence of that World', async () => {
      const fenced: string[][] = [];
      let checks = 0;
      const context = setup({
        sessionStatus: 'waiting',
        fenced,
        // Deleted between the first check and the fence.
        poolCheck: (scopeIds) =>
          scopeIds === undefined || !scopeIds.includes('n1') || ++checks === 1
            ? Promise.resolve()
            : Promise.reject(
                new MatchDomainError('SCOPE_NOT_IN_OCCURRENCE_WORLD', 'gone'),
              ),
      });
      await createUnified(context);

      await refused(context, 'SCOPE_NOT_IN_OCCURRENCE_WORLD');
      expect(fenced).toEqual([[WORLD_ID], [WORLD_ID]]);
    });
  });
});

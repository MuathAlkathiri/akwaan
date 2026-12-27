import { LiveGameSessionRepository } from '../../live-game-sessions/domain/live-game-session.repository';
import { LiveSessionActor } from '../../live-game-sessions/application/live-session-actor';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { Match, MatchState } from '../domain/match';
import {
  MATCH_SLOT_ORDER,
  MatchSlotLaunchability,
  MatchStage,
} from '../domain/match.constants';
import { MatchRepository } from '../persistence/match.repository';
import { MatchConcurrencyError } from '../persistence/mongoose-match.repository';
import {
  ChallengeLauncherRegistry,
  MatchChallengeLaunchContext,
  MatchChallengeLauncher,
} from './challenge-launcher.registry';
import { BombChallengeLauncher } from './bomb-challenge.launcher';
import { ClosestChallengeLauncher } from './closest-challenge.launcher';
import { ComboChallengeLauncher } from './combo-challenge.launcher';
import { FirstNoteChallengeLauncher } from './first-note-challenge.launcher';
import { MarhalaChallengeLauncher } from './marhala-challenge.launcher';
import { StartClosestGameplay } from '../../live-game-sessions/application/start-closest-gameplay.use-case';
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
import { matchPicker } from './match-picker';

/**
 * Choosing — and starting — the next challenge from a phone (batch 2).
 *
 * The picker is the picking team's connected captain, else its players in
 * turn, one pick each. Only the picker may pick or start; the big screen's
 * own board and Start stay as they were. Two phones pressing at once produce
 * one preflight and one launch.
 */
const SESSION_ID = 'live-session-1';
const CONTROLLER = 'host-1';
const WORLD_ID = 'world-1';
const RYO = 'read-your-opponent';
const ALPHA = 'team-alpha';
const BETA = 'team-beta';
const scoring = new ScoringService(new ScoringRuleRegistry());
const now = new Date('2026-01-01T00:00:00.000Z');

interface Roster {
  /** Players per team in join order. */
  alpha: string[];
  beta: string[];
  disconnected: string[];
  captains: Partial<Record<string, string>>;
}

const phone = (participantId: string): LiveSessionActor => ({
  kind: 'participant',
  actorId: `actor-${participantId}`,
  sessionId: SESSION_ID,
  participantId,
  role: 'team-player',
  credentialVersion: 1,
});

function setup(initial: Partial<Roster> = {}) {
  const roster: Roster = {
    alpha: ['a1', 'a2', 'a3'],
    beta: ['b1', 'b2'],
    disconnected: [],
    captains: {},
    ...initial,
  };
  let stored: MatchState | null = null;
  let launches = 0;
  const launchContexts: MatchChallengeLaunchContext[] = [];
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
    findActiveBySessionId: () => Promise.resolve(load()),
    findLatestBySessionId: () => Promise.resolve(load()),
    findAwaitingConvergence: () => Promise.resolve([]),
    findListPageBySessionIds: () =>
      Promise.resolve({ active: [], completed: [], completedTotal: 0 }),
    save: async (match, expectedRevision) => {
      // A real round trip, so two presses really do interleave.
      await new Promise((resolve) => setImmediate(resolve));
      if (!stored || stored.revision !== expectedRevision) {
        throw new MatchConcurrencyError();
      }
      stored = match.serialize();
    },
  };
  const sessionState = () => ({
    status: 'active',
    controllerActorId: CONTROLLER,
    teams: [
      {
        id: ALPHA,
        name: 'ألفا',
        active: true,
        captainParticipantId: roster.captains[ALPHA],
      },
      {
        id: BETA,
        name: 'بيتا',
        active: true,
        captainParticipantId: roster.captains[BETA],
      },
    ],
    participants: [
      { id: 'host-p', role: 'controller', connected: true, displayName: 'h' },
      ...[
        ...roster.alpha.map((id) => [id, ALPHA]),
        ...roster.beta.map((id) => [id, BETA]),
      ].map(([id, teamId]) => ({
        id,
        displayName: id,
        role: 'team-player',
        teamId,
        connected: !roster.disconnected.includes(id),
        credentialVersion: 1,
      })),
    ],
  });
  const sessions = {
    findById: () =>
      Promise.resolve({
        controllerActorId: CONTROLLER,
        revision: 1,
        serialize: sessionState,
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
  const launcher: MatchChallengeLauncher = {
    key: RYO,
    launchRequirements: { contentItemCount: 3, requiresPhones: false },
    supports: (input) => input.challengeTypeSlug === RYO,
    validateLaunch: () => Promise.resolve(),
    launch: async (context) => {
      launches += 1;
      launchContexts.push(context);
      await new Promise((resolve) => setImmediate(resolve));
      return { runtimeId: `runtime-${launches}` };
    },
    detectTerminal: () => false,
    buildCompletionSummary: () => ({ challengeKey: RYO, details: {} }),
  };
  const launchers = new ChallengeLauncherRegistry();
  launchers.register(launcher);
  const contentPool = {
    assertOccurrencePool: () => Promise.resolve(),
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
      select: () => Promise.resolve(['i1', 'i2', 'i3']),
    } as unknown as MatchContentSelector,
    {
      reserve: (_scope: unknown, ids: string[]) =>
        Promise.resolve({ claimed: ids, lost: [] }),
      recordPresented: () => Promise.resolve(0),
      releaseUnseen: () => Promise.resolve(0),
    } as unknown as ContentExposureService,
    new MatchChallengeReadinessService(),
    { execute: () => Promise.resolve(null) } as unknown as GetSessionJoinAccess,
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
      questionBackdropFor: () => Promise.resolve({ asset: null, defects: [] }),
    } as unknown as import('../../world-content/application/world-presentation.service').WorldPresentationService,
    {
      spendForMatch: () => Promise.resolve({ charged: true, balanceAfter: 9 }),
    } as unknown as import('../../entitlements/application/token-ledger.service').TokenLedgerService,
    {
      claimFreeMatch: () => Promise.resolve(false),
    } as unknown as import('../../entitlements/application/launch-campaign.service').LaunchCampaignService,
    undefined,
    undefined,
    {
      assertOccurrences: () => Promise.resolve(),
    } as unknown as import('./match-setup-content-check.service').MatchSetupContentCheck,
  );

  const h = {
    useCases,
    roster,
    current: () => load()!,
    get launches() {
      return launches;
    },
    launchContexts,
    picker: () => matchPicker(load()!, sessionState()).picker,
    async create(): Promise<Match> {
      return useCases.createUnified({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        occurrences: [0, 1, 2].map((index) => ({
          occurrenceIndex: index,
          worldId: WORLD_ID,
          selectedScopeIds: ['s1', 's2', 's3', 's4'].map(
            (scope) => `${scope}-${index}`,
          ),
        })),
      });
    },
    /** Records the running challenge as finished, as reconciliation would. */
    async complete(commandId: string) {
      const match = load()!;
      match.completeChallenge({
        commandId,
        now,
        runtimeId: match.currentChallenge!.runtimeId,
        events: [],
      });
      await matches.save(match, load()!.revision);
      return load()!;
    },
    /** Puts the Match on a result screen, as reconciliation would. */
    async toResult(slotKey: WorldChallengeSlotKey, occurrenceIndex = 0) {
      const board = load()!;
      await useCases.launchUnifiedChallenge({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: `tv-launch-${occurrenceIndex}-${slotKey}`,
        expectedMatchRevision: board.revision,
        occurrenceIndex,
        slotKey,
      });
      return h.complete(`complete-${occurrenceIndex}-${slotKey}`);
    },
    pick(
      participantId: string,
      slotKey: WorldChallengeSlotKey,
      options: {
        commandId?: string;
        revision?: number;
        occurrence?: number;
      } = {},
    ) {
      return useCases.pickFromPhone({
        sessionId: SESSION_ID,
        actor: phone(participantId),
        commandId: options.commandId ?? `pick-${participantId}-${slotKey}`,
        expectedMatchRevision: options.revision ?? load()!.revision,
        occurrenceIndex: options.occurrence ?? 0,
        slotKey,
      });
    },
    start(
      participantId: string,
      options: { commandId?: string; revision?: number } = {},
    ) {
      return useCases.startFromPhone({
        sessionId: SESSION_ID,
        actor: phone(participantId),
        commandId: options.commandId ?? `start-${participantId}`,
        expectedMatchRevision: options.revision ?? load()!.revision,
      });
    },
  };
  return h;
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    const response = (
      error as { getResponse?: () => { code?: string } }
    ).getResponse?.();
    return String(response?.code ?? (error as Error).constructor.name);
  }
  return 'accepted';
}

const { SLOT_1, SLOT_2, SLOT_3, SLOT_4 } = WorldChallengeSlotKey;

/** A Match whose first selecting team is `team`, by switching once if not. */
async function boardFor(h: ReturnType<typeof setup>, team: string) {
  const created = await h.create();
  if (created.selectingTeamId !== team) {
    await h.useCases.switchBoardTurn({
      sessionId: SESSION_ID,
      actorId: CONTROLLER,
      commandId: 'switch',
      expectedMatchRevision: created.revision,
    });
  }
  return h.current();
}

describe('picking the next challenge from the phone', () => {
  describe('who the picker is', () => {
    it('is the picking team’s connected captain', async () => {
      const h = setup({ captains: { [ALPHA]: 'a2' } });
      await boardFor(h, ALPHA);
      expect(h.picker()).toEqual({
        teamId: ALPHA,
        participantId: 'a2',
        isCaptain: true,
      });
    });

    it('is, on the result screen, the team the continue will hand selection to', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1', [BETA]: 'b2' } });
      await boardFor(h, ALPHA);
      const result = await h.toResult(SLOT_1);
      expect(result.stage).toBe(MatchStage.CHALLENGE_RESULT);
      expect(result.pickingTeamId()).toBe(BETA);
      expect(h.picker()).toEqual({
        teamId: BETA,
        participantId: 'b2',
        isCaptain: true,
      });
    });

    it('rotates through a team with no captain, one launched pick each', async () => {
      const h = setup();
      await boardFor(h, ALPHA);
      const pickers: string[] = [];
      const slots = [SLOT_1, SLOT_2, SLOT_3];
      for (const [index, slot] of slots.entries()) {
        // Alpha picks on the board (first) or on a result screen for Beta's
        // challenge before it; Beta's picks are made from the big screen.
        const picker = h.picker()!;
        expect(picker.teamId).toBe(ALPHA);
        expect(picker.isCaptain).toBe(false);
        pickers.push(picker.participantId);
        await h.pick(picker.participantId, slot);
        await h.start(picker.participantId);
        await h.complete(`complete-${index}`);
        // Beta's turn, from the TV.
        await h.useCases.continueFromChallengeResult({
          sessionId: SESSION_ID,
          actorId: CONTROLLER,
          commandId: `continue-${index}`,
          expectedMatchRevision: h.current().revision,
        });
        await h.toResult(slot, 1);
      }
      expect(pickers).toEqual(['a1', 'a2', 'a3']);
      // And round again.
      expect(h.picker()?.participantId).toBe('a1');
    });

    it('hands the pick to the next connected player when the holder leaves mid-pick', async () => {
      const h = setup();
      await boardFor(h, ALPHA);
      expect(h.picker()?.participantId).toBe('a1');
      h.roster.disconnected.push('a1');
      expect(h.picker()?.participantId).toBe('a2');
      expect(await codeOf(h.pick('a1', SLOT_1))).toBe('MATCH_PICK_FORBIDDEN');
      expect(await codeOf(h.pick('a2', SLOT_1))).toBe('accepted');
    });

    it('is nobody when the picking team has nobody connected', async () => {
      const h = setup();
      await boardFor(h, ALPHA);
      h.roster.disconnected.push('a1', 'a2', 'a3');
      expect(h.picker()).toBeUndefined();
    });
  });

  describe('who may pick', () => {
    it('lets the picker leave the result screen and prepare in one step', async () => {
      const h = setup({ captains: { [BETA]: 'b1' } });
      await boardFor(h, ALPHA);
      const result = await h.toResult(SLOT_1);
      const after = await h.pick('b1', SLOT_2);
      expect(after.stage).toBe(MatchStage.PREFLIGHT);
      // One save: the continue and the prepare land as one revision change.
      expect(h.current().revision).toBe(result.revision + 2);
      expect(h.current().selectingTeamId).toBe(BETA);
      expect(h.current().pendingChallenge).toMatchObject({
        occurrenceIndex: 0,
        slotKey: SLOT_2,
        selectingTeamId: BETA,
      });
      expect(h.current().challengeResults).toHaveLength(1);
    });

    it('refuses a teammate, the other team, and the host’s own session from the phone route', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      await boardFor(h, ALPHA);
      for (const other of ['a2', 'b1']) {
        expect(await codeOf(h.pick(other, SLOT_1))).toBe(
          'MATCH_PICK_FORBIDDEN',
        );
      }
      expect(
        await codeOf(
          h.useCases.pickFromPhone({
            sessionId: SESSION_ID,
            actor: { kind: 'user', actorId: CONTROLLER },
            commandId: 'host-pick',
            expectedMatchRevision: h.current().revision,
            occurrenceIndex: 0,
            slotKey: SLOT_1,
          }),
        ),
      ).toBe('MATCH_PICK_FORBIDDEN');
      expect(h.current().stage).toBe(MatchStage.BOARD);
    });

    it('refuses a played position and leaves the result screen as it was', async () => {
      const h = setup({ captains: { [BETA]: 'b1' } });
      await boardFor(h, ALPHA);
      const result = await h.toResult(SLOT_1);
      expect(await codeOf(h.pick('b1', SLOT_1))).not.toBe('accepted');
      expect(h.current().stage).toBe(MatchStage.CHALLENGE_RESULT);
      expect(h.current().revision).toBe(result.revision);
    });

    it('opens one preflight when two phones pick at once', async () => {
      const h = setup();
      await boardFor(h, ALPHA);
      // The holder and a stale phone that still thinks it is the holder.
      const revision = h.current().revision;
      const results = await Promise.allSettled([
        h.pick('a1', SLOT_1, { revision, commandId: 'one' }),
        h.pick('a1', SLOT_2, { revision, commandId: 'two' }),
      ]);
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(h.current().stage).toBe(MatchStage.PREFLIGHT);
      expect(h.current().revision).toBe(revision + 1);
    });

    it('keeps the big screen’s board working as the fallback', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      const board = await boardFor(h, ALPHA);
      const prepared = await h.useCases.prepareUnifiedChallenge({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: 'tv-prepare',
        expectedMatchRevision: board.revision,
        occurrenceIndex: 0,
        slotKey: SLOT_4,
      });
      expect(prepared.stage).toBe(MatchStage.PREFLIGHT);
      const launched = await h.useCases.launchUnifiedChallenge({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: 'tv-launch',
        expectedMatchRevision: prepared.revision,
        occurrenceIndex: 0,
        slotKey: SLOT_4,
      });
      expect(launched.stage).toBe(MatchStage.CHALLENGE);
    });
  });

  describe('starting it from the phone', () => {
    it('lets the picker start the prepared challenge', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      await boardFor(h, ALPHA);
      await h.pick('a1', SLOT_3);
      const started = await h.start('a1');
      expect(started.stage).toBe(MatchStage.CHALLENGE);
      expect(started.currentChallenge?.slotKey).toBe(SLOT_3);
      expect(h.launches).toBe(1);
    });

    it('refuses anybody else', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      await boardFor(h, ALPHA);
      await h.pick('a1', SLOT_3);
      for (const other of ['a2', 'b1']) {
        expect(await codeOf(h.start(other))).toBe('MATCH_PICK_FORBIDDEN');
      }
      expect(h.launches).toBe(0);
    });

    it('refuses while the other team has no players, as the big screen does', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      await boardFor(h, ALPHA);
      await h.pick('a1', SLOT_3);
      h.roster.beta.splice(0);
      expect(await codeOf(h.start('a1'))).toBe('MATCH_CHALLENGE_NOT_READY');
      expect(h.current().stage).toBe(MatchStage.PREFLIGHT);
      expect(h.launches).toBe(0);
    });

    it('starts once when two taps arrive together', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      await boardFor(h, ALPHA);
      await h.pick('a1', SLOT_3);
      const revision = h.current().revision;
      const results = await Promise.allSettled([
        h.start('a1', { revision, commandId: 'tap-1' }),
        h.start('a1', { revision, commandId: 'tap-2' }),
      ]);
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(h.launches).toBe(1);
      expect(h.current().stage).toBe(MatchStage.CHALLENGE);
    });

    it('refuses before anything is prepared', async () => {
      const h = setup({ captains: { [ALPHA]: 'a1' } });
      await boardFor(h, ALPHA);
      expect(await codeOf(h.start('a1'))).toBe('MATCH_STAGE_INVALID');
    });
  });

  describe('the team that picked, as the challenge is told it', () => {
    it('is the board’s selecting team when the big screen launches without naming one', async () => {
      const h = setup();
      const board = await boardFor(h, BETA);
      await h.useCases.launchUnifiedChallenge({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: 'tv-launch',
        expectedMatchRevision: board.revision,
        occurrenceIndex: 0,
        slotKey: SLOT_1,
      });
      expect(h.launchContexts.at(-1)?.pickingTeamId).toBe(BETA);
      expect(h.launchContexts.at(-1)?.startingTeamId).toBe(BETA);
    });

    it('is the preflight’s selecting team after the big screen prepares and starts', async () => {
      const h = setup();
      await boardFor(h, ALPHA);
      // Alpha played; the TV's continue hands the board to Beta.
      await h.toResult(SLOT_1);
      await h.useCases.continueFromChallengeResult({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: 'continue',
        expectedMatchRevision: h.current().revision,
      });
      const prepared = await h.useCases.prepareUnifiedChallenge({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: 'tv-prepare',
        expectedMatchRevision: h.current().revision,
        occurrenceIndex: 0,
        slotKey: SLOT_2,
      });
      await h.useCases.launchUnifiedChallenge({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        commandId: 'tv-launch',
        expectedMatchRevision: prepared.revision,
        occurrenceIndex: 0,
        slotKey: SLOT_2,
      });
      expect(h.launchContexts.at(-1)?.pickingTeamId).toBe(BETA);
      expect(h.launchContexts.at(-1)?.startingTeamId).toBe(BETA);
    });

    it('is the picker’s team when a phone picks and starts', async () => {
      const h = setup({ captains: { [BETA]: 'b1' } });
      await boardFor(h, ALPHA);
      await h.toResult(SLOT_1);
      await h.pick('b1', SLOT_3);
      await h.start('b1');
      expect(h.launchContexts.at(-1)).toMatchObject({
        pickingTeamId: BETA,
        // The phone that picked: Bomb lets it press its own Start.
        pickerParticipantId: 'b1',
        // One challenge of this mechanic already played: rotates Bomb's holder.
        playedBefore: 1,
      });
    });

    it('reaches «مين أقرب» as its picking team, which chooses the navigator', async () => {
      const execute = jest.fn().mockResolvedValue(undefined);
      const launcher = new ClosestChallengeLauncher(
        new ChallengeLauncherRegistry(),
        { execute } as unknown as StartClosestGameplay,
        {
          findBySessionId: () => Promise.resolve({ id: 'runtime-c' }),
        } as never,
      );
      await launcher.launch({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        matchId: 'match-1',
        occurrenceIndex: 0,
        worldId: WORLD_ID,
        slotKey: SLOT_2,
        challengeTypeId: 'type-closest',
        challengeTypeSlug: 'closest',
        contentItemIds: ['i1', 'i2', 'i3'],
        pickingTeamId: BETA,
      });
      expect(execute.mock.calls[0][0]).toMatchObject({ pickingTeamId: BETA });
    });

    it.each([
      ['القنبلة', BombChallengeLauncher],
      ['من أول نغمة', FirstNoteChallengeLauncher],
      ['الكومبو', ComboChallengeLauncher],
      ['المرحلة', MarhalaChallengeLauncher],
      ['مين أقرب', ClosestChallengeLauncher],
    ])('reaches «%s» as the team that starts', async (_name, Launcher) => {
      const execute = jest.fn().mockResolvedValue(undefined);
      const launcher = new (
        Launcher as unknown as new (
          ...args: unknown[]
        ) => MatchChallengeLauncher
      )(
        new ChallengeLauncherRegistry(),
        { execute },
        { findBySessionId: () => Promise.resolve({ id: 'runtime' }) },
        { autocompleteLibrary: () => Promise.resolve([]) },
      );
      await launcher.launch({
        sessionId: SESSION_ID,
        actorId: CONTROLLER,
        matchId: 'match-1',
        occurrenceIndex: 0,
        worldId: WORLD_ID,
        slotKey: SLOT_2,
        challengeTypeId: 'type',
        challengeTypeSlug: 'slug',
        contentItemIds: [],
        startingTeamId: BETA,
        pickingTeamId: BETA,
      });
      expect(execute.mock.calls[0][0]).toMatchObject({ startingTeamId: BETA });
    });
  });
});

import { applyGameplaySessionEffects } from './gameplay-session-effects';
import { pendingDeadline } from './gameplay-deadline.scheduler';
import {
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_MODE_KEY,
} from '../domain/bomb-gameplay.plugin';
import {
  CLOSEST_GAMEPLAY_PLUGIN,
  CLOSEST_TIMER_SECONDS,
} from '../domain/closest-gameplay.plugin';
import {
  assertChallengeItemVisible,
  CHALLENGE_COUNT_LEAD_MS,
  CHALLENGE_COUNT_MS,
  challengeCountVisibleFrom,
} from '../domain/challenge-count';
import {
  GameplayPresentationActivationResult,
  GameplayModeState,
} from '../domain/gameplay-mode.plugin';
import { GameplayRuntimeState } from '../domain/gameplay-runtime';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../domain/live-game-session';
import { LiveGameModeRules } from '../domain/live-game-mode.registry';
import { TeamClock } from '../domain/team-clock';
import { assertRyoItemVisible } from '../domain/ryo-gameplay.plugin';
import {
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from '../domain/team-action-assignment';

/**
 * The one-time count before the first question, now shared by القنبلة and
 * «مين أقرب» as well as «اقرأ خصمك»: the question opens at `visibleFrom`, its
 * time starts there, and nothing sent before it is accepted.
 */
const T0 = new Date('2026-01-01T00:00:00.000Z');
const VISIBLE = new Date(
  T0.getTime() + CHALLENGE_COUNT_LEAD_MS + CHALLENGE_COUNT_MS,
);

function codeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return String((error as { code?: string }).code);
  }
  return 'accepted';
}

describe('the shared count before the first question', () => {
  it('opens the question 1.2 s + 2.65 s after activation', () => {
    expect(challengeCountVisibleFrom(T0)).toEqual(VISIBLE);
  });

  it('refuses before visibleFrom with the shared code, and RYO keeps its own', () => {
    const early = new Date(VISIBLE.getTime() - 1);
    expect(
      codeOf(() => assertChallengeItemVisible(VISIBLE.toISOString(), early)),
    ).toBe('CHALLENGE_ITEM_NOT_STARTED');
    expect(
      codeOf(() => assertChallengeItemVisible(VISIBLE.toISOString(), VISIBLE)),
    ).toBe('accepted');
    expect(codeOf(() => assertChallengeItemVisible(undefined, early))).toBe(
      'accepted',
    );
    expect(
      codeOf(() => assertRyoItemVisible({ visibleFrom: VISIBLE }, early)),
    ).toBe('RYO_ITEM_NOT_STARTED');
  });
});

describe('«مين أقرب»: the colour picture is timed from visibleFrom', () => {
  it('stays in colour from visibleFrom for revealSeconds, not from activation', () => {
    const state: GameplayModeState = {
      itemsJson: JSON.stringify([
        {
          id: 'colour-0',
          prompt: 'وش لونه؟',
          correctValue: 120,
          slider: { mode: 'colour-hue', min: 0, max: 360, revealSeconds: 5 },
        },
        { id: 'item-1', prompt: 'كم؟', correctValue: 2 },
        { id: 'item-2', prompt: 'كم؟', correctValue: 3 },
      ]),
      teamIdsJson: JSON.stringify(['a', 'b']),
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(
        createTeamActionAssignmentState([]),
      ),
    };
    const activated = CLOSEST_GAMEPLAY_PLUGIN.activatePresentation!(
      state,
      T0,
      {} as never,
    ) as GameplayModeState;
    const view = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(activated);
    expect(view.visibleFrom).toBe(VISIBLE.toISOString());
    expect(view.deadlineAt).toBe(
      new Date(VISIBLE.getTime() + CLOSEST_TIMER_SECONDS * 1000).toISOString(),
    );
    expect(view.mediaGreyAt).toBe(
      new Date(VISIBLE.getTime() + 5_000).toISOString(),
    );
  });
});

describe('القنبلة: the count before the first picture', () => {
  const items = [
    { prompt: 'الأول؟', acceptedAnswers: ['ميسي'] },
    { prompt: 'الثاني؟', acceptedAnswers: ['رونالدو'] },
  ];
  const runtimeState: GameplayModeState = {
    phase: 'ready',
    questionIndex: 0,
    questionsJson: JSON.stringify([{ id: 'q1', prompt: 'x', items }]),
  };
  const round = {
    phase: 'presenting',
    questionId: 'q1',
    prompt: items[0].prompt,
    itemIndex: 0,
    itemCount: items.length,
    answersJson: JSON.stringify(items[0].acceptedAnswers),
  };
  const RULES: LiveGameModeRules = {
    key: BOMB_MODE_KEY,
    version: 1,
    initialTeamDurationMs: 45_000,
    minimumTeamCount: 2,
    maximumTeamCount: 2,
    onlyOneClockRuns: true,
    timePersistsBetweenTurns: true,
    expirationMs: 24 * 60 * 60 * 1000,
    unjoinedExpirationMs: 6 * 60 * 60 * 1000,
    defaultJoinPolicy: 'host-assigned',
    readyPlayersRequiredPerTeam: 1,
  };

  function session(): LiveGameSession {
    const clock = TeamClock.create(45_000).serialize();
    const state = {
      id: 'session-1',
      parentGameId: 'game-1',
      parentGameQuestionId: 'gq-1',
      modeKey: BOMB_MODE_KEY,
      modeVersion: 1,
      status: 'active',
      controllerActorId: 'host',
      teams: [
        { id: 'team-a', name: 'أ', active: true, colorId: 'gold', clock },
        { id: 'team-b', name: 'ب', active: true, colorId: 'mint', clock },
      ],
      participants: [],
      activeTeamId: undefined,
      currentRound: 1,
      turnHistory: [],
      processedCommandIds: [],
      createdAt: T0,
      lastTransitionAt: T0,
      expiresAt: new Date(T0.getTime() + 86_400_000),
      revision: 3,
    } as unknown as LiveGameSessionState;
    return LiveGameSession.restore(state, RULES);
  }

  const activate = () =>
    BOMB_GAMEPLAY_PLUGIN.activatePresentation!(runtimeState, T0, {
      sessionId: 'session-1',
      runtimeId: 'runtime-1',
      activeTeamId: 'team-a',
    }) as GameplayPresentationActivationResult;

  it('marks when the first picture appears and starts the team clock there, not at activation', () => {
    const activation = activate();
    expect(activation.runtimeState.visibleFrom).toBe(VISIBLE.toISOString());
    expect(
      BOMB_GAMEPLAY_PLUGIN.projectRuntimeState(activation.runtimeState)
        .visibleFrom,
    ).toBe(VISIBLE.toISOString());
    expect(activation.effects).toEqual([
      {
        type: 'start-team-turn',
        teamId: 'team-a',
        reason: 'bomb-round-start',
        clockStartsAt: VISIBLE,
      },
    ]);

    const live = session();
    applyGameplaySessionEffects(activation.effects!, live, T0);
    const teamA = live.serialize().teams.find((team) => team.id === 'team-a')!;
    // The turn is team A's from activation …
    expect(live.serialize().activeTeamId).toBe('team-a');
    expect(teamA.clock.running).toBe(true);
    expect(new Date(teamA.clock.startedAt!)).toEqual(VISIBLE);
    // … but its clock does not burn during the count.
    const clock = TeamClock.restore(teamA.clock);
    expect(clock.remainingMs(T0)).toBe(45_000);
    expect(clock.remainingMs(new Date(VISIBLE.getTime() - 1))).toBe(45_000);
    expect(clock.remainingMs(new Date(VISIBLE.getTime() + 1_000))).toBe(44_000);

    // The scheduler's expiry is the picture's appearance plus the whole budget,
    // derived from the session alone — so a reload agrees with it.
    const runtime = {
      id: 'runtime-1',
      sessionId: 'session-1',
      modeKey: BOMB_MODE_KEY,
      modeVersion: 1,
      status: 'round-active',
      presentationActivatedAt: T0.toISOString(),
      runtimeState: activation.runtimeState,
      activeRound: { id: 'round-1', status: 'active', modeState: round },
    } as unknown as GameplayRuntimeState;
    expect(
      pendingDeadline(runtime, BOMB_GAMEPLAY_PLUGIN.deadline, live)?.deadlineAt,
    ).toBe(new Date(VISIBLE.getTime() + 45_000).toISOString());
  });

  it('a pause during the count costs nothing', () => {
    const live = session();
    applyGameplaySessionEffects(activate().effects!, live, T0);
    live.pauseTurn(new Date(T0.getTime() + 1_000));
    const teamA = live.serialize().teams.find((team) => team.id === 'team-a')!;
    expect(teamA.clock.consumedMs).toBe(0);
    expect(teamA.clock.running).toBe(false);
  });

  it('refuses an answer or a skip during the count, and takes them once the picture is up', () => {
    const started = activate().runtimeState;
    const send =
      (type: string, now: Date, payload = {}) =>
      () =>
        BOMB_GAMEPLAY_PLUGIN.handleCommand(
          { sessionId: 's', runtimeId: 'r', activeTeamId: 'team-a', now },
          { type, payload, runtimeState: started, roundState: round },
        );
    const early = new Date(VISIBLE.getTime() - 1);
    expect(codeOf(send('submit-answer', early, { answer: 'ميسي' }))).toBe(
      'CHALLENGE_ITEM_NOT_STARTED',
    );
    expect(codeOf(send('skip', early))).toBe('CHALLENGE_ITEM_NOT_STARTED');
    expect(codeOf(send('submit-answer', VISIBLE, { answer: 'ميسي' }))).toBe(
      'accepted',
    );
    // A skip waits its half second on every new picture, the first included.
    expect(codeOf(send('skip', new Date(VISIBLE.getTime() + 500)))).toBe(
      'accepted',
    );
  });

  it('keeps visibleFrom on the runtime after the first picture', () => {
    const started = activate().runtimeState;
    const answered = BOMB_GAMEPLAY_PLUGIN.handleCommand(
      {
        sessionId: 's',
        runtimeId: 'r',
        activeTeamId: 'team-a',
        now: new Date(VISIBLE.getTime() + 2_000),
      },
      {
        type: 'submit-answer',
        payload: { answer: 'ميسي' },
        runtimeState: started,
        roundState: round,
      },
    );
    expect(
      BOMB_GAMEPLAY_PLUGIN.validateRuntimeState(answered.runtimeState)
        .visibleFrom,
    ).toBe(VISIBLE.toISOString());
  });
});

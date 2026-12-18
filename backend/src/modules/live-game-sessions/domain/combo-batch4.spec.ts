import {
  COMBO_BREAK_REVEAL_SECONDS,
  COMBO_DECISION_SECONDS,
  COMBO_EXPIRE_BREAK_REVEAL_COMMAND,
  COMBO_EXPIRE_DECISION_COMMAND,
  COMBO_GAMEPLAY_PLUGIN,
  COMBO_QUESTION_SECONDS,
  COMBO_RUN_HANDOVER_SECONDS,
  ComboPlannedQuestion,
  ComboRunResult,
  assignComboQuestion,
  comboActiveTeamId,
  comboNavigator,
} from './combo-gameplay.plugin';
import { GameplayModeState, MODE_COMMAND_TYPES } from './gameplay-mode.plugin';
import { withQuestionMedia } from '../application/start-combo-gameplay.use-case';
import {
  buildTeamRotations,
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from './team-action-assignment';

/**
 * الكومبو, redesign batch 4: the clocks on every waiting moment, the secret
 * charge, the question's picture and the hand-over from the next team's phone.
 */

const NOW = new Date('2026-12-18T00:00:00.000Z');
const A = 'team-a';
const B = 'team-b';

const question = (run: number, stage: 1 | 2 | 3 | 4): ComboPlannedQuestion => ({
  contentItemId: `item-${run}-${stage}`,
  scopeId: `scope-${stage}`,
  stage,
  prompt: { ar: `سؤال ${stage}` },
  acceptedAnswers: [`answer-${run}-${stage}`],
});

const plan = () => [
  [1, 2, 3, 4].map((stage) => question(0, stage as 1 | 2 | 3 | 4)),
  [1, 2, 3, 4].map((stage) => question(1, stage as 1 | 2 | 3 | 4)),
];

const runtime = (overrides: Partial<GameplayModeState> = {}) =>
  COMBO_GAMEPLAY_PLUGIN.validateRuntimeState({
    teamIdsJson: JSON.stringify([A, B]),
    questionPlanJson: JSON.stringify(plan()),
    runResultsJson: '[]',
    chargesJson: JSON.stringify({ [A]: 'available', [B]: 'available' }),
    runIndex: 0,
    questionIndex: 0,
    unbankedPoints: 0,
    phase: 'question',
    forcedQuestion: false,
    armedBreakByTeamId: null,
    deadlineAt: new Date(
      NOW.getTime() + COMBO_QUESTION_SECONDS * 1000,
    ).toISOString(),
    ...overrides,
  });

const participants = [
  { participantId: 'p-a', teamId: A, connected: true },
  { participantId: 'p-b', teamId: B, connected: true },
  { participantId: 'p-b-2', teamId: B, connected: true },
];

function send(
  state: GameplayModeState,
  type: string,
  options: { answer?: string; by?: string; now?: Date } = {},
) {
  const active = comboActiveTeamId(state);
  return COMBO_GAMEPLAY_PLUGIN.handleCommand(
    {
      sessionId: 'session-1',
      runtimeId: 'runtime-1',
      now: options.now ?? NOW,
      submitterParticipantId:
        options.by ??
        participants.find((person) => person.teamId === active)?.participantId,
      eligibleParticipants: participants,
    } as never,
    {
      type,
      payload: options.answer === undefined ? {} : { answer: options.answer },
      runtimeState: state,
      roundState: { runIndex: 0, questionIndex: 0, phase: state.phase },
    },
  );
}

const right = (state: GameplayModeState, now = NOW) =>
  send(state, 'submit-combo-answer', {
    answer: `answer-${String(state.runIndex)}-${Number(state.questionIndex) + 1}`,
    now,
  }).runtimeState;

const after = (iso: unknown, ms = 1) => new Date(Date.parse(String(iso)) + ms);

const view = (state: GameplayModeState, teamId?: string) =>
  teamId === undefined
    ? COMBO_GAMEPLAY_PLUGIN.projectRuntimeState(state)
    : COMBO_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
        controller: false,
        participantId: teamId === A ? 'p-a' : 'p-b',
        teamId,
      } as never);

const chargeOf = (state: GameplayModeState, teamId: string) =>
  (JSON.parse(String(state.chargesJson)) as Record<string, string>)[teamId];

describe('الكومبو batch 4 — the question clock', () => {
  it('gives every question 60 seconds', () => {
    expect(COMBO_QUESTION_SECONDS).toBe(60);
    const opened = send(right(runtime()), 'continue-combo').runtimeState;
    expect(Date.parse(String(opened.deadlineAt))).toBe(NOW.getTime() + 60_000);
  });

  it('gives the forced question the same 60 seconds', () => {
    const armed = send(runtime(), 'arm-combo-break', {
      by: 'p-b',
    }).runtimeState;
    const revealed = right(armed);
    const forced = send(revealed, 'continue-combo').runtimeState;
    expect(forced.forcedQuestion).toBe(true);
    expect(Date.parse(String(forced.deadlineAt))).toBe(NOW.getTime() + 60_000);
  });
});

describe('الكومبو batch 4 — «نوقف ولا نكمّل» has 20 seconds', () => {
  it('arms a 20-second clock on the decision', () => {
    expect(COMBO_DECISION_SECONDS).toBe(20);
    const decision = right(runtime());
    expect(decision.phase).toBe('decision');
    expect(Date.parse(String(decision.deadlineAt))).toBe(
      NOW.getTime() + 20_000,
    );
  });

  it('declares the decision to the deadline system with its own command', () => {
    const declaration = COMBO_GAMEPLAY_PLUGIN.deadline;
    expect(declaration?.source).toBe('runtime-state');
    if (declaration?.source !== 'runtime-state') return;
    expect(declaration.commandTypeByPhase?.decision).toBe(
      COMBO_EXPIRE_DECISION_COMMAND,
    );
    expect(MODE_COMMAND_TYPES).toContain(COMBO_EXPIRE_DECISION_COMMAND);
    expect(
      COMBO_GAMEPLAY_PLUGIN.command(COMBO_EXPIRE_DECISION_COMMAND)
        ?.authorization,
    ).toBe('controller');
  });

  it('refuses to expire the decision before its clock ends', () => {
    expect(() => send(right(runtime()), COMBO_EXPIRE_DECISION_COMMAND)).toThrow(
      /has not expired/,
    );
  });

  it('banks the balance when the team does not decide', () => {
    let state = right(runtime());
    state = send(state, 'continue-combo').runtimeState;
    state = right(state);
    expect(state.unbankedPoints).toBe(2);

    const expired = send(state, COMBO_EXPIRE_DECISION_COMMAND, {
      now: after(state.deadlineAt),
    }).runtimeState;

    expect(expired.phase).toBe('run-complete');
    const [run] = JSON.parse(
      String(expired.runResultsJson),
    ) as ComboRunResult[];
    expect(run.bankedPoints).toBe(2);
    expect(run.endedBy).toBe('cash-out');
  });

  it('only expires the decision in the decision', () => {
    expect(() =>
      send(runtime(), COMBO_EXPIRE_DECISION_COMMAND, {
        now: after(runtime().deadlineAt),
      }),
    ).toThrow(/No Combo clock/);
  });
});

describe('الكومبو batch 4 — «تورّطتوا!» opens the forced question by itself', () => {
  const revealed = () =>
    right(send(runtime(), 'arm-combo-break', { by: 'p-b' }).runtimeState);

  it('arms a 10-second clock on the reveal', () => {
    expect(COMBO_BREAK_REVEAL_SECONDS).toBe(10);
    const state = revealed();
    expect(state.phase).toBe('break-reveal');
    expect(Date.parse(String(state.deadlineAt))).toBe(NOW.getTime() + 10_000);
    const declaration = COMBO_GAMEPLAY_PLUGIN.deadline;
    expect(
      declaration?.source === 'runtime-state'
        ? declaration.commandTypeByPhase?.['break-reveal']
        : undefined,
    ).toBe(COMBO_EXPIRE_BREAK_REVEAL_COMMAND);
    expect(MODE_COMMAND_TYPES).toContain(COMBO_EXPIRE_BREAK_REVEAL_COMMAND);
  });

  it('opens the forced question when the clock ends, as pressing would', () => {
    const state = revealed();
    const late = after(state.deadlineAt);
    const opened = send(state, COMBO_EXPIRE_BREAK_REVEAL_COMMAND, {
      now: late,
    }).runtimeState;
    expect(opened.phase).toBe('question');
    expect(opened.forcedQuestion).toBe(true);
    expect(opened.questionIndex).toBe(1);
    expect(Date.parse(String(opened.deadlineAt))).toBe(
      late.getTime() + COMBO_QUESTION_SECONDS * 1000,
    );
  });

  it('still lets the phone open it sooner', () => {
    const opened = send(revealed(), 'continue-combo').runtimeState;
    expect(opened.forcedQuestion).toBe(true);
  });

  it('refuses to open it before ten seconds', () => {
    expect(() => send(revealed(), COMBO_EXPIRE_BREAK_REVEAL_COMMAND)).toThrow(
      /has not expired/,
    );
  });
});

describe('الكومبو batch 4 — «ورّطهم» stays secret until «تورّطوا!»', () => {
  const armed = () =>
    send(runtime(), 'arm-combo-break', { by: 'p-b' }).runtimeState;

  it('shows the playing team the charge as still available', () => {
    expect(chargeOf(view(armed(), A), B)).toBe('available');
  });

  it('shows the shared screen the charge as still available', () => {
    expect(chargeOf(view(armed()), B)).toBe('available');
  });

  it('tells the arming team its charge is spent', () => {
    expect(chargeOf(view(armed(), B), B)).toBe('spent');
  });

  it('names nothing about the break in the transition it records', () => {
    const result = send(runtime(), 'arm-combo-break', { by: 'p-b' });
    expect(result.eventType).not.toMatch(/break|arm/);
  });

  it('shows everyone the spent charge from the reveal on', () => {
    const revealed = right(armed());
    for (const viewer of [A, B, undefined]) {
      expect(chargeOf(view(revealed, viewer), B)).toBe('spent');
    }
    const forced = send(revealed, 'continue-combo').runtimeState;
    expect(chargeOf(view(forced, A), B)).toBe('spent');
  });

  it('shows the spent charge once the run it was armed against is over', () => {
    const lost = send(armed(), 'submit-combo-answer', {
      answer: 'nope',
    }).runtimeState;
    expect(lost.phase).toBe('run-complete');
    expect(chargeOf(view(lost, A), B)).toBe('spent');
  });
});

describe('الكومبو batch 4 — the question picture', () => {
  it('projects an image question to everyone, without storage details', () => {
    const withPicture = plan();
    withPicture[0][0] = {
      ...withPicture[0][0],
      media: {
        type: 'image' as never,
        url: '/uploads/stadium.jpg',
        altText: 'ملعب',
      },
    };
    const state = runtime({ questionPlanJson: JSON.stringify(withPicture) });
    for (const projected of [view(state), view(state, A), view(state, B)]) {
      expect(JSON.parse(String(projected.questionMediaJson))).toEqual({
        type: 'image' as never,
        url: '/uploads/stadium.jpg',
        altText: 'ملعب',
      });
    }
  });

  it('projects no picture for a text question', () => {
    expect('questionMediaJson' in view(runtime())).toBe(false);
  });

  it('carries only an image into the plan, in the safe shape', () => {
    const carried = withQuestionMedia(
      plan(),
      new Map([
        [
          'item-0-1',
          {
            type: 'image' as never,
            assets: [
              {
                url: '/uploads/answer-name.jpg',
                path: 'secret/answer-name.jpg',
                altText: 'صورة',
              } as never,
            ],
          },
        ],
        [
          'item-0-2',
          {
            type: 'audio' as never,
            assets: [{ url: '/uploads/a.mp3' } as never],
          },
        ],
      ]),
    );
    expect(carried[0][0].media).toEqual({
      type: 'image' as never,
      url: '/uploads/answer-name.jpg',
      altText: 'صورة',
    });
    expect(carried[0][1].media).toBeUndefined();
    expect(carried[0][2].media).toBeUndefined();
  });
});

describe('الكومبو batch 4 — the next run opens from the next team’s phone', () => {
  const handover = () => send(right(runtime()), 'cash-out-combo').runtimeState;

  it('opens after 20 seconds when nobody presses', () => {
    expect(COMBO_RUN_HANDOVER_SECONDS).toBe(20);
    expect(Date.parse(String(handover().deadlineAt))).toBe(
      NOW.getTime() + 20_000,
    );
  });

  it('is pressed by the controller or the navigator', () => {
    expect(
      COMBO_GAMEPLAY_PLUGIN.command('advance-combo-run')?.authorization,
    ).toBe('controller-or-navigator');
  });

  it('names the next team’s captain while connected', () => {
    const navigator = comboNavigator({
      runtimeState: handover(),
      participants,
      captains: { [B]: 'p-b-2' },
    });
    expect(navigator).toEqual({
      teamId: B,
      participantId: 'p-b-2',
      isCaptain: true,
    });
  });

  it('takes turns over the next team without a captain', () => {
    const state = handover();
    const first = comboNavigator({ runtimeState: state, participants });
    expect(first?.teamId).toBe(B);
    expect(first?.participantId).toBe('p-b');

    const opened = send(state, 'advance-combo-run').runtimeState;
    expect(opened.navigatorLastId).toBe('p-b');
  });

  it('names nobody outside the hand-over', () => {
    expect(comboNavigator({ runtimeState: runtime(), participants })).toBe(
      undefined,
    );
  });
});

describe('الكومبو batch 4 — «3، 2، 1، يلا!» before the first question', () => {
  const activate = (state: GameplayModeState, kind?: 'recurring') =>
    COMBO_GAMEPLAY_PLUGIN.activatePresentation!(state, NOW, {
      sessionId: 's',
      runtimeId: 'r',
      ...(kind ? { presentationKind: kind } : {}),
    } as never) as GameplayModeState;

  it('opens the first question behind the count and projects when', () => {
    const state = activate(runtime());
    expect(typeof state.visibleFrom).toBe('string');
    expect(view(state).visibleFrom).toBe(state.visibleFrom);
    expect(Date.parse(String(state.deadlineAt))).toBe(
      Date.parse(String(state.visibleFrom)) + COMBO_QUESTION_SECONDS * 1000,
    );
  });

  it('refuses an answer or a break during the count', () => {
    const state = activate(runtime());
    expect(() =>
      send(state, 'submit-combo-answer', { answer: 'answer-0-1' }),
    ).toThrow(/not started/);
    expect(() => send(state, 'arm-combo-break', { by: 'p-b' })).toThrow(
      /not started/,
    );
  });

  it('counts no later question', () => {
    const later = activate(runtime({ questionIndex: 1 }));
    expect(later.visibleFrom).toBeUndefined();
    const opened = send(
      right(runtime({ visibleFrom: '2026-12-17T00:00:00.000Z' })),
      'continue-combo',
    ).runtimeState;
    expect(opened.visibleFrom).toBeUndefined();
  });
});

describe('الكومبو batch 4 — which phone of the other team holds «ورّطوهم»', () => {
  it('tells the other team its holder, and the playing team nothing', () => {
    const assigned = assignComboQuestion(
      runtime({
        teamActionJson: serializeTeamActionAssignments(
          createTeamActionAssignmentState(
            buildTeamRotations({
              teams: [A, B],
              participants,
              randomIndex: () => 0,
            }),
          ),
        ),
      }),
      participants,
      NOW,
    );
    const other = view(assigned, B);
    expect(other.breakHolderParticipantId).toBe('p-b');
    expect(other.isBreakHolder).toBe(true);
    expect('breakHolderParticipantId' in view(assigned, A)).toBe(false);
    expect('breakHolderParticipantId' in view(assigned)).toBe(false);
  });
});

import {
  COMBO_GAMEPLAY_PLUGIN,
  COMBO_QUESTION_SECONDS,
  ComboPlannedQuestion,
  comboActiveTeamId,
} from './combo-gameplay.plugin';
import {
  GameplayCommandPayload,
  GameplayModeState,
} from './gameplay-mode.plugin';
import { AnswerChoice } from './answer-autocomplete';

/**
 * الكومبو as the first consumer of answer autocomplete: a question whose answer
 * is a library name is answered by picking a suggestion and judged by key; a
 * question without one is untouched free text.
 */

const NOW = new Date('2026-12-05T00:00:00.000Z');
const TEAM_A = 'team-a';
const TEAM_B = 'team-b';

const choices: AnswerChoice[] = [
  'ايتاتشي',
  'جيرايا',
  'ساسكي',
  'ساكورا',
  'غوكو',
  'كاكاشي',
  'مادارا',
  'ناروتو',
].map((key) => ({ key, label: key, forms: [key] }));
choices[0] = { key: 'ايتاتشي', label: 'إيتاتشي', forms: ['إيتاتشي', 'Itachi'] };

function question(
  run: number,
  stage: 1 | 2 | 3 | 4,
  answerKey?: string,
): ComboPlannedQuestion {
  return {
    contentItemId: `item-${run}-${stage}`,
    scopeId: 'scope-naruto',
    stage,
    prompt: { ar: `سؤال ${stage}` },
    acceptedAnswers: [`answer-${run}-${stage}`],
    ...(answerKey ? { autocomplete: { answerKey, choices } } : {}),
  };
}

function runtime(firstAnswerKey: string | null = 'ايتاتشي') {
  const plan = [0, 1].map((run) =>
    ([1, 2, 3, 4] as const).map((stage) =>
      question(
        run,
        stage,
        run === 0 && stage === 1 ? (firstAnswerKey ?? undefined) : undefined,
      ),
    ),
  );
  return COMBO_GAMEPLAY_PLUGIN.validateRuntimeState({
    teamIdsJson: JSON.stringify([TEAM_A, TEAM_B]),
    questionPlanJson: JSON.stringify(plan),
    runResultsJson: '[]',
    chargesJson: JSON.stringify({
      [TEAM_A]: 'available',
      [TEAM_B]: 'available',
    }),
    runIndex: 0,
    questionIndex: 0,
    unbankedPoints: 0,
    phase: 'question',
    forcedQuestion: false,
    armedBreakByTeamId: null,
    deadlineAt: new Date(
      NOW.getTime() + COMBO_QUESTION_SECONDS * 1000,
    ).toISOString(),
  });
}

const participants = [
  { participantId: 'p-a', teamId: TEAM_A, connected: true },
  { participantId: 'p-b', teamId: TEAM_B, connected: true },
];

function submit(state: GameplayModeState, payload: GameplayCommandPayload) {
  const validated = COMBO_GAMEPLAY_PLUGIN.command('submit-combo-answer')!
    .validatePayload!(payload);
  return COMBO_GAMEPLAY_PLUGIN.handleCommand(
    {
      sessionId: 's',
      runtimeId: 'r',
      now: NOW,
      submitterParticipantId:
        comboActiveTeamId(state) === TEAM_A ? 'p-a' : 'p-b',
      eligibleParticipants: participants,
    } as never,
    {
      type: 'submit-combo-answer',
      payload: validated,
      runtimeState: state,
      roundState: { runIndex: 0, questionIndex: 0, phase: state.phase },
    },
  );
}

describe('الكومبو — answer autocomplete', () => {
  it('projects the suggestions and the input mode, never the answer key', () => {
    const view = COMBO_GAMEPLAY_PLUGIN.projectRuntimeState!(runtime());
    expect(view.answerInput).toBe('autocomplete');
    expect(JSON.parse(String(view.answerChoicesJson))).toEqual(choices);
    expect('autocomplete' in view).toBe(false);
    expect(JSON.stringify(view)).not.toContain('answerKey');
    expect(JSON.stringify(view)).not.toContain('answer-0-1');
  });

  it('projects the same state whichever suggestion is correct', () => {
    const asActor = (answerKey: string) =>
      COMBO_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(runtime(answerKey), {
        participantId: 'p-a',
        teamId: TEAM_A,
      } as never);
    expect(asActor('ايتاتشي')).toEqual(asActor('ناروتو'));
  });

  it('accepts the correct key and records the chosen label in the reveal', () => {
    const result = submit(runtime(), { answerKey: 'ايتاتشي' });
    expect(result.eventType).toBe('combo-answer-correct');
    const reveal = JSON.parse(
      String(result.runtimeState.lastQuestionRevealJson),
    );
    expect(reveal).toMatchObject({
      correct: true,
      submittedAnswer: 'إيتاتشي',
      correctAnswer: 'إيتاتشي',
    });
  });

  it('judges a wrong suggestion as a wrong answer', () => {
    const result = submit(runtime(), { answerKey: 'ناروتو' });
    expect(result.eventType).toBe('combo-answer-incorrect');
    const reveal = JSON.parse(
      String(result.runtimeState.lastQuestionRevealJson),
    );
    expect(reveal).toMatchObject({
      correct: false,
      submittedAnswer: 'ناروتو',
      correctAnswer: 'إيتاتشي',
    });
  });

  it('refuses free text and keys that were never offered', () => {
    const state = runtime();
    expect(() => submit(state, { answer: 'إيتاتشي' })).toThrow(
      expect.objectContaining({ code: 'INVALID_COMBO_SUBMISSION' }),
    );
    expect(() => submit(state, { answerKey: 'هيناتا' })).toThrow(
      expect.objectContaining({ code: 'INVALID_COMBO_SUBMISSION' }),
    );
  });

  it('refuses a payload carrying both an answer and a key', () => {
    expect(() =>
      COMBO_GAMEPLAY_PLUGIN.command('submit-combo-answer')!.validatePayload!({
        answer: 'x',
        answerKey: 'y',
      }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_COMBO_SUBMISSION' }));
  });

  it('keeps a question without a library link on free text, exactly as before', () => {
    const state = runtime(null);
    const view = COMBO_GAMEPLAY_PLUGIN.projectRuntimeState!(state);
    expect('answerInput' in view).toBe(false);
    expect('answerChoicesJson' in view).toBe(false);
    expect(() => submit(state, { answerKey: 'ايتاتشي' })).toThrow(
      expect.objectContaining({ code: 'INVALID_COMBO_SUBMISSION' }),
    );
    expect(submit(state, { answer: 'answer-0-1' }).eventType).toBe(
      'combo-answer-correct',
    );
  });
});

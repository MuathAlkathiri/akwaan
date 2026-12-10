import {
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_MAX_CLIENT_JSON_LENGTH,
  BOMB_MAX_VOICE_ALTERNATIVES,
  bombTerminalSummary,
  matchBombAnswer,
} from './bomb-gameplay.plugin';

/**
 * What القنبلة does with the speech engine's ranked guesses.
 *
 * The room is loud by design — that is the game — and browser recognition puts
 * the word the player said second about as often as first. Carrying the engine's
 * own alternatives is the difference between a correct answer that counts and
 * one the player has to shout twice at a 30-second clock.
 */
describe('Bomb accepts what the player was heard saying', () => {
  const items = [
    {
      prompt: 'من هو الأول؟',
      imageUrl: '/uploads/a.webp',
      altText: 'a',
      acceptedAnswers: ['ميسي'],
    },
  ];
  const runtimeState = {
    phase: 'ready',
    questionIndex: 0,
    questionsJson: JSON.stringify([
      { id: 'q1', prompt: items[0].prompt, items },
    ]),
  };
  const round = () => ({
    phase: 'presenting',
    questionId: 'q1',
    prompt: items[0].prompt,
    itemIndex: 0,
    itemCount: items.length,
    imageUrl: items[0].imageUrl,
    altText: 'a',
    answersJson: JSON.stringify(items[0].acceptedAnswers),
  });

  const submit = (payload: Record<string, unknown>) =>
    BOMB_GAMEPLAY_PLUGIN.handleCommand!(
      {} as never,
      {
        type: 'submit-answer',
        payload,
        runtimeState,
        roundState: round(),
      } as never,
    );

  const validate = (payload: Record<string, unknown>) =>
    BOMB_GAMEPLAY_PLUGIN.command!('submit-answer')!.validatePayload(
      payload as never,
    );

  it('counts an answer the engine ranked second', () => {
    const result = submit({
      answer: 'ميسو',
      alternativesJson: JSON.stringify(['ميسي']),
    });

    expect(
      bombTerminalSummary({ ...result.runtimeState, resultJson: '{}' }),
    ).toMatchObject([{ outcome: 'correct', submittedAnswer: 'ميسي' }]);
  });

  it('records the wording that matched, not the first guess', () => {
    // The result screen shows what the team said; showing the misheard first
    // guess next to «صح» reads like a bug.
    const result = submit({
      answer: 'ميسو',
      alternativesJson: JSON.stringify(['لا شيء', 'ميسي']),
    });

    expect(
      bombTerminalSummary({ ...result.runtimeState, resultJson: '{}' })[0],
    ).toMatchObject({ submittedAnswer: 'ميسي' });
  });

  it('leaves a wrong answer wrong, alternatives and all', () => {
    const result = submit({
      answer: 'رونالدو',
      alternativesJson: JSON.stringify(['نيمار', 'مبابي']),
    });

    // Only the public verdict moves; it is a miss, so it names no answer.
    expect({ ...result.runtimeState, lastOutcomeJson: undefined }).toEqual(
      runtimeState,
    );
    expect(
      JSON.parse(String(result.runtimeState.lastOutcomeJson)),
    ).toMatchObject({ outcome: 'wrong' });
  });

  it('still takes a typed answer with no alternatives at all', () => {
    const result = submit({ answer: 'ميسي' });

    expect(
      bombTerminalSummary({ ...result.runtimeState, resultJson: '{}' }),
    ).toMatchObject([{ outcome: 'correct', submittedAnswer: 'ميسي' }]);
  });

  it('caps the list, so one tap stays one attempt', () => {
    const payload = validate({
      answer: 'ميسي',
      alternativesJson: JSON.stringify(['a', 'b', 'c', 'd', 'e', 'f', 'g']),
    });

    expect(
      JSON.parse(String(payload.alternativesJson)) as string[],
    ).toHaveLength(BOMB_MAX_VOICE_ALTERNATIVES);
  });

  it('refuses a malformed list rather than guessing at it', () => {
    expect(() =>
      validate({ answer: 'ميسي', alternativesJson: 'not json' }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_BOMB_ANSWER' }));
    expect(() =>
      validate({ answer: 'ميسي', alternativesJson: JSON.stringify([1, 2]) }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_BOMB_ANSWER' }));
    expect(() => validate({ answer: 'ميسي', nickname: 'x' })).toThrow(
      expect.objectContaining({ code: 'INVALID_BOMB_ANSWER' }),
    );
  });

  it("carries the phone's measurements without judging them", () => {
    const clientJson = JSON.stringify({ src: 'final', eng: 'ios' });
    expect(validate({ answer: 'ميسي', clientJson })).toEqual({
      answer: 'ميسي',
      clientJson,
    });
    // Too long is dropped, never a reason to refuse the answer.
    expect(
      validate({
        answer: 'ميسي',
        clientJson: 'x'.repeat(BOMB_MAX_CLIENT_JSON_LENGTH + 1),
      }),
    ).toEqual({ answer: 'ميسي' });
    expect(() => validate({ answer: 'ميسي', clientJson: 5 })).toThrow(
      expect.objectContaining({ code: 'INVALID_BOMB_ANSWER' }),
    );
    expect(submit({ answer: 'ميسي', clientJson }).eventType).toBe(
      'bomb-answer-correct',
    );
  });
});

describe('Bomb judges a spoken name against its own pool', () => {
  const pool = [
    { acceptedAnswers: ['جيرايا', 'Jiraiya'] },
    { acceptedAnswers: ['ايرين'] },
    { acceptedAnswers: ['ايران'] },
  ];
  const runtimeState = {
    phase: 'ready',
    questionIndex: 0,
    questionsJson: JSON.stringify([{ id: 'q1', prompt: 'من؟', items: pool }]),
  };
  const roundAt = (itemIndex: number) => ({
    phase: 'presenting',
    questionId: 'q1',
    prompt: 'من؟',
    itemIndex,
    itemCount: pool.length,
    answersJson: JSON.stringify(pool[itemIndex].acceptedAnswers),
  });
  const submitAt = (itemIndex: number, answer: string) =>
    BOMB_GAMEPLAY_PLUGIN.handleCommand!(
      {} as never,
      {
        type: 'submit-answer',
        payload: { answer },
        runtimeState,
        roundState: roundAt(itemIndex),
      } as never,
    );

  it('accepts «جيرايا» heard as «جيرية»', () => {
    expect(submitAt(0, 'جيرية').eventType).toBe('bomb-answer-correct');
    expect(submitAt(0, 'قول بسرعه يا شباب الوقت يخلص جيرية').eventType).toBe(
      'bomb-answer-correct',
    );
  });

  it('never lets a near name in the same pool cross-accept', () => {
    expect(submitAt(1, 'ايران').eventType).toBe('bomb-answer-incorrect');
    expect(submitAt(2, 'ايرين').eventType).toBe('bomb-answer-incorrect');
    expect(submitAt(1, 'ايرين').eventType).toBe('bomb-answer-correct');
    expect(submitAt(2, 'ايران').eventType).toBe('bomb-answer-correct');
  });

  it('judges a reading still being spoken exactly as a finished answer', () => {
    expect(matchBombAnswer(runtimeState, roundAt(0), ['جيرية'])).toBe('جيرية');
    expect(
      matchBombAnswer(runtimeState, roundAt(1), ['ايران']),
    ).toBeUndefined();
    expect(matchBombAnswer(runtimeState, roundAt(0), ['جير'])).toBeUndefined();
  });
});

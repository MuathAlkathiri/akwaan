import {
  BOMB_BEAT_MS,
  BOMB_BOOM_HOLD_MS,
  BOMB_BOOM_PHASE,
  BOMB_FINISH_BEAT_COMMAND,
  BOMB_FINISH_BOOM_COMMAND,
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_LAST_BEAT_PHASE,
  BOMB_MODE_KEY,
  bombTerminalSummary,
} from './bomb-gameplay.plugin';
import type {
  GameplayCommandPayload,
  GameplayModeState,
} from './gameplay-mode.plugin';

/**
 * Bomb's rules, pinned exactly as the legacy implementation defined them, plus
 * the one thing Option A changed: a spent clock now ends the *challenge*, not
 * the live session.
 *
 * These exist because "adapt the lifecycle without redesigning the rules" is
 * only meaningful if the rules are asserted somewhere.
 */
describe('Bomb gameplay rules', () => {
  const items = [
    {
      prompt: 'من هو الأول؟',
      imageUrl: '/uploads/a.webp',
      altText: 'a',
      acceptedAnswers: ['ميسي'],
    },
    {
      prompt: 'من هو الثاني؟',
      imageUrl: '/uploads/b.webp',
      altText: 'b',
      acceptedAnswers: ['رونالدو'],
    },
  ];
  const runtimeState = {
    phase: 'ready',
    questionIndex: 0,
    questionsJson: JSON.stringify([
      { id: 'q1', prompt: items[0].prompt, items },
    ]),
  };

  const round = (overrides: Record<string, unknown> = {}) => ({
    phase: 'presenting',
    questionId: 'q1',
    prompt: items[0].prompt,
    itemIndex: 0,
    itemCount: items.length,
    imageUrl: items[0].imageUrl,
    altText: 'a',
    answersJson: JSON.stringify(items[0].acceptedAnswers),
    ...overrides,
  });

  const run = (
    type: string,
    payload: Record<string, unknown> = {},
    over = {},
  ) =>
    BOMB_GAMEPLAY_PLUGIN.handleCommand!(
      {} as never,
      {
        type,
        payload,
        runtimeState,
        roundState: round(over),
      } as never,
    );

  it('shows a grey picture grey only on its own question', () => {
    const mixed = [{ ...items[0], grey: true }, items[1]];
    const state = {
      ...runtimeState,
      questionsJson: JSON.stringify([
        { id: 'q1', prompt: items[0].prompt, items: mixed },
      ]),
    };
    const first = BOMB_GAMEPLAY_PLUGIN.createInitialRoundState!({
      runtimeState: state,
    } as never);
    expect(BOMB_GAMEPLAY_PLUGIN.projectRoundState!(first)).toMatchObject({
      pictureGrey: true,
    });
    const next = BOMB_GAMEPLAY_PLUGIN.handleCommand!(
      {} as never,
      {
        type: 'skip',
        payload: {},
        runtimeState: state,
        roundState: first,
      } as never,
    );
    expect(
      BOMB_GAMEPLAY_PLUGIN.projectRoundState!(next.roundState!),
    ).not.toHaveProperty('pictureGrey');
    // The closed question comes back in its own colours.
    expect(String(next.runtimeState!.beatJson)).not.toContain('grey');
  });

  it('keeps the stable runtime key', () => {
    expect(BOMB_MODE_KEY).toBe('bomb');
    expect(BOMB_GAMEPLAY_PLUGIN.key).toBe('bomb');
  });

  it('records only completed item outcomes and exposes them only with the terminal verdict', () => {
    const skipped = run('skip');
    expect(skipped.effects).toContainEqual({
      type: 'adjust-active-team-time',
      deltaMs: -3000,
      clockStartsAt: expect.any(Date),
    });
    expect(bombTerminalSummary(skipped.runtimeState)).toEqual([]);
    expect(
      BOMB_GAMEPLAY_PLUGIN.projectRuntimeState(skipped.runtimeState),
    ).not.toHaveProperty('terminalSummaryJson');
    const timeout = BOMB_GAMEPLAY_PLUGIN.handleCommand(
      { sessionId: 's', runtimeId: 'r', activeTeamId: 'team-b' },
      {
        type: 'expire-team',
        payload: {},
        runtimeState: skipped.runtimeState,
        roundState: skipped.roundState,
      },
    );
    const terminal = BOMB_GAMEPLAY_PLUGIN.validateRuntimeState({
      ...timeout.runtimeState,
      resultJson: JSON.stringify({ winnerTeamId: 'team-a' }),
    });
    expect(bombTerminalSummary(terminal)).toMatchObject([
      {
        itemIndex: 0,
        outcome: 'skipped',
        submittedAnswer: null,
        correctAnswer: 'ميسي',
      },
      {
        itemIndex: 1,
        outcome: 'timeout',
        teamId: 'team-b',
        submittedAnswer: null,
        correctAnswer: 'رونالدو',
      },
    ]);
    const answered = run('submit-answer', { answer: 'ميسي' });
    expect(
      bombTerminalSummary({ ...answered.runtimeState, resultJson: '{}' }),
    ).toMatchObject([{ outcome: 'correct', submittedAnswer: 'ميسي' }]);
    expect(
      bombTerminalSummary({ ...answered.runtimeState, resultJson: '{}' }),
    ).toHaveLength(1);
    // A miss publishes only its verdict (see "the public last outcome").
    expect({
      ...run('submit-answer', { answer: 'wrong' }).runtimeState,
      lastOutcomeJson: undefined,
    }).toEqual(runtimeState);
  });

  it('credits a correct answer to the player holding the bomb (batch 7)', () => {
    const answered = BOMB_GAMEPLAY_PLUGIN.handleCommand!(
      {
        sessionId: 's',
        runtimeId: 'r',
        activeTeamId: 'team-a',
        submitterParticipantId: 'holder-a',
        now: new Date('2026-01-01T00:00:05.000Z'),
      },
      {
        type: 'submit-answer',
        payload: { answer: 'ميسي' },
        runtimeState,
        roundState: round(),
      },
    );
    expect(
      bombTerminalSummary({ ...answered.runtimeState, resultJson: '{}' }),
    ).toMatchObject([
      {
        outcome: 'correct',
        participantId: 'holder-a',
        answeredAt: '2026-01-01T00:00:05.000Z',
      },
    ]);
    // A skip credits nobody.
    expect(
      bombTerminalSummary({ ...run('skip').runtimeState, resultJson: '{}' })[0],
    ).not.toHaveProperty('participantId');
  });

  it('requires the shared surface for its one initial Fair-Start', () => {
    expect(
      BOMB_GAMEPLAY_PLUGIN.requiredPresentationSurfaces?.({
        runtimeState,
        roundState: round(),
      }),
    ).toEqual([{ capability: 'shared' }]);
  });

  describe('answering', () => {
    it("carries the next item's own prompt when advancing", () => {
      // Each ContentItem asks its own question, so advancing changes the
      // prompt as well as the picture.
      const result = run('submit-answer', { answer: 'ميسي' });

      expect(result.roundState.prompt).toBe('من هو الثاني؟');
    });

    it('advances and switches team on a correct answer', () => {
      const result = run('submit-answer', { answer: 'ميسي' });

      expect(result.eventType).toBe('bomb-answer-correct');
      expect(result.roundState.itemIndex).toBe(1);
      expect(result.effects).toContainEqual(
        expect.objectContaining({ type: 'switch-active-team' }),
      );
    });

    it('changes nothing at all on a wrong answer', () => {
      const before = round();
      const result = run('submit-answer', { answer: 'خطأ' });

      expect(result.eventType).toBe('bomb-answer-incorrect');
      expect(result.roundState).toEqual(before);
      // No penalty and no switch: a wrong guess costs only the clock already
      // running, which is the established rule.
      expect(result.effects).not.toContainEqual(
        expect.objectContaining({ type: 'adjust-active-team-time' }),
      );
      expect(result.effects).not.toContainEqual(
        expect.objectContaining({ type: 'switch-active-team' }),
      );
    });

    it('matches accepted answers after normalization', () => {
      expect(run('submit-answer', { answer: '  ميسي  ' }).eventType).toBe(
        'bomb-answer-correct',
      );
    });
  });

  describe('skipping', () => {
    it('advances and takes three seconds off the active clock', () => {
      const result = run('skip');

      expect(result.eventType).toBe('bomb-item-skipped');
      expect(result.roundState.itemIndex).toBe(1);
      expect(result.roundState.imageUrl).toBe(items[1].imageUrl);
      expect(result.roundState.prompt).toBe(items[1].prompt);
      const { outcomeHistoryJson, ...unchanged } = result.runtimeState;
      expect({
        ...unchanged,
        lastOutcomeJson: undefined,
        beatJson: undefined,
        itemVisibleFrom: undefined,
      }).toEqual(runtimeState);
      expect(JSON.parse(String(outcomeHistoryJson))).toMatchObject([
        { itemIndex: 0, outcome: 'skipped', submittedAnswer: null },
      ]);
      expect(result.effects).toContainEqual({
        type: 'adjust-active-team-time',
        deltaMs: -3_000,
        clockStartsAt: expect.any(Date),
      });
    });

    it('does not switch team', () => {
      expect(run('skip').effects).not.toContainEqual(
        expect.objectContaining({ type: 'switch-active-team' }),
      );
    });
  });

  describe('finishing', () => {
    it('holds the last answer for a beat, then completes the round', () => {
      const result = run(
        'submit-answer',
        { answer: 'رونالدو' },
        {
          itemIndex: 1,
          prompt: items[1].prompt,
          imageUrl: items[1].imageUrl,
          answersJson: JSON.stringify(items[1].acceptedAnswers),
        },
      );

      expect(result.roundState).toMatchObject({
        phase: BOMB_LAST_BEAT_PHASE,
        itemIndex: 1,
        prompt: items[1].prompt,
      });
      expect(result.effects).toEqual([{ type: 'pause-active-turn' }]);
      const finished = BOMB_GAMEPLAY_PLUGIN.handleCommand(
        { sessionId: 's', runtimeId: 'r', activeTeamId: 'team-a' },
        {
          type: BOMB_FINISH_BEAT_COMMAND,
          payload: {},
          runtimeState: result.runtimeState,
          roundState: result.roundState,
        },
      );
      expect(finished.roundState.phase).toBe('completed');
      expect(finished.roundState.itemIndex).toBe(items.length);
      expect(finished.runtimeState).not.toHaveProperty('lastBeatUntil');
      expect(() => run(BOMB_FINISH_BEAT_COMMAND)).toThrow(
        expect.objectContaining({ code: 'BOMB_NO_LAST_BEAT' }),
      );
    });

    /** The Option A change, and the only rule-adjacent behaviour that moved. */
    it('ends the challenge — not the live session — when the clock expires, after the boom', () => {
      const result = run('expire-team');

      expect(result.eventType).toBe('bomb-clock-expired');
      // The final boom holds the room first; nothing more is asked meanwhile.
      expect(result.roundState.phase).toBe(BOMB_BOOM_PHASE);
      expect(result.roundState.endedBy).toBe('clock-expired');
      expect(typeof result.runtimeState.boomUntil).toBe('string');
      // The session must survive so the Match can score and reopen the board.
      expect(result.effects).not.toContainEqual(
        expect.objectContaining({ type: 'finish-live-session' }),
      );
      expect(() =>
        run('submit-answer', { answer: 'ميسي' }, { phase: BOMB_BOOM_PHASE }),
      ).toThrow(expect.objectContaining({ code: 'BOMB_ROUND_COMPLETE' }));
      expect(() => run('skip', {}, { phase: BOMB_BOOM_PHASE })).toThrow(
        expect.objectContaining({ code: 'BOMB_ROUND_COMPLETE' }),
      );

      // When the hold ends, the server completes the round as before.
      const finished = BOMB_GAMEPLAY_PLUGIN.handleCommand(
        { sessionId: 's', runtimeId: 'r', activeTeamId: 'team-a' },
        {
          type: BOMB_FINISH_BOOM_COMMAND,
          payload: {},
          runtimeState: result.runtimeState,
          roundState: result.roundState,
        },
      );
      expect(finished.roundState.phase).toBe('completed');
      expect(finished.roundState.endedBy).toBe('clock-expired');
      expect(finished.runtimeState).not.toHaveProperty('boomUntil');
    });

    it('lets only the server end the boom, and only while it is on screen', () => {
      expect(
        BOMB_GAMEPLAY_PLUGIN.command(BOMB_FINISH_BOOM_COMMAND),
      ).toMatchObject({ authorization: 'internal' });
      expect(() => run(BOMB_FINISH_BOOM_COMMAND)).toThrow(
        expect.objectContaining({ code: 'BOMB_NO_BOOM' }),
      );
    });

    it('refuses commands once the round is complete', () => {
      expect(() => run('skip', {}, { phase: 'completed' })).toThrow(
        expect.objectContaining({ code: 'BOMB_ROUND_COMPLETE' }),
      );
    });
  });

  describe('projections', () => {
    it('never exposes accepted answers to a player', () => {
      const projected = BOMB_GAMEPLAY_PLUGIN.projectRoundState!(round());

      expect(projected).not.toHaveProperty('answersJson');
      expect(JSON.stringify(projected)).not.toContain('ميسي');
    });

    it('exposes the current item and progress', () => {
      const projected = BOMB_GAMEPLAY_PLUGIN.projectRoundState!(round());

      expect(projected).toMatchObject({
        itemIndex: 0,
        itemCount: 2,
        imageUrl: items[0].imageUrl,
      });
    });

    it('never exposes the authored question bank in runtime state', () => {
      const projected = BOMB_GAMEPLAY_PLUGIN.projectRuntimeState!(runtimeState);

      expect(projected).not.toHaveProperty('questionsJson');
      expect(JSON.stringify(projected)).not.toContain('رونالدو');
    });
  });

  describe('the public last outcome', () => {
    const NOW = new Date('2026-01-01T00:00:10.000Z');
    const runAt = (type: string, payload: GameplayCommandPayload = {}) =>
      BOMB_GAMEPLAY_PLUGIN.handleCommand(
        { sessionId: 's', runtimeId: 'r', activeTeamId: 'team-a', now: NOW },
        { type, payload, runtimeState, roundState: round() },
      );
    const projected = (state: GameplayModeState) =>
      BOMB_GAMEPLAY_PLUGIN.projectRuntimeState(state);
    const outcomeOf = (state: GameplayModeState) => {
      const json = projected(state).lastOutcomeJson;
      return typeof json === 'string' ? JSON.parse(json) : json;
    };

    it('publishes nothing before any outcome', () => {
      expect(outcomeOf(runtimeState)).toBeNull();
    });

    it('a correct answer publishes its answer', () => {
      // The team has just said it aloud to the room, so nothing new leaks.
      const result = runAt('submit-answer', { answer: '  ميسي  ' });
      expect(outcomeOf(result.runtimeState)).toEqual({
        itemIndex: 0,
        teamId: 'team-a',
        outcome: 'correct',
        correctAnswer: 'ميسي',
        resolvedAt: NOW.toISOString(),
      });
    });

    it('a wrong attempt publishes the verdict without an answer', () => {
      const result = runAt('submit-answer', { answer: 'خطأ' });
      expect(outcomeOf(result.runtimeState)).toEqual({
        itemIndex: 0,
        teamId: 'team-a',
        outcome: 'wrong',
        resolvedAt: NOW.toISOString(),
      });
      expect(JSON.stringify(projected(result.runtimeState))).not.toContain(
        'ميسي',
      );
      // The question is still live, so the private log records nothing.
      expect(result.runtimeState.outcomeHistoryJson).toBeUndefined();
    });

    it('a skip publishes the answer of the closed question only', () => {
      // Owner, 2026-12-27: the beat after a skip shows what it was.
      const result = runAt('skip');
      const view = projected(result.runtimeState);
      expect(outcomeOf(result.runtimeState)).toEqual({
        itemIndex: 0,
        teamId: 'team-a',
        outcome: 'skipped',
        correctAnswer: 'ميسي',
        resolvedAt: NOW.toISOString(),
      });
      expect(view).not.toHaveProperty('outcomeHistoryJson');
      expect(JSON.stringify(view)).not.toContain('رونالدو');
    });

    it('the final boom tells the room the answer of the question on screen', () => {
      // The clock that runs out ends the challenge: nothing is asked again
      // after it, so the answer can be shown. Only the display spelling — the
      // other accepted spellings stay private.
      const result = runAt('expire-team');
      expect(outcomeOf(result.runtimeState)).toEqual({
        itemIndex: 0,
        teamId: 'team-a',
        outcome: 'timeout',
        correctAnswer: 'ميسي',
        resolvedAt: NOW.toISOString(),
        boom: true,
      });
      expect(result.roundState.endedBy).toBe('clock-expired');
      // The room holds the boom for BOMB_BOOM_HOLD_MS before the result.
      expect(projected(result.runtimeState).boomUntil).toBe(
        new Date(NOW.getTime() + BOMB_BOOM_HOLD_MS).toISOString(),
      );
      const view = projected(result.runtimeState);
      expect(view).not.toHaveProperty('outcomeHistoryJson');
      expect(JSON.stringify(view)).not.toContain('رونالدو');
    });

    it('names the end of the beat in every clock effect, and nothing else', () => {
      const clockStartsAt = new Date(NOW.getTime() + BOMB_BEAT_MS);
      expect(runAt('submit-answer', { answer: 'ميسي' }).effects).toEqual([
        {
          type: 'switch-active-team',
          teamId: '',
          reason: 'bomb-answer-correct',
          clockStartsAt,
        },
      ]);
      expect(runAt('submit-answer', { answer: 'خطأ' }).effects).toEqual([
        { type: 'emit-runtime-event', eventType: 'bomb-answer-incorrect' },
      ]);
      expect(runAt('skip').effects).toEqual([
        { type: 'adjust-active-team-time', deltaMs: -3_000, clockStartsAt },
        { type: 'emit-runtime-event', eventType: 'bomb-item-skipped' },
      ]);
      expect(runAt('expire-team').effects).toEqual([
        { type: 'emit-runtime-event', eventType: 'bomb-clock-expired' },
      ]);
    });

    describe('a question asked with something taken off its picture', () => {
      const WHOLE = '/uploads/a-whole.webp';
      const state = {
        ...runtimeState,
        questionsJson: JSON.stringify([
          {
            id: 'q1',
            prompt: items[0].prompt,
            items: [
              { ...items[0], revealUrl: WHOLE },
              { ...items[1], revealUrl: '/uploads/b-whole.webp' },
            ],
          },
        ]),
      };
      const act = (
        type: string,
        payload: GameplayCommandPayload = {},
        runtime: GameplayModeState = state,
      ) =>
        BOMB_GAMEPLAY_PLUGIN.handleCommand(
          { sessionId: 's', runtimeId: 'r', activeTeamId: 'team-a', now: NOW },
          { type, payload, runtimeState: runtime, roundState: round() },
        );
      /** All that any screen is sent, a reloaded one included. */
      const sent = (runtime: GameplayModeState, asked: GameplayModeState) =>
        JSON.stringify([
          BOMB_GAMEPLAY_PLUGIN.projectRuntimeState(runtime),
          BOMB_GAMEPLAY_PLUGIN.projectRoundState(asked),
          BOMB_GAMEPLAY_PLUGIN.upcomingMedia!(runtime, asked, 5),
        ]);

      it('keeps the whole one from every screen while it is open', () => {
        const first = BOMB_GAMEPLAY_PLUGIN.createInitialRoundState!({
          runtimeState: state,
        } as never);
        expect(sent(state, first)).toContain('/uploads/a.webp');
        expect(sent(state, first)).toContain('/uploads/b.webp');
        expect(sent(state, first)).not.toContain('whole');
        const missed = act('submit-answer', { answer: 'خطأ' });
        expect(sent(missed.runtimeState, missed.roundState)).not.toContain(
          'whole',
        );
        expect(JSON.stringify(missed.eventPayload)).not.toContain('whole');
      });

      it.each([
        ['a right answer', 'submit-answer', { answer: 'ميسي' }],
        ['a skip', 'skip', {}],
        ['the boom', 'expire-team', {}],
      ])('tells it with the answer, after %s', (_, type, payload) => {
        const result = act(type, payload);
        expect(outcomeOf(result.runtimeState)).toMatchObject({
          itemIndex: 0,
          correctAnswer: 'ميسي',
          revealUrl: WHOLE,
        });
        // The question that is next keeps its own.
        expect(sent(result.runtimeState, result.roundState)).not.toContain(
          'b-whole',
        );
      });

      it('keeps it when the clock ran out before the question was used', () => {
        const justShown = new Date(NOW.getTime() - 100).toISOString();
        const result = BOMB_GAMEPLAY_PLUGIN.handleCommand(
          {
            sessionId: 's',
            runtimeId: 'r',
            activeTeamId: 'team-a',
            now: NOW,
            clockRanOutAt: NOW,
          },
          {
            type: 'expire-team',
            payload: {},
            runtimeState: { ...state, itemVisibleFrom: justShown },
            roundState: round(),
          },
        );
        expect(sent(result.runtimeState, result.roundState)).not.toContain(
          'whole',
        );
      });
    });

    it('the outcome survives runtime validation', () => {
      const result = runAt('skip');
      expect(
        BOMB_GAMEPLAY_PLUGIN.validateRuntimeState(result.runtimeState)
          .lastOutcomeJson,
      ).toBe(result.runtimeState.lastOutcomeJson);
    });
  });

  describe('authority', () => {
    it('lets the active participant answer and skip without a host', () => {
      expect(BOMB_GAMEPLAY_PLUGIN.command!('submit-answer')).toMatchObject({
        authorization: 'active-participant',
      });
      expect(BOMB_GAMEPLAY_PLUGIN.command!('skip')).toMatchObject({
        authorization: 'active-participant',
      });
    });

    it('exposes no host adjudication command', () => {
      expect(BOMB_GAMEPLAY_PLUGIN.command!('adjudicate')).toBeUndefined();
      expect(BOMB_GAMEPLAY_PLUGIN.command!('mark-correct')).toBeUndefined();
    });
  });

  describe('multimodal support', () => {
    const multimodalItems = [
      {
        prompt: 'بيلينغهام... وش اسمه الأول؟',
        media: { type: 'none' as const },
        imageUrl: '',
        altText: '',
        acceptedAnswers: ['جود'],
      },
      {
        prompt: 'من صاحب هذه الأغنية؟',
        media: {
          type: 'audio' as const,
          url: '/audio/track.mp3',
          altText: 'أغنية',
        },
        imageUrl: '',
        altText: 'أغنية',
        acceptedAnswers: ['محمد عبده'],
      },
      {
        prompt: 'ما هذا الشعار؟',
        media: {
          type: 'image' as const,
          url: '/img/crest.webp',
          altText: 'شعار',
        },
        imageUrl: '/img/crest.webp',
        altText: 'شعار',
        acceptedAnswers: ['ريال مدريد'],
      },
    ];

    const multiRuntimeState = {
      phase: 'ready',
      questionIndex: 0,
      questionsJson: JSON.stringify([
        {
          id: 'q_multi',
          prompt: multimodalItems[0].prompt,
          items: multimodalItems,
        },
      ]),
    };

    it('initializes round with text-only item correctly', () => {
      const initial = BOMB_GAMEPLAY_PLUGIN.createInitialRoundState!({
        runtimeState: multiRuntimeState,
      } as never);

      expect(initial).toMatchObject({
        phase: 'presenting',
        prompt: 'بيلينغهام... وش اسمه الأول؟',
        mediaType: 'none',
        mediaUrl: '',
        imageUrl: '',
        itemIndex: 0,
        itemCount: 3,
      });
    });

    it('advances from text-only to audio item on correct answer', () => {
      const initial = BOMB_GAMEPLAY_PLUGIN.createInitialRoundState!({
        runtimeState: multiRuntimeState,
      } as never);

      const result = BOMB_GAMEPLAY_PLUGIN.handleCommand!(
        {} as never,
        {
          type: 'submit-answer',
          payload: { answer: 'جود' },
          runtimeState: multiRuntimeState,
          roundState: initial,
        } as never,
      );

      expect(result.eventType).toBe('bomb-answer-correct');
      expect(result.roundState).toMatchObject({
        itemIndex: 1,
        prompt: 'من صاحب هذه الأغنية؟',
        mediaType: 'audio',
        mediaUrl: '/audio/track.mp3',
        imageUrl: '',
      });
    });

    it('advances from audio to image item on skip', () => {
      const audioRound = {
        phase: 'presenting',
        questionId: 'q_multi',
        prompt: multimodalItems[1].prompt,
        itemIndex: 1,
        itemCount: 3,
        mediaType: 'audio',
        mediaUrl: '/audio/track.mp3',
        imageUrl: '',
        altText: 'أغنية',
        answersJson: JSON.stringify(multimodalItems[1].acceptedAnswers),
      };

      const result = BOMB_GAMEPLAY_PLUGIN.handleCommand!(
        {} as never,
        {
          type: 'skip',
          payload: {},
          runtimeState: multiRuntimeState,
          roundState: audioRound,
        } as never,
      );

      expect(result.eventType).toBe('bomb-item-skipped');
      expect(result.effects).toContainEqual(
        expect.objectContaining({
          type: 'adjust-active-team-time',
          deltaMs: -3_000,
        }),
      );
      expect(result.roundState).toMatchObject({
        itemIndex: 2,
        prompt: 'ما هذا الشعار؟',
        mediaType: 'image',
        mediaUrl: '/img/crest.webp',
        imageUrl: '/img/crest.webp',
      });
    });
  });

  describe('itemIndex guard and invisible format marks', () => {
    it('strips invisible format characters from heard on an incorrect answer and matches RLM-prefixed answers', () => {
      const rlmRuntime = {
        phase: 'ready',
        questionIndex: 0,
        questionsJson: JSON.stringify([
          {
            id: 'q-rlm',
            prompt: 'وش هذا الحيوان؟',
            items: [
              {
                prompt: 'وش هذا الحيوان؟',
                acceptedAnswers: ['النسر', 'Eagle'],
              },
              {
                prompt: 'وش هذا؟',
                acceptedAnswers: ['الدب', 'Bear'],
              },
            ],
          },
        ]),
      };
      const rlmRound = {
        phase: 'presenting',
        questionId: 'q-rlm',
        prompt: 'وش هذا الحيوان؟',
        itemIndex: 0,
        itemCount: 2,
        mediaType: 'none',
        mediaUrl: '',
        imageUrl: '',
        altText: '',
        answersJson: JSON.stringify(['النسر', 'Eagle']),
      };

      const matched = BOMB_GAMEPLAY_PLUGIN.handleCommand!(
        {} as never,
        {
          type: 'submit-answer',
          payload: { answer: '\u200Fالنسر', itemIndex: 0 },
          runtimeState: rlmRuntime,
          roundState: rlmRound,
        } as never,
      );
      expect(matched.eventType).toBe('bomb-answer-correct');

      const missed = BOMB_GAMEPLAY_PLUGIN.handleCommand!(
        {} as never,
        {
          type: 'submit-answer',
          payload: { answer: '\u200Fالصقر', itemIndex: 0 },
          runtimeState: rlmRuntime,
          roundState: rlmRound,
        } as never,
      );
      expect(missed.eventType).toBe('bomb-answer-incorrect');
      expect(missed.eventPayload).toMatchObject({ heard: 'الصقر' });
    });

    it('accepts optional itemIndex on submit-answer and skip validators', () => {
      const submitDef = BOMB_GAMEPLAY_PLUGIN.command('submit-answer')!;
      const skipDef = BOMB_GAMEPLAY_PLUGIN.command('skip')!;

      expect(
        submitDef.validatePayload({ answer: 'ميسي', itemIndex: 0 }),
      ).toEqual({
        answer: 'ميسي',
        itemIndex: 0,
      });
      expect(
        submitDef.validatePayload({ answer: 'ميسي', itemIndex: '2' }),
      ).toEqual({
        answer: 'ميسي',
        itemIndex: 2,
      });
      expect(submitDef.validatePayload({ answer: 'ميسي' })).toEqual({
        answer: 'ميسي',
      });
      expect(skipDef.validatePayload({})).toEqual({});
      expect(skipDef.validatePayload({ itemIndex: 1 })).toEqual({
        itemIndex: 1,
      });
      expect(skipDef.validatePayload({ itemIndex: '3' })).toEqual({
        itemIndex: 3,
      });

      expect(() =>
        submitDef.validatePayload({ answer: 'ميسي', itemIndex: -1 }),
      ).toThrow(/itemIndex/);
      expect(() => skipDef.validatePayload({ itemIndex: -1 })).toThrow(
        /itemIndex/,
      );
      expect(() => skipDef.validatePayload({ extra: 1 })).toThrow();
    });

    it('refuses a stale submit-answer quietly with BOMB_ITEM_MOVED_ON', () => {
      expect(() =>
        run(
          'submit-answer',
          { answer: 'ميسي', itemIndex: 0 },
          { itemIndex: 1 },
        ),
      ).toThrow(expect.objectContaining({ code: 'BOMB_ITEM_MOVED_ON' }));
    });

    it('refuses a stale skip quietly with BOMB_ITEM_MOVED_ON', () => {
      expect(() => run('skip', { itemIndex: 0 }, { itemIndex: 1 })).toThrow(
        expect.objectContaining({ code: 'BOMB_ITEM_MOVED_ON' }),
      );
    });

    it('behaves as before when itemIndex matches or is absent', () => {
      const answeredWithIndex = run('submit-answer', {
        answer: 'ميسي',
        itemIndex: 0,
      });
      expect(answeredWithIndex.eventType).toBe('bomb-answer-correct');
      expect(answeredWithIndex.roundState.itemIndex).toBe(1);

      const skippedWithIndex = run('skip', { itemIndex: 0 });
      expect(skippedWithIndex.eventType).toBe('bomb-item-skipped');
      expect(skippedWithIndex.roundState.itemIndex).toBe(1);
      expect(skippedWithIndex.effects).toContainEqual({
        type: 'adjust-active-team-time',
        deltaMs: -3000,
        clockStartsAt: expect.any(Date),
      });

      const answeredWithoutIndex = run('submit-answer', { answer: 'ميسي' });
      expect(answeredWithoutIndex.eventType).toBe('bomb-answer-correct');

      const skippedWithoutIndex = run('skip', {});
      expect(skippedWithoutIndex.eventType).toBe('bomb-item-skipped');
    });
  });

  describe('skip via and compact mic evidence in runtime events', () => {
    it('accepts optional via and clientJson on skip and stores them on bomb-item-skipped', () => {
      const skipDef = BOMB_GAMEPLAY_PLUGIN.command('skip')!;
      const clientJson = JSON.stringify({
        src: 'final',
        eng: 'ios',
        cont: false,
        engines: 2,
        errors: ['no-speech'],
        extraSecret: 'drop-me',
      });
      expect(
        skipDef.validatePayload({ itemIndex: 0, via: 'voice', clientJson }),
      ).toEqual({
        itemIndex: 0,
        via: 'voice',
        clientJson,
      });
      expect(() => skipDef.validatePayload({ via: 'telepathy' })).toThrow();

      const skipped = run('skip', { itemIndex: 0, via: 'voice', clientJson });
      expect(skipped.eventType).toBe('bomb-item-skipped');
      expect(skipped.eventPayload.via).toBe('voice');
      expect(JSON.parse(String(skipped.eventPayload.mic))).toEqual({
        src: 'final',
        eng: 'ios',
        cont: false,
        engines: 2,
        errors: ['no-speech'],
      });
    });

    it('stores compact mic evidence on correct and incorrect answers, drops unknown keys, and caps at 300 chars', () => {
      const spokenJson = JSON.stringify({
        src: 'final',
        eng: 'android',
        cont: true,
        hearMs: 420,
        interims: 3,
        engines: 1,
        errors: ['network'],
        rawAudio: 'never-keep',
      });
      const hit = run('submit-answer', {
        answer: 'ميسي',
        itemIndex: 0,
        clientJson: spokenJson,
      });
      expect(hit.eventType).toBe('bomb-answer-correct');
      expect(JSON.parse(String(hit.eventPayload.mic))).toEqual({
        src: 'final',
        eng: 'android',
        cont: true,
        engines: 1,
        errors: ['network'],
      });

      const typedMiss = run('submit-answer', {
        answer: 'خطأ',
        itemIndex: 0,
        clientJson: JSON.stringify({ src: 'typed', state: 'listening' }),
      });
      expect(typedMiss.eventType).toBe('bomb-answer-incorrect');
      // Why the player typed: what the mic was doing at that moment.
      expect(JSON.parse(String(typedMiss.eventPayload.mic))).toEqual({
        src: 'typed',
        state: 'listening',
      });
      expect(typedMiss.eventPayload).not.toHaveProperty('correctAnswer');

      const hugeErrors = Array.from(
        { length: 10 },
        (_, i) => `err-${i}-${'x'.repeat(60)}`,
      );
      const capped = run('submit-answer', {
        answer: 'ميسي',
        itemIndex: 0,
        clientJson: JSON.stringify({
          src: 'final',
          eng: 'desktop',
          cont: true,
          engines: 4,
          errors: hugeErrors,
        }),
      });
      expect(String(capped.eventPayload.mic).length).toBeLessThanOrEqual(300);
      expect(() => JSON.parse(String(capped.eventPayload.mic))).not.toThrow();
    });
  });
});

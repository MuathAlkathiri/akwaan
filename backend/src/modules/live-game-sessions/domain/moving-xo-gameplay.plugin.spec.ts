import { GameplayModeState } from './gameplay-mode.plugin';
import {
  MOVING_XO_DECISIVE_AFTER_MOVES,
  createMovingXoBoard,
} from './moving-xo-board';
import {
  MOVING_XO_COMMANDS,
  MOVING_XO_GAMEPLAY_PLUGIN as PLUGIN,
  MOVING_XO_PLACEMENT_SECONDS,
  MOVING_XO_QUESTION_SECONDS,
  MOVING_XO_TURN_ACTION,
  movingXoResult,
} from './moving-xo-gameplay.plugin';
import { RESOLUTION_REVEAL_MS } from './resolution-pacing';
import { challengeCountVisibleFrom } from './challenge-count';
import {
  buildTeamRotations,
  createTeamActionAssignmentState,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
} from './team-action-assignment';

const X = 'team-x';
const O = 'team-o';
const NOW = new Date('2026-10-06T12:00:00.000Z');

const QUESTION = {
  contentItemId: 'item-1',
  scopeId: 'scope-1',
  answerMode: 'match' as const,
  prompt: { text: 'من هذا؟' },
  acceptedAnswers: ['جورج قرداحي'],
};

function runtime(over: Record<string, unknown> = {}): GameplayModeState {
  return {
    phase: 'answering',
    activeTeamId: X,
    teamIds: [X, O],
    board: createMovingXoBoard([X, O]),
    successfulMoveCount: 0,
    decisivePhase: false,
    pendingMove: false,
    question: QUESTION,
    presentedContentItemIds: [QUESTION.contentItemId],
    deadlineAt: new Date(NOW.getTime() + 15_000).toISOString(),
    winningTeamId: null,
    outcome: null,
    ...over,
  } as unknown as GameplayModeState;
}

function run(
  type: string,
  payload: Record<string, unknown>,
  state: GameplayModeState,
  context: Record<string, unknown> = {},
) {
  return PLUGIN.handleCommand(
    {
      sessionId: 's',
      runtimeId: 'r',
      activeTeamId: X,
      now: NOW,
      // The puzzle and depletion only ever come from the server's supplier.
      ...(type === MOVING_XO_COMMANDS.openQuestion ||
      type === MOVING_XO_COMMANDS.exhausted
        ? { serverOwnedCommand: true }
        : {}),
      ...context,
    } as never,
    {
      type,
      payload: payload as never,
      runtimeState: state,
      roundState: {} as GameplayModeState,
    },
  );
}

const state = (result: { runtimeState: GameplayModeState }) =>
  result.runtimeState as unknown as Record<string, unknown>;

describe('Moving XO plugin — initial state', () => {
  it('starts with the canonical Match turn owner, not a coin flip', () => {
    const created = PLUGIN.createInitialRuntimeState({
      sessionId: 's',
      runtimeId: 'r',
      activeTeamId: O,
      initialState: { teamIds: [X, O] } as unknown as GameplayModeState,
    } as never) as unknown as Record<string, unknown>;
    expect(created.activeTeamId).toBe(O);
    // No deck: the challenge opens owing its first puzzle rather than holding one.
    expect(created.phase).toBe('question-pending');
    expect(created.question).toBeNull();
    expect(created.presentedContentItemIds).toEqual([]);
    expect(created.successfulMoveCount).toBe(0);
    expect(created.decisivePhase).toBe(false);
    expect(created.pendingMove).toBe(false);
  });

  it('rejects a runtime that owes a move outside placement', () => {
    expect(() =>
      PLUGIN.validateRuntimeState(
        runtime({ pendingMove: true, phase: 'answering' }),
      ),
    ).toThrow(/earned move/);
  });

  it('rejects a malformed board or team set', () => {
    expect(() =>
      PLUGIN.validateRuntimeState(runtime({ teamIds: [X] })),
    ).toThrow();
    expect(() =>
      PLUGIN.validateRuntimeState(
        runtime({ board: { cells: [], markOrder: {} } }),
      ),
    ).toThrow(/nine-cell/);
  });
});

describe('Moving XO plugin — answering', () => {
  it('a correct answer opens placement and earns exactly one move', () => {
    const next = state(
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime()),
    );
    expect(next.phase).toBe('placement');
    expect(next.pendingMove).toBe(true);
    expect(next.activeTeamId).toBe(X);
    expect(next.successfulMoveCount).toBe(0); // not until the placement commits
    expect(next.deadlineAt).toBe(
      new Date(
        NOW.getTime() +
          RESOLUTION_REVEAL_MS +
          MOVING_XO_PLACEMENT_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it('normalizes through the canonical matcher rather than a local variant', () => {
    // Hamza folding is the shared normalizer's job; the plugin must inherit it.
    const next = state(
      run(
        MOVING_XO_COMMANDS.answer,
        { answer: 'جورج قرداحى' },
        runtime({
          question: { ...QUESTION, acceptedAnswers: ['جورج قرداحي'] },
        }),
      ),
    );
    expect(next.phase).toBe('placement');
  });

  describe('a proverb, judged by its key words', () => {
    const PROVERB = {
      ...QUESTION,
      acceptedAnswers: ['القرد في عين أمه غزال'],
      keyWords: ['قرد', 'غزال'],
    };
    const answered = (answer: string, question: object = PROVERB) =>
      state(run(MOVING_XO_COMMANDS.answer, { answer }, runtime({ question })));

    it('is right with the words in any order, and with one typo', () => {
      for (const answer of [
        'القرد في عين أمه غزال',
        'غزال القرد بعين امه',
        'القرد في عين امه غزل',
      ])
        expect(answered(answer).phase).toBe('placement');
    });

    it('is wrong with one of them, or with another proverb', () => {
      for (const answer of ['القرد', 'غزال', 'إذا غاب القط العب يا فار'])
        expect(answered(answer).activeTeamId).toBe(O);
    });

    it('shows the proverb as written, and never the key words', () => {
      const next = answered('غزال القرد بعين امه');
      expect(
        JSON.parse(String((next as any).lastAnswerRevealJson)).correctAnswer,
      ).toBe('القرد في عين أمه غزال');
      for (const teamId of [X, O, undefined]) {
        const seen = JSON.stringify([
          PLUGIN.projectRuntimeState(runtime({ question: PROVERB })),
          PLUGIN.projectRuntimeStateForActor?.(runtime({ question: PROVERB }), {
            teamId,
          } as never),
          PLUGIN.projectRuntimeState(next as never),
        ]);
        expect(seen).not.toContain('keyWords');
        expect(
          JSON.stringify(
            PLUGIN.projectRuntimeState(runtime({ question: PROVERB })),
          ),
        ).not.toContain('غزال');
      }
    });

    it('leaves an item without key words judged whole, as before', () => {
      const plain = { ...PROVERB, keyWords: undefined };
      expect(answered('القرد في عين أمه غزال', plain).phase).toBe('placement');
      expect(answered('غزال القرد بعين امه', plain).activeTeamId).toBe(O);
      expect(answered('القرد في عين امه غزل', plain).activeTeamId).toBe(O);
    });
  });

  it('a wrong answer earns nothing and passes the turn', () => {
    const result = run(MOVING_XO_COMMANDS.answer, { answer: 'خطأ' }, runtime());
    const next = state(result);
    expect(next.pendingMove).toBe(false);
    expect(next.activeTeamId).toBe(O);
    // The turn owes a fresh puzzle; no clock may run until one exists.
    expect(next.phase).toBe('question-pending');
    expect(next.question).toBeNull();
    expect(next.deadlineAt).toBeNull();
    expect(next.successfulMoveCount).toBe(0);
    expect(result.effects).toContainEqual({
      type: 'switch-active-team',
      teamId: O,
      reason: 'moving-xo-wrong-answer',
    });
    // The checkpoint belongs to the puzzle, so it opens with the puzzle.
    expect(result.prepareNextPresentation).toBeUndefined();
  });

  it('refuses an answer while a placement is owed', () => {
    expect(() =>
      run(
        MOVING_XO_COMMANDS.answer,
        { answer: 'جورج قرداحي' },
        runtime({ phase: 'placement', pendingMove: true }),
      ),
    ).toThrow(/No puzzle is open/);
  });

  it('refuses the opponent', () => {
    expect(() =>
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime(), {
        activeTeamId: O,
      }),
    ).toThrow(/active team/);
  });
});

describe('Moving XO plugin — placement authority', () => {
  const placing = runtime({ phase: 'placement', pendingMove: true });

  it('commits a legal placement, counts it, and passes the turn', () => {
    const result = run(MOVING_XO_COMMANDS.place, { cell: 4 }, placing);
    const next = state(result);
    expect((next.board as { cells: unknown[] }).cells[4]).toBe(X);
    expect(next.successfulMoveCount).toBe(1);
    expect(next.pendingMove).toBe(false);
    expect(next.activeTeamId).toBe(O);
    expect(next.phase).toBe('question-pending');
    expect(result.prepareNextPresentation).toBeUndefined();
  });

  it('refuses a placement with no earned move', () => {
    expect(() => run(MOVING_XO_COMMANDS.place, { cell: 4 }, runtime())).toThrow(
      /earned move/,
    );
  });

  it('refuses a second placement once the move is spent', () => {
    const after = run(
      MOVING_XO_COMMANDS.place,
      { cell: 4 },
      placing,
    ).runtimeState;
    // Two independent guards now refuse it, and both matter. A replay from the
    // original team is refused because the turn has moved on...
    expect(() => run(MOVING_XO_COMMANDS.place, { cell: 0 }, after)).toThrow(
      /active team/,
    );
    // ...and even addressed as the team that now holds the turn, there is no
    // earned move to spend, so a duplicate can never place twice.
    expect(() =>
      run(MOVING_XO_COMMANDS.place, { cell: 0 }, after, { activeTeamId: O }),
    ).toThrow(/earned move/);
  });

  it('refuses the opponent placing', () => {
    expect(() =>
      run(MOVING_XO_COMMANDS.place, { cell: 4 }, placing, { activeTeamId: O }),
    ).toThrow(/active team/);
  });

  it.each([
    [
      'an occupied opponent cell',
      { cells: [O, null, null, null, null, null, null, null, null] },
    ],
  ])('refuses %s', (_label, boardOver) => {
    const board = { ...createMovingXoBoard([X, O]), ...boardOver };
    expect(() =>
      run(
        MOVING_XO_COMMANDS.place,
        { cell: 0 },
        runtime({
          ...({ phase: 'placement', pendingMove: true } as object),
          board,
        }),
      ),
    ).toThrow(/Illegal placement/);
  });

  it('refuses an out-of-range cell', () => {
    expect(() => run(MOVING_XO_COMMANDS.place, { cell: 99 }, placing)).toThrow(
      /Illegal placement/,
    );
  });

  /**
   * Superseded: §23.11 used to let any teammate place, first valid commit
   * winning. The approved global-captain rule gives the turn to one phone, so a
   * second placement is refused whether it races or not — see "the turn
   * holder" below for the teammate case.
   */
  it('spends the earned move exactly once', () => {
    const first = run(
      MOVING_XO_COMMANDS.place,
      { cell: 0 },
      placing,
    ).runtimeState;
    expect(() => run(MOVING_XO_COMMANDS.place, { cell: 8 }, first)).toThrow();
    const cells = (first as unknown as { board: { cells: unknown[] } }).board
      .cells;
    expect(cells.filter((owner) => owner === X)).toHaveLength(1);
    expect(cells[8]).toBeNull();
  });
});

describe('Moving XO plugin — keeping the mark about to move', () => {
  const held = (over: Record<string, unknown> = {}) =>
    runtime({
      phase: 'placement',
      pendingMove: true,
      successfulMoveCount: 6,
      board: {
        cells: [X, O, null, null, X, O, O, X, null],
        markOrder: { [X]: [0, 4, 7], [O]: [1, 5, 6] },
      },
      ...over,
    });
  const legalCells = (from: GameplayModeState) =>
    (
      PLUGIN.projectRuntimeStateForActor?.(from, {
        teamId: X,
      } as never) as unknown as { legalCells: number[] }
    ).legalCells;

  it('offers the oldest mark beside the empty cells', () => {
    expect(legalCells(held())).toEqual([0, 2, 3, 8]);
  });

  it('spends the move, changes no cell, and passes the turn', () => {
    const before = held();
    const next = state(run(MOVING_XO_COMMANDS.place, { cell: 0 }, before));
    expect(next.board).toEqual({
      cells: [X, O, null, null, X, O, O, X, null],
      markOrder: { [X]: [4, 7, 0], [O]: [1, 5, 6] },
    });
    expect(next.successfulMoveCount).toBe(7);
    expect(next.pendingMove).toBe(false);
    expect(next.activeTeamId).toBe(O);
    expect(next.phase).toBe('question-pending');
    expect(JSON.parse(String(next.lastMoveJson))).toMatchObject({
      teamId: X,
      cell: 0,
      fromCell: 0,
    });
  });

  it('counts as move #12 and opens الحسم', () => {
    const next = state(
      run(
        MOVING_XO_COMMANDS.place,
        { cell: 0 },
        held({ successfulMoveCount: MOVING_XO_DECISIVE_AFTER_MOVES - 1 }),
      ),
    );
    expect(next.successfulMoveCount).toBe(MOVING_XO_DECISIVE_AFTER_MOVES);
    expect(next.decisivePhase).toBe(true);
  });

  it('neither offers nor accepts it in الحسم', () => {
    const decisive = held({ decisivePhase: true, successfulMoveCount: 12 });
    expect(legalCells(decisive)).toEqual([2, 3, 8]);
    expect(() => run(MOVING_XO_COMMANDS.place, { cell: 0 }, decisive)).toThrow(
      /Illegal placement/,
    );
  });
});

describe('Moving XO plugin — deadlines', () => {
  it('declares one owner, armed only in the answering phase', () => {
    expect(PLUGIN.deadline).toMatchObject({
      source: 'runtime-state',
      commandType: MOVING_XO_COMMANDS.expireQuestion,
      activePhases: ['answering'],
      // The first puzzle is drawn inside the launch, before any surface has
      // acknowledged anything, so the one-time activation has to hold its clock.
      requiresPresentationActivation: true,
    });
    // `question-pending` is listed nowhere, so a turn waiting for content runs
    // no clock at all.
    expect(PLUGIN.deadline).not.toMatchObject({
      activePhases: expect.arrayContaining(['question-pending']),
    });
  });

  it('re-anchors the question window on presentation activation', () => {
    const activated = PLUGIN.activatePresentation?.(
      runtime({ deadlineAt: null }),
      NOW,
      { sessionId: 's', runtimeId: 'r' } as never,
    ) as unknown as Record<string, unknown>;
    // The first puzzle opens behind the 3-2-1 count; the window runs from it.
    const opensAt = challengeCountVisibleFrom(NOW);
    expect(activated.visibleFrom).toBe(opensAt.toISOString());
    expect(activated.deadlineAt).toBe(
      new Date(
        opensAt.getTime() + MOVING_XO_QUESTION_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it('a question timeout behaves exactly like a wrong answer', () => {
    const expired = runtime({
      deadlineAt: new Date(NOW.getTime() - 1).toISOString(),
    });
    const next = state(run(MOVING_XO_COMMANDS.expireQuestion, {}, expired));
    expect(next.activeTeamId).toBe(O);
    expect(next.pendingMove).toBe(false);
    expect(next.successfulMoveCount).toBe(0);
    expect(next.phase).toBe('question-pending');
  });

  it('a placement timeout forfeits the move and mutates no cell', () => {
    const expired = runtime({
      phase: 'placement',
      pendingMove: true,
      deadlineAt: new Date(NOW.getTime() - 1).toISOString(),
    });
    const next = state(run(MOVING_XO_COMMANDS.expirePlacement, {}, expired));
    expect(next.pendingMove).toBe(false);
    expect(next.successfulMoveCount).toBe(0);
    expect(
      (next.board as { cells: unknown[] }).cells.every((c) => c === null),
    ).toBe(true);
    expect(next.activeTeamId).toBe(O);
  });

  it('refuses an early forfeit even from the controller', () => {
    expect(() => run(MOVING_XO_COMMANDS.expireQuestion, {}, runtime())).toThrow(
      /has not elapsed/,
    );
  });
});

describe('Moving XO plugin — terminal outcomes', () => {
  function boardWith(
    cells: (string | null)[],
    order: Record<string, number[]>,
  ) {
    return { cells, markOrder: order };
  }

  it('completes on a win and names the team', () => {
    const almost = runtime({
      phase: 'placement',
      pendingMove: true,
      board: boardWith([X, X, null, null, null, null, null, null, null], {
        [X]: [0, 1],
        [O]: [],
      }),
      successfulMoveCount: 4,
    });
    const next = state(run(MOVING_XO_COMMANDS.place, { cell: 2 }, almost));
    expect(next.phase).toBe('completed');
    expect(next.outcome).toBe('win');
    expect(next.winningTeamId).toBe(X);
    expect(next.deadlineAt).toBeNull();
    // Nobody named on a placement from an unidentified caller.
    expect(next.decidingParticipantId).toBeNull();
  });

  it('names the player who placed the winning mark (batch 7)', () => {
    const almost = runtime({
      phase: 'placement',
      pendingMove: true,
      board: boardWith([X, X, null, null, null, null, null, null, null], {
        [X]: [0, 1],
        [O]: [],
      }),
      successfulMoveCount: 4,
    });
    const next = state(
      run(MOVING_XO_COMMANDS.place, { cell: 2 }, almost, {
        submitterParticipantId: 'px',
      }),
    );
    expect(next.decidingParticipantId).toBe('px');
    expect(movingXoResult(next as never)?.decidingParticipantId).toBe('px');
  });

  it('enters الحسم after a non-winning move #12', () => {
    const next = state(
      run(
        MOVING_XO_COMMANDS.place,
        { cell: 4 },
        runtime({
          phase: 'placement',
          pendingMove: true,
          successfulMoveCount: MOVING_XO_DECISIVE_AFTER_MOVES - 1,
        }),
      ),
    );
    expect(next.successfulMoveCount).toBe(MOVING_XO_DECISIVE_AFTER_MOVES);
    expect(next.decisivePhase).toBe(true);
    expect(next.phase).toBe('question-pending');
  });

  it('a winning move #12 wins and never enters الحسم', () => {
    const next = state(
      run(
        MOVING_XO_COMMANDS.place,
        { cell: 2 },
        runtime({
          phase: 'placement',
          pendingMove: true,
          successfulMoveCount: MOVING_XO_DECISIVE_AFTER_MOVES - 1,
          board: boardWith([X, X, null, null, null, null, null, null, null], {
            [X]: [0, 1],
            [O]: [],
          }),
        }),
      ),
    );
    expect(next.outcome).toBe('win');
    expect(next.decisivePhase).toBe(false);
  });

  it('draws when الحسم fills the board with no winner', () => {
    // X: 0,1,5,6,7 · O: 2,3,4,8 — cell 7 is the last empty square.
    const next = state(
      run(
        MOVING_XO_COMMANDS.place,
        { cell: 7 },
        runtime({
          phase: 'placement',
          pendingMove: true,
          decisivePhase: true,
          successfulMoveCount: 18,
          board: boardWith([X, X, O, O, O, X, X, null, O], {
            [X]: [0, 1, 5, 6],
            [O]: [2, 3, 4, 8],
          }),
        }),
      ),
    );
    expect(next.phase).toBe('completed');
    expect(next.outcome).toBe('draw');
    expect(next.winningTeamId).toBeNull();
  });

  it('refuses any action after completion', () => {
    const done = runtime({ phase: 'completed', outcome: 'draw' });
    expect(() => run(MOVING_XO_COMMANDS.answer, { answer: 'x' }, done)).toThrow(
      /has ended/,
    );
    expect(() => run(MOVING_XO_COMMANDS.place, { cell: 0 }, done)).toThrow(
      /has ended/,
    );
  });
});

describe('Moving XO plugin — projection and privacy', () => {
  // A placement never holds a puzzle: the answer is already given, so the item
  // and its answer leave committed state at the correct answer.
  const placing = runtime({
    phase: 'placement',
    pendingMove: true,
    question: null,
  });

  it('never projects accepted answers in the public view', () => {
    const projected = JSON.stringify(PLUGIN.projectRuntimeState(runtime()));
    expect(projected).not.toContain('acceptedAnswers');
    expect(projected).not.toContain('جورج قرداحي');
  });

  it('never projects accepted answers to any actor', () => {
    for (const teamId of [X, O, undefined]) {
      const projected = JSON.stringify(
        PLUGIN.projectRuntimeStateForActor?.(runtime(), {
          teamId,
        } as never),
      );
      expect(projected).not.toContain('acceptedAnswers');
      expect(projected).not.toContain('جورج قرداحي');
    }
  });

  it('never projects the right option id of a multiple-choice puzzle', () => {
    const mc = runtime({
      question: {
        contentItemId: 'item-mc',
        scopeId: 'scope-1',
        answerMode: 'multiple_choice',
        prompt: { text: 'أي شكل؟' },
        options: [{ id: 'A' }, { id: 'B' }],
        correctOptionId: 'B',
      },
    });
    const projected = PLUGIN.projectRuntimeState(mc) as unknown as {
      question: Record<string, unknown>;
    };
    // The choices are public; which one is right is not.
    expect(projected.question.options).toEqual([{ id: 'A' }, { id: 'B' }]);
    expect(JSON.stringify(projected)).not.toContain('correctOptionId');
  });

  it('gives the active team its placement affordances', () => {
    const projected = PLUGIN.projectRuntimeStateForActor?.(placing, {
      teamId: X,
    } as never) as unknown as Record<string, unknown>;
    expect(projected.legalCells).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(projected).toHaveProperty('expiringCell');
  });

  it('gives the opponent no placement affordances', () => {
    const projected = PLUGIN.projectRuntimeStateForActor?.(placing, {
      teamId: O,
    } as never) as unknown as Record<string, unknown>;
    expect(projected.legalCells).toBeUndefined();
    expect(projected.expiringCell).toBeUndefined();
  });

  it('publishes what a surface must render and nothing more', () => {
    const projected = PLUGIN.projectRuntimeState(runtime()) as unknown as {
      question: Record<string, unknown>;
    };
    expect(projected.question).toEqual({
      contentItemId: 'item-1',
      scopeId: 'scope-1',
      answerMode: 'match',
      prompt: { text: 'من هذا؟' },
      media: null,
    });
  });

  it('publishes no puzzle at all while a placement is owed', () => {
    const projected = PLUGIN.projectRuntimeState(placing) as unknown as Record<
      string,
      unknown
    >;
    expect(projected.question).toBeNull();
    expect(projected.questionsPresented).toBe(1);
  });

  it('still rejects an illegal placement a client was told was illegal', () => {
    // Legality is the reducer's, not the projection's: a client ignoring
    // `legalCells` is refused anyway.
    const board = {
      cells: [O, null, null, null, null, null, null, null, null],
      markOrder: { [X]: [], [O]: [0] },
    };
    const withOpponentMark = runtime({
      phase: 'placement',
      pendingMove: true,
      board,
    });
    const projected = PLUGIN.projectRuntimeStateForActor?.(withOpponentMark, {
      teamId: X,
    } as never) as unknown as { legalCells: number[] };
    expect(projected.legalCells).not.toContain(0);
    expect(() =>
      run(MOVING_XO_COMMANDS.place, { cell: 0 }, withOpponentMark),
    ).toThrow(/Illegal placement/);
  });
});

describe('Moving XO plugin — answer modes', () => {
  const mcQuestion = {
    contentItemId: 'item-mc',
    scopeId: 'scope-1',
    answerMode: 'multiple_choice' as const,
    prompt: { text: 'أي شكل؟' },
    options: [{ id: 'A' }, { id: 'B' }],
    correctOptionId: 'B',
  };

  it('accepts a correct multiple_choice option by id', () => {
    const next = state(
      run(
        MOVING_XO_COMMANDS.answer,
        { optionId: 'B' },
        runtime({ question: mcQuestion }),
      ),
    );
    expect(next.phase).toBe('placement');
    expect(next.pendingMove).toBe(true);
  });

  it('treats a wrong option as a wrong answer', () => {
    const next = state(
      run(
        MOVING_XO_COMMANDS.answer,
        { optionId: 'A' },
        runtime({ question: mcQuestion }),
      ),
    );
    expect(next.phase).toBe('question-pending');
    expect(next.activeTeamId).toBe(O);
    expect(next.pendingMove).toBe(false);
  });

  it('does not accept a blank or missing option', () => {
    for (const payload of [{}, { optionId: '' }]) {
      const next = state(
        run(
          MOVING_XO_COMMANDS.answer,
          payload,
          runtime({ question: mcQuestion }),
        ),
      );
      expect(next.pendingMove).toBe(false);
    }
  });

  it('refuses an item whose answer mode is outside V1', () => {
    // `closest` cannot be selected — it is absent from the compatibility map —
    // but the reducer refuses rather than guesses if one ever arrives.
    expect(() =>
      run(
        MOVING_XO_COMMANDS.answer,
        { answer: '5' },
        runtime({
          question: {
            contentItemId: 'item-1',
            scopeId: 's',
            answerMode: 'closest',
            prompt: {},
            acceptedAnswers: [],
          },
        }),
      ),
    ).toThrow(/match and multiple_choice only/);
  });
});

describe('Moving XO plugin — both windows are server-owned', () => {
  it('declares the placement window as well as the question window', () => {
    expect(PLUGIN.deadline).toMatchObject({
      source: 'runtime-state',
      commandType: MOVING_XO_COMMANDS.expireQuestion,
      activePhases: ['answering'],
      commandTypeByPhase: { placement: MOVING_XO_COMMANDS.expirePlacement },
    });
  });

  it('can answer both declared expiry commands', () => {
    expect(PLUGIN.command(MOVING_XO_COMMANDS.expireQuestion)).toBeDefined();
    expect(PLUGIN.command(MOVING_XO_COMMANDS.expirePlacement)).toBeDefined();
  });

  it("moving-xo: the next question's deadline starts after the reveal beat", () => {
    // A correct answer goes straight to the placement window, under the reveal
    // card that answer put up. The ten seconds start when the card comes down.
    const answered = state(
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime()),
    );
    const reveal = JSON.parse(String(answered.lastAnswerRevealJson)) as {
      resolvedAt: string;
    };
    expect(answered.deadlineAt).toBe(
      new Date(
        Date.parse(reveal.resolvedAt) +
          RESOLUTION_REVEAL_MS +
          MOVING_XO_PLACEMENT_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it('arms the placement clock from the correct-answer commit, not a new checkpoint', () => {
    const answered = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'جورج قرداحي' },
      runtime(),
    ).runtimeState as unknown as Record<string, unknown>;
    expect(answered.phase).toBe('placement');
    expect(answered.deadlineAt).toBe(
      new Date(
        NOW.getTime() +
          RESOLUTION_REVEAL_MS +
          MOVING_XO_PLACEMENT_SECONDS * 1000,
      ).toISOString(),
    );
    // No fresh Fair-Start checkpoint: the presentation is already activated.
    expect(
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime())
        .prepareNextPresentation,
    ).toBeUndefined();
  });
});

describe('Moving XO plugin — the on-demand content obligation', () => {
  const pending = runtime({
    phase: 'question-pending',
    question: null,
    deadlineAt: null,
    presentedContentItemIds: [],
  });

  const supplied = {
    contentItemId: 'item-2',
    scopeId: 'scope-1',
    answerMode: 'match',
    prompt: { text: 'كم مثلثًا؟' },
    acceptedAnswers: ['٧'],
  };

  const open = (state: GameplayModeState, question: unknown = supplied) =>
    run(
      MOVING_XO_COMMANDS.openQuestion,
      { questionJson: JSON.stringify(question) },
      state,
    );

  it('says in committed state that a puzzle is owed', () => {
    // The obligation is the phase itself, not an in-memory callback: a restarted
    // process reading this state can tell that a draw is outstanding.
    expect(PLUGIN.validateRuntimeState(pending)).toBeDefined();
    const projected = PLUGIN.projectRuntimeState(pending) as unknown as Record<
      string,
      unknown
    >;
    expect(projected.phase).toBe('question-pending');
    expect(projected.question).toBeNull();
    expect(projected.deadlineAt).toBeNull();
  });

  it('opens the supplied puzzle and records it as presented', () => {
    const result = open(pending);
    const next = state(result);
    expect(next.phase).toBe('answering');
    expect(next.presentedContentItemIds).toEqual(['item-2']);
    // The clock is not started at commit — Fair-Start anchors it at activation.
    expect(next.deadlineAt).toBeNull();
    expect(result.prepareNextPresentation).toBe(true);
  });

  it('anchors the fifteen seconds at activation, not at supply', () => {
    const opened = state(open(pending)) as unknown as GameplayModeState;
    const later = new Date(NOW.getTime() + 9_000);
    const activated = PLUGIN.activatePresentation?.(opened, later, {
      sessionId: 's',
      runtimeId: 'r',
      presentationKind: 'recurring',
    } as never) as unknown as Record<string, unknown>;
    expect(activated.deadlineAt).toBe(
      new Date(
        later.getTime() + MOVING_XO_QUESTION_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it('never repeats an item this challenge already presented', () => {
    expect(() =>
      open(
        runtime({
          phase: 'question-pending',
          question: null,
          deadlineAt: null,
        }),
        {
          ...supplied,
          contentItemId: 'item-1',
        },
      ),
    ).toThrow(/already presented/);
  });

  it('refuses a supplied item outside the V1 answer contract', () => {
    expect(() => open(pending, { ...supplied, answerMode: 'closest' })).toThrow(
      /match and multiple_choice only/,
    );
  });

  it('refuses a puzzle that was never requested', () => {
    expect(() => open(runtime())).toThrow(/No Moving XO puzzle was requested/);
  });

  it('refuses a missing or unparseable puzzle', () => {
    expect(() => run(MOVING_XO_COMMANDS.openQuestion, {}, pending)).toThrow(
      /No Moving XO puzzle was supplied/,
    );
    expect(() =>
      run(MOVING_XO_COMMANDS.openQuestion, { questionJson: '{' }, pending),
    ).toThrow(/invalid/);
  });

  it('holds no clock while the puzzle is owed, in either declared window', () => {
    const declaration = PLUGIN.deadline as {
      activePhases: readonly string[];
      commandTypeByPhase?: Record<string, string>;
    };
    expect(declaration.activePhases).not.toContain('question-pending');
    expect(declaration.commandTypeByPhase).not.toHaveProperty(
      'question-pending',
    );
  });

  it('refuses an answer while the puzzle is still being presented', () => {
    // Fair-Start: the surfaces have not acknowledged, so no clock has started and
    // nothing is answerable yet.
    expect(() =>
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime(), {
        awaitingPresentationActivation: true,
      }),
    ).toThrow(/not playable until presentation activation/);
  });

  it('reports the cumulative presented set, so a missed write self-heals', () => {
    const played = runtime({ presentedContentItemIds: ['a', 'b', 'c'] });
    expect(
      PLUGIN.presentedContentItemIds?.({
        runtimeState: played,
        roundState: {} as GameplayModeState,
        orderedContentItemIds: [],
      }),
    ).toEqual(['a', 'b', 'c']);
  });
});

describe('Moving XO plugin — content depletion', () => {
  it('ends with no winner when nothing eligible remains', () => {
    const pending = runtime({
      phase: 'question-pending',
      question: null,
      deadlineAt: null,
      successfulMoveCount: 3,
    });
    const next = state(run(MOVING_XO_COMMANDS.exhausted, {}, pending));
    expect(next.phase).toBe('completed');
    expect(next.outcome).toBe('content-exhausted');
    // No winner is invented for whoever happened to be holding the turn.
    expect(next.winningTeamId).toBeNull();
    expect(next.deadlineAt).toBeNull();
  });

  it('reports depletion as a distinct machine-readable terminal', () => {
    const done = state(
      run(
        MOVING_XO_COMMANDS.exhausted,
        {},
        runtime({
          phase: 'question-pending',
          question: null,
          deadlineAt: null,
        }),
      ),
    ) as unknown as GameplayModeState;
    expect(movingXoResult(done)).toMatchObject({
      winnerTeamId: null,
      endedBy: 'content-exhausted',
      successfulMoveCount: 0,
      questionsPresented: 1,
      decisivePhase: false,
    });
  });

  it('has no result at all while the challenge is still running', () => {
    expect(movingXoResult(runtime())).toBeUndefined();
  });

  it('cannot deplete a challenge that already ended', () => {
    expect(() =>
      run(
        MOVING_XO_COMMANDS.exhausted,
        {},
        runtime({ phase: 'completed', outcome: 'draw', question: null }),
      ),
    ).toThrow(/has ended/);
  });

  it('reports a win and a draw through the same result contract', () => {
    const won = runtime({
      phase: 'completed',
      question: null,
      outcome: 'win',
      winningTeamId: X,
      successfulMoveCount: 5,
    }) as unknown as GameplayModeState;
    expect(movingXoResult(won)).toMatchObject({
      winnerTeamId: X,
      endedBy: 'win',
    });
    const drawn = runtime({
      phase: 'completed',
      question: null,
      outcome: 'draw',
      decisivePhase: true,
    }) as unknown as GameplayModeState;
    expect(movingXoResult(drawn)).toMatchObject({
      winnerTeamId: null,
      endedBy: 'draw',
      decisivePhase: true,
    });
  });
});

describe('Moving XO plugin — server-owned commands', () => {
  it('lets no player supply content or declare depletion', () => {
    for (const type of [
      MOVING_XO_COMMANDS.openQuestion,
      MOVING_XO_COMMANDS.exhausted,
      MOVING_XO_COMMANDS.expireQuestion,
      MOVING_XO_COMMANDS.expirePlacement,
    ]) {
      expect(PLUGIN.command(type)?.authorization).toBe('controller');
    }
  });

  it('lets any player on the active team answer and place', () => {
    for (const type of [MOVING_XO_COMMANDS.answer, MOVING_XO_COMMANDS.place]) {
      expect(PLUGIN.command(type)?.authorization).toBe('active-team-player');
    }
  });

  it('asks for a shared surface only while a puzzle is being answered', () => {
    const surfaces = (phase: string) =>
      PLUGIN.requiredPresentationSurfaces?.({
        runtimeState: runtime({
          phase,
          question: phase === 'answering' ? QUESTION : null,
        }),
        roundState: {} as GameplayModeState,
      });
    expect(surfaces('answering')).toEqual([{ capability: 'shared' }]);
    expect(surfaces('question-pending')).toBeUndefined();
    expect(surfaces('placement')).toBeUndefined();
  });
});

describe('Moving XO plugin — commands only the server may send', () => {
  // Authorised for the session controller, which the host's user also is, so
  // the plugin refuses them unless the server's own supplier sent them.
  it.each([
    [
      MOVING_XO_COMMANDS.openQuestion,
      { questionJson: '{}' },
      { phase: 'question-pending' },
    ],
    [MOVING_XO_COMMANDS.exhausted, {}, {}],
  ])('refuses %s without the server provenance', (type, payload, over) => {
    expect(() =>
      run(type, payload, runtime(over), { serverOwnedCommand: false }),
    ).toThrow('Only the server can deal a puzzle or end the deck');
  });
});

/**
 * One phone carries each Moving XO turn (approved global-captain policy).
 *
 * The lobby captain while connected, otherwise the team's whole roster in
 * turn. The holder answers and places the move it earned; a teammate is
 * refused; deadlines, legality and resolution are untouched.
 */
describe('Moving XO plugin — the turn holder', () => {
  const ROSTER = [
    { participantId: 'x1', teamId: X, connected: true },
    { participantId: 'x2', teamId: X, connected: true },
    { participantId: 'o1', teamId: O, connected: true },
    { participantId: 'o2', teamId: O, connected: true },
  ];
  const rotations = (captains: Record<string, string> = {}) =>
    serializeTeamActionAssignments(
      createTeamActionAssignmentState(
        buildTeamRotations({
          teams: [X, O],
          participants: ROSTER,
          randomIndex: () => 0,
          captains,
        }),
      ),
    );
  const pending = (captains: Record<string, string> = {}) =>
    runtime({
      phase: 'question-pending',
      question: null,
      deadlineAt: null,
      presentedContentItemIds: [],
      teamActionJson: rotations(captains),
    });
  const as = (
    type: string,
    payload: Record<string, unknown>,
    current: GameplayModeState,
    submitter?: string,
    roster = ROSTER,
  ) => {
    const active = (current as unknown as { activeTeamId: string })
      .activeTeamId;
    return run(type, payload, current, {
      activeTeamId: active,
      eligibleParticipants: roster,
      ...(submitter ? { submitterParticipantId: submitter } : {}),
    }).runtimeState;
  };
  const open = (current: GameplayModeState, id = 'item-1', roster = ROSTER) =>
    as(
      MOVING_XO_COMMANDS.openQuestion,
      { questionJson: JSON.stringify({ ...QUESTION, contentItemId: id }) },
      current,
      undefined,
      roster,
    );
  const holder = (current: GameplayModeState) =>
    parseTeamActionAssignments(
      (current as unknown as { teamActionJson: string }).teamActionJson,
    ).assignments.find((a) => a.action === MOVING_XO_TURN_ACTION);
  const wrong = (current: GameplayModeState, who: string) =>
    as(MOVING_XO_COMMANDS.answer, { answer: 'خطأ' }, current, who);

  it('keeps the rotation through the initial state', () => {
    const created = PLUGIN.createInitialRuntimeState({
      sessionId: 's',
      runtimeId: 'r',
      activeTeamId: X,
      initialState: {
        teamIds: [X, O],
        teamActionJson: rotations(),
      } as unknown as GameplayModeState,
    } as never);
    expect(typeof created.teamActionJson).toBe('string');
    expect(holder(created)).toBeUndefined();
  });

  it('opens each puzzle for one phone of the active team', () => {
    const opened = open(pending());
    expect(holder(opened)).toMatchObject({ teamId: X, participantId: 'x1' });
  });

  it('lets the holder answer and place the move it earned', () => {
    const opened = open(pending());
    const placing = as(
      MOVING_XO_COMMANDS.answer,
      { answer: 'جورج قرداحي' },
      opened,
      'x1',
    );
    expect(placing.phase).toBe('placement');
    // The same phone still holds the turn for the placement.
    expect(holder(placing)).toMatchObject({ participantId: 'x1' });
    const placed = as(MOVING_XO_COMMANDS.place, { cell: 0 }, placing, 'x1');
    expect(placed.phase).toBe('question-pending');
    expect(holder(placed)).toBeUndefined();
  });

  it('refuses a teammate on the answer and on the placement', () => {
    const opened = open(pending());
    expect(() =>
      as(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, opened, 'x2'),
    ).toThrow(
      expect.objectContaining({ code: 'TEAM_ACTION_WRONG_PARTICIPANT' }),
    );
    const placing = as(
      MOVING_XO_COMMANDS.answer,
      { answer: 'جورج قرداحي' },
      opened,
      'x1',
    );
    expect(() =>
      as(MOVING_XO_COMMANDS.place, { cell: 0 }, placing, 'x2'),
    ).toThrow(
      expect.objectContaining({ code: 'TEAM_ACTION_WRONG_PARTICIPANT' }),
    );
  });

  it('refuses a stale assignment sequence', () => {
    const opened = open(pending());
    const sequence = holder(opened)!.sequence;
    expect(() =>
      as(
        MOVING_XO_COMMANDS.answer,
        { answer: 'جورج قرداحي', assignmentSequence: sequence - 1 },
        opened,
        'x1',
      ),
    ).toThrow(
      expect.objectContaining({ code: 'TEAM_ACTION_STALE_ASSIGNMENT' }),
    );
  });

  it('rotates over the full roster turn by turn without a captain', () => {
    let current = pending();
    const holders: string[] = [];
    for (let turn = 0; turn < 4; turn += 1) {
      current = open(current, `item-${turn}`);
      const who = holder(current)!.participantId;
      holders.push(who);
      current = wrong(current, who);
    }
    expect(holders).toEqual(['x1', 'o1', 'x2', 'o2']);
  });

  it('gives the captain every one of the team’s turns', () => {
    let current = pending({ [X]: 'x2', [O]: 'o2' });
    const holders: string[] = [];
    for (let turn = 0; turn < 4; turn += 1) {
      current = open(current, `item-${turn}`);
      const who = holder(current)!.participantId;
      holders.push(who);
      current = wrong(current, who);
    }
    expect(holders).toEqual(['x2', 'o2', 'x2', 'o2']);
  });

  it('opens the turn for a stand-in while the captain is away', () => {
    const away = ROSTER.map((entry) =>
      entry.participantId === 'x2' ? { ...entry, connected: false } : entry,
    );
    const opened = open(pending({ [X]: 'x2' }), 'item-1', away);
    expect(holder(opened)).toMatchObject({ participantId: 'x1' });
  });

  it('closes the turn on a timeout and on a forfeited placement', () => {
    const opened = open(pending());
    const timedOut = run(MOVING_XO_COMMANDS.expireQuestion, {}, {
      ...opened,
      deadlineAt: '2026-10-06T11:59:00.000Z',
    } as never).runtimeState;
    expect(timedOut.phase).toBe('question-pending');
    expect(holder(timedOut)).toBeUndefined();
  });

  it('shows the room whose phone it is, and only the holder that it is theirs', () => {
    const opened = open(pending({ [X]: 'x2' }));
    expect(PLUGIN.projectRuntimeState!(opened).assignedParticipantId).toBe(
      'x2',
    );
    expect(PLUGIN.projectRuntimeState!(opened).teamActionJson).toBeUndefined();
    const forActor = (participantId: string, teamId: string) =>
      PLUGIN.projectRuntimeStateForActor!(opened, {
        controller: false,
        participantId,
        teamId,
      });
    expect(forActor('x2', X)).toMatchObject({
      isAssignedActor: true,
      ownAssignmentSequence: holder(opened)!.sequence,
    });
    expect(forActor('x1', X).isAssignedActor).toBe(false);
    expect(forActor('x1', X).ownAssignmentSequence).toBeUndefined();
    expect(forActor('o1', O).isAssignedActor).toBe(false);
  });

  it('keeps the open-team rule for a challenge started before assignment', () => {
    const legacy = runtime();
    expect(
      PLUGIN.projectRuntimeStateForActor!(legacy, {
        controller: false,
        participantId: 'x2',
        teamId: X,
      }).isAssignedActor,
    ).toBe(true);
    expect(
      as(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, legacy, 'x2')
        .phase,
    ).toBe('placement');
  });
});

describe('Moving XO Scope badge', () => {
  it('reads the Scope name off the drawn question', () => {
    expect(
      PLUGIN.currentScopeName!(
        { question: { contentItemId: 'q-1', scopeName: 'فيفا' } } as never,
        {},
      ),
    ).toBe('فيفا');
  });

  it('names nothing without a question', () => {
    expect(
      PLUGIN.currentScopeName!({ question: null } as never, {}),
    ).toBeUndefined();
  });
});

describe('Moving XO plugin — the last answer reveal', () => {
  const mcQuestion = {
    contentItemId: 'item-mc',
    scopeId: 'scope-1',
    answerMode: 'multiple_choice' as const,
    prompt: { text: 'أي شكل؟' },
    options: [
      { id: 'A', label: { ar: 'مثلث' } },
      { id: 'B', label: { ar: 'مربع' } },
    ],
    correctOptionId: 'B',
  };
  const revealOf = (projected: unknown) => {
    const json = (projected as { lastAnswerRevealJson?: string | null })
      .lastAnswerRevealJson;
    return typeof json === 'string' ? JSON.parse(json) : json;
  };

  it('projects the last answer only after it resolves', () => {
    const open = runtime({ question: mcQuestion });
    // While the question is open: no right option, and no reveal for it.
    for (const projected of [
      PLUGIN.projectRuntimeState(open),
      PLUGIN.projectRuntimeStateForActor?.(open, { teamId: X } as never),
    ]) {
      expect(JSON.stringify(projected)).not.toContain('correctOptionId');
      expect(revealOf(projected)).toBeNull();
    }

    const resolved = run(
      MOVING_XO_COMMANDS.answer,
      { optionId: 'A' },
      open,
    ).runtimeState;
    const expected = {
      teamId: X,
      contentItemId: 'item-mc',
      answerMode: 'multiple_choice',
      submittedAnswer: 'مثلث',
      correct: false,
      correctAnswer: 'مربع',
      resolvedAt: NOW.toISOString(),
    };
    // Every surface reads the same field: screen, holder, teammate, other team.
    for (const projected of [
      PLUGIN.projectRuntimeState(resolved),
      PLUGIN.projectRuntimeStateForActor?.(resolved, { teamId: X } as never),
      PLUGIN.projectRuntimeStateForActor?.(resolved, { teamId: O } as never),
      PLUGIN.projectRuntimeStateForActor?.(resolved, {} as never),
    ]) {
      expect(revealOf(projected)).toEqual(expected);
      expect(JSON.stringify(projected)).not.toContain('correctOptionId');
    }
  });

  it('a correct match answer reveals the first accepted answer', () => {
    const resolved = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'جورج قرداحي' },
      runtime(),
    ).runtimeState;
    expect(revealOf(PLUGIN.projectRuntimeState(resolved))).toEqual({
      teamId: X,
      contentItemId: QUESTION.contentItemId,
      answerMode: 'match',
      submittedAnswer: 'جورج قرداحي',
      correct: true,
      correctAnswer: 'جورج قرداحي',
      resolvedAt: NOW.toISOString(),
    });
  });

  it('a question timeout writes the reveal with the correct label, on every surface', () => {
    const open = runtime({
      question: mcQuestion,
      deadlineAt: new Date(NOW.getTime() - 1000).toISOString(),
    });
    const expired = run(
      MOVING_XO_COMMANDS.expireQuestion,
      {},
      open,
    ).runtimeState;
    const expected = {
      teamId: X,
      contentItemId: 'item-mc',
      answerMode: 'multiple_choice',
      submittedAnswer: '',
      correct: false,
      correctAnswer: 'مربع',
      resolvedAt: NOW.toISOString(),
    };
    for (const projected of [
      PLUGIN.projectRuntimeState(expired),
      PLUGIN.projectRuntimeStateForActor?.(expired, { teamId: X } as never),
      PLUGIN.projectRuntimeStateForActor?.(expired, { teamId: O } as never),
      PLUGIN.projectRuntimeStateForActor?.(expired, {} as never),
    ]) {
      expect(revealOf(projected)).toEqual(expected);
    }
  });

  const nextQuestionJson = JSON.stringify({
    contentItemId: 'item-2',
    scopeId: 'scope-1',
    answerMode: 'match',
    prompt: { text: 'كم؟' },
    acceptedAnswers: ['٧'],
  });
  // The supplier opens the next puzzle and the shared surface acknowledges it
  // `afterMs` after the previous question resolved.
  const openAndActivate = (resolved: GameplayModeState, afterMs: number) => {
    const at = new Date(NOW.getTime() + afterMs);
    const opened = run(
      MOVING_XO_COMMANDS.openQuestion,
      { questionJson: nextQuestionJson },
      resolved,
      { now: at },
    ).runtimeState;
    return PLUGIN.activatePresentation!(opened, at, {
      sessionId: 's',
      runtimeId: 'r',
    } as never) as unknown as Record<string, unknown>;
  };

  it('keeps the reveal across the next open until the next resolution overwrites it', () => {
    const resolved = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'خطأ' },
      runtime(),
    ).runtimeState;
    const first = revealOf(PLUGIN.projectRuntimeState(resolved));
    expect(first).not.toBeNull();
    const reopened = run(
      MOVING_XO_COMMANDS.openQuestion,
      { questionJson: nextQuestionJson },
      resolved,
    ).runtimeState;
    // Only the previous question's answer: the open one's is never in it.
    expect(revealOf(PLUGIN.projectRuntimeState(reopened))).toEqual(first);
    expect(JSON.stringify(PLUGIN.projectRuntimeState(reopened))).not.toContain(
      '٧',
    );
    const later = new Date(NOW.getTime() + 20_000);
    const answeredAgain = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'خطأ' },
      { ...reopened, activeTeamId: O } as GameplayModeState,
      { now: later, activeTeamId: O },
    ).runtimeState;
    const second = revealOf(PLUGIN.projectRuntimeState(answeredAgain));
    expect(second.resolvedAt).toBe(later.toISOString());
    expect(second.correctAnswer).toBe('٧');
  });

  it("moving-xo: the next question's deadline starts after the reveal beat (wrong answer)", () => {
    const resolved = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'خطأ' },
      runtime(),
    ).runtimeState;
    const activated = openAndActivate(resolved, 500);
    expect(activated.deadlineAt).toBe(
      new Date(
        NOW.getTime() +
          RESOLUTION_REVEAL_MS +
          MOVING_XO_QUESTION_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it("moving-xo: the next question's deadline starts after the reveal beat (timeout)", () => {
    const resolved = run(
      MOVING_XO_COMMANDS.expireQuestion,
      {},
      runtime({ deadlineAt: new Date(NOW.getTime() - 1).toISOString() }),
    ).runtimeState;
    const activated = openAndActivate(resolved, 500);
    expect(activated.deadlineAt).toBe(
      new Date(
        NOW.getTime() +
          RESOLUTION_REVEAL_MS +
          MOVING_XO_QUESTION_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it('starts the next question at once when the reveal is already down', () => {
    // A correct answer's beat is spent inside its placement window, so the
    // puzzle after a placement normally opens well past it.
    const resolved = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'خطأ' },
      runtime(),
    ).runtimeState;
    const activated = openAndActivate(resolved, RESOLUTION_REVEAL_MS + 4_000);
    expect(activated.deadlineAt).toBe(
      new Date(
        NOW.getTime() +
          RESOLUTION_REVEAL_MS +
          4_000 +
          MOVING_XO_QUESTION_SECONDS * 1000,
      ).toISOString(),
    );
  });

  it('a resolved question is never drawn again in the same match', () => {
    const resolved = run(
      MOVING_XO_COMMANDS.answer,
      { answer: 'خطأ' },
      runtime(),
    ).runtimeState;
    // The spent item stays in the presented set the supplier hands the source
    // as its exclusion list, and the reducer refuses it if it is offered anyway.
    expect(
      PLUGIN.presentedContentItemIds?.({
        runtimeState: resolved,
      } as never),
    ).toContain(QUESTION.contentItemId);
    expect(() =>
      run(
        MOVING_XO_COMMANDS.openQuestion,
        { questionJson: JSON.stringify(QUESTION) },
        resolved,
      ),
    ).toThrow(/already presented/);
  });
});

describe('Moving XO plugin — redesign batch 5', () => {
  const placing = (over: Record<string, unknown> = {}) =>
    runtime({
      phase: 'placement',
      pendingMove: true,
      question: null,
      ...over,
    });

  it('refuses an answer while the first puzzle is behind the count', () => {
    const counting = runtime({
      visibleFrom: new Date(NOW.getTime() + 2_000).toISOString(),
    });
    expect(() =>
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, counting),
    ).toThrow(/not started/);
    const visible = runtime({
      visibleFrom: new Date(NOW.getTime() - 1).toISOString(),
    });
    expect(
      state(run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, visible))
        .phase,
    ).toBe('placement');
  });

  it('counts only the first puzzle of the challenge', () => {
    const later = runtime({
      deadlineAt: null,
      presentedContentItemIds: ['item-0', 'item-1'],
    });
    const activated = PLUGIN.activatePresentation?.(later, NOW, {
      sessionId: 's',
      runtimeId: 'r',
    } as never) as unknown as Record<string, unknown>;
    expect(activated.visibleFrom).toBeNull();
    expect(activated.deadlineAt).toBe(
      new Date(NOW.getTime() + MOVING_XO_QUESTION_SECONDS * 1000).toISOString(),
    );
  });

  it('counts each team’s right answers for the result', () => {
    const first = state(
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime()),
    );
    expect(first.correctByTeam).toEqual({ [X]: 1 });
    const second = state(
      run(
        MOVING_XO_COMMANDS.answer,
        { answer: 'جورج قرداحي' },
        runtime({ correctByTeam: { [X]: 1, [O]: 2 } }),
      ),
    );
    expect(second.correctByTeam).toEqual({ [X]: 2, [O]: 2 });
    // A wrong answer counts nothing.
    const wrong = state(
      run(
        MOVING_XO_COMMANDS.answer,
        { answer: 'غلط' },
        runtime({ correctByTeam: { [X]: 1 } }),
      ),
    );
    expect(wrong.correctByTeam).toEqual({ [X]: 1 });
  });

  it('logs who answered, right or wrong (batch 7)', () => {
    const right = state(
      run(MOVING_XO_COMMANDS.answer, { answer: 'جورج قرداحي' }, runtime(), {
        submitterParticipantId: 'px',
      }),
    );
    expect(right.answerLog).toEqual([
      { participantId: 'px', teamId: X, correct: true, at: NOW.toISOString() },
    ]);
    const wrong = state(
      run(MOVING_XO_COMMANDS.answer, { answer: 'غلط' }, runtime(), {
        submitterParticipantId: 'px',
      }),
    );
    expect(wrong.answerLog).toEqual([
      { participantId: 'px', teamId: X, correct: false, at: NOW.toISOString() },
    ]);
  });

  it('publishes the move: where from, where to, and when', () => {
    const board = {
      cells: [X, null, null, null, X, null, null, X, null],
      markOrder: { [X]: [0, 4, 7], [O]: [] },
    };
    const next = state(
      run(MOVING_XO_COMMANDS.place, { cell: 8 }, placing({ board })),
    );
    const move = JSON.parse(String(next.lastMoveJson)) as Record<
      string,
      unknown
    >;
    expect(move).toEqual({
      teamId: X,
      cell: 8,
      fromCell: 0,
      decisiveStarted: false,
      resolvedAt: NOW.toISOString(),
    });
    expect(
      (PLUGIN.projectRuntimeState(next as never) as Record<string, unknown>)
        .lastMoveJson,
    ).toBe(next.lastMoveJson);
    // A fresh mark leaves nothing.
    const fresh = state(run(MOVING_XO_COMMANDS.place, { cell: 4 }, placing()));
    expect(JSON.parse(String(fresh.lastMoveJson)).fromCell).toBeNull();
  });

  it('marks the move that opens الحسم', () => {
    const next = state(
      run(
        MOVING_XO_COMMANDS.place,
        { cell: 4 },
        placing({ successfulMoveCount: MOVING_XO_DECISIVE_AFTER_MOVES - 1 }),
      ),
    );
    expect(next.decisivePhase).toBe(true);
    expect(JSON.parse(String(next.lastMoveJson)).decisiveStarted).toBe(true);
  });

  it('starts the next puzzle’s clock after the move’s beat', () => {
    const moved = run(
      MOVING_XO_COMMANDS.place,
      { cell: 4 },
      placing(),
    ).runtimeState;
    const opened = run(
      MOVING_XO_COMMANDS.openQuestion,
      {
        questionJson: JSON.stringify({ ...QUESTION, contentItemId: 'item-9' }),
      },
      moved,
      { activeTeamId: O },
    ).runtimeState;
    const activated = PLUGIN.activatePresentation?.(opened, NOW, {
      sessionId: 's',
      runtimeId: 'r',
      presentationKind: 'recurring',
    } as never) as unknown as Record<string, unknown>;
    expect(activated.deadlineAt).toBe(
      new Date(
        NOW.getTime() +
          RESOLUTION_REVEAL_MS +
          MOVING_XO_QUESTION_SECONDS * 1000,
      ).toISOString(),
    );
  });
});

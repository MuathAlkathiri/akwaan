import { GameplayModeState } from './gameplay-mode.plugin';
import { QassaAtharDataset } from './qassa-athar-clues';
import {
  QASSA_ATHAR_COMMANDS,
  QASSA_ATHAR_TURN_SECONDS,
  QassaAtharRow,
  createQassaAtharPlugin,
  qassaAtharNextStarter,
  qassaAtharResult,
} from './qassa-athar-gameplay.plugin';
import {
  buildTeamRotations,
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from './team-action-assignment';

/**
 * A fixture list, not content: the values are only as true as the tests need.
 */
const DATASET: QassaAtharDataset = {
  version: 1,
  classes: [
    { id: 'mammal', labelAr: 'ثدييات' },
    { id: 'bird', labelAr: 'طيور' },
    { id: 'fish', labelAr: 'أسماك' },
  ],
  diets: [
    { id: 'carnivore', labelAr: 'لاحم' },
    { id: 'herbivore', labelAr: 'عاشب' },
  ],
  habitats: [
    { id: 'savanna', labelAr: 'سافانا' },
    { id: 'desert', labelAr: 'صحراء' },
    { id: 'sea', labelAr: 'بحر' },
    { id: 'mountains', labelAr: 'جبال' },
  ],
  sizeBands: [
    { id: 'small', labelAr: 'صغير' },
    { id: 'medium', labelAr: 'متوسط' },
    { id: 'large', labelAr: 'كبير' },
    { id: 'huge', labelAr: 'ضخم' },
  ],
  animals: [
    ['lion', 'الأسد', 'mammal', 'carnivore', 'savanna', 'large', 4],
    ['camel', 'الجمل', 'mammal', 'herbivore', 'desert', 'large', 4],
    ['giraffe', 'الزرافة', 'mammal', 'herbivore', 'savanna', 'huge', 4],
    ['eagle', 'النسر', 'bird', 'carnivore', 'mountains', 'small', 2],
    ['shark', 'القرش', 'fish', 'carnivore', 'sea', 'huge', 0],
    ['dolphin', 'الدلفين', 'mammal', 'carnivore', 'sea', 'large', 0],
    ['goat', 'الماعز', 'mammal', 'herbivore', 'mountains', 'medium', 4],
    ['falcon', 'الصقر', 'bird', 'carnivore', 'desert', 'small', 2],
    ['zebra', 'الحمار الوحشي', 'mammal', 'herbivore', 'savanna', 'large', 4],
    ['whale', 'الحوت', 'mammal', 'carnivore', 'sea', 'huge', 0],
  ].map(([id, nameAr, cls, diet, habitat, sizeBand, legs]) => ({
    id: id as string,
    nameAr: nameAr as string,
    class: cls as string,
    diet: diet as string,
    habitat: habitat as string,
    sizeBand: sizeBand as string,
    legs: legs as number,
  })),
};

const PLUGIN = createQassaAtharPlugin(DATASET);

const A = 'team-a';
const B = 'team-b';
const NOW = new Date('2026-12-11T18:00:00.000Z');
const LATER = new Date(NOW.getTime() + (QASSA_ATHAR_TURN_SECONDS + 1) * 1000);
/** Round 1 hides the camel, round 2 the shark, round 3 the eagle. */
const SECRETS = ['camel', 'shark', 'eagle'];
const WRONG = [
  'lion',
  'giraffe',
  'goat',
  'falcon',
  'zebra',
  'whale',
  'dolphin',
];

const ROSTER = [
  { participantId: 'a1', teamId: A, connected: true },
  { participantId: 'a2', teamId: A, connected: true },
  { participantId: 'b1', teamId: B, connected: true },
  { participantId: 'b2', teamId: B, connected: true },
];

const rotations = (captains: Record<string, string> = {}) =>
  serializeTeamActionAssignments(
    createTeamActionAssignmentState(
      buildTeamRotations({
        teams: [A, B],
        participants: ROSTER,
        randomIndex: () => 0,
        captains,
      }),
    ),
  );

/** A started challenge. Open-team unless `captains` (or `true`) is given. */
function start(
  options: {
    starter?: string;
    assigned?: boolean | Record<string, string>;
  } = {},
): GameplayModeState {
  const assigned = options.assigned;
  return PLUGIN.createInitialRuntimeState({
    sessionId: 's',
    runtimeId: 'r',
    activeTeamId: options.starter ?? A,
    now: NOW,
    eligibleParticipants: ROSTER,
    initialState: {
      teamIdsJson: JSON.stringify([A, B]),
      secretIdsJson: JSON.stringify(SECRETS),
      ...(assigned
        ? { teamActionJson: rotations(assigned === true ? {} : assigned) }
        : {}),
    } as unknown as GameplayModeState,
  } as never);
}

/** The first turn's clock only starts once the shared screen is showing. */
const activate = (state: GameplayModeState, now = NOW) =>
  PLUGIN.activatePresentation!(state, now, {} as never) as GameplayModeState;

function run(
  type: string,
  payload: Record<string, unknown>,
  state: GameplayModeState,
  context: Record<string, unknown> = {},
) {
  const active = (state as unknown as { activeTeamId: string }).activeTeamId;
  return PLUGIN.handleCommand(
    {
      sessionId: 's',
      runtimeId: 'r',
      activeTeamId: active,
      now: NOW,
      eligibleParticipants: ROSTER,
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

const guess = (
  state: GameplayModeState,
  animalId: string,
  context: Record<string, unknown> = {},
  payload: Record<string, unknown> = {},
) =>
  run(QASSA_ATHAR_COMMANDS.guess, { animalId, ...payload }, state, context)
    .runtimeState;

const expire = (state: GameplayModeState, now = LATER) =>
  run(QASSA_ATHAR_COMMANDS.expireTurn, {}, state, { now }).runtimeState;

const advance = (state: GameplayModeState) =>
  run(QASSA_ATHAR_COMMANDS.advance, {}, state);

const field = <T>(state: GameplayModeState, key: string) =>
  (state as unknown as Record<string, T>)[key];
const json = <T>(state: GameplayModeState, key: string) =>
  JSON.parse(field<string>(state, key)) as T;
const view = (state: GameplayModeState) => PLUGIN.projectRuntimeState(state);
const code = (action: () => unknown) => {
  try {
    action();
  } catch (error) {
    return (error as { code?: string }).code;
  }
  return undefined;
};

/** Play `count` wrong guesses, alternating as the reducer dictates. */
function miss(state: GameplayModeState, count: number): GameplayModeState {
  let next = state;
  for (let index = 0; index < count; index += 1) {
    next = guess(next, WRONG[index]);
  }
  return next;
}

describe('قصّ الأثر — opening', () => {
  it('opens round 1 for the team that picked the tile, with no clock yet', () => {
    const state = start({ starter: B });
    expect(field(state, 'phase')).toBe('awaiting_guess');
    expect(field(state, 'activeTeamId')).toBe(B);
    expect(field(state, 'guessNumber')).toBe(1);
    expect(field(state, 'deadlineAt')).toBeNull();
    expect(json(state, 'totalsJson')).toEqual({ [A]: 0, [B]: 0 });
  });

  it('starts the 60-second clock when the presentation activates', () => {
    const state = activate(start());
    expect(field(state, 'deadlineAt')).toBe(
      new Date(NOW.getTime() + 60_000).toISOString(),
    );
    // A second activation never restarts a running clock.
    expect(activate(state, LATER)).toBe(state);
  });

  it('refuses a guess before the presentation is active', () => {
    expect(
      code(() =>
        guess(start(), 'lion', { awaitingPresentationActivation: true }),
      ),
    ).toBe('QASSA_ATHAR_PRESENTATION_NOT_ACTIVE');
  });

  it('refuses a start whose hidden animals repeat or are not in the list', () => {
    const bad = (secrets: string[]) =>
      code(() =>
        PLUGIN.createInitialRuntimeState({
          sessionId: 's',
          runtimeId: 'r',
          activeTeamId: A,
          initialState: {
            teamIdsJson: JSON.stringify([A, B]),
            secretIdsJson: JSON.stringify(secrets),
          } as unknown as GameplayModeState,
        } as never),
      );
    expect(bad(['camel', 'camel', 'eagle'])).toBe(
      'INVALID_QASSA_ATHAR_RUNTIME_STATE',
    );
    expect(bad(['camel', 'shark', 'unicorn'])).toBe(
      'INVALID_QASSA_ATHAR_RUNTIME_STATE',
    );
    expect(bad(['camel', 'shark'])).toBe('INVALID_QASSA_ATHAR_RUNTIME_STATE');
  });
});

describe('قصّ الأثر — a guess', () => {
  it('adds a judged row, passes the turn and restarts the clock', () => {
    const result = run(
      QASSA_ATHAR_COMMANDS.guess,
      { animalId: 'lion' },
      activate(start()),
    );
    const state = result.runtimeState;
    const rows = json<QassaAtharRow[]>(state, 'rowsJson');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      kind: 'guess',
      guessNumber: 1,
      teamId: A,
      animalId: 'lion',
      nameAr: 'الأسد',
      correct: false,
    });
    // Lion against the hidden camel: same class, size and legs; not the rest.
    expect(
      (rows[0] as Extract<QassaAtharRow, { kind: 'guess' }>).cells.map(
        (cell) => cell.verdict,
      ),
    ).toEqual(['match', 'mismatch', 'mismatch', 'match', 'match']);
    expect(field(state, 'activeTeamId')).toBe(B);
    expect(field(state, 'guessNumber')).toBe(2);
    expect(field(state, 'deadlineAt')).toBe(
      new Date(NOW.getTime() + 60_000).toISOString(),
    );
    expect(result.effects).toEqual([
      expect.objectContaining({ type: 'switch-active-team', teamId: B }),
    ]);
  });

  it('refuses an animal that is not in the list', () => {
    expect(code(() => guess(start(), 'unicorn'))).toBe(
      'QASSA_ATHAR_UNKNOWN_ANIMAL',
    );
    expect(code(() => guess(start(), undefined as never))).toBe(
      'QASSA_ATHAR_UNKNOWN_ANIMAL',
    );
  });

  it('refuses an animal either team already guessed this round', () => {
    const state = guess(start(), 'lion');
    // Team B now, repeating team A's guess.
    expect(code(() => guess(state, 'lion'))).toBe(
      'QASSA_ATHAR_DUPLICATE_GUESS',
    );
    expect(json<QassaAtharRow[]>(state, 'rowsJson')).toHaveLength(1);
  });

  it('refuses the team whose turn it is not', () => {
    expect(code(() => guess(start(), 'lion', { activeTeamId: B }))).toBe(
      'QASSA_ATHAR_NOT_ACTIVE_TEAM',
    );
  });
});

describe('قصّ الأثر — points by guess number', () => {
  it.each([
    [1, 3],
    [3, 3],
    [4, 2],
    [6, 2],
    [7, 1],
    [8, 1],
  ])('finding it on guess %i pays %i', (guessNumber, points) => {
    const before = miss(start(), guessNumber - 1);
    const finder = field<string>(before, 'activeTeamId');
    const state = guess(before, 'camel');
    expect(field(state, 'phase')).toBe('won');
    expect(field(state, 'deadlineAt')).toBeNull();
    expect(json<Record<string, number>>(state, 'totalsJson')[finder]).toBe(
      points,
    );
    expect(json(view(state), 'revealJson')).toMatchObject({
      outcome: 'won',
      animalId: 'camel',
      nameAr: 'الجمل',
      winnerTeamId: finder,
      points,
      guessesUsed: guessNumber,
    });
  });

  it('pays the team that found it, whichever team that is', () => {
    // Guess 2 belongs to team B.
    const state = guess(miss(start(), 1), 'camel');
    expect(json(state, 'totalsJson')).toEqual({ [A]: 0, [B]: 3 });
  });
});

describe('قصّ الأثر — eight guesses', () => {
  it('ends the round with no winner and no points after the eighth miss', () => {
    const seven = miss(start(), 7);
    expect(field(seven, 'guessNumber')).toBe(8);
    const state = guess(seven, 'eagle');
    expect(field(state, 'phase')).toBe('exhausted');
    expect(json<QassaAtharRow[]>(state, 'rowsJson')).toHaveLength(8);
    expect(json(state, 'totalsJson')).toEqual({ [A]: 0, [B]: 0 });
    expect(json(view(state), 'revealJson')).toMatchObject({
      outcome: 'exhausted',
      animalId: 'camel',
      winnerTeamId: null,
      points: 0,
      guessesUsed: 8,
    });
  });

  it('shows the hidden animal’s own row when nobody found it', () => {
    const state = guess(miss(start(), 7), 'eagle');
    const reveal = json<{ answerCells: Array<Record<string, unknown>> }>(
      view(state),
      'revealJson',
    );
    // The camel: mammal, herbivore, desert, large, four legs — all its own.
    expect(reveal.answerCells.map((cell) => cell.value)).toEqual([
      'mammal',
      'herbivore',
      'desert',
      'large',
      4,
    ]);
    expect(reveal.answerCells.every((cell) => cell.verdict === 'match')).toBe(
      true,
    );
  });

  it('adds no answer row to a round that was won', () => {
    const state = guess(start(), 'camel');
    expect(json(view(state), 'revealJson')).not.toHaveProperty('answerCells');
  });

  it('accepts no further guess once the round is over', () => {
    const state = guess(miss(start(), 7), 'eagle');
    expect(code(() => guess(state, 'camel'))).toBe('QASSA_ATHAR_ROUND_OVER');
    expect(code(() => expire(state))).toBe('QASSA_ATHAR_ROUND_OVER');
  });

  it('alternates the teams across the eight slots', () => {
    let state = start();
    const order: string[] = [];
    for (let index = 0; index < 7; index += 1) {
      order.push(field<string>(state, 'activeTeamId'));
      state = guess(state, WRONG[index]);
    }
    expect(order).toEqual([A, B, A, B, A, B, A]);
  });
});

describe('قصّ الأثر — the turn clock', () => {
  it('spends the guess slot, keeps an empty row and passes the turn', () => {
    const state = expire(activate(start()));
    expect(json(state, 'rowsJson')).toEqual([
      { kind: 'timeout', guessNumber: 1, teamId: A },
    ]);
    expect(field(state, 'guessNumber')).toBe(2);
    expect(field(state, 'activeTeamId')).toBe(B);
    expect(field(state, 'deadlineAt')).toBe(
      new Date(LATER.getTime() + 60_000).toISOString(),
    );
  });

  it('cannot be expired before the deadline, or with no clock running', () => {
    expect(code(() => expire(activate(start()), NOW))).toBe(
      'QASSA_ATHAR_DEADLINE_NOT_ELAPSED',
    );
    expect(code(() => expire(start()))).toBe(
      'QASSA_ATHAR_DEADLINE_NOT_ELAPSED',
    );
  });

  it('counts a timeout towards the points ladder', () => {
    // Three slots gone (one by the clock): the fourth guess pays 2, not 3.
    let state = expire(activate(start()));
    state = guess(state, 'lion');
    state = guess(state, 'giraffe');
    state = guess(state, 'camel');
    expect(json<Record<string, number>>(state, 'totalsJson')[B]).toBe(2);
  });

  it('ends the round when the eighth slot runs out', () => {
    const state = expire(miss(activate(start()), 7));
    expect(field(state, 'phase')).toBe('exhausted');
    expect(json<QassaAtharRow[]>(state, 'rowsJson')[7]).toEqual({
      kind: 'timeout',
      guessNumber: 8,
      teamId: B,
    });
  });

  it('declares one server-owned deadline, live only while a turn is open', () => {
    expect(PLUGIN.deadline).toMatchObject({
      source: 'runtime-state',
      commandType: QASSA_ATHAR_COMMANDS.expireTurn,
      activePhases: ['awaiting_guess'],
      requiresPresentationActivation: true,
    });
  });
});

describe('قصّ الأثر — who opens the next round', () => {
  it('is the team with fewer points', () => {
    expect(qassaAtharNextStarter([A, B], { [A]: 3, [B]: 0 }, A)).toBe(B);
    expect(qassaAtharNextStarter([A, B], { [A]: 1, [B]: 2 }, B)).toBe(A);
  });

  it('on equal points is the team that did not open the last round', () => {
    expect(qassaAtharNextStarter([A, B], { [A]: 0, [B]: 0 }, A)).toBe(B);
    expect(qassaAtharNextStarter([A, B], { [A]: 2, [B]: 2 }, B)).toBe(A);
  });

  it('hands round 2 to the trailing team and holds its clock for activation', () => {
    // Team A opens round 1 and finds the camel at once.
    const won = guess(start(), 'camel');
    const result = advance(won);
    const state = result.runtimeState;
    expect(field(state, 'phase')).toBe('awaiting_guess');
    expect(field(state, 'roundIndex')).toBe(1);
    expect(field(state, 'guessNumber')).toBe(1);
    expect(field(state, 'activeTeamId')).toBe(B);
    expect(json(state, 'rowsJson')).toEqual([]);
    expect(field(state, 'deadlineAt')).toBeNull();
    expect(result.prepareNextPresentation).toBe(true);
    expect(result.effects).toEqual([
      expect.objectContaining({ type: 'switch-active-team', teamId: B }),
    ]);
    expect(field(activate(state), 'deadlineAt')).toBe(
      new Date(NOW.getTime() + 60_000).toISOString(),
    );
  });

  it('lets an animal guessed last round be guessed again', () => {
    const round2 = advance(guess(miss(start(), 1), 'camel')).runtimeState;
    expect(() => guess(round2, 'lion')).not.toThrow();
  });

  it('cannot advance a round that is still being played', () => {
    expect(code(() => advance(start()))).toBe('QASSA_ATHAR_ROUND_NOT_OVER');
  });
});

describe('قصّ الأثر — the end of the challenge', () => {
  /** Play one round to a win by `winner` on the first slot they hold. */
  function winRound(state: GameplayModeState, winner: string) {
    const round = field<number>(state, 'roundIndex');
    const next =
      field<string>(state, 'activeTeamId') === winner
        ? state
        : guess(state, 'zebra');
    return guess(next, SECRETS[round]);
  }

  it('names the team with more points after three rounds', () => {
    let state = winRound(start(), A); // A: 3
    state = advance(state).runtimeState;
    state = winRound(state, B); // B opens round 2 and finds it: 3
    state = advance(state).runtimeState;
    state = winRound(state, A); // A: 6
    expect(qassaAtharResult(state)).toBeUndefined();
    const done = advance(state).runtimeState;
    expect(field(done, 'phase')).toBe('completed');
    expect(qassaAtharResult(done)).toMatchObject({
      winnerTeamId: A,
      tie: false,
      totals: { [A]: 6, [B]: 3 },
    });
    expect(qassaAtharResult(done)!.rounds).toHaveLength(3);
    expect(json(view(done), 'resultJson')).toMatchObject({ winnerTeamId: A });
  });

  it('reports a tie as a tie, with no winner', () => {
    // Nobody finds any of the three animals.
    let state = start();
    for (let round = 0; round < 3; round += 1) {
      for (let slot = 0; slot < 8; slot += 1) {
        const open = activate(state);
        const deadline = Date.parse(field<string>(open, 'deadlineAt'));
        state = expire(open, new Date(deadline + 1));
      }
      state = advance(state).runtimeState;
    }
    expect(qassaAtharResult(state)).toMatchObject({
      winnerTeamId: null,
      tie: true,
      totals: { [A]: 0, [B]: 0 },
    });
  });

  it('accepts nothing once completed', () => {
    let state = start();
    for (let round = 0; round < 3; round += 1) {
      state = advance(guess(state, SECRETS[round])).runtimeState;
    }
    expect(code(() => advance(state))).toBe('QASSA_ATHAR_ALREADY_COMPLETE');
    expect(code(() => guess(state, 'lion'))).toBe(
      'QASSA_ATHAR_ALREADY_COMPLETE',
    );
  });
});

describe('قصّ الأثر — the captain rule', () => {
  const asPlayer = (participantId: string) => ({
    submitterParticipantId: participantId,
  });

  it('lets only the captain guess when the team has one', () => {
    const state = start({ assigned: { [A]: 'a2' } });
    expect(field(view(state), 'assignedParticipantId')).toBe('a2');
    expect(code(() => guess(state, 'lion', asPlayer('a1')))).toBeDefined();
    expect(() => guess(state, 'lion', asPlayer('a2'))).not.toThrow();
  });

  it('gives the captain every one of the team’s turns', () => {
    let state = start({ assigned: { [A]: 'a2' } });
    state = guess(state, 'lion', asPlayer('a2'));
    state = guess(
      state,
      'giraffe',
      asPlayer(field<string>(view(state), 'assignedParticipantId')),
    );
    expect(field(view(state), 'assignedParticipantId')).toBe('a2');
  });

  it('rotates the turn through the roster when there is no captain', () => {
    let state = start({ assigned: true });
    const holders: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      const holder = field<string>(view(state), 'assignedParticipantId');
      holders.push(holder);
      state = guess(state, WRONG[index], asPlayer(holder));
    }
    expect(holders[0]).not.toBe(holders[2]);
    expect(holders[1]).not.toBe(holders[3]);
    expect(new Set(holders)).toEqual(new Set(['a1', 'a2', 'b1', 'b2']));
  });

  it('refuses a phone the turn has moved away from', () => {
    const state = start({ assigned: { [A]: 'a1' } });
    expect(
      code(() =>
        guess(state, 'lion', asPlayer('a1'), { assignmentSequence: 999 }),
      ),
    ).toBeDefined();
  });

  it('tells each phone whether the decision is its own', () => {
    const state = start({ assigned: { [A]: 'a2' } });
    const forActor = (participantId: string, teamId: string) =>
      PLUGIN.projectRuntimeStateForActor!(state, {
        participantId,
        teamId,
      } as never);
    expect(forActor('a2', A)).toMatchObject({
      actorTeamId: A,
      isAssignedActor: true,
      ownAssignmentSequence: expect.any(Number),
    });
    const teammate = forActor('a1', A);
    expect(teammate).toMatchObject({ actorTeamId: A, isAssignedActor: false });
    expect(teammate).not.toHaveProperty('ownAssignmentSequence');
    expect(forActor('b1', B)).toMatchObject({
      actorTeamId: B,
      isAssignedActor: false,
    });
  });

  it('holds no turn once the round is over', () => {
    const state = guess(start({ assigned: { [A]: 'a1' } }), 'camel', {
      submitterParticipantId: 'a1',
    });
    expect(view(state)).not.toHaveProperty('assignedParticipantId');
    expect(
      PLUGIN.projectRuntimeStateForActor!(state, {
        participantId: 'a1',
        teamId: A,
      } as never),
    ).toMatchObject({ isAssignedActor: false });
  });
});

describe('قصّ الأثر — the hidden animal never leaks', () => {
  const actors = [
    { participantId: 'a1', teamId: A },
    { participantId: 'b1', teamId: B },
    { participantId: 'host' },
  ];
  /** Every projection of a state, as the text a client would receive. */
  const everyProjection = (state: GameplayModeState) =>
    [
      view(state),
      ...actors.map((actor) =>
        PLUGIN.projectRuntimeStateForActor!(state, actor as never),
      ),
    ].map((projection) => JSON.stringify(projection));

  it('projects no secret field and no hidden id mid-round', () => {
    // Guesses that are not any round's hidden animal, so an id in the
    // projection could only have come from the secret.
    const state = miss(start({ assigned: true }), 0);
    const played = guess(
      guess(state, 'lion', { submitterParticipantId: 'a1' }),
      'goat',
      { submitterParticipantId: 'b1' },
    );
    for (const text of everyProjection(played)) {
      expect(text).not.toContain('secretIdsJson');
      expect(text).not.toContain('roundResultsJson');
      // The names list carries every animal, so look for the secret anywhere
      // *but* that list.
      const withoutList = JSON.stringify({
        ...(JSON.parse(text) as Record<string, unknown>),
        animalsJson: undefined,
      });
      expect(withoutList).not.toContain('camel');
      expect(withoutList).not.toContain('الجمل');
      expect(withoutList).not.toContain('shark');
      expect(withoutList).not.toContain('eagle');
      expect(text).not.toContain('revealJson');
    }
  });

  it('sends the list as names only, with no attribute to work backwards from', () => {
    const animals = json<Array<Record<string, unknown>>>(
      view(start()),
      'animalsJson',
    );
    expect(animals).toHaveLength(DATASET.animals.length);
    for (const animal of animals) {
      expect(Object.keys(animal).sort()).toEqual(['id', 'nameAr']);
    }
  });

  it('carries only the guessed animal’s own values in a row', () => {
    const state = guess(start(), 'eagle');
    const row = json<QassaAtharRow[]>(view(state), 'rowsJson')[0] as Extract<
      QassaAtharRow,
      { kind: 'guess' }
    >;
    // Eagle is small with 2 legs; the hidden camel is large with 4.
    expect(row.cells.map((cell) => cell.value)).toEqual([
      'bird',
      'carnivore',
      'mountains',
      'small',
      2,
    ]);
    expect(row.cells.map((cell) => cell.verdict)).toEqual([
      'mismatch',
      'mismatch',
      'mismatch',
      'higher',
      'higher',
    ]);
  });

  it('reveals a finished round’s animal but still not the next ones', () => {
    const state = guess(start(), 'camel');
    for (const text of everyProjection(state)) {
      expect(text).toContain('revealJson');
      const withoutList = JSON.stringify({
        ...(JSON.parse(text) as Record<string, unknown>),
        animalsJson: undefined,
      });
      expect(withoutList).toContain('camel');
      expect(withoutList).not.toContain('shark');
      expect(withoutList).not.toContain('eagle');
    }
  });

  it('drops the previous reveal when the next round opens', () => {
    const state = advance(guess(start(), 'camel')).runtimeState;
    expect(view(state)).not.toHaveProperty('revealJson');
  });

  it('projects the clue summary the phones read', () => {
    const state = guess(start(), 'lion');
    expect(json(view(state), 'cluesJson')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ column: 'class', kind: 'confirmed' }),
        expect.objectContaining({
          column: 'habitat',
          kind: 'excluded',
          labelAr: 'سافانا',
        }),
      ]),
    );
    expect(view(state)).toMatchObject({
      roundCount: 3,
      maxGuesses: 8,
      maxPoints: 3,
      pointsNow: 3,
    });
  });
});

describe('قصّ الأثر — commands', () => {
  it('answers to exactly its three commands', () => {
    expect(PLUGIN.command(QASSA_ATHAR_COMMANDS.guess)).toMatchObject({
      authorization: 'active-team-player',
    });
    expect(PLUGIN.command(QASSA_ATHAR_COMMANDS.expireTurn)).toMatchObject({
      authorization: 'controller',
    });
    expect(PLUGIN.command(QASSA_ATHAR_COMMANDS.advance)).toMatchObject({
      authorization: 'controller',
    });
    expect(PLUGIN.command('submit-answer')).toBeUndefined();
  });

  it('refuses a command it does not know', () => {
    expect(code(() => run('place-moving-xo-mark', {}, start()))).toBe(
      'UNKNOWN_QASSA_ATHAR_COMMAND',
    );
  });
});

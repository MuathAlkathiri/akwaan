import {
  FIRST_NOTE_GAMEPLAY_PLUGIN,
  FIRST_NOTE_REVEAL_HOLD_SECONDS,
  FirstNoteRuntimeSong,
  FIRST_NOTE_TURN_ACTION,
  firstNoteNavigator,
  firstNoteReward,
  validateFirstNoteSong,
} from './first-note-gameplay.plugin';
import { GameplayModeState } from './gameplay-mode.plugin';
import { challengeCountVisibleFrom } from './challenge-count';
import { ContentMediaType } from '../../world-content/domain/world-content.constants';

const song = (id: string): FirstNoteRuntimeSong => ({
  contentItemId: id,
  title: 'الأماكن',
  acceptedAnswers: ['الأماكن', 'al amaken'],
  contextualClue: { ar: 'أغنية خليجية من التسعينات' },
  clueLabel: { ar: 'الحقبة' },
  audio: {
    type: ContentMediaType.AUDIO,
    assets: [{ url: `https://cdn/${id}.mp3` }],
  },
});
const initial = (): GameplayModeState => ({
  songsJson: JSON.stringify([song('s1'), song('s2'), song('s3')]),
  teamIdsJson: JSON.stringify(['t1', 't2']),
  currentSongIndex: 0,
  phase: 'preparing',
  biddingTeamId: 't1',
  currentBidSeconds: null,
  currentBidTeamId: null,
  answerOwnerTeamId: null,
  finalBidSeconds: null,
  bidHistoryJson: '[]',
  resultsJson: '[]',
});
const context = (
  participantId: string,
  now = new Date('2026-01-01T00:00:00Z'),
) => ({
  sessionId: 's',
  runtimeId: 'r',
  submitterParticipantId: participantId,
  now,
  eligibleParticipants: [
    { participantId: 'p1', teamId: 't1', connected: true },
    { participantId: 'p1b', teamId: 't1', connected: true },
    { participantId: 'p2', teamId: 't2', connected: true },
  ],
});
const run = (
  state: GameplayModeState,
  type: string,
  participantId = 'p1',
  payload: Record<string, unknown> = {},
  now = new Date('2026-01-01T00:00:00Z'),
) =>
  FIRST_NOTE_GAMEPLAY_PLUGIN.handleCommand(context(participantId, now), {
    type,
    payload: payload as GameplayModeState,
    runtimeState: state,
    roundState: { phase: state.phase },
  });
// Activated a minute before the commands below, so the first song's 3-2-1
// count is long over by the time anyone bids.
const auction = () =>
  FIRST_NOTE_GAMEPLAY_PLUGIN.activatePresentation!(
    initial(),
    new Date('2025-12-31T23:59:00Z'),
    context('p1'),
  ) as GameplayModeState;

describe('First Note content and rewards', () => {
  it('requires clue, title, accepted answers, and canonical audio', () => {
    expect(validateFirstNoteSong(song('x'))).toBeDefined();
    expect(() =>
      validateFirstNoteSong({ ...song('x'), contextualClue: { ar: '' } }),
    ).toThrow();
    expect(() =>
      validateFirstNoteSong({
        ...song('x'),
        audio: { type: ContentMediaType.IMAGE, assets: [] },
      }),
    ).toThrow();
  });
  // A point for every second given up, so every bid between the floor and the
  // ceiling is a different bid.
  it.each([
    [1, 15],
    [3, 13],
    [4, 12],
    [7, 9],
    [8, 8],
    [15, 1],
  ])('maps %s seconds to %s points', (seconds, points) =>
    expect(firstNoteReward(seconds)).toBe(points),
  );
});

describe('First Note auction', () => {
  it('does not begin before Fair-Start and activation opens the auction', () => {
    expect(initial().phase).toBe('preparing');
    expect(auction().phase).toBe('auction');
  });
  it('accepts a direct numeric drop, alternates teams, and first teammate write consumes the turn', () => {
    const a = run(auction(), 'submit-first-note-bid', 'p1b', {
      seconds: 15,
    }).runtimeState;
    expect(a).toMatchObject({
      currentBidSeconds: 15,
      currentBidTeamId: 't1',
      biddingTeamId: 't2',
    });
    expect(() =>
      run(a, 'submit-first-note-bid', 'p1', { seconds: 14 }),
    ).toThrow(/turn/i);
    const b = run(a, 'submit-first-note-bid', 'p2', {
      seconds: 3,
    }).runtimeState;
    expect(b).toMatchObject({
      currentBidSeconds: 3,
      currentBidTeamId: 't2',
      biddingTeamId: 't1',
    });
  });
  it.each([0, 16, 1.5])('rejects invalid bid %s', (seconds) =>
    expect(() =>
      run(auction(), 'submit-first-note-bid', 'p1', { seconds }),
    ).toThrow(),
  );
  it('requires strictly lower bids', () => {
    const state = run(auction(), 'submit-first-note-bid', 'p1', {
      seconds: 9,
    }).runtimeState;
    expect(() =>
      run(state, 'submit-first-note-bid', 'p2', { seconds: 9 }),
    ).toThrow();
    expect(() =>
      run(state, 'submit-first-note-bid', 'p2', { seconds: 10 }),
    ).toThrow();
  });
  it('cannot pass before an opponent owns a bid or from the wrong team', () => {
    expect(() => run(auction(), 'pass-first-note-bid', 'p1')).toThrow();
    const state = run(auction(), 'submit-first-note-bid', 'p1', {
      seconds: 8,
    }).runtimeState;
    expect(() => run(state, 'pass-first-note-bid', 'p1')).toThrow();
  });
  it('refuses an opening bid below the opening floor', () => {
    // The whole point of the floor: an opening bid may not end the auction
    // before the other team has had a turn.
    expect(() =>
      run(auction(), 'submit-first-note-bid', 'p1', { seconds: 1 }),
    ).toThrow();
  });
  it('pass gives the opposing lowest bidder priority and preserves exact duration', () => {
    const opened = run(auction(), 'submit-first-note-bid', 'p1', {
      seconds: 9,
    }).runtimeState;
    const state = run(opened, 'submit-first-note-bid', 'p2', {
      seconds: 4,
    }).runtimeState;
    const answer = run(state, 'pass-first-note-bid', 'p1').runtimeState;
    expect(answer).toMatchObject({
      phase: 'answering',
      answerOwnerTeamId: 't2',
      finalBidSeconds: 4,
    });
  });
});

describe('First Note answer, privacy, and progression', () => {
  // t1 opens at the floor's edge, t2 undercuts to 10, t1 takes it to 2 and t2
  // passes — so t1 answers from 2 seconds and t2's own standing bid is 10.
  const answering = () =>
    run(
      run(
        run(
          run(auction(), 'submit-first-note-bid', 'p1', { seconds: 12 })
            .runtimeState,
          'submit-first-note-bid',
          'p2',
          { seconds: 10 },
        ).runtimeState,
        'submit-first-note-bid',
        'p1',
        { seconds: 2 },
      ).runtimeState,
      'pass-first-note-bid',
      'p2',
    ).runtimeState;
  it('awards the frozen bid reward for a normalized correct title', () => {
    const state = run(answering(), 'submit-first-note-answer', 'p1b', {
      answer: 'الاماكن',
    }).runtimeState;
    expect(JSON.parse(String(state.resultsJson))[0].points).toEqual({
      t1: 14,
      t2: 0,
    });
    // Who named it, on how many seconds (batch 7).
    expect(JSON.parse(String(state.resultsJson))[0]).toMatchObject({
      winnerParticipantId: 'p1b',
      winnerSeconds: 2,
    });
  });
  it("wrong answer opens one steal paid by the stealer's own bid", () => {
    const steal = run(answering(), 'submit-first-note-answer', 'p1', {
      answer: 'خطأ',
    }).runtimeState;
    expect(steal).toMatchObject({
      phase: 'steal',
      answerOwnerTeamId: 't2',
      finalBidSeconds: 2,
    });
    const result = run(steal, 'submit-first-note-answer', 'p2', {
      answer: 'الأماكن',
    }).runtimeState;
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(steal),
    ).not.toHaveProperty('revealJson');
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(steal),
    ).not.toHaveProperty('revealAnswersJson');
    // t2's own last bid was 10 seconds, so it hears ten and earns what ten
    // was worth — exactly what it would have won had t1 not undercut it.
    expect(JSON.parse(String(result.resultsJson))[0]).toMatchObject({
      answers: { t1: 'خطأ', t2: 'الأماكن' },
      stolen: true,
      points: { t1: 0, t2: 6 },
      // A steal is credited on the stealer's own last bid.
      winnerParticipantId: 'p2',
      winnerSeconds: 10,
    });
    expect(() =>
      run(result, 'submit-first-note-answer', 'p2', { answer: 'الأماكن' }),
    ).toThrow();
  });
  it('phones never receive audio or answers while shared receives only current public audio', () => {
    const state = answering();
    const shared = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state);
    const phone = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      state,
      { controller: false, participantId: 'p1', teamId: 't1' },
    );
    expect(shared.audioJson).toContain('s1.mp3');
    expect(phone.audioJson).toBeUndefined();
    expect(JSON.stringify(shared)).not.toContain('al amaken');
    expect(JSON.stringify(shared)).not.toContain('s2.mp3');
  });

  it('lets only the canonical shared surface preload the current song during the untimed auction', () => {
    const state = auction();
    const shared = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state);
    const phone = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      state,
      { controller: false, participantId: 'p1', teamId: 't1' },
    );
    expect(shared.audioJson).toContain('s1.mp3');
    expect(shared.audioJson).not.toContain('s2.mp3');
    expect(phone.audioJson).toBeUndefined();
  });

  it('gives a copy of the TV the song only once the seconds are bought', () => {
    const copyOf = (state: ReturnType<typeof auction>) =>
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
        controller: false,
        screen: true,
      });
    expect(copyOf(auction()).audioJson).toBeUndefined();
    expect(copyOf(answering()).audioJson).toContain('s1.mp3');
  });
  it('prepares a fresh presentation generation and permits a tied challenge', () => {
    let state = run(answering(), 'submit-first-note-answer', 'p1', {
      answer: 'الأماكن',
    }).runtimeState;
    state = run(state, 'advance-first-note').runtimeState;
    expect(state).toMatchObject({ phase: 'preparing', currentSongIndex: 1 });
  });
});

// Owner decision 2026-12-26: a minute to answer, from the end of the clip the
// answering team played. The same again for a steal, from its own clip.
describe('First Note one-minute answer clock', () => {
  const answering = () =>
    run(
      run(
        run(auction(), 'submit-first-note-bid', 'p1', { seconds: 9 })
          .runtimeState,
        'submit-first-note-bid',
        'p2',
        { seconds: 4 },
      ).runtimeState,
      'pass-first-note-bid',
      'p1',
    ).runtimeState;
  const play = (state: GameplayModeState, participantId: string, at: string) =>
    run(state, 'play-first-note-clip', participantId, {}, new Date(at))
      .runtimeState;
  const expire = (state: GameplayModeState, at: string) =>
    run(state, 'expire-first-note-answer', 'host', {}, new Date(at))
      .runtimeState;
  /** t2 played its four seconds at :10, so its minute ends at 1:14. */
  const played = () => play(answering(), 'p2', '2026-01-01T00:00:10.000Z');
  const stealing = () => expire(played(), '2026-01-01T00:01:14.000Z');

  it('arms the answer, the steal and the reveal hold, and keeps the fair-start barrier', () => {
    expect(FIRST_NOTE_GAMEPLAY_PLUGIN.deadline).toEqual({
      source: 'runtime-state',
      commandType: 'advance-first-note',
      activePhases: ['resolved'],
      commandTypeByPhase: {
        answering: 'expire-first-note-answer',
        steal: 'expire-first-note-answer',
      },
    });
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.requiredPresentationSurfaces?.({
        runtimeState: initial(),
        roundState: {},
      }),
    ).toEqual([{ capability: 'shared' }]);
  });

  it('runs no clock until somebody plays the clip', () => {
    const owner = answering();
    expect(owner.phase).toBe('answering');
    expect(owner.deadlineAt ?? null).toBeNull();
    const steal = run(owner, 'submit-first-note-answer', 'p2', {
      answer: 'خطأ',
    }).runtimeState;
    expect(steal.phase).toBe('steal');
    expect(steal.deadlineAt ?? null).toBeNull();
    for (const state of [owner, steal])
      expect(
        FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state),
      ).toMatchObject({ answerDeadlineAt: null, answerSeconds: 60 });
  });

  // With no TV the clip sounds on the phones of the side that may hear it, and
  // only once the seconds are bought.
  it('gives the song only to the side that answers when there is no TV', () => {
    const phone = (state: GameplayModeState, teamId: string) =>
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
        controller: false,
        phonesOnly: true,
        participantId: teamId === 't1' ? 'p1' : 'p2',
        teamId,
      } as never);
    for (const team of ['t1', 't2']) {
      expect(phone(auction(), team).audioJson).toBeUndefined();
    }
    const answer = answering();
    const owner = String(answer.answerOwnerTeamId);
    const rival = owner === 't1' ? 't2' : 't1';
    expect(phone(answer, owner).audioJson).toContain('s1.mp3');
    expect(phone(answer, rival).audioJson).toBeUndefined();
    // A teammate hears it too, and still cannot play it.
    const mate = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      {
        ...answer,
        teamActionJson: JSON.stringify({
          rotations: [],
          nextSequence: 2,
          assignments: [
            {
              teamId: owner,
              participantId: owner === 't1' ? 'p1' : 'p2',
              action: 'first-note.turn',
              openedAt: '2026-01-01T00:00:00.000Z',
              sequence: 1,
            },
          ],
        }),
      },
      {
        controller: false,
        phonesOnly: true,
        participantId: 'mate',
        teamId: owner,
      } as never,
    );
    expect(mate.audioJson).toContain('s1.mp3');
    expect(mate.canPlayClip).toBe(false);
    expect(JSON.stringify(phone(answer, owner))).not.toContain('الأماكن');
    const steal = run(
      answer,
      'submit-first-note-answer',
      owner === 't1' ? 'p1' : 'p2',
      { answer: 'غلط' },
    ).runtimeState;
    expect(steal.phase).toBe('steal');
    expect(phone(steal, owner).audioJson).toBeUndefined();
    expect(phone(steal, rival).audioJson).toContain('s1.mp3');
  });

  it('gives a minute from the end of the clip, and tells every screen when it ends', () => {
    const state = played();
    expect(state.deadlineAt).toBe('2026-01-01T00:01:14.000Z');
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state).answerDeadlineAt,
    ).toBe('2026-01-01T00:01:14.000Z');
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
        controller: false,
        participantId: 'p1',
        teamId: 't1',
      }).answerDeadlineAt,
    ).toBe('2026-01-01T00:01:14.000Z');
  });

  it('is not restarted by playing the clip again', () => {
    const again = play(played(), 'p2', '2026-01-01T00:00:50.000Z');
    expect(again.clipPlaySequence).toBe(2);
    expect(again.deadlineAt).toBe('2026-01-01T00:01:14.000Z');
  });

  it('treats a run-out answer as a wrong one: the steal opens, with no clock yet', () => {
    const steal = stealing();
    expect(steal).toMatchObject({ phase: 'steal', answerOwnerTeamId: 't1' });
    expect(steal.deadlineAt ?? null).toBeNull();
    // Nothing was answered, so nothing is quoted to the room.
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(steal).wrongAnswerJson,
    ).toBe('null');
  });

  it('gives the steal its own minute after its own clip', () => {
    // t1's own last bid was nine seconds.
    const state = play(stealing(), 'p1', '2026-01-01T00:02:00.000Z');
    expect(state.deadlineAt).toBe('2026-01-01T00:03:09.000Z');
  });

  it('ends the song with no point when the steal runs out', () => {
    const state = expire(
      play(stealing(), 'p1', '2026-01-01T00:02:00.000Z'),
      '2026-01-01T00:03:09.000Z',
    );
    expect(state.phase).toBe('resolved');
    expect(JSON.parse(String(state.resultsJson))[0]).toMatchObject({
      winnerTeamId: null,
      stolen: true,
      answers: { t1: null, t2: null },
      points: { t1: 0, t2: 0 },
    });
    // The instant is the reveal hold's from here.
    expect(state.deadlineAt).toBe(
      new Date(
        Date.parse('2026-01-01T00:03:09.000Z') +
          FIRST_NOTE_REVEAL_HOLD_SECONDS * 1000,
      ).toISOString(),
    );
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state).answerDeadlineAt,
    ).toBeNull();
  });

  it('refuses to end a minute early, before any clip, or outside an answer', () => {
    expect(() => expire(played(), '2026-01-01T00:01:13.999Z')).toThrow(
      expect.objectContaining({ code: 'FIRST_NOTE_ANSWER_NOT_EXPIRED' }),
    );
    expect(() => expire(answering(), '2026-01-01T09:00:00.000Z')).toThrow(
      expect.objectContaining({ code: 'FIRST_NOTE_ANSWER_NOT_EXPIRED' }),
    );
    expect(() => expire(auction(), '2026-01-01T09:00:00.000Z')).toThrow(
      expect.objectContaining({ code: 'FIRST_NOTE_ANSWER_NOT_EXPIRED' }),
    );
  });

  it('is the server to end, never a phone', () => {
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.command('expire-first-note-answer'),
    ).toMatchObject({ authorization: 'controller' });
  });

  it('accepts an answer whenever it comes while no clip has been played', () => {
    const later = new Date('2026-01-01T01:00:00Z');
    const state = run(
      answering(),
      'submit-first-note-answer',
      'p2',
      { answer: 'الأماكن' },
      later,
    ).runtimeState;
    expect(JSON.parse(String(state.resultsJson))[0].points).toEqual({
      t1: 0,
      t2: 12,
    });
  });

  it('a wrong steal still ends the song with no point', () => {
    const steal = run(answering(), 'submit-first-note-answer', 'p2', {
      answer: 'خطأ',
    }).runtimeState;
    const result = run(steal, 'submit-first-note-answer', 'p1', {
      answer: 'خطأ ثاني',
    }).runtimeState;
    expect(result.phase).toBe('resolved');
    expect(JSON.parse(String(result.resultsJson))[0]).toMatchObject({
      winnerTeamId: null,
      stolen: true,
      points: { t1: 0, t2: 0 },
    });
  });

  it('keeps a runtime from before any clock playable', () => {
    // The shape a Match in progress at deploy time still holds: the old window
    // length and an answer instant that has long since passed.
    const legacy = {
      ...answering(),
      answerWindowSeconds: 15,
      deadlineAt: '2026-01-01T00:00:15.000Z',
    };
    expect(() =>
      FIRST_NOTE_GAMEPLAY_PLUGIN.validateRuntimeState(legacy),
    ).not.toThrow();
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(legacy),
    ).not.toHaveProperty('deadlineAt');
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(legacy, {
        controller: false,
        participantId: 'p2',
        teamId: 't2',
      }),
    ).not.toHaveProperty('deadlineAt');
    const steal = run(
      legacy,
      'submit-first-note-answer',
      'p2',
      { answer: 'خطأ' },
      new Date('2026-01-01T01:00:00Z'),
    ).runtimeState;
    expect(steal.phase).toBe('steal');
    const done = run(steal, 'submit-first-note-answer', 'p1', {
      answer: 'الأماكن',
    }).runtimeState;
    expect(done.phase).toBe('resolved');
  });
});

// Batch 4: «شغّلوا المقطع» from the answering phone, any number of times, and
// the way on after a reveal from a phone or by itself after the hold.
describe('First Note clip play and the way on', () => {
  const answering = () =>
    run(
      run(
        run(auction(), 'submit-first-note-bid', 'p1', { seconds: 9 })
          .runtimeState,
        'submit-first-note-bid',
        'p2',
        { seconds: 5 },
      ).runtimeState,
      'pass-first-note-bid',
      'p1',
    ).runtimeState;

  it('lets the answering team play the clip as often as it likes', () => {
    const state = answering();
    const once = run(state, 'play-first-note-clip', 'p2');
    expect(once.runtimeState.clipPlaySequence).toBe(1);
    expect(once.eventType).toBe('first-note-clip-played');
    const twice = run(once.runtimeState, 'play-first-note-clip', 'p2');
    expect(twice.runtimeState.clipPlaySequence).toBe(2);
    // Presentation only: nothing that is scored or phased moved.
    for (const key of [
      'phase',
      'answerOwnerTeamId',
      'finalBidSeconds',
      'resultsJson',
      'currentSongIndex',
    ])
      expect(twice.runtimeState[key]).toEqual(state[key]);
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(twice.runtimeState)
        .clipPlaySequence,
    ).toBe(2);
  });

  it('refuses the clip from the other team and outside answering', () => {
    expect(() => run(answering(), 'play-first-note-clip', 'p1')).toThrow(
      /answering may play/,
    );
    expect(() => run(auction(), 'play-first-note-clip', 'p1')).toThrow();
  });

  it('lets the stealing team play its own clip', () => {
    const steal = run(answering(), 'submit-first-note-answer', 'p2', {
      answer: 'خطأ',
    }).runtimeState;
    expect(run(steal, 'play-first-note-clip', 'p1').runtimeState).toMatchObject(
      { phase: 'steal', clipPlaySequence: 1 },
    );
    expect(() => run(steal, 'play-first-note-clip', 'p2')).toThrow();
  });

  it('tells only the holder it may play, and shows the wrong answer in the steal', () => {
    const state = answering();
    const holder = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      state,
      { controller: false, participantId: 'p2', teamId: 't2' },
    );
    const other = FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      state,
      { controller: false, participantId: 'p1', teamId: 't1' },
    );
    expect(holder.canPlayClip).toBe(true);
    expect(other.canPlayClip).toBe(false);
    const steal = run(state, 'submit-first-note-answer', 'p2', {
      answer: 'خطأ',
    }).runtimeState;
    expect(
      JSON.parse(
        String(
          FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(steal).wrongAnswerJson,
        ),
      ),
    ).toEqual({ teamId: 't2', answer: 'خطأ' });
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state),
    ).not.toHaveProperty('wrongAnswerJson');
  });

  it('names who holds the acting team turn on every screen', () => {
    const state = answering();
    const owner = String(state.answerOwnerTeamId);
    const turn = (teamId: string, participantId: string) =>
      JSON.stringify({
        rotations: [],
        assignments: [
          {
            teamId,
            participantId,
            action: FIRST_NOTE_TURN_ACTION,
            openedAt: '2026-01-01T00:00:00.000Z',
            sequence: 1,
          },
        ],
        nextSequence: 2,
      });
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState({
        ...state,
        teamActionJson: turn(owner, 'p-holder'),
      }).turnParticipantId,
    ).toBe('p-holder');
    // A holder from a team that is not acting names nobody.
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState({
        ...state,
        teamActionJson: turn(owner === 't1' ? 't2' : 't1', 'p-other'),
      }).turnParticipantId,
    ).toBeNull();
  });

  it('holds the reveal for the hold seconds, then the scheduler may advance', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    const resolved = run(
      answering(),
      'submit-first-note-answer',
      'p2',
      { answer: 'الأماكن' },
      now,
    ).runtimeState;
    expect(resolved.phase).toBe('resolved');
    expect(resolved.deadlineAt).toBe(
      new Date(
        now.getTime() + FIRST_NOTE_REVEAL_HOLD_SECONDS * 1000,
      ).toISOString(),
    );
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(resolved).advanceAt,
    ).toBe(resolved.deadlineAt);
    const next = run(resolved, 'advance-first-note').runtimeState;
    expect(next).toMatchObject({ phase: 'preparing', deadlineAt: null });
  });

  it('opens advancing to the navigator as well as the host', () => {
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.command('advance-first-note')?.authorization,
    ).toBe('controller-or-navigator');
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.command('play-first-note-clip')?.authorization,
    ).toBe('connected-player');
  });

  it('names the picking team as navigator and rotates past each reveal', () => {
    const participants = [
      { participantId: 'p1', teamId: 't1', connected: true },
      { participantId: 'p1b', teamId: 't1', connected: true },
      { participantId: 'p2', teamId: 't2', connected: true },
      { participantId: 'p2b', teamId: 't2', connected: true },
    ];
    const state = { ...answering(), pickingTeamId: 't2' };
    delete (state as GameplayModeState).teamActionJson;
    expect(
      firstNoteNavigator({ runtimeState: state, participants }),
    ).toMatchObject({ teamId: 't2', participantId: 'p2', isCaptain: false });
    expect(
      firstNoteNavigator({
        runtimeState: { ...state, navigatorLastId: 'p2' },
        participants,
      }),
    ).toMatchObject({ participantId: 'p2b' });
    expect(
      firstNoteNavigator({
        runtimeState: state,
        participants,
        captains: { t2: 'p2b' },
      }),
    ).toMatchObject({ participantId: 'p2b', isCaptain: true });
    // No picking team recorded: the first team navigates.
    const { pickingTeamId: _unused, ...unpicked } = state;
    void _unused;
    expect(
      firstNoteNavigator({ runtimeState: unpicked, participants })?.teamId,
    ).toBe('t1');
  });
});

describe('First Note opens behind the 3-2-1 count', () => {
  const at = new Date('2026-01-01T00:00:00Z');
  const opened = () =>
    FIRST_NOTE_GAMEPLAY_PLUGIN.activatePresentation!(
      initial(),
      at,
      context('p1'),
    ) as GameplayModeState;

  it('stamps the first song with the shared count, and arms no timer', () => {
    const state = opened();
    expect(state.phase).toBe('auction');
    expect(state.visibleFrom).toBe(challengeCountVisibleFrom(at).toISOString());
    expect(state.deadlineAt ?? null).toBeNull();
    expect(
      FIRST_NOTE_GAMEPLAY_PLUGIN.projectRuntimeState(state).visibleFrom,
    ).toBe(state.visibleFrom);
  });

  it('refuses a bid or a pass sent during the count, and takes it after', () => {
    const state = opened();
    const during = new Date(at.getTime() + 1000);
    expect(() =>
      run(state, 'submit-first-note-bid', 'p1', { seconds: 12 }, during),
    ).toThrow(expect.objectContaining({ code: 'CHALLENGE_ITEM_NOT_STARTED' }));
    const after = challengeCountVisibleFrom(at);
    const bid = run(
      state,
      'submit-first-note-bid',
      'p1',
      { seconds: 12 },
      after,
    ).runtimeState;
    expect(bid.currentBidSeconds).toBe(12);
    expect(() => run(bid, 'pass-first-note-bid', 'p2', {}, during)).toThrow(
      expect.objectContaining({ code: 'CHALLENGE_ITEM_NOT_STARTED' }),
    );
  });

  it('counts only before the first song, never a recurring one', () => {
    const later = FIRST_NOTE_GAMEPLAY_PLUGIN.activatePresentation!(
      initial(),
      at,
      { ...context('p1'), presentationKind: 'recurring' },
    ) as GameplayModeState;
    expect(later.phase).toBe('auction');
    expect(later.visibleFrom ?? null).toBeNull();
  });
});

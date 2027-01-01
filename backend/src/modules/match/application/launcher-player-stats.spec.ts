import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import { BombChallengeLauncher } from './bomb-challenge.launcher';
import { ClosestChallengeLauncher } from './closest-challenge.launcher';
import { ComboChallengeLauncher } from './combo-challenge.launcher';
import { EkshifniChallengeLauncher } from './ekshifni-challenge.launcher';
import { FirstNoteChallengeLauncher } from './first-note-challenge.launcher';
import { LaTahriqhaChallengeLauncher } from './la-tahriqha-challenge.launcher';
import { LaqathaChallengeLauncher } from './laqatha-challenge.launcher';
import { MarhalaChallengeLauncher } from './marhala-challenge.launcher';
import { OddPieceChallengeLauncher } from './odd-piece-challenge.launcher';
import { OneClueChallengeLauncher } from './one-clue-challenge.launcher';
import { QassaAtharChallengeLauncher } from './qassa-athar-challenge.launcher';
import { RyoChallengeLauncher } from './ryo-challenge.launcher';
import { Top5ChallengeLauncher } from './top5-challenge.launcher';
import { TravelCallChallengeLauncher } from './travel-call-challenge.launcher';

/**
 * Batch 7: every launcher writes `details.playerStats` (MVP) and, where the
 * mechanic has a title, `details.titleStat`, from what its runtime recorded.
 * `buildCompletionSummary` touches no dependency, so each launcher is built
 * with empty stand-ins.
 */
const make = <T>(ctor: new (...args: never[]) => T): T =>
  new ctor(...(Array.from({ length: 8 }, () => ({})) as never[]));

const runtime = (runtimeState: Record<string, unknown>): GameplayRuntimeState =>
  ({ id: 'runtime-1', runtimeState }) as unknown as GameplayRuntimeState;

const json = (value: unknown) => JSON.stringify(value);
const T1 = '2026-12-18T10:00:00.000Z';
const T2 = '2026-12-18T10:00:30.000Z';

describe('launcher player stats (batch 7)', () => {
  it('bomb: correct answers by the holder, «الثلاجة» counts them', () => {
    const { details } = make(BombChallengeLauncher).buildCompletionSummary(
      runtime({
        resultJson: json({ winnerTeamId: 'A', endedBy: 'clock-expired' }),
        outcomeHistoryJson: json([
          {
            outcome: 'correct',
            teamId: 'A',
            participantId: 'a1',
            answeredAt: T1,
          },
          {
            outcome: 'correct',
            teamId: 'A',
            participantId: 'a1',
            answeredAt: T2,
          },
          { outcome: 'skipped', teamId: 'B' },
          {
            outcome: 'correct',
            teamId: 'B',
            participantId: 'b1',
            answeredAt: T1,
          },
          // A record from before batch 7: nobody to credit.
          { outcome: 'correct', teamId: 'B' },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 2, lastCorrectAt: T2 },
      b1: { correct: 1, lastCorrectAt: T1 },
    });
    expect(details.titleStat).toEqual({ a1: 2, b1: 1 });
  });

  it('read-your-opponent: answers for the MVP, matched reads for «كاميرا مراقبة»', () => {
    const event = (createdAt: string) =>
      json({ teamId: 'A', delta: 1, createdAt });
    const { details } = make(RyoChallengeLauncher).buildCompletionSummary(
      runtime({
        resultsJson: json([
          {
            answeringTeamId: 'A',
            opposingTeamId: 'B',
            answererParticipantId: 'a1',
            deciderParticipantId: 'b1',
            correct: true,
            answerSubmitted: true,
            decisionSubmitted: true,
            readMatchedOutcome: true,
            scoreEventJson: event(T1),
          },
          {
            answeringTeamId: 'B',
            opposingTeamId: 'A',
            answererParticipantId: 'b2',
            deciderParticipantId: 'a2',
            correct: false,
            answerSubmitted: true,
            // A read nobody made is scored, never titled.
            decisionSubmitted: false,
            readMatchedOutcome: true,
            scoreEventJson: event(T2),
          },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: T1 },
      b2: { correct: 0 },
    });
    expect(details.titleStat).toEqual({ b1: 1 });
  });

  it('closest: the closest team scores through its estimating phone', () => {
    const item = (winnerTeamId: string | null, at: string) => ({
      winnerTeamId,
      answers: { A: 10, B: null },
      assignedParticipantIds: { A: 'a1', B: 'b1' },
      resolvedAt: at,
    });
    const { details } = make(ClosestChallengeLauncher).buildCompletionSummary(
      runtime({
        teamIdsJson: json(['A', 'B']),
        resultsJson: json([item('A', T1), item('A', T2), item(null, T2)]),
      }),
    );
    // B never estimated, so its phone is not counted at all.
    expect(details.playerStats).toEqual({
      a1: { correct: 2, lastCorrectAt: T2 },
    });
    expect(details.titleStat).toEqual({ a1: 2 });
  });

  it('top-5: a real name opened for the MVP, a catch for «بياع الوهم»', () => {
    const opening = (
      kind: string,
      participantId: string | null,
      at: string,
    ) => ({ entryId: 'x', teamId: 'A', kind, participantId, at });
    const { details, winnerTeamId } = make(
      Top5ChallengeLauncher,
    ).buildCompletionSummary(
      runtime({
        resultJson: json({
          rules: 'traps',
          winnerTeamId: 'A',
          topics: [
            {
              opened: [
                opening('real', 'a1', T1),
                opening('trap', 'b1', T1),
                opening('wrong', 'a1', T2),
              ],
            },
            { opened: [opening('real', 'a1', T2)] },
          ],
          catches: [{ participantId: 'a2', count: 1 }],
        }),
      }),
    );
    expect(winnerTeamId).toBe('A');
    expect(details.playerStats).toEqual({
      a1: { correct: 2, lastCorrectAt: T2 },
      b1: { correct: 0 },
    });
    expect(details.titleStat).toEqual({ a2: 1 });
  });

  it('top-5: a match that ended under the old rules keeps its winner and cards', () => {
    const summary = make(Top5ChallengeLauncher).buildCompletionSummary(
      runtime({
        resultJson: json({
          winnerTeamId: 'B',
          entries: [{ id: 'e1' }],
          ownership: [{ entryId: 'e1' }],
          top5Counts: { A: 2, B: 3 },
          revealOrder: ['e1'],
        }),
      }),
    );
    expect(summary.winnerTeamId).toBe('B');
    expect(summary.details).toMatchObject({
      winnerTeamId: 'B',
      entries: [{ id: 'e1' }],
      ownership: [{ entryId: 'e1' }],
      top5Counts: { A: 2, B: 3 },
      revealOrder: ['e1'],
      playerStats: {},
      titleStat: {},
    });
  });

  it("la-tahriqha: a scoring dish is the captain's right answer, its points «شيف العزايم»", () => {
    const { details } = make(
      LaTahriqhaChallengeLauncher,
    ).buildCompletionSummary(
      runtime({
        resultJson: json({
          winnerTeamId: 'A',
          tie: false,
          totals: { A: 9, B: 0 },
        }),
        resultsJson: json([
          {
            resolvedAt: T1,
            teams: [
              {
                teamId: 'A',
                captainParticipantId: 'a1',
                points: 4,
                burned: false,
              },
              {
                teamId: 'B',
                captainParticipantId: 'b1',
                points: 0,
                burned: true,
              },
            ],
          },
          {
            resolvedAt: T2,
            teams: [
              {
                teamId: 'A',
                captainParticipantId: 'a2',
                points: 5,
                burned: false,
              },
            ],
          },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: T1 },
      a2: { correct: 1, lastCorrectAt: T2 },
      b1: { correct: 0 },
    });
    expect(details.titleStat).toEqual({ a1: 4, a2: 5, b1: 0 });
  });

  it('travel-call: a round that scored is a right answer for whoever held the map', () => {
    const { details } = make(
      TravelCallChallengeLauncher,
    ).buildCompletionSummary(
      runtime({
        resultsJson: json([
          {
            resolvedAt: T1,
            teams: [
              { teamId: 'A', holderId: 'a1', travellerId: null, points: 3 },
              { teamId: 'B', holderId: 'b1', travellerId: null, points: 0 },
            ],
          },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: T1 },
      b1: { correct: 0 },
    });
    expect(details.titleStat).toEqual({ a1: 3, b1: 0 });
  });

  it("combo: the longest run of one player's right answers is «بدون فرامل»", () => {
    const answer = (
      runIndex: number,
      participantId: string,
      correct: boolean,
      at = T1,
    ) => ({ runIndex, teamId: 'A', participantId, correct, at });
    const { details } = make(ComboChallengeLauncher).buildCompletionSummary(
      runtime({
        resultJson: json({ winnerTeamId: 'A', tie: false, points: { A: 3 } }),
        runResultsJson: json([]),
        answerLogJson: json([
          answer(0, 'a1', true),
          answer(0, 'a1', true),
          answer(0, 'a1', true, T2),
          answer(1, 'b1', true),
          answer(1, 'b1', false),
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 3, lastCorrectAt: T2 },
      b1: { correct: 1, lastCorrectAt: T1 },
    });
    expect(details.titleStat).toEqual({ a1: 3, b1: 1 });
  });

  it('marhala: squares a right answer moved the team are «الأصنصير»', () => {
    const { details } = make(MarhalaChallengeLauncher).buildCompletionSummary(
      runtime({
        resultJson: json({
          winnerTeamId: 'A',
          endedBy: 'finish',
          positions: { A: 16, B: 3 },
          turnsPlayed: 3,
        }),
        turnsJson: json([
          {
            turnNumber: 1,
            teamId: 'A',
            participantId: 'a1',
            correct: true,
            fromPosition: 0,
            finalLanding: 6,
            resolvedAt: T1,
          },
          // A trap: the right answer still nets three squares.
          {
            turnNumber: 2,
            teamId: 'B',
            participantId: 'b1',
            correct: true,
            fromPosition: 0,
            finalLanding: 3,
            resolvedAt: T1,
          },
          {
            turnNumber: 3,
            teamId: 'A',
            participantId: 'a1',
            correct: false,
            resolvedAt: T2,
          },
          { turnNumber: 4, teamId: 'B', correct: false, resolvedAt: T2 },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: T1 },
      b1: { correct: 1, lastCorrectAt: T1 },
    });
    expect(details.titleStat).toEqual({ a1: 6, b1: 3 });
  });

  it('laqatha: the grabber who answered right, fewest clues for «يد خفيفة»', () => {
    const { details } = make(LaqathaChallengeLauncher).buildCompletionSummary(
      runtime({
        teamIdsJson: json(['A', 'B']),
        resultsJson: json([
          {
            winnerTeamId: 'A',
            winnerParticipantId: 'a1',
            solvedAtClue: 3,
            points: { A: 3 },
            resolvedAt: T1,
          },
          {
            winnerTeamId: 'A',
            winnerParticipantId: 'a1',
            solvedAtClue: 2,
            points: { A: 4 },
            resolvedAt: T2,
          },
          {
            winnerTeamId: null,
            solvedAtClue: null,
            points: {},
            resolvedAt: T2,
          },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 2, lastCorrectAt: T2 },
    });
    expect(details.titleStat).toEqual({ a1: 2 });
  });

  it('first-note: who named the song, fewest seconds for «راديو السيارة»', () => {
    const { details } = make(FirstNoteChallengeLauncher).buildCompletionSummary(
      runtime({
        teamIdsJson: json(['A', 'B']),
        resultsJson: json([
          {
            winnerTeamId: 'A',
            winnerParticipantId: 'a1',
            winnerSeconds: 5,
            points: { A: 6 },
            resolvedAt: T1,
          },
          {
            winnerTeamId: 'B',
            winnerParticipantId: 'b1',
            winnerSeconds: 3,
            points: { B: 8 },
            resolvedAt: T2,
          },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: T1 },
      b1: { correct: 1, lastCorrectAt: T2 },
    });
    expect(details.titleStat).toEqual({ a1: 5, b1: 3 });
  });

  it('qassa-athar: the finding guess, fewest guesses for «محقق الحارة»', () => {
    const { details } = make(
      QassaAtharChallengeLauncher,
    ).buildCompletionSummary(
      runtime({
        phase: 'completed',
        resultJson: json({
          winnerTeamId: 'A',
          tie: false,
          totals: { A: 5 },
          rounds: [
            {
              roundIndex: 0,
              outcome: 'won',
              winnerTeamId: 'A',
              winnerParticipantId: 'a1',
              wonAt: T1,
              guessesUsed: 4,
            },
            {
              roundIndex: 1,
              outcome: 'won',
              winnerTeamId: 'A',
              winnerParticipantId: 'a1',
              wonAt: T2,
              guessesUsed: 2,
            },
            {
              roundIndex: 2,
              outcome: 'exhausted',
              winnerTeamId: null,
              guessesUsed: 8,
            },
          ],
        }),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 2, lastCorrectAt: T2 },
    });
    expect(details.titleStat).toEqual({ a1: 2 });
  });

  it('odd-piece: every tap counted, pieces found for «ستة على ستة»', () => {
    const { details } = make(OddPieceChallengeLauncher).buildCompletionSummary(
      runtime({
        resultJson: json({ winnerTeamId: 'A', tie: false, points: { A: 2 } }),
        resultsJson: json([
          {
            puzzleIndex: 0,
            winnerTeamId: 'A',
            resolvedAt: T1,
            attempts: [
              {
                teamId: 'B',
                participantId: 'b1',
                correct: false,
                outcome: 'wrong',
              },
              {
                teamId: 'A',
                participantId: 'a1',
                correct: true,
                outcome: 'correct',
              },
            ],
          },
          {
            puzzleIndex: 1,
            winnerTeamId: 'A',
            resolvedAt: T2,
            attempts: [
              {
                teamId: 'A',
                participantId: 'a1',
                correct: true,
                outcome: 'correct',
              },
            ],
          },
        ]),
      }),
    );
    expect(details.playerStats).toEqual({
      a1: { correct: 2, lastCorrectAt: T2 },
      b1: { correct: 0 },
    });
    expect(details.titleStat).toEqual({ a1: 2 });
    expect(
      (details.puzzles as Array<{ foundByParticipantId: string }>).map(
        (puzzle) => puzzle.foundByParticipantId,
      ),
    ).toEqual(['a1', 'a1']);
  });

  it('one-clue and ekshifni: MVP counting only, no title', () => {
    const oneClue = make(OneClueChallengeLauncher).buildCompletionSummary(
      runtime({
        teamIdsJson: json(['A', 'B']),
        resultsJson: json([
          {
            points: { A: 3, B: 0 },
            statuses: { A: 'correct', B: 'wrong' },
            answeredBy: { A: 'a1', B: 'b1' },
            resolvedAt: T1,
          },
        ]),
      }),
    ).details;
    expect(oneClue.playerStats).toEqual({
      a1: { correct: 1, lastCorrectAt: T1 },
      b1: { correct: 0 },
    });
    expect(oneClue.titleStat).toBeUndefined();

    const ekshifni = make(EkshifniChallengeLauncher).buildCompletionSummary(
      runtime({
        teamIdsJson: json(['A', 'B']),
        resultsJson: json([
          {
            points: { B: 5 },
            resolvedAt: T2,
            attempts: [
              { teamId: 'A', answer: 'x', correct: false, participantId: 'a1' },
              { teamId: 'B', answer: 'y', correct: true, participantId: 'b1' },
            ],
          },
        ]),
      }),
    ).details;
    expect(ekshifni.playerStats).toEqual({
      a1: { correct: 0 },
      b1: { correct: 1, lastCorrectAt: T2 },
    });
    expect(ekshifni.titleStat).toBeUndefined();
  });
});

import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';
import { LiveSessionDomainError } from './live-session.errors';
import {
  QASSA_ATHAR_MAX_GUESSES,
  QASSA_ATHAR_ROUND_COUNT,
  QassaAtharCell,
  QassaAtharDataset,
  computeQassaAtharFeedback,
  findQassaAtharAnimal,
  qassaAtharPointsForGuess,
  summarizeQassaAtharClues,
} from './qassa-athar-clues';
import { parseQassaAtharDataset } from './qassa-athar-content';
import {
  EligibleParticipant,
  assertTeamActionAuthorized,
  assignmentFor,
  assignNextTeamActionOrHold,
  clearTeamAction,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
  teamActionClock,
  teamActionStandInWindow,
} from './team-action-assignment';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';

/**
 * «خمّن المخفي» — the round state machine.
 *
 * Three rounds, one hidden animal each. The two teams take turns guessing; each
 * guess becomes a public row of five clues (see `qassa-athar-clues`), so a
 * team's guess helps the other team as much as itself. A round ends when a
 * guess names the animal or when eight guess slots are spent. The team that
 * finds it earns 3, 2 or 1 point by how early; those points are the
 * challenge's own and decide who wins it. The Match is told one thing: the
 * winner, or nobody on a tie.
 *
 * Owner decisions this file implements (Muath, 2026-12-11):
 * - Round 1 opens with the team that picked the tile. Rounds 2 and 3 open with
 *   the team that has fewer points; on equal points, the team that did not
 *   open the previous round.
 * - A turn is 60 seconds. Running out spends the guess slot and passes the
 *   turn, and the table keeps the empty row.
 * - Only the phone holding the turn may guess: the team's captain while
 *   connected, otherwise the next player in rotation (`team-action-assignment`).
 *
 * **The hidden animals never leave this file.** They sit in `secretIdsJson`,
 * which no projection reads. A row is stored already judged — the guessed
 * animal's own values and a verdict per cell — and the animal's name is
 * written to public state only by the transition that ends its round.
 *
 * There is no separate «revealing» phase: the row landing on the table is the
 * reveal, and the next turn's clock simply starts with it.
 */

export const QASSA_ATHAR_MODE_KEY = 'qassa-athar';

/** The one team action a turn has: sending the guess. */
export const QASSA_ATHAR_TURN_ACTION = 'qassa-athar.guess';

export const QASSA_ATHAR_TURN_SECONDS = 60;

/**
 * How long a finished round's table holds before the room moves on by itself
 * (`advance-qassa-athar`), unless the navigator's phone or the host does first.
 */
export const QASSA_ATHAR_REVEAL_HOLD_SECONDS = 20;

/** The phases that hold a finished round on screen. */
export const QASSA_ATHAR_REVEAL_PHASES: readonly string[] = [
  'won',
  'exhausted',
];

export const QASSA_ATHAR_COMMANDS = {
  guess: 'submit-qassa-athar-guess',
  /** Server-owned: the turn clock ran out. */
  expireTurn: 'expire-qassa-athar-turn',
  /** The host moves on from a finished round. */
  advance: 'advance-qassa-athar',
} as const;

export type QassaAtharPhase =
  'awaiting_guess' | 'won' | 'exhausted' | 'completed';

export type QassaAtharRow =
  | {
      kind: 'guess';
      guessNumber: number;
      teamId: string;
      animalId: string;
      nameAr: string;
      cells: QassaAtharCell[];
      correct: boolean;
    }
  | { kind: 'timeout'; guessNumber: number; teamId: string };

export interface QassaAtharRoundResult {
  roundIndex: number;
  outcome: 'won' | 'exhausted';
  animalId: string;
  nameAr: string;
  winnerTeamId: string | null;
  points: number;
  /** Guess slots the round used, timeouts included. */
  guessesUsed: number;
  /** Who opened this round; the next round's tie rule reads it. */
  starterTeamId: string;
  /**
   * The player whose guess found it, and when. Absent on a round nobody won
   * and on a round from before batch 7.
   */
  winnerParticipantId?: string;
  wonAt?: string;
  /**
   * The hidden animal's own row, present only when nobody found it. A won
   * round already has that row on the table — the winning guess — so this is
   * what lets the room see the answer's values after a round with no winner
   * (owner, 2026-12-11).
   */
  answerCells?: QassaAtharCell[];
}

export interface QassaAtharResult {
  winnerTeamId: string | null;
  tie: boolean;
  totals: Record<string, number>;
  rounds: QassaAtharRoundResult[];
}

/** Flat on purpose: runtime state is a map of primitives and JSON strings. */
interface QassaAtharRuntime {
  phase: QassaAtharPhase;
  roundIndex: number;
  /** The slot being played, 1–8; on a finished round, the last one used. */
  guessNumber: number;
  activeTeamId: string;
  /** Who opened the current round. */
  starterTeamId: string;
  teamIdsJson: string;
  /** One hidden animal id per round. Never projected. */
  secretIdsJson: string;
  rowsJson: string;
  totalsJson: string;
  roundResultsJson: string;
  deadlineAt: string | null;
  datasetVersion: number;
  /**
   * The animal list frozen at launch from the published items (D-138): the
   * table cannot change under a match because someone published an animal.
   */
  datasetJson?: string;
  /** The published item behind each hidden animal, by round. Never projected. */
  secretContentItemIdsJson?: string;
  teamActionJson?: string;
  resultJson?: string | null;
  /**
   * The first round's table opens behind the one-time count («3، 2، 1، يلا!»):
   * no guess is accepted before this instant, and the first clock starts here.
   */
  visibleFrom?: string | null;
  /** The last player who moved the room past a finished round. */
  navigatorLastId?: string;
}

const fail = (code: string, message: string): never => {
  throw new LiveSessionDomainError(code, message);
};

const PHASES: readonly QassaAtharPhase[] = [
  'awaiting_guess',
  'won',
  'exhausted',
  'completed',
];

function runtimeOf(state: GameplayModeState): QassaAtharRuntime {
  return (state ?? {}) as unknown as QassaAtharRuntime;
}

function asState(runtime: QassaAtharRuntime): GameplayModeState {
  return runtime as unknown as GameplayModeState;
}

function parse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

const teamIdsOf = (runtime: QassaAtharRuntime) =>
  parse<string[]>(runtime.teamIdsJson, []);
const secretsOf = (runtime: QassaAtharRuntime) =>
  parse<string[]>(runtime.secretIdsJson, []);
const rowsOf = (runtime: QassaAtharRuntime) =>
  parse<QassaAtharRow[]>(runtime.rowsJson, []);
const totalsOf = (runtime: QassaAtharRuntime) =>
  parse<Record<string, number>>(runtime.totalsJson, {});
const roundResultsOf = (runtime: QassaAtharRuntime) =>
  parse<QassaAtharRoundResult[]>(runtime.roundResultsJson, []);

function otherTeam(teamIds: readonly string[], teamId: string): string {
  return teamIds.find((candidate) => candidate !== teamId) ?? teamId;
}

function deadlineFrom(now: Date): string {
  return new Date(
    now.getTime() + QASSA_ATHAR_TURN_SECONDS * 1000,
  ).toISOString();
}

function holdFrom(now: Date): string {
  return new Date(
    now.getTime() + QASSA_ATHAR_REVEAL_HOLD_SECONDS * 1000,
  ).toISOString();
}

/**
 * Who moves the room past a finished round from their phone.
 *
 * The team that found the animal navigates; when nobody did, the teams take it
 * in turn by round. Within the team: its captain while connected, otherwise its
 * players take turns, one round each (`captainOrRotatingPlayer`).
 */
export function qassaAtharNavigator(input: {
  runtimeState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  captains?: Readonly<Record<string, string | undefined>>;
}): TeamNavigator | undefined {
  const runtime = runtimeOf(input.runtimeState);
  const teams = teamIdsOf(runtime);
  if (teams.length !== 2) return undefined;
  const latest = roundResultsOf(runtime).at(-1);
  const teamId =
    latest?.winnerTeamId && teams.includes(latest.winnerTeamId)
      ? latest.winnerTeamId
      : teams[(Number(runtime.roundIndex) || 0) % teams.length];
  return captainOrRotatingPlayer({
    teamId,
    participants: input.participants,
    captainId: input.captains?.[teamId],
    lastHolderId:
      typeof runtime.navigatorLastId === 'string'
        ? runtime.navigatorLastId
        : undefined,
  });
}

/**
 * Who opens the next round: the team with fewer points, and on equal points
 * the team that did not open the round just played.
 */
export function qassaAtharNextStarter(
  teamIds: readonly string[],
  totals: Record<string, number>,
  previousStarterTeamId: string,
): string {
  const [first, second] = teamIds;
  const a = totals[first] ?? 0;
  const b = totals[second] ?? 0;
  if (a !== b) return a < b ? first : second;
  return otherTeam(teamIds, previousStarterTeamId);
}

/** The verdict the launcher reports to the Match, once there is one. */
export function qassaAtharResult(
  state: GameplayModeState,
): QassaAtharResult | undefined {
  const runtime = runtimeOf(state);
  if (runtime.phase !== 'completed') return undefined;
  return parse<QassaAtharResult | undefined>(runtime.resultJson, undefined);
}

/**
 * `fallback` serves tests and any runtime without a frozen list; the
 * registered plugin has none, so a runtime missing its list fails loudly
 * instead of playing a list nobody published.
 */
/**
 * The published items a room has been shown: the hidden animal of every round
 * opened so far. A round's animal counts once its round is in play, whether or
 * not anyone found it — the room spent that round on it.
 */
export function qassaAtharPresentedContentItemIds(
  state: GameplayModeState,
): string[] {
  const runtime = runtimeOf(state);
  const ids = parse<Array<string | null>>(runtime.secretContentItemIdsJson, []);
  const opened =
    runtime.phase === 'completed' ? ids.length : runtime.roundIndex + 1;
  return ids
    .slice(0, Math.max(0, opened))
    .filter((id): id is string => typeof id === 'string' && id.length > 0);
}

export function createQassaAtharPlugin(
  fallback?: QassaAtharDataset,
): GameplayModePlugin {
  function datasetOf(runtime: QassaAtharRuntime): QassaAtharDataset {
    return (
      parseQassaAtharDataset(runtime.datasetJson) ??
      fallback ??
      fail(
        'INVALID_QASSA_ATHAR_RUNTIME_STATE',
        'خمّن المخفي runtime carries no animal list',
      )
    );
  }

  function validateRuntime(state: GameplayModeState): GameplayModeState {
    const runtime = runtimeOf(state);
    const dataset = datasetOf(runtime);
    const invalid = (message: string) =>
      fail('INVALID_QASSA_ATHAR_RUNTIME_STATE', message);
    const teamIds = teamIdsOf(runtime);
    if (teamIds.length !== 2 || new Set(teamIds).size !== 2) {
      invalid('خمّن المخفي needs exactly two teams');
    }
    if (!PHASES.includes(runtime.phase)) {
      invalid(`Unknown phase ${String(runtime.phase)}`);
    }
    if (
      !teamIds.includes(runtime.activeTeamId) ||
      !teamIds.includes(runtime.starterTeamId)
    ) {
      invalid('The active and opening teams must be in the match');
    }
    const secrets = secretsOf(runtime);
    if (
      secrets.length !== QASSA_ATHAR_ROUND_COUNT ||
      new Set(secrets).size !== secrets.length ||
      secrets.some((id) => !findQassaAtharAnimal(dataset, id))
    ) {
      invalid('Each round needs its own hidden animal from the list');
    }
    if (
      !Number.isInteger(runtime.roundIndex) ||
      runtime.roundIndex < 0 ||
      runtime.roundIndex >= QASSA_ATHAR_ROUND_COUNT
    ) {
      invalid('The round is outside the challenge');
    }
    if (
      !Number.isInteger(runtime.guessNumber) ||
      runtime.guessNumber < 1 ||
      runtime.guessNumber > QASSA_ATHAR_MAX_GUESSES
    ) {
      invalid('The guess number is outside the round');
    }
    // A clock on a round nobody can play would expire into nothing. A
    // finished round carries its reveal hold instead.
    if (
      runtime.phase !== 'awaiting_guess' &&
      !QASSA_ATHAR_REVEAL_PHASES.includes(runtime.phase) &&
      runtime.deadlineAt
    ) {
      invalid('Only an open turn or a held reveal may carry a deadline');
    }
    if (runtime.phase === 'completed' && !runtime.resultJson) {
      invalid('A completed challenge must carry its result');
    }
    return asState(runtime);
  }

  /** Hand the active team's turn to one phone. */
  function openTurn(
    runtime: QassaAtharRuntime,
    context: GameplayPluginContext,
  ): QassaAtharRuntime {
    if (typeof runtime.teamActionJson !== 'string') return runtime;
    return {
      ...runtime,
      teamActionJson: serializeTeamActionAssignments(
        assignNextTeamActionOrHold(
          parseTeamActionAssignments(runtime.teamActionJson),
          {
            teamId: runtime.activeTeamId,
            action: QASSA_ATHAR_TURN_ACTION,
            participants: context.eligibleParticipants ?? [],
            now: teamActionClock(context),
          },
        ).state,
      ),
    };
  }

  /** Nobody holds the turn between turns and after a round ends. */
  function closeTurn(runtime: QassaAtharRuntime): QassaAtharRuntime {
    if (typeof runtime.teamActionJson !== 'string') return runtime;
    return {
      ...runtime,
      teamActionJson: serializeTeamActionAssignments(
        clearTeamAction(
          parseTeamActionAssignments(runtime.teamActionJson),
          QASSA_ATHAR_TURN_ACTION,
        ),
      ),
    };
  }

  function turnOf(runtime: QassaAtharRuntime) {
    if (typeof runtime.teamActionJson !== 'string') return undefined;
    const turn = assignmentFor(
      parseTeamActionAssignments(runtime.teamActionJson),
      QASSA_ATHAR_TURN_ACTION,
    );
    return turn && turn.teamId === runtime.activeTeamId ? turn : undefined;
  }

  function assertHoldsTurn(
    context: GameplayPluginContext,
    runtime: QassaAtharRuntime,
    payload: GameplayCommandPayload,
  ): void {
    if (typeof runtime.teamActionJson !== 'string') return;
    assertTeamActionAuthorized(
      parseTeamActionAssignments(runtime.teamActionJson),
      {
        ...teamActionStandInWindow(context),
        action: QASSA_ATHAR_TURN_ACTION,
        teamId: runtime.activeTeamId,
        participantId: context.submitterParticipantId,
        ...(typeof payload.assignmentSequence === 'number'
          ? { sequence: payload.assignmentSequence }
          : {}),
      },
    );
  }

  /** The round is over: record it, pay the finder, and stop the clock. */
  function endRound(
    runtime: QassaAtharRuntime,
    rows: QassaAtharRow[],
    winnerTeamId: string | null,
    now: Date,
    winnerParticipantId?: string,
  ): QassaAtharRuntime {
    const dataset = datasetOf(runtime);
    const hidden = findQassaAtharAnimal(
      dataset,
      secretsOf(runtime)[runtime.roundIndex],
    )!;
    const points = winnerTeamId
      ? qassaAtharPointsForGuess(runtime.guessNumber)
      : 0;
    const totals = totalsOf(runtime);
    if (winnerTeamId) {
      totals[winnerTeamId] = (totals[winnerTeamId] ?? 0) + points;
    }
    const result: QassaAtharRoundResult = {
      roundIndex: runtime.roundIndex,
      outcome: winnerTeamId ? 'won' : 'exhausted',
      animalId: hidden.id,
      nameAr: hidden.nameAr,
      winnerTeamId,
      points,
      guessesUsed: runtime.guessNumber,
      starterTeamId: runtime.starterTeamId,
      ...(winnerTeamId && winnerParticipantId
        ? { winnerParticipantId, wonAt: now.toISOString() }
        : {}),
      ...(winnerTeamId
        ? {}
        : {
            answerCells: computeQassaAtharFeedback(
              dataset,
              hidden.id,
              hidden.id,
            ),
          }),
    };
    return {
      ...closeTurn(runtime),
      phase: result.outcome,
      rowsJson: JSON.stringify(rows),
      totalsJson: JSON.stringify(totals),
      roundResultsJson: JSON.stringify([...roundResultsOf(runtime), result]),
      // The finished table holds, then the scheduler moves on by itself.
      deadlineAt: holdFrom(now),
    };
  }

  /**
   * A guess slot was spent without finding the animal: end the round if it was
   * the last, otherwise pass the turn and start the other team's clock.
   */
  function afterMiss(
    context: GameplayPluginContext,
    runtime: QassaAtharRuntime,
    rows: QassaAtharRow[],
    now: Date,
    reason: string,
  ): {
    runtime: QassaAtharRuntime;
    effects: GameplayCommandResult['effects'];
  } {
    if (runtime.guessNumber >= QASSA_ATHAR_MAX_GUESSES) {
      return { runtime: endRound(runtime, rows, null, now), effects: [] };
    }
    const nextTeamId = otherTeam(teamIdsOf(runtime), runtime.activeTeamId);
    return {
      runtime: openTurn(
        {
          ...closeTurn(runtime),
          rowsJson: JSON.stringify(rows),
          guessNumber: runtime.guessNumber + 1,
          activeTeamId: nextTeamId,
          deadlineAt: deadlineFrom(now),
        },
        context,
      ),
      effects: [{ type: 'switch-active-team', teamId: nextTeamId, reason }],
    };
  }

  function assertTurnOpen(runtime: QassaAtharRuntime): void {
    if (runtime.phase === 'completed') {
      fail('QASSA_ATHAR_ALREADY_COMPLETE', 'This challenge has ended');
    }
    if (runtime.phase !== 'awaiting_guess') {
      fail('QASSA_ATHAR_ROUND_OVER', 'This round has already ended');
    }
  }

  function handle(
    context: GameplayPluginContext,
    command: {
      type: string;
      payload: GameplayCommandPayload;
      runtimeState: GameplayModeState;
      roundState: GameplayModeState;
    },
  ): GameplayCommandResult {
    const runtime = runtimeOf(command.runtimeState);
    const now = context.now ?? new Date();
    const base = { roundState: command.roundState };

    if (command.type === QASSA_ATHAR_COMMANDS.guess) {
      assertTurnOpen(runtime);
      if (
        context.activeTeamId &&
        context.activeTeamId !== runtime.activeTeamId
      ) {
        fail(
          'QASSA_ATHAR_NOT_ACTIVE_TEAM',
          'Only the team whose turn it is may guess',
        );
      }
      assertHoldsTurn(context, runtime, command.payload);
      // Fair-Start: a turn whose surfaces are still catching up is not
      // playable, and its clock has not started.
      if (context.awaitingPresentationActivation) {
        fail(
          'QASSA_ATHAR_PRESENTATION_NOT_ACTIVE',
          'The round is not playable until presentation activation',
        );
      }
      // The first table is still behind the count on every screen.
      assertChallengeItemVisible(runtime.visibleFrom, now);
      const dataset = datasetOf(runtime);
      const animalId = command.payload.animalId;
      const animal =
        typeof animalId === 'string'
          ? findQassaAtharAnimal(dataset, animalId)
          : undefined;
      if (!animal) {
        return fail(
          'QASSA_ATHAR_UNKNOWN_ANIMAL',
          'That animal is not in the list',
        );
      }
      const rows = rowsOf(runtime);
      // Either team's earlier guess counts: the row is already on the table.
      if (
        rows.some((row) => row.kind === 'guess' && row.animalId === animal.id)
      ) {
        fail(
          'QASSA_ATHAR_DUPLICATE_GUESS',
          'That animal was already guessed this round',
        );
      }
      const hiddenId = secretsOf(runtime)[runtime.roundIndex];
      const correct = animal.id === hiddenId;
      const nextRows: QassaAtharRow[] = [
        ...rows,
        {
          kind: 'guess',
          guessNumber: runtime.guessNumber,
          teamId: runtime.activeTeamId,
          animalId: animal.id,
          nameAr: animal.nameAr,
          cells: computeQassaAtharFeedback(dataset, animal.id, hiddenId),
          correct,
        },
      ];
      const eventPayload = {
        teamId: runtime.activeTeamId,
        animalId: animal.id,
        roundIndex: runtime.roundIndex,
        guessNumber: runtime.guessNumber,
      } as unknown as GameplayModeState;
      if (correct) {
        return {
          ...base,
          runtimeState: validateRuntime(
            asState(
              endRound(
                runtime,
                nextRows,
                runtime.activeTeamId,
                now,
                context.submitterParticipantId,
              ),
            ),
          ),
          effects: [],
          eventType: 'qassa_athar_round_won',
          eventPayload,
        };
      }
      const next = afterMiss(
        context,
        runtime,
        nextRows,
        now,
        'qassa-athar-guess-missed',
      );
      return {
        ...base,
        runtimeState: validateRuntime(asState(next.runtime)),
        effects: next.effects,
        eventType:
          next.runtime.phase === 'exhausted'
            ? 'qassa_athar_round_exhausted'
            : 'qassa_athar_guess_missed',
        eventPayload,
      };
    }

    if (command.type === QASSA_ATHAR_COMMANDS.expireTurn) {
      assertTurnOpen(runtime);
      // The reducer proves the persisted deadline passed, so the expiry
      // command issued by hand cannot skip a team's turn early.
      if (
        typeof runtime.deadlineAt !== 'string' ||
        now.getTime() < Date.parse(runtime.deadlineAt)
      ) {
        fail(
          'QASSA_ATHAR_DEADLINE_NOT_ELAPSED',
          'The turn clock has not run out',
        );
      }
      const next = afterMiss(
        context,
        runtime,
        [
          ...rowsOf(runtime),
          {
            kind: 'timeout',
            guessNumber: runtime.guessNumber,
            teamId: runtime.activeTeamId,
          },
        ],
        now,
        'qassa-athar-turn-timeout',
      );
      return {
        ...base,
        runtimeState: validateRuntime(asState(next.runtime)),
        effects: next.effects,
        eventType:
          next.runtime.phase === 'exhausted'
            ? 'qassa_athar_round_exhausted'
            : 'qassa_athar_turn_expired',
        eventPayload: {
          teamId: runtime.activeTeamId,
          roundIndex: runtime.roundIndex,
          guessNumber: runtime.guessNumber,
        } as unknown as GameplayModeState,
      };
    }

    if (command.type === QASSA_ATHAR_COMMANDS.advance) {
      if (runtime.phase === 'completed') {
        fail('QASSA_ATHAR_ALREADY_COMPLETE', 'This challenge has ended');
      }
      if (runtime.phase === 'awaiting_guess') {
        fail('QASSA_ATHAR_ROUND_NOT_OVER', 'The round is still being played');
      }
      const teamIds = teamIdsOf(runtime);
      const totals = totalsOf(runtime);
      // Whoever moved the room on, the navigator's turn was used: the next
      // round goes to the next player of that team (unless its captain is here).
      const lastNavigator = nextLastHolderId(
        qassaAtharNavigator({
          runtimeState: command.runtimeState,
          participants: context.eligibleParticipants ?? [],
        }),
        runtime.navigatorLastId,
      );
      const moved: QassaAtharRuntime = lastNavigator
        ? { ...runtime, navigatorLastId: lastNavigator }
        : runtime;
      if (runtime.roundIndex + 1 >= QASSA_ATHAR_ROUND_COUNT) {
        const [first, second] = teamIds;
        const a = totals[first] ?? 0;
        const b = totals[second] ?? 0;
        const result: QassaAtharResult = {
          // Equal points is a tie, and a tie has no winner.
          winnerTeamId: a === b ? null : a > b ? first : second,
          tie: a === b,
          totals: { [first]: a, [second]: b },
          rounds: roundResultsOf(runtime),
        };
        return {
          ...base,
          runtimeState: validateRuntime(
            asState({
              ...moved,
              phase: 'completed',
              deadlineAt: null,
              resultJson: JSON.stringify(result),
            }),
          ),
          effects: [],
          eventType: 'qassa_athar_completed',
          eventPayload: {
            winnerTeamId: result.winnerTeamId,
          } as unknown as GameplayModeState,
        };
      }
      const starterTeamId = qassaAtharNextStarter(
        teamIds,
        totals,
        runtime.starterTeamId,
      );
      return {
        ...base,
        runtimeState: validateRuntime(
          asState(
            openTurn(
              {
                ...moved,
                phase: 'awaiting_guess',
                roundIndex: runtime.roundIndex + 1,
                guessNumber: 1,
                activeTeamId: starterTeamId,
                starterTeamId,
                rowsJson: '[]',
                // Left empty: the new round's clock is anchored when its
                // presentation activates, not at this commit.
                deadlineAt: null,
                visibleFrom: null,
              },
              context,
            ),
          ),
        ),
        effects:
          context.activeTeamId === starterTeamId
            ? []
            : [
                {
                  type: 'switch-active-team',
                  teamId: starterTeamId,
                  reason: 'qassa-athar-round-start',
                },
              ],
        eventType: 'qassa_athar_round_started',
        eventPayload: {
          roundIndex: runtime.roundIndex + 1,
          teamId: starterTeamId,
        } as unknown as GameplayModeState,
        prepareNextPresentation: true,
      };
    }

    return fail(
      'UNKNOWN_QASSA_ATHAR_COMMAND',
      `Unknown command ${command.type}`,
    );
  }

  /**
   * What everyone may see. Built field by field from what is safe, never by
   * removing what is not: `secretIdsJson` is simply never read here.
   */
  function projectPublic(state: GameplayModeState): GameplayModeState {
    const runtime = runtimeOf(state);
    const dataset = datasetOf(runtime);
    const rows = rowsOf(runtime);
    const results = roundResultsOf(runtime);
    const ended = runtime.phase === 'won' || runtime.phase === 'exhausted';
    const turn = turnOf(runtime);
    return {
      phase: runtime.phase,
      roundIndex: runtime.roundIndex,
      roundCount: QASSA_ATHAR_ROUND_COUNT,
      guessNumber: runtime.guessNumber,
      maxGuesses: QASSA_ATHAR_MAX_GUESSES,
      pointsNow: qassaAtharPointsForGuess(runtime.guessNumber),
      maxPoints: qassaAtharPointsForGuess(1),
      activeTeamId: runtime.activeTeamId,
      deadlineAt: runtime.deadlineAt ?? null,
      // The first table opens behind the count; screens hold it until then.
      ...(typeof runtime.visibleFrom === 'string' && runtime.visibleFrom
        ? { visibleFrom: runtime.visibleFrom }
        : {}),
      teamIdsJson: runtime.teamIdsJson,
      rowsJson: JSON.stringify(rows),
      cluesJson: JSON.stringify(
        summarizeQassaAtharClues(
          dataset,
          rows.filter(
            (row): row is Extract<QassaAtharRow, { kind: 'guess' }> =>
              row.kind === 'guess',
          ),
        ),
      ),
      // The table's shape. Clients draw whatever columns the list declares;
      // vocabularies stay here, since a cell already carries its own label.
      columnsJson: JSON.stringify(
        dataset.columns.map((column) => ({
          key: column.key,
          labelAr: column.labelAr,
          kind: column.kind,
        })),
      ),
      // Names only, with the other names a player may type. No attribute
      // travels with the list, so it cannot be used to work the table
      // backwards.
      animalsJson: JSON.stringify(
        dataset.animals.map((animal) => ({
          id: animal.id,
          nameAr: animal.nameAr,
          ...(animal.aliasesAr?.length ? { aliasesAr: animal.aliasesAr } : {}),
        })),
      ),
      totalsJson: runtime.totalsJson,
      // The animal's name exists in public state only once its round is over.
      ...(ended && results.length
        ? { revealJson: JSON.stringify(results[results.length - 1]) }
        : {}),
      ...(runtime.phase === 'completed' && runtime.resultJson
        ? { resultJson: runtime.resultJson }
        : {}),
      // Whose phone carries the turn, for everyone: the room should know.
      ...(runtime.phase === 'awaiting_guess' && turn
        ? { assignedParticipantId: turn.participantId }
        : {}),
    } as unknown as GameplayModeState;
  }

  return {
    key: QASSA_ATHAR_MODE_KEY,
    version: 1,
    stateSchemaVersion: 1,
    deadline: {
      source: 'runtime-state',
      commandType: QASSA_ATHAR_COMMANDS.expireTurn,
      activePhases: ['awaiting_guess'],
      // A finished round's table moves on by itself when its hold ends.
      commandTypeByPhase: {
        won: QASSA_ATHAR_COMMANDS.advance,
        exhausted: QASSA_ATHAR_COMMANDS.advance,
      },
      // The first turn's clock waits for the shared screen to show the table.
      requiresPresentationActivation: true,
    },
    requiredPresentationSurfaces: ({ runtimeState }) =>
      runtimeState.phase === 'awaiting_guess'
        ? [{ capability: 'shared' }]
        : undefined,
    activatePresentation: (state, now, context) => {
      const runtime = runtimeOf(state);
      // Only a round's first turn waits here. Later turns start their clock
      // in the reducer, on a surface that is by then demonstrably live.
      if (runtime.phase !== 'awaiting_guess' || runtime.deadlineAt) {
        return state;
      }
      // The challenge's first table opens behind the shared one-time count:
      // its first clock starts when the count ends.
      const counted =
        context?.presentationKind !== 'recurring' &&
        runtime.roundIndex === 0 &&
        runtime.guessNumber === 1 &&
        rowsOf(runtime).length === 0;
      const opensAt = counted ? challengeCountVisibleFrom(now) : now;
      return validateRuntime(
        asState({
          ...runtime,
          deadlineAt: deadlineFrom(opensAt),
          visibleFrom: counted ? opensAt.toISOString() : null,
        }),
      );
    },
    createInitialRuntimeState(context) {
      const seed = runtimeOf(context.initialState ?? ({} as GameplayModeState));
      const dataset = datasetOf(seed);
      const teamIds = teamIdsOf(seed);
      // The team that picked the tile opens round 1 — never a coin flip.
      const starterTeamId =
        context.activeTeamId && teamIds.includes(context.activeTeamId)
          ? context.activeTeamId
          : (seed.activeTeamId ?? teamIds[0]);
      const opening: QassaAtharRuntime = {
        phase: 'awaiting_guess',
        roundIndex: 0,
        guessNumber: 1,
        activeTeamId: starterTeamId,
        starterTeamId,
        teamIdsJson: JSON.stringify(teamIds),
        secretIdsJson: seed.secretIdsJson,
        rowsJson: '[]',
        totalsJson: JSON.stringify(
          Object.fromEntries(teamIds.map((teamId) => [teamId, 0])),
        ),
        roundResultsJson: '[]',
        deadlineAt: null,
        datasetVersion: dataset.version,
        ...(typeof seed.datasetJson === 'string'
          ? { datasetJson: seed.datasetJson }
          : {}),
        ...(typeof seed.secretContentItemIdsJson === 'string'
          ? { secretContentItemIdsJson: seed.secretContentItemIdsJson }
          : {}),
        ...(typeof seed.teamActionJson === 'string'
          ? { teamActionJson: seed.teamActionJson }
          : {}),
      };
      return validateRuntime(asState(openTurn(opening, context)));
    },
    createInitialRoundState(context) {
      const runtime = runtimeOf(
        context.runtimeState ?? ({} as GameplayModeState),
      );
      return { phase: runtime.phase } as unknown as GameplayModeState;
    },
    validateRuntimeState: validateRuntime,
    validateRoundState: (state) => state,
    command(type) {
      if (type === QASSA_ATHAR_COMMANDS.guess) {
        return {
          type,
          // A connected player on the active team gets past the session layer;
          // the reducer then admits only the phone holding the turn.
          authorization: 'active-team-player',
          allowedRoundStatuses: ['active'],
          validatePayload: (payload) => payload,
        };
      }
      if (type === QASSA_ATHAR_COMMANDS.advance) {
        return {
          type,
          // The host, the scheduler when the hold ends (as the host), or the
          // navigator from their phone (`qassaAtharNavigator`).
          authorization: 'controller-or-navigator',
          allowedRoundStatuses: ['active'],
          validatePayload: (payload) => payload,
        };
      }
      if (type === QASSA_ATHAR_COMMANDS.expireTurn) {
        return {
          type,
          authorization: 'controller',
          allowedRoundStatuses: ['active'],
          validatePayload: (payload) => payload,
        };
      }
      return undefined;
    },
    handleCommand: handle,
    projectRuntimeState: projectPublic,
    projectRoundState: (state) => state,
    projectRuntimeStateForActor(state, actor: InteractionActorProjection) {
      const runtime = runtimeOf(state);
      const turn = runtime.phase === 'awaiting_guess' ? turnOf(runtime) : null;
      const isActiveTeam =
        actor.teamId !== undefined && actor.teamId === runtime.activeTeamId;
      // Without assignment state the whole active team may guess.
      const isAssignedActor =
        runtime.phase === 'awaiting_guess' &&
        (turn ? turn.participantId === actor.participantId : isActiveTeam);
      return {
        ...projectPublic(state),
        ...(actor.teamId ? { actorTeamId: actor.teamId } : {}),
        isAssignedActor,
        ...(turn && isAssignedActor
          ? { ownAssignmentSequence: turn.sequence }
          : {}),
      } as unknown as GameplayModeState;
    },
  };
}

/** Plays only the list frozen into each runtime at launch. */
export const QASSA_ATHAR_GAMEPLAY_PLUGIN: GameplayModePlugin =
  createQassaAtharPlugin();

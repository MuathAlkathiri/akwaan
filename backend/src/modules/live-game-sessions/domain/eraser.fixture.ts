import { ERASER_ROUND_SECONDS } from '../../world-content/domain/world-content.constants';
import { EligibleParticipant } from './team-action-assignment';
import {
  GameplayCommandPayload,
  GameplayModeState,
} from './gameplay-mode.plugin';
import {
  ERASER_GAMEPLAY_PLUGIN,
  EraserRoundResult,
  EraserWord,
} from './eraser-gameplay.plugin';

/** Test helper: one «رسمسح» challenge driven through its plugin. */
export const TEAM_A = 'team-a';
export const TEAM_B = 'team-b';

/** Real words, so spelling is tested on what a player would type. */
const WORDS: [string, string[]][] = [
  ['طيّارة', ['طائرة']],
  ['فانوس', []],
  ['نافذة الطيارة', ['شباك الطيارة']],
  ['أسد', []],
  ['مكنسة', []],
  ['إبريق', []],
  ['سلّم', ['درج']],
  ['قوس قزح', []],
];
export const eraserWords = (ready: number[] = []): EraserWord[] =>
  WORDS.map(([word, others], index) => ({
    id: `word-${index}`,
    word,
    accepted: [word, ...others],
    difficulty: 'easy',
    ready: ready.includes(index) ? `drawing-${index}` : null,
  }));

export const eraserPlayers = (
  inTeamA: number,
  inTeamB = inTeamA,
): EligibleParticipant[] =>
  [TEAM_A, TEAM_B].flatMap((teamId) =>
    Array.from(
      { length: teamId === TEAM_A ? inTeamA : inTeamB },
      (_, index) => ({
        participantId: `${teamId}-p${index + 1}`,
        teamId,
        connected: true,
      }),
    ),
  );

export const eraserLaunchState = (
  participants: readonly EligibleParticipant[],
  words = eraserWords(),
  teams = [TEAM_A, TEAM_B],
): GameplayModeState => ({
  wordsJson: JSON.stringify(words),
  teamIdsJson: JSON.stringify(teams),
  rosterJson: JSON.stringify(
    Object.fromEntries(
      teams.map((teamId) => [
        teamId,
        participants
          .filter((participant) => participant.teamId === teamId)
          .map((participant) => participant.participantId),
      ]),
    ),
  ),
  captainsJson: '{}',
  roundIndex: 0,
  phase: 'preparing',
});

export class EraserGame {
  readonly plugin = ERASER_GAMEPLAY_PLUGIN;
  now = new Date('2026-12-27T18:00:00.000Z');
  runtime: GameplayModeState;
  round: GameplayModeState;
  readonly events: Record<string, unknown>[] = [];

  constructor(
    public participants = eraserPlayers(3),
    words = eraserWords(),
  ) {
    const context = {
      sessionId: 's',
      runtimeId: 'r',
      initialState: eraserLaunchState(participants, words),
    };
    this.runtime = this.plugin.createInitialRuntimeState(context);
    this.round = this.plugin.createInitialRoundState({
      ...context,
      runtimeState: this.runtime,
    });
  }

  activate(): this {
    this.runtime = this.plugin.activatePresentation!(this.runtime, this.now, {
      sessionId: 's',
      runtimeId: 'r',
    }) as GameplayModeState;
    return this;
  }

  /** Moves the clock to the server's own wake-up time and lets it fire. */
  wake(lateSeconds = 0): this {
    this.now = new Date(
      Date.parse(String(this.runtime.deadlineAt)) + lateSeconds * 1000,
    );
    return this.send(
      this.runtime.phase === 'revealed' ? 'advance-eraser' : 'expire-eraser',
    );
  }

  /** Lets the server wake up by itself until the round has moved this far. */
  until(phase: string): this {
    for (let wakes = 0; this.runtime.phase !== phase; wakes += 1) {
      if (wakes > 20) throw new Error(`never reached ${phase}`);
      this.wake();
    }
    return this;
  }

  /** Activation and the count, so round 1's drawer is choosing. */
  open(): this {
    return this.activate().wake();
  }

  /** The drawer has chosen, so the clock is running. */
  drawing(index = 0): this {
    if (this.runtime.phase === 'preparing') this.open();
    if (this.runtime.form === 'character') return this.wake();
    return this.pick(index);
  }

  /** To this many seconds into the round, the server waking when it should. */
  at(seconds: number): this {
    const time =
      Date.parse(String(this.runtime.endsAt)) -
      (ERASER_ROUND_SECONDS - seconds) * 1000;
    while (
      this.runtime.phase === 'drawing' &&
      Date.parse(String(this.runtime.deadlineAt)) < time
    )
      this.wake();
    this.now = new Date(time);
    return this;
  }

  later(seconds: number): this {
    this.now = new Date(this.now.getTime() + seconds * 1000);
    return this;
  }

  send(
    type: string,
    payload: GameplayCommandPayload = {},
    submitterParticipantId?: string,
  ): this {
    const command = this.plugin.command(type);
    if (!command) throw new Error(`unknown command ${type}`);
    const result = this.plugin.handleCommand(
      {
        sessionId: 's',
        runtimeId: 'r',
        now: this.now,
        eligibleParticipants: this.participants,
        ...(submitterParticipantId ? { submitterParticipantId } : {}),
      },
      {
        type,
        payload: command.validatePayload(payload),
        runtimeState: this.runtime,
        roundState: this.round,
      },
    );
    this.runtime = result.runtimeState;
    this.round = result.roundState;
    this.events.push({ type: result.eventType, ...result.eventPayload });
    return this;
  }

  pick(index = 0, by = String(this.runtime.drawerId)): this {
    return this.send(
      'pick-eraser-word',
      { roundIndex: Number(this.runtime.roundIndex), index },
      by,
    );
  }

  /** A teammate of the drawer who has not seen the word. */
  guesser(): string {
    const teamId = this.view().drawTeamId;
    return this.participants.find(
      (player) =>
        player.teamId === teamId &&
        player.connected &&
        player.participantId !== this.runtime.drawerId,
    )!.participantId;
  }

  guess(text: string, by = this.guesser()): this {
    return this.send(
      'guess-eraser-word',
      { roundIndex: Number(this.runtime.roundIndex), text },
      by,
    );
  }

  word(): EraserWord {
    return (JSON.parse(String(this.runtime.wordsJson)) as EraserWord[]).find(
      (word) => word.id === this.runtime.wordId,
    )!;
  }

  connect(connected: boolean, ...ids: string[]): this {
    this.participants = this.participants.map((player) =>
      ids.includes(player.participantId) ? { ...player, connected } : player,
    );
    this.runtime =
      this.plugin.onRosterChanged!(this.runtime, {
        participants: this.participants,
        now: this.now,
      }) ?? this.runtime;
    return this;
  }

  drop(...ids: string[]): this {
    return this.connect(false, ...ids);
  }

  back(...ids: string[]): this {
    return this.connect(true, ...ids);
  }

  results(): EraserRoundResult[] {
    return JSON.parse(
      String(this.runtime.resultsJson ?? '[]'),
    ) as EraserRoundResult[];
  }

  /** No participant is the room's screen. */
  view(participantId?: string): GameplayModeState {
    const player = this.participants.find(
      (candidate) => candidate.participantId === participantId,
    );
    return this.plugin.projectRuntimeStateForActor!(this.runtime, {
      controller: !player,
      ...(player ? { teamId: player.teamId, participantId } : {}),
    } as never);
  }
}

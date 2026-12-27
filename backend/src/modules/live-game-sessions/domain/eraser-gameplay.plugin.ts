import { guessKey } from '../../world-content/domain/eraser-content.policy';
import {
  ERASER_CHARACTER_READY_SECONDS,
  ERASER_CHOICE_SECONDS,
  ERASER_GATHER_CHECK_SECONDS,
  ERASER_GATHER_SECONDS,
  ERASER_GUESS_CHARACTERS,
  ERASER_GUESS_GAP_MS,
  ERASER_INTERRUPTED_SECONDS,
  ERASER_LETTER_SECONDS,
  ERASER_RESTART_SECONDS,
  ERASER_REVEAL_HOLD_SECONDS,
  ERASER_ROUND_COUNT,
  ERASER_ROUND_SECONDS,
  ERASER_SHORT_WORD_LETTERS,
  ERASER_SLUG,
  ERASER_TAKEOVER_SECONDS,
  ERASER_THREE_POINT_SECONDS,
  ERASER_TWO_POINT_SECONDS,
  ERASER_WORD_COUNT,
  ERASER_WORDS_PER_ROUND,
  EraserDifficulty,
} from '../../world-content/domain/world-content.constants';
import { challengeCountVisibleFrom } from './challenge-count';
import { idsFrom } from './gameplay-content-ids';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import { EligibleParticipant } from './team-action-assignment';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';
import { pickTraveller } from './travel-call-roles';

/**
 * «رسمسح» — the «كشكول» Signature.
 *
 * Four rounds, the teams taking turns to draw. One player draws a word for
 * their own team to guess; one rival, who also knows it, erases parts of the
 * drawing as it grows. A right guess pays the drawer's team, sooner for more; a
 * clock that runs out pays the erasing team.
 *
 * This holds the rounds, the roles, the word, the guesses, the points and the
 * clock. The drawing itself is far too frequent for a saved command and lives in
 * an `EraserRoom`; nothing here waits for it.
 *
 * «A drawing with fewer than 20 inked cells when the clock ends counts as not
 * guessed» needs nothing of its own: a clock that ends always counts so.
 *
 * Every time is its own top-level state key. A challenge put aside on the board
 * moves those forward when it is picked up again, and everything else about time
 * — points, letters, the rival's rest — is counted from `endsAt`.
 *
 * Before the reveal only the drawer and the eraser receive the word: not a
 * teammate, not the TV, not an event.
 */

export const ERASER_MODE_KEY = ERASER_SLUG;
export const ERASER_REVEAL_PHASE = 'revealed';

const PHASES = [
  'preparing',
  'gathering',
  'choosing',
  'drawing',
  'revealed',
  'completed',
] as const;
export type EraserPhase = (typeof PHASES)[number];
/** With one player here nobody could guess, so a character draws for them. */
export type EraserForm = 'player' | 'character';
export type EraserRole = 'drawer' | 'eraser' | 'guesser' | 'watcher';

export interface EraserWord {
  id: string;
  word: string;
  /** Every spelling that counts, the word itself among them. */
  accepted: string[];
  difficulty: EraserDifficulty;
  /** The character's own drawing of it, when there is one. */
  ready: string | null;
}

export interface EraserRoundResult {
  roundIndex: number;
  form: EraserForm;
  drawTeamId: string;
  eraseTeamId: string;
  drawerId: string | null;
  eraserId: string | null;
  contentItemId: string | null;
  word: string | null;
  guessedBy: string | null;
  /** Milliseconds of drawing before the right guess. */
  elapsedMs: number | null;
  points: Record<string, number>;
  /** Why a round paid nobody: the server was away, or nothing could be drawn. */
  noPoints?: 'interrupted' | 'no-drawing';
  resolvedAt: string;
}

export interface EraserChallengeResult {
  winnerTeamId: string | null;
  tie: boolean;
  totals: Record<string, number>;
}

interface Guess {
  by: string;
  text: string;
  at: string;
}

/** Shown on the TV; older ones have been read. */
const GUESSES_KEPT = 40;
const ROUND_MS = ERASER_ROUND_SECONDS * 1000;

const after = (now: Date, seconds: number): string =>
  new Date(now.getTime() + seconds * 1000).toISOString();

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_ERASER_STATE', message);
}

function refuse(code: string, message: string): never {
  throw new LiveSessionDomainError(code, message);
}

function parse<T>(value: unknown, label: string): T {
  if (typeof value !== 'string') return fail(`${label} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail(`${label} is invalid`);
  }
}

const wordsOf = (state: GameplayModeState) =>
  parse<EraserWord[]>(state.wordsJson, 'words');
const teamsOf = (state: GameplayModeState) =>
  parse<string[]>(state.teamIdsJson, 'teams');
const rosterOf = (state: GameplayModeState) =>
  parse<Record<string, string[]>>(state.rosterJson ?? '{}', 'roster');
const captainsOf = (state: GameplayModeState) =>
  parse<Record<string, string | undefined>>(
    state.captainsJson ?? '{}',
    'captains',
  );
const resultsOf = (state: GameplayModeState) =>
  parse<EraserRoundResult[]>(state.resultsJson ?? '[]', 'results');
const guessesOf = (state: GameplayModeState) =>
  parse<Guess[]>(state.guessesJson ?? '[]', 'guesses');
/** The words this round's drawer chooses from. */
const offerOf = (state: GameplayModeState) =>
  parse<string[]>(state.offerJson ?? '[]', 'offer');
/** Every word offered so far; none is offered again in this play. */
const spentOf = (state: GameplayModeState) =>
  parse<string[]>(state.spentJson ?? '[]', 'spent words');
/** Who in the drawing team has seen this round's words. */
const seenOf = (state: GameplayModeState) =>
  parse<string[]>(state.seenJson ?? '[]', 'who has seen the words');

const text = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : null;
const wordOf = (state: GameplayModeState): EraserWord | undefined =>
  wordsOf(state).find((word) => word.id === state.wordId);

/** The two teams of a round: who draws, who erases. */
function sidesOf(state: GameplayModeState): [string, string] {
  const [first, second] = teamsOf(state);
  return Number(state.roundIndex) % 2 === 0 ? [first, second] : [second, first];
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const words = wordsOf(state);
  if (
    !Array.isArray(words) ||
    // A replay holds only the words that were drawn, one a round.
    words.length < ERASER_ROUND_COUNT ||
    words.length > ERASER_WORD_COUNT ||
    new Set(words.map((word) => word?.id)).size !== words.length ||
    words.some(
      (word) =>
        !text(word.id) ||
        !text(word.word?.trim()) ||
        !word.accepted?.length ||
        !word.accepted.every((form) => guessKey(form)),
    )
  ) {
    return fail(
      `رسمسح needs ${ERASER_ROUND_COUNT} to ${ERASER_WORD_COUNT} complete words`,
    );
  }
  const teams = teamsOf(state);
  if (!Array.isArray(teams) || new Set(teams).size !== 2) {
    return fail('رسمسح needs exactly two teams');
  }
  const roundIndex = Number(state.roundIndex);
  if (
    !PHASES.includes(state.phase as EraserPhase) ||
    !Number.isInteger(state.roundIndex) ||
    roundIndex < 0 ||
    roundIndex >= ERASER_ROUND_COUNT ||
    resultsOf(state).length > ERASER_ROUND_COUNT ||
    (state.phase === 'drawing' && (!wordOf(state) || !text(state.endsAt)))
  ) {
    return fail('رسمسح progress is incomplete');
  }
  return state;
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !PHASES.includes(state.phase as EraserPhase) ||
    !Number.isInteger(state.roundIndex)
  ) {
    return fail('رسمسح round progress is incomplete');
  }
  return state;
}

const roundStateOf = (runtime: GameplayModeState): GameplayModeState => ({
  phase: runtime.phase,
  roundIndex: runtime.roundIndex,
});

/** The committed step, with nothing in its event that a screen may not read. */
function step(
  state: GameplayModeState,
  eventType: string,
  eventPayload: GameplayModeState,
): GameplayCommandResult {
  const next = validateRuntime(state);
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType,
    eventPayload,
    effects: [],
  };
}

/** Milliseconds of drawing so far. A pause moves `endsAt`, so it costs none. */
export const eraserElapsedMs = (
  runtime: GameplayModeState,
  now: Date,
): number =>
  Math.max(0, ROUND_MS - (Date.parse(String(runtime.endsAt)) - now.getTime()));

/** What the live drawing needs to know of a round. Server only. */
export interface EraserTurn {
  roundIndex: number;
  attempt: number;
  phase: EraserPhase;
  drawerId: string | null;
  eraserId: string | null;
  /** Who holds «صدّ!»: the drawer, or the one player the character draws for. */
  guardId: string | null;
  endsAt: string | null;
  /** The character's drawing, when it is the one drawing. */
  ready: string | null;
  suspended?: boolean;
}

export const eraserTurn = (runtime: GameplayModeState): EraserTurn => ({
  roundIndex: Number(runtime.roundIndex),
  attempt: Number(runtime.attempt ?? 0),
  phase: runtime.phase as EraserPhase,
  drawerId: text(runtime.drawerId),
  eraserId: text(runtime.eraserId),
  guardId: text(runtime.guardId),
  endsAt: text(runtime.endsAt),
  ready: runtime.form === 'character' ? (wordOf(runtime)?.ready ?? null) : null,
});

/** Letters without their marks, one for each place the player sees. */
const lettersOf = (word: string): string[] =>
  [...word.normalize('NFC').replace(/[\u064B-\u0652\u0670\u0640]/g, '')].filter(
    (letter) => !/\p{Cf}/u.test(letter),
  );
const letterCount = (word: string): number =>
  lettersOf(word).filter((letter) => letter !== ' ').length;

/** The word with only its shown letters, and nothing at all before the first. */
function lettersShown(word: string, shown: number): (string | null)[] {
  if (shown <= 0) return [];
  const letters = lettersOf(word);
  const places = [...letters.keys()].filter((index) => letters[index] !== ' ');
  // «ال» says nothing, so the first letter is the one after it.
  const first =
    places.length > 4 && letters[0] === 'ا' && letters[1] === 'ل' ? 2 : 0;
  const rest = places.filter((_, index) => index > first);
  const open = new Set([
    places[first],
    ...(shown > 1 ? [rest[Math.floor(rest.length / 2)]] : []),
  ]);
  return letters.map((letter, index) =>
    letter === ' ' || open.has(index) ? letter : null,
  );
}

/** Derived from the results, so the screen and the winner cannot disagree. */
export function eraserTotals(state: GameplayModeState): Record<string, number> {
  const totals = Object.fromEntries(teamsOf(state).map((id) => [id, 0]));
  for (const result of resultsOf(state))
    for (const [teamId, points] of Object.entries(result.points))
      if (teamId in totals) totals[teamId] += points;
  return totals;
}

/** Higher total wins. Level is a real tie: there is no fifth round. */
export function eraserChallengeResult(
  state: GameplayModeState,
): EraserChallengeResult {
  const totals = eraserTotals(state);
  const [teamA, teamB] = teamsOf(state);
  const tie = totals[teamA] === totals[teamB];
  return {
    winnerTeamId: tie ? null : totals[teamA] > totals[teamB] ? teamA : teamB,
    tie,
    totals,
  };
}

/** Who moves the room past a result: the teams in turn, captain first. */
export function eraserNavigator(input: {
  runtimeState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  captains?: Readonly<Record<string, string | undefined>>;
}): TeamNavigator | undefined {
  const runtime = input.runtimeState;
  let teamId: string;
  try {
    [teamId] = sidesOf(runtime);
  } catch {
    return undefined;
  }
  return captainOrRotatingPlayer({
    teamId,
    participants: input.participants,
    captainId: input.captains?.[teamId],
    lastHolderId: text(runtime.navigatorLastId) ?? undefined,
  });
}

/** Launch order first, then anyone who has joined since; nobody who has left. */
function currentRoster(
  runtime: GameplayModeState,
  participants: readonly EligibleParticipant[],
): Record<string, string[]> {
  const known = rosterOf(runtime);
  return Object.fromEntries(
    teamsOf(runtime).map((teamId) => {
      const members = participants
        .filter((participant) => participant.teamId === teamId)
        .map((participant) => participant.participantId);
      return [
        teamId,
        [
          ...new Set([
            ...(known[teamId] ?? []).filter((id) => members.includes(id)),
            ...members,
          ]),
        ],
      ];
    }),
  );
}

const connectedIds = (
  participants: readonly EligibleParticipant[],
): ReadonlySet<string> =>
  new Set(
    participants
      .filter((participant) => participant.connected)
      .map((participant) => participant.participantId),
  );

/** Next in turn for a job, by who has done it least in the rounds before. */
function nextFor(
  runtime: GameplayModeState,
  job: 'drawerId' | 'eraserId',
  roster: readonly string[],
  connected: ReadonlySet<string>,
  passed: readonly string[] = [],
): string | null {
  const roundIndex = Number(runtime.roundIndex);
  const teamKey = job === 'drawerId' ? 'drawTeamId' : 'eraseTeamId';
  const teamId = sidesOf(runtime)[job === 'drawerId' ? 0 : 1];
  return pickTraveller({
    // The eraser starts one along, so a first round spreads the jobs.
    roundIndex: Math.floor(roundIndex / 2) + (job === 'eraserId' ? 1 : 0),
    roster: roster.filter((id) => !passed.includes(id)),
    connected,
    travelled: resultsOf(runtime)
      .filter((result) => result[teamKey] === teamId)
      .map((result) => result[job]),
  });
}

/** A new drawer, only when somebody would still be here to guess for them. */
function replacementDrawer(
  runtime: GameplayModeState,
  participants: readonly EligibleParticipant[],
): string | null {
  const roster = currentRoster(runtime, participants)[sidesOf(runtime)[0]];
  const connected = connectedIds(participants);
  const free = roster.filter(
    (id) => connected.has(id) && !seenOf(runtime).includes(id),
  );
  return free.length < 2 ? null : nextFor(runtime, 'drawerId', free, connected);
}

function replacementEraser(
  runtime: GameplayModeState,
  participants: readonly EligibleParticipant[],
): string | null {
  return nextFor(
    runtime,
    'eraserId',
    currentRoster(runtime, participants)[sidesOf(runtime)[1]],
    connectedIds(participants),
    [String(runtime.eraserId)],
  );
}

/** The earliest thing the round is waiting for. Never the clock players see. */
function withNextWake(runtime: GameplayModeState): GameplayModeState {
  const times: string[] = [];
  const add = (time: unknown) => {
    if (typeof time === 'string') times.push(time);
  };
  if (runtime.phase === 'choosing') add(runtime.choosingUntil);
  if (runtime.phase === 'drawing') {
    add(runtime.endsAt);
    const next = Number(runtime.lettersShown ?? 0);
    if (next < lettersToShow(runtime))
      add(letterAt(runtime, next).toISOString());
  }
  add(runtime.drawerTakeoverAt);
  add(runtime.eraserTakeoverAt);
  return {
    ...runtime,
    deadlineAt: times.reduce((first, time) =>
      Date.parse(time) < Date.parse(first) ? time : first,
    ),
  };
}

const lettersToShow = (runtime: GameplayModeState): number =>
  letterCount(wordOf(runtime)?.word ?? '') > ERASER_SHORT_WORD_LETTERS
    ? ERASER_LETTER_SECONDS.length
    : 1;
const letterAt = (runtime: GameplayModeState, index: number): Date =>
  new Date(
    Date.parse(String(runtime.endsAt)) -
      ROUND_MS +
      ERASER_LETTER_SECONDS[index] * 1000,
  );

/**
 * A player came or went, or the host named a captain.
 *
 * Nobody is replaced at once. Showing the word to a second player cannot be
 * undone, and most drops are a phone changing networks.
 */
function handleRoster(
  state: GameplayModeState,
  input: {
    participants: readonly EligibleParticipant[];
    now: Date;
    captain?: { teamId: string; captainId: string | undefined };
  },
): GameplayModeState | null {
  const runtime = validateRuntime(state);
  const { participants, now, captain } = input;
  let next = runtime;
  if (captain && runtime.phase !== 'completed') {
    const captains = captainsOf(runtime);
    if (
      teamsOf(runtime).includes(captain.teamId) &&
      captains[captain.teamId] !== captain.captainId
    ) {
      captains[captain.teamId] = captain.captainId;
      next = { ...next, captainsJson: JSON.stringify(captains) };
    }
  }
  if (runtime.phase === 'choosing' || runtime.phase === 'drawing') {
    const connected = connectedIds(participants);
    const timed = (
      key: 'drawerTakeoverAt' | 'eraserTakeoverAt',
      wanted: boolean,
    ) => {
      if (wanted === Boolean(next[key])) return;
      next = withNextWake({
        ...next,
        [key]: wanted ? after(now, ERASER_TAKEOVER_SECONDS) : null,
      });
    };
    const drawerId = text(runtime.drawerId);
    if (drawerId) {
      const gone = !connected.has(drawerId);
      const early =
        runtime.phase === 'choosing' ||
        eraserElapsedMs(runtime, now) <= ERASER_RESTART_SECONDS * 1000;
      timed(
        'drawerTakeoverAt',
        gone &&
          // One already counting goes on past the 20 seconds.
          (Boolean(next.drawerTakeoverAt) ||
            (early &&
              !runtime.restarted &&
              replacementDrawer(runtime, participants) !== null)),
      );
    }
    const eraserId = text(runtime.eraserId);
    if (!eraserId) {
      const found = replacementEraser(runtime, participants);
      if (found) next = { ...next, eraserId: found };
    } else {
      timed(
        'eraserTakeoverAt',
        !connected.has(eraserId) &&
          replacementEraser(runtime, participants) !== null,
      );
    }
  }
  return next === runtime ? null : validateRuntime(next);
}

/** Replaces whoever has been gone for their 8 seconds. */
function takeOver(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  const participants = context.eligibleParticipants ?? [];
  const connected = connectedIds(participants);
  const due = (key: 'drawerTakeoverAt' | 'eraserTakeoverAt') =>
    typeof runtime[key] === 'string' &&
    Date.parse(String(runtime[key])) <= now.getTime();
  let next = runtime;
  if (due('eraserTakeoverAt')) {
    next = { ...next, eraserTakeoverAt: null };
    if (!connected.has(String(runtime.eraserId))) {
      const eraserId = replacementEraser(runtime, participants);
      if (eraserId) next = { ...next, eraserId };
    }
  }
  if (due('drawerTakeoverAt')) {
    next = { ...next, drawerTakeoverAt: null };
    const drawerId = connected.has(String(runtime.drawerId))
      ? null
      : replacementDrawer(runtime, participants);
    if (drawerId)
      return startChoosing(next, { drawerId, restarted: true }, now);
  }
  return step(withNextWake(next), 'eraser-roles-checked', {
    roundIndex: Number(runtime.roundIndex),
  });
}

/** The words not offered yet. A lone team's drawings are kept for its rounds. */
function poolOf(runtime: GameplayModeState, lonely: boolean): EraserWord[] {
  const spent = spentOf(runtime);
  const left = wordsOf(runtime).filter((word) => !spent.includes(word.id));
  return lonely
    ? [
        ...left.filter((word) => !word.ready),
        ...left.filter((word) => word.ready),
      ]
    : left;
}

/**
 * Opens a round, or waits for it.
 *
 * Two of the drawing team here: one draws, the rest guess. A team that has a
 * second player who is not here gets 15 seconds for them to be back; after that,
 * or for a team of one, the character draws.
 */
function openRound(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  roundIndex: number,
  now: Date,
): GameplayCommandResult {
  const participants = context.eligibleParticipants ?? [];
  const connected = connectedIds(participants);
  const roster = currentRoster(runtime, participants);
  const fresh: GameplayModeState = {
    ...runtime,
    roundIndex,
    attempt: 0,
    restarted: false,
    rosterJson: JSON.stringify(roster),
    offerJson: '[]',
    seenJson: '[]',
    guessesJson: '[]',
    wordId: null,
    drawerId: null,
    eraserId: null,
    guardId: null,
    lettersShown: 0,
    visibleFrom: null,
    gatherUntil: null,
    choosingUntil: null,
    endsAt: null,
    drawerTakeoverAt: null,
    eraserTakeoverAt: null,
  };
  const [drawTeam] = sidesOf(fresh);
  const players = roster[drawTeam];
  const here = players.filter((id) => connected.has(id));
  const lonely = Object.values(roster).some((members) => members.length < 2);
  const opened: GameplayModeState = {
    ...fresh,
    eraserId: nextFor(fresh, 'eraserId', roster[sidesOf(fresh)[1]], connected),
  };

  if (here.length >= 2) {
    const pool = poolOf(fresh, lonely);
    const roundsAfter = ERASER_ROUND_COUNT - 1 - roundIndex;
    const offer = pool
      .slice(0, Math.min(ERASER_WORDS_PER_ROUND, pool.length - roundsAfter))
      .map((word) => word.id);
    return startChoosing(
      {
        ...opened,
        form: 'player',
        offerJson: JSON.stringify(offer),
        spentJson: JSON.stringify([...spentOf(fresh), ...offer]),
      },
      {
        drawerId: String(nextFor(fresh, 'drawerId', players, connected)),
        restarted: false,
      },
      now,
    );
  }

  const gatherUntil =
    runtime.phase === 'gathering' && typeof runtime.gatherUntil === 'string'
      ? runtime.gatherUntil
      : after(now, ERASER_GATHER_SECONDS);
  if (players.length >= 2 && now.getTime() < Date.parse(gatherUntil)) {
    const nextLook = after(now, ERASER_GATHER_CHECK_SECONDS);
    return step(
      {
        ...fresh,
        phase: 'gathering',
        gatherUntil,
        deadlineAt:
          Date.parse(nextLook) < Date.parse(gatherUntil)
            ? nextLook
            : gatherUntil,
      },
      'eraser-gathering',
      { roundIndex },
    );
  }

  const word = poolOf(fresh, false).find((candidate) => candidate.ready);
  const character: GameplayModeState = {
    ...opened,
    form: 'character',
    guardId: here[0] ?? players[0] ?? null,
    wordId: word?.id ?? null,
    spentJson: JSON.stringify([...spentOf(fresh), ...(word ? [word.id] : [])]),
  };
  if (!word) return resolve(character, now, { noPoints: 'no-drawing' });
  return step(
    withNextWake({
      ...character,
      phase: 'choosing',
      choosingUntil: after(now, ERASER_CHARACTER_READY_SECONDS),
    }),
    'eraser-round-opened',
    { roundIndex, form: 'character' },
  );
}

/** Two words for this drawer, new to the round or put in for one who left. */
function startChoosing(
  runtime: GameplayModeState,
  { drawerId, restarted }: { drawerId: string; restarted: boolean },
  now: Date,
): GameplayCommandResult {
  return step(
    withNextWake({
      ...runtime,
      phase: 'choosing',
      attempt: Number(runtime.attempt ?? 0) + (restarted ? 1 : 0),
      restarted,
      drawerId,
      guardId: drawerId,
      seenJson: JSON.stringify([...seenOf(runtime), drawerId]),
      guessesJson: '[]',
      wordId: null,
      lettersShown: 0,
      endsAt: null,
      drawerTakeoverAt: null,
      choosingUntil: after(now, ERASER_CHOICE_SECONDS),
    }),
    restarted ? 'eraser-round-restarted' : 'eraser-round-opened',
    { roundIndex: Number(runtime.roundIndex), form: 'player' },
  );
}

/** The word is settled and the 80 seconds run. */
function startDrawing(
  runtime: GameplayModeState,
  wordId: string,
  now: Date,
): GameplayCommandResult {
  return step(
    withNextWake({
      ...runtime,
      phase: 'drawing',
      wordId,
      choosingUntil: null,
      endsAt: after(now, ERASER_ROUND_SECONDS),
    }),
    'eraser-drawing-started',
    { roundIndex: Number(runtime.roundIndex) },
  );
}

/** Pays the round and shows the word. */
function resolve(
  runtime: GameplayModeState,
  now: Date,
  how: {
    guessedBy?: string;
    noPoints?: EraserRoundResult['noPoints'];
  } = {},
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  const [drawTeamId, eraseTeamId] = sidesOf(runtime);
  const word = wordOf(runtime);
  const elapsedMs = how.guessedBy ? eraserElapsedMs(runtime, now) : null;
  const drawn =
    elapsedMs === null
      ? 0
      : elapsedMs <= ERASER_THREE_POINT_SECONDS * 1000
        ? 3
        : elapsedMs <= ERASER_TWO_POINT_SECONDS * 1000
          ? 2
          : 1;
  const result: EraserRoundResult = {
    roundIndex,
    form: runtime.form as EraserForm,
    drawTeamId,
    eraseTeamId,
    drawerId: text(runtime.drawerId),
    eraserId: text(runtime.eraserId),
    contentItemId: word?.id ?? null,
    word: word?.word ?? null,
    guessedBy: how.guessedBy ?? null,
    elapsedMs,
    points: {
      [drawTeamId]: drawn,
      [eraseTeamId]: how.guessedBy || how.noPoints ? 0 : 1,
    },
    ...(how.noPoints ? { noPoints: how.noPoints } : {}),
    resolvedAt: now.toISOString(),
  };
  return step(
    {
      ...runtime,
      phase: ERASER_REVEAL_PHASE,
      choosingUntil: null,
      endsAt: null,
      drawerTakeoverAt: null,
      eraserTakeoverAt: null,
      deadlineAt: after(now, ERASER_REVEAL_HOLD_SECONDS),
      resultsJson: JSON.stringify([...resultsOf(runtime), result]),
    },
    'eraser-round-resolved',
    { roundIndex },
  );
}

function handlePick(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  if (
    payload.roundIndex !== Number(runtime.roundIndex) ||
    runtime.phase !== 'choosing'
  ) {
    return refuse('ERASER_STALE_ROUND', 'The choice is over');
  }
  if (
    !text(runtime.drawerId) ||
    context.submitterParticipantId !== runtime.drawerId
  ) {
    return refuse('ERASER_NOT_DRAWER', 'Only the drawer chooses the word');
  }
  const wordId = offerOf(runtime)[Number(payload.index)];
  if (!wordId) return refuse('INVALID_ERASER_COMMAND', 'No such word');
  return startDrawing(runtime, wordId, now);
}

/** What a player of the drawing team may do about the word. */
function mayGuess(runtime: GameplayModeState, participantId: string): boolean {
  return (
    (rosterOf(runtime)[sidesOf(runtime)[0]] ?? []).includes(participantId) &&
    !seenOf(runtime).includes(participantId)
  );
}

function handleGuess(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  const by = String(context.submitterParticipantId);
  // Somebody who joined during the round is on the team too.
  const current: GameplayModeState = {
    ...runtime,
    rosterJson: JSON.stringify(
      currentRoster(runtime, context.eligibleParticipants ?? []),
    ),
  };
  if (!mayGuess(current, by)) {
    return refuse(
      'ERASER_NOT_GUESSER',
      'Only the drawer’s teammates who have not seen the word may guess',
    );
  }
  if (
    payload.roundIndex !== roundIndex ||
    runtime.phase !== 'drawing' ||
    // The clock decides, even when the server's own wake-up is a moment late.
    now.getTime() >= Date.parse(String(runtime.endsAt))
  ) {
    return refuse('ERASER_STALE_ROUND', 'That guess was for another round');
  }
  const guesses = guessesOf(runtime);
  const mine = guesses.filter((guess) => guess.by === by).pop();
  if (
    mine &&
    now.getTime() - Date.parse(mine.at) < ERASER_GUESS_GAP_MS &&
    now.getTime() >= Date.parse(mine.at)
  ) {
    return refuse('ERASER_TOO_FAST', 'One guess at a time');
  }
  const said = String(payload.text);
  const key = guessKey(said);
  if (wordOf(runtime)!.accepted.some((form) => guessKey(form) === key)) {
    return resolve(runtime, now, { guessedBy: by });
  }
  const repeated = guesses.some((guess) => guessKey(guess.text) === key);
  return step(
    {
      ...runtime,
      guessesJson: JSON.stringify(
        repeated
          ? guesses
          : [...guesses, { by, text: said, at: now.toISOString() }].slice(
              -GUESSES_KEPT,
            ),
      ),
    },
    'eraser-guess-made',
    { roundIndex },
  );
}

/** The server's wake-up: who is here, the choice, a takeover, a letter, the end. */
function handleExpiry(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (!['gathering', 'choosing', 'drawing'].includes(String(runtime.phase))) {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'Nothing is running');
  }
  if (now.getTime() < Date.parse(String(runtime.deadlineAt))) {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'Its time has not come yet');
  }
  const roundIndex = Number(runtime.roundIndex);
  if (runtime.phase === 'gathering') {
    return openRound(context, runtime, roundIndex, now);
  }
  if (runtime.phase === 'choosing') {
    if (now.getTime() < Date.parse(String(runtime.choosingUntil))) {
      return takeOver(context, runtime, now);
    }
    return startDrawing(
      runtime,
      text(runtime.wordId) ?? offerOf(runtime)[0],
      now,
    );
  }
  const late = now.getTime() - Date.parse(String(runtime.endsAt));
  if (late >= 0) {
    // Nobody could draw or guess while the server was away, so nobody is paid.
    return resolve(
      runtime,
      now,
      late > ERASER_INTERRUPTED_SECONDS * 1000
        ? { noPoints: 'interrupted' }
        : {},
    );
  }
  const shown = Math.min(
    lettersToShow(runtime),
    ERASER_LETTER_SECONDS.filter(
      (seconds) => eraserElapsedMs(runtime, now) >= seconds * 1000,
    ).length,
  );
  if (shown > Number(runtime.lettersShown ?? 0)) {
    return step(
      withNextWake({ ...runtime, lettersShown: shown }),
      'eraser-letter-shown',
      { roundIndex, lettersShown: shown },
    );
  }
  return takeOver(context, runtime, now);
}

function handleAdvance(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (runtime.phase !== ERASER_REVEAL_PHASE) {
    return refuse(
      'MODE_COMMAND_UNAVAILABLE',
      'Show this round’s result before moving on',
    );
  }
  const roundIndex = Number(runtime.roundIndex);
  if (roundIndex === ERASER_ROUND_COUNT - 1) {
    return {
      ...step(
        {
          ...runtime,
          phase: 'completed',
          deadlineAt: null,
          resultJson: JSON.stringify(eraserChallengeResult(runtime)),
        },
        'eraser-challenge-completed',
        { roundCount: ERASER_ROUND_COUNT },
      ),
      effects: [{ type: 'emit-runtime-event', eventType: 'eraser-completed' }],
    };
  }
  const lastNavigator = nextLastHolderId(
    eraserNavigator({
      runtimeState: runtime,
      participants: context.eligibleParticipants ?? [],
      captains: captainsOf(runtime),
    }),
    text(runtime.navigatorLastId) ?? undefined,
  );
  return openRound(
    context,
    {
      ...runtime,
      ...(lastNavigator ? { navigatorLastId: lastNavigator } : {}),
    },
    roundIndex + 1,
    now,
  );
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
  const runtime = validateRuntime(command.runtimeState);
  validateRound(command.roundState);
  const now = context.now ?? fail('Server command time is missing');
  switch (command.type) {
    case 'pick-eraser-word':
      return handlePick(context, runtime, command.payload, now);
    case 'guess-eraser-word':
      return handleGuess(context, runtime, command.payload, now);
    case 'expire-eraser':
      return handleExpiry(context, runtime, now);
    case 'advance-eraser':
      return handleAdvance(context, runtime, now);
    default:
      return refuse(
        'MODE_COMMAND_UNAVAILABLE',
        'رسمسح does not answer to this command',
      );
  }
}

function pickPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) => !['roundIndex', 'index'].includes(key),
    ) ||
    !Number.isInteger(payload.roundIndex) ||
    ![0, 1].includes(payload.index as number)
  ) {
    return refuse('INVALID_ERASER_COMMAND', 'Send the round and 0 or 1');
  }
  return payload;
}

function guessPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  const said =
    typeof payload.text === 'string'
      ? payload.text
          .replace(/\p{Cf}/gu, '')
          .trim()
          .replace(/\s+/gu, ' ')
      : '';
  if (
    Object.keys(payload).some((key) => !['roundIndex', 'text'].includes(key)) ||
    !Number.isInteger(payload.roundIndex) ||
    !guessKey(said) ||
    [...said].length > ERASER_GUESS_CHARACTERS
  ) {
    return refuse(
      'INVALID_ERASER_GUESS',
      `Send the round and 1 to ${ERASER_GUESS_CHARACTERS} characters`,
    );
  }
  return { roundIndex: payload.roundIndex, text: said };
}

function noPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (Object.keys(payload).length) {
    return refuse(
      'INVALID_ERASER_COMMAND',
      'This command does not accept a payload',
    );
  }
  return {};
}

/**
 * What one screen may know right now.
 *
 * Built field by field rather than by removing secrets from the state, so a
 * field added later is hidden until somebody decides it is not.
 */
function publicState(
  state: GameplayModeState,
  actor?: InteractionActorProjection,
): GameplayModeState {
  const valid = validateRuntime(state);
  const teams = teamsOf(valid);
  const [drawTeamId, eraseTeamId] = sidesOf(valid);
  const word = wordOf(valid);
  const live = valid.phase === 'choosing' || valid.phase === 'drawing';
  const drawing = valid.phase === 'drawing';
  const revealed =
    valid.phase === ERASER_REVEAL_PHASE || valid.phase === 'completed';
  const results = resultsOf(valid);
  // The room's screen is nobody's phone, even when its host also plays.
  const me =
    actor?.teamId && !actor.controller && teams.includes(actor.teamId)
      ? (actor.participantId ?? null)
      : null;
  const role: EraserRole | null =
    me === null
      ? null
      : me === valid.drawerId
        ? 'drawer'
        : me === valid.eraserId
          ? 'eraser'
          : actor?.teamId === drawTeamId && !seenOf(valid).includes(me)
            ? 'guesser'
            : 'watcher';
  return {
    phase: valid.phase,
    form: valid.form ?? 'player',
    roundIndex: valid.roundIndex,
    roundCount: ERASER_ROUND_COUNT,
    /** Which drawing the screens should be showing. */
    attempt: Number(valid.attempt ?? 0),
    restarted: Boolean(valid.restarted),
    teamIdsJson: JSON.stringify(teams),
    drawTeamId,
    eraseTeamId,
    drawerId: valid.drawerId ?? null,
    eraserId: valid.eraserId ?? null,
    visibleFrom: valid.visibleFrom ?? null,
    choosingUntil: valid.choosingUntil ?? null,
    endsAt: valid.endsAt ?? null,
    roundSeconds: ERASER_ROUND_SECONDS,
    lettersJson: JSON.stringify(
      drawing && word
        ? lettersShown(word.word, Number(valid.lettersShown ?? 0))
        : [],
    ),
    guessesJson: JSON.stringify(
      live || revealed
        ? guessesOf(valid).map(({ by, text: said }) => ({ by, text: said }))
        : [],
    ),
    totalsJson: JSON.stringify(eraserTotals(valid)),
    resultsJson: JSON.stringify(results),
    ...(revealed && results.length
      ? { revealJson: JSON.stringify(results[results.length - 1]) }
      : {}),
    ...(valid.phase === 'completed' && valid.resultJson
      ? { resultJson: valid.resultJson }
      : {}),
    ...(actor
      ? {
          actorTeamId: me === null ? null : (actor.teamId ?? null),
          role,
          holdsGuard: me !== null && me === valid.guardId,
          ...(role === 'drawer' && valid.phase === 'choosing'
            ? {
                offerJson: JSON.stringify(
                  offerOf(valid).map(
                    (id) => wordsOf(valid).find((one) => one.id === id)!.word,
                  ),
                ),
              }
            : {}),
          ...(drawing && word && (role === 'drawer' || role === 'eraser')
            ? { word: word.word }
            : {}),
          // For the tray, which leaves out the shapes that are the answer.
          ...(drawing && word && role === 'drawer'
            ? { acceptedJson: JSON.stringify(word.accepted) }
            : {}),
        }
      : {}),
  };
}

export const ERASER_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: ERASER_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: idsFrom('wordsJson'),
  /** An item's id only, and only once its word is settled. */
  currentContentItemId: (runtimeState) =>
    ['drawing', ERASER_REVEAL_PHASE].includes(String(runtimeState.phase))
      ? (text(runtimeState.wordId) ?? undefined)
      : undefined,
  deadline: {
    source: 'runtime-state',
    commandType: 'expire-eraser',
    activePhases: ['gathering', 'choosing', 'drawing'],
    commandTypeByPhase: { [ERASER_REVEAL_PHASE]: 'advance-eraser' },
    requiresPresentationActivation: true,
  },
  /** The drawing is on the room's screen; an idle phone must not hold it. */
  requiredPresentationSurfaces: () => [{ capability: 'shared' }],
  /**
   * Opens the one-time count and nothing else. The round opens from the count's
   * end, because that wake-up is told who is connected and this one is not.
   */
  activatePresentation: (state, now) => {
    const valid = validateRuntime(state);
    if (valid.phase !== 'preparing') return valid;
    const visibleFrom = challengeCountVisibleFrom(now).toISOString();
    return {
      ...valid,
      phase: 'gathering',
      visibleFrom,
      deadlineAt: visibleFrom,
    };
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState: (context) =>
    validateRound(roundStateOf(validateRuntime(context.runtimeState ?? {}))),
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  command(type) {
    switch (type) {
      case 'pick-eraser-word':
      case 'guess-eraser-word':
        return {
          type,
          // The reducer proves which player this is before anything moves.
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload:
            type === 'pick-eraser-word' ? pickPayload : guessPayload,
        };
      case 'advance-eraser':
        return {
          type,
          authorization: 'controller-or-navigator',
          allowedRoundStatuses: ['active'],
          validatePayload: noPayload,
        };
      case 'expire-eraser':
        return {
          type,
          // The scheduler runs as the session's controller. The reducer still
          // proves the time has come, so a host cannot hurry a round.
          authorization: 'controller',
          allowedRoundStatuses: ['active'],
          validatePayload: noPayload,
        };
      default:
        return undefined;
    }
  },
  handleCommand: handle,
  onRosterChanged: handleRoster,
  /** The words that were drawn. The one passed over was not played. */
  presentedContentItemIds({ runtimeState }) {
    const played = resultsOf(runtimeState).map(
      (result) => result.contentItemId,
    );
    if (runtimeState.phase === 'drawing')
      played.push(text(runtimeState.wordId));
    return [...new Set(played.filter((id): id is string => id !== null))];
  },
  projectRuntimeState: (state) => publicState(state),
  projectRuntimeStateForActor: (state, actor) => publicState(state, actor),
  projectRoundState: validateRound,
};

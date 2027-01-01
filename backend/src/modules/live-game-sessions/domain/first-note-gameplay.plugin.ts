import { idsFrom } from './gameplay-content-ids';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  FIRST_NOTE_ANSWER_SECONDS,
  FIRST_NOTE_ITEM_COUNT,
  FIRST_NOTE_MAX_BID_SECONDS,
  FIRST_NOTE_MIN_BID_SECONDS,
  FIRST_NOTE_OPENING_MIN_BID_SECONDS,
  FIRST_NOTE_REVEAL_HOLD_SECONDS,
  FIRST_NOTE_SLUG,
} from '../../world-content/domain/world-content.constants';
import {
  ContentItemMedia,
  LocalizedText,
} from '../../world-content/domain/world-content.types';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';
import {
  assertTeamActionAuthorized,
  assignNextTeamActionOrHold,
  assignmentFor,
  clearTeamAction,
  parseTeamActionAssignments,
  projectTeamActionHolder,
  serializeTeamActionAssignments,
  teamActionClock,
  teamActionStandInWindow,
  EligibleParticipant,
} from './team-action-assignment';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';

export const FIRST_NOTE_MODE_KEY = FIRST_NOTE_SLUG;
export {
  FIRST_NOTE_ANSWER_SECONDS,
  FIRST_NOTE_ITEM_COUNT,
  FIRST_NOTE_REVEAL_HOLD_SECONDS,
};
/** Moves the room past a song's held reveal: the navigator, the host, or the hold ending. */
export const FIRST_NOTE_ADVANCE_COMMAND = 'advance-first-note';
/**
 * «شغّلوا المقطع»: the team that is answering plays its clip on the shared
 * screen. As many times as it likes (owner, 2026-12-18). It moves no phase and
 * no score; the first press starts the answer clock, which runs from the end of
 * the clip, and a replay never restarts it.
 */
export const FIRST_NOTE_PLAY_CLIP_COMMAND = 'play-first-note-clip';
/** The answering or stealing team's minute ran out. The scheduler's alone. */
export const FIRST_NOTE_EXPIRE_ANSWER_COMMAND = 'expire-first-note-answer';
/** The runtime phase that holds a resolved song's reveal on screen. */
export const FIRST_NOTE_REVEAL_PHASE = 'resolved';
export type FirstNotePhase =
  'preparing' | 'auction' | 'answering' | 'steal' | 'resolved' | 'completed';

export interface FirstNoteRuntimeSong {
  contentItemId: string;
  title: string;
  acceptedAnswers: string[];
  contextualClue: LocalizedText;
  clueLabel?: LocalizedText | null;
  audio: ContentItemMedia;
}

export interface FirstNoteBid {
  teamId: string;
  seconds: number;
  at: string;
}

export interface FirstNoteSongResult {
  answers: Record<string, string | null>;
  songIndex: number;
  contentItemId: string;
  title: string;
  finalBidSeconds: number;
  auctionTeamId: string;
  winnerTeamId: string | null;
  stolen: boolean;
  points: Record<string, number>;
  resolvedAt: string;
  /**
   * Who gave the right answer, and on how many seconds of the song (the
   * team's own last bid on a steal). Absent with no winner and on a result
   * from before batch 7.
   */
  winnerParticipantId?: string;
  winnerSeconds?: number;
}

const fail = (code: string, message: string): never => {
  throw new LiveSessionDomainError(code, message);
};
const parse = <T>(value: unknown, label: string): T => {
  if (typeof value !== 'string')
    return fail('INVALID_FIRST_NOTE_STATE', `${label} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail('INVALID_FIRST_NOTE_STATE', `${label} is invalid`);
  }
};
const songsOf = (s: GameplayModeState) =>
  parse<FirstNoteRuntimeSong[]>(s.songsJson, 'songs');
const teamsOf = (s: GameplayModeState) =>
  parse<string[]>(s.teamIdsJson, 'teams');
const bidsOf = (s: GameplayModeState) =>
  parse<FirstNoteBid[]>(s.bidHistoryJson ?? '[]', 'bids');
const resultsOf = (s: GameplayModeState) =>
  parse<FirstNoteSongResult[]>(s.resultsJson ?? '[]', 'results');
const songOf = (s: GameplayModeState) => songsOf(s)[Number(s.currentSongIndex)];

/**
 * What a bid is worth: one point for every second given up.
 *
 * The old three bands meant three real bids — 3, 7 and 15 — because dropping
 * from 7 to 4 cost three seconds and earned nothing, so nobody did it.
 * Fourteen legal bids, three of them meaningful. A point a second makes every
 * step count, and the auction balances itself: the price of a second is flat
 * while the chance of recognising the song falls away sharply as the clip
 * shortens, so the best bid sits somewhere in the middle rather than at the
 * floor.
 */
export const firstNoteReward = (seconds: number) =>
  FIRST_NOTE_MAX_BID_SECONDS + 1 - seconds;

/**
 * The seconds a team is owed when it steals: the last bid it made itself.
 *
 * Both halves of the steal — how long it hears and what it earns — come from
 * the stealing team's own bid, so each side is judged by the duration it
 * asked for. Undercutting a team that bid five seconds and then failing hands
 * them their five seconds and the points that bid was worth: exactly what
 * they would have won, so denying them gains nothing. And deliberately losing
 * an auction returns no more than that bid was worth while giving up first
 * answer, so it is never the better play either.
 *
 * A team that never bid has asked for nothing, and falls back to the ceiling.
 */
export function firstNoteStealSeconds(
  state: GameplayModeState,
  stealingTeamId: string,
): number {
  const own = bidsOf(state).filter((bid) => bid.teamId === stealingTeamId);
  return own.length
    ? Number(own[own.length - 1].seconds)
    : FIRST_NOTE_MAX_BID_SECONDS;
}

export function validateFirstNoteSong(
  song: FirstNoteRuntimeSong,
): FirstNoteRuntimeSong {
  if (
    !song.contentItemId ||
    !song.title?.trim() ||
    !song.acceptedAnswers?.length ||
    song.acceptedAnswers.some((a) => !normalizeAnswer(a)) ||
    !song.contextualClue?.ar?.trim() ||
    song.audio?.type !== 'audio' ||
    song.audio.assets?.length !== 1 ||
    !song.audio.assets[0]?.url?.trim()
  )
    fail(
      'FIRST_NOTE_CONTENT_INVALID',
      'First Note needs a clue, title, accepted answers, and one audio asset',
    );
  return song;
}

function validate(state: GameplayModeState): GameplayModeState {
  const songs = songsOf(state);
  const teams = teamsOf(state);
  const phases: FirstNotePhase[] = [
    'preparing',
    'auction',
    'answering',
    'steal',
    'resolved',
    'completed',
  ];
  if (
    songs.length !== FIRST_NOTE_ITEM_COUNT ||
    new Set(songs.map((s) => s.contentItemId)).size !== FIRST_NOTE_ITEM_COUNT ||
    teams.length !== 2 ||
    new Set(teams).size !== 2 ||
    !phases.includes(String(state.phase) as FirstNotePhase) ||
    !Number.isInteger(state.currentSongIndex) ||
    Number(state.currentSongIndex) < 0 ||
    Number(state.currentSongIndex) >= FIRST_NOTE_ITEM_COUNT
  )
    fail('INVALID_FIRST_NOTE_STATE', 'First Note runtime shape is invalid');
  songs.forEach(validateFirstNoteSong);
  bidsOf(state);
  resultsOf(state);
  return state;
}

/*
 * The answer and the steal each run a one-minute clock (owner decision
 * 2026-12-26). It starts when the clip the answering team played ends, so a
 * team that has not pressed play yet has no clock at all, and a replay does not
 * give it more. A minute that runs out is a wrong answer: the owner's opens the
 * steal, the stealer's ends the song with no point.
 *
 * `deadlineAt` is the one instant. Entering `answering` or `steal` clears it,
 * the first clip press sets it, and `resolved` reuses it for the reveal hold. A
 * runtime started before the clock existed simply holds none until its next
 * press.
 */

/** How long the clip runs for the team that holds the answer. */
const clipSecondsOf = (state: GameplayModeState): number =>
  state.phase === 'steal'
    ? firstNoteStealSeconds(state, String(state.answerOwnerTeamId))
    : Number(state.finalBidSeconds);

const answerDeadlineElapsed = (state: GameplayModeState, now: Date) =>
  typeof state.deadlineAt === 'string' &&
  Date.parse(state.deadlineAt) <= now.getTime();

const actorTeam = (context: GameplayPluginContext, teams: string[]) => {
  const participant = context.eligibleParticipants?.find(
    (p) => p.participantId === context.submitterParticipantId,
  );
  if (!participant?.teamId || !teams.includes(participant.teamId))
    return fail(
      'FIRST_NOTE_FORBIDDEN',
      'Only an eligible competing player may act',
    );
  return participant.teamId;
};
const noPayload = (p: GameplayCommandPayload) =>
  Object.keys(p).length
    ? fail('INVALID_FIRST_NOTE_COMMAND', 'This command accepts no payload')
    : {};
const bidPayload = (p: GameplayCommandPayload) => {
  if (Object.keys(p).length !== 1 || !Number.isInteger(p.seconds))
    return fail(
      'FIRST_NOTE_BID_INVALID',
      'Bid must be an integer number of seconds',
    );
  return { seconds: Number(p.seconds) };
};
const answerPayload = (p: GameplayCommandPayload) => {
  if (
    Object.keys(p).length !== 1 ||
    typeof p.answer !== 'string' ||
    !p.answer.trim()
  )
    return fail('FIRST_NOTE_ANSWER_INVALID', 'Submit one non-empty song title');
  return { answer: p.answer.trim() };
};
/**
 * One authoritative phone per team moment in «من أول نغمة».
 *
 * The auction is not a race — the teams alternate, and the mechanic already
 * knows whose turn it is. What it did not know was *who on that team*, so any
 * of four phones could fire a bid and the room argued about which one counted.
 * The captain decides the bid and gives the answer; the rotation supplies a
 * stand-in only when there is no captain or the captain is away.
 */
export const FIRST_NOTE_TURN_ACTION = 'first-note.turn';

/**
 * The team that owes an action right now, or nothing between songs.
 *
 * Bidding and answering are the same kind of moment — one team, one decision —
 * so they share one action rather than two that would have to be kept in step.
 */
function firstNoteActingTeamId(state: GameplayModeState): string | undefined {
  const phase = String(state.phase);
  if (phase === 'auction')
    return typeof state.biddingTeamId === 'string'
      ? state.biddingTeamId
      : undefined;
  if (phase === 'answering' || phase === 'steal')
    return typeof state.answerOwnerTeamId === 'string'
      ? state.answerOwnerTeamId
      : undefined;
  return undefined;
}

/**
 * Refuses a phone that is not holding its team's turn.
 *
 * A runtime started before turns were assigned carries no `teamActionJson` and
 * keeps the old team-wide rule, so a Match already in progress is not broken by
 * this landing.
 */
function assertHoldsFirstNoteTurn(
  context: GameplayPluginContext,
  state: GameplayModeState,
): void {
  if (typeof state.teamActionJson !== 'string') return;
  const assignments = parseTeamActionAssignments(state.teamActionJson);
  // Not opened yet — a phase this mechanic entered outside the reducer, such as
  // Fair-Start activation. Refusing here would freeze the challenge on its very
  // first command; the sync opens the action on the way out instead.
  if (!assignmentFor(assignments, FIRST_NOTE_TURN_ACTION)) return;
  assertTeamActionAuthorized(assignments, {
    ...teamActionStandInWindow(context),
    action: FIRST_NOTE_TURN_ACTION,
    teamId: firstNoteActingTeamId(state),
    participantId: context.submitterParticipantId,
  });
}

/** Moves the turn with the mechanic, and closes it when nobody owes one. */
function syncFirstNoteTurn(
  before: GameplayModeState,
  after: GameplayModeState,
  context: GameplayPluginContext,
): GameplayModeState {
  if (typeof after.teamActionJson !== 'string') return after;
  const assignments = parseTeamActionAssignments(after.teamActionJson);
  const teamId = firstNoteActingTeamId(after);
  if (!teamId) {
    return {
      ...after,
      teamActionJson: serializeTeamActionAssignments(
        clearTeamAction(assignments, FIRST_NOTE_TURN_ACTION),
      ),
    };
  }
  // Unchanged turn, already held by that team: leave the holder alone rather
  // than re-opening the action under them mid-decision.
  if (
    teamId === firstNoteActingTeamId(before) &&
    assignmentFor(assignments, FIRST_NOTE_TURN_ACTION)?.teamId === teamId
  ) {
    return after;
  }
  return {
    ...after,
    teamActionJson: serializeTeamActionAssignments(
      assignNextTeamActionOrHold(assignments, {
        teamId,
        action: FIRST_NOTE_TURN_ACTION,
        participants: context.eligibleParticipants ?? [],
        now: teamActionClock(context),
      }).state,
    ),
  };
}

const commandResult = (
  runtimeState: GameplayModeState,
  eventType: string,
  prepareNextPresentation = false,
): GameplayCommandResult => ({
  runtimeState: validate(runtimeState),
  roundState: {
    phase: runtimeState.phase,
    songIndex: runtimeState.currentSongIndex,
  },
  eventType,
  eventPayload: {},
  effects: [],
  prepareNextPresentation,
});

function totals(state: GameplayModeState) {
  const teams = teamsOf(state);
  const points = Object.fromEntries(teams.map((t) => [t, 0]));
  for (const result of resultsOf(state))
    for (const team of teams) points[team] += result.points[team] ?? 0;
  const [a, b] = teams;
  const tie = points[a] === points[b];
  return {
    winnerTeamId: tie ? null : points[a] > points[b] ? a : b,
    tie,
    points,
  };
}

function resolve(
  state: GameplayModeState,
  now: Date,
  winnerTeamId: string | null,
  stolen: boolean,
  reward: number,
  winner?: { participantId?: string; seconds: number },
) {
  const teams = teamsOf(state);
  const song = songOf(state);
  const points = Object.fromEntries(
    teams.map((t) => [t, t === winnerTeamId ? reward : 0]),
  );
  const result: FirstNoteSongResult = {
    answers: Object.fromEntries(
      teams.map((team) => [
        team,
        parse<Record<string, string>>(
          state.revealAnswersJson ?? '{}',
          'answers',
        )[team] ?? null,
      ]),
    ),
    songIndex: Number(state.currentSongIndex),
    contentItemId: song.contentItemId,
    title: song.title,
    finalBidSeconds: Number(state.currentBidSeconds),
    auctionTeamId: String(state.answerOwnerTeamId),
    winnerTeamId,
    stolen,
    points,
    resolvedAt: now.toISOString(),
    ...(winnerTeamId && winner?.participantId
      ? {
          winnerParticipantId: winner.participantId,
          winnerSeconds: winner.seconds,
        }
      : {}),
  };
  return commandResult(
    {
      ...state,
      phase: 'resolved',
      resultsJson: JSON.stringify([...resultsOf(state), result]),
      // The reveal holds, then the scheduler moves the room on by itself. This
      // replaces whatever was left of the answer clock.
      deadlineAt: new Date(
        now.getTime() + FIRST_NOTE_REVEAL_HOLD_SECONDS * 1000,
      ).toISOString(),
    },
    'first-note-song-resolved',
  );
}

/** What a wrong answer and a minute that ran out both lead to. */
function missed(state: GameplayModeState, now: Date): GameplayCommandResult {
  if (state.phase === 'steal') return resolve(state, now, null, true, 0);
  return commandResult(
    {
      ...state,
      phase: 'steal',
      answerOwnerTeamId: teamsOf(state).find(
        (team) => team !== state.answerOwnerTeamId,
      )!,
      // The steal's minute starts after its own clip.
      deadlineAt: null,
    },
    'first-note-steal-opened',
  );
}

/** The participant holding the acting team's turn, if one is assigned. */
function turnHolderOf(state: GameplayModeState): string | undefined {
  const teamId = firstNoteActingTeamId(state);
  if (!teamId || typeof state.teamActionJson !== 'string') return undefined;
  try {
    const assignment = assignmentFor(
      parseTeamActionAssignments(state.teamActionJson),
      FIRST_NOTE_TURN_ACTION,
    );
    return assignment?.teamId === teamId ? assignment.participantId : undefined;
  } catch {
    return undefined;
  }
}

/** The answer the owning team gave before the steal opened, if any. */
function wrongAnswerOf(
  state: GameplayModeState,
  stealingTeamId: string,
): { teamId: string; answer: string } | null {
  const other = teamsOf(state).find((team) => team !== stealingTeamId);
  if (!other) return null;
  const answer = parse<Record<string, string>>(
    state.revealAnswersJson ?? '{}',
    'answers',
  )[other];
  return typeof answer === 'string' ? { teamId: other, answer } : null;
}

const safeAudio = (media: ContentItemMedia) => ({
  type: media.type,
  assets: media.assets.map((a) => ({
    url: a.url,
    ...(a.altText ? { altText: a.altText } : {}),
  })),
});
function publicState(
  state: GameplayModeState,
  actor?: InteractionActorProjection,
): GameplayModeState {
  const valid = validate(state);
  const phase = String(valid.phase);
  const song = songOf(valid);
  const teams = teamsOf(valid);
  const resolved = phase === 'resolved' || phase === 'completed';
  const latest = resultsOf(valid).at(-1);
  const shared: GameplayModeState = {
    phase: valid.phase,
    currentSongIndex: valid.currentSongIndex,
    songCount: FIRST_NOTE_ITEM_COUNT,
    contextualClueJson: JSON.stringify(song.contextualClue),
    clueLabelJson: JSON.stringify(song.clueLabel ?? null),
    currentBidSeconds: valid.currentBidSeconds ?? null,
    currentBidTeamId: valid.currentBidTeamId ?? null,
    biddingTeamId: valid.biddingTeamId ?? null,
    answerOwnerTeamId: valid.answerOwnerTeamId ?? null,
    finalBidSeconds: valid.finalBidSeconds ?? null,
    // What the clip is during a steal: the stealing team's own last bid, so
    // the room plays the duration that team asked for rather than the one its
    // opponent forced on it. Null outside the steal, where `finalBidSeconds`
    // is the authority.
    stealSeconds:
      phase === 'steal' && valid.answerOwnerTeamId
        ? firstNoteStealSeconds(valid, String(valid.answerOwnerTeamId))
        : null,
    bidHistoryJson: valid.bidHistoryJson ?? '[]',
    // Who holds the team's turn right now, for «القرار عند …» / «… تجاوب» on
    // every screen. Who acts, never what they chose.
    turnParticipantId: turnHolderOf(valid) ?? null,
    // Every «شغّلوا المقطع» press: the shared screen plays the clip once per
    // new number. Cumulative across the challenge, so a number never repeats.
    clipPlaySequence: Number(valid.clipPlaySequence ?? 0),
    // The answer clock: when the minute after the clip ends, once somebody has
    // played it. `answerSeconds` is the whole of it, for the ring.
    answerSeconds: FIRST_NOTE_ANSWER_SECONDS,
    answerDeadlineAt:
      (phase === 'answering' || phase === 'steal') &&
      Number(valid.clipPlaySequence ?? 0) > 0 &&
      typeof valid.deadlineAt === 'string'
        ? valid.deadlineAt
        : null,
    // When the first song's auction opens, behind the 3-2-1 count.
    visibleFrom:
      typeof valid.visibleFrom === 'string' ? valid.visibleFrom : null,
    ...(phase === 'auction' || phase === 'answering' || phase === 'steal'
      ? { audioJson: JSON.stringify(safeAudio(song.audio)) }
      : {}),
    // The steal opens because the owner's answer was wrong; that answer is
    // already judged, so the room is told what it was. Null when the owner's
    // minute ran out with no answer.
    ...(phase === 'steal' && valid.answerOwnerTeamId
      ? {
          wrongAnswerJson: JSON.stringify(
            wrongAnswerOf(valid, String(valid.answerOwnerTeamId)),
          ),
        }
      : {}),
    // While a reveal holds, when the room moves on by itself.
    ...(phase === FIRST_NOTE_REVEAL_PHASE
      ? {
          advanceAt:
            typeof valid.deadlineAt === 'string' ? valid.deadlineAt : null,
        }
      : {}),
    ...(resolved && latest ? { revealJson: JSON.stringify(latest) } : {}),
    ...(phase === 'completed' && valid.resultJson
      ? { resultJson: valid.resultJson }
      : {}),
  };
  // The TV loads the song while the teams bid. A copy of it is watched by a
  // player, who must not have the song before the seconds are bought.
  if (actor?.screen && !actor.controller && phase === 'auction') {
    delete (shared as { audioJson?: string }).audioJson;
  }
  if (!actor?.teamId) return shared;
  const teamId = actor.teamId;
  const phoneSafe = { ...shared };
  delete phoneSafe.audioJson;
  // The turn — a bid, a pass or the answer — is one phone's: the captain if
  // the team chose one, otherwise whoever the rotation landed on. Only told to
  // the team that holds the turn; the other team has nothing to hold.
  const holder =
    firstNoteActingTeamId(valid) === teamId
      ? projectTeamActionHolder(
          valid.teamActionJson,
          FIRST_NOTE_TURN_ACTION,
          actor.participantId,
        )
      : { held: true };
  // «شغّلوا المقطع» belongs to whoever holds the answer.
  const canPlayClip =
    (phase === 'answering' || phase === 'steal') &&
    valid.answerOwnerTeamId === teamId &&
    holder.held;
  return {
    ...phoneSafe,
    // With no TV the clip sounds on the answering team's phones, when one of
    // them plays it. The other team's phones are never given the song.
    ...(actor.phonesOnly &&
    (phase === 'answering' || phase === 'steal') &&
    valid.answerOwnerTeamId === teamId
      ? { audioJson: shared.audioJson }
      : {}),
    actorTeamId: teamId,
    isAssignedActor: holder.held,
    ...('holderParticipantId' in holder && holder.holderParticipantId
      ? { assignedParticipantId: holder.holderParticipantId }
      : {}),
    ...('standInAt' in holder && holder.standInAt
      ? { standInAt: holder.standInAt }
      : {}),
    canBid: phase === 'auction' && valid.biddingTeamId === teamId,
    canPass:
      phase === 'auction' &&
      valid.biddingTeamId === teamId &&
      valid.currentBidTeamId &&
      valid.currentBidTeamId !== teamId,
    canAnswer:
      (phase === 'answering' || phase === 'steal') &&
      valid.answerOwnerTeamId === teamId,
    canPlayClip,
    otherTeamId: teams.find((t) => t !== teamId) ?? null,
  };
}

/**
 * The mechanic itself. Wrapped rather than inlined so that the turn assignment
 * is synced on EVERY path out of it — a transition that forgot to move the turn
 * would leave the next team unable to act at all.
 */
function reduceFirstNote(
  context: GameplayPluginContext,
  command: {
    type: string;
    payload: GameplayCommandPayload;
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
  },
): GameplayCommandResult {
  const state = validate(command.runtimeState);
  const teams = teamsOf(state);
  const now =
    context.now ?? fail('INVALID_FIRST_NOTE_STATE', 'Server time missing');
  const phase = String(state.phase);
  // The first song opens behind the shared 3-2-1 count: nothing is decided
  // before every screen has shown it.
  if (
    command.type === 'submit-first-note-bid' ||
    command.type === 'pass-first-note-bid'
  )
    assertChallengeItemVisible(
      state.visibleFrom as string | null | undefined,
      now,
    );
  if (command.type === 'submit-first-note-bid') {
    const team = actorTeam(context, teams);
    const seconds = Number(command.payload.seconds);
    if (phase !== 'auction' || state.biddingTeamId !== team)
      return fail('FIRST_NOTE_BID_TURN', 'It is not this team’s bidding turn');
    // The team's turn is already established; this settles which phone.
    assertHoldsFirstNoteTurn(context, state);
    const opening = state.currentBidSeconds == null;
    const ceiling = opening
      ? FIRST_NOTE_MAX_BID_SECONDS + 1
      : Number(state.currentBidSeconds);
    const floor = opening
      ? FIRST_NOTE_OPENING_MIN_BID_SECONDS
      : FIRST_NOTE_MIN_BID_SECONDS;
    if (
      !Number.isInteger(seconds) ||
      seconds < floor ||
      seconds > FIRST_NOTE_MAX_BID_SECONDS ||
      seconds >= ceiling
    )
      return fail(
        'FIRST_NOTE_BID_INVALID',
        opening
          ? `An opening bid must be an integer from ${FIRST_NOTE_OPENING_MIN_BID_SECONDS}–${FIRST_NOTE_MAX_BID_SECONDS}`
          : 'Bid must be an integer from 1–15 and strictly lower than the current bid',
      );
    const other = teams.find((t) => t !== team)!;
    return commandResult(
      {
        ...state,
        currentBidSeconds: seconds,
        currentBidTeamId: team,
        biddingTeamId: other,
        bidHistoryJson: JSON.stringify([
          ...bidsOf(state),
          { teamId: team, seconds, at: now.toISOString() },
        ]),
      },
      'first-note-bid-accepted',
    );
  }
  if (command.type === 'pass-first-note-bid') {
    const team = actorTeam(context, teams);
    if (
      phase !== 'auction' ||
      state.biddingTeamId !== team ||
      !state.currentBidTeamId ||
      state.currentBidTeamId === team
    )
      return fail(
        'FIRST_NOTE_PASS_INVALID',
        'A team may pass only on its turn after the opponent holds a valid bid',
      );
    assertHoldsFirstNoteTurn(context, state);
    return commandResult(
      {
        ...state,
        phase: 'answering',
        answerOwnerTeamId: state.currentBidTeamId,
        finalBidSeconds: state.currentBidSeconds,
        // No clock until this team plays its clip.
        deadlineAt: null,
      },
      'first-note-auction-resolved',
    );
  }
  if (command.type === 'submit-first-note-answer') {
    const team = actorTeam(context, teams);
    if (
      (phase !== 'answering' && phase !== 'steal') ||
      state.answerOwnerTeamId !== team
    )
      return fail(
        'FIRST_NOTE_ANSWER_FORBIDDEN',
        'Only the answer owner may submit',
      );
    // The captain bid for this answer, so the captain gives it.
    assertHoldsFirstNoteTurn(context, state);
    const correct = songOf(state).acceptedAnswers.some(
      (a) =>
        normalizeAnswer(a) === normalizeAnswer(String(command.payload.answer)),
    );
    state.revealAnswersJson = JSON.stringify({
      ...parse<Record<string, string>>(
        state.revealAnswersJson ?? '{}',
        'answers',
      ),
      [team]: String(command.payload.answer),
    });
    if (correct) {
      const seconds =
        phase === 'steal'
          ? firstNoteStealSeconds(state, team)
          : Number(state.finalBidSeconds);
      return resolve(
        state,
        now,
        team,
        phase === 'steal',
        firstNoteReward(seconds),
        {
          participantId: context.submitterParticipantId,
          seconds,
        },
      );
    }
    return missed(state, now);
  }
  if (command.type === FIRST_NOTE_EXPIRE_ANSWER_COMMAND) {
    if (
      (phase !== 'answering' && phase !== 'steal') ||
      !answerDeadlineElapsed(state, now)
    )
      return fail(
        'FIRST_NOTE_ANSWER_NOT_EXPIRED',
        'The answer clock has not run out',
      );
    return missed(state, now);
  }
  if (command.type === FIRST_NOTE_PLAY_CLIP_COMMAND) {
    const team = actorTeam(context, teams);
    if (
      (phase !== 'answering' && phase !== 'steal') ||
      state.answerOwnerTeamId !== team
    )
      return fail(
        'FIRST_NOTE_PLAY_FORBIDDEN',
        'Only the team answering may play the clip',
      );
    // The captain (or the rotation's holder) holds the answer, and the clip
    // is part of answering.
    assertHoldsFirstNoteTurn(context, state);
    const sequence = Number(state.clipPlaySequence ?? 0) + 1;
    return {
      runtimeState: validate({
        ...state,
        clipPlaySequence: sequence,
        clipPlayAt: now.toISOString(),
        // The first press starts the minute, counted from the end of the clip.
        // A replay leaves it where it is.
        ...(typeof state.deadlineAt === 'string'
          ? {}
          : {
              deadlineAt: new Date(
                now.getTime() +
                  (clipSecondsOf(state) + FIRST_NOTE_ANSWER_SECONDS) * 1000,
              ).toISOString(),
            }),
      }),
      roundState: command.roundState,
      eventType: 'first-note-clip-played',
      // Which press, and nothing else: no answer, no media.
      eventPayload: { clipPlaySequence: sequence },
      effects: [],
    };
  }
  if (command.type === FIRST_NOTE_ADVANCE_COMMAND) {
    if (phase !== 'resolved')
      return fail('FIRST_NOTE_NOT_RESOLVED', 'Resolve this song first');
    // Whoever moved the room on, the navigator's turn was used: the next
    // reveal goes to the next player of that team (unless its captain is here).
    const lastNavigator = nextLastHolderId(
      firstNoteNavigator({
        runtimeState: state,
        participants: context.eligibleParticipants ?? [],
      }),
      typeof state.navigatorLastId === 'string'
        ? state.navigatorLastId
        : undefined,
    );
    const moved: GameplayModeState = {
      ...state,
      deadlineAt: null,
      visibleFrom: null,
      ...(lastNavigator ? { navigatorLastId: lastNavigator } : {}),
    };
    const next = Number(moved.currentSongIndex) + 1;
    if (next >= FIRST_NOTE_ITEM_COUNT)
      return commandResult(
        {
          ...moved,
          phase: 'completed',
          resultJson: JSON.stringify(totals(moved)),
        },
        'first-note-completed',
      );
    const opener = teams[next % teams.length];
    return commandResult(
      {
        ...moved,
        phase: 'preparing',
        currentSongIndex: next,
        revealAnswersJson: '{}',
        currentBidSeconds: null,
        currentBidTeamId: null,
        biddingTeamId: opener,
        answerOwnerTeamId: null,
        finalBidSeconds: null,
        bidHistoryJson: '[]',
      },
      'first-note-song-prepared',
      true,
    );
  }
  return fail('FIRST_NOTE_COMMAND_UNKNOWN', 'Unsupported First Note command');
}

export const FIRST_NOTE_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: FIRST_NOTE_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: idsFrom('songsJson', 'contentItemId'),
  currentContentItemId: (runtimeState) => {
    try {
      if (typeof runtimeState.songsJson !== 'string') return undefined;
      const items = JSON.parse(runtimeState.songsJson);
      if (runtimeState.currentSongIndex == null) return undefined;
      const index = Number(runtimeState.currentSongIndex);
      if (!Array.isArray(items) || !Number.isInteger(index) || index < 0)
        return undefined;
      const id = items[index]?.contentItemId;
      return typeof id === 'string' && id ? id : undefined;
    } catch {
      return undefined;
    }
  },
  // Three clocks on one instant: the minute after the owner's clip, the minute
  // after the stealer's, and the reveal hold between songs. Fair-start comes
  // from `requiredPresentationSurfaces`, the same multi-surface barrier اقرأ
  // خصمك uses.
  deadline: {
    source: 'runtime-state',
    commandType: FIRST_NOTE_ADVANCE_COMMAND,
    activePhases: [FIRST_NOTE_REVEAL_PHASE],
    commandTypeByPhase: {
      answering: FIRST_NOTE_EXPIRE_ANSWER_COMMAND,
      steal: FIRST_NOTE_EXPIRE_ANSWER_COMMAND,
    },
  },
  requiredPresentationSurfaces: () => [{ capability: 'shared' }],
  createInitialRuntimeState: (c) => validate(c.initialState ?? {}),
  createInitialRoundState: (c) => ({
    phase: c.initialState?.phase ?? 'preparing',
    songIndex: c.initialState?.currentSongIndex ?? 0,
  }),
  validateRuntimeState: validate,
  validateRoundState: (s) => s,
  command: (type) => {
    if (type === 'submit-first-note-bid')
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: bidPayload,
      };
    if (type === 'pass-first-note-bid')
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    if (type === 'submit-first-note-answer')
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: answerPayload,
      };
    if (type === FIRST_NOTE_ADVANCE_COMMAND)
      return {
        type,
        // The host's fallback, the scheduler when the hold ends (as the
        // host), or the navigator from their phone (`firstNoteNavigator`).
        authorization: 'controller-or-navigator',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    if (type === FIRST_NOTE_EXPIRE_ANSWER_COMMAND)
      return {
        type,
        // The scheduler sends it as the host; the reducer checks the instant.
        authorization: 'controller',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    if (type === FIRST_NOTE_PLAY_CLIP_COMMAND)
      return {
        type,
        // The reducer narrows it to the answering team's turn holder.
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    return undefined;
  },
  // The first song opens behind the shared one-time count: its auction is
  // live at once, but no bid lands before `visibleFrom`. A gate, not a timer:
  // the auction itself is untimed.
  activatePresentation: (state, now, context) => {
    if (String(state.phase) !== 'preparing') return state;
    const counted =
      context?.presentationKind !== 'recurring' &&
      Number(state.currentSongIndex ?? 0) === 0;
    return validate({
      ...state,
      phase: 'auction',
      ...(counted
        ? { visibleFrom: challengeCountVisibleFrom(now).toISOString() }
        : {}),
    });
  },
  handleCommand: (context, command) => {
    const result = reduceFirstNote(context, command);
    return {
      ...result,
      runtimeState: syncFirstNoteTurn(
        command.runtimeState,
        result.runtimeState,
        context,
      ),
    };
  },
  projectRuntimeState: (s) => publicState(s),
  projectRuntimeStateForActor: (s, a) => publicState(s, a),
  projectRoundState: (s) => s,
  presentedContentItemIds: ({ runtimeState }) =>
    songsOf(runtimeState)
      .slice(0, Number(runtimeState.currentSongIndex) + 1)
      .map((s) => s.contentItemId),
};

/**
 * Who moves the room past a held song reveal from their phone.
 *
 * The team that picked the challenge navigates (the first team when the
 * launch named none): its captain while connected, otherwise its players take
 * turns, one reveal each (`captainOrRotatingPlayer`). Only while a reveal is
 * held — at any other moment there is nothing to press.
 */
export function firstNoteNavigator(input: {
  runtimeState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  /** The session's lobby captains, for a rotation built without one. */
  captains?: Readonly<Record<string, string | undefined>>;
}): TeamNavigator | undefined {
  const runtime = input.runtimeState;
  let teams: string[];
  try {
    teams = teamsOf(runtime);
  } catch {
    return undefined;
  }
  const teamId =
    typeof runtime.pickingTeamId === 'string' &&
    teams.includes(runtime.pickingTeamId)
      ? runtime.pickingTeamId
      : teams[0];
  let captainId: string | undefined;
  try {
    captainId = parseTeamActionAssignments(
      runtime.teamActionJson,
    ).rotations.find((rotation) => rotation.teamId === teamId)?.captainId;
  } catch {
    captainId = undefined;
  }
  return captainOrRotatingPlayer({
    teamId,
    participants: input.participants,
    captainId: captainId ?? input.captains?.[teamId],
    lastHolderId:
      typeof runtime.navigatorLastId === 'string'
        ? runtime.navigatorLastId
        : undefined,
  });
}

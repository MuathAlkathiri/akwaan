import { idsFrom } from './gameplay-content-ids';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import { challengeCountVisibleFrom } from './challenge-count';
import { LiveSessionDomainError } from './live-session.errors';
import { EligibleParticipant } from './team-action-assignment';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';
import { toSafeQuestionMedia } from './safe-question-media';
import { pickRoles, TravelCallRoles } from './travel-call-roles';
import {
  characterPoints,
  distanceKm,
  isPosition,
  LatLng,
} from '../../world-content/domain/travel-call-content.policy';
import {
  TRAVEL_CALL_MAP_KEYS,
  TravelCallMapKey,
} from '../../world-content/domain/travel-call-maps';
import {
  TRAVEL_CALL_CLUE_COUNT,
  TRAVEL_CALL_CLUE_SECONDS,
  TRAVEL_CALL_REVEAL_HOLD_SECONDS,
  TRAVEL_CALL_ROUND_COUNT,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import { ContentItemMedia } from '../../world-content/domain/world-content.types';

/**
 * «رسالة من المسافر» — the Countries Signature.
 *
 * Three rounds. In each, both teams look for the same hidden place on the same
 * region map, and one player per team moves that team's pin. In the character
 * form the astronaut «رائد» gives three clues, hard to easy, and what pays is
 * locking a near-enough pin early.
 *
 * Two times, on purpose. `endsAt` is the clock players see and never moves
 * inside a round; `deadlineAt` is only the server's next wake-up — the next
 * clue, or the end — and is never projected.
 *
 * Nothing a client receives before the reveal says where or what the place is:
 * not to a player, not to the TV, not in an event. Only the server measures.
 */

export const TRAVEL_CALL_MODE_KEY = TRAVEL_CALL_SLUG;
export const TRAVEL_CALL_REVEAL_PHASE = 'revealed';

const PHASES = [
  'preparing',
  'gathering',
  'briefing',
  'playing',
  'revealed',
  'completed',
] as const;
export type TravelCallPhase = (typeof PHASES)[number];
export type TravelCallForm = 'traveller' | 'character';

export interface TravelCallRuntimePlace {
  id: string;
  mapKey: TravelCallMapKey;
  placeName: string;
  country: string;
  lat: number;
  lng: number;
  media: unknown;
  forbidden: { label: string; forms: string[] }[];
  clues: [string, string, string];
}

export interface TravelCallTeamRound {
  teamId: string;
  travellerId: string | null;
  holderId: string;
  pin: LatLng | null;
  km: number | null;
  basePoints: number;
  penalty: number;
  points: number;
  lockedAtClue: 0 | 1 | 2 | null;
  messages: string[];
  lastBlocked: { text: string; word: string } | null;
}

export interface TravelCallRoundResult {
  roundIndex: number;
  form: TravelCallForm;
  contentItemId: string;
  placeName: string;
  country: string;
  mapKey: TravelCallMapKey;
  lat: number;
  lng: number;
  teams: TravelCallTeamRound[];
  resolvedAt: string;
}

export interface TravelCallChallengeResult {
  winnerTeamId: string | null;
  tie: boolean;
  totals: Record<string, number>;
}

const CLUE_MS = TRAVEL_CALL_CLUE_SECONDS * 1000;
const CHARACTER_ROUND_MS = TRAVEL_CALL_CLUE_COUNT * CLUE_MS;

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_TRAVEL_CALL_STATE', message);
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

const placesOf = (state: GameplayModeState) =>
  parse<TravelCallRuntimePlace[]>(state.placesJson, 'places');
const teamsOf = (state: GameplayModeState) =>
  parse<string[]>(state.teamIdsJson, 'teams');
const rosterOf = (state: GameplayModeState) =>
  parse<Record<string, string[]>>(state.rosterJson ?? '{}', 'roster');
const captainsOf = (state: GameplayModeState) =>
  parse<Record<string, string | undefined>>(
    state.captainsJson ?? '{}',
    'captains',
  );
const rolesOf = (state: GameplayModeState) =>
  parse<Record<string, TravelCallRoles>>(state.rolesJson ?? '{}', 'roles');
const pinsOf = (state: GameplayModeState) =>
  parse<Record<string, LatLng>>(state.pinsJson ?? '{}', 'pins');
/** Which clue was showing when each team locked. */
const locksOf = (state: GameplayModeState) =>
  parse<Record<string, 0 | 1 | 2>>(state.locksJson ?? '{}', 'locks');
const resultsOf = (state: GameplayModeState) =>
  parse<TravelCallRoundResult[]>(state.resultsJson ?? '[]', 'results');

const isLocked = (locks: Record<string, unknown>, teamId: string): boolean =>
  locks[teamId] !== undefined;

const filled = (value: unknown): boolean =>
  typeof value === 'string' && value.trim().length > 0;

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const places = placesOf(state);
  const teams = teamsOf(state);
  if (
    !Array.isArray(places) ||
    places.length !== TRAVEL_CALL_ROUND_COUNT ||
    new Set(places.map((place) => place?.id)).size !== places.length ||
    places.some(
      (place) =>
        !filled(place.id) ||
        !filled(place.placeName) ||
        !filled(place.country) ||
        !TRAVEL_CALL_MAP_KEYS.includes(place.mapKey) ||
        !isPosition(place.lat, place.lng) ||
        place.clues?.length !== TRAVEL_CALL_CLUE_COUNT ||
        !place.clues.every(filled),
    )
  ) {
    return fail('رسالة من المسافر needs three complete places');
  }
  if (!Array.isArray(teams) || new Set(teams).size !== 2) {
    return fail('رسالة من المسافر needs exactly two teams');
  }
  const roundIndex = Number(state.roundIndex);
  if (
    !PHASES.includes(state.phase as TravelCallPhase) ||
    !Number.isInteger(state.roundIndex) ||
    roundIndex < 0 ||
    roundIndex >= TRAVEL_CALL_ROUND_COUNT ||
    resultsOf(state).length > TRAVEL_CALL_ROUND_COUNT
  ) {
    return fail('رسالة من المسافر progress is incomplete');
  }
  return state;
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !PHASES.includes(state.phase as TravelCallPhase) ||
    !Number.isInteger(state.roundIndex)
  ) {
    return fail('رسالة من المسافر round progress is incomplete');
  }
  return state;
}

const roundStateOf = (runtime: GameplayModeState): GameplayModeState => ({
  phase: runtime.phase,
  roundIndex: runtime.roundIndex,
});

/** Derived from the results, so the screen and the winner cannot disagree. */
export function travelCallTotals(
  state: GameplayModeState,
): Record<string, number> {
  const totals = Object.fromEntries(teamsOf(state).map((id) => [id, 0]));
  for (const result of resultsOf(state)) {
    for (const team of result.teams) {
      if (team.teamId in totals) totals[team.teamId] += team.points;
    }
  }
  return totals;
}

/** Higher total wins. Level is a real tie: there is no fourth place. */
export function travelCallChallengeResult(
  state: GameplayModeState,
): TravelCallChallengeResult {
  const totals = travelCallTotals(state);
  const [teamA, teamB] = teamsOf(state);
  const tie = totals[teamA] === totals[teamB];
  return {
    winnerTeamId: tie ? null : totals[teamA] > totals[teamB] ? teamA : teamB,
    tie,
    totals,
  };
}

/**
 * Who moves the room past a result from their phone: the teams take it in turn
 * by round, and within the team its captain, otherwise its players in turn.
 */
export function travelCallNavigator(input: {
  runtimeState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  captains?: Readonly<Record<string, string | undefined>>;
}): TeamNavigator | undefined {
  const runtime = input.runtimeState;
  let teams: string[];
  try {
    teams = teamsOf(runtime);
  } catch {
    return undefined;
  }
  if (teams.length !== 2) return undefined;
  const teamId = teams[(Number(runtime.roundIndex) || 0) % teams.length];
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

/** A position, and the round it was meant for. Never a team: the server knows. */
function pinPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) => !['roundIndex', 'lat', 'lng'].includes(key),
    ) ||
    !Number.isInteger(payload.roundIndex) ||
    !isPosition(payload.lat, payload.lng)
  ) {
    return refuse(
      'INVALID_TRAVEL_CALL_POSITION',
      'Send the round and one position on the globe',
    );
  }
  return payload;
}

function noPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (Object.keys(payload).length) {
    return refuse(
      'INVALID_TRAVEL_CALL_COMMAND',
      'This command does not accept a payload',
    );
  }
  return {};
}

/** Launch order first, then anyone who has joined the team since. */
function currentRoster(
  runtime: GameplayModeState,
  participants: readonly EligibleParticipant[],
): Record<string, string[]> {
  const known = rosterOf(runtime);
  return Object.fromEntries(
    teamsOf(runtime).map((teamId) => [
      teamId,
      [
        ...new Set([
          ...(known[teamId] ?? []),
          ...participants
            .filter((participant) => participant.teamId === teamId)
            .map((participant) => participant.participantId),
        ]),
      ],
    ]),
  );
}

/** Opens a round in the character form: roles, an empty map and a full clock. */
function openCharacterRound(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  roundIndex: number,
  now: Date,
): GameplayCommandResult {
  const participants = context.eligibleParticipants ?? [];
  const connected = new Set(
    participants
      .filter((participant) => participant.connected)
      .map((participant) => participant.participantId),
  );
  const roster = currentRoster(runtime, participants);
  const captains = captainsOf(runtime);
  const roles = Object.fromEntries(
    teamsOf(runtime).map((teamId) => [
      teamId,
      pickRoles({
        form: 'character',
        roundIndex,
        roster: roster[teamId],
        connected,
        captainId: captains[teamId],
      }),
    ]),
  );
  const next = validateRuntime({
    ...runtime,
    roundIndex,
    phase: 'playing',
    form: 'character',
    clueIndex: 0,
    rosterJson: JSON.stringify(roster),
    rolesJson: JSON.stringify(roles),
    pinsJson: '{}',
    locksJson: '{}',
    visibleFrom: null,
    endsAt: new Date(now.getTime() + CHARACTER_ROUND_MS).toISOString(),
    deadlineAt: new Date(now.getTime() + CLUE_MS).toISOString(),
  });
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: 'travel-call-round-opened',
    eventPayload: { roundIndex, form: 'character' },
    effects: [],
  };
}

/** Grades both teams on the same instant and shows the place. */
function resolve(runtime: GameplayModeState, now: Date): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  const place = placesOf(runtime)[roundIndex];
  const roles = rolesOf(runtime);
  const pins = pinsOf(runtime);
  const locks = locksOf(runtime);
  const teams = teamsOf(runtime).map((teamId): TravelCallTeamRound => {
    const pin = pins[teamId] ?? null;
    const km = pin ? distanceKm(pin, place) : null;
    // A pin nobody locked stood until the end, so it earned the last clue.
    const lockedAtClue = pin ? (locks[teamId] ?? 2) : null;
    const points =
      km === null || lockedAtClue === null
        ? 0
        : characterPoints(place.mapKey, km, lockedAtClue);
    return {
      teamId,
      travellerId: roles[teamId]?.travellerId ?? null,
      holderId: roles[teamId]?.holderId ?? '',
      pin,
      km,
      basePoints: points,
      penalty: 0,
      points,
      lockedAtClue,
      messages: [],
      lastBlocked: null,
    };
  });
  const result: TravelCallRoundResult = {
    roundIndex,
    form: runtime.form as TravelCallForm,
    contentItemId: place.id,
    placeName: place.placeName,
    country: place.country,
    mapKey: place.mapKey,
    lat: place.lat,
    lng: place.lng,
    teams,
    resolvedAt: now.toISOString(),
  };
  const next = validateRuntime({
    ...runtime,
    phase: 'revealed',
    endsAt: null,
    deadlineAt: new Date(
      now.getTime() + TRAVEL_CALL_REVEAL_HOLD_SECONDS * 1000,
    ).toISOString(),
    resultsJson: JSON.stringify([...resultsOf(runtime), result]),
  });
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: 'travel-call-round-resolved',
    eventPayload: { roundIndex },
    effects: [],
  };
}

/** The team whose map this player holds, proven from the server's own roles. */
function holderTeam(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
): string {
  const sender = context.submitterParticipantId;
  const roles = rolesOf(runtime);
  return (
    (sender
      ? teamsOf(runtime).find((teamId) => roles[teamId]?.holderId === sender)
      : undefined) ??
    refuse(
      'TRAVEL_CALL_NOT_MAP_HOLDER',
      'Only the player who holds the map may move the pin',
    )
  );
}

function handlePin(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
  locking: boolean,
  now: Date,
): GameplayCommandResult {
  const roundIndex = Number(runtime.roundIndex);
  // A finger lifted just as time ran out is late, like one for another round.
  if (
    payload.roundIndex !== roundIndex ||
    runtime.phase === TRAVEL_CALL_REVEAL_PHASE ||
    runtime.phase === 'completed'
  ) {
    return refuse(
      'TRAVEL_CALL_STALE_ROUND',
      'That pin was meant for another round',
    );
  }
  if (runtime.phase !== 'playing') {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'The map is not open');
  }
  const teamId = holderTeam(context, runtime);
  const locks = locksOf(runtime);
  if (isLocked(locks, teamId)) {
    return refuse(
      'TRAVEL_CALL_ALREADY_LOCKED',
      'This team has already locked its pin',
    );
  }
  const pins = {
    ...pinsOf(runtime),
    [teamId]: { lat: Number(payload.lat), lng: Number(payload.lng) },
  };
  if (locking) locks[teamId] = Number(runtime.clueIndex) as 0 | 1 | 2;
  const next = validateRuntime({
    ...runtime,
    pinsJson: JSON.stringify(pins),
    locksJson: JSON.stringify(locks),
  });
  if (locking && teamsOf(runtime).every((id) => isLocked(locks, id))) {
    return resolve(next, now);
  }
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: locking ? 'travel-call-pin-locked' : 'travel-call-pin-placed',
    // Who acted, never where: this reaches both teams.
    eventPayload: { teamId, roundIndex },
    effects: [],
  };
}

/** The server's wake-up: the count is over, a clue is due, or time is up. */
function handleExpiry(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (runtime.phase !== 'gathering' && runtime.phase !== 'playing') {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'Nothing is running');
  }
  if (now.getTime() < Date.parse(String(runtime.deadlineAt))) {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'Its time has not come yet');
  }
  const roundIndex = Number(runtime.roundIndex);
  if (runtime.phase === 'gathering') {
    return openCharacterRound(context, runtime, roundIndex, now);
  }
  const endsAt = Date.parse(String(runtime.endsAt));
  if (now.getTime() >= endsAt) return resolve(runtime, now);
  // Counted from the round's own start, so one late wake-up delays one clue
  // and not the ones after it.
  const startedAt = endsAt - CHARACTER_ROUND_MS;
  const clueIndex = Math.floor((now.getTime() - startedAt) / CLUE_MS);
  const next = validateRuntime({
    ...runtime,
    clueIndex,
    deadlineAt: new Date(startedAt + (clueIndex + 1) * CLUE_MS).toISOString(),
  });
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType: 'travel-call-clue-shown',
    eventPayload: { roundIndex, clueIndex },
    effects: [],
  };
}

function handleAdvance(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (runtime.phase !== TRAVEL_CALL_REVEAL_PHASE) {
    return refuse(
      'MODE_COMMAND_UNAVAILABLE',
      'Show this round’s result before moving on',
    );
  }
  const roundIndex = Number(runtime.roundIndex);
  if (roundIndex === TRAVEL_CALL_ROUND_COUNT - 1) {
    const completed = validateRuntime({
      ...runtime,
      phase: 'completed',
      deadlineAt: null,
      resultJson: JSON.stringify(travelCallChallengeResult(runtime)),
    });
    return {
      runtimeState: completed,
      roundState: roundStateOf(completed),
      eventType: 'travel-call-challenge-completed',
      eventPayload: { roundCount: TRAVEL_CALL_ROUND_COUNT },
      effects: [
        { type: 'emit-runtime-event', eventType: 'travel-call-completed' },
      ],
    };
  }
  // Whoever moved the room on, this turn is used: next time the same team
  // navigates it is the next player's, unless its captain is here.
  const lastNavigator = nextLastHolderId(
    travelCallNavigator({
      runtimeState: runtime,
      participants: context.eligibleParticipants ?? [],
      captains: captainsOf(runtime),
    }),
    typeof runtime.navigatorLastId === 'string'
      ? runtime.navigatorLastId
      : undefined,
  );
  return openCharacterRound(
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
    case 'place-travel-call-pin':
      return handlePin(context, runtime, command.payload, false, now);
    case 'lock-travel-call-pin':
      return handlePin(context, runtime, command.payload, true, now);
    case 'expire-travel-call':
      return handleExpiry(context, runtime, now);
    case 'advance-travel-call':
      return handleAdvance(context, runtime, now);
    default:
      return refuse(
        'MODE_COMMAND_UNAVAILABLE',
        'رسالة من المسافر does not answer to this command',
      );
  }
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
  const place = placesOf(valid)[Number(valid.roundIndex)];
  const roles = rolesOf(valid);
  const locks = locksOf(valid);
  const results = resultsOf(valid);
  const started = valid.phase !== 'preparing' && valid.phase !== 'gathering';
  const revealed =
    valid.phase === TRAVEL_CALL_REVEAL_PHASE || valid.phase === 'completed';
  const latest = revealed ? results[results.length - 1] : undefined;
  const ownTeam =
    actor?.teamId && teams.includes(actor.teamId) ? actor.teamId : undefined;
  return {
    phase: valid.phase,
    form: valid.form ?? 'character',
    roundIndex: valid.roundIndex,
    roundCount: TRAVEL_CALL_ROUND_COUNT,
    mapKey: place.mapKey,
    teamIdsJson: JSON.stringify(teams),
    visibleFrom: valid.visibleFrom ?? null,
    endsAt: valid.endsAt ?? null,
    clueIndex: valid.clueIndex ?? 0,
    clueCount: TRAVEL_CALL_CLUE_COUNT,
    cluesJson: JSON.stringify(
      started ? place.clues.slice(0, Number(valid.clueIndex ?? 0) + 1) : [],
    ),
    rolesJson: JSON.stringify(roles),
    // That a team has locked is pressure. Where, or at which clue, is not said.
    teamStatusJson: JSON.stringify(
      Object.fromEntries(
        teams.map((teamId) => [teamId, { locked: isLocked(locks, teamId) }]),
      ),
    ),
    totalsJson: JSON.stringify(travelCallTotals(valid)),
    resultsJson: JSON.stringify(results),
    ...(latest
      ? {
          revealJson: JSON.stringify({
            ...latest,
            media: toSafeQuestionMedia(
              place.media as ContentItemMedia | null | undefined,
            ),
          }),
        }
      : {}),
    ...(valid.phase === 'completed' && valid.resultJson
      ? { resultJson: valid.resultJson }
      : {}),
    ...(actor
      ? {
          actorTeamId: ownTeam ?? null,
          isMapHolder: Boolean(
            ownTeam &&
            actor.participantId &&
            roles[ownTeam]?.holderId === actor.participantId,
          ),
          ownPinJson: JSON.stringify(
            ownTeam ? (pinsOf(valid)[ownTeam] ?? null) : null,
          ),
        }
      : {}),
  };
}

export const TRAVEL_CALL_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: TRAVEL_CALL_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: idsFrom('placesJson'),
  currentContentItemId: (runtimeState) =>
    idsFrom('placesJson')(runtimeState)[Number(runtimeState.roundIndex)],
  deadline: {
    source: 'runtime-state',
    commandType: 'expire-travel-call',
    activePhases: ['gathering', 'briefing', 'playing'],
    commandTypeByPhase: { [TRAVEL_CALL_REVEAL_PHASE]: 'advance-travel-call' },
    requiresPresentationActivation: true,
  },
  /** The map is on the room's screen; an idle phone must not hold the round. */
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
      case 'place-travel-call-pin':
      case 'lock-travel-call-pin':
        return {
          type,
          // Any connected player may send it; the reducer proves they hold
          // their team's map before anything moves.
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload: pinPayload,
        };
      case 'advance-travel-call':
        return {
          type,
          authorization: 'controller-or-navigator',
          allowedRoundStatuses: ['active'],
          validatePayload: noPayload,
        };
      case 'expire-travel-call':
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
  /** A place still behind the count has been drawn but not shown. */
  presentedContentItemIds({ runtimeState }) {
    const index = Number(runtimeState.roundIndex);
    if (!Number.isInteger(index) || index < 0) return [];
    const waiting = ['preparing', 'gathering'].includes(
      String(runtimeState.phase),
    );
    return idsFrom('placesJson')(runtimeState).slice(
      0,
      waiting ? index : index + 1,
    );
  },
  projectRuntimeState: (state) => publicState(state),
  projectRuntimeStateForActor: (state, actor) => publicState(state, actor),
  projectRoundState: validateRound,
};

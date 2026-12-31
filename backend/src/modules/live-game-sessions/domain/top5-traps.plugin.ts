import {
  TOP5_ENTRY_COUNT,
  TOP5_MAX_TOPIC_COUNT,
  TOP5_RANKED_COUNT,
  TOP5_RANKS,
  TOP5_SLUG,
  TOP5_TOPIC_COUNT,
  TOP5_TRAPS_PER_TEAM,
} from '../../world-content/domain/world-content.constants';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
  GameplaySessionEffect,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import {
  assertTeamActionAuthorized,
  assignmentFor,
  assignNextTeamActionOrHold,
  clearTeamAction,
  EligibleParticipant,
  parseTeamActionAssignments,
  projectTeamActionHolder,
  reassignUnavailableActions,
  retargetRotationCaptain,
  serializeTeamActionAssignments,
  teamActionClock,
  teamActionStandInWindow,
} from './team-action-assignment';

/**
 * أفضل 5 — «ازرعوا الفخ» (owner, 2026-12-31).
 *
 * A topic is ten names, all on screen from the start: five are the real top
 * five. First both teams plant three traps at the same time, in secret, on
 * names they think are wrong and the other team will believe. Then the teams
 * take turns, one name each: a real name pays its opener 1, a wrong name the
 * other team trapped pays that team 2, anything else pays nothing. The topic
 * ends when all five are open. Two topics, and a third when they are level.
 *
 * What must never leave the server early: which names are real, their figures,
 * and either team's traps except to that team's own phones. `publicState` is
 * the only thing the room sees and is built up from nothing, never filtered.
 */

export const TOP5_TRAPS_VERSION = 2;

/** Both teams plant at once. On time-out each keeps what it has chosen. */
export const TOP5_PLANT_SECONDS = 45;
/** One name. On time-out the turn passes. */
export const TOP5_PICK_SECONDS = 20;
/** The held breath between a pick and its truth. */
export const TOP5_SUSPENSE_MS = 1_600;
/** «فخ!» stays longer than the other results: it is the laugh. */
export const TOP5_TRAP_MOMENT_MS = 3_400;
export const TOP5_RESULT_MS = 1_800;
/** Both teams' traps and the names nobody opened, to be read and argued over. */
export const TOP5_TOPIC_END_MS = 8_000;
/** Turns in a row nobody played before the topic closes as it stands. */
export const TOP5_IDLE_TURNS = 4;

const PHASES = [
  'planting',
  'picking',
  'suspense',
  'reveal',
  'topic-end',
  'completed',
] as const;
export type Top5TrapsPhase = (typeof PHASES)[number];

export const TOP5_PICK_ACTION = 'top5.pick';
export const top5PlantAction = (teamId: string) => `top5.plant:${teamId}`;

export interface Top5TopicEntry {
  /** Minted at launch: an authored id may say which names are wrong. */
  id: string;
  label: string;
  /** 1..5 for one of the five, `null` for a wrong name. */
  rank: number | null;
  /** «71 هدف». Part of the answer, so it shows only with the rank. */
  valueLabel?: string;
}

export interface Top5Topic {
  contentItemId: string;
  title: string;
  rankingBasis: string;
  sourceLabel: string;
  asOfDate: string | null;
  /** In the order the room sees them. */
  entries: Top5TopicEntry[];
}

export interface Top5Opening {
  entryId: string;
  teamId: string;
  participantId: string | null;
  kind: 'real' | 'trap' | 'wrong';
  /** What it paid and to whom; nobody on a plain wrong name. */
  points: number;
  pointsTeamId: string | null;
  at: string;
}

export interface Top5TopicResult extends Top5Topic {
  traps: Record<string, string[]>;
  opened: Top5Opening[];
  /** Points of this topic alone, per team. */
  scores: Record<string, number>;
  /** How many of the five each team opened. */
  realCounts: Record<string, number>;
}

export interface Top5TrapsResult {
  rules: 'traps';
  topics: Top5TopicResult[];
  totals: Record<string, number>;
  /** Points, or the five of the last topic when points were level. */
  decidedBy: 'points' | 'last-topic' | null;
  winnerTeamId: string | null;
  /** Opponents caught, by the player whose team's traps those were. */
  catches: Array<{ participantId: string; count: number }>;
}

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_TOP5_STATE', message);
}

function refuse(code: string, message: string): never {
  throw new LiveSessionDomainError(code, message);
}

function read<T>(state: GameplayModeState, key: string): T {
  const value = state[key];
  if (typeof value !== 'string') return fail(`${key} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail(`${key} is invalid`);
  }
}

const teamsOf = (state: GameplayModeState) =>
  read<[string, string]>(state, 'teamIdsJson');
const topicsOf = (state: GameplayModeState) =>
  read<Top5Topic[]>(state, 'topicsJson');
const topicOf = (state: GameplayModeState) =>
  topicsOf(state)[Number(state.topicIndex)];
const trapsOf = (state: GameplayModeState) =>
  read<Record<string, string[]>>(state, 'trapsJson');
const plantersOf = (state: GameplayModeState) =>
  read<Record<string, string | null>>(state, 'plantersJson');
const plantedOf = (state: GameplayModeState) =>
  read<string[]>(state, 'plantedJson');
const openedOf = (state: GameplayModeState) =>
  read<Top5Opening[]>(state, 'openedJson');
const historyOf = (state: GameplayModeState) =>
  read<Top5TopicResult[]>(state, 'historyJson');
const catchesOf = (state: GameplayModeState) =>
  read<Record<string, number>>(state, 'catchesJson');

const other = (state: GameplayModeState, teamId: string): string =>
  teamsOf(state).find((id) => id !== teamId) ?? fail('Opponent is missing');

const after = (from: Date, ms: number) =>
  new Date(from.getTime() + ms).toISOString();

/** The five still closed. */
function remainingOf(state: GameplayModeState): number {
  const open = new Set(openedOf(state).map((opening) => opening.entryId));
  return topicOf(state).entries.filter(
    (entry) => entry.rank !== null && !open.has(entry.id),
  ).length;
}

/** The first topic starts with the Match's starting team, then they swap. */
function startingTeamOf(state: GameplayModeState, topicIndex: number): string {
  const starting = String(state.startingTeamId);
  return topicIndex % 2 === 0 ? starting : other(state, starting);
}

function pointsOf(
  teams: readonly string[],
  opened: readonly Top5Opening[],
): Record<string, number> {
  const totals = Object.fromEntries(teams.map((id) => [id, 0]));
  for (const opening of opened)
    if (opening.pointsTeamId) totals[opening.pointsTeamId] += opening.points;
  return totals;
}

/** Points of the challenge so far, the topic in play included. */
export function top5Totals(state: GameplayModeState): Record<string, number> {
  const inPlay = !['topic-end', 'completed'].includes(String(state.phase));
  return pointsOf(teamsOf(state), [
    ...historyOf(state).flatMap((topic) => topic.opened),
    ...(inPlay ? openedOf(state) : []),
  ]);
}

function validateTopic(topic: Top5Topic): void {
  const ids = topic.entries?.map((entry) => entry.id) ?? [];
  const labels = topic.entries?.map((entry) => entry.label) ?? [];
  const ranks = (topic.entries ?? [])
    .filter((entry) => entry.rank !== null)
    .map((entry) => Number(entry.rank))
    .sort((a, b) => a - b);
  if (
    ids.length !== TOP5_ENTRY_COUNT ||
    ids.some((id) => !id) ||
    new Set(ids).size !== TOP5_ENTRY_COUNT ||
    new Set(labels).size !== TOP5_ENTRY_COUNT ||
    ranks.join(',') !== TOP5_RANKS.join(',')
  ) {
    fail(
      `A Top 5 topic is ${TOP5_ENTRY_COUNT} different names, ${TOP5_RANKED_COUNT} of them ranked ${TOP5_RANKS.join('..')}`,
    );
  }
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const topics = topicsOf(state);
  const topicIndex = Number(state.topicIndex);
  const teams = teamsOf(state);
  if (!Array.isArray(teams) || new Set(teams).size !== 2) {
    return fail('Top 5 is played by exactly two distinct teams');
  }
  if (
    !topics.length ||
    topics.length > TOP5_MAX_TOPIC_COUNT ||
    !Number.isInteger(state.topicIndex) ||
    topicIndex < 0 ||
    topicIndex >= topics.length ||
    !PHASES.includes(state.phase as Top5TrapsPhase) ||
    !teams.includes(String(state.startingTeamId)) ||
    !teams.includes(String(state.turnTeamId))
  ) {
    return fail('Top 5 progress is incomplete');
  }
  topics.forEach(validateTopic);
  const ids = topics[topicIndex].entries.map((entry) => entry.id);
  const traps = trapsOf(state);
  if (
    teams.some((teamId) => {
      const own = traps[teamId] ?? [];
      return (
        own.length > TOP5_TRAPS_PER_TEAM ||
        new Set(own).size !== own.length ||
        own.some((id) => !ids.includes(id))
      );
    })
  ) {
    return fail('A team plants at most three traps, each on its own name');
  }
  const opened = openedOf(state).map((opening) => opening.entryId);
  if (
    new Set(opened).size !== opened.length ||
    opened.some((id) => !ids.includes(id))
  ) {
    return fail('A name opens once');
  }
  plantersOf(state);
  plantedOf(state);
  historyOf(state);
  catchesOf(state);
  parseTeamActionAssignments(state.teamActionJson);
  return state;
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !PHASES.includes(state.phase as Top5TrapsPhase) ||
    !Number.isInteger(state.topicIndex)
  ) {
    return fail('Top 5 round progress is incomplete');
  }
  return state;
}

const roundStateOf = (runtime: GameplayModeState): GameplayModeState => ({
  phase: runtime.phase,
  topicIndex: runtime.topicIndex,
});

/**
 * The committed step. Its event says what kind of thing happened and nothing a
 * screen may not read: never a trap, never whether a name is real.
 */
function step(
  context: GameplayPluginContext,
  state: GameplayModeState,
  eventType: string,
): GameplayCommandResult {
  const next = validateRuntime(state);
  const effects: GameplaySessionEffect[] = [];
  if (
    next.phase !== 'completed' &&
    context.activeTeamId !== undefined &&
    context.activeTeamId !== next.turnTeamId
  ) {
    effects.push({
      type: 'switch-active-team',
      teamId: String(next.turnTeamId),
      reason: 'top5-next-turn',
    });
  }
  if (next.phase === 'completed') {
    effects.push({ type: 'emit-runtime-event', eventType: 'top5-completed' });
  }
  const picking =
    next.phase === 'picking'
      ? assignmentFor(
          parseTeamActionAssignments(next.teamActionJson),
          TOP5_PICK_ACTION,
        )
      : undefined;
  return {
    runtimeState: next,
    roundState: roundStateOf(next),
    eventType,
    eventPayload: { topicIndex: Number(next.topicIndex) },
    effects,
    assignment: picking
      ? { teamId: picking.teamId, participantId: picking.participantId }
      : null,
  };
}

/** What a topic starts with. Shared with the launch, so there is one shape. */
export function openTop5Topic(
  state: GameplayModeState,
  topicIndex: number,
  participants: readonly EligibleParticipant[],
  now: Date,
): GameplayModeState {
  const teams = teamsOf(state);
  let assignments = clearTeamAction(
    parseTeamActionAssignments(state.teamActionJson),
    TOP5_PICK_ACTION,
  );
  for (const teamId of teams) {
    assignments = assignNextTeamActionOrHold(assignments, {
      teamId,
      action: top5PlantAction(teamId),
      participants,
      now,
    }).state;
  }
  return {
    ...state,
    phase: 'planting',
    topicIndex,
    turnTeamId: startingTeamOf(state, topicIndex),
    trapsJson: JSON.stringify(Object.fromEntries(teams.map((id) => [id, []]))),
    plantersJson: JSON.stringify(
      Object.fromEntries(teams.map((id) => [id, null])),
    ),
    plantedJson: '[]',
    openedJson: '[]',
    pendingEntryId: null,
    pendingParticipantId: null,
    idleTurns: 0,
    teamActionJson: serializeTeamActionAssignments(assignments),
    deadlineAt: after(now, TOP5_PLANT_SECONDS * 1000),
  };
}

/** The whole challenge's opening state, before any screen is ready. */
export function createTop5TrapsState(input: {
  worldId: string;
  boardConfigurationId: string;
  topics: Top5Topic[];
  teamIds: [string, string];
  startingTeamId: string;
  teamActionJson: string;
  participants: readonly EligibleParticipant[];
  now: Date;
}): GameplayModeState {
  return openTop5Topic(
    {
      // What the Match and the ledger know this challenge by.
      contentItemId: input.topics[0].contentItemId,
      worldId: input.worldId,
      boardConfigurationId: input.boardConfigurationId,
      topicsJson: JSON.stringify(input.topics),
      teamIdsJson: JSON.stringify(input.teamIds),
      startingTeamId: input.startingTeamId,
      historyJson: '[]',
      catchesJson: '{}',
      visibleFrom: null,
      teamActionJson: input.teamActionJson,
    },
    0,
    input.participants,
    input.now,
  );
}

/** Hands the turn to a team, with a new name to choose and a new clock. */
function openTurn(
  context: GameplayPluginContext,
  state: GameplayModeState,
  teamId: string,
  now: Date,
): GameplayModeState {
  const opened = assignNextTeamActionOrHold(
    parseTeamActionAssignments(state.teamActionJson),
    {
      teamId,
      action: TOP5_PICK_ACTION,
      participants: context.eligibleParticipants ?? [],
      now: teamActionClock(context),
    },
  );
  return {
    ...state,
    phase: 'picking',
    turnTeamId: teamId,
    pendingEntryId: null,
    pendingParticipantId: null,
    teamActionJson: serializeTeamActionAssignments(opened.state),
    deadlineAt: after(now, TOP5_PICK_SECONDS * 1000),
  };
}

/** Traps are down: the plant actions close and the first turn opens. */
function startPicking(
  context: GameplayPluginContext,
  state: GameplayModeState,
  now: Date,
): GameplayModeState {
  let assignments = parseTeamActionAssignments(state.teamActionJson);
  for (const teamId of teamsOf(state))
    assignments = clearTeamAction(assignments, top5PlantAction(teamId));
  return openTurn(
    context,
    {
      ...state,
      plantedJson: JSON.stringify(teamsOf(state)),
      teamActionJson: serializeTeamActionAssignments(assignments),
    },
    String(state.turnTeamId),
    now,
  );
}

function endTopic(state: GameplayModeState, now: Date): GameplayModeState {
  const teams = teamsOf(state);
  const topic = topicOf(state);
  const opened = openedOf(state);
  const result: Top5TopicResult = {
    ...topic,
    traps: trapsOf(state),
    opened,
    scores: pointsOf(teams, opened),
    realCounts: Object.fromEntries(
      teams.map((teamId) => [
        teamId,
        opened.filter(
          (opening) => opening.kind === 'real' && opening.teamId === teamId,
        ).length,
      ]),
    ),
  };
  return {
    ...state,
    phase: 'topic-end',
    pendingEntryId: null,
    pendingParticipantId: null,
    historyJson: JSON.stringify([...historyOf(state), result]),
    teamActionJson: serializeTeamActionAssignments(
      clearTeamAction(
        parseTeamActionAssignments(state.teamActionJson),
        TOP5_PICK_ACTION,
      ),
    ),
    deadlineAt: after(now, TOP5_TOPIC_END_MS),
  };
}

/**
 * Whether another topic follows the ones played.
 *
 * Two are always played when they were drawn; the third only to break a level
 * score. A Scope that could give fewer plays what it gave.
 */
function hasNextTopic(state: GameplayModeState): boolean {
  const played = historyOf(state).length;
  if (played >= topicsOf(state).length) return false;
  if (played < TOP5_TOPIC_COUNT) return true;
  const [teamA, teamB] = teamsOf(state);
  const totals = top5Totals({ ...state, phase: 'topic-end' });
  return totals[teamA] === totals[teamB];
}

/**
 * The verdict: more points, and when they are level, more of the five in the
 * last topic played. Five cannot split evenly, so only a topic nobody finished
 * can leave no winner.
 */
export function top5TrapsResult(state: GameplayModeState): Top5TrapsResult {
  const [teamA, teamB] = teamsOf(state);
  const topics = historyOf(state);
  const totals = top5Totals({ ...state, phase: 'completed' });
  const last = topics.at(-1)?.realCounts ?? {};
  const ahead = (counts: Record<string, number>): string | null =>
    (counts[teamA] ?? 0) === (counts[teamB] ?? 0)
      ? null
      : (counts[teamA] ?? 0) > (counts[teamB] ?? 0)
        ? teamA
        : teamB;
  const byPoints = ahead(totals);
  const winnerTeamId = byPoints ?? ahead(last);
  return {
    rules: 'traps',
    topics,
    totals,
    decidedBy: byPoints ? 'points' : winnerTeamId ? 'last-topic' : null,
    winnerTeamId,
    catches: Object.entries(catchesOf(state)).map(([participantId, count]) => ({
      participantId,
      count,
    })),
  };
}

/** Which team the sender plays for, from the server's own roster. */
function submitterTeam(
  context: GameplayPluginContext,
  state: GameplayModeState,
): string {
  const team = context.eligibleParticipants?.find(
    (participant) =>
      participant.participantId === context.submitterParticipantId,
  )?.teamId;
  if (!team || !teamsOf(state).includes(team)) {
    return refuse('TOP5_NOT_PLAYING', 'Only a player of the two teams may act');
  }
  return team;
}

function assertTopic(
  state: GameplayModeState,
  payload: GameplayCommandPayload,
  phase: Top5TrapsPhase,
): void {
  if (
    payload.topicIndex !== Number(state.topicIndex) ||
    state.phase !== phase
  ) {
    refuse('MODE_COMMAND_UNAVAILABLE', 'The room has moved on from this step');
  }
}

/**
 * The traps a team has chosen so far, or its final three.
 *
 * Every tap sends the whole choice, so a time-out keeps it and the teammates'
 * phones show it. Whether a chosen name is real is never said: the refusals
 * below are about the count and the clock only.
 */
function handleTraps(
  context: GameplayPluginContext,
  state: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
  final: boolean,
): GameplayCommandResult {
  assertTopic(state, payload, 'planting');
  const teamId = submitterTeam(context, state);
  if (plantedOf(state).includes(teamId)) {
    return refuse('MODE_COMMAND_UNAVAILABLE', 'The traps are already planted');
  }
  assertTeamActionAuthorized(parseTeamActionAssignments(state.teamActionJson), {
    ...teamActionStandInWindow(context),
    action: top5PlantAction(teamId),
    participantId: context.submitterParticipantId,
  });
  const chosen = trapIdsOf(payload);
  const ids = topicOf(state).entries.map((entry) => entry.id);
  if (
    chosen.some((id) => !ids.includes(id)) ||
    (final && chosen.length !== TOP5_TRAPS_PER_TEAM)
  ) {
    return refuse('INVALID_TOP5_COMMAND', 'Choose three names on the board');
  }
  const next: GameplayModeState = {
    ...state,
    trapsJson: JSON.stringify({ ...trapsOf(state), [teamId]: chosen }),
    plantersJson: JSON.stringify({
      ...plantersOf(state),
      [teamId]: context.submitterParticipantId ?? null,
    }),
  };
  if (!final) return step(context, next, 'top5-traps-chosen');
  const planted = [...plantedOf(state), teamId];
  if (planted.length === teamsOf(state).length) {
    return step(context, startPicking(context, next, now), 'top5-traps-ready');
  }
  return step(
    context,
    {
      ...next,
      plantedJson: JSON.stringify(planted),
      teamActionJson: serializeTeamActionAssignments(
        clearTeamAction(
          parseTeamActionAssignments(state.teamActionJson),
          top5PlantAction(teamId),
        ),
      ),
    },
    'top5-traps-planted',
  );
}

function handlePick(
  context: GameplayPluginContext,
  state: GameplayModeState,
  payload: GameplayCommandPayload,
  now: Date,
): GameplayCommandResult {
  assertTopic(state, payload, 'picking');
  const assignments = parseTeamActionAssignments(state.teamActionJson);
  assertTeamActionAuthorized(assignments, {
    ...teamActionStandInWindow(context),
    action: TOP5_PICK_ACTION,
    participantId: context.submitterParticipantId,
  });
  const entryId = String(payload.entryId);
  if (
    !topicOf(state).entries.some((entry) => entry.id === entryId) ||
    openedOf(state).some((opening) => opening.entryId === entryId)
  ) {
    return refuse('INVALID_TOP5_COMMAND', 'Choose a name that is still closed');
  }
  return step(
    context,
    {
      ...state,
      phase: 'suspense',
      pendingEntryId: entryId,
      pendingParticipantId: context.submitterParticipantId ?? null,
      idleTurns: 0,
      teamActionJson: serializeTeamActionAssignments(
        clearTeamAction(assignments, TOP5_PICK_ACTION),
      ),
      deadlineAt: after(now, TOP5_SUSPENSE_MS),
    },
    'top5-name-picked',
  );
}

/** The truth of the pending name, and what it pays. */
function reveal(
  context: GameplayPluginContext,
  state: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  const teamId = String(state.turnTeamId);
  const opponentId = other(state, teamId);
  const entry =
    topicOf(state).entries.find(
      (candidate) => candidate.id === state.pendingEntryId,
    ) ?? fail('The picked name is missing');
  const real = entry.rank !== null;
  const trapped =
    !real && (trapsOf(state)[opponentId] ?? []).includes(entry.id);
  const opening: Top5Opening = {
    entryId: entry.id,
    teamId,
    participantId:
      typeof state.pendingParticipantId === 'string'
        ? state.pendingParticipantId
        : null,
    kind: real ? 'real' : trapped ? 'trap' : 'wrong',
    points: real ? 1 : trapped ? 2 : 0,
    pointsTeamId: real ? teamId : trapped ? opponentId : null,
    at: now.toISOString(),
  };
  const catches = catchesOf(state);
  const planter = trapped ? plantersOf(state)[opponentId] : null;
  if (planter) catches[planter] = (catches[planter] ?? 0) + 1;
  return step(
    context,
    {
      ...state,
      phase: 'reveal',
      openedJson: JSON.stringify([...openedOf(state), opening]),
      catchesJson: JSON.stringify(catches),
      deadlineAt: after(now, trapped ? TOP5_TRAP_MOMENT_MS : TOP5_RESULT_MS),
    },
    'top5-name-opened',
  );
}

/** The server's wake-up: every phase moves itself, so no phone is needed. */
function handleExpiry(
  context: GameplayPluginContext,
  state: GameplayModeState,
  now: Date,
): GameplayCommandResult {
  if (
    typeof state.deadlineAt !== 'string' ||
    now.getTime() < Date.parse(state.deadlineAt)
  ) {
    return refuse('TOP5_NOT_EXPIRED', 'Its time has not come yet');
  }
  const teamId = String(state.turnTeamId);
  switch (state.phase as Top5TrapsPhase) {
    case 'planting':
      return step(
        context,
        startPicking(context, state, now),
        'top5-traps-ready',
      );
    case 'picking': {
      const idleTurns = Number(state.idleTurns ?? 0) + 1;
      // Two teams who have both stopped answering must not hold the room.
      if (idleTurns >= TOP5_IDLE_TURNS) {
        return step(context, endTopic(state, now), 'top5-topic-ended');
      }
      return step(
        context,
        openTurn(context, { ...state, idleTurns }, other(state, teamId), now),
        'top5-turn-passed',
      );
    }
    case 'suspense':
      return reveal(context, state, now);
    case 'reveal':
      return remainingOf(state) === 0
        ? step(context, endTopic(state, now), 'top5-topic-ended')
        : step(
            context,
            openTurn(context, state, other(state, teamId), now),
            'top5-turn-opened',
          );
    case 'topic-end':
      if (hasNextTopic(state)) {
        return step(
          context,
          openTop5Topic(
            state,
            Number(state.topicIndex) + 1,
            context.eligibleParticipants ?? [],
            now,
          ),
          'top5-topic-opened',
        );
      }
      return step(
        context,
        {
          ...state,
          phase: 'completed',
          deadlineAt: null,
          resultJson: JSON.stringify(top5TrapsResult(state)),
        },
        'top5-challenge-ended',
      );
    default:
      return refuse('MODE_COMMAND_UNAVAILABLE', 'The challenge is over');
  }
}

function handleCommand(
  context: GameplayPluginContext,
  command: {
    type: string;
    payload: GameplayCommandPayload;
    runtimeState: GameplayModeState;
  },
): GameplayCommandResult {
  const state = validateRuntime(command.runtimeState);
  const now = context.now ?? fail('Server command time is missing');
  if (command.type === 'expire-top5-phase') {
    return handleExpiry(context, state, now);
  }
  if (context.awaitingPresentationActivation) {
    return refuse(
      'CHALLENGE_ITEM_NOT_STARTED',
      'The question has not started yet',
    );
  }
  assertChallengeItemVisible(state.visibleFrom as string | null, now);
  switch (command.type) {
    case 'set-top5-traps':
      return handleTraps(context, state, command.payload, now, false);
    case 'plant-top5-traps':
      return handleTraps(context, state, command.payload, now, true);
    default:
      return handlePick(context, state, command.payload, now);
  }
}

const trapIdsOf = (payload: GameplayCommandPayload): string[] =>
  String(payload.trapIds).split(',').filter(Boolean);

function invalid(): never {
  return refuse('INVALID_TOP5_COMMAND', 'The Top 5 command is not readable');
}

/** Flat values only: the three traps travel as «c1,c4,c9». */
function trapsPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) => !['topicIndex', 'trapIds'].includes(key),
    ) ||
    !Number.isInteger(payload.topicIndex) ||
    typeof payload.trapIds !== 'string' ||
    payload.trapIds.length > 200
  ) {
    return invalid();
  }
  const ids = trapIdsOf(payload);
  if (ids.length > TOP5_TRAPS_PER_TEAM || new Set(ids).size !== ids.length) {
    return invalid();
  }
  return { topicIndex: payload.topicIndex, trapIds: ids.join(',') };
}

function pickPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) => !['topicIndex', 'entryId'].includes(key),
    ) ||
    !Number.isInteger(payload.topicIndex) ||
    typeof payload.entryId !== 'string' ||
    !payload.entryId
  ) {
    return invalid();
  }
  return { topicIndex: payload.topicIndex, entryId: payload.entryId };
}

function noPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  return Object.keys(payload).length ? invalid() : {};
}

/** A player left or came back, or the host named a captain. */
function handleRoster(
  state: GameplayModeState,
  input: {
    participants: readonly EligibleParticipant[];
    now: Date;
    captain?: { teamId: string; captainId: string | undefined };
  },
): GameplayModeState | null {
  const runtime = validateRuntime(state);
  if (runtime.phase === 'completed') return null;
  const assignments = parseTeamActionAssignments(runtime.teamActionJson);
  const moved = input.captain
    ? retargetRotationCaptain(assignments, {
        ...input.captain,
        participants: input.participants,
        now: input.now,
      }).state
    : reassignUnavailableActions(assignments, input.participants, input.now)
        .state;
  const teamActionJson = serializeTeamActionAssignments(moved);
  return teamActionJson === serializeTeamActionAssignments(assignments)
    ? null
    : validateRuntime({ ...runtime, teamActionJson });
}

/**
 * What every screen may know, written field by field.
 *
 * An unopened name is its label and nothing else. Traps and the names nobody
 * opened appear once the topic is over, from its own record.
 */
function publicState(state: GameplayModeState): GameplayModeState {
  const runtime = validateRuntime(state);
  const topic = topicOf(runtime);
  const topicIndex = Number(runtime.topicIndex);
  const opened = openedOf(runtime);
  const over = runtime.phase === 'topic-end' || runtime.phase === 'completed';
  const last = runtime.phase === 'reveal' ? opened.at(-1) : undefined;
  const picker =
    runtime.phase === 'picking'
      ? projectTeamActionHolder(
          runtime.teamActionJson,
          TOP5_PICK_ACTION,
          undefined,
        )
      : undefined;
  const planted = plantedOf(runtime);
  return {
    rules: 'traps',
    phase: runtime.phase,
    topicIndex,
    topicCount: Math.min(TOP5_TOPIC_COUNT, topicsOf(runtime).length),
    title: topic.title,
    rankingBasis: topic.rankingBasis,
    sourceLabel: topic.sourceLabel,
    asOfDate: topic.asOfDate,
    entriesJson: JSON.stringify(
      topic.entries.map((entry) => {
        const opening = opened.find(
          (candidate) => candidate.entryId === entry.id,
        );
        return {
          id: entry.id,
          label: entry.label,
          ...(opening
            ? {
                kind: opening.kind,
                teamId: opening.teamId,
                ...(entry.rank !== null
                  ? {
                      rank: entry.rank,
                      ...(entry.valueLabel
                        ? { valueLabel: entry.valueLabel }
                        : {}),
                    }
                  : {}),
              }
            : {}),
        };
      }),
    ),
    turnTeamId: runtime.turnTeamId,
    pickerParticipantId: picker?.holderParticipantId ?? null,
    pickerStandInAt: picker?.standInAt ?? null,
    pendingEntryId:
      runtime.phase === 'suspense' ? (runtime.pendingEntryId ?? null) : null,
    lastOpeningJson: last
      ? JSON.stringify({
          entryId: last.entryId,
          teamId: last.teamId,
          kind: last.kind,
          points: last.points,
          pointsTeamId: last.pointsTeamId,
        })
      : null,
    plantedTeamIdsJson: JSON.stringify(planted),
    scoresJson: JSON.stringify(top5Totals(runtime)),
    remaining: remainingOf(runtime),
    deadlineAt: runtime.deadlineAt ?? null,
    visibleFrom: runtime.visibleFrom ?? null,
    // The topic just played, whole: every rank and both teams' traps.
    topicResultJson: over
      ? JSON.stringify(publicTopic(historyOf(runtime).at(-1)!))
      : null,
    // Whether this topic settled it, and for whom: «الفوز لفريق …».
    winnerTeamId:
      over && !hasNextTopic(runtime)
        ? top5TrapsResult(runtime).winnerTeamId
        : null,
    lastTopic: over ? !hasNextTopic(runtime) : null,
    ...(runtime.phase === 'completed' && runtime.resultJson
      ? { resultJson: runtime.resultJson }
      : {}),
  };
}

const publicTopic = ({ traps, opened, entries, scores }: Top5TopicResult) => ({
  traps,
  scores,
  entries: entries.map((entry) => {
    const opening = opened.find((candidate) => candidate.entryId === entry.id);
    return {
      ...entry,
      ...(opening ? { kind: opening.kind, teamId: opening.teamId } : {}),
    };
  }),
});

/**
 * One phone's view: the room's, and its own team's traps.
 *
 * A screen never gets them, whoever is signed in on it — the TV, the host and a
 * far copy are all `screen` or `controller`.
 */
function actorState(
  state: GameplayModeState,
  actor: InteractionActorProjection,
): GameplayModeState {
  const shared = publicState(state);
  const teamId = actor.teamId;
  if (
    actor.controller ||
    actor.screen ||
    !actor.participantId ||
    !teamId ||
    !teamsOf(state).includes(teamId)
  ) {
    return shared;
  }
  const planting =
    state.phase === 'planting' && !plantedOf(state).includes(teamId)
      ? projectTeamActionHolder(
          state.teamActionJson,
          top5PlantAction(teamId),
          actor.participantId,
        )
      : undefined;
  return {
    ...shared,
    ownTrapsJson: JSON.stringify(trapsOf(state)[teamId] ?? []),
    // Whether this very phone plants, or opens the name, right now.
    isAssignedActor:
      actor.participantId ===
      (planting?.holderParticipantId ?? shared.pickerParticipantId),
    planterParticipantId: planting?.holderParticipantId ?? null,
    planterStandInAt: planting?.standInAt ?? null,
  };
}

export const TOP5_TRAPS_PLUGIN: GameplayModePlugin = {
  key: TOP5_SLUG,
  version: TOP5_TRAPS_VERSION,
  stateSchemaVersion: 1,
  // One clock for every phase, so the challenge always moves on by itself. The
  // first plant window opens after the shared 3-2-1 count.
  deadline: {
    source: 'runtime-state',
    commandType: 'expire-top5-phase',
    activePhases: ['planting', 'picking', 'suspense', 'reveal', 'topic-end'],
    requiresPresentationActivation: true,
  },
  activatePresentation(state, now) {
    if (state.phase !== 'planting') return state;
    const opensAt = challengeCountVisibleFrom(now);
    // The planters' turn starts when the names are up, not at launch: the
    // stand-in grace is measured from it.
    const assignments = parseTeamActionAssignments(state.teamActionJson);
    return {
      ...state,
      visibleFrom: opensAt.toISOString(),
      deadlineAt: after(opensAt, TOP5_PLANT_SECONDS * 1000),
      teamActionJson: serializeTeamActionAssignments({
        ...assignments,
        assignments: assignments.assignments.map((assignment) => ({
          ...assignment,
          openedAt: opensAt.toISOString(),
        })),
      }),
    };
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState: (context) =>
    validateRound(roundStateOf(validateRuntime(context.runtimeState ?? {}))),
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  /** A topic is spent once its names were on screen; an unplayed third is not. */
  presentedContentItemIds: ({ runtimeState }) =>
    topicsOf(runtimeState)
      .slice(0, Number(runtimeState.topicIndex) + 1)
      .map((topic) => topic.contentItemId),
  command(type) {
    const shared = { type, allowedRoundStatuses: ['active' as const] };
    if (type === 'set-top5-traps' || type === 'plant-top5-traps') {
      // Both teams plant at once, so neither is «the active team»: the plugin
      // checks the player against their own team's assignment.
      return {
        ...shared,
        authorization: 'connected-player',
        validatePayload: trapsPayload,
      };
    }
    if (type === 'pick-top5-name') {
      return {
        ...shared,
        authorization: 'connected-player',
        validatePayload: pickPayload,
      };
    }
    if (type === 'expire-top5-phase') {
      return {
        ...shared,
        authorization: 'internal',
        validatePayload: noPayload,
      };
    }
    return undefined;
  },
  handleCommand,
  onRosterChanged: handleRoster,
  projectRuntimeState: publicState,
  projectRuntimeStateForActor: actorState,
  projectRoundState: (state) => roundStateOf(validateRound(state)),
};

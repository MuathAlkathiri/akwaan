import {
  assertChallengeItemVisible,
  CHALLENGE_COUNT_LEAD_MS,
  CHALLENGE_COUNT_MS,
} from './challenge-count';
import {
  GameplayCommandPayload,
  GameplayCommandResult,
  GameplayModePlugin,
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { GameplayPromptState } from './gameplay-interaction';
import { ryoPointSide } from '../../scoring/domain/ryo-read';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import { LiveSessionDomainError } from './live-session.errors';
import {
  assignNextTeamActionOrHold,
  assignmentFor,
  EligibleParticipant,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
  TeamActionAssignmentState,
} from './team-action-assignment';
import {
  type SafeQuestionClip,
  toSafeQuestionClip,
  toSafeQuestionMedia,
} from './safe-question-media';
import { clockStartAfterReveal } from './resolution-pacing';
import { ContentItemMedia } from '../../world-content/domain/world-content.types';

export const RYO_MODE_KEY = 'read-your-opponent';
export const RYO_TIMER_SECONDS = 60;

/**
 * Shortest gap between two accepted audio replays, in seconds.
 *
 * Anti-spam only, and a balance value rather than a contract: a shared clip
 * that can be restarted on every keypress is a weapon, not a convenience. The
 * cooldown is shared by everyone who may ask — both teams and the host — so
 * the table gets one replay per window, not one each.
 */
export const RYO_REPLAY_COOLDOWN_SECONDS = Number(
  process.env.RYO_REPLAY_COOLDOWN_SECONDS ?? 2,
);

/**
 * How long a resolved item's reveal holds before play moves on by itself.
 *
 * The reveal is staged — the right answer, then the other team's read, then
 * where the point went — and the room needs the whole of it, so the next item
 * no longer opens in the transaction that resolved this one. The host can cut
 * it short with `advance-ryo-item`; otherwise the deadline scheduler issues the
 * same command when this window ends.
 */
export const RYO_REVEAL_HOLD_SECONDS = Number(
  process.env.RYO_REVEAL_HOLD_SECONDS ?? 20,
);

/**
 * The one-time count («3، 2، 1، يلا!») before the challenge's first question.
 *
 * Only the first item has it, and only once: at activation the item opens with
 * `visibleFrom = now + RYO_COUNT_LEAD_MS + RYO_COUNTDOWN_MS`, and its sixty
 * seconds start from there. The lead is an empty beat before «3», so a screen
 * that receives the state a little late still sees the whole count. Every
 * surface derives the count from `visibleFrom − RYO_COUNTDOWN_MS` and the
 * server clock, so a screen that reloads mid-count rejoins it rather than
 * restarting it. Shared with every challenge that counts (`challenge-count.ts`).
 */
export const RYO_COUNTDOWN_MS = CHALLENGE_COUNT_MS;
export const RYO_COUNT_LEAD_MS = CHALLENGE_COUNT_LEAD_MS;

/**
 * How long a question's video clip has the screen past its own length.
 *
 * The screen hears about the clip's start from a snapshot and a clock tick, so
 * it starts a moment late; without this its last second would be cut off by the
 * question. Twinned with `RYO_CLIP_TAIL_MS` in the frontend's
 * `ryo-view-model.ts`, which works back from `visibleFrom` to the clip's start.
 */
export const RYO_CLIP_TAIL_MS = 800;

/**
 * Refuses an answer or a read sent before the item is on screen.
 *
 * During the count the interaction is already open — activation opens it — but
 * the question has not been shown yet, so a submission in that window could
 * only come from a client that skipped the count. Every item checks it; only
 * the first ever has a `visibleFrom` in the future.
 */
export function assertRyoItemVisible(
  prompt: { visibleFrom?: Date },
  now: Date,
): void {
  assertChallengeItemVisible(prompt.visibleFrom, now, 'RYO_ITEM_NOT_STARTED');
}

/** Opens the next item, or ends the challenge, after a reveal. */
export const RYO_ADVANCE_COMMAND = 'advance-ryo-item';

/** The runtime phase that holds a resolved item's reveal on screen. */
export const RYO_REVEAL_PHASE = 'between_items';

/**
 * Holds the runtime on the reveal of the item that just resolved.
 *
 * `deadlineAt` is what the deadline scheduler reads (`source: 'runtime-state'`),
 * so the room moves on even when nobody presses anything.
 */
export function holdRyoReveal(
  state: GameplayModeState,
  now: Date,
): GameplayModeState {
  return {
    ...state,
    phase: RYO_REVEAL_PHASE,
    deadlineAt: new Date(
      now.getTime() + RYO_REVEAL_HOLD_SECONDS * 1000,
    ).toISOString(),
  };
}

/**
 * The confrontation: eight seconds in which the reader's word is on the shared
 * screen and only they can still turn it around («ثابت» / «غيّرت رأيي»).
 *
 * It starts the moment both sides are done, and its end is one instant written
 * to state (`deadlineAt`), so a restart, a reload or a change of mind never
 * moves it. Pausing the challenge shifts it like any other future instant.
 */
export const RYO_CONFRONTATION_PHASE = 'confronting';
export const RYO_CONFRONTATION_SECONDS = 8;
/** «ثابت»: the reader stands by it, and the reveal comes at once. */
export const RYO_LOCK_READ_COMMAND = 'lock-ryo-read';
/** «غيّرت رأيي»: names the read it changes *to*, so a double press is one. */
export const RYO_CHANGE_READ_COMMAND = 'change-ryo-read';
/** The eight seconds ran out. Issued by the scheduler only. */
export const RYO_END_CONFRONTATION_COMMAND = 'end-ryo-confrontation';
/** The event both endings record; the session layer settles the item on it. */
export const RYO_CONFRONTATION_ENDED_EVENT = 'ryo-confrontation-ended';

export type RyoRead = 'steal' | 'trust';
/** «أعرفها» / «بهبد»: what the answerer admits, shown only at the reveal. */
export type RyoSecret = 'know' | 'guess';

export const isRyoRead = (value: unknown): value is RyoRead =>
  value === 'steal' || value === 'trust';
const isRyoSecret = (value: unknown): value is RyoSecret =>
  value === 'know' || value === 'guess';

/** The `SafeQuestionMedia.type` value that denotes playable audio. */
const AUDIO_MEDIA_KIND = 'audio';
/** The `SafeQuestionClip.type` value: a clip shown before the question. */
const VIDEO_MEDIA_KIND = 'video';

/** Replay is a presentation signal; these are the only fields it writes. */
interface RyoReplayState {
  /** Monotonic per item, so a client can drop a duplicate or stale signal. */
  audioReplaySequence: number;
  /** When the accepted replay was authorised. The cooldown reads this. */
  audioReplayAt: string;
  /** The item the signal belongs to. */
  audioReplayItemIndex: number;
}

/** One item's media exactly as the launcher stored it: the ContentItem's own. */
function storedItemMedia(
  runtimeState: GameplayModeState,
  itemIndex: number,
): ContentItemMedia | null {
  try {
    const items = parse<{ media?: ContentItemMedia | null }[]>(
      runtimeState.itemsJson,
      'items',
    );
    return items[itemIndex]?.media ?? null;
  } catch {
    return null;
  }
}

/**
 * Whether this item's question carries playable audio.
 *
 * Through the same narrowing the prompt uses, so a clip the screen would be
 * given to play is always a clip the barrier waits for and replay repeats.
 */
export function ryoItemHasAudio(
  runtimeState: GameplayModeState,
  itemIndex: number,
): boolean {
  return ryoItemAudioUrl(runtimeState, itemIndex) !== undefined;
}

/**
 * The audio URL of one item, for the shared screen to buffer before the clock
 * starts.
 *
 * This is the *only* thing projected through the readiness barrier, and only to
 * the shared surface. A barrier that hides the clip it is asking the screen to
 * be ready for is readiness in name only: the screen would acknowledge, the
 * deadline would anchor, and the buffering would start afterwards — which is
 * exactly the unfairness the barrier exists to remove. No prompt, no options,
 * no answer travels with it.
 */
export function ryoItemAudioUrl(
  runtimeState: GameplayModeState,
  itemIndex: number,
): string | undefined {
  const media = toSafeQuestionMedia(storedItemMedia(runtimeState, itemIndex));
  // Compared against a named constant rather than a quoted literal: the mode
  // registry guard scans plugin sources for `type === '...'` to find command
  // declarations, and a media-kind check written that way reads as one.
  return media?.type === AUDIO_MEDIA_KIND ? media.url : undefined;
}

/**
 * One item's video clip, or `undefined` when it has none it could play.
 *
 * Reads the stored ContentItem shape the launcher writes into `itemsJson`,
 * through the same narrowing the prompt uses, so the clip the barrier waits
 * for, the clip the clock waits for and the clip on screen are one clip.
 */
export function ryoItemVideo(
  runtimeState: GameplayModeState,
  itemIndex: number,
): SafeQuestionClip | undefined {
  return (
    toSafeQuestionClip(storedItemMedia(runtimeState, itemIndex)) ?? undefined
  );
}

/** Whether the item *is* a clip: what the barrier guards and replay repeats. */
function ryoItemHasClip(
  runtimeState: GameplayModeState,
  itemIndex: number,
): boolean {
  return (
    ryoItemHasAudio(runtimeState, itemIndex) ||
    ryoItemVideo(runtimeState, itemIndex) !== undefined
  );
}

/**
 * The two authoritative team actions one RYO item opens, simultaneously.
 *
 * Both are live at once and neither can see the other — that blind simultaneity
 * is the mechanic. What changed is only *who* on each team may act: one named
 * answerer and one named decision-maker, instead of whoever's phone was fastest.
 */
export const RYO_ANSWER_ACTION = 'ryo.answer';
export const RYO_DECISION_ACTION = 'ryo.decision';

/**
 * Opens the next item's two actions and advances both teams' rotations.
 *
 * Every team acts exactly once per item, so both rotations move on every item:
 * with two players per team that produces A1/B1, then A2/B2, then A1/B1 again.
 */
export function openRyoItemAssignments(input: {
  state: TeamActionAssignmentState;
  answeringTeamId: string;
  opposingTeamId: string;
  participants: readonly EligibleParticipant[];
  now: Date;
}): {
  state: TeamActionAssignmentState;
  answererParticipantId: string;
  deciderParticipantId: string;
} {
  const answer = assignNextTeamActionOrHold(input.state, {
    teamId: input.answeringTeamId,
    action: RYO_ANSWER_ACTION,
    participants: input.participants,
    now: input.now,
  });
  const decision = assignNextTeamActionOrHold(answer.state, {
    teamId: input.opposingTeamId,
    action: RYO_DECISION_ACTION,
    now: input.now,
    participants: input.participants,
  });
  return {
    state: decision.state,
    answererParticipantId: answer.assignment.participantId,
    deciderParticipantId: decision.assignment.participantId,
  };
}

export function ryoAssignments(
  state: GameplayModeState,
): TeamActionAssignmentState {
  return parseTeamActionAssignments(state.teamActionJson);
}

export function withRyoAssignments(
  state: GameplayModeState,
  assignments: TeamActionAssignmentState,
): GameplayModeState {
  return {
    ...state,
    teamActionJson: serializeTeamActionAssignments(assignments),
  };
}

export function ryoAssignedParticipants(state: GameplayModeState): {
  answererParticipantId: string;
  deciderParticipantId: string;
} {
  const assignments = ryoAssignments(state);
  return {
    answererParticipantId:
      assignmentFor(assignments, RYO_ANSWER_ACTION)?.participantId ?? '',
    deciderParticipantId:
      assignmentFor(assignments, RYO_DECISION_ACTION)?.participantId ?? '',
  };
}

export function ryoAnsweringTeam(
  teamIds: string[],
  startingTeamId: string,
  itemIndex: number,
): string {
  return teamIds[(teamIds.indexOf(startingTeamId) + itemIndex) % 2];
}

/**
 * Who moves the room past a held reveal from their phone.
 *
 * The team that just answered navigates: its captain while the captain is
 * connected, otherwise whoever holds that team's `ryo.answer` turn, if they are
 * connected. Nobody else on either team. The host keeps «السؤال N» on the
 * shared screen regardless, and the deadline scheduler still moves on by
 * itself when the hold ends — so `undefined` (nobody here to navigate) costs
 * the room only the wait.
 *
 * Read by the authorization check and by the snapshot, so the button a phone
 * is shown and the press the server accepts can never disagree.
 */
export interface RyoNavigator {
  teamId: string;
  participantId: string;
  isCaptain: boolean;
}

export function ryoNavigator(input: {
  runtimeState: GameplayModeState;
  roundState: GameplayModeState;
  participants: readonly EligibleParticipant[];
  /** The session's lobby captains, for a rotation built without one. */
  captains?: Readonly<Record<string, string | undefined>>;
}): RyoNavigator | undefined {
  if (input.runtimeState.phase !== RYO_REVEAL_PHASE) return undefined;
  const teamId = input.roundState.answeringTeamId;
  if (typeof teamId !== 'string' || !teamId) return undefined;
  const here = (participantId: string | undefined): participantId is string =>
    Boolean(participantId) &&
    input.participants.some(
      (participant) =>
        participant.participantId === participantId &&
        participant.teamId === teamId &&
        participant.connected,
    );
  let assignments: TeamActionAssignmentState | undefined;
  try {
    assignments = ryoAssignments(input.runtimeState);
  } catch {
    assignments = undefined;
  }
  const captainId =
    assignments?.rotations.find((rotation) => rotation.teamId === teamId)
      ?.captainId ?? input.captains?.[teamId];
  if (here(captainId)) {
    return { teamId, participantId: captainId, isCaptain: true };
  }
  const holder = assignments
    ? assignmentFor(assignments, RYO_ANSWER_ACTION)
    : undefined;
  if (holder && holder.teamId === teamId && here(holder.participantId)) {
    return { teamId, participantId: holder.participantId, isCaptain: false };
  }
  return undefined;
}

/**
 * The authored text of a chosen option, not its id.
 *
 * Falls back to the id only when the option can no longer be found — a recap
 * that says something odd is still better than one that says nothing at all.
 */
function optionLabel(item: { options?: unknown }, optionId: string): string {
  const options = Array.isArray(item.options) ? item.options : [];
  const match = options.find(
    (option): option is { id: string; label?: unknown } =>
      !!option &&
      typeof option === 'object' &&
      String((option as { id?: unknown }).id) === optionId,
  );
  const label = match?.label;
  if (typeof label === 'string' && label.trim()) return label.trim();
  if (label && typeof label === 'object') {
    const authored = label as Record<string, unknown>;
    for (const value of [
      authored.ar,
      authored.en,
      ...Object.values(authored),
    ]) {
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return optionId;
}

function parse<T>(value: unknown, label: string): T {
  if (typeof value !== 'string')
    throw new LiveSessionDomainError(
      'INVALID_RYO_STATE',
      `${label} is missing`,
    );
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new LiveSessionDomainError(
      'INVALID_RYO_STATE',
      `${label} is invalid`,
    );
  }
}

/**
 * When the last resolved item resolved, as the reveal card times itself.
 *
 * The record says so itself (`resolvedAt`), because an item can score nothing
 * and then has no event to read an instant from. A record from before that field
 * existed is read from the event it always had. `undefined` when nothing has resolved yet or the record is unreadable.
 */
function ryoLastResolvedAt(state: GameplayModeState): string | undefined {
  try {
    const results = JSON.parse(String(state.resultsJson ?? '[]')) as unknown;
    if (!Array.isArray(results) || results.length === 0) return undefined;
    const latest = results[results.length - 1] as {
      resolvedAt?: unknown;
      scoreEventJson?: unknown;
    };
    if (typeof latest?.resolvedAt === 'string') return latest.resolvedAt;
    if (typeof latest?.scoreEventJson !== 'string') return undefined;
    const event = JSON.parse(latest.scoreEventJson) as { createdAt?: unknown };
    return typeof event?.createdAt === 'string' ? event.createdAt : undefined;
  } catch {
    return undefined;
  }
}

/**
 * What one item's score events moved, per team, for the reveal and the recap.
 *
 * Display only: summed from the events the payoff rule already minted, never
 * re-derived. Both teams are always present, at 0 when the item moved nothing
 * for them, so a surface can tell "no point" from "not reported". Flat fields,
 * because an outcome payload carries only primitives.
 */
export function ryoItemPoints(
  events: readonly Record<string, unknown>[],
  answeringTeamId: string,
  opposingTeamId: string,
): {
  answeringTeamPoints: number;
  opposingTeamPoints: number;
  pointsByTeamJson: string;
} {
  const byTeam: Record<string, number> = {
    [answeringTeamId]: 0,
    [opposingTeamId]: 0,
  };
  for (const event of events) {
    if (typeof event.teamId !== 'string') continue;
    const delta = typeof event.delta === 'number' ? event.delta : 0;
    byTeam[event.teamId] = (byTeam[event.teamId] ?? 0) + delta;
  }
  return {
    answeringTeamPoints: byTeam[answeringTeamId] ?? 0,
    opposingTeamPoints: byTeam[opposingTeamId] ?? 0,
    pointsByTeamJson: JSON.stringify(byTeam),
  };
}

export function advanceRyoChallengeState(
  state: GameplayModeState,
  scoreEvent: Record<string, unknown> | Record<string, unknown>[],
  result: GameplayModeState,
): GameplayModeState {
  // An item mints one event, or none when nobody acted. A challenge that began
  // under the earlier rule may hold two from one item; every one is kept.
  const minted = Array.isArray(scoreEvent) ? scoreEvent : [scoreEvent];
  const events = parse<Record<string, unknown>[]>(
    state.scoreEventsJson ?? '[]',
    'score events',
  );
  const results = parse<GameplayModeState[]>(
    state.resultsJson ?? '[]',
    'results',
  );
  events.push(...minted);
  results.push({
    ...result,
    // The first event under its old name, for readers that expect exactly one.
    // Absent when the item scored nothing.
    ...(minted.length ? { scoreEventJson: JSON.stringify(minted[0]) } : {}),
    itemScoreEventsJson: JSON.stringify(minted),
  });
  const currentItemIndex = Number(state.currentItemIndex ?? 0) + 1;
  return validateRuntime({
    ...state,
    currentItemIndex,
    scoreEventsJson: JSON.stringify(events),
    resultsJson: JSON.stringify(results),
    phase: currentItemIndex === 3 ? 'completed' : 'between_items',
  });
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const items = parse<unknown[]>(state.itemsJson, 'items');
  const teams = parse<string[]>(state.teamIdsJson, 'teams');
  if (
    items.length !== 3 ||
    teams.length !== 2 ||
    new Set(teams).size !== 2 ||
    typeof state.startingTeamId !== 'string'
  ) {
    throw new LiveSessionDomainError(
      'INVALID_RYO_STATE',
      'RYO requires exactly three items and two distinct teams',
    );
  }
  // Without a readable rotation nobody is authorised, so the runtime is invalid
  // rather than open to whoever submits first.
  parseTeamActionAssignments(state.teamActionJson);
  return {
    ...state,
    itemsJson: JSON.stringify(items),
    teamIdsJson: JSON.stringify(teams),
  };
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !['collecting', RYO_CONFRONTATION_PHASE, 'resolved', 'completed'].includes(
      String(state.phase),
    ) ||
    typeof state.itemIndex !== 'number' ||
    typeof state.answeringTeamId !== 'string' ||
    typeof state.opposingTeamId !== 'string'
  ) {
    throw new LiveSessionDomainError(
      'INVALID_RYO_STATE',
      'RYO round ownership is incomplete',
    );
  }
  return state;
}

function submission(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    payload.kind === 'decision' &&
    (payload.decision === 'steal' || payload.decision === 'trust')
  )
    return { kind: 'decision', decision: payload.decision };
  if (
    payload.kind === 'answer' &&
    payload.mode === 'multiple_choice' &&
    typeof payload.optionId === 'string' &&
    payload.optionId
  )
    return {
      kind: 'answer',
      mode: 'multiple_choice',
      optionId: payload.optionId,
      // Absent from a phone still on the page it loaded before the secret
      // existed: the answer counts and the secret reads «بدون اعتراف!».
      ...(isRyoSecret(payload.secret) ? { secret: payload.secret } : {}),
    };
  if (
    payload.kind === 'answer' &&
    payload.mode === 'closest' &&
    typeof payload.value === 'number' &&
    Number.isFinite(payload.value)
  )
    return { kind: 'answer', mode: 'closest', value: payload.value };
  throw new LiveSessionDomainError(
    'INVALID_RYO_SUBMISSION',
    'Choose a valid answer or opponent decision',
  );
}

/**
 * Both halves of the RYO authority check, in the order that produces the most
 * honest refusal: wrong team first, then right team but not the assigned player.
 * A hidden button is never the security boundary — this is.
 */
function actorSubmission(
  payload: GameplayCommandPayload,
  actor: InteractionActorProjection,
  prompt: GameplayPromptState,
  runtimeState: GameplayModeState,
) {
  const valid = submission(payload);
  const answering = prompt.internalPayload.answeringTeamId;
  const opposing = prompt.internalPayload.opposingTeamId;
  if (
    (valid.kind === 'answer' && actor.teamId !== answering) ||
    (valid.kind === 'decision' && actor.teamId !== opposing)
  ) {
    throw new LiveSessionDomainError(
      'RYO_WRONG_SIDE',
      'This action is not available to your team',
    );
  }
  // From the runtime, not the prompt: a disconnect handoff moves the assignment
  // while the item is still open, and the prompt still names whoever left.
  const current = ryoAssignedParticipants(runtimeState);
  const assigned =
    valid.kind === 'answer'
      ? current.answererParticipantId
      : current.deciderParticipantId;
  if (assigned && actor.participantId !== assigned) {
    throw new LiveSessionDomainError(
      'RYO_NOT_ASSIGNED_PARTICIPANT',
      'Only the assigned player may take this action for the team',
    );
  }
  if (
    valid.kind === 'answer' &&
    valid.mode === 'multiple_choice' &&
    !ryoOptionExists(prompt, String(valid.optionId))
  ) {
    throw new LiveSessionDomainError(
      'INVALID_RYO_SUBMISSION',
      'The chosen option does not belong to this question',
    );
  }
  return valid;
}

/** Whether the question in play offers this option. */
export function ryoOptionExists(
  prompt: Pick<GameplayPromptState, 'internalPayload'>,
  optionId: string,
): boolean {
  if (typeof prompt.internalPayload.itemJson !== 'string') return true;
  const item = parse<{ options?: unknown }>(
    prompt.internalPayload.itemJson,
    'item',
  );
  return (
    Array.isArray(item.options) &&
    item.options.some(
      (option: unknown) =>
        String((option as { id?: unknown } | null)?.id) === optionId,
    )
  );
}

/**
 * The reader's two presses during the confrontation, and its end.
 *
 * None of them scores anything here. An ending returns the state untouched
 * under `RYO_CONFRONTATION_ENDED_EVENT`, and the session layer settles the item
 * in the same transaction; the guard on the runtime revision is what makes a
 * press that races the clock, or another press, lose cleanly.
 */
function handleRyoConfrontation(
  context: GameplayPluginContext,
  command: {
    type: string;
    payload: GameplayCommandPayload;
    runtimeState: GameplayModeState;
    roundState: GameplayModeState;
  },
): GameplayCommandResult {
  const runtimeState = validateRuntime(command.runtimeState ?? {});
  const roundState = validateRound(command.roundState ?? {});
  const endsAt = Date.parse(String(runtimeState.deadlineAt ?? ''));
  const now = (context.now ?? new Date()).getTime();
  if (
    runtimeState.phase !== RYO_CONFRONTATION_PHASE ||
    !Number.isFinite(endsAt)
  ) {
    throw new LiveSessionDomainError(
      'RYO_CONFRONTATION_OVER',
      'There is no confrontation to act in',
    );
  }
  const ended = {
    runtimeState,
    roundState,
    eventType: RYO_CONFRONTATION_ENDED_EVENT,
    eventPayload: { itemIndex: Number(roundState.itemIndex) },
    effects: [],
  };
  if (command.type === RYO_END_CONFRONTATION_COMMAND) {
    if (now < endsAt) {
      throw new LiveSessionDomainError(
        'RYO_CONFRONTATION_RUNNING',
        'The confrontation has not run out yet',
      );
    }
    return ended;
  }
  const { deciderParticipantId } = ryoAssignedParticipants(runtimeState);
  if (
    !context.submitterParticipantId ||
    context.submitterParticipantId !== deciderParticipantId
  ) {
    throw new LiveSessionDomainError(
      'RYO_NOT_ASSIGNED_PARTICIPANT',
      'Only the assigned player may take this action for the team',
    );
  }
  // The last instant belongs to the clock: whoever reads the stored end agrees.
  if (now >= endsAt) {
    throw new LiveSessionDomainError(
      'RYO_CONFRONTATION_OVER',
      'The confrontation has already ended',
    );
  }
  if (command.type === RYO_LOCK_READ_COMMAND) return ended;
  const read = command.payload.decision as RyoRead;
  const changed = read !== runtimeState.confrontationRead;
  return {
    runtimeState: {
      ...runtimeState,
      ...(changed
        ? {
            confrontationRead: read,
            confrontationReadChanged: true,
            confrontationReaderId: context.submitterParticipantId,
          }
        : {}),
    },
    roundState,
    eventType: 'ryo-read-changed',
    eventPayload: { itemIndex: Number(roundState.itemIndex) },
    effects: [],
  };
}

/**
 * Moves past the reveal the runtime is holding: the next item, or the end.
 *
 * Refused outside the hold, so a late host press racing the scheduler (or the
 * other way round) changes nothing the second time. The item itself is opened
 * by the session layer from `nextInteraction`, through this plugin's own
 * `preparePrompt`, in the same transaction.
 */
function advanceRyoPastReveal(
  context: GameplayPluginContext,
  command: { runtimeState: GameplayModeState; roundState: GameplayModeState },
): GameplayCommandResult {
  const runtimeState = validateRuntime(command.runtimeState ?? {});
  if (runtimeState.phase !== RYO_REVEAL_PHASE) {
    throw new LiveSessionDomainError(
      'RYO_ADVANCE_UNAVAILABLE',
      'There is no reveal to move past',
    );
  }
  const round = (command.roundState ?? {}) as GameplayModeState;
  const nextIndex = Number(runtimeState.currentItemIndex ?? 0);
  const { deadlineAt: _held, ...released } = runtimeState;
  void _held;
  if (nextIndex >= 3) {
    return {
      runtimeState: { ...released, phase: 'completed' },
      roundState: validateRound({ ...round, phase: 'completed' }),
      eventType: 'ryo-reveal-finished',
      eventPayload: { itemIndex: nextIndex - 1 },
      effects: [],
    };
  }
  const teams = parse<string[]>(runtimeState.teamIdsJson, 'teams');
  const items = parse<Record<string, unknown>[]>(
    runtimeState.itemsJson,
    'items',
  );
  const answeringTeamId = ryoAnsweringTeam(
    teams,
    String(runtimeState.startingTeamId),
    nextIndex,
  );
  const opposingTeamId = teams.find((id) => id !== answeringTeamId)!;
  // Both teams act once per item, so both rotations advance here — and a
  // player who has since disconnected is skipped rather than left holding an
  // action nobody can take.
  const opened = openRyoItemAssignments({
    state: ryoAssignments(runtimeState),
    answeringTeamId,
    opposingTeamId,
    participants: context.eligibleParticipants ?? [],
    now: context.now ?? new Date(),
  });
  const advanced = withRyoAssignments(
    { ...released, phase: 'collecting' },
    opened.state,
  );
  // Fair-start for a clip item: the clip starts buffering only once the
  // screen has it, so the item is held until its surfaces acknowledge. A text
  // item has everything in the snapshot that opens it and opens at once.
  const awaitingClip = ryoItemHasClip(advanced, nextIndex);
  return {
    runtimeState: advanced,
    roundState: {
      phase: 'collecting',
      itemIndex: nextIndex,
      answeringTeamId,
      opposingTeamId,
      answererParticipantId: opened.answererParticipantId,
      deciderParticipantId: opened.deciderParticipantId,
    },
    eventType: 'ryo-item-advanced',
    eventPayload: { itemIndex: nextIndex },
    effects: [],
    prepareNextPresentation: awaitingClip,
    nextInteraction: {
      activeTeamId: answeringTeamId,
      activeParticipantId: opened.answererParticipantId,
      awaitingPresentationActivation: awaitingClip,
      input: {
        itemJson: JSON.stringify({ ...items[nextIndex], itemIndex: nextIndex }),
        opposingTeamId,
        answererParticipantId: opened.answererParticipantId,
        deciderParticipantId: opened.deciderParticipantId,
      },
    },
  };
}

export const RYO_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: RYO_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  /**
   * The item being answered right now, by the round's own index.
   *
   * `itemsJson` carries the content engine's id on every item, so the opinion a
   * player gives lands on the question they actually saw rather than on
   * whatever the runtime has moved to since.
   */
  contentItemIds: (runtimeState) => {
    try {
      const items = parse<{ id?: string }[]>(runtimeState.itemsJson, 'items');
      return items
        .map((item) => item?.id)
        .filter((id): id is string => typeof id === 'string' && Boolean(id));
    } catch {
      return [];
    }
  },
  currentContentItemId: (runtimeState, roundState) => {
    try {
      const items = parse<{ id?: string }[]>(runtimeState.itemsJson, 'items');
      const index = Number(roundState.itemIndex);
      if (!Number.isInteger(index) || index < 0) return undefined;
      const id = items[index]?.id;
      return typeof id === 'string' && id ? id : undefined;
    } catch {
      // A malformed runtime must not break the snapshot every surface reads.
      return undefined;
    }
  },
  // The answering window lives on the interaction prompt (`RYO_TIMER_SECONDS`)
  // and is enforced without being declared. What is declared is the *reveal*
  // hold between items: while the runtime sits in `between_items` its
  // `deadlineAt` is the moment play moves on by itself. Outside that phase the
  // field is absent, so the interaction's own deadline is the one armed.
  deadline: {
    source: 'runtime-state',
    commandType: 'advance-ryo-item',
    activePhases: [RYO_REVEAL_PHASE],
    commandTypeByPhase: {
      [RYO_CONFRONTATION_PHASE]: 'end-ryo-confrontation',
    },
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState(context) {
    const runtime = validateRuntime(context.runtimeState ?? {});
    const teams = parse<string[]>(runtime.teamIdsJson, 'teams');
    const itemIndex = Number(runtime.currentItemIndex ?? 0);
    const starting = String(runtime.startingTeamId);
    const answeringTeamId = ryoAnsweringTeam(teams, starting, itemIndex);
    return validateRound({
      phase: 'collecting',
      itemIndex,
      answeringTeamId,
      opposingTeamId: teams.find((id) => id !== answeringTeamId) ?? '',
    });
  },
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  /**
   * The mode commands.
   *
   * Answers and first reads are *interaction submissions*, not mode commands —
   * they are collected blind. The reader's two presses in the confrontation are
   * mode commands, because by then the read is public. Replay is neither: it
   * changes nothing that is scored, so putting it on the mode-command path
   * keeps the submission set exactly as it was. Advancing past a reveal is the
   * host's, the answering team's navigator's (see `ryoNavigator`), or — when
   * the hold ends — the scheduler's under the host's identity.
   */
  command: (type) =>
    type === 'lock-ryo-read'
      ? {
          type,
          authorization: 'connected-player',
          allowedRoundStatuses: ['active'],
          validatePayload: () => ({}),
        }
      : type === 'change-ryo-read'
        ? {
            type,
            authorization: 'connected-player',
            allowedRoundStatuses: ['active'],
            validatePayload: (payload) => {
              const decision = (payload as { decision?: unknown })?.decision;
              if (!isRyoRead(decision)) {
                throw new LiveSessionDomainError(
                  'INVALID_GAMEPLAY_COMMAND',
                  'A changed read must name what it changes to',
                );
              }
              return { decision };
            },
          }
        : type === 'end-ryo-confrontation'
          ? {
              type,
              authorization: 'internal',
              allowedRoundStatuses: ['active'],
              validatePayload: () => ({}),
            }
          : type === 'advance-ryo-item'
            ? {
                type,
                // The host's «السؤال N», the scheduler when the hold ends (as the
                // host), or the answering team's navigator from their phone.
                authorization: 'controller-or-ryo-navigator',
                allowedRoundStatuses: ['active'],
                validatePayload: () => ({}),
              }
            : type === 'request-ryo-replay'
              ? {
                  type,
                  authorization: 'controller-or-connected-player',
                  allowedRoundStatuses: ['active'],
                  validatePayload: (payload) => {
                    const value = payload as { itemIndex?: unknown };
                    if (
                      typeof value?.itemIndex !== 'number' ||
                      !Number.isInteger(value.itemIndex) ||
                      value.itemIndex < 0
                    ) {
                      throw new LiveSessionDomainError(
                        'INVALID_GAMEPLAY_COMMAND',
                        'A replay request must name the item it is replaying',
                      );
                    }
                    return { itemIndex: value.itemIndex };
                  },
                }
              : undefined,
  /**
   * Authorise one replay of the current clip.
   *
   * Writes three presentation fields and nothing else. It does not touch
   * `phase`, `itemIndex`, team ownership, submissions, the score or any clock,
   * and it never calls the activation path — a replay is a message to the
   * shared screen, not a lifecycle event.
   */
  handleCommand(context, command) {
    if (command.type === RYO_ADVANCE_COMMAND) {
      return advanceRyoPastReveal(context, command);
    }
    if (
      command.type === RYO_LOCK_READ_COMMAND ||
      command.type === RYO_CHANGE_READ_COMMAND ||
      command.type === RYO_END_CONFRONTATION_COMMAND
    ) {
      return handleRyoConfrontation(context, command);
    }
    if (command.type !== 'request-ryo-replay') {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'RYO uses blind interaction submissions',
      );
    }
    // Read the phase before `validateRound`, which only admits the phases a
    // *resolution* can occur in. An `intro` or `between_items` round is a
    // legitimate state to ask from and an illegitimate one to replay in, so it
    // deserves the specific refusal rather than a shape error.
    const round = (command.roundState ?? {}) as GameplayModeState;
    const requested = (command.payload as { itemIndex: number }).itemIndex;
    const itemIndex = Number(round.itemIndex);
    const now = context.now ?? new Date();

    // An item still behind its readiness barrier is not being presented, so
    // there is nothing to replay. Accepting one would also burn the shared
    // cooldown before the question had opened, leaving the first real request
    // refused.
    if (
      context.awaitingPresentationActivation ||
      round.phase !== 'collecting'
    ) {
      throw new LiveSessionDomainError(
        'RYO_REPLAY_UNAVAILABLE',
        'Audio replay is only available while the item is open',
      );
    }
    if (requested !== itemIndex) {
      // A request that arrived after the question moved on would otherwise
      // restart the *next* clip.
      throw new LiveSessionDomainError(
        'RYO_REPLAY_STALE_ITEM',
        'The replay request targets an item that is no longer active',
      );
    }
    const runtimeState = validateRuntime(command.runtimeState ?? {});
    // A video has its first run before the question opens; a replay then would
    // restart it under a clock that is already counting on its end.
    if (
      ryoItemVideo(runtimeState, itemIndex) &&
      context.interactionVisibleFrom &&
      now.getTime() < context.interactionVisibleFrom.getTime()
    ) {
      throw new LiveSessionDomainError(
        'RYO_REPLAY_UNAVAILABLE',
        'The clip is still having its first run',
      );
    }
    if (!ryoItemHasClip(runtimeState, itemIndex)) {
      throw new LiveSessionDomainError(
        'RYO_REPLAY_NO_AUDIO',
        'This question has no clip to replay',
      );
    }
    if (
      context.interactionDeadlineAt &&
      now.getTime() >= context.interactionDeadlineAt.getTime()
    ) {
      throw new LiveSessionDomainError(
        'RYO_REPLAY_WINDOW_CLOSED',
        'The answering window has closed',
      );
    }

    const previousAt = round.audioReplayAt
      ? Date.parse(String(round.audioReplayAt))
      : undefined;
    const sameItem = Number(round.audioReplayItemIndex) === itemIndex;
    if (
      sameItem &&
      previousAt !== undefined &&
      Number.isFinite(previousAt) &&
      now.getTime() - previousAt < RYO_REPLAY_COOLDOWN_SECONDS * 1000
    ) {
      // Rejected before anything is written, so a refused request mutates no
      // state and broadcasts nothing.
      throw new LiveSessionDomainError(
        'RYO_REPLAY_COOLDOWN',
        'The clip was replayed a moment ago; wait before asking again',
      );
    }

    const replay: RyoReplayState = {
      audioReplaySequence:
        (sameItem ? Number(round.audioReplaySequence ?? 0) : 0) + 1,
      audioReplayAt: now.toISOString(),
      audioReplayItemIndex: itemIndex,
    };
    return {
      // Validated only once the replay is authorised, so the shape contract is
      // still enforced on everything that is written back.
      runtimeState,
      roundState: validateRound({ ...round, ...replay }),
      eventType: 'ryo-audio-replay',
      // Presentation identity and ordering only: which item, and which replay
      // of it. No answer, no media metadata, no participant identity.
      eventPayload: { ...replay },
      effects: [],
    };
  },
  /**
   * The prompts a team has actually been shown.
   *
   * Keyed on the **round's** `itemIndex` rather than the runtime's
   * `currentItemIndex`: the runtime counter increments the moment an item
   * resolves, so between items it already names an item nobody has seen. The
   * round is the item in play.
   *
   * A completed runtime has no round left. There the counter is exactly how
   * many items were resolved, and every resolved item was shown.
   *
   * Burned at presentation, not at reveal — once the prompt has been read, the
   * item is spent whatever happens next. Both teams see one prompt, and the
   * private halves of an RYO decision are two views of one ContentItem, so this
   * is one exposure.
   */
  presentedContentItemIds({ runtimeState, roundState }) {
    if (typeof runtimeState.itemsJson !== 'string') return [];
    let items: Array<{ id?: unknown }> = [];
    try {
      const parsed: unknown = JSON.parse(runtimeState.itemsJson);
      if (!Array.isArray(parsed)) return [];
      items = parsed as Array<{ id?: unknown }>;
    } catch {
      return [];
    }
    const shown =
      roundState.itemIndex === undefined
        ? Number(runtimeState.currentItemIndex ?? 0)
        : Number(roundState.itemIndex) + 1;
    if (!Number.isInteger(shown) || shown < 1) return [];
    return items
      .slice(0, Math.min(shown, items.length))
      .map((item) => String(item?.id ?? ''))
      .filter(Boolean);
  },
  projectRuntimeState(state) {
    const valid = validateRuntime(state);
    return {
      challengeId: valid.challengeId,
      worldId: valid.worldId,
      slotKey: valid.slotKey,
      currentItemIndex: valid.currentItemIndex ?? 0,
      startingTeamId: valid.startingTeamId,
      phase: valid.phase ?? 'intro',
      // When a held reveal moves on by itself, so the host's «التالي» can
      // show how long is left. Present only while the reveal is held.
      ...(valid.phase === RYO_REVEAL_PHASE &&
      typeof valid.deadlineAt === 'string'
        ? { revealEndsAt: valid.deadlineAt }
        : {}),
      // The reader's word becomes public here and not a moment earlier. The
      // answer and the secret still are not: they arrive with the outcome.
      ...(valid.phase === RYO_CONFRONTATION_PHASE
        ? {
            confrontationEndsAt: String(valid.deadlineAt ?? ''),
            confrontationRead: String(valid.confrontationRead ?? ''),
            confrontationReadChanged: valid.confrontationReadChanged === true,
          }
        : {}),
      scoreEventsJson: valid.scoreEventsJson ?? '[]',
      resultsJson: valid.resultsJson ?? '[]',
      // The cooldown the server actually enforces, published so a client can
      // show how long is left without hardcoding a second copy of the rule.
      // The authority is still `handleCommand`: this only lets the UI agree
      // with it, and a client that ignores it is refused exactly as before.
      audioReplayCooldownSeconds: RYO_REPLAY_COOLDOWN_SECONDS,
      // Who is authoritative right now, from the same state the submission
      // check reads. The prompt carries these too, but a prompt is a snapshot:
      // after a disconnect handoff it still names whoever left, so a phone that
      // trusted it would show its controls to the wrong player.
      ...ryoAssignedParticipants(valid),
    };
  },
  /**
   * Named field by field, like the runtime projection above: whatever a later
   * change writes to the round stays on the server until it is listed here.
   */
  projectRoundState(state) {
    const valid = validateRound(state);
    const projected: GameplayModeState = {};
    for (const field of [
      'phase',
      'itemIndex',
      'answeringTeamId',
      'opposingTeamId',
      'answererParticipantId',
      'deciderParticipantId',
      'audioReplaySequence',
      'audioReplayAt',
      'audioReplayItemIndex',
    ]) {
      if (valid[field] !== undefined) projected[field] = valid[field];
    }
    return projected;
  },
  /**
   * Fair-start: the three surfaces that must acknowledge before RYO presents.
   *
   * The shared screen (controller), the assigned answerer, and the assigned
   * decider all have to be mounted and ready, or the first item would burn its
   * clock while one surface was still cold-starting. Only the *capability* is
   * safe to project; the participant bindings stay server-side and are derived
   * from the current assignments (which a disconnect handoff may have changed).
   *
   * Scope boundary: only the *initial* RYO item holds this barrier. Once the
   * runtime has activated, subsequent items keep the canonical RYO lifecycle —
   * prepare and open immediately with a deadline — so this barrier applies only
   * while `presentationActivatedAt` is still absent.
   */
  requiredPresentationSurfaces({ runtimeState }) {
    const current = ryoAssignedParticipants(validateRuntime(runtimeState));
    if (!current.answererParticipantId || !current.deciderParticipantId) {
      return undefined;
    }
    return [
      { capability: 'shared' },
      {
        capability: 'answering',
        participantId: current.answererParticipantId,
      },
      {
        capability: 'decision',
        participantId: current.deciderParticipantId,
      },
    ];
  },
  /**
   * What a timed-out barrier means for اقرأ خصمك: it depends on the item.
   *
   * A text item has everything it needs in the snapshot that opens it, so a
   * late surface costs the room nothing but its own loading and activating is
   * right. An audio or video item does not: the question *is* the clip. Starting a
   * ten-second blind window on audio nobody can hear is not a harder question,
   * it is an unanswerable one — and both teams are scored on it, so it is also
   * unfair in a way that cannot be undone afterwards. So the clock stays
   * stopped and the host is shown why.
   */
  presentationTimeoutPolicy({ runtimeState }) {
    try {
      const index = Number(validateRuntime(runtimeState).currentItemIndex ?? 0);
      return ryoItemHasClip(runtimeState, index) ? 'fail' : 'activate';
    } catch {
      // An unreadable runtime is not a reason to refuse to start; the mechanic's
      // own validation will refuse it on its own path and say so properly.
      return 'activate';
    }
  },
  /**
   * At activation, open the held first item and anchor its clock to now.
   *
   * The first interaction was prepared without being opened and without a
   * deadline, so the barrier held it. Activation re-presents it: open it and set
   * `visibleFrom`/`deadlineAt` to activation time + the configured window. The
   * runtime applies this in the same authoritative transaction as
   * `presentationActivatedAt`, so the playable window starts exactly at
   * activation.
   *
   * An audio item after the first is held the same way, and its surfaces can
   * acknowledge while the previous item's reveal card is still up. Its window
   * then starts when that card comes down, so the beat is never charged to it.
   *
   * A video clip has the screen to itself first: the question becomes visible,
   * and its window starts, when the clip has run. The server states that instant
   * up front instead of waiting to be told the clip ended, so a clip that stalls
   * or a screen that reloads can never hold the match.
   */
  activatePresentation(_state, now, context) {
    // The first question of the challenge opens behind the one-time count, and
    // its window starts when the count ends. The initial activation is always
    // item 0; a recurring one (a later audio item) never counts.
    const clip = ryoItemVideo(_state, Number(_state.currentItemIndex ?? 0));
    const clipMs = clip ? clip.durationMs + RYO_CLIP_TAIL_MS : 0;
    const counted =
      context?.presentationKind !== 'recurring' &&
      Number(_state.currentItemIndex ?? 0) === 0 &&
      ryoLastResolvedAt(_state) === undefined;
    if (counted) {
      const visibleFrom = new Date(
        now.getTime() + RYO_COUNT_LEAD_MS + RYO_COUNTDOWN_MS + clipMs,
      );
      return {
        runtimeState: _state,
        interaction: {
          status: 'open',
          visibleFrom,
          deadlineAt: new Date(
            visibleFrom.getTime() + RYO_TIMER_SECONDS * 1000,
          ),
        },
      };
    }
    const start = clockStartAfterReveal(now, ryoLastResolvedAt(_state));
    return {
      runtimeState: _state,
      interaction: {
        status: 'open',
        visibleFrom: clip ? new Date(start.getTime() + clipMs) : now,
        deadlineAt: new Date(
          start.getTime() + clipMs + RYO_TIMER_SECONDS * 1000,
        ),
      },
    };
  },
  interaction: {
    submissionAuthorization: 'connected-player',
    submissionPolicy: 'one-per-participant',
    preparePrompt(context, input, now) {
      const item = parse<Record<string, unknown>>(input.itemJson, 'item');
      if (
        typeof context.activeTeamId !== 'string' ||
        typeof input.opposingTeamId !== 'string' ||
        typeof input.answererParticipantId !== 'string' ||
        typeof input.deciderParticipantId !== 'string'
      )
        throw new LiveSessionDomainError(
          'INVALID_RYO_PROMPT',
          'RYO team ownership and participant assignment are missing',
        );
      return {
        type: 'ryo.item',
        schemaVersion: 1,
        publicPayload: {
          itemJson: JSON.stringify({
            id: item.id,
            prompt: item.prompt,
            // Player-facing shape only: never the raw ContentItem media object
            // (which can carry storage path/filename/mimetype/size).
            media:
              toSafeQuestionClip(
                item.media as ContentItemMedia | null | undefined,
              ) ??
              toSafeQuestionMedia(
                item.media as ContentItemMedia | null | undefined,
              ),
            answerMode: item.answerMode,
            options: item.options ?? null,
          }),
          answeringTeamId: context.activeTeamId,
          opposingTeamId: input.opposingTeamId,
          // Public, and deliberately so: a teammate has to know who to talk to,
          // and neither id says anything about what the other side chose.
          answererParticipantId: input.answererParticipantId,
          deciderParticipantId: input.deciderParticipantId,
        },
        participantPayload: {},
        hostPayload: {},
        internalPayload: {
          itemJson: JSON.stringify(item),
          answeringTeamId: context.activeTeamId,
          opposingTeamId: input.opposingTeamId,
          answererParticipantId: input.answererParticipantId,
          deciderParticipantId: input.deciderParticipantId,
        },
        visibility: 'public',
        metadata: {},
        // Fair-start: while every required surface is still mounting, the first
        // item's deadline is deliberately withheld. The interaction is held in
        // `prepared` with no clock; activation opens it and re-anchors the
        // deadline to activation time, so a slow cold-start on any surface never
        // burns RYO's playable window. Once activated, subsequent items keep the
        // canonical deadline (now + RYO_TIMER_SECONDS).
        //
        // An item opened the moment the one before it resolved shares the
        // screen with that item's reveal card for the beat, so its window starts
        // when the card comes down rather than under it.
        visibleFrom: context.awaitingPresentationActivation ? undefined : now,
        deadlineAt: context.awaitingPresentationActivation
          ? undefined
          : new Date(
              clockStartAfterReveal(
                now,
                typeof input.previousResolvedAt === 'string'
                  ? input.previousResolvedAt
                  : null,
              ).getTime() +
                RYO_TIMER_SECONDS * 1000,
            ),
      };
    },
    validatePrompt: (prompt) => prompt,
    validateSubmission: submission,
    validateSubmissionForActor: actorSubmission,
    shouldAutoResolve(submissions) {
      const accepted = submissions.filter(
        (s) => s.status === 'pending-adjudication',
      );
      return (
        accepted.some((s) => s.payload.kind === 'answer') &&
        accepted.some((s) => s.payload.kind === 'decision')
      );
    },
    projectPrompt(prompt, actor, runtimeState) {
      const result = { ...prompt.publicPayload };
      // Only a screen plays the clip, so only the TV and its copies need its
      // URL. Every phone was receiving it inside `itemJson` and rendering
      // nothing with it — a filename like `umm-kulthum-enta-omri.mp3` sitting in
      // the devtools of the very players being asked to name it. The *presence*
      // of audio still travels, because a phone needs it to offer «إعادة
      // المقطع»; the address does not.
      if (
        !actor.controller &&
        !actor.screen &&
        typeof result.itemJson === 'string'
      ) {
        try {
          const item = JSON.parse(result.itemJson) as {
            media?: {
              type?: string;
              url?: string;
              altText?: unknown;
              durationMs?: number;
            } | null;
          };
          if (item.media?.type === AUDIO_MEDIA_KIND) {
            // `altText` goes with it. No surface renders a caption for audio —
            // `MarhalaQuestionAudio` takes a URL and nothing else — so on a
            // phone it is pure leak surface, and «أم كلثوم — أنت عمري» as alt
            // text is the answer written out in full.
            result.itemJson = JSON.stringify({
              ...item,
              media: { type: AUDIO_MEDIA_KIND },
            });
          } else if (item.media?.type === VIDEO_MEDIA_KIND) {
            // The length stays: it is how a phone knows the count comes before
            // the clip rather than right before the question.
            result.itemJson = JSON.stringify({
              ...item,
              media: {
                type: VIDEO_MEDIA_KIND,
                durationMs: item.media.durationMs,
              },
            });
          }
        } catch {
          // A prompt whose item will not parse is left exactly as it was: this
          // is a redaction, and it is not this function's job to decide that an
          // unreadable prompt should become no prompt.
        }
      }
      if (actor.teamId === prompt.internalPayload.answeringTeamId)
        result.actorRole = 'answering';
      else if (actor.teamId === prompt.internalPayload.opposingTeamId)
        result.actorRole = 'opposing';
      else result.actorRole = 'spectator';
      // From the runtime when it is available, which is what the submission
      // check reads: after a disconnect handoff the prompt still names whoever
      // left, and a phone trusting it would offer controls to the wrong player.
      const current = runtimeState
        ? ryoAssignedParticipants(runtimeState)
        : {
            answererParticipantId: String(
              prompt.internalPayload.answererParticipantId ?? '',
            ),
            deciderParticipantId: String(
              prompt.internalPayload.deciderParticipantId ?? '',
            ),
          };
      result.answererParticipantId = current.answererParticipantId;
      result.deciderParticipantId = current.deciderParticipantId;
      // A convenience for rendering only. The server refuses an unassigned
      // submission whatever this says.
      result.isAssignedActor =
        actor.participantId === current.answererParticipantId ||
        actor.participantId === current.deciderParticipantId;
      return result;
    },
    /**
     * That a side has locked in is public. Everything else about it is not.
     *
     * The drama of this mechanic is watching the opponent commit before you do, so
     * every actor sees that a submission exists and its `kind` — which follows from
     * the two sides' roles, and those are already on the screen. The choice itself
     * (`decision`, `optionId`, `value`, `secret`) is never projected here to
     * *anyone*. Its own author gets it back separately (`ryoOwnChoice`), so a
     * reloaded phone returns to the same place.
     *
     * Only *live* submissions are projected. A withdrawn or superseded one is dropped
     * entirely rather than published with its status, for two reasons that are the
     * same reason: it does not represent a lock, and publishing it would leak that a
     * side committed and then changed its mind. In a game built on reading your
     * opponent, hesitation is exactly the kind of tell that must stay private — and
     * with one live submission per participant, dropping them also means the count of
     * public entries can never be read as indecision.
     */
    projectSubmission(value) {
      if (value.status === 'withdrawn' || value.status === 'superseded') {
        return undefined;
      }
      return { status: value.status, kind: value.payload.kind };
    },
    createOutcome(submissions, now, prompt) {
      const answer = submissions.find((s) => s.payload.kind === 'answer');
      const decision = submissions.find((s) => s.payload.kind === 'decision');
      const item = parse<Record<string, unknown>>(
        prompt?.internalPayload.itemJson,
        'item',
      );
      const answerPayload = answer?.payload;
      const correct =
        answerPayload?.mode === 'multiple_choice'
          ? answerPayload.optionId === item.correctOptionId
          : answerPayload?.mode === 'closest' &&
              typeof answerPayload.value === 'number' &&
              typeof item.correctValue === 'number'
            ? Math.abs(answerPayload.value - item.correctValue) <=
              Number(item.acceptedTolerance ?? 0)
            : false;
      const selectedAnswer =
        answerPayload?.mode === 'multiple_choice'
          ? answerPayload.optionId
          : answerPayload?.mode === 'closest'
            ? answerPayload.value
            : null;
      const correctAnswer =
        item.answerMode === 'multiple_choice'
          ? item.correctOptionId
          : item.correctValue;
      // What a recap *shows*. A multiple-choice answer is stored as an option id
      // because that is what grading compares, but "أجاب: option-1" is an
      // internal key read out to a room. The authored label is the answer.
      const selectedAnswerText =
        answerPayload?.mode === 'multiple_choice'
          ? optionLabel(item, String(answerPayload.optionId ?? ''))
          : String(selectedAnswer ?? '');
      const correctAnswerText =
        item.answerMode === 'multiple_choice'
          ? optionLabel(item, String(item.correctOptionId ?? ''))
          : String(correctAnswer ?? '');
      const read = isRyoRead(decision?.payload.decision)
        ? decision.payload.decision
        : null;
      const secret = isRyoSecret(answerPayload?.secret)
        ? answerPayload.secret
        : null;
      // Whoever actually acted is who the reveal names; the assigned player only
      // when nobody did.
      const answererParticipantId = String(
        answer?.participantId ??
          prompt?.internalPayload.answererParticipantId ??
          '',
      );
      const deciderParticipantId = String(
        decision?.participantId ??
          prompt?.internalPayload.deciderParticipantId ??
          '',
      );
      return {
        outcome: {
          type: 'ryo.result',
          schemaVersion: 1,
          publicPayload: {
            selectedAnswer: selectedAnswerText || null,
            correctAnswer: correctAnswerText,
            correct,
            // Out with the answer and never before it.
            ...(Array.isArray(item.revealNotes) && item.revealNotes.length
              ? { revealNotesJson: JSON.stringify(item.revealNotes) }
              : {}),
            // `null` when nobody read: it is shown as missing, never as a side.
            decision: read,
            // `null` when the answer was picked but never sent with its secret.
            secret,
            resolvedAt: now.toISOString(),
            // Whether each side actually acted before the window closed.
            answerSubmitted: Boolean(answer),
            decisionSubmitted: Boolean(decision),
            itemIndex: Number(item.itemIndex ?? 0),
            // The prompt is already public on the shared screen; carrying it into
            // the record is what lets a recap be read without the runtime.
            promptText:
              typeof item.prompt === 'object' && item.prompt
                ? String((item.prompt as { ar?: string }).ar ?? '')
                : String(item.prompt ?? ''),
            answeringTeamId: String(
              prompt?.internalPayload.answeringTeamId ?? '',
            ),
            opposingTeamId: String(
              prompt?.internalPayload.opposingTeamId ?? '',
            ),
            answererParticipantId,
            deciderParticipantId,
            /**
             * Whether the reading team took the point, decided here rather
             * than on a screen: the same function pays it, so the record and
             * the score cannot disagree. A read nobody answered counts.
             */
            readMatchedOutcome:
              ryoPointSide({
                decision: read
                  ? (read.toUpperCase() as 'STEAL' | 'TRUST')
                  : null,
                answerSubmitted: Boolean(answer),
                correct,
              }) === 'reader',
          },
          teamPayload: {},
          participantPayload: {},
          hostPayload: {},
          privatePayload: {
            scoringInputJson: JSON.stringify({
              answeringTeamId: prompt?.internalPayload.answeringTeamId,
              opposingTeamId: prompt?.internalPayload.opposingTeamId,
              contentItemId: item.id,
              itemIndex: item.itemIndex,
              selectedAnswer,
              correctAnswer,
              decision: read ? read.toUpperCase() : null,
              answerSubmitted: Boolean(answer),
              correct,
            }),
          },
          completionReason: 'automatic',
          selectedSubmissionIds: submissions.map((s) => s.id),
        },
        effects: [],
      };
    },
    validateOutcome: (outcome) => outcome,
    projectOutcome: (outcome) => outcome.publicPayload,
  },
};

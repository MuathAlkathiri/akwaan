import { colourPartUrls } from './colour-part';
import { idsFrom } from './gameplay-content-ids';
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
  EligibleParticipant,
  assertTeamActionAuthorized,
  assignNextTeamActionOrHold,
  assignmentFor,
  clearTeamAction,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
  TeamActionAssignmentState,
  teamActionStandInWindow,
  teamActionClock,
} from './team-action-assignment';
import {
  toSafeQuestionMedia,
  toSafeRevealPicture,
} from './safe-question-media';
import {
  assertChallengeItemVisible,
  challengeCountVisibleFrom,
} from './challenge-count';
import {
  captainOrRotatingPlayer,
  nextLastHolderId,
  TeamNavigator,
} from './team-navigator';
import {
  CLOSEST_COLOUR_REVEAL_DEFAULT_SECONDS,
  CLOSEST_VOICE_MIMIC_LISTEN_BUFFER_SECONDS,
  CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS,
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
  CLOSEST_VOICE_MIMIC_TIMER_SECONDS,
  closestVoiceMimicListenSeconds,
  ContentItemMedia,
} from '../../world-content/domain/world-content.types';

export const CLOSEST_MODE_KEY = 'closest';
export const CLOSEST_TIMER_SECONDS = 45;
export { CLOSEST_VOICE_MIMIC_TIMER_SECONDS };
export const CLOSEST_ITEM_COUNT = 3;

/**
 * How long a resolved item's reveal holds before play moves on by itself.
 *
 * Same contract as اقرأ خصمك's: the host, or the navigator from their phone,
 * can cut it short with `advance-closest-item`; otherwise the deadline
 * scheduler issues that same command when the hold ends. A staged voice reveal
 * can be cut short only once its winner is up.
 */
export const CLOSEST_REVEAL_HOLD_SECONDS = Number(
  process.env.CLOSEST_REVEAL_HOLD_SECONDS ?? 20,
);
export const CLOSEST_ADVANCE_COMMAND = 'advance-closest-item';
/**
 * «كم طوّلت الصرخة؟»: the clock that is seen, and the listening before it. The
 * listening is as long as the slider reaches, whatever the sound: a clock that
 * waited for the sound to end would say how long it was.
 */
export const CLOSEST_SOUND_LENGTH_ANSWER_SECONDS = 30;

/** The runtime phase that holds a resolved item's reveal on screen. */
export const CLOSEST_REVEAL_PHASE = 'revealed';

export const closestAnswerAction = (teamId: string) =>
  `closest.answer.${teamId}`;

export type VoiceMimicJudgeSource = 'ai' | 'dsp-fallback';

export interface ClosestVoiceSubmissionMeta {
  clipId: string | null;
  commentAr: string | null;
  judgeSource: VoiceMimicJudgeSource | null;
  /** A real take the judge could not score, even after a second try. */
  unjudged?: true;
}

export interface ClosestRuntimeItem {
  id: string;
  prompt: unknown;
  media?: unknown;
  /** The picture with nothing taken off it. Projected at the reveal only. */
  revealMedia?: unknown;
  correctValue: number;
  /** `colour-hue` only: the approved layers the phone may paint, by version. */
  colourPart?: string;
  /** The question is how long its own sound lasts. */
  asksSoundLength?: boolean;
  slider?: {
    mode: 'numeric-range' | 'between-anchors' | 'colour-hue' | 'voice-mimic';
    min: number;
    max: number;
    step?: number;
    /** `colour-hue` only: seconds the picture stays in colour. */
    revealSeconds?: number;
    /** `numeric-range` only: seconds the picture is shown, then taken away. */
    pictureSeconds?: number;
    unit?: string;
    /** What 3 to 10 of the unit are called («7 دول»); only with `unit`. */
    unitPlural?: string;
    /** Authored reading of the number; absent means an ordinary quantity. */
    displayFormat?: 'number' | 'calendar-year';
    leftAnchor?: string;
    rightAnchor?: string;
    /**
     * `between-anchors` only: the answer in words («22 فبراير»), shown on the
     * reveal. Never projected while the item is being answered.
     */
    answerLabel?: string;
    /** `voice-mimic` only: whether the reference clip is speech or a sound effect. */
    clipKind?: 'speech' | 'sound-effect';
    /** `voice-mimic` only: maximum recording duration in seconds. */
    maxRecordSeconds?: number;
    /** `voice-mimic` only: optional target words/phrase for speech clips. */
    targetTranscript?: string;
    /** `voice-mimic` only: measured length of the reference clip. */
    clipSeconds?: number;
  };
}

export function closestItemTimerSeconds(
  item?: Partial<ClosestRuntimeItem> | null,
): number {
  if (item?.asksSoundLength && item.slider) {
    return item.slider.max + CLOSEST_SOUND_LENGTH_ANSWER_SECONDS;
  }
  // A voice question listens to its clip first; the recording seconds
  // start only once it has played.
  return item?.slider?.mode === 'voice-mimic'
    ? closestVoiceMimicListenSeconds(item.slider.clipSeconds) +
        CLOSEST_VOICE_MIMIC_TIMER_SECONDS
    : CLOSEST_TIMER_SECONDS;
}

/**
 * «تقليد الصوت» is played one team at a time, so two people are never
 * shouting into two phones in the same room. Judging runs behind the play: a
 * team's turn ends the moment its take is in, and the item is graded once both
 * turns are over and every take has its verdict.
 *
 * This is the longest the room waits for a verdict after the second turn. The
 * judge usually answers in a few seconds; its own calls give up after 15 s
 * each, so this leaves room for a slow call, its repeat and another model.
 * When it runs out — a judge that never answers, or a restart that lost the
 * takes — the item ends with no points and the challenge goes on.
 */
export const CLOSEST_VOICE_JUDGE_WAIT_SECONDS = 45;
/** The server's own command that hands in one take's verdict. */
export const CLOSEST_VOICE_VERDICT_COMMAND = 'record-voice-verdict';

/**
 * «تقليد الصوت»'s reveal is staged (owner, 2026-12-30): the clip, the first
 * team's take, then its words and score, the second team's take, then its
 * words and score, and only then the winner.
 *
 * How long a team's words and score stand before the next stage, how long a
 * score with nothing to read does, and how long the winner stays after that.
 */
export const CLOSEST_VOICE_REVEAL_COMMENT_SECONDS = 5;
export const CLOSEST_VOICE_REVEAL_BARE_SECONDS = 2;
export const CLOSEST_VOICE_REVEAL_WINNER_SECONDS = 12;

export type VoiceRevealStage = 'original' | 'take' | 'score' | 'winner';

/** One stage and when it starts, in ms after the reveal opened. */
interface VoiceRevealStep {
  stage: VoiceRevealStage;
  teamId?: string;
  startsAfterMs: number;
}

interface VoiceRevealPlan {
  steps: VoiceRevealStep[];
  totalMs: number;
}

const VOICE_TURN_KEYS = [
  'voiceTurnTeamId',
  'voiceAwaitingJudge',
  // Written by the release that judged inside the turn; a match that was
  // running then may still carry them.
  'voiceJudgingTeamId',
  'voiceHeldRemainingMs',
] as const;

function isVoiceItem(runtime: GameplayModeState): boolean {
  return (
    itemsOf(runtime)[Number(runtime.currentItemIndex)]?.slider?.mode ===
    'voice-mimic'
  );
}

/**
 * Who records first and second on this item: the team that picked the
 * challenge opens, then it alternates item by item.
 */
function voiceTurnOrder(runtime: GameplayModeState): [string, string] {
  const teams = teamsOf(runtime);
  // A runtime from before `startingTeamId` opened with its first team.
  const opener = Math.max(0, teams.indexOf(String(runtime.startingTeamId)));
  const first = (opener + Number(runtime.currentItemIndex)) % 2;
  return [teams[first], teams[1 - first]];
}

/** The team whose turn it is to record. */
export function closestVoiceTurnTeam(runtime: GameplayModeState): string {
  const teams = teamsOf(runtime);
  return typeof runtime.voiceTurnTeamId === 'string' &&
    teams.includes(runtime.voiceTurnTeamId)
    ? runtime.voiceTurnTeamId
    : voiceTurnOrder(runtime)[0];
}

/** The team whose take is with the judge right now, if any. */
function voiceJudgingTeam(runtime: GameplayModeState): string | null {
  return typeof runtime.voiceJudgingTeamId === 'string' &&
    runtime.voiceJudgingTeamId
    ? runtime.voiceJudgingTeamId
    : null;
}

/** Takes that are in and not judged yet: team → clip id. Private. */
function pendingTakesOf(runtime: GameplayModeState): Record<string, string> {
  return parse<Record<string, string>>(
    runtime.voicePendingJson ?? '{}',
    'pending voice takes',
  );
}

/** Both turns are over and at least one take is still with the judge. */
function awaitingJudge(runtime: GameplayModeState): boolean {
  return runtime.phase === 'collecting' && runtime.voiceAwaitingJudge === true;
}

function withoutVoiceTurn(runtime: GameplayModeState): GameplayModeState {
  const next = { ...runtime };
  for (const key of VOICE_TURN_KEYS) delete next[key];
  return next;
}

/** An item's whole voice bookkeeping, dropped when the item is over. */
function withoutVoiceState(runtime: GameplayModeState): GameplayModeState {
  const next = withoutVoiceTurn(runtime);
  delete next.voicePendingJson;
  delete next.voiceTakeSecondsJson;
  delete next.voiceRevealJson;
  return next;
}

/** How long each take that is in plays for: team → seconds. */
function takeSecondsOf(runtime: GameplayModeState): Record<string, number> {
  return parse<Record<string, number>>(
    runtime.voiceTakeSecondsJson ?? '{}',
    'voice take lengths',
  );
}

/**
 * The stages of a resolved voice item, from lengths the server knows. Null when
 * nobody sent a take: there is nothing to hear, so the result shows at once.
 */
function voiceRevealPlan(
  runtime: GameplayModeState,
  result: ClosestItemResult,
): VoiceRevealPlan | null {
  if (!Object.values(result.voiceClips ?? {}).some(Boolean)) return null;
  const item = itemsOf(runtime)[Number(runtime.currentItemIndex)];
  const lengths = takeSecondsOf(runtime);
  const steps: VoiceRevealStep[] = [];
  let ms = 0;
  const add = (stage: VoiceRevealStage, seconds: number, teamId?: string) => {
    steps.push({ stage, ...(teamId ? { teamId } : {}), startsAfterMs: ms });
    ms += Math.round(seconds * 1000);
  };
  add('original', closestVoiceMimicListenSeconds(item.slider?.clipSeconds));
  for (const teamId of voiceTurnOrder(runtime)) {
    if (result.voiceClips?.[teamId]) {
      add(
        'take',
        (lengths[teamId] ?? CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS) +
          CLOSEST_VOICE_MIMIC_LISTEN_BUFFER_SECONDS,
        teamId,
      );
    }
    add(
      'score',
      result.voiceComments?.[teamId]
        ? CLOSEST_VOICE_REVEAL_COMMENT_SECONDS
        : CLOSEST_VOICE_REVEAL_BARE_SECONDS,
      teamId,
    );
  }
  add('winner', CLOSEST_VOICE_REVEAL_WINNER_SECONDS);
  return { steps, totalMs: ms };
}

/**
 * When each stage starts, read back from the deadline like `recordOpensAt`: a
 * pause moves the deadline, and every stage moves with it.
 */
function projectVoiceReveal(
  runtime: GameplayModeState,
): Array<{ stage: VoiceRevealStage; teamId?: string; at: string }> | null {
  if (
    runtime.phase !== CLOSEST_REVEAL_PHASE ||
    runtime.voiceRevealJson === undefined ||
    typeof runtime.deadlineAt !== 'string'
  ) {
    return null;
  }
  const plan = parse<VoiceRevealPlan>(runtime.voiceRevealJson, 'voice reveal');
  const openedAt = Date.parse(runtime.deadlineAt) - plan.totalMs;
  return plan.steps.map(({ startsAfterMs, ...step }) => ({
    ...step,
    at: new Date(openedAt + startsAfterMs).toISOString(),
  }));
}

/**
 * Whether the room is still on its way to the winner.
 *
 * A tap that came seconds after the judge used to end the item before anybody
 * had heard a take. The refusal is as long as the plan and no longer: the
 * winner stage starts before the deadline, so the scheduler's own advance is
 * never refused, and an item with no plan is never held.
 */
function voiceRevealRunning(
  runtime: GameplayModeState,
  now: Date | undefined,
): boolean {
  const winner = projectVoiceReveal(runtime)?.find(
    ({ stage }) => stage === 'winner',
  );
  return Boolean(winner && now && now.getTime() < Date.parse(winner.at));
}

function activeItemTimerSeconds(state: GameplayModeState): number {
  try {
    if (typeof state.itemsJson !== 'string') return CLOSEST_TIMER_SECONDS;
    const items = JSON.parse(state.itemsJson) as ClosestRuntimeItem[];
    const index = Number(state.currentItemIndex ?? 0);
    if (!Array.isArray(items) || !Number.isInteger(index) || index < 0) {
      return CLOSEST_TIMER_SECONDS;
    }
    return closestItemTimerSeconds(items[index]);
  } catch {
    return CLOSEST_TIMER_SECONDS;
  }
}

/**
 * How far an answer is from the target.
 *
 * A number line for every mode but one: a hue sits on a wheel, where 350° and
 * 10° are twenty degrees apart, not three hundred and forty. Measured in a
 * straight line, two teams who both remembered "red" from either end of the
 * slider would be scored as far apart as two colours can be.
 */
export function closestDistance(
  answer: number,
  item: Pick<ClosestRuntimeItem, 'correctValue' | 'slider'>,
): number {
  const straight = Math.abs(answer - item.correctValue);
  if (item.slider?.mode !== 'colour-hue') return straight;
  const wheel = item.slider.max - item.slider.min;
  const around = straight % wheel;
  return Math.min(around, wheel - around);
}

export interface ClosestItemResult {
  itemIndex: number;
  contentItemId: string;
  prompt: unknown;
  correctValue: number;
  /**
   * Set for a colour or voice-mimic question, so a recap that has the result
   * and not the item still knows how to render it.
   */
  sliderMode?: 'colour-hue' | 'voice-mimic';
  /** `between-anchors` only, when authored: the answer in words. */
  answerLabel?: string;
  /**
   * How the item's numbers read — unit, range, anchors — so a recap that has
   * the result and not the item shows them as play did. Set only once the
   * item is resolved (results are post-reveal); never carries answer data.
   */
  slider?: ClosestResultSlider;
  answers: Record<string, number | null>;
  distances: Record<string, number | null>;
  assignedParticipantIds: Record<string, string>;
  /** `voice-mimic` only: ephemeral clipId per team (null if skipped/unsubmitted). */
  voiceClips?: Record<string, string | null>;
  /** `voice-mimic` only: concise Saudi Arabic judge 1-liner per team. */
  voiceComments?: Record<string, string | null>;
  /** `voice-mimic` only: judge source per team ('ai' | 'dsp-fallback' | null). */
  voiceJudgeSources?: Record<string, VoiceMimicJudgeSource | null>;
  winnerTeamId: string | null;
  tie: boolean;
  /**
   * Set when both teams were equally close and the point went to the team that
   * locked its estimate in first. An equal distance is not a draw: answering
   * faster is part of the game.
   */
  decidedBy?: 'first-answer';
  /**
   * `voice-mimic` only: a team sent a real take and the judge could not score
   * it. Nobody gets the point and no score is shown for either team.
   */
  noScoreReason?: 'voice-unjudged';
  resolutionReason: 'both-submitted' | 'deadline';
  resolvedAt: string;
}

function fail(message: string): never {
  throw new LiveSessionDomainError('INVALID_CLOSEST_STATE', message);
}

function parse<T>(value: unknown, label: string): T {
  if (typeof value !== 'string') return fail(`${label} is missing`);
  try {
    return JSON.parse(value) as T;
  } catch {
    return fail(`${label} is invalid`);
  }
}

function itemsOf(state: GameplayModeState): ClosestRuntimeItem[] {
  return parse<ClosestRuntimeItem[]>(state.itemsJson, 'items');
}

function teamsOf(state: GameplayModeState): string[] {
  return parse<string[]>(state.teamIdsJson, 'teams');
}

function resultsOf(state: GameplayModeState): ClosestItemResult[] {
  return parse<ClosestItemResult[]>(state.resultsJson ?? '[]', 'results');
}

function answersOf(state: GameplayModeState): Record<string, number> {
  return parse<Record<string, number>>(state.answersJson ?? '{}', 'answers');
}

function submittedByOf(state: GameplayModeState): Record<string, string> {
  return parse<Record<string, string>>(
    state.submittedByJson ?? '{}',
    'submitted answerers',
  );
}

function voiceMetaOf(
  state: GameplayModeState,
): Record<string, ClosestVoiceSubmissionMeta> {
  if (state.voiceMetaJson === undefined) return {};
  const parsed = parse<Record<string, ClosestVoiceSubmissionMeta>>(
    state.voiceMetaJson,
    'voice metadata',
  );
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return fail('voice metadata is invalid');
  }
  return parsed;
}

function validateRuntime(state: GameplayModeState): GameplayModeState {
  const items = itemsOf(state);
  const teams = teamsOf(state);
  const results = resultsOf(state);
  if (
    items.length !== CLOSEST_ITEM_COUNT ||
    new Set(items.map((item) => item.id)).size !== CLOSEST_ITEM_COUNT ||
    items.some(
      (item) =>
        !Number.isFinite(item.correctValue) ||
        (item.slider !== undefined &&
          (!['numeric-range', 'between-anchors', 'colour-hue', 'voice-mimic'].includes(
            item.slider.mode,
          ) ||
            !Number.isFinite(item.slider.min) ||
            !Number.isFinite(item.slider.max) ||
            item.slider.min >= item.slider.max ||
            item.correctValue < item.slider.min ||
            item.correctValue > item.slider.max ||
            (item.slider.step !== undefined &&
              (!Number.isFinite(item.slider.step) || item.slider.step <= 0)))),
    ) ||
    teams.length !== 2 ||
    new Set(teams).size !== 2 ||
    results.length > CLOSEST_ITEM_COUNT ||
    !['collecting', 'revealed', 'completed'].includes(String(state.phase)) ||
    !Number.isInteger(state.currentItemIndex) ||
    Number(state.currentItemIndex) < 0 ||
    Number(state.currentItemIndex) >= CLOSEST_ITEM_COUNT
  ) {
    return fail('Closest requires three finite numeric items and two teams');
  }
  parseTeamActionAssignments(state.teamActionJson);
  const answers = answersOf(state);
  if (Object.values(answers).some((value) => !Number.isFinite(value))) {
    return fail('Closest answers must be finite numbers');
  }
  const voiceMeta =
    state.voiceMetaJson !== undefined ? voiceMetaOf(state) : undefined;
  if (state.voicePendingJson !== undefined) pendingTakesOf(state);
  return {
    ...state,
    itemsJson: JSON.stringify(items),
    teamIdsJson: JSON.stringify(teams),
    resultsJson: JSON.stringify(results),
    answersJson: JSON.stringify(answers),
    ...(voiceMeta !== undefined
      ? { voiceMetaJson: JSON.stringify(voiceMeta) }
      : {}),
  };
}

function validateRound(state: GameplayModeState): GameplayModeState {
  if (
    !['collecting', 'revealed', 'completed'].includes(String(state.phase)) ||
    !Number.isInteger(state.itemIndex)
  ) {
    return fail('Closest round progress is incomplete');
  }
  return state;
}

const ALLOWED_ESTIMATE_PAYLOAD_KEYS = [
  'value',
  'assignmentSequence',
  'voiceClipId',
  'voiceCommentAr',
  'voiceJudgeSource',
];

function numericPayload(
  payload: GameplayCommandPayload,
): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) => !ALLOWED_ESTIMATE_PAYLOAD_KEYS.includes(key),
    ) ||
    typeof payload.value !== 'number' ||
    !Number.isFinite(payload.value) ||
    (payload.assignmentSequence !== undefined &&
      typeof payload.assignmentSequence !== 'number') ||
    (payload.voiceClipId !== undefined &&
      payload.voiceClipId !== null &&
      (typeof payload.voiceClipId !== 'string' ||
        payload.voiceClipId.length > 128)) ||
    (payload.voiceCommentAr !== undefined &&
      payload.voiceCommentAr !== null &&
      (typeof payload.voiceCommentAr !== 'string' ||
        payload.voiceCommentAr.length > 200)) ||
    (payload.voiceJudgeSource !== undefined &&
      payload.voiceJudgeSource !== null &&
      payload.voiceJudgeSource !== 'ai' &&
      payload.voiceJudgeSource !== 'dsp-fallback')
  ) {
    throw new LiveSessionDomainError(
      'INVALID_CLOSEST_SUBMISSION',
      'Submit one finite numeric estimate',
    );
  }
  return payload;
}

function invalidVoiceCommand(): never {
  throw new LiveSessionDomainError(
    'INVALID_CLOSEST_COMMAND',
    'The voice take command is malformed',
  );
}

function isClipId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 128;
}

function takePayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (
    Object.keys(payload).some(
      (key) =>
        key !== 'assignmentSequence' &&
        key !== 'voiceClipId' &&
        key !== 'voiceSeconds',
    ) ||
    !isClipId(payload.voiceClipId) ||
    (payload.voiceSeconds !== undefined &&
      (typeof payload.voiceSeconds !== 'number' ||
        !Number.isFinite(payload.voiceSeconds) ||
        payload.voiceSeconds < 0)) ||
    (payload.assignmentSequence !== undefined &&
      typeof payload.assignmentSequence !== 'number')
  ) {
    return invalidVoiceCommand();
  }
  return payload;
}

/** One take's verdict: a score with its comment, or `failed`. Never both. */
function verdictPayload(
  payload: GameplayCommandPayload,
): GameplayCommandPayload {
  const { teamId, voiceClipId, failed, ...estimate } = payload;
  if (typeof teamId !== 'string' || !teamId || !isClipId(voiceClipId)) {
    return invalidVoiceCommand();
  }
  if (failed !== undefined) {
    if (failed !== true || Object.keys(estimate).length) {
      return invalidVoiceCommand();
    }
    return payload;
  }
  numericPayload(estimate);
  return payload;
}

function noPayload(payload: GameplayCommandPayload): GameplayCommandPayload {
  if (Object.keys(payload).length) {
    throw new LiveSessionDomainError(
      'INVALID_CLOSEST_COMMAND',
      'This command does not accept a payload',
    );
  }
  return {};
}

/** The public reading of an item's slider, as a result carries it. */
export interface ClosestResultSlider {
  mode: NonNullable<ClosestRuntimeItem['slider']>['mode'];
  min: number;
  max: number;
  step?: number;
  unit?: string;
  unitPlural?: string;
  displayFormat?: 'number' | 'calendar-year';
  leftAnchor?: string;
  rightAnchor?: string;
}

function resultSlider(
  slider: ClosestRuntimeItem['slider'],
): ClosestResultSlider | undefined {
  if (!slider) return undefined;
  return {
    mode: slider.mode,
    min: slider.min,
    max: slider.max,
    ...(slider.step !== undefined ? { step: slider.step } : {}),
    ...(slider.unit ? { unit: slider.unit } : {}),
    ...(slider.unitPlural ? { unitPlural: slider.unitPlural } : {}),
    ...(slider.displayFormat ? { displayFormat: slider.displayFormat } : {}),
    ...(slider.leftAnchor ? { leftAnchor: slider.leftAnchor } : {}),
    ...(slider.rightAnchor ? { rightAnchor: slider.rightAnchor } : {}),
  };
}

export function gradeClosestItem(input: {
  item: ClosestRuntimeItem;
  teamIds: string[];
  answers: Record<string, number>;
  assignedParticipantIds: Record<string, string>;
  itemIndex: number;
  resolutionReason: 'both-submitted' | 'deadline';
  resolvedAt: string;
  /** The team whose estimate arrived first, when both answered. Breaks a tie. */
  firstTeamId?: string;
  /** Private voice-mimic metadata collected per team, revealed on resolution. */
  voiceMeta?: Record<string, ClosestVoiceSubmissionMeta>;
}): ClosestItemResult {
  const distances = Object.fromEntries(
    input.teamIds.map((teamId) => [
      teamId,
      input.answers[teamId] === undefined
        ? null
        : closestDistance(input.answers[teamId], input.item),
    ]),
  ) as Record<string, number | null>;
  const [teamA, teamB] = input.teamIds;
  const isVoiceMimic = input.item.slider?.mode === 'voice-mimic';
  // A take nobody could judge: its team is not marked down for that, so the
  // item is nobody's, and the other team's number is not shown either.
  const unjudged =
    isVoiceMimic &&
    input.teamIds.some((id) => input.voiceMeta?.[id]?.unjudged === true);
  if (unjudged) {
    for (const teamId of input.teamIds) distances[teamId] = null;
  }
  const a = distances[teamA];
  const b = distances[teamB];
  let winnerTeamId: string | null = null;
  if (a !== null && b === null) winnerTeamId = teamA;
  else if (b !== null && a === null) winnerTeamId = teamB;
  else if (a !== null && b !== null && a !== b)
    winnerTeamId = a < b ? teamA : teamB;
  const decidedByFirstAnswer =
    a !== null &&
    b !== null &&
    a === b &&
    input.firstTeamId !== undefined &&
    input.teamIds.includes(input.firstTeamId);
  if (decidedByFirstAnswer) winnerTeamId = input.firstTeamId!;
  return {
    itemIndex: input.itemIndex,
    contentItemId: input.item.id,
    prompt: input.item.prompt,
    correctValue: input.item.correctValue,
    ...(input.item.slider ? { slider: resultSlider(input.item.slider) } : {}),
    ...(input.item.slider?.mode === 'between-anchors' &&
    typeof input.item.slider.answerLabel === 'string' &&
    input.item.slider.answerLabel.trim()
      ? { answerLabel: input.item.slider.answerLabel.trim() }
      : {}),
    ...(input.item.slider?.mode === 'colour-hue'
      ? { sliderMode: 'colour-hue' as const }
      : isVoiceMimic
        ? {
            sliderMode: 'voice-mimic' as const,
            voiceClips: Object.fromEntries(
              input.teamIds.map((teamId) => [
                teamId,
                input.voiceMeta?.[teamId]?.clipId ?? null,
              ]),
            ),
            voiceComments: Object.fromEntries(
              input.teamIds.map((teamId) => [
                teamId,
                unjudged
                  ? null
                  : (input.voiceMeta?.[teamId]?.commentAr ?? null),
              ]),
            ),
            voiceJudgeSources: Object.fromEntries(
              input.teamIds.map((teamId) => [
                teamId,
                input.voiceMeta?.[teamId]?.judgeSource ?? null,
              ]),
            ),
          }
        : {}),
    answers: Object.fromEntries(
      input.teamIds.map((teamId) => [
        teamId,
        unjudged ? null : (input.answers[teamId] ?? null),
      ]),
    ),
    distances,
    assignedParticipantIds: input.assignedParticipantIds,
    winnerTeamId,
    tie: winnerTeamId === null && !unjudged,
    ...(unjudged ? { noScoreReason: 'voice-unjudged' as const } : {}),
    ...(decidedByFirstAnswer ? { decidedBy: 'first-answer' as const } : {}),
    resolutionReason: input.resolutionReason,
    resolvedAt: input.resolvedAt,
  };
}

function openAssignments(
  state: TeamActionAssignmentState,
  teams: string[],
  context: GameplayPluginContext,
) {
  let next = state;
  const participantIds: Record<string, string> = {};
  for (const teamId of teams) {
    const opened = assignNextTeamActionOrHold(next, {
      teamId,
      action: closestAnswerAction(teamId),
      participants: context.eligibleParticipants ?? [],
      now: teamActionClock(context),
    });
    next = opened.state;
    participantIds[teamId] = opened.assignment.participantId;
  }
  return { state: next, participantIds };
}

function assignedIds(
  assignments: TeamActionAssignmentState,
  teams: string[],
): Record<string, string> {
  return Object.fromEntries(
    teams.map((teamId) => [
      teamId,
      assignmentFor(assignments, closestAnswerAction(teamId))?.participantId ??
        '',
    ]),
  );
}

function resolve(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  reason: 'both-submitted' | 'deadline',
): GameplayCommandResult {
  const teams = teamsOf(runtime);
  const assignments = parseTeamActionAssignments(runtime.teamActionJson);
  const submittedBy = submittedByOf(runtime);
  // `answersJson` is written one estimate at a time, so its key order is the
  // order the teams locked in. Team ids are never array-index keys, which is
  // what keeps JSON from reordering them.
  // Taking turns, the first voice team always answers first, so arrival
  // order is not a fair tie-break there: equal voice scores are a tie.
  const firstTeamId = isVoiceItem(runtime)
    ? undefined
    : Object.keys(answersOf(runtime))[0];
  const voiceMeta = voiceMetaOf(runtime);
  // A take still with the judge when the wait ends was never scored.
  for (const [teamId, clipId] of Object.entries(pendingTakesOf(runtime))) {
    voiceMeta[teamId] = {
      clipId,
      commentAr: null,
      judgeSource: null,
      unjudged: true,
    };
  }
  const result = gradeClosestItem({
    item: itemsOf(runtime)[Number(runtime.currentItemIndex)],
    teamIds: teams,
    answers: answersOf(runtime),
    assignedParticipantIds: {
      ...assignedIds(assignments, teams),
      ...submittedBy,
    },
    itemIndex: Number(runtime.currentItemIndex),
    ...(firstTeamId ? { firstTeamId } : {}),
    ...(Object.keys(voiceMeta).length ? { voiceMeta } : {}),
    resolutionReason: reason,
    resolvedAt: (
      context.now ?? fail('Server command time is missing')
    ).toISOString(),
  });
  let cleared = assignments;
  for (const teamId of teams) {
    cleared = clearTeamAction(cleared, closestAnswerAction(teamId));
  }
  const results = [...resultsOf(runtime), result];
  const staged = isVoiceItem(runtime) ? voiceRevealPlan(runtime, result) : null;
  const next = validateRuntime({
    ...withoutVoiceState(runtime),
    phase: 'revealed',
    resultsJson: JSON.stringify(results),
    answersJson: '{}',
    ...(runtime.voiceMetaJson !== undefined ? { voiceMetaJson: '{}' } : {}),
    teamActionJson: serializeTeamActionAssignments(cleared),
    ...(staged ? { voiceRevealJson: JSON.stringify(staged) } : {}),
    // The reveal holds, then the scheduler moves the room on by itself.
    deadlineAt: new Date(
      (context.now ?? fail('Server command time is missing')).getTime() +
        (staged ? staged.totalMs : CLOSEST_REVEAL_HOLD_SECONDS * 1000),
    ).toISOString(),
  });
  return {
    runtimeState: next,
    roundState: validateRound({
      phase: 'revealed',
      itemIndex: runtime.currentItemIndex,
    }),
    eventType: 'closest-item-resolved',
    eventPayload: {
      itemIndex: runtime.currentItemIndex,
      winnerTeamId: result.winnerTeamId,
      tie: result.tie,
    },
    effects: [],
  };
}

/** Every take has its verdict, or one of them never will. */
function verdictsSettled(runtime: GameplayModeState): boolean {
  return (
    Object.keys(pendingTakesOf(runtime)).length === 0 ||
    Object.values(voiceMetaOf(runtime)).some((meta) => meta.unjudged === true)
  );
}

function resolveVoiceItem(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  reason: 'both-submitted' | 'deadline',
): GameplayCommandResult {
  return resolve(
    context,
    runtime,
    Object.keys(submittedByOf(runtime)).length === 2
      ? 'both-submitted'
      : reason,
  );
}

/**
 * A voice turn is over — the team's take is in, it skipped, or its clock ran
 * out. The second team now hears the clip again and gets its own window; after
 * the second team the item is graded, once the judge has answered for every
 * take that is in.
 */
function endVoiceTurn(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  reason: 'both-submitted' | 'deadline',
  roundState: GameplayModeState,
): GameplayCommandResult {
  const [first, second] = voiceTurnOrder(runtime);
  if (closestVoiceTurnTeam(runtime) !== first) {
    if (verdictsSettled(runtime)) {
      return resolveVoiceItem(context, runtime, reason);
    }
    return {
      runtimeState: validateRuntime({
        ...runtime,
        voiceAwaitingJudge: true,
        deadlineAt: new Date(
          (context.now ?? fail('Server command time is missing')).getTime() +
            CLOSEST_VOICE_JUDGE_WAIT_SECONDS * 1000,
        ).toISOString(),
      }),
      roundState,
      eventType: 'closest-voice-judging',
      eventPayload: { itemIndex: runtime.currentItemIndex },
      effects: [],
    };
  }
  const now = context.now ?? fail('Server command time is missing');
  const item = itemsOf(runtime)[Number(runtime.currentItemIndex)];
  const next = validateRuntime({
    ...withoutVoiceTurn(runtime),
    voiceTurnTeamId: second,
    deadlineAt: new Date(
      now.getTime() + closestItemTimerSeconds(item) * 1000,
    ).toISOString(),
  });
  return {
    runtimeState: next,
    roundState,
    eventType: 'closest-voice-turn-passed',
    eventPayload: { teamId: second },
    effects: [],
  };
}

/** The submitting participant's team, after the same checks an answer gets. */
function submitterTeam(
  context: GameplayPluginContext,
  runtime: GameplayModeState,
  payload: GameplayCommandPayload,
): string {
  const participantId = context.submitterParticipantId;
  const assignments = parseTeamActionAssignments(runtime.teamActionJson);
  const teamId = participantId
    ? teamsOf(runtime).find(
        (id) =>
          assignmentFor(assignments, closestAnswerAction(id))?.participantId ===
          participantId,
      )
    : undefined;
  if (!participantId || !teamId) {
    throw new LiveSessionDomainError(
      'CLOSEST_NOT_ASSIGNED_PARTICIPANT',
      'Only the assigned answerer may submit for their team',
    );
  }
  assertTeamActionAuthorized(assignments, {
    ...teamActionStandInWindow(context),
    action: closestAnswerAction(teamId),
    participantId,
    ...(typeof payload.assignmentSequence === 'number'
      ? { sequence: payload.assignmentSequence }
      : {}),
  });
  return teamId;
}

function assertVoiceTurn(runtime: GameplayModeState, teamId: string): void {
  if (awaitingJudge(runtime)) {
    throw new LiveSessionDomainError(
      'MODE_COMMAND_UNAVAILABLE',
      'Both teams have had their turn',
    );
  }
  if (closestVoiceTurnTeam(runtime) !== teamId) {
    throw new LiveSessionDomainError(
      'CLOSEST_VOICE_NOT_YOUR_TURN',
      'The other team is recording; wait for your turn',
    );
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
  const runtime = validateRuntime(command.runtimeState);
  validateRound(command.roundState);
  if (command.type === 'submit-estimate') {
    if (runtime.phase !== 'collecting') {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'This Closest item is not accepting answers',
      );
    }
    assertChallengeItemVisible(
      runtime.visibleFrom as string | undefined,
      context.now ?? fail('Server command time is missing'),
    );
    const voiceItem = isVoiceItem(runtime);
    if (voiceItem && context.serverOwnedCommand !== true) {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'A voice take is scored by the judge, not by the phone',
      );
    }
    const participantId = context.submitterParticipantId;
    if (!participantId) {
      throw new LiveSessionDomainError(
        'CLOSEST_NOT_ASSIGNED_PARTICIPANT',
        'Only the assigned answerer may submit for their team',
      );
    }
    const assignments = parseTeamActionAssignments(runtime.teamActionJson);
    const teamId = teamsOf(runtime).find(
      (id) =>
        assignmentFor(assignments, closestAnswerAction(id))?.participantId ===
        participantId,
    );
    if (!teamId) {
      throw new LiveSessionDomainError(
        'CLOSEST_NOT_ASSIGNED_PARTICIPANT',
        'Only the assigned answerer may submit for their team',
      );
    }
    assertTeamActionAuthorized(assignments, {
      ...teamActionStandInWindow(context),
      action: closestAnswerAction(teamId),
      participantId,
      ...(typeof command.payload.assignmentSequence === 'number'
        ? { sequence: command.payload.assignmentSequence }
        : {}),
    });
    const answers = answersOf(runtime);
    if (answers[teamId] !== undefined) {
      throw new LiveSessionDomainError(
        'CLOSEST_TEAM_ALREADY_SUBMITTED',
        'This team already submitted an estimate',
      );
    }
    if (voiceItem) assertVoiceTurn(runtime, teamId);
    const slider = itemsOf(runtime)[Number(runtime.currentItemIndex)].slider;
    const submittedValue = Number(command.payload.value);
    if (
      slider &&
      (submittedValue < slider.min || submittedValue > slider.max)
    ) {
      throw new LiveSessionDomainError(
        'INVALID_CLOSEST_SUBMISSION',
        'Estimate is outside the authored range',
      );
    }
    if (slider?.step) {
      const steps = (submittedValue - slider.min) / slider.step;
      if (Math.abs(steps - Math.round(steps)) > 1e-8) {
        throw new LiveSessionDomainError(
          'INVALID_CLOSEST_SUBMISSION',
          'Estimate does not match the authored step',
        );
      }
    }
    answers[teamId] = submittedValue;
    const submittedBy = submittedByOf(runtime);
    submittedBy[teamId] = participantId;
    const hasVoicePayload =
      slider?.mode === 'voice-mimic' ||
      command.payload.voiceClipId !== undefined ||
      command.payload.voiceCommentAr !== undefined ||
      command.payload.voiceJudgeSource !== undefined;
    const voiceMeta = hasVoicePayload ? voiceMetaOf(runtime) : undefined;
    if (voiceMeta) {
      voiceMeta[teamId] = {
        clipId:
          typeof command.payload.voiceClipId === 'string' &&
          command.payload.voiceClipId.trim()
            ? command.payload.voiceClipId.trim()
            : null,
        commentAr:
          typeof command.payload.voiceCommentAr === 'string' &&
          command.payload.voiceCommentAr.trim()
            ? command.payload.voiceCommentAr.trim()
            : null,
        judgeSource:
          command.payload.voiceJudgeSource === 'ai' ||
          command.payload.voiceJudgeSource === 'dsp-fallback'
            ? command.payload.voiceJudgeSource
            : null,
      };
    }
    const remainingAssignments = clearTeamAction(
      assignments,
      closestAnswerAction(teamId),
    );
    const submitted = validateRuntime({
      ...runtime,
      answersJson: JSON.stringify(answers),
      submittedByJson: JSON.stringify(submittedBy),
      ...(voiceMeta !== undefined
        ? { voiceMetaJson: JSON.stringify(voiceMeta) }
        : {}),
      teamActionJson: serializeTeamActionAssignments(remainingAssignments),
    });
    if (voiceItem) {
      return endVoiceTurn(
        context,
        submitted,
        'both-submitted',
        command.roundState,
      );
    }
    if (Object.keys(answers).length === 2) {
      return resolve(context, submitted, 'both-submitted');
    }
    return {
      runtimeState: submitted,
      roundState: command.roundState,
      eventType: 'closest-estimate-submitted',
      eventPayload: { teamId },
      effects: [],
    };
  }
  if (command.type === 'receive-voice-take') {
    if (runtime.phase !== 'collecting' || !isVoiceItem(runtime)) {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'No voice take is being collected',
      );
    }
    const now = context.now ?? fail('Server command time is missing');
    assertChallengeItemVisible(runtime.visibleFrom as string | undefined, now);
    const teamId = submitterTeam(context, runtime, command.payload);
    assertVoiceTurn(runtime, teamId);
    if (
      typeof runtime.deadlineAt !== 'string' ||
      !(now.getTime() < Date.parse(runtime.deadlineAt))
    ) {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'The recording window has closed',
      );
    }
    // The take is in on time, so the turn is over; the judge hears it while
    // the other team plays.
    return endVoiceTurn(
      context,
      validateRuntime({
        ...runtime,
        voicePendingJson: JSON.stringify({
          ...pendingTakesOf(runtime),
          [teamId]: String(command.payload.voiceClipId),
        }),
        ...(typeof command.payload.voiceSeconds === 'number'
          ? {
              voiceTakeSecondsJson: JSON.stringify({
                ...takeSecondsOf(runtime),
                [teamId]: Math.min(
                  CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS,
                  command.payload.voiceSeconds,
                ),
              }),
            }
          : {}),
        submittedByJson: JSON.stringify({
          ...submittedByOf(runtime),
          [teamId]: String(context.submitterParticipantId),
        }),
        teamActionJson: serializeTeamActionAssignments(
          clearTeamAction(
            parseTeamActionAssignments(runtime.teamActionJson),
            closestAnswerAction(teamId),
          ),
        ),
      }),
      'both-submitted',
      command.roundState,
    );
  }
  if (command.type === CLOSEST_VOICE_VERDICT_COMMAND) {
    const teamId = String(command.payload.teamId);
    const clipId = String(command.payload.voiceClipId);
    const pending = pendingTakesOf(runtime);
    // The clip id is unique to one take, so a verdict that comes twice, too
    // late, or for another item or round finds nothing waiting here.
    if (runtime.phase !== 'collecting' || pending[teamId] !== clipId) {
      throw new LiveSessionDomainError(
        'CLOSEST_VOICE_VERDICT_STALE',
        'There is no take waiting for this verdict',
      );
    }
    delete pending[teamId];
    const failed = command.payload.failed === true;
    const score = Number(command.payload.value);
    if (!failed && (score < 0 || score > 100)) return invalidVoiceCommand();
    const judged = validateRuntime({
      ...runtime,
      voicePendingJson: JSON.stringify(pending),
      ...(failed
        ? {}
        : {
            answersJson: JSON.stringify({
              ...answersOf(runtime),
              [teamId]: score,
            }),
          }),
      voiceMetaJson: JSON.stringify({
        ...voiceMetaOf(runtime),
        [teamId]: failed
          ? { clipId, commentAr: null, judgeSource: null, unjudged: true }
          : {
              clipId,
              commentAr: String(command.payload.voiceCommentAr ?? '') || null,
              judgeSource:
                command.payload.voiceJudgeSource === 'dsp-fallback'
                  ? 'dsp-fallback'
                  : 'ai',
            },
      }),
    });
    if (awaitingJudge(judged) && verdictsSettled(judged)) {
      return resolveVoiceItem(context, judged, 'deadline');
    }
    return {
      runtimeState: judged,
      roundState: command.roundState,
      // Says a take was judged, never how: the other team may be recording.
      eventType: 'closest-voice-take-judged',
      eventPayload: { teamId },
      effects: [],
    };
  }
  if (command.type === 'expire-closest-item') {
    if (
      runtime.phase !== 'collecting' ||
      typeof runtime.deadlineAt !== 'string' ||
      (context.now ?? fail('Server command time is missing')).getTime() <
        Date.parse(runtime.deadlineAt)
    ) {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'Closest deadline has not elapsed',
      );
    }
    if (awaitingJudge(runtime)) {
      return resolve(context, runtime, 'deadline');
    }
    if (isVoiceItem(runtime)) {
      return endVoiceTurn(context, runtime, 'deadline', command.roundState);
    }
    return resolve(context, runtime, 'deadline');
  }
  if (runtime.phase !== 'revealed') {
    throw new LiveSessionDomainError(
      'MODE_COMMAND_UNAVAILABLE',
      'Resolve the current item before continuing',
    );
  }
  if (voiceRevealRunning(runtime, context.now)) {
    throw new LiveSessionDomainError(
      'MODE_COMMAND_UNAVAILABLE',
      'The voice reveal is not over',
    );
  }
  const current = Number(runtime.currentItemIndex);
  // Whoever moved the room on, the navigator's turn was used: the next reveal
  // goes to the next player of the picking team (unless its captain is here).
  const lastNavigator = nextLastHolderId(
    closestNavigator({
      runtimeState: runtime,
      participants: context.eligibleParticipants ?? [],
    }),
    typeof runtime.navigatorLastId === 'string'
      ? runtime.navigatorLastId
      : undefined,
  );
  const moved: GameplayModeState = {
    ...withoutVoiceState(runtime),
    deadlineAt: null,
    ...(lastNavigator ? { navigatorLastId: lastNavigator } : {}),
  };
  delete moved.visibleFrom;
  if (current === CLOSEST_ITEM_COUNT - 1) {
    const completed = validateRuntime({ ...moved, phase: 'completed' });
    return {
      runtimeState: completed,
      roundState: validateRound({ phase: 'completed', itemIndex: current }),
      eventType: 'closest-challenge-completed',
      eventPayload: { itemCount: CLOSEST_ITEM_COUNT },
      effects: [{ type: 'emit-runtime-event', eventType: 'closest-completed' }],
    };
  }
  const opened = openAssignments(
    parseTeamActionAssignments(runtime.teamActionJson),
    teamsOf(runtime),
    context,
  );
  const nextIndex = current + 1;
  const nextItem = itemsOf(runtime)[nextIndex];
  const next = validateRuntime({
    ...moved,
    currentItemIndex: nextIndex,
    phase: 'collecting',
    answersJson: '{}',
    submittedByJson: '{}',
    ...(runtime.voiceMetaJson !== undefined ? { voiceMetaJson: '{}' } : {}),
    teamActionJson: serializeTeamActionAssignments(opened.state),
    deadlineAt: new Date(
      (context.now ?? fail('Server command time is missing')).getTime() +
        closestItemTimerSeconds(nextItem) * 1000,
    ).toISOString(),
  });
  return {
    runtimeState: next,
    roundState: validateRound({ phase: 'collecting', itemIndex: nextIndex }),
    eventType: 'closest-item-advanced',
    eventPayload: { itemIndex: nextIndex },
    effects: [],
  };
}

/**
 * Who moves the room past a held reveal from their phone.
 *
 * The team that picked this challenge navigates: its captain while connected,
 * otherwise its players take turns, one reveal each (`captainOrRotatingPlayer`).
 * Only while a reveal is held — at any other moment there is nothing to press.
 *
 * `participants` must be the session's team players in roster order; the
 * permission check and the snapshot pass the same list.
 */
export function closestNavigator(input: {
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

/** The slider as a player may see it: never the answer's own words. */
function publicSlider(
  slider: ClosestRuntimeItem['slider'],
): ClosestRuntimeItem['slider'] {
  if (!slider) return slider;
  const visible = { ...slider };
  delete visible.answerLabel;
  return visible;
}

/**
 * When the picture has been up for `seconds`, read off the same server deadline
 * as the timer, so a screen that reloads mid-question cannot buy a second look.
 * Null until the deadline is armed, and once the item is revealed.
 */
function pictureSeenAt(
  state: GameplayModeState,
  revealed: boolean,
  seconds: number,
): string | null {
  return !revealed && typeof state.deadlineAt === 'string'
    ? new Date(
        new Date(state.deadlineAt).getTime() -
          (CLOSEST_TIMER_SECONDS - seconds) * 1000,
      ).toISOString()
    : null;
}

function publicState(
  state: GameplayModeState,
  actor?: InteractionActorProjection,
): GameplayModeState {
  const valid = validateRuntime(state);
  const teams = teamsOf(valid);
  const item = itemsOf(valid)[Number(valid.currentItemIndex)];
  const answers = answersOf(valid);
  const assignments = parseTeamActionAssignments(valid.teamActionJson);
  const latest = resultsOf(valid).at(-1);
  const revealed = valid.phase !== 'collecting';
  const ownTeam = actor?.teamId;
  const voiceItem = item.slider?.mode === 'voice-mimic';
  const voiceReveal = voiceItem ? projectVoiceReveal(valid) : null;
  const wholePicture = revealed
    ? toSafeRevealPicture(
        item as {
          media?: ContentItemMedia | null;
          revealMedia?: ContentItemMedia | null;
        },
      )
    : null;
  const waitingForJudge = awaitingJudge(valid);
  const pendingTakes = pendingTakesOf(valid);
  const voiceMeta = voiceItem ? voiceMetaOf(valid) : {};
  // A voice score is nobody's to see before the reveal, its own team included.
  const visibleOwnAnswer =
    !voiceItem && ownTeam && answers[ownTeam] !== undefined
      ? answers[ownTeam]
      : undefined;
  return {
    phase: valid.phase,
    currentItemIndex: valid.currentItemIndex,
    itemCount: CLOSEST_ITEM_COUNT,
    currentItemJson: JSON.stringify({
      id: item.id,
      prompt: item.prompt,
      // Player-facing shape only: never the raw ContentItem media object
      // (which can carry storage path/filename/mimetype/size).
      media: toSafeQuestionMedia(
        item.media as ContentItemMedia | null | undefined,
      ),
      ...(wholePicture ? { revealMedia: wholePicture } : {}),
      ...(item.slider ? { slider: publicSlider(item.slider) } : {}),
      ...(item.colourPart
        ? { colourPart: colourPartUrls(item.id, item.colourPart) }
        : {}),
    }),
    // The answer window only. While a reveal holds, `deadlineAt` is when the
    // room moves on, which is `advanceAt` — never a timer to draw.
    deadlineAt: revealed || waitingForJudge ? null : (valid.deadlineAt ?? null),
    ...(valid.phase === CLOSEST_REVEAL_PHASE
      ? {
          advanceAt:
            typeof valid.deadlineAt === 'string' ? valid.deadlineAt : null,
        }
      : {}),
    // The count before the first question: the question opens here. Every
    // screen derives the count from it and the server clock, so a reload
    // mid-count rejoins it.
    visibleFrom:
      typeof valid.visibleFrom === 'string' ? valid.visibleFrom : null,
    ...(typeof valid.pickingTeamId === 'string'
      ? { pickingTeamId: valid.pickingTeamId }
      : {}),
    // «تذكّر اللون»: the moment the picture loses its colour. Null shows grey,
    // never colour.
    ...(item.slider?.mode === 'colour-hue'
      ? {
          mediaGreyAt: pictureSeenAt(
            valid,
            revealed,
            item.slider.revealSeconds ?? CLOSEST_COLOUR_REVEAL_DEFAULT_SECONDS,
          ),
        }
      : {}),
    // «كم واحد في الصورة؟»: the moment the picture is taken away. Null hides
    // it while the question is open; the reveal shows it again.
    ...(item.slider?.mode === 'numeric-range' &&
    item.slider.pictureSeconds !== undefined
      ? {
          mediaHiddenAt: pictureSeenAt(
            valid,
            revealed,
            item.slider.pictureSeconds,
          ),
        }
      : {}),
    // «كم طوّلت الصرخة؟»: no screen shows a clock before this moment, or it
    // would be read as a stopwatch. Null keeps it hidden.
    ...(item.asksSoundLength
      ? {
          clockShownAt:
            !revealed && typeof valid.deadlineAt === 'string'
              ? new Date(
                  Date.parse(valid.deadlineAt) -
                    CLOSEST_SOUND_LENGTH_ANSWER_SECONDS * 1000,
                ).toISOString()
              : null,
        }
      : {}),
    // «تقليد الصوت»: when recording opens, after the clip has played. Derived
    // from the same server deadline, so every screen locks and unlocks
    // together and a reload cannot open it early.
    ...(voiceItem
      ? {
          voiceTurnTeamId:
            revealed || waitingForJudge ? null : closestVoiceTurnTeam(valid),
          // Both turns are over and the room waits for the judge.
          voiceVerdictPending: waitingForJudge,
          // For pages opened before `voiceVerdictPending` existed: naming a
          // team here is what stops their clock and shows their judging line.
          voiceJudgingTeamId: revealed
            ? null
            : waitingForJudge
              ? closestVoiceTurnTeam(valid)
              : voiceJudgingTeam(valid),
          recordOpensAt:
            !revealed &&
            !waitingForJudge &&
            typeof valid.deadlineAt === 'string' &&
            voiceJudgingTeam(valid) === null
              ? new Date(
                  new Date(valid.deadlineAt).getTime() -
                    CLOSEST_VOICE_MIMIC_TIMER_SECONDS * 1000,
                ).toISOString()
              : null,
        }
      : {}),
    teamIdsJson: JSON.stringify(teams),
    submissionStatusJson: JSON.stringify(
      Object.fromEntries(
        teams.map((teamId) => [
          teamId,
          answers[teamId] !== undefined ||
            pendingTakes[teamId] !== undefined ||
            voiceMeta[teamId] !== undefined ||
            waitingForJudge,
        ]),
      ),
    ),
    assignedParticipantIdsJson: JSON.stringify(assignedIds(assignments, teams)),
    ...(visibleOwnAnswer !== undefined
      ? { ownSubmittedValue: visibleOwnAnswer }
      : {}),
    ...(actor
      ? {
          actorTeamId: actor.teamId ?? null,
          isAssignedActor: teams.some(
            (teamId) =>
              assignmentFor(assignments, closestAnswerAction(teamId))
                ?.participantId === actor.participantId,
          ),
        }
      : {}),
    // The stages every screen follows on the server's clock. The result comes
    // whole with them: the room's screen must be able to go straight on when a
    // take will not play, and nothing is left to decide once it is resolved.
    ...(voiceReveal ? { voiceRevealJson: JSON.stringify(voiceReveal) } : {}),
    ...(revealed && latest
      ? { revealedResultJson: JSON.stringify(latest) }
      : {}),
    resultsJson: JSON.stringify(
      resultsOf(valid).map((result) =>
        revealed || result.itemIndex < Number(valid.currentItemIndex)
          ? result
          : { itemIndex: result.itemIndex },
      ),
    ),
  };
}

export const CLOSEST_GAMEPLAY_PLUGIN: GameplayModePlugin = {
  key: CLOSEST_MODE_KEY,
  version: 1,
  stateSchemaVersion: 1,
  contentItemIds: idsFrom('itemsJson', 'id'),
  currentContentItemId: (runtimeState, roundState) => {
    try {
      if (typeof runtimeState.itemsJson !== 'string') return undefined;
      const items = JSON.parse(runtimeState.itemsJson);
      if (runtimeState.currentItemIndex == null) return undefined;
      const index = Number(runtimeState.currentItemIndex);
      if (!Array.isArray(items) || !Number.isInteger(index) || index < 0)
        return undefined;
      const id = items[index]?.id;
      return typeof id === 'string' && id ? id : undefined;
    } catch {
      return undefined;
    }
  },
  // `deadlineAt` is cleared when an item resolves, but the phase is named anyway
  // so the reducer never has to infer liveness from a nullable field.
  deadline: {
    source: 'runtime-state',
    commandType: 'expire-closest-item',
    activePhases: ['collecting'],
    // A held reveal moves on by itself when its hold ends.
    commandTypeByPhase: { [CLOSEST_REVEAL_PHASE]: CLOSEST_ADVANCE_COMMAND },
    // Fair-start: the first item's clock is armed only once a presentation
    // surface is ready (see `activatePresentation`), so a slow client cold-start
    // never eats into the configured window.
    requiresPresentationActivation: true,
  },
  // Re-anchor the first item's deadline to activation time. Closest launches in
  // the `collecting` phase, so activation re-stamps that clock from `now`; the
  // configured window is unchanged — only its origin moves from launch to
  // activation. Later items already re-anchor when they open.
  //
  // The first question opens behind the shared one-time count: it becomes
  // visible at `visibleFrom` and its window starts there. The colour picture
  // and the voice clip are timed from the same deadline, so they start there
  // too.
  activatePresentation: (state, now, context) => {
    if (String((state as { phase?: unknown }).phase) !== 'collecting') {
      return state;
    }
    const counted =
      context?.presentationKind !== 'recurring' &&
      Number(state.currentItemIndex ?? 0) === 0;
    const opensAt = counted ? challengeCountVisibleFrom(now) : now;
    return {
      ...state,
      ...(counted ? { visibleFrom: opensAt.toISOString() } : {}),
      deadlineAt: new Date(
        opensAt.getTime() + activeItemTimerSeconds(state) * 1000,
      ).toISOString(),
    };
  },
  createInitialRuntimeState: (context) =>
    validateRuntime(context.initialState ?? {}),
  createInitialRoundState(context) {
    const runtime = validateRuntime(context.runtimeState ?? {});
    return validateRound({
      phase: runtime.phase,
      itemIndex: runtime.currentItemIndex,
    });
  },
  validateRuntimeState: validateRuntime,
  validateRoundState: validateRound,
  command(type) {
    if (type === 'submit-estimate') {
      return {
        type,
        authorization: 'connected-player',
        allowedRoundStatuses: ['active'],
        validatePayload: numericPayload,
      };
    }
    if (type === 'receive-voice-take') {
      return {
        type,
        // Sent only by the upload endpoint, for the player it authenticated.
        authorization: 'internal',
        allowedRoundStatuses: ['active'],
        validatePayload: takePayload,
      };
    }
    if (type === CLOSEST_VOICE_VERDICT_COMMAND) {
      return {
        type,
        authorization: 'internal',
        allowedRoundStatuses: ['active'],
        validatePayload: verdictPayload,
      };
    }
    if (type === CLOSEST_ADVANCE_COMMAND) {
      return {
        type,
        // The host, the scheduler when the hold ends (as the host), or the
        // picking team's navigator from their phone (`closestNavigator`).
        authorization: 'controller-or-navigator',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    }
    if (type === 'expire-closest-item') {
      return {
        type,
        // Invoked by the server scheduler under the controller identity. The
        // reducer still proves the persisted deadline elapsed, so a host cannot
        // force an early forfeit.
        authorization: 'controller',
        allowedRoundStatuses: ['active'],
        validatePayload: noPayload,
      };
    }
    return undefined;
  },
  handleCommand: handle,
  /**
   * Items up to and including the one on screen.
   *
   * `currentItemIndex` always names the item being played — advancing moves to
   * the next and presents it immediately — so a challenge abandoned at item 1
   * leaves items 2 and 3 unspent even though all three were drawn at launch.
   */
  presentedContentItemIds({ runtimeState }) {
    if (typeof runtimeState.itemsJson !== 'string') return [];
    let items: Array<{ id?: unknown }> = [];
    try {
      const parsed: unknown = JSON.parse(runtimeState.itemsJson);
      if (!Array.isArray(parsed)) return [];
      items = parsed as Array<{ id?: unknown }>;
    } catch {
      return [];
    }
    const index = Number(runtimeState.currentItemIndex);
    if (!Number.isInteger(index) || index < 0) return [];
    return items
      .slice(0, Math.min(index + 1, items.length))
      .map((item) => String(item?.id ?? ''))
      .filter(Boolean);
  },
  projectRuntimeState: (state) => publicState(state),
  projectRuntimeStateForActor: (state, actor) => publicState(state, actor),
  projectRoundState: validateRound,
};

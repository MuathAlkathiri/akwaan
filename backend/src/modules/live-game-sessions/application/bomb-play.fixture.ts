import { ProbeBombAnswer } from './probe-bomb-answer.use-case';
import { SubmitGameplayCommand } from './submit-gameplay-command.use-case';
import { GameplayAuthorization } from './gameplay-authorization';
import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';
import { GameplayTransactionUnitOfWork } from './gameplay-transaction.unit-of-work';
import { LiveSessionActor } from './live-session-actor';
import { pendingDeadline } from './gameplay-deadline.scheduler';
import { GameplayRuntime } from '../domain/gameplay-runtime';
import {
  LiveGameSession,
  LiveGameSessionState,
} from '../domain/live-game-session';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import {
  BOMB_CLIP_REPORT_COMMAND,
  BOMB_FINISH_BOOM_COMMAND,
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_MODE_KEY,
} from '../domain/bomb-gameplay.plugin';
import { ScoringService } from '../../scoring/application/scoring.service';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';

/**
 * القنبلة played through the real use case, plugin, authorization, session
 * clocks and snapshot, for the specs that measure it to the millisecond. Only
 * persistence and publishing are faked. Test support: nothing in the app
 * imports it.
 */
export const BOMB_T0 = new Date('2026-01-01T00:00:00.000Z');
export const TEAM_A = 'team-a';
export const TEAM_B = 'team-b';
export const HOST: LiveSessionActor = { kind: 'user', actorId: 'host' };
export const phone = (teamId: string): LiveSessionActor => ({
  kind: 'participant',
  actorId: `actor-${teamId}`,
  sessionId: 'session-1',
  participantId: `holder-${teamId}`,
  role: 'team-player',
  credentialVersion: 1,
});

export const bombItems = (count: number, clips: readonly number[] = []) =>
  Array.from({ length: count }, (_, index) => ({
    prompt: `سؤال ${index}`,
    media: {
      type: clips.includes(index) ? ('audio' as const) : ('image' as const),
      url: clips.includes(index)
        ? `/clip-${index}.mp3`
        : `/pic-${index}.webp`,
      altText: `وصف ${index}`,
    },
    acceptedAnswers: [
      `${index < 28 ? 'جواب' : 'كلمة'}${'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'[index % 28]}`,
    ],
  }));

export function bombPlay(
  options: {
    itemCount?: number;
    allocatedMs?: number;
    /** The one-time count's end; the first question appears here. */
    visibleFrom?: Date;
    /** The questions that are sounds, by index. */
    clips?: readonly number[];
  } = {},
) {
  const items = bombItems(options.itemCount ?? 4, options.clips);
  const visibleFrom = options.visibleFrom ?? BOMB_T0;
  const allocatedMs = options.allocatedMs ?? 45_000;
  const player = (teamId: string) => ({
    id: `holder-${teamId}`,
    actorId: `actor-${teamId}`,
    displayName: teamId,
    normalizedDisplayName: teamId,
    role: 'team-player' as const,
    teamId,
    reconnectTokenHash: `h-${teamId}`,
    ready: true,
    joinedAt: BOMB_T0,
    connected: true,
    connectedDeviceCount: 1,
    lastSeenAt: BOMB_T0,
    credentialVersion: 1,
  });
  const session = LiveGameSession.restore(
    {
      id: 'session-1',
      parentGameId: 'game-1',
      parentGameQuestionId: 'game-question-1',
      modeKey: BOMB_MODE_KEY,
      modeVersion: 1,
      status: 'active',
      controllerActorId: 'host',
      teams: [
        {
          id: TEAM_A,
          name: 'أ',
          active: true,
          clock: {
            allocatedMs,
            consumedMs: 0,
            running: true,
            startedAt: visibleFrom,
          },
        },
        {
          id: TEAM_B,
          name: 'ب',
          active: true,
          clock: { allocatedMs, consumedMs: 0, running: false },
        },
      ],
      participants: [player(TEAM_A), player(TEAM_B)],
      activeTeamId: TEAM_A,
      currentRound: 1,
      turnHistory: [],
      processedCommandIds: [],
      createdAt: BOMB_T0,
      lastTransitionAt: BOMB_T0,
      expiresAt: new Date(BOMB_T0.getTime() + 86_400_000),
      revision: 1,
    } as unknown as LiveGameSessionState,
    {
      key: BOMB_MODE_KEY,
      version: 1,
      initialTeamDurationMs: allocatedMs,
      minimumTeamCount: 2,
      maximumTeamCount: 2,
      onlyOneClockRuns: true,
      timePersistsBetweenTurns: true,
      expirationMs: 86_400_000,
      unjoinedExpirationMs: 86_400_000,
      defaultJoinPolicy: 'host-assigned',
      readyPlayersRequiredPerTeam: 1,
    },
  );
  const runtime = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: 'session-1',
    plugin: BOMB_GAMEPLAY_PLUGIN,
    commandId: 'create',
    actorId: 'host',
    now: BOMB_T0,
    expiresAt: new Date(BOMB_T0.getTime() + 86_400_000),
    initialState: {
      phase: 'ready',
      questionIndex: 0,
      questionsJson: JSON.stringify([
        { id: 'q1', prompt: items[0].prompt, items },
      ]),
      holderSetupJson: JSON.stringify({
        startedAt: BOMB_T0.toISOString(),
        teams: [TEAM_A, TEAM_B].map((teamId) => ({
          teamId,
          captainParticipantId: null,
          holderParticipantId: `holder-${teamId}`,
          autoAssigned: true,
        })),
      }),
    },
  });
  runtime.start('start', 'host', BOMB_T0);
  const round = runtime.createRound(
    {
      commandId: 'round',
      actorId: 'host',
      activeTeamId: TEAM_A,
      activeParticipantId: `holder-${TEAM_A}`,
    },
    BOMB_T0,
  );
  runtime.startRound(round.id, 'round-start', 'host', BOMB_T0);
  runtime.activatePresentation('activate', 'host', BOMB_T0);
  runtime.applyModeState({
    commandId: 'count-over',
    actorId: 'host',
    runtimeState: {
      ...runtime.serialize().runtimeState,
      visibleFrom: visibleFrom.toISOString(),
    },
    roundState: runtime.serialize().activeRound!.modeState,
    eventType: 'test-setup',
    eventPayload: {},
    now: BOMB_T0,
    sessionRevision: session.revision,
  });

  let now = BOMB_T0;
  let sequence = 0;
  const modes = new GameplayModeRegistry();
  const authorization = new GameplayAuthorization();
  const snapshots = new GameplayRuntimeSnapshotMapper(modes, authorization);
  const unitOfWork: GameplayTransactionUnitOfWork = {
    execute: (work) =>
      work({
        findSession: async () => session,
        findRuntime: async () => runtime,
        saveSession: async () => undefined,
        saveRuntime: async () => undefined,
      }),
  };
  const commands = new SubmitGameplayCommand(
    unitOfWork,
    modes,
    authorization,
    { now: () => now },
    { toSnapshot: () => ({ availableActions: [] }) } as never,
    snapshots,
    {
      publishEvent: () => undefined,
      publishSnapshot: () => undefined,
      publish: () => undefined,
    } as never,
    new ScoringService(new ScoringRuleRegistry()),
    {
      notifyRuntimeMutated: async () => undefined,
      enrichSnapshot: async (value: unknown) => value,
    } as never,
  );
  const probe = new ProbeBombAnswer(
    unitOfWork,
    modes,
    authorization,
    { now: () => now },
    commands,
  );
  const send = (
    commandType: string,
    payload: Record<string, string | number> = {},
    actor?: LiveSessionActor,
    provenance?: { serverOwned: true },
  ) => {
    sequence += 1;
    return commands.execute(
      {
        sessionId: 'session-1',
        actor: actor ?? phone(String(session.serialize().activeTeamId)),
        commandId: `command-${sequence}`,
        expectedSessionRevision: session.revision,
        expectedRuntimeRevision: runtime.revision,
        commandType,
        payload,
      },
      provenance,
    );
  };
  const play = {
    items,
    session,
    runtime,
    /** Milliseconds since the challenge opened. */
    at(ms: number) {
      now = new Date(BOMB_T0.getTime() + ms);
      return play;
    },
    now: () => now,
    send,
    answer: (index: number) =>
      send('submit-answer', { answer: items[index].acceptedAnswers[0] }),
    skip: () => send('skip'),
    /** The room's screen, about the clip it has to play. */
    clip: (state: 'ready' | 'blocked' | 'failed', itemIndex?: number) =>
      send(
        BOMB_CLIP_REPORT_COMMAND,
        {
          itemIndex:
            itemIndex ??
            Number(runtime.serialize().activeRound?.modeState.itemIndex),
          state,
        },
        HOST,
      ),
    /** The holder's mic, mid-sentence. */
    hear: (heard: string) =>
      probe.execute({
        sessionId: 'session-1',
        roundId: String(runtime.serialize().activeRound?.id),
        itemIndex: Number(runtime.serialize().activeRound?.modeState.itemIndex),
        heard,
        actor: phone(String(session.serialize().activeTeamId)),
      }),
    remaining(teamId: string, ms = now.getTime() - BOMB_T0.getTime()) {
      const { clock } = session
        .serialize()
        .teams.find((team) => team.id === teamId)!;
      const at = BOMB_T0.getTime() + ms;
      const live =
        clock.running && clock.startedAt
          ? Math.max(0, at - new Date(clock.startedAt).getTime())
          : 0;
      return Math.max(0, clock.allocatedMs - clock.consumedMs - live);
    },
    holder: () => session.serialize().activeTeamId,
    round: () => runtime.serialize().activeRound?.modeState,
    state: () => runtime.serialize().runtimeState,
    snapshot: (actor: LiveSessionActor = HOST) =>
      snapshots.toSnapshot(runtime, session, actor, now),
    /** What the deadline scheduler would arm for the state as it stands. */
    armed: () =>
      pendingDeadline(
        runtime.serialize(),
        BOMB_GAMEPLAY_PLUGIN.deadline,
        session as never,
      ),
    /** The server's own timer: fires whatever is armed, at its instant. */
    async fireDeadline() {
      const armed = play.armed();
      if (!armed || armed.kind !== 'mode-command') {
        throw new Error('No mode deadline is armed');
      }
      now = new Date(armed.deadlineAt);
      await send(armed.commandType, {}, HOST, { serverOwned: true });
      return armed;
    },
    finishBoom: () =>
      send(BOMB_FINISH_BOOM_COMMAND, {}, HOST, { serverOwned: true }),
    result: () =>
      JSON.parse(String(runtime.serialize().runtimeState.resultJson)),
  };
  return play;
}

/** The code a refused command carries, or `accepted`. */
export async function codeOf(attempt: Promise<unknown>): Promise<string> {
  try {
    await attempt;
    return 'accepted';
  } catch (error) {
    return String((error as { code?: string }).code ?? error);
  }
}

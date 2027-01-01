import { GameplayRuntime } from '../domain/gameplay-runtime';
import type {
  GameplayModeState,
  GameplayPluginContext,
} from '../domain/gameplay-mode.plugin';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import { LiveGameSession } from '../domain/live-game-session';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  assertRyoItemVisible,
  openRyoItemAssignments,
  RYO_CLIP_TAIL_MS,
  RYO_COUNT_LEAD_MS,
  RYO_COUNTDOWN_MS,
  RYO_GAMEPLAY_PLUGIN,
  RYO_TIMER_SECONDS,
} from '../domain/ryo-gameplay.plugin';
import { serializeTeamActionAssignments } from '../domain/team-action-assignment';
import { GameplayAuthorization } from './gameplay-authorization';
import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';
import type { LiveSessionActor } from './live-session-actor';

/**
 * A question that opens with a video clip: the clip on the shared screen, then
 * the question, and only then the clock.
 *
 * The media below has the stored ContentItem shape (`assets[0].url`), exactly
 * as `StartRyoGameplay` writes it, together with the storage fields and the
 * telling names a phone must never see.
 */
const T0 = new Date('2026-01-01T00:00:00.000Z');
const HOST = 'host';
const CLIP_URL = '/uploads/clips/clip-1.mp4';
const DURATION = 8_000;
const VIDEO = {
  type: 'video',
  assets: [
    {
      url: CLIP_URL,
      path: 'uploads/secret-path.mp4',
      filename: 'the-answer.mp4',
      mimetype: 'video/mp4',
      size: 123456,
      altText: 'اسم الترند',
      durationMs: DURATION,
    },
  ],
};

const item = (index: number, media: unknown) => ({
  id: `item-${index}`,
  itemIndex: index,
  prompt: { ar: `سؤال ${index + 1}` },
  media,
  answerMode: 'multiple_choice',
  correctOptionId: `right-${index}`,
  options: [
    { id: `wrong-${index}`, label: { ar: 'خيار ١' } },
    { id: `right-${index}`, label: { ar: 'خيار ٢' } },
  ],
  // As the launcher writes it: what each clip was, for the result alone.
  revealNotes: ['المقطع الأول: أغنية — صاحبها'],
});

const people = [
  { participantId: 'p-a', teamId: 'a', connected: true },
  { participantId: 'p-b', teamId: 'b', connected: true },
];

function runtimeState(
  media: unknown[],
  over: Partial<GameplayModeState> = {},
): GameplayModeState {
  return RYO_GAMEPLAY_PLUGIN.validateRuntimeState({
    challengeId: 'c',
    worldId: 'w',
    slotKey: 'slot_2',
    currentItemIndex: 0,
    startingTeamId: 'a',
    phase: 'intro',
    itemsJson: JSON.stringify(media.map((value, i) => item(i, value))),
    teamIdsJson: JSON.stringify(['a', 'b']),
    scoreEventsJson: '[]',
    resultsJson: '[]',
    teamActionJson: serializeTeamActionAssignments(
      openRyoItemAssignments({
        state: {
          rotations: [
            { teamId: 'a', order: ['p-a'], cursor: 0 },
            { teamId: 'b', order: ['p-b'], cursor: 0 },
          ],
          assignments: [],
          nextSequence: 1,
        },
        answeringTeamId: 'a',
        opposingTeamId: 'b',
        participants: people,
        now: T0,
      }).state,
    ),
    ...over,
  });
}

/** The first question held behind the barrier, as a launch leaves it. */
function heldRuntime(media: unknown): GameplayRuntime {
  const runtime = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: 'session-1',
    plugin: RYO_GAMEPLAY_PLUGIN,
    commandId: 'create',
    actorId: HOST,
    now: T0,
    expiresAt: new Date(T0.getTime() + 3_600_000),
    initialState: runtimeState([media, null, null]),
  });
  runtime.start('start', HOST, T0);
  const round = runtime.createRound(
    {
      commandId: 'round',
      actorId: HOST,
      activeTeamId: 'a',
      activeParticipantId: 'p-a',
    },
    T0,
  );
  runtime.startRound(round.id, 'round-start', HOST, T0);
  runtime.prepareInteraction(
    RYO_GAMEPLAY_PLUGIN.interaction!.preparePrompt(
      {
        sessionId: 'session-1',
        runtimeId: 'runtime-1',
        activeTeamId: 'a',
        awaitingPresentationActivation: true,
      },
      {
        itemJson: JSON.stringify(item(0, media)),
        opposingTeamId: 'b',
        answererParticipantId: 'p-a',
        deciderParticipantId: 'p-b',
      },
      T0,
    ),
    'prepare',
    HOST,
    T0,
  );
  return runtime;
}

const session = {
  serialize: () => ({
    id: 'session-1',
    status: 'active',
    controllerActorId: HOST,
    revision: 1,
    teams: [
      { id: 'a', name: 'أ', active: true },
      { id: 'b', name: 'ب', active: true },
    ],
    participants: people.map((person) => ({
      id: person.participantId,
      actorId: `actor-${person.participantId}`,
      displayName: person.participantId,
      role: 'team-player',
      teamId: person.teamId,
      connected: true,
    })),
  }),
} as unknown as LiveGameSession;

const host: LiveSessionActor = { kind: 'user', actorId: HOST };
const phone = (participantId: string): LiveSessionActor => ({
  kind: 'participant',
  actorId: `actor-${participantId}`,
  sessionId: 'session-1',
  participantId,
  role: 'team-player',
  credentialVersion: 1,
});

const snapshotFor = (runtime: GameplayRuntime, actor: LiveSessionActor) =>
  new GameplayRuntimeSnapshotMapper(
    new GameplayModeRegistry(),
    new GameplayAuthorization(),
  ).toSnapshot(runtime, session, actor, T0);

const refusal = (act: () => unknown): string => {
  try {
    act();
    return 'accepted';
  } catch (error) {
    if (error instanceof LiveSessionDomainError) return error.code;
    throw error;
  }
};

describe('اقرأ خصمك: a question that opens with a clip', () => {
  describe('the clock', () => {
    it('opens the first question after the count and then the whole clip', () => {
      const runtime = heldRuntime(VIDEO);
      runtime.activatePresentation('go', HOST, T0);
      const prompt = runtime.serialize().activeRound!.interaction!.prompt;
      const opens =
        T0.getTime() +
        RYO_COUNT_LEAD_MS +
        RYO_COUNTDOWN_MS +
        DURATION +
        RYO_CLIP_TAIL_MS;
      expect(prompt.visibleFrom!.getTime()).toBe(opens);
      expect(prompt.deadlineAt!.getTime()).toBe(
        opens + RYO_TIMER_SECONDS * 1000,
      );
    });

    it('opens a later question after its clip, with no count', () => {
      const activated = RYO_GAMEPLAY_PLUGIN.activatePresentation!(
        runtimeState([null, VIDEO, null], { currentItemIndex: 1 }),
        T0,
        { presentationKind: 'recurring' } as GameplayPluginContext,
      );
      const opens = T0.getTime() + DURATION + RYO_CLIP_TAIL_MS;
      expect(activated.interaction).toMatchObject({
        visibleFrom: new Date(opens),
        deadlineAt: new Date(opens + RYO_TIMER_SECONDS * 1000),
      });
    });

    it('refuses an answer sent while the clip is still playing', () => {
      const runtime = heldRuntime(VIDEO);
      runtime.activatePresentation('go', HOST, T0);
      const prompt = runtime.serialize().activeRound!.interaction!.prompt;
      const mid = new Date(prompt.visibleFrom!.getTime() - 1);
      expect(refusal(() => assertRyoItemVisible(prompt, mid))).toBe(
        'RYO_ITEM_NOT_STARTED',
      );
    });
  });

  describe('the barrier', () => {
    it('holds a later clip question until the screen has the clip', () => {
      const result = RYO_GAMEPLAY_PLUGIN.handleCommand(
        {
          sessionId: 's',
          runtimeId: 'r',
          now: T0,
          eligibleParticipants: people,
        } as GameplayPluginContext,
        {
          type: 'advance-ryo-item',
          payload: {},
          runtimeState: runtimeState([null, VIDEO, null], {
            currentItemIndex: 1,
            phase: 'between_items',
            deadlineAt: T0.toISOString(),
          }),
          roundState: {
            phase: 'resolved',
            itemIndex: 0,
            answeringTeamId: 'a',
            opposingTeamId: 'b',
          },
        },
      );
      expect(result.prepareNextPresentation).toBe(true);
      expect(result.nextInteraction?.awaitingPresentationActivation).toBe(true);
    });

    it('fails, rather than starting the clock, when the clip never arrives', () => {
      const policy = (media: unknown) =>
        RYO_GAMEPLAY_PLUGIN.presentationTimeoutPolicy!({
          runtimeState: runtimeState([media, null, null]),
          roundState: {},
        });
      expect(policy(VIDEO)).toBe('fail');
      expect(policy(null)).toBe('activate');
    });

    it('hands the clip to the shared screen alone', () => {
      const runtime = heldRuntime(VIDEO);
      const shared = snapshotFor(runtime, host);
      expect(shared.presentationSurface).toMatchObject({
        capability: 'shared',
        preloadVideoUrl: CLIP_URL,
      });
      for (const id of ['p-a', 'p-b']) {
        expect(JSON.stringify(snapshotFor(runtime, phone(id)))).not.toContain(
          '.mp4',
        );
      }
    });
  });

  describe('who sees what once it is open', () => {
    const media = (actor: LiveSessionActor) => {
      const runtime = heldRuntime(VIDEO);
      runtime.activatePresentation('go', HOST, T0);
      const snapshot = snapshotFor(runtime, actor);
      const payload = snapshot.activeRound!.interaction!.prompt!.payload;
      return {
        media: (JSON.parse(String(payload.itemJson)) as { media: unknown })
          .media,
        raw: JSON.stringify(snapshot),
      };
    };

    it('gives the shared screen the address and the length only', () => {
      const { media: seen, raw } = media(host);
      expect(seen).toEqual({
        type: 'video',
        url: CLIP_URL,
        durationMs: DURATION,
      });
      expect(raw).not.toMatch(/secret-path|the-answer|اسم الترند/);
    });

    it.each(['p-a', 'p-b'])('tells phone %s only that a clip plays', (id) => {
      const { media: seen, raw } = media(phone(id));
      expect(seen).toEqual({ type: 'video', durationMs: DURATION });
      expect(raw).not.toMatch(/\.mp4|the-answer|اسم الترند|correctOptionId/);
    });
  });

  describe('replay', () => {
    const replay = (now: Date, visibleFrom: Date, media: unknown = VIDEO) =>
      RYO_GAMEPLAY_PLUGIN.handleCommand(
        {
          sessionId: 's',
          runtimeId: 'r',
          now,
          interactionVisibleFrom: visibleFrom,
          interactionDeadlineAt: new Date(T0.getTime() + 60_000),
        } as GameplayPluginContext,
        {
          type: 'request-ryo-replay',
          payload: { itemIndex: 0 },
          runtimeState: runtimeState([media, null, null]),
          roundState: {
            phase: 'collecting',
            itemIndex: 0,
            answeringTeamId: 'a',
            opposingTeamId: 'b',
          },
        },
      );

    it('is allowed once the question is up', () => {
      expect(replay(T0, T0).roundState).toMatchObject({
        audioReplaySequence: 1,
        audioReplayItemIndex: 0,
      });
    });

    it('is refused while the clip is having its first run', () => {
      expect(refusal(() => replay(T0, new Date(T0.getTime() + 1_000)))).toBe(
        'RYO_REPLAY_UNAVAILABLE',
      );
    });
  });

  it.each([
    ['no length', [{ url: CLIP_URL }]],
    ['a length past the limit', [{ url: CLIP_URL, durationMs: 600_000 }]],
    ['no address', [{ url: ' ', durationMs: DURATION }]],
  ])('plays as a text question when the clip has %s', (_name, assets) => {
    const runtime = heldRuntime({ type: 'video', assets });
    runtime.activatePresentation('go', HOST, T0);
    const prompt = runtime.serialize().activeRound!.interaction!.prompt;
    expect(prompt.visibleFrom!.getTime()).toBe(
      T0.getTime() + RYO_COUNT_LEAD_MS + RYO_COUNTDOWN_MS,
    );
    expect(
      (JSON.parse(String(prompt.publicPayload.itemJson)) as { media: unknown })
        .media,
    ).toBeNull();
  });

  /**
   * A sound question on the same path: held until the shared screen has the
   * clip, replayable, and never on a phone. In the stored shape, which is where
   * it used to be taken for a question with no sound at all.
   */
  describe('a question that is a sound', () => {
    const SOUND_URL = '/uploads/clips/sound-1.mp3';
    const SOUND = {
      type: 'audio',
      assets: [
        { url: SOUND_URL, filename: 'the-answer.mp3', altText: 'اسم الأغنية' },
      ],
    };
    const LEAKS = /\.mp3|the-answer|اسم الأغنية/;

    it('gives the held clip to the shared screen and not to a phone', () => {
      const runtime = heldRuntime(SOUND);
      expect(snapshotFor(runtime, host).presentationSurface).toMatchObject({
        preloadAudioUrl: SOUND_URL,
      });
      for (const id of ['p-a', 'p-b']) {
        expect(JSON.stringify(snapshotFor(runtime, phone(id)))).not.toMatch(
          LEAKS,
        );
      }
    });

    it('still tells a phone only that there is a sound once it opens', () => {
      const runtime = heldRuntime(SOUND);
      runtime.activatePresentation('go', HOST, T0);
      const raw = JSON.stringify(snapshotFor(runtime, phone('p-a')));
      expect(raw).not.toMatch(LEAKS);
      expect(raw).toContain('audio');
    });

    it('names no song and no singer to anyone before the result', () => {
      const runtime = heldRuntime(SOUND);
      const everyone = [host, phone('p-a'), phone('p-b')];
      const seen = () =>
        everyone.map((actor) => JSON.stringify(snapshotFor(runtime, actor)));
      const told = expect.stringContaining('صاحبها');
      for (const raw of seen()) expect(raw).not.toEqual(told);
      runtime.activatePresentation('go', HOST, T0);
      for (const raw of seen()) {
        expect(raw).toContain('سؤال 1');
        expect(raw).not.toEqual(told);
        expect(raw).not.toContain('revealNotes');
      }
      const { prompt } = runtime.serialize().activeRound!.interaction!;
      const after = new Date(prompt.deadlineAt!.getTime() + 1);
      runtime.mutateInteraction(
        'close',
        HOST,
        after,
        (interaction, at) => interaction.close(at),
        'interaction-closed',
      );
      runtime.resolveInteraction(
        RYO_GAMEPLAY_PLUGIN.interaction!.createOutcome([], after, prompt)
          .outcome,
        'resolve',
        HOST,
        after,
        1,
      );
      expect(seen()[0]).toEqual(told);
    });

    it.each([1, 2])('holds question %i behind the barrier too', (next) => {
      const media = [null, null, null].map((_, i) =>
        i === next ? SOUND : null,
      );
      const result = RYO_GAMEPLAY_PLUGIN.handleCommand(
        {
          sessionId: 's',
          runtimeId: 'r',
          now: T0,
          eligibleParticipants: people,
        } as GameplayPluginContext,
        {
          type: 'advance-ryo-item',
          payload: {},
          runtimeState: runtimeState(media, {
            currentItemIndex: next,
            phase: 'between_items',
            deadlineAt: T0.toISOString(),
          }),
          roundState: {
            phase: 'resolved',
            itemIndex: next - 1,
            answeringTeamId: 'a',
            opposingTeamId: 'b',
          },
        },
      );
      expect(result.prepareNextPresentation).toBe(true);
    });
  });
});

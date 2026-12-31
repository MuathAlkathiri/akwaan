import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { BOMB_MIN_ITEMS } from '../../world-content/domain/bomb-content.policy';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  EKSHIFNI_REGION_ROLES,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import * as worldContentConstants from '../../world-content/domain/world-content.constants';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import {
  CreateGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from '../../live-game-sessions/application/gameplay-runtime.lifecycle';
import {
  CreateGameplayRuntime,
  GetGameplayRuntime,
} from '../../live-game-sessions/application/gameplay-runtime.queries';
import { GameplayInteractionUseCases } from '../../live-game-sessions/application/gameplay-interaction.use-cases';
import { pendingDeadline } from '../../live-game-sessions/application/gameplay-deadline.scheduler';
import { LIVE_SESSION_CLOCK } from '../../live-game-sessions/application/live-session-clock';
import {
  StartTeamTurn,
  SwitchActiveTeam,
} from '../../live-game-sessions/application/live-session-turn.use-cases';
import { GameplayModeRegistry } from '../../live-game-sessions/domain/gameplay-mode.registry';
import {
  GameplayCommandPayload,
  GameplayModeState,
} from '../../live-game-sessions/domain/gameplay-mode.plugin';
import {
  GameplayRuntime,
  GameplayRuntimeState,
} from '../../live-game-sessions/domain/gameplay-runtime';
import { GAMEPLAY_RUNTIME_REPOSITORY } from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { LIVE_GAME_SESSION_REPOSITORY } from '../../live-game-sessions/domain/live-game-session.repository';
import { BOMB_START_COMMAND } from '../../live-game-sessions/domain/bomb-holder-setup';
import { MARHALA_COMMANDS } from '../../live-game-sessions/domain/marhala-gameplay.plugin';
import { MOVING_XO_COMMANDS } from '../../live-game-sessions/domain/moving-xo-gameplay.plugin';
import {
  RYO_REVEAL_PHASE,
  advanceRyoChallengeState,
  holdRyoReveal,
} from '../../live-game-sessions/domain/ryo-gameplay.plugin';
import { buildQassaAtharDataset } from '../../live-game-sessions/domain/qassa-athar-content';
import { qassaAtharFixtureRecords } from '../../live-game-sessions/domain/qassa-athar.fixture';
import { MATCH_REPOSITORY } from '../persistence/match.repository';
import { MatchModule } from '../match.module';
import { AnswerAliasCatalogReader } from '../persistence/answer-alias-catalog.reader';
import {
  ChallengeLauncherRegistry,
  MatchChallengeLauncher,
} from './challenge-launcher.registry';
import { BombChallengeLauncher } from './bomb-challenge.launcher';
import { ContentExposureService } from './content-exposure.service';
import { QassaAtharCatalogService } from '../../world-content/application/qassa-athar-catalog.service';

/**
 * The exposure contract, held by every launcher the Match module registers.
 *
 * Each mechanic is started through its real launcher and its real start use
 * case, so the runtime under test has the shape production writes. «مين أقرب»
 * never recorded one shown question because its report read `contentItemId`
 * from items stored under `id`, and the spec that should have caught it built
 * the items by hand in the shape the code expected.
 *
 * Every piece of an item's content carries that item's marker, so what is on
 * screen is read from the mechanic's own projections and never from the state
 * the report itself reads.
 *
 * A new launcher fails here until it has a fixture.
 */
type Doc = Record<string, unknown>;
type Class<T = unknown> = new (...args: never[]) => T;

const WORLD = 'world-1';
const SESSION = 'session-1';
const HOST = 'host';
const TEAM_A = 'team-a';
const TEAM_B = 'team-b';
const TYPE = 'type-1';
const NOW = new Date('2026-12-19T10:00:00.000Z');

const idOf = (index: number) => `item-${index}`;
const mark = (index: number) => `mark${index}x`;
const ar = (index: number) => ({ ar: mark(index) });
const image = (index: number) => ({
  type: 'image',
  assets: [{ url: `https://cdn.test/${mark(index)}.jpg` }],
});
const match = (index: number) => ({
  mode: ChallengeAnswerMode.MATCH,
  acceptedAnswers: [`answer ${index}`],
});
const clues = (index: number) =>
  [5, 4, 3, 2, 1].map((value, at) => ({
    order: at + 1,
    value,
    text: ar(index),
  }));
const square = (index: number, assetOrigin: string) => ({
  media: image(index),
  provenance: {
    assetOrigin,
    sourceUrl: 'https://cdn.test/source',
    editedRegion: 'door',
    editModel: 'test-model',
  },
  width: 100,
  height: 100,
  orientation: 'square',
});

interface Move {
  type: string;
  payload?: GameplayCommandPayload;
  teamId?: string;
}

/** The server's own draw for an on-demand mechanic, marked like the rest. */
const drawn = (index: number, extra: Doc): GameplayCommandPayload => ({
  questionJson: JSON.stringify({
    contentItemId: idOf(index),
    scopeId: 'scope-0',
    prompt: ar(index),
    acceptedAnswers: [`answer ${index}`],
    ...extra,
  }),
});

interface Fixture {
  /** How many items the Match binds at launch; 0 for an on-demand mechanic. */
  count: number;
  item?: (index: number) => Doc;
  /** The state as it stands on the second item: a real start, moved one on. */
  second?: { runtime?: Doc; round?: Doc };
  /** Commands that put the first on-demand question in front of a team. */
  open?: Array<{ type: string; payload: GameplayCommandPayload }>;
  /**
   * What a player or the host does when no clock is running, to play on to the
   * end. A mechanic whose clocks carry it all the way needs none.
   */
  play?: (state: GameplayRuntimeState) => Move;
  /** What the room does before the first item may be played. */
  setup?: Move[];
  /** How many of the bound items a run to the end shows; all when absent. */
  shownAtEnd?: number | 'varies';
  /** For content the screens never name: the ids shown so far. */
  shown?: (state: GameplayModeState) => string[];
}

const FIXTURES: Record<string, Fixture> = {
  bomb: {
    count: BOMB_MIN_ITEMS,
    item: (index) => ({ answerPayload: match(index) }),
    second: { round: { itemIndex: 1 } },
    setup: [{ type: BOMB_START_COMMAND }],
    // One skip, then the clock runs out on the second picture: the rest of the
    // deck was never on a screen.
    play: ({ activeRound }) => ({
      type:
        Number(activeRound!.modeState.itemIndex) < 1 ? 'skip' : 'expire-team',
    }),
    shownAtEnd: 2,
  },
  closest: {
    count: 3,
    item: () => ({
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 19 },
    }),
    second: { runtime: { currentItemIndex: 1 } },
  },
  combo: {
    count: 8,
    item: (index) => ({
      answerPayload: match(index),
      mechanicPayload: { comboStage: (index % 4) + 1 },
    }),
    second: { runtime: { questionIndex: 1 } },
    // Each team's run breaks on its first question when the clock runs out.
    shownAtEnd: 2,
  },
  ekshifni: {
    count: 3,
    item: (index) => ({
      answerPayload: match(index),
      media: image(index),
      mechanicPayload: {
        variant: 'ekshifni',
        regions: EKSHIFNI_REGION_ROLES.map((role, at) => ({
          localId: `r${at}`,
          role,
          shape: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
        })),
      },
    }),
    second: { runtime: { currentImageIndex: 1 } },
    play: () => ({ type: 'advance-ekshifni' }),
  },
  'first-note': {
    count: 3,
    item: (index) => ({
      answerPayload: match(index),
      media: { ...image(index), type: 'audio' },
      mechanicPayload: { contextualClue: ar(index) },
    }),
    second: { runtime: { currentSongIndex: 1 } },
    // One bid, a pass, and two wrong answers: the shortest unwon song.
    play: ({ runtimeState: state }): Move =>
      state.phase === 'auction'
        ? {
            teamId: String(state.biddingTeamId),
            ...(state.currentBidSeconds == null
              ? { type: 'submit-first-note-bid', payload: { seconds: 10 } }
              : { type: 'pass-first-note-bid' }),
          }
        : {
            type: 'submit-first-note-answer',
            payload: { answer: 'غلط' },
            teamId: String(state.answerOwnerTeamId),
          },
  },
  'la-tahriqha': {
    count: 3,
    item: (index) => ({
      answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
      mechanicPayload: {
        variant: 'la-tahriqha',
        dishName: ar(index),
        ingredients: Array.from({ length: 8 }, (_, at) => ({
          localId: `i${at}`,
          label: { ar: `مكون ${at}` },
          correct: at < 5,
        })),
      },
    }),
    second: { runtime: { currentDishIndex: 1 } },
  },
  laqatha: {
    count: 3,
    item: (index) => ({
      answerPayload: match(index),
      mechanicPayload: { clues: clues(index) },
    }),
    second: { runtime: { currentQuestionIndex: 1 } },
  },
  marhala: {
    count: 0,
    open: [
      {
        type: MARHALA_COMMANDS.chooseDifficulty,
        payload: { difficulty: 'easy' },
      },
      {
        type: MARHALA_COMMANDS.openQuestion,
        payload: drawn(0, { difficulty: 'easy' }),
      },
    ],
    // A second question for the other team, then nothing is left to draw.
    play: ({ runtimeState: state }): Move =>
      (JSON.parse(String(state.turnsJson)) as unknown[]).length < 2
        ? {
            type: MARHALA_COMMANDS.openQuestion,
            payload: drawn(1, { difficulty: state.selectedDifficulty }),
          }
        : { type: MARHALA_COMMANDS.exhausted },
    shownAtEnd: 2,
  },
  'moving-xo': {
    count: 0,
    open: [
      {
        type: MOVING_XO_COMMANDS.openQuestion,
        payload: drawn(0, { answerMode: 'match' }),
      },
    ],
    play: ({ runtimeState: state }): Move =>
      (state.presentedContentItemIds as unknown as string[]).length < 2
        ? {
            type: MOVING_XO_COMMANDS.openQuestion,
            payload: drawn(1, { answerMode: 'match' }),
          }
        : { type: MOVING_XO_COMMANDS.exhausted },
    shownAtEnd: 2,
  },
  'odd-piece': {
    count: 3,
    item: (index) => ({
      answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
      mechanicPayload: {
        variant: 'odd-piece',
        version: 2,
        difficulty: ['easy', 'medium', 'hard'][index],
        targetVehicleIdentity: `target-${index}`,
        targetVehicleLabel: 'هدف',
        intruderVehicleIdentity: `intruder-${index}`,
        intruderVehicleLabel: 'دخيل',
        intruderPartIdentity: `part-${index}`,
        intruderPartLabel: 'قطعة',
        modifiedImage: square(index, 'ai-edited'),
        originalImage: square(index, 'authentic'),
        hotspot: {
          polygon: [
            { x: 0.2, y: 0.2 },
            { x: 0.5, y: 0.2 },
            { x: 0.5, y: 0.5 },
            { x: 0.2, y: 0.5 },
          ],
          tolerance: 0.01,
        },
      },
    }),
    second: { runtime: { currentPuzzleIndex: 1 } },
  },
  'one-clue': {
    count: 3,
    item: (index) => ({
      answerPayload: match(index),
      mechanicPayload: { clues: clues(index) },
    }),
    second: { runtime: { currentItemIndex: 1 } },
    play: () => ({ type: 'advance-one-clue-item' }),
  },
  'qassa-athar': {
    count: 0,
    // The hidden animal is named on no screen until the round ends.
    shown: (state) =>
      (JSON.parse(String(state.secretContentItemIdsJson)) as string[]).slice(
        0,
        Number(state.roundIndex) + 1,
      ),
    shownAtEnd: 3,
  },
  rakkibha: {
    count: 3,
    // Nobody assembles a puzzle before the race clock ends, and each team opens
    // on its own, drawn at random: one puzzle or two.
    shownAtEnd: 'varies',
    item: (index) => ({
      answerPayload: { mode: ChallengeAnswerMode.MATCH },
      mechanicPayload: {
        variant: worldContentConstants.RAKKIBHA_VARIANT,
        family: worldContentConstants.RAKKIBHA_VARIANT,
        instruction: ar(index),
        reference: { media: image(index) },
        authorSafetyConfirmation: true,
        correctCanonicalIdentity: 'right',
        supportedTeamSizes: worldContentConstants.RAKKIBHA_TEAM_SIZES,
        candidateViews: [0, 1].map((view) => ({
          id: `view-${view}`,
          candidates: [0, 1].map((candidate) => ({
            localId: `c-${view}-${candidate}`,
            canonicalIdentity:
              view + candidate === 0 ? 'right' : `wrong-${view}-${candidate}`,
            media: image(index),
          })),
        })),
      },
    }),
  },
  'read-your-opponent': {
    count: 3,
    item: (index) => ({
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: ['a', 'b', 'c', 'd'].map((id) => ({
          id,
          label: { ar: `${mark(index)} ${id}` },
        })),
        correctOptionId: 'a',
      },
    }),
    second: { runtime: { currentItemIndex: 1 }, round: { itemIndex: 1 } },
  },
  'top-5': {
    // Two topics, and the third only when they end level.
    count: 3,
    item: (index) => ({
      answerPayload: { mode: ChallengeAnswerMode.TOP_5 },
      mechanicPayload: {
        variant: 'keep-or-give',
        title: mark(index),
        rankingBasis: 'basis',
        sourceLabel: 'source',
        entries: Array.from({ length: 10 }, (_, at) => ({
          id: `e${at}`,
          label: `${mark(index)} ${at}`,
          rank: at < 5 ? at + 1 : null,
        })),
      },
    }),    second: { runtime: { topicIndex: 1 } },
  },
  'travel-call': {
    count: 3,
    item: (index) => ({
      media: image(index),
      answerPayload: { mode: ChallengeAnswerMode.TRAVEL_CALL },
      mechanicPayload: {
        variant: 'travel-call',
        mapKey: 'western-europe',
        answer: 'landmark',
        // The clue carries the mark, and a clue may not say the place.
        placeName: { ar: `place ${index}` },
        country: ar(index),
        // No play asks about one country twice.
        countryIso3: ['ITA', 'FRA', 'ESP'][index],
        lat: 41.9,
        lng: 12.5,
        positionSource: 'https://cdn.test/position',
        forbidden: [0, 1, 2].map((word) => ({
          label: `secret ${index} ${word}`,
          forms: [`secret ${index} ${word}`],
        })),
        clues: [ar(index), ar(index), ar(index)],
        clueSources: ['https://cdn.test/clues'],
      },
    }),
    // The first place opens when the count's own clock ends.
    open: [{ type: 'expire-travel-call', payload: {} }],
    second: { runtime: { roundIndex: 1 } },
  },
  eraser: {
    count: 8,
    // Two offered in each of four rounds; only the drawn one is spent.
    shownAtEnd: 4,
    item: (index) => ({
      // Never on a screen; it also may not say the word.
      prompt: { ar: 'ارسموا' },
      answerPayload: { mode: ChallengeAnswerMode.ERASER },
      mechanicPayload: {
        variant: 'eraser',
        word: 'كلمة',
        // The mark is on what only a word being drawn puts on a screen: the
        // word passed over beside it is seen by one player and not spent.
        accepted: [mark(index)],
        difficulty: 'easy',
      },
    }),
    // The first drawer chooses when the count's own clock ends.
    open: [
      { type: 'expire-eraser', payload: {} },
      { type: 'pick-eraser-word', payload: { roundIndex: 0, index: 0 } },
    ],
    second: {
      runtime: {
        roundIndex: 1,
        wordId: 'item-1',
        resultsJson: JSON.stringify([{ contentItemId: 'item-0', points: {} }]),
      },
    },
  },
};

const participants = [
  { id: 'a1', teamId: TEAM_A },
  { id: 'a2', teamId: TEAM_A },
  { id: 'b1', teamId: TEAM_B },
  { id: 'b2', teamId: TEAM_B },
].map((entry) => ({
  ...entry,
  role: 'team-player',
  connected: true,
  ready: true,
  displayName: entry.id,
}));

const providers = Reflect.getMetadata('providers', MatchModule) as unknown[];
const LAUNCHERS = providers.filter(
  (provider): provider is Class<MatchChallengeLauncher> =>
    typeof provider === 'function' &&
    provider.name.endsWith('ChallengeLauncher'),
);

/** Constructs a provider the way Nest would: real, except where faked. */
function build<T>(target: Class<T>, fakes: Map<unknown, unknown>): T {
  const types = (Reflect.getMetadata('design:paramtypes', target) ??
    []) as unknown[];
  const injected = (Reflect.getMetadata('self:paramtypes', target) ??
    []) as Array<{ index: number; param: unknown }>;
  const tokens = types.map(
    (type, index) =>
      injected.find((entry) => entry.index === index)?.param ?? type,
  );
  const args = tokens.map((token) => {
    if (!fakes.has(token)) fakes.set(token, build(token as Class, fakes));
    return fakes.get(token);
  });
  return new target(...(args as never[]));
}

function harness(Launcher: Class<MatchChallengeLauncher>) {
  const modes = new GameplayModeRegistry();
  const prompts: unknown[] = [];
  let runtime!: GameplayRuntime;
  let slug = '';
  const session = {
    id: SESSION,
    revision: 1,
    controllerActorId: HOST,
    serialize: () => ({
      id: SESSION,
      status: 'active',
      activeTeamId: TEAM_A,
      teams: [
        { id: TEAM_A, name: 'أ', active: true },
        { id: TEAM_B, name: 'ب', active: true },
      ],
      participants,
    }),
    allocateChallengeTeamClocks: () => undefined,
    completeCommand: () => undefined,
  };
  const configuration = {
    worldId: WORLD,
    challengeTypeId: TYPE,
    isEnabled: true,
  };
  let command = 0;
  const next = () => `cmd-${(command += 1)}`;
  const fakes = new Map<unknown, unknown>([
    [ChallengeLauncherRegistry, new ChallengeLauncherRegistry()],
    [
      GAMEPLAY_RUNTIME_REPOSITORY,
      { findBySessionId: () => Promise.resolve(runtime) },
    ],
    [
      LIVE_GAME_SESSION_REPOSITORY,
      {
        findById: () => Promise.resolve(session),
        save: () => Promise.resolve(),
      },
    ],
    [LIVE_SESSION_CLOCK, { now: () => NOW }],
    [
      ContentItemRepository,
      {
        findById: (id: string) => {
          const index = Number(id.replace('item-', ''));
          return Promise.resolve({
            _id: id,
            worldId: WORLD,
            scopeId: `scope-${index}`,
            status: ContentItemStatus.READY,
            compatibleChallengeTypeIds: [TYPE],
            prompt: ar(index),
            ...FIXTURES[slug].item!(index),
          });
        },
      },
    ],
    [
      ChallengeTypeRepository,
      { findById: () => Promise.resolve({ _id: TYPE, slug }) },
    ],
    [
      WorldChallengeConfigurationRepository,
      {
        findByWorldAndSlot: () => Promise.resolve(configuration),
        findByWorldAndChallengeType: () => Promise.resolve(configuration),
      },
    ],
    [
      CreateGameplayRuntime,
      {
        execute: (input: {
          modeKey: string;
          modeVersion: number;
          initialState: GameplayModeState;
        }) => {
          runtime = GameplayRuntime.create({
            id: 'runtime-1',
            sessionId: SESSION,
            plugin: modes.resolve(input.modeKey, input.modeVersion),
            initialState: input.initialState,
            commandId: next(),
            actorId: HOST,
            now: NOW,
            expiresAt: new Date(NOW.getTime() + 3_600_000),
          });
          return Promise.resolve();
        },
      },
    ],
    [
      StartGameplayRuntime,
      { execute: () => Promise.resolve(runtime.start(next(), HOST, NOW)) },
    ],
    [
      CreateGameplayRound,
      {
        execute: (input: {
          activeTeamId?: string;
          activeParticipantId?: string;
        }) =>
          Promise.resolve(
            runtime.createRound(
              {
                commandId: next(),
                actorId: HOST,
                activeTeamId: input.activeTeamId ?? TEAM_A,
                activeParticipantId: input.activeParticipantId ?? 'a1',
              },
              NOW,
            ),
          ),
      },
    ],
    [
      StartGameplayRound,
      {
        execute: (input: { roundId: string }) =>
          Promise.resolve(runtime.startRound(input.roundId, next(), HOST, NOW)),
      },
    ],
    [GetGameplayRuntime, { execute: () => Promise.resolve() }],
    [
      GameplayInteractionUseCases,
      {
        prepare: (input: unknown) => Promise.resolve(void prompts.push(input)),
        open: () => Promise.resolve(),
      },
    ],
    [StartTeamTurn, { execute: () => Promise.resolve() }],
    [SwitchActiveTeam, { execute: () => Promise.resolve() }],
    [ConfigService, new ConfigService({})],
    [
      AnswerAliasCatalogReader,
      { autocompleteLibrary: () => Promise.resolve(undefined) },
    ],
    [
      MATCH_REPOSITORY,
      { findById: () => Promise.resolve({ selectedScopeIds: () => ['wild'] }) },
    ],
    [ScopeRepository, { findByIds: () => Promise.resolve([{ slug: 'wild' }]) }],
    [
      QassaAtharCatalogService,
      {
        load: () =>
          Promise.resolve(buildQassaAtharDataset(qassaAtharFixtureRecords())),
      },
    ],
    [
      ContentExposureService,
      { selectable: (_: unknown, ids: string[]) => Promise.resolve(ids) },
    ],
  ]);
  const launcher = build(Launcher, fakes);
  slug = launcher.key;
  const fixture = FIXTURES[slug];
  const launchIds = Array.from({ length: fixture?.count ?? 0 }, (_, at) =>
    idOf(at),
  );
  const plugin = () => {
    const state = runtime.serialize();
    return modes.resolve(state.modeKey, state.modeVersion);
  };
  const send = (
    type: string,
    payload: GameplayCommandPayload = {},
    now: Date = NOW,
    teamId = TEAM_A,
  ) => {
    const state = runtime.serialize();
    const round = state.activeRound!;
    // The phone the mechanic gave the turn to, where it gave it to one.
    const teammates = participants.filter((entry) => entry.teamId === teamId);
    const turns = JSON.parse(
      String(state.runtimeState.teamActionJson ?? '{}'),
    ) as { assignments?: unknown[] };
    const held = JSON.stringify(turns.assignments ?? []);
    const submitter =
      teammates.find((entry) =>
        held.includes(`"participantId":"${entry.id}"`),
      ) ?? teammates[0];
    const handled = plugin().handleCommand(
      {
        sessionId: SESSION,
        runtimeId: state.id,
        roundId: round.id,
        activeTeamId: teamId,
        activeParticipantId: 'a1',
        submitterParticipantId: submitter.id,
        eligibleParticipants: participants.map((entry) => ({
          participantId: entry.id,
          teamId: entry.teamId,
          connected: true,
        })),
        serverOwnedCommand: true,
        runtimeState: state.runtimeState,
        now,
      },
      {
        type,
        payload,
        runtimeState: state.runtimeState,
        roundState: round.modeState,
      },
    );
    if (handled.nextInteraction) prompts.push(handled.nextInteraction.input);
    runtime.applyModeState({
      commandId: next(),
      actorId: HOST,
      runtimeState: handled.runtimeState,
      roundState: handled.roundState,
      eventType: handled.eventType,
      eventPayload: handled.eventPayload,
      now,
      sessionRevision: 1,
      activeParticipantId: handled.assignment?.participantId,
    });
    if (handled.prepareNextPresentation)
      runtime.prepareNextPresentation(next(), HOST, now);
  };
  /** Every surface has the item that was being held back: it opens. */
  const openPrepared = (now: Date): boolean => {
    const checkpoint = runtime.serialize().currentPresentation;
    if (checkpoint?.status !== 'prepared') return false;
    runtime.activateCurrentPresentation(
      checkpoint.generation,
      next(),
      HOST,
      now,
    );
    return true;
  };
  /** An item settles through the interaction, as `applyRyoResolution` does. */
  const resolveRyoItem = (now: Date) => {
    const state = runtime.serialize();
    runtime.applyModeState({
      commandId: next(),
      actorId: 'system',
      runtimeState: holdRyoReveal(
        advanceRyoChallengeState(state.runtimeState, [{ id: next() }], {}),
        now,
      ),
      roundState: { ...state.activeRound!.modeState, phase: 'resolved' },
      eventType: 'ryo-item-resolved',
      eventPayload: {},
      now,
      sessionRevision: 1,
    });
  };
  return {
    launcher,
    fixture,
    launchIds,
    async start() {
      await launcher.launch({
        sessionId: SESSION,
        actorId: HOST,
        matchId: 'match-1',
        occurrenceIndex: 0,
        worldId: WORLD,
        slotKey: WorldChallengeSlotKey.SLOT_1,
        challengeTypeId: TYPE,
        challengeTypeSlug: slug,
        contentItemIds: launchIds,
        startingTeamId: TEAM_A,
      });
    },
    activate() {
      runtime.activatePresentation(next(), HOST, NOW);
      for (const { type, payload } of fixture.open ?? [])
        send(type, payload, new Date(NOW.getTime() + 10_000));
      openPrepared(NOW);
    },
    /**
     * Plays the challenge to its own end through the mechanic's real reducer,
     * then closes the runtime the way production does, and returns the runtime
     * the Match reads plus everything that was on a screen along the way.
     */
    finish(play = fixture.play): {
      terminal: GameplayRuntimeState;
      seen: string[];
    } {
      const seen = new Set<string>();
      let now = new Date(NOW.getTime() + 10_000);
      for (const move of fixture.setup ?? [])
        send(move.type, move.payload, now, move.teamId);
      if (!runtime.serialize().presentationActivatedAt)
        runtime.activatePresentation(next(), HOST, now);
      for (let step = 0; ; step += 1) {
        if (step > 200) throw new Error(`${slug} never ended`);
        const state = this.state();
        const { runtimeState } = state;
        for (const id of fixture.shown?.(runtimeState) ?? this.onScreen(state))
          seen.add(id);
        if (
          runtimeState.phase === 'completed' ||
          state.activeRound!.modeState.phase === 'completed'
        )
          break;
        if (openPrepared(now)) continue;
        if (
          slug === 'read-your-opponent' &&
          runtimeState.phase !== RYO_REVEAL_PHASE
        ) {
          resolveRyoItem(now);
          continue;
        }
        const pending = pendingDeadline(state, plugin().deadline);
        if (pending?.kind === 'mode-command') {
          now = new Date(
            Math.max(now.getTime(), Date.parse(pending.deadlineAt)) + 1,
          );
          send(pending.commandType, {}, now);
          continue;
        }
        const move = play!(state);
        // Past any count that still hides the item.
        now = new Date(now.getTime() + 10_000);
        send(move.type, move.payload, now, move.teamId);
      }
      runtime.completeRound({
        roundId: runtime.serialize().activeRound!.id,
        commandId: next(),
        actorId: HOST,
        reason: 'completed',
        now,
      });
      runtime.complete(next(), HOST, now);
      return { terminal: this.state(), seen: [...seen] };
    },
    state: (): GameplayRuntimeState => {
      const state = runtime.serialize();
      // The barrier is another spec's subject. Bomb holds its own activation
      // until each team names a holder, so the stamp is set here for all.
      return { ...state, presentationActivatedAt: NOW.toISOString() };
    },
    presented: (state: GameplayRuntimeState) =>
      launcher.presentedContentItemIds!({
        runtime: state,
        orderedContentItemIds: launchIds,
      }),
    /** Ids of the items whose content any screen shows in this state. */
    onScreen(state: GameplayRuntimeState): string[] {
      const mode = plugin();
      const round = state.activeRound!;
      const screens = [
        mode.projectRuntimeState(state.runtimeState),
        mode.projectRoundState(round.modeState),
        round.interaction,
        prompts,
        ...participants.map((entry) =>
          mode.projectRuntimeStateForActor?.(state.runtimeState, {
            kind: 'participant',
            actorId: `actor-${entry.id}`,
            sessionId: SESSION,
            participantId: entry.id,
            role: 'team-player',
            teamId: entry.teamId,
            credentialVersion: 1,
          } as never),
        ),
      ];
      const text = JSON.stringify(screens);
      return Array.from({ length: Math.max(2, fixture.count) }, (_, at) => at)
        .filter((at) => text.includes(mark(at)))
        .map(idOf);
    },
  };
}

describe('every launcher reports exactly what it showed', () => {
  beforeAll(() => {
    // «ركّبها» is switched off for new Matches; its report is still audited, so
    // switching it back on cannot bring back unrecorded questions.
    jest
      .spyOn(worldContentConstants, 'isRetiredMechanic')
      .mockReturnValue(false);
  });
  afterAll(() => jest.restoreAllMocks());

  it('has a fixture for every launcher the Match module registers', () => {
    const keys = LAUNCHERS.map((entry) => harness(entry).launcher.key);
    expect(keys.sort()).toEqual(Object.keys(FIXTURES).sort());
  });

  const named = LAUNCHERS.map((entry) => [entry.name, entry] as const);

  it.each(named)(
    '%s reports the opening item, by its own id',
    async (_name, Launcher) => {
      const h = harness(Launcher);
      await h.start();
      h.activate();
      const state = h.state();
      const presented = h.presented(state);
      const shown = h.fixture.shown?.(state.runtimeState) ?? h.onScreen(state);

      expect(shown.length).toBeGreaterThan(0);
      expect([...presented].sort()).toEqual([...shown].sort());
      // An on-demand mechanic binds nothing at launch; every other one may
      // only spend what the Match bound, or the ledger drops the report.
      if (h.launchIds.length)
        expect(h.launchIds).toEqual(expect.arrayContaining(presented));
    },
  );

  it.each(named.filter(([, entry]) => harness(entry).fixture?.second))(
    '%s adds the second item when play reaches it, and no more',
    async (_name, Launcher) => {
      const h = harness(Launcher);
      await h.start();
      h.activate();
      const first = h.state();
      const second: GameplayRuntimeState = {
        ...first,
        runtimeState: {
          ...first.runtimeState,
          ...h.fixture.second!.runtime,
        } as GameplayModeState,
        activeRound: {
          ...first.activeRound!,
          modeState: {
            ...first.activeRound!.modeState,
            ...h.fixture.second!.round,
          } as GameplayModeState,
        },
      };
      const before = h.presented(first);
      const after = h.presented(second);
      expect(after).toHaveLength(2);
      expect(after).toEqual(expect.arrayContaining(before));
      expect(h.launchIds).toEqual(expect.arrayContaining(after));
    },
  );

  // Completing a runtime discards its round, so a report that reads the round
  // is right all the way through and empty at the one moment the Match records
  // it — which made the position «غير متاح» in every replay (2026-12-22).
  it.each(named)(
    '%s still reports exactly what it showed once it has finished',
    async (_name, Launcher) => {
      const h = harness(Launcher);
      await h.start();
      h.activate();
      const { terminal, seen } = h.finish();

      expect(terminal.status).toBe('completed');
      expect(terminal.activeRound).toBeUndefined();
      expect(h.launcher.detectTerminal(terminal)).toBe(true);
      const count = h.fixture.shownAtEnd ?? h.fixture.count;
      if (count === 'varies') expect(seen.length).toBeGreaterThan(0);
      else expect(seen).toHaveLength(count);
      expect([...h.presented(terminal)].sort()).toEqual([...seen].sort());
    },
  );

  it('a Bomb that runs out of pictures reports its whole deck', async () => {
    const h = harness(BombChallengeLauncher);
    await h.start();
    h.activate();
    const { terminal } = h.finish(() => ({ type: 'skip' }));

    expect(h.presented(terminal)).toEqual(h.launchIds);
  });
});

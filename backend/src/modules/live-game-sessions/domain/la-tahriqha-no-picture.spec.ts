import {
  LA_TAHRIQHA_GAMEPLAY_PLUGIN,
  LaTahriqhaRuntimeDish,
  laTahriqhaDishAction,
} from './la-tahriqha-gameplay.plugin';
import {
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import {
  assignNextTeamAction,
  buildTeamRotations,
  createTeamActionAssignmentState,
  EligibleParticipant,
  serializeTeamActionAssignments,
} from './team-action-assignment';

/**
 * Owner, 2026-12-19: «لا تحرقها» shows no dish photo at all. Items already
 * published, and matches already in play, still hold one: no screen gets it.
 */
const TEAMS = ['team-a', 'team-b'];
const START = new Date('2026-09-17T18:00:00.000Z');
// Past the 3-2-1 count, where the branch has one.
const PLAYING = new Date(START.getTime() + 10_000);

const participants: EligibleParticipant[] = TEAMS.map((teamId) => ({
  participantId: `${teamId}-p1`,
  teamId,
  connected: true,
}));

const dishWithPhoto = (index: number): LaTahriqhaRuntimeDish => ({
  id: `item-${index}`,
  dishName: `طبق ${index}`,
  media: {
    type: 'image',
    assets: [{ url: `/uploads/dish-${index}.webp`, altText: 'الطبق' }],
  },
  ingredients: Array.from({ length: 8 }, (_unused, card) => ({
    localId: `d${index}-${card + 1}`,
    label: `مكوّن ${card + 1}`,
    correct: card < 5,
  })),
  timerSeconds: 30,
});

const launched = (): GameplayModeState => {
  let assignments = createTeamActionAssignmentState(
    buildTeamRotations({ teams: TEAMS, participants, randomIndex: () => 0 }),
  );
  for (const teamId of TEAMS) {
    assignments = assignNextTeamAction(assignments, {
      teamId,
      action: laTahriqhaDishAction(teamId),
      participants,
      now: START,
    }).state;
  }
  return LA_TAHRIQHA_GAMEPLAY_PLUGIN.validateRuntimeState({
    dishesJson: JSON.stringify([1, 2, 3].map(dishWithPhoto)),
    teamIdsJson: JSON.stringify(TEAMS),
    currentDishIndex: 0,
    phase: 'preparing',
    deadlineAt: null,
    selectionsJson: JSON.stringify({ 'team-a': [], 'team-b': [] }),
    lockedJson: JSON.stringify({ 'team-a': false, 'team-b': false }),
    resultsJson: '[]',
    teamActionJson: serializeTeamActionAssignments(assignments),
  });
};

const send = (
  runtimeState: GameplayModeState,
  type: string,
  teamId: string,
  payload: Record<string, unknown> = {},
): GameplayModeState =>
  LA_TAHRIQHA_GAMEPLAY_PLUGIN.handleCommand(
    {
      sessionId: 'session',
      runtimeId: 'runtime',
      eligibleParticipants: participants,
      submitterParticipantId: `${teamId}-p1`,
      now: PLAYING,
    },
    {
      type,
      payload: payload as never,
      runtimeState,
      roundState: LA_TAHRIQHA_GAMEPLAY_PLUGIN.createInitialRoundState({
        runtimeState,
      } as GameplayPluginContext),
    },
  ).runtimeState;

/** What the room's screen and one phone are sent. */
const sent = (state: GameplayModeState) => [
  LA_TAHRIQHA_GAMEPLAY_PLUGIN.projectRuntimeState(state),
  LA_TAHRIQHA_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
    participantId: 'team-a-p1',
    teamId: 'team-a',
  } as never),
];

const expectNoPicture = (state: GameplayModeState) => {
  for (const projection of sent(state)) {
    expect(JSON.stringify(projection)).not.toContain('.webp');
    const dish = JSON.parse(String(projection.currentDishJson)) as {
      media?: unknown;
    };
    expect(dish.media ?? null).toBeNull();
  }
};

describe('لا تحرقها sends no dish picture', () => {
  it('not while the teams pick, and not at the reveal', () => {
    const opened = LA_TAHRIQHA_GAMEPLAY_PLUGIN.activatePresentation!(
      launched(),
      START,
      {} as GameplayPluginContext,
    );
    let state = (
      'runtimeState' in opened ? opened.runtimeState : opened
    ) as GameplayModeState;
    expect(state.phase).toBe('selecting');
    expectNoPicture(state);

    for (const teamId of TEAMS) {
      for (const ingredientId of ['d1-1', 'd1-2', 'd1-3']) {
        state = send(state, 'select-la-tahriqha-ingredient', teamId, {
          ingredientId,
        });
      }
      state = send(state, 'lock-la-tahriqha-dish', teamId);
    }
    expect(state.phase).toBe('revealed');
    expectNoPicture(state);
  });
});

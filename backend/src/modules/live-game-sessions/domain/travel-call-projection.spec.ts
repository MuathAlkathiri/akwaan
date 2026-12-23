import { GameplayModeState } from './gameplay-mode.plugin';
import {
  FLORENCE,
  PARIS,
  ROME,
  TEAM_A,
  TEAM_B,
  travelCallPlace,
  TravelCallGame,
  travelCallPlayers,
} from './travel-call.fixture';
import { travelCallNavigator } from './travel-call-gameplay.plugin';

/** Every screen in the room: the TV, both holders and both teammates. */
const screens = (game: TravelCallGame): [string, GameplayModeState][] => [
  ['no actor', game.plugin.projectRuntimeState(game.runtime)],
  ['TV', game.view()],
  ...[TEAM_A, TEAM_B].flatMap((teamId) =>
    [1, 2].map((player): [string, GameplayModeState] => [
      `${teamId}-p${player}`,
      game.view(teamId, `${teamId}-p${player}`),
    ]),
  ),
];

const secretsOf = (round: number): string[] => {
  const place = travelCallPlace(round);
  return [
    place.placeName,
    place.country,
    String(place.lat),
    String(place.lng),
    `secret-photo-${round}`,
    `وصف الصورة ${round}`,
    ...place.forbidden.flatMap((word) => [word.label, ...word.forms]),
  ];
};

const expectHidden = (game: TravelCallGame, secrets: string[]) => {
  for (const [screen, state] of screens(game)) {
    const text = JSON.stringify(state);
    for (const secret of secrets) {
      expect({ screen, secret, leaked: text.includes(secret) }).toEqual({
        screen,
        secret,
        leaked: false,
      });
    }
  }
  const events = JSON.stringify(game.events);
  for (const secret of secrets) expect(events).not.toContain(secret);
};

describe('what each screen receives', () => {
  it('keeps the place secret from everyone until the result', () => {
    const game = new TravelCallGame().activate();
    expectHidden(game, [
      ...secretsOf(1),
      ...secretsOf(2),
      ...secretsOf(3),
      ...travelCallPlace(1).clues,
    ]);
    game.wake().pin(TEAM_A, FLORENCE).pin(TEAM_B, PARIS);
    expectHidden(game, [
      ...secretsOf(1),
      ...secretsOf(2),
      ...travelCallPlace(1).clues.slice(1),
      ...travelCallPlace(2).clues,
    ]);
    game.wake();
    expectHidden(game, [...secretsOf(1), travelCallPlace(1).clues[2]]);
  });

  it('keeps the next place secret after the first result', () => {
    const game = new TravelCallGame().open();
    game.lock(TEAM_A, PARIS).lock(TEAM_B, FLORENCE);
    const next = travelCallPlace(2);
    const hidden = [
      next.placeName,
      next.country,
      'secret-photo-2',
      ...next.clues,
    ];
    expectHidden(game, hidden);
    game.wake();
    expectHidden(game, [
      next.placeName,
      next.country,
      'secret-photo-2',
      ...next.clues.slice(1),
    ]);
  });

  it('shows a pin to its own team only, holder and teammate alike', () => {
    const game = new TravelCallGame().open().lock(TEAM_A, FLORENCE);
    for (const player of ['team-a-p1', 'team-a-p2']) {
      const view = game.view(TEAM_A, player);
      expect(JSON.parse(String(view.ownPinJson))).toEqual(FLORENCE);
      expect(view.isMapHolder).toBe(player === game.holder(TEAM_A));
    }
    for (const view of [
      game.view(),
      game.view(TEAM_B, 'team-b-p1'),
      game.view(undefined, 'someone-watching'),
    ]) {
      expect(JSON.stringify(view)).not.toContain(String(FLORENCE.lat));
      expect(JSON.parse(String(view.teamStatusJson))).toEqual({
        [TEAM_A]: { locked: true },
        [TEAM_B]: { locked: false },
      });
    }
  });

  it('counts down to the end of the round and never shows the wake-up time', () => {
    const game = new TravelCallGame().open();
    for (const [, state] of screens(game)) {
      expect(state.endsAt).toBe(game.runtime.endsAt);
      expect(state).not.toHaveProperty('deadlineAt');
    }
  });

  it('gives everyone the whole result and the photo at the reveal', () => {
    const game = new TravelCallGame().open();
    game.lock(TEAM_A, ROME).lock(TEAM_B, PARIS);
    for (const [, state] of screens(game)) {
      expect(JSON.parse(String(state.revealJson))).toMatchObject({
        placeName: 'المكان السري 1',
        country: 'الدولة السرية 1',
        ...ROME,
        media: { type: 'image', url: 'https://media.test/secret-photo-1.jpg' },
        teams: [
          { teamId: TEAM_A, points: 3, pin: ROME },
          { teamId: TEAM_B, points: 0, pin: PARIS },
        ],
      });
      expect(JSON.parse(String(state.totalsJson))).toEqual({
        [TEAM_A]: 3,
        [TEAM_B]: 0,
      });
    }
  });
});

describe('who moves the room on', () => {
  it('takes turns between the teams, captain first', () => {
    const navigatorAt = (roundIndex: number) =>
      travelCallNavigator({
        runtimeState: {
          teamIdsJson: JSON.stringify([TEAM_A, TEAM_B]),
          roundIndex,
        },
        participants: travelCallPlayers(2),
        captains: { [TEAM_B]: 'team-b-p2' },
      });
    expect(navigatorAt(0)).toMatchObject({ participantId: 'team-a-p1' });
    expect(navigatorAt(1)).toMatchObject({
      participantId: 'team-b-p2',
      isCaptain: true,
    });
    expect(navigatorAt(2)?.teamId).toBe(TEAM_A);
  });
});

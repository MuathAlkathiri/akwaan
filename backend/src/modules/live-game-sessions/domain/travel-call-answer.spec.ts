import { GameplayModeState } from './gameplay-mode.plugin';
import {
  FLORENCE,
  PARIS,
  ROME,
  TEAM_A,
  TEAM_B,
  travelCallCountry,
  TravelCallGame,
  travelCallPlace,
  travelCallPlayers,
} from './travel-call.fixture';
import { TravelCallRuntimePlace } from './travel-call-gameplay.plugin';

/** In France, 25 km from Italy. */
const NICE = { lat: 43.75, lng: 7.2 };
/** In the Tyrrhenian Sea, with Italy's shore 40 km away. */
const OFFSHORE = { lat: 41.4, lng: 12.0 };
const LONDON = { lat: 51.5074, lng: -0.1278 };

const KINDS = [
  ['country', travelCallCountry],
  ['landmark', travelCallPlace],
] as const;
/** Two against one plays the character form, two against two the traveller's. */
const character = (placeOf = travelCallCountry) =>
  new TravelCallGame(travelCallPlayers(2, 1), {}, placeOf).open();
const travelling = (placeOf = travelCallCountry) =>
  new TravelCallGame(travelCallPlayers(2), {}, placeOf).open().bothReady();

describe('رسالة من المسافر — a whole country, scored', () => {
  it('pays 3 anywhere inside it, a finger off its shore included', () => {
    for (const pin of [ROME, FLORENCE, OFFSHORE]) {
      const game = travelling().lock(TEAM_A, pin).lock(TEAM_B, NICE);
      expect(game.graded(TEAM_A)).toMatchObject({ points: 3, km: 0 });
    }
  });

  it('pays 2 and 1 by the distance from its border, then nothing', () => {
    const near = travelling().lock(TEAM_A, NICE).lock(TEAM_B, PARIS);
    expect(near.graded(TEAM_A).points).toBe(2);
    expect(near.graded(TEAM_A).km).toBeGreaterThan(5);
    expect(near.graded(TEAM_A).km).toBeLessThan(40);
    expect(near.graded(TEAM_B).points).toBe(1);
    // 1 point for a landmark in Rome, and nothing for Italy.
    const far = travelling().lock(TEAM_A, LONDON).wake();
    expect(far.graded(TEAM_A).points).toBe(0);
    expect(far.graded(TEAM_B)).toMatchObject({ points: 0, km: null });
    const rome = travelling(travelCallPlace).lock(TEAM_A, PARIS).wake();
    expect(rome.graded(TEAM_A).points).toBe(1);
  });

  it('takes a point for a forbidden word, inside the country too', () => {
    const game = travelling().write(TEAM_A, 'أنا في ممنوعة11');
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(game.graded(TEAM_A)).toMatchObject({
      basePoints: 3,
      penalty: 1,
      points: 2,
    });
  });

  it('pays the character form by clue for a pin inside, and nothing beside', () => {
    const first = character().lock(TEAM_A, OFFSHORE).lock(TEAM_B, NICE);
    expect(first.graded(TEAM_A)).toMatchObject({ points: 3, lockedAtClue: 0 });
    // Over the border by 25 km: near a landmark, and not in Italy.
    expect(first.graded(TEAM_B)).toMatchObject({ points: 0, lockedAtClue: 0 });
    const second = character().wake().lock(TEAM_A, ROME).wake();
    second.lock(TEAM_B, FLORENCE);
    expect(second.graded(TEAM_A).points).toBe(2);
    expect(second.graded(TEAM_B).points).toBe(1);
  });
});

type Screen = [name: string, state: GameplayModeState];
/** Every screen in the room, and one that has not said who it is. */
const screens = (game: TravelCallGame): Screen[] => [
  ['no actor', game.plugin.projectRuntimeState(game.runtime)],
  ['TV', game.view()],
  ['a guest', game.view(undefined, 'someone-watching')],
  ...game.participants.map(({ participantId, teamId }): Screen => [
    participantId,
    game.view(teamId, participantId),
  ]),
];

/** The same room round by round, with not one secret of the place left alike. */
const twinOf =
  (placeOf: (index: number) => TravelCallRuntimePlace) =>
  (index: number): TravelCallRuntimePlace => {
    const place = placeOf(index);
    return {
      ...place,
      placeName: `مكان آخر ${index}`,
      country: `بلد آخر ${index}`,
      countryIso3: 'ESP',
      ...(place.answer === 'country'
        ? { sight: `معلم آخر ${index}` }
        : { lat: 40.4, lng: -3.7 }),
      media: { type: 'image', assets: [{ url: 'https://media.test/other' }] },
      forbidden: [1, 2, 3].map((word) => ({
        label: `كلمة أخرى ${index}${word}`,
        forms: [`صيغة أخرى ${index}${word}`],
      })),
    };
  };

type Step = [phase: string, step: (game: TravelCallGame) => unknown];
const FORMS: [form: string, players: [number, number], steps: Step[]][] = [
  [
    'character',
    [2, 1],
    [
      ['preparing', () => undefined],
      ['gathering', (game) => game.activate()],
      ['playing', (game) => game.wake()],
      ['playing', (game) => game.pin(TEAM_A, FLORENCE)],
      ['playing', (game) => game.wake().lock(TEAM_A, ROME)],
      ['playing', (game) => game.wake()],
    ],
  ],
  [
    'traveller',
    [2, 2],
    [
      ['preparing', () => undefined],
      ['gathering', (game) => game.activate()],
      ['briefing', (game) => game.wake()],
      ['briefing', (game) => game.ready(TEAM_A)],
      ['playing', (game) => game.ready(TEAM_B)],
      ['playing', (game) => game.write(TEAM_A, 'فوق جبل وتحتي بحر')],
      ['playing', (game) => game.pin(TEAM_A, PARIS).lock(TEAM_B, ROME)],
    ],
  ],
];

describe.each(KINDS)('what the room knows of a %s', (kind, placeOf) => {
  it.each(FORMS)(
    'is which of the two it is, and nothing else, until the result (%s)',
    (form, [a, b], steps) => {
      const room = new TravelCallGame(travelCallPlayers(a, b), {}, placeOf);
      const twin = new TravelCallGame(
        travelCallPlayers(a, b),
        {},
        twinOf(placeOf),
      );
      for (const [phase, step] of steps) {
        step(room);
        step(twin);
        expect(room.runtime.phase).toBe(phase);
        const other = new Map(screens(twin));
        for (const [name, state] of screens(room)) {
          expect(state.answer).toBe(kind);
          // The two travellers hold the photo and the forbidden words.
          const { travellerJson, ...rest } = state;
          const { travellerJson: theirs, ...same } = other.get(name)!;
          expect({ name, ...rest }).toEqual({ name, ...same });
          if (state.isTraveller && phase !== 'gathering') {
            expect(Object.keys(JSON.parse(String(travellerJson)))).toEqual([
              'media',
              'forbidden',
              'messagesLeft',
              'blocked',
            ]);
          } else
            expect([travellerJson, theirs]).toEqual([undefined, undefined]);
        }
        expect(room.events).toEqual(twin.events);
      }
      if (form === 'traveller') expect(room.traveller(TEAM_A)).not.toBeNull();
    },
  );
});

describe('the result', () => {
  it('says to every screen the country, its code and the sight in its photo', () => {
    const game = character().lock(TEAM_A, ROME).lock(TEAM_B, PARIS);
    for (const [, state] of screens(game)) {
      const reveal = JSON.parse(String(state.revealJson)) as Record<
        string,
        unknown
      >;
      expect(reveal).toMatchObject({
        answer: 'country',
        placeName: 'الدولة السرية 1',
        country: 'الدولة السرية 1',
        countryIso3: 'ITA',
        sight: 'المعلم السري 1',
        teams: [{ km: 0, pin: ROME }, { pin: PARIS }],
      });
      // A country has no spot to put a star on.
      expect(reveal).not.toHaveProperty('lat');
    }
  });

  it('keeps the spot of a landmark, and names no sight beside it', () => {
    const game = character(travelCallPlace)
      .lock(TEAM_A, ROME)
      .lock(TEAM_B, PARIS);
    const reveal = JSON.parse(String(game.view().revealJson)) as object;
    expect(reveal).toMatchObject({ answer: 'landmark', ...ROME });
    expect(reveal).not.toHaveProperty('sight');
  });

  it('asks the next round’s question once that round opens', () => {
    const game = character((index) =>
      index === 1 ? travelCallCountry(index) : travelCallPlace(index),
    );
    game.lock(TEAM_A, ROME).lock(TEAM_B, ROME);
    expect(game.view().answer).toBe('country');
    expect(game.wake().view().answer).toBe('landmark');
  });
});

describe('a place that cannot be scored', () => {
  it.each<[string, Partial<TravelCallRuntimePlace>]>([
    ['a landmark with no spot', { lat: undefined }],
    [
      'a country the map does not draw',
      { answer: 'country', countryIso3: 'X' },
    ],
    ['a question of neither kind', { answer: 'city' as never }],
  ])('never opens: %s', (_what, over) => {
    expect(
      () =>
        new TravelCallGame(undefined, {}, (index) => ({
          ...travelCallPlace(index),
          ...over,
        })),
    ).toThrow('رسالة من المسافر needs three complete places');
  });
});

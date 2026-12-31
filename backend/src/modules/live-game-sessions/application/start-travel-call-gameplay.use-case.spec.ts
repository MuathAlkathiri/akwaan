import { StartTravelCallGameplay } from './start-travel-call-gameplay.use-case';
import { TRAVEL_CALL_GAMEPLAY_PLUGIN } from '../domain/travel-call-gameplay.plugin';

const WORLD = 'world-countries';
const MECHANIC = 'mechanic-travel-call';

const placePayload = (overrides: Record<string, unknown> = {}) => ({
  variant: 'travel-call',
  mapKey: 'western-europe',
  answer: 'landmark',
  placeName: { ar: ' الكولوسيوم ' },
  country: { ar: 'إيطاليا' },
  countryIso3: 'ITA',
  lat: 41.8902,
  lng: 12.4922,
  positionSource: 'https://example.org/colosseum',
  forbidden: ['روما', 'إيطاليا', 'مصارعين'].map((label) => ({
    label,
    forms: [label],
  })),
  clues: ['دليل صعب', 'دليل متوسط', 'دليل سهل'].map((ar) => ({ ar })),
  clueSources: ['https://example.org/colosseum'],
  ...overrides,
});

/** A whole country, by the sight in its photo. */
const countryPayload = (overrides: Record<string, unknown> = {}) =>
  placePayload({
    answer: 'country',
    placeName: { ar: 'هولندا' },
    country: { ar: 'هولندا' },
    countryIso3: 'NLD',
    sight: { ar: ' طواحين كيندردايك ' },
    forbidden: ['هولندا', 'أمستردام', 'طواحين'].map((label) => ({
      label,
      forms: [label],
    })),
    lat: undefined,
    lng: undefined,
    positionSource: undefined,
    ...overrides,
  });

function harness(
  payloads: Record<string, unknown>[] = [
    placePayload(),
    placePayload({ countryIso3: 'FRA' }),
    countryPayload(),
  ],
  slug = 'travel-call',
  { onPhonesOnly = false, onePlayerEach = false } = {},
) {
  const created: Record<string, unknown>[] = [];
  const session = {
    controllerActorId: 'host',
    revision: 1,
    onPhonesOnly,
    serialize: () => ({
      status: 'active',
      teams: [
        { id: 'team-a', active: true, captainParticipantId: 'p3' },
        { id: 'team-b', active: true },
      ],
      participants: [
        { id: 'p1', role: 'team-player', teamId: 'team-a', connected: true },
        { id: 'p2', role: 'team-player', teamId: 'team-b', connected: true },
        { id: 'p3', role: 'team-player', teamId: 'team-a', connected: false },
      ].slice(0, onePlayerEach ? 2 : 3),
    }),
  };
  const ok = { execute: () => Promise.resolve(undefined) };
  const useCase = new StartTravelCallGameplay(
    { findById: () => Promise.resolve(session) } as never,
    {
      findBySessionId: () =>
        Promise.resolve({
          revision: 1,
          serialize: () => ({ activeRound: { id: 'round-1' } }),
        }),
    } as never,
    {
      findById: (id: string) =>
        Promise.resolve({
          _id: id,
          status: 'ready',
          worldId: WORLD,
          compatibleChallengeTypeIds: [MECHANIC],
          mechanicPayload: payloads[Number(id.replace('item-', ''))],
          media: {
            type: 'image',
            assets: [{ url: 'https://media.test/photo.jpg' }],
          },
        }),
    } as never,
    { findById: () => Promise.resolve({ _id: MECHANIC, slug }) } as never,
    {
      findByWorldAndSlot: () => Promise.resolve({ challengeTypeId: MECHANIC }),
    } as never,
    {
      execute: (input: { initialState: Record<string, unknown> }) => {
        created.push(input.initialState);
        return Promise.resolve(undefined);
      },
    } as never,
    ok as never,
    ok as never,
    ok as never,
    ok as never,
  );
  const execute = (
    contentItemIds = ['item-0', 'item-1', 'item-2'],
    actorId = 'host',
  ) =>
    useCase.execute({
      sessionId: 'session-1',
      actorId,
      worldId: WORLD,
      slotKey: 'slot_1' as never,
      contentItemIds,
    });
  return { execute, created };
}

describe('StartTravelCallGameplay', () => {
  it.each([
    ['one against one with no TV', true, true, true],
    ['one against one with a TV', false, true, undefined],
    ['two in a team with no TV', true, false, undefined],
  ])(
    'has the players describe to رائد only one against one with no TV: %s',
    async (_name, onPhonesOnly, onePlayerEach, describes) => {
      const { execute, created } = harness(undefined, undefined, {
        onPhonesOnly,
        onePlayerEach,
      });
      await execute();
      expect(created).toHaveLength(1);
      expect(created[0].describes).toBe(describes);
    },
  );

  it.each([
    ['two places', ['item-0', 'item-1']],
    ['the same place twice', ['item-0', 'item-1', 'item-1']],
  ])('refuses %s', async (_name, ids) => {
    const { execute, created } = harness();
    await expect(execute(ids)).rejects.toMatchObject({
      code: 'TRAVEL_CALL_REQUIRES_THREE_PLACES',
    });
    expect(created).toHaveLength(0);
  });

  it('refuses a place the content rules refuse, before a runtime exists', async () => {
    const { execute, created } = harness([
      placePayload(),
      placePayload({ countryIso3: 'FRA', lat: 120 }),
      countryPayload(),
    ]);
    await expect(execute()).rejects.toMatchObject({
      code: 'TRAVEL_CALL_CONTENT_INVALID',
    });
    expect(created).toHaveLength(0);
  });

  it.each([
    ['by two landmarks', placePayload()],
    ['whole and by a landmark', countryPayload({ countryIso3: 'ITA' })],
  ])('refuses one country asked twice, %s', async (_how, again) => {
    const { execute, created } = harness([
      placePayload(),
      placePayload({ countryIso3: 'FRA' }),
      again,
    ]);
    await expect(execute()).rejects.toMatchObject({
      code: 'TRAVEL_CALL_COUNTRY_REPEATED',
    });
    expect(created).toHaveLength(0);
  });

  it('refuses a slot that holds another challenge, and anyone but the host', async () => {
    await expect(harness(undefined, 'bomb').execute()).rejects.toMatchObject({
      code: 'TRAVEL_CALL_SLOT_INVALID',
    });
    await expect(
      harness().execute(undefined, 'someone-else'),
    ).rejects.toMatchObject({ code: 'TRAVEL_CALL_LAUNCH_FORBIDDEN' });
  });

  it('hands the plugin three trimmed places, every player and the captains', async () => {
    const { execute, created } = harness();
    await execute();
    const [state] = created;
    const places = JSON.parse(String(state.placesJson)) as Record<
      string,
      unknown
    >[];
    expect(places.map((place) => place.id)).toEqual([
      'item-0',
      'item-1',
      'item-2',
    ]);
    expect(places[0]).toMatchObject({
      answer: 'landmark',
      placeName: 'الكولوسيوم',
      country: 'إيطاليا',
      countryIso3: 'ITA',
      lat: 41.8902,
      clues: ['دليل صعب', 'دليل متوسط', 'دليل سهل'],
    });
    expect(places[0]).not.toHaveProperty('sight');
    expect(places[2]).toMatchObject({
      answer: 'country',
      placeName: 'هولندا',
      countryIso3: 'NLD',
      sight: 'طواحين كيندردايك',
    });
    expect(places[2]).not.toHaveProperty('lat');
    // A player who was still connecting is in the team, not left out of it.
    expect(JSON.parse(String(state.rosterJson))).toEqual({
      'team-a': ['p1', 'p3'],
      'team-b': ['p2'],
    });
    expect(JSON.parse(String(state.captainsJson))).toEqual({ 'team-a': 'p3' });
    expect(
      TRAVEL_CALL_GAMEPLAY_PLUGIN.createInitialRuntimeState({
        initialState: state,
      } as never),
    ).toMatchObject({ phase: 'preparing', roundIndex: 0 });
  });
});

import { StartTravelCallGameplay } from './start-travel-call-gameplay.use-case';
import { TRAVEL_CALL_GAMEPLAY_PLUGIN } from '../domain/travel-call-gameplay.plugin';

const WORLD = 'world-countries';
const MECHANIC = 'mechanic-travel-call';

const placePayload = (overrides: Record<string, unknown> = {}) => ({
  variant: 'travel-call',
  mapKey: 'western-europe',
  placeName: { ar: ' الكولوسيوم ' },
  country: { ar: 'إيطاليا' },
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

function harness(
  payloads: Record<string, unknown>[] = [
    placePayload(),
    placePayload(),
    placePayload(),
  ],
  slug = 'travel-call',
) {
  const created: Record<string, unknown>[] = [];
  const session = {
    controllerActorId: 'host',
    revision: 1,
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
      ],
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
      placePayload({ lat: 120 }),
      placePayload(),
    ]);
    await expect(execute()).rejects.toMatchObject({
      code: 'TRAVEL_CALL_CONTENT_INVALID',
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
      placeName: 'الكولوسيوم',
      country: 'إيطاليا',
      lat: 41.8902,
      clues: ['دليل صعب', 'دليل متوسط', 'دليل سهل'],
    });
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

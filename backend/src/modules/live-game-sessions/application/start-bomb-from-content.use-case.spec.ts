import { StartBombGameplayFromContent } from './start-bomb-from-content.use-case';

// Two different numbers, so each game is seen to read its own.
jest.mock('../domain/live-game-mode.registry', () => ({
  ...jest.requireActual('../domain/live-game-mode.registry'),
  BOMB_TEAM_CLOCK_MS: 45_000,
  MINI_BOMB_TEAM_CLOCK_MS: 61_000,
}));

/**
 * A launch reads its items with the rules publishing checked them by, so a
 * text card that was published with many names has to open as well. The
 * session here has no teams: getting as far as that refusal means every item
 * was accepted.
 */
describe('StartBombGameplayFromContent reads a text card as publishing did', () => {
  const document = (index: number, over: object = {}) => ({
    _id: `item-${index}`,
    worldId: 'world-1',
    status: 'ready',
    compatibleChallengeTypeIds: ['type-bomb'],
    prompt: { ar: 'عملة أي دولة؟' },
    media: { type: 'image', assets: [{ url: '/uploads/card.png' }] },
    answerPayload: { mode: 'match', acceptedAnswers: [`جواب ${index}`] },
    ...over,
  });
  const createRuntime = jest.fn(
    (input: { initialState: { questionsJson: string } }) =>
      Promise.reject(new Error(`launched ${input.initialState.questionsJson}`)),
  );
  const allocate = jest.fn();
  const launch = (
    first: object,
    teams: Array<{ id: string; active: boolean }> = [],
    onPhonesOnly = false,
  ) => {
    const documents = Array.from({ length: 10 }, (_, index) =>
      document(index, index === 0 ? first : {}),
    );
    const start = new StartBombGameplayFromContent(
      {
        findById: async () => ({
          controllerActorId: 'host',
          onPhonesOnly,
          serialize: () => ({
            status: 'active',
            teams,
            participants: teams.map(({ id }) => ({
              id: `player-${id}`,
              teamId: id,
              role: 'team-player',
              connected: true,
            })),
          }),
          allocateChallengeTeamClocks: allocate,
          completeCommand: () => undefined,
        }),
        save: async () => undefined,
      } as never,
      {} as never,
      {
        findById: async (id: string) =>
          documents.find((item) => item._id === id),
      } as never,
      { findById: async () => ({ _id: 'type-bomb', slug: 'bomb' }) } as never,
      {
        findByWorldAndSlot: async () => ({ challengeTypeId: 'type-bomb' }),
      } as never,
      { execute: createRuntime } as never,
      ...(Array.from({ length: 4 }, () => ({})) as [
        never,
        never,
        never,
        never,
      ]),
      { now: () => new Date(0) } as never,
    );
    return start.execute({
      sessionId: 'session-1',
      actorId: 'host',
      worldId: 'world-1',
      slotKey: 'slot_1' as never,
      contentItemIds: documents.map((item) => item._id),
    });
  };
  const many = {
    answerPayload: {
      mode: 'match',
      acceptedAnswers: Array.from({ length: 70 }, (_, index) => `اسم ${index}`),
    },
  };

  it('opens with a card that accepts 70 names', async () => {
    await expect(
      launch({
        ...many,
        mechanicPayload: { bombTextCard: { text: 'دولار، غير أمريكا' } },
      }),
    ).rejects.toMatchObject({ code: 'BOMB_REQUIRES_TWO_TEAMS' });
  });

  it('still refuses a picture that does', async () => {
    await expect(launch(many)).rejects.toThrow(/1–10 accepted answers/);
  });

  it('tells the run which cards are answered with a country', async () => {
    await expect(
      launch(
        {
          answerPayload: { mode: 'match', acceptedAnswers: ['أيرلندا'] },
          mechanicPayload: { drawTags: ['country:ie'] },
        },
        [
          { id: 'red', active: true },
          { id: 'blue', active: true },
        ],
      ),
    ).rejects.toThrow('launched');
    const { questionsJson } = createRuntime.mock.calls[0][0].initialState;
    const [{ items }] = JSON.parse(questionsJson);
    expect(items[0].rivals).toBe('country');
    expect(items[1]).not.toHaveProperty('rivals');
  });

  const WHOLE = { type: 'image', assets: [{ url: '/uploads/whole.png' }] };
  const teamsOfTwo = [
    { id: 'a', active: true },
    { id: 'b', active: true },
  ];

  it('carries the whole picture of a card asked with something off it', async () => {
    await expect(launch({ revealMedia: WHOLE }, teamsOfTwo)).rejects.toThrow(
      '"revealUrl":"/uploads/whole.png"',
    );
  });

  it.each([
    ['there is none', {}],
    ['it is the asked one', { revealMedia: document(0).media }],
    ['it is no picture', { revealMedia: { ...WHOLE, type: 'audio' } }],
    ['the question has no picture', { media: undefined, revealMedia: WHOLE }],
  ])('carries nothing when %s', async (_, item) => {
    await expect(launch(item, teamsOfTwo)).rejects.toThrow(
      /^launched (?!.*revealUrl)/,
    );
  });

  it.each([
    ['a Match with a TV', false, 45_000],
    ['a mini match', true, 61_000],
  ])('gives %s its own clock', async (_, onPhonesOnly, ms) => {
    allocate.mockClear();
    await expect(launch({}, teamsOfTwo, onPhonesOnly)).rejects.toThrow(
      'launched',
    );
    expect(allocate).toHaveBeenCalledWith(ms, expect.any(Date));
  });
});

import { StartBombGameplayFromContent } from './start-bomb-from-content.use-case';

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
  const launch = (first: object) => {
    const documents = Array.from({ length: 10 }, (_, index) =>
      document(index, index === 0 ? first : {}),
    );
    const start = new StartBombGameplayFromContent(
      {
        findById: async () => ({
          controllerActorId: 'host',
          serialize: () => ({ status: 'active', teams: [], participants: [] }),
        }),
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
      ...(Array.from({ length: 6 }, () => ({})) as [
        never,
        never,
        never,
        never,
        never,
        never,
      ]),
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
});

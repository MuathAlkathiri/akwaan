import { familyBankEntityId } from '../../content-engine/domain/family-bank';
import {
  closestSoundLengthMedia,
  normalizeRuntimeSlider,
  StartClosestGameplay,
} from './start-closest-gameplay.use-case';

describe('«تقليد الصوت» recording length in play', () => {
  it('keeps the approved colour part out of the slider a player is sent', () => {
    const slider = normalizeRuntimeSlider({
      mode: 'colour-hue',
      min: 0,
      max: 360,
      paint: { picture: '/uploads/a.png' },
    });
    expect(slider).toEqual({ mode: 'colour-hue', min: 0, max: 360 });
  });

  const recordSeconds = (maxRecordSeconds?: number) => {
    const slider = normalizeRuntimeSlider({
      mode: 'voice-mimic',
      min: 0,
      max: 100,
      clipKind: 'speech',
      ...(maxRecordSeconds === undefined ? {} : { maxRecordSeconds }),
    } as Parameters<typeof normalizeRuntimeSlider>[0]) as {
      maxRecordSeconds?: number;
    };
    return slider.maxRecordSeconds;
  };

  it.each([
    [undefined, 4],
    [3, 3],
    [4, 4],
    [8, 4],
    [10, 4],
  ])('an item that says %s records for %i s', (authored, played) => {
    expect(recordSeconds(authored)).toBe(played);
  });
});

describe('the sound of a question that asks how long it is', () => {
  const sound = (url: string) => ({ type: 'audio', assets: [{ url }] });
  const read = (item: unknown) =>
    closestSoundLengthMedia(
      item as Parameters<typeof closestSoundLengthMedia>[0],
    )?.assets?.[0]?.url;
  const metadata = { entityId: familyBankEntityId('scream-length', 'k') };

  it('is the whole of it', () => {
    expect(read({ metadata, media: sound('/whole.mp3') })).toBe('/whole.mp3');
    // Published while the question played only the opening.
    expect(
      read({
        metadata,
        media: sound('/opening.mp3'),
        revealMedia: sound('/whole.mp3'),
      }),
    ).toBe('/whole.mp3');
  });

  it('changes no other question', () => {
    const item = { media: sound('/a.mp3'), revealMedia: sound('/b.mp3') };
    expect(read(item)).toBeUndefined();
    expect(
      read({
        ...item,
        metadata: { entityId: familyBankEntityId('song-duration', 'k') },
      }),
    ).toBeUndefined();
  });
});

describe('a picture asked with something taken off it', () => {
  const picture = (url: string) => ({ type: 'image', assets: [{ url }] });
  /** What a launch keeps of its three questions; the first is `first`. */
  const launch = async (first: object) => {
    const create = jest.fn<
      Promise<never>,
      [{ initialState: { itemsJson: string } }]
    >(() => Promise.reject(new Error('launched')));
    const start = new StartClosestGameplay(
      {
        findById: async () => ({
          controllerActorId: 'host',
          serialize: () => ({
            status: 'active',
            teams: ['a', 'b'].map((id) => ({ id, active: true })),
            participants: ['a', 'b'].map((teamId) => ({
              id: `player-${teamId}`,
              teamId,
              role: 'team-player',
              connected: true,
            })),
          }),
        }),
      } as never,
      {} as never,
      {
        findById: async (id: string) => ({
          _id: id,
          worldId: 'world',
          status: 'ready',
          compatibleChallengeTypeIds: ['type'],
          prompt: { ar: 'كم ريت هالبطاقة؟' },
          answerPayload: { mode: 'closest', correctValue: 91 },
          ...(id === '1' ? first : {}),
        }),
      } as never,
      { findById: async () => ({ _id: 'type', slug: 'closest' }) } as never,
      {
        findByWorldAndSlot: async () => ({ challengeTypeId: 'type' }),
      } as never,
      { execute: create } as never,
      ...(Array.from({ length: 4 }, () => ({})) as [
        never,
        never,
        never,
        never,
      ]),
    );
    await expect(
      start.execute({
        sessionId: 'session',
        actorId: 'host',
        worldId: 'world',
        slotKey: 'slot_1' as never,
        contentItemIds: ['1', '2', '3'],
      }),
    ).rejects.toThrow('launched');
    return JSON.parse(create.mock.calls[0][0].initialState.itemsJson) as {
      revealMedia?: unknown;
    }[];
  };

  it('keeps the whole one for the reveal', async () => {
    const [card, other] = await launch({
      media: picture('/no-rating.webp'),
      revealMedia: picture('/whole.webp'),
    });
    expect(card.revealMedia).toEqual(picture('/whole.webp'));
    expect(other).not.toHaveProperty('revealMedia');
  });

  it('keeps none beside a question that shows no picture', async () => {
    const [card] = await launch({ revealMedia: picture('/whole.webp') });
    expect(card).not.toHaveProperty('revealMedia');
  });
});

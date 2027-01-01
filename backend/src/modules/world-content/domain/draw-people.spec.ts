import { drawPeopleOf } from './draw-people';

const song = (entityId: string, tracks: number[], type = 'audio') => ({
  metadata: { entityId: `composed:song-sound:${entityId}` },
  mechanicPayload: { drawTags: tracks.map((id) => `song:${id}`) },
  media: { type },
});

describe('who a stored question shows or plays', () => {
  it('reads the player of every FIFA card family', () => {
    expect(
      drawPeopleOf({ mechanicPayload: { drawTags: ['old-card-messi', 'x'] } }),
    ).toEqual(['player:messi']);
    // The card's edition is tagged the same way, and is no player.
    expect(
      drawPeopleOf({
        mechanicPayload: { drawTags: ['old-card-fifa-16', 'old-card-xavi'] },
      }),
    ).toEqual(['player:xavi']);
    expect(
      drawPeopleOf({
        metadata: { entityId: 'family-bank:before-the-fame:de-jong-fifa-17' },
      }),
    ).toEqual(['player:de-jong']);
    expect(
      drawPeopleOf({ metadata: { entityId: 'composed:fc:stats:fc27:231747' } }),
    ).toEqual(['ea:231747']);
  });

  it('reads the songs that are heard, not the ones only written', () => {
    expect(drawPeopleOf(song('song-order:1', [1, 2]))).toEqual([
      'track:1',
      'track:2',
    ]);
    expect(drawPeopleOf(song('song-in-reverse:1', [1, 2, 3]))).toEqual([
      'track:1',
    ]);
    expect(drawPeopleOf(song('mixed-songs:1', [1, 2, 3]))).toEqual([
      'track:2',
      'track:3',
    ]);
    expect(drawPeopleOf(song('song-order:1', [1, 2], 'image'))).toEqual([]);
  });

  it('reads the singers a question stores by id', () => {
    expect(
      drawPeopleOf({
        mechanicPayload: { drawArtists: [7, 'x'] },
        media: { type: 'audio' },
      }),
    ).toEqual(['artist:7']);
  });

  it('names nobody for any other item', () => {
    expect(drawPeopleOf({})).toEqual([]);
    expect(drawPeopleOf({ mechanicPayload: null, metadata: null })).toEqual([]);
  });
});

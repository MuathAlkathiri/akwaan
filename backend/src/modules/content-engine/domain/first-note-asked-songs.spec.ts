import { usedEntityIds, type UsedRecord } from './used-entities';
import { askedSongs, unusedPins } from './first-note-asked-songs';
import { firstNoteSongsOf } from './first-note-songs';

/**
 * A song already asked is recognised whichever way it was written down: by
 * its store track, by another recording of a pinned song, or by the title id
 * older batches gave a song the model had named.
 */
describe('songs a Scope already asked', () => {
  const scopeKey = 'zaman-al-tayyibin';
  const scope = firstNoteSongsOf(scopeKey)!;
  const pin = scope.songs[0];
  const track = (id: number) => `itunes:track:${id}`;
  const song = {
    trackId: pin.trackId,
    artistId: pin.artist.artistId,
    titles: [pin.titleStore],
  };

  it('knows a store track by its id', () => {
    expect(askedSongs(scopeKey, [track(5)])({ ...song, trackId: 5 })).toBe(
      true,
    );
    expect(askedSongs(scopeKey, [track(5)])(song)).toBe(false);
  });

  it('knows another recording of a pinned song by its singer', () => {
    const asked = askedSongs(scopeKey, [track(pin.trackId)]);
    expect(asked({ ...song, trackId: 999 })).toBe(true);
    // The same title by another singer is another song.
    expect(asked({ ...song, trackId: 999, artistId: 1 })).toBe(false);
  });

  it('knows a song an older batch wrote down by its title', () => {
    const asked = askedSongs('iraqi-music', [
      'first-note:song:iraqi-music:حب-مجنون',
    ]);
    const store = { trackId: 1, artistId: 2 };
    expect(asked({ ...store, titles: ['حب مجنون'] })).toBe(true);
    expect(asked({ ...store, titles: ['Hob', 'الحب المجنون'] })).toBe(true);
    expect(asked({ ...store, titles: ['حب'] })).toBe(false);
  });

  it('reads the title ids of its own Scope only', () => {
    const asked = askedSongs('iraqi-music', [
      'first-note:song:gulf-music:حب-مجنون',
    ]);
    expect(asked({ trackId: 1, artistId: 2, titles: ['حب مجنون'] })).toBe(
      false,
    );
  });

  it('lists the pins still to ask', () => {
    expect(unusedPins(scopeKey, scope, [])).toHaveLength(scope.songs.length);
    const left = unusedPins(scopeKey, scope, [track(pin.trackId)]);
    expect(left).toHaveLength(scope.songs.length - 1);
    expect(left).not.toContain(pin);
  });
});

/**
 * Songs published before each question kept its store track carry no entity id
 * (21 of the 35 pins of «أغاني أجنبية» on 2026-12-26): their answers name them.
 */
describe('a published song with no store id', () => {
  const draft = (acceptedAnswers: string[], entityId?: string) => ({
    answerPayload: { mode: 'match', acceptedAnswers },
    ...(entityId ? { metadata: { entityId } } : {}),
  });
  const scope = firstNoteSongsOf('international-music')!;
  const pin = scope.songs[0];
  const left = (records: UsedRecord[]) =>
    unusedPins(
      'international-music',
      scope,
      usedEntityIds('first-note', records),
    );

  it('spends its pin', () => {
    expect(
      left([
        { sourceType: 'CANONICAL_READY', draft: draft([pin.titleStore]) },
      ]).map((song) => song.trackId),
    ).not.toContain(pin.trackId);
  });

  it('is only one that is, or will be, in the library', () => {
    const all = scope.songs.length;
    for (const sourceType of ['SETTLED_CANDIDATE', undefined])
      expect(
        left([{ sourceType, draft: draft([pin.titleStore]) }]),
      ).toHaveLength(all);
    expect(
      usedEntityIds('first-note', [
        {
          sourceType: 'CANONICAL_READY',
          draft: draft(['X'], 'itunes:track:1'),
        },
      ]),
    ).toEqual(['itunes:track:1']);
    expect(
      usedEntityIds('closest', [
        { sourceType: 'CANONICAL_READY', draft: draft(['X']) },
      ]),
    ).toEqual([]);
  });
});

import { SongSingers } from './song-singers';

const record = (trackId: number, artistId: number, ar: string, en: string) => ({
  trackId,
  artistId,
  singerAr: ar,
  singerLatin: en,
});

describe('who sings a song', () => {
  const singers = new SongSingers(
    [
      record(1, 901, 'صوت أول', 'First Voice'),
      record(2, 902, 'صوت أول', 'First V.'),
      record(3, 903, 'صوت ثاني', 'Second Voice'),
    ],
    {
      pins: {},
      covers: [
        {
          nameAr: 'مقلد',
          artistId: 904,
          songs: [{ trackId: 4, original: 'صوت ثاني' }],
        } as never,
      ],
    },
  );

  it('takes two store ids of one name for one singer', () => {
    expect(singers.ofTrack(1)).toEqual(singers.ofTrack(2));
    expect(singers.ofTrack(1)).not.toEqual(singers.ofTrack(3));
    expect(singers.ofArtist(901)).toBe(singers.ofArtist(902));
  });

  it('counts the voice of a cover and whose song it is', () => {
    expect(singers.ofTrack(4)).toHaveLength(2);
    expect(singers.ofTrack(4)).toEqual(
      expect.arrayContaining([singers.ofArtist(904), ...singers.ofTrack(3)]),
    );
  });

  it('knows nobody for a track it never met', () => {
    expect(singers.ofTrack(99)).toEqual([]);
  });
});

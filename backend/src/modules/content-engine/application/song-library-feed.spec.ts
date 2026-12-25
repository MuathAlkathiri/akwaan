import { FIRST_NOTE_SONG_REGISTRY } from '../domain/first-note-songs.data';
import { SongLibraryFeed } from './song-library-feed.service';

const row = {
  scopeKey: 'iraqi-music',
  trackId: 1,
  artistId: 10,
  titleAr: 'خلك بحر',
  titleSource: 'store',
  titleStore: 'Kholk Bahar',
  alternates: [],
  singerAr: 'أصيل هميم',
  singerLatin: 'Aseel Hamim',
  year: null,
  yearSource: null,
  fame: { source: 'saudi-chart', days: 400, peak: 3 },
  status: 'approved',
  flags: [],
  lyric: null,
  previewUrl: null,
};
const feedOf = (exec: jest.Mock) => {
  const find = jest.fn(() => ({
    sort: () => ({ lean: () => ({ exec }) }),
  }));
  return { feed: new SongLibraryFeed({ find } as never), find };
};
const tracks = (feed: SongLibraryFeed) =>
  feed.firstNotePins()['iraqi-music'].songs.map(({ trackId }) => trackId);

describe('SongLibraryFeed', () => {
  it('holds the decided songs once it started', async () => {
    const { feed, find } = feedOf(jest.fn(async () => [row]));
    await feed.onModuleInit();
    expect(find).toHaveBeenCalledWith({
      status: { $in: ['approved', 'rejected'] },
    });
    expect(feed.songsOf('iraqi-music')).toEqual([row]);
    expect(feed.songsOf('gulf-music')).toEqual([]);
    expect(tracks(feed)).toContain(1);
  });

  it('keeps the pins in code when the database does not answer', async () => {
    const { feed } = feedOf(
      jest.fn(async () => Promise.reject(new Error('x'))),
    );
    await feed.onModuleInit();
    expect(feed.firstNotePins()).toBe(FIRST_NOTE_SONG_REGISTRY);
    expect(feed.songsOf('iraqi-music')).toEqual([]);
  });

  it('keeps the songs it has when a later read fails', async () => {
    const exec = jest.fn(async () => [row]);
    const { feed } = feedOf(exec);
    await feed.refresh();
    exec.mockRejectedValueOnce(new Error('x') as never);
    await feed.refresh();
    expect(tracks(feed)).toContain(1);
  });

  it('reads again after a write that came during a read', async () => {
    let answer!: (rows: unknown[]) => void;
    const exec = jest
      .fn()
      .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
      .mockResolvedValue([row]);
    const { feed } = feedOf(exec);
    const first = feed.refresh();
    const second = feed.refresh();
    answer([]);
    await Promise.all([first, second]);
    expect(exec).toHaveBeenCalledTimes(2);
    expect(tracks(feed)).toContain(1);
  });
});

import { SilentClipError } from '../infrastructure/audio-trimmer.service';
import { cutSongOpening } from './song-opening-cutter';

// 120 s of 160 kbps MP3.
const source = Buffer.alloc(2_400_000, 1);
const base = {
  source,
  seconds: 15,
  clipTitle: 'clip',
  songTitle: 'الأماكن',
  artist: 'محمد عبده',
  reservationScope: 'cand-1:song-audio',
  sourceKey: 'https://www.youtube.com/watch?v=abcdefghijk',
};
const trimmer = () => ({ cutMp3: jest.fn(async () => Buffer.from('cut')) });

describe('cutSongOpening', () => {
  it('starts a second before the voice comes in', async () => {
    const t = trimmer();
    const audioCheck = {
      isAvailable: () => true,
      locateVocalStart: jest.fn(async () => ({
        status: 'located',
        startSeconds: 41.6,
      })),
    };
    const cut = await cutSongOpening(
      { trimmer: t as never, audioCheck: audioCheck as never },
      base,
    );
    expect(cut).toMatchObject({ status: 'cut', startSeconds: 40, seconds: 15 });
    expect(t.cutMp3).toHaveBeenCalledWith(source, {
      startSeconds: 40,
      durationSeconds: 15,
    });
    expect(audioCheck.locateVocalStart).toHaveBeenCalledWith(
      expect.objectContaining({ previewSeconds: 120 }),
    );
  });

  it("uses the reviewer's start without listening", async () => {
    const t = trimmer();
    const audioCheck = {
      isAvailable: () => true,
      locateVocalStart: jest.fn(),
      locateTitleFreeWindow: jest.fn(),
    };
    const cut = await cutSongOpening(
      { trimmer: t as never, audioCheck: audioCheck as never },
      { ...base, startSeconds: 63, avoidSungTitles: ['الأماكن'] },
    );
    expect(cut).toMatchObject({ status: 'cut', startSeconds: 63 });
    expect(audioCheck.locateVocalStart).not.toHaveBeenCalled();
    expect(audioCheck.locateTitleFreeWindow).not.toHaveBeenCalled();
  });

  it('keeps a late start inside the recording', async () => {
    const t = trimmer();
    const cut = await cutSongOpening(
      { trimmer: t as never },
      { ...base, startSeconds: 500 },
    );
    expect(cut).toMatchObject({
      status: 'cut',
      startSeconds: 105,
      seconds: 15,
    });
  });

  it('gives no clip when the title cannot be avoided', async () => {
    const t = trimmer();
    const audioCheck = {
      isAvailable: () => true,
      locateTitleFreeWindow: jest.fn(async () => ({ status: 'title-in-clip' })),
    };
    const cut = await cutSongOpening(
      { trimmer: t as never, audioCheck: audioCheck as never },
      { ...base, avoidSungTitles: ['الأماكن'] },
    );
    expect(cut).toEqual({
      status: 'failed',
      failureReason: 'SONG_TITLE_IN_CLIP',
    });
    expect(t.cutMp3).not.toHaveBeenCalled();
  });

  it('gives no clip when the cut is silent', async () => {
    const t = {
      cutMp3: jest.fn(async () => {
        throw new SilentClipError(-91);
      }),
    };
    const cut = await cutSongOpening(
      { trimmer: t as never },
      { ...base, startSeconds: 67 },
    );
    expect(cut).toEqual({
      status: 'failed',
      failureReason: 'SONG_CLIP_SILENT',
    });
  });

  it('keeps the opening as it is with no listener', async () => {
    const t = trimmer();
    const cut = await cutSongOpening({ trimmer: t as never }, base);
    expect(cut).toMatchObject({ status: 'cut', startSeconds: 0 });
  });
});

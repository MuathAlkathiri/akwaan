import { spawnSync } from 'child_process';
import { AudioTrimmerService, SilentClipError } from './audio-trimmer.service';

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
const describeWithFfmpeg = hasFfmpeg ? describe : describe.skip;

/** Ten seconds of a 440 Hz tone, as AAC in an M4A — the shape of a store preview. */
function toneM4a(): Buffer {
  const out = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=10', '-c:a', 'aac', '-f', 'adts', 'pipe:1'],
    { maxBuffer: 10 * 1024 * 1024 },
  );
  return out.stdout;
}

/** A long 440 Hz tone as 96 kbps MP3 — the shape of a fetched recording. */
function toneMp3(seconds: number, volume = 1): Buffer {
  const out = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=440:duration=${seconds}`, '-af', `volume=${volume}`, '-b:a', '96k', '-f', 'mp3', 'pipe:1'],
    { maxBuffer: 10 * 1024 * 1024 },
  );
  return out.stdout;
}

/** Loudest sample, in dB, of the audio from `fromSeconds` to its end. */
function maxVolume(mp3: Buffer, fromSeconds = 0): number {
  const out = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-i', 'pipe:0', '-af', `atrim=start=${fromSeconds},volumedetect`, '-f', 'null', '-'],
    { input: mp3 },
  );
  return Number(/max_volume: (-?[\d.]+) dB/.exec(out.stderr.toString())?.[1]);
}

/** Seconds of 160 kbps CBR MP3. */
const seconds = (mp3: Buffer) => (mp3.length * 8) / 160_000;

describe('AudioTrimmerService', () => {
  it('reports unavailable when the binary is missing', () => {
    expect(new AudioTrimmerService('ffmpeg-that-does-not-exist').isAvailable()).toBe(false);
  });

  it('refuses an invalid window', async () => {
    await expect(
      new AudioTrimmerService().cutMp3(Buffer.from('x'), { startSeconds: -1, durationSeconds: 3 }),
    ).rejects.toThrow('invalid trim window');
  });

  describeWithFfmpeg('with ffmpeg', () => {
    const trimmer = new AudioTrimmerService();

    it('turns a preview into MP3 of the same length', async () => {
      const mp3 = await trimmer.toMp3(toneM4a());
      expect(mp3.subarray(0, 3).toString('latin1') === 'ID3' || mp3[0] === 0xff).toBe(true);
      expect(seconds(mp3)).toBeGreaterThan(9.5);
      expect(seconds(mp3)).toBeLessThan(10.6);
    });

    it('cuts the requested window', async () => {
      const mp3 = await trimmer.toMp3(toneM4a());
      const clip = await trimmer.cutMp3(mp3, { startSeconds: 2, durationSeconds: 5 });
      expect(seconds(clip)).toBeGreaterThan(4.6);
      expect(seconds(clip)).toBeLessThan(5.5);
    });

    // Every clip cut from a later start came out silent: the fades were
    // timed on the source's clock, not the clip's (staging, 2026-12-11).
    it.each([5, 67])('keeps the sound of a clip that starts at %is', async (startSeconds) => {
      const clip = await trimmer.cutMp3(toneMp3(90), { startSeconds, durationSeconds: 15 });
      expect(seconds(clip)).toBeGreaterThan(14.6);
      expect(seconds(clip)).toBeLessThan(15.5);
      expect(maxVolume(clip)).toBeGreaterThan(-30);
      // Still sounding just before the closing fade.
      expect(maxVolume(clip, 13)).toBeGreaterThan(-30);
    });

    it('refuses a clip with no sound in it', async () => {
      await expect(
        trimmer.cutMp3(toneMp3(30, 0), { startSeconds: 5, durationSeconds: 15 }),
      ).rejects.toBeInstanceOf(SilentClipError);
    });

    it('fails on input that is not audio', async () => {
      await expect(trimmer.toMp3(Buffer.from('not audio at all'))).rejects.toThrow(/ffmpeg/);
    });
  });
});

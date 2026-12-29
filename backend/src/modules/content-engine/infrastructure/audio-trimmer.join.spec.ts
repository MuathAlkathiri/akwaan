import { spawnSync } from 'child_process';
import { AudioTrimmerService, SilentClipError } from './audio-trimmer.service';

const hasFfmpeg =
  spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
const describeWithFfmpeg = hasFfmpeg ? describe : describe.skip;
const RATE = 44_100;

const ffmpeg = (args: string[], input?: Buffer): Buffer =>
  spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], {
    input,
    maxBuffer: 50 * 1024 * 1024,
  }).stdout;

/** Tones one after the other, after `silence` seconds of nothing, tagged. */
function recording(
  tones: Array<{ hz: number; seconds: number; volume?: number }>,
  silence = 0,
): Buffer {
  const sources = [
    ...(silence
      ? [`anullsrc=r=${RATE}:cl=mono,atrim=duration=${silence}[s]`]
      : []),
    ...tones.map(
      ({ hz, seconds, volume = 1 }, at) =>
        `sine=frequency=${hz}:sample_rate=${RATE}:duration=${seconds},volume=${volume}[t${at}]`,
    ),
  ];
  const labels = [
    ...(silence ? ['[s]'] : []),
    ...tones.map((_, at) => `[t${at}]`),
  ];
  return ffmpeg([
    '-filter_complex',
    `${sources.join(';')};${labels.join('')}concat=n=${labels.length}:v=0:a=1[o]`,
    '-map',
    '[o]',
    '-metadata',
    'title=SECRET-TITLE',
    '-metadata',
    'artist=SECRET-SINGER',
    '-b:a',
    '160k',
    '-f',
    'mp3',
    'pipe:1',
  ]);
}

const samplesOf = (mp3: Buffer): Float64Array => {
  const raw = ffmpeg(
    ['-i', 'pipe:0', '-ac', '1', '-ar', String(RATE), '-f', 's16le', 'pipe:1'],
    mp3,
  );
  return Float64Array.from({ length: raw.length / 2 }, (_, at) =>
    raw.readInt16LE(at * 2),
  );
};

/** How strong one tone is in a tenth of a second, 0 to about 1. */
function strength(samples: Float64Array, atSeconds: number, hz: number) {
  const from = Math.round(atSeconds * RATE);
  const window = samples.subarray(from, from + RATE / 10);
  let real = 0;
  let imaginary = 0;
  window.forEach((value, at) => {
    const angle = (2 * Math.PI * hz * at) / RATE;
    real += value * Math.cos(angle);
    imaginary += value * Math.sin(angle);
  });
  return (2 * Math.hypot(real, imaginary)) / window.length / 32_768;
}
const TONES = [400, 800, 1200, 1600];
const heardAt = (samples: Float64Array, atSeconds: number) =>
  TONES.filter((hz) => strength(samples, atSeconds, hz) > 0.02);

describeWithFfmpeg('AudioTrimmerService.joinMp3', () => {
  const trimmer = new AudioTrimmerService();
  jest.setTimeout(60_000);

  it('plays four recordings in order, a small gap apart, from their first sound', async () => {
    const clip = await trimmer.joinMp3(
      TONES.map((hz, at) => recording([{ hz, seconds: 5 }], at % 2 ? 1.5 : 0)),
      { recipe: 'sequence', partSeconds: 3.2, gapSeconds: 0.4 },
    );
    const samples = samplesOf(clip);
    // The second and fourth began with silence, and still sound at once.
    expect([0.3, 3.9, 7.5, 11.1].map((at) => heardAt(samples, at))).toEqual(
      TONES.map((hz) => [hz]),
    );
    expect([2.7, 6.3, 9.9, 13.5].map((at) => heardAt(samples, at))).toEqual(
      TONES.map((hz) => [hz]),
    );
    expect([3.3, 6.9, 10.5].map((at) => heardAt(samples, at))).toEqual([
      [],
      [],
      [],
    ]);
    expect(samples.length / RATE).toBeGreaterThan(13.9);
    expect(samples.length / RATE).toBeLessThan(14.2);
  });

  it('plays three at once, and the fourth not at all', async () => {
    const clip = await trimmer.joinMp3(
      [400, 800, 1600].map((hz) => recording([{ hz, seconds: 10 }])),
      { recipe: 'overlay', partSeconds: 8, gapSeconds: 0.4 },
    );
    const samples = samplesOf(clip);
    for (const at of [0.5, 4, 7])
      expect(heardAt(samples, at)).toEqual([400, 800, 1600]);
    expect(samples.length / RATE).toBeLessThan(8.2);
  });

  it('plays a recording from its end to its start', async () => {
    const source = recording([
      { hz: 400, seconds: 3 },
      { hz: 1200, seconds: 5 },
    ]);
    const join = { partSeconds: 7, gapSeconds: 0 };
    const forwards = samplesOf(
      await trimmer.joinMp3([source], { ...join, recipe: 'single' }),
    );
    const backwards = samplesOf(
      await trimmer.joinMp3([source], { ...join, recipe: 'reverse' }),
    );
    expect([1, 5].map((at) => heardAt(forwards, at))).toEqual([[400], [1200]]);
    expect([1, 5].map((at) => heardAt(backwards, at))).toEqual([[1200], [400]]);
  });

  it('makes a quiet song as loud as the others', async () => {
    const samples = samplesOf(
      await trimmer.joinMp3(
        [
          recording([{ hz: 400, seconds: 5 }]),
          recording([{ hz: 800, seconds: 5, volume: 0.1 }]),
        ],
        { recipe: 'sequence', partSeconds: 3.2, gapSeconds: 0.4 },
      ),
    );
    const ratio = strength(samples, 1.5, 400) / strength(samples, 5.1, 800);
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(1.7);
  });

  it('carries no name out of its sources', async () => {
    const source = recording([{ hz: 400, seconds: 5 }]);
    expect(source.includes('SECRET')).toBe(true);
    for (const recipe of ['sequence', 'overlay', 'reverse', 'single'] as const)
      expect(
        (
          await trimmer.joinMp3([source], {
            recipe,
            partSeconds: 3,
            gapSeconds: 0.4,
          })
        ).includes('SECRET'),
      ).toBe(false);
  });

  it('refuses a silent recording, one too short, and a group it cannot join', async () => {
    const join = {
      recipe: 'sequence',
      partSeconds: 3,
      gapSeconds: 0.4,
    } as const;
    const good = recording([{ hz: 400, seconds: 5 }]);
    await expect(
      trimmer.joinMp3([good, recording([{ hz: 400, seconds: 1 }])], join),
    ).rejects.toThrow(/holds/);
    await expect(
      trimmer.joinMp3([recording([{ hz: 400, seconds: 5, volume: 0 }])], join),
    ).rejects.toThrow();
    await expect(
      trimmer.joinMp3([good, good], { ...join, recipe: 'reverse' }),
    ).rejects.toThrow('invalid join');
    await expect(trimmer.joinMp3([], join)).rejects.toThrow('invalid join');
    expect(SilentClipError).toBeDefined();
  });
});

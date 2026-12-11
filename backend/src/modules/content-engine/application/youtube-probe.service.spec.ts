import { YoutubeProbeService, isYoutubeVideoId } from './youtube-probe.service';

type Call = { file: string; args: string[] };

const withRunner = (
  answer: (call: Call) => { ok: boolean; out?: string; err?: string },
) => {
  const calls: Call[] = [];
  const service = new YoutubeProbeService();
  (service as unknown as { run: unknown }).run = async (
    file: string,
    args: string[],
  ) => {
    calls.push({ file, args });
    const reply = answer({ file, args });
    return { ok: reply.ok, out: reply.out ?? '', err: reply.err ?? '' };
  };
  return { service, calls };
};

describe('YoutubeProbeService', () => {
  it('accepts only an eleven-character video id', () => {
    expect(isYoutubeVideoId('JOz8CVQjTuA')).toBe(true);
    expect(isYoutubeVideoId('--exec=rm')).toBe(false);
    expect(isYoutubeVideoId('JOz8CVQjTuA&x')).toBe(false);
  });

  it('stops at the tool step when yt-dlp is missing', async () => {
    const { service, calls } = withRunner(() => ({
      ok: false,
      err: 'spawn yt-dlp ENOENT',
    }));
    const result = await service.probe({ query: 'x' });
    expect(result.steps).toHaveLength(1);
    expect(result.steps[0]).toMatchObject({ step: 'tool', ok: false });
    expect(calls).toHaveLength(1);
  });

  it('keeps the query one argument behind the search prefix', async () => {
    const { service, calls } = withRunner(({ args }) =>
      args.includes('--version')
        ? { ok: true, out: '2026.12.06\n' }
        : { ok: false, err: 'ERROR: Sign in to confirm you’re not a bot' },
    );
    const result = await service.probe({ query: '  --exec   evil  ' });
    const search = calls[1].args;
    expect(search[search.length - 1]).toBe('ytsearch5:--exec evil');
    expect(result.steps[1]).toMatchObject({ step: 'search', ok: false });
    expect(result.steps[1].detail).toContain('Sign in');
    // Nothing found and no id given: no clip is attempted.
    expect(calls).toHaveLength(2);
  });

  it('reports a refused clip with what the tool said', async () => {
    const { service } = withRunner(({ args }) => {
      if (args.includes('--version')) return { ok: true, out: '2026.12.06' };
      if (args.includes('--flat-playlist'))
        return { ok: true, out: 'JOz8CVQjTuA\t85\tSpacetoon\tشارة القناص\n' };
      return { ok: false, err: 'ERROR: HTTP Error 403: Forbidden' };
    });
    const result = await service.probe({ query: 'القناص' });
    expect(result.results).toEqual([
      {
        id: 'JOz8CVQjTuA',
        seconds: 85,
        channel: 'Spacetoon',
        title: 'شارة القناص',
      },
    ]);
    expect(result.steps[2]).toMatchObject({ step: 'clip', ok: false });
    expect(result.steps[2].detail).toContain('403');
    expect(result.clip).toBeUndefined();
  });
});

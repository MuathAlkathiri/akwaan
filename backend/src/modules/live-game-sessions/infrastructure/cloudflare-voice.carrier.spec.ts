import { CloudflareVoiceCarrier } from './cloudflare-voice.carrier';

const KEYS: Record<string, string> = {
  CLOUDFLARE_REALTIME_APP_ID: 'app-1',
  CLOUDFLARE_REALTIME_APP_SECRET: 'the-secret',
};
const BASE = 'https://rtc.live.cloudflare.com/v1/apps/app-1';

describe('CloudflareVoiceCarrier', () => {
  const carrier = (keys = KEYS) =>
    new CloudflareVoiceCarrier({ get: (name: string) => keys[name] } as never);
  const replies = (body: object, ok = true, status = 200) =>
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok, status, json: async () => body } as never);
  const sent = (spy: jest.SpyInstance) => {
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    return {
      url,
      method: init.method,
      key: (init.headers as Record<string, string>).Authorization,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    };
  };
  afterEach(() => jest.restoreAllMocks());

  it('is ready only with both of its keys', () => {
    expect(carrier().ready).toBe(true);
    expect(carrier({ CLOUDFLARE_REALTIME_APP_ID: 'app-1' }).ready).toBe(false);
    expect(
      carrier({ ...KEYS, CLOUDFLARE_REALTIME_APP_SECRET: ' ' }).ready,
    ).toBe(false);
  });

  it('opens a line', async () => {
    const spy = replies({ sessionId: 'line-1' });
    expect(await carrier().open()).toBe('line-1');
    expect(sent(spy)).toEqual({
      url: `${BASE}/sessions/new`,
      method: 'POST',
      key: 'Bearer the-secret',
      body: undefined,
    });
  });

  it('puts a voice in on its two lines', async () => {
    const spy = replies({ sessionDescription: { type: 'answer', sdp: 'A' } });
    const answer = await carrier().publish('line-1', 'O', [
      { mid: '0', track: 'x' },
      { mid: '1', track: 'y' },
    ]);
    expect(answer).toBe('A');
    expect(sent(spy)).toMatchObject({
      url: `${BASE}/sessions/line-1/tracks/new`,
      body: {
        sessionDescription: { type: 'offer', sdp: 'O' },
        tracks: [
          { location: 'local', mid: '0', trackName: 'x' },
          { location: 'local', mid: '1', trackName: 'y' },
        ],
      },
    });
  });

  it('gives back each voice with its place, and none for one refused', async () => {
    const spy = replies({
      sessionDescription: { type: 'offer', sdp: 'O' },
      tracks: [
        { sessionId: 'b', trackName: 'y', errorCode: 'empty_track_error' },
        { sessionId: 'a', trackName: 'x', mid: '4' },
      ],
    });
    expect(
      await carrier().pull('line-1', [
        { session: 'a', track: 'x' },
        { session: 'b', track: 'y' },
      ]),
    ).toEqual({
      offer: 'O',
      pulls: [
        { session: 'a', track: 'x', mid: '4' },
        { session: 'b', track: 'y' },
      ],
    });
    expect(sent(spy).body.tracks[0]).toEqual({
      location: 'remote',
      sessionId: 'a',
      trackName: 'x',
    });
  });

  it('closes at once, and takes «closed already» for closed', async () => {
    const spy = replies({
      tracks: [{ mid: '4' }, { mid: '5', errorCode: 'close_track_error' }],
    });
    await carrier().close('line-1', ['4', '5']);
    expect(sent(spy)).toMatchObject({
      url: `${BASE}/sessions/line-1/tracks/close`,
      method: 'PUT',
      body: { tracks: [{ mid: '4' }, { mid: '5' }], force: true },
    });
    replies({ tracks: [{ mid: '4', errorCode: 'internal_error' }] });
    await expect(carrier().close('line-1', ['4'])).rejects.toThrow(
      'VOICE_CARRIER_CLOSE',
    );
  });

  it('fails with a number, never with what was asked or answered', async () => {
    replies({ errorDescription: 'bad the-secret' }, false, 403);
    await expect(carrier().open()).rejects.toThrow(/^VOICE_CARRIER_403$/);
  });
});

import {
  interpretVoiceClip,
  MediaAudioCheckService,
} from './media-audio-check.service';

const config = (values: Record<string, string>) => ({
  get: (key: string) => values[key],
});

const ON = {
  CONTENT_ENGINE_ENABLED: 'true',
  ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
  OPENROUTER_API_KEY: 'sk-or-test',
};

const input = {
  jobId: 'job-1',
  reservationKey: 'cand-1:slot:prep:aaaaaaaaaa1',
  audioBytes: Buffer.from('fake-mp3-bytes'),
  characterOrSource: 'باردر',
  clipTitle: 'Bardur line',
};

const reply = (payload: unknown) =>
  jest.fn(async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(payload) } }],
    }),
  }));

describe('MediaAudioCheckService voice clip check', () => {
  it('makes no call and stays unchecked while the switch is off', async () => {
    const service = new MediaAudioCheckService(config(ON) as never);
    const fetchMock = reply({ voiceOk: true });
    service.fetchOverride = fetchMock as unknown as typeof fetch;
    expect(service.isVoiceClipCheckEnabled()).toBe(false);
    await expect(service.checkVoiceClip(input)).resolves.toEqual({
      status: 'unchecked',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['false', '0', 'no', 'off', ''])('treats %j as off', (value) => {
    const service = new MediaAudioCheckService(
      config({ ...ON, ENGINE_VOICE_CLIP_CHECK_ENABLED: value }) as never,
    );
    expect(service.isVoiceClipCheckEnabled()).toBe(false);
  });

  it.each(['true', '1', 'yes', 'on', 'TRUE'])('treats %j as on', (value) => {
    const service = new MediaAudioCheckService(
      config({ ...ON, ENGINE_VOICE_CLIP_CHECK_ENABLED: value }) as never,
    );
    expect(service.isVoiceClipCheckEnabled()).toBe(true);
  });

  it('stays off without an API key even when switched on', () => {
    const service = new MediaAudioCheckService(
      config({
        CONTENT_ENGINE_ENABLED: 'true',
        ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
        ENGINE_VOICE_CLIP_CHECK_ENABLED: 'true',
      }) as never,
    );
    expect(service.isVoiceClipCheckEnabled()).toBe(false);
  });

  it('asks once and returns the verdict when the switch is on', async () => {
    const service = new MediaAudioCheckService(
      config({ ...ON, ENGINE_VOICE_CLIP_CHECK_ENABLED: 'true' }) as never,
    );
    const fetchMock = reply({ voiceOk: true, note: 'صوت باردر واضح' });
    service.fetchOverride = fetchMock as unknown as typeof fetch;
    await expect(service.checkVoiceClip(input)).resolves.toEqual({
      status: 'checked',
      voiceOk: true,
      note: 'صوت باردر واضح',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is unchecked when the call fails', async () => {
    const service = new MediaAudioCheckService(
      config({ ...ON, ENGINE_VOICE_CLIP_CHECK_ENABLED: 'true' }) as never,
    );
    service.fetchOverride = jest.fn(async () => {
      throw new Error('network');
    }) as unknown as typeof fetch;
    await expect(service.checkVoiceClip(input)).resolves.toEqual({
      status: 'unchecked',
    });
  });
});

describe('interpretVoiceClip', () => {
  it('reads a verdict with a note', () => {
    expect(interpretVoiceClip('{"voiceOk":false,"note":"موسيقى"}')).toEqual({
      status: 'checked',
      voiceOk: false,
      note: 'موسيقى',
    });
  });

  it('keeps a verdict without a note', () => {
    expect(interpretVoiceClip('{"voiceOk":true}')).toEqual({
      status: 'checked',
      voiceOk: true,
    });
  });

  it('cuts a long note to 160 characters', () => {
    const result = interpretVoiceClip(
      JSON.stringify({ voiceOk: true, note: 'ا'.repeat(300) }),
    );
    expect(result.note).toHaveLength(160);
  });

  it.each(['garbage', '{}', '{"voiceOk":"yes"}', ''])(
    'is unchecked for %j',
    (raw) => {
      expect(interpretVoiceClip(raw)).toEqual({ status: 'unchecked' });
    },
  );
});

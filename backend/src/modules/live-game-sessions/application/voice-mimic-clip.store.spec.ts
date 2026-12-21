import {
  VOICE_MIMIC_CLIP_MAX_BYTES,
  VOICE_MIMIC_CLIP_MAX_ENTRIES,
  VOICE_MIMIC_CLIP_TTL_MS,
  VoiceMimicClipStore,
} from './voice-mimic-clip.store';

describe('VoiceMimicClipStore', () => {
  let store: VoiceMimicClipStore;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    store = new VoiceMimicClipStore();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('saves and retrieves a clip for the matching sessionId', () => {
    const payload = Buffer.from('fake-webm-audio-bytes');
    const clipId = store.save({
      sessionId: 'session-1',
      teamId: 'team-a',
      buffer: payload,
      mimeType: 'audio/webm;codecs=opus',
    });

    expect(clipId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    const fetched = store.get('session-1', clipId);
    expect(fetched).not.toBeNull();
    expect(fetched!.mimeType).toBe('audio/webm;codecs=opus');
    expect(fetched!.buffer.equals(payload)).toBe(true);
  });

  it('refuses retrieval when sessionId does not match', () => {
    const clipId = store.save({
      sessionId: 'session-1',
      teamId: 'team-a',
      buffer: Buffer.from('audio-1'),
      mimeType: 'audio/webm',
    });

    expect(store.get('session-2', clipId)).toBeNull();
    expect(store.get('session-1', clipId)).not.toBeNull();
  });

  it('forgets one clip on request, and only within its own session', () => {
    const clipId = store.save({
      sessionId: 'session-1',
      teamId: 'team-a',
      buffer: Buffer.from('audio-1'),
      mimeType: 'audio/webm',
    });

    store.delete('session-2', clipId);
    expect(store.get('session-1', clipId)).not.toBeNull();
    store.delete('session-1', clipId);
    expect(store.get('session-1', clipId)).toBeNull();
  });

  it('expires clips after the 5-minute TTL', () => {
    const clipId = store.save({
      sessionId: 'session-1',
      teamId: 'team-a',
      buffer: Buffer.from('audio-ttl'),
      mimeType: 'audio/webm',
    });

    jest.advanceTimersByTime(VOICE_MIMIC_CLIP_TTL_MS - 1);
    expect(store.get('session-1', clipId)).not.toBeNull();

    jest.advanceTimersByTime(1);
    expect(store.get('session-1', clipId)).toBeNull();
  });

  it('enforces the 350 KB size cap and rejects empty buffers', () => {
    expect(() =>
      store.save({
        sessionId: 'session-1',
        teamId: 'team-a',
        buffer: Buffer.alloc(0),
        mimeType: 'audio/webm',
      }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_VOICE_MIMIC_AUDIO' }));

    const exactCap = store.save({
      sessionId: 'session-1',
      teamId: 'team-a',
      buffer: Buffer.alloc(VOICE_MIMIC_CLIP_MAX_BYTES, 7),
      mimeType: 'audio/webm',
    });
    expect(store.get('session-1', exactCap)?.buffer.length).toBe(
      VOICE_MIMIC_CLIP_MAX_BYTES,
    );

    expect(() =>
      store.save({
        sessionId: 'session-1',
        teamId: 'team-a',
        buffer: Buffer.alloc(VOICE_MIMIC_CLIP_MAX_BYTES + 1, 7),
        mimeType: 'audio/webm',
      }),
    ).toThrow(expect.objectContaining({ code: 'VOICE_MIMIC_AUDIO_TOO_LARGE' }));
  });

  it('evicts the oldest entries when max entry cap (200) is exceeded', () => {
    const clipIds: string[] = [];
    for (let i = 0; i < VOICE_MIMIC_CLIP_MAX_ENTRIES + 5; i += 1) {
      clipIds.push(
        store.save({
          sessionId: 'session-1',
          teamId: 'team-a',
          buffer: Buffer.from(`clip-${i}`),
          mimeType: 'audio/webm',
        }),
      );
    }

    for (let i = 0; i < 5; i += 1) {
      expect(store.get('session-1', clipIds[i])).toBeNull();
    }
    for (let i = 5; i < clipIds.length; i += 1) {
      expect(store.get('session-1', clipIds[i])).not.toBeNull();
    }
  });

  it('purges only clips belonging to the specified session', () => {
    const clipA1 = store.save({
      sessionId: 'session-a',
      teamId: 'team-1',
      buffer: Buffer.from('a1'),
      mimeType: 'audio/webm',
    });
    const clipA2 = store.save({
      sessionId: 'session-a',
      teamId: 'team-2',
      buffer: Buffer.from('a2'),
      mimeType: 'audio/webm',
    });
    const clipB1 = store.save({
      sessionId: 'session-b',
      teamId: 'team-1',
      buffer: Buffer.from('b1'),
      mimeType: 'audio/webm',
    });

    store.purgeSession('session-a');
    expect(store.get('session-a', clipA1)).toBeNull();
    expect(store.get('session-a', clipA2)).toBeNull();
    expect(store.get('session-b', clipB1)).not.toBeNull();
  });
});

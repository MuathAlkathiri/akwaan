import { MediaObjectStorage } from '../../../common/uploads/media-object-storage';
import { CLOSEST_MODE_KEY } from '../domain/closest-gameplay.plugin';
import { GameplayRuntimeRepository } from '../domain/gameplay-runtime.repository';
import { SavedVoiceClipRepository } from '../infrastructure/saved-voice-clip.repository';
import { SavedVoiceClip } from '../infrastructure/saved-voice-clip.schema';
import { ScopeNamingService } from './scope-naming.service';
import {
  SavedVoiceClipService,
  VOICE_CLIP_CONSENT_VERSIONS,
} from './saved-voice-clip.service';
import { VoiceMimicClipStore } from './voice-mimic-clip.store';

const VERSION = VOICE_CLIP_CONSENT_VERSIONS[0];
const NOW = new Date('2026-12-22T10:00:00.000Z');

function setup(options: { enabled?: boolean; revealed?: boolean } = {}) {
  const files = new Map<string, Buffer>();
  const storage = {
    enabled: options.enabled ?? true,
    put: jest.fn(async (key: string, body: Buffer) => {
      files.set(key, body);
    }),
    erase: jest.fn(async (key: string) => {
      files.delete(key);
    }),
    remove: jest.fn(async (key: string) => {
      files.delete(key);
    }),
    get: jest.fn(async (key: string) =>
      files.has(key) ? { bytes: files.get(key)! } : null,
    ),
    publicUrl: jest.fn(),
  };
  const records = new Map<string, SavedVoiceClip>();
  const repository = {
    insert: jest.fn(async (clip: SavedVoiceClip) => {
      if (records.has(clip._id)) return false;
      records.set(clip._id, clip);
      return true;
    }),
    findById: jest.fn(async (id: string) => records.get(id) ?? null),
    deleteById: jest.fn(async (id: string) => {
      records.delete(id);
    }),
    page: jest.fn(),
  };
  const held = new VoiceMimicClipStore();
  const clipId = held.save({
    sessionId: 'session-1',
    teamId: 'team-a',
    participantId: 'p-a1',
    durationMs: 3400,
    buffer: Buffer.from('my voice'),
    mimeType: 'audio/webm;codecs=opus',
  });
  const runtime = {
    serialize: () => ({
      modeKey: CLOSEST_MODE_KEY,
      runtimeState: {
        itemsJson: JSON.stringify([
          { id: 'item-1', prompt: { ar: 'قلّد المعلّق' } },
        ]),
        resultsJson: JSON.stringify(
          options.revealed === false
            ? []
            : [
                {
                  itemIndex: 0,
                  answers: { 'team-a': 83, 'team-b': 70 },
                  voiceClips: { 'team-a': clipId, 'team-b': 'other' },
                },
              ],
        ),
      },
    }),
  };
  const service = new SavedVoiceClipService(
    held,
    repository as unknown as SavedVoiceClipRepository,
    storage as unknown as MediaObjectStorage,
    {
      findBySessionId: jest.fn().mockResolvedValue(runtime),
    } as unknown as GameplayRuntimeRepository,
    {
      placeOf: jest.fn().mockResolvedValue({
        worldId: 'world-1',
        scopeId: 'scope-1',
        scopeName: 'كأس العالم',
      }),
    } as unknown as ScopeNamingService,
    { now: () => NOW },
  );
  const consent = (patch: Record<string, string> = {}) =>
    service.saveWithConsent({
      sessionId: 'session-1',
      clipId,
      participantId: 'p-a1',
      consentVersion: VERSION,
      ...patch,
    });
  return {
    service,
    consent,
    held,
    clipId,
    files,
    records,
    repository,
    storage,
  };
}

describe('SavedVoiceClipService', () => {
  it('copies the held take and writes one record after a yes', async () => {
    const { consent, clipId, files, records } = setup();
    await consent();

    const [record] = [...records.values()];
    expect(record).toEqual({
      _id: clipId,
      sessionId: 'session-1',
      itemId: 'item-1',
      prompt: 'قلّد المعلّق',
      worldId: 'world-1',
      scopeId: 'scope-1',
      scopeName: 'كأس العالم',
      score: 83,
      durationMs: 3400,
      mimeType: 'audio/webm;codecs=opus',
      objectKey: expect.any(String),
      consentAt: NOW,
      consentVersion: VERSION,
    });
    expect([...files]).toEqual([[record.objectKey, Buffer.from('my voice')]]);
  });

  it('stores nothing that names the player', async () => {
    const { consent, records } = setup();
    await consent();
    expect(JSON.stringify([...records.values()])).not.toMatch(
      /p-a1|participant|displayName/,
    );
  });

  it('keeps the file at an address nobody can work out', async () => {
    const { consent, clipId, records } = setup();
    await consent();
    const [{ objectKey }] = [...records.values()];
    expect(objectKey).toMatch(/^voice-clips\/[0-9a-f]{64}$/);
    expect(objectKey).not.toContain(clipId);
  });

  it('refuses everybody but the player who recorded it', async () => {
    const { consent, records, files } = setup();
    await expect(consent({ participantId: 'p-a2' })).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });
    expect(records.size + files.size).toBe(0);
  });

  it.each([
    ['another session', { sessionId: 'session-2' }],
    ['a take no longer held', { clipId: 'gone' }],
  ])('refuses %s', async (_case, patch) => {
    const { consent, files } = setup();
    await expect(consent(patch)).rejects.toMatchObject({
      code: 'VOICE_CLIP_EXPIRED',
    });
    expect(files.size).toBe(0);
  });

  it('refuses before the reveal', async () => {
    const { consent, files } = setup({ revealed: false });
    await expect(consent()).rejects.toMatchObject({
      code: 'VOICE_CLIP_NOT_REVEALED',
    });
    expect(files.size).toBe(0);
  });

  it('refuses a consent text it does not know', async () => {
    const { consent, files } = setup();
    await expect(consent({ consentVersion: 'x' })).rejects.toMatchObject({
      code: 'VOICE_CLIP_CONSENT_UNKNOWN',
    });
    expect(files.size).toBe(0);
  });

  it('says so when there is nowhere to keep it', async () => {
    const { consent, records } = setup({ enabled: false });
    await expect(consent()).rejects.toMatchObject({
      code: 'VOICE_CLIP_STORAGE_UNAVAILABLE',
    });
    expect(records.size).toBe(0);
  });

  it('keeps one file and one record when yes is sent twice at once', async () => {
    const { consent, records, files } = setup();
    await Promise.all([consent(), consent()]);
    await consent();
    expect(records.size).toBe(1);
    expect(files.size).toBe(1);
    expect([...files.keys()]).toEqual([[...records.values()][0].objectKey]);
  });

  it('leaves no file behind when the record cannot be written', async () => {
    const { consent, repository, files } = setup();
    repository.insert.mockRejectedValueOnce(new Error('database down'));
    await expect(consent()).rejects.toThrow('database down');
    expect(files.size).toBe(0);
  });

  it('reads a saved clip back for the admin', async () => {
    const { service, consent, clipId } = setup();
    await consent();
    await expect(service.audio(clipId)).resolves.toEqual({
      bytes: Buffer.from('my voice'),
      mimeType: 'audio/webm;codecs=opus',
    });
    await expect(service.audio('nope')).resolves.toBeNull();
  });

  it('deletes the file and the record', async () => {
    const { service, consent, clipId, records, files } = setup();
    await consent();
    await expect(service.delete(clipId)).resolves.toBe(true);
    expect(records.size + files.size).toBe(0);
    await expect(service.delete(clipId)).resolves.toBe(false);
  });

  it('keeps the record when the file could not be deleted, so it can be tried again', async () => {
    const { service, consent, clipId, records, storage } = setup();
    await consent();
    storage.erase.mockRejectedValueOnce(new Error('bucket down'));
    await expect(service.delete(clipId)).rejects.toThrow('bucket down');
    expect(records.size).toBe(1);
  });
});

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaObjectStorage } from '../../../common/uploads/media-object-storage';
import { LiveGameSessionRepository } from '../domain/live-game-session.repository';
import { UsersService } from '../../users/users.service';
import { SavedVoiceClipRepository } from '../infrastructure/saved-voice-clip.repository';
import { SavedVoiceClip } from '../infrastructure/saved-voice-clip.schema';
import { ScopeNamingService } from './scope-naming.service';
import {
  SavedVoiceClipService,
  VOICE_CLIP_SAVING_ENABLED,
  VOICE_CLIP_SAVING_HOST_EMAILS,
} from './saved-voice-clip.service';

const NOW = new Date('2026-12-22T10:00:00.000Z');
const ON = {
  [VOICE_CLIP_SAVING_ENABLED]: 'true',
  [VOICE_CLIP_SAVING_HOST_EMAILS]: 'host@example.com',
};
const TAKE = {
  sessionId: 'session-1',
  clipId: 'clip-1',
  itemId: 'item-1',
  prompt: 'قلّد المعلّق',
  score: 83,
  durationMs: 3400,
  take: { buffer: Buffer.from('my voice'), mimeType: 'audio/wav' },
};

function setup(
  env: Record<string, string> = ON,
  options: { bucket?: boolean; hostExists?: boolean } = {},
) {
  const files = new Map<string, Buffer>();
  const storage = {
    enabled: options.bucket ?? true,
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
  const sessions = {
    findById: jest.fn(async () => ({
      controllerActorId: 'host-1',
    })),
  };
  const users = {
    findById: jest.fn(async (id: string) => {
      if (id !== 'host-1' || options.hostExists === false) {
        throw new Error(`User with ID "${id}" not found`);
      }
      return { email: 'host@example.com' };
    }),
  };
  const service = new SavedVoiceClipService(
    { get: (key: string) => env[key] } as unknown as ConfigService,
    sessions as unknown as LiveGameSessionRepository,
    users as unknown as UsersService,
    repository as unknown as SavedVoiceClipRepository,
    storage as unknown as MediaObjectStorage,
    {
      placeOf: jest.fn().mockResolvedValue({
        worldId: 'world-1',
        scopeId: 'scope-1',
        scopeName: 'كأس العالم',
      }),
    } as unknown as ScopeNamingService,
    { now: () => NOW },
  );
  return { service, files, records, repository, storage, sessions };
}

describe('SavedVoiceClipService', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });
  afterEach(() => warn.mockRestore());

  it("keeps a take from a listed host's match, without saying who the player is", async () => {
    const { service, files, records } = setup();
    await service.keep(TAKE);

    const [record] = [...records.values()];
    expect(record).toEqual({
      _id: 'clip-1',
      sessionId: 'session-1',
      itemId: 'item-1',
      prompt: 'قلّد المعلّق',
      worldId: 'world-1',
      scopeId: 'scope-1',
      scopeName: 'كأس العالم',
      score: 83,
      durationMs: 3400,
      mimeType: 'audio/wav',
      objectKey: expect.any(String),
      savedAt: NOW,
    });
    expect([...files]).toEqual([[record.objectKey, Buffer.from('my voice')]]);
  });

  it.each([
    ['nothing is set', {}],
    ['the switch is off', { ...ON, [VOICE_CLIP_SAVING_ENABLED]: 'false' }],
    [
      'only the hosts are set',
      { [VOICE_CLIP_SAVING_HOST_EMAILS]: 'host@example.com' },
    ],
    ['no hosts are set', { [VOICE_CLIP_SAVING_ENABLED]: 'true' }],
    ['the list is empty', { ...ON, [VOICE_CLIP_SAVING_HOST_EMAILS]: ' , ' }],
    [
      'the host is not listed',
      { ...ON, [VOICE_CLIP_SAVING_HOST_EMAILS]: 'other@example.com' },
    ],
    [
      'the address only looks alike',
      { ...ON, [VOICE_CLIP_SAVING_HOST_EMAILS]: 'host@example.com.sa' },
    ],
  ])('keeps nothing when %s', async (_case, env) => {
    const { service, files, records } = setup(env as Record<string, string>);
    await service.keep(TAKE);
    expect(files.size + records.size).toBe(0);
  });

  it('keeps nothing when the host account is gone', async () => {
    const { service, files } = setup(ON, { hostExists: false });
    await expect(service.keep(TAKE)).resolves.toBeUndefined();
    expect(files.size).toBe(0);
  });

  it('never writes a listed address to the log', async () => {
    const { service, storage } = setup();
    storage.put.mockRejectedValueOnce(new Error('bucket down'));
    await service.keep(TAKE);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('@');
  });

  it('does not even look a session up while the switch is off', async () => {
    const { service, sessions } = setup({});
    await service.keep(TAKE);
    expect(sessions.findById).not.toHaveBeenCalled();
  });

  it('reads several hosts, whatever the spaces and capitals', async () => {
    const { service, records } = setup({
      ...ON,
      [VOICE_CLIP_SAVING_HOST_EMAILS]: 'other@example.com, Host@Example.COM ',
    });
    await service.keep(TAKE);
    expect(records.size).toBe(1);
  });

  it('keeps a take the judge could not score, with no score', async () => {
    const { service, records } = setup();
    await service.keep({ ...TAKE, score: null, durationMs: undefined });
    expect([...records.values()][0]).toMatchObject({
      score: null,
      durationMs: null,
    });
  });

  it('keeps the file at an address nobody can work out', async () => {
    const { service, records } = setup();
    await service.keep(TAKE);
    const [{ objectKey }] = [...records.values()];
    expect(objectKey).toMatch(/^voice-clips\/[0-9a-f]{64}$/);
  });

  it('never throws, and leaves nothing behind, when the bucket fails', async () => {
    const { service, storage, files, records } = setup();
    storage.put.mockRejectedValueOnce(new Error('bucket down'));
    await expect(service.keep(TAKE)).resolves.toBeUndefined();
    expect(files.size + records.size).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('never throws, and leaves no file behind, when the record fails', async () => {
    const { service, repository, files } = setup();
    repository.insert.mockRejectedValueOnce(new Error('database down'));
    await expect(service.keep(TAKE)).resolves.toBeUndefined();
    expect(files.size).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('keeps nothing without a bucket: the local folder is served to anyone', async () => {
    const { service, storage, records } = setup(ON, { bucket: false });
    await service.keep(TAKE);
    expect(storage.put).not.toHaveBeenCalled();
    expect(records.size).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('keeps one file and one record for the same take', async () => {
    const { service, records, files } = setup();
    await Promise.all([service.keep(TAKE), service.keep(TAKE)]);
    expect(records.size).toBe(1);
    expect([...files.keys()]).toEqual([[...records.values()][0].objectKey]);
  });

  it('reads a saved clip back for the admin, with the switch off again', async () => {
    const env: Record<string, string> = { ...ON };
    const { service } = setup(env);
    await service.keep(TAKE);
    env[VOICE_CLIP_SAVING_ENABLED] = 'false';
    await expect(service.audio('clip-1')).resolves.toEqual({
      bytes: Buffer.from('my voice'),
      mimeType: 'audio/wav',
    });
    await expect(service.audio('nope')).resolves.toBeNull();
  });

  it('deletes the file and the record', async () => {
    const { service, records, files } = setup();
    await service.keep(TAKE);
    await expect(service.delete('clip-1')).resolves.toBe(true);
    expect(records.size + files.size).toBe(0);
    await expect(service.delete('clip-1')).resolves.toBe(false);
  });

  it('keeps the record when the file could not be deleted, so it can be tried again', async () => {
    const { service, records, storage } = setup();
    await service.keep(TAKE);
    storage.erase.mockRejectedValueOnce(new Error('bucket down'));
    await expect(service.delete('clip-1')).rejects.toThrow('bucket down');
    expect(records.size).toBe(1);
  });
});

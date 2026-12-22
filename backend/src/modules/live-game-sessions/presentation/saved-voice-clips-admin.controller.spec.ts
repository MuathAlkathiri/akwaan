import 'reflect-metadata';
import { NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Response } from 'express';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { SavedVoiceClipService } from '../application/saved-voice-clip.service';
import { SavedVoiceClipsAdminController } from './saved-voice-clips-admin.controller';

const CLIP = {
  _id: 'clip-1',
  sessionId: 'session-1',
  itemId: 'item-1',
  prompt: 'قلّد',
  worldId: 'w',
  scopeId: 's',
  scopeName: 'كأس العالم',
  score: 83,
  durationMs: 3400,
  mimeType: 'audio/webm',
  objectKey: 'voice-clips/secret',
  savedAt: new Date('2026-12-22T10:00:00.000Z'),
};

const setup = () => {
  const service = {
    page: jest.fn().mockResolvedValue([CLIP]),
    audio: jest.fn(),
    delete: jest.fn(),
  };
  return {
    service,
    controller: new SavedVoiceClipsAdminController(
      service as unknown as SavedVoiceClipService,
    ),
  };
};

describe('SavedVoiceClipsAdminController', () => {
  it('is for admins only', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, SavedVoiceClipsAdminController),
    ).toEqual([JwtAuthGuard, RolesGuard]);
    expect(
      Reflect.getMetadata(ROLES_KEY, SavedVoiceClipsAdminController),
    ).toEqual([UserRole.ADMIN]);
  });

  it('lists clips without ever saying where the file is', async () => {
    const { controller, service } = setup();
    const { data } = await controller.list({
      before: '2026-12-23T00:00:00.000Z',
    });
    expect(service.page).toHaveBeenCalledWith({
      before: new Date('2026-12-23T00:00:00.000Z'),
      limit: 50,
    });
    expect(data[0]).toMatchObject({
      id: 'clip-1',
      score: 83,
      savedAt: CLIP.savedAt,
    });
    expect(JSON.stringify(data)).not.toMatch(/objectKey|secret/);
  });

  it('serves the audio uncached, and 404s on a missing one', async () => {
    const { controller, service } = setup();
    const response = { setHeader: jest.fn(), send: jest.fn() };
    service.audio.mockResolvedValueOnce({
      bytes: Buffer.from('voice'),
      mimeType: 'audio/webm',
    });
    await controller.audio('clip-1', response as unknown as Response);
    expect(response.setHeader).toHaveBeenCalledWith(
      'Cache-Control',
      'private, no-store',
    );
    expect(response.send).toHaveBeenCalledWith(Buffer.from('voice'));

    service.audio.mockResolvedValueOnce(null);
    await expect(
      controller.audio('gone', response as unknown as Response),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes, and 404s on a clip already gone', async () => {
    const { controller, service } = setup();
    service.delete.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await expect(controller.remove('clip-1')).resolves.toEqual({
      data: { deleted: true },
    });
    await expect(controller.remove('clip-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { AnswerAliasAdminService } from './answer-alias-admin.service';

describe('AnswerAliasAdminService', () => {
  const worldId = new Types.ObjectId().toHexString();
  const aliasId = new Types.ObjectId().toHexString();
  const create = jest.fn().mockResolvedValue({ _id: aliasId });
  const findOneAndUpdate = jest
    .fn()
    .mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: aliasId }) });
  const findOneAndDelete = jest
    .fn()
    .mockReturnValue({ exec: jest.fn().mockResolvedValue({ _id: aliasId }) });
  const aliases = { create, findOneAndUpdate, findOneAndDelete };
  const worlds = { exists: jest.fn().mockResolvedValue({ _id: worldId }) };
  const service = new AnswerAliasAdminService(
    aliases as never,
    worlds as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('stores a valid World-bound term with the authenticated creator', async () => {
    await service.create(
      worldId,
      { canonicalKey: 'HUNTER', forms: ['hunter', 'هنتر', 'صياد'] },
      'admin-1',
    );
    expect(create).toHaveBeenCalledWith({
      worldId: new Types.ObjectId(worldId),
      canonicalKey: 'hunter',
      forms: ['hunter', 'هنتر', 'صياد'],
      createdBy: 'admin-1',
    });
  });

  it('rejects duplicate normalized forms before writing', async () => {
    await expect(
      service.create(
        worldId,
        { canonicalKey: 'hunter', forms: ['hunter', 'HUNTER'] },
        'admin-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('scopes updates and deletion to the requested World', async () => {
    await service.update(worldId, aliasId, {
      canonicalKey: 'hunter',
      forms: ['hunter'],
    });
    await service.remove(worldId, aliasId);
    expect(findOneAndUpdate.mock.calls[0][0]).toEqual({
      _id: new Types.ObjectId(aliasId),
      worldId: new Types.ObjectId(worldId),
    });
    expect(findOneAndDelete.mock.calls[0][0]).toEqual({
      _id: new Types.ObjectId(aliasId),
      worldId: new Types.ObjectId(worldId),
    });
  });
});

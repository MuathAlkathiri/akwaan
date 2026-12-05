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
  const scopes = { countDocuments: jest.fn().mockResolvedValue(1) };
  const service = new AnswerAliasAdminService(
    aliases as never,
    worlds as never,
    scopes as never,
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

  it('stores Scopes and kind when both are valid Scopes of the World', async () => {
    const scopeId = new Types.ObjectId().toHexString();
    await service.create(
      worldId,
      {
        canonicalKey: 'ايتاتشي',
        forms: ['إيتاتشي', 'Itachi'],
        scopeIds: [scopeId, scopeId],
        kind: 'character',
      },
      'admin-1',
    );
    expect(scopes.countDocuments).toHaveBeenCalledWith({
      _id: { $in: [new Types.ObjectId(scopeId)] },
      worldId: new Types.ObjectId(worldId),
    });
    expect(create.mock.calls[0][0]).toMatchObject({
      scopeIds: [new Types.ObjectId(scopeId)],
      kind: 'character',
    });
  });

  it('keeps old rows unchanged: no Scopes or kind are written when absent', async () => {
    await service.create(
      worldId,
      { canonicalKey: 'hunter', forms: ['hunter'] },
      'admin-1',
    );
    expect(create.mock.calls[0][0]).not.toHaveProperty('scopeIds');
    expect(create.mock.calls[0][0]).not.toHaveProperty('kind');
    expect(scopes.countDocuments).not.toHaveBeenCalled();
  });

  it('rejects an unknown kind, a malformed Scope id and a foreign Scope', async () => {
    const base = { canonicalKey: 'hunter', forms: ['hunter'] };
    await expect(
      service.create(worldId, { ...base, kind: 'planet' }, 'a'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(worldId, { ...base, scopeIds: ['nope'] }, 'a'),
    ).rejects.toBeInstanceOf(BadRequestException);
    scopes.countDocuments.mockResolvedValueOnce(0);
    await expect(
      service.create(
        worldId,
        { ...base, scopeIds: [new Types.ObjectId().toHexString()] },
        'a',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('clears a kind on update when it is sent empty', async () => {
    await service.update(worldId, aliasId, {
      canonicalKey: 'hunter',
      forms: ['hunter'],
      kind: '',
    });
    expect(findOneAndUpdate.mock.calls[0][1]).toMatchObject({
      $unset: { kind: '' },
    });
  });

  it('filters the list by Scope (World-wide names included) and kind', async () => {
    const exec = jest.fn().mockResolvedValue([]);
    const chain = { sort: jest.fn(() => ({ lean: () => ({ exec }) })) };
    const find = jest.fn(() => chain);
    const listing = new AnswerAliasAdminService(
      { find } as never,
      worlds as never,
      scopes as never,
    );
    const scopeId = new Types.ObjectId().toHexString();
    await listing.list(worldId, { scopeId, kind: 'place' });
    expect(find).toHaveBeenCalledWith({
      worldId: new Types.ObjectId(worldId),
      $or: [
        { scopeIds: new Types.ObjectId(scopeId) },
        { scopeIds: { $exists: false } },
        { scopeIds: { $size: 0 } },
      ],
      kind: 'place',
    });
    await expect(
      listing.list(worldId, { kind: 'planet' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

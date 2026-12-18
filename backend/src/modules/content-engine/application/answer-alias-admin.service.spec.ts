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
  const exists = jest.fn().mockResolvedValue(null);
  const findOne = jest.fn().mockReturnValue({
    lean: () => ({ exec: jest.fn().mockResolvedValue({ _id: aliasId }) }),
  });
  const aliases = {
    create,
    findOneAndUpdate,
    findOneAndDelete,
    exists,
    findOne,
  };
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

  it('checks the key only against names that apply in the same Scopes', async () => {
    const scopeId = new Types.ObjectId().toHexString();
    await service.create(
      worldId,
      { canonicalKey: 'نيفا', forms: ['نيفا'], scopeIds: [scopeId] },
      'admin-1',
    );
    expect(exists).toHaveBeenCalledWith({
      worldId: new Types.ObjectId(worldId),
      canonicalKey: 'نيفا',
      $or: [
        { scopeIds: { $in: [new Types.ObjectId(scopeId)] } },
        { scopeIds: { $exists: false } },
        { scopeIds: { $size: 0 } },
      ],
    });
  });

  it('refuses a key that already applies in that Scope', async () => {
    exists.mockResolvedValueOnce({ _id: aliasId });
    await expect(
      service.create(worldId, { canonicalKey: 'نيفا', forms: ['نيفا'] }, 'a'),
    ).rejects.toMatchObject({ status: 409 });
    expect(create).not.toHaveBeenCalled();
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

describe('character import', () => {
  const worldId = new Types.ObjectId().toHexString();
  const scopeId = new Types.ObjectId().toHexString();
  const session = {
    withTransaction: jest.fn(async (work: () => Promise<void>) => work()),
    endSession: jest.fn(),
  };
  const insertMany = jest.fn();
  const exec = jest.fn();
  const aliases = {
    find: jest.fn(() => ({ limit: () => ({ lean: () => ({ exec }) }) })),
    db: { startSession: jest.fn(async () => session) },
    insertMany,
  };
  const service = new AnswerAliasAdminService(
    aliases as never,
    { exists: jest.fn(async () => true) } as never,
    { countDocuments: jest.fn(async () => 1) } as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    exec.mockResolvedValue([]);
  });

  it('imports scoped characters once and skips an identical retry', async () => {
    const rows = [{ forms: ['إيتاتشي', 'Itachi'], scopeId }];
    expect(await service.importCharacters(worldId, rows, 'admin')).toEqual({
      imported: 1,
      skipped: 0,
    });
    expect(insertMany).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          canonicalKey: 'ايتاتشي',
          kind: 'character',
          createdBy: 'admin',
        }),
      ],
      { session },
    );
    exec.mockResolvedValueOnce([
      {
        canonicalKey: 'ايتاتشي',
        forms: rows[0].forms,
        kind: 'character',
        scopeIds: [new Types.ObjectId(scopeId)],
      },
    ]);
    expect(await service.importCharacters(worldId, rows, 'admin')).toEqual({
      imported: 0,
      skipped: 1,
    });
    expect(insertMany).toHaveBeenCalledTimes(1);
  });

  it('imports ingredient names with kind ingredient and keeps characters as character', async () => {
    expect(
      await service.importNames(
        worldId,
        [{ forms: ['طماطم', 'بندورة'] }],
        'admin',
        'ingredient',
      ),
    ).toEqual({ imported: 1, skipped: 0 });
    expect(insertMany).toHaveBeenLastCalledWith(
      [expect.objectContaining({ kind: 'ingredient' })],
      { session },
    );
    await service.importCharacters(worldId, [{ forms: ['إيتاتشي'] }], 'admin');
    expect(insertMany).toHaveBeenLastCalledWith(
      [expect.objectContaining({ kind: 'character' })],
      { session },
    );
  });

  it('imports the same name into two Scopes as two characters', async () => {
    const other = new Types.ObjectId().toHexString();
    const counting = new AnswerAliasAdminService(
      aliases as never,
      { exists: jest.fn(async () => true) } as never,
      { countDocuments: jest.fn(async () => 2) } as never,
    );
    expect(
      await counting.importCharacters(
        worldId,
        [
          { forms: ['نيفا', 'Nifa'], scopeId },
          { forms: ['نيفا'], scopeId: other },
        ],
        'admin',
      ),
    ).toEqual({ imported: 2, skipped: 0 });
  });

  it('refuses a scoped name that a World-wide name already spells', async () => {
    exec.mockResolvedValueOnce([
      { canonicalKey: 'نيفا', forms: ['نيفا'], kind: 'character' },
    ]);
    await expect(
      service.importCharacters(
        worldId,
        [{ forms: ['نيفا'], scopeId }],
        'admin',
      ),
    ).rejects.toMatchObject({
      response: { code: 'ANSWER_ALIAS_IMPORT_COLLISION', details: { row: 1 } },
    });
  });

  it('rejects a spelling shared by two characters before inserting any row', async () => {
    await expect(
      service.importCharacters(
        worldId,
        [{ forms: ['إيتاتشي', 'Itachi'] }, { forms: ['ساسكي', 'Itachi'] }],
        'admin',
      ),
    ).rejects.toMatchObject({
      response: { code: 'ANSWER_ALIAS_IMPORT_COLLISION', details: { row: 2 } },
    });
    expect(insertMany).not.toHaveBeenCalled();
  });
});

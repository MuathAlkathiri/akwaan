import { Types } from 'mongoose';
import {
  ANSWER_ALIAS_CATALOG_CEILING,
  AnswerAliasCatalogReader,
} from './answer-alias-catalog.reader';
import { ANSWER_GUARD_READ_TIMEOUT_MS } from './answer-guard-catalog.reader';

describe('AnswerAliasCatalogReader', () => {
  const worldId = new Types.ObjectId().toHexString();
  const rows = [{ canonicalKey: 'hunter', forms: ['hunter', 'هنتر'] }];
  const exec = jest.fn().mockResolvedValue(rows);
  const lean = jest.fn().mockReturnValue({ exec });
  const maxTimeMS = jest.fn().mockReturnValue({ lean });
  const limit = jest.fn().mockReturnValue({ maxTimeMS });
  const find = jest.fn().mockReturnValue({ limit });
  const reader = new AnswerAliasCatalogReader({ find } as never);

  beforeEach(() => jest.clearAllMocks());

  it('reads only one World, with a bounded query and reviewed decisions', async () => {
    expect(await reader.forWorld(worldId)).toEqual(rows);
    expect(find).toHaveBeenCalledWith(
      { worldId: new Types.ObjectId(worldId) },
      { canonicalKey: 1, forms: 1, reviewedEquivalences: 1 },
    );
    expect(limit).toHaveBeenCalledWith(ANSWER_ALIAS_CATALOG_CEILING + 1);
    expect(maxTimeMS).toHaveBeenCalledWith(ANSWER_GUARD_READ_TIMEOUT_MS);
  });

  it('fails closed instead of returning a truncated catalog', async () => {
    exec.mockResolvedValueOnce(
      Array.from({ length: ANSWER_ALIAS_CATALOG_CEILING + 1 }, () => rows[0]),
    );
    expect(await reader.forWorld(worldId)).toBeUndefined();
  });
});

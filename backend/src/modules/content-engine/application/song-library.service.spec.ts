import { NotFoundException } from '@nestjs/common';
import { SongLibraryService } from './song-library.service';

const ROW = {
  _id: '64b000000000000000000001',
  scopeKey: 'iraqi-music',
  trackId: 1,
  titleAr: 'عفتني',
  flags: ['more-than-one-singer'],
  status: 'proposed',
  decidedBy: null,
};

const chain = <T>(value: T) => {
  const query = {
    sort: () => query,
    limit: () => query,
    lean: () => query,
    exec: async () => value,
  };
  return query;
};

const build = (updated: unknown = ROW) => {
  const model = {
    find: jest.fn(() => chain([ROW])),
    aggregate: jest.fn(() => ({
      exec: async () => [
        { _id: { scopeKey: 'iraqi-music', status: 'proposed' }, count: 2 },
        { _id: { scopeKey: 'iraqi-music', status: 'approved' }, count: 5 },
      ],
    })),
    findOneAndUpdate: jest.fn(() => chain(updated)),
  };
  return { model, service: new SongLibraryService(model as never) };
};

describe('SongLibraryService', () => {
  it('lists one status, by Scope when asked, with each Scope named and counted', async () => {
    const { model, service } = build();
    const page = await service.list({
      status: 'proposed',
      scopeKey: 'iraqi-music',
    });
    expect(model.find).toHaveBeenCalledWith({
      status: 'proposed',
      scopeKey: 'iraqi-music',
    });
    expect(page.songs[0]).toMatchObject({ id: ROW._id, trackId: 1 });
    expect(page.songs[0]).not.toHaveProperty('decidedBy');
    expect(page.scopes).toEqual([
      {
        scopeKey: 'iraqi-music',
        name: 'أغاني عراقية',
        proposed: 2,
        approved: 5,
        rejected: 0,
      },
    ]);
  });

  it('records a choice with the tick, and leaves the other flags alone', async () => {
    const { model, service } = build();
    await service.decide(
      ROW._id,
      { status: 'approved', openingGivesTitle: true },
      'admin-1',
    );
    const [filter, update] = model.findOneAndUpdate.mock
      .calls[0] as unknown as [unknown, unknown[]];
    expect(filter).toEqual({ _id: ROW._id });
    expect(update[0]).toMatchObject({
      $set: {
        status: 'approved',
        decidedBy: 'admin-1',
        flags: {
          $setUnion: [{ $ifNull: ['$flags', []] }, ['opening-gives-title']],
        },
      },
    });
  });

  it('takes the tick off, and clears who decided when a song goes back', async () => {
    const { model, service } = build();
    await service.decide(
      ROW._id,
      { status: 'proposed', openingGivesTitle: false },
      'admin-1',
    );
    const [, update] = model.findOneAndUpdate.mock.calls[0] as unknown as [
      unknown,
      unknown[],
    ];
    expect(update[0]).toMatchObject({
      $set: {
        decidedBy: null,
        decidedAt: null,
        flags: {
          $setDifference: [
            { $ifNull: ['$flags', []] },
            ['opening-gives-title'],
          ],
        },
      },
    });
  });

  it('says so when the song is not there', async () => {
    const { service } = build(null);
    await expect(
      service.decide(ROW._id, { status: 'approved' }, 'a'),
    ).rejects.toThrow(NotFoundException);
    await expect(
      service.decide('nope', { status: 'approved' }, 'a'),
    ).rejects.toThrow(NotFoundException);
  });
});

import {
  SongSearchSpent,
  SongSiteRefused,
  SongSourceReader,
} from './song-source.reader';

const DAY = 24 * 60 * 60 * 1000;

function setup(kept: Record<string, { value: unknown; readAt: Date }> = {}) {
  const answers = {
    findOne: ({ key }: { key: string }) => ({
      lean: () => ({ exec: async () => kept[key] ?? null }),
    }),
    updateOne: (
      { key }: { key: string },
      { $set }: { $set: { value: unknown; readAt: Date } },
    ) => ({
      exec: async () => {
        kept[key] = $set;
      },
    }),
  };
  const store = {
    artistCatalogue: jest.fn().mockResolvedValue([{ trackId: 1 }]),
  };
  const reader = new SongSourceReader(answers as never, store as never);
  let now = 100 * DAY;
  const waits: number[] = [];
  reader.now = () => now;
  reader.sleep = async (ms) => {
    waits.push(ms);
    now += ms;
  };
  const open = (maxAsked = 10) => reader.open({ maxAsked, maxMs: 60_000 });
  return { reader, store, kept, waits, open };
}

describe('SongSourceReader', () => {
  it('asks once, then answers from what it kept', async () => {
    const { reader, store, open } = setup();
    await reader.catalogue(open(), 7);
    expect(await reader.catalogue(open(), 7)).toEqual([{ trackId: 1 }]);
    expect(store.artistCatalogue).toHaveBeenCalledTimes(1);
  });

  it('waits between two calls to one site', async () => {
    const { reader, waits, open } = setup();
    const session = open();
    await reader.catalogue(session, 7);
    await reader.catalogue(session, 8);
    expect(waits).toEqual([3_200]);
  });

  it('tries a refusal once more, slower, then leaves the site alone', async () => {
    const { reader, store, waits, open } = setup();
    store.artistCatalogue.mockRejectedValue(new Error('iTunes HTTP 403'));
    const session = open();
    await expect(reader.catalogue(session, 7)).rejects.toThrow(SongSiteRefused);
    await expect(reader.catalogue(session, 8)).rejects.toThrow(SongSiteRefused);
    expect(store.artistCatalogue).toHaveBeenCalledTimes(2);
    expect(waits).toEqual([15_000]);
    expect(reader.notesOf(session)).toEqual([
      expect.stringContaining('متجر أبل'),
    ]);
  });

  it('uses an old answer when the site refuses a new one', async () => {
    const { reader, store, open } = setup({
      'catalogue:7': { value: [{ trackId: 2 }], readAt: new Date(0) },
    });
    store.artistCatalogue.mockRejectedValue(new Error('iTunes HTTP 403'));
    expect(await reader.catalogue(open(), 7)).toEqual([{ trackId: 2 }]);
  });

  it('stops at its limit', async () => {
    const { reader, open } = setup();
    const session = open(1);
    await reader.catalogue(session, 7);
    await expect(reader.catalogue(session, 8)).rejects.toThrow(SongSearchSpent);
  });

  it('does not take a changed chart page for an empty chart', async () => {
    const { reader, kept, open } = setup();
    reader.fetchImpl = (async () => new Response('<html></html>')) as never;
    await expect(reader.chart(open())).rejects.toThrow(SongSiteRefused);
    expect(kept).toEqual({});
  });
});

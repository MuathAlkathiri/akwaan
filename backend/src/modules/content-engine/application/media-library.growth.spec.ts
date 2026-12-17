import type {
  ApprovedPicture,
  LibraryPictureContext,
} from '../domain/library-growth';
import { memoryCollection } from '../testing/memory-collection';
import { libraryKey, MediaLibraryService } from './media-library.service';

const actor = { id: 'owner-1', email: 'owner@example.test' };
const CONTEXT: LibraryPictureContext = {
  purpose: 'gameplay',
  realm: null,
  framing: null,
  photographOnly: false,
};

const picture = (
  file: string,
  over: Partial<ApprovedPicture> = {},
  context: Partial<LibraryPictureContext> = {},
): ApprovedPicture => ({
  kind: 'person',
  nameAr: 'ناروتو',
  aliases: [],
  keys: [libraryKey('Naruto'), libraryKey('ناروتو')],
  asset: {
    url: `https://cdn.example/${file}.jpg`,
    mimetype: 'image/jpeg',
    width: 1280,
    height: 960,
    sha256: file.padEnd(64, '0'),
  },
  provenance: { provider: 'brave-search' },
  rights: { status: 'UNKNOWN', source: 'unrecorded' },
  visualCheck: { status: 'clear' },
  approval: {
    subject: 'Naruto',
    worldKey: 'anime',
    scopeKey: 'naruto',
    mechanicKey: 'bomb',
    candidateId: 'cand-1',
    context: { ...CONTEXT, ...context },
  },
  ...over,
});

const BOMB_NARUTO = 'a'.repeat(24);
const RYO_NARUTO = 'b'.repeat(24);
const BOMB_GENERAL = 'c'.repeat(24);

const build = () => {
  const entries = memoryCollection();
  const candidates = memoryCollection();
  const jobs = memoryCollection([
    { _id: BOMB_NARUTO, scopeKey: 'naruto', mechanicKey: 'bomb' },
    { _id: RYO_NARUTO, scopeKey: 'naruto', mechanicKey: 'read-your-opponent' },
    { _id: BOMB_GENERAL, scopeKey: 'anime-general', mechanicKey: 'bomb' },
  ]);
  const ingested = { ...picture('owner').asset };
  const service = new MediaLibraryService(
    entries as never,
    {
      ingestBytes: async () => ({ status: 'resolved', asset: ingested }),
    } as never,
    undefined,
    undefined,
    candidates as never,
    jobs as never,
  );
  let question = 0;
  const show = (
    file: string,
    jobId: string,
    over: Record<string, unknown> = {},
  ) =>
    candidates.rows.push({
      candidateId: `shown-${(question += 1)}`,
      jobId,
      status: 'awaiting_review',
      reviewStatus: 'approved',
      mediaPlan: [{ asset: { url: `https://cdn.example/${file}.jpg` } }],
      ...over,
    });
  const ask = async (
    over: Partial<Parameters<MediaLibraryService['findAll']>[2]> = {},
  ) =>
    (
      await service.findAll(['Naruto'], 'person', {
        scopeKey: 'naruto',
        mechanicKey: 'bomb',
        context: CONTEXT,
        ...over,
      })
    ).map((entry) => entry.asset.url.split('/').pop()!.replace('.jpg', ''));
  return { service, entries, show, ask };
};

describe('keeping an approved picture', () => {
  it('stores it once, however often the publish is repeated', async () => {
    const { service, entries } = build();
    expect(await service.saveApproved(picture('1'), actor)).toEqual({
      saved: true,
    });
    expect(await service.saveApproved(picture('1'), actor)).toEqual({
      saved: false,
      reason: 'ALREADY_IN_LIBRARY',
    });
    expect(entries.rows).toHaveLength(1);
    expect(entries.rows[0]).toMatchObject({
      createdByEmail: actor.email,
      approval: { subject: 'Naruto' },
    });
    const [view] = await service.list();
    expect(view).toMatchObject({ name: 'Naruto', nameAr: 'ناروتو' });
  });

  it('keeps the same file once, even under another subject', async () => {
    const { service } = build();
    await service.saveApproved(picture('1'), actor);
    expect(
      await service.saveApproved(
        picture('1', { keys: ['someone else'], kind: 'other' }),
        actor,
      ),
    ).toMatchObject({ reason: 'ALREADY_IN_LIBRARY' });
  });

  it('keeps the first three of a subject, also when saved together', async () => {
    const { service, entries } = build();
    const results = await Promise.all(
      ['1', '2', '3', '4'].map((file) =>
        service.saveApproved(picture(file), actor),
      ),
    );
    expect(results.map((result) => result.saved)).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(results[3]).toEqual({ saved: false, reason: 'SUBJECT_FULL' });
    expect(entries.rows).toHaveLength(3);
    // Another kind of the same name has its own three.
    expect(
      await service.saveApproved(
        picture('5', { kind: 'work-or-scene' }),
        actor,
      ),
    ).toEqual({ saved: true });
  });

  it('counts a character of another game as another subject', async () => {
    const { service } = build();
    for (const file of ['1', '2', '3'])
      await service.saveApproved(
        picture(file, {}, { realm: 'in-game:call of duty' }),
        actor,
      );
    expect(await service.saveApproved(picture('4'), actor)).toEqual({
      saved: true,
    });
  });

  it('never stands in the way of the Admin’s own upload, which is used first', async () => {
    const { service, ask } = build();
    await service.saveApproved(picture('1'), actor);
    await service.add(
      { name: 'Naruto', kind: 'person' },
      { buffer: Buffer.from('x') },
      actor as never,
    );
    expect(await ask()).toEqual(['owner', '1']);
  });

  it('lends no approved picture to the lineup drawings, which crop a face', async () => {
    const { service } = build();
    await service.saveApproved(picture('1'), actor);
    expect((await service.heldFaceUrls()).size).toBe(0);
  });
});

describe('choosing among a subject’s pictures', () => {
  const three = async () => {
    const built = build();
    for (const file of ['1', '2', '3'])
      await built.service.saveApproved(picture(file), actor);
    return built;
  };

  it('leaves out a picture this Scope already shows in this challenge', async () => {
    const { ask, show } = await three();
    show('1', BOMB_NARUTO);
    expect(await ask()).toEqual(['2', '3']);
  });

  it('puts a picture not shown in this Scope first, then the least shown', async () => {
    const { ask, show } = await three();
    show('1', RYO_NARUTO);
    show('2', BOMB_GENERAL);
    expect(await ask()).toEqual(['3', '2', '1']);
  });

  it('offers none once all are shown here, so the engine searches', async () => {
    const { ask, show } = await three();
    for (const file of ['1', '2', '3']) show(file, BOMB_NARUTO);
    expect(await ask()).toEqual([]);
  });

  it('does not count a rejected or dropped question, nor the one asking', async () => {
    const { ask, show } = await three();
    show('1', BOMB_NARUTO, { reviewStatus: 'rejected' });
    show('2', BOMB_NARUTO, { status: 'screened_reject' });
    show('3', BOMB_NARUTO, { candidateId: 'me' });
    expect(await ask({ candidateId: 'me' })).toEqual(['1', '2', '3']);
  });

  it('offers an approved picture only where it was approved as the same thing', async () => {
    const { service, ask } = build();
    await service.saveApproved(
      picture('1', {}, { realm: 'in-game:call of duty' }),
      actor,
    );
    await service.saveApproved(
      picture('2', {}, { framing: 'close-up:eyes' }),
      actor,
    );
    expect(await ask()).toEqual([]);
    expect(
      await ask({ context: { ...CONTEXT, realm: 'in-game:call of duty' } }),
    ).toEqual(['1']);
  });

  it('says on the list how many questions show each picture', async () => {
    const { service, show } = await three();
    show('1', BOMB_NARUTO);
    show('1', RYO_NARUTO);
    expect((await service.list()).map((entry) => entry.uses)).toEqual([
      2, 0, 0,
    ]);
  });
});

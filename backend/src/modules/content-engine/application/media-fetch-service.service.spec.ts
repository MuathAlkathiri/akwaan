import { createHash } from 'crypto';
import { MediaFetchServiceService } from './media-fetch-service.service';

const TOKEN = `akf_${'a'.repeat(43)}`;
const HASH = createHash('sha256').update(TOKEN).digest('hex');
const NOW = new Date('2026-12-25T12:00:00.000Z');
const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000);

/** The one document, kept the way Mongo keeps it for `$set` and `upsert`. */
const store = (saved: Record<string, unknown> | null = null) => {
  let doc = saved;
  const query = <T>(value: T) => ({
    lean: () => ({ exec: async () => value }),
    exec: async () => value,
  });
  return {
    model: {
      findById: jest.fn(() => query(doc)),
      updateOne: jest.fn((_filter, update: { $set: object }) => {
        doc = { ...(doc ?? {}), ...update.$set };
        return query({});
      }),
    },
    doc: () => doc,
  };
};

const build = (saved: Record<string, unknown> | null = null, waiting = 0) => {
  const links = store(saved);
  const candidates = {
    countDocuments: jest.fn(() => ({ exec: async () => waiting })),
  };
  const service = new MediaFetchServiceService(
    links.model as never,
    candidates as never,
  );
  service.now = () => NOW;
  return { service, links };
};

describe('MediaFetchServiceService', () => {
  it('knows only the linked token, and keeps no token itself', async () => {
    const { service, links } = build();
    await expect(service.accepts(TOKEN)).resolves.toBe(false);
    await service.link(HASH, 'admin-1');
    expect(JSON.stringify(links.doc())).not.toContain(TOKEN);
    await expect(service.accepts(TOKEN)).resolves.toBe(true);
    await expect(service.accepts(`${TOKEN}x`)).resolves.toBe(false);
    // The code shown in Admin does not open anything.
    await expect(service.accepts(HASH)).resolves.toBe(false);
  });

  it('has no date after which the link stops', async () => {
    const { service } = build({
      codeSha256: HASH,
      linkedAt: new Date('2020-01-01'),
    });
    await expect(service.accepts(TOKEN)).resolves.toBe(true);
  });

  it('refuses the token the moment it is revoked, or another is linked', async () => {
    const { service } = build({ codeSha256: HASH });
    await service.revoke('admin-1');
    await expect(service.accepts(TOKEN)).resolves.toBe(false);
    await service.link(HASH, 'admin-1');
    await service.link('b'.repeat(64), 'admin-1');
    await expect(service.accepts(TOKEN)).resolves.toBe(false);
  });

  it.each([
    ['not-linked', null],
    ['not-linked', { codeSha256: null, lastRefusedAt: minutesAgo(60) }],
    ['never-seen', { codeSha256: HASH, linkedAt: minutesAgo(3) }],
    ['ok', { codeSha256: HASH, lastSeenAt: minutesAgo(2) }],
    // An Admin token still works for whoever runs the tool by hand.
    ['ok', { codeSha256: null, lastSeenAt: minutesAgo(2) }],
    // A stranger's bad token does not hide a service that is working.
    [
      'ok',
      {
        codeSha256: HASH,
        lastSeenAt: minutesAgo(2),
        lastRefusedAt: minutesAgo(1),
      },
    ],
    ['silent', { codeSha256: HASH, lastSeenAt: minutesAgo(40) }],
    [
      'refused',
      {
        codeSha256: HASH,
        lastSeenAt: minutesAgo(40),
        lastRefusedAt: minutesAgo(2),
      },
    ],
    [
      'silent',
      {
        codeSha256: HASH,
        lastSeenAt: minutesAgo(400),
        lastRefusedAt: minutesAgo(300),
      },
    ],
  ])('says %s', async (state, saved) => {
    const { service } = build(saved, 4);
    await expect(service.status()).resolves.toMatchObject({
      state,
      waiting: 4,
    });
  });

  it('never shows the code or its owner in the status', async () => {
    const { service } = build({ codeSha256: HASH, linkedBy: 'admin-1' });
    const status = JSON.stringify(await service.status());
    expect(status).not.toContain(HASH);
    expect(status).not.toContain('admin-1');
  });

  it('writes a check-in at most once a minute', async () => {
    const { service, links } = build({ codeSha256: HASH });
    await service.seen();
    await service.seen();
    expect(links.model.updateOne).toHaveBeenCalledTimes(1);
    service.now = () => new Date(NOW.getTime() + 61_000);
    await service.seen();
    expect(links.model.updateOne).toHaveBeenCalledTimes(2);
  });
});

import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { GuardedNodeImageTransport } from '../../../infrastructure/media/guarded-image.transport';
import { createGuardedLookup } from '../../../infrastructure/media/remote-image-destination.guard';
import { SafePageReader } from './safe-page.reader';

interface Answer {
  status?: number;
  headers?: Record<string, string>;
  body?: string | Buffer | AsyncIterable<Buffer>;
}

const config = { get: () => undefined } as unknown as ConfigService;
const HTML = { 'content-type': 'text/html; charset=utf-8' };

/** Sites by address; `robots.txt` is not there unless a test puts it. */
const web = (sites: Record<string, Answer | (() => Promise<Answer>)>) => {
  const asked: string[] = [];
  const agents = new Set<string>();
  const transport = {
    get: async (url: URL, options: { userAgent: string }) => {
      asked.push(url.toString());
      agents.add(options.userAgent);
      const site = sites[url.toString()];
      const answer = typeof site === 'function' ? await site() : site;
      const {
        status = 200,
        headers = HTML,
        body = '',
      } = answer ?? {
        status: 404,
      };
      return {
        status,
        headers,
        body:
          typeof body === 'string' || Buffer.isBuffer(body)
            ? (async function* () {
                yield Buffer.from(body as string);
              })()
            : body,
        abort: () => undefined,
      };
    },
  };
  return {
    asked,
    agents,
    reader: new SafePageReader(config, transport as never),
  };
};
const PAGE = 'https://site.example/a';

describe('reading a page a search found', () => {
  it('gives its title and words, and says who reads', async () => {
    const { reader, agents } = web({
      [PAGE]: { body: '<title>تيستا</title><p>شركة سويدية</p>' },
    });
    expect(await reader.read(PAGE)).toEqual({
      url: PAGE,
      title: 'تيستا',
      text: 'شركة سويدية',
    });
    expect([...agents]).toEqual([
      expect.stringMatching(/^Akwaan\/1\.0 \(.+; fact reading\)$/),
    ]);
  });

  it('reads an old Arabic page in its own alphabet', async () => {
    // «سلام» in windows-1256.
    const body = Buffer.concat([
      Buffer.from('<meta charset="windows-1256"><p>'),
      Buffer.from([0xd3, 0xe1, 0xc7, 0xe3]),
    ]);
    const { reader } = web({
      [PAGE]: { headers: { 'content-type': 'text/html' }, body },
    });
    expect((await reader.read(PAGE)).text).toBe('سلام');
  });

  it.each([
    'http://site.example/a',
    'https://127.0.0.1/',
    'https://10.0.0.4/',
    'https://169.254.169.254/latest/meta-data',
    'https://[::1]/',
    'https://[::ffff:10.0.0.4]/',
    'https://localhost/',
    'https://db.internal/',
    'https://site.example:8443/',
    'https://user:pass@site.example/',
    'file:///etc/passwd',
  ])('never asks %s', async (address) => {
    const { reader, asked } = web({});
    await expect(reader.read(address)).rejects.toMatchObject({
      code: 'ADDRESS_NOT_ALLOWED',
    });
    expect(asked).toEqual([]);
  });

  it.each(['https://10.0.0.4/', 'http://169.254.169.254/', 'https://x.local/'])(
    'does not follow a redirect to %s',
    async (location) => {
      const { reader, asked } = web({
        [PAGE]: { status: 302, headers: { location } },
      });
      await expect(reader.read(PAGE)).rejects.toMatchObject({
        code: 'ADDRESS_NOT_ALLOWED',
      });
      expect(asked).not.toContain(location);
    },
  );

  it('does not connect when a public name answers with an internal address', async () => {
    // The real transport, and a DNS that lies.
    const reader = new SafePageReader(
      config,
      new GuardedNodeImageTransport(
        createGuardedLookup(async () => [{ address: '10.0.0.4', family: 4 }]),
      ),
    );
    await expect(reader.read(PAGE)).rejects.toMatchObject({
      code: 'ADDRESS_NOT_ALLOWED',
    });
  });

  it('asks the site it is sent to for its rules too', async () => {
    const { reader } = web({
      [PAGE]: {
        status: 301,
        headers: { location: 'https://other.example/closed' },
      },
      'https://other.example/robots.txt': {
        body: 'User-agent: *\nDisallow: /closed',
      },
      'https://other.example/closed': { body: '<p>no</p>' },
    });
    await expect(reader.read(PAGE)).rejects.toMatchObject({ code: 'ROBOTS' });
  });

  it('leaves a site whose rules cannot be had, and asks for them once', async () => {
    const closed = web({
      'https://site.example/robots.txt': { status: 503 },
      [PAGE]: { body: '<p>x</p>' },
    });
    await expect(closed.reader.read(PAGE)).rejects.toMatchObject({
      code: 'ROBOTS',
    });
    const open = web({ [PAGE]: { body: '<p>x</p>' } });
    await open.reader.read(PAGE);
    await open.reader.read(PAGE);
    expect(
      open.asked.filter((address) => address.endsWith('robots.txt')),
    ).toHaveLength(1);
  });

  it.each([
    ['a refusal', { status: 403 }, 'REFUSED_BY_SITE'],
    ['a limit', { status: 429 }, 'REFUSED_BY_SITE'],
    [
      'a challenge page',
      { body: '<title>Just a moment...</title>' },
      'REFUSED_BY_SITE',
    ],
    [
      'a file',
      { headers: { 'content-type': 'application/pdf' } },
      'NOT_A_PAGE',
    ],
    [
      'a packed page',
      { headers: { ...HTML, 'content-encoding': 'gzip' } },
      'NOT_A_PAGE',
    ],
    [
      'a page that says it is too large',
      { headers: { ...HTML, 'content-length': '99999999' } },
      'TOO_LARGE',
    ],
  ])('tries once and leaves at %s', async (_what, answer, code) => {
    const { reader, asked } = web({ [PAGE]: answer as Answer });
    await expect(reader.read(PAGE)).rejects.toMatchObject({ code });
    expect(asked.filter((address) => address === PAGE)).toHaveLength(1);
    expect(await reader.tryRead(PAGE)).toEqual({ refused: code });
  });

  it('stops a page that never ends', async () => {
    let sent = 0;
    const { reader } = web({
      [PAGE]: {
        body: (async function* () {
          for (;;) {
            sent += 1;
            yield Buffer.alloc(256 * 1024, 'a');
          }
        })(),
      },
    });
    await expect(reader.read(PAGE)).rejects.toMatchObject({
      code: 'TOO_LARGE',
    });
    expect(sent).toBeLessThan(20);
  });

  it('stops following a circle', async () => {
    const { reader, asked } = web({
      [PAGE]: { status: 302, headers: { location: PAGE } },
    });
    await expect(reader.read(PAGE)).rejects.toMatchObject({
      code: 'TOO_MANY_REDIRECTS',
    });
    expect(asked.length).toBeLessThan(10);
  });
});

it('is built by Nest with its own guarded connection', async () => {
  const module = await Test.createTestingModule({
    providers: [
      SafePageReader,
      { provide: ConfigService, useValue: new ConfigService() },
    ],
  }).compile();
  expect(module.get(SafePageReader)).toBeInstanceOf(SafePageReader);
});

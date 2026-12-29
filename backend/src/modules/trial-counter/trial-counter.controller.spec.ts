import type { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'net';
import { configureApiApplication } from '../../common/swagger/swagger.config';
import { TrialCounterController } from './trial-counter.controller';
import { TrialCounterLimiter } from './trial-counter.domain';
import { TrialCounterRepository } from './trial-counter.repository';
import { TrialCounter, TrialCounterSchema } from './trial-counter.schema';

describe('POST /trial-counters', () => {
  let app: INestApplication;
  let url: string;
  const updateOne = jest.fn().mockResolvedValue({});

  beforeEach(async () => {
    updateOne.mockClear();
    const moduleRef = await Test.createTestingModule({
      controllers: [TrialCounterController],
      providers: [
        TrialCounterRepository,
        TrialCounterLimiter,
        { provide: getModelToken(TrialCounter.name), useValue: { updateOne } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApiApplication(app);
    await app.listen(0, '127.0.0.1');
    const { port } = (
      app.getHttpServer() as { address(): AddressInfo }
    ).address();
    url = `http://127.0.0.1:${port}/trial-counters`;
  });
  afterEach(() => app.close());

  const valid = { packId: 'games-1', version: 1, source: 'x', event: 'open' };
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': 'SecretPhone/1.0',
        ...headers,
      },
      body: JSON.stringify(body),
    });

  it('adds one to the row of that day, pack, version, source and event', async () => {
    const response = await post(valid);
    expect(response.status).toBe(204);
    expect(updateOne).toHaveBeenCalledTimes(1);
    const [filter, update, options] = updateOne.mock.calls[0] as unknown[];
    expect(filter).toEqual({
      ...valid,
      day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) as string,
    });
    expect(update).toEqual({ $inc: { count: 1 } });
    expect(options).toEqual({ upsert: true });
  });

  it.each(['player-won', 'opponent-won', 'draw'])(
    'counts how a game ended: %s',
    async (event) => {
      expect((await post({ ...valid, event })).status).toBe(204);
      const [filter] = updateOne.mock.calls[0] as [{ event: string }];
      expect(filter.event).toBe(event);
    },
  );

  it('counts a press of the reply button', async () => {
    expect((await post({ ...valid, event: 'reply-x' })).status).toBe(204);
  });

  it('stores nothing about who played', async () => {
    await post(valid, { 'x-forwarded-for': '203.0.113.9' });
    const written = JSON.stringify(updateOne.mock.calls);
    expect(written).not.toContain('203.0.113.9');
    expect(written).not.toContain('SecretPhone');
    expect(Object.keys(TrialCounterSchema.paths).sort()).toEqual(
      ['_id', 'count', 'day', 'event', 'packId', 'source', 'version'].sort(),
    );
  });

  it('files an unknown or missing source under other', async () => {
    expect((await post({ ...valid, source: 'newsletter' })).status).toBe(204);
    const without = { packId: 'games-1', version: 1, event: 'open' };
    expect((await post(without)).status).toBe(204);
    for (const [filter] of updateOne.mock.calls as [{ source: string }][])
      expect(filter.source).toBe('other');
  });

  it.each([
    ['an unknown event', { event: 'cheat' }],
    ['a pack id with other characters', { packId: 'Games 1' }],
    ['a pack id over forty characters', { packId: 'a'.repeat(41) }],
    ['a pack id that is a query', { packId: { $ne: '' } }],
    ['version zero', { version: 0 }],
    ['version 1000', { version: 1000 }],
    ['half a version', { version: 1.5 }],
  ])('refuses %s', async (_name, change) => {
    expect((await post({ ...valid, ...change })).status).toBe(400);
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('answers 429 after sixty requests a minute from one address', async () => {
    for (let i = 0; i < 60; i += 1)
      expect((await post(valid)).status).toBe(204);
    expect((await post(valid)).status).toBe(429);
    expect(updateOne).toHaveBeenCalledTimes(60);
  });

  it('keeps one row per key', () => {
    expect(TrialCounterSchema.indexes()).toContainEqual([
      { day: 1, packId: 1, version: 1, source: 1, event: 1 },
      expect.objectContaining({ unique: true }),
    ]);
  });
});
